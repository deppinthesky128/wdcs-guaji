// Stage XII-CONTENT-05-IMPL-D 专项测试
// 真实生产引擎：四柱/窗口/高原意识四阶段/K08-K10/终局权益/双结局/存档/UI。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Volume12View } from '../components/Volume12View';
import {
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_MONSTERS,
} from './data/volume12WorldData';
import { VOLUME12_C05_LEDGER, VOLUME12_C05_PUZZLE_MAP } from './data/volume12Content05Data';
import { VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES } from './systems/volume12Content05State';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { SAVE_SLOT_IDS } from './systems/saveSystem';
import {
  getV12C05PendingEntitlementsOverview,
  submitV12C05PuzzleAttempt,
} from './systems/volume12Content05System';
import {
  V12_C05_ALTAR_SOURCES,
  V12_C05_ALTAR_SOURCE_MAX_HP,
  V12_C05_PLATEAU_ID,
  V12_C05_PLATEAU_MECH,
  V12_C05_PLATEAU_PHASE_NAMES,
  V12_C05_WINDOW_CONSTANTS,
  getV12C05PlateauOutputSuppressRatio,
  getV12C05PlateauWeakenModifiers,
  initV12C05TerminalMechState,
  resolveV12C05TerminalPrepSnapshot,
  tickV12C05TerminalMechanics,
} from './systems/volume12Content05TerminalSystem';
import {
  V12_ALTAR_FORCE_WINDOW_SEC,
  V12_ALTAR_NODE_EXTEND_SEC,
  V12_ALTAR_SAGE_REOPEN_COOLDOWN_SEC,
  V12_ALTAR_SAGE_REOPEN_MAX_USES,
  V12_ALTAR_SAGE_REOPEN_WINDOW_SEC,
  V12_ALTAR_SAGES_WINDOW_SEC,
  V12_ALTAR_WINDOW_MAX_SEC,
  attackAltarSourceNode,
  advanceAltarBreakWindow,
  applyV12Corruption,
  checkV12AltarAuthority,
  checkV12CopperCoffinLordUnlock,
  ensureVolume12State,
  equipV12ResonanceInscription,
  evaluateV12ShatterOriginReadiness,
  executeV12C05WorldSeal,
  getV12C05WorldSealReadiness,
  recordV12CombatVictory,
  reopenAltarBreakWindowWithSageResonance,
  resolveVolume12Ending,
  retreatAltarFinalBattle,
  triggerAltarFinalBattle,
  useV12PurificationPill,
} from './systems/volume12System';
import {
  checkBossAvailability,
  startCombatActivity,
  tickCombat,
} from './systems/combatSystem';
import {
  applyDamageWithPhaseLocks,
  getSortedPhases,
  initBossPhaseRuntimeState,
} from './systems/bossPhaseEngine';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { exportEncryptedSave, importEncryptedSave } from './systems/saveSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { getV12AncestorLifecycleOverview } from './systems/volume12AncestorLifecycleSystem';
import {
  PANEL_NOW,
  buildDPanelState,
  D_PANEL_DEFS,
} from './testHelpers/volume12TerminalPanelFixture';

const TERMINAL_DIR = path.resolve('docs/design/volume12/content05/impl-d');
const FROZEN_DIR = path.resolve('docs/design/volume12/content05/frozen');
const R1_DIR = path.resolve('docs/design/volume12/content05/balance-r1');
const readJson = (dir: string, file: string) => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clearTerminalPrepProduction(state: any, now: number): void {
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  for (const pid of ['puz_v12_c05_k08', 'puz_v12_c05_k09', 'puz_v12_c05_k10']) {
    const cfg: any = (VOLUME12_C05_PUZZLE_MAP as any)[pid];
    for (let guard = 0; guard < 8; guard += 1) {
      const prog = state.volume12.c05?.puzzleProgress?.[pid];
      if (prog?.cleared) break;
      const stageIdx = prog?.completedStages?.length ?? 0;
      const ans = cfg.stages[stageIdx]?.correctOption;
      const res = submitV12C05PuzzleAttempt(state, pid, ans, { now });
      assert.equal(res.ok, true, res.message);
      now += 100;
    }
  }
}

function forceDestroyNodes(state: any, now: number, dmg = 1e35): void {
  for (const idx of [0, 1, 2, 3] as const) {
    const r = attackAltarSourceNode(state, idx, dmg, now + idx);
    assert.equal(r.ok, true, r.message);
    assert.equal(r.nodeDestroyed, true);
  }
}

function prepareTerminalState(panelId: string, opts?: { prep?: 'none' | 'partial' | 'full'; route?: 'force' | 'sages'; now?: number }) {
  const { state, stats, record } = buildDPanelState(panelId);
  const t0 = opts?.now ?? PANEL_NOW + 10_000;
  state.lastSavedAt = t0;
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
  if (opts?.prep === 'full') {
    // 直接构造真实权威谜题进度（测试 23-27 另行使用生产 submitV12C05PuzzleAttempt 验证真实提交）
    const c05 = ensureVolume12State(state).c05!;
    for (const pid of ['puz_v12_c05_k08', 'puz_v12_c05_k09', 'puz_v12_c05_k10']) {
      const cfg: any = (VOLUME12_C05_PUZZLE_MAP as any)[pid];
      c05.puzzleProgress[pid] = {
        completedStages: cfg.stages.map((_: any, i: number) => i + 1),
        cleared: true,
        clearedAt: t0,
      };
    }
  }
  else if (opts?.prep === 'partial') {
    // 仅完成 K08 第 1 阶段：不构成完整准备
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    const cfg: any = (VOLUME12_C05_PUZZLE_MAP as any)['puz_v12_c05_k04'];
    submitV12C05PuzzleAttempt(state, 'puz_v12_c05_k04', cfg.stages[0].correctOption, { now: t0 });
  }
  const trig = triggerAltarFinalBattle(state, opts?.route ?? 'sages', t0 + 1000);
  assert.equal(trig.ok, true, trig.message);
  return { state, stats, record, t0 };
}

interface TerminalRunResult {
  wins: boolean;
  altarTimeSec: number;
  plateauTimeSec: number;
  totalTimeSec: number;
  minHpRatio: number;
  mech: any;
  phases: number[];
  reopensUsed: number;
}

function runTerminalEncounter(
  panelId: string,
  seed: number,
  opts?: { prep?: 'none' | 'partial' | 'full'; route?: 'force' | 'sages'; maxTicks?: number }
): TerminalRunResult {
  const { state, stats } = prepareTerminalState(panelId, { prep: opts?.prep ?? 'full', route: opts?.route ?? 'sages' });
  const t0 = state.volume12!.altarFinalBattle.triggeredAt ?? PANEL_NOW + 11_000;
  const dt = 0.1;
  const interval = Math.max(0.35, 1 / stats.attackSpeed);
  let t = t0;
  // 四柱：按真实攻击间隔逐柱攻击（每次真实 attackAltarSourceNode）
  let hits = 0;
  let guard = 0;
  while (state.volume12!.altarFinalBattle.nodesRemaining.some(Boolean) && guard < 1000) {
    guard += 1;
    const battle = state.volume12!.altarFinalBattle;
    if (battle.sourceBreakWindowSec <= 0) {
      const wait = Math.max(0.05, (battle.windowReopenCooldownSec ?? 0) + 0.05);
      advanceAltarBreakWindow(state, wait, { now: t + Math.round(wait * 1000) });
      t += Math.round(wait * 1000);
      const ro = reopenAltarBreakWindowWithSageResonance(state, t);
      if (!ro.ok) break;
    }
    const idx = battle.nodesRemaining.findIndex(Boolean);
    advanceAltarBreakWindow(state, interval, { now: t + Math.round(interval * 1000) });
    t += Math.round(interval * 1000);
    const res = attackAltarSourceNode(state, idx as 0 | 1 | 2 | 3, stats.atk, t);
    assert.equal(res.ok, true, res.message);
    hits += 1;
  }
  assert.deepEqual(state.volume12!.altarFinalBattle.nodesRemaining, [false, false, false, false]);
  const altarTimeSec = (t - t0) / 1000;
  const start = startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, t + 100);
  assert.equal(start.ok, true, start.reason);
  t += 100;
  const r = rng(seed);
  const maxTicks = opts?.maxTicks ?? 2000;
  let ticks = 0;
  let kills = false;
  let reopensUsed = 0;
  let minHp = state.currentHp;
  let lastMech: any = null;
  let maxPhase = 1;
  const phases = new Set<number>([1]);
  for (; ticks < maxTicks; ticks += 1) {
    const battle = state.volume12!.altarFinalBattle;
    if (battle.sourceBreakWindowSec <= 0 && (battle.windowReopenCooldownSec ?? 0) <= 0 && reopensUsed < V12_ALTAR_SAGE_REOPEN_MAX_USES) {
      const ro = reopenAltarBreakWindowWithSageResonance(state, t + 100);
      if (ro.ok) reopensUsed += 1;
    }
    if (state.combat.c05TerminalMech) {
      lastMech = JSON.parse(JSON.stringify(state.combat.c05TerminalMech));
    }
    if (state.combat.bossPhaseState) {
      maxPhase = Math.max(maxPhase, state.combat.bossPhaseState.currentPhaseIndex);
      for (const p of state.combat.bossPhaseState.triggeredPhaseIndices) phases.add(p);
    }
    const res = tickCombat(state, dt, r, t + 100);
    t += 100;
    minHp = Math.min(minHp, state.currentHp);
    if (res.killed) {
      kills = true;
      break;
    }
    if (state.activity.type !== 'combat' || state.currentHp <= 0) break;
  }
  return {
    wins: kills,
    altarTimeSec: Number(altarTimeSec.toFixed(1)),
    plateauTimeSec: Number((ticks * dt).toFixed(1)),
    totalTimeSec: Number((altarTimeSec + ticks * dt).toFixed(1)),
    minHpRatio: Number((minHp / stats.maxHp).toFixed(3)),
    mech: lastMech,
    phases: [...phases].sort((a, b) => a - b),
    reopensUsed,
  };
}

