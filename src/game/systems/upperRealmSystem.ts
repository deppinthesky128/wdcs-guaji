import { ITEMS } from '../data/items';
import {
  ACADEMY_MENTORS,
  ACADEMY_QUESTS,
  ACADEMY_RANKS,
  ACADEMY_SHOP_ITEMS,
  ACADEMY_ZONES,
  GENIUS_COMPETITION_EVENTS,
  UPPER_DIPLOMATIC_CHOICES,
  UPPER_FACTION_COMMISSIONS,
  UPPER_FACTION_SHOP_ITEMS,
  UPPER_FACTIONS,
  UPPER_STYLE_SYNERGIES,
} from '../data/upperRealmSystemsData';
import {
  VOLUME4_ALL_MAP_CHAIN,
  VOLUME4_MAPS,
  VOLUME4_PROVINCE_BLUEPRINTS,
  VOLUME4_TECHNIQUES,
  VOLUME4_XIANGU_BLUEPRINTS,
} from '../data/upperRealmWorldData';
import {
  CombatStyleId,
  FactionStandingTier,
  GameState,
  UpperFactionProgress,
  UpperRealmState,
  UpperStyleSynergyDef,
} from '../types';
import { ensureCombatBuildState } from './combatBuildSystem';
import {
  addItemToInventory,
  getItemCount,
  removeItemFromInventory,
} from './inventorySystem';
import { isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { appendLog, syncQuestProgress } from './questSystem';
import { computeDerivedStats } from './statsSystem';
import { ensureTalentsState } from './talentsSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

export const STANDING_ORDER: FactionStandingTier[] = [
  'hostile',
  'wary',
  'neutral',
  'friendly',
  'trusted',
  'honored',
];

export const STANDING_META: Record<
  FactionStandingTier,
  { label: string; minRep: number; colorClass: string }
> = {
  hostile: { label: '敌对', minRep: -9999, colorClass: 'text-rose-400' },
  wary: { label: '戒备', minRep: -200, colorClass: 'text-amber-400' },
  neutral: { label: '中立', minRep: 0, colorClass: 'text-stone-300' },
  friendly: { label: '友善', minRep: 200, colorClass: 'text-emerald-400' },
  trusted: { label: '信赖', minRep: 500, colorClass: 'text-sky-400' },
  honored: { label: '尊崇客卿', minRep: 1000, colorClass: 'text-amber-300' },
};

export function getFactionStandingTier(reputation: number): FactionStandingTier {
  if (reputation < -200) return 'hostile';
  if (reputation < 0) return 'wary';
  if (reputation < 200) return 'neutral';
  if (reputation < 500) return 'friendly';
  if (reputation < 1000) return 'trusted';
  return 'honored';
}

function buildInitialFactions(): Record<string, UpperFactionProgress> {
  const result: Record<string, UpperFactionProgress> = {};
  for (const fac of UPPER_FACTIONS) {
    result[fac.id] = {
      reputation: fac.initialReputation,
      contribution: 0,
      commissionsCompleted: 0,
      purchasedShopCounts: {},
      grantedMapPermits: [],
      trialCleared: false,
    };
  }
  return result;
}

export function createInitialUpperRealmState(): UpperRealmState {
  return {
    enteredAt: null,
    discoveredProvinces: [],
    academy: {
      admitted: false,
      admittedAt: null,
      rankIndex: 0,
      contribution: 0,
      evaluationScore: 0,
      selectedMentorId: null,
      visitedZones: [],
      completedQuests: [],
      questRunCounts: {},
      purchasedShopCounts: {},
      trialRank: 100,
      bestTrialScore: 0,
    },
    factions: buildInitialFactions(),
    diplomaticChoicesMade: {},
    competitionPoints: 0,
    competitionRecords: {},
    yuechanQingyiResonance: 0,
    caoYushengReincarnationClues: [],
    skyHornAntTrialStage: 0,
  };
}

export function cloneUpperRealmState(src?: UpperRealmState): UpperRealmState {
  const base = createInitialUpperRealmState();
  if (!src) return base;
  const mergedFactions: Record<string, UpperFactionProgress> = { ...base.factions };
  if (src.factions) {
    for (const [fid, fprog] of Object.entries(src.factions)) {
      mergedFactions[fid] = {
        reputation: fprog.reputation ?? 0,
        contribution: fprog.contribution ?? 0,
        commissionsCompleted: fprog.commissionsCompleted ?? 0,
        purchasedShopCounts: { ...(fprog.purchasedShopCounts ?? {}) },
        grantedMapPermits: Array.isArray(fprog.grantedMapPermits) ? [...fprog.grantedMapPermits] : [],
        trialCleared: Boolean(fprog.trialCleared),
      };
    }
  }
  return JSON.parse(
    JSON.stringify({
      ...base,
      ...src,
      discoveredProvinces: Array.isArray(src.discoveredProvinces) ? src.discoveredProvinces : [],
      academy: {
        ...base.academy,
        ...(src.academy ?? {}),
        visitedZones: Array.isArray(src.academy?.visitedZones) ? src.academy.visitedZones : [],
        completedQuests: Array.isArray(src.academy?.completedQuests) ? src.academy.completedQuests : [],
        questRunCounts: src.academy?.questRunCounts ?? {},
        purchasedShopCounts: src.academy?.purchasedShopCounts ?? {},
      },
      factions: mergedFactions,
      diplomaticChoicesMade: src.diplomaticChoicesMade ?? {},
      competitionRecords: src.competitionRecords ?? {},
      caoYushengReincarnationClues: Array.isArray(src.caoYushengReincarnationClues)
        ? src.caoYushengReincarnationClues
        : [],
    })
  );
}

export function ensureUpperRealmState(state: GameState): UpperRealmState {
  if (!state.upperRealm) {
    state.upperRealm = createInitialUpperRealmState();
  }
  for (const fac of UPPER_FACTIONS) {
    if (!state.upperRealm.factions[fac.id]) {
      state.upperRealm.factions[fac.id] = {
        reputation: fac.initialReputation,
        contribution: 0,
        commissionsCompleted: 0,
        purchasedShopCounts: {},
        grantedMapPermits: [],
        trialCleared: false,
      };
    }
  }
  return state.upperRealm;
}

function learnModTechnique(state: GameState, techniqueId: string): boolean {
  if (!VOLUME4_TECHNIQUES[techniqueId]) return false;
  if (!state.techniques[techniqueId]) {
    state.techniques[techniqueId] = {
      id: techniqueId,
      level: 1,
      proficiency: 0,
      equipped: false,
    };
  }
  if (!state.codex.techniques.includes(techniqueId)) {
    state.codex.techniques.push(techniqueId);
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

function boostUnlockedTalentsComprehension(state: GameState, pct: number): number {
  if (pct <= 0) return 0;
  ensureTalentsState(state);
  let boosted = 0;
  for (const entry of Object.values(state.talents.entries)) {
    if (entry.unlocked && entry.comprehension < 100) {
      entry.comprehension = Math.min(100, entry.comprehension + pct);
      boosted += 1;
    }
  }
  return boosted;
}

// =========================================================================
// 1. Entry Gate & Sync into Three Thousand Dao Provinces
// =========================================================================

export interface UpperRealmCheckResult {
  eligible: boolean;
  checks: { label: string; met: boolean; detail: string }[];
}

export function checkUpperRealmEntry(state: GameState): UpperRealmCheckResult {
  const modActive = isModEnabled(state, 'perfect_zhetian');
  const flags = new Set(state.lore?.plotFlags ?? []);
  const vgrCleared = state.virtualGodRealm?.clearedTrials?.length ?? 0;

  const realmMet = state.realmIndex >= 19; // 合体期及以上
  const kunpengMet =
    Boolean(state.tenFiends?.qualified) ||
    (state.tenFiends?.entries?.kunpeng?.stage ?? 0) >= 1 ||
    flags.has('flag_v2_kunpeng_trial_cleared');
  const lowerEightMet =
    flags.has('flag_r3_xuan_cleared') ||
    flags.has('flag_v3_eight_regions_cleared') ||
    state.defeatedBosses.includes('boss_r3_xuan_lord');
  const vgrMet = vgrCleared >= 2 || Boolean(state.virtualGodRealm?.enteredAt && vgrCleared >= 1);

  const checks = [
    {
      label: '《完美世界 × 遮天》扩展 Mod',
      met: modActive,
      detail: modActive ? '已启用' : '需在系统设置中开启 Mod',
    },
    {
      label: '境界根基 ≥ 合体期·初期',
      met: realmMet,
      detail: realmMet ? '已达标（合体期及以上）' : '需突破至合体期方能承受上界十倍灵压',
    },
    {
      label: '下界八域核心探索通关（玄域·太玄天门）',
      met: lowerEightMet,
      detail: lowerEightMet ? '已打通跨界古通道' : '需完成第三卷下界八域终站【玄域】探索',
    },
    {
      label: '北海鲲鹏传承印记',
      met: kunpengMet,
      detail: kunpengMet ? '已获鲲鹏传承印记' : '需完成第二卷北海鲲鹏巢传承试炼',
    },
    {
      label: '虚神界主要试炼印证（≥2项试炼）',
      met: vgrMet,
      detail: `当前已通关 ${vgrCleared}/2 项虚神界试炼`,
    },
  ];

  return {
    eligible: checks.every((c) => c.met),
    checks,
  };
}

export function enterUpperRealm(state: GameState): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '进入三千道州');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const check = checkUpperRealmEntry(state);
  if (!check.eligible) {
    const missing = check.checks.filter((c) => !c.met).map((c) => c.label).join('、');
    return { ok: false, message: `尚未满足登临上界条件，缺少：${missing}` };
  }

  const ur = ensureUpperRealmState(state);
  if (!ur.enteredAt) {
    ur.enteredAt = Date.now();
  }
  grantPlotFlag(state, 'flag_v4_upper_realm_entered');
  if (!state.lore.unlockedEras.includes('luan_gu_three_thousand')) {
    state.lore.unlockedEras.push('luan_gu_three_thousand');
  }
  if (!state.unlockedMaps.includes('upper_ascension_gate')) {
    state.unlockedMaps.push('upper_ascension_gate');
  }
  if (!state.exploration.discoveredMaps.includes('upper_ascension_gate')) {
    state.exploration.discoveredMaps.push('upper_ascension_gate');
  }
  if (!ur.discoveredProvinces.includes('upper_ascension_gate')) {
    ur.discoveredProvinces.push('upper_ascension_gate');
  }

  syncUpperRealmProgress(state);
  syncQuestProgress(state);
  ur.lastActionNote = '已通过跨界古通道踏入【三千道州·上界接引古殿】，第四卷正式开启！';
  appendLog(state, 'quest', '【第四卷开启】穿越太玄天门跨界古路，你正式踏入浩瀚无垠的「三千道州」！', 'gold');
  return { ok: true, message: ur.lastActionNote };
}

export function syncUpperRealmProgress(state: GameState): void {
  if (!isModEnabled(state, 'perfect_zhetian')) return;
  const ur = ensureUpperRealmState(state);
  const flags = new Set(state.lore?.plotFlags ?? []);

  if (ur.enteredAt && !flags.has('flag_v4_upper_realm_entered')) {
    grantPlotFlag(state, 'flag_v4_upper_realm_entered');
    flags.add('flag_v4_upper_realm_entered');
  }

  // Unlock maps whose prerequisites are met
  const allBlueprints = [...VOLUME4_PROVINCE_BLUEPRINTS, ...VOLUME4_XIANGU_BLUEPRINTS];
  for (const bp of allBlueprints) {
    if (flags.has(bp.prereqFlag) && state.realmIndex >= bp.realmIndex) {
      if (!state.unlockedMaps.includes(bp.id)) {
        state.unlockedMaps.push(bp.id);
      }
      if (!state.exploration.discoveredMaps.includes(bp.id)) {
        state.exploration.discoveredMaps.push(bp.id);
      }
      if (!ur.discoveredProvinces.includes(bp.id)) {
        ur.discoveredProvinces.push(bp.id);
      }
    }
  }

  // Auto-record Cao Yusheng clue when discovered in lore
  if (
    state.lore.discoveredClues.includes('clue_v4_clan_cao_reincarnation') &&
    !ur.caoYushengReincarnationClues.includes('clue_v4_clan_cao_reincarnation')
  ) {
    ur.caoYushengReincarnationClues.push('clue_v4_clan_cao_reincarnation');
  }

  // Update Academy Rank based on contribution + evaluation
  if (ur.academy.admitted) {
    let bestRank = 0;
    for (const r of ACADEMY_RANKS) {
      if (
        ur.academy.contribution >= r.minContribution &&
        ur.academy.evaluationScore >= r.minEvaluation
      ) {
        bestRank = r.index;
      }
    }
    ur.academy.rankIndex = Math.max(ur.academy.rankIndex, bestRank);
  }
}

// =========================================================================
// 2. Celestial Deity Academy (天神书院)
// =========================================================================

export function checkAcademyAdmission(state: GameState): UpperRealmCheckResult {
  const modActive = isModEnabled(state, 'perfect_zhetian');
  const ur = ensureUpperRealmState(state);
  const flags = new Set(state.lore?.plotFlags ?? []);
  const v4NodesDone = (state.exploration?.completedNodes ?? []).filter((id) =>
    id.startsWith('node_v4_')
  ).length;
  const compWins = Object.values(ur.competitionRecords).filter((r) => r.clears > 0).length;
  const specialCharEval =
    (ur.yuechanQingyiResonance >= 25 ? 1 : 0) +
    (ur.skyHornAntTrialStage >= 1 ? 1 : 0) +
    (ur.caoYushengReincarnationClues.length >= 1 ? 1 : 0) +
    (state.lore.discoveredClues.filter((c) => c.startsWith('clue_v4_')).length >= 2 ? 1 : 0);

  const mainProgressMet =
    Boolean(ur.enteredAt) &&
    (flags.has('flag_v4_prov_sin_cleared') || flags.has('flag_v4_academy_outer_cleared'));
  const realmMet = state.realmIndex >= 20; // 大乘期及以上
  const compMet = compWins >= 2;
  const charEvalMet = specialCharEval >= 2;
  const exploreMet = v4NodesDone >= 15;

  const checks = [
    {
      label: '上界主线进度（抵达罪州并开启书院外山）',
      met: modActive && mainProgressMet,
      detail: mainProgressMet ? '已完成罪州主线考核' : '需先完成至「罪州仙古门户」主线',
    },
    {
      label: '境界要求 ≥ 大乘期·初期',
      met: realmMet,
      detail: realmMet ? '已达标（大乘期及以上）' : '需突破至大乘期',
    },
    {
      label: '三千州天才试炼战绩（完成 ≥ 2 项赛事）',
      met: compMet,
      detail: `当前已完成 ${compWins}/2 项天才竞争赛事`,
    },
    {
      label: '特殊人物与古史评价（≥ 2 项）',
      met: charEvalMet,
      detail: `当前已达成 ${specialCharEval}/2 项人物脉络/古史印证`,
    },
    {
      label: '三千道州探索完成度（≥ 15 个上界探索节点）',
      met: exploreMet,
      detail: `当前已完成 ${v4NodesDone}/15 个第四卷探索节点`,
    },
  ];

  return {
    eligible: checks.every((c) => c.met),
    checks,
  };
}

export function enrollCelestialAcademy(state: GameState): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '加入天神书院');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const ur = ensureUpperRealmState(state);
  if (ur.academy.admitted) {
    return { ok: true, message: '你已是天神书院正式学子。' };
  }
  const check = checkAcademyAdmission(state);
  if (!check.eligible) {
    const missing = check.checks.filter((c) => !c.met).map((c) => c.label).join('、');
    return { ok: false, message: `尚未满足天神书院入院综合条件：${missing}` };
  }
  ur.academy.admitted = true;
  ur.academy.admittedAt = Date.now();
  ur.academy.contribution += 150;
  ur.academy.evaluationScore += 80;
  grantPlotFlag(state, 'flag_v4_academy_admitted');
  grantTitleIfNew(state, '天神书院学子');
  if (ur.factions.fac_celestial_academy) {
    ur.factions.fac_celestial_academy.reputation += 150;
    ur.factions.fac_celestial_academy.contribution += 150;
  }
  syncUpperRealmProgress(state);
  syncQuestProgress(state);
  ur.lastActionNote = '正式拜入【天神书院】！获赐入门贡献 +150 与称号「天神书院学子」，可自由择师不锁流派。';
  appendLog(state, 'quest', '【天神书院】经多维综合考核通过，你正式成为天神书院学子！', 'gold');
  return { ok: true, message: ur.lastActionNote };
}

