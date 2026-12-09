import { ITEMS } from '../data/items';
import {
  ANCIENT_FRONTLINE_FORMATIONS,
  BORDERLAND_WAR_CAMPAIGNS,
  IMPERIAL_PASS_SHOP_ITEMS,
  IMPERIAL_PASS_ZONES,
  NINE_HEAVENS_ATLAS_BRANCHES,
  ORIGINAL_IMPERIAL_CITY_STAGES,
  SIN_BLOOD_TRUTH_STAGES,
  VOLUME5_EXOTIC_KING_VISIONS,
  XIANGU_REMNANT_CLANS,
} from '../data/nineHeavensSystemsData';
import {
  VOLUME5_ALL_MAP_CHAIN,
  VOLUME5_BORDERLAND_CHAIN,
  VOLUME5_MAPS,
  VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID,
  VOLUME5_TECHNIQUES,
} from '../data/nineHeavensWorldData';
import {
  BorderlandTacticId,
  CombatStyleId,
  GameState,
  NineHeavensState,
  RemnantClanActionId,
  RemnantClanAttitude,
  XianguRemnantClanProgress,
} from '../types';
import { ensureCombatBuildState } from './combatBuildSystem';
import { AuraPressureEncounter } from './historicalClueSystem';
import {
  addItemToInventory,
  getItemCount,
  removeItemFromInventory,
} from './inventorySystem';
import { getDisplayMap, isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { acceptQuest, appendLog, syncQuestProgress, syncUnlockedMaps } from './questSystem';
import { computeDerivedStats } from './statsSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

const CONTRIBUTION_CYCLE_WINDOW_MS = 10 * 60 * 1000; // 10-minute anti-exploit cycle window

export function getAttitudeFromTrust(trust: number): RemnantClanAttitude {
  if (trust < 15) return 'hostile';
  if (trust < 35) return 'wary';
  if (trust < 55) return 'neutral';
  if (trust < 80) return 'friendly';
  return 'trusted';
}

export const REMNANT_ATTITUDE_META: Record<
  RemnantClanAttitude,
  { label: string; colorClass: string }
> = {
  hostile: { label: '排斥/戒敌', colorClass: 'text-rose-400' },
  wary: { label: '戒备观望', colorClass: 'text-amber-400' },
  neutral: { label: '中立试探', colorClass: 'text-stone-300' },
  friendly: { label: '友善互信', colorClass: 'text-emerald-400' },
  trusted: { label: '生死同盟', colorClass: 'text-sky-300' },
};

function buildInitialRemnantClans(): Record<string, XianguRemnantClanProgress> {
  const result: Record<string, XianguRemnantClanProgress> = {};
  for (const clan of XIANGU_REMNANT_CLANS) {
    result[clan.id] = {
      clanId: clan.id,
      trust: clan.initialTrust,
      attitude: clan.initialAttitude,
      completedActions: [],
      genealogyRecovered: false,
      altarRepaired: false,
      steleDeciphered: false,
      heritageRestored: false,
      dialogueChoicesHistory: [],
      reconciledAfterMistake: false,
    };
  }
  return result;
}

export function createInitialNineHeavensState(now = Date.now()): NineHeavensState {
  return {
    enteredAt: null,
    imperialPassQualified: false,
    sinBloodTruthStage: 0,
    remnantClans: buildInitialRemnantClans(),
    repairedFormations: [],
    visitedCitadelZones: [],
    imperialContribution: 0,
    totalContributionEarned: 0,
    garrisonSupplyReserve: 0,
    npcEvaluationScore: 0,
    contributionCycleCounter: 0,
    lastContributionResetAt: now,
    purchasedShopCounts: {},
    campaignRecords: {},
    originalImperialCityStage: 0,
    originalImperialCityExplorationPct: 0,
    imperialPassExplorationPct: 0,
    mengTianzhengGuidanceStage: 0,
    shiHaoInteractionStage: 0,
    observedExoticKingVisions: [],
    volume6GatewayUnlocked: false,
  };
}

export function cloneNineHeavensState(src?: NineHeavensState): NineHeavensState {
  const base = createInitialNineHeavensState();
  if (!src) return base;
  const mergedClans: Record<string, XianguRemnantClanProgress> = { ...base.remnantClans };
  if (src.remnantClans) {
    for (const [cid, cp] of Object.entries(src.remnantClans)) {
      const trust = typeof cp.trust === 'number' ? Math.max(0, Math.min(100, cp.trust)) : 20;
      mergedClans[cid] = {
        clanId: cid,
        trust,
        attitude: getAttitudeFromTrust(trust),
        completedActions: Array.isArray(cp.completedActions) ? [...cp.completedActions] : [],
        genealogyRecovered: Boolean(cp.genealogyRecovered),
        altarRepaired: Boolean(cp.altarRepaired),
        steleDeciphered: Boolean(cp.steleDeciphered),
        heritageRestored: Boolean(cp.heritageRestored),
        dialogueChoicesHistory: Array.isArray(cp.dialogueChoicesHistory)
          ? [...cp.dialogueChoicesHistory]
          : [],
        reconciledAfterMistake: Boolean(cp.reconciledAfterMistake),
      };
    }
  }
  return JSON.parse(
    JSON.stringify({
      ...base,
      ...src,
      remnantClans: mergedClans,
      repairedFormations: Array.isArray(src.repairedFormations) ? src.repairedFormations : [],
      visitedCitadelZones: Array.isArray(src.visitedCitadelZones) ? src.visitedCitadelZones : [],
      purchasedShopCounts: src.purchasedShopCounts ?? {},
      campaignRecords: src.campaignRecords ?? {},
      observedExoticKingVisions: Array.isArray(src.observedExoticKingVisions)
        ? src.observedExoticKingVisions
        : [],
    })
  );
}

export function ensureNineHeavensState(state: GameState): NineHeavensState {
  if (!state.nineHeavens) {
    state.nineHeavens = createInitialNineHeavensState();
  }
  for (const clan of XIANGU_REMNANT_CLANS) {
    if (!state.nineHeavens.remnantClans[clan.id]) {
      state.nineHeavens.remnantClans[clan.id] = {
        clanId: clan.id,
        trust: clan.initialTrust,
        attitude: clan.initialAttitude,
        completedActions: [],
        genealogyRecovered: false,
        altarRepaired: false,
        steleDeciphered: false,
        heritageRestored: false,
        dialogueChoicesHistory: [],
        reconciledAfterMistake: false,
      };
    }
  }
  return state.nineHeavens;
}

function learnVolume5Technique(state: GameState, techId: string): boolean {
  if (!VOLUME5_TECHNIQUES[techId]) return false;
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

/**
 * Checks whether Original Imperial City standalone map is revealed yet.
 * Strictly hidden initially until Stage 5 route discovery completes!
 */
export function isOriginalImperialCityDiscovered(state: GameState): boolean {
  if (!isModEnabled(state, 'perfect_zhetian')) return false;
  const nh = state.nineHeavens;
  const flags = state.lore?.plotFlags ?? [];
  return Boolean(
    (nh && nh.originalImperialCityStage >= 5) ||
      flags.includes('flag_v5_oic_route_found') ||
      state.unlockedMaps.includes(VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID)
  );
}

// =========================================================================
// 1. Entry Gate & Sync for Volume 5《九天十地·边荒帝关前奏》
// =========================================================================

export interface NineHeavensEntryCheck {
  eligible: boolean;
  checks: { label: string; met: boolean; detail: string }[];
}

export function checkNineHeavensEntry(state: GameState): NineHeavensEntryCheck {
  const modActive = isModEnabled(state, 'perfect_zhetian');
  const flags = new Set(state.lore?.plotFlags ?? []);
  const realmOk = state.realmIndex >= 20;
  const xianguCleared =
    flags.has('flag_v4_xiangu_l4_cleared') ||
    flags.has('flag_v4_xiangu_l3_cleared') ||
    flags.has('flag_v4_xiangu_l2_cleared') ||
    flags.has('flag_v4_xiangu_l1_cleared') ||
    Boolean(state.upperRealm?.academy?.admitted);

  const checks = [
    {
      label: '《完美世界 × 遮天》独立 Mod 已启用',
      met: modActive,
      detail: modActive ? '已启用' : '请先在系统设置中启用扩展 Mod',
    },
    {
      label: '修为境界达大乘期及以上',
      met: realmOk,
      detail: realmOk ? '已达标' : '需突破至大乘期·初期（realmIndex ≥ 20）',
    },
    {
      label: '完成三千道州仙古遗地核心探索或获天神书院资格',
      met: xianguCleared,
      detail: xianguCleared
        ? '已获接触九天十地古史调查资格'
        : '需在第四卷完成仙古遗地探索或踏入天神书院',
    },
  ];

  return {
    eligible: checks.every((c) => c.met),
    checks,
  };
}

export function enterNineHeavens(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '进入九天十地', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const check = checkNineHeavensEntry(state);
  if (!check.eligible) {
    const missing = check.checks.find((c) => !c.met);
    return { ok: false, message: `尚未满足第五卷开启条件：${missing?.detail ?? '条件不足'}` };
  }

  const nh = ensureNineHeavensState(state);
  if (!nh.enteredAt) {
    nh.enteredAt = now;
  }
  grantPlotFlag(state, 'flag_v5_entered');

  // Initial rumor stage ONLY (never reveals Sin-Blood truth on entry!)
  if (nh.sinBloodTruthStage === 0) {
    nh.sinBloodTruthStage = 1;
  }

  // Unlock initial Volume 5 Borderland & Remnant Valley maps (Imperial Pass requires permit, OIC stays hidden!)
  for (const mapId of [
    'v5_xiangu_remnants_valley',
    'v5_borderland_outskirts',
    'v5_ancient_battlefield',
    'v5_ancient_frontline',
    'v5_borderland_ruins',
  ]) {
    if (!state.unlockedMaps.includes(mapId)) {
      state.unlockedMaps.push(mapId);
    }
    if (state.exploration && !state.exploration.discoveredMaps.includes(mapId)) {
      state.exploration.discoveredMaps.push(mapId);
    }
  }

  if (!state.quests['q_v5_main_1_xiangu_inquiry']) {
    acceptQuest(state, 'q_v5_main_1_xiangu_inquiry', { bypassPrereqs: true });
  }

  syncNineHeavensProgress(state);
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg =
    '已承接天神书院仙古断代调查密令，正式踏入第五卷《九天十地·边荒帝关前奏》！仙古遗民谷与边荒诸域已于九天星图显露。';
  nh.lastActionNote = msg;
  appendLog(state, 'realm', msg, 'rare');
  return { ok: true, message: msg };
}

// =========================================================================
// 2. Part 1: Xiangu Remnant Clans & Progressive Sin-Blood Truth
// =========================================================================

const REMNANT_ACTION_META: Record<
  RemnantClanActionId,
  { label: string; trustGain: number; xpGain: number; copperGain: number }
> = {
  locate_settlement: {
    label: '探访古老族群聚居地',
    trustGain: 12,
    xpGain: 14000000,
    copperGain: 1200000,
  },
  investigate_buried_history: {
    label: '调查被掩埋的仙古历史',
    trustGain: 14,
    xpGain: 18000000,
    copperGain: 1500000,
  },
  recover_genealogy: {
    label: '寻回失落的古老族谱',
    trustGain: 18,
    xpGain: 24000000,
    copperGain: 2000000,
  },
  repair_altar: {
    label: '修复破损的古老祭坛',
    trustGain: 18,
    xpGain: 26000000,
    copperGain: 2200000,
  },
  decipher_stele: {
    label: '解读风化残缺碑文',
    trustGain: 16,
    xpGain: 22000000,
    copperGain: 1800000,
  },
  restore_heritage: {
    label: '助遗民寻回失落传承',
    trustGain: 20,
    xpGain: 30000000,
    copperGain: 2600000,
  },
};

export function syncSinBloodTruthStage(state: GameState): 0 | 1 | 2 | 3 | 4 {
  const nh = ensureNineHeavensState(state);
  if (!nh.enteredAt) return nh.sinBloodTruthStage;

  const clans = Object.values(nh.remnantClans);
  const stelesOrHistory = clans.filter(
    (c) =>
      c.steleDeciphered ||
      c.completedActions.includes('investigate_buried_history')
  ).length;
  const genealogies = clans.filter((c) => c.genealogyRecovered).length;
  const altars = clans.filter((c) => c.altarRepaired).length;
  const sinBloodClan = nh.remnantClans['clan_sinblood_flame'];

  let nextStage: 0 | 1 | 2 | 3 | 4 = Math.max(nh.sinBloodTruthStage, 1) as 0 | 1 | 2 | 3 | 4;

  if (nextStage < 2 && stelesOrHistory >= 2) {
    nextStage = 2;
    grantPlotFlag(state, 'flag_v5_sinblood_stage_2');
  }
  if (nextStage < 3 && genealogies >= 2 && (sinBloodClan?.trust ?? 0) >= 35) {
    nextStage = 3;
    grantPlotFlag(state, 'flag_v5_sinblood_stage_3');
  }
  if (nextStage < 4 && genealogies >= 3 && altars >= 2 && (sinBloodClan?.trust ?? 0) >= 55) {
    nextStage = 4;
    grantPlotFlag(state, 'flag_v5_sinblood_stage_4');
    grantPlotFlag(state, 'flag_v5_seven_kings_truth_known');
  }

  nh.sinBloodTruthStage = nextStage;
  return nextStage;
}

export function performRemnantClanAction(
  state: GameState,
  clanId: string,
  actionId: RemnantClanActionId
): { ok: boolean; message: string; trust?: number; sinBloodStage?: number } {
  const writeGate = checkGlobalStateMutationAllowed(state, '仙古遗族交涉行动');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const nh = ensureNineHeavensState(state);
  if (!nh.enteredAt) {
    return { ok: false, message: '请先开启第五卷《九天十地·边荒帝关前奏》。' };
  }
  const clanDef = XIANGU_REMNANT_CLANS.find((c) => c.id === clanId);
  if (!clanDef) return { ok: false, message: '未找到对应的仙古遗民部族。' };

  const prog = nh.remnantClans[clanId];
  const meta = REMNANT_ACTION_META[actionId];
  if (!meta) return { ok: false, message: '无效的遗民探索行动。' };

  if (prog.completedActions.includes(actionId)) {
    return {
      ok: false,
      message: `已完成【${clanDef.name}】的「${meta.label}」，无需重复执行。`,
    };
  }

  // Hostile clan requires locating settlement or taking a stance / aid first for deep heritage
  if (actionId === 'restore_heritage' && prog.trust < 30) {
    return {
      ok: false,
      message: `【${clanDef.name}】目前态度为「${REMNANT_ATTITUDE_META[prog.attitude].label}」，请先通过探访聚居地、立场表态、寻回族谱或修复祭坛证明善意（需信任 ≥ 30）。`,
    };
  }

  prog.completedActions.push(actionId);
  if (actionId === 'recover_genealogy') prog.genealogyRecovered = true;
  if (actionId === 'repair_altar') prog.altarRepaired = true;
  if (actionId === 'decipher_stele') prog.steleDeciphered = true;
  if (actionId === 'restore_heritage') prog.heritageRestored = true;

  prog.trust = Math.min(100, prog.trust + meta.trustGain);
  prog.attitude = getAttitudeFromTrust(prog.trust);

  state.cultivationXp += meta.xpGain;
  state.copper += meta.copperGain;

  // Award helpful Volume 5 materials on altar repair / heritage restore
  if (actionId === 'repair_altar') {
    addItemToInventory(state, 'mat_v5_array_rune_stone', 1);
  } else if (actionId === 'restore_heritage') {
    addItemToInventory(state, 'mat_v5_ancient_herb', 2);
  }

  // Grant remnant clan technique once >= 2 clans reach trust >= 65
  const trustedCount = Object.values(nh.remnantClans).filter((c) => c.trust >= 65).length;
  let extraNote = '';
  if (trustedCount >= 2 && !state.techniques['tech_v5_xiangu_blood_guard']) {
    learnVolume5Technique(state, 'tech_v5_xiangu_blood_guard');
    grantPlotFlag(state, 'flag_v5_remnants_allied');
    extraNote = ' 遗民诸族深受感召，赠予功法【[游戏原创扩展] 仙古遗民·古石护界经】！';
  }

  const prevStage = nh.sinBloodTruthStage;
  const nextStage = syncSinBloodTruthStage(state);
  if (nextStage > prevStage) {
    const stInfo = SIN_BLOOD_TRUTH_STAGES.find((s) => s.stage === nextStage);
    extraNote += ` 罪血古史推进至【${stInfo?.title ?? `第${nextStage}阶段`}】！`;
  }

  syncNineHeavensProgress(state);
  syncQuestProgress(state);

  const msg = `完成【${clanDef.name}】·「${meta.label}」：信任度提升至 ${prog.trust}/100（${REMNANT_ATTITUDE_META[prog.attitude].label}）。${extraNote}`;
  nh.lastActionNote = msg;
  appendLog(state, 'quest', msg, 'jade');
  return { ok: true, message: msg, trust: prog.trust, sinBloodStage: nextStage };
}

/**
 * Stance dialogue with a Xiangu Remnant Clan.
 * NON-SOFTLOCK INVARIANT: Choosing a hostile/skeptical answer slightly lowers trust
 * and triggers a stern response, but NEVER permanently locks the clan or mainline;
 * players can always re-state sincerity or aid the clan to recover trust!
 */
export function chooseRemnantStanceDialogue(
  state: GameState,
  clanId: string,
  choiceId: string
): { ok: boolean; message: string; replyLine?: string; trust?: number } {
  const writeGate = checkGlobalStateMutationAllowed(state, '选择仙古遗族对话立场');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const nh = ensureNineHeavensState(state);
  if (!nh.enteredAt) {
    return { ok: false, message: '请先开启第五卷。' };
  }
  const clanDef = XIANGU_REMNANT_CLANS.find((c) => c.id === clanId);
  if (!clanDef) return { ok: false, message: '未找到对应遗民部族。' };
  const choice = clanDef.stanceChoices.find((ch) => ch.id === choiceId);
  if (!choice) return { ok: false, message: '无效的立场对话选项。' };

  const prog = nh.remnantClans[clanId];
  const alreadyPicked = prog.dialogueChoicesHistory.includes(choiceId);

  if (!alreadyPicked) {
    prog.dialogueChoicesHistory.push(choiceId);
    prog.trust = Math.max(0, Math.min(100, prog.trust + choice.trustDelta));
    if (choice.trustDelta > 0 && prog.dialogueChoicesHistory.some((id) => {
      const prev = clanDef.stanceChoices.find((c) => c.id === id);
      return prev && prev.trustDelta < 0;
    })) {
      prog.reconciledAfterMistake = true;
    }
  } else if (choice.trustDelta > 0 && prog.trust < 35) {
    // Reconciliation path: allow诚恳补救 to lift trust back out of hostile/wary so mainline is NEVER locked
    prog.trust = Math.min(45, prog.trust + 10);
    prog.reconciledAfterMistake = true;
  }

  prog.attitude = getAttitudeFromTrust(prog.trust);
  syncSinBloodTruthStage(state);
  syncNineHeavensProgress(state);
  syncQuestProgress(state);

  const msg = `与【${clanDef.name}】立场对话：${choice.replyLine}（当前信任 ${prog.trust}/100 · ${choice.nonSoftlockNote}）`;
  nh.lastActionNote = msg;
  appendLog(state, 'quest', msg, choice.trustDelta >= 0 ? 'gold' : 'cinnabar');
  return { ok: true, message: msg, replyLine: choice.replyLine, trust: prog.trust };
}

// =========================================================================
// 3. Part 2: Ancient Frontline Formations Repair System
// =========================================================================

export function getRepairedFormationsDefenseBonus(state: GameState): number {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.nineHeavens) return 0;
  let total = 0;
  for (const fId of state.nineHeavens.repairedFormations) {
    const def = ANCIENT_FRONTLINE_FORMATIONS.find((f) => f.id === fId);
    if (def) total += def.defenseBonusPct;
  }
  return Number(Math.min(0.5, total).toFixed(3));
}

export function repairAncientFormation(
  state: GameState,
  formationId: string,
  now = Date.now()
): { ok: boolean; message: string; contributionGained?: number } {
  const writeGate = checkGlobalStateMutationAllowed(state, '修复上古边关大阵', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const nh = ensureNineHeavensState(state);
  if (!nh.enteredAt) {
    return { ok: false, message: '请先开启第五卷。' };
  }
  const def = ANCIENT_FRONTLINE_FORMATIONS.find((f) => f.id === formationId);
  if (!def) return { ok: false, message: '未找到对应的古代阵法节点。' };
  if (nh.repairedFormations.includes(formationId)) {
    return { ok: false, message: `【${def.name}】已修复完毕，无需重复施工。` };
  }

  // Soft skill bonus: meeting recommendedSkillLevel halves required material count (min 1)
  // NEVER hard-locks mainline behind Lv.99 skills!
  const skillLv = state.skills[def.recommendedSkillId]?.level ?? 1;
  const hasSkillDiscount = skillLv >= def.recommendedSkillLevel;

  const actualReqs = def.requiredItems.map((req) => ({
    itemId: req.itemId,
    count: hasSkillDiscount ? Math.max(1, Math.ceil(req.count * 0.5)) : req.count,
  }));

  for (const req of actualReqs) {
    if (getItemCount(state, req.itemId) < req.count) {
      const name = ITEMS[req.itemId]?.name ?? req.itemId;
      return {
        ok: false,
        message: `修复【${def.name}】缺少材料：【${name}】×${req.count}（当前 ${getItemCount(state, req.itemId)}）。`,
      };
    }
  }

  for (const req of actualReqs) {
    removeItemFromInventory(state, req.itemId, req.count);
  }

  nh.repairedFormations.push(formationId);
  grantPlotFlag(state, def.rewardPlotFlag);
  const contrib = grantImperialContribution(state, def.rewardContribution, 'milestone', now);
  state.cultivationXp += def.rewardCultivationXp;

  if (nh.repairedFormations.length >= 3) {
    grantPlotFlag(state, 'flag_v5_frontline_stabilized');
    grantTitleIfNew(state, '帝关阵纹师');
  }

  syncNineHeavensProgress(state);
  syncQuestProgress(state);

  const msg = `成功修复【${def.name}】${hasSkillDiscount ? '（生活技能娴熟，材料消耗减半）' : ''}！获得帝关贡献 +${contrib}，边荒战役护阵加成 +${Math.round(def.defenseBonusPct * 100)}%！`;
  nh.lastActionNote = msg;
  appendLog(state, 'skill', msg, 'gold');
  return { ok: true, message: msg, contributionGained: contrib };
}

// =========================================================================
// 4. Part 3: Imperial Pass Qualification, 8 Citadel Zones, Contribution & Shop
// =========================================================================

/**
 * Grants Imperial Pass contribution with anti-exploit diminishing returns on rapid repeatable cycles.
 * Milestone/first-clear rewards always grant 100%.
 */
export function grantImperialContribution(
  state: GameState,
  baseAmount: number,
  kind: 'milestone' | 'repeatable',
  now = Date.now()
): number {
  if (!checkGlobalStateMutationAllowed(state, '发放帝关战功', now).allowed) { return 0; }
  const nh = ensureNineHeavensState(state);
  if (baseAmount <= 0) return 0;

  let mult = 1.0;
  if (kind === 'repeatable') {
    if (
      now < nh.lastContributionResetAt ||
      now - nh.lastContributionResetAt >= CONTRIBUTION_CYCLE_WINDOW_MS
    ) {
      nh.contributionCycleCounter = 0;
      nh.lastContributionResetAt = now;
    }
    nh.contributionCycleCounter += 1;
    if (nh.contributionCycleCounter > 12) mult = 0.2;
    else if (nh.contributionCycleCounter > 8) mult = 0.35;
    else if (nh.contributionCycleCounter > 4) mult = 0.6;
  }

  const finalGain = Math.max(1, Math.round(baseAmount * mult));
  nh.imperialContribution += finalGain;
  nh.totalContributionEarned += finalGain;
  return finalGain;
}

export function qualifyForImperialPass(
  state: GameState
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '核验帝关战备资格');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const nh = ensureNineHeavensState(state);
  if (!nh.enteredAt) {
    return { ok: false, message: '请先开启第五卷。' };
  }
  if (nh.imperialPassQualified) {
    return { ok: true, message: '你已获得帝关正式通行资格，可随时前往【九天十地·帝关】。' };
  }

  const flags = new Set(state.lore?.plotFlags ?? []);
  const hasProgress =
    flags.has('flag_v5_imperial_pass_permit') ||
    flags.has('flag_v5_battlefield_surveyed') ||
    nh.repairedFormations.length >= 1 ||
    nh.sinBloodTruthStage >= 2 ||
    state.defeatedBosses.includes('boss_v5_br_vanguard_captain');

  if (!hasProgress) {
    return {
      ok: false,
      message:
        '尚不足以申领帝关通行资格：请先完成以下任一项——① 推进罪血历史至第2阶段、② 完成古战场拼接解谜、③ 修复至少1座古代阵线、或 ④ 击败边荒先锋统领。',
    };
  }

  nh.imperialPassQualified = true;
  grantPlotFlag(state, 'flag_v5_imperial_pass_permit');
  if (!state.unlockedMaps.includes('v5_imperial_pass_citadel')) {
    state.unlockedMaps.push('v5_imperial_pass_citadel');
  }
  if (state.exploration && !state.exploration.discoveredMaps.includes('v5_imperial_pass_citadel')) {
    state.exploration.discoveredMaps.push('v5_imperial_pass_citadel');
  }
  if (!state.quests['q_v5_main_3_imperial_pass_oic'] && state.quests['q_v5_main_2_borderland_march']?.status === 'claimed') {
    acceptQuest(state, 'q_v5_main_3_imperial_pass_oic', { bypassPrereqs: true });
  }

  syncNineHeavensProgress(state);
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg = '边荒功绩核验通过！你已获得【帝关正式通行资格】，核心据点【九天十地·帝关】全面开放！';
  nh.lastActionNote = msg;
  appendLog(state, 'realm', msg, 'gold');
  return { ok: true, message: msg };
}

export function visitImperialPassZone(
  state: GameState,
  zoneId: string,
  now = Date.now()
): { ok: boolean; message: string; contributionGained?: number } {
  const writeGate = checkGlobalStateMutationAllowed(state, '巡查帝关防区', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const nh = ensureNineHeavensState(state);
  if (!nh.imperialPassQualified) {
    return { ok: false, message: '请先取得帝关正式通行资格后再巡视帝关各区。' };
  }
  const zone = IMPERIAL_PASS_ZONES.find((z) => z.id === zoneId);
  if (!zone) return { ok: false, message: '未找到对应的帝关区域。' };

  const firstVisit = !nh.visitedCitadelZones.includes(zoneId);
  if (firstVisit) {
    nh.visitedCitadelZones.push(zoneId);
  }
  if (zone.grantsPlotFlag) {
    grantPlotFlag(state, zone.grantsPlotFlag);
  }

  const contribGain = grantImperialContribution(
    state,
    firstVisit ? zone.rewardContribution : Math.round(zone.rewardContribution * 0.35),
    firstVisit ? 'milestone' : 'repeatable',
    now
  );
  state.cultivationXp += firstVisit
    ? zone.rewardCultivationXp
    : Math.round(zone.rewardCultivationXp * 0.25);

  // Update independent Imperial Pass exploration pct (distinct from Original Imperial City!)
  nh.imperialPassExplorationPct = Math.min(
    100,
    Math.round((nh.visitedCitadelZones.length / IMPERIAL_PASS_ZONES.length) * 100)
  );

  syncNineHeavensProgress(state);
  syncQuestProgress(state);

  const msg = `巡查帝关【${zone.name}】完成！获得帝关贡献 +${contribGain}${
    zone.id === 'dg_ancient_steles'
      ? '，并在无名残碑背面发现一段无法解释的古老旧城记载！'
      : zone.sensesExoticKings
        ? '，远眺大漠迷雾外隐现不朽压迫感（可于古史页观测远距残影，绝不可提前直战）！'
        : '。'
  }`;
  nh.lastActionNote = msg;
  appendLog(state, 'quest', msg, 'jade');
  return { ok: true, message: msg, contributionGained: contribGain };
}

export function purchaseImperialPassShopItem(
  state: GameState,
  shopItemId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '兑换帝关军需');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const nh = ensureNineHeavensState(state);
  if (!nh.imperialPassQualified) {
    return { ok: false, message: '需先取得帝关通行资格方可使用帝关贡献兑换。' };
  }
  const item = IMPERIAL_PASS_SHOP_ITEMS.find((s) => s.id === shopItemId);
  if (!item) return { ok: false, message: '未找到对应的帝关兑换条目。' };

  const bought = nh.purchasedShopCounts[shopItemId] ?? 0;
  if (item.maxPurchases !== undefined && bought >= item.maxPurchases) {
    return { ok: false, message: `【${item.name}】已达兑换上限（${bought}/${item.maxPurchases}）。` };
  }
  if (nh.imperialContribution < item.costContribution) {
    return {
      ok: false,
      message: `帝关贡献不足：需要 ${item.costContribution}，当前 ${nh.imperialContribution}。`,
    };
  }

  nh.imperialContribution -= item.costContribution;
  nh.purchasedShopCounts[shopItemId] = bought + 1;

  if (item.rewardItemId) {
    addItemToInventory(state, item.rewardItemId, item.rewardCount ?? 1);
  }
  if (item.rewardTechniqueId) {
    learnVolume5Technique(state, item.rewardTechniqueId);
  }
  if (item.rewardTitle) {
    grantTitleIfNew(state, item.rewardTitle);
  }
  if (item.rewardPlotFlag) {
    grantPlotFlag(state, item.rewardPlotFlag);
  }

  const msg = `消耗 ${item.costContribution} 帝关贡献，成功兑换【${item.name}】！`;
  nh.lastActionNote = msg;
  appendLog(state, 'loot', msg, 'gold');
  syncQuestProgress(state);
  return { ok: true, message: msg };
}

// =========================================================================
// 5. Part 4: Solo Borderland Defense Campaigns (8 Campaign Types)
//    All 5 Combat Styles viable; failure is 100% recoverable with zero softlock!
// =========================================================================

export function runBorderlandCampaign(
  state: GameState,
  campaignId: string,
  tactic: BorderlandTacticId = 'assault',
  now = Date.now()
): {
  ok: boolean;
  won: boolean;
  message: string;
  contributionGained: number;
  roundsUsed: number;
  failureSafetyNote?: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '执行九天边关战役', now);
  if (!writeGate.allowed) {
    return { ok: false, won: false, contributionGained: 0, roundsUsed: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      won: false,
      message: '请先启用《完美世界 × 遮天》独立 Mod。',
      contributionGained: 0,
      roundsUsed: 0,
    };
  }
  const nh = ensureNineHeavensState(state);
  if (!nh.imperialPassQualified) {
    return {
      ok: false,
      won: false,
      message: '需先取得帝关通行资格方可承接单人边荒防御战役！',
      contributionGained: 0,
      roundsUsed: 0,
    };
  }
  const def = BORDERLAND_WAR_CAMPAIGNS.find((c) => c.id === campaignId);
  if (!def) {
    return {
      ok: false,
      won: false,
      message: '未找到对应的边荒防御战役。',
      contributionGained: 0,
      roundsUsed: 0,
    };
  }

  const stats = computeDerivedStats(state);
  const styleId: CombatStyleId = stats.activeStyleId;
  const formationBonus = getRepairedFormationsDefenseBonus(state);

  // Every combat style receives tactical synergy so all 5 styles have viable winning routes!
  const styleMatchMult = def.favoredStyles.includes(styleId) ? 1.18 : 1.06;
  const tacticMatchMult = tactic === def.favoredTactic ? 1.16 : 1.04;
  const realmBonusMult = state.realmIndex >= def.recommendedRealmIndex ? 1.08 : 0.88;
  const effectivePower =
    stats.combatPower * (1 + formationBonus) * styleMatchMult * tacticMatchMult * realmBonusMult;

  const powerRatio = effectivePower / Math.max(1, def.recommendedPower);
  const won = powerRatio >= 0.72;
  const roundsUsed = won
    ? Math.max(2, Math.min(def.maxRounds, Math.round(def.maxRounds / Math.max(0.75, Math.min(2.2, powerRatio)))))
    : def.maxRounds;

  const prev = nh.campaignRecords[campaignId];
  const isFirstClear = !prev || prev.clears === 0;

  if (!won) {
    // SAFE FAILURE RECOVERY: Never locks mainline, never kills NPCs, restores HP safely!
    state.currentHp = Math.max(Math.round(stats.maxHp * 0.6), Math.min(stats.maxHp, state.currentHp));
    nh.campaignRecords[campaignId] = {
      campaignId,
      attempts: (prev?.attempts ?? 0) + 1,
      clears: prev?.clears ?? 0,
      failures: (prev?.failures ?? 0) + 1,
      bestRoundsUsed: prev?.bestRoundsUsed ?? def.maxRounds,
      bestStyleId: prev?.bestStyleId ?? styleId,
      lastRunAt: now,
      lastOutcome: 'retreat',
    };
    const safetyNote =
      '【安全撤离保障】守军与随行NPC全员有序撤回帝关休整，世界状态与主线剧情未受任何永久损失！建议修补古代阵线、切换契合战术或提升战备后再战。';
    const msg = `边荒战役【${def.name}】遭遇顽强阻击，已在第 ${roundsUsed} 回合有序撤回帝关。${safetyNote}`;
    nh.lastCampaignReport = {
      campaignId,
      campaignName: def.name,
      won: false,
      tacticUsed: tactic,
      styleUsed: styleId,
      roundsUsed,
      contributionGained: 0,
      narrative: msg,
      failureSafetyNote: safetyNote,
      timestamp: now,
    };
    nh.lastActionNote = msg;
    appendLog(state, 'combat', msg, 'cinnabar');
    return {
      ok: true,
      won: false,
      message: msg,
      contributionGained: 0,
      roundsUsed,
      failureSafetyNote: safetyNote,
    };
  }

  // Victory!
  const contribGain = grantImperialContribution(
    state,
    def.rewards.contribution,
    isFirstClear ? 'milestone' : 'repeatable',
    now
  );
  nh.garrisonSupplyReserve += def.rewards.garrisonSupply;
  nh.npcEvaluationScore += isFirstClear ? def.rewards.npcEvaluation : Math.round(def.rewards.npcEvaluation * 0.3);
  state.cultivationXp += isFirstClear
    ? def.rewards.cultivationXp
    : Math.round(def.rewards.cultivationXp * 0.4);

  for (const it of def.rewards.items) {
    addItemToInventory(state, it.itemId, it.count);
  }
  if (def.rewards.plotFlag) {
    grantPlotFlag(state, def.rewards.plotFlag);
  }

  nh.campaignRecords[campaignId] = {
    campaignId,
    attempts: (prev?.attempts ?? 0) + 1,
    clears: (prev?.clears ?? 0) + 1,
    failures: prev?.failures ?? 0,
    bestRoundsUsed: prev?.clears ? Math.min(prev.bestRoundsUsed, roundsUsed) : roundsUsed,
    bestStyleId: styleId,
    lastRunAt: now,
    lastOutcome: 'victory',
  };

  const clearedCampaignTypes = Object.values(nh.campaignRecords).filter((r) => r.clears > 0).length;
  if (clearedCampaignTypes >= 3) {
    grantPlotFlag(state, 'flag_v5_borderland_defense_proven');
  }

  syncNineHeavensProgress(state);
  syncQuestProgress(state);

  const msg = `单人边荒战役【${def.name}】告捷（耗时 ${roundsUsed}/${def.maxRounds} 回合，协同 ${def.alliedSquadName}）！获得帝关贡献 +${contribGain}、守军物资 +${def.rewards.garrisonSupply}、将领评价 +${isFirstClear ? def.rewards.npcEvaluation : Math.round(def.rewards.npcEvaluation * 0.3)}！`;
  nh.lastCampaignReport = {
    campaignId,
    campaignName: def.name,
    won: true,
    tacticUsed: tactic,
    styleUsed: styleId,
    roundsUsed,
    contributionGained: contribGain,
    narrative: msg,
    timestamp: now,
  };
  nh.lastActionNote = msg;
  appendLog(state, 'combat', msg, 'gold');
  return {
    ok: true,
    won: true,
    message: msg,
    contributionGained: contribGain,
    roundsUsed,
  };
}

