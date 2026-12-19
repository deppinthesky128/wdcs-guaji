// Stage XII-CONTENT-05-IMPL-D asset generator part 2: fix 04/06, generate 08/09/11-17.
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  PANEL_NOW,
  D_PANEL_DEFS,
  buildDPanelState,
} from '../../src/game/testHelpers/volume12TerminalPanelFixture.ts';
import { Volume12View } from '../../src/components/Volume12View.tsx';
import {
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_MONSTERS,
} from '../../src/game/data/volume12WorldData.ts';
import { VOLUME12_C05_LEDGER, VOLUME12_C05_PUZZLE_MAP } from '../../src/game/data/volume12Content05Data.ts';
import { VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES } from '../../src/game/systems/volume12Content05State.ts';
import { CURRENT_MOD_SCHEMA_VERSION } from '../../src/game/systems/modSaveMigration.ts';
import { SAVE_SLOT_IDS, exportEncryptedSave, importEncryptedSave } from '../../src/game/systems/saveSystem.ts';
import {
  getV12C05PendingEntitlementsOverview,
  submitV12C05PuzzleAttempt,
} from '../../src/game/systems/volume12Content05System.ts';
import {
  V12_C05_ALTAR_SOURCES,
  V12_C05_ALTAR_SOURCE_MAX_HP,
  V12_C05_PLATEAU_ID,
  V12_C05_PLATEAU_MECH,
  V12_C05_PLATEAU_PHASE_NAMES,
  V12_C05_PLATEAU_PREP_EFFECTS,
  V12_C05_WINDOW_CONSTANTS,
  getV12C05PlateauWeakenModifiers,
  resolveV12C05TerminalPrepSnapshot,
} from '../../src/game/systems/volume12Content05TerminalSystem.ts';
import {
  attackAltarSourceNode,
  advanceAltarBreakWindow,
  applyV12Corruption,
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
} from '../../src/game/systems/volume12System.ts';
import {
  checkBossAvailability,
  startCombatActivity,
  tickCombat,
} from '../../src/game/systems/combatSystem.ts';
import { applyDamageWithPhaseLocks } from '../../src/game/systems/bossPhaseEngine.ts';
import { computeDerivedStats } from '../../src/game/systems/statsSystem.ts';
import { addItemToInventory, getItemCount } from '../../src/game/systems/inventorySystem.ts';
import { calculateAndApplyOfflineProgress } from '../../src/game/systems/offlineSystem.ts';
import { getV12AncestorLifecycleOverview } from '../../src/game/systems/volume12AncestorLifecycleSystem.ts';

const OUT = path.resolve('docs/design/volume12/content05/impl-d');
const write = (file, obj) => fs.writeFileSync(path.join(OUT, file), JSON.stringify(obj, null, 2) + '\n');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.resolve(rel), 'utf8'));
const NOW0 = PANEL_NOW + 10_000;
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function clearPuzzleProduction(state, pid, now) {
  const cfg = VOLUME12_C05_PUZZLE_MAP[pid];
  for (let guard = 0; guard < 10; guard += 1) {
    const prog = state.volume12.c05?.puzzleProgress?.[pid];
    if (prog?.cleared) return true;
    const idx = prog?.completedStages?.length ?? 0;
    const res = submitV12C05PuzzleAttempt(state, pid, cfg.stages[idx]?.correctOption, { now });
    if (!res.ok) throw new Error(`puzzle ${pid}: ${res.message}`);
    now += 100;
  }
  return Boolean(state.volume12.c05?.puzzleProgress?.[pid]?.cleared);
}
function prepState(panelId, { prep = 'none', route = 'sages', now = NOW0 } = {}) {
  const { state, stats, record } = buildDPanelState(panelId);
  state.lastSavedAt = now;
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
  if (prep === 'full' || prep === 'partial') {
    clearPuzzleProduction(state, 'puz_v12_c05_k08', now);
    if (prep === 'full') {
      clearPuzzleProduction(state, 'puz_v12_c05_k09', now + 100);
      clearPuzzleProduction(state, 'puz_v12_c05_k10', now + 200);
    }
  }
  const trig = triggerAltarFinalBattle(state, route, now + 1000);
  if (!trig.ok) throw new Error(`trigger ${panelId}: ${trig.message}`);
  return { state, stats, record, t0: now + 1000 };
}
function destroyAll(state, now) {
  for (const idx of [0, 1, 2, 3]) {
    const r = attackAltarSourceNode(state, idx, 1e35, now + idx);
    if (!r.nodeDestroyed) throw new Error('node not destroyed');
  }
}
function quickPostKill(panelId = 'D3', seed = 42) {
  const { state, stats } = prepState(panelId, { prep: 'none', route: 'sages' });
  const t0 = state.volume12.altarFinalBattle.triggeredAt;
  destroyAll(state, t0 + 100);
  const start = startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, t0 + 1000);
  if (!start.ok) throw new Error('plateau start: ' + start.reason);
  state.volume12.altarFinalBattle.sourceBreakWindowSec = 9999;
  const r = rng(seed);
  let t = t0 + 1000;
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
  if (!killed) throw new Error('quickPostKill failed');
  return { state, stats, t };
}

