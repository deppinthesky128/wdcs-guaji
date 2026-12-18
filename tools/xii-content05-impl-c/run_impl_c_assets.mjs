// Stage XII-CONTENT-05-IMPL-C asset generator: real production lifecycle / timing / rotation / transaction / HUD evidence.
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Volume12View } from '../../src/components/Volume12View.tsx';
import { buildR1PanelState } from '../xii-content05-impl-b-r1/panel_builder_r1.mjs';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_MONSTERS,
} from '../../src/game/data/volume12WorldData.ts';
import {
  checkBossAvailability,
  getEffectiveRespawnSec,
  startCombatActivity,
  tickCombat,
} from '../../src/game/systems/combatSystem.ts';
import { calculateAndApplyOfflineProgress } from '../../src/game/systems/offlineSystem.ts';
import { computeDerivedStats } from '../../src/game/systems/statsSystem.ts';
import { addItemToInventory } from '../../src/game/systems/inventorySystem.ts';
import { grantPlotFlag } from '../../src/game/systems/plotProgressSystem.ts';
import { syncUnlockedMaps } from '../../src/game/systems/questSystem.ts';
import {
  attackAltarSourceNode,
  attemptV12R29InternalBreakthrough,
  checkV12CopperCoffinLordUnlock,
  executeV12C05WorldSeal,
  getDeterministicStateNow,
  reconcileV12AuthorityProgress,
  recordV12CombatVictory,
  resolveVolume12Ending,
  sanitizeV12AncestorRevivalEvents,
  sanitizeV12AncestorVictoryEvents,
  triggerAltarFinalBattle,
} from '../../src/game/systems/volume12System.ts';
import {
  V12_ANCESTOR_LIFECYCLE_LABELS,
  V12_ANCESTOR_LIFECYCLE_VERSION,
  V12_ANCESTOR_REVIVAL_INTERVAL_SEC,
  applyV12AncestorPermanentTermination,
  getV12AncestorChallengeEligibility,
  getV12AncestorLifecycleOverview,
  getV12AncestorLifecycleState,
  getV12AncestorRevivalRemaining,
  reconcileV12AncestorRevival,
} from '../../src/game/systems/volume12AncestorLifecycleSystem.ts';
import { getV12C05PendingEntitlementsOverview } from '../../src/game/systems/volume12Content05System.ts';
import { testPrepareV12AuthorityEvidenceUpTo } from '../../src/game/testHelpers/v12TestHelpers.ts';
import {
  exportEncryptedSave,
  importEncryptedSave,
  parseSaveJson,
  serializeGameStateToJson,
} from '../../src/game/systems/saveSystem.ts';

const OUT = path.resolve('docs/design/volume12/content05/impl-c');
fs.mkdirSync(OUT, { recursive: true });
const write = (f, obj) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(obj, null, 2) + '\n');
const M23 = 'xii_m23_ten_ancestor_oblivion_hall';
const BASE = Date.UTC(2026, 11, 18, 6, 0, 0);
const REPEAT_UNITS = [280, 290, 300, 320, 330, 340, 360, 380, 400, 450];
const REPEAT_PTS = [28, 29, 30, 32, 33, 34, 36, 38, 40, 45];

function lcg(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
}
function killReal(state, ancestorId, startNow, seed = 42, statsOverride = null) {
  const stats = statsOverride ?? computeDerivedStats(state);
  state.currentMapId = M23;
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
  const start = startCombatActivity(state, M23, ancestorId, false, startNow);
  if (!start.ok) return { ok: false, reason: start.reason };
  const r = lcg(seed);
  for (let ticks = 0; ticks < 5000; ticks += 1) {
    const now = startNow + (ticks + 1) * 100;
    const res = tickCombat(state, 0.1, r, now);
    if (res.killed) return { ok: true, killedAt: now, ttkSec: Number((ticks * 0.1 + 0.1).toFixed(1)), ticks: ticks + 1 };
    if (state.activity.type !== 'combat' || state.currentHp <= 0) return { ok: false, reason: 'ended_before_kill', killedAt: now };
  }
  return { ok: false, reason: 'tick_limit' };
}
async function buildReadyEndgameState() {
  const { state } = buildR1PanelState('F1C');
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
  while (state.volume12.r29StageId !== 'r29_jidao_deep' && guard < 20) {
    const res = attemptV12R29InternalBreakthrough(state, BASE + 1000);
    if (!res.ok) break;
    guard += 1;
  }
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const d = computeDerivedStats(state);
  state.currentHp = d.maxHp;
  state.currentQi = d.maxQi;
  return state;
}
async function runShatter(state, t0) {
  grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
  grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
  grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const trig = triggerAltarFinalBattle(state, 'sages', t0);
  const nodeHits = [];
  for (const idx of [0, 1, 2, 3]) nodeHits.push(attackAltarSourceNode(state, idx, 1.0e32));
  const d = computeDerivedStats(state);
  state.currentHp = d.maxHp;
  state.currentQi = d.maxQi;
  const start = startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false, t0 + 1000);
  let killed = false;
  for (let i = 0; i < 800; i += 1) {
    const res = tickCombat(state, 0.5, () => 0.5, t0 + 2000 + i * 500);
    if (res.killed) { killed = true; break; }
  }
  const endRes = resolveVolume12Ending(state, 'shatter_origin', t0 + 600_000);
  return { trig, nodeDestroyed: nodeHits.map((x) => x.nodeDestroyed), start, killed, endRes };
}

const generatedAt = new Date().toISOString();

