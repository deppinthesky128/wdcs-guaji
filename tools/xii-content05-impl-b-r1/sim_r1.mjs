import { buildR1PanelState } from './panel_builder_r1.mjs';
import { simulatePeriodicEncounter } from '../../src/game/systems/combatSystem.ts';
import { VOLUME12_MONSTERS } from '../../src/game/data/volume12WorldData.ts';
import { addItemToInventory } from '../../src/game/systems/inventorySystem.ts';
import { checkV12OperationAuthority, ensureVolume12State } from '../../src/game/systems/volume12System.ts';
import { VOLUME12_C05_PUZZLE_MAP } from '../../src/game/data/volume12Content05Data.ts';

export const R1_NOW = Date.UTC(2026, 11, 18, 6, 0, 0);
export const PROTECTOR = 'v12_boss_anlan_altar_protector';
export const ANCESTORS = [
  'v12_boss_ancestor_01_gaoyang','v12_boss_ancestor_02_cangyuan','v12_boss_ancestor_03_moshu','v12_boss_ancestor_04_qijin',
  'v12_boss_ancestor_05_huanyou','v12_boss_ancestor_06_loushang','v12_boss_ancestor_07_mingyan','v12_boss_ancestor_08_xue',
  'v12_boss_ancestor_09_chaoji','v12_boss_ancestor_10_kuihuang',
];
export const PREP_IDS = ['puz_v12_c05_k02', 'puz_v12_c05_k04', 'puz_v12_c05_k05', 'puz_v12_c05_k06', 'puz_v12_c05_k07'];
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function applyPrep(state, level) {
  if (level === 'none') return;
  const c05 = ensureVolume12State(state).c05;
  for (const pid of PREP_IDS) {
    const total = VOLUME12_C05_PUZZLE_MAP[pid].stages.length;
    if (level === 'full') c05.puzzleProgress[pid] = { completedStages: Array.from({ length: total }, (_, i) => i + 1), cleared: true, clearedAt: R1_NOW };
    else c05.puzzleProgress[pid] = { completedStages: [1], cleared: false };
  }
}
export function summarizeMech(mech) {
  if (!mech) return null;
  const r6 = (x) => Number((x ?? 0).toFixed(6));
  return {
    effectiveAttackCount: mech.effectiveAttackCount, protectorPhase: mech.protectorPhase, intentStacks: mech.intentStacks,
    darkMarkTriggers: mech.darkMarkTriggers, darkMarkRemainingSec: r6(mech.darkMarkRemainingSec),
    shieldTriggersUsed: mech.shieldTriggersUsed, shieldHp: mech.shieldHp,
    healTriggersUsed: mech.healTriggersUsed, totalHealAmount: mech.totalHealAmount, totalHealMaxHpRatio: r6(mech.totalHealMaxHpRatio),
    periodicTriggers: mech.periodicTriggers, stacks: mech.stacks,
    specialAttackCount: mech.specialAttackCount, specialPending: mech.specialPending,
    revivesUsed: mech.revivesUsed, corruptionPulseCount: mech.corruptionPulseCount,
    totalNetErosion: Number((mech.totalNetErosion ?? 0).toFixed(3)),
    yinYangForm: mech.yinYangForm, yinYangCycles: mech.yinYangCycles,
    kuihuangCounterUsed: mech.kuihuangCounterUsed, kuihuangPhase: mech.kuihuangPhase,
    playerOutputSuppressRatio: mech.playerOutputSuppressRatio ?? 0, playerHealSuppressRatio: mech.playerHealSuppressRatio ?? 0,
    playerOutputSuppressRemainingSec: r6(mech.playerOutputSuppressRemainingSec), playerHealSuppressRemainingSec: r6(mech.playerHealSuppressRemainingSec),
    prep: mech.prepSnapshot,
  };
}
export function runR1Scenario(opts) {
  const { panelId, bossId, prepLevel = 'full', seed = 42, seconds = 420, mode = 'online', override = null, tech = false, pills = 0, corruptionInit = null } = opts;
  const { state, stats, record } = buildR1PanelState(panelId);
  const monsterBase = VOLUME12_MONSTERS[bossId];
  const monster = override ? { ...monsterBase, ...override } : monsterBase;
  state.currentMapId = monsterBase.mapId;
  applyPrep(state, prepLevel);
  if (typeof corruptionInit === 'number') state.volume12.v12Corruption = corruptionInit;
  if (tech) {
    state.techniques['tech_six_reincarnation'] = { level: 10, proficiency: 0 };
    state.currentQi = stats.maxQi;
  }
  if (pills > 0) {
    addItemToInventory(state, 'pill_v12_pure_lotus_dew', pills);
    addItemToInventory(state, 'pill_v12_clear_origin_elixir', pills);
  }
  state.currentHp = stats.maxHp;
  const mapAuth = checkV12OperationAuthority(state, 'map_travel', monsterBase.mapId, R1_NOW);
  const bossAuth = checkV12OperationAuthority(state, 'boss_combat', bossId, R1_NOW);
  if (!mapAuth.ok || !bossAuth.ok) return { panelId, bossId, prepLevel, seed, result: 'AUTHORITY_BLOCKED', reason: mapAuth.reason ?? bossAuth.reason };
  const beforeCorr = state.volume12.v12Corruption ?? 0;
  const t0 = Date.now();
  let res;
  try { res = simulatePeriodicEncounter(state, monster, stats, seconds, R1_NOW + seed * 1000, rng(seed), mode); }
  catch (e) { return { panelId, bossId, prepLevel, seed, result: 'ENGINE_ERROR', error: String(e?.message ?? e) }; }
  const engineMs = Date.now() - t0;
  const won = Boolean(res.won);
  const defeated = !won && (res.minHp === 0 || res.hp <= 1);
  const result = won ? 'WIN' : defeated ? 'LOSS' : 'TIMEOUT';
  const healByBoss = res.c05Mech?.totalHealAmount ?? 0;
  const phaseHeal = (res.totals?.periodicHeal ?? 0) + (res.totals?.revivalHeal ?? 0);
  const totalOutput = Math.max(0, monster.hp - res.remaining) + healByBoss + phaseHeal;
  const totalDamageTaken = Math.max(0, stats.maxHp - res.minHp);
  const finite = [res.elapsedSec, res.hp, res.remaining, res.minHp, totalOutput].every(Number.isFinite);
  return {
    panelId, bossId, prepLevel, seed, mode, result,
    evidenceClass: record.evidenceClass,
    elapsedSec: Number(res.elapsedSec.toFixed(2)),
    playerStats: { atk: stats.atk, def: stats.def, maxHp: stats.maxHp, attackSpeed: stats.attackSpeed, critRate: stats.critRate, critDmg: stats.critDmg, armorPen: stats.armorPen, dmgReduction: stats.dmgReduction },
    bossStatsUsed: { hp: monster.hp, atk: monster.atk, def: monster.def, attackSpeed: monster.attackSpeed },
    totalOutput: Math.round(totalOutput), totalHealByBoss: Math.round(healByBoss),
    totalDamageTaken: Math.round(totalDamageTaken),
    minHpRatio: Number((res.minHp / stats.maxHp).toFixed(4)),
    endHpRatio: Number((res.hp / stats.maxHp).toFixed(4)),
    pillsConsumed: res.healingItemsConsumed, phasesTriggered: res.phasesTriggered,
    mech: summarizeMech(res.c05Mech),
    corruptionBefore: beforeCorr, corruptionAfter: Number((res.v12CorruptionAfter ?? beforeCorr).toFixed(3)),
    corruptionDelta: Number(((res.v12CorruptionAfter ?? beforeCorr) - beforeCorr).toFixed(3)),
    remainingBossHp: Math.round(res.remaining), killDelta: res.killDelta, finite, engineMs,
    recoveryMode: tech ? 'technique_six_reincarnation' : pills > 0 ? 'pills_supplied_auto_combat_excludes_v12_pill' : 'none',
  };
}