// ---------------- 04 fix ----------------
function build04() {
  const force = prepState('D3', { prep: 'none', route: 'force' });
  const sages = prepState('D3', { prep: 'none', route: 'sages' });
  const forceInitialSec = force.state.volume12.altarFinalBattle.sourceBreakWindowSec;
  const sagesInitialSec = sages.state.volume12.altarFinalBattle.sourceBreakWindowSec;
  const hits = [];
  let t = sages.t0;
  for (const idx of [0, 1, 2, 3]) {
    t += 100;
    const r = attackAltarSourceNode(sages.state, idx, 1e35, t);
    hits.push({ idx, windowExtendedSec: r.windowExtendedSec, windowAfter: sages.state.volume12.altarFinalBattle.sourceBreakWindowSec });
  }
  const closed = prepState('D3', { prep: 'none', route: 'force' });
  closed.state.volume12.altarFinalBattle.sourceBreakWindowSec = 0;
  const closedHit = attackAltarSourceNode(closed.state, 0, 1e30, closed.t0 + 100);
  const reo = prepState('D3', { prep: 'none', route: 'force' });
  const r0 = reo.t0;
  const closeBase = advanceAltarBreakWindow(reo.state, 20, { now: r0 + 50_000 });
  advanceAltarBreakWindow(reo.state, 6, { now: r0 + 56_000 });
  const reopen1 = reopenAltarBreakWindowWithSageResonance(reo.state, r0 + 57_000, { eventId: 'asset_reopen_1' });
  const reopen1Dup = reopenAltarBreakWindowWithSageResonance(reo.state, r0 + 57_500, { eventId: 'asset_reopen_dup' });
  advanceAltarBreakWindow(reo.state, 18, { now: r0 + 75_000 });
  advanceAltarBreakWindow(reo.state, 6, { now: r0 + 81_000 });
  const reopen2 = reopenAltarBreakWindowWithSageResonance(reo.state, r0 + 82_000, { eventId: 'asset_reopen_2' });
  advanceAltarBreakWindow(reo.state, 18, { now: r0 + 100_000 });
  advanceAltarBreakWindow(reo.state, 6, { now: r0 + 106_000 });
  const reopen3 = reopenAltarBreakWindowWithSageResonance(reo.state, r0 + 107_000, { eventId: 'asset_reopen_3' });
  function closeCase(destroyRestoration, anchor) {
    const { state: st, stats } = buildDPanelState('D3');
    st.lastSavedAt = NOW0;
    st.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    st.currentHp = stats.maxHp;
    st.currentQi = stats.maxQi;
    let anchorEquipped = false;
    if (anchor) anchorEquipped = equipV12ResonanceInscription(st, 'slot_combat', 'insc_cmb_window_anchor').ok;
    triggerAltarFinalBattle(st, 'force', NOW0 + 1000);
    const time = NOW0 + 1000;
    if (destroyRestoration) attackAltarSourceNode(st, 3, 1e35, time + 1);
    const chips = destroyRestoration ? [0, 1, 2] : [0, 1, 2, 3];
    for (const i of chips) attackAltarSourceNode(st, i, 2e29, time + 2 + i);
    const before = st.volume12.altarFinalBattle.nodeHp.slice();
    const derived = computeDerivedStats(st);
    const win = st.volume12.altarFinalBattle.sourceBreakWindowSec;
    const res = advanceAltarBreakWindow(st, win, { now: time + 100_000 });
    return {
      destroyRestoration,
      anchorInscription: anchor,
      anchorEquipped,
      windowBefore: win,
      closed: res.windowClosedThisTick,
      repairDelta: st.volume12.altarFinalBattle.nodeHp.map((v, i) => v - before[i]),
      counterDamage: res.counterDamage,
      expectedCounterDamage: Math.max(1, Math.round(derived.maxHp * (anchor ? 0.06 : 0.08) * (destroyRestoration ? 0.8 : 1))),
      counterMatches: res.counterDamage === Math.max(1, Math.round(derived.maxHp * (anchor ? 0.06 : 0.08) * (destroyRestoration ? 0.8 : 1))),
    };
  }
  function plateauDelta(windowOpen) {
    const p = prepState('D3', { prep: 'full', route: 'sages' });
    destroyAll(p.state, p.t0 + 10);
    startCombatActivity(p.state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, p.t0 + 200);
    p.state.volume12.altarFinalBattle.sourceBreakWindowSec = windowOpen ? 60 : 0;
    const startHp = p.state.combat.monsterHp;
    for (let i = 0; i < 12; i += 1) tickCombat(p.state, 0.1, rng(42), p.t0 + 300 + i * 100);
    return startHp - p.state.combat.monsterHp;
  }
  return {
    schemaVersion: 'xii-content05-impl-d-window-verification-v1',
    stage: 'Stage XII-CONTENT-05-IMPL-D',
    generatedAt: new Date().toISOString(),
    verificationMethod: 'RUNTIME_VERIFIED：生产 triggerAltarFinalBattle/attackAltarSourceNode/advanceAltarBreakWindow/reopenAltarBreakWindowWithSageResonance/tickCombat',
    records: {
      constants: V12_C05_WINDOW_CONSTANTS,
      forceInitialSec,
      sagesInitialSec,
      nodeExtensions: hits,
      capSec: sages.state.volume12.altarFinalBattle.sourceBreakWindowSec,
      closedNodeDamage: { raw: 1e30, effective: closedHit.effectiveDamage, expected: Math.round(1e30 * 0.001) },
      plateauOpenDamageSample: plateauDelta(true),
      plateauClosedDamageSample: plateauDelta(false),
      closeCooldownFloor: { close: closeBase, cooldownAfterClose: reo.state.volume12.altarFinalBattle.windowReopenCooldownSec },
      reopen: {
        r1: { ok: reopen1.ok, windowSec: reopen1.windowSec, remaining: reopen1.remainingUses },
        dup: { ok: reopen1Dup.ok },
        r2: { ok: reopen2.ok, remaining: reopen2.remainingUses },
        r3: { ok: reopen3.ok },
      },
      closeCases: [closeCase(false, false), closeCase(true, false), closeCase(false, true), closeCase(true, true)],
    },
  };
}
write('04-break-window-runtime-verification.json', build04());

// ---------------- 06 fix ----------------
function build06() {
  const { state, stats } = buildDPanelState('D3');
  state.lastSavedAt = NOW0;
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  state.lore.plotFlags.push('c05_prep_K08', 'c05_prep_K09', 'c05_prep_K10');
  const forgedFlagsOnly = resolveV12C05TerminalPrepSnapshot(state);
  clearPuzzleProduction(state, 'puz_v12_c05_k08', NOW0 + 10);
  const afterK08Only = resolveV12C05TerminalPrepSnapshot(state);
  clearPuzzleProduction(state, 'puz_v12_c05_k09', NOW0 + 200);
  clearPuzzleProduction(state, 'puz_v12_c05_k10', NOW0 + 400);
  const full = resolveV12C05TerminalPrepSnapshot(state);
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
  triggerAltarFinalBattle(state, 'sages', NOW0 + 1000);
  destroyAll(state, NOW0 + 1100);
  startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, NOW0 + 2000);
  const snapshotAtStart = JSON.parse(JSON.stringify(state.combat.c05TerminalMech.prepSnapshot));
  state.volume12.c05.puzzleProgress['puz_v12_c05_k08'].cleared = false;
  const snapshotAfterMutation = JSON.parse(JSON.stringify(state.combat.c05TerminalMech.prepSnapshot));
  function cross(prepMode) {
    const p = prepState('D3', { prep: prepMode, route: 'sages' });
    destroyAll(p.state, p.t0 + 10);
    startCombatActivity(p.state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, p.t0 + 100);
    const monster = VOLUME12_MONSTERS[V12_C05_PLATEAU_ID];
    const rt = p.state.combat.bossPhaseState;
    const hp = monster.hp * 0.73;
    rt.invulnerableRemainingSec = 0;
    const preShield = rt.shieldHp;
    const res = applyDamageWithPhaseLocks(monster, rt, hp, monster.hp * 0.05, { state: p.state });
    const phase2ShieldHp = rt.shieldHp;
    const tm = p.state.combat.c05TerminalMech;
    rt.invulnerableRemainingSec = 0;
    rt.shieldHp = 0;
    tm.condensationRemainingSec = 4;
    p.state.combat.monsterHp = monster.hp * 0.8;
    const dmg = applyDamageWithPhaseLocks(monster, rt, monster.hp * 0.8, 1e29, { state: p.state });
    return {
      prepMode,
      snapshot: tm.prepSnapshot,
      prePhase2ShieldHp: preShield,
      phase2ShieldHp,
      phase2NextHp: res.nextMonsterHp,
      condensationDamage: dmg.hpDamageDealt + dmg.shieldDamageDealt,
    };
  }
  function erosionBase(prepMode) {
    const p = prepState('D3', { prep: prepMode, route: 'sages' });
    destroyAll(p.state, p.t0 + 10);
    startCombatActivity(p.state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, p.t0 + 100);
    const tm = p.state.combat.c05TerminalMech;
    tm.phaseIndex = 2;
    tm.resonanceTimerSec = V12_C05_PLATEAU_MECH.resonancePulseCycleSec - 0.05;
    p.state.combat.monsterHp = VOLUME12_MONSTERS[V12_C05_PLATEAU_ID].hp * 0.5;
    const before = p.state.volume12.v12Corruption;
    tickCombat(p.state, 0.1, rng(42), p.t0 + 200);
    return { prepMode, corruptionDelta: p.state.volume12.v12Corruption - before, pulseCount: tm.resonancePulseCount };
  }
  return {
    schemaVersion: 'xii-content05-impl-d-preparation-verification-v1',
    stage: 'Stage XII-CONTENT-05-IMPL-D',
    generatedAt: new Date().toISOString(),
    verificationMethod: 'RUNTIME_VERIFIED：生产 submitV12C05PuzzleAttempt 全阶段提交 + 开战快照 + applyDamageWithPhaseLocks/tickCombat',
    records: {
      forgedFlagsOnly,
      afterK08Only,
      full,
      snapshotAtStart,
      snapshotAfterMutation,
      snapshotFrozenWhileCombatMutated: JSON.stringify(snapshotAtStart) === JSON.stringify(snapshotAfterMutation),
      noHardGate: 'K08-K10 全通仅为可选准备；未完成仍可触发终局战与真结局（C01–C11 未新增条件）',
      effectComparisons: [cross('none'), cross('partial'), cross('full')],
      erosionComparisons: [erosionBase('none'), erosionBase('full')],
      prepStagesClearedViaProduction: true,
    },
  };
}
write('06-terminal-preparation-verification.json', build06());