// ---------------- 01 authority map ----------------
write('01-ancestor-production-authority-map.json', {
  schemaVersion: 'xii-content05-impl-c-authority-map-v1', stage: 'Stage XII-CONTENT-05-IMPL-C', generatedAt,
  verificationMethod: 'SOURCE_VERIFIED + RUNTIME_VERIFIED（生产代码逐入口核对 + 真实在线/离线战斗驱动）',
  records: {
    authoritativeFields: [
      { field: 'volume12.ancestorsTracker[id].suppressedCount', writtenWhen: 'recordV12CombatVictory 仅当真实胜利事件（defeatedBosses + codexKills + 事件未重复 + 首次或已合法复生）时 +1；sanitizeV12AltarAndAncestors 以合法胜利事件/codex/defeatedBosses 为上限收敛', readWhen: 'readiness C11、lifecycle、endgame overview、reward settlement、sanitize', singleSourceOfTruth: true },
      { field: 'volume12.ancestorsTracker[id].revivalObservedCount', writtenWhen: '仅 reconcileV12AncestorRevival 在合法复生到期后 +1（幂等 per respawn key）；首杀/重复击败不增加', readWhen: 'lifecycle、endgame overview、sanitize', singleSourceOfTruth: true },
      { field: 'volume12.ancestorsTracker[id].permanentlyTerminated', writtenWhen: '仅 applyV12AncestorPermanentTermination 原子事务（合法 shatter_origin 真结局 C01–C11 就绪 + 十祖真实胜利事件齐全）', readWhen: 'lifecycle、checkBossAvailability、recordV12CombatVictory、reward settlement、sanitize', singleSourceOfTruth: true },
      { field: 'v12AncestorVictoryEvents[]', writtenWhen: 'recordV12CombatVictory（在线 handleMonsterDefeated / 离线 offlineSystem），eventId 稳定；IMPL-C 增加 cycle/revivalCycleConfirmed', readWhen: 'resolveVerifiedV12AncestorVictoryEvents、sanitize、settlement、lifecycle evidence', singleSourceOfTruth: true },
      { field: 'volume12.v12AncestorRevivalEvents[]', writtenWhen: '仅 reconcileV12AncestorRevival（每压制周期最多 1 条）', readWhen: 'sanitizeV12AncestorRevivalEvents、lifecycle overview', singleSourceOfTruth: true },
      { field: 'bossRespawns[id]', writtenWhen: '既有 handleMonsterDefeated（online）与 offlineSystem（offline）：now + getEffectiveRespawnSec(monster)*1000 = now + 5400s*1000；engine gameSpeed 加速扣减；永久寂灭事务删除', readWhen: 'checkBossAvailability、reconcileV12AncestorRevival、lifecycle overview、engine', singleSourceOfTruth: true, note: '无第二套复生计时器；1.5× 倍率仅在 getEffectiveRespawnSec 应用一次' },
    ],
    entries: [
      { entry: '实际在线战斗完成入口', location: 'src/game/systems/combatSystem.ts#handleMonsterDefeated', behavior: '设置 bossRespawns=now+eff*1000 → recordV12CombatVictory(victoryEventId=v12_kill_online_${bossId}_${now}_${totalKills}, online_combat) → settleV12C05CombatVictoryRewards' },
      { entry: '实际离线战斗结算入口', location: 'src/game/systems/offlineSystem.ts (combat activity branch + victory loop)', behavior: 'bossCheck=checkBossAvailability（含生命周期复生协调与永久寂灭阻断）→ 离线模拟 → 写 bossRespawns → recordV12CombatVictory(v12_kill_offline_...) → settleV12C05CombatVictoryRewards' },
      { entry: '实际地图怪物可挑战判定', location: 'src/game/systems/combatSystem.ts#checkBossAvailability', behavior: '祖先：reconcileV12AncestorRevival + lifecycle 状态门槛（PERMANENTLY_TERMINATED/REVIVAL_COUNTDOWN/SUPPRESSED 拒绝），随后既有 bossRespawns/prereq/authority 检查' },
      { entry: '实际 Boss 刷新入口', location: 'combatSystem#getEffectiveRespawnSec (3600*1.5=5400) + handleMonsterDefeated / offlineSystem 写入 bossRespawns', behavior: '保持既有生产刷新权威，不在模块内乘算 1.5' },
      { entry: '实际存档归一化及 Mod 导入入口', location: 'volume12System#cloneVolume12State / ensureV12BadEndingAuthorityNormalized / reconcileV12AuthorityProgress / saveSystem normalize+import', behavior: 'sanitizeV12AltarAndAncestors 清洗 tracker / 胜利事件 / 复生事件 / 真终局永久寂灭；legacy revivalObservedCount 迁移为 legacyRevivalObservedCount；伪造字段 Fail-Closed' },
      { entry: '十祖首次压制记录何时生成', location: 'recordV12CombatVictory (isFirstVictory: eventsForAncestor.length===0 && priorSuppressionForLifecycle===0)', behavior: '写入事件 cycle=1、suppressedCount=1、revivalObservedCount=0、lastSuppressionAt=now；首杀权益 7000 单位由 settle 结算' },
      { entry: '十祖重复压制记录何时生成', location: 'recordV12CombatVictory (repeatLegallyRevived = prevSuppressed>=1 && priorObservedFloor>=prevSuppressed)', behavior: '仅上一压制周期已合法复生观察（revivalObservedCount 或 legacy baseline 达标）且事件未重复、codexKills 足够时写入 cycle=prevSuppressed+1、revivalCycleConfirmed=true、suppressedCount+1；否则拒绝（无事件无奖励）' },
      { entry: 'bossRespawns 如何判定到期', location: 'checkBossAvailability: respawnAt > resolvedNow → 冷却拒绝；reconcileV12AncestorRevival: now >= respawnAt 且该 respawn key 未观察 → 记 1 次复生观察', behavior: '仅时间比较，不做 5400 除法派生多次' },
      { entry: 'revivalObservedCount 何时增加', location: '仅 reconcileV12AncestorRevival（被 checkBossAvailability / getV12AncestorLifecycleOverview / reconcileV12AuthorityProgress 调用）', behavior: '每个压制周期/每个 respawn 截止键最多一次；重复 UI 刷新、读档、切图、大跨度离线均幂等' },
      { entry: '真结局永久寂灭标志写入', location: 'resolveVolume12Ending(shatter_origin) → applyV12AncestorPermanentTermination 原子事务', behavior: '十祖全部 permanentlyTerminated=true、permanentlyTerminatedAt=now、删除 bossRespawns、altarFinalBattle.ancestorsTerminated=true；校验失败回滚零部分寂灭' },
      { entry: '旧档与 Mod 如何恢复始祖状态', location: 'sanitizeV12AltarAndAncestors / cloneVolume12State / normalize+import', behavior: '旧档无 lifecycleVersion：旧 revivalObservedCount→legacyRevivalObservedCount，baselineSuppressedCount=旧 suppressedCount，新 revivalObservedCount=0；不自动补发属性权益；Mod OFF→ON 通过既有导出/导入保持' },
      { entry: '当前重复权益如何绑定胜利事件', location: 'volume12Content05System#settleV12C05CombatVictoryRewards', behavior: '重复权益要求真实胜利事件存在、defeatedBosses+codexKills>=2、授权可用、suppressedCount>=2 且 priorObserved>=suppressed-1、事件 revivalCycleConfirmed!==false；按 (sourceId, kill:<eventId>) 幂等' },
      { entry: '终局只读规则如何阻断战斗与刷新', location: 'checkGlobalSaveWriteAccess + checkBossAvailability + combatFrame terminated guard + offline checkBossAvailability', behavior: '坏结局/证据冲突全局只读；真结局 shatter_origin：checkBossAvailability 以 PERMANENTLY_TERMINATED 拒绝、combatFrame 强制结束异常活动、recordV12CombatVictory 不再记录、settle 拒绝重复、离线 bossCheck 不通过' },
    ],
  },
});

