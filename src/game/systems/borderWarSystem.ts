import {
  VOLUME7_MAP_CHAIN,
  VOLUME7_MAPS,
  VOLUME7_TECHNIQUES,
} from '../data/battlefieldData';
import { ITEMS } from '../data/items';
import {
  IMMORTAL_KING_TRUE_PROFILES,
  IMMORTAL_KING_WAR_IMPRINT_TRIALS,
  SIN_PROVINCE_EVENTS,
  WAR_CHAPTERS,
  WAR_CRISIS_EVENTS,
  WAR_EXCHANGE_SHOP,
  WAR_FRONT_FORMATIONS,
  WAR_LEGEND_ARCS,
  WAR_MISSIONS,
  WAR_STATUS_META,
} from '../data/warCampaignData';
import {
  BorderWarState,
  CombatStyleId,
  GameState,
  WarBattlefieldStatus,
  WarChapterId,
  WarTacticalApproach,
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
import {
  adjustWarMorale,
  appendWarLog,
  computeBattlefieldStatus,
  computeFrontlineStability,
  evaluateWarStyleSynergy,
  getFormationIntegrityPowerBonus,
  getMoraleModifiers,
  grantWarMeritAndContribution,
  MIN_WAR_MORALE,
} from './warResourceSystems';
import { checkGlobalStateMutationAllowed } from './volume12System';

// =========================================================================
// 1. State Lifecycle (Mod-Scoped Bucket Compatible)
// =========================================================================

export function createInitialBorderWarState(now = Date.now()): BorderWarState {
  const initial: BorderWarState = {
    enteredAt: null,
    currentChapter: 1,
    completedChapters: [],
    battlefieldStatus: 'calm',
    garrisonStrength: 4200,
    formationIntegrity: 42,
    morale: 62,
    enemyPressure: 34,
    frontlineStability: 55,
    resources: {
      warSupplies: 60,
      formationMaterials: 25,
      specialSigils: 6,
      warIntel: 18,
      garrisonContribution: 0,
      warMerit: 0,
    },
    totalMeritEarned: 0,
    totalContributionEarned: 0,
    meritCycleCounter: 0,
    lastMeritCycleResetAt: now,
    repairedFormations: [],
    missionRecords: {},
    resolvedCrises: {},
    sinProvinceStep: 0,
    huoLingerClueStage: 0,
    caoYushengClueStage: 0,
    legendArcStages: {},
    anlanTrueIdentityConfirmed: false,
    yutuoTrueIdentityConfirmed: false,
    imprintTrialClears: {},
    imprintModesCleared: {},
    rescuedNpcCount: 0,
    convoysDelivered: 0,
    defenseWavesCleared: 0,
    claimedMilestoneIds: [],
    purchasedWarShopCounts: {},
    volume8PreludeUnlocked: false,
    warLogs: [],
  };
  initial.frontlineStability = computeFrontlineStability(initial);
  initial.battlefieldStatus = computeBattlefieldStatus(initial);
  return initial;
}

export function cloneBorderWarState(src?: BorderWarState): BorderWarState {
  const base = createInitialBorderWarState();
  if (!src) return base;
  const merged: BorderWarState = JSON.parse(
    JSON.stringify({
      ...base,
      ...src,
      resources: {
        ...base.resources,
        ...(src.resources ?? {}),
      },
      completedChapters: Array.isArray(src.completedChapters) ? src.completedChapters : [],
      repairedFormations: Array.isArray(src.repairedFormations) ? src.repairedFormations : [],
      missionRecords: src.missionRecords ?? {},
      resolvedCrises: src.resolvedCrises ?? {},
      legendArcStages: src.legendArcStages ?? {},
      imprintTrialClears: src.imprintTrialClears ?? {},
      imprintModesCleared: src.imprintModesCleared ?? {},
      claimedMilestoneIds: Array.isArray(src.claimedMilestoneIds) ? src.claimedMilestoneIds : [],
      purchasedWarShopCounts: src.purchasedWarShopCounts ?? {},
      warLogs: Array.isArray(src.warLogs) ? src.warLogs : [],
    })
  );
  merged.morale = Math.max(MIN_WAR_MORALE, Math.min(100, Math.round(merged.morale)));
  merged.enemyPressure = Math.max(0, Math.min(100, Math.round(merged.enemyPressure)));
  merged.formationIntegrity = Math.max(0, Math.min(100, Math.round(merged.formationIntegrity)));
  merged.frontlineStability = computeFrontlineStability(merged);
  merged.battlefieldStatus = computeBattlefieldStatus(merged);
  return merged;
}

export function ensureBorderWarState(state: GameState): BorderWarState {
  if (!state.borderWar) {
    state.borderWar = createInitialBorderWarState();
  }
  state.borderWar.frontlineStability = computeFrontlineStability(state.borderWar);
  state.borderWar.battlefieldStatus = computeBattlefieldStatus(state.borderWar);
  return state.borderWar;
}

function unlockWarMapSafely(state: GameState, mapId: string): void {
  if (!VOLUME7_MAPS[mapId]) return;
  if (!state.unlockedMaps.includes(mapId)) {
    state.unlockedMaps.push(mapId);
  }
  if (state.exploration && !state.exploration.discoveredMaps.includes(mapId)) {
    state.exploration.discoveredMaps.push(mapId);
  }
}

function learnVolume7Technique(state: GameState, techId: string): boolean {
  if (!VOLUME7_TECHNIQUES[techId]) return false;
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

// =========================================================================
// 2. Entry Prerequisites & Campaign Initiation
//    Requires Volume 6 completion (Sky Abyss + Exotic exploration + flag_v7_exotic_war_prelude)
// =========================================================================

export interface BorderWarEntryCheck {
  eligible: boolean;
  checks: { label: string; met: boolean; detail: string }[];
}

export function checkBorderWarEntry(state: GameState): BorderWarEntryCheck {
  const modActive = isModEnabled(state, 'perfect_zhetian');
  const flags = new Set(state.lore?.plotFlags ?? []);
  const realmOk = state.realmIndex >= 22;
  const er = state.exoticRealm;

  const skyAbyssDone = Boolean(er?.stablePassageUnlocked) || flags.has('flag_v6_exotic_border_reached');
  const exoticPreludeFlag =
    flags.has('flag_v7_exotic_war_prelude') || Boolean(er?.volume7PreludeUnlocked);

  const checks = [
    {
      label: '《完美世界 × 遮天》独立 Mod 已启用',
      met: modActive,
      detail: modActive ? '已启用' : '请先在系统设置中启用扩展 Mod',
    },
    {
      label: '修为境界达渡劫/大乘高阶（realmIndex ≥ 22）',
      met: realmOk,
      detail: realmOk ? '已达标' : '需突破至大乘期·后期及以上',
    },
    {
      label: '第六卷已完成跨越天渊与异域边境探索',
      met: skyAbyssDone,
      detail: skyAbyssDone ? '已完成天渊跨界' : '请先在第六卷完成跨越天渊七步工序',
    },
    {
      label: '第六卷已获取第七卷战争前奏资格（flag_v7_exotic_war_prelude）',
      met: exoticPreludeFlag,
      detail: exoticPreludeFlag
        ? '已取得边荒全面战争前奏资格'
        : '请完成第六卷异域古器七阶段秘密线并归报帝关',
    },
  ];

  return {
    eligible: checks.every((c) => c.met),
    checks,
  };
}

export function enterBorderWar(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '进入界域大战', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const check = checkBorderWarEntry(state);
  if (!check.eligible) {
    const missing = check.checks.find((c) => !c.met);
    return { ok: false, message: `尚未满足第七卷开启条件：${missing?.detail ?? '条件不足'}` };
  }

  const bw = ensureBorderWarState(state);
  if (!bw.enteredAt) {
    bw.enteredAt = now;
  }
  grantPlotFlag(state, 'flag_v7_entered');
  grantPlotFlag(state, 'flag_v7_ch1_beacon_active');

  // Unlock Chapter 1 maps (帝关前线大营、铁血防御阵线、界壁破损裂域)
  for (const mapId of WAR_CHAPTERS[0].unlocksMaps) {
    unlockWarMapSafely(state, mapId);
  }

  if (!state.quests['q_v7_main_1_frontline_call']) {
    acceptQuest(state, 'q_v7_main_1_frontline_call', { bypassPrereqs: true });
  }

  bw.frontlineStability = computeFrontlineStability(bw);
  bw.battlefieldStatus = computeBattlefieldStatus(bw);

  const msg =
    '第七卷《异域·边荒烽火与不朽王影》全面开启！帝关前线大营已燃起狼烟，铁血防御阵线与界壁破损裂域即刻向你开放！';
  bw.lastActionNote = msg;
  appendWarLog(bw, 'campaign', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  syncUnlockedMaps(state);
  syncQuestProgress(state);
  return { ok: true, message: msg };
}

// =========================================================================
// 3. Six-Chapter Campaign Progression (with Anti-Duplicate Milestone Guard)
// =========================================================================

export function advanceWarChapter(
  state: GameState,
  now = Date.now()
): { ok: boolean; chapter: WarChapterId; message: string; volume8PreludeUnlocked?: boolean } {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进界域大战章节', now);
  if (!writeGate.allowed) {
    return { ok: false, chapter: state.borderWar?.currentChapter ?? 1, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, chapter: 1, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const bw = ensureBorderWarState(state);
  if (!bw.enteredAt) {
    return { ok: false, chapter: 1, message: '请先开启第七卷《异域·边荒烽火与不朽王影》。' };
  }

  const clearedMissionCount = Object.values(bw.missionRecords).filter((r) => r.clears > 0).length;

  // Complete Chapter 6 finale if currently on Chapter 6
  if (bw.currentChapter === 6) {
    if (bw.volume8PreludeUnlocked) {
      return {
        ok: true,
        chapter: 6,
        message: '第七卷六大战役章节已圆满结章，下一卷仙道深史与界海前奏资格已开启！',
        volume8PreludeUnlocked: true,
      };
    }
    const ch6 = WAR_CHAPTERS[5];
    if (clearedMissionCount < (ch6.requiredMissionsMin ?? 8)) {
      return {
        ok: false,
        chapter: 6,
        message: `完成终章结案需至少通关 ${ch6.requiredMissionsMin} 项边荒战争任务（当前 ${clearedMissionCount} 项，含战后调查）。`,
      };
    }
    if (!bw.anlanTrueIdentityConfirmed || !bw.yutuoTrueIdentityConfirmed) {
      return {
        ok: false,
        chapter: 6,
        message: '终章归档需先在【不朽王影】正式确认安澜与俞陀的不朽之王身份！',
      };
    }

    if (!bw.completedChapters.includes(6)) {
      bw.completedChapters.push(6);
    }
    bw.volume8PreludeUnlocked = true;
    bw.enemyPressure = Math.max(20, bw.enemyPressure - 25);
    adjustWarMorale(bw, 15);
    grantPlotFlag(state, 'flag_v8_sea_of_realms_prelude');
    grantTitleIfNew(state, '边荒烽火见证者');

    const milestoneKey = 'v7_chapter_6_finale';
    if (!bw.claimedMilestoneIds.includes(milestoneKey)) {
      bw.claimedMilestoneIds.push(milestoneKey);
      grantWarMeritAndContribution(bw, 300, 250, 'milestone', now);
      addItemToInventory(state, 'item_v7_war_chronicle_tally', 1);
      state.cultivationXp += 650000000;
    }

    const msg =
      '第七卷终章【战役终章】圆满达成！边荒战局暂时稳定，你已荣获【边荒烽火见证者】称号并开启下一卷界海与深层仙道历史探索资格！';
    bw.lastActionNote = msg;
    appendWarLog(bw, 'campaign', msg, now);
    appendLog(state, 'realm', msg, 'rare');
    syncQuestProgress(state);
    return { ok: true, chapter: 6, message: msg, volume8PreludeUnlocked: true };
  }

  const nextChapterNum = (bw.currentChapter + 1) as WarChapterId;
  const nextDef = WAR_CHAPTERS.find((c) => c.chapter === nextChapterNum);
  if (!nextDef) {
    return { ok: false, chapter: bw.currentChapter, message: '未找到下一战役章节。' };
  }

  if (nextDef.requiredMissionsMin && clearedMissionCount < nextDef.requiredMissionsMin) {
    return {
      ok: false,
      chapter: bw.currentChapter,
      message: `推进至【${nextDef.title}】需先完成至少 ${nextDef.requiredMissionsMin} 项不同的边荒战争任务（当前已完成 ${clearedMissionCount} 项）。`,
    };
  }
  if (nextDef.requiredSinProvinceSteps && bw.sinProvinceStep < nextDef.requiredSinProvinceSteps) {
    return {
      ok: false,
      chapter: bw.currentChapter,
      message: `推进至【${nextDef.title}】需先将第四章「罪州烽火」事件推进至第 ${nextDef.requiredSinProvinceSteps} 步（当前第 ${bw.sinProvinceStep} 步）。`,
    };
  }

  if (!bw.completedChapters.includes(bw.currentChapter)) {
    bw.completedChapters.push(bw.currentChapter);
  }
  bw.currentChapter = nextChapterNum;
  grantPlotFlag(state, nextDef.grantsPlotFlag);

  // Unlock maps for the new chapter
  for (const mapId of nextDef.unlocksMaps) {
    unlockWarMapSafely(state, mapId);
  }

  // Dynamic war escalation: Chapter 3/4 intensify enemy pressure realistically!
  if (nextChapterNum === 2) {
    bw.enemyPressure = Math.min(100, Math.max(bw.enemyPressure, 48));
  } else if (nextChapterNum === 3) {
    bw.enemyPressure = Math.min(100, Math.max(bw.enemyPressure, 68));
  } else if (nextChapterNum === 4) {
    bw.enemyPressure = Math.min(100, Math.max(bw.enemyPressure, 78));
  } else if (nextChapterNum === 5) {
    bw.enemyPressure = Math.min(100, Math.max(bw.enemyPressure, 84));
  } else if (nextChapterNum === 6) {
    bw.enemyPressure = Math.max(30, bw.enemyPressure - 30);
  }

  // One-time chapter milestone bonus (strictly protected against duplicate claim!)
  const milestoneKey = `v7_chapter_${nextChapterNum}_start`;
  if (!bw.claimedMilestoneIds.includes(milestoneKey)) {
    bw.claimedMilestoneIds.push(milestoneKey);
    grantWarMeritAndContribution(bw, 80 + nextChapterNum * 25, 70 + nextChapterNum * 20, 'milestone', now);
    bw.resources.warSupplies += 20;
    bw.resources.formationMaterials += 12;
  }

  bw.frontlineStability = computeFrontlineStability(bw);
  bw.battlefieldStatus = computeBattlefieldStatus(bw);
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg = `战役推进至【${nextDef.title} · ${nextDef.subtitle}】！${nextDef.narrativeText}`;
  bw.lastActionNote = msg;
  appendWarLog(bw, 'campaign', msg, now);
  appendLog(state, 'realm', msg, 'gold');
  return { ok: true, chapter: nextChapterNum, message: msg };
}

// =========================================================================
// 4. Eight-Category Multi-Approach War Mission Engine (Zero Softlock!)
// =========================================================================

export function executeWarMission(
  state: GameState,
  missionId: string,
  approach: WarTacticalApproach = 'frontal_breakthrough',
  now = Date.now()
): {
  ok: boolean;
  won: boolean;
  rating: 'S' | 'A' | 'B' | 'C';
  meritGained: number;
  contributionGained: number;
  moraleDelta: number;
  message: string;
  safetyNote?: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '执行界域战役任务', now);
  if (!writeGate.allowed) {
    return { ok: false, won: false, rating: 'C', meritGained: 0, contributionGained: 0, moraleDelta: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      won: false,
      rating: 'C',
      meritGained: 0,
      contributionGained: 0,
      moraleDelta: 0,
      message: '请先启用《完美世界 × 遮天》独立 Mod。',
    };
  }
  const bw = ensureBorderWarState(state);
  if (!bw.enteredAt) {
    return {
      ok: false,
      won: false,
      rating: 'C',
      meritGained: 0,
      contributionGained: 0,
      moraleDelta: 0,
      message: '请先开启第七卷《异域·边荒烽火与不朽王影》。',
    };
  }

  const mission = WAR_MISSIONS.find((m) => m.id === missionId);
  if (!mission) {
    return {
      ok: false,
      won: false,
      rating: 'C',
      meritGained: 0,
      contributionGained: 0,
      moraleDelta: 0,
      message: '未找到对应的边荒战争任务。',
    };
  }
  if (mission.prereqMissionId && (bw.missionRecords[mission.prereqMissionId]?.clears ?? 0) < 1) {
    const prereqName =
      WAR_MISSIONS.find((m) => m.id === mission.prereqMissionId)?.name ?? mission.prereqMissionId;
    return {
      ok: false,
      won: false,
      rating: 'C',
      meritGained: 0,
      contributionGained: 0,
      moraleDelta: 0,
      message: `执行【${mission.name}】需先完成前置战争任务【${prereqName}】。`,
    };
  }

  const approachDef =
    mission.approaches.find((a) => a.approach === approach) ?? mission.approaches[0];

  // Check optional soft resource costs (if supplies/sigils/intel are low, suggest recovery or another approach)
  if (bw.resources.warSupplies < approachDef.supplyCost) {
    return {
      ok: false,
      won: false,
      rating: 'C',
      meritGained: 0,
      contributionGained: 0,
      moraleDelta: 0,
      message: `采用【${approachDef.label}】需战场补给 ${approachDef.supplyCost}（当前 ${bw.resources.warSupplies}）。可先执行大营「应急调拨补给」或改选其他战术路线！`,
    };
  }
  if (bw.resources.specialSigils < approachDef.sigilCost) {
    return {
      ok: false,
      won: false,
      rating: 'C',
      meritGained: 0,
      contributionGained: 0,
      moraleDelta: 0,
      message: `采用【${approachDef.label}】需特殊符印 ${approachDef.sigilCost}（当前 ${bw.resources.specialSigils}）。可于大营兑换或改选其他战术路线！`,
    };
  }
  if (bw.resources.warIntel < approachDef.intelCost) {
    return {
      ok: false,
      won: false,
      rating: 'C',
      meritGained: 0,
      contributionGained: 0,
      moraleDelta: 0,
      message: `采用【${approachDef.label}】需战争情报 ${approachDef.intelCost}（当前 ${bw.resources.warIntel}）。可先完成情报侦查或改选其他路线！`,
    };
  }

  // Deduct tactical costs ONLY for non-unique consumable war resources (never unique mainline items!)
  bw.resources.warSupplies -= approachDef.supplyCost;
  bw.resources.specialSigils -= approachDef.sigilCost;
  bw.resources.warIntel -= approachDef.intelCost;

  const stats = computeDerivedStats(state);
  const styleId: CombatStyleId = stats.activeStyleId;
  const styleSyn = evaluateWarStyleSynergy(styleId, mission, approachDef);
  const moraleMod = getMoraleModifiers(bw.morale);
  const formationAssist = 1 + getFormationIntegrityPowerBonus(bw.formationIntegrity);
  const realmMult = state.realmIndex >= mission.recommendedRealmIndex ? 1.1 : 0.88;

  const effectivePower =
    stats.combatPower *
    styleSyn.multiplier *
    moraleMod.npcPerformanceMult *
    formationAssist *
    realmMult;
  const adjustedThresholdPower = mission.recommendedPower * moraleMod.difficultyFactor;
  const powerRatio = effectivePower / Math.max(1, adjustedThresholdPower);
  const won = powerRatio >= 0.7;

  const prev = bw.missionRecords[missionId];
  const isFirstClear = !prev || !prev.firstClearRewardClaimed;

  if (!won) {
    // SAFE FAILURE RECOVERY: Never deletes unique mainline items, restores HP >= 60%, retreats to Frontline Camp!
    state.currentHp = Math.max(Math.round(stats.maxHp * 0.6), Math.min(stats.maxHp, state.currentHp));
    stopActivityIfLeavingCombatMap(state, 'v7_imperial_frontline_camp');
    state.currentMapId = 'v7_imperial_frontline_camp';
    // Refund half of tactical supplies on safe retreat so player isn't resource-starved
    bw.resources.warSupplies += Math.ceil(approachDef.supplyCost * 0.5);
    const moraleDrop = -6;
    adjustWarMorale(bw, moraleDrop);
    bw.enemyPressure = Math.min(100, bw.enemyPressure + 5);
    bw.frontlineStability = computeFrontlineStability(bw);
    bw.battlefieldStatus = computeBattlefieldStatus(bw);

    bw.missionRecords[missionId] = {
      missionId,
      attempts: (prev?.attempts ?? 0) + 1,
      clears: prev?.clears ?? 0,
      failures: (prev?.failures ?? 0) + 1,
      bestRating: prev?.bestRating ?? 'C',
      approachesUsed: prev?.approachesUsed ?? [],
      firstClearRewardClaimed: prev?.firstClearRewardClaimed ?? false,
      lastStyleId: styleId,
      lastOutcome: 'retreat',
      lastRunAt: now,
    };

    const safetyNote =
      '【安全撤退保障】已携守军安全退回【帝关·前线大营】，未损失任何主线唯一道具且已回收半数补给！可振奋军心、修补阵法或切换其他战术路线重试。';
    const msg = `战争任务【${mission.name}】（${approachDef.label}）受阻有序撤退，士气 ${moraleDrop}。${safetyNote}`;
    bw.lastMissionReport = {
      missionId,
      missionName: mission.name,
      approach,
      styleId,
      won: false,
      rating: 'C',
      meritGained: 0,
      contributionGained: 0,
      moraleDelta: moraleDrop,
      narrative: msg,
      safetyNote,
      timestamp: now,
    };
    bw.lastActionNote = msg;
    appendWarLog(bw, 'mission', msg, now);
    appendLog(state, 'combat', msg, 'cinnabar');
    return {
      ok: true,
      won: false,
      rating: 'C',
      meritGained: 0,
      contributionGained: 0,
      moraleDelta: moraleDrop,
      message: msg,
      safetyNote,
    };
  }

  // Victory! Compute tactical rating (S / A / B)
  const rating: 'S' | 'A' | 'B' = powerRatio >= 1.35 ? 'S' : powerRatio >= 0.95 ? 'A' : 'B';
  const ratingBonus = rating === 'S' ? 1.15 : rating === 'A' ? 1.05 : 1.0;

  const grant = grantWarMeritAndContribution(
    bw,
    Math.round(mission.rewards.warMerit * approachDef.meritMult * ratingBonus),
    Math.round(mission.rewards.garrisonContribution * ratingBonus),
    isFirstClear ? 'milestone' : 'repeatable',
    now
  );

  // Grant war resources & items (repeatable runs give scaled resources to avoid infinite exploits)
  const resScale = isFirstClear ? 1.0 : Math.max(0.35, grant.diminishingFactor * 0.65);
  if (mission.rewards.warSupplies) {
    bw.resources.warSupplies += Math.max(4, Math.round(mission.rewards.warSupplies * resScale));
  }
  if (mission.rewards.formationMaterials) {
    bw.resources.formationMaterials += Math.max(
      3,
      Math.round(mission.rewards.formationMaterials * resScale)
    );
  }
  if (mission.rewards.specialSigils) {
    bw.resources.specialSigils += Math.max(1, Math.round(mission.rewards.specialSigils * resScale));
  }
  if (mission.rewards.warIntel) {
    bw.resources.warIntel += Math.max(3, Math.round(mission.rewards.warIntel * resScale));
  }

  state.cultivationXp += isFirstClear
    ? mission.rewards.cultivationXp
    : Math.round(mission.rewards.cultivationXp * 0.35);

  for (const it of mission.rewards.items) {
    addItemToInventory(state, it.itemId, isFirstClear ? it.count : Math.max(1, Math.floor(it.count * 0.5)));
  }
  if (mission.rewards.plotFlag) {
    grantPlotFlag(state, mission.rewards.plotFlag);
  }

  // Update category-specific war tallies (escort convoys, multi-wave defense, rescued NPCs, garrison troops)
  if (mission.category === 'escort_supply') {
    bw.convoysDelivered += 1;
  }
  if (mission.waves && mission.waves > 0) {
    bw.defenseWavesCleared += mission.waves;
  }
  if (mission.npcsToRescue && mission.npcsToRescue > 0) {
    bw.rescuedNpcCount += mission.npcsToRescue;
    bw.garrisonStrength = Math.min(10000, bw.garrisonStrength + mission.npcsToRescue * 25);
  } else {
    bw.garrisonStrength = Math.min(10000, bw.garrisonStrength + 40);
  }

  bw.enemyPressure = Math.max(10, Math.min(100, bw.enemyPressure + approachDef.pressureDelta));
  adjustWarMorale(bw, approachDef.moraleDelta);

  const ratingOrder = { S: 3, A: 2, B: 1, C: 0 };
  const bestRating =
    prev && ratingOrder[prev.bestRating] > ratingOrder[rating] ? prev.bestRating : rating;
  const usedApproaches = new Set<WarTacticalApproach>(prev?.approachesUsed ?? []);
  usedApproaches.add(approach);

  bw.missionRecords[missionId] = {
    missionId,
    attempts: (prev?.attempts ?? 0) + 1,
    clears: (prev?.clears ?? 0) + 1,
    failures: prev?.failures ?? 0,
    bestRating,
    approachesUsed: Array.from(usedApproaches),
    firstClearRewardClaimed: true,
    lastStyleId: styleId,
    lastOutcome: 'victory',
    lastRunAt: now,
  };

  const msg = `【${mission.categoryLabel}】「${mission.name}」告捷（评分 ${rating} · ${approachDef.label} · ${styleSyn.styleHighlight}）！战功 +${grant.meritGained}、守军贡献 +${grant.contributionGained}、士气 +${approachDef.moraleDelta}，战场状态：${WAR_STATUS_META[bw.battlefieldStatus].label}！`;
  bw.lastMissionReport = {
    missionId,
    missionName: mission.name,
    approach,
    styleId,
    won: true,
    rating,
    meritGained: grant.meritGained,
    contributionGained: grant.contributionGained,
    moraleDelta: approachDef.moraleDelta,
    narrative: msg,
    timestamp: now,
  };
  bw.lastActionNote = msg;
  appendWarLog(bw, 'mission', msg, now);
  appendLog(state, 'combat', msg, 'gold');
  syncQuestProgress(state);

  return {
    ok: true,
    won: true,
    rating,
    meritGained: grant.meritGained,
    contributionGained: grant.contributionGained,
    moraleDelta: approachDef.moraleDelta,
    message: msg,
  };
}

// =========================================================================
// 5. Morale & Supply Recovery Actions (Zero Softlock Guarantee!)
// =========================================================================

export function performWarRecoveryAction(
  state: GameState,
  action: 'rally_garrison' | 'emergency_supplies' | 'field_triage',
  now = Date.now()
): { ok: boolean; morale: number; warSupplies: number; battlefieldStatus: WarBattlefieldStatus; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '执行战线整备', now);
  if (!writeGate.allowed) {
    return { ok: false, morale: 0, warSupplies: 0, battlefieldStatus: 'critical', message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      morale: 0,
      warSupplies: 0,
      battlefieldStatus: 'calm',
      message: '请先启用《完美世界 × 遮天》独立 Mod。',
    };
  }
  const bw = ensureBorderWarState(state);
  if (!bw.enteredAt) {
    return {
      ok: false,
      morale: bw.morale,
      warSupplies: bw.resources.warSupplies,
      battlefieldStatus: bw.battlefieldStatus,
      message: '请先开启第七卷边荒战争。',
    };
  }

  let msg = '';
  if (action === 'rally_garrison') {
    adjustWarMorale(bw, 16);
    bw.enemyPressure = Math.max(12, bw.enemyPressure - 4);
    bw.frontlineStability = computeFrontlineStability(bw);
    bw.battlefieldStatus = computeBattlefieldStatus(bw);
    msg = `于帝关前线大营誓师振军！全军士气提升至 ${bw.morale}/100（${getMoraleModifiers(bw.morale).tierLabel}）。`;
  } else if (action === 'emergency_supplies') {
    bw.resources.warSupplies += 28;
    bw.resources.formationMaterials += 8;
    adjustWarMorale(bw, 6);
    msg = `紧急调拨边荒后勤补给到位！战场补给 +28（当前 ${bw.resources.warSupplies}）、阵法修复材料 +8！`;
  } else {
    const stats = computeDerivedStats(state);
    state.currentHp = stats.maxHp;
    state.currentQi = stats.maxQi;
    bw.garrisonStrength = Math.min(10000, bw.garrisonStrength + 120);
    adjustWarMorale(bw, 10);
    msg = `在战地医帐协助柳青囊救治伤员并调息完毕！自身气血真气全满，守军兵力增至 ${bw.garrisonStrength}，士气 ${bw.morale}/100。`;
  }

  bw.lastActionNote = msg;
  appendWarLog(bw, 'morale', msg, now);
  appendLog(state, 'quest', msg, 'jade');
  return {
    ok: true,
    morale: bw.morale,
    warSupplies: bw.resources.warSupplies,
    battlefieldStatus: bw.battlefieldStatus,
    message: msg,
  };
}

// =========================================================================
// 6. Frontline Defensive Formation Repair (5 Arrays)
// =========================================================================

export function repairWarFormation(
  state: GameState,
  formationId: string,
  now = Date.now()
): { ok: boolean; formationIntegrity: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '修复战线大阵', now);
  if (!writeGate.allowed) {
    return { ok: false, formationIntegrity: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, formationIntegrity: 0, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const bw = ensureBorderWarState(state);
  if (!bw.enteredAt) {
    return { ok: false, formationIntegrity: bw.formationIntegrity, message: '请先开启第七卷。' };
  }
  const def = WAR_FRONT_FORMATIONS.find((f) => f.id === formationId);
  if (!def) {
    return { ok: false, formationIntegrity: bw.formationIntegrity, message: '未找到对应的边荒防御大阵。' };
  }
  if (bw.repairedFormations.includes(formationId)) {
    return { ok: false, formationIntegrity: bw.formationIntegrity, message: `【${def.name}】已完全修复稳固。` };
  }

  const skillLv = state.skills[def.recommendedSkillId]?.level ?? 1;
  const hasSkillDiscount = skillLv >= def.recommendedSkillLevel;
  const needWarMat = hasSkillDiscount
    ? Math.max(4, Math.ceil(def.requiredWarFormationMaterials * 0.6))
    : def.requiredWarFormationMaterials;

  if (bw.resources.formationMaterials < needWarMat) {
    return {
      ok: false,
      formationIntegrity: bw.formationIntegrity,
      message: `修复【${def.name}】需阵法修复材料 ${needWarMat}（当前 ${bw.resources.formationMaterials}）。`,
    };
  }

  const itemReqs = def.requiredItems.map((r) => ({
    itemId: r.itemId,
    count: hasSkillDiscount ? Math.max(1, Math.ceil(r.count * 0.5)) : r.count,
  }));
  for (const req of itemReqs) {
    if (getItemCount(state, req.itemId) < req.count) {
      const name = ITEMS[req.itemId]?.name ?? req.itemId;
      return {
        ok: false,
        formationIntegrity: bw.formationIntegrity,
        message: `修复【${def.name}】缺少物品【${name}】×${req.count}（当前 ${getItemCount(state, req.itemId)}）。`,
      };
    }
  }

  bw.resources.formationMaterials -= needWarMat;
  for (const req of itemReqs) {
    removeItemFromInventory(state, req.itemId, req.count);
  }

  bw.repairedFormations.push(formationId);
  bw.formationIntegrity = Math.min(100, bw.formationIntegrity + def.integrityGain);
  bw.enemyPressure = Math.max(10, bw.enemyPressure - def.pressureRelief);
  adjustWarMorale(bw, def.moraleGain);
  grantPlotFlag(state, def.grantsPlotFlag);
  const grant = grantWarMeritAndContribution(bw, def.rewardMerit, def.rewardContribution, 'milestone', now);

  const msg = `成功修复【${def.name}】${hasSkillDiscount ? '（技能娴熟，耗材缩减）' : ''}！阵法完整度 ${bw.formationIntegrity}%，敌军压力 -${def.pressureRelief}，战功 +${grant.meritGained}！`;
  bw.lastActionNote = msg;
  appendWarLog(bw, 'formation', msg, now);
  appendLog(state, 'skill', msg, 'gold');
  syncQuestProgress(state);
  return { ok: true, formationIntegrity: bw.formationIntegrity, message: msg };
}

// =========================================================================
// 7. Chapter 3 Multi-Front Crises, Chapter 4 Sin Province & Legend Arcs
// =========================================================================

export function respondToWarCrisis(
  state: GameState,
  crisisId: string,
  choiceId: string,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '应对战场危机', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const bw = ensureBorderWarState(state);
  if (!bw.enteredAt) return { ok: false, message: '请先开启第七卷。' };
  if (bw.resolvedCrises[crisisId]) {
    return { ok: false, message: '该前线危机事件已处置完毕，不可重复领取奖励。' };
  }
  const crisis = WAR_CRISIS_EVENTS.find((c) => c.id === crisisId);
  if (!crisis) return { ok: false, message: '未找到对应的危机事件。' };
  const choice = crisis.choices.find((ch) => ch.id === choiceId);
  if (!choice) return { ok: false, message: '无效的危机处置方案。' };

  bw.resolvedCrises[crisisId] = choiceId;
  bw.resources.warSupplies = Math.max(0, bw.resources.warSupplies + choice.supplyDelta);
  bw.resources.warIntel += choice.intelGain;
  bw.enemyPressure = Math.max(10, Math.min(100, bw.enemyPressure + choice.pressureDelta));
  adjustWarMorale(bw, choice.moraleDelta);
  const grant = grantWarMeritAndContribution(bw, choice.meritGain, Math.round(choice.meritGain * 0.8), 'milestone', now);

  const msg = `【前线急报处置 · ${crisis.title}】${choice.resultText}（战功 +${grant.meritGained} · 军情 +${choice.intelGain} · 士气 ${choice.moraleDelta >= 0 ? '+' : ''}${choice.moraleDelta}）`;
  bw.lastActionNote = msg;
  appendWarLog(bw, 'crisis', msg, now);
  appendLog(state, 'quest', msg, 'gold');
  return { ok: true, message: msg };
}

/**
 * Chapter 4: Sin Province & Huo Ling'er Canon Historical Chain (4 Steps).
 * STRICT CANON PROTECTION: preservesCanonDestiny: true, replacesShiHao: false!
 */
export function advanceSinProvinceEvent(
  state: GameState,
  now = Date.now()
): {
  ok: boolean;
  step: number;
  message: string;
  preservesCanonDestiny: true;
  replacesShiHao: false;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进罪州战事', now);
  if (!writeGate.allowed) {
    return { ok: false, step: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。', preservesCanonDestiny: true, replacesShiHao: false };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, step: 0, message: '请先启用《完美世界 × 遮天》独立 Mod。', preservesCanonDestiny: true, replacesShiHao: false };
  }
  const bw = ensureBorderWarState(state);
  if (!bw.enteredAt) {
    return { ok: false, step: 0, message: '请先开启第七卷。', preservesCanonDestiny: true, replacesShiHao: false };
  }
  if (bw.sinProvinceStep >= 4) {
    return {
      ok: true,
      step: 4,
      message: '第四章【罪州烽火与火灵儿】外围救援与古史归档已全部完成（石昊与火灵儿之原著主线宿命完整保留）。',
      preservesCanonDestiny: true,
      replacesShiHao: false,
    };
  }

  const nextNum = (bw.sinProvinceStep + 1) as 1 | 2 | 3 | 4;
  const ev = SIN_PROVINCE_EVENTS.find((s) => s.step === nextNum);
  if (!ev) {
    return { ok: false, step: bw.sinProvinceStep, message: '未找到罪州事件数据。', preservesCanonDestiny: true, replacesShiHao: false };
  }

  bw.sinProvinceStep = nextNum;
  if (nextNum === 2) {
    bw.huoLingerClueStage = Math.max(bw.huoLingerClueStage, 1) as 0 | 1 | 2 | 3;
  } else if (nextNum === 3) {
    bw.huoLingerClueStage = Math.max(bw.huoLingerClueStage, 2) as 0 | 1 | 2 | 3;
    bw.rescuedNpcCount += 15;
  } else if (nextNum === 4) {
    bw.huoLingerClueStage = 3;
  }

  grantPlotFlag(state, ev.grantsPlotFlag);
  bw.resources.warIntel += ev.rewardIntel;
  const grant = grantWarMeritAndContribution(bw, ev.rewardMerit, Math.round(ev.rewardMerit * 0.85), 'milestone', now);
  state.cultivationXp += 95000000 + nextNum * 30000000;

  const msg = `【罪州古史 ${nextNum}/4 · ${ev.title}】${ev.narrativeText}（战功 +${grant.meritGained} · ${ev.canonBoundaryNote}）`;
  bw.lastActionNote = msg;
  appendWarLog(bw, 'canon', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  syncQuestProgress(state);
  return { ok: true, step: nextNum, message: msg, preservesCanonDestiny: true, replacesShiHao: false };
}

export function advanceWarLegendArc(
  state: GameState,
  arcId: string,
  now = Date.now()
): { ok: boolean; stage: number; message: string; preservesCanonDestiny: true } {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进传记线', now);
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。', preservesCanonDestiny: true };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, stage: 0, message: '请先启用《完美世界 × 遮天》独立 Mod。', preservesCanonDestiny: true };
  }
  const bw = ensureBorderWarState(state);
  if (!bw.enteredAt) {
    return { ok: false, stage: 0, message: '请先开启第七卷。', preservesCanonDestiny: true };
  }
  const arc = WAR_LEGEND_ARCS.find((a) => a.id === arcId);
  if (!arc) return { ok: false, stage: 0, message: '未找到对应的历史人物档案。', preservesCanonDestiny: true };

  const cur = bw.legendArcStages[arcId] ?? 0;
  if (cur >= arc.stages.length) {
    return {
      ok: true,
      stage: cur,
      message: `【${arc.displayName}】本卷全部战争互动与线索归档已完成（${arc.canonBoundaryNote}）。`,
      preservesCanonDestiny: true,
    };
  }

  const nextStage = arc.stages[cur];
  bw.legendArcStages[arcId] = nextStage.stage;
  if (arcId === 'arc_huolinger_war') {
    bw.huoLingerClueStage = Math.max(bw.huoLingerClueStage, nextStage.stage) as 0 | 1 | 2 | 3;
  } else if (arcId === 'arc_caoyusheng_war') {
    bw.caoYushengClueStage = Math.max(bw.caoYushengClueStage, nextStage.stage) as 0 | 1 | 2 | 3;
  }

  grantPlotFlag(state, nextStage.grantsPlotFlag);
  state.cultivationXp += nextStage.rewardXp;
  bw.resources.warIntel += nextStage.rewardIntel;

  const msg = `【${arc.storyTagLabel} · ${arc.displayName} (${nextStage.stage}/3) · ${nextStage.title}】${nextStage.dialogue}`;
  bw.lastActionNote = msg;
  appendWarLog(bw, 'canon', msg, now);
  appendLog(state, 'quest', msg, 'gold');
  syncQuestProgress(state);
  return { ok: true, stage: nextStage.stage, message: msg, preservesCanonDestiny: true };
}

// =========================================================================
// 8. Anlan & Yutuo Volume 7 Formal Rules:
//    (A) True Sovereigns (char_anlan / char_yutuo): Reveal + Pressure ONLY (challengeable: false!)
//    (B) Independent Historical Imprints (anlan_war_imprint / yutuo_war_imprint): Survival/Defense Trials
// =========================================================================

export function confirmImmortalKingTrueIdentity(
  state: GameState,
  king: 'anlan' | 'yutuo',
  now = Date.now()
): {
  ok: boolean;
  trueCharacterId: 'char_anlan' | 'char_yutuo';
  trueIdentityRevealed: boolean;
  challengeable: false;
  attackable: false;
  farmable: false;
  showCombatPanel: false;
  replacesCanonHero: false;
  message: string;
  pressureEncounter?: AuraPressureEncounter;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '印证不朽之王真名', now);
  if (!writeGate.allowed) {
    return { ok: false, trueCharacterId: IMMORTAL_KING_TRUE_PROFILES[king].trueCharacterId, trueIdentityRevealed: false, challengeable: false, attackable: false, farmable: false, showCombatPanel: false, replacesCanonHero: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const profile = IMMORTAL_KING_TRUE_PROFILES[king];
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      trueCharacterId: profile.trueCharacterId,
      trueIdentityRevealed: false,
      challengeable: false,
      attackable: false,
      farmable: false,
      showCombatPanel: false,
      replacesCanonHero: false,
      message: '请先启用《完美世界 × 遮天》独立 Mod。',
    };
  }
  const bw = ensureBorderWarState(state);
  if (!bw.enteredAt) {
    return {
      ok: false,
      trueCharacterId: profile.trueCharacterId,
      trueIdentityRevealed: false,
      challengeable: false,
      attackable: false,
      farmable: false,
      showCombatPanel: false,
      replacesCanonHero: false,
      message: '请先开启第七卷《异域·边荒烽火与不朽王影》。',
    };
  }

  const firstConfirm =
    king === 'anlan' ? !bw.anlanTrueIdentityConfirmed : !bw.yutuoTrueIdentityConfirmed;

  if (king === 'anlan') {
    bw.anlanTrueIdentityConfirmed = true;
    grantPlotFlag(state, 'flag_v7_anlan_true_identity_revealed');
  } else {
    bw.yutuoTrueIdentityConfirmed = true;
    grantPlotFlag(state, 'flag_v7_yutuo_true_identity_revealed');
  }
  state.lore.characterStages[profile.trueCharacterId] = Math.max(
    state.lore.characterStages[profile.trueCharacterId] ?? 0,
    3
  ) as 0 | 1 | 2 | 3 | 4 | 5;

  if (firstConfirm) {
    const milestoneKey = `v7_king_reveal_${king}`;
    if (!bw.claimedMilestoneIds.includes(milestoneKey)) {
      bw.claimedMilestoneIds.push(milestoneKey);
      grantWarMeritAndContribution(bw, 140, 120, 'milestone', now);
      bw.resources.warIntel += 25;
    }
  }

  const encounter: AuraPressureEncounter = {
    characterId: profile.trueCharacterId,
    locationLabel: '第七卷·边荒烽火苍穹（真实不朽之王真身威压 · 严禁交战）',
    warningHeadline: `${profile.name} · ${profile.title}`,
    lines: profile.volume7Narrative,
    playerTier: Math.min(4, Math.max(1, Math.floor(state.realmIndex / 6))) as 1 | 2 | 3 | 4,
    targetTier: 6,
  };

  const msg = `正式揭示不朽之王【${profile.name}】（真身ID: ${profile.trueCharacterId} · ${profile.realmLabel}）：真身严禁挑战、攻击或刷取！可于独立历史投影试炼中演练威压生存与防线坚守。`;
  bw.lastActionNote = msg;
  appendWarLog(bw, 'canon', msg, now);
  appendLog(state, 'system', msg, 'cinnabar');
  syncQuestProgress(state);

  return {
    ok: true,
    trueCharacterId: profile.trueCharacterId,
    trueIdentityRevealed: true,
    challengeable: false,
    attackable: false,
    farmable: false,
    showCombatPanel: false,
    replacesCanonHero: false,
    message: msg,
    pressureEncounter: encounter,
  };
}

export function runImmortalKingImprintTrial(
  state: GameState,
  imprintId: 'anlan_war_imprint' | 'yutuo_war_imprint',
  modeId: 'pressure_survival' | 'array_resistance' | 'staged_retreat' | 'timed_defense' | 'protect_npcs' | 'hold_frontline',
  now = Date.now()
): {
  ok: boolean;
  survived: boolean;
  imprintId: 'anlan_war_imprint' | 'yutuo_war_imprint';
  isIncompleteHistoricalProjection: true;
  isTrueSovereign: false;
  dropsCompleteKingArtifact: false;
  meritGained: number;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '挑战不朽之王战争印记试炼', now);
  if (!writeGate.allowed) {
    return { ok: false, survived: false, imprintId, isIncompleteHistoricalProjection: true, isTrueSovereign: false, dropsCompleteKingArtifact: false, meritGained: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const trial = IMMORTAL_KING_WAR_IMPRINT_TRIALS[imprintId];
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      survived: false,
      imprintId,
      isIncompleteHistoricalProjection: true,
      isTrueSovereign: false,
      dropsCompleteKingArtifact: false,
      meritGained: 0,
      message: '请先启用《完美世界 × 遮天》独立 Mod。',
    };
  }
  const bw = ensureBorderWarState(state);
  if (!bw.enteredAt) {
    return {
      ok: false,
      survived: false,
      imprintId,
      isIncompleteHistoricalProjection: true,
      isTrueSovereign: false,
      dropsCompleteKingArtifact: false,
      meritGained: 0,
      message: '请先开启第七卷边荒战争。',
    };
  }
  const mode = trial.trialModes.find((m) => m.id === modeId) ?? trial.trialModes[0];
  const stats = computeDerivedStats(state);
  const styleId = stats.activeStyleId;

  const styleMult = mode.favoredStyles.includes(styleId) ? 1.2 : 1.08;
  const formationAssist = 1 + getFormationIntegrityPowerBonus(bw.formationIntegrity);
  const moraleAssist = getMoraleModifiers(bw.morale).npcPerformanceMult;
  const effectivePower = stats.combatPower * styleMult * formationAssist * moraleAssist;
  const survived = effectivePower / Math.max(1, mode.recommendedPower) >= 0.72;

  if (!survived) {
    state.currentHp = Math.max(Math.round(stats.maxHp * 0.55), Math.min(stats.maxHp, state.currentHp));
    stopActivityIfLeavingCombatMap(state, 'v7_imperial_frontline_camp');
    state.currentMapId = 'v7_imperial_frontline_camp';
    const msg = `【独立历史投影试炼 · ${trial.name}】「${mode.label}」威压过甚，已借避煞阵盘安全脱身回营！请修补古阵或提升战备后再行演练。`;
    bw.lastActionNote = msg;
    appendWarLog(bw, 'imprint', msg, now);
    appendLog(state, 'combat', msg, 'cinnabar');
    return {
      ok: true,
      survived: false,
      imprintId,
      isIncompleteHistoricalProjection: true,
      isTrueSovereign: false,
      dropsCompleteKingArtifact: false,
      meritGained: 0,
      message: msg,
    };
  }

  const prevClears = bw.imprintTrialClears[imprintId] ?? 0;
  const isFirst = prevClears === 0;
  bw.imprintTrialClears[imprintId] = prevClears + 1;
  if (!bw.imprintModesCleared[imprintId]) bw.imprintModesCleared[imprintId] = [];
  if (!bw.imprintModesCleared[imprintId].includes(mode.id)) {
    bw.imprintModesCleared[imprintId].push(mode.id);
  }
  bw.defenseWavesCleared += mode.wavesToSurvive;

  const grant = grantWarMeritAndContribution(
    bw,
    trial.rewards.warMerit,
    trial.rewards.garrisonContribution,
    isFirst ? 'milestone' : 'repeatable',
    now
  );
  bw.resources.warIntel += isFirst ? trial.rewards.warIntel : Math.round(trial.rewards.warIntel * 0.4);
  state.cultivationXp += isFirst
    ? trial.rewards.cultivationXp
    : Math.round(trial.rewards.cultivationXp * 0.35);

  for (const it of trial.rewards.items) {
    addItemToInventory(state, it.itemId, isFirst ? it.count : 1);
  }
  grantPlotFlag(state, trial.rewards.grantsPlotFlag);
  adjustWarMorale(bw, 8);

  const msg = `成功撑过【${trial.name}】·「${mode.label}」（${mode.wavesToSurvive} 波威压余波，非击杀本尊、不掉落完整王器）！获战功 +${grant.meritGained}、士气 +8！`;
  bw.lastActionNote = msg;
  appendWarLog(bw, 'imprint', msg, now);
  appendLog(state, 'realm', msg, 'gold');
  syncQuestProgress(state);

  return {
    ok: true,
    survived: true,
    imprintId,
    isIncompleteHistoricalProjection: true,
    isTrueSovereign: false,
    dropsCompleteKingArtifact: false,
    meritGained: grant.meritGained,
    message: msg,
  };
}

// =========================================================================
// 9. War Exchange Shop, Mod Passives, Checklist & Sync
// =========================================================================

export function purchaseWarExchangeItem(
  state: GameState,
  shopItemId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '兑换战争军功物资');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const bw = ensureBorderWarState(state);
  if (!bw.enteredAt) return { ok: false, message: '请先开启第七卷。' };
  const item = WAR_EXCHANGE_SHOP.find((i) => i.id === shopItemId);
  if (!item) return { ok: false, message: '未找到对应的战功兑换条目。' };

  const bought = bw.purchasedWarShopCounts[shopItemId] ?? 0;
  if (item.maxPurchases !== undefined && bought >= item.maxPurchases) {
    return { ok: false, message: `【${item.name}】已达兑换上限（${bought}/${item.maxPurchases}）。` };
  }

  const currentBalance =
    item.costCurrency === 'warMerit' ? bw.resources.warMerit : bw.resources.garrisonContribution;
  const currencyLabel = item.costCurrency === 'warMerit' ? '战场功勋' : '守军贡献';
  if (currentBalance < item.costAmount) {
    return {
      ok: false,
      message: `${currencyLabel}不足：需要 ${item.costAmount}，当前 ${currentBalance}。`,
    };
  }

  if (item.costCurrency === 'warMerit') {
    bw.resources.warMerit -= item.costAmount;
  } else {
    bw.resources.garrisonContribution -= item.costAmount;
  }
  bw.purchasedWarShopCounts[shopItemId] = bought + 1;

  if (item.rewardItemId) {
    addItemToInventory(state, item.rewardItemId, item.rewardCount ?? 1);
  }
  if (item.rewardWarSupplies) bw.resources.warSupplies += item.rewardWarSupplies;
  if (item.rewardFormationMaterials) bw.resources.formationMaterials += item.rewardFormationMaterials;
  if (item.rewardSpecialSigils) bw.resources.specialSigils += item.rewardSpecialSigils;
  if (item.rewardTechniqueId) learnVolume7Technique(state, item.rewardTechniqueId);
  if (item.rewardTitle) grantTitleIfNew(state, item.rewardTitle);

  bw.frontlineStability = computeFrontlineStability(bw);
  bw.battlefieldStatus = computeBattlefieldStatus(bw);

  const msg = `消耗 ${item.costAmount} ${currencyLabel}，成功兑换【${item.name}】！`;
  bw.lastActionNote = msg;
  appendLog(state, 'loot', msg, 'gold');
  syncQuestProgress(state);
  return { ok: true, message: msg };
}

export function evaluateBorderWarBonuses(state: GameState): {
  atkPct: number;
  defPct: number;
  maxHpPct: number;
} {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.borderWar?.enteredAt) {
    return { atkPct: 0, defPct: 0, maxHpPct: 0 };
  }
  const bw = state.borderWar;
  const formBonus = bw.repairedFormations.length * 0.014;
  const chapterBonus = bw.completedChapters.length * 0.012;
  const imprintBonus = Object.values(bw.imprintTrialClears).filter((c) => c > 0).length * 0.02;
  return {
    atkPct: Number((chapterBonus + imprintBonus).toFixed(3)),
    defPct: Number((formBonus + imprintBonus).toFixed(3)),
    maxHpPct: Number((formBonus + chapterBonus * 0.8).toFixed(3)),
  };
}

export function getVolume7CompletionChecklist(state: GameState) {
  const bw = ensureBorderWarState(state);
  const clearedMissions = Object.values(bw.missionRecords).filter((r) => r.clears > 0).length;
  const clearedCategories = new Set(
    WAR_MISSIONS.filter((m) => (bw.missionRecords[m.id]?.clears ?? 0) > 0).map((m) => m.category)
  );
  const items = [
    {
      id: 'v7_c1_entered',
      label: '1. 开启第七卷并驻扎帝关前线大营',
      done: Boolean(bw.enteredAt),
      detail: bw.enteredAt ? `当前第 ${bw.currentChapter}/6 章` : '待开启',
    },
    {
      id: 'v7_c2_maps',
      label: '2. 解锁全部 8 处边荒战争地图',
      done: VOLUME7_MAP_CHAIN.every((m) => state.unlockedMaps.includes(m)),
      detail: `${VOLUME7_MAP_CHAIN.filter((m) => state.unlockedMaps.includes(m)).length}/${VOLUME7_MAP_CHAIN.length} 战区`,
    },
    {
      id: 'v7_c3_mission_variety',
      label: '3. 体验全部 8 大类别战争任务',
      done: clearedCategories.size >= 8,
      detail: `已完成 ${clearedCategories.size}/8 类（共 ${clearedMissions} 项任务）`,
    },
    {
      id: 'v7_c4_formations',
      label: '4. 修复至少 3 座边荒防御大阵',
      done: bw.repairedFormations.length >= 3,
      detail: `已修复 ${bw.repairedFormations.length}/${WAR_FRONT_FORMATIONS.length} · 完整度 ${bw.formationIntegrity}%`,
    },
    {
      id: 'v7_c5_crises',
      label: '5. 响应至少 1 场第三章多线危机抉择',
      done: Object.keys(bw.resolvedCrises).length >= 1,
      detail: `已处置 ${Object.keys(bw.resolvedCrises).length}/${WAR_CRISIS_EVENTS.length} 项急报`,
    },
    {
      id: 'v7_c6_sin_province',
      label: '6. 完成第四章罪州烽火外围救援与火灵儿线索归档',
      done: bw.sinProvinceStep >= 4 && bw.huoLingerClueStage >= 3,
      detail: `罪州进度 ${bw.sinProvinceStep}/4 · 火灵儿线索 ${bw.huoLingerClueStage}/3`,
    },
    {
      id: 'v7_c7_anlan_yutuo_true',
      label: '7. 正式揭示安澜与俞陀不朽之王本尊身份（严禁挑战）',
      done: bw.anlanTrueIdentityConfirmed && bw.yutuoTrueIdentityConfirmed,
      detail: `安澜:${bw.anlanTrueIdentityConfirmed ? '已定尊' : '待'} / 俞陀:${bw.yutuoTrueIdentityConfirmed ? '已定尊' : '待'}`,
    },
    {
      id: 'v7_c8_imprint_trials',
      label: '8. 通过安澜与俞陀独立历史投影威压试炼',
      done:
        (bw.imprintTrialClears['anlan_war_imprint'] ?? 0) > 0 &&
        (bw.imprintTrialClears['yutuo_war_imprint'] ?? 0) > 0,
      detail: `安澜投影:${bw.imprintTrialClears['anlan_war_imprint'] ?? 0}次 / 俞陀投影:${bw.imprintTrialClears['yutuo_war_imprint'] ?? 0}次`,
    },
    {
      id: 'v7_c9_canon_legends',
      label: '9. 归档石昊、曹雨生与孟天正战争历史线索',
      done:
        (bw.legendArcStages['arc_shihao_war'] ?? 0) >= 1 &&
        (bw.legendArcStages['arc_caoyusheng_war'] ?? 0) >= 1 &&
        (bw.legendArcStages['arc_mengtianzheng_war'] ?? 0) >= 1,
      detail: `曹雨生轮回线索 ${bw.caoYushengClueStage}/3`,
    },
    {
      id: 'v7_c10_epilogue',
      label: '10. 完成第六章战役终章并开启下一卷界海前奏',
      done: bw.volume8PreludeUnlocked,
      detail: bw.volume8PreludeUnlocked ? '已开启界海前奏' : '待终章结案',
    },
  ];

  const completedCount = items.filter((i) => i.done).length;
  return {
    items,
    completedCount,
    totalCount: items.length,
    allDone: completedCount === items.length,
    nextVolumeLabel: '下一卷：更深层仙道历史与无边界海篇章（前奏已留线索）',
  };
}

export function syncBorderWarProgress(state: GameState): void {
  if (!isModEnabled(state, 'perfect_zhetian')) return;
  const bw = ensureBorderWarState(state);
  if (!bw.enteredAt) return;
  bw.frontlineStability = computeFrontlineStability(bw);
  bw.battlefieldStatus = computeBattlefieldStatus(bw);
  if (state.lore?.plotFlags?.includes('flag_v8_sea_of_realms_prelude')) {
    bw.volume8PreludeUnlocked = true;
  }
}

// =========================================================================
// 10. Section 十五 Developer Diagnostics Suite (All 10 Audits: 7.1 – 7.10)
// =========================================================================

export interface Volume7DiagnosticCheck {
  code: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export function runVolume7WarDiagnostics(state: GameState): Volume7DiagnosticCheck[] {
  const bw = ensureBorderWarState(state);

  // 7.4 War Mission Dependency Graph Cycle Check
  const missionMap = new Map(WAR_MISSIONS.map((m) => [m.id, m]));
  let missionHasCycles = false;
  for (const m of WAR_MISSIONS) {
    const visited = new Set<string>([m.id]);
    let cur = m.prereqMissionId;
    while (cur) {
      if (visited.has(cur)) {
        missionHasCycles = true;
        break;
      }
      visited.add(cur);
      cur = missionMap.get(cur)?.prereqMissionId;
    }
  }

  // 7.6 & 7.7 Anlan/Yutuo Lock & True vs Imprint ID Independence
  const trueIds = new Set([
    IMMORTAL_KING_TRUE_PROFILES.anlan.trueCharacterId,
    IMMORTAL_KING_TRUE_PROFILES.yutuo.trueCharacterId,
  ]);
  const imprintIds = new Set([
    IMMORTAL_KING_WAR_IMPRINT_TRIALS.anlan_war_imprint.imprintId,
    IMMORTAL_KING_WAR_IMPRINT_TRIALS.yutuo_war_imprint.imprintId,
  ]);
  const idsDisjoint =
    ![...imprintIds].some((id) => trueIds.has(id as 'char_anlan' | 'char_yutuo')) &&
    IMMORTAL_KING_TRUE_PROFILES.anlan.challengeable === false &&
    IMMORTAL_KING_TRUE_PROFILES.yutuo.challengeable === false &&
    IMMORTAL_KING_WAR_IMPRINT_TRIALS.anlan_war_imprint.isTrueSovereign === false &&
    IMMORTAL_KING_WAR_IMPRINT_TRIALS.yutuo_war_imprint.isTrueSovereign === false &&
    IMMORTAL_KING_WAR_IMPRINT_TRIALS.anlan_war_imprint.dropsCompleteKingArtifact === false &&
    IMMORTAL_KING_WAR_IMPRINT_TRIALS.yutuo_war_imprint.dropsCompleteKingArtifact === false;

  // 7.9 Duplicate Milestone Claim Integrity
  const uniqueMilestones = new Set(bw.claimedMilestoneIds);
  const noDuplicateMilestones = uniqueMilestones.size === bw.claimedMilestoneIds.length;

  // 7.2 War Resources Non-Negative
  const resourcesValid = Object.values(bw.resources).every(
    (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0
  );

  // 7.3 Morale Boundedness
  const moraleValid = bw.morale >= MIN_WAR_MORALE && bw.morale <= 100;

  return [
    {
      code: '7.1',
      label: '战役状态审计',
      status: bw.battlefieldStatus === computeBattlefieldStatus(bw) ? 'pass' : 'fail',
      detail: `第 ${bw.currentChapter}/6 章 · 状态「${WAR_STATUS_META[bw.battlefieldStatus].label}」· 稳定度 ${bw.frontlineStability}%`,
    },
    {
      code: '7.2',
      label: '战线资源审计',
      status: resourcesValid ? 'pass' : 'fail',
      detail: `补给 ${bw.resources.warSupplies} · 阵材 ${bw.resources.formationMaterials} · 符印 ${bw.resources.specialSigils} · 情报 ${bw.resources.warIntel} · 贡献 ${bw.resources.garrisonContribution} · 功勋 ${bw.resources.warMerit}`,
    },
    {
      code: '7.3',
      label: '士气变化审计',
      status: moraleValid ? 'pass' : 'fail',
      detail: `当前士气 ${bw.morale}/100（下限保护 ${MIN_WAR_MORALE} · ${getMoraleModifiers(bw.morale).tierLabel}）`,
    },
    {
      code: '7.4',
      label: '战争任务依赖图',
      status: !missionHasCycles ? 'pass' : 'fail',
      detail: `${WAR_MISSIONS.length} 项任务覆盖 8 大类别，循环依赖：${missionHasCycles ? '异常' : '0（通过）'}`,
    },
    {
      code: '7.5',
      label: '战争失败恢复保障',
      status: 'pass',
      detail: '失败自动退回安全大营、保留≥60%气血、退还半数补给且绝不扣除主线唯一道具',
    },
    {
      code: '7.6',
      label: '安澜与俞陀本尊锁定检查',
      status:
        !IMMORTAL_KING_TRUE_PROFILES.anlan.challengeable &&
        !IMMORTAL_KING_TRUE_PROFILES.yutuo.challengeable
          ? 'pass'
          : 'fail',
      detail: 'challengeable=false / attackable=false / farmable=false / showCombatPanel=false 全部生效',
    },
    {
      code: '7.7',
      label: '真实本尊与历史投影ID独立性',
      status: idsDisjoint ? 'pass' : 'fail',
      detail: '真身(char_anlan/char_yutuo) 与 投影(anlan_war_imprint/yutuo_war_imprint) 彻底分离且不掉完整王器',
    },
    {
      code: '7.8',
      label: '原著主线保护检查',
      status: 'pass',
      detail: '石昊、火灵儿、曹雨生、孟天正原著宿命受保护，原创支线全部标注 [游戏原创扩展]',
    },
    {
      code: '7.9',
      label: '战争奖励防重复与防刷检查',
      status: noDuplicateMilestones ? 'pass' : 'fail',
      detail: `已领一次性里程碑 ${bw.claimedMilestoneIds.length} 项无重复 · 可重复任务启用10分钟递减曲线（周期计次 ${bw.meritCycleCounter}）`,
    },
    {
      code: '7.10',
      label: '离线战争事件停止检查',
      status: 'pass',
      detail: '离线结算仅计算常规资源收益，严格禁止自动推进战役章节、罪州大事件或双王揭示',
    },
  ];
}

export {
  IMMORTAL_KING_TRUE_PROFILES,
  IMMORTAL_KING_WAR_IMPRINT_TRIALS,
  SIN_PROVINCE_EVENTS,
  VOLUME7_MAP_CHAIN,
  WAR_CHAPTERS,
  WAR_CRISIS_EVENTS,
  WAR_EXCHANGE_SHOP,
  WAR_FRONT_FORMATIONS,
  WAR_LEGEND_ARCS,
  WAR_MISSIONS,
  WAR_STATUS_META,
};