// =========================================================================
// 6. Part 5: Original Imperial City 6-Stage Hidden Discovery Chain
//    Strictly sequential 1 -> 2 -> 3 -> 4 -> 5 (unlocks standalone map) -> 6!
// =========================================================================

export function advanceOriginalImperialCityStage(
  state: GameState
): { ok: boolean; stage: number; message: string; unlockedMapId?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进原始帝城探索');
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, stage: 0, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const nh = ensureNineHeavensState(state);
  if (!nh.enteredAt) {
    return { ok: false, stage: 0, message: '请先开启第五卷。' };
  }
  if (nh.originalImperialCityStage >= 6) {
    return {
      ok: true,
      stage: 6,
      message: '原始帝城六阶段线索与第一阶段外围遗迹探索均已圆满完成！更多深处秘密静候第六卷《异域·不朽王族》。',
    };
  }

  const nextStageNum = (nh.originalImperialCityStage + 1) as 1 | 2 | 3 | 4 | 5 | 6;
  const stageDef = ORIGINAL_IMPERIAL_CITY_STAGES.find((s) => s.stage === nextStageNum);
  if (!stageDef) {
    return { ok: false, stage: nh.originalImperialCityStage, message: '未找到下一阶段线索定义。' };
  }

  const flags = new Set(state.lore?.plotFlags ?? []);
  for (const reqFlag of stageDef.requiredPlotFlags ?? []) {
    if (!flags.has(reqFlag)) {
      return {
        ok: false,
        stage: nh.originalImperialCityStage,
        message: `尚未满足【${stageDef.title}】前置条件：请先完成「${stageDef.sourceLabel}」对应探索或事件。`,
      };
    }
  }
  if (stageDef.requiredSinBloodStage && nh.sinBloodTruthStage < stageDef.requiredSinBloodStage) {
    return {
      ok: false,
      stage: nh.originalImperialCityStage,
      message: `需先将仙古遗民「罪血历史线索」推进至第 ${stageDef.requiredSinBloodStage} 阶段（当前第 ${nh.sinBloodTruthStage} 阶段）。`,
    };
  }
  for (const puzId of stageDef.requiredPuzzles ?? []) {
    if (!state.exploration?.puzzles?.[puzId]?.solved) {
      return {
        ok: false,
        stage: nh.originalImperialCityStage,
        message: `需先在【古迹探索 · 边荒深处古遗迹】完成多阶段阵纹解谜【原始帝城隐秘路线 · 三阶段星轨阵纹解谜】！`,
      };
    }
  }

  nh.originalImperialCityStage = nextStageNum;
  grantPlotFlag(state, stageDef.grantsPlotFlag);

  let unlockedMapId: string | undefined;
  if (nextStageNum === 5) {
    unlockedMapId = VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID;
    if (!state.unlockedMaps.includes(unlockedMapId)) {
      state.unlockedMaps.push(unlockedMapId);
    }
    if (state.exploration && !state.exploration.discoveredMaps.includes(unlockedMapId)) {
      state.exploration.discoveredMaps.push(unlockedMapId);
    }
    nh.originalImperialCityExplorationPct = Math.max(nh.originalImperialCityExplorationPct, 25);
  }
  if (nextStageNum === 6) {
    nh.originalImperialCityExplorationPct = 100;
    nh.volume6GatewayUnlocked = true;
    grantPlotFlag(state, 'flag_v5_exotic_history_clue');
    grantPlotFlag(state, 'flag_v6_exotic_realm_unlocked');
    grantTitleIfNew(state, '七王古史考据者');
  }

  syncNineHeavensProgress(state);
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg = `原始帝城隐藏线推进至【${stageDef.title}】：${stageDef.narrativeText}`;
  nh.lastActionNote = msg;
  appendLog(state, 'realm', msg, 'rare');
  return { ok: true, stage: nextStageNum, message: msg, unlockedMapId };
}

