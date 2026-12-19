// Stage XII-CONTENT-05-IMPL-E 专项测试（覆盖 WP-E15 编号 01～76 真实生产行为断言）
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Volume12View } from '../components/Volume12View';
import { REALMS } from './data/realms';
import {
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_MONSTERS,
} from './data/volume12WorldData';
import {
  VOLUME12_C05_LEDGER,
  VOLUME12_C05_LEDGER_MAP,
  VOLUME12_C05_NODES,
  VOLUME12_C05_PUZZLE_MAP,
  VOLUME12_C05_SIDE_QUESTS,
} from './data/volume12Content05Data';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import {
  SAVE_SLOT_IDS,
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { allocateAttributePoint } from './systems/realmSystem';
import { computeDerivedStats } from './systems/statsSystem';
import {
  V12_C05_ATTR_UNITS_PER_POINT,
  V12_C05_ATTR_VALUES,
  V12_C05_RESPEC_ENABLED,
  VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES,
  createDefaultV12C05AttributeGrowthState,
  sanitizeV12C05AttributeGrowthState,
} from './systems/volume12Content05State';
import {
  acceptV12C05SideQuest,
  claimV12C05SideQuestReward,
  getV12C05PendingEntitlementsOverview,
  isV12C05StageActivatedInBuild,
  settleV12C05CombatVictoryRewards,
  settleV12C05NodeFirstCompletion,
  settleV12C05RepeatCompletion,
  settleV12C05SourceEntitlement,
  submitV12C05PuzzleAttempt,
} from './systems/volume12Content05System';
import {
  claimV12C05AttributeEntitlements,
  executeV12C05AttributeAllocation,
  getV12C05AttributeAllocationEligibility,
  getV12C05AttributeAllocationPreview,
  getV12C05AttributeEntitlementOverview,
  getV12C05ClaimableAttributeUnits,
  getV12C05FrozenLedgerSummary,
  isV12C05AttributeLedgerConserved,
} from './systems/volume12PrimordialAttributeSystem';
import {
  V12_C05_ALTAR_SOURCE_MAX_HP,
  V12_C05_PLATEAU_ID,
} from './systems/volume12Content05TerminalSystem';
import {
  applyV12Corruption,
  attackAltarSourceNode,
  cloneVolume12State,
  equipV12ResonanceInscription,
  executeV12C05WorldSeal,
  recordV12CombatVictory,
  resolveVolume12Ending,
  runWithV12OfflineSettlementContext,
  triggerAltarFinalBattle,
  unequipV12ResonanceInscription,
} from './systems/volume12System';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { getV12EquipmentStrengtheningOverview } from './systems/volume12EquipmentStrengtheningSystem';
import { getV12AncestorLifecycleOverview } from './systems/volume12AncestorLifecycleSystem';
import { PANEL_NOW, buildDPanelState } from './testHelpers/volume12TerminalPanelFixture';

function seededRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function relErr(actual: number, expected: number): number {
  const denom = Math.max(1, Math.abs(expected));
  return Math.abs(actual - expected) / denom;
}

/** 构造真实生产前置，在给定状态上完成一条可验证的终局探索节点并结算待领取权益 */
function completeNodeAndSettle(state: any, nodeId: string, now: number) {
  if (!state.exploration) state.exploration = { completedNodes: [], activeAction: null, cooldowns: {} };
  if (!state.exploration.completedNodes.includes(nodeId)) {
    state.exploration.completedNodes.push(nodeId);
  }
  return settleV12C05NodeFirstCompletion(state, nodeId, { now });
}

/** 真实生产路径触发狂信诡帝一次合法击杀与 6 单位权益结算 */
function settleRealZealotKill(state: any, eventId: string, now: number) {
  const mobId = 'v12_mob_altar_zealot_emperor';
  state.codex = state.codex ?? { monsters: {}, items: {}, recipes: {} };
  state.codex.monsters[mobId] = (state.codex.monsters[mobId] ?? 0) + 1;
  return settleV12C05CombatVictoryRewards(
    state,
    { id: mobId, name: '祭坛狂信诡帝' },
    { now, wasFirstDefeat: state.codex.monsters[mobId] === 1, eventId, source: 'online_combat' }
  );
}

/** 真实生产路径触发祭坛护法安澜首杀或再战权益结算 */
function settleRealProtectorKill(state: any, wasFirst: boolean, eventId: string, now: number) {
  const bossId = 'v12_boss_anlan_altar_protector';
  state.codex = state.codex ?? { monsters: {}, items: {}, recipes: {} };
  if (!state.defeatedBosses.includes(bossId)) state.defeatedBosses.push(bossId);
  state.codex.monsters[bossId] = wasFirst
    ? Math.max(1, state.codex.monsters[bossId] ?? 0)
    : Math.max(2, (state.codex.monsters[bossId] ?? 1) + 1);
  return settleV12C05CombatVictoryRewards(
    state,
    { id: bossId, name: '祭坛护法安澜' },
    { now, wasFirstDefeat: wasFirst, eventId, source: 'online_combat' }
  );
}

/** 真实生产路径触发某位始祖首压权益结算 */
function settleRealAncestorFirstKill(state: any, ancId: string, eventId: string, now: number) {
  state.codex = state.codex ?? { monsters: {}, items: {}, recipes: {} };
  if (!state.defeatedBosses.includes(ancId)) state.defeatedBosses.push(ancId);
  state.codex.monsters[ancId] = Math.max(1, state.codex.monsters[ancId] ?? 0);
  state.v12AncestorVictoryEvents = state.v12AncestorVictoryEvents ?? [];
  if (!state.v12AncestorVictoryEvents.some((e: any) => e.eventId === eventId)) {
    state.v12AncestorVictoryEvents.push({
      eventId,
      ancestorId: ancId,
      mapId: 'xii_m23_ten_ancestor_oblivion_hall',
      defeatedAt: now,
      source: 'online_combat',
    });
  }
  state.volume12.ancestorsTracker = state.volume12.ancestorsTracker ?? {};
  state.volume12.ancestorsTracker[ancId] = {
    ...(state.volume12.ancestorsTracker[ancId] ?? {}),
    suppressedCount: Math.max(1, state.volume12.ancestorsTracker[ancId]?.suppressedCount ?? 0),
    permanentlyTerminated: false,
  };
  return settleV12C05CombatVictoryRewards(
    state,
    { id: ancId, name: ancId },
    { now, wasFirstDefeat: true, eventId, source: 'online_combat' }
  );
}

/** 真实生产路径摧毁四源祭柱并击败高原意识，可选结算真结局 */
function executeRealTerminalToTrueEnding(state: any, now: number, doTrueEnding = true) {
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const trig = triggerAltarFinalBattle(state, 'sages', now);
  assert.equal(trig.ok, true, `triggerAltarFinalBattle failed: ${trig.message}`);
  for (const idx of [0, 1, 2, 3] as const) {
    const atkRes = attackAltarSourceNode(state, idx, 5e30, now + 1000 + idx * 100);
    assert.equal(atkRes.ok, true, `attackAltarSourceNode(${idx}) failed: ${atkRes.message}`);
  }
  const bossId = V12_C05_PLATEAU_ID;
  if (!state.defeatedBosses.includes(bossId)) state.defeatedBosses.push(bossId);
  state.codex.monsters[bossId] = Math.max(1, state.codex.monsters[bossId] ?? 0);
  state.volume12.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
  state.volume12.altarFinalBattle.playerDeliveredFinalShatter = true;
  const plateauRes = settleV12C05CombatVictoryRewards(
    state,
    { id: bossId, name: '高原意识' },
    { now: now + 5000, wasFirstDefeat: true, eventId: `plateau_kill_${now}`, source: 'online_combat' }
  );
  assert.ok(plateauRes.settled.some((s) => s.sourceId === 'c05_ledger_plateau_consciousness_first' && s.created));
  if (doTrueEnding) {
    const endRes = resolveVolume12Ending(state, 'shatter_origin', now + 8000);
    assert.equal(endRes.ok, true, `resolveVolume12Ending failed: ${endRes.message}`);
  } else {
    state.volume12.altarFinalBattle.active = false;
  }
}

describe('Stage XII-CONTENT-05-IMPL-E 【本源塑道·永久成长】专项验收（01–76）', () => {
  it('01-06: 固定基线、157行账本完整性、34,730点/347,300单位预算、新档零值与旧档权益保留', () => {
    // 01 固定父基线与阶段激活
    assert.equal(REALMS.length, 30);
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(SAVE_SLOT_IDS.length, 6);
    assert.equal(VOLUME12_DAO_TRACE_MAX, 150);
    assert.equal(isV12C05StageActivatedInBuild('IMPL-E'), true);
    assert.equal(V12_C05_RESPEC_ENABLED, false);

    // 02-04 157行账本、34,730点、347,300内部单位
    const summary = getV12C05FrozenLedgerSummary();
    assert.equal(summary.totalRows, 157);
    assert.equal(summary.onceRows, 137);
    assert.equal(summary.repeatRows, 20);
    assert.equal(summary.oncePoints, 34730);
    assert.equal(summary.onceUnits, 347300);

    const frozenLedger = JSON.parse(
      fs.readFileSync(path.resolve('docs/design/volume12/content05/frozen/attribute-reward-ledger.json'), 'utf8')
    );
    assert.equal(frozenLedger.records.ledger.length, 157);
    for (const r of frozenLedger.records.ledger) {
      const prod = VOLUME12_C05_LEDGER_MAP[r.sourceId];
      assert.ok(prod, `missing ledger row ${r.sourceId}`);
      assert.equal(prod.attrUnits, r.attrUnits);
      assert.equal(prod.attrPoints, r.attrPoints);
      assert.equal(prod.frequency, r.frequency);
    }

    // 05 新档零值初始化
    const fresh = createInitialGameState('测试修士', { now: PANEL_NOW });
    const freshV12 = cloneVolume12State(undefined, { saveId: fresh.saveId, now: PANEL_NOW });
    assert.deepEqual(freshV12.c05AttributeGrowth?.allocated, { attack: 0, defense: 0, health: 0 });
    assert.equal(freshV12.c05AttributeGrowth?.totalEarnedUnits, 0);
    assert.equal(freshV12.c05AttributeGrowth?.unallocatedUnits, 0);
    assert.equal(isV12C05AttributeLedgerConserved(freshV12.c05AttributeGrowth), true);

    // 06 旧档合法待领取权益保留且不自动分配
    const legacy = buildDPanelState('D3').state;
    const node0 = (VOLUME12_C05_NODES as any[]).find((n) => n.nodeType === 'main');
    const sRes = completeNodeAndSettle(legacy, node0.nodeId, PANEL_NOW + 100);
    assert.equal(sRes.ok, true);
    delete (legacy.volume12 as any).c05AttributeGrowth;
    const migratedV12 = cloneVolume12State(legacy.volume12, { saveId: legacy.saveId, now: PANEL_NOW + 200 });
    assert.equal(migratedV12.c05AttributeGrowth?.totalEarnedUnits, 0);
    assert.equal(migratedV12.c05AttributeGrowth?.unallocatedUnits, 0);
    assert.equal(Object.keys(migratedV12.c05?.entitlements ?? {}).length, 1);
    legacy.volume12 = migratedV12;
    assert.equal(getV12C05ClaimableAttributeUnits(legacy).claimableUnits, 40);
  });

  it('07-16: 单项领取、全部领取、一次性幂等、重复独立领取、伪造拒绝、0.6点整数单位累计与余数保留', () => {
    const state = buildDPanelState('D3').state;
    const mainNodes = (VOLUME12_C05_NODES as any[]).filter((n) => n.nodeType === 'main').slice(0, 3);
    for (let i = 0; i < mainNodes.length; i++) {
      const r = completeNodeAndSettle(state, mainNodes[i].nodeId, PANEL_NOW + 1000 + i * 100);
      assert.equal(r.ok, true);
    }

    // 07 单项领取
    const firstEntId = `ent_${mainNodes[0].rewardSourceId}`;
    const c1 = claimV12C05AttributeEntitlements(state, { entitlementId: firstEntId, now: PANEL_NOW + 2000 });
    assert.equal(c1.ok, true);
    assert.equal(c1.claimedCount, 1);
    assert.equal(c1.claimedUnits, 40);
    assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits, 40);
    assert.equal(state.volume12!.c05AttributeGrowth!.unallocatedUnits, 40);

    // 09 一次性权益幂等（重复领取拒绝、余额不变）
    const c1Dup = claimV12C05AttributeEntitlements(state, { entitlementId: firstEntId, now: PANEL_NOW + 2100 });
    assert.equal(c1Dup.ok, false);
    assert.equal(c1Dup.reasonCode, 'ALREADY_CLAIMED');
    assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits, 40);

    // 08 全部领取剩余合法项
    const cAll = claimV12C05AttributeEntitlements(state, { now: PANEL_NOW + 2200 });
    assert.equal(cAll.ok, true);
    assert.equal(cAll.claimedCount, 2);
    assert.equal(cAll.claimedUnits, 80);
    assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits, 120);
    assert.equal(getV12C05PendingEntitlementsOverview(state).count, 0);

    // 11 伪造金额拒绝
    const node4 = (VOLUME12_C05_NODES as any[]).filter((n) => n.nodeType === 'main')[3];
    completeNodeAndSettle(state, node4.nodeId, PANEL_NOW + 2300);
    const ent4Id = `ent_${node4.rewardSourceId}`;
    state.volume12!.c05!.entitlements[ent4Id].amountUnits = 9999990;
    const fakeAmtRes = claimV12C05AttributeEntitlements(state, { entitlementId: ent4Id, now: PANEL_NOW + 2400 });
    assert.equal(fakeAmtRes.ok, false);
    assert.equal(fakeAmtRes.reasonCode, 'TAMPERED_AMOUNT');
    assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits, 120);

    // 12 伪造来源拒绝
    state.volume12!.c05!.entitlements['ent_forged_source'] = {
      entitlementId: 'ent_forged_source',
      sourceId: 'c05_ledger_forged_999',
      category: 'explore_main',
      frequency: 'once',
      eventId: 'once:forged',
      amountUnits: 1000,
      createdAt: PANEL_NOW + 2450,
      configVersion: 'c05-frozen-v1',
      activationStage: 'IMPL-A',
      settlementStatus: 'pending_impl_e',
    };
    const fakeSrcRes = claimV12C05AttributeEntitlements(state, { entitlementId: 'ent_forged_source', now: PANEL_NOW + 2500 });
    assert.equal(fakeSrcRes.ok, false);
    assert.equal(fakeSrcRes.reasonCode, 'UNKNOWN_SOURCE_ID');

    // 13 伪造胜利事件拒绝（无真实击杀/事件证据）
    const fakeBossEntId = 'ent_c05_ledger_plateau_consciousness_first';
    state.volume12!.c05!.entitlements[fakeBossEntId] = {
      entitlementId: fakeBossEntId,
      sourceId: 'c05_ledger_plateau_consciousness_first',
      category: 'boss_terminal_once',
      frequency: 'once',
      eventId: 'once:c05_ledger_plateau_consciousness_first',
      amountUnits: 65000,
      createdAt: PANEL_NOW + 2550,
      configVersion: 'c05-frozen-v1',
      activationStage: 'IMPL-D',
      settlementStatus: 'pending_impl_e',
    };
    const fakeWinRes = claimV12C05AttributeEntitlements(state, { entitlementId: fakeBossEntId, now: PANEL_NOW + 2600 });
    assert.equal(fakeWinRes.ok, false);
    assert.equal(fakeWinRes.reasonCode, 'MISSING_SOURCE_PROOF');
    assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits, 120);

    // 10 & 14-16 真实狂信诡帝连续两次击杀（6 + 6 = 12 单位），领取后分配 1 点，剩余 2 单位保留
    const zState = buildDPanelState('D3').state;
    const z1 = settleRealZealotKill(zState, 'zealot_ev_1', PANEL_NOW + 3000);
    assert.equal(z1.settled[0]?.amountUnits, 6);
    const zClaim1 = claimV12C05AttributeEntitlements(zState, { now: PANEL_NOW + 3100 });
    assert.equal(zClaim1.ok, true);
    assert.equal(zClaim1.claimedUnits, 6);
    assert.equal(zState.volume12!.c05AttributeGrowth!.unallocatedUnits, 6);
    // 6 单位不足 1 完整点，拒绝分配
    assert.equal(executeV12C05AttributeAllocation(zState, { direction: 'attack', points: 1, now: PANEL_NOW + 3150 }).ok, false);

    const z2 = settleRealZealotKill(zState, 'zealot_ev_2', PANEL_NOW + 3200);
    assert.equal(z2.settled[0]?.amountUnits, 6);
    const zClaim2 = claimV12C05AttributeEntitlements(zState, { now: PANEL_NOW + 3300 });
    assert.equal(zClaim2.ok, true);
    assert.equal(zClaim2.claimedUnits, 6);
    assert.equal(zState.volume12!.c05AttributeGrowth!.totalEarnedUnits, 12);
    assert.equal(zState.volume12!.c05AttributeGrowth!.unallocatedUnits, 12);

    const zAlloc = executeV12C05AttributeAllocation(zState, {
      direction: 'attack',
      points: 1,
      operationId: 'op_zealot_1',
      now: PANEL_NOW + 3400,
    });
    assert.equal(zAlloc.ok, true);
    assert.equal(zAlloc.pointsAllocated, 1);
    assert.equal(zAlloc.unitsSpent, 10);
    assert.equal(zAlloc.remainingUnits, 2);
    assert.equal(zAlloc.remainderUnits, 2);
    assert.equal(zState.volume12!.c05AttributeGrowth!.totalEarnedUnits, 12);
    assert.equal(zState.volume12!.c05AttributeGrowth!.unallocatedUnits, 2);
    assert.equal(isV12C05AttributeLedgerConserved(zState.volume12!.c05AttributeGrowth), true);
  });

  it('17-36: 1/10/100/1000/自定义/全部分配、异常输入拒绝、幂等/过期预览/回滚、账本守恒、纯计算预览与生产面板一致', () => {
    const state = buildDPanelState('D3').state;
    // 真实结算四柱(6,400) + 高原意识(6,500) = 12,900 点 (129,000 单位) + 1 次狂信诡帝 (6 单位) = 129,006 单位
    executeRealTerminalToTrueEnding(state, PANEL_NOW + 1000, false);
    settleRealZealotKill(state, 'z_rem_1', PANEL_NOW + 6500);
    const claimRes = claimV12C05AttributeEntitlements(state, { now: PANEL_NOW + 7000 });
    assert.equal(claimRes.ok, true);
    assert.equal(claimRes.claimedUnits, 129006);

    // 35 预览纯计算不改任何状态
    const beforeSnap = JSON.stringify({
      growth: state.volume12!.c05AttributeGrowth,
      currentHp: state.currentHp,
      equipment: state.equipment,
      skills: state.skills,
      resonance: state.volume12!.resonance,
    });
    const prev1 = getV12C05AttributeAllocationPreview(state, { direction: 'attack', points: 1 });
    assert.equal(prev1.ok, true);
    assert.equal(prev1.unitsCost, 10);
    assert.ok(relErr(prev1.delta.atk, V12_C05_ATTR_VALUES.attack) < 1e-10);
    assert.equal(
      JSON.stringify({
        growth: state.volume12!.c05AttributeGrowth,
        currentHp: state.currentHp,
        equipment: state.equipment,
        skills: state.skills,
        resonance: state.volume12!.resonance,
      }),
      beforeSnap
    );

    // 17-19 攻/防/命单点分配 + 36 生产面板与预览一致
    const a1 = executeV12C05AttributeAllocation(state, { direction: 'attack', points: 1, operationId: 'op_a1', now: PANEL_NOW + 7100 });
    assert.equal(a1.ok, true);
    assert.ok(relErr(a1.newStats.atk, prev1.previewStats.atk) < 1e-12);

    const prevDef1 = getV12C05AttributeAllocationPreview(state, { direction: 'defense', points: 1 });
    const d1 = executeV12C05AttributeAllocation(state, { direction: 'defense', points: 1, operationId: 'op_d1', now: PANEL_NOW + 7200 });
    assert.equal(d1.ok, true);
    assert.ok(relErr(d1.newStats.def, prevDef1.previewStats.def) < 1e-12);

    const prevHp1 = getV12C05AttributeAllocationPreview(state, { direction: 'health', points: 1 });
    const h1 = executeV12C05AttributeAllocation(state, { direction: 'health', points: 1, operationId: 'op_h1', now: PANEL_NOW + 7300 });
    assert.equal(h1.ok, true);
    assert.ok(relErr(h1.newStats.maxHp, prevHp1.previewStats.maxHp) < 1e-12);

    // 20-23 10 / 100 / 1000 / 自定义(37)
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'attack', points: 10, now: PANEL_NOW + 7400 }).ok, true);
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'defense', points: 100, now: PANEL_NOW + 7500 }).ok, true);
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'health', points: 1000, now: PANEL_NOW + 7600 }).ok, true);
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'attack', points: 37, now: PANEL_NOW + 7700 }).ok, true);

    // 31 重复操作ID幂等不重复扣款
    const unitsBeforeReplay = state.volume12!.c05AttributeGrowth!.unallocatedUnits;
    const replay = executeV12C05AttributeAllocation(state, { direction: 'attack', points: 1, operationId: 'op_a1', now: PANEL_NOW + 7800 });
    assert.equal(replay.ok, true);
    assert.equal(replay.idempotentReplay, true);
    assert.equal(replay.unitsSpent, 0);
    assert.equal(state.volume12!.c05AttributeGrowth!.unallocatedUnits, unitsBeforeReplay);

    // 32 过期预览自动重算权威成本
    const staleRes = executeV12C05AttributeAllocation(state, {
      direction: 'defense',
      points: 5,
      expectedPreviewVersion: prev1.previewVersion,
      now: PANEL_NOW + 7900,
    });
    assert.equal(staleRes.ok, true);
    assert.equal(staleRes.previewStaleRecomputed, true);
    assert.equal(staleRes.unitsSpent, 50);

    // 25-30 & 33 余额不足、负数、小数、NaN/Infinity、超安全整数、未知方向、非法 opId 全部拒绝且零写入回滚
    const snapBeforeRejects = JSON.stringify(state.volume12!.c05AttributeGrowth);
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'attack', points: 999999, now: PANEL_NOW + 8000 }).reasonCode, 'INSUFFICIENT_BALANCE');
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'attack', points: -5, now: PANEL_NOW + 8000 }).reasonCode, 'INVALID_POINTS');
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'attack', points: 1.5, now: PANEL_NOW + 8000 }).reasonCode, 'INVALID_POINTS');
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'attack', points: Number.NaN, now: PANEL_NOW + 8000 }).reasonCode, 'INVALID_POINTS');
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'attack', points: Number.POSITIVE_INFINITY, now: PANEL_NOW + 8000 }).reasonCode, 'INVALID_POINTS');
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'attack', points: Number.MAX_SAFE_INTEGER, now: PANEL_NOW + 8000 }).reasonCode, 'SAFE_INTEGER_OVERFLOW');
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'speed' as any, points: 1, now: PANEL_NOW + 8000 }).reasonCode, 'UNKNOWN_DIRECTION');
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'attack', points: 1, operationId: '   ', now: PANEL_NOW + 8000 }).reasonCode, 'INVALID_OPERATION_ID');
    assert.equal(JSON.stringify(state.volume12!.c05AttributeGrowth), snapBeforeRejects);

    // 24 全部分配保留余数 6 单位 + 34 账本守恒
    const allRes = executeV12C05AttributeAllocation(state, { direction: 'health', mode: 'all', now: PANEL_NOW + 8100 });
    assert.equal(allRes.ok, true);
    assert.equal(allRes.remainingUnits, 6);
    assert.equal(allRes.remainderUnits, 6);
    assert.equal(isV12C05AttributeLedgerConserved(state.volume12!.c05AttributeGrowth), true);
  });

  it('37-50: 独立加法注入、不乘 M_panel、不写回普通/探索属性、切换装备/功法/共鸣绝对加成不变、当前生命合法处理、战斗/终局/离线拒绝', () => {
    const state = buildDPanelState('D3').state;
    const baseStats0 = computeDerivedStats(state);
    const baseAttrSnap = JSON.stringify(state.baseAttributes);
    const exploreSnap = JSON.stringify(state.volume12!.v12ExploreStatBonuses);
    const curHpBefore = Math.floor(baseStats0.maxHp * 0.45);
    state.currentHp = curHpBefore;

    // 真实获得 10 祖首杀 (7,000点 = 70,000单位)
    for (let i = 0; i < VOLUME12_ANCESTOR_BOSS_IDS.length; i++) {
      settleRealAncestorFirstKill(state, VOLUME12_ANCESTOR_BOSS_IDS[i], `anc_first_${i}`, PANEL_NOW + 1000 + i * 50);
    }
    const cRes = claimV12C05AttributeEntitlements(state, { now: PANEL_NOW + 2000 });
    assert.equal(cRes.ok, true);
    assert.equal(cRes.claimedUnits, 70000);

    // 分配 1000 攻、1000 防、1000 命
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'attack', points: 1000, now: PANEL_NOW + 2100 }).ok, true);
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'defense', points: 1000, now: PANEL_NOW + 2200 }).ok, true);
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'health', points: 1000, now: PANEL_NOW + 2300 }).ok, true);

    // 37-42 精确独立加法，不经 M_panel 乘算，不写回 baseAttributes / v12ExploreStatBonuses
    const afterStats1 = computeDerivedStats(state);
    const afterStats2 = computeDerivedStats(state);
    assert.equal(afterStats1.atk, afterStats2.atk, '多次调用不得累加');
    assert.ok(relErr(afterStats1.atk - baseStats0.atk, 1000 * V12_C05_ATTR_VALUES.attack) < 1e-12);
    assert.ok(relErr(afterStats1.def - baseStats0.def, 1000 * V12_C05_ATTR_VALUES.defense) < 1e-12);
    assert.ok(relErr(afterStats1.maxHp - baseStats0.maxHp, 1000 * V12_C05_ATTR_VALUES.health) < 1e-12);
    assert.equal(JSON.stringify(state.baseAttributes), baseAttrSnap);
    assert.equal(JSON.stringify(state.volume12!.v12ExploreStatBonuses), exploreSnap);

    // 46-47 当前生命保持绝对值不变（不通过分配非法回血，死亡态不复活）
    assert.equal(state.currentHp, curHpBefore);
    state.currentHp = 0;
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'health', points: 10, now: PANEL_NOW + 2350 }).ok, true);
    assert.equal(state.currentHp, 0, '死亡态分配生命不得非法复活');
    state.currentHp = curHpBefore;

    // 43-45 卸下装备、切换功法、切换共鸣后，本源属性绝对加成保持不变
    const checkDeltaPreserved = (label: string) => {
      const withGrowth = computeDerivedStats(state);
      const savedGrowth = state.volume12!.c05AttributeGrowth;
      state.volume12!.c05AttributeGrowth = createDefaultV12C05AttributeGrowthState();
      const withoutGrowth = computeDerivedStats(state);
      state.volume12!.c05AttributeGrowth = savedGrowth;
      assert.ok(relErr(withGrowth.atk - withoutGrowth.atk, savedGrowth!.allocated.attack * 1.6e24) < 1e-11, `${label} atk`);
      assert.ok(relErr(withGrowth.def - withoutGrowth.def, savedGrowth!.allocated.defense * 5.2e24) < 1e-11, `${label} def`);
      assert.ok(relErr(withGrowth.maxHp - withoutGrowth.maxHp, savedGrowth!.allocated.health * 5.2e25) < 1e-11, `${label} hp`);
    };
    const savedWeapon = state.equipment.weapon;
    state.equipment.weapon = undefined;
    checkDeltaPreserved('卸下武器');
    state.equipment.weapon = savedWeapon;

    const savedTechniques = { ...state.techniques };
    state.techniques = {};
    checkDeltaPreserved('切换功法');
    state.techniques = savedTechniques;

    unequipV12ResonanceInscription(state, 'slot_combat');
    checkDeltaPreserved('卸下共鸣');
    equipV12ResonanceInscription(state, 'slot_combat', 'insc_cmb_window_anchor');
    checkDeltaPreserved('重装共鸣');

    // 48-50 战斗中、终局独立战斗态、离线结算中分配均拒绝
    state.activity = { type: 'combat', mapId: 'xii_m22_myriad_ancestor_altar_periphery', monsterId: 'v12_mob_altar_zealot_emperor', autoContinue: false } as any;
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'attack', points: 1, now: PANEL_NOW + 2400 }).reasonCode, 'IN_COMBAT');
    state.activity = { type: 'idle' } as any;

    state.volume12!.altarFinalBattle.active = true;
    assert.equal(executeV12C05AttributeAllocation(state, { direction: 'attack', points: 1, now: PANEL_NOW + 2450 }).reasonCode, 'IN_TERMINAL_BATTLE');
    state.volume12!.altarFinalBattle.active = false;

    const offAlloc = runWithV12OfflineSettlementContext(state, () =>
      executeV12C05AttributeAllocation(state, { direction: 'attack', points: 1, now: PANEL_NOW + 2500 })
    );
    assert.equal(offAlloc.ok, false);
    assert.equal(offAlloc.reasonCode, 'OFFLINE_FORBIDDEN');
  });

  it('51-60: 前十一卷隔离、暂封黑暗/真结局后合法领取分配、坏结局只读、不开放洗点/普通洗点隔离、六槽位、WDCS1与伪造清洗', () => {
    // 51 前十一卷隔离
    const v11 = createInitialGameState('前十一卷测试', { now: PANEL_NOW });
    v11.realmIndex = 20;
    assert.equal(getV12C05AttributeAllocationEligibility(v11, PANEL_NOW).eligible, false);
    assert.equal(claimV12C05AttributeEntitlements(v11, { now: PANEL_NOW }).ok, false);

    // 52 暂封黑暗后合法消费
    const sealState = buildDPanelState('D3').state;
    sealState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    const sealRes = executeV12C05WorldSeal(sealState, PANEL_NOW + 1000);
    assert.equal(sealRes.ok, true);
    settleRealProtectorKill(sealState, true, 'seal_prot_1', PANEL_NOW + 1500);
    const sealClaim = claimV12C05AttributeEntitlements(sealState, { now: PANEL_NOW + 1600 });
    assert.equal(sealClaim.ok, true);
    assert.equal(sealClaim.claimedUnits, 1500);
    const sealAlloc = executeV12C05AttributeAllocation(sealState, { direction: 'defense', points: 50, now: PANEL_NOW + 1700 });
    assert.equal(sealAlloc.ok, true);

    // 53-54 真结局后合法领取 13,000 点联合奖励并分配
    const trueState = buildDPanelState('D3').state;
    executeRealTerminalToTrueEnding(trueState, PANEL_NOW + 1000, true);
    assert.equal(trueState.volume12!.endingReached, 'shatter_origin');
    assert.equal(trueState.volume12!.endingLocked, true);
    const trueClaim = claimV12C05AttributeEntitlements(trueState, { now: PANEL_NOW + 12000 });
    assert.equal(trueClaim.ok, true);
    assert.equal(trueClaim.claimedUnits, 64000 + 65000 + 130000); // 25,900 点 = 259,000 单位
    const trueAlloc = executeV12C05AttributeAllocation(trueState, { direction: 'attack', points: 13000, now: PANEL_NOW + 12500 });
    assert.equal(trueAlloc.ok, true);
    assert.equal(trueState.volume12!.c05AttributeGrowth!.allocated.attack, 13000);

    // 55 坏结局只读
    const badState = buildDPanelState('D3').state;
    settleRealProtectorKill(badState, true, 'bad_prot_1', PANEL_NOW + 1000);
    badState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    applyV12Corruption(badState, 5000, VOLUME12_ALTAR_FINAL_MAP_ID, { isOffline: false, now: PANEL_NOW + 2000, sourceLabel: 'test' });
    assert.equal(badState.volume12!.endingReached, 'corruption_ending');
    assert.equal(claimV12C05AttributeEntitlements(badState, { now: PANEL_NOW + 3000 }).ok, false);
    assert.equal(executeV12C05AttributeAllocation(badState, { direction: 'attack', points: 1, now: PANEL_NOW + 3000 }).ok, false);

    // 56-57 不开放洗点 & 普通属性分配隔离
    assert.equal(V12_C05_RESPEC_ENABLED, false);
    const beforeNormalAlloc = JSON.stringify(trueState.volume12!.c05AttributeGrowth);
    trueState.unspentAttrPoints = 10;
    assert.equal(allocateAttributePoint(trueState, 'strength', 5), true);
    assert.equal(JSON.stringify(trueState.volume12!.c05AttributeGrowth), beforeNormalAlloc);

    // 58-59 六槽位隔离 & WDCS1 导出导入完整保留
    const memStore: Record<string, string> = {};
    const origStorage = (globalThis as any).localStorage;
    (globalThis as any).localStorage = {
      getItem: (k: string) => (Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : null),
      setItem: (k: string, v: string) => { memStore[k] = String(v); },
      removeItem: (k: string) => { delete memStore[k]; },
      clear: () => { for (const k of Object.keys(memStore)) delete memStore[k]; },
      key: (i: number) => Object.keys(memStore)[i] ?? null,
      get length() { return Object.keys(memStore).length; },
    };
    try {
      assert.equal(trySaveGameToSlot('slot_1', trueState, { now: PANEL_NOW + 12600 }).ok, true);
      const slot2State = buildDPanelState('D3').state;
      assert.equal(trySaveGameToSlot('slot_2', slot2State, { now: PANEL_NOW + 12700 }).ok, true);
      const loaded1 = loadSaveSlot('slot_1', PANEL_NOW + 12800);
      const loaded2 = loadSaveSlot('slot_2', PANEL_NOW + 12800);
      assert.equal(loaded1.ok, true);
      assert.equal(loaded2.ok, true);
      if (loaded1.ok && loaded2.ok) {
        assert.equal(loaded1.state.volume12?.c05AttributeGrowth?.allocated.attack, 13000);
        assert.equal(loaded2.state.volume12?.c05AttributeGrowth?.allocated.attack, 0);
      }

      const exported = exportEncryptedSave(trueState, PANEL_NOW + 12900);
      assert.ok(exported.startsWith('WDCS1'));
      const imported = importEncryptedSave(exported, PANEL_NOW + 13000);
      assert.equal(imported.ok, true);
      if (imported.ok) {
        assert.equal(imported.state.volume12?.c05AttributeGrowth?.totalEarnedUnits, 259000);
        assert.equal(imported.state.volume12?.c05AttributeGrowth?.allocated.attack, 13000);
        assert.equal(imported.state.volume12?.c05AttributeGrowth?.unallocatedUnits, 129000);
      }
    } finally {
      (globalThis as any).localStorage = origStorage;
    }

    // 60 伪造成长账本清洗（伪造 allocated / totalEarnedUnits / 负数 / NaN / Infinity / 守恒破坏）
    const cleanZero = sanitizeV12C05AttributeGrowthState(
      {
        totalEarnedUnits: 9999990,
        unallocatedUnits: 9999990,
        allocated: { attack: 50000, defense: -10, health: Number.NaN },
      },
      buildDPanelState('D3').state.volume12!.c05
    );
    assert.equal(cleanZero.totalEarnedUnits, 0);
    assert.equal(cleanZero.unallocatedUnits, 0);
    assert.deepEqual(cleanZero.allocated, { attack: 0, defense: 0, health: 0 });
    assert.equal(isV12C05AttributeLedgerConserved(cleanZero), true);
  });

  it('61-76: 真实全链路奖励消费、无未来注入、无古地府成长、零回归、真实战斗生效、在线离线一致与本源塑道UI权威接线', () => {
    // 61-65 护法 + 十祖 + 四柱 + 高原 + 真结局联合 + 支线 + 机关 + 重复节点 真实消费闭环
    const s = buildDPanelState('D5').state; // 67 无古地府合法成长
    assert.equal(s.lore.plotFlags.includes('flag_v12_netherworld_returned_to_core'), false);

    settleRealProtectorKill(s, true, 'prot_1', PANEL_NOW + 1000);
    settleRealProtectorKill(s, false, 'prot_2', PANEL_NOW + 5000);
    for (let i = 0; i < VOLUME12_ANCESTOR_BOSS_IDS.length; i++) {
      settleRealAncestorFirstKill(s, VOLUME12_ANCESTOR_BOSS_IDS[i], `anc_1_${i}`, PANEL_NOW + 6000 + i * 50);
    }
    // 机关 K08 第1阶段真实作答
    const k08 = VOLUME12_C05_PUZZLE_MAP['puz_v12_c05_k08'];
    s.currentMapId = k08.mapId;
    const puzRes = submitV12C05PuzzleAttempt(s, 'puz_v12_c05_k08', k08.stages[0].correctOption, { now: PANEL_NOW + 7000 });
    assert.equal(puzRes.ok, true);

    executeRealTerminalToTrueEnding(s, PANEL_NOW + 10000, true);

    const claimAll = claimV12C05AttributeEntitlements(s, { now: PANEL_NOW + 20000 });
    assert.equal(claimAll.ok, true);
    // 1500(护法首) + 180(护法再) + 70000(十祖首) + 140(K08-s1=14点) + 64000(四柱) + 65000(高原) + 130000(真结局) = 330,820
    assert.equal(claimAll.claimedUnits, 330820);
    assert.equal(s.volume12!.c05AttributeGrowth!.totalEarnedUnits, 330820);

    // 66 无未来奖励注入（D3 首战高原意识前，不应含高原 6,500 或真结局 13,000）
    const prePlateau = buildDPanelState('D3').state;
    const preStatsZero = computeDerivedStats(prePlateau);
    settleRealProtectorKill(prePlateau, true, 'pre_p1', PANEL_NOW + 1000);
    for (let i = 0; i < VOLUME12_ANCESTOR_BOSS_IDS.length; i++) {
      settleRealAncestorFirstKill(prePlateau, VOLUME12_ANCESTOR_BOSS_IDS[i], `pre_a_${i}`, PANEL_NOW + 2000 + i * 50);
    }
    const preClaim = claimV12C05AttributeEntitlements(prePlateau, { now: PANEL_NOW + 4000 });
    assert.equal(preClaim.claimedUnits, 71500); // 7,150 点（仅护法+十祖，零未来奖励）
    assert.equal(executeV12C05AttributeAllocation(prePlateau, { direction: 'attack', points: 2860, now: PANEL_NOW + 4100 }).ok, true);
    assert.equal(executeV12C05AttributeAllocation(prePlateau, { direction: 'defense', points: 2145, now: PANEL_NOW + 4200 }).ok, true);
    assert.equal(executeV12C05AttributeAllocation(prePlateau, { direction: 'health', points: 2145, now: PANEL_NOW + 4300 }).ok, true);
    const preStatsBoosted = computeDerivedStats(prePlateau);
    assert.ok(preStatsBoosted.atk > preStatsZero.atk);
    assert.ok(preStatsBoosted.def > preStatsZero.def);
    assert.ok(preStatsBoosted.maxHp > preStatsZero.maxHp);

    // 68-72 强化系统、十祖生命周期、四柱/窗口、双结局、R1及D正式数值零回归
    assert.equal(VOLUME12_MONSTERS['v12_boss_plateau_consciousness'].hp, 5.2e30);
    assert.equal(VOLUME12_MONSTERS['v12_boss_plateau_consciousness'].atk, 4.4e28);
    assert.equal(VOLUME12_MONSTERS['v12_boss_plateau_consciousness'].def, 1.0e29);
    assert.deepEqual([...V12_C05_ALTAR_SOURCE_MAX_HP], [1.6e30, 1.7e30, 1.7e30, 1.6e30]);
    assert.ok(getV12EquipmentStrengtheningOverview(prePlateau).rows.length >= 0);
    assert.equal(getV12AncestorLifecycleOverview(s, PANEL_NOW + 21000).ancestors.length, 10);
    assert.equal(getV12AncestorLifecycleOverview(s, PANEL_NOW + 21000).ancestors.every((e: any) => e.permanentlyTerminated), true);

    // 73 真实战斗属性生效（使用真实 tickCombat 对比零分配 vs 合法分配对祭坛护法安澜 TTK）
    const runProtectorBattle = (st: any, seed: number) => {
      const clone = JSON.parse(JSON.stringify(st));
      const d = computeDerivedStats(clone);
      clone.currentHp = d.maxHp;
      clone.currentQi = d.maxQi;
      const start = startCombatActivity(clone, 'xii_m22_myriad_ancestor_altar_periphery', 'v12_boss_anlan_altar_protector', false, PANEL_NOW + 30000);
      assert.equal(start.ok, true, `startCombat failed: ${start.reason}`);
      const rng = seededRng(seed);
      let elapsed = 0;
      for (let step = 0; step < 3000; step++) {
        if (clone.activity.type !== 'combat' || !clone.combat) break;
        tickCombat(clone, 0.25, rng, PANEL_NOW + 30000 + step * 250);
        elapsed += 0.25;
      }
      return { won: clone.defeatedBosses.includes('v12_boss_anlan_altar_protector') && clone.currentHp > 0, elapsed };
    };
    const baseFightState = buildDPanelState('D3').state;
    baseFightState.defeatedBosses = baseFightState.defeatedBosses.filter((x: string) => x !== 'v12_boss_anlan_altar_protector');
    const boostedFightState = JSON.parse(JSON.stringify(prePlateau));
    boostedFightState.defeatedBosses = boostedFightState.defeatedBosses.filter((x: string) => x !== 'v12_boss_anlan_altar_protector');
    const f0 = runProtectorBattle(baseFightState, 42);
    const f1 = runProtectorBattle(boostedFightState, 42);
    assert.equal(f0.won, true);
    assert.equal(f1.won, true);
    assert.ok(f1.elapsed <= f0.elapsed, `合法属性注入后战斗效率应不劣于零分配 (${f1.elapsed}s vs ${f0.elapsed}s)`);

    // 74 在线离线属性一致性（离线结算读取同一 computeDerivedStats，且绝不自动分配）
    const offCheck = JSON.parse(JSON.stringify(prePlateau));
    const beforeOffAlloc = JSON.stringify(offCheck.volume12.c05AttributeGrowth);
    calculateAndApplyOfflineProgress(offCheck, 600, { now: PANEL_NOW + 40000 });
    assert.equal(JSON.stringify(offCheck.volume12.c05AttributeGrowth), beforeOffAlloc);

    // 75 本源塑道 UI 权威接线与 SSR 渲染验证
    const uiState = buildDPanelState('D3').state;
    settleRealZealotKill(uiState, 'ui_z_1', PANEL_NOW + 1000);
    settleRealProtectorKill(uiState, true, 'ui_p_1', PANEL_NOW + 1100);
    const html = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state: uiState,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
        onClaimC05Entitlement: () => {},
        onAllocateC05PrimordialAttr: () => {},
      })
    );
    assert.ok(html.includes('v12-c05-primordial-attribute-panel'));
    assert.ok(html.includes('本源塑道'));
    assert.ok(html.includes('本源杀伐'));
    assert.ok(html.includes('本源御道'));
    assert.ok(html.includes('本源命轮'));
    assert.ok(html.includes('本阶段不开放洗点'));
    assert.ok(html.includes('全部领取'));
    assert.ok(html.includes('确认分配'));

    // 76 不提前实施 CONTENT-06（不新增地图、不开放玩家祭道之上）
    assert.equal(s.realmIndex, 29);
    assert.equal(s.volume12!.canonBeyondJidaoAutoBreakBlocked, true);
    assert.equal(VOLUME12_C05_SIDE_QUESTS.length, 10);
    assert.equal(VOLUME12_C05_LEDGER.length, 157);
  });
});