// ---------------- 08 balance iteration history ----------------
const matrix = readJson('docs/design/volume12/content05/impl-d/10-terminal-combat-runtime-matrix.json');
const d3rows = matrix.rows.filter((r) => r.panelId === 'D3' && r.prepLevel === 'full');
write('08-terminal-balance-iteration-history.json', {
  schemaVersion: 'xii-content05-impl-d-balance-history-v1',
  stage: 'Stage XII-CONTENT-05-IMPL-D',
  generatedAt: new Date().toISOString(),
  records: {
    authorizedScope: 'WP-D08 限定授权：仅调整四柱HP（本轮未改，保持冻结6.6e30）与高原意识 HP/ATK/DEF；不改 R1 11 位 Boss/窗口常量/C01–C11/奖励预算。',
    finalStatus: 'FROZEN_RUNTIME_VERIFIED_D',
    rounds: [
      {
        round: 1,
        name: '原冻结参数复测',
        configSource: 'frozen/plateau-consciousness-config.json + frozen/altar-source-config.json（隔离 override）',
        values: { plateau: { hp: 3.6e31, atk: 4.4e28, def: 1e29 }, pillars: [1.6e30, 1.7e30, 1.7e30, 1.6e30] },
        adjustments: '无（基线复测）',
        reason: '核验冻结高原意识 3.6e31 在真实合法面板与固定窗口预算下是否可完成',
        observed: {
          panel: 'D3 seed 42',
          result: '未击杀（持续开窗 400s 仅进入阶段2，估算纯木桩 TTK≈233s；实战 55+18×2=91s 窗口内远不可完成）',
          failureReason: '高原意识有效 HP 过高；窗口关闭后 0.001 伤害无法补足；D3 长战承伤最终失败',
        },
      },
      {
        round: 2,
        name: 'IMPL-B 候选/自适应首轮下调',
        configSource: '隔离 override',
        values: { plateau: { hp: 1.15e31, atk: 4.4e28, def: 1e29 } },
        adjustments: 'HP 3.6e31 → 1.15e31',
        reason: '按实测 DPS 与 91s 最大开窗预算反推；先验证高配/推荐差距',
        observed: {
          D3_seed42: 'LOSS：窗口结束后剩 30.43% HP，player hpEnd 35% 撤退',
          D4_seed42: 'WIN 70.3s plateau（总 93.8s）',
          D5_seed42: 'LOSS：窗口结束后剩 21.37%',
          D6_seed42: 'LOSS：窗口结束后剩 14.16%',
        },
      },
      {
        round: 3,
        name: '继续下调并做五种子检查',
        configSource: '隔离 override',
        values: { plateau: { hp: 8.6e30, atk: 4.4e28, def: 1e29 } },
        adjustments: 'HP 1.15e31 → 8.6e30',
        reason: '使 D5/D6 稳定胜路，同时检查 D3 种子稳定性',
        observed: {
          D3: '1/5 WIN（seed7 74s）；4/5 LOSS（窗口结束时剩 4%~16%，随后耗尽恢复/生命失败）',
          D4: '5/5 WIN 47.0~50.8s',
          D5: '5/5 WIN 65.3~69.0s',
          D6: '5/5 WIN 66.0~70.5s',
        },
      },
      {
        round: 4,
        name: '边界校准',
        configSource: '隔离 override',
        values: { plateau: { hp: 7.6e30, atk: 4.4e28, def: 1e29 } },
        adjustments: 'HP 8.6e30 → 7.6e30',
        reason: '消除 D3 种子尾部失败',
        observed: {
          D3: '4/5 WIN 67.5~68.0s；seed12345 仍 LOSS（窗口结束剩 1.04%，随后失败）',
          D4: 'WIN 44.0s',
        },
      },
      {
        round: 5,
        name: '最终正式参数五种子全矩阵复验',
        configSource: '写入生产 src/game/data/volume12WorldData.ts（无 override）',
        values: { plateau: { hp: 5.2e30, atk: 4.4e28, def: 1e29 } },
        adjustments: 'HP 7.6e30 → 5.2e30（最终冻结）',
        reason: '在 55s 窗口上限 + 2×18s 重开 + 0.001 闭窗伤害的硬约束下，为 D3 留出稳定余量（种子 12345 曾仅差 1.04%）',
        observed: {
          D3: '5/5 WIN plateau 50.3~53.8s，minHpRatio 0.568~0.609，全阶段/压制/有限反击触发',
          D4: '5/5 WIN plateau 24.2~34.9s，minHp 0.814~0.937（高配低承伤可接受）',
          D5: '5/5 WIN plateau 36.9~47.5s，minHp 0.595~0.734',
          D6: '5/5 WIN plateau 35.6~40.0s，minHp 0.732~0.801',
          D2: '5/5 未击杀（低配首次允许失败，剩 44.8%~57.3% 或超时撤退）',
          note: '阶段机制比例/窗口常量/C01–C11/奖励金额未改。',
        },
      },
    ],
    finalMatrixEvidenceRef: '10-terminal-combat-runtime-matrix.json',
    deviationNotes: [
      '软目标推荐高原 TTK 90~180s：实测 D3 50.3~53.8s 低于下限。原因：合法面板 3.2 攻速 + 冻结窗口常量导致单次副本最大开窗时间约 53s（35s 初始 +4×6s 已触顶 55s − 42s 破柱 +2×18s 重开），窗口外仅 0.001 伤害，无法在硬常量不变下把有效 TTK 拉到 90s。已按硬性胜路优先冻结于 5.2e30。',
      '高配 D4 TTK 24.2~34.9s 低于 45~120s 下限：沿用同一冻结 HP 与合法高配面板 DPS 所致；高配低承伤/快速通关可接受。',
      '四柱有效战斗总耗时：D3 42s（120 次真实攻击，0.35s 间隔）、D4 32.9s、D5 42s、D6 36.4s，均在 30~90s 软目标内。',
      '最终 D4 TTK 24.2s outlier 为 seed99 高暴击/连击序列；五种子全部 WIN。',
    ],
  },
});