export function selectAcademyMentor(
  state: GameState,
  mentorId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '择师天神书院');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '扩展 Mod 未开启。' };
  }
  const ur = ensureUpperRealmState(state);
  if (!ur.academy.admitted) {
    return { ok: false, message: '需先通过天神书院入院综合考核，方可选定讲武导师。' };
  }
  const mentor = ACADEMY_MENTORS.find((m) => m.id === mentorId);
  if (!mentor) {
    return { ok: false, message: '未找到指定书院导师。' };
  }
  ur.academy.selectedMentorId = mentor.id;
  ur.lastActionNote = `已拜入【${mentor.name}（${mentor.title}）】门下研习，随时可自由改换其他流派导师！`;
  appendLog(state, 'system', `【天神书院】拜师切换：${mentor.name}（${mentor.bonusSummary}）`, 'jade');
  return { ok: true, message: ur.lastActionNote };
}

export function visitAcademyZone(
  state: GameState,
  zoneId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '参访天神书院区域');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const ur = ensureUpperRealmState(state);
  if (!ur.academy.admitted) {
    return { ok: false, message: '请先正式入学天神书院。' };
  }
  const zone = ACADEMY_ZONES.find((z) => z.id === zoneId);
  if (!zone) return { ok: false, message: '未找到书院区域。' };
  if (ur.academy.rankIndex < zone.reqRankIndex) {
    const reqRankName = ACADEMY_RANKS[zone.reqRankIndex]?.name ?? '更高阶';
    return { ok: false, message: `需达到书院位阶【${reqRankName}】方可进入「${zone.name}」。` };
  }

  const firstVisit = !ur.academy.visitedZones.includes(zone.id);
  if (firstVisit) {
    ur.academy.visitedZones.push(zone.id);
    ur.academy.contribution += zone.rewardContribution;
    ur.academy.evaluationScore += Math.round(zone.rewardContribution * 0.7);
    state.cultivationXp += zone.rewardCultivationXp;
    if (zone.id === 'acad_elder_quarter') {
      grantPlotFlag(state, 'flag_v4_academy_elder_quarter_visited');
    }
    if (zone.id === 'acad_core_inheritance') {
      grantPlotFlag(state, 'flag_v4_academy_core_stele_visited');
    }
    syncUpperRealmProgress(state);
    syncQuestProgress(state);
    ur.lastActionNote = `首次踏访【${zone.name}】：${zone.dailyFocusLabel}！书院贡献 +${zone.rewardContribution}，修为 +${zone.rewardCultivationXp.toLocaleString()}。`;
    appendLog(state, 'quest', `【天神书院】${ur.lastActionNote}`, 'jade');
    return { ok: true, message: ur.lastActionNote };
  }

  // Repeat study grants steady modest study gain up to anti-farm cap
  if (ur.academy.contribution >= 2000) {
    ur.lastActionNote = `在【${zone.name}】温故知新：常规研习贡献已达上限（2000），请通过书院任务与天骄试炼获取更多贡献。`;
    return { ok: true, message: ur.lastActionNote };
  }
  const repeatContrib = Math.max(15, Math.round(zone.rewardContribution * 0.25));
  const repeatXp = Math.round(zone.rewardCultivationXp * 0.2);
  ur.academy.contribution += repeatContrib;
  ur.academy.evaluationScore += 12;
  state.cultivationXp += repeatXp;
  syncUpperRealmProgress(state);
  ur.lastActionNote = `在【${zone.name}】潜心研习：贡献 +${repeatContrib}，修为 +${repeatXp.toLocaleString()}。`;
  return { ok: true, message: ur.lastActionNote };
}