// =========================================================================
// 7. Part 6: Meng Tianzheng, Shi Hao & Distant Exotic Kings (Anlan / Yutuo Lock)
// =========================================================================

const MENG_TIANZHENG_STEPS = [
  {
    stage: 1,
    title: '天神书院密嘱 · 仙古断代史立案',
    dialogue:
      '孟天正轻拂星图道：“仙古大战绝非寻常宗门纷争，大量守边史实被抹去了。你去仙古遗民谷与边荒亲眼查证，莫轻信任何一面之词。”',
    rewardXp: 35000000,
    flag: 'flag_v5_meng_step_1',
  },
  {
    stage: 2,
    title: '以身为种指引 · 帝关修行启迪',
    dialogue:
      '孟天正颔首指点：“天地法则残缺亦无妨，‘以身为种’乃是以己身为炉、自开内天地之道。你虽各有专精流派，亦可借其稳固道基、不畏边荒残法压制。”',
    rewardXp: 55000000,
    flag: 'flag_v5_meng_step_2',
  },
  {
    stage: 3,
    title: '帝关古史考辨 · 莫探终局之诫',
    dialogue:
      '孟天正望向大漠极西沉声道：“大劫尚在酝酿，你只需守好眼前这一段防线、记清七王与遗民的血史。至于更远的终局与老夫自身之路，现在还不到问的时候。”',
    rewardXp: 75000000,
    flag: 'flag_v5_meng_step_3',
  },
] as const;