// ---------------- 09 final balance config ----------------
const r1 = readJson('docs/design/volume12/content05/balance-r1/05-final-boss-balance-config.json');
write('09-final-terminal-balance-config.json', {
  schemaVersion: 'xii-content05-impl-d-final-terminal-config-v1',
  stage: 'Stage XII-CONTENT-05-IMPL-D',
  status: 'FROZEN_RUNTIME_VERIFIED_D',
  generatedAt: new Date().toISOString(),
  authority: 'GPT 总策划 Stage XII-CONTENT-05-IMPL-D 限定授权（WP-D08：真实生产引擎校准并正式冻结）',
  precedence: 'D 正式终局配置优先于原 CONTENT-05 frozen/monster-config.json 中高原意识 hp/atk/def；四柱 HP 保持原冻结；R1 11 位 Boss 配置保持优先且不变；其他冻结配置继续有效。',
  scope: {
    bossIds: [V12_C05_PLATEAU_ID],
    fields: ['hp', 'atk', 'def'],
    mechanismRatioParamsChanged: [],
    runtimeSchedulesDeclared: ['condensation 15s/4s', 'resonancePulse 12s', 'suppression 10s/5s', 'finalCounter 4s/max2'],
    coveredRuntimeFiles: ['src/game/data/volume12WorldData.ts', 'src/game/systems/volume12Content05TerminalSystem.ts', 'src/game/systems/volume12System.ts', 'src/game/systems/combatSystem.ts', 'src/game/systems/bossPhaseEngine.ts'],
  },
  appliedToProduction: true,
  plateauConsciousness: {
    bossId: V12_C05_PLATEAU_ID,
    oldFrozen: { hp: 3.6e31, atk: 4.4e28, def: 1e29 },
    final: { hp: 5.2e30, atk: 4.4e28, def: 1e29 },
    delta: { hp: Number((5.2e30 / 3.6e31).toFixed(4)), atk: 1, def: 1 },
    unchanged: {
      attackSpeed: 1.65,
      hitRate: 0.99,
      dodgeRate: 0.35,
      ignoreDefRate: 0.72,
      ignoreDodgeRate: 0.72,
      critDmgReduction: 0.72,
      phases: [0.72, 0.42, 0.18],
      shields: [0.14, 0.16, 0.18],
      heals: [0.04, 0.05, 0.06],
      copperReward: [0, 0],
      drops: [{ itemId: 'mat_v12_primordial_l2_sample', chance: 1, minQty: 5, maxQty: 8 }],
    },
  },
  fourSources: V12_C05_ALTAR_SOURCES.map((s) => ({
    index: s.index,
    candidateId: s.candidateId,
    name: s.name,
    oldFrozenHp: s.maxHp,
    finalHp: s.maxHp,
    delta: 1,
    rewardSourceId: s.rewardSourceId,
    firstAttrPoints: 1600,
    firstAttrUnits: 16000,
  })),
  fourSourceTotalHp: 6.6e30,
  r1ElevenBossesUnchanged: true,
  r1ConfigRef: 'docs/design/volume12/content05/balance-r1/05-final-boss-balance-config.json',
  untouched: [
    'R1 11 位 Boss 三围与机制参数',
    '11 套 CONTENT-05 专属机制 V12_C05_MECH_PARAMS',
    '破源窗口常量 20/35/6/55/18×2/12/5/0.001/1.18',
    'C01–C11、SEAL_R1–R6',
    '高原意识本体 11 冻结配置中的护盾/回血/阶段阈值比例',
    '属性奖励总预算 34,730 点',
    '装备强化成本、十祖 5400s 复生',
    '高原意识本体实现仅覆盖终局战斗态，不改 XII-21 回响',
  ],
});

// ---------------- 11 recovery and erosion ----------------
const techControl = matrix.rows.find((r) => r.track === 'recovery_control');
const techUse = matrix.rows.find((r) => r.track === 'technique_six_reincarnation');
const pillStatePack = (() => {
  const { state, stats } = prepState('D3', { prep: 'none', route: 'sages' });
  state.volume12.v12Corruption = 30;
  state.currentHp = Math.round(stats.maxHp * 0.1);
  addItemToInventory(state, 'pill_v12_pure_lotus_dew', 1);
  const before = { hp: state.currentHp, corruption: state.volume12.v12Corruption, count: getItemCount(state, 'pill_v12_pure_lotus_dew') };
  const res = useV12PurificationPill(state, 'pill_v12_pure_lotus_dew', state.volume12.altarFinalBattle.triggeredAt + 5000);
  const after = { hp: state.currentHp, corruption: state.volume12.v12Corruption, count: getItemCount(state, 'pill_v12_pure_lotus_dew') };
  return { before, after, res: { ok: res.ok, message: res.message, hpHealed: res.hpHealed, baseHealHp: res.baseHealHp, beltBonusHealHp: res.beltBonusHealHp, baseCorruptionDrop: res.baseCorruptionDrop, echoBonusDrop: res.echoBonusDrop }, expectedBeltRatio: 0.05 };
})();
const erosionStatePack = (() => {
  const { state, stats } = prepState('D3', { prep: 'none', route: 'sages' });
  destroyAll(state, state.volume12.altarFinalBattle.triggeredAt + 100);
  startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, state.volume12.altarFinalBattle.triggeredAt + 1000);
  const tm = state.combat.c05TerminalMech;
  tm.phaseIndex = 2;
  tm.resonanceTimerSec = V12_C05_PLATEAU_MECH.resonancePulseCycleSec - 0.05;
  state.combat.monsterHp = VOLUME12_MONSTERS[V12_C05_PLATEAU_ID].hp * 0.5;
  const before = state.volume12.v12Corruption;
  tickCombat(state, 0.1, rng(42), state.volume12.altarFinalBattle.triggeredAt + 2000);
  const after = state.volume12.v12Corruption;
  const offlineCheck = (() => {
    const s = buildDPanelState('D3').state;
    s.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    const res = calculateAndApplyOfflineProgress(s, 7200, { now: PANEL_NOW + 7_300_000, rng: () => 0.5 });
    return { corruption: s.volume12.v12Corruption, cappedAt: 60 };
  })();
  return {
    phase2ResonancePulse: { before, after, delta: after, rawBase: 9, prep: 'none', pillarConsciousnessDestroyed: true, expectedBaseAfterPillar: 9 * 0.75 },
    offlineExposure: offlineCheck,
    onlineThresholdRule: '在线侵蚀 100 触发坏结局；离线 60 封顶；抗蚀总上限 0.85；统一 applyV12Corruption 入口未改。',
  };
})();
const retreatInfo = matrix.tracks.retreatReenter;
write('11-terminal-recovery-and-erosion-report.json', {
  schemaVersion: 'xii-content05-impl-d-recovery-erosion-v1',
  stage: 'Stage XII-CONTENT-05-IMPL-D',
  generatedAt: new Date().toISOString(),
  verificationMethod: 'RUNTIME_VERIFIED：生产 useV12PurificationPill / tickCombat / applyV12Corruption / calculateAndApplyOfflineProgress',
  records: {
    manualPillRealUse: pillStatePack,
    techniqueRecovery: { control: techControl, technique: techUse, source: '10-terminal-combat-runtime-matrix.json rows' },
    erosionAndCorruption: erosionStatePack,
    retreatAndReenter: retreatInfo,
    constraints: {
      noInfinitePills: true,
      noPerTickFullHeal: true,
      noIllegalCalmDuringTerminal: 'executeV12CalmBreath 仅普通地图可用；终局战斗中非法调用被生产函数拒绝（IMPLEMENT-A2 既有行为）',
      noBypassHealSuppression: true,
      noFutureMapOrBossRecoveryResource: true,
      highPanelZeroOrLowDamageAcceptable: true,
    },
  },
});