export function completeAcademyQuest(
  state: GameState,
  questId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '完成天神书院历练');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const ur = ensureUpperRealmState(state);
  if (!ur.academy.admitted) return { ok: false, message: '请先正式入学天神书院。' };
  const quest = ACADEMY_QUESTS.find((q) => q.id === questId);
  if (!quest) return { ok: false, message: '未找到书院任务。' };
  if (!quest.repeatable && ur.academy.completedQuests.includes(quest.id)) {
    return { ok: false, message: '该书院任务已完成。' };
  }
  if (ur.academy.rankIndex < quest.reqRankIndex) {
    return { ok: false, message: `需达到【${ACADEMY_RANKS[quest.reqRankIndex]?.name}】方可接取。` };
  }

  if (quest.reqKills) {
    const kills = state.codex.monsters[quest.reqKills.monsterId] ?? 0;
    if (kills < quest.reqKills.count) {
      return { ok: false, message: `需击杀目标 ${kills}/${quest.reqKills.count}。` };
    }
  }
  if (quest.reqNodes) {
    const done = new Set(state.exploration.completedNodes);
    const missingNode = quest.reqNodes.find((n) => !done.has(n));
    if (missingNode) {
      return { ok: false, message: '前置仙古/书院探索节点尚未完成。' };
    }
  }
  if (quest.reqCompetitionWins) {
    const wins = Object.values(ur.competitionRecords).filter((r) => r.clears > 0).length;
    if (wins < quest.reqCompetitionWins) {
      return { ok: false, message: `需完成至少 ${quest.reqCompetitionWins} 项不同天才赛事（当前 ${wins}）。` };
    }
  }
  if (quest.reqItems) {
    for (const req of quest.reqItems) {
      if (getItemCount(state, req.itemId) < req.count) {
        const name = ITEMS[req.itemId]?.name ?? req.itemId;
        return { ok: false, message: `缺少任务材料【${name}】×${req.count}。` };
      }
    }
    for (const req of quest.reqItems) {
      if (req.consume) removeItemFromInventory(state, req.itemId, req.count);
    }
  }

  if (!ur.academy.completedQuests.includes(quest.id)) {
    ur.academy.completedQuests.push(quest.id);
  }
  ur.academy.questRunCounts[quest.id] = (ur.academy.questRunCounts[quest.id] ?? 0) + 1;
  ur.academy.contribution += quest.rewardContribution;
  ur.academy.evaluationScore += quest.rewardEvaluation;
  state.cultivationXp += quest.rewardCultivationXp;
  if (quest.rewardItems) {
    for (const it of quest.rewardItems) {
      addItemToInventory(state, it.itemId, it.count);
    }
  }
  if (quest.rewardPlotFlag) {
    grantPlotFlag(state, quest.rewardPlotFlag);
  }
  syncUpperRealmProgress(state);
  syncQuestProgress(state);
  ur.lastActionNote = `完成书院任务【${quest.title}】！贡献 +${quest.rewardContribution}，评估 +${quest.rewardEvaluation}。`;
  appendLog(state, 'quest', `【天神书院】${ur.lastActionNote}`, 'gold');
  return { ok: true, message: ur.lastActionNote };
}