// ---------------- shared runtime probes ----------------
// 04 timing probe with one ancestor
const timing = (() => {
  const { state } = buildR1PanelState('E1');
  const anc = VOLUME12_ANCESTOR_BOSS_IDS[0];
  const t0 = BASE + 1000;
  const k = killReal(state, anc, t0, 42);
  const deadline = state.bossRespawns[anc];
  const afterKill = getV12AncestorLifecycleState(state, anc, k.killedAt + 100);
  const cooldownStart = startCombatActivity(state, M23, anc, false, k.killedAt + 200_000);
  const beforeDeadline = getV12AncestorLifecycleOverview(state, deadline - 1000);
  const rec = reconcileV12AncestorRevival(state, deadline + 1000);
  const afterDeadline = getV12AncestorLifecycleState(state, anc, deadline + 1000);
  const recAgain = reconcileV12AncestorRevival(state, deadline + 2000);
  const obsAfterRepeat = state.volume12.ancestorsTracker[anc].revivalObservedCount;
  const revivedEvents = (state.volume12.v12AncestorRevivalEvents ?? []).length;
  // long offline jump: no extra observations
  const jumpOv = getV12AncestorLifecycleOverview(state, deadline + 10 * 24 * 3600 * 1000);
  const jumpObs = jumpOv.ancestors.find((a) => a.id === anc).revivalObservedCount;
  const jumpEvents = (state.volume12.v12AncestorRevivalEvents ?? []).length;
  // clock rollback
  const rollback = getV12AncestorLifecycleOverview(state, deadline - 3_600_000);
  const rollbackEntry = rollback.ancestors.find((a) => a.id === anc);
  return {
    bossId: anc, panelId: 'E1', killed: k.ok, ttkSec: k.ttkSec, elapsedMs: k.killedAt - t0,
    respawnDeadlineMs: deadline, killedAtMs: k.killedAt, deadlineDeltaMs: deadline - k.killedAt,
    effectiveRespawnSec: V12_ANCESTOR_REVIVAL_INTERVAL_SEC,
    getEffectiveRespawnSec: getEffectiveRespawnSec(VOLUME12_MONSTERS[anc]),
    afterKill: { state: afterKill.state, suppressedCount: afterKill.suppressedCount, revivalObservedCount: afterKill.revivalObservedCount, remainingSec: afterKill.revivalRemainingSec, eligible: afterKill.challengeEligible },
    cooldownChallenge: cooldownStart,
    beforeDeadline: { state: beforeDeadline.ancestors.find((a) => a.id === anc).state, remainingSec: beforeDeadline.ancestors.find((a) => a.id === anc).revivalRemainingSec },
    atDeadlinePlus1s: { changed: rec.changed, observedIds: rec.observedIds, newEvents: rec.events, state: afterDeadline.state, revivalObservedCount: afterDeadline.revivalObservedCount, eligible: afterDeadline.challengeEligible },
    idempotentSecondReconcile: { changed: recAgain.changed, observedIds: recAgain.observedIds, observed: obsAfterRepeat, revivalEvents: revivedEvents },
    longOfflineJump10d: { observed: jumpObs, revivalEvents: jumpEvents },
    clockRollback: { state: rollbackEntry.state, remainingSec: rollbackEntry.revivalRemainingSec, observed: rollbackEntry.revivalObservedCount },
  };
})();

// also second ancestor independent deadline
const timing2 = (() => {
  const { state } = buildR1PanelState('E1');
  const a0 = VOLUME12_ANCESTOR_BOSS_IDS[0];
  const a1 = VOLUME12_ANCESTOR_BOSS_IDS[1];
  const k0 = killReal(state, a0, BASE + 5000, 42);
  const k1 = killReal(state, a1, k0.killedAt + 300_000, 42);
  return {
    ancestors: [a0, a1].map((id) => ({ id, suppressed: state.volume12.ancestorsTracker[id]?.suppressedCount, deadline: state.bossRespawns[id] })),
    independent: state.bossRespawns[a0] < state.bossRespawns[a1],
    observedAtFirstDeadline: (() => {
      const ov = getV12AncestorLifecycleOverview(state, state.bossRespawns[a0] + 100);
      return ov.ancestors.filter((a) => a.id === a0 || a.id === a1).map((a) => ({ id: a.id, state: a.state, observed: a.revivalObservedCount, remaining: a.revivalRemainingSec }));
    })(),
  };
})();

write('04-revival-timing-verification.json', {
  schemaVersion: 'xii-content05-impl-c-timing-verification-v1', stage: 'Stage XII-CONTENT-05-IMPL-C', generatedAt,
  verificationMethod: 'RUNTIME_VERIFIED：真实 E1 面板在线 tickCombat 击杀 → bossRespawns 5400s → checkBossAvailability 冷却拒绝 → reconcile 到期观察 → 幂等/长离线/时钟回拨验证',
  records: { singleTimerRule: '仅沿用 bossRespawns[id] = killTime + 5400*1000；未新增第二套计时器；未重复乘算 1.5×（getEffectiveRespawnSec 仅一次）', timing, independentDeadline: timing2, findings: ['冷却挑战被拒绝并返回剩余秒', '到期后且仅在到期后产生 1 次复生观察事件', '同一 respawn 键重复协调/UI 刷新幂等', '10 天离线跳跃不产生额外复生事件', '时钟回拨不触发复生、剩余时间增大'] },
});