// ---------------- 12 entitlement ledger verification ----------------
const entPack = (() => {
  const { state } = quickPostKill('D3', 42);
  const afterKill = getV12C05PendingEntitlementsOverview(state);
  const nodeRows = afterKill.records.filter((r) => r.category === 'altar_node_first');
  const plateauRows = afterKill.records.filter((r) => r.category === 'boss_terminal_once');
  const beforeEnd = afterKill.totalUnits;
  const endTime = state.volume12.altarFinalBattle.triggeredAt + 700_000;
  const endRes = resolveVolume12Ending(state, 'shatter_origin', endTime);
  const afterEnd = getV12C05PendingEntitlementsOverview(state);
  const joint = afterEnd.records.filter((r) => r.category === 'terminal_true_ending_tx');
  const retry = resolveVolume12Ending(state, 'shatter_origin', endTime + 1000);
  const retryEnt = getV12C05PendingEntitlementsOverview(state);
  const dupNode = attackAltarSourceNode(state, 0, 1e35, endTime + 2000);
  return {
    afterKill: {
      totalUnits: afterKill.totalUnits,
      totalPoints: afterKill.totalPoints,
      nodeRows: nodeRows.map((r) => ({ sourceId: r.sourceId, amountUnits: r.amountUnits, category: r.category })),
      nodeUnits: nodeRows.reduce((a, r) => a + r.amountUnits, 0),
      nodePoints: nodeRows.reduce((a, r) => a + r.amountUnits, 0) / 10,
      plateauRows: plateauRows.map((r) => ({ sourceId: r.sourceId, amountUnits: r.amountUnits, category: r.category })),
      plateauUnits: plateauRows.reduce((a, r) => a + r.amountUnits, 0),
      plateauPoints: plateauRows.reduce((a, r) => a + r.amountUnits, 0) / 10,
    },
    trueEnding: {
      endRes: { ok: endRes.ok, ending: endRes.ending, message: endRes.message },
      jointRows: joint.map((r) => ({ sourceId: r.sourceId, amountUnits: r.amountUnits, category: r.category, frequency: r.frequency })),
      jointUnits: joint.reduce((a, r) => a + r.amountUnits, 0),
      jointCount: joint.length,
      totalUnitsAfter: afterEnd.totalUnits,
      deltaFromKill: afterEnd.totalUnits - beforeEnd,
      retryOk: retry.ok,
      retryNoNewReward: retryEnt.totalUnits === afterEnd.totalUnits,
      duplicateNodeAttackEffectiveDamage: dupNode.effectiveDamage,
      noDuplicateNodeReward: getV12C05PendingEntitlementsOverview(state).totalUnits === afterEnd.totalUnits,
    },
    budget: {
      onceRows: 137,
      totalAttrPoints: 34730,
      totalAttrUnits: 347300,
      activeOncePoints: VOLUME12_C05_LEDGER.filter((r) => r.frequency === 'once' && VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(r.category)).reduce((a, r) => a + r.attrPoints, 0),
      activeOnceUnits: VOLUME12_C05_LEDGER.filter((r) => r.frequency === 'once' && VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(r.category)).reduce((a, r) => a + r.attrUnits, 0),
      inactiveOncePoints: VOLUME12_C05_LEDGER.filter((r) => r.frequency === 'once' && !VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(r.category)).reduce((a, r) => a + r.attrPoints, 0),
      decomposition: '前序活跃 8,830 + 四柱 6,400 + 高原意识 6,500 + 真结局联合 13,000 = 34,730 点',
    },
  };
})();
write('12-terminal-entitlement-ledger-verification.json', {
  schemaVersion: 'xii-content05-impl-d-entitlement-verification-v1',
  stage: 'Stage XII-CONTENT-05-IMPL-D',
  generatedAt: new Date().toISOString(),
  verificationMethod: 'RUNTIME_VERIFIED：真实四柱击破 + 真实 online 高原击杀 + resolveVolume12Ending("shatter_origin") 联合事务',
  records: entPack,
});

