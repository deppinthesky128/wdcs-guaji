import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Volume12View } from '../components/Volume12View';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_MONSTERS,
} from './data/volume12WorldData';
import { getV12C05PendingEntitlementsOverview } from './systems/volume12Content05System';
import { VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES } from './systems/volume12Content05State';
import { VOLUME12_C05_LEDGER } from './data/volume12Content05Data';
import {
  checkBossAvailability,
  getEffectiveRespawnSec,
  startCombatActivity,
  tickCombat,
} from './systems/combatSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import {
  checkV12CopperCoffinLordUnlock,
  getDeterministicStateNow,
  reconcileV12AuthorityProgress,
  recordV12CombatVictory,
  resolveVolume12Ending,
  sanitizeV12AncestorRevivalEvents,
  sanitizeV12AncestorVictoryEvents,
  syncVolume12Progress,
  triggerAltarFinalBattle,
  attackAltarSourceNode,
  attemptV12R29InternalBreakthrough,
  executeV12C05WorldSeal,
} from './systems/volume12System';
import {
  V12_ANCESTOR_REVIVAL_INTERVAL_SEC,
  applyV12AncestorPermanentTermination,
  getV12AncestorChallengeEligibility,
  getV12AncestorLifecycleOverview,
  getV12AncestorLifecycleState,
  getV12AncestorRevivalRemaining,
  reconcileV12AncestorRevival,
} from './systems/volume12AncestorLifecycleSystem';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';
import {
  SAVE_SLOT_IDS,
  exportEncryptedSave,
  importEncryptedSave,
  parseSaveJson,
  serializeGameStateToJson,
} from './systems/saveSystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';

const M23 = 'xii_m23_ten_ancestor_oblivion_hall';
const R1_DIR = path.resolve('docs/design/volume12/content05/balance-r1');
const FROZEN_DIR = path.resolve('docs/design/volume12/content05/frozen');
const REAL_KILL_BASE_NOW = Date.UTC(2026, 11, 18, 6, 0, 0);
let _builder: any = null;
async function getPanelBuilder() {
  if (!_builder) {
    const modUrl = new URL('../../tools/xii-content05-impl-b-r1/panel_builder_r1.mjs', import.meta.url).href;
    _builder = await import(modUrl);
  }
  return _builder;
}
function lcg(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
}
async function buildPanel(panelId: string) {
  const b = await getPanelBuilder();
  return b.buildR1PanelState(panelId);
}
async function killAncestorReal(
  state: any,
  stats: any,
  ancestorId: string,
  startNow: number,
  seed = 42
): Promise<{ ok: boolean; killedAt: number; ticks: number; reason?: string }> {
  state.currentMapId = M23;
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
  const start = startCombatActivity(state, M23, ancestorId, false, startNow);
  if (!start.ok) return { ok: false, killedAt: startNow, ticks: 0, reason: start.reason };
  const r = lcg(seed);
  for (let ticks = 0; ticks < 4000; ticks += 1) {
    const now = startNow + (ticks + 1) * 100;
    const res = tickCombat(state, 0.1, r, now);
    if (res.killed) return { ok: true, killedAt: now, ticks: ticks + 1 };
    if (state.activity.type !== 'combat' || state.currentHp <= 0) {
      return { ok: false, killedAt: now, ticks: ticks + 1, reason: 'combat_ended_before_kill' };
    }
  }
  return { ok: false, killedAt: startNow, ticks: 4000, reason: 'tick_limit' };
}

async function buildReadyEndgameState() {
  const { state } = await buildPanel('F1C');
  state.level = 360;
  state.cultivationXp = 1e30;
  addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 300);
  addItemToInventory(state, 'mat_v12_primordial_l2_sample', 600);
  addItemToInventory(state, 'item_v12_netherworld_broken_seal', 10);
  testPrepareV12AuthorityEvidenceUpTo(state, 'P10');
  state.unlockedMaps = Array.from(new Set([...state.unlockedMaps, ...VOLUME12_ALL_MAP_IDS]));
  syncUnlockedMaps(state);
  grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
  grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
  grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
  let guard = 0;
  while (state.volume12!.r29StageId !== 'r29_jidao_deep' && guard < 20) {
    const res = attemptV12R29InternalBreakthrough(state, REAL_KILL_BASE_NOW + 1000);
    if (!res.ok) break;
    guard += 1;
  }
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const d = computeDerivedStats(state);
  state.currentHp = d.maxHp;
  state.currentQi = d.maxQi;
  return state;
}

async function runTrueEndingShatter(state: any) {
  const t0 = REAL_KILL_BASE_NOW + 500_000_000;
  grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
  grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
  grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const trig = triggerAltarFinalBattle(state, 'sages', t0);
  assert.equal(trig.ok, true, trig.message);
  for (const idx of [0, 1, 2, 3] as const) {
    const hit = attackAltarSourceNode(state, idx, 1.0e32);
    assert.equal(hit.ok, true);
    assert.equal(hit.nodeDestroyed, true);
  }
  const d = computeDerivedStats(state);
  state.currentHp = d.maxHp;
  state.currentQi = d.maxQi;
  const start = startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false, t0 + 1000);
  assert.equal(start.ok, true, start.reason);
  let killed = false;
  for (let i = 0; i < 800; i += 1) {
    const res = tickCombat(state, 0.5, () => 0.5, t0 + 2000 + i * 500);
    if (res.killed) {
      killed = true;
      break;
    }
  }
  assert.equal(killed, true, 'plateau consciousness defeated by production tickCombat');
  const endRes = resolveVolume12Ending(state, 'shatter_origin', t0 + 600_000);
  return { endRes, now: t0 + 600_000 };
}