export function interactMengTianzhengGuidance(
  state: GameState
): { ok: boolean; stage: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '领受孟天正指点');
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, stage: 0, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const nh = ensureNineHeavensState(state);
  if (!nh.enteredAt) {
    return { ok: false, stage: 0, message: '请先开启第五卷。' };
  }
  if (nh.mengTianzhengGuidanceStage >= MENG_TIANZHENG_STEPS.length) {
    return {
      ok: true,
      stage: nh.mengTianzhengGuidanceStage,
      message: '孟天正本卷全部古史与「以身为种」指引均已完成（终局剧情与最高形态严格保留至后续篇章）。',
    };
  }
  const nextStep = MENG_TIANZHENG_STEPS[nh.mengTianzhengGuidanceStage];
  if (nextStep.stage >= 2 && !nh.imperialPassQualified) {
    return {
      ok: false,
      stage: nh.mengTianzhengGuidanceStage,
      message: '需先取得帝关通行资格并在帝关会见孟天正，方可聆听下一阶段「以身为种」指引。',
    };
  }

  nh.mengTianzhengGuidanceStage = nextStep.stage;
  state.cultivationXp += nextStep.rewardXp;
  grantPlotFlag(state, nextStep.flag);

  const msg = `【孟天正指引 ${nextStep.stage}/3 · ${nextStep.title}】${nextStep.dialogue}`;
  nh.lastActionNote = msg;
  appendLog(state, 'quest', msg, 'gold');
  syncQuestProgress(state);
  return { ok: true, stage: nextStep.stage, message: msg };
}