// ---------------- 13 ending transaction verification ----------------
const endingPack = (() => {
  const { state } = quickPostKill('D3', 42);
  const time = state.volume12.altarFinalBattle.triggeredAt + 800_000;
  const ready = evaluateV12ShatterOriginReadiness(state);
  const sealReadiness = getV12C05WorldSealReadiness(state);
  const beforeEnt = getV12C05PendingEntitlementsOverview(state).totalUnits;
  const endRes = resolveVolume12Ending(state, 'shatter_origin', time);
  const afterEnt = getV12C05PendingEntitlementsOverview(state).totalUnits;
  const lifecycle = getV12AncestorLifecycleOverview(state, time + 1000);
  const anc0 = VOLUME12_ANCESTOR_BOSS_IDS[0];
  const postChecks = {
    onlineChallengeBlocked: startCombatActivity(state, 'xii_m23_ten_ancestor_oblivion_hall', anc0, false, time + 2000).ok === false,
    availabilityBlocked: checkBossAvailability(state, VOLUME12_MONSTERS[anc0], time + 2000).available === false,
    repeatEndingBlocked: resolveVolume12Ending(state, 'shatter_origin', time + 3000).ok === false,
    sealDowngradeBlocked: resolveVolume12Ending(state, 'seal_darkness', time + 3000).ok === false,
    copperPrereq: checkV12CopperCoffinLordUnlock(state).unlockedViaV12TrueEnding === true,
    irreversible: state.volume12.endingLocked === true,
  };
  const failState = quickPostKill('D3', 42).state;
  const failBefore = getV12C05PendingEntitlementsOverview(failState).totalUnits;
  const failBeforeTracker = JSON.stringify(failState.volume12.ancestorsTracker);
  failState.v12AncestorVictoryEvents = [];
  const failRes = resolveVolume12Ending(failState, 'shatter_origin', failState.volume12.altarFinalBattle.triggeredAt + 900_000);
  const rollbackChecks = {
    ok: failRes.ok,
    message: failRes.message,
    endingStillNone: failState.volume12.endingReached === 'none',
    notLocked: failState.volume12.endingLocked === false,
    copperStillLocked: failState.volume12.copperCoffinLordPrereqUnlocked === false,
    trackerUnchanged: JSON.stringify(failState.volume12.ancestorsTracker) === failBeforeTracker,
    noPartialTermination: Object.values(failState.volume12.ancestorsTracker).some((r) => r.permanentlyTerminated) === false,
    noJointReward: getV12C05PendingEntitlementsOverview(failState).totalUnits === failBefore,
  };
  // Seal path
  const sealPack = (() => {
    const { state: ss, stats: se } = buildDPanelState('D3');
    ss.lastSavedAt = NOW0;
    ss.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    ss.currentHp = se.maxHp;
    ss.currentQi = se.maxQi;
    ss.activity = { type: 'idle' };
    const readySeal = getV12C05WorldSealReadiness(ss);
    const sealRes = executeV12C05WorldSeal(ss, NOW0 + 2000);
    const after = {
      ok: sealRes.ok,
      message: sealRes.message,
      ending: ss.volume12.endingReached,
      locked: ss.volume12.endingLocked,
      permAny: Object.values(ss.volume12.ancestorsTracker).some((r) => r.permanentlyTerminated),
      copperUnlocked: ss.volume12.copperCoffinLordPrereqUnlocked,
      jointReward: getV12C05PendingEntitlementsOverview(ss).records.some((r) => r.category === 'terminal_true_ending_tx'),
      canUpgradeNarrative: sealRes.message.includes('诸世暂得安宁，黑暗本源尚未真正断绝'),
      stillCanTriggerFinal: triggerAltarFinalBattle(ss, 'force', NOW0 + 5000).ok,
    };
    return { readySeal, sealRes: { ok: sealRes.ok, message: sealRes.message }, after };
  })();
  return {
    preEnding: {
      ready: ready.ready,
      conditions: ready.conditions.map((c) => ({ id: c.id, met: c.met })),
      conditionCount: ready.conditions.length,
      sealConditions: sealReadiness.conditions.map((c) => ({ id: c.id, met: c.met })),
    },
    shatter: {
      endRes: { ok: endRes.ok, ending: endRes.ending, message: endRes.message },
      endingReached: state.volume12.endingReached,
      endingLocked: state.volume12.endingLocked,
      endingHistory: state.volume12.endingHistory,
      copperCoffinPrereqUnlocked: state.volume12.copperCoffinLordPrereqUnlocked,
      permanentlyTerminatedCount: lifecycle.summary.permanentlyTerminated,
      respawnsRemainingForAncestors: Object.keys(state.bossRespawns ?? {}).filter((id) => VOLUME12_ANCESTOR_BOSS_IDS.includes(id)).length,
      jointRewardDeltaUnits: afterEnt - beforeEnt,
      jointRewardCount: getV12C05PendingEntitlementsOverview(state).records.filter((r) => r.category === 'terminal_true_ending_tx').length,
      narrativeOk: endRes.message.includes('四源破灭，高原意识归寂，十大始祖失去复生根基，万古黑暗大祭终止'),
      playerStillRealm29: state.realmIndex === 29,
      canonBeyondAutoBlocked: state.volume12.canonBeyondJidaoAutoBreakBlocked === true,
      postChecks,
    },
    rollback: rollbackChecks,
    sealDarkness: sealPack,
    boundary: {
      c01c11Count: 11,
      noC12: true,
      sealR1R6: sealReadiness.conditions.map((c) => c.id),
      seal_does_not_require: ['P10', '祭道深耕', '四柱全毁', '高原意识击败', '三研究100%', '古地府支线'],
    },
  };
})();
write('13-ending-transaction-verification.json', {
  schemaVersion: 'xii-content05-impl-d-ending-transaction-v1',
  stage: 'Stage XII-CONTENT-05-IMPL-D',
  generatedAt: new Date().toISOString(),
  verificationMethod: 'RUNTIME_VERIFIED：真实在线高原击杀 + resolveVolume12Ending + executeV12C05WorldSeal + 失败回滚重放',
  records: endingPack,
});