export function purchaseAcademyShopItem(
  state: GameState,
  shopId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '购买书院宝库物品');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const ur = ensureUpperRealmState(state);
  if (!ur.academy.admitted) return { ok: false, message: '请先正式入学天神书院。' };
  const item = ACADEMY_SHOP_ITEMS.find((i) => i.id === shopId);
  if (!item) return { ok: false, message: '未找到藏经阁兑换项。' };
  if (ur.academy.rankIndex < item.reqRankIndex) {
    return { ok: false, message: `需达到【${ACADEMY_RANKS[item.reqRankIndex]?.name}】方可兑换。` };
  }
  const bought = ur.academy.purchasedShopCounts[item.id] ?? 0;
  if (item.maxPurchases && bought >= item.maxPurchases) {
    return { ok: false, message: '该藏经阁珍品已达兑换上限。' };
  }
  if (ur.academy.contribution < item.costContribution) {
    return { ok: false, message: `书院贡献不足（需 ${item.costContribution}，当前 ${ur.academy.contribution}）。` };
  }

  ur.academy.contribution -= item.costContribution;
  ur.academy.purchasedShopCounts[item.id] = bought + 1;

  if (item.rewardTechniqueId) {
    learnModTechnique(state, item.rewardTechniqueId);
  }
  if (item.rewardItemId) {
    addItemToInventory(state, item.rewardItemId, item.rewardCount ?? 1);
  }
  if (item.comprehensionBoostPct) {
    boostUnlockedTalentsComprehension(state, item.comprehensionBoostPct);
  }
  if (item.rewardPlotFlag) {
    grantPlotFlag(state, item.rewardPlotFlag);
  }

  ur.lastActionNote = `于天神书院藏经阁兑换【${item.name}】成功！`;
  appendLog(state, 'loot', `【天神书院】${ur.lastActionNote}`, 'gold');
  syncQuestProgress(state);
  return { ok: true, message: ur.lastActionNote };
}