const SHI_HAO_BORDERLAND_STEPS = [
  {
    stage: 1,
    title: '边荒重逢 · 交流仙古遗民见闻',
    dialogue:
      '石昊收起战意笑道：“你也在追查罪血与边荒七王的旧事？我一路从下界石村走到三千道州，最见不得先烈被泼脏水——咱们分头查证，互通有无！”',
    rewardXp: 32000000,
    flag: 'flag_v5_shihao_step_1',
  },
  {
    stage: 2,
    title: '古战场协同 · 分路勘察七王旧迹',
    dialogue:
      '石昊凝视着太古古战场的断戟：“前方的深处风暴我自己会闯过去；你去帮帝关稳住古代阵线与遗民后路，边荒不是哪一个人的战场。”',
    rewardXp: 52000000,
    flag: 'flag_v5_shihao_step_2',
  },
  {
    stage: 3,
    title: '帝关城头论道 · 同代切磋共勉',
    dialogue:
      '城墙风沙漫天，你与石昊点到即止切磋十招，各自印证己道——他有他横推一世的荒天帝之路，你亦走出属于自己的武道长生路，彼此并行而不相取代！',
    rewardXp: 72000000,
    flag: 'flag_v5_shihao_step_3',
  },
] as const;

export function interactShiHaoBorderland(
  state: GameState
): { ok: boolean; stage: number; message: string; replacesCanonStory: false } {
  const writeGate = checkGlobalStateMutationAllowed(state, '边荒共战剧情推进');
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, replacesCanonStory: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      stage: 0,
      message: '请先启用《完美世界 × 遮天》独立 Mod。',
      replacesCanonStory: false,
    };
  }
  const nh = ensureNineHeavensState(state);
  if (!nh.enteredAt) {
    return { ok: false, stage: 0, message: '请先开启第五卷。', replacesCanonStory: false };
  }
  if (nh.shiHaoInteractionStage >= SHI_HAO_BORDERLAND_STEPS.length) {
    return {
      ok: true,
      stage: nh.shiHaoInteractionStage,
      message: '你与石昊在第五卷边荒前奏中的交流、合作与切磋均已完成（原著石昊核心剧情保持独立完整）。',
      replacesCanonStory: false,
    };
  }
  const nextStep = SHI_HAO_BORDERLAND_STEPS[nh.shiHaoInteractionStage];
  if (nextStep.stage === 3 && !nh.imperialPassQualified) {
    return {
      ok: false,
      stage: nh.shiHaoInteractionStage,
      message: '需先抵达帝关，方可与石昊在城头切磋共勉。',
      replacesCanonStory: false,
    };
  }

  nh.shiHaoInteractionStage = nextStep.stage;
  state.cultivationXp += nextStep.rewardXp;
  grantPlotFlag(state, nextStep.flag);

  const msg = `【石昊同行 ${nextStep.stage}/3 · ${nextStep.title}】${nextStep.dialogue}`;
  nh.lastActionNote = msg;
  appendLog(state, 'quest', msg, 'jade');
  syncQuestProgress(state);
  return { ok: true, stage: nextStep.stage, message: msg, replacesCanonStory: false };
}