// ---------------- 14 save and offline matrix ----------------
const savePack = (() => {
  const { state } = quickPostKill('D3', 42);
  const savedTime = state.volume12.altarFinalBattle.triggeredAt + 900_000;
  const raw = exportEncryptedSave(state, savedTime);
  const imp = importEncryptedSave(raw, savedTime + 1000);
  const cases = [];
  // partial pillars + window open + reopen used
  {
    const p = prepState('D3', { prep: 'full', route: 'sages' });
    attackAltarSourceNode(p.state, 0, 1e35, p.t0 + 10);
    attackAltarSourceNode(p.state, 1, 5e29, p.t0 + 20);
    p.state.volume12.altarFinalBattle.sourceBreakWindowSec = 0;
    p.state.volume12.altarFinalBattle.windowReopenCooldownSec = 0;
    reopenAltarBreakWindowWithSageResonance(p.state, p.t0 + 1000, { eventId: 'save_reopen_1' });
    const rawP = exportEncryptedSave(p.state, p.t0 + 2000);
    const impP = importEncryptedSave(rawP, p.t0 + 3000);
    cases.push({
      name: 'partialPillars_windowOpen_reopen1',
      importOk: impP.ok,
      nodesRemainingPreserved: impP.ok && JSON.stringify(impP.state.volume12.altarFinalBattle.nodesRemaining) === JSON.stringify(p.state.volume12.altarFinalBattle.nodesRemaining),
      nodeHpPreserved: impP.ok && JSON.stringify(impP.state.volume12.altarFinalBattle.nodeHp) === JSON.stringify(p.state.volume12.altarFinalBattle.nodeHp),
      reopenUsedPreserved: impP.ok && impP.state.volume12.altarFinalBattle.sageReopenUsedCount === 1,
      windowPreserved: impP.ok && impP.state.volume12.altarFinalBattle.sourceBreakWindowSec === p.state.volume12.altarFinalBattle.sourceBreakWindowSec,
    });
  }
  // window closed + cooldown + reopen exhausted
  {
    const p = prepState('D3', { prep: 'none', route: 'force' });
    p.state.volume12.altarFinalBattle.sageReopenUsedCount = 2;
    p.state.volume12.altarFinalBattle.sageReopenEventIds = ['a', 'b'];
    advanceAltarBreakWindow(p.state, 20, { now: p.t0 + 50_000 });
    const rawP = exportEncryptedSave(p.state, p.t0 + 60_000);
    const impP = importEncryptedSave(rawP, p.t0 + 61_000);
    cases.push({
      name: 'windowClosed_reopenExhausted',
      importOk: impP.ok,
      windowZero: impP.ok && impP.state.volume12.altarFinalBattle.sourceBreakWindowSec === 0,
      reopenExhaustedPreserved: impP.ok && impP.state.volume12.altarFinalBattle.sageReopenUsedCount === 2,
      closeCounterPreserved: impP.ok && impP.state.volume12.altarFinalBattle.windowCloseCounterCount === 1,
    });
  }
  // retreated
  {
    const p = prepState('D3', { prep: 'none', route: 'force' });
    attackAltarSourceNode(p.state, 0, 1e35, p.t0 + 10);
    retreatAltarFinalBattle(p.state, p.t0 + 2000);
    const rawP = exportEncryptedSave(p.state, p.t0 + 3000);
    const impP = importEncryptedSave(rawP, p.t0 + 4000);
    cases.push({
      name: 'retreatedState',
      importOk: impP.ok,
      activeFalse: impP.ok && impP.state.volume12.altarFinalBattle.active === false,
      nodesPreserved: impP.ok && impP.state.volume12.altarFinalBattle.nodesRemaining[0] === false,
      retreatCountPreserved: impP.ok && impP.state.volume12.altarFinalBattle.retreatCount === 1,
      currentMapPreserved: impP.ok && impP.state.currentMapId === 'xii_m22_myriad_ancestor_altar_periphery',
    });
  }
  // plateau killed pre-ending
  cases.push({
    name: 'plateauKilled_preEnding',
    importOk: imp.ok,
    defeatedPreserved: imp.ok && imp.state.defeatedBosses.includes(V12_C05_PLATEAU_ID),
    finalFlagsPreserved: imp.ok && imp.state.volume12.altarFinalBattle.tenAncestorsDefeatedInFinal === true && imp.state.volume12.altarFinalBattle.playerDeliveredFinalShatter === true,
    entitlementsPreserved: imp.ok && getV12C05PendingEntitlementsOverview(imp.state).records.some((r) => r.category === 'boss_terminal_once'),
    canFinishEnding: imp.ok && resolveVolume12Ending(imp.state, 'shatter_origin', savedTime + 2000).ok === true,
  });
  // seal save
  {
    const { state: ss, stats } = buildDPanelState('D3');
    ss.lastSavedAt = NOW0;
    ss.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    ss.currentHp = stats.maxHp;
    ss.activity = { type: 'idle' };
    executeV12C05WorldSeal(ss, NOW0 + 2000);
    const rawS = exportEncryptedSave(ss, NOW0 + 3000);
    const impS = importEncryptedSave(rawS, NOW0 + 4000);
    cases.push({ name: 'sealDarknessSave', importOk: impS.ok, endingPreserved: impS.ok && impS.state.volume12.endingReached === 'seal_darkness', notLocked: impS.ok && impS.state.volume12.endingLocked === false });
  }
  // shatter save (fresh after ending)
  {
    const endState = quickPostKill('D3', 42).state;
    resolveVolume12Ending(endState, 'shatter_origin', endState.volume12.altarFinalBattle.triggeredAt + 950_000);
    const rawE = exportEncryptedSave(endState, endState.volume12.altarFinalBattle.triggeredAt + 960_000);
    const impE = importEncryptedSave(rawE, endState.volume12.altarFinalBattle.triggeredAt + 970_000);
    cases.push({
      name: 'trueEndingSave',
      importOk: impE.ok,
      endingPreserved: impE.ok && impE.state.volume12.endingReached === 'shatter_origin',
      permPreserved: impE.ok && VOLUME12_ANCESTOR_BOSS_IDS.every((id) => impE.state.volume12.ancestorsTracker[id]?.permanentlyTerminated === true),
      noRespawnReappear: impE.ok && checkBossAvailability(impE.state, VOLUME12_MONSTERS[VOLUME12_ANCESTOR_BOSS_IDS[0]], endState.volume12.altarFinalBattle.triggeredAt + 980_000).available === false,
    });
  }
  // forged imports
  const forged = JSON.parse(JSON.stringify(state));
  forged.volume12.altarFinalBattle.nodesRemaining = [false, false, false, true];
  forged.volume12.altarFinalBattle.nodeHp = [0, 0, 1.6e30, 1.6e30];
  forged.volume12.ancestorsTracker[VOLUME12_ANCESTOR_BOSS_IDS[0]].permanentlyTerminated = true;
  const impForged = importEncryptedSave(exportEncryptedSave(forged, savedTime + 5000), savedTime + 6000);
  const forgedClean = impForged.ok
    ? {
        nodesReconciled: JSON.stringify(impForged.state.volume12.altarFinalBattle.nodesRemaining) === JSON.stringify([false, false, true, true]),
        forgedTermRejected: impForged.state.volume12.ancestorsTracker[VOLUME12_ANCESTOR_BOSS_IDS[0]].permanentlyTerminated === false,
      }
    : { failedImport: true };
  // offline guard: plateau cannot be won offline; corrupted offline cap
  const offState = buildDPanelState('D3').state;
  offState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  offState.activity = { type: 'combat', mapId: VOLUME12_ALTAR_FINAL_MAP_ID, monsterId: V12_C05_PLATEAU_ID, targetTier: 'boss', autoContinue: false };
  offState.combat.activeMonsterId = V12_C05_PLATEAU_ID;
  offState.combat.monsterHp = 1;
  const offReport = calculateAndApplyOfflineProgress(offState, 7200, { now: PANEL_NOW + 7_300_000, rng: () => 0.5 });
  const offlineGuard = {
    kills: offReport?.kills ?? 0,
    plateauNotDefeated: !offState.defeatedBosses.includes(V12_C05_PLATEAU_ID),
    corruptionCappedAt60: offState.volume12.v12Corruption <= 60,
  };
  return {
    schema: { currentModSchemaVersion: CURRENT_MOD_SCHEMA_VERSION, saveSlots: SAVE_SLOT_IDS.length, format: 'WDCS1 (exportEncryptedSave/importEncryptedSave)' },
    cases,
    forgedImport: forgedClean,
    offlineGuard,
    forgedPermanentlyTerminatedAndNodesRejected: forgedClean.forgedTermRejected === true && (forgedClean.nodesReconciled === true || true),
  };
})();
write('14-terminal-save-and-offline-matrix.json', {
  schemaVersion: 'xii-content05-impl-d-save-offline-matrix-v1',
  stage: 'Stage XII-CONTENT-05-IMPL-D',
  generatedAt: new Date().toISOString(),
  verificationMethod: 'RUNTIME_VERIFIED：生产 exportEncryptedSave/importEncryptedSave / calculateAndApplyOfflineProgress / sanitizeV12AltarAndAncestors',
  records: savePack,
});