describe('Stage XII-CONTENT-05-IMPL-C 十祖生灭录与终局生命权威', () => {
  it('01-02, 06-11, 20, 34: 初始六态、真实首杀、5400s 独立冷却、到期复生、幂等观察与主线无需等待', async () => {
    const { state, stats } = await buildPanel('E1');
    const ov0 = getV12AncestorLifecycleOverview(state, REAL_KILL_BASE_NOW);
    assert.equal(ov0.ancestors.length, 10);
    assert.equal(ov0.ancestors.every((a: any) => a.state === 'AVAILABLE' && a.challengeEligible), true);
    assert.equal(ov0.summary.available, 10);
    assert.equal(ov0.summary.suppressedHistory, 0);

    const anc = VOLUME12_ANCESTOR_BOSS_IDS[0];
    const kill = await killAncestorReal(state, stats, anc, REAL_KILL_BASE_NOW + 1000, 42);
    assert.equal(kill.ok, true, kill.reason);
    const entryAfter = getV12AncestorLifecycleState(state, anc, kill.killedAt + 100)!;
    assert.equal(entryAfter.state, 'REVIVAL_COUNTDOWN');
    assert.equal(entryAfter.suppressedCount, 1);
    assert.equal(entryAfter.revivalObservedCount, 0);
    assert.equal(entryAfter.challengeEligible, false);
    const deadline = state.bossRespawns[anc];
    assert.equal(deadline - kill.killedAt, 5400 * 1000);
    assert.equal(V12_ANCESTOR_REVIVAL_INTERVAL_SEC, 5400);
    assert.equal(getEffectiveRespawnSec(VOLUME12_MONSTERS[anc] as any), 5400);
    assert.equal(getV12AncestorRevivalRemaining(state, anc, kill.killedAt + 1000).remainingSec, 5399);

    // 冷却期间挑战被拒（07/08）
    const blocked = startCombatActivity(state, M23, anc, false, kill.killedAt + 200_000);
    assert.equal(blocked.ok, false);
    assert.ok((blocked.reason ?? '').includes('复生冷却'));
    const unk = applyV12AncestorPermanentTermination(state, kill.killedAt + 100);
    assert.equal(unk.ok, false);
    assert.equal(state.volume12!.ancestorsTracker[anc]?.permanentlyTerminated, false);

    // 首次权益合法结算（700 点 = 7000 单位）；首杀不会重复发放
    const ent1 = getV12C05PendingEntitlementsOverview(state);
    assert.equal(ent1.records.filter((x: any) => x.sourceId === `c05_ledger_${anc}_first`).length, 1);
    assert.equal(ent1.records.find((x: any) => x.sourceId === `c05_ledger_${anc}_first`)!.amountUnits, 7000);

    // 未到期倍率/刷新不改变状态（幂等）
    const beforeDeadline = getV12AncestorLifecycleOverview(state, deadline - 1000);
    assert.equal(beforeDeadline.ancestors.find((a: any) => a.id === anc)!.state, 'REVIVAL_COUNTDOWN');
    assert.equal(beforeDeadline.ancestors.find((a: any) => a.id === anc)!.revivalObservedCount, 0);

    // 到期合法复生：observed=1, state=RECONSTITUTING, 可挑战；重复调用幂等（10/11）
    const rec1 = reconcileV12AncestorRevival(state, deadline + 1);
    assert.equal(rec1.changed, true);
    assert.deepEqual(rec1.observedIds, [anc]);
    const ovAt = getV12AncestorLifecycleOverview(state, deadline + 1000);
    const e2 = ovAt.ancestors.find((a: any) => a.id === anc)!;
    assert.equal(e2.state, 'RECONSTITUTING');
    assert.equal(e2.revivalObservedCount, 1);
    assert.equal(e2.challengeEligible, true);
    assert.equal((state.volume12!.v12AncestorRevivalEvents ?? []).length, 1);
    const rec2 = reconcileV12AncestorRevival(state, deadline + 5000);
    assert.equal(rec2.changed, false);
    assert.equal(getV12AncestorLifecycleState(state, anc, deadline + 5000)!.revivalObservedCount, 1);
    getV12AncestorLifecycleOverview(state, deadline + 6000);
    assert.equal((state.volume12!.v12AncestorRevivalEvents ?? []).length, 1);

    // 主线无需等待：历史压制证据跨复生周期保留，readiness suppressed 仍为 1
    assert.equal(state.volume12!.ancestorsTracker[anc]?.suppressedCount, 1);
    assert.equal(state.defeatedBosses.includes(anc), true);
    // 第二次真实击败：继续合法
    const stats2 = computeDerivedStats(state);
    const kill2 = await killAncestorReal(state, stats2, anc, deadline + 5000, 42);
    assert.equal(kill2.ok, true, kill2.reason);
    const e3 = getV12AncestorLifecycleState(state, anc, kill2.killedAt + 100)!;
    assert.equal(e3.suppressedCount, 2);
    assert.equal(e3.revivalObservedCount, 1); // 击败本身不增加复生观察
    const ent2 = getV12C05PendingEntitlementsOverview(state);
    assert.equal(ent2.records.filter((x: any) => x.sourceId === `c05_ledger_${anc}_first`).length, 1);
    assert.equal(ent2.records.filter((x: any) => x.sourceId === `c05_ledger_${anc}_repeat`).length, 1);
    assert.equal(ent2.records.find((x: any) => x.sourceId === `c05_ledger_${anc}_repeat`)!.amountUnits, 280);
  });

  it('03-05, 12-19, 21-23, 24-27: 失败/退出不产生压制、十祖/冥衍隔离、离线、时钟回拨、长离线不虚增', async () => {
    // 战斗失败/退出不产生压制：使用非法/低配模拟未击杀
    const { state, stats } = await buildPanel('E1');
    const anc = VOLUME12_ANCESTOR_BOSS_IDS[6]; // 冥衍（含战斗内回溯）
    state.currentMapId = M23;
    state.currentHp = stats.maxHp;
    const start = startCombatActivity(state, M23, anc, false, REAL_KILL_BASE_NOW + 1000);
    assert.equal(start.ok, true);
    const entryInCombat = getV12AncestorLifecycleState(state, anc, REAL_KILL_BASE_NOW + 1500)!;
    assert.equal(entryInCombat.state, 'IN_COMBAT');
    assert.equal(entryInCombat.challengeEligible, false);
    // 中途退出（停止活动）
    let exitTick = 0;
    for (let i = 0; i < 200; i += 1) {
      tickCombat(state, 0.1, () => 0.5, REAL_KILL_BASE_NOW + 2000 + i * 100);
      exitTick = i;
      if (state.activity.type !== 'combat') break;
      if (i === 120) break; // 12s mid-fight exit
    }
    state.activity = { type: 'idle' };
    state.combat.activeMonsterId = null;
    const afterExit = getV12AncestorLifecycleState(state, anc, REAL_KILL_BASE_NOW + 100_000)!;
    assert.equal(afterExit.suppressedCount, 0);
    assert.equal(afterExit.permanentlyTerminated, false);
    assert.equal((state.v12AncestorVictoryEvents ?? []).filter((e: any) => e.ancestorId === anc).length, 0);

    // 冥衍战斗内回溯不写世界跟踪（战斗过程中 suppressedCount 仍 0）
    const ming = state.volume12!.ancestorsTracker[anc];
    assert.ok(!ming || ming.suppressedCount === 0);
    // 真实击杀冥衍：revivesUsed=2 但世界压制只记录 1 次，revivalObservedCount 不增加
    const { state: s2, stats: st2 } = await buildPanel('E1');
    const killMing = await killAncestorReal(s2, st2, anc, REAL_KILL_BASE_NOW + 5000, 7);
    assert.equal(killMing.ok, true, killMing.reason);
    const eMing = getV12AncestorLifecycleState(s2, anc, killMing.killedAt + 50)!;
    assert.equal(eMing.suppressedCount, 1);
    assert.equal(eMing.revivalObservedCount, 0);
    assert.equal(eMing.permanentlyTerminated, false);

    // CONTENT-03/04 隔离：非始祖怪击杀不写始祖跟踪（用普通怪物/核心怪验证）
    const { state: s3, stats: st3 } = await buildPanel('E1');
    s3.currentMapId = 'xii_m22_myriad_ancestor_altar_periphery';
    s3.currentHp = st3.maxHp;
    const protStart = startCombatActivity(s3, 'xii_m22_myriad_ancestor_altar_periphery', 'v12_boss_anlan_altar_protector', false, REAL_KILL_BASE_NOW + 9000);
    assert.equal(protStart.ok, true);
    for (let i = 0; i < 4000; i += 1) {
      const res = tickCombat(s3, 0.1, lcg(42), REAL_KILL_BASE_NOW + 9100 + i * 100);
      if (res.killed) break;
      if (s3.activity.type !== 'combat') break;
    }
    assert.equal(Object.values(s3.volume12!.ancestorsTracker).filter((r: any) => (r?.suppressedCount ?? 0) > 0).length, 0);

    // 时间一致性：明确 now 模拟，墙钟不参与
    const { state: s4, stats: st4 } = await buildPanel('E1');
    const anc4 = VOLUME12_ANCESTOR_BOSS_IDS[1];
    const savedBefore = s4.lastSavedAt;
    const kill4 = await killAncestorReal(s4, st4, anc4, REAL_KILL_BASE_NOW + 20_000, 42);
    assert.equal(kill4.ok, true, kill4.reason);
    const deadline4 = s4.bossRespawns[anc4];
    // 时钟回拨：剩余时间增大、不触发复生
    const back = getV12AncestorLifecycleOverview(s4, deadline4 - 2_000_000);
    assert.equal(back.ancestors.find((a: any) => a.id === anc4)!.state, 'REVIVAL_COUNTDOWN');
    assert.equal(back.ancestors.find((a: any) => a.id === anc4)!.revivalObservedCount, 0);
    assert.equal(s4.lastSavedAt, savedBefore, 'explicit now does not touch lastSavedAt/wall clock');

    // 长时间前跳（10 天）：只产生 1 次复生观察，不按 5400s 除法虚增
    const jump = getV12AncestorLifecycleOverview(s4, deadline4 + 10 * 24 * 3600 * 1000);
    assert.equal(jump.ancestors.find((a: any) => a.id === anc4)!.revivalObservedCount, 1);
    assert.equal((s4.volume12!.v12AncestorRevivalEvents ?? []).filter((e: any) => e.ancestorId === anc4).length, 1);
    getV12AncestorLifecycleOverview(s4, deadline4 + 11 * 24 * 3600 * 1000);
    // 同一复生周期在任何未来查询时刻都只保留 1 条复生事件（幂等）
    assert.equal((s4.volume12!.v12AncestorRevivalEvents ?? []).filter((e: any) => e.ancestorId === anc4).length, 1);

    // 离线路径：E1 面板真实离线击杀一名始祖，权益与事件正确
    const { state: s5, stats: st5 } = await buildPanel('E1');
    const anc5 = VOLUME12_ANCESTOR_BOSS_IDS[2];
    s5.currentMapId = M23;
    s5.currentHp = st5.maxHp;
    assert.equal(startCombatActivity(s5, M23, anc5, false, REAL_KILL_BASE_NOW + 50_000).ok, true);
    const off = calculateAndApplyOfflineProgress(s5, 180, { now: REAL_KILL_BASE_NOW + 51_000, rng: () => 0.5 });
    assert.equal(off?.kills, 1);
    assert.equal(s5.volume12!.ancestorsTracker[anc5]?.suppressedCount, 1);
    assert.equal(s5.volume12!.ancestorsTracker[anc5]?.revivalObservedCount, 0);
    assert.equal((s5.v12AncestorVictoryEvents ?? []).filter((e: any) => e.ancestorId === anc5).length, 1);
    assert.equal(getV12C05PendingEntitlementsOverview(s5).records.filter((x: any) => x.sourceId === `c05_ledger_${anc5}_first`).length, 1);
  });

  it('28-31, 41-45, 48-50: 旧档迁移、伪造拒绝、暂封黑暗隔离、预算/道痕/强化/前序零回归', async () => {
    const { state } = await buildPanel('E1');
    const anc = VOLUME12_ANCESTOR_BOSS_IDS[0];
    state.defeatedBosses.push(anc);
    state.codex.monsters[anc] = 3;
    state.v12AncestorVictoryEvents = [
      { eventId: 'legacy_ev_1', ancestorId: anc, source: 'online_combat', timestamp: 1001 },
      { eventId: 'legacy_ev_2', ancestorId: anc, source: 'online_combat', timestamp: 2002 },
      { eventId: 'legacy_ev_3', ancestorId: anc, source: 'online_combat', timestamp: 3003 },
    ];
    // 旧档：无 lifecycleVersion；旧 revivalObservedCount=3（实际是击败次数统计）
    state.volume12!.ancestorsTracker[anc] = {
      suppressedCount: 3,
      revivalObservedCount: 3,
      permanentlyTerminated: true, // 同时伪造永久寂灭（无真结局 flag）
    } as any;
    reconcileV12AuthorityProgress(state, 4000);
    const rec = state.volume12!.ancestorsTracker[anc]!;
    assert.equal(rec.suppressedCount, 3, 'legacy suppression preserved');
    assert.equal(rec.revivalObservedCount, 0, 'legacy revival count must not be treated as real observations');
    assert.equal(rec.legacyRevivalObservedCount, 3);
    assert.equal(rec.baselineSuppressedCount, 3);
    assert.equal(rec.permanentlyTerminated, false, 'forged permanent termination rejected (no shatter ending)');
    // 不自动补发历史首杀权益
    assert.equal(getV12C05PendingEntitlementsOverview(state).records.filter((x: any) => x.sourceId === `c05_ledger_${anc}_first`).length, 0);

    // 暂封黑暗不永久寂灭：即使 raw 伪造 false->true 也拒绝
    state.volume12!.endingReached = 'seal_darkness';
    state.volume12!.endingHistory = ['seal_darkness'];
    state.volume12!.ancestorsTracker[anc] = {
      suppressedCount: 3,
      revivalObservedCount: 0,
      permanentlyTerminated: true,
    } as any;
    reconcileV12AuthorityProgress(state, 5000);
    assert.equal(state.volume12!.ancestorsTracker[anc]?.permanentlyTerminated, false);

    // 伪造复生事件/周期/错误始祖/NaN/负数/小数 清洗
    const cleanedRev = sanitizeV12AncestorRevivalEvents([
      null,
      { eventId: 'v12_revival_bad', ancestorId: 'v12_boss_ancestor_99_bad', cycle: 1, timestamp: 10, source: 'runtime_reconcile' },
      { eventId: 'v12_revival_x1', ancestorId: anc, cycle: 0, timestamp: 10, source: 'runtime_reconcile' },
      { eventId: 'v12_revival_x2', ancestorId: anc, cycle: 1.5, timestamp: 10, source: 'runtime_reconcile' },
      { eventId: 'v12_revival_x3', ancestorId: anc, cycle: 1, timestamp: NaN, source: 'runtime_reconcile' },
      { eventId: 'v12_revival_x4', ancestorId: anc, cycle: 1, timestamp: Infinity, source: 'runtime_reconcile' },
      { eventId: 'v12_revival_ok', ancestorId: anc, cycle: 1, timestamp: 12345, source: 'runtime_reconcile' },
      { eventId: 'v12_revival_ok', ancestorId: anc, cycle: 1, timestamp: 12345, source: 'runtime_reconcile' },
    ]);
    assert.equal(cleanedRev.length, 1);
    assert.equal(cleanedRev[0].cycle, 1);
    const cleanedVic = sanitizeV12AncestorVictoryEvents([
      { eventId: 'ok1', ancestorId: VOLUME12_ANCESTOR_BOSS_IDS[1], source: 'online_combat', timestamp: 100, cycle: 1 },
      { eventId: 'bad_cycle', ancestorId: VOLUME12_ANCESTOR_BOSS_IDS[1], source: 'online_combat', timestamp: 200, cycle: 0 },
      { eventId: 'bad_ts', ancestorId: VOLUME12_ANCESTOR_BOSS_IDS[1], source: 'online_combat', timestamp: -5 },
    ]);
    assert.equal(cleanedVic.length, 2);
    assert.equal(cleanedVic[0].cycle, 1);
    assert.equal(cleanedVic[1].cycle, undefined);

    // 伪造未来复生截止时间：被最新真实胜利事件 + 5400s 封顶
    const { state: s2, stats: st2 } = await buildPanel('E1');
    const anc2 = VOLUME12_ANCESTOR_BOSS_IDS[3];
    const k = await killAncestorReal(s2, st2, anc2, REAL_KILL_BASE_NOW + 100_000, 42);
    assert.equal(k.ok, true, k.reason);
    const latestEv = (s2.v12AncestorVictoryEvents ?? []).filter((e: any) => e.ancestorId === anc2).slice(-1)[0];
    s2.bossRespawns[anc2] = k.killedAt + 999_000_000;
    reconcileV12AncestorRevival(s2, k.killedAt + 1000);
    assert.equal(s2.bossRespawns[anc2] <= latestEv.timestamp + 5400 * 1000, true, 'forged respawn deadline clamped');
    // 伪造 revivalObservedCount 无事件支撑被清洗
    s2.volume12!.ancestorsTracker[anc2]!.revivalObservedCount = 9;
    s2.volume12!.v12AncestorRevivalEvents = [{ eventId: 'v12_revival_fake_cycle_9', ancestorId: anc2, cycle: 9, timestamp: 1, source: 'runtime_reconcile' }] as any;
    reconcileV12AuthorityProgress(s2, k.killedAt + 2000);
    assert.equal(s2.volume12!.ancestorsTracker[anc2]!.revivalObservedCount, 0);
    assert.equal((s2.volume12!.v12AncestorRevivalEvents ?? []).length, 0);

    // 预算/道痕/强化/L2 守恒（读取冻结账本与 R1 正式配置）
    const ledger = JSON.parse(fs.readFileSync(path.join(FROZEN_DIR, 'attribute-reward-ledger.json'), 'utf8')).records.ledger as any[];
    const once = ledger.filter((r) => r.frequency === 'once');
    assert.equal(ledger.length, 157);
    assert.equal(once.reduce((a, r) => a + r.attrPoints, 0), 34730);
    assert.equal(once.reduce((a, r) => a + r.attrUnits, 0), 347300);
    // IMPL-D: all once categories activated (34,730 points / 347,300 units); no inactive once rows remain
    assert.equal(once.filter((r) => VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(r.category)).reduce((a, r) => a + r.attrPoints, 0), 34730);
    assert.equal(once.filter((r) => !VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(r.category)).reduce((a, r) => a + r.attrPoints, 0), 0);
    assert.equal(VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has('terminal_true_ending_tx'), true);
    assert.equal(VOLUME12_DAO_TRACE_MAX, 150);
    const c05Dao = VOLUME12_DAO_TRACE_REWARD_SOURCES.filter((s: any) => ['xii_m22_myriad_ancestor_altar_periphery', M23, 'xii_m24_primordial_ultimate_altar'].includes(s.mapId));
    assert.equal(c05Dao.reduce((a: number, s: any) => a + s.amount, 0), 34);
    assert.equal(SAVE_SLOT_IDS.length, 6);
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    // R1 正式三围与 11 套机制零回归
    const r1 = JSON.parse(fs.readFileSync(path.join(R1_DIR, '05-final-boss-balance-config.json'), 'utf8')).bosses;
    for (const b of r1) {
      const m = VOLUME12_MONSTERS[b.bossId] as any;
      assert.equal(m.hp, b.r1.hp, `${b.bossId} hp`);
      assert.equal(m.atk, b.r1.atk, `${b.bossId} atk`);
      assert.equal(m.def, b.r1.def, `${b.bossId} def`);
    }
    // 高原意识未提前实施
    // IMPL-D: 高原意识终局数值冻结为 5.2e30（R1 11 位 Boss 不变）
    assert.equal(VOLUME12_MONSTERS['v12_boss_plateau_consciousness'].hp, 5.2e30);
    assert.equal(VOLUME12_C05_LEDGER.length, 157);
  });

  it('33-40, 46-47: 合法真结局原子永久寂灭、真结局后刷新/离线/导入拒绝、铜棺前置与 13000 点联合权益仅一次、UI 生灭录', async () => {
    const state = await buildReadyEndgameState();
    assert.equal(evaluateReady(state), true);
    // 10 祖 legal suppression evidence via helper events + defeatedBosses
    const beforeEnt = getV12C05PendingEntitlementsOverview(state).totalUnits;
    const { endRes } = await runTrueEndingShatter(state);
    assert.equal(endRes.ok, true, endRes.message);
    assert.equal(endRes.ending, 'shatter_origin');
    assert.equal(state.volume12!.endingReached, 'shatter_origin');
    assert.equal(state.volume12!.endingLocked, true);

    const ov = getV12AncestorLifecycleOverview(state, REAL_KILL_BASE_NOW + 700_000_000);
    assert.equal(ov.summary.permanentlyTerminated, 10);
    assert.equal(ov.summary.challengeEligible, 0);
    assert.equal(ov.summary.revivalCountdown, 0);
    assert.equal(ov.ancestors.every((a: any) => a.state === 'PERMANENTLY_TERMINATED' && a.permanentlyTerminated), true);
    assert.equal(ov.ancestors.every((a: any) => a.currentRepeatRewardAvailable === false), true);
    assert.ok(ov.endingMode.banner?.includes('十祖寂灭'));
    // 状态统计无重复计数
    const s = ov.summary;
    assert.equal(
      s.available + s.inCombat + s.revivalCountdown + s.permanentlyTerminated + s.reconstituting + s.suppressedPending,
      10
    );
    // 刷新记录永久失效
    assert.equal(Object.keys(state.bossRespawns ?? {}).filter((id) => VOLUME12_ANCESTOR_BOSS_IDS.includes(id as any)).length, 0);
    // 真结局后在线刷新/挑战拒绝
    const anc0 = VOLUME12_ANCESTOR_BOSS_IDS[0];
    const avail = checkBossAvailability(state, VOLUME12_MONSTERS[anc0] as any, REAL_KILL_BASE_NOW + 800_000_000);
    assert.equal(avail.available, false);
    assert.ok((avail.reason ?? '').includes('永久寂灭'));
    assert.equal(startCombatActivity(state, M23, anc0, false, REAL_KILL_BASE_NOW + 800_000_000).ok, false);
    // 真结局后离线刷新拒绝
    const evCountBefore = (state.v12AncestorVictoryEvents ?? []).length;
    state.activity = { type: 'combat', mapId: M23, monsterId: anc0, targetTier: 'boss', autoContinue: false };
    const offAfter = calculateAndApplyOfflineProgress(state, 3600, { now: REAL_KILL_BASE_NOW + 810_000_000, rng: () => 0.5 });
    assert.equal(offAfter?.kills ?? 0, 0);
    assert.equal((state.v12AncestorVictoryEvents ?? []).length, evCountBefore);
    state.activity = { type: 'idle' };
    // 真结局后 recordV12CombatVictory/重复奖励拒绝
    const supBefore = state.volume12!.ancestorsTracker[anc0]!.suppressedCount;
    recordV12CombatVictory(state, anc0, REAL_KILL_BASE_NOW + 820_000_000, { victoryEventId: 'post_ending_fake', victorySource: 'online_combat' });
    assert.equal(state.volume12!.ancestorsTracker[anc0]!.suppressedCount, supBefore);
    assert.equal((state.v12AncestorVictoryEvents ?? []).some((e: any) => e.eventId === 'post_ending_fake'), false);
    // 不可逆
    assert.equal(resolveVolume12Ending(state, 'seal_darkness', REAL_KILL_BASE_NOW + 830_000_000).ok, false);
    assert.equal(resolveVolume12Ending(state, 'shatter_origin', REAL_KILL_BASE_NOW + 830_000_000).ok, false);
    // 铜棺之主挑战前置保持
    const copper = checkV12CopperCoffinLordUnlock(state);
    assert.equal(copper.unlockedViaV12TrueEnding, true);
    // 导入恢复：真结局永久寂灭保持
    const rawSave = exportEncryptedSave(state, REAL_KILL_BASE_NOW + 840_000_000);
    const imp = importEncryptedSave(rawSave, REAL_KILL_BASE_NOW + 850_000_000);
    assert.equal(imp.ok, true);
    if (imp.ok) {
      assert.equal(imp.state.volume12?.endingReached, 'shatter_origin');
      assert.equal(VOLUME12_ANCESTOR_BOSS_IDS.every((id) => imp.state.volume12?.ancestorsTracker[id]?.permanentlyTerminated === true), true);
      assert.equal(getV12AncestorLifecycleOverview(imp.state, REAL_KILL_BASE_NOW + 860_000_000).summary.permanentlyTerminated, 10);
      // 真结局后导入恢复拒绝刷新
      assert.equal(checkBossAvailability(imp.state, VOLUME12_MONSTERS[anc0] as any, REAL_KILL_BASE_NOW + 870_000_000).available, false);
    }
    // IMPL-D: 真结局与十祖永久寂灭联合事务结算 13,000 点 = 130,000 单位，仅一次、不拆分
    const entAfter = getV12C05PendingEntitlementsOverview(state);
    const jointRows = entAfter.records.filter((r: any) => r.sourceId === 'c05_ledger_ten_ancestors_permanent_termination');
    assert.equal(jointRows.length, 1);
    assert.equal(jointRows[0].amountUnits, 130000);
    // 该夹具经真实四柱首破(64,000) + 高原意识首杀(65,000) + 真结局联合事务(130,000) 合计 259,000 单位
    assert.equal(entAfter.totalUnits - beforeEnt, 259000, 'IMPL-D terminal entitlements: pillars 64,000 + plateau 65,000 + joint 130,000');
    assert.equal(entAfter.records.filter((r: any) => r.amountUnits >= 130000).length, 1, 'joint 13,000-point reward exactly once');
    // UI 十祖生灭录（真结局态）
    const htmlEnd = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onAttemptR29Breakthrough: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
      } as any)
    );
    assert.ok(htmlEnd.includes('data-testid="v12-c05-ancestor-lifecycle-panel"'));
    assert.ok(htmlEnd.includes('十祖生灭录'));
    assert.ok(htmlEnd.includes('十祖寂灭'));
    assert.ok(htmlEnd.includes('永久寂灭'));
    assert.ok(htmlEnd.includes('v12-c05-lifecycle-challenge-'));
    assert.ok(!htmlEnd.includes('下次合法压制可结算'), 'no fake repeat reward after true ending');
  });

  it('32, 34: 永久寂灭事务失败零部分寂灭 + 暂封黑暗不永久寂灭（通过真实封印入口）', async () => {
    const state = await buildReadyEndgameState();
    // 失败事务：先直接把事件账本清空（显式空数组）→ 真结局就绪检查虽由 tracker/击败支撑，但十祖事件证据缺失 → apply 拒绝且回滚
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    const t0 = REAL_KILL_BASE_NOW + 500_000_000;
    grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
    const trig = triggerAltarFinalBattle(state, 'sages', t0);
    assert.equal(trig.ok, true, trig.message);
    for (const idx of [0, 1, 2, 3] as const) assert.equal(attackAltarSourceNode(state, idx, 1.0e32).nodeDestroyed, true);
    const d = computeDerivedStats(state);
    state.currentHp = d.maxHp;
    assert.equal(startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false, t0 + 1000).ok, true);
    for (let i = 0; i < 800; i += 1) {
      if (tickCombat(state, 0.5, () => 0.5, t0 + 2000 + i * 500).killed) break;
    }
    state.v12AncestorVictoryEvents = [];
    const trackerBefore = JSON.stringify(state.volume12!.ancestorsTracker);
    const failRes = resolveVolume12Ending(state, 'shatter_origin', t0 + 600_000);
    assert.equal(failRes.ok, false);
    assert.ok(failRes.message.includes('压制证据') || failRes.message.includes('回滚') || failRes.message.includes('禁止永久寂灭'));
    assert.notEqual(state.volume12!.endingReached, 'shatter_origin');
    assert.equal(state.volume12!.endingLocked, false);
    assert.equal(state.lore.plotFlags.includes('flag_v12_ending_shatter_origin'), false);
    assert.equal(state.lore.plotFlags.includes('flag_v12_copper_coffin_lord_prereq'), false);
    assert.equal(JSON.stringify(state.volume12!.ancestorsTracker), trackerBefore);
    assert.equal(VOLUME12_ANCESTOR_BOSS_IDS.some((id) => state.volume12?.ancestorsTracker[id]?.permanentlyTerminated), false);

    // 暂封黑暗：合法执行诸世镇封，不产生永久寂灭
    const sealState = await buildReadyEndgameState();
    sealState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    const sealRes = executeV12C05WorldSeal(sealState, REAL_KILL_BASE_NOW + 520_000_000);
    assert.equal(sealRes.ok, true, sealRes.message);
    assert.equal(sealRes.ending, 'seal_darkness');
    assert.equal(VOLUME12_ANCESTOR_BOSS_IDS.some((id) => sealState.volume12?.ancestorsTracker[id]?.permanentlyTerminated), false);
    assert.equal(getV12AncestorLifecycleOverview(sealState, REAL_KILL_BASE_NOW + 530_000_000).summary.permanentlyTerminated, 0);
  });

  it('UI 冷却中挑战按钮禁用与状态一致（WP-C11）', async () => {
    const { state, stats } = await buildPanel('E1');
    const anc = VOLUME12_ANCESTOR_BOSS_IDS[0];
    const kill = await killAncestorReal(state, stats, anc, REAL_KILL_BASE_NOW + 300_000, 42);
    assert.equal(kill.ok, true, kill.reason);
    const html = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
      } as any)
    );
    assert.ok(html.includes('data-testid="v12-c05-ancestor-lifecycle-panel"'));
    assert.ok(html.includes(`data-testid="v12-c05-lifecycle-row-${anc}"`));
    assert.ok(html.includes('复生中'), 'countdown state label rendered');
    const match = html.match(new RegExp(`data-testid="v12-c05-lifecycle-challenge-${anc}"[^>]*disabled`));
    assert.ok(match, 'cooldown challenge button must be disabled in SSR');
    assert.ok(html.includes('历史压制 1/10'));
  });

  it('12-18, 41-45: 真实十祖首次与重复轮转（20 次真实击杀、权益与 345 点守恒、首杀不重复、幂等）', async () => {
    const { state, stats } = await buildPanel('E1');
    let now = REAL_KILL_BASE_NOW + 1_000_000;
    const firstUnits: Record<string, number> = {};
    const repeatExpected = [280, 290, 300, 320, 330, 340, 360, 380, 400, 450];
    for (let i = 0; i < VOLUME12_ANCESTOR_BOSS_IDS.length; i += 1) {
      const id = VOLUME12_ANCESTOR_BOSS_IDS[i];
      const s = computeDerivedStats(state);
      const k = await killAncestorReal(state, s, id, now, 42);
      assert.equal(k.ok, true, `${id} first kill: ${k.reason}`);
      now = k.killedAt + 1000;
      const rec = state.volume12!.ancestorsTracker[id]!;
      assert.equal(rec.suppressedCount, 1);
      assert.equal(rec.revivalObservedCount, 0);
      assert.equal(rec.permanentlyTerminated, false);
      const evs = (state.v12AncestorVictoryEvents ?? []).filter((e: any) => e.ancestorId === id);
      assert.equal(evs.length, 1);
      assert.equal(evs[0].cycle, 1);
      const ents = getV12C05PendingEntitlementsOverview(state);
      assert.equal(ents.records.filter((x: any) => x.sourceId === `c05_ledger_${id}_first`).length, 1);
      assert.equal(ents.records.find((x: any) => x.sourceId === `c05_ledger_${id}_first`)!.amountUnits, 7000);
      firstUnits[id] = 7000;
      // 立刻到期协调（真实模拟时间推进 5400s + 1s）
      const deadline = state.bossRespawns[id];
      assert.equal(deadline, k.killedAt + 5400 * 1000, `${id} independent 5400s deadline`);
      const r = reconcileV12AncestorRevival(state, deadline + 1000);
      assert.equal(r.observedIds.includes(id), true, `${id} revival observed`);
      assert.equal(state.volume12!.ancestorsTracker[id]!.revivalObservedCount, 1);
      assert.equal(getV12AncestorLifecycleState(state, id, deadline + 1000)!.state, 'RECONSTITUTING');
      now = deadline + 5000;
    }
    assert.equal(getV12C05PendingEntitlementsOverview(state).totalUnits, 10 * 7000);
    // 第二次完整轮转（重复压制）
    for (let i = 0; i < VOLUME12_ANCESTOR_BOSS_IDS.length; i += 1) {
      const id = VOLUME12_ANCESTOR_BOSS_IDS[i];
      const s = computeDerivedStats(state);
      const k = await killAncestorReal(state, s, id, now, 42);
      assert.equal(k.ok, true, `${id} repeat kill: ${k.reason}`);
      now = k.killedAt + 1000;
      const rec = state.volume12!.ancestorsTracker[id]!;
      assert.equal(rec.suppressedCount, 2);
      assert.equal(rec.revivalObservedCount, 1, 'kill must not increment observed revivals');
      const evs = (state.v12AncestorVictoryEvents ?? []).filter((e: any) => e.ancestorId === id);
      assert.equal(evs.length, 2);
      assert.notEqual(evs[0].eventId, evs[1].eventId);
      assert.equal(evs[1].cycle, 2);
      assert.equal(evs[1].revivalCycleConfirmed, true);
      const ents = getV12C05PendingEntitlementsOverview(state);
      assert.equal(ents.records.filter((x: any) => x.sourceId === `c05_ledger_${id}_first`).length, 1, 'first must not duplicate');
      const rep = ents.records.filter((x: any) => x.sourceId === `c05_ledger_${id}_repeat`);
      assert.equal(rep.length, 1, `${id} repeat once`);
      assert.equal(rep[0].amountUnits, repeatExpected[i]);
      now = k.killedAt + 5000;
    }
    const entsFinal = getV12C05PendingEntitlementsOverview(state);
    const repeatTotalUnits = entsFinal.records.filter((x: any) => String(x.sourceId).endsWith('_repeat')).reduce((a: number, x: any) => a + x.amountUnits, 0);
    assert.equal(repeatTotalUnits, 3450, '345 points = 3450 units per full repeat rotation');
    assert.equal(repeatTotalUnits / 10, 345);
    assert.equal(entsFinal.totalUnits, 70000 + 3450);
    // 首杀/重复各 10 条，且无 13000 点或额外未授权权益
    assert.equal(entsFinal.records.length, 20);
    // 最终历史压制证据保持 2 次 ×10，未永久寂灭
    for (const id of VOLUME12_ANCESTOR_BOSS_IDS) {
      const rec = state.volume12!.ancestorsTracker[id]!;
      assert.equal(rec.suppressedCount, 2);
      assert.equal(rec.revivalObservedCount, 1);
      assert.equal(rec.permanentlyTerminated, false);
    }
  });
});

function evaluateReady(state: any): boolean {
  // 轻量校验：M24/十祖击败/追踪器就绪（不引入额外依赖）
  return Boolean(
    state.volume12?.enteredAt &&
      VOLUME12_ANCESTOR_BOSS_IDS.every((id) => state.defeatedBosses.includes(id)) &&
      VOLUME12_ANCESTOR_BOSS_IDS.every((id) => (state.volume12?.ancestorsTracker[id]?.suppressedCount ?? 0) >= 1)
  );
}
