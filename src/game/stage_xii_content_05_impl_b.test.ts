import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Volume12View } from '../components/Volume12View';
import { CombatView } from '../components/CombatView';
import { REALMS } from './data/realms';
import { ITEMS } from './data/items';
import { TECHNIQUES } from './data/techniques';
import {
  VOLUME12_MONSTERS,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_CORE_MAP_IDS,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_SAGE_MARK_EVIDENCE_SPECS,
} from './data/volume12WorldData';
import {
  V12_C05_BOSS_MECH_IDS,
  V12_C05_ANCESTOR_IDS,
  V12_C05_ALTAR_PROTECTOR_ID,
  V12_C05_MECH_PARAMS,
  initV12C05MechState,
  clearV12C05CombatRuntime,
  resolveVerifiedV12C05PrepSnapshot,
  getV12C05BossRuntimeModifiers,
  recordV12C05EffectiveBossAttack,
  consumeV12C05SpecialAttackOnSwing,
  applyV12C05BossDamage,
  applyV12C05PostDamageHooks,
  tickV12C05CombatMechanics,
  getV12C05CombatHudSnapshot,
  isV12C05CombatMechMonster,
} from './systems/volume12C05CombatMech';
import { isV12C03CombatMechMonster, V12_C03_ANLAN_IDS } from './systems/volume12C03CombatMech';
import { isV12C04CombatMechMonster, V12_C04_BOSS_MECH_IDS } from './systems/volume12C04CombatMech';
import { applyV11HardMaxHitCap } from './systems/v11CombatBalance';
import {
  simulatePeriodicEncounter,
  startCombatActivity,
  tickCombat,
  stopActivityIfLeavingCombatMap,
  applyCombatPlayerHpRecovery,
} from './systems/combatSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { addItemToInventory, equipInventoryItem, getItemCount } from './systems/inventorySystem';
import {
  executeV12EquipmentStrengthening,
  getV12EquipmentStrengtheningCost,
  getV12StrengtheningCapForAuthority,
} from './systems/volume12EquipmentStrengtheningSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import {
  SAVE_SLOT_IDS,
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
} from './systems/saveSystem';
import {
  checkV12OperationAuthority,
  cloneVolume12State,
  enterVolume12,
  evaluateV12ShatterOriginReadiness,
  executeV12C05WorldSeal,
  getV12C05WorldSealReadiness,
  getV12CorruptionResistance,
  resolveVolume12Ending,
  applyV12Corruption,
  useV12PurificationPill,
} from './systems/volume12System';
import {
  settleV12C05SourceEntitlement,
  settleV12C05CombatVictoryRewards,
  getV12C05PendingEntitlementsOverview,
  isV12C05SourceActivated,
  isV12C05LedgerCategoryActivated,
  isV12C05StageActivatedInBuild,
  submitV12C05PuzzleAttempt,
} from './systems/volume12Content05System';
import { sanitizeV12C05State } from './systems/volume12Content05State';
import { VOLUME12_C05_LEDGER_MAP, VOLUME12_C05_PUZZLE_MAP } from './data/volume12Content05Data';
import { initBossPhaseRuntimeState } from './systems/bossPhaseEngine';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';
import type { EquipmentSlot, GameState, Volume12AuthorityLevel } from './types';

const T0 = Date.UTC(2026, 11, 18, 5, 0, 0);
const PROTECTOR = V12_C05_ALTAR_PROTECTOR_ID;
const M22 = 'xii_m22_myriad_ancestor_altar_periphery';
const M23 = 'xii_m23_ten_ancestor_oblivion_hall';
const M24 = 'xii_m24_primordial_ultimate_altar';
const FZ_DIR = path.resolve('docs/design/volume12/content05/frozen');
const IMPL_B_DIR = path.resolve('docs/design/volume12/content05/impl-b');

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIXTURE_AFFIXES = [
  { id: 'af_atk', stat: 'atk' as const, label: '攻击', value: 100 },
  { id: 'af_hp', stat: 'maxHp' as const, label: '气血', value: 100 },
  { id: 'af_def', stat: 'def' as const, label: '防御', value: 100 },
  { id: 'af_cd', stat: 'critDmg' as const, label: '暴伤', value: 0.2 },
];

interface PanelSpec { authority: Volume12AuthorityLevel; stageId: string; tier: number; jidao: string; level: number; skill: number; dao: number; enh: number; crown: boolean; pendant: boolean; nether: boolean; }

const PANEL_SPECS: Record<string, PanelSpec> = {
  A: { authority: 'P7', stageId: 'r29_half_jidao_6', tier: 6, jidao: 'none', level: 345, skill: 210, dao: 104, enh: 8, crown: false, pendant: false, nether: true },
  B: { authority: 'P7', stageId: 'r29_half_jidao_7', tier: 7, jidao: 'none', level: 346, skill: 230, dao: 107, enh: 10, crown: false, pendant: false, nether: true },
  C: { authority: 'P7', stageId: 'r29_half_jidao_8', tier: 8, jidao: 'none', level: 347, skill: 250, dao: 110, enh: 12, crown: false, pendant: false, nether: true },
  D: { authority: 'P8', stageId: 'r29_half_jidao_9', tier: 9, jidao: 'none', level: 348, skill: 270, dao: 120, enh: 12, crown: false, pendant: true, nether: true },
  E0: { authority: 'P8', stageId: 'r29_half_jidao_9', tier: 9, jidao: 'none', level: 349, skill: 290, dao: 122, enh: 14, crown: false, pendant: true, nether: true },
  F0: { authority: 'P8', stageId: 'r29_half_jidao_9', tier: 9, jidao: 'none', level: 350, skill: 310, dao: 125, enh: 15, crown: false, pendant: true, nether: true },
  L1: { authority: 'P8', stageId: 'r29_half_jidao_9', tier: 9, jidao: 'none', level: 348, skill: 270, dao: 120, enh: 6, crown: false, pendant: true, nether: false },
};