/**
 * Probes distant Anlan or Yutuo historical aura/vision in Volume 5.
 * STRICT RULE: NEVER challengeable as a Volume 5 combat boss; always returns
 * lockedUntilVolume6: true and an immersive AuraPressureEncounter!
 */
export function probeVolume5ExoticKing(
  state: GameState,
  king: 'anlan' | 'yutuo'
): {
  ok: boolean;
  challengeable: false;
  lockedUntilVolume6: true;
  message: string;
  pressureEncounter?: AuraPressureEncounter;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '窥探异域巨头异象');
  if (!writeGate.allowed) {
    return { ok: false, challengeable: false, lockedUntilVolume6: true, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const vision = VOLUME5_EXOTIC_KING_VISIONS[king];
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      challengeable: false,
      lockedUntilVolume6: true,
      message: '请先启用《完美世界 × 遮天》独立 Mod。',
    };
  }
  const nh = ensureNineHeavensState(state);
  if (!nh.observedExoticKingVisions.includes(vision.id)) {
    nh.observedExoticKingVisions.push(vision.id);
  }
  grantPlotFlag(state, vision.grantsPlotFlag);

  const encounter: AuraPressureEncounter = {
    characterId: vision.kingId,
    locationLabel: vision.locationLabel,
    warningHeadline: vision.headline,
    lines: vision.lines,
    playerTier: Math.min(4, Math.max(1, Math.floor(state.realmIndex / 6))) as 1 | 2 | 3 | 4,
    targetTier: 6,
  };

  nh.lastActionNote = vision.lockedReason;
  appendLog(state, 'system', `${vision.kingName}：${vision.lockedReason}`, 'cinnabar');

  return {
    ok: true,
    challengeable: false,
    lockedUntilVolume6: true,
    message: vision.lockedReason,
    pressureEncounter: encounter,
  };
}