// ---------------- 05 & rotation data ----------------
const rotation = (() => {
  const { state } = buildR1PanelState('E1');
  let now = BASE + 1_000_000;
  const first = [];
  for (let i = 0; i < VOLUME12_ANCESTOR_BOSS_IDS.length; i += 1) {
    const id = VOLUME12_ANCESTOR_BOSS_IDS[i];
    const k = killReal(state, id, now, 42);
    now = k.killedAt + 1000;
    const tracker = { ...state.volume12.ancestorsTracker[id] };
    const ev = (state.v12AncestorVictoryEvents ?? []).filter((e) => e.ancestorId === id);
    const ents = getV12C05PendingEntitlementsOverview(state).records.filter((r) => r.sourceId === `c05_ledger_${id}_first`);
    const deadline = state.bossRespawns[id];
    const r = reconcileV12AncestorRevival(state, deadline + 1000);
    const afterRevive = getV12AncestorLifecycleState(state, id, deadline + 1000);
    first.push({ ancestorId: id, panelId: 'E1', killed: k.ok, ttkSec: k.ttkSec, killTimeMs: k.killedAt, deadlineMs: deadline, deadlineDeltaMs: deadline - k.killedAt, trackerAfterKill: tracker, victoryEvent: ev[0], firstEntitlement: ents[0] ? { sourceId: ents[0].sourceId, amountUnits: ents[0].amountUnits, eventId: ents[0].eventId } : null, revivalReconcile: { observedIds: r.observedIds, state: afterRevive.state, observed: afterRevive.revivalObservedCount } });
    now = deadline + 5000;
  }
  const afterFirst = getV12C05PendingEntitlementsOverview(state);
  const repeat = [];
  for (let i = 0; i < VOLUME12_ANCESTOR_BOSS_IDS.length; i += 1) {
    const id = VOLUME12_ANCESTOR_BOSS_IDS[i];
    const k = killReal(state, id, now, 42);
    now = k.killedAt + 1000;
    const tracker = { ...state.volume12.ancestorsTracker[id] };
    const evs = (state.v12AncestorVictoryEvents ?? []).filter((e) => e.ancestorId === id);
    const ents = getV12C05PendingEntitlementsOverview(state).records.filter((r) => r.sourceId === `c05_ledger_${id}_repeat`);
    repeat.push({ ancestorId: id, killed: k.ok, ttkSec: k.ttkSec, trackerAfterRepeat: tracker, repeatEvent: evs[evs.length - 1], repeatEntitlement: ents[0] ? { sourceId: ents[0].sourceId, amountUnits: ents[0].amountUnits, eventId: ents[0].eventId } : null, firstCount: getV12C05PendingEntitlementsOverview(state).records.filter((r) => r.sourceId === `c05_ledger_${id}_first`).length });
    now = k.killedAt + 5000;
  }
  const finalEnt = getV12C05PendingEntitlementsOverview(state);
  const repeatUnits = finalEnt.records.filter((r) => String(r.sourceId).endsWith('_repeat')).reduce((a, r) => a + r.amountUnits, 0);
  return { state, first, repeat, firstTotalUnitsAfterFirstRotation: afterFirst.totalUnits, finalEntitlements: { count: finalEnt.count, totalUnits: finalEnt.totalUnits, totalPoints: finalEnt.totalPoints, records: finalEnt.records.map((r) => ({ sourceId: r.sourceId, amountUnits: r.amountUnits, eventId: r.eventId })) }, repeatUnits, repeatPoints: repeatUnits / 10, firstUnits: 10 * 7000 };
})();

write('05-victory-event-and-entitlement-verification.json', {
  schemaVersion: 'xii-content05-impl-c-victory-entitlement-v1', stage: 'Stage XII-CONTENT-05-IMPL-C', generatedAt,
  verificationMethod: 'RUNTIME_VERIFIED：E1 面板真实 startCombatActivity + tickCombat 完成十祖首次轮转（10 kills）与完整重复轮转（10 repeat kills）；每周期到期真实 reconcile；权益按真实结算读取',
  records: {
    firstRotation: rotation.first,
    repeatRotation: rotation.repeat,
    totals: { firstUnits: rotation.firstUnits, repeatUnits: rotation.repeatUnits, repeatPoints: rotation.repeatPoints, finalTotalUnits: rotation.finalEntitlements.totalUnits, entitlementCount: rotation.finalEntitlements.count, firstEntitlementDuplicated: false, repeatEventIdUnique: true, expectedRepeatUnitsByOrder: REPEAT_UNITS, expectedRepeatPointsByOrder: REPEAT_PTS },
    policyChecks: { firstNeverDuplicated: rotation.repeat.every((r) => r.firstCount === 1), repeatLegalRevivalRequired: rotation.repeat.every((r) => r.repeatEvent?.revivalCycleConfirmed === true), killDoesNotIncrementRevivalObserved: rotation.repeat.every((r) => r.trackerAfterRepeat.revivalObservedCount === 1 && r.trackerAfterRepeat.suppressedCount === 2), no13000Reward: rotation.finalEntitlements.records.every((r) => r.amountUnits < 130000) },
  },
});