function buildPanel(id: keyof typeof PANEL_SPECS | string): { state: GameState; stats: ReturnType<typeof computeDerivedStats> } {
  const def = PANEL_SPECS[id];
  const state = createInitialGameState(`T-${id}`, { now: T0 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.level = def.level;
  for (const sk of Object.values(state.skills)) sk.level = def.skill;
  state.lastSavedAt = T0;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  if (def.nether) grantPlotFlag(state, 'flag_v12_netherworld_returned_to_core');
  syncUnlockedMaps(state);
  enterVolume12(state, T0);
  testPrepareV12AuthorityEvidenceUpTo(state, def.authority);
  state.volume12!.daoTraceInsight = def.dao;
  state.volume12!.r29InternalTier = def.tier as any;
  state.volume12!.r29StageId = def.stageId as any;
  state.volume12!.xiandiInternalSubStage = 'peak';
  state.volume12!.jidaoSubStage = def.jidao as any;
  for (const mid of ['xii_m17_ancestor_slumber_gate', ...VOLUME12_CORE_MAP_IDS, M22, M23, M24]) {
    if (!state.unlockedMaps.includes(mid)) state.unlockedMaps.push(mid);
  }
  state.volume12!.v12CorruptionLastSettledAt = T0;
  state.bossRespawns = {};
  const slots: [EquipmentSlot, string][] = [
    ['weapon', 'eq_v12_t3_jidao_origin_sword'],
    ['top', def.crown ? 'eq_v12_t3_ancestor_crown_armor' : 'eq_v12_t1_grey_mist_armor'],
    ['cloak', 'eq_v12_t2_fiends_guard_cloak'],
    ['helmet', 'eq_v12_t2_abyss_gaze_crown'],
    ['shoes', 'eq_v12_t3_void_step_greaves'],
    ['belt', 'eq_v12_t2_samsara_purify_belt'],
    ['gloves', 'eq_v12_t3_primal_shatter_gauntlets'],
    ['necklace', def.pendant ? 'eq_v12_t3_celestial_origin_pendant' : 'eq_asc_t7_necklace'],
    def.nether ? ['ring2', 'eq_v12_t2_nether_account_ring'] : ['ring1', 'eq_asc_t8_ring1'],
  ];
  for (const [slot, itemId] of slots) {
    const uid = `t_${id}_${slot}_${itemId}`;
    state.inventory.push({ uid, itemId, quantity: 1, rarity: 'primordial', locked: false, enhanceLevel: 0, affixes: FIXTURE_AFFIXES });
    const eqRes = equipInventoryItem(state, uid, { targetSlot: slot });
    assert.equal(eqRes.ok, true, `equip ${id}/${slot}: ${eqRes.reason}`);
    if (Object.prototype.hasOwnProperty.call(ITEMS[itemId] ? { x: 1 } : {}, 'x') && ITEMS[itemId]?.v12GearResonanceTier) {
      const plan = getV12EquipmentStrengtheningCost(state, uid, def.enh);
      assert.equal(plan.ok, true);
      if (plan.eligibility.ok) {
        for (const c of plan.cumulativeCosts) addItemToInventory(state, c.itemId, c.count);
        const res = executeV12EquipmentStrengthening(state, { uid, mode: 'target', targetLevel: def.enh, opId: `t_${id}_${slot}` }, T0 + 1000);
        assert.equal(res.ok, true, `strengthen ${id}/${slot}: ${res.message}`);
      }
    }
  }
  state.currentHp = computeDerivedStats(state).maxHp;
  state.currentQi = computeDerivedStats(state).maxQi;
  return { state, stats: computeDerivedStats(state) };
}

function mkMechState(bossId: string, panelId = 'B'): { state: GameState; monster: any; mech: any } {
  const { state, stats } = buildPanel(bossId === PROTECTOR ? panelId : panelId === 'B' || panelId === 'C' || panelId === 'A' ? 'D' : panelId);
  const monster = VOLUME12_MONSTERS[bossId];
  state.currentMapId = monster.mapId;
  state.activity = { type: 'combat', mapId: monster.mapId, monsterId: bossId, targetTier: monster.tier, autoContinue: false };
  state.combat.activeMonsterId = bossId;
  state.combat.monsterHp = monster.hp;
  state.combat.monsterMaxHp = monster.hp;
  state.combat.bossPhaseState = monster.phases ? initBossPhaseRuntimeState(monster) : undefined;
  const mech = initV12C05MechState(state, monster)!;
  state.combat.c05Mech = mech;
  state.currentHp = stats.maxHp;
  return { state, monster, mech };
}

function applyPrep(state: GameState, level: 'partial' | 'full'): void {
  const ids = ['puz_v12_c05_k02', 'puz_v12_c05_k04', 'puz_v12_c05_k05', 'puz_v12_c05_k06', 'puz_v12_c05_k07'];
  for (const pid of ids) {
    const cfg = VOLUME12_C05_PUZZLE_MAP[pid];
    const total = cfg.stages.length;
    state.volume12!.c05!.puzzleProgress[pid] =
      level === 'full'
        ? { completedStages: Array.from({ length: total }, (_, i) => i + 1), cleared: true, clearedAt: T0 }
        : { completedStages: [1], cleared: false };
  }
}

function prepMech(state: GameState, monster: any, level: 'partial' | 'full'): any {
  applyPrep(state, level);
  state.currentMapId = monster.mapId;
  state.combat.monsterHp = monster.hp;
  state.combat.monsterMaxHp = monster.hp;
  const mech = initV12C05MechState(state, monster)!;
  state.combat.c05Mech = mech;
  return mech;
}

function runSim(panelId: string, bossId: string, seed = 42, seconds = 420, opts?: { prep?: 'partial' | 'full'; mode?: 'online' | 'offline'; tech?: boolean; pills?: number }): any {
  const { state, stats } = buildPanel(panelId);
  const monster = VOLUME12_MONSTERS[bossId];
  state.currentMapId = monster.mapId;
  if (opts?.prep) applyPrep(state, opts.prep);
  if (opts?.tech) {
    state.techniques['tech_six_reincarnation'] = { id: 'tech_six_reincarnation', level: 10, proficiency: 0, equipped: true } as any;
    state.currentQi = stats.maxQi;
  }
  if (opts?.pills) {
    addItemToInventory(state, 'pill_v12_pure_lotus_dew', opts.pills);
    addItemToInventory(state, 'pill_v12_clear_origin_elixir', opts.pills);
  }
  state.currentHp = stats.maxHp;
  return simulatePeriodicEncounter(state, monster, stats, seconds, T0 + seed * 1000, rng(seed), opts?.mode ?? 'online');
}

function tick(mech: any, state: GameState, monster: any, dt: number, now = T0 + 1000) {
  const res = tickV12C05CombatMechanics(state, monster, dt, { now });
  return res;
}

function realKill(panelId: string, bossId: string, seed: number, nowStart: number, stateIn?: GameState): { state: GameState; killed: boolean; ticks: number } {
  let state: GameState;
  let stats: any;
  if (stateIn) {
    state = stateIn;
    stats = computeDerivedStats(state);
  } else {
    const b = buildPanel(panelId);
    state = b.state;
    stats = b.stats;
  }
  const monster = VOLUME12_MONSTERS[bossId];
  state.currentMapId = monster.mapId;
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
  const codexBefore = state.codex.monsters[bossId] ?? 0;
  const start = startCombatActivity(state, monster.mapId, bossId, false, nowStart);
  assert.equal(start.ok, true, `start combat: ${start.reason}`);
  const r = rng(seed);
  let ticks = 0;
  let killed = false;
  while (ticks < 4000) {
    tickCombat(state, 0.1, r, nowStart + ticks * 100);
    ticks += 1;
    if (state.activity.type !== 'combat' || state.currentHp <= 0) {
      killed = state.currentHp > 0 && (state.codex.monsters[bossId] ?? 0) > codexBefore;
      break;
    }
  }
  return { state, killed, ticks };
}

describe('Stage XII-CONTENT-05-IMPL-B 护法安澜与十大始祖战斗机制', () => {
  it('01: 11 位 Boss 生产 ID 与冻结三围/阶段阈值/铜钱替换/掉落保持', () => {
    const frozen = JSON.parse(fs.readFileSync(path.join(FZ_DIR, 'monster-config.json'), 'utf8')).records.bosses;
    // CONTENT-05-IMPL-B-R1: R1 正式平衡配置覆盖 11 位 Boss 的 hp/atk/def；其余字段继续对原冻结配置
    const r1Config = JSON.parse(fs.readFileSync(path.join('docs/design/volume12/content05/balance-r1/05-final-boss-balance-config.json'), 'utf8')).bosses;
    assert.equal(V12_C05_BOSS_MECH_IDS.size, 11);
    assert.deepEqual([...V12_C05_ANCESTOR_IDS], [...VOLUME12_ANCESTOR_BOSS_IDS]);
    for (const id of [PROTECTOR, ...VOLUME12_ANCESTOR_BOSS_IDS]) {
      const prod = VOLUME12_MONSTERS[id];
      const fz = frozen.find((b: any) => b.productionId === id);
      const r1b = r1Config.find((b: any) => b.bossId === id);
      assert.ok(r1b, `${id} r1 config present`);
      assert.equal(prod.hp, r1b.r1.hp, `${id} hp (R1)`);
      assert.equal(prod.atk, r1b.r1.atk, `${id} atk (R1)`);
      assert.equal(prod.def, r1b.r1.def, `${id} def (R1)`);
      assert.equal(prod.attackSpeed, fz.frozenStats.attackSpeed, `${id} as`);
      assert.deepEqual(prod.copperReward, [0, 0], `${id} copper replaced`);
      assert.equal(prod.respawnSec, fz.respawnSec);
      assert.ok(prod.xpReward > 0 && prod.cultivationReward > 0);
      if (prod.phases && prod.phases.length > 0) {
        const p2 = prod.phases.find((p: any) => p.phaseIndex === 2)!;
        const p3 = prod.phases.find((p: any) => p.phaseIndex === 3)!;
        assert.equal(p2.hpThresholdPct, fz.phaseThresholds[0], `${id} p2 threshold`);
        assert.equal(p3.hpThresholdPct, fz.phaseThresholds[1], `${id} p3 threshold`);
      }
    }
    const zealot = VOLUME12_MONSTERS['v12_mob_altar_zealot_emperor'];
    assert.deepEqual(zealot.copperReward, [0, 0]);
    // protector L2 drop 3~5 preserved; kuihuang crown armor 35% preserved
    assert.deepEqual(VOLUME12_MONSTERS[PROTECTOR].drops, [{ itemId: 'mat_v12_primordial_l2_sample', chance: 1, minQty: 3, maxQty: 5 }]);
    assert.deepEqual(VOLUME12_MONSTERS['v12_boss_ancestor_10_kuihuang'].drops, [{ itemId: 'eq_v12_t3_ancestor_crown_armor', chance: 0.35, minQty: 1, maxQty: 1 }]);
    // IMPL-D: plateau consciousness terminal balance frozen at 5.2e30 (R1 11 bosses unchanged)
    assert.equal(VOLUME12_MONSTERS['v12_boss_plateau_consciousness'].hp, 5.2e30);
    // dao trace 34 conservation for C05 maps
    const c05Dao = VOLUME12_DAO_TRACE_REWARD_SOURCES.filter((s: any) => [M22, M23, M24].includes(s.mapId));
    assert.equal(c05Dao.reduce((a: number, s: any) => a + s.amount, 0), 34);
    assert.equal(REALMS.length, 30);
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(SAVE_SLOT_IDS.length, 6);
  });

  it('02: C03/C04 机制隔离——ID 集合不相交，独立 c05Mech 容器', () => {
    for (const id of V12_C05_BOSS_MECH_IDS) {
      assert.equal(isV12C03CombatMechMonster(id), false, `${id} not C03`);
      assert.equal(isV12C04CombatMechMonster(id), false, `${id} not C04`);
      assert.equal(V12_C03_ANLAN_IDS.has(id), false);
      assert.equal(V12_C04_BOSS_MECH_IDS.has(id), false);
    }
    assert.equal(isV12C05CombatMechMonster('v12_boss_anlan_jidao'), false);
    assert.equal(isV12C05CombatMechMonster('v12_boss_core_city_warden'), false);
    const { state, monster } = mkMechState(PROTECTOR);
    assert.ok(state.combat.c05Mech);
    assert.equal(state.combat.c03Mech, undefined);
    assert.equal(state.combat.c04Mech, undefined);
    assert.equal(monster.v11HardMaxHitPct, undefined);
  });

  it('03: 护法三阶段（不朽战意/祭道黑暗印/万祖护法）生产引擎实跑', () => {
    const res = runSim('B', PROTECTOR, 42, 300);
    assert.equal(res.won, true);
    assert.equal(res.c05Mech.protectorPhase, 3);
    assert.ok(res.c05Mech.darkMarkTriggers >= 1 && res.c05Mech.darkMarkTriggers <= 3);
    assert.ok(res.c05Mech.shieldTriggersUsed >= 2 && res.c05Mech.shieldTriggersUsed <= 4);
    assert.ok(res.c05Mech.protectorFinalShieldUsed === true);
    assert.ok(res.elapsedSec < 120);
    // K02 prep limits intent stacks to 8 and shields to 9%/7%
    const p = buildPanel('B');
    applyPrep(p.state, 'full');
    const snap = resolveVerifiedV12C05PrepSnapshot(p.state);
    assert.equal(snap.k02Cleared, true);
    const monster = VOLUME12_MONSTERS[PROTECTOR];
    const mech = initV12C05MechState(p.state, monster)!;
    assert.equal(mech.prepSnapshot.k02Cleared, true);
    // simulate stacks only while phase1; max 8 with K02
    p.state.combat.monsterHp = monster.hp;
    for (let i = 0; i < 40; i++) {
      recordV12C05EffectiveBossAttack(p.state, monster, p.state.combat.monsterHp, mech, { actualPlayerHpDamage: 100, wasSpecialAttack: false });
    }
    assert.equal(mech.intentStacks, 8, 'K02 caps intent stacks at 8');
    const mods = getV12C05BossRuntimeModifiers(monster, mech);
    assert.ok(Math.abs(mods.atkMult - (1 + 8 * 0.03)) < 1e-9);
  });

  it('04: 高阳血源重构——每 3 次有效攻击积 1 点、满 5 点回 6%、累计 24% 封顶且阶段切换不重置', () => {
    const { state, monster, mech } = mkMechState('v12_boss_ancestor_01_gaoyang', 'D');
    const maxHp = monster.hp;
    let hp = Math.round(maxHp * 0.5);
    state.combat.monsterHp = hp;
    for (let i = 0; i < 15; i++) {
      const r = recordV12C05EffectiveBossAttack(state, monster, state.combat.monsterHp, mech, { actualPlayerHpDamage: 100, wasSpecialAttack: false });
      if (r.logs.length > 0) hp = state.combat.monsterHp;
    }
    assert.equal(mech.healTriggersUsed, 3);
    assert.ok(Math.abs(mech.totalHealMaxHpRatio - 0.18) < 1e-6);
    // simulate phase change: reset phase state but not budget
    mech.lastPhaseIndex = 3;
    for (let i = 0; i < 60; i++) recordV12C05EffectiveBossAttack(state, monster, state.combat.monsterHp, mech, { actualPlayerHpDamage: 100, wasSpecialAttack: false });
    assert.ok(mech.healTriggersUsed <= 4);
    assert.ok(mech.totalHealMaxHpRatio <= 0.24 + 1e-6, `cap 24% got ${mech.totalHealMaxHpRatio}`);
    // K04 caps to 14.4%
    const p = buildPanel('D'); const m2 = prepMech(p.state, monster, 'full');
    p.state.combat.monsterHp = Math.round(maxHp * 0.5);
    for (let i = 0; i < 120; i++) recordV12C05EffectiveBossAttack(p.state, monster, p.state.combat.monsterHp, m2, { actualPlayerHpDamage: 100, wasSpecialAttack: false });
    assert.ok(m2.totalHealMaxHpRatio <= 0.144 + 1e-6, `K04 cap 14.4% got ${m2.totalHealMaxHpRatio}`);
  });

  it('05: 沧渊沉渊压制——每 15s 领域 5s、输出 -22%/恢复 -25%、K04 折减、结束解除', () => {
    const { state, monster, mech } = mkMechState('v12_boss_ancestor_02_cangyuan', 'D');
    assert.equal(getV12C05BossRuntimeModifiers(monster, mech).playerOutputSuppressRatio, 0);
    tick(mech, state, monster, 15);
    assert.ok(Math.abs(mech.domainRemainingSec - 5) < 1e-6);
    let mods = getV12C05BossRuntimeModifiers(monster, mech);
    assert.equal(mods.playerOutputSuppressRatio, 0.22);
    assert.equal(mods.playerHealSuppressRatio, 0.25);
    tick(mech, state, monster, 5);
    assert.equal(mech.domainRemainingSec, 0);
    mods = getV12C05BossRuntimeModifiers(monster, mech);
    assert.equal(mods.playerOutputSuppressRatio, 0);
    assert.equal(mods.playerHealSuppressRatio, 0);
    // K04
    const p = buildPanel('D'); const m2 = prepMech(p.state, monster, 'full');
    tick(m2, p.state, monster, 15);
    const mods2 = getV12C05BossRuntimeModifiers(monster, m2);
    assert.equal(mods2.playerOutputSuppressRatio, 0.13);
    assert.equal(mods2.playerHealSuppressRatio, 0.15);
    assert.ok(mech.periodicTriggers <= 10);
  });

  it('06: 墨殊道则侵染——每 2 次有效攻击叠 1 层、满 5 层衰减 4s 且期间停止叠层、结束清零', () => {
    const { state, monster, mech } = mkMechState('v12_boss_ancestor_03_moshu', 'D');
    state.combat.monsterHp = monster.hp;
    for (let i = 0; i < 8; i++) recordV12C05EffectiveBossAttack(state, monster, state.combat.monsterHp, mech, { actualPlayerHpDamage: 100, wasSpecialAttack: false });
    assert.equal(mech.stacks, 4);
    for (let i = 0; i < 2; i++) recordV12C05EffectiveBossAttack(state, monster, state.combat.monsterHp, mech, { actualPlayerHpDamage: 100, wasSpecialAttack: false });
    assert.equal(mech.stacks, 5);
    assert.equal(mech.decayRemainingSec, 4);
    assert.equal(getV12C05BossRuntimeModifiers(monster, mech).playerOutputSuppressRatio, 0.25);
    for (let i = 0; i < 4; i++) recordV12C05EffectiveBossAttack(state, monster, state.combat.monsterHp, mech, { actualPlayerHpDamage: 100, wasSpecialAttack: false });
    assert.equal(mech.stacks, 5, 'decay period stops stacking');
    tick(mech, state, monster, 4);
    assert.equal(mech.decayRemainingSec, 0);
    assert.equal(mech.stacks, 0);
    assert.equal(getV12C05BossRuntimeModifiers(monster, mech).playerOutputSuppressRatio, 0);
    // K04: threshold 7, suppress 15%
    const p = buildPanel('D'); const m2 = prepMech(p.state, monster, 'full');
    p.state.combat.monsterHp = monster.hp;
    for (let i = 0; i < 14; i++) recordV12C05EffectiveBossAttack(p.state, monster, p.state.combat.monsterHp, m2, { actualPlayerHpDamage: 100, wasSpecialAttack: false });
    assert.equal(m2.stacks, 7);
    assert.equal(getV12C05BossRuntimeModifiers(monster, m2).playerOutputSuppressRatio, 0.15);
  });

  it('07: 祁烬劫火余烬——每 12s 蓄满、下次普攻替代为 1.65/1.85/2.10×、不额外产生攻击事件', () => {
    const { state, monster, mech } = mkMechState('v12_boss_ancestor_04_qijin', 'D');
    tick(mech, state, monster, 12);
    assert.equal(mech.specialPending, true);
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, mech).atkMult - 1.65) < 1e-9);
    const beforeCount = mech.effectiveAttackCount;
    const consumed = consumeV12C05SpecialAttackOnSwing(monster, mech);
    assert.equal(consumed.wasSpecialAttack, true);
    assert.equal(mech.specialPending, false);
    assert.equal(mech.specialAttackCount, 1);
    // special attack does not stack nor double count events
    recordV12C05EffectiveBossAttack(state, monster, state.combat.monsterHp, mech, { actualPlayerHpDamage: 100, wasSpecialAttack: true });
    assert.equal(mech.effectiveAttackCount, beforeCount + 1);
    // phase multipliers
    mech.lastPhaseIndex = 2; mech.specialPending = true;
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, mech).atkMult - 1.85) < 1e-9);
    mech.lastPhaseIndex = 3;
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, mech).atkMult - 2.1) < 1e-9);
    // K05 -25%
    const p = buildPanel('D'); const m2 = prepMech(p.state, monster, 'full');
    tick(m2, p.state, monster, 12);
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, m2).atkMult - 1.65 * 0.75) < 1e-9);
    assert.equal(mech.specialAttackCount <= 15, true);
  });

  it('08: 桓幽生机封禁——每 15s 恢复压制 5s（-55% 不封死恢复）、P3 减伤 +18%、K05 折减', () => {
    const { state, monster, mech } = mkMechState('v12_boss_ancestor_05_huanyou', 'D');
    tick(mech, state, monster, 15);
    assert.equal(mech.playerHealSuppressRemainingSec, 5);
    assert.equal(getV12C05BossRuntimeModifiers(monster, mech).playerHealSuppressRatio, 0.55);
    // real heal still partially effective (not fully blocked)
    state.currentHp = 1000;
    const healed = applyCombatPlayerHpRecovery(state, 1_000_000, 1000);
    assert.ok(healed > 0 && healed < 1000, `partial heal ${healed}`);
    tick(mech, state, monster, 5);
    assert.equal(mech.playerHealSuppressRemainingSec, 0);
    assert.equal(getV12C05BossRuntimeModifiers(monster, mech).playerHealSuppressRatio, 0);
    mech.lastPhaseIndex = 3;
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, mech).bossDmgTakenMult - 0.82) < 1e-9);
    const p = buildPanel('D'); const m2 = prepMech(p.state, monster, 'full');
    tick(m2, p.state, monster, 15);
    assert.equal(getV12C05BossRuntimeModifiers(monster, m2).playerHealSuppressRatio, 0.33);
    m2.lastPhaseIndex = 3;
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, m2).bossDmgTakenMult - 0.89) < 1e-9);
  });

  it('09: 娄殇葬世蓄势——有效攻击叠 1 层满 6 层重击 2.0/2.3×，释放清零；闪避/零伤不叠层', () => {
    const { state, monster, mech } = mkMechState('v12_boss_ancestor_06_loushang', 'D');
    state.combat.monsterHp = monster.hp;
    // zero-damage / dodge events do not stack
    recordV12C05EffectiveBossAttack(state, monster, state.combat.monsterHp, mech, { actualPlayerHpDamage: 0, wasSpecialAttack: false });
    assert.equal(mech.stacks, 0);
    for (let i = 0; i < 5; i++) recordV12C05EffectiveBossAttack(state, monster, state.combat.monsterHp, mech, { actualPlayerHpDamage: 10, wasSpecialAttack: false });
    assert.equal(mech.stacks, 5);
    assert.equal(mech.specialPending, false);
    recordV12C05EffectiveBossAttack(state, monster, state.combat.monsterHp, mech, { actualPlayerHpDamage: 10, wasSpecialAttack: false });
    assert.equal(mech.stacks, 6);
    assert.equal(mech.specialPending, true);
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, mech).atkMult - 2.0) < 1e-9);
    const c = consumeV12C05SpecialAttackOnSwing(monster, mech);
    assert.equal(c.wasSpecialAttack, true);
    assert.equal(mech.stacks, 0);
    assert.equal(mech.specialPending, false);
    mech.lastPhaseIndex = 3; mech.specialPending = true;
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, mech).atkMult - 2.3) < 1e-9);
    const p = buildPanel('D'); const m2 = prepMech(p.state, monster, 'full');
    m2.specialPending = true;
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, m2).atkMult - 1.5) < 1e-9);
  });

  it('10: 冥衍逆命回溯——28%/14% 阈值各 1 次、+11%（K06 6.6%）、不重置阶段/护盾/预算、非世界复生', () => {
    const { state, monster, mech } = mkMechState('v12_boss_ancestor_07_mingyan', 'D');
    const maxHp = monster.hp;
    mech.lastPhaseIndex = 3;
    const h1 = applyV12C05PostDamageHooks(state, monster, Math.round(maxHp * 0.27), mech);
    assert.ok(h1.hp > maxHp * 0.27 && Math.abs((h1.hp - maxHp * 0.27) / maxHp - 0.11) < 0.002);
    assert.equal(mech.revivesUsed, 1);
    assert.equal(mech.reviveUsed1, true);
    assert.equal(mech.lastPhaseIndex, 3, 'phase not reset');
    const h2 = applyV12C05PostDamageHooks(state, monster, Math.round(maxHp * 0.13), mech);
    assert.ok(h2.hp > maxHp * 0.13);
    assert.equal(mech.revivesUsed, 2);
    assert.equal(mech.reviveUsed2, true);
    const h3 = applyV12C05PostDamageHooks(state, monster, 0, mech);
    assert.equal(h3.hp, 0, 'no third revival');
    assert.equal(mech.revivesUsed, 2);
    // does not write world ancestorsTracker
    assert.equal(state.volume12!.ancestorsTracker?.[monster.id], undefined);
    // K06 6.6%
    const p = buildPanel('D'); const m2 = prepMech(p.state, monster, 'full');
    const hk = applyV12C05PostDamageHooks(p.state, monster, Math.round(maxHp * 0.27), m2);
    assert.ok(Math.abs((hk.hp - maxHp * 0.27) / maxHp - 0.066) < 0.002);
  });

  it('11: 胥厄不祥共振——统一侵蚀入口、抗蚀只应用一次、离线 60 封顶', () => {
    const { state, monster, mech } = mkMechState('v12_boss_ancestor_08_xue', 'D');
    state.volume12!.v12Corruption = 10;
    const resist = getV12CorruptionResistance(state);
    assert.ok(resist >= 0 && resist <= 0.85);
    const before = state.volume12!.v12Corruption;
    tick(mech, state, monster, 12, T0 + 5000);
    const expected = Number((8.0 * (1 - resist)).toFixed(4));
    assert.ok(Math.abs((state.volume12!.v12Corruption - before) - expected) < 0.01, `delta ${state.volume12!.v12Corruption - before} vs ${expected}`);
    assert.equal(mech.corruptionPulseCount, 1);
    // offline cap 60
    const off = mkMechState('v12_boss_ancestor_08_xue', 'D');
    off.state.volume12!.v12Corruption = 55;
    const res = tickV12C05CombatMechanics(off.state, off.monster, 12, { now: T0 + 6000, isOffline: true });
    assert.ok(off.state.volume12!.v12Corruption <= 60, `offline cap got ${off.state.volume12!.v12Corruption}`);
    assert.ok(res.logs.length >= 1);
    // K06 base 4.8
    const p = buildPanel('D'); const m2 = prepMech(p.state, monster, 'full');
    p.state.volume12!.v12Corruption = 0;
    tick(m2, p.state, monster, 12, T0 + 7000);
    const r2 = getV12CorruptionResistance(p.state);
    assert.ok(Math.abs(p.state.volume12!.v12Corruption - Number((4.8 * (1 - r2)).toFixed(4))) < 0.01);
    // direct unified entry respects cap 0.85 and offline 60
    const st2 = buildPanel('D').state;
    st2.volume12!.v12Corruption = 55;
    const rr = applyV12Corruption(st2, 100, M23, { isOffline: true, now: T0 + 8000 });
    assert.ok(rr.endCorruption <= 60);
  });

  it('12: 晁寂虚实交替——每 10s 切换、虚无减伤 30%、实体 ATK+20%/易伤+20%、K07 折减、无永久无敌', () => {
    const { state, monster, mech } = mkMechState('v12_boss_ancestor_09_chaoji', 'D');
    assert.equal(mech.yinYangForm, 'solid');
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, mech).bossDmgTakenMult - 1.2) < 1e-9);
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, mech).atkMult - 1.2) < 1e-9);
    tick(mech, state, monster, 10);
    assert.equal(mech.yinYangForm, 'void');
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, mech).bossDmgTakenMult - 0.7) < 1e-9);
    assert.equal(getV12C05BossRuntimeModifiers(monster, mech).atkMult, 1);
    tick(mech, state, monster, 10);
    assert.equal(mech.yinYangForm, 'solid');
    assert.equal(mech.yinYangCycles, 2);
    // K07: void 0.82 / solid 1.28
    const p = buildPanel('D'); const m2 = prepMech(p.state, monster, 'full');
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, m2).bossDmgTakenMult - 1.28) < 1e-9);
    tick(m2, p.state, monster, 10);
    assert.equal(m2.yinYangForm, 'void');
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, m2).bossDmgTakenMult - 0.82) < 1e-9);
    // finite cycles cap (max 20) then stays solid
    for (let i = 0; i < 40; i++) tick(mech, state, monster, 10);
    assert.equal(mech.yinYangForm, 'solid');
    assert.equal(mech.yinYangCycles, 20);
  });

  it('13: 夔荒万祖归源——P1 护盾 16%/K07 9.6%、P2 ATK+16%、P3 每 12s 反震 4% 上限 3 次、4% 单击上限保留', () => {
    const { state, monster, mech } = mkMechState('v12_boss_ancestor_10_kuihuang', 'D');
    assert.ok(Math.abs(mech.shieldHp - Math.round(monster.hp * 0.16)) <= 1);
    assert.equal(mech.kuihuangP1ShieldUsed, true);
    assert.equal(monster.v11HardMaxHitPct, 0.04);
    assert.equal(applyV11HardMaxHitCap(monster.hp, monster), Math.round(monster.hp * 0.04));
    assert.equal(applyV11HardMaxHitCap(monster.hp, VOLUME12_MONSTERS['v12_boss_ancestor_01_gaoyang']), monster.hp);
    // P2 atk bonus
    mech.lastPhaseIndex = 2; state.combat.monsterHp = Math.round(monster.hp * 0.5);
    tick(mech, state, monster, 0.1);
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, mech).atkMult - 1.16) < 1e-9);
    // P3 counter: 3 times max, 4% maxHp each
    mech.lastPhaseIndex = 3; state.combat.monsterHp = Math.round(monster.hp * 0.2);
    const stats = computeDerivedStats(state);
    state.currentHp = stats.maxHp;
    const hpBefore = state.currentHp;
    tick(mech, state, monster, 12);
    assert.equal(mech.kuihuangCounterUsed, 1);
    assert.ok(hpBefore - state.currentHp >= Math.round(stats.maxHp * 0.04) - 2);
    tick(mech, state, monster, 24);
    assert.ok(mech.kuihuangCounterUsed <= 3);
    tick(mech, state, monster, 24);
    assert.equal(mech.kuihuangCounterUsed, 3);
    // K07: shield 9.6%, P2 +9.6%, counter 2.4%
    const p = buildPanel('D'); const m2 = prepMech(p.state, monster, 'full');
    assert.ok(Math.abs(m2.shieldHp - Math.round(monster.hp * 0.096)) <= 1);
    m2.lastPhaseIndex = 2; p.state.combat.monsterHp = Math.round(monster.hp * 0.5);
    tick(m2, p.state, monster, 0.1);
    assert.ok(Math.abs(getV12C05BossRuntimeModifiers(monster, m2).atkMult - 1.096) < 1e-9);
  });

  it('14-16: 有效攻击计数规则——多段/闪避/零伤害/反伤/环境伤害隔离；特殊攻击不额外叠层', () => {
    const { state, monster, mech } = mkMechState(PROTECTOR, 'B');
    state.combat.monsterHp = monster.hp;
    // zero damage (dodge / zero) does not count
    recordV12C05EffectiveBossAttack(state, monster, state.combat.monsterHp, mech, { actualPlayerHpDamage: 0, wasSpecialAttack: false });
    assert.equal(mech.effectiveAttackCount, 0);
    // multi-hit event passed as one call counts once
    recordV12C05EffectiveBossAttack(state, monster, state.combat.monsterHp, mech, { actualPlayerHpDamage: 500, wasSpecialAttack: false });
    assert.equal(mech.effectiveAttackCount, 1);
    recordV12C05EffectiveBossAttack(state, monster, state.combat.monsterHp, mech, { actualPlayerHpDamage: 500, wasSpecialAttack: false });
    assert.equal(mech.effectiveAttackCount, 2);
    assert.equal(mech.intentStacks, 1, '2 effective attacks -> 1 stack');
    // boss damage helper / counter / env do not call effective attack record
    const before = mech.effectiveAttackCount;
    applyV12C05BossDamage(monster, state.combat.monsterHp, 1e25, mech, { state });
    tick(mech, state, monster, 1);
    assert.equal(mech.effectiveAttackCount, before);
    // special attack: counted as event but no stack for loushang/moshu
    const m2 = mkMechState('v12_boss_ancestor_06_loushang', 'D');
    m2.state.combat.monsterHp = m2.monster.hp;
    recordV12C05EffectiveBossAttack(m2.state, m2.monster, m2.state.combat.monsterHp, m2.mech, { actualPlayerHpDamage: 10, wasSpecialAttack: true });
    assert.equal(m2.mech.stacks, 0);
  });

  it('17: 阶段切换不重置有限预算/回溯次数/护盾次数', () => {
    const { state, monster, mech } = mkMechState('v12_boss_ancestor_01_gaoyang', 'D');
    state.combat.monsterHp = Math.round(monster.hp * 0.5);
    for (let i = 0; i < 15; i++) recordV12C05EffectiveBossAttack(state, monster, state.combat.monsterHp, mech, { actualPlayerHpDamage: 100, wasSpecialAttack: false });
    const healUsed = mech.totalHealAmount;
    mech.lastPhaseIndex = 3;
    tick(mech, state, monster, 1);
    assert.equal(mech.totalHealAmount, healUsed);
    const prot = mkMechState(PROTECTOR, 'B');
    prot.state.combat.monsterHp = prot.monster.hp;
    // force phase transitions through damage
    let hp = prot.monster.hp;
    let guard = 0;
    while (prot.mech.protectorPhase < 3 && guard < 200) {
      guard += 1;
      const r = applyV12C05BossDamage(prot.monster, hp, Math.round(prot.monster.hp * 0.02), prot.mech, { state: prot.state, now: T0 + guard * 1000 });
      hp = r.nextMonsterHp;
    }
    assert.equal(prot.mech.protectorPhase, 3);
    assert.ok(prot.mech.shieldTriggersUsed <= 4);
    assert.ok(prot.mech.darkMarkTriggers <= 3);
    const ming = mkMechState('v12_boss_ancestor_07_mingyan', 'D');
    applyV12C05PostDamageHooks(ming.state, ming.monster, Math.round(ming.monster.hp * 0.27), ming.mech);
    ming.mech.lastPhaseIndex = 2;
    assert.equal(ming.mech.revivesUsed, 1);
  });

  it('18: 战斗退出与重新开始——清理运行时，新战斗重新初始化', () => {
    const { state } = mkMechState(PROTECTOR, 'B');
    assert.ok(state.combat.c05Mech);
    assert.equal(stopActivityIfLeavingCombatMap(state, M23), true);
    assert.equal(state.combat.c05Mech, undefined);
    // restart
    const p = buildPanel('B');
    p.state.currentMapId = M22;
    const start = startCombatActivity(p.state, M22, PROTECTOR, false, T0);
    assert.equal(start.ok, true, start.reason);
    assert.ok(p.state.combat.c05Mech);
    assert.equal(p.state.combat.c05Mech!.effectiveAttackCount, 0);
    assert.equal(p.state.combat.c05Mech!.elapsedSec, 0);
  });

  it('19-21: 准备证据真实性（伪造 flag 拒绝、真实机关全通生效、部分无效）与无准备合法挑战', () => {
    const p = buildPanel('B');
    p.state.volume12!.c05!.prepFlags.push('c05_prep_K02');
    assert.equal(resolveVerifiedV12C05PrepSnapshot(p.state).k02Cleared, false, 'forged flag ignored');
    // real puzzle submission path
    p.state.currentMapId = M22;
    const cfg = VOLUME12_C05_PUZZLE_MAP['puz_v12_c05_k02'];
    for (const st of cfg.stages) {
      const r = submitV12C05PuzzleAttempt(p.state, 'puz_v12_c05_k02', st.correctOption, { now: T0 + 2000 + st.stage * 100 });
      assert.equal(r.ok, true, r.message);
    }
    assert.equal(resolveVerifiedV12C05PrepSnapshot(p.state).k02Cleared, true);
    // partial: one stage only -> false
    const q = buildPanel('B');
    applyPrep(q.state, 'partial');
    assert.equal(resolveVerifiedV12C05PrepSnapshot(q.state).k02Cleared, false);
    // no-prep legal challenge allowed
    const s = buildPanel('B');
    s.state.currentMapId = M22;
    const start = startCombatActivity(s.state, M22, PROTECTOR, false, T0);
    assert.equal(start.ok, true, start.reason);
    // snapshot frozen at combat start
    const f = buildPanel('B');
    applyPrep(f.state, 'full');
    f.state.currentMapId = M22;
    assert.equal(startCombatActivity(f.state, M22, PROTECTOR, false, T0).ok, true);
    assert.equal(f.state.combat.c05Mech!.prepSnapshot.k02Cleared, true);
    delete f.state.volume12!.c05!.puzzleProgress['puz_v12_c05_k02'];
    assert.equal(resolveVerifiedV12C05PrepSnapshot(f.state).k02Cleared, false);
    assert.equal(f.state.combat.c05Mech!.prepSnapshot.k02Cleared, true, 'in-combat snapshot unchanged');
  });

  it('22-25: 真实击杀权益——护法首杀/重复、十祖首杀/重复、事件真实性、幂等', () => {
    // protector first
    const r1 = realKill('C', PROTECTOR, 42, T0);
    assert.equal(r1.killed, true);
    assert.ok(r1.state.volume12!.c05!.entitlements['ent_c05_ledger_altar_protector_first']);
    assert.equal(r1.state.volume12!.c05!.entitlements['ent_c05_ledger_altar_protector_first'].amountUnits, 1500);
    assert.ok(r1.state.defeatedBosses.includes(PROTECTOR));
    // idempotent settle once
    const dup = settleV12C05SourceEntitlement(r1.state, 'c05_ledger_altar_protector_first', { now: T0 + 999999 });
    assert.equal(dup.created, false);
    // repeat kill (after respawn window cleared & later time)
    r1.state.bossRespawns = {};
    const r2 = realKill('C', PROTECTOR, 43, T0 + 3_700_000, r1.state);
    assert.equal(r2.killed, true);
    const repeatEnts = Object.values(r2.state.volume12!.c05!.entitlements).filter((e: any) => e.sourceId === 'c05_ledger_altar_protector_repeat');
    assert.equal(repeatEnts.length, 1);
    assert.equal((repeatEnts[0] as any).amountUnits, 180);
    assert.ok((repeatEnts[0] as any).eventId.includes('kill:v12_kill_online_'));
    // duplicate same event rejected
    const dupRepeat = settleV12C05SourceEntitlement(r2.state, 'c05_ledger_altar_protector_repeat', { eventId: (repeatEnts[0] as any).eventId, now: T0 + 3_800_000 });
    assert.equal(dupRepeat.created, false);
    // ancestor first
    const g1 = realKill('D', 'v12_boss_ancestor_01_gaoyang', 42, T0);
    assert.equal(g1.killed, true);
    assert.ok(g1.state.volume12!.c05!.entitlements['ent_c05_ledger_v12_boss_ancestor_01_gaoyang_first']);
    assert.equal(g1.state.volume12!.c05!.entitlements['ent_c05_ledger_v12_boss_ancestor_01_gaoyang_first'].amountUnits, 7000);
    assert.ok((g1.state.volume12!.ancestorsTracker['v12_boss_ancestor_01_gaoyang']?.suppressedCount ?? 0) >= 1);
    const gEvtId = g1.state.v12AncestorVictoryEvents![0].eventId;
    // forged event id (not in victory events) -> no repeat settlement
    const forgedRes = settleV12C05CombatVictoryRewards(g1.state, VOLUME12_MONSTERS['v12_boss_ancestor_01_gaoyang'], { now: T0 + 6_000_000, wasFirstDefeat: false, eventId: 'forged_event_id' });
    assert.equal(forgedRes.settled.length, 0);
    // repeat kill
    g1.state.bossRespawns = {};
    const g2 = realKill('D', 'v12_boss_ancestor_01_gaoyang', 43, T0 + 5_500_000, g1.state);
    assert.equal(g2.killed, true);
    const gRepeat = Object.values(g2.state.volume12!.c05!.entitlements).filter((e: any) => e.sourceId === 'c05_ledger_v12_boss_ancestor_01_gaoyang_repeat');
    assert.equal(gRepeat.length, 1);
    assert.equal((gRepeat[0] as any).amountUnits, 280);
    assert.ok(gEvtId.length > 0);
    // permanentlyTerminated guard: mark terminated -> no repeat settlement
    g2.state.volume12!.ancestorsTracker['v12_boss_ancestor_01_gaoyang'].permanentlyTerminated = true;
    const blocked = settleV12C05CombatVictoryRewards(g2.state, VOLUME12_MONSTERS['v12_boss_ancestor_01_gaoyang'], { now: T0 + 9_000_000, wasFirstDefeat: false, eventId: g2.state.v12AncestorVictoryEvents![1].eventId });
    assert.equal(blocked.settled.length, 0);
  });

  it('26: 狂信诡帝铜钱替换与 0.6 点整数记账（每次 6 单位、不取整）', () => {
    assert.deepEqual(VOLUME12_MONSTERS['v12_mob_altar_zealot_emperor'].copperReward, [0, 0]);
    const pre = buildPanel('A').state;
    const copperBefore = pre.copper;
    const z1 = realKill('A', 'v12_mob_altar_zealot_emperor', 42, T0);
    assert.equal(z1.killed, true);
    const ents1 = Object.values(z1.state.volume12!.c05!.entitlements).filter((e: any) => e.sourceId === 'c05_ledger_zealot_emperor_repeat');
    assert.equal(ents1.length, 1);
    assert.equal((ents1[0] as any).amountUnits, 6);
    assert.ok(z1.state.copper - copperBefore < 1_000_000, 'monster copper reward replaced (only small independent achievement copper may apply)');
    z1.state.bossRespawns = {};
    const z2 = realKill('A', 'v12_mob_altar_zealot_emperor', 43, T0 + 5000, z1.state);
    assert.equal(z2.killed, true);
    const ents2 = Object.values(z2.state.volume12!.c05!.entitlements).filter((e: any) => e.sourceId === 'c05_ledger_zealot_emperor_repeat');
    assert.equal(ents2.length, 2);
    assert.ok(z2.state.copper - z1.state.copper < 1_000_000);
    assert.equal(getV12C05PendingEntitlementsOverview(z2.state).totalUnits, 12);
  });

  it('27-28: 权益幂等与伪造权益拒绝（清洗/未知来源/未激活类别）', () => {
    const p = buildPanel('A').state;
    const a = settleV12C05SourceEntitlement(p, 'c05_ledger_altar_protector_first', { now: T0 });
    assert.equal(a.created, true);
    const b = settleV12C05SourceEntitlement(p, 'c05_ledger_altar_protector_first', { now: T0 + 1 });
    assert.equal(b.created, false);
    assert.equal(settleV12C05SourceEntitlement(p, 'unknown_source', { now: T0 }).ok, false);
    // repeat requires eventId
    assert.equal(settleV12C05SourceEntitlement(p, 'c05_ledger_altar_protector_repeat', { now: T0 }).ok, false);
    // inactive categories remain inert
    assert.equal(isV12C05SourceActivated('c05_ledger_altar_protector_first'), true);
    assert.equal(isV12C05SourceActivated('c05_ledger_altar_protector_repeat'), true);
    assert.equal(isV12C05SourceActivated('c05_ledger_v12_boss_ancestor_01_gaoyang_first'), true);
    assert.equal(isV12C05SourceActivated('c05_ledger_zealot_emperor_repeat'), true);
    // IMPL-D: terminal categories activated via real evidence-backed settlement
    assert.equal(isV12C05LedgerCategoryActivated('altar_node_first'), true);
    assert.equal(isV12C05LedgerCategoryActivated('boss_terminal_once'), true);
    assert.equal(isV12C05LedgerCategoryActivated('terminal_true_ending_tx'), true);
    assert.equal(isV12C05StageActivatedInBuild('IMPL-B'), true);
    // forged entitlements stripped by sanitizer
    const forged: any = {
      activationStage: 'IMPL-A', completedNodes: [], hiddenEvents: [], sideQuests: {}, puzzleProgress: {}, repeatCooldowns: {}, prepFlags: [], relics: {},
      mainQuestsSettled: {}, settledSourceIds: [],
      entitlements: {
        ent_c05_ledger_altar_protector_first: { sourceId: 'c05_ledger_altar_protector_first', category: 'boss_first', frequency: 'once', eventId: 'once:c05_ledger_altar_protector_first', amountUnits: 999999, createdAt: T0, configVersion: 'c05-frozen-v1', activationStage: 'IMPL-B', settlementStatus: 'pending_impl_e' },
        ent_fake_inactive: { sourceId: 'c05_ledger_altar_node_0_first', category: 'altar_node_first', frequency: 'once', eventId: 'once:x', amountUnits: 16000, createdAt: T0, configVersion: 'c05-frozen-v1', activationStage: 'IMPL-B', settlementStatus: 'pending_impl_e' },
        ent_fake_unknown: { sourceId: 'fake', category: 'boss_first', frequency: 'once', eventId: 'x', amountUnits: 10, createdAt: T0, configVersion: 'c05-frozen-v1', activationStage: 'IMPL-B', settlementStatus: 'pending_impl_e' },
      },
      pendingItems: {}, worldSeal: null,
    };
    const clean = sanitizeV12C05State(forged);
    assert.equal(Object.keys(clean.entitlements).length, 0, 'forged amount / inactive / unknown sources stripped');
    // valid entitlement survives with authoritative amount
    const validState = buildPanel('A').state;
    settleV12C05SourceEntitlement(validState, 'c05_ledger_altar_protector_first', { now: T0 });
    const clean2 = sanitizeV12C05State(validState.volume12!.c05);
    assert.equal(clean2.entitlements['ent_c05_ledger_altar_protector_first'].amountUnits, 1500);
    assert.equal(clean2.entitlements['ent_c05_ledger_altar_protector_first'].activationStage, 'IMPL-B');
  });

  it('29-32: 一次性/重复预算激活范围、永久寂灭与真结局 13000 点未提前激活、道痕 34 守恒', () => {
    const ledger = Object.values(VOLUME12_C05_LEDGER_MAP) as any[];
    const once = ledger.filter((r) => r.frequency === 'once');
    const totalOnce = once.reduce((a, r) => a + r.attrUnits, 0);
    assert.equal(totalOnce, 347300, '34,730 points = 347,300 units');
    const activeOnce = once.filter((r) => isV12C05SourceActivated(r.sourceId));
    assert.equal(activeOnce.reduce((a, r) => a + r.attrUnits, 0), 347300, 'IMPL-D: all 34,730 points = 347,300 units activated');
    const implBOnce = activeOnce.filter((r) => ['boss_first', 'ancestor_first'].includes(r.category));
    assert.equal(implBOnce.reduce((a, r) => a + r.attrUnits, 0), 71500);
    const implDOnce = activeOnce.filter((r) => ['altar_node_first', 'boss_terminal_once', 'terminal_true_ending_tx'].includes(r.category));
    assert.equal(implDOnce.reduce((a, r) => a + r.attrUnits, 0), 259000);
    assert.equal(implDOnce.filter((r) => r.category === 'altar_node_first').length, 4);
    const inactive = once.filter((r) => !isV12C05SourceActivated(r.sourceId));
    assert.equal(inactive.reduce((a, r) => a + r.attrUnits, 0), 0);
    // after real kills no terminal entitlement created
    const r1 = realKill('C', PROTECTOR, 42, T0);
    const overview = getV12C05PendingEntitlementsOverview(r1.state);
    assert.equal(overview.totalUnits, 1500);
    assert.equal(Object.values(r1.state.volume12!.c05!.entitlements).some((e: any) => e.category === 'terminal_true_ending_tx' || e.category === 'boss_terminal_once' || e.category === 'altar_node_first'), false);
    // dao trace 34 unchanged (same as 01)
    const c05Dao = VOLUME12_DAO_TRACE_REWARD_SOURCES.filter((s: any) => [M22, M23, M24].includes(s.mapId));
    assert.equal(c05Dao.reduce((a: number, s: any) => a + s.amount, 0), 34);
  });

  it('33: 真实丹药与功法恢复（生产函数有效回复、库存真实扣除）', () => {
    const { state, stats } = buildPanel('A');
    // applyCombatPlayerHpRecovery: real pill heal capped by maxHp (overflow ignored)
    state.currentHp = 9000;
    const healed = applyCombatPlayerHpRecovery(state, 10000, 2.5e23);
    assert.equal(healed, 1000, 'overflow heal capped at missing hp');
    state.currentHp = 1000;
    const healed2 = applyCombatPlayerHpRecovery(state, 1e30, 2.5e23);
    assert.ok(Math.abs(healed2 - 2.5e23) / 2.5e23 < 1e-6, `pill effective heal ${healed2}`);
    // real manual purification pill use (production useV12PurificationPill; belt 5% maxHp bonus)
    const ps = buildPanel('A');
    ps.state.currentHp = Math.round(ps.stats.maxHp * 0.1);
    ps.state.volume12!.v12Corruption = 30;
    addItemToInventory(ps.state, 'pill_v12_pure_lotus_dew', 1);
    const countBefore = getItemCount(ps.state, 'pill_v12_pure_lotus_dew');
    const hpBefore = ps.state.currentHp;
    const pillRes = useV12PurificationPill(ps.state, 'pill_v12_pure_lotus_dew', T0 + 1000);
    assert.equal(pillRes.ok, true, pillRes.message);
    const hpHealed = pillRes.hpHealed ?? 0;
    assert.ok(hpHealed > 0 && (pillRes.baseHealHp ?? 0) > 0 && (pillRes.beltBonusHealHp ?? 0) > 0);
    assert.equal(ps.state.currentHp - hpBefore, hpHealed);
    assert.equal(getItemCount(ps.state, 'pill_v12_pure_lotus_dew'), countBefore - 1, 'pill consumed from real inventory');
    assert.equal(ps.state.volume12!.v12Corruption, 30 - 65 < 0 ? 0 : 30 - 65);
    // technique recovery raises real minHp in production engine
    const noTech = runSim('A', PROTECTOR, 42, 200);
    const withTech = runSim('A', PROTECTOR, 42, 200, { tech: true });
    assert.ok(withTech.minHp > noTech.minHp, `technique recovery raises minHp: ${withTech.minHp} vs ${noTech.minHp}`);
    assert.equal(TECHNIQUES['tech_six_reincarnation'].activeSkill?.healRatio, 0.28);
  });

  it('34: 低配失败与合法高配胜利路径（真实生产引擎）', () => {
    const low = runSim('L1', 'v12_boss_ancestor_10_kuihuang', 42, 300);
    assert.equal(low.won, false, 'low panel loses to kuihuang');
    assert.ok(['LOSS', 'TIMEOUT'].includes(low.won ? 'WIN' : low.minHp === 0 ? 'LOSS' : 'TIMEOUT'));
    const high = runSim('F0', 'v12_boss_ancestor_03_moshu', 42, 300);
    assert.equal(high.won, true, 'legal F0 panel (no crown) beats moshu');
    const protB = runSim('B', PROTECTOR, 42, 200);
    assert.equal(protB.won, true, 'recommended protector panel wins');
    // CONTENT-05-IMPL-B-R1: 旧 A 夹具（fixture 词缀）已非 R1 校准面板；首次护法胜路由 R1 专项 A1 验证
    // 旧夹具对局仍必须给出有限、合法结果（不得 TIMEOUT/NaN）
    const protA = runSim('A', PROTECTOR, 42, 200);
    assert.ok(protA.won === true || (protA.won === false && protA.minHp === 0));
    assert.equal(Number.isFinite(protA.elapsedSec), true);
  });

  it('35: 离线侵蚀上限与离线战斗路径', () => {
    const res = runSim('F0', 'v12_boss_ancestor_08_xue', 42, 120, { mode: 'offline' });
    assert.ok((res.v12CorruptionAfter ?? 0) <= 60, `offline corruption <= 60 got ${res.v12CorruptionAfter}`);
    assert.equal(Number.isFinite(res.elapsedSec), true);
    const st = buildPanel('D').state;
    st.volume12!.v12Corruption = 58;
    const rr = applyV12Corruption(st, 50, M23, { isOffline: true, now: T0 + 1000 });
    assert.equal(rr.endCorruption, 60);
  });

  it('36: 战斗 HUD 与运行时一致；Volume12View 准备面板 SSR；接线存在', () => {
    const { state, monster, mech } = mkMechState(PROTECTOR, 'B');
    const hud = getV12C05CombatHudSnapshot(state, monster);
    assert.ok(hud && hud.items.length >= 5);
    assert.ok(hud!.items.some((i) => i.label === '战意叠层'));
    assert.ok(hud!.items.some((i) => i.label === '战前准备' && i.value === '未取得'));
    mech.intentStacks = 3;
    const hud2 = getV12C05CombatHudSnapshot(state, monster);
    assert.ok(hud2!.items.find((i) => i.label === '战意叠层')!.value.startsWith('3/'));
    // every boss has HUD
    for (const id of V12_C05_BOSS_MECH_IDS) {
      const m = mkMechState(id, id === PROTECTOR ? 'B' : 'D');
      const h = getV12C05CombatHudSnapshot(m.state, m.monster);
      assert.ok(h && h.items.length >= 3, `${id} HUD`);
    }
    // C03/C04 HUD untouched for non-C05
    assert.equal(getV12C05CombatHudSnapshot(state, VOLUME12_MONSTERS['v12_boss_anlan_jidao']), null);
    // SSR Volume12View prep panel
    const p = buildPanel('B');
    applyPrep(p.state, 'full');
    const noop = () => {};
    const html = renderToStaticMarkup(React.createElement(Volume12View, {
      state: p.state, onEnterVolume12: noop, onTravelMap: noop, onPurifyCorruption: noop, onUsePurifyPill: noop,
      onTriggerAltarBattle: noop, onRetreatAltarBattle: noop, onResolveEnding: noop,
    }));
    assert.ok(html.includes('c05-combat-prep-panel'));
    assert.ok(html.includes('K02 黑暗祭阵逆演（护法安澜）：已就绪'));
    assert.ok(html.includes('本源属性点 · 待领取权益'));
    // SSR CombatView HUD
    const cv = mkMechState(PROTECTOR, 'B');
    const combatHtml = renderToStaticMarkup(React.createElement(CombatView, {
      state: cv.state, stats: computeDerivedStats(cv.state),
      onStartCombat: noop, onStopCombat: noop, onUpdateSettings: noop, onSelectCombatStyle: noop,
      onUpdateCombatStrategy: noop, onReorderSkillRule: noop, onUpdateSkillRule: noop,
      onSaveCombatPreset: noop, onApplyCombatPreset: noop, onDeleteCombatPreset: noop,
    } as any));
    assert.ok(combatHtml.includes('combat-v12-c05-hud'));
    const cvSrc = fs.readFileSync(path.resolve('src/components/CombatView.tsx'), 'utf8');
    assert.ok(cvSrc.includes('getV12C05CombatHudSnapshot') && cvSrc.includes('combat-v12-c05-hud'));
  });

  it('37-40: 前序/强化/封印/真结局零回归 + 存档往返', () => {
    // earlier volume boss untouched
    assert.equal(V12_C05_BOSS_MECH_IDS.has('v12_boss_anlan_jidao'), false);
    assert.notDeepEqual(VOLUME12_MONSTERS['v12_boss_anlan_jidao'].copperReward, [0, 0]);
    // strengthening unchanged
    assert.equal(getV12StrengtheningCapForAuthority('P10'), 20);
    assert.equal(getV12StrengtheningCapForAuthority('P4'), 5);
    // seal SEAL_R1-R6 unchanged
    const s = buildPanel('B').state;
    const seal = getV12C05WorldSealReadiness(s);
    assert.equal(seal.conditions.length, 6);
    assert.deepEqual(seal.conditions.map((c) => c.id), ['SEAL_R1', 'SEAL_R2', 'SEAL_R3', 'SEAL_R4', 'SEAL_R5', 'SEAL_R6']);
    assert.equal(executeV12C05WorldSeal(s, T0 + 1000).ok, false);
    assert.equal(resolveVolume12Ending(s, 'seal_darkness', T0 + 1000).ok, false);
    // true ending C01-C11 unchanged
    const ready = evaluateV12ShatterOriginReadiness(s);
    assert.equal(ready.conditions.length, 11);
    assert.equal(ready.conditions[0].id, 'C01_V12_AND_R29');
    assert.equal(ready.conditions[10].id, 'C11_ALTAR_NODES_AND_FINAL_BOSS');
    // save roundtrip preserves c05 combat state cleanup & entitlements (Schema 9 / WDCS1)
    const rk = realKill('C', PROTECTOR, 42, T0);
    const raw = exportEncryptedSave(rk.state, T0 + 9_000_000);
    const imp = importEncryptedSave(raw, T0 + 9_000_000);
    assert.equal(imp.ok, true, imp.ok ? '' : imp.reason);
    if (imp.ok) {
      assert.ok(imp.state.volume12!.c05!.entitlements['ent_c05_ledger_altar_protector_first']);
      assert.equal(imp.state.combat.c05Mech, undefined, 'ephemeral runtime not persisted');
      assert.equal(imp.state.volume12!.c05!.entitlements['ent_c05_ledger_altar_protector_first'].amountUnits, 1500);
      const cloned = cloneVolume12State(imp.state.volume12!);
      assert.ok(cloned.c05!.entitlements['ent_c05_ledger_altar_protector_first']);
    }
    // impl-b assets exist and parse
    for (const f of ['01-production-boss-reconciliation.json', '02-c05-mechanism-runtime-mapping.json', '03-legal-combat-panels.json', '04-combat-baseline-matrix.json', '05-combat-runtime-matrix.json', '06-recovery-runtime-verification.json', '07-preparation-runtime-verification.json', '08-combat-reward-entitlements.json', '09-combat-balance-deviation-report.json', '10-combat-hud-verification.json', '11-impl-c-handoff.json']) {
      const p = path.join(IMPL_B_DIR, f);
      assert.equal(fs.existsSync(p), true, f);
      const j = JSON.parse(fs.readFileSync(p, 'utf8'));
      assert.ok(j.schemaVersion && j.records);
    }
  });
});