// =========================================================================
// 8. Completion Checklist (All 10 Volume 5 Milestones), Sync & Passive Bonus
// =========================================================================

export interface Volume5CompletionItem {
  id: string;
  label: string;
  done: boolean;
  detail: string;
}

export function getVolume5CompletionChecklist(state: GameState): {
  items: Volume5CompletionItem[];
  completedCount: number;
  totalCount: number;
  allDone: boolean;
  nextVolumeLabel: string;
} {
  const nh = ensureNineHeavensState(state);
  const flags = new Set(state.lore?.plotFlags ?? []);
  const completedNodes = state.exploration?.completedNodes ?? [];
  const clearedCampaigns = Object.values(nh.campaignRecords).filter((r) => r.clears > 0).length;

  const items: Volume5CompletionItem[] = [
    {
      id: 'v5_c1_maps',
      label: '1. 解锁九天十地相关地图',
      done: VOLUME5_BORDERLAND_CHAIN.slice(0, 5).every((m) => state.unlockedMaps.includes(m)),
      detail: `${VOLUME5_BORDERLAND_CHAIN.filter((m) => state.unlockedMaps.includes(m)).length}/${VOLUME5_BORDERLAND_CHAIN.length} 张边荒主链地图`,
    },
    {
      id: 'v5_c2_remnants',
      label: '2. 完成仙古遗民主线',
      done: nh.sinBloodTruthStage >= 3 || flags.has('flag_v5_rv_main_cleared'),
      detail: `已恢复族谱 ${Object.values(nh.remnantClans).filter((c) => c.genealogyRecovered).length}/4 · 祭坛 ${Object.values(nh.remnantClans).filter((c) => c.altarRepaired).length}/4`,
    },
    {
      id: 'v5_c3_seven_kings',
      label: '3. 获得边荒七王相关历史线索',
      done: nh.sinBloodTruthStage >= 4 || flags.has('flag_v5_seven_kings_truth_known') || flags.has('flag_v5_clue_seven_kings_archive'),
      detail: `罪血古史阶段 ${nh.sinBloodTruthStage}/4`,
    },
    {
      id: 'v5_c4_outskirts',
      label: '4. 完成边荒外围与前线探索',
      done:
        flags.has('flag_v5_bo_cleared') ||
        flags.has('flag_v5_battlefield_surveyed') ||
        nh.repairedFormations.length >= 1,
      detail: `已修复古代阵线 ${nh.repairedFormations.length}/${ANCIENT_FRONTLINE_FORMATIONS.length}`,
    },
    {
      id: 'v5_c5_pass_permit',
      label: '5. 获得帝关正式通行资格',
      done: nh.imperialPassQualified,
      detail: nh.imperialPassQualified ? '已获正式通行资格' : '待核验边荒功绩',
    },
    {
      id: 'v5_c6_contribution',
      label: '6. 建立帝关贡献体系',
      done: nh.totalContributionEarned > 0,
      detail: `累计贡献 ${nh.totalContributionEarned} · 当前可用 ${nh.imperialContribution}`,
    },
    {
      id: 'v5_c7_campaign',
      label: '7. 完成局部边荒防御战役',
      done: clearedCampaigns >= 1,
      detail: `已通关单人战役 ${clearedCampaigns}/${BORDERLAND_WAR_CAMPAIGNS.length} 种`,
    },
    {
      id: 'v5_c8_oic_entry',
      label: '8. 找到原始帝城相关遗迹入口',
      done: isOriginalImperialCityDiscovered(state),
      detail: `原始帝城线索第 ${nh.originalImperialCityStage}/6 阶段`,
    },
    {
      id: 'v5_c9_oic_phase1',
      label: '9. 完成原始帝城第一阶段探索',
      done:
        nh.originalImperialCityStage >= 6 ||
        flags.has('flag_v5_oic_phase1_cleared') ||
        completedNodes.includes('node_v5_oic_main_1'),
      detail: `原始帝城独立探索度 ${nh.originalImperialCityExplorationPct}%`,
    },
    {
      id: 'v5_c10_exotic_clue',
      label: '10. 获得异域相关古史线索',
      done: flags.has('flag_v5_exotic_history_clue') || nh.observedExoticKingVisions.length > 0,
      detail: flags.has('flag_v5_exotic_history_clue') ? '已归档异域古史悬念' : '待于战略观察台或原始帝城勘察',
    },
  ];

  const completedCount = items.filter((i) => i.done).length;
  return {
    items,
    completedCount,
    totalCount: items.length,
    allDone: completedCount === items.length,
    nextVolumeLabel: '第六卷：《异域·不朽王族》（待后续篇章开启）',
  };
}