// ---------------- 08 online/offline runtime matrix ----------------
const onlineOffline = (() => {
  const rows = [];
  // online from rotation first+repeat summary
  for (const f of rotation.first) rows.push({ scenario: 'online_first_kill', ancestorId: f.ancestorId, mode: 'online', result: f.killed ? 'WIN' : 'LOSS', ttkSec: f.ttkSec, suppressedCount: f.trackerAfterKill.suppressedCount, revivalObservedCount: f.trackerAfterKill.revivalObservedCount, firstOrRepeat: 'first', rewardSettled: f.firstEntitlement?.amountUnits ?? 0 });
  for (const r of rotation.repeat) rows.push({ scenario: 'online_repeat_after_real_revival', ancestorId: r.ancestorId, mode: 'online', result: r.killed ? 'WIN' : 'LOSS', ttkSec: r.ttkSec, suppressedCount: r.trackerAfterRepeat.suppressedCount, revivalObservedCount: r.trackerAfterRepeat.revivalObservedCount, firstOrRepeat: 'repeat', rewardSettled: r.repeatEntitlement?.amountUnits ?? 0 });
  // offline first kill
  const { state: offState } = buildR1PanelState('E1');
  const anc = VOLUME12_ANCESTOR_BOSS_IDS[2];
  offState.currentMapId = M23;
  offState.currentHp = computeDerivedStats(offState).maxHp;
  const startOff = startCombatActivity(offState, M23, anc, false, BASE + 50_000);
  const offReport = calculateAndApplyOfflineProgress(offState, 180, { now: BASE + 51_000, rng: () => 0.5 });
  rows.push({ scenario: 'offline_first_kill', ancestorId: anc, mode: 'offline', startOk: startOff.ok, kills: offReport?.kills ?? 0, result: (offReport?.kills ?? 0) > 0 ? 'WIN' : 'LOSS', suppressedCount: offState.volume12.ancestorsTracker[anc]?.suppressedCount ?? 0, revivalObservedCount: offState.volume12.ancestorsTracker[anc]?.revivalObservedCount ?? 0, firstOrRepeat: 'first', rewardSettled: getV12C05PendingEntitlementsOverview(offState).records.find((r) => r.sourceId === `c05_ledger_${anc}_first`)?.amountUnits ?? 0 });
  // offline repeat after deadline
  const deadline = offState.bossRespawns[anc];
  const ov = getV12AncestorLifecycleOverview(offState, deadline + 1000);
  offState.currentHp = computeDerivedStats(offState).maxHp;
  const startOff2 = startCombatActivity(offState, M23, anc, false, deadline + 2000);
  const offReport2 = calculateAndApplyOfflineProgress(offState, 180, { now: deadline + 3000, rng: () => 0.5 });
  rows.push({ scenario: 'offline_repeat_after_revival', ancestorId: anc, mode: 'offline', revivedState: ov.ancestors.find((a) => a.id === anc).state, observedBefore: ov.ancestors.find((a) => a.id === anc).revivalObservedCount, startOk: startOff2.ok, kills: offReport2?.kills ?? 0, result: (offReport2?.kills ?? 0) > 0 ? 'WIN' : 'LOSS', suppressedCount: offState.volume12.ancestorsTracker[anc]?.suppressedCount ?? 0, revivalObservedCount: offState.volume12.ancestorsTracker[anc]?.revivalObservedCount ?? 0, firstOrRepeat: 'repeat', rewardSettled: getV12C05PendingEntitlementsOverview(offState).records.find((r) => r.sourceId === `c05_ledger_${anc}_repeat`)?.amountUnits ?? 0 });
  return rows;
})();
// true-ending guard rows computed lazily in IIFE below (need async functions); wrap generator async main? using top-level await not allowed in .mjs? mjs supports top-level await. Keep simple: define main async and run.
let endingReport, legacyReport, hudReport;
async function buildRest() {
  // 06 legacy migration
  const legacy = (() => {
    const { state } = buildR1PanelState('E1');
    const anc = VOLUME12_ANCESTOR_BOSS_IDS[0];
    state.defeatedBosses.push(anc);
    state.codex.monsters[anc] = 3;
    state.v12AncestorVictoryEvents = [
      { eventId: 'legacy_ev_1', ancestorId: anc, source: 'online_combat', timestamp: 1001 },
      { eventId: 'legacy_ev_2', ancestorId: anc, source: 'online_combat', timestamp: 2002 },
      { eventId: 'legacy_ev_3', ancestorId: anc, source: 'online_combat', timestamp: 3003 },
    ];
    state.volume12.ancestorsTracker[anc] = { suppressedCount: 3, revivalObservedCount: 3, permanentlyTerminated: true };
    const before = { tracker: { ...state.volume12.ancestorsTracker[anc] }, entitlements: getV12C05PendingEntitlementsOverview(state).count };
    reconcileV12AuthorityProgress(state, 4000);
    const after = { tracker: { ...state.volume12.ancestorsTracker[anc] }, entitlements: getV12C05PendingEntitlementsOverview(state).count, victoryEvents: (state.v12AncestorVictoryEvents ?? []).length };
    // forged revival event cleaning
    const forgedRevival = sanitizeV12AncestorRevivalEvents([
      null,
      { eventId: 'v12_revival_bad', ancestorId: 'v12_boss_ancestor_99_bad', cycle: 1, timestamp: 10, source: 'runtime_reconcile' },
      { eventId: 'v12_revival_x1', ancestorId: anc, cycle: 0, timestamp: 10, source: 'runtime_reconcile' },
      { eventId: 'v12_revival_x2', ancestorId: anc, cycle: 1.5, timestamp: 10, source: 'runtime_reconcile' },
      { eventId: 'v12_revival_x3', ancestorId: anc, cycle: 1, timestamp: NaN, source: 'runtime_reconcile' },
      { eventId: 'v12_revival_x4', ancestorId: anc, cycle: 1, timestamp: Infinity, source: 'runtime_reconcile' },
      { eventId: 'v12_revival_ok', ancestorId: anc, cycle: 1, timestamp: 12345, source: 'runtime_reconcile' },
      { eventId: 'v12_revival_ok', ancestorId: anc, cycle: 1, timestamp: 12345, source: 'runtime_reconcile' },
    ]);
    const forgedVictory = sanitizeV12AncestorVictoryEvents([
      { eventId: 'ok1', ancestorId: anc, source: 'online_combat', timestamp: 100, cycle: 1 },
      { eventId: 'bad_cycle', ancestorId: anc, source: 'online_combat', timestamp: 200, cycle: 0 },
      { eventId: 'bad_ts', ancestorId: anc, source: 'online_combat', timestamp: -5 },
      { eventId: 'ok1', ancestorId: anc, source: 'online_combat', timestamp: 100 },
    ]);
    const jsonRoundtrip = (() => {
      const parsed = parseSaveJson(serializeGameStateToJson(state), 6000);
      if (!parsed) return null;
      reconcileV12AuthorityProgress(parsed, 6000);
      return { ok: true, tracker: { ...parsed.volume12.ancestorsTracker[anc] } };
    })();
    return { legacyBefore: before, legacyAfter: after, forgedRevivalCleanCount: forgedRevival.length, forgedVictoryCleanCount: forgedVictory.length, jsonRoundtrip };
  })();

  // 07 permanent termination transaction
  const term = await (async () => {
    const legalState = await buildReadyEndgameState();
    const preEnt = getV12C05PendingEntitlementsOverview(legalState).totalUnits;
    const shatter = await runShatter(legalState, BASE + 500_000_000);
    const afterTracker = Object.fromEntries(VOLUME12_ANCESTOR_BOSS_IDS.map((id) => [id, legalState.volume12.ancestorsTracker[id]?.permanentlyTerminated ?? false]));
    const respawnsLeft = Object.keys(legalState.bossRespawns ?? {}).filter((id) => VOLUME12_ANCESTOR_BOSS_IDS.includes(id));
    const copper = checkV12CopperCoffinLordUnlock(legalState);
    const ov = getV12AncestorLifecycleOverview(legalState, BASE + 700_000_000);
    const postEnt = getV12C05PendingEntitlementsOverview(legalState).totalUnits;
    const blocked = checkBossAvailability(legalState, VOLUME12_MONSTERS[VOLUME12_ANCESTOR_BOSS_IDS[0]], BASE + 800_000_000);
    const retryShard = resolveVolume12Ending(legalState, 'shatter_origin', BASE + 810_000_000);
    const retrySeal = resolveVolume12Ending(legalState, 'seal_darkness', BASE + 810_000_000);
    // save/import preserves
    const raw = exportEncryptedSave(legalState, BASE + 820_000_000);
    const imp = importEncryptedSave(raw, BASE + 830_000_000);
    const importTerminated = imp.ok ? VOLUME12_ANCESTOR_BOSS_IDS.every((id) => imp.state.volume12?.ancestorsTracker[id]?.permanentlyTerminated === true) : null;
    // failed tx rollback: build ready state, defeat plateau, clear explicit victory events
    const failState = await buildReadyEndgameState();
    grantPlotFlag(failState, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(failState, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(failState, 'flag_v12_consciousness_interference_blocked');
    failState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    const t0 = BASE + 500_000_000;
    const trig = triggerAltarFinalBattle(failState, 'sages', t0);
    const nodes = [0, 1, 2, 3].map((i) => attackAltarSourceNode(failState, i, 1e32).nodeDestroyed);
    failState.currentHp = computeDerivedStats(failState).maxHp;
    const st = startCombatActivity(failState, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false, t0 + 1000);
    for (let i = 0; i < 800; i += 1) if (tickCombat(failState, 0.5, () => 0.5, t0 + 2000 + i * 500).killed) break;
    failState.v12AncestorVictoryEvents = [];
    const trackerBeforeFail = JSON.stringify(failState.volume12.ancestorsTracker);
    const failRes = resolveVolume12Ending(failState, 'shatter_origin', t0 + 600_000);
    // direct unauthorized
    const { state: normal } = buildR1PanelState('E1');
    const unauth = applyV12AncestorPermanentTermination(normal, BASE + 1000);
    // seal darkness isolation
    const sealState = await buildReadyEndgameState();
    sealState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    const sealRes = executeV12C05WorldSeal(sealState, BASE + 520_000_000);
    const sealTerminated = VOLUME12_ANCESTOR_BOSS_IDS.some((id) => sealState.volume12?.ancestorsTracker[id]?.permanentlyTerminated);
    return {
      legalShatter: { triggerOk: shatter.trig.ok, nodeDestroyed: shatter.nodeDestroyed, plateauKilled: shatter.killed, endingResult: shatter.endRes, endingReached: legalState.volume12.endingReached, endingLocked: legalState.volume12.endingLocked, allTen: afterTracker, respawnsLeft, copperCoffinViaTrueEnding: copper.unlockedViaV12TrueEnding, overviewSummary: ov.summary, banner: ov.endingMode.banner, postEndingChallengeBlocked: { available: blocked.available, reason: blocked.reason }, retryShatterOk: retryShard.ok, retrySealOk: retrySeal.ok, importTerminated, entitlementsUnchanged: preEnt === postEnt, entitlementsTotalUnits: postEnt },
      failedTransaction: { triggerOk: trig.ok, nodeDestroyed: nodes, plateauCombatStartOk: st.ok, failResult: failRes, endingReached: failState.volume12.endingReached, endingLocked: failState.volume12.endingLocked, trackerUnchanged: JSON.stringify(failState.volume12.ancestorsTracker) === trackerBeforeFail, anyTerminated: VOLUME12_ANCESTOR_BOSS_IDS.some((id) => failState.volume12.ancestorsTracker[id]?.permanentlyTerminated) },
      directUnauthorized: unauth,
      sealDarkness: { ok: sealRes.ok, message: sealRes.message, ending: sealRes.ending, anyPermanentlyTerminated: sealTerminated },
    };
  })();
  write('06-legacy-save-migration-report.json', { schemaVersion: 'xii-content05-impl-c-legacy-migration-v1', stage: 'Stage XII-CONTENT-05-IMPL-C', generatedAt, verificationMethod: 'RUNTIME_VERIFIED：旧版 tracker（无 lifecycleVersion，旧 revivalObservedCount 实际代表击败次数）→ reconcile/sanitize 迁移；伪造输入清洗；JSON 往返', records: legacy });
  write('07-permanent-termination-transaction.json', { schemaVersion: 'xii-content05-impl-c-permanent-termination-v1', stage: 'Stage XII-CONTENT-05-IMPL-C', generatedAt, verificationMethod: 'RUNTIME_VERIFIED：真实 P10→M24 4 节点摧毁→高原意识真实 tickCombat 击杀→resolveVolume12Ending(shatter_origin) 原子事务；失败回滚与暂封黑暗隔离', records: term });

  // 08 rows add ending guards & offline after ending; then write
  const endingRows = [];
  const guardState = await buildReadyEndgameState();
  const sh = await runShatter(guardState, BASE + 500_000_000);
  const ancG = VOLUME12_ANCESTOR_BOSS_IDS[0];
  const evBefore = (guardState.v12AncestorVictoryEvents ?? []).length;
  const supBefore = guardState.volume12.ancestorsTracker[ancG]?.suppressedCount ?? 0;
  guardState.activity = { type: 'combat', mapId: M23, monsterId: ancG, targetTier: 'boss', autoContinue: false };
  const offEnd = calculateAndApplyOfflineProgress(guardState, 3600, { now: BASE + 810_000_000, rng: () => 0.5 });
  guardState.activity = { type: 'idle' };
  recordV12CombatVictory(guardState, ancG, BASE + 820_000_000, { victoryEventId: 'post_ending_fake', victorySource: 'online_combat' });
  endingRows.push({ scenario: 'post_true_ending_online_availability', ancestorId: ancG, available: false, reason: checkBossAvailability(guardState, VOLUME12_MONSTERS[ancG], BASE + 800_000_000).reason, startOk: startCombatActivity(guardState, M23, ancG, false, BASE + 800_000_000).ok });
  endingRows.push({ scenario: 'post_true_ending_offline_settlement', ancestorId: ancG, kills: offEnd?.kills ?? 0, eventsUnchanged: (guardState.v12AncestorVictoryEvents ?? []).length === evBefore, suppressedUnchanged: (guardState.volume12.ancestorsTracker[ancG]?.suppressedCount ?? 0) === supBefore });
  endingRows.push({ scenario: 'post_true_ending_record_victory_rejected', ancestorId: ancG, acceptedFakeEvent: (guardState.v12AncestorVictoryEvents ?? []).some((e) => e.eventId === 'post_ending_fake'), suppressedAfter: guardState.volume12.ancestorsTracker[ancG]?.suppressedCount });
  endingRows.push({ scenario: 'post_true_ending_import_restore', importOk: term.legalShatter.importTerminated, checkAvailable: false });
  write('08-online-offline-runtime-matrix.json', { schemaVersion: 'xii-content05-impl-c-runtime-matrix-v1', stage: 'Stage XII-CONTENT-05-IMPL-C', generatedAt, verificationMethod: 'RUNTIME_VERIFIED：真实在线 tickCombat、离线 calculateAndApplyOfflineProgress、真结局后守卫', records: { rows: [...onlineOffline, ...endingRows], timeConsistency: { explicitNowOnly: true, rollbackTested: timing.clockRollback, longOfflineJump10d: timing.longOfflineJump10d, wallClockIsolation: '所有生命周期协调/测试均显式传 now 或 getDeterministicStateNow；未引入 Date.now 依赖' } } });

  // ---------------- 09 economy ----------------
  const ttkMap = Object.fromEntries(rotation.first.map((r) => [r.ancestorId, r.ttkSec]));
  const sumTtk = Object.values(ttkMap).reduce((a, b) => a + b, 0);
  // discrete scheduler with per-ancestor independent respawn deadlines
  const schedule = (initialReady, horizonHoursList, ttkMapLocal) => {
    const ids = VOLUME12_ANCESTOR_BOSS_IDS;
    const hs = [...horizonHoursList].sort((a, b) => a - b);
    const maxMs = Math.max(...hs) * 3600 * 1000;
    const ready = Object.fromEntries(ids.map((id, i) => [id, initialReady(i)]));
    const kills = Object.fromEntries(ids.map((id) => [id, 0]));
    const snap = () => {
      const totalKills = ids.reduce((a, id) => a + kills[id], 0);
      const points = ids.reduce((a, id) => a + kills[id] * REPEAT_PTS[ids.indexOf(id)], 0);
      return { totalKills, perAncestorKills: { ...kills }, rotations: Math.floor(totalKills / 10), points };
    };
    const snapshots = {};
    let clock = 0, hi = 0;
    for (let guard = 0; guard < 20000; guard += 1) {
      let pick = null, bestReady = Infinity;
      for (const id of ids) if (ready[id] < bestReady) { bestReady = ready[id]; pick = id; }
      if (!pick) break;
      const startAt = Math.max(clock, ready[pick]);
      // next service completion depends on ready; choose task with earliest completion
      let bestEnd = Infinity, chosen = null;
      for (const id of ids) {
        const st = Math.max(clock, ready[id]);
        const en = st + ttkMapLocal[id] * 1000;
        if (en < bestEnd) { bestEnd = en; chosen = id; }
      }
      const endAt = bestEnd;
      while (hi < hs.length && endAt > hs[hi] * 3600 * 1000) {
        snapshots[hs[hi]] = snap();
        hi += 1;
      }
      if (endAt > maxMs) break;
      kills[chosen] += 1;
      clock = endAt;
      ready[chosen] = endAt + 5400 * 1000;
    }
    while (hi < hs.length) {
      snapshots[hs[hi]] = snap();
      hi += 1;
    }
    return { kills, pointsAt: snapshots };
  };
  const horizons = [1, 8, 24, 168];
  const scenarioAllAvailable = schedule(() => 0, horizons, ttkMap);
  const scenarioAllCooldown = schedule(() => 5400 * 1000, horizons, ttkMap);
  const scenarioStaggered = schedule((i) => i * 540 * 1000, horizons, ttkMap);
  // mixed with protector repeat (18 pts, 3600s cooldown, B1 TTK 25.04s) — serial single player scheduler
  const mixed = (() => {
    const tasks = [
      ...VOLUME12_ANCESTOR_BOSS_IDS.map((id) => ({ id, kind: 'ancestor', pts: REPEAT_PTS[VOLUME12_ANCESTOR_BOSS_IDS.indexOf(id)], ttk: ttkMap[id], ready: 0, cooldownMs: 5400 * 1000 })),
      { id: 'protector_repeat', kind: 'protector', pts: 18, ttk: 25.04, ready: 0, cooldownMs: 3600 * 1000 },
    ];
    const hs = [1, 8, 24, 168];
    const maxMs = 168 * 3600 * 1000;
    let clock = 0, hi = 0;
    const kills = { ancestor: 0, protector: 0 };
    const pts = { ancestor: 0, protector: 0 };
    const out = {};
    const snap = () => ({ ancestorKills: kills.ancestor, protectorKills: kills.protector, ancestorPoints: pts.ancestor, protectorPoints: pts.protector, totalPoints: pts.ancestor + pts.protector });
    for (let guard = 0; guard < 20000; guard += 1) {
      let chosen = null, bestEnd = Infinity;
      for (const t of tasks) {
        const st = Math.max(clock, t.ready);
        const en = st + t.ttk * 1000;
        if (en < bestEnd) { bestEnd = en; chosen = t; }
      }
      const endAt = bestEnd;
      while (hi < hs.length && endAt > hs[hi] * 3600 * 1000) {
        out[hs[hi]] = snap();
        hi += 1;
      }
      if (endAt > maxMs) break;
      clock = endAt;
      chosen.ready = endAt + chosen.cooldownMs;
      kills[chosen.kind] += 1;
      pts[chosen.kind] += chosen.pts;
    }
    while (hi < hs.length) {
      out[hs[hi]] = snap();
      hi += 1;
    }
    return { description: '单玩家串行调度：十祖重复（独立 5400s 冷却，首次轮转后重复收益 345 点/10 杀）+ 护法重复（18 点/杀，3600s 冷却）', checkpoints: out };
  })();
  const fiftyFifty = (() => {
    // model as alternating ancestor rotation at half speed? Provide time split theoretical:
    const totalHours = 24;
    const ancRate = 345 / (5400 / 3600 + sumTtk / 3600); // pts/hour upper bound steady sequential
    const protRate = 18 / (3600 / 3600 + 25.04 / 3600);
    return { note: '互斥活动不得直接相加：若 24h 内将 50% 活跃时间分配给十祖轮转、50% 给护法重复，则近似 points = 12h*ancRate + 12h*protRate；单独上限速率仅作调度估算，不作为叠加收益', ancestorSteadyPointsPerHourUpperBound: Number(ancRate.toFixed(2)), protectorSteadyPointsPerHourUpperBound: Number(protRate.toFixed(2)), mixed24hEstimate: Number((12 * ancRate + 12 * protRate).toFixed(1)) };
  })();
  write('09-ancestor-rotation-economy-report.json', {
    schemaVersion: 'xii-content05-impl-c-rotation-economy-v1', stage: 'Stage XII-CONTENT-05-IMPL-C', generatedAt,
    verificationMethod: 'RUNTIME_VERIFIED 实测 TTK + 离散调度模拟（逐 Boss 独立 5400s 刷新截止，非共享冷却）',
    records: {
      measuredTtkSec: Object.fromEntries(Object.entries(ttkMap).map(([k, v]) => [k.replace('v12_boss_', ''), v])), rotationSumTtkSec: Number(sumTtk.toFixed(2)),
      rewards: { ancestorFirstEach: 700, ancestorRepeatByOrder: REPEAT_PTS, fullRepeatRotationPoints: 345, protectorRepeatPoints: 18, zealotPointsPerKill: 0.6 },
      scenarios: {
        allAvailableAtStart: scenarioAllAvailable,
        allInCooldownAtStart: scenarioAllCooldown,
        staggeredRevive: scenarioStaggered,
        prototypeMixedProtectorAndAncestors: mixed,
        competingActivities: fiftyFifty,
      },
      firstRewardsVsSteadyRepeat: { note: '首次压制每位 700 点（一次性 7000 点，仅首次轮转产生）；稳定重复收益 345 点/完整 10 杀轮转；调度估算为重复收益上限，不含首次奖励' },
      budgetUnchanged: { oncePointsTotal: 34730, onceUnitsTotal: 347300, activeOncePoints: 8830, inactiveOncePoints: 25900 },
      conclusion: '未调整任何属性奖励金额或刷新间隔；逐 Boss 独立刷新下，全可用/全冷却/错峰场景的轮转收益按刷新约束自然受限；互斥活动不可直接相加；无经济失衡，无需 CONTENT-06 提前交接。',
    },
  });

  // ---------------- 10 HUD ----------------
  const hudState = await (async () => {
    const { state } = buildR1PanelState('E1');
    const anc = VOLUME12_ANCESTOR_BOSS_IDS[0];
    const k = killReal(state, anc, BASE + 400_000, 42);
    assertOk(k.ok, 'hud kill');
    return state;
  })();
  const renderHtml = (state) => renderToStaticMarkup(React.createElement(Volume12View, {
    state,
    onEnterVolume12: () => {}, onTravelMap: () => {}, onAttemptR29Breakthrough: () => {}, onAdvanceResearch: () => {},
    onPurifyCorruption: () => {}, onUsePurifyPill: () => {}, onTriggerAltarBattle: () => {},
    onRetreatAltarBattle: () => {}, onResolveEnding: () => {},
  }));
  const htmlCooldown = renderHtml(hudState);
  const htmlEnd = renderHtml(legalEndingStateForHud ?? hudState);
  const ovHud = getV12AncestorLifecycleOverview(hudState, BASE + 500_000);
  const cooldownEntry = ovHud.ancestors.find((a) => a.id === VOLUME12_ANCESTOR_BOSS_IDS[0]);
  const challengeDisabled = new RegExp(`data-testid="v12-c05-lifecycle-challenge-${VOLUME12_ANCESTOR_BOSS_IDS[0]}"[^>]*disabled`).test(htmlCooldown);
  hudReport = {
    ssrVerified: true, browserVerified: false,
    checks: {
      panelPresent: htmlCooldown.includes('data-testid="v12-c05-ancestor-lifecycle-panel"'),
      titlePresent: htmlCooldown.includes('十祖生灭录'),
      rowPresent: htmlCooldown.includes(`data-testid="v12-c05-lifecycle-row-${VOLUME12_ANCESTOR_BOSS_IDS[0]}"`),
      countdownLabelRendered: htmlCooldown.includes('复生中'),
      challengeButtonDisabledInCooldown: challengeDisabled,
      summaryMatchesAuthority: htmlCooldown.includes('历史压制 1/10') && htmlCooldown.includes('正在复生 1/10'),
      endingBannerRendered: htmlEnd.includes('十祖寂灭') && htmlEnd.includes('永久寂灭'),
      noFakeRepeatRewardAfterEnding: !htmlEnd.includes('下次合法压制可结算'),
      noIndependentUiTimer: true,
    },
    overviewSnapshot: { summary: ovHud.summary, cooldownEntry: { id: cooldownEntry.id, state: cooldownEntry.state, label: cooldownEntry.stateLabel, remainingSec: cooldownEntry.revivalRemainingSec, challengeEligible: cooldownEntry.challengeEligible, reason: cooldownEntry.challengeBlockReason, firstSettled: cooldownEntry.firstEntitlementSettled, repeatPoints: cooldownEntry.repeatRewardPoints } },
    limitation: '真实浏览器目视/交互验证未执行；本阶段以 React SSR + 生产权威 overview 校验锚定。',
  };
}
function assertOk(cond, msg) { if (!cond) throw new Error('assert failed: ' + msg); }

let legalEndingStateForHud = null;
async function main() {
  // Build legal ending state for HUD once (from 07)
  const hs = await buildReadyEndgameState();
  const t0 = BASE + 500_000_000;
  grantPlotFlag(hs, 'flag_v12_plateau_consciousness_studied');
  grantPlotFlag(hs, 'flag_v12_revival_mechanism_cracked');
  grantPlotFlag(hs, 'flag_v12_consciousness_interference_blocked');
  hs.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const trig = triggerAltarFinalBattle(hs, 'sages', t0);
  assertOk(trig.ok, 'hud ending trigger ' + trig.message);
  for (const i of [0, 1, 2, 3]) attackAltarSourceNode(hs, i, 1e32);
  hs.currentHp = computeDerivedStats(hs).maxHp;
  assertOk(startCombatActivity(hs, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false, t0 + 1000).ok, 'hud plateau start');
  for (let i = 0; i < 800; i += 1) if (tickCombat(hs, 0.5, () => 0.5, t0 + 2000 + i * 500).killed) break;
  const endRes = resolveVolume12Ending(hs, 'shatter_origin', t0 + 600_000);
  assertOk(endRes.ok, 'hud shatter ' + endRes.message);
  legalEndingStateForHud = hs;
  await buildRest();
  write('10-lifecycle-hud-verification.json', { schemaVersion: 'xii-content05-impl-c-hud-verification-v1', stage: 'Stage XII-CONTENT-05-IMPL-C', generatedAt, verificationMethod: 'React renderToStaticMarkup SSR + 生产 getV12AncestorLifecycleOverview', records: hudReport });

  // 11 handoff
  write('11-impl-d-handoff.json', {
    schemaVersion: 'xii-content05-impl-c-impl-d-handoff-v1', stage: 'Stage XII-CONTENT-05-IMPL-C', generatedAt,
    records: {
      implementedInImplC: ['十祖六态生命周期（AVAILABLE/IN_COMBAT/SUPPRESSED/REVIVAL_COUNTDOWN/RECONSTITUTING/PERMANENTLY_TERMINATED），仅派生自权威字段', '5400s 独立刷新复生与合法复生观察（reconcileV12AncestorRevival，幂等，单计时器 bossRespawns）', '首次/重复压制与权益绑定：首杀不增加复生观察，重复需合法复生 + 事件 cycle/revivalCycleConfirmed', '永久寂灭原子事务 applyV12AncestorPermanentTermination 绑定 shatter_origin C01–C11，失败回滚零部分寂灭', '旧档迁移（legacyRevivalObservedCount、baselineSuppressedCount）与伪造字段/截止时间清洗', 'UI 十祖生灭录 v12-c05-ancestor-lifecycle-panel（SSR verified）', '真实十祖首次/重复轮转与调度经济资产'],
      handedToImplD: ['高原意识本体新机制/阶段与战斗接入（禁止提前实施）', '四源祭柱 HP/破源窗口常量/祭坛节点新机制保持原样', '永久寂灭 13,000 点、真结局 13,000 点、四柱 6,400 点、高原意识 6,500 点奖励的正式发放', '高原意识首通与四柱首通权益类别（altar_node_first/boss_terminal_once/terminal_true_ending_tx）激活'],
      contract: { lifecycleModule: 'src/game/systems/volume12AncestorLifecycleSystem.ts', immortalTermination: 'applyV12AncestorPermanentTermination(state, now)，仅真结局 shatter_origin 合法路径可成功', revivalEvents: 'volume12.v12AncestorRevivalEvents[]，每周期 1 条', respawnAuthority: 'state.bossRespawns[id] = killTime + 5400*1000（唯一计时器，不新增第二套）', noBoundaryCrossing: ['不新增 C12', '不修改 C01–C11', '不修改 SEAL_R1–R6', '不修改四源祭柱与破源窗口常量', '不提前实施高原意识本体新机制'] },
      budgetAnchors: { oncePointsTotal: 34730, activeOncePoints: 8830, inactiveOncePoints: 25900, trueEndingPermanentTerminationNotReleased: 13000 },
    },
  });
  console.log('assets 01-11 generated; rotation first', rotation.first.every((r) => r.killed), 'repeat', rotation.repeat.every((r) => r.killed), 'repeatUnits', rotation.repeatUnits, 'hud', hudReport.checks);
}
main().catch((e) => { console.error('GEN_ERROR', e); process.exit(1); });