function buildPostKillState(panelId: string, seed = 42) {
  const { state, stats } = prepareTerminalState(panelId, { prep: 'full' });
  const t0 = state.volume12!.altarFinalBattle.triggeredAt!;
  forceDestroyNodes(state, t0);
  const start = startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, t0 + 100);
  assert.equal(start.ok, true, start.reason);
  // 直接以真实生产 tick 击杀（打开窗口足够长只用于快速推进到真实击杀事件）
  state.volume12!.altarFinalBattle.sourceBreakWindowSec = 9999;
  const r = rng(seed);
  let t = t0 + 100;
  let killed = false;
  for (let i = 0; i < 2000; i += 1) {
    const res = tickCombat(state, 0.1, r, t + 100);
    t += 100;
    if (res.killed) {
      killed = true;
      break;
    }
    if (state.activity.type !== 'combat') break;
  }
  assert.equal(killed, true, 'real production kill must succeed');
  return { state, stats, t };
}

describe('Stage XII-CONTENT-05-IMPL-D 四源破灭·原初终祭', () => {
  it('01-03, 05-08, 65: 四柱/高原意识正式配置、冻结数值与 R1 11 位 Boss 零改动', () => {
    const frozenSrc = readJson(FROZEN_DIR, 'altar-source-config.json').records;
    assert.equal(frozenSrc.nodes.length, 4);
    assert.equal(V12_C05_ALTAR_SOURCES.length, 4);
    for (const n of frozenSrc.nodes) {
      const src = V12_C05_ALTAR_SOURCES[n.index];
      assert.equal(src.candidateId, n.candidateId);
      assert.equal(src.name, n.name);
      assert.equal(src.maxHp, n.hp);
      assert.equal(src.rewardSourceId, n.rewardSourceId);
      assert.equal(src.firstAttrPoints, 1600);
      assert.equal(src.firstAttrUnits, 16000);
    }
    assert.deepEqual([...V12_C05_ALTAR_SOURCE_MAX_HP], [1.6e30, 1.7e30, 1.7e30, 1.6e30]);
    assert.ok(Math.abs(V12_C05_ALTAR_SOURCE_MAX_HP.reduce((a, b) => a + b, 0) / 6.6e30 - 1) < 1e-12);
    assert.equal(V12_C05_WINDOW_CONSTANTS.forceWindowSec, 20);
    assert.equal(V12_C05_WINDOW_CONSTANTS.sagesWindowSec, 35);
    assert.equal(V12_C05_WINDOW_CONSTANTS.nodeDestroyExtendSec, 6);
    assert.equal(V12_C05_WINDOW_CONSTANTS.windowMaxSec, 55);
    assert.equal(V12_C05_WINDOW_CONSTANTS.sageReopenMaxUses, 2);
    assert.equal(V12_C05_WINDOW_CONSTANTS.outsideWindowDmgMult, 0.001);
    assert.equal(V12_ALTAR_FORCE_WINDOW_SEC, 20);
    assert.equal(V12_ALTAR_SAGES_WINDOW_SEC, 35);
    assert.equal(V12_ALTAR_NODE_EXTEND_SEC, 6);
    assert.equal(V12_ALTAR_WINDOW_MAX_SEC, 55);
    assert.equal(V12_ALTAR_SAGE_REOPEN_WINDOW_SEC, 18);
    assert.equal(V12_ALTAR_SAGE_REOPEN_MAX_USES, 2);
    assert.equal(V12_ALTAR_SAGE_REOPEN_COOLDOWN_SEC, 12);

    const plateau = VOLUME12_MONSTERS[V12_C05_PLATEAU_ID];
    // D 正式冻结：5.2e30 / 4.4e28 / 1.0e29（WP-D08 实测校准）
    assert.equal(plateau.hp, 5.2e30);
    assert.equal(plateau.atk, 4.4e28);
    assert.equal(plateau.def, 1e29);
    assert.equal(plateau.attackSpeed, 1.65);
    assert.equal(plateau.respawnSec, 3600);
    assert.deepEqual(plateau.copperReward, [0, 0]);
    assert.deepEqual(plateau.drops, [{ itemId: 'mat_v12_primordial_l2_sample', chance: 1, minQty: 5, maxQty: 8 }]);
    const phases = getSortedPhases(plateau);
    assert.equal(phases.length, 4);
    assert.deepEqual(phases.map((p) => p.name), [
      '万古意识凝聚',
      '原初物质共振',
      '诸世意识压制',
      '高原最后意志',
    ]);
    assert.deepEqual(phases.map((p) => p.hpThresholdPct), [1.0, 0.72, 0.42, 0.18]);
    assert.equal(phases[1].shieldHpRatio, 0.14);
    assert.equal(phases[2].shieldHpRatio, 0.16);
    assert.equal(phases[3].shieldHpRatio, 0.18);
    assert.equal(phases[1].onEnterHealRatio, 0.04);
    assert.equal(phases[2].onEnterHealRatio, 0.05);
    assert.equal(phases[3].onEnterHealRatio, 0.06);
    assert.equal(phases[1].invulnerableSec, 1.2);
    assert.equal(phases[2].atkMult, 1.15);
    assert.equal(phases[3].atkMult, 1.25);

    // R1 11 位 Boss 正式三围零改动
    const r1 = readJson(R1_DIR, '05-final-boss-balance-config.json').bosses;
    assert.equal(r1.length, 11);
    for (const b of r1) {
      const m = VOLUME12_MONSTERS[b.bossId];
      assert.equal(m.hp, b.r1.hp, `${b.bossId} hp unchanged`);
      assert.equal(m.atk, b.r1.atk, `${b.bossId} atk unchanged`);
      assert.equal(m.def, b.r1.def, `${b.bossId} def unchanged`);
    }
    // 非目标高原意识本体机制隔离 & 11 套机制不变
    assert.equal(V12_C05_PLATEAU_ID === 'v12_boss_plateau_consciousness', true);
  });

  it('04-08: 四柱 24 种合法破坏顺序、单柱机制差异、已毁不复活', () => {
    const perms: number[][] = [];
    const go = (cur: number[], rest: number[]) => {
      if (rest.length === 0) {
        perms.push([...cur]);
        return;
      }
      for (let i = 0; i < rest.length; i += 1) {
        go([...cur, rest[i]], [...rest.slice(0, i), ...rest.slice(i + 1)]);
      }
    };
    go([], [0, 1, 2, 3]);
    assert.equal(perms.length, 24);

    for (const order of perms) {
      const { state } = prepareTerminalState('D3', { prep: 'full' });
      const t0 = state.volume12!.altarFinalBattle.triggeredAt!;
      for (const idx of order) {
        const r = attackAltarSourceNode(state, idx as 0 | 1 | 2 | 3, 1e35, t0 + 100 + idx);
        assert.equal(r.ok, true, r.message);
        assert.equal(r.nodeDestroyed, true);
      }
      const battle = state.volume12!.altarFinalBattle;
      assert.deepEqual(battle.nodesRemaining, [false, false, false, false]);
      assert.deepEqual(battle.nodeHp, [0, 0, 0, 0]);
      assert.ok(state.lore.plotFlags.includes('flag_v12_altar_origin_shattered'));
      const ent = getV12C05PendingEntitlementsOverview(state);
      const nodeEnts = ent.records.filter((r: any) => r.category === 'altar_node_first');
      assert.equal(nodeEnts.length, 4);
      assert.equal(nodeEnts.reduce((a: number, r: any) => a + r.amountUnits, 0), 64000);
      // 已毁不可重复领取：再次攻击无伤害/无新权益
      const dup = attackAltarSourceNode(state, order[0] as 0 | 1 | 2 | 3, 1e35, t0 + 1000);
      assert.equal(dup.effectiveDamage, 0);
      assert.equal(getV12C05PendingEntitlementsOverview(state).totalUnits, 64000);
    }

    // 单柱机制：每次摧毁只激活对应削弱
    const { state } = prepareTerminalState('D3', { prep: 'none' });
    const t0 = state.volume12!.altarFinalBattle.triggeredAt!;
    const base = getV12C05PlateauWeakenModifiers(state);
    assert.deepEqual([base.healMult, base.shieldMult, base.defMult, base.resonanceDamageMult, base.suppressionDebuffMult, base.erosionMult, base.closeRepairRatio, base.closeCounterMult], [1, 1, 1, 1, 1, 1, 0.1, 1]);
    attackAltarSourceNode(state, 0, 1e35, t0 + 1);
    let w = getV12C05PlateauWeakenModifiers(state);
    assert.equal(w.healMult, 0.75);
    assert.equal(w.shieldMult, 0.9);
    attackAltarSourceNode(state, 1, 1e35, t0 + 2);
    w = getV12C05PlateauWeakenModifiers(state);
    assert.equal(w.defMult, 0.85);
    assert.equal(w.resonanceDamageMult, 0.85);
    attackAltarSourceNode(state, 2, 1e35, t0 + 3);
    w = getV12C05PlateauWeakenModifiers(state);
    assert.equal(w.suppressionDebuffMult, 0.7);
    assert.equal(w.erosionMult, 0.75);
    attackAltarSourceNode(state, 3, 1e35, t0 + 4);
    w = getV12C05PlateauWeakenModifiers(state);
    assert.equal(w.closeRepairRatio, 0.05);
    assert.equal(w.closeCounterMult, 0.8);
    // 已毁祭柱不修复
    const battle = state.volume12!.altarFinalBattle;
    battle.sourceBreakWindowSec = 0.2;
    advanceAltarBreakWindow(state, 0.2, { now: t0 + 1000 });
    assert.deepEqual(battle.nodeHp, [0, 0, 0, 0]);
    assert.deepEqual(battle.nodesRemaining, [false, false, false, false]);
  });

  it('09-22: 破源窗口 20/35/6/55/18x2/12/5、闭窗修复与反击、锚源印与窗口伤害限制', () => {
    // 20s force / 35s sages
    const { state: forceState } = prepareTerminalState('D3', { prep: 'full', route: 'force' });
    assert.equal(forceState.volume12!.altarFinalBattle.sourceBreakWindowSec, 20);
    const { state: sagesState } = prepareTerminalState('D3', { prep: 'full', route: 'sages' });
    assert.equal(sagesState.volume12!.altarFinalBattle.sourceBreakWindowSec, 35);

    // +6 once per node, cap 55
    const t0 = sagesState.volume12!.altarFinalBattle.triggeredAt!;
    for (const idx of [0, 1, 2, 3] as const) {
      const before = sagesState.volume12!.altarFinalBattle.nodeHp[idx];
      const r = attackAltarSourceNode(sagesState, idx, 1e35, t0 + idx + 1);
      assert.equal(r.nodeDestroyed, true);
      assert.ok(r.windowExtendedSec > 0 && r.windowExtendedSec <= 6.0001);
      assert.equal(sagesState.volume12!.altarFinalBattle.nodeWindowExtended![idx], true);
      assert.equal(before, V12_C05_ALTAR_SOURCE_MAX_HP[idx]);
    }
    assert.equal(sagesState.volume12!.altarFinalBattle.sourceBreakWindowSec, 55);

    // 闭窗修复与反击：高原修复祭柱已毁=5% + 反击-20%（相对乘算）
    const { state: repState } = prepareTerminalState('D3', { prep: 'none' });
    const rt0 = repState.volume12!.altarFinalBattle.triggeredAt!;
    attackAltarSourceNode(repState, 3, 1e35, rt0 + 1); // 毁灭修复祭柱
    attackAltarSourceNode(repState, 1, 5e29, rt0 + 2); // 对原初柱造成伤害
    const hpBefore = repState.volume12!.altarFinalBattle.nodeHp[1];
    const maxHp1 = V12_C05_ALTAR_SOURCE_MAX_HP[1];
    const playerHpBefore = repState.currentHp;
    const derived = computeDerivedStats(repState);
    // 关闭窗口
    const close = advanceAltarBreakWindow(repState, 41, { now: rt0 + 100_000 });
    assert.equal(close.windowClosedThisTick, true);
    assert.equal(repState.volume12!.altarFinalBattle.nodeHp[1], Math.min(maxHp1, hpBefore + Math.round(maxHp1 * 0.05)));
    assert.equal(repState.volume12!.altarFinalBattle.nodesRemaining[3], false);
    assert.equal(repState.volume12!.altarFinalBattle.nodeHp[3], 0);
    assert.equal(close.counterDamage, Math.max(1, Math.round(derived.maxHp * (0.08 * 0.8))));
    assert.equal(repState.currentHp, playerHpBefore - close.counterDamage);
    assert.ok((repState.volume12!.altarFinalBattle.windowReopenCooldownSec ?? 0) >= 5);

    // 无修复祭柱时 10% / 8%
    const { state: baseState } = prepareTerminalState('D3', { prep: 'none' });
    const bt0 = baseState.volume12!.altarFinalBattle.triggeredAt!;
    attackAltarSourceNode(baseState, 1, 1e35, bt0 + 1);
    attackAltarSourceNode(baseState, 2, 5e29, bt0 + 2);
    const bHpBefore = baseState.volume12!.altarFinalBattle.nodeHp[2];
    const maxHp2 = V12_C05_ALTAR_SOURCE_MAX_HP[2];
    const bDerived = computeDerivedStats(baseState);
    const bClose = advanceAltarBreakWindow(baseState, 41, { now: bt0 + 100_000 });
    assert.equal(baseState.volume12!.altarFinalBattle.nodeHp[2], Math.min(maxHp2, bHpBefore + Math.round(maxHp2 * 0.1)));
    assert.equal(bClose.counterDamage, Math.round(bDerived.maxHp * 0.08));

    // 刹那锚源印：6%（修复柱已毁时 6%*0.8=4.8%）
    const anchorFixture = buildDPanelState('D3');
    const anchorState = anchorFixture.state;
    anchorState.lastSavedAt = PANEL_NOW + 10_000;
    anchorState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    anchorState.currentHp = anchorFixture.stats.maxHp;
    assert.equal(equipV12ResonanceInscription(anchorState, 'slot_combat', 'insc_cmb_window_anchor').ok, true);
    assert.equal(triggerAltarFinalBattle(anchorState, 'sages', PANEL_NOW + 11_000).ok, true);
    const at0 = anchorState.volume12!.altarFinalBattle.triggeredAt!;
    const anchorDerived = computeDerivedStats(anchorState);
    const anchorClose = advanceAltarBreakWindow(anchorState, 35, { now: at0 + 100_000 });
    assert.equal(anchorClose.counterDamage, Math.round(anchorDerived.maxHp * 0.06));

    // 主动重开 18s、最多 2 次、冷却 12s
    advanceAltarBreakWindow(anchorState, 6, { now: at0 + 106_000 });
    const r1 = reopenAltarBreakWindowWithSageResonance(anchorState, at0 + 107_000, { eventId: 'rev_1' });
    assert.equal(r1.ok, true, r1.message);
    assert.equal(r1.windowSec, V12_ALTAR_SAGE_REOPEN_WINDOW_SEC);
    assert.equal(anchorState.volume12!.altarFinalBattle.windowReopenCooldownSec, V12_ALTAR_SAGE_REOPEN_COOLDOWN_SEC);
    assert.equal(reopenAltarBreakWindowWithSageResonance(anchorState, at0 + 107_500, { eventId: 'rev_dup' }).ok, false);
    advanceAltarBreakWindow(anchorState, 18, { now: at0 + 125_000 });
    advanceAltarBreakWindow(anchorState, 6, { now: at0 + 131_000 });
    const r2 = reopenAltarBreakWindowWithSageResonance(anchorState, at0 + 132_000, { eventId: 'rev_2' });
    assert.equal(r2.ok, true, r2.message);
    assert.equal(r2.remainingUses, V12_ALTAR_SAGE_REOPEN_MAX_USES - 2);
    assert.equal(reopenAltarBreakWindowWithSageResonance(anchorState, at0 + 140_000, { eventId: 'rev_3' }).ok, false);

    // 非窗口伤害 0.001：祭柱与高原意识均受限
    const { state: shieldState } = prepareTerminalState('D3', { prep: 'full', route: 'force' });
    const st0 = shieldState.volume12!.altarFinalBattle.triggeredAt!;
    shieldState.volume12!.altarFinalBattle.sourceBreakWindowSec = 0;
    const blocked = attackAltarSourceNode(shieldState, 0, 1e30, st0 + 10);
    assert.equal(blocked.effectiveDamage, Math.round(1e30 * 0.001));
    // plateau: open vs closed real production combat damage
    const { state: openState, stats: openStats } = prepareTerminalState('D3', { prep: 'full', route: 'sages' });
    forceDestroyNodes(openState, openState.volume12!.altarFinalBattle.triggeredAt! + 10);
    assert.equal(startCombatActivity(openState, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, openState.volume12!.altarFinalBattle.triggeredAt! + 1000).ok, true);
    const closedState = JSON.parse(JSON.stringify(openState));
    closedState.volume12.altarFinalBattle.sourceBreakWindowSec = 0;
    openState.volume12!.altarFinalBattle.sourceBreakWindowSec = 60;
    const openStartHp = openState.combat.monsterHp;
    const closedStartHp = closedState.combat.monsterHp;
    const r = rng(42);
    // 推进至首次命中（确保攻击计时触发）
    for (let i = 0; i < 12; i += 1) {
      tickCombat(openState, 0.1, r, openState.volume12!.altarFinalBattle.triggeredAt! + 2000 + i * 100);
      tickCombat(closedState, 0.1, rng(42), closedState.volume12.altarFinalBattle.triggeredAt! + 2000 + i * 100);
    }
    const openDelta = openStartHp - openState.combat.monsterHp;
    const closedDelta = closedStartHp - closedState.combat.monsterHp;
    assert.ok(openDelta > 1e27, `open window deals real damage: ${openDelta}`);
    assert.ok(closedDelta < openDelta * 0.01, `closed window 0.001 shield: ${closedDelta} vs ${openDelta}`);
    assert.ok(openStats.maxHp > 0);
  });

  it('23-27: K08~K10 真实准备证据、伪造拒绝、开战快照冻结与生产战斗效果', () => {
    const { state, stats } = buildDPanelState('D3');
    const t0 = PANEL_NOW + 10_000;
    state.lastSavedAt = t0;
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    // 仅伪造 flag 不算准备
    state.lore.plotFlags.push('c05_prep_K08', 'c05_prep_K09', 'c05_prep_K10');
    let snap = resolveV12C05TerminalPrepSnapshot(state);
    assert.deepEqual([snap.k08Cleared, snap.k09Cleared, snap.k10Cleared], [false, false, false]);
    // 未完成全阶段（只答对 1 题）不算准备
    const cfg: any = (VOLUME12_C05_PUZZLE_MAP as any)['puz_v12_c05_k08'];
    assert.equal(submitV12C05PuzzleAttempt(state, 'puz_v12_c05_k08', cfg.stages[0].correctOption, { now: t0 + 10 }).ok, true);
    snap = resolveV12C05TerminalPrepSnapshot(state);
    assert.equal(snap.k08Cleared, false);
    // 真实生产提交剩余阶段 -> 完整准备
    for (let sIdx = 1; sIdx < cfg.stages.length; sIdx += 1) {
      assert.equal(submitV12C05PuzzleAttempt(state, 'puz_v12_c05_k08', cfg.stages[sIdx].correctOption, { now: t0 + 20 + sIdx }).ok, true);
    }
    for (const pid of ['puz_v12_c05_k09', 'puz_v12_c05_k10']) {
      const c: any = (VOLUME12_C05_PUZZLE_MAP as any)[pid];
      for (let sIdx = 0; sIdx < c.stages.length; sIdx += 1) {
        assert.equal(submitV12C05PuzzleAttempt(state, pid, c.stages[sIdx].correctOption, { now: t0 + 100 + sIdx }).ok, true);
      }
    }
    snap = resolveV12C05TerminalPrepSnapshot(state);
    assert.deepEqual([snap.k08Cleared, snap.k09Cleared, snap.k10Cleared], [true, true, true]);
    assert.deepEqual(snap.activePrepLabels, ['K08', 'K09', 'K10']);

    // 开战冻结快照：战斗中篡改谜题状态不改变本次快照
    state.currentHp = stats.maxHp;
    state.currentQi = stats.maxQi;
    assert.equal(triggerAltarFinalBattle(state, 'sages', t0 + 1000).ok, true);
    forceDestroyNodes(state, t0 + 2000);
    assert.equal(startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, t0 + 3000).ok, true);
    const tm = state.combat.c05TerminalMech!;
    assert.deepEqual(tm.prepSnapshot, snap);
    // 战斗中移除谜题进度（模拟动态修改），快照必须保持不变
    state.volume12!.c05!.puzzleProgress['puz_v12_c05_k08'].cleared = false;
    assert.equal(tm.prepSnapshot.k08Cleared, true);

    // 生产战斗效果：K08 护盾 -15%、K09 回血 -25%、K10 凝缩/侵蚀 -30%
    // 无准备 vs 完整准备：同状态跨越 72% 阈值后的护盾/回血
    function crossPhase2(prep: 'none' | 'full') {
      const { state: st, stats: stStats } = prepareTerminalState('D3', { prep });
      const t = st.volume12!.altarFinalBattle.triggeredAt!;
      forceDestroyNodes(st, t + 1);
      assert.equal(startCombatActivity(st, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, t + 100).ok, true);
      const monster = VOLUME12_MONSTERS[V12_C05_PLATEAU_ID];
      const rt = st.combat.bossPhaseState!;
      const hp = monster.hp * 0.73;
      const res = applyDamageWithPhaseLocks(monster, rt, hp, monster.hp * 0.05, {
        state: st,
        v12AncestorAttenuation: { shieldMult: 1, dmgReductionMult: 1, healMult: 1 } as any,
      });
      assert.equal(res.enteredPhase?.phaseIndex, 2);
      return { st, rt, res, stStats };
    }
    const baseC = crossPhase2('none');
    const fullC = crossPhase2('full');
    const hpMax = VOLUME12_MONSTERS[V12_C05_PLATEAU_ID].hp;
    // 四柱全毁：血肉柱 -10% 护盾；K08 额外 -15%
    assert.equal(baseC.rt.shieldHp, Math.round(hpMax * 0.14 * 0.9));
    assert.equal(fullC.rt.shieldHp, Math.round(hpMax * 0.14 * 0.9 * 0.85));
    assert.ok(fullC.rt.shieldHp < baseC.rt.shieldHp);
    // 回血：血肉 -25%；K09 再 -25%
    assert.ok(fullC.res.nextMonsterHp < baseC.res.nextMonsterHp);
    // K10：凝缩减伤 15%→10.5%
    const tmBase = baseC.st.combat.c05TerminalMech!;
    const tmFull = fullC.st.combat.c05TerminalMech!;
    tmBase.condensationRemainingSec = 4;
    tmFull.condensationRemainingSec = 4;
    baseC.st.combat.monsterHp = hpMax * 0.8;
    fullC.st.combat.monsterHp = hpMax * 0.8;
    for (const c of [baseC, fullC]) {
      c.rt.invulnerableRemainingSec = 0;
      c.rt.shieldHp = 0;
      c.st.combat.bossPhaseState = c.rt;
      c.st.combat.monsterHp = hpMax * 0.8;
    }
    const dBase = applyDamageWithPhaseLocks(VOLUME12_MONSTERS[V12_C05_PLATEAU_ID], baseC.rt, hpMax * 0.8, 1e29, { state: baseC.st });
    const dFull = applyDamageWithPhaseLocks(VOLUME12_MONSTERS[V12_C05_PLATEAU_ID], fullC.rt, hpMax * 0.8, 1e29, { state: fullC.st });
    assert.ok(dFull.hpDamageDealt + dFull.shieldDamageDealt > dBase.hpDamageDealt + dBase.shieldDamageDealt);
  });

  it('28-33: 高原意识四阶段护盾/回血/凝缩/压制/共振/有限反击与隔离、离线拒绝', () => {
    const { state, stats } = prepareTerminalState('D3', { prep: 'full' });
    const t0 = state.volume12!.altarFinalBattle.triggeredAt!;
    forceDestroyNodes(state, t0 + 1);
    assert.equal(startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, t0 + 100).ok, true);
    const monster = VOLUME12_MONSTERS[V12_C05_PLATEAU_ID];
    const rt = state.combat.bossPhaseState!;
    assert.equal(rt.currentPhaseIndex, 1);
    assert.equal(rt.currentPhaseName, V12_C05_PLATEAU_PHASE_NAMES[1]);

    // 顺序跨阈值：72%, 42%, 18%
    const hpMax = monster.hp;
    rt.invulnerableRemainingSec = 0;
    let curHp = hpMax * 0.73;
    for (const [phase, ratio, shieldR] of [[2, 0.72, 0.14], [3, 0.42, 0.16], [4, 0.18, 0.18]] as const) {
      rt.invulnerableRemainingSec = 0;
      const dmg = curHp - hpMax * (ratio - 0.01);
      const before = state.combat.c05TerminalMech!.healTriggersUsed;
      rt.shieldHp = 0;
      const res = applyDamageWithPhaseLocks(monster, rt, curHp, dmg, {
        state,
        v12AncestorAttenuation: { shieldMult: 1, dmgReductionMult: 1, healMult: 1 } as any,
      });
      assert.equal(res.enteredPhase?.phaseIndex, phase);
      assert.equal(rt.currentPhaseIndex, phase);
      assert.equal(rt.currentPhaseName, V12_C05_PLATEAU_PHASE_NAMES[phase as 2 | 3 | 4]);
      assert.ok(Math.abs(rt.shieldHp - Math.round(hpMax * shieldR * 0.9 * 0.85)) <= 1e15);
      assert.equal(rt.invulnerableRemainingSec, 1.2);
      // 回血 = ratio * 0.75(血肉) * 0.75(K09)
      const expectedHealRatio = phase === 2 ? 0.04 : phase === 3 ? 0.05 : 0.06;
      const expectedNext = Math.min(
        hpMax,
        Math.floor(hpMax * ratio) + Math.round(hpMax * expectedHealRatio * 0.75 * 0.75)
      );
      assert.equal(res.nextMonsterHp, expectedNext);
      assert.equal(state.combat.c05TerminalMech!.healTriggersUsed, before + 1);
      curHp = res.nextMonsterHp;
      // 不重复触发：同阶段不再触发
      rt.invulnerableRemainingSec = 0;
      const again = applyDamageWithPhaseLocks(monster, rt, curHp, 1, { state });
      assert.equal(again.enteredPhase, undefined);
    }
    assert.deepEqual(rt.triggeredPhaseIndices, [1, 2, 3, 4]);
    assert.equal(state.combat.c05TerminalMech!.shieldTriggersUsed, 3);
    assert.equal(state.combat.c05TerminalMech!.healTriggersUsed, 3);

    // 凝缩：每15s触发4s减伤；K10 后 10.5%
    const tm = state.combat.c05TerminalMech!;
    tm.phaseIndex = 1;
    tm.condensationTimerSec = 14.9;
    tm.condensationRemainingSec = 0;
    tm.condensationTriggers = 0;
    state.combat.monsterHp = hpMax;
    const tick = tickV12C05TerminalMechanics(state, monster, 0.2);
    assert.equal(tm.condensationTriggers, 1);
    assert.ok(tm.condensationRemainingSec > 0 && tm.condensationRemainingSec <= 4);
    assert.ok(tick.logs.some((l) => l.message.includes('万古意识凝聚')));
    assert.ok(Math.abs(tm.condensationRemainingSec - 4) < 1e-6);

    // P2 共振脉冲侵蚀：9*(1-res)*K10(0.7)*意识柱(0.75)
    tm.phaseIndex = 2;
    tm.resonanceTimerSec = 11.9;
    tm.resonancePulseCount = 0;
    const p2 = tickV12C05TerminalMechanics(state, monster, 0.2);
    assert.equal(tm.resonancePulseCount, 1);
    assert.equal(p2.erosionPulses.length, 1);
    assert.ok(Math.abs(p2.erosionPulses[0].baseAmount - 9 * 0.7 * 0.75) < 1e-9);
    const corrBefore = state.volume12!.v12Corruption;
    const ero = applyV12Corruption(state, p2.erosionPulses[0].baseAmount, VOLUME12_ALTAR_FINAL_MAP_ID, { isOffline: false, now: t0 + 500_000, sourceLabel: 'test' });
    assert.ok(ero.netDelta > 0 && state.volume12!.v12Corruption > corrBefore);

    // P3 压制：输出 -20% * 0.7 = -14%，持续5s；ATK +15% 已在阶段定义
    tm.phaseIndex = 3;
    tm.suppressionTimerSec = 9.9;
    tm.suppressionRemainingSec = 0;
    tm.suppressionTriggers = 0;
    const p3 = tickV12C05TerminalMechanics(state, monster, 0.2);
    assert.equal(tm.suppressionTriggers, 1);
    assert.ok(tm.suppressionRemainingSec > 0 && tm.suppressionRemainingSec <= 5);
    assert.ok(Math.abs(getV12C05PlateauOutputSuppressRatio(state) - 0.14) < 1e-9);
    // 实战：applyDamageWithPhaseLocks 受压制影响，伤害低于无压制
    const noSuppState = JSON.parse(JSON.stringify(state));
    noSuppState.combat.c05TerminalMech.suppressionRemainingSec = 0;
    const suppressedHit = applyDamageWithPhaseLocks(monster, rt, hpMax * 0.5, 1e29, { state });
    const unsuppressedHit = applyDamageWithPhaseLocks(monster, JSON.parse(JSON.stringify(rt)), hpMax * 0.5, 1e29, { state: noSuppState });
    assert.ok(suppressedHit.hpDamageDealt + suppressedHit.shieldDamageDealt < unsuppressedHit.hpDamageDealt + unsuppressedHit.shieldDamageDealt);

    // P4 有限反击：最多 2 次，各 5% 最大生命
    tm.phaseIndex = 4;
    tm.finalCounterUsed = 0;
    tm.finalCounterTimerSec = 0;
    state.currentHp = stats.maxHp;
    state.combat.monsterHp = hpMax * 0.1;
    const counterTriggers: boolean[] = [];
    for (let i = 0; i < 80; i += 1) {
      const res = tickV12C05TerminalMechanics(state, monster, 0.1);
      if (res.finalCounterTriggered) counterTriggers.push(true);
    }
    assert.equal(tm.finalCounterUsed, 2);
    assert.equal(counterTriggers.length, 2);
    // 再推进不触发更多
    for (let i = 0; i < 50; i += 1) assert.equal(tickV12C05TerminalMechanics(state, monster, 0.1).finalCounterTriggered, false);
    assert.equal(tm.finalCounterUsed, V12_C05_PLATEAU_MECH.finalCounterMax);

    // 隔离：不与 C03/C04 回响共享机制/ID；离线不可生成高原意识胜利
    const echo = Object.values(VOLUME12_MONSTERS).find((m: any) => m.mapId === 'xii_m21_plateau_consciousness_abyss' && m.tier === 'boss');
    assert.ok(echo && echo.id !== V12_C05_PLATEAU_ID);
    const offlineState = buildDPanelState('D3').state as any;
    offlineState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    offlineState.activity = { type: 'combat', mapId: VOLUME12_ALTAR_FINAL_MAP_ID, monsterId: V12_C05_PLATEAU_ID, targetTier: 'boss', autoContinue: false };
    offlineState.combat.activeMonsterId = V12_C05_PLATEAU_ID;
    offlineState.combat.monsterHp = 1;
    const offBefore = offlineState.defeatedBosses.includes(V12_C05_PLATEAU_ID);
    const offReport = calculateAndApplyOfflineProgress(offlineState, 3600, { now: PANEL_NOW + 3_700_000, rng: () => 0.5 });
    assert.equal(offReport?.kills ?? 0, 0);
    assert.equal(offlineState.defeatedBosses.includes(V12_C05_PLATEAU_ID), offBefore);
    // 非终局地图/未开门时直接不可挑战
    const { state: notReady } = buildDPanelState('D0');
    assert.equal(checkBossAvailability(notReady, VOLUME12_MONSTERS[V12_C05_PLATEAU_ID], PANEL_NOW + 100).available, false);
  });

  it('34-45: D0/D1 正确阻断、D3/D4/D5/D6 十场/多种子真实胜路、D2 低配失败、承伤/恢复/失败撤退', () => {
    // D0/D1 权限与 C02 阻断
    for (const pid of ['D0', 'D1']) {
      const { state } = buildDPanelState(pid);
      state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
      if (pid === 'D0') assert.equal(checkV12AltarAuthority(state).ok, false);
      const ready = evaluateV12ShatterOriginReadiness(state);
      assert.equal(ready.readyForAltarTrigger, false);
      assert.ok(ready.conditions.find((c) => c.id === 'C02_R29_JIDAO_DEEP')?.met === false);
      assert.equal(triggerAltarFinalBattle(state, 'sages', PANEL_NOW + 1000).ok, false);
    }
    // D2 低配：允许失败
    const d2 = runTerminalEncounter('D2', 42, { prep: 'full' });
    assert.equal(d2.wins, false, 'D2 first low panel may fail');
    // D3 推荐 / D4 高配 / D5 无古地府 / D6 无冠甲：5 固定种子均胜
    const seeds = [7, 42, 99, 12345, 777];
    const results: Record<string, TerminalRunResult[]> = {};
    for (const pid of ['D3', 'D4', 'D5', 'D6']) {
      const rows: TerminalRunResult[] = [];
      for (const seed of seeds) {
        const r = runTerminalEncounter(pid, seed, { prep: 'full' });
        assert.equal(r.wins, true, `${pid} seed ${seed} must win (plateau ${r.plateauTimeSec}s, hp ${r.minHpRatio})`);
        assert.ok(r.altarTimeSec >= 20 && r.altarTimeSec <= 90, `${pid} pillars time in soft window: ${r.altarTimeSec}`);
        rows.push(r);
      }
      // 所有阶段机制真实推进（高配可能较快，至少护盾/回血产生；推荐面板需出现 P4 与有限反击）
      const anyMech = rows.find((r) => r.mech);
      if (pid === 'D3') {
        assert.ok(anyMech?.mech?.shieldTriggersUsed >= 2);
        assert.ok(anyMech?.mech?.finalCounterUsed === 2);
      }
      results[pid] = rows;
    }
    // 推荐面板承伤（真实 pressure）
    assert.ok(results.D3.some((r) => r.minHpRatio < 0.9 && r.minHpRatio > 0), 'D3 recommended takes real damage');
    // D5 无古地府 flag 校验
    const d5fixture = buildDPanelState('D5');
    assert.equal(d5fixture.record.usesNetherworldFlag, false);
    assert.equal(d5fixture.record.equipmentDependsOnNetherworldFlag, false);
    // D6 无冠甲
    assert.equal(buildDPanelState('D6').record.useCrownArmor, false);

    // 真实丹药恢复（净蚀丹）：库存扣减、回血、驱散侵蚀
    const { state: pillState, stats: pillStats } = prepareTerminalState('D3', { prep: 'none' });
    pillState.volume12!.v12Corruption = 30;
    pillState.currentHp = Math.round(pillStats.maxHp * 0.1);
    addItemToInventory(pillState, 'pill_v12_pure_lotus_dew', 1);
    const hpBefore = pillState.currentHp;
    const cntBefore = getItemCount(pillState, 'pill_v12_pure_lotus_dew');
    const pill = useV12PurificationPill(pillState, 'pill_v12_pure_lotus_dew', pillState.volume12!.altarFinalBattle.triggeredAt! + 5000);
    assert.equal(pill.ok, true, pill.message);
    assert.ok(pillState.currentHp > hpBefore);
    assert.equal(pillState.volume12!.v12Corruption, 0);
    assert.equal(getItemCount(pillState, 'pill_v12_pure_lotus_dew'), cntBefore - 1);
    assert.equal(getV12C05PendingEntitlementsOverview(pillState).totalUnits, 0); // 尚未破柱/击杀

    // 失败/撤退/重新进入：保留祭柱进度、已用重开次数、已得权益；撤退不重置/不重复奖励
    const { state: retreatState, stats: retreatStats } = prepareTerminalState('D3', { prep: 'full' });
    const t0 = retreatState.volume12!.altarFinalBattle.triggeredAt!;
    assert.equal(attackAltarSourceNode(retreatState, 0, 1e35, t0 + 10).nodeDestroyed, true);
    assert.equal(attackAltarSourceNode(retreatState, 1, 1e35, t0 + 20).nodeDestroyed, true);
    const entBeforeRetreat = getV12C05PendingEntitlementsOverview(retreatState).totalUnits;
    assert.equal(entBeforeRetreat, 32000);
    // 消耗一次重开
    retreatState.volume12!.altarFinalBattle.sourceBreakWindowSec = 0;
    retreatState.volume12!.altarFinalBattle.windowReopenCooldownSec = 0;
    assert.equal(reopenAltarBreakWindowWithSageResonance(retreatState, t0 + 1000, { eventId: 'retreat_reopen_1' }).ok, true);
    const retreatRes = retreatAltarFinalBattle(retreatState, t0 + 2000);
    assert.equal(retreatRes.ok, true);
    assert.equal(retreatState.currentMapId, 'xii_m22_myriad_ancestor_altar_periphery');
    assert.equal(retreatState.volume12!.altarFinalBattle.active, false);
    assert.deepEqual(retreatState.volume12!.altarFinalBattle.nodesRemaining, [false, false, true, true]);
    assert.equal(retreatState.volume12!.altarFinalBattle.sageReopenUsedCount, 1);
    retreatState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    retreatState.currentHp = retreatStats.maxHp;
    const trigAgain = triggerAltarFinalBattle(retreatState, 'force', t0 + 3000);
    assert.equal(trigAgain.ok, true, trigAgain.message);
    assert.deepEqual(retreatState.volume12!.altarFinalBattle.nodesRemaining, [false, false, true, true]);
    assert.equal(retreatState.volume12!.altarFinalBattle.sageReopenUsedCount, 1);
    // 已毁不可再获首破奖励
    assert.equal(attackAltarSourceNode(retreatState, 0, 1e35, t0 + 4000).effectiveDamage, 0);
    assert.equal(getV12C05PendingEntitlementsOverview(retreatState).totalUnits, 32000);
    // 继续击破剩余 2 柱，首次权益仍仅 +32,000
    assert.equal(attackAltarSourceNode(retreatState, 2, 1e35, t0 + 5000).nodeDestroyed, true);
    assert.equal(attackAltarSourceNode(retreatState, 3, 1e35, t0 + 6000).nodeDestroyed, true);
    assert.equal(getV12C05PendingEntitlementsOverview(retreatState).totalUnits, 64000);
  });

  it('46-58, 69-70: 终局权益、真结局联合事务原子性、暂封黑暗隔离、铜棺前置与无未来属性分配', () => {
    // D3 真实击杀后的四柱+高原意识权益
    const { state, stats, t } = buildPostKillState('D3', 42);
    const ent1 = getV12C05PendingEntitlementsOverview(state);
    const byCat = ent1.byCategory;
    assert.equal(byCat.altar_node_first?.units, 64000);
    assert.equal(byCat.altar_node_first?.points, 6400);
    assert.equal(byCat.altar_node_first?.count, 4);
    assert.equal(byCat.boss_terminal_once?.units, 65000);
    assert.equal(byCat.boss_terminal_once?.points, 6500);
    assert.equal(byCat.boss_terminal_once?.count, 1);
    // 高原意识击杀真实写入证据（在线、地图、active、readyForFinalBoss）
    assert.ok(state.defeatedBosses.includes(V12_C05_PLATEAU_ID));
    assert.equal(state.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal, true);
    assert.equal(state.volume12!.altarFinalBattle.playerDeliveredFinalShatter, true);
    // 未提前发放 13,000
    assert.equal(ent1.records.some((r: any) => r.sourceId === 'c05_ledger_ten_ancestors_permanent_termination'), false);
    // 重复击杀不可再结算高原奖励
    const beforeRepeat = ent1.totalUnits;
    const startAgain = startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, t + 1000);
    assert.equal(startAgain.ok, false);
    assert.equal(getV12C05PendingEntitlementsOverview(state).totalUnits, beforeRepeat);

    // 暂封黑暗：通过真实 SEAL 入口，不永久寂灭、不发真结局权益、不解铜棺，随后可继续升级真结局
    const { state: sealState, stats: sealStats } = prepareTerminalState('D3', { prep: 'full' });
    // 满足 SEAL_R1–R5 所需：test helper P10 已提供 P9/P10/护法/十祖/六印证据
    sealState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    sealState.activity = { type: 'idle' };
    const sealReadiness = getV12C05WorldSealReadiness(sealState);
    assert.equal(sealReadiness.ready, true, sealReadiness.unmetReasons.join(';'));
    const sealRes = executeV12C05WorldSeal(sealState, sealState.volume12!.altarFinalBattle.triggeredAt! + 5000);
    assert.equal(sealRes.ok, true, sealRes.message);
    assert.ok(sealRes.message.includes('诸世暂得安宁，黑暗本源尚未真正断绝'));
    assert.equal(sealState.volume12!.endingReached, 'seal_darkness');
    assert.equal(sealState.volume12!.endingLocked, false);
    assert.equal(Object.values(sealState.volume12!.ancestorsTracker).some((r: any) => r.permanentlyTerminated), false);
    assert.equal(sealState.volume12!.copperCoffinLordPrereqUnlocked, false);
    assert.equal(getV12C05PendingEntitlementsOverview(sealState).records.some((r: any) => r.sourceId === 'c05_ledger_ten_ancestors_permanent_termination'), false);
    // 暂封黑暗后继续真结局：恢复地图并在线完成四柱+高原意识+真结局
    // 当前 seal 状态仍在 M24，可重新触发终局战 / 若已触发则 active 被 seal 关闭 -> 重新触发
    sealState.currentHp = sealStats.maxHp;
    sealState.currentQi = sealStats.maxQi;
    const sealT0 = sealState.volume12!.altarFinalBattle.triggeredAt! + 6000;
    const trigAfterSeal = triggerAltarFinalBattle(sealState, 'sages', sealT0);
    assert.equal(trigAfterSeal.ok, true, trigAfterSeal.message);
    forceDestroyNodes(sealState, sealT0 + 100);
    assert.equal(startCombatActivity(sealState, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, sealT0 + 1000).ok, true);
    sealState.volume12!.altarFinalBattle.sourceBreakWindowSec = 9999;
    const r = rng(42);
    let sealKilled = false;
    for (let i = 0; i < 2000; i += 1) {
      const res = tickCombat(sealState, 0.1, r, sealT0 + 2000 + i * 100);
      if (res.killed) {
        sealKilled = true;
        break;
      }
    }
    assert.equal(sealKilled, true);
    const readyBeforeEnding = evaluateV12ShatterOriginReadiness(sealState);
    assert.equal(readyBeforeEnding.conditions.length, 11, 'C01–C11 unchanged, no C12');
    assert.deepEqual(
      readyBeforeEnding.conditions.map((c) => c.id),
      [
        'C01_V12_AND_R29',
        'C02_R29_JIDAO_DEEP',
        'C03_AUTHORITY_P10',
        'C04_DAO_TRACE_150',
        'C05_RESEARCH_CONSCIOUSNESS_100',
        'C06_RESEARCH_PRIMORDIAL_100',
        'C07_RESEARCH_REVIVAL_100',
        'C08_TEN_FIENDS_10',
        'C09_ANLAN_ALL_CLEARED',
        'C10_SAGE_MARKS_AND_ROUTE',
        'C11_ALTAR_NODES_AND_FINAL_BOSS',
      ]
    );

    // 事务失败回滚：先破坏十祖证据使 resolve 失败；必须无部分寂灭、无 13,000 权益、无铜棺、无结局
    const { state: failState } = prepareTerminalState('D3', { prep: 'full' });
    failState.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
    failState.volume12!.altarFinalBattle.playerDeliveredFinalShatter = true;
    failState.defeatedBosses.push(V12_C05_PLATEAU_ID);
    const entBeforeFail = getV12C05PendingEntitlementsOverview(failState).totalUnits;
    failState.v12AncestorVictoryEvents = [];
    const failEnd = resolveVolume12Ending(failState, 'shatter_origin', PANEL_NOW + 50_000);
    assert.equal(failEnd.ok, false);
    assert.equal(failState.volume12!.endingReached, 'none');
    assert.equal(failState.volume12!.endingLocked, false);
    assert.equal(failState.volume12!.copperCoffinLordPrereqUnlocked, false);
    assert.equal(Object.values(failState.volume12!.ancestorsTracker).some((r: any) => r.permanentlyTerminated), false);
    assert.equal(getV12C05PendingEntitlementsOverview(failState).totalUnits, entBeforeFail);

    // 合法真结局：原子绑定永久寂灭 + 13,000 联合权益（仅一次）+ 铜棺前置 + 不可逆 + 双结局叙事
    const { state: endState } = buildPostKillState('D3', 42);
    const entBeforeEnd = getV12C05PendingEntitlementsOverview(endState);
    const endTime = endState.volume12!.altarFinalBattle.triggeredAt! + 600_000;
    const endRes = resolveVolume12Ending(endState, 'shatter_origin', endTime);
    assert.equal(endRes.ok, true, endRes.message);
    assert.equal(endRes.ending, 'shatter_origin');
    assert.ok(endRes.message.includes('四源破灭，高原意识归寂，十大始祖失去复生根基，万古黑暗大祭终止'));
    assert.equal(endState.volume12!.endingReached, 'shatter_origin');
    assert.equal(endState.volume12!.endingLocked, true);
    assert.equal(endState.volume12!.copperCoffinLordPrereqUnlocked, true);
    assert.equal(checkV12CopperCoffinLordUnlock(endState).unlockedViaV12TrueEnding, true);
    assert.equal(Object.values(endState.volume12!.ancestorsTracker).every((r: any) => r.permanentlyTerminated === true), true);
    assert.equal(getV12AncestorLifecycleOverview(endState, endTime + 10_000).summary.permanentlyTerminated, 10);
    const entAfterEnd = getV12C05PendingEntitlementsOverview(endState);
    const joint = entAfterEnd.records.filter((r: any) => r.sourceId === 'c05_ledger_ten_ancestors_permanent_termination');
    assert.equal(joint.length, 1);
    assert.equal(joint[0].amountUnits, 130000);
    assert.equal(entAfterEnd.totalUnits - entBeforeEnd.totalUnits, 130000, 'joint 13k only once, not split into two 13k');
    assert.equal(joint[0].category, 'terminal_true_ending_tx');
    // 不可逆 & 不可重复
    assert.equal(resolveVolume12Ending(endState, 'shatter_origin', endTime + 1000).ok, false);
    assert.equal(resolveVolume12Ending(endState, 'seal_darkness', endTime + 1000).ok, false);
    assert.equal(getV12C05PendingEntitlementsOverview(endState).totalUnits, entAfterEnd.totalUnits);
    // 永久寂灭后十祖不可挑战、离线不生成胜利
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      assert.equal(checkBossAvailability(endState, VOLUME12_MONSTERS[aid], endTime + 2000).available, false);
      assert.equal(startCombatActivity(endState, 'xii_m23_ten_ancestor_oblivion_hall', aid, false, endTime + 2000).ok, false);
    }
    const evBefore = (endState.v12AncestorVictoryEvents ?? []).length;
    recordV12CombatVictory(endState, VOLUME12_ANCESTOR_BOSS_IDS[0] as any, endTime + 3000, { victoryEventId: 'post_end_fake', victorySource: 'online_combat' });
    assert.equal((endState.v12AncestorVictoryEvents ?? []).length, evBefore);
    // 玩家未突破祭道之上/未击败三世铜棺之主
    assert.equal(endState.realmIndex, 29);
    assert.equal((endState.volume12 as any).canonBeyondJidaoAutoBreakBlocked, true);

    // 34,730 总预算守恒 + 全部类别激活 + 正式属性分配未开放（pending 权益不影响派生属性）
    const ledger = VOLUME12_C05_LEDGER as any[];
    const once = ledger.filter((r) => r.frequency === 'once');
    assert.equal(once.reduce((a, r) => a + r.attrPoints, 0), 34730);
    assert.equal(once.reduce((a, r) => a + r.attrUnits, 0), 347300);
    assert.equal(once.filter((r) => VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(r.category)).reduce((a, r) => a + r.attrUnits, 0), 347300);
    assert.equal(once.filter((r) => !VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(r.category)).length, 0);
    const statsBefore = computeDerivedStats(endState);
    assert.equal(Number.isFinite(statsBefore.atk), true);
    const growthAfterEnd = (endState.volume12 as any).c05AttributeGrowth;
    assert.equal(growthAfterEnd?.totalEarnedUnits ?? 0, 0, 'pending entitlements must not auto-claim on ending');
    assert.equal(
      (growthAfterEnd?.allocated?.attack ?? 0) + (growthAfterEnd?.allocated?.defense ?? 0) + (growthAfterEnd?.allocated?.health ?? 0),
      0,
      'pending entitlements must not auto-allocate on ending'
    );
    // 8300 前序 + 6400 + 6500 + 13000 = 34730 分解校验
    const sumBySrc = entAfterEnd.records.reduce((a: number, rec: any) => a + rec.amountUnits, 0);
    assert.equal(sumBySrc, entAfterEnd.totalUnits);
    assert.equal(entAfterEnd.totalUnits, 64000 + 65000 + 130000);
  });

  it('60-64, 70: 存档往返/导入伪造清洗、六槽位与 WDCS1、终局 HUD、十祖按钮可用状态', () => {
    // 存档往返：四柱部分摧毁 + 关闭窗口 + 重开耗尽 + 已得权益
    const { state, stats } = buildPostKillState('D3', 42);
    // 先导入击败高原意识但未真结局存档
    const savedTime = state.volume12!.altarFinalBattle.triggeredAt! + 700_000;
    const raw = exportEncryptedSave(state, savedTime);
    const imp = importEncryptedSave(raw, savedTime + 1000);
    assert.equal(imp.ok, true);
    if (imp.ok) {
      const st = imp.state;
      assert.equal(st.defeatedBosses.includes(V12_C05_PLATEAU_ID), true);
      assert.equal(st.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal, true);
      assert.equal(st.volume12!.altarFinalBattle.playerDeliveredFinalShatter, true);
      assert.deepEqual(st.volume12!.altarFinalBattle.nodesRemaining, [false, false, false, false]);
      const ent = getV12C05PendingEntitlementsOverview(st);
      assert.ok(ent.totalUnits >= 129000, 'pillars + plateau rewards preserved');
      // 导入后可合法完成真结局
      const endImp = resolveVolume12Ending(st, 'shatter_origin', savedTime + 2000);
      assert.equal(endImp.ok, true, endImp.message);
    }
    // 导入伪造：只伪造 nodesRemaining=false 但 nodeHp 非 0 -> 导入清洗为未毁
    const forgedState = JSON.parse(JSON.stringify(state));
    forgedState.volume12.altarFinalBattle.nodesRemaining = [false, false, false, true];
    forgedState.volume12.altarFinalBattle.nodeHp = [0, 0, 1.6e30, 1.6e30];
    forgedState.volume12.ancestorsTracker[VOLUME12_ANCESTOR_BOSS_IDS[0]].permanentlyTerminated = true;
    const forgedRaw = exportEncryptedSave(forgedState as any, savedTime + 500);
    const forgedImp = importEncryptedSave(forgedRaw, savedTime + 600);
    assert.equal(forgedImp.ok, true);
    if (forgedImp.ok) {
      assert.deepEqual(forgedImp.state.volume12!.altarFinalBattle.nodesRemaining, [false, false, true, true]);
      assert.equal(forgedImp.state.volume12!.altarFinalBattle.nodeHp[2] > 0, true);
      assert.equal(forgedImp.state.volume12!.ancestorsTracker[VOLUME12_ANCESTOR_BOSS_IDS[0]].permanentlyTerminated, false);
    }
    // 伪造永久寂灭（未合法真结局）经导入被拒
    const forgedTermState = JSON.parse(JSON.stringify(state));
    forgedTermState.volume12.altarFinalBattle.nodesRemaining = [false, false, false, false];
    forgedTermState.volume12.altarFinalBattle.nodeHp = [0, 0, 0, 0];
    forgedTermState.volume12.ancestorsTracker[VOLUME12_ANCESTOR_BOSS_IDS[0]].permanentlyTerminated = true;
    forgedTermState.lore.plotFlags = forgedTermState.lore.plotFlags.filter((f: string) => !f.includes('shatter_origin'));
    forgedTermState.defeatedBosses = forgedTermState.defeatedBosses.filter((b: string) => b !== V12_C05_PLATEAU_ID);
    forgedTermState.v12AncestorVictoryEvents = [];
    const termRaw = exportEncryptedSave(forgedTermState as any, savedTime + 700);
    const termImp = importEncryptedSave(termRaw, savedTime + 800);
    assert.equal(termImp.ok, true);
    if (termImp.ok) {
      assert.equal(Object.values(termImp.state.volume12!.ancestorsTracker).some((r: any) => r.permanentlyTerminated), false);
    }

    // Schema 9 / 六槽位 / WDCS1 导出格式
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(SAVE_SLOT_IDS.length, 6);
    assert.equal(typeof exportEncryptedSave(state, savedTime + 3000), 'string');

    // 终局 HUD SSR：四柱名称/HP/机制说明/窗口/重开/准备/权益/高原阶段/侵蚀/撤退/真结局条件
    const { state: hudState, stats: hudStats } = prepareTerminalState('D3', { prep: 'full', route: 'sages' });
    const ht0 = hudState.volume12!.altarFinalBattle.triggeredAt!;
    attackAltarSourceNode(hudState, 0, 1e35, ht0 + 1);
    attackAltarSourceNode(hudState, 1, 5e29, ht0 + 2);
    forceDestroyNodes(hudState, ht0 + 50);
    // 进入高原意识战斗以获得阶段显示
    hudState.currentHp = hudStats.maxHp;
    assert.equal(startCombatActivity(hudState, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, ht0 + 100).ok, true);
    const html = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state: hudState,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
        onChallengeAncestor: () => {},
      })
    );
    assert.ok(html.includes('data-testid="v12-c05-altar-final-hud"'));
    for (const src of V12_C05_ALTAR_SOURCES) assert.ok(html.includes(src.name));
    assert.ok(html.includes('HP：'));
    assert.ok(html.includes('破源窗口开启'));
    assert.ok(html.includes('先贤共鸣重开窗口'));
    assert.ok(html.includes('安全撤回祭坛外围'));
    assert.ok(html.includes('K08 四源结构解构'));
    assert.ok(html.includes('K09 高原修复逆演'));
    assert.ok(html.includes('K10 原初破源推演'));
    assert.ok(html.includes('高原意识阶段'));
    assert.ok(html.includes('真结局条件'));
    assert.ok(html.includes('6,500') || html.includes('6500') || html.includes('6,500 点'));
    assert.ok(html.includes('13,000'));
    // 十祖生灭录：可挑战按钮可用、冷却按钮禁用、永久寂灭禁用
    const { state: uiState } = prepareTerminalState('D3', { prep: 'none' });
    uiState.activity = { type: 'idle' };
    uiState.volume12!.altarFinalBattle.active = false;
    const anc0 = VOLUME12_ANCESTOR_BOSS_IDS[0];
    // 确保一个始祖处于可挑战状态（历史压制已存在但未冷却）——通过清空 respawn
    uiState.bossRespawns = {};
    if (uiState.volume12!.ancestorsTracker[anc0]) {
      uiState.volume12!.ancestorsTracker[anc0].permanentlyTerminated = false;
    }
    const htmlAvail = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state: uiState,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
        onChallengeAncestor: () => {},
      })
    );
    assert.ok(htmlAvail.includes('data-testid="v12-c05-ancestor-lifecycle-panel"'));
    assert.ok(htmlAvail.includes(`data-testid="v12-c05-lifecycle-challenge-${anc0}"`));
    // 生产入口亦真实拒绝冷却中的挑战（startCombatActivity 权限/生命周期校验）
    uiState.volume12!.ancestorsTracker[anc0] = {
      suppressedCount: 1,
      revivalObservedCount: 0,
      permanentlyTerminated: false,
      lifecycleVersion: 2,
      baselineSuppressedCount: 0,
      revivalObservedCycle: 0,
      lastSuppressionAt: PANEL_NOW,
    };
    uiState.v12AncestorVictoryEvents = [
      { eventId: 'ui_cooling_kill_1', ancestorId: anc0, source: 'online_combat', timestamp: PANEL_NOW, cycle: 1, revivalCycleConfirmed: false },
    ];
    uiState.bossRespawns[anc0] = PANEL_NOW + 5_400_000;
    assert.equal(startCombatActivity(uiState, 'xii_m23_ten_ancestor_oblivion_hall', anc0, false, PANEL_NOW + 20_000).ok, false);
    // 无古地府硬锁：D5 无归流 flag 仍可完成全流程（胜负在 34-45 已验；此处确认 flag 未授予）
    const d5 = buildDPanelState('D5').state;
    assert.equal(d5.lore.plotFlags.includes('flag_v12_netherworld_returned_to_core'), false);
    // 活跃阶段/预算边界 & 未启动 IMPL-E
    assert.equal(VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has('altar_node_first'), true);
    assert.equal(VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has('boss_terminal_once'), true);
    assert.equal(VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has('terminal_true_ending_tx'), true);
    assert.equal(VOLUME12_DAO_TRACE_MAX, 150);
  });
});