export function evaluateNineHeavensBonuses(state: GameState): {
  atkPct: number;
  defPct: number;
  maxHpPct: number;
} {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.nineHeavens?.enteredAt) {
    return { atkPct: 0, defPct: 0, maxHpPct: 0 };
  }
  const nh = state.nineHeavens;
  const formCount = nh.repairedFormations.length;
  const mengBonus = nh.mengTianzhengGuidanceStage * 0.02;
  return {
    atkPct: Number((mengBonus + (nh.volume6GatewayUnlocked ? 0.04 : 0)).toFixed(3)),
    defPct: Number((formCount * 0.015 + mengBonus).toFixed(3)),
    maxHpPct: Number((formCount * 0.015 + nh.sinBloodTruthStage * 0.01).toFixed(3)),
  };
}

export function syncNineHeavensProgress(state: GameState): void {
  if (!isModEnabled(state, 'perfect_zhetian')) return;
  const nh = ensureNineHeavensState(state);
  if (!nh.enteredAt) return;

  syncSinBloodTruthStage(state);

  const flags = new Set(state.lore?.plotFlags ?? []);
  if (flags.has('flag_v5_imperial_pass_permit') && !nh.imperialPassQualified) {
    nh.imperialPassQualified = true;
  }

  // Keep independent exploration percentages synced
  const completedNodes = state.exploration?.completedNodes ?? [];
  const oicNodesDone = ['node_v5_oic_main_1', 'node_v5_oic_main_2'].filter((id) =>
    completedNodes.includes(id)
  ).length;
  if (oicNodesDone > 0) {
    nh.originalImperialCityExplorationPct = Math.max(
      nh.originalImperialCityExplorationPct,
      Math.round((oicNodesDone / 2) * 100)
    );
  }

  const checklist = getVolume5CompletionChecklist(state);
  if (checklist.allDone && !nh.volume6GatewayUnlocked) {
    nh.volume6GatewayUnlocked = true;
    grantPlotFlag(state, 'flag_v6_exotic_realm_unlocked');
  }
}

export function getNineHeavensAtlasSummary(state: GameState) {
  const oicDiscovered = isOriginalImperialCityDiscovered(state);
  return NINE_HEAVENS_ATLAS_BRANCHES.map((branch) => {
    const visible = branch.status !== 'hidden_until_discovered' || oicDiscovered;
    const maps = branch.linkedMapIds
      .filter((id) => visible && (id !== VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID || oicDiscovered))
      .map((id) => ({
        id,
        name: getDisplayMap(state, id).name,
        unlocked: state.unlockedMaps.includes(id),
      }));
    return {
      ...branch,
      visible,
      maps,
    };
  });
}

export { VOLUME5_ALL_MAP_CHAIN, VOLUME5_BORDERLAND_CHAIN, VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID };
