import { ITEMS } from '../data/items';
import { getRealmByIndex } from '../data/realms';
import { TALENTS } from '../data/talentsData';
import {
  VIRTUAL_GOD_BASELINE_RECORDS,
  VIRTUAL_GOD_GENIUS_RIVALS,
  VIRTUAL_GOD_RIVAL_MAP,
  VIRTUAL_GOD_SHOP_ITEMS,
  VIRTUAL_GOD_TRIAL_MAP,
  VIRTUAL_GOD_TRIALS,
  VIRTUAL_GOD_ZONES,
} from '../data/virtualGodRealmData';
import {
  CombatStyleId,
  EquipmentSlot,
  GameState,
  VirtualGodCombatRating,
  VirtualGodLeaderboardCategory,
  VirtualGodRealmProjectionRecord,
  VirtualGodRealmState,
  VirtualGodZoneId,
} from '../types';
import { ensureCombatBuildState } from './combatBuildSystem';
import { addItemToInventory } from './inventorySystem';
import { isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { appendLog, syncQuestProgress } from './questSystem';
import { computeDerivedStats } from './statsSystem';
import { ensureTalentsState } from './talentsSystem';
import { getKunpengActiveBonuses } from './tenFiendsSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

const SIX_STANDARD_SLOTS: EquipmentSlot[] = [
  'helmet',
  'earring',
  'eyewear',
  'gloves',
  'belt',
  'bottom',
];

export const VIRTUAL_GOD_REST_COOLDOWN_SEC = 30 * 60; // 30 minutes (1800s)

export function createInitialVirtualGodRealmState(now = Date.now()): VirtualGodRealmState {
  return {
    enteredAt: null,
    points: 0,
    totalPointsEarned: 0,
    fatigue: 0,
    maxFatigue: 100,
    lastFatigueUpdateAt: now,
    lastRestAt: 0,
    currentStreak: 0,
    bestStreak: 0,
    unlockedZones: ['vgr_initial_trial'],
    clearedTrials: [],
    trialRecords: {},
    defeatedRivals: [],
    solvedRuins: [],
    realmRecords: {},
    brokenRecordIds: [],
    purchasedShopCounts: {},
    specialAchievements: [],
    kunpengSynergyDrills: {},
    regionalClearCounts: {},
  };
}

export function cloneVirtualGodRealmState(vgr?: VirtualGodRealmState): VirtualGodRealmState {
  if (!vgr) return createInitialVirtualGodRealmState();
  return JSON.parse(JSON.stringify({
    ...createInitialVirtualGodRealmState(),
    ...vgr,
    unlockedZones: Array.isArray(vgr.unlockedZones) && vgr.unlockedZones.length > 0
      ? vgr.unlockedZones
      : ['vgr_initial_trial'],
    clearedTrials: Array.isArray(vgr.clearedTrials) ? vgr.clearedTrials : [],
    trialRecords: vgr.trialRecords ?? {},
    defeatedRivals: Array.isArray(vgr.defeatedRivals) ? vgr.defeatedRivals : [],
    solvedRuins: Array.isArray(vgr.solvedRuins) ? vgr.solvedRuins : [],
    realmRecords: vgr.realmRecords ?? {},
    brokenRecordIds: Array.isArray(vgr.brokenRecordIds) ? vgr.brokenRecordIds : [],
    purchasedShopCounts: vgr.purchasedShopCounts ?? {},
    specialAchievements: Array.isArray(vgr.specialAchievements) ? vgr.specialAchievements : [],
    kunpengSynergyDrills: vgr.kunpengSynergyDrills ?? {},
    regionalClearCounts: vgr.regionalClearCounts ?? {},
  }));
}

export function ensureVirtualGodRealmState(state: GameState): VirtualGodRealmState {
  if (!state.virtualGodRealm) {
    state.virtualGodRealm = createInitialVirtualGodRealmState();
  }
  return state.virtualGodRealm;
}

export interface VirtualGodEntryCheck {
  eligible: boolean;
  checks: { label: string; met: boolean; detail: string }[];
}

/**
 * Checks whether the player has fulfilled Volume 1 + Volume 2 + Kunpeng preliminary qualification
 * + Realm + Clues prerequisites to project their spirit into the Virtual God Realm (虚神界).
 */
export function checkVirtualGodEntry(state: GameState): VirtualGodEntryCheck {
  const modActive = isModEnabled(state, 'perfect_zhetian');
  const flags = new Set(state.lore?.plotFlags ?? []);
  const clues = state.lore?.discoveredClues ?? [];

  const v1Done = flags.has('flag_v1_kunpeng_qualified');
  const v2Done =
    flags.has('flag_v2_kunpeng_trial_cleared') || Boolean(state.tenFiends?.qualified);
  const realmMet = state.realmIndex >= 18; // 炼虚期及以上
  const clueMet = clues.includes('clue_baiduan_ten_vicious') || clues.length >= 2;

  const checks = [
    {
      label: '《完美世界 × 遮天》扩展 Mod',
      met: modActive,
      detail: modActive ? '已启用' : '需在系统设置中启用',
    },
    {
      label: '第一卷《石村与大荒》主线与鲲鹏初审',
      met: v1Done,
      detail: v1Done ? '已完成' : '需先完成北海鲲鹏巢初步探索资格',
    },
    {
      label: '第二卷《北海鲲鹏巢》传承试炼',
      met: v2Done,
      detail: v2Done ? '已获鲲鹏传承印记' : '需通关第二卷鲲鹏传承试炼获得印记',
    },
    {
      label: '修行境界门槛（炼虚期及以上）',
      met: realmMet,
      detail: `当前：${getRealmByIndex(state.realmIndex).fullName}`,
    },
    {
      label: '下界古史线索印证（至少 2 条或百断十凶线索）',
      met: clueMet,
      detail: `已探明 ${clues.length} 条古史线索`,
    },
  ];

  return {
    eligible: checks.every((c) => c.met),
    checks,
  };
}

export function enterVirtualGodRealm(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '进入虚神界', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const gate = checkVirtualGodEntry(state);
  if (!gate.eligible) {
    const missing = gate.checks.find((c) => !c.met);
    return { ok: false, message: `尚未满足虚神界进入条件：${missing?.label ?? '前置不足'}` };
  }
  const vgr = ensureVirtualGodRealmState(state);
  if (!vgr.enteredAt) {
    vgr.enteredAt = now;
    grantPlotFlag(state, 'flag_vgr_entered');
    appendLog(
      state,
      'realm',
      '【虚神界开启】一缕神识破界投映入青石古殿，你正式踏足下界八域天骄云集的虚神界！',
      'rare'
    );
  }
  refreshVirtualGodFatigue(state, now);
  syncVirtualGodZones(state);
  syncQuestProgress(state);
  return { ok: true, message: '精神投影已稳固连接虚神界。' };
}

/**
 * Pure read of passively decayed spiritual fatigue for UI display (does not mutate state).
 */
export function getEffectiveVirtualGodFatigue(state: GameState, now = Date.now()): number {
  const vgr = state.virtualGodRealm;
  if (!vgr) return 0;
  const elapsedSec = Math.max(0, (now - (vgr.lastFatigueUpdateAt || now)) / 1000);
  const recovered = Math.floor(elapsedSec / 30);
  return Math.max(0, vgr.fatigue - recovered);
}

/**
 * Passive spiritual fatigue decay: recovers 1 fatigue every 30 seconds.
 */
export function refreshVirtualGodFatigue(state: GameState, now = Date.now()): void {
  if (!checkGlobalStateMutationAllowed(state, '刷新虚神界疲惫值', now).allowed) { return; }
  const vgr = ensureVirtualGodRealmState(state);
  if (vgr.lastFatigueUpdateAt && now < vgr.lastFatigueUpdateAt) {
    vgr.lastFatigueUpdateAt = now;
    return;
  }
  const elapsedSec = Math.max(0, (now - (vgr.lastFatigueUpdateAt || now)) / 1000);
  const recovered = Math.floor(elapsedSec / 30);
  if (recovered > 0) {
    vgr.fatigue = Math.max(0, vgr.fatigue - recovered);
    vgr.lastFatigueUpdateAt = now;
  }
}

export function getVirtualGodRestCooldownRemainingSec(
  state: GameState,
  now = Date.now()
): number {
  const lastRestAt = state.virtualGodRealm?.lastRestAt ?? 0;
  if (!lastRestAt || lastRestAt <= 0) return 0;
  if (now < lastRestAt) return 0; // Clock-rollback safe guard
  const elapsedSec = (now - lastRestAt) / 1000;
  const remaining = Math.ceil(VIRTUAL_GOD_REST_COOLDOWN_SEC - elapsedSec);
  return Math.max(0, remaining);
}

export function restVirtualGodSpirit(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string; cooldownRemainingSec?: number } {
  const writeGate = checkGlobalStateMutationAllowed(state, '虚神界凝神休整', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const vgr = ensureVirtualGodRealmState(state);
  refreshVirtualGodFatigue(state, now);
  const cdSec = getVirtualGodRestCooldownRemainingSec(state, now);
  if (cdSec > 0) {
    const mins = Math.floor(cdSec / 60);
    const secs = cdSec % 60;
    return {
      ok: false,
      cooldownRemainingSec: cdSec,
      message: `静心调神尚在冷却中，请 ${mins}分${String(secs).padStart(2, '0')}秒后再试（冷却 30 分钟）。`,
    };
  }
  if (vgr.fatigue <= 0) {
    return { ok: true, message: '当前精神投影饱满澄澈，无需静心调神。' };
  }
  vgr.fatigue = Math.max(0, vgr.fatigue - 45);
  vgr.lastFatigueUpdateAt = now;
  vgr.lastRestAt = now;
  return {
    ok: true,
    cooldownRemainingSec: VIRTUAL_GOD_REST_COOLDOWN_SEC,
    message: `退出精神投影调息片刻，精神疲劳大幅舒缓（当前疲劳 ${vgr.fatigue}/${vgr.maxFatigue}，下次静心调神需冷却 30 分钟）。`,
  };
}

export function syncVirtualGodZones(state: GameState): VirtualGodZoneId[] {
  const vgr = ensureVirtualGodRealmState(state);
  const flags = new Set(state.lore?.plotFlags ?? []);
  const unlocked = new Set<VirtualGodZoneId>(vgr.unlockedZones);
  unlocked.add('vgr_initial_trial');

  for (const zone of VIRTUAL_GOD_ZONES) {
    if (state.realmIndex < zone.minRealmIndex) continue;
    const reqTrialsMet = (zone.requiredClearedTrials ?? []).every((tId) =>
      vgr.clearedTrials.includes(tId)
    );
    const reqFlagsMet = (zone.requiredPlotFlags ?? []).every((f) => flags.has(f));
    if (reqTrialsMet && reqFlagsMet) {
      unlocked.add(zone.id);
    }
  }

  vgr.unlockedZones = VIRTUAL_GOD_ZONES.map((z) => z.id).filter((id) => unlocked.has(id));
  return vgr.unlockedZones;
}

export interface ProjectionCombatSnapshot {
  hp: number;
  atk: number;
  def: number;
  attackSpeed: number;
  hitRate: number;
  dodgeRate: number;
  critRate: number;
  critDmg: number;
  dmgReduction: number;
  armorPen: number;
  comboRate: number;
  counterDmg: number;
  styleId: CombatStyleId;
  activeSkillIds: string[];
  equippedSixSlotCount: number;
  activeTalentCount: number;
  kunpengStage: number;
  combatPower: number;
}

/**
 * Builds the player's Spiritual Projection stats:
 * - Inherits base stats, techniques, skills, active talents, combat style, and partial gear bonus.
 * - Standardized fair trials normalize raw ATK/DEF/HP while keeping style/skill/talent/dodge/crit builds!
 */
export function buildSpiritualProjectionStats(
  state: GameState,
  standardized: boolean
): ProjectionCombatSnapshot {
  ensureCombatBuildState(state);
  ensureTalentsState(state);
  const stats = computeDerivedStats(state);
  const kp = getKunpengActiveBonuses(state);
  const styleId = state.combatBuild.activeStyleId;
  const activeSkillIds = Object.values(state.techniques)
    .filter((t) => t.equipped)
    .map((t) => t.id);
  const equippedSixSlotCount = SIX_STANDARD_SLOTS.filter((slot) =>
    Boolean(state.equipment[slot])
  ).length;
  const activeTalentCount = Object.values(state.talents.entries).filter(
    (e) => e.unlocked && e.active
  ).length;

  if (standardized) {
    // Fair standardized mode: normalized base body, differentiated by style, skills, talents & agility
    const skillTierBonus = 1 + Math.min(0.45, activeSkillIds.length * 0.06 + activeTalentCount * 0.012);
    const styleAtkMult =
      styleId === 'blade' ? 1.16 : styleId === 'sword' ? 1.12 : styleId === 'five_elements' ? 1.14 : 1.04;
    const styleDefMult = styleId === 'body' ? 1.24 : 1.04;
    const styleHpMult = styleId === 'body' ? 1.28 : 1.05;
    return {
      hp: Math.round(720000 * styleHpMult * skillTierBonus),
      atk: Math.round(54000 * styleAtkMult * skillTierBonus),
      def: Math.round(31000 * styleDefMult * skillTierBonus),
      attackSpeed: Math.min(2.6, Math.max(1.0, stats.attackSpeed)),
      hitRate: Math.min(1.0, Math.max(0.88, stats.hitRate)),
      dodgeRate: Math.min(0.65, Math.max(0.1, stats.dodgeRate)),
      critRate: Math.min(0.75, Math.max(0.12, stats.critRate)),
      critDmg: Math.max(1.5, stats.critDmg),
      dmgReduction: Math.min(0.55, stats.dmgReduction),
      armorPen: Math.min(0.55, stats.armorPen),
      comboRate: Math.min(0.65, stats.comboRate),
      counterDmg: Math.round(stats.counterDmg * 0.5),
      styleId,
      activeSkillIds,
      equippedSixSlotCount,
      activeTalentCount,
      kunpengStage: Math.min(4, kp.stage),
      combatPower: Math.round(760000 * skillTierBonus),
    };
  }

  // Projection inherits 88% of reality derived stats (partial gear weight + full martial/talent depth)
  return {
    hp: Math.max(1000, Math.round(stats.maxHp * 0.9)),
    atk: Math.max(200, Math.round(stats.atk * 0.88)),
    def: Math.max(100, Math.round(stats.def * 0.88)),
    attackSpeed: Math.max(0.8, stats.attackSpeed),
    hitRate: Math.max(0.85, stats.hitRate),
    dodgeRate: Math.min(0.75, stats.dodgeRate),
    critRate: Math.min(0.85, stats.critRate),
    critDmg: Math.max(1.4, stats.critDmg),
    dmgReduction: Math.min(0.68, stats.dmgReduction),
    armorPen: Math.min(0.65, stats.armorPen),
    comboRate: Math.min(0.7, stats.comboRate),
    counterDmg: stats.counterDmg,
    styleId,
    activeSkillIds,
    equippedSixSlotCount,
    activeTalentCount,
    kunpengStage: Math.min(4, kp.stage),
    combatPower: stats.combatPower,
  };
}

/**
 * Multi-dimensional combat rating (NOT ATK-only):
 * Evaluates efficiency, survivability, skill/talent usage, resource efficiency, and style synergy.
 */
export function computeMultiDimensionalRating(params: {
  won: boolean;
  timeSec: number;
  remainingHpPct: number;
  proj: ProjectionCombatSnapshot;
  favoredStyleMatch: boolean;
  kunpengSynergyApplied: boolean;
  explorationCount: number;
  solvedPuzzlesCount: number;
}): VirtualGodCombatRating {
  const {
    won,
    timeSec,
    remainingHpPct,
    proj,
    favoredStyleMatch,
    kunpengSynergyApplied,
    explorationCount,
    solvedPuzzlesCount,
  } = params;

  const efficiencyScore = won
    ? Math.max(40, Math.min(220, Math.round(220 - Math.max(0, timeSec - 8) * 3.8)))
    : Math.max(15, Math.min(90, Math.round(timeSec * 2)));

  const survivalScore = Math.max(
    0,
    Math.min(220, Math.round((remainingHpPct / 100) * 190 + proj.dmgReduction * 45 + proj.dodgeRate * 35))
  );

  const skillScore = Math.min(
    200,
    Math.round(
      proj.activeSkillIds.length * 24 +
        Math.min(60, proj.activeTalentCount * 4) +
        proj.critRate * 65 +
        proj.comboRate * 55
    )
  );

  const resourceScore = Math.min(
    180,
    Math.round(
      75 +
        proj.equippedSixSlotCount * 11 +
        Math.min(35, explorationCount * 1.2) +
        Math.min(25, solvedPuzzlesCount * 4)
    )
  );

  const styleSynergyScore = Math.min(
    180,
    Math.round(
      70 +
        (favoredStyleMatch ? 55 : 15) +
        (kunpengSynergyApplied ? proj.kunpengStage * 14 : proj.kunpengStage * 6)
    )
  );

  const rawTotal = efficiencyScore + survivalScore + skillScore + resourceScore + styleSynergyScore;
  const totalScore = won ? Math.min(1000, rawTotal) : Math.min(480, Math.round(rawTotal * 0.55));
  const grade: VirtualGodCombatRating['grade'] =
    totalScore >= 900
      ? 'S+'
      : totalScore >= 820
        ? 'S'
        : totalScore >= 700
          ? 'A'
          : totalScore >= 560
            ? 'B'
            : 'C';

  return {
    efficiencyScore,
    survivalScore,
    skillScore,
    resourceScore,
    styleSynergyScore,
    totalScore,
    grade,
    breakdownNote: `效率 ${efficiencyScore} · 生存 ${survivalScore} · 功法神通 ${skillScore} · 底蕴配装 ${resourceScore} · 流派协同 ${styleSynergyScore}`,
  };
}

interface SimDuelOutcome {
  won: boolean;
  timeSec: number;
  remainingHpPct: number;
  damageTaken: number;
  narrative: string;
}

function simulateProjectionDuel(
  proj: ProjectionCombatSnapshot,
  enemy: { name: string; hp: number; atk: number; def: number; speed: number; dodge: number },
  tacticalBonus = 1.0,
  waves = 1
): SimDuelOutcome {
  let curHp = proj.hp;
  let totalTime = 0;
  let totalDamageTaken = 0;

  for (let w = 1; w <= waves; w++) {
    const waveScale = 1 + (w - 1) * 0.14;
    let enemyHp = Math.round(enemy.hp * waveScale);
    const enemyAtk = Math.round(enemy.atk * waveScale);
    const enemyDef = Math.round(enemy.def * waveScale);

    const effEnemyDef = Math.max(0, enemyDef * (1 - proj.armorPen));
    const playerHit = Math.max(0.55, Math.min(1.0, proj.hitRate - enemy.dodge * 0.45));
    const critMult = 1 + proj.critRate * Math.max(0.2, proj.critDmg - 1);
    const comboMult = 1 + proj.comboRate * 0.48 + Math.min(0.28, proj.activeSkillIds.length * 0.045);
    const playerDps =
      Math.max(120, proj.atk - effEnemyDef * 0.55) *
      proj.attackSpeed *
      playerHit *
      critMult *
      comboMult *
      tacticalBonus;

    const enemyHit = Math.max(0.22, 0.92 - proj.dodgeRate * 0.85);
    const enemyDps =
      Math.max(60, enemyAtk - proj.def * 0.65) *
      (1 - proj.dmgReduction) *
      enemy.speed *
      enemyHit;

    const effectiveDps = playerDps + proj.counterDmg * enemy.speed * 0.3;
    const waveTime = Math.max(1.5, Math.min(60, enemyHp / Math.max(1, effectiveDps)));
    const dmg = Math.round(enemyDps * waveTime);

    totalTime += waveTime;
    totalDamageTaken += dmg;
    curHp -= dmg;

    if (curHp <= 0) {
      return {
        won: false,
        timeSec: Number(totalTime.toFixed(1)),
        remainingHpPct: 0,
        damageTaken: totalDamageTaken,
        narrative:
          waves > 1
            ? `第 ${w}/${waves} 波遭【${enemy.name}】压制，精神投影溃散退出（现实装备与修为毫发无损）。`
            : `不敌【${enemy.name}】，精神投影溃散退出（现实装备与背包安全无损）。`,
      };
    }

    // Limited inter-wave recovery in gauntlet trials (12% max HP)
    if (w < waves) {
      curHp = Math.min(proj.hp, curHp + Math.round(proj.hp * 0.12));
    }
  }

  const remainingHpPct = Math.max(1, Math.min(100, Math.round((curHp / proj.hp) * 100)));
  return {
    won: true,
    timeSec: Number(totalTime.toFixed(1)),
    remainingHpPct,
    damageTaken: totalDamageTaken,
    narrative:
      waves > 1
        ? `成功连破 ${waves} 波【${enemy.name}】，耗时 ${totalTime.toFixed(1)} 秒，剩余气血 ${remainingHpPct}%！`
        : `精神投影力克【${enemy.name}】，耗时 ${totalTime.toFixed(1)} 秒，剩余气血 ${remainingHpPct}%！`,
  };
}

function checkAndRewardBrokenBaselineRecords(state: GameState): string[] {
  const vgr = ensureVirtualGodRealmState(state);
  const brokenNotes: string[] = [];

  const highestZoneCount = vgr.unlockedZones.length;
  const clearedRecords = Object.values(vgr.trialRecords);
  const bestFastest = clearedRecords.length > 0
    ? Math.min(...clearedRecords.map((r) => r.bestTimeSec))
    : 999;
  const bestHpPct = clearedRecords.length > 0
    ? Math.max(...clearedRecords.map((r) => r.highestRemainingHpPct))
    : 0;
  const bestScore = clearedRecords.length > 0
    ? Math.max(...clearedRecords.map((r) => r.bestScore))
    : 0;

  for (const base of VIRTUAL_GOD_BASELINE_RECORDS) {
    if (vgr.brokenRecordIds.includes(base.id)) continue;
    let broken = false;
    if (base.category === 'highest_zone' && highestZoneCount > base.value) broken = true;
    if (base.category === 'fastest_clear' && bestFastest < base.value) broken = true;
    if (base.category === 'least_damage' && bestHpPct > base.value) broken = true;
    if (base.category === 'win_streak' && vgr.bestStreak > base.value) broken = true;
    if (base.category === 'special_puzzles' && vgr.solvedRuins.length > base.value) broken = true;
    if (base.category === 'style_score' && bestScore > base.value) broken = true;

    if (broken) {
      vgr.brokenRecordIds.push(base.id);
      vgr.points += base.breakRewardPoints;
      vgr.totalPointsEarned += base.breakRewardPoints;
      const note = `打破虚神界古碑纪录【${base.holderTitle}】！额外获赐虚神积分 +${base.breakRewardPoints}！`;
      brokenNotes.push(note);
      if (!vgr.specialAchievements.includes(`破碑：${base.holderTitle}`)) {
        vgr.specialAchievements.push(`破碑：${base.holderTitle}`);
      }
      appendLog(state, 'realm', note, 'rare');
    }
  }

  return brokenNotes;
}

export interface VirtualGodTrialRunResult {
  ok: boolean;
  won: boolean;
  message: string;
  timeSec?: number;
  remainingHpPct?: number;
  rating?: VirtualGodCombatRating;
  pointsGained?: number;
  brokenRecords?: string[];
}

/**
 * Executes one of the 6 distinct Virtual God Realm trial types:
 * basic_combat | gauntlet | survival | agility | puzzle | comprehensive.
 *
 * Guarantees: failure NEVER damages reality equipment, inventory, copper, or main quest progress!
 */
export function runVirtualGodTrial(
  state: GameState,
  trialId: string,
  options: { puzzleAnswerId?: string; now?: number } = {}
): VirtualGodTrialRunResult {
  const writeGate = checkGlobalStateMutationAllowed(state, '挑战虚神界试炼', options.now);
  if (!writeGate.allowed) {
    return { ok: false, won: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const now = options.now ?? Date.now();
  const entry = checkVirtualGodEntry(state);
  if (!entry.eligible) {
    return { ok: false, won: false, message: '尚未满足虚神界准入条件，无法开启试炼。' };
  }

  const trial = VIRTUAL_GOD_TRIAL_MAP[trialId];
  if (!trial) {
    return { ok: false, won: false, message: '未找到指定虚神界试炼。' };
  }

  const vgr = ensureVirtualGodRealmState(state);
  if (!vgr.enteredAt) vgr.enteredAt = now;
  refreshVirtualGodFatigue(state, now);
  syncVirtualGodZones(state);

  if (!vgr.unlockedZones.includes(trial.zoneId)) {
    return { ok: false, won: false, message: '该试炼所属虚神界区域尚未解锁。' };
  }
  if (state.realmIndex < trial.minRealmIndex) {
    return {
      ok: false,
      won: false,
      message: `需要境界达到【${getRealmByIndex(trial.minRealmIndex).fullName}】方可开启此试炼。`,
    };
  }
  if (vgr.fatigue + trial.fatigueCost > vgr.maxFatigue) {
    return {
      ok: false,
      won: false,
      message: `当前精神疲劳过高（${vgr.fatigue}/${vgr.maxFatigue}），请先静心调神恢复再挑战。`,
    };
  }

  vgr.fatigue = Math.min(vgr.maxFatigue, vgr.fatigue + trial.fatigueCost);
  vgr.lastFatigueUpdateAt = now;

  const proj = buildSpiritualProjectionStats(state, trial.standardizedStats);
  const favoredStyleMatch = Boolean(
    trial.favoredStyles && trial.favoredStyles.includes(proj.styleId)
  );
  const kunpengSynergyApplied = Boolean(trial.kunpengSynergyBonus && proj.kunpengStage > 0);
  const explorationCount = state.exploration?.completedNodes?.length ?? 0;
  const solvedPuzzlesCount = Object.values(state.exploration?.puzzles ?? {}).filter(
    (p) => p.solved
  ).length;

  let outcome: SimDuelOutcome;

  if (trial.type === 'puzzle' && trial.puzzleQuestion) {
    const answerId = options.puzzleAnswerId;
    if (!answerId) {
      vgr.fatigue = Math.max(0, vgr.fatigue - trial.fatigueCost);
      return { ok: false, won: false, message: '请先选择解谜试炼的推演答案。' };
    }
    const correct = answerId === trial.puzzleQuestion.correctId;
    outcome = {
      won: correct,
      timeSec: correct ? 9.5 : 14.0,
      remainingHpPct: correct ? 100 : 45,
      damageTaken: correct ? 0 : Math.round(proj.hp * 0.55),
      narrative: correct
        ? `精神推演丝丝入扣，成功破译【${trial.name}】古碑禁制！`
        : `推演失误，古碑反震令精神投影受挫（可查看提示后重试，无现实损失）。`,
    };
    if (correct && !vgr.solvedRuins.includes(trial.id)) {
      vgr.solvedRuins.push(trial.id);
    }
  } else if (trial.type === 'survival') {
    // Survival trial: survive N turns of heavy onslaught
    const turns = trial.targetSurviveTurns ?? 12;
    const styleSurviveBonus = proj.styleId === 'body' ? 0.8 : proj.styleId === 'agility' ? 0.84 : 1.0;
    const effHitChance = Math.max(0.18, 0.94 - proj.dodgeRate * 0.9);
    const dmgPerTurn =
      Math.max(100, trial.enemyAtk - proj.def * 0.72) *
      (1 - proj.dmgReduction) *
      effHitChance *
      styleSurviveBonus;
    const totalDmg = Math.round(dmgPerTurn * turns);
    const leftHp = proj.hp - totalDmg;
    const won = leftHp > 0;
    const leftPct = won ? Math.max(1, Math.round((leftHp / proj.hp) * 100)) : 0;
    outcome = {
      won,
      timeSec: Number((turns * 1.4).toFixed(1)),
      remainingHpPct: leftPct,
      damageTaken: Math.min(proj.hp, totalDmg),
      narrative: won
        ? `硬撼【${trial.enemyName}】整整 ${turns} 息不倒，剩余气血 ${leftPct}%，极限生存试炼通过！`
        : `第 ${Math.max(1, Math.floor(proj.hp / Math.max(1, dmgPerTurn)))} 息精神投影耗尽崩溃（现实无损，建议堆叠防御/闪避/炼体流派）。`,
    };
  } else if (trial.type === 'agility') {
    // Agility trial: tests dodge, attack speed, agility style & Kunpeng 1..4 stage synergy
    const agilityFactor =
      1 +
      proj.dodgeRate * 1.4 +
      Math.max(0, proj.attackSpeed - 0.9) * 0.55 +
      (proj.styleId === 'agility' ? 0.24 : 0) +
      (kunpengSynergyApplied ? proj.kunpengStage * 0.12 : 0);
    outcome = simulateProjectionDuel(
      proj,
      {
        name: trial.enemyName,
        hp: trial.enemyHp,
        atk: trial.enemyAtk,
        def: trial.enemyDef,
        speed: trial.enemySpeed,
        dodge: trial.enemyDodge,
      },
      agilityFactor,
      1
    );
    if (outcome.won) {
      outcome.narrative = `借身法极速${kunpengSynergyApplied ? `与鲲鹏第${proj.kunpengStage}阶阴阳双翼协同` : ''}穿梭雷矛阵，耗时 ${outcome.timeSec} 秒击碎核心！`;
    }
  } else if (trial.type === 'gauntlet') {
    const styleBonus = favoredStyleMatch ? 1.15 : 1.0;
    outcome = simulateProjectionDuel(
      proj,
      {
        name: trial.enemyName,
        hp: trial.enemyHp,
        atk: trial.enemyAtk,
        def: trial.enemyDef,
        speed: trial.enemySpeed,
        dodge: trial.enemyDodge,
      },
      styleBonus,
      trial.waves ?? 4
    );
  } else if (trial.type === 'comprehensive') {
    // Comprehensive trial: evaluates combat power + 6-slot gear + techniques + exploration + puzzles
    const comprehensiveMult =
      0.85 +
      proj.equippedSixSlotCount * 0.04 +
      Math.min(0.22, proj.activeSkillIds.length * 0.035) +
      Math.min(0.18, explorationCount * 0.008) +
      Math.min(0.14, solvedPuzzlesCount * 0.02) +
      (kunpengSynergyApplied ? proj.kunpengStage * 0.06 : 0);
    outcome = simulateProjectionDuel(
      proj,
      {
        name: trial.enemyName,
        hp: trial.enemyHp,
        atk: trial.enemyAtk,
        def: trial.enemyDef,
        speed: trial.enemySpeed,
        dodge: trial.enemyDodge,
      },
      comprehensiveMult,
      1
    );
  } else {
    // basic_combat
    const styleBonus = favoredStyleMatch ? 1.14 : 1.0;
    outcome = simulateProjectionDuel(
      proj,
      {
        name: trial.enemyName,
        hp: trial.enemyHp,
        atk: trial.enemyAtk,
        def: trial.enemyDef,
        speed: trial.enemySpeed,
        dodge: trial.enemyDodge,
      },
      styleBonus,
      1
    );
  }

  const rating = computeMultiDimensionalRating({
    won: outcome.won,
    timeSec: outcome.timeSec,
    remainingHpPct: outcome.remainingHpPct,
    proj,
    favoredStyleMatch,
    kunpengSynergyApplied,
    explorationCount,
    solvedPuzzlesCount,
  });

  // Update permanent trial record
  const prevRec = vgr.trialRecords[trial.id];
  let pointsGained = 0;

  if (outcome.won) {
    vgr.currentStreak += 1;
    if (vgr.currentStreak > vgr.bestStreak) {
      vgr.bestStreak = vgr.currentStreak;
    }

    const isFirstClear = !vgr.clearedTrials.includes(trial.id);
    if (isFirstClear) {
      vgr.clearedTrials.push(trial.id);
    }

    const gradeMult =
      rating.grade === 'S+' ? 1.35 : rating.grade === 'S' ? 1.2 : rating.grade === 'A' ? 1.05 : 1.0;
    pointsGained = Math.round(
      (isFirstClear ? trial.rewards.firstClearPoints : trial.rewards.vgrPoints) * gradeMult
    );
    vgr.points += pointsGained;
    vgr.totalPointsEarned += pointsGained;
    state.cultivationXp += isFirstClear
      ? trial.rewards.cultivationXp
      : Math.round(trial.rewards.cultivationXp * 0.45);

    if (isFirstClear) {
      for (const it of trial.rewards.items ?? []) {
        addItemToInventory(state, it.itemId, it.count);
      }
      if (trial.rewards.plotFlag) {
        grantPlotFlag(state, trial.rewards.plotFlag);
      }
      if (trial.rewards.title && !state.combatBuild.unlockedTitles.includes(trial.rewards.title)) {
        state.combatBuild.unlockedTitles.push(trial.rewards.title);
      }
    }

    vgr.trialRecords[trial.id] = {
      trialId: trial.id,
      clearedAt: prevRec?.clearedAt ?? now,
      bestTimeSec: prevRec ? Math.min(prevRec.bestTimeSec, outcome.timeSec) : outcome.timeSec,
      lowestRemainingHpPct: prevRec
        ? Math.min(prevRec.lowestRemainingHpPct, outcome.remainingHpPct)
        : outcome.remainingHpPct,
      highestRemainingHpPct: prevRec
        ? Math.max(prevRec.highestRemainingHpPct, outcome.remainingHpPct)
        : outcome.remainingHpPct,
      leastDamageTaken: prevRec
        ? Math.min(prevRec.leastDamageTaken, outcome.damageTaken)
        : outcome.damageTaken,
      bestScore: prevRec ? Math.max(prevRec.bestScore, rating.totalScore) : rating.totalScore,
      bestGrade:
        prevRec && prevRec.bestScore > rating.totalScore ? prevRec.bestGrade : rating.grade,
      styleUsed: proj.styleId,
      skillLoadout: [...proj.activeSkillIds],
      attempts: (prevRec?.attempts ?? 0) + 1,
      clears: (prevRec?.clears ?? 0) + 1,
    };

    syncVirtualGodZones(state);
    syncQuestProgress(state);
  } else {
    // Failure: streak resets + fatigue already consumed; ZERO loss to real gear/bag/progress!
    vgr.currentStreak = 0;
    if (prevRec) {
      prevRec.attempts += 1;
    }
  }

  const brokenRecords = outcome.won ? checkAndRewardBrokenBaselineRecords(state) : [];

  vgr.lastTrialSummary = {
    trialId: trial.id,
    trialName: trial.name,
    won: outcome.won,
    timeSec: outcome.timeSec,
    remainingHpPct: outcome.remainingHpPct,
    rating,
    pointsGained,
    narrative: outcome.narrative,
    timestamp: now,
  };

  appendLog(
    state,
    'combat',
    `【虚神界·${trial.name}】${outcome.won ? `通关（评分 ${rating.totalScore}/${rating.grade}，积分 +${pointsGained}）` : '挑战失败（精神投影退出，现实无损）'}：${outcome.narrative}`,
    outcome.won ? 'rare' : 'cinnabar'
  );

  return {
    ok: true,
    won: outcome.won,
    message: outcome.narrative,
    timeSec: outcome.timeSec,
    remainingHpPct: outcome.remainingHpPct,
    rating,
    pointsGained,
    brokenRecords,
  };
}

/**
 * Challenges one of the Historical Genius Projections in the Virtual God Realm.
 * Adapting Combat Style to match the rival's counterStyles grants +18% tactical counter bonus!
 */
export function challengeGeniusRival(
  state: GameState,
  rivalId: string,
  now = Date.now()
): VirtualGodTrialRunResult {
  const writeGate = checkGlobalStateMutationAllowed(state, '挑战虚神界天骄', now);
  if (!writeGate.allowed) {
    return { ok: false, won: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const entry = checkVirtualGodEntry(state);
  if (!entry.eligible) {
    return { ok: false, won: false, message: '尚未满足虚神界准入条件。' };
  }
  const rival = VIRTUAL_GOD_RIVAL_MAP[rivalId];
  if (!rival) {
    return { ok: false, won: false, message: '未找到指定天骄投影。' };
  }
  const vgr = ensureVirtualGodRealmState(state);
  refreshVirtualGodFatigue(state, now);
  syncVirtualGodZones(state);

  if (!vgr.unlockedZones.includes(rival.zoneId)) {
    return { ok: false, won: false, message: '请先解锁该天骄所在的虚神界区域。' };
  }
  const fatigueCost = 14;
  if (vgr.fatigue + fatigueCost > vgr.maxFatigue) {
    return { ok: false, won: false, message: '精神疲劳已满，请先静心调神恢复。' };
  }
  vgr.fatigue = Math.min(vgr.maxFatigue, vgr.fatigue + fatigueCost);
  vgr.lastFatigueUpdateAt = now;

  const proj = buildSpiritualProjectionStats(state, false);
  const counterMatched = rival.counterStyles.includes(proj.styleId);
  const tacticalBonus = counterMatched ? 1.18 : 1.0;

  const outcome = simulateProjectionDuel(
    proj,
    {
      name: rival.name,
      hp: rival.hp,
      atk: rival.atk,
      def: rival.def,
      speed: rival.attackSpeed,
      dodge: rival.dodgeRate,
    },
    tacticalBonus,
    1
  );

  const rating = computeMultiDimensionalRating({
    won: outcome.won,
    timeSec: outcome.timeSec,
    remainingHpPct: outcome.remainingHpPct,
    proj,
    favoredStyleMatch: counterMatched,
    kunpengSynergyApplied: proj.kunpengStage > 0,
    explorationCount: state.exploration?.completedNodes?.length ?? 0,
    solvedPuzzlesCount: Object.values(state.exploration?.puzzles ?? {}).filter((p) => p.solved).length,
  });

  let pointsGained = 0;
  if (outcome.won) {
    vgr.currentStreak += 1;
    if (vgr.currentStreak > vgr.bestStreak) vgr.bestStreak = vgr.currentStreak;
    const isFirst = !vgr.defeatedRivals.includes(rival.id);
    if (isFirst) {
      vgr.defeatedRivals.push(rival.id);
      if (
        rival.firstClearTitle &&
        !state.combatBuild.unlockedTitles.includes(rival.firstClearTitle)
      ) {
        state.combatBuild.unlockedTitles.push(rival.firstClearTitle);
      }
    }
    pointsGained = isFirst ? Math.round(rival.rewardPoints * 1.5) : rival.rewardPoints;
    vgr.points += pointsGained;
    vgr.totalPointsEarned += pointsGained;
  } else {
    vgr.currentStreak = 0;
  }

  const brokenRecords = outcome.won ? checkAndRewardBrokenBaselineRecords(state) : [];

  const msg = outcome.won
    ? `成功击败【${rival.name}】${counterMatched ? '（流派克制生效 +18%！）' : ''}，评分 ${rating.totalScore}/${rating.grade}，获虚神积分 +${pointsGained}！`
    : `惜败于【${rival.name}】的「${rival.signatureMove}」，精神投影安全退回（提示：${rival.weaknessHint}）。`;

  vgr.lastTrialSummary = {
    trialId: rival.id,
    trialName: `天骄论道 · ${rival.name}`,
    won: outcome.won,
    timeSec: outcome.timeSec,
    remainingHpPct: outcome.remainingHpPct,
    rating,
    pointsGained,
    narrative: msg,
    timestamp: now,
  };
  appendLog(state, 'combat', `【虚神界天骄战】${msg}`, outcome.won ? 'rare' : 'cinnabar');

  return {
    ok: true,
    won: outcome.won,
    message: msg,
    timeSec: outcome.timeSec,
    remainingHpPct: outcome.remainingHpPct,
    rating,
    pointsGained,
    brokenRecords,
  };
}

/**
 * Once-per-Realm Personal Record Projection:
 * Every player may engrave AT MOST ONE stone-stele record projection per realmIndex.
 * Once engraved, that exact snapshot persists permanently and can be challenged as a projection!
 */
export function leaveRealmRecordProjection(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string; record?: VirtualGodRealmProjectionRecord } {
  const writeGate = checkGlobalStateMutationAllowed(state, '留存虚神界境界碑影', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const entry = checkVirtualGodEntry(state);
  if (!entry.eligible) {
    return { ok: false, message: '需先满足虚神界进入条件方可铭刻境界石碑纪录。' };
  }
  const vgr = ensureVirtualGodRealmState(state);
  const realmIdx = state.realmIndex;
  if (vgr.realmRecords[realmIdx]) {
    return {
      ok: false,
      message: `你在【${getRealmByIndex(realmIdx).fullName}】已铭刻过专属石碑投影纪录（每境界限留存 1 份，不可覆盖或重复刷取）。`,
    };
  }

  const proj = buildSpiritualProjectionStats(state, false);
  const rating = computeMultiDimensionalRating({
    won: true,
    timeSec: 18,
    remainingHpPct: 85,
    proj,
    favoredStyleMatch: true,
    kunpengSynergyApplied: proj.kunpengStage > 0,
    explorationCount: state.exploration?.completedNodes?.length ?? 0,
    solvedPuzzlesCount: Object.values(state.exploration?.puzzles ?? {}).filter((p) => p.solved).length,
  });

  const realmName = getRealmByIndex(realmIdx).fullName;
  const record: VirtualGodRealmProjectionRecord = {
    recordId: `vgr_rec_r${realmIdx}_${now}`,
    realmIndex: realmIdx,
    realmName,
    recordedAt: now,
    playerName: state.playerName,
    styleId: proj.styleId,
    combatPower: proj.combatPower,
    hp: proj.hp,
    atk: proj.atk,
    def: proj.def,
    attackSpeed: proj.attackSpeed,
    dodgeRate: proj.dodgeRate,
    critRate: proj.critRate,
    activeSkillIds: [...proj.activeSkillIds],
    ratingScore: rating.totalScore,
    timesChallenged: 0,
    beatenBySelf: false,
  };

  vgr.realmRecords[realmIdx] = record;
  vgr.points += 180;
  vgr.totalPointsEarned += 180;
  const msg = `已在虚神界古老石碑刻下【${realmName}】专属纪录投影（战力 ${proj.combatPower.toLocaleString()} · 综评 ${rating.totalScore}），获积分 +180！此后可随时挑战该境界留影！`;
  appendLog(state, 'realm', msg, 'gold');
  return { ok: true, message: msg, record };
}

/**
 * Challenges a saved per-realm stone-stele record projection (simulates cross-player / past-self record breaking).
 */
export function challengeRealmRecordProjection(
  state: GameState,
  targetRealmIndex: number,
  now = Date.now()
): VirtualGodTrialRunResult {
  const writeGate = checkGlobalStateMutationAllowed(state, '挑战虚神界境界碑影', now);
  if (!writeGate.allowed) {
    return { ok: false, won: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const vgr = ensureVirtualGodRealmState(state);
  const rec = vgr.realmRecords[targetRealmIndex];
  if (!rec) {
    return { ok: false, won: false, message: '该境界尚未在石碑留存可挑战的纪录投影。' };
  }
  refreshVirtualGodFatigue(state, now);
  if (vgr.fatigue + 12 > vgr.maxFatigue) {
    return { ok: false, won: false, message: '精神疲劳过高，请先调神恢复后再挑战纪录投影。' };
  }
  vgr.fatigue = Math.min(vgr.maxFatigue, vgr.fatigue + 12);
  vgr.lastFatigueUpdateAt = now;

  const proj = buildSpiritualProjectionStats(state, false);
  const outcome = simulateProjectionDuel(
    proj,
    {
      name: `${rec.playerName}（${rec.realmName}石碑留影）`,
      hp: rec.hp,
      atk: rec.atk,
      def: rec.def,
      speed: rec.attackSpeed,
      dodge: rec.dodgeRate,
    },
    1.04,
    1
  );

  rec.timesChallenged += 1;
  const rating = computeMultiDimensionalRating({
    won: outcome.won,
    timeSec: outcome.timeSec,
    remainingHpPct: outcome.remainingHpPct,
    proj,
    favoredStyleMatch: true,
    kunpengSynergyApplied: proj.kunpengStage > 0,
    explorationCount: state.exploration?.completedNodes?.length ?? 0,
    solvedPuzzlesCount: Object.values(state.exploration?.puzzles ?? {}).filter((p) => p.solved).length,
  });

  let pointsGained = 0;
  if (outcome.won) {
    const firstBeat = !rec.beatenBySelf;
    rec.beatenBySelf = true;
    pointsGained = firstBeat ? 260 : 90;
    vgr.points += pointsGained;
    vgr.totalPointsEarned += pointsGained;
  }

  const msg = outcome.won
    ? `成功打破【${rec.realmName}】石碑留影纪录！超越昔日自我，获虚神积分 +${pointsGained}！`
    : `未能突破【${rec.realmName}】石碑留影，精神投影安全退回。`;

  appendLog(state, 'combat', `【石碑留影破极】${msg}`, outcome.won ? 'rare' : 'cinnabar');
  return {
    ok: true,
    won: outcome.won,
    message: msg,
    timeSec: outcome.timeSec,
    remainingHpPct: outcome.remainingHpPct,
    rating,
    pointsGained,
  };
}

/**
 * Kunpeng Inheritance (Stages 1..4 ONLY; Stage 5 strictly locked!) × Combat Style Synergy Drill.
 * Verifies real compatibility & synergy between Kunpeng Yin-Yang Twin Wings and Sword/Body/Five-Elements/Blade/Agility.
 */
export function runKunpengStyleSynergyDrill(
  state: GameState,
  styleId: CombatStyleId,
  now = Date.now()
): { ok: boolean; message: string; score?: number; synergyBonusPct?: number } {
  const writeGate = checkGlobalStateMutationAllowed(state, '鲲鹏战法协同演练', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const entry = checkVirtualGodEntry(state);
  if (!entry.eligible) {
    return { ok: false, message: '请先满足虚神界进入条件后再开启鲲鹏流派协同演武。' };
  }
  const kp = getKunpengActiveBonuses(state);
  if (kp.stage <= 0) {
    return { ok: false, message: '尚未掌握太古鲲鹏一至四阶传承，无法开启鲲鹏协同演武。' };
  }
  const cappedStage = Math.min(4, kp.stage); // Strictly stages 1..4 only; stage 5 remains sealed!
  const vgr = ensureVirtualGodRealmState(state);
  refreshVirtualGodFatigue(state, now);
  const fatigueCost = 12;
  if (vgr.fatigue + fatigueCost > vgr.maxFatigue) {
    return {
      ok: false,
      message: `精神疲劳过高（${vgr.fatigue}/${vgr.maxFatigue}），请先静心调神恢复后再演武。`,
    };
  }
  vgr.fatigue = Math.min(vgr.maxFatigue, vgr.fatigue + fatigueCost);
  vgr.lastFatigueUpdateAt = now;

  // Authentic distinct synergy profiles for each style paired with Kunpeng Yin-Yang Twin Wings
  const styleSynergyProfiles: Record<CombatStyleId, { name: string; basePct: number; desc: string }> = {
    agility: {
      name: '身法流 · 鲲鹏极速共鸣',
      basePct: 24,
      desc: '极速闪避与阴阳双翼反掠无缝叠加，机动爆发拉满。',
    },
    sword: {
      name: '剑道流 · 扶摇破甲剑意',
      basePct: 20,
      desc: '以鲲鹏翼速催动高频剑气连击，破甲切入凌厉绝伦。',
    },
    body: {
      name: '炼体流 · 阴阳宝血护体',
      basePct: 18,
      desc: '太阴水幕化劲减伤配太阳反震，攻守兼备容错极高。',
    },
    five_elements: {
      name: '五行灵法流 · 太阴太阳五行生克',
      basePct: 22,
      desc: '鲲鹏阴阳二气调和五行灵术循环，显著放大元素爆发。',
    },
    blade: {
      name: '霸刀流 · 裂空斩浪重击',
      basePct: 19,
      desc: '借扶摇冲势放大单次重刀斩杀伤害，一刀断海。',
    },
  };

  const profile = styleSynergyProfiles[styleId];
  const synergyBonusPct = profile.basePct + cappedStage * 5;
  const proj = buildSpiritualProjectionStats(state, false);
  const score = Math.min(
    1000,
    Math.round(
      520 +
        cappedStage * 68 +
        synergyBonusPct * 3.5 +
        proj.dodgeRate * 140 +
        proj.attackSpeed * 45
    )
  );

  const prev = vgr.kunpengSynergyDrills[styleId];
  const firstClear = !prev;
  vgr.kunpengSynergyDrills[styleId] = {
    styleId,
    bestScore: prev ? Math.max(prev.bestScore, score) : score,
    synergyBonusPct,
    clearedAt: now,
  };

  const pts = firstClear ? 160 : 50;
  vgr.points += pts;
  vgr.totalPointsEarned += pts;

  const msg = `完成鲲鹏（第 ${cappedStage} 阶）×【${profile.name}】协同演武！协同增幅 +${synergyBonusPct}%，演武评分 ${score}，获积分 +${pts}！（第五阶完整传承仍封印待后续上界篇章）`;
  appendLog(state, 'realm', msg, 'jade');
  return { ok: true, message: msg, score, synergyBonusPct };
}

/**
 * Redeems Virtual God Realm Exchange Shop items.
 * Strictly NEVER sells complete top-tier inheritances or bypasses locked talent story gates!
 */
export function purchaseVirtualGodShopItem(
  state: GameState,
  shopItemId: string,
  targetTalentId?: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '购买虚神界宝阁物品');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const entry = checkVirtualGodEntry(state);
  if (!entry.eligible) {
    return { ok: false, message: '需先满足虚神界进入条件方可在兑换殿兑换。' };
  }
  const item = VIRTUAL_GOD_SHOP_ITEMS.find((s) => s.id === shopItemId);
  if (!item) return { ok: false, message: '未找到指定虚神界兑换品。' };

  const vgr = ensureVirtualGodRealmState(state);
  const bought = vgr.purchasedShopCounts[item.id] ?? 0;
  if (item.maxPurchases && bought >= item.maxPurchases) {
    return { ok: false, message: `【${item.name}】已达兑换上限（${bought}/${item.maxPurchases}）。` };
  }
  if (vgr.points < item.costPoints) {
    return {
      ok: false,
      message: `虚神积分不足（需 ${item.costPoints}，当前 ${vgr.points}）。`,
    };
  }

  // Owned-talent comprehension boost: strictly requires an already-unlocked talent!
  if (item.category === 'comprehension' && item.comprehensionBoostPct) {
    ensureTalentsState(state);
    let chosenId = targetTalentId;
    if (!chosenId) {
      const candidate = Object.values(state.talents.entries).find(
        (e) => e.unlocked && e.comprehension < 100 && TALENTS[e.id]
      );
      chosenId = candidate?.id;
    }
    if (!chosenId) {
      return {
        ok: false,
        message: '当前没有已觉醒且未圆满（<100%）的天赋神通可催悟（虚神悟道严守解锁链，不可跳过未解锁剧情）。',
      };
    }
    const entryTalent = state.talents.entries[chosenId];
    if (!entryTalent?.unlocked) {
      return {
        ok: false,
        message: '该神通尚未按原有探索/剧情链觉醒，虚神悟道不可跳过解锁条件！',
      };
    }
    if (entryTalent.comprehension >= 100) {
      return { ok: false, message: `【${TALENTS[chosenId]?.name ?? chosenId}】感悟度已达 100%。` };
    }

    vgr.points -= item.costPoints;
    vgr.purchasedShopCounts[item.id] = bought + 1;
    entryTalent.comprehension = Math.min(
      100,
      Math.round((entryTalent.comprehension + item.comprehensionBoostPct) * 10) / 10
    );
    const msg = `消耗 ${item.costPoints} 虚神积分催悟【${TALENTS[chosenId]?.name ?? chosenId}】，感悟度提升至 ${Math.floor(entryTalent.comprehension)}%！`;
    appendLog(state, 'realm', msg, 'gold');
    return { ok: true, message: msg };
  }

  vgr.points -= item.costPoints;
  vgr.purchasedShopCounts[item.id] = bought + 1;

  if (item.rewardTitle) {
    ensureCombatBuildState(state);
    if (!state.combatBuild.unlockedTitles.includes(item.rewardTitle)) {
      state.combatBuild.unlockedTitles.push(item.rewardTitle);
    }
  }
  if (item.rewardItemId && ITEMS[item.rewardItemId]) {
    addItemToInventory(state, item.rewardItemId, item.rewardCount ?? 1);
  }
  if (item.rewardPlotFlag) {
    grantPlotFlag(state, item.rewardPlotFlag);
    syncVirtualGodZones(state);
  }

  const msg = `已消耗 ${item.costPoints} 虚神积分兑换【${item.name}】！`;
  appendLog(state, 'loot', msg, 'gold');
  syncQuestProgress(state);
  return { ok: true, message: msg };
}

export interface VirtualGodLeaderboardRow {
  category: VirtualGodLeaderboardCategory;
  categoryLabel: string;
  baselineHolder: string;
  baselineDisplay: string;
  playerDisplay: string;
  playerBeatBaseline: boolean;
  breakRewardPoints: number;
  note: string;
}

const LEADERBOARD_LABELS: Record<VirtualGodLeaderboardCategory, string> = {
  highest_zone: '最高试炼区域层数',
  fastest_clear: '最快通关耗时',
  least_damage: '最少受到伤害（最高余血）',
  win_streak: '虚神界最高连胜纪录',
  special_puzzles: '特殊解谜遗迹破阵数',
  style_score: '流派多维综合最高评分',
};

export function getVirtualGodLeaderboards(state: GameState): VirtualGodLeaderboardRow[] {
  const vgr = ensureVirtualGodRealmState(state);
  const recs = Object.values(vgr.trialRecords);
  const bestFastest = recs.length > 0 ? Math.min(...recs.map((r) => r.bestTimeSec)) : null;
  const bestHp = recs.length > 0 ? Math.max(...recs.map((r) => r.highestRemainingHpPct)) : null;
  const bestScore = recs.length > 0 ? Math.max(...recs.map((r) => r.bestScore)) : null;

  return VIRTUAL_GOD_BASELINE_RECORDS.map((b) => {
    let playerDisplay = '暂无纪录';
    if (b.category === 'highest_zone') {
      playerDisplay = `第 ${vgr.unlockedZones.length} 试炼区`;
    } else if (b.category === 'fastest_clear') {
      playerDisplay = bestFastest !== null ? `${bestFastest.toFixed(1)} 秒` : '尚未通关';
    } else if (b.category === 'least_damage') {
      playerDisplay = bestHp !== null ? `剩余气血 ${bestHp}%` : '尚未通关';
    } else if (b.category === 'win_streak') {
      playerDisplay = `${vgr.bestStreak} 连胜`;
    } else if (b.category === 'special_puzzles') {
      playerDisplay = `${vgr.solvedRuins.length} 座古阵遗迹`;
    } else if (b.category === 'style_score') {
      playerDisplay = bestScore !== null ? `${bestScore} 分` : '尚未评分';
    }

    return {
      category: b.category,
      categoryLabel: LEADERBOARD_LABELS[b.category],
      baselineHolder: `${b.holderName}（${b.holderTitle}）`,
      baselineDisplay: b.displayValue,
      playerDisplay,
      playerBeatBaseline: vgr.brokenRecordIds.includes(b.id),
      breakRewardPoints: b.breakRewardPoints,
      note: b.note,
    };
  });
}

/**
 * Diminishing return multiplier for repeated clears of Lower Realm Eight Regions
 * to prevent infinite farming loops (1st: 100%, 2nd: 60%, 3rd: 35%, 4th+: 20%; resets after 24h).
 */
export function getRegionalDiminishingMultiplier(
  state: GameState,
  regionMapId: string,
  now = Date.now()
): { multiplier: number; clearsToday: number; label: string } {
  const vgr = ensureVirtualGodRealmState(state);
  const entry = vgr.regionalClearCounts[regionMapId];
  const anchor = entry ? (entry.windowStartAt ?? entry.lastClearedAt) : 0;
  if (!entry || now < anchor || now - anchor >= 24 * 60 * 60 * 1000) {
    return { multiplier: 1.0, clearsToday: 0, label: '首通/满额收益（100%）' };
  }
  const c = entry.count;
  if (c === 1) return { multiplier: 0.6, clearsToday: c, label: '二刷递减（60%收益）' };
  if (c === 2) return { multiplier: 0.35, clearsToday: c, label: '三刷递减（35%收益）' };
  return { multiplier: 0.2, clearsToday: c, label: '高频防刷递减（20%收益·24h重置）' };
}

export function recordRegionalClear(
  state: GameState,
  regionMapId: string,
  now = Date.now()
): { multiplierApplied: number; nextCount: number } {
  const writeGate = checkGlobalStateMutationAllowed(state, '记录虚神界地域首通', now);
  if (!writeGate.allowed) {
    return { multiplierApplied: 1, nextCount: state.virtualGodRealm?.regionalClearCounts[regionMapId]?.count ?? 0 };
  }
  const vgr = ensureVirtualGodRealmState(state);
  const existing = vgr.regionalClearCounts[regionMapId];
  const info = getRegionalDiminishingMultiplier(state, regionMapId, now);
  const nextCount = info.clearsToday + 1;
  const windowStartAt =
    info.clearsToday === 0
      ? now
      : (existing?.windowStartAt ?? existing?.lastClearedAt ?? now);
  vgr.regionalClearCounts[regionMapId] = {
    count: nextCount,
    lastClearedAt: now,
    windowStartAt,
  };
  return { multiplierApplied: info.multiplier, nextCount };
}

export function getAllVirtualGodZonesStatus(state: GameState) {
  const vgr = ensureVirtualGodRealmState(state);
  syncVirtualGodZones(state);
  return VIRTUAL_GOD_ZONES.map((z) => {
    const unlocked = vgr.unlockedZones.includes(z.id);
    const trials = VIRTUAL_GOD_TRIALS.filter((t) => t.zoneId === z.id);
    const clearedCount = trials.filter((t) => vgr.clearedTrials.includes(t.id)).length;
    const rivals = VIRTUAL_GOD_GENIUS_RIVALS.filter((r) => r.zoneId === z.id);
    return {
      zone: z,
      unlocked,
      trials,
      clearedCount,
      rivals,
    };
  });
}