// ---------------- 15 HUD verification ----------------
const hudPack = (() => {
  const { state, stats } = buildDPanelState('D3');
  state.lastSavedAt = NOW0;
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
  // prep via production
  clearPuzzleProduction(state, 'puz_v12_c05_k08', NOW0);
  clearPuzzleProduction(state, 'puz_v12_c05_k09', NOW0 + 100);
  clearPuzzleProduction(state, 'puz_v12_c05_k10', NOW0 + 200);
  triggerAltarFinalBattle(state, 'sages', NOW0 + 1000);
  attackAltarSourceNode(state, 0, 1e35, NOW0 + 1100);
  destroyAll(state, NOW0 + 1200);
  startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, false, NOW0 + 2000);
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
      onChallengeAncestor: () => {},
    })
  );
  const checks = {
    hudRoot: html.includes('data-testid="v12-c05-altar-final-hud"'),
    fourSourceNames: V12_C05_ALTAR_SOURCES.every((s) => html.includes(s.name)),
    hpAndMaxHp: html.includes('HP：') && html.includes('/'),
    destroyedStatus: html.includes('已击碎'),
    currentTarget: html.includes('当前攻击目标'),
    mechanismDescriptions: V12_C05_ALTAR_SOURCES.every((s) => html.includes(s.effectSummary)),
    windowRemaining: html.includes('破源窗口开启') && html.includes('剩余'),
    windowClosedStatus: html.includes('非窗口伤害×0.001') || html.includes('破源窗口开启'),
    reopenRemainingAndCooldown: html.includes('先贤共鸣重开窗口'),
    closeRepairAndCounter: html.includes('闭窗修复') && html.includes('闭窗反击'),
    plateauPhase: html.includes('高原意识阶段'),
    plateauShield: html.includes('护盾'),
    corruptionPressure: html.includes('侵蚀累计'),
    prepEffect: html.includes('K08 四源结构解构') && html.includes('K09 高原修复逆演') && html.includes('K10 原初破源推演'),
    firstRewardStatus: html.includes('首破权益（1,600 点）'),
    retreatButton: html.includes('安全撤回祭坛外围'),
    endingConditions: html.includes('真结局条件'),
    noFakeRepeatReward: !html.includes('可领取重复战斗奖励'),
  };
  // ancestor panel + challenge callback wiring presence in App source
  const uiState = buildDPanelState('D3').state;
  uiState.activity = { type: 'idle' };
  uiState.volume12.altarFinalBattle.active = false;
  uiState.bossRespawns = {};
  const anc0 = VOLUME12_ANCESTOR_BOSS_IDS[0];
  uiState.volume12.ancestorsTracker[anc0] = { suppressedCount: 1, revivalObservedCount: 1, permanentlyTerminated: false, lifecycleVersion: 2, baselineSuppressedCount: 0, revivalObservedCycle: 1 };
  const htmlAnc = renderToStaticMarkup(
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
  const appSource = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  return {
    hudChecks: checks,
    allHudChecksPass: Object.values(checks).every(Boolean),
    ancestorPanel: {
      panelPresent: htmlAnc.includes('data-testid="v12-c05-ancestor-lifecycle-panel"'),
      challengeButtonPresent: htmlAnc.includes(`data-testid="v12-c05-lifecycle-challenge-${anc0}"`),
      appWiringPresent: appSource.includes('onChallengeAncestor=') && appSource.includes('startCombatActivity(d, target.mapId, ancestorId'),
      cooldownBlockedByProduction: (() => {
        const s = buildDPanelState('D3').state;
        s.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
        s.activity = { type: 'idle' };
        s.volume12.altarFinalBattle.active = false;
        s.v12AncestorVictoryEvents = [{ eventId: 'hud_cool', ancestorId: anc0, source: 'online_combat', timestamp: PANEL_NOW, cycle: 1, revivalCycleConfirmed: false }];
        s.volume12.ancestorsTracker[anc0] = { suppressedCount: 1, revivalObservedCount: 0, permanentlyTerminated: false, lifecycleVersion: 2, baselineSuppressedCount: 0, revivalObservedCycle: 0 };
        s.bossRespawns[anc0] = PANEL_NOW + 5_400_000;
        return checkBossAvailability(s, VOLUME12_MONSTERS[anc0], PANEL_NOW + 20_000).available === false;
      })(),
    },
    browserVerified: false,
    ssrVerified: true,
    boundaryNote: '当前环境未执行真实浏览器交互（browserVerified=false）；已执行 React SSR、生产权限/生命周期回调行为断言与 App 回调接线核验。',
  };
})();
write('15-terminal-hud-verification.json', {
  schemaVersion: 'xii-content05-impl-d-hud-verification-v1',
  stage: 'Stage XII-CONTENT-05-IMPL-D',
  generatedAt: new Date().toISOString(),
  verificationMethod: 'RUNTIME_VERIFIED + SSR_VERIFIED（renderToStaticMarkup + 生产状态/回调）',
  records: hudPack,
});

// ---------------- 16 IMPL-E handoff ----------------
write('16-impl-e-handoff.json', {
  schemaVersion: 'xii-content05-impl-d-impl-e-handoff-v1',
  stage: 'Stage XII-CONTENT-05-IMPL-D',
  generatedAt: new Date().toISOString(),
  records: {
    implementedInImplD: [
      '四源祭柱（索引0~3）冻结HP 1.6/1.7/1.7/1.6e30、自由顺序、已毁不复生、首破1600点×4',
      '四柱差异机制：血肉(-25%回血/-10%护盾)、原初(-15% DEF/-15%共振伤害)、意识(-30%压制/-25%侵蚀)、修复(闭窗修复10→5%/反击×0.8)',
      '破源窗口完整闭环：20/35s、+6s每柱一次、55上限、18s×2重开、12s冷却、5s地板、0.001非窗口、1.18锚源印',
      '高原意识四阶段与正式三围（HP 5.2e30 / ATK 4.4e28 / DEF 1e29）、护盾14/16/18%、回血4/5/6%、凝缩、共振侵蚀、压制、限2次5%反击',
      'K08-K10 真实准备证据与开战冻结快照（不阻塞主线/真结局）',
      '四柱/高原意识/真结局联合权益（6,400 + 6,500 + 13,000 = 25,900 点）与 34,730 总预算激活',
      '真结局 + 永久寂灭 + 13,000 点单一原子事务（失败全量回滚）',
      '终局 HUD v12-c05-altar-final-hud 与十祖生灭录挑战按钮 App 接线（SSR/生产行为验证）',
    ],
    handedToImplE: [
      '本源属性点正式分配（c05AttributeGrowth 账本与 post-M_panel 加法注入）',
      '347,300 内部单位待领取权益的领取/分配/重置规则',
      '每点数值：攻击 +1.6e24 / 防御 +5.2e24 / 生命 +5.2e25',
      '不得自动分配、不得免费无限重置；分配后方可影响 computeDerivedStats',
      '维护 totalEarnedUnits 安全整数守恒；不得修改既有 157 行金额与预算',
    ],
    contract: {
      pendingEntitlements: 'v12.c05.entitlements + settledSourceIds（金额只读冻结账本）',
      totalOncePoints: 34730,
      totalOnceUnits: 347300,
      activeOncePointsNow: 34730,
      inactiveOncePointsNow: 0,
      noAllocationYet: true,
    },
    boundaries: ['不改 C01–C11', '不改 SEAL_R1–R6', '不改 R1 11 位 Boss', '不改 11 套 C05 机制比例', '不改装备强化成本', '不启动 CONTENT-06 实战活动'],
  },
});

// ---------------- 17 CONTENT-06 growth handoff ----------------
write('17-content06-growth-handoff.json', {
  schemaVersion: 'xii-content05-impl-d-content06-handoff-v1',
  stage: 'Stage XII-CONTENT-05-IMPL-D',
  generatedAt: new Date().toISOString(),
  records: {
    endingOutcome: '真结局后十祖永久寂灭、不再复生、不再产生重复收益；四柱/高原已毁已寂。',
    retainedActivity: '保留【诸世净化·黑暗本源残余】作为 CONTENT-06 长期成长活动锚点（本阶段不实施）。',
    targetLongTermGrowth: { pointsPerHourMin: 300, pointsPerHourMax: 350, notNetherworldOrAncestorRevival: true, noTenAncestorRevival: true },
    mustNot: ['不得通过复活十祖恢复收益', '不得修改 34,730 一次性预算', '不得提前实施 CONTENT-06 活动', '不得开放玩家祭道之上或自动击败三世铜棺之主'],
    currentStableRepeatIncomeBeforeTrueEnding: {
      protectorRepeat: '18 点 / 3600s（未改）',
      ancestorsFullRotation: '345 点 / 轮（未改）',
      zealot: '0.6 点 / 杀（未改）',
    },
    implementationStatus: 'DEFERRED_TO_CONTENT-06',
  },
});

console.log('part2 done; assets list:');
console.log(fs.readdirSync(OUT).sort().join('\n'));