export function challengeAcademyRanking(
  state: GameState
): { ok: boolean; newRank: number; score: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '挑战天神书院榜');
  if (!writeGate.allowed) {
    return { ok: false, newRank: 100, score: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const ur = ensureUpperRealmState(state);
  if (!ur.academy.admitted) {
    return { ok: false, newRank: 100, score: 0, message: '请先正式入学天神书院。' };
  }
  const stats = computeDerivedStats(state);
  const syn = evaluateActiveUpperSynergies(state);
  const synBonus = syn.activeSynergies.length * 140;
  const rawScore = Math.round(
    Math.min(1200, Math.log10(Math.max(1000, stats.combatPower)) * 120) +
      ur.academy.visitedZones.length * 28 +
      ur.academy.completedQuests.length * 45 +
      Object.keys(ur.competitionRecords).length * 40 +
      synBonus
  );
  const computedRank = Math.max(1, Math.min(100, Math.round(101 - rawScore / 13.5)));
  const improved = computedRank < ur.academy.trialRank;
  ur.academy.trialRank = Math.min(ur.academy.trialRank, computedRank);
  ur.academy.bestTrialScore = Math.max(ur.academy.bestTrialScore, rawScore);
  const contribAward = improved ? 120 : ur.academy.contribution >= 2000 ? 0 : 40;
  const evalAward = improved ? 90 : ur.academy.contribution >= 2000 ? 0 : 25;
  ur.academy.contribution += contribAward;
  ur.academy.evaluationScore += evalAward;
  if (ur.academy.trialRank <= 10) {
    grantTitleIfNew(state, '天神书院十强天骄');
  }
  syncUpperRealmProgress(state);
  const msg = improved
    ? `星辰试炼台斩获 ${rawScore} 分！你的书院试炼排名跃升至第 ${ur.academy.trialRank} 名！`
    : contribAward > 0
      ? `星辰试炼台录得 ${rawScore} 分（当前最佳排名第 ${ur.academy.trialRank} 名），获贡献 +${contribAward}。`
      : `星辰试炼台录得 ${rawScore} 分（当前最佳排名第 ${ur.academy.trialRank} 名；未破纪录且常规演武贡献已达上限）。`;
  ur.lastActionNote = msg;
  appendLog(state, 'combat', `【天神书院试炼场】${msg}`, improved ? 'gold' : 'jade');
  return { ok: true, newRank: ur.academy.trialRank, score: rawScore, message: msg };
}

// =========================================================================
// 3. Upper Realm Factions, Commissions, Diplomacy & Shops
// =========================================================================

export function completeFactionCommission(
  state: GameState,
  commissionId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '完成上界势力委托');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '扩展 Mod 未开启。' };
  }
  const ur = ensureUpperRealmState(state);
  if (!ur.enteredAt) return { ok: false, message: '需先踏入三千道州方可接取道统委托。' };

  const comm = UPPER_FACTION_COMMISSIONS.find((c) => c.id === commissionId);
  if (!comm) return { ok: false, message: '未找到指定势力委托。' };

  if (comm.reqKills) {
    const kills = state.codex.monsters[comm.reqKills.monsterId] ?? 0;
    if (kills < comm.reqKills.count) {
      return { ok: false, message: `讨伐进度不足（${kills}/${comm.reqKills.count}）。` };
    }
  }
  if (comm.reqItems) {
    for (const req of comm.reqItems) {
      if (getItemCount(state, req.itemId) < req.count) {
        const name = ITEMS[req.itemId]?.name ?? req.itemId;
        return { ok: false, message: `缺少委托灵材【${name}】×${req.count}。` };
      }
    }
    for (const req of comm.reqItems) {
      if (req.consume) removeItemFromInventory(state, req.itemId, req.count);
    }
  }

  const prog = ur.factions[comm.factionId];
  prog.reputation += comm.rewardReputation;
  prog.contribution += comm.rewardContribution;
  prog.commissionsCompleted += 1;
  state.copper += comm.rewardCopper;
  state.cultivationXp += comm.rewardCultivationXp;
  if (comm.rewardItems) {
    for (const it of comm.rewardItems) {
      addItemToInventory(state, it.itemId, it.count);
    }
  }
  if (comm.rippleEffects) {
    for (const rip of comm.rippleEffects) {
      if (ur.factions[rip.factionId]) {
        ur.factions[rip.factionId].reputation = Math.max(
          -350,
          ur.factions[rip.factionId].reputation + rip.reputationDelta
        );
      }
    }
  }

  const facName = UPPER_FACTIONS.find((f) => f.id === comm.factionId)?.name ?? comm.factionId;
  ur.lastActionNote = `完成【${facName}】委托「${comm.title}」：声望 +${comm.rewardReputation}，贡献 +${comm.rewardContribution}！`;
  appendLog(state, 'quest', `【三千道州势力】${ur.lastActionNote}`, 'jade');
  syncQuestProgress(state);
  return { ok: true, message: ur.lastActionNote };
}

export function makeFactionDiplomaticChoice(
  state: GameState,
  choiceId: string,
  optionId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '做出上界外交抉择');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '扩展 Mod 未开启。' };
  }
  const ur = ensureUpperRealmState(state);
  if (!ur.enteredAt) return { ok: false, message: '需先踏入三千道州。' };
  if (ur.diplomaticChoicesMade[choiceId]) {
    return { ok: false, message: '该势力外交抉择已完成定案。' };
  }
  const choice = UPPER_DIPLOMATIC_CHOICES.find((c) => c.id === choiceId);
  if (!choice) return { ok: false, message: '未找到该外交事件。' };
  const opt = choice.options.find((o) => o.id === optionId);
  if (!opt) return { ok: false, message: '无效外交选项。' };

  ur.diplomaticChoicesMade[choiceId] = optionId;
  for (const [fid, delta] of Object.entries(opt.reputationChanges)) {
    if (ur.factions[fid]) {
      ur.factions[fid].reputation = Math.max(-350, ur.factions[fid].reputation + delta);
      if (delta > 0 && opt.rewardContribution) {
        ur.factions[fid].contribution += opt.rewardContribution;
      }
    }
  }
  if (opt.rewardPlotFlag) {
    grantPlotFlag(state, opt.rewardPlotFlag);
  }
  ur.lastActionNote = `外交抉择【${choice.title}】：选定「${opt.label}」。（${opt.nonSoftlockNote}）`;
  appendLog(state, 'quest', `【道统外交】${ur.lastActionNote}`, 'gold');
  syncQuestProgress(state);
  return { ok: true, message: ur.lastActionNote };
}

export function purchaseFactionShopItem(
  state: GameState,
  shopId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '购买上界势力宝库');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '扩展 Mod 未开启。' };
  }
  const ur = ensureUpperRealmState(state);
  if (!ur.enteredAt) {
    return { ok: false, message: '需先踏入三千道州方可兑换势力珍品。' };
  }
  const item = UPPER_FACTION_SHOP_ITEMS.find((s) => s.id === shopId);
  if (!item) return { ok: false, message: '未找到势力商店兑换项。' };
  const prog = ur.factions[item.factionId];
  if (!prog) return { ok: false, message: '势力档案不存在。' };

  const curTier = getFactionStandingTier(prog.reputation);
  if (STANDING_ORDER.indexOf(curTier) < STANDING_ORDER.indexOf(item.reqStanding)) {
    return {
      ok: false,
      message: `声望阶位不足，需达到【${STANDING_META[item.reqStanding].label}】。`,
    };
  }
  const bought = prog.purchasedShopCounts[item.id] ?? 0;
  if (item.maxPurchases && bought >= item.maxPurchases) {
    return { ok: false, message: '已达该珍品兑换上限。' };
  }
  if (prog.contribution < item.costContribution) {
    return { ok: false, message: `该势力贡献不足（需 ${item.costContribution}，当前 ${prog.contribution}）。` };
  }

  prog.contribution -= item.costContribution;
  prog.purchasedShopCounts[item.id] = bought + 1;
  if (item.rewardItemId) {
    addItemToInventory(state, item.rewardItemId, item.rewardCount ?? 1);
  }
  if (item.rewardTechniqueId) {
    learnModTechnique(state, item.rewardTechniqueId);
  }
  if (item.rewardMapPermitId && !prog.grantedMapPermits.includes(item.rewardMapPermitId)) {
    prog.grantedMapPermits.push(item.rewardMapPermitId);
    grantPlotFlag(state, `flag_permit_${item.rewardMapPermitId}`);
  }

  ur.lastActionNote = `成功兑换势力珍品【${item.name}】！`;
  appendLog(state, 'loot', `【势力珍宝阁】${ur.lastActionNote}`, 'gold');
  syncQuestProgress(state);
  return { ok: true, message: ur.lastActionNote };
}

// =========================================================================
// 4. Three Thousand Dao Provinces Genius Competition (7 Event Types)
// =========================================================================

export interface GeniusCompetitionResult {
  ok: boolean;
  won: boolean;
  score: number;
  rank: number;
  message: string;
}

export function runGeniusCompetitionEvent(
  state: GameState,
  eventId: string,
  answerOptionId?: string
): GeniusCompetitionResult {
  const writeGate = checkGlobalStateMutationAllowed(state, '参与三千州天骄竞争');
  if (!writeGate.allowed) {
    return { ok: false, won: false, score: 0, rank: 99, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, won: false, score: 0, rank: 99, message: '扩展 Mod 未开启。' };
  }
  const ur = ensureUpperRealmState(state);
  if (!ur.enteredAt) {
    return { ok: false, won: false, score: 0, rank: 99, message: '需先踏入三千道州方可参与天骄竞争。' };
  }
  const ev = GENIUS_COMPETITION_EVENTS.find((e) => e.id === eventId);
  if (!ev) {
    return { ok: false, won: false, score: 0, rank: 99, message: '未找到该天才竞争赛事。' };
  }
  if (state.realmIndex < ev.minRealmIndex) {
    return { ok: false, won: false, score: 0, rank: 99, message: '境界尚未达到该赛事最低要求。' };
  }

  const stats = computeDerivedStats(state);
  const build = ensureCombatBuildState(state);
  const styleId: CombatStyleId = build.activeStyleId;
  const syn = evaluateActiveUpperSynergies(state);

  // Base ratio from player combat power vs rival power
  const powerRatio = stats.combatPower / Math.max(1, ev.rivalPower);
  const styleFitBonus = ev.favoredStyles.includes(styleId) ? 0.16 : 0.06;
  const synergyBonus = syn.activeSynergies.length > 0 ? 0.14 : 0;

  // Event-type specific modifier
  let modeFactor = 1.0;
  if (ev.type === 'secret_realm_speedrun') {
    modeFactor = 0.85 + Math.min(0.45, (stats.attackSpeed - 1) * 0.25 + stats.dodgeRate * 0.5);
  } else if (ev.type === 'timed_gathering') {
    const gatherAvg =
      ((state.skills.mining?.level ?? 1) +
        (state.skills.herbalism?.level ?? 1) +
        (state.skills.hunting?.level ?? 1)) /
      3;
    modeFactor = 0.78 + Math.min(0.55, gatherAvg / 140 + stats.dodgeRate * 0.3);
  } else if (ev.type === 'array_puzzle') {
    const solvedCorrect = !ev.puzzlePrompt || answerOptionId === ev.puzzlePrompt.correctId;
    if (!solvedCorrect) {
      ur.lastActionNote = `【${ev.name}】破阵思路有误（提示：${ev.puzzlePrompt?.hint}），未能胜出。`;
      return { ok: true, won: false, score: 380, rank: 18, message: ur.lastActionNote };
    }
    modeFactor = 1.22 + Math.min(0.3, stats.attributes.comprehension / 1500);
  } else if (ev.type === 'survival') {
    modeFactor = 0.85 + Math.min(0.45, stats.dmgReduction + stats.dodgeRate * 0.45);
  } else if (ev.type === 'boss_hunt') {
    modeFactor = 0.85 + Math.min(0.45, stats.armorPen + stats.critRate * 0.5);
  } else if (ev.type === 'comprehensive_eval') {
    const v4Nodes = state.exploration.completedNodes.filter((n) => n.startsWith('node_v4_')).length;
    modeFactor = 0.88 + Math.min(0.45, v4Nodes * 0.012 + syn.activeSynergies.length * 0.12);
  }

  const effectiveScoreRatio = powerRatio * modeFactor + styleFitBonus + synergyBonus;
  const won = effectiveScoreRatio >= 0.82;
  const score = Math.round(Math.min(1500, Math.max(250, effectiveScoreRatio * 820)));
  const rank = won ? Math.max(1, Math.min(8, Math.round(9 - effectiveScoreRatio * 4.5))) : Math.min(30, Math.max(9, Math.round(25 - effectiveScoreRatio * 14)));

  if (!won) {
    ur.lastActionNote = `【${ev.name}】惜败于「${ev.rivalName}」（得分 ${score}，暂列第 ${rank} 名）。建议激活高阶流派协同或强化装备后再战！`;
    appendLog(state, 'combat', `【三千州天才竞争】${ur.lastActionNote}`, 'cinnabar');
    return { ok: true, won: false, score, rank, message: ur.lastActionNote };
  }

  const prev = ur.competitionRecords[ev.id];
  const firstClear = !prev || prev.clears === 0;
  ur.competitionRecords[ev.id] = {
    eventId: ev.id,
    bestScore: Math.max(prev?.bestScore ?? 0, score),
    bestRank: Math.min(prev?.bestRank ?? 99, rank),
    clears: (prev?.clears ?? 0) + 1,
    bestStyleId: styleId,
    lastClearedAt: Date.now(),
  };

  const pointsGain = firstClear ? ev.rewards.scorePoints : Math.round(ev.rewards.scorePoints * 0.35);
  ur.competitionPoints += pointsGain;
  state.cultivationXp += firstClear ? ev.rewards.cultivationXp : Math.round(ev.rewards.cultivationXp * 0.3);

  if (ur.factions[ev.rewards.factionId]) {
    ur.factions[ev.rewards.factionId].reputation += firstClear
      ? ev.rewards.factionReputation
      : Math.round(ev.rewards.factionReputation * 0.25);
    ur.factions[ev.rewards.factionId].contribution += firstClear ? 110 : 30;
  }

  if (ev.rewards.items && firstClear) {
    for (const it of ev.rewards.items) {
      addItemToInventory(state, it.itemId, it.count);
    }
  } else if (!firstClear) {
    addItemToInventory(state, 'mat_upper_affix_crystal', 1);
  }
  if (ev.rewards.title) {
    grantTitleIfNew(state, ev.rewards.title);
  }
  if (ev.rewards.plotFlag) {
    grantPlotFlag(state, ev.rewards.plotFlag);
  }
  if (firstClear && ev.rewards.comprehensionBoostPct) {
    boostUnlockedTalentsComprehension(state, ev.rewards.comprehensionBoostPct);
  }

  if (ur.academy.admitted) {
    ur.academy.evaluationScore += firstClear ? 70 : 15;
    ur.academy.contribution += firstClear ? 80 : 20;
  }
  syncUpperRealmProgress(state);
  syncQuestProgress(state);

  ur.lastActionNote = `【${ev.name}】力压「${ev.rivalName}」夺得第 ${rank} 名（${score} 分）！积分 +${pointsGain}${firstClear && ev.rewards.title ? `，获称号「${ev.rewards.title}」` : ''}。`;
  appendLog(state, 'combat', `【三千州天才竞争】${ur.lastActionNote}`, 'gold');
  return { ok: true, won: true, score, rank, message: ur.lastActionNote };
}

// =========================================================================
// 5. High-Tier Combat Synergies & Academy Mentor Passives (Wired into statsSystem)
// =========================================================================

export interface UpperCombatSynergyAggregate {
  activeSynergies: UpperStyleSynergyDef[];
  atkPct: number;
  defPct: number;
  maxHpPct: number;
  critRate: number;
  dodgeRate: number;
  armorPen: number;
  counterDmg: number;
  elementDmgPct: number;
  attackSpeed: number;
  cultivationPct: number;
}

export function evaluateActiveUpperSynergies(state: GameState): UpperCombatSynergyAggregate {
  const empty: UpperCombatSynergyAggregate = {
    activeSynergies: [],
    atkPct: 0,
    defPct: 0,
    maxHpPct: 0,
    critRate: 0,
    dodgeRate: 0,
    armorPen: 0,
    counterDmg: 0,
    elementDmgPct: 0,
    attackSpeed: 0,
    cultivationPct: 0,
  };
  if (!isModEnabled(state, 'perfect_zhetian')) return empty;

  const ur = state.upperRealm;
  const activeStyle: CombatStyleId = state.combatBuild?.activeStyleId ?? 'sword';
  const kunpengStage = state.tenFiends?.entries?.kunpeng?.stage ?? 0;
  const unlockedTalentsCount = Object.values(state.talents?.entries ?? {}).filter(
    (t) => t.unlocked && t.active
  ).length;
  const hasAnyUpperTech = (techId: string) => Boolean(state.techniques?.[techId]);

  const activeSynergies: UpperStyleSynergyDef[] = [];

  for (const syn of UPPER_STYLE_SYNERGIES) {
    if (syn.styleId !== activeStyle) continue;
    let met = false;
    if (syn.id === 'syn_sword_kunpeng') {
      met = kunpengStage >= 1 || hasAnyUpperTech('tech_v4_sword_valley_kunpeng');
    } else if (syn.id === 'syn_body_ten_fiends') {
      met =
        kunpengStage >= 1 ||
        (ur?.skyHornAntTrialStage ?? 0) >= 1 ||
        hasAnyUpperTech('tech_v4_sky_ant_force_body');
    } else if (syn.id === 'syn_five_elements_yinyang') {
      met =
        Boolean(state.spiritRoot?.awakened) &&
        (kunpengStage >= 1 ||
          hasAnyUpperTech('tech_v4_butian_moon_sutra') ||
          hasAnyUpperTech('tech_kunpeng_yin_yang'));
    } else if (syn.id === 'syn_blade_armor_break') {
      met =
        unlockedTalentsCount >= 1 ||
        kunpengStage >= 1 ||
        hasAnyUpperTech('tech_v4_jietian_armor_cleave');
    } else if (syn.id === 'syn_agility_counter') {
      met = kunpengStage >= 1 || hasAnyUpperTech('tech_v4_academy_void_step');
    }

    if (met) {
      activeSynergies.push(syn);
      // Scale slightly with Kunpeng stage (1..4) and Upper Realm mastery
      const mult = 1 + Math.min(4, kunpengStage) * 0.08 + (ur?.enteredAt ? 0.12 : 0);
      empty.atkPct += (syn.bonuses.atkPct ?? 0) * mult;
      empty.defPct += (syn.bonuses.defPct ?? 0) * mult;
      empty.maxHpPct += (syn.bonuses.maxHpPct ?? 0) * mult;
      empty.critRate += syn.bonuses.critRate ?? 0;
      empty.dodgeRate += syn.bonuses.dodgeRate ?? 0;
      empty.armorPen += syn.bonuses.armorPen ?? 0;
      empty.counterDmg += syn.bonuses.counterDmg ?? 0;
      empty.elementDmgPct += (syn.bonuses.elementDmgPct ?? 0) * mult;
      empty.attackSpeed += syn.bonuses.attackSpeed ?? 0;
    }
  }

  // Apply Celestial Academy Mentor Passives (if admitted and mentor chosen)
  if (ur?.academy?.admitted && ur.academy.selectedMentorId) {
    const mentor = ACADEMY_MENTORS.find((m) => m.id === ur.academy.selectedMentorId);
    if (mentor) {
      empty.atkPct += mentor.passives.atkPct ?? 0;
      empty.defPct += mentor.passives.defPct ?? 0;
      empty.maxHpPct += mentor.passives.maxHpPct ?? 0;
      empty.critRate += mentor.passives.critRate ?? 0;
      empty.dodgeRate += mentor.passives.dodgeRate ?? 0;
      empty.armorPen += mentor.passives.armorPen ?? 0;
      empty.elementDmgPct += mentor.passives.elementDmgPct ?? 0;
      empty.cultivationPct += mentor.passives.cultivationPct ?? 0;
    }
  }

  empty.activeSynergies = activeSynergies;
  return empty;
}

// =========================================================================
// 6. Upper Realm Character Arc Interactions (Yuechan/Qingyi, Sky-Horn Ant, Cao Yusheng)
// =========================================================================

export function triggerYuechanQingyiInteraction(
  state: GameState,
  stance: 'respect_both' | 'visit_qingyi' | 'consult_yuechan'
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '触发月婵清漪交互');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) return { ok: false, message: '扩展 Mod 未开启。' };
  const ur = ensureUpperRealmState(state);
  if (!ur.enteredAt) return { ok: false, message: '需先踏入三千道州。' };

  if (ur.yuechanQingyiResonance >= 100) {
    ur.lastActionNote = '【月婵 × 清漪双身脉络】双身共鸣已达 100% 圆满，无需重复领取奖励。';
    return { ok: true, message: ur.lastActionNote };
  }

  const gain = stance === 'respect_both' ? 35 : 25;
  ur.yuechanQingyiResonance = Math.min(100, ur.yuechanQingyiResonance + gain);
  state.cultivationXp += 650000;
  grantPlotFlag(state, 'flag_v4_yuechan_qingyi_dual_met');
  if (ur.factions.fac_butian) {
    ur.factions.fac_butian.reputation += 45;
  }

  const label =
    stance === 'respect_both'
      ? '双月同辉·尊重主次身独立道心'
      : stance === 'visit_qingyi'
        ? '火州论道·拜访次身清漪'
        : '补天问禅·拜会主身月婵';
  ur.lastActionNote = `【月婵 × 清漪双身脉络】${label}，主次身共鸣度提升至 ${ur.yuechanQingyiResonance}%。`;
  appendLog(state, 'quest', ur.lastActionNote, 'jade');
  syncQuestProgress(state);
  return { ok: true, message: ur.lastActionNote };
}

export function advanceSkyHornAntTrial(
  state: GameState
): { ok: boolean; stage: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进天角蚁试炼');
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, stage: 0, message: '扩展 Mod 未开启。' };
  }
  const ur = ensureUpperRealmState(state);
  if (!ur.enteredAt) {
    return { ok: false, stage: 0, message: '需先踏入三千道州。' };
  }
  if (ur.skyHornAntTrialStage >= 3) {
    return { ok: true, stage: 3, message: '小天角蚁三重力之血脉试炼已全部通过！' };
  }

  const stats = computeDerivedStats(state);
  const reqPowers = [3500000, 5800000, 8200000];
  const nextStage = ur.skyHornAntTrialStage + 1;
  if (stats.combatPower < reqPowers[nextStage - 1] * 0.65) {
    return {
      ok: false,
      stage: ur.skyHornAntTrialStage,
      message: `当前综合战力尚不足以承受小天角蚁第 ${nextStage} 重力道切磋。`,
    };
  }

  ur.skyHornAntTrialStage = nextStage;
  state.cultivationXp += nextStage * 950000;
  if (ur.factions.fac_archaic_mountains) {
    ur.factions.fac_archaic_mountains.reputation += 75;
    ur.factions.fac_archaic_mountains.contribution += 80;
  }
  if (nextStage === 1) {
    grantPlotFlag(state, 'flag_v4_sky_ant_met');
  } else if (nextStage === 2) {
    grantPlotFlag(state, 'flag_proj_sky_horn_ant');
  } else if (nextStage === 3) {
    grantPlotFlag(state, 'flag_proj_sky_horn_ant');
    grantPlotFlag(state, 'flag_v4_sky_ant_mastery');
    learnModTechnique(state, 'tech_v4_sky_ant_force_body');
    grantTitleIfNew(state, '十凶力道同袍');
  }

  ur.lastActionNote = `通过【小天角蚁 · 力之极境试炼（第 ${nextStage}/3 阶）】！${nextStage === 3 ? '领悟《太古神山·天角力之战体》并获称号「十凶力道同袍」！' : '小天角蚁对你大加赞赏。'}`;
  appendLog(state, 'quest', ur.lastActionNote, 'gold');
  syncQuestProgress(state);
  return { ok: true, stage: nextStage, message: ur.lastActionNote };
}

export function recordCaoYushengClue(
  state: GameState,
  clueId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '记录曹雨生线索');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) return { ok: false, message: '扩展 Mod 未开启。' };
  const ur = ensureUpperRealmState(state);
  if (!ur.enteredAt) return { ok: false, message: '需先踏入三千道州。' };

  const validClues: Record<string, string> = {
    cao_third_killing_array: '第三杀阵残图（玄穹古祠通缉卷宗）',
    cao_sin_province_carving: '罪州青铜门暗刻“道爷到此一游”',
    cao_xiangu_reincarnation_echo: '仙古战壕泥土中的跨纪元轮回回响',
  };
  const label = validClues[clueId];
  if (!label) return { ok: false, message: '未知曹雨生轮回线索。' };
  if (ur.caoYushengReincarnationClues.includes(clueId)) {
    return { ok: true, message: `已记录线索【${label}】。` };
  }

  ur.caoYushengReincarnationClues.push(clueId);
  state.cultivationXp += 550000;
  grantPlotFlag(state, `flag_${clueId}`);
  if (ur.caoYushengReincarnationClues.length >= 2) {
    grantPlotFlag(state, 'flag_v4_cao_reincarnation_deepened');
  }

  ur.lastActionNote = `归档曹雨生轮回伏笔【${label}】（${ur.caoYushengReincarnationClues.length}/3），与后世无良道士的跨纪元联系更清晰了一分。`;
  appendLog(state, 'quest', ur.lastActionNote, 'jade');
  return { ok: true, message: ur.lastActionNote };
}

export function getUpperRealmMapSummary(state: GameState): {
  totalFormalMaps: number;
  unlockedFormalMaps: number;
  clearedFormalMaps: number;
  xianguClearedLayers: number;
  v4NodesCompleted: number;
} {
  const flags = new Set(state.lore?.plotFlags ?? []);
  const unlocked = VOLUME4_ALL_MAP_CHAIN.filter((id) => state.unlockedMaps.includes(id)).length;
  const allBps = [...VOLUME4_PROVINCE_BLUEPRINTS, ...VOLUME4_XIANGU_BLUEPRINTS];
  const cleared = allBps.filter((bp) => flags.has(bp.clearFlag)).length;
  const xianguCleared = VOLUME4_XIANGU_BLUEPRINTS.filter((bp) => flags.has(bp.clearFlag)).length;
  const v4NodesCompleted = (state.exploration?.completedNodes ?? []).filter((n) =>
    n.startsWith('node_v4_')
  ).length;
  return {
    totalFormalMaps: VOLUME4_ALL_MAP_CHAIN.length,
    unlockedFormalMaps: unlocked,
    clearedFormalMaps: cleared,
    xianguClearedLayers: xianguCleared,
    v4NodesCompleted,
  };
}

export { VOLUME4_MAPS };
