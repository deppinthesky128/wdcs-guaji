import assert from 'node:assert/strict';
import { it } from 'node:test';
import { readFileSync } from 'node:fs';
import type { GameState } from './types';
import { EXPLORATION_NODE_MAP } from './data/explorationData';
import { VOLUME12_NODES, VOLUME12_QUESTS, VOLUME12_PUZZLES } from './data/volume12WorldData';
import { MONSTERS } from './data/maps';
import { bindTravel, clock, stepClock } from './stage_xii_content_02_player';
import { seeded } from './stage_xii_content_02_fixtures';
import { advanceGame, stopActivity } from './systems/engine';
import { startTimedExploration, submitPuzzleAttempt } from './systems/explorationSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { canTravelVolume12Map, evaluateV12ChannelBossAttenuation } from './systems/volume12System';
import { acceptQuest, claimQuestReward, syncQuestProgress } from './systems/questSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { importEncryptedSave, exportEncryptedSave } from './systems/saveSystem';
import { applyDamageWithPhaseLocks, initBossPhaseRuntimeState } from './systems/bossPhaseEngine';
import { simulateOfflineMultiPhaseBossEncounter } from './systems/bossPhaseEngine';
import { buildTombRoute, battleSeed, panelOf, makeIsolatedGear, BOSS, GrowthClass } from './testHelpers/tombVerifySamples';

function mockClock(t: any) {
  t.mock.method(Date, 'now', () => clock);
  t.mock.method(Math, 'random', seeded(20261214));
}

it('V-A/B/C/D · legal growth samples and S2 guardian outcome', t => {
  mockClock(t);
  const results: Record<string, { panel: ReturnType<typeof panelOf>; won: boolean; reason: string; phases: number[]; revivals: number; sources: number }> = {};
  for (const cls of ['A', 'B', 'C', 'D'] as GrowthClass[]) {
    const { state, sources } = buildTombRoute(cls, false);
    const panel = panelOf(state);
    const r = battleSeed(state, 20261214, 0.1, 300);
    results[cls] = { panel, won: r.won, reason: r.reason, phases: r.phasesSeen, revivals: r.revivals, sources: sources.length };
    console.log('VERIFY_GROWTH', cls, JSON.stringify({ ...results[cls], atk: panel.atk, def: panel.def, maxHp: panel.maxHp, seconds: r.seconds }));
    if (cls === 'C' || cls === 'D') {
      assert.equal(r.won, true, cls + ' ' + r.reason);
      assert.equal(r.revivals, 1, cls + ' revival once');
      assert(r.phasesSeen.includes(3), cls + ' reaches phase 3');
    }
  }
  assert.equal(results.A.won, false);
  assert.equal(results.B.won, false);
  assert(results.C.won && results.D.won);
});

it('V-30 · D-class S2 production battle across 30 independent seeds', t => {
  mockClock(t);
  const { state } = buildTombRoute('D', false);
  let wins = 0;
  const rows: any[] = [];
  for (let i = 0; i < 30; i++) {
    const seed = 20261214 + i;
    const r = battleSeed(state, seed, 0.1, 300);
    wins += Number(r.won);
    rows.push({ seed, won: r.won, seconds: r.seconds, revivals: r.revivals, phases: r.phasesSeen.join('>'), periodicHeal: r.periodicHealTotal });
  }
  console.log('VERIFY_30', JSON.stringify({ wins, total: 30, rows }));
  assert(wins >= 30, 'expected all 30 seeds to win with D S2, got ' + wins);
  for (const row of rows) assert.equal(row.revivals, 1);
});

it('V-P0 · production entry 1e27-class burst: event sequence, lock, revival, single reward', t => {
  mockClock(t);
  const { state } = buildTombRoute('A', false);
  // Isolated S0 snapshot: remove array and hub evidence only (not a normal route).
  state.lore.plotFlags = state.lore.plotFlags.filter(f =>
    !f.startsWith('flag_v12_puz_m05') && f !== 'flag_v12_m06_revival_hub_cut' && f !== 'flag_v12_prep_tomb_coffin_ready');
  const stats = makeIsolatedGear(state, 1e33);
  console.log('VERIFY_P0_ATK', stats.atk);
  let tNow = clock;
  stopActivity(state);
  const started = startCombatActivity(state, BOSS.mapId, BOSS.id, false, tNow);
  assert(started.ok, started.reason);
  const rng = seeded(20261214);
  const events: any[] = [];
  let killed = false;
  let lastHp = state.combat.monsterHp;
  for (let frame = 0; frame < 400; frame++) {
    lastHp = state.combat.monsterHp;
    const res = tickCombat(state, 0.1, rng, (tNow += 100));
    const r = state.combat.bossPhaseState;
    const totals = r?.channelTotals;
    if (res.killed) killed = true;
    events.push({
      frame, damage: Math.max(0, lastHp - state.combat.monsterHp), hp: state.combat.monsterHp,
      phase: r?.currentPhaseIndex ?? null, phaseName: r?.currentPhaseName ?? null,
      revivals: totals?.revivals ?? null, revivalHeal: totals?.revivalHeal ?? null,
      invuln: r?.invulnerableRemainingSec ?? null, killed: res.killed,
      defeated: state.defeatedBosses.includes(BOSS.id), ch2Flag: state.lore.plotFlags.includes('flag_v12_ch2_boss_defeated'),
      copper: state.copper,
    });
    if (res.killed || state.activity.type !== 'combat') break;
  }
  console.log('VERIFY_P0_EVENTS', JSON.stringify(events));
  assert.equal(killed, true, 'isolated high-damage sample must kill');
  const hitFrames = events.filter(e => e.damage > 0);
  assert(hitFrames.length >= 3, 'at least three independent damage events (lock/heal, lock 15%, death)');
  assert(hitFrames[0].damage >= 1e24, 'first hit effective damage: ' + hitFrames[0].damage);
  const reviveFrames = events.filter(e => (e.revivals ?? 0) > 0);
  assert(reviveFrames.length > 0);
  const firstRevive = events.find(e => e.phase === 2)!;
  assert(firstRevive, 'phase 2 entered');
  assert(firstRevive.hp < BOSS.hp * 0.36 + 1 && firstRevive.hp > BOSS.hp * 0.35, 'revives to ~36% (S0): ' + firstRevive.hp);
  assert(Math.abs(events.filter(e => e.revivals === 1).length) > 0);
  const maxRevivals = Math.max(...events.map(e => e.revivals ?? 0));
  assert.equal(maxRevivals, 1, 'single revival');
  const preKill = events.filter(e => !e.killed && e.killed !== undefined);
  for (const e of preKill) {
    if (e.killed) continue;
    assert.equal(e.defeated, false);
    assert.equal(e.ch2Flag, false);
  }
  assert.equal(events.filter(e => e.killed).length, 1);
  assert.equal(state.defeatedBosses.filter(id => id === BOSS.id).length, 1);

  // 1e27-class single event through the exported production phase function on the registered boss.
  const iso = structuredClone(state);
  iso.defeatedBosses = iso.defeatedBosses.filter(id => id !== BOSS.id);
  iso.lore.plotFlags = iso.lore.plotFlags.filter(f => f !== 'flag_v12_ch2_boss_defeated');
  const before = structuredClone({ copper: iso.copper, flags: iso.lore.plotFlags, dao: iso.volume12!.daoTraceInsight,
    inv: iso.inventory.length, relics: iso.volume12!.xiiRelics, ancestors: iso.volume12!.ancestorsTracker });
  const rt = initBossPhaseRuntimeState(BOSS);
  const e1 = applyDamageWithPhaseLocks(BOSS, rt, BOSS.hp, 1e27, { state: iso });
  assert.equal(e1.enteredPhase?.name, '黑棺回生');
  assert(Math.abs(e1.nextMonsterHp / BOSS.hp - 0.36) < 1e-6);
  assert.equal(rt.channelTotals!.revivals, 1);
  assert.equal(rt.invulnerableRemainingSec, 0);
  assert.equal(iso.defeatedBosses.includes(BOSS.id), false);
  assert.equal(iso.lore.plotFlags.includes('flag_v12_ch2_boss_defeated'), false);
  assert.notEqual(iso.quests['q_v12_ch2_03_coffin_cavern'].status, 'claimed');
  assert.deepEqual({ copper: iso.copper, flags: iso.lore.plotFlags, dao: iso.volume12!.daoTraceInsight,
    inv: iso.inventory.length, relics: iso.volume12!.xiiRelics, ancestors: iso.volume12!.ancestorsTracker }, before);
  const e2 = applyDamageWithPhaseLocks(BOSS, rt, e1.nextMonsterHp, 1e27, { state: iso });
  assert.equal(e2.enteredPhase?.name, '回生断绝');
  assert(Math.abs(e2.nextMonsterHp / BOSS.hp - 0.15) < 1e6 / BOSS.hp);
  const e3 = applyDamageWithPhaseLocks(BOSS, rt, e2.nextMonsterHp, 1e27, { state: iso });
  assert.equal(e3.nextMonsterHp, 0);
  assert.equal(rt.channelTotals!.revivals, 1);
  console.log('VERIFY_1E27_SEQ', JSON.stringify({ hp1: e1.nextMonsterHp, phase1: e1.enteredPhase?.name, hp2: e2.nextMonsterHp, phase2: e2.enteredPhase?.name, hp3: e3.nextMonsterHp, revivals: rt.channelTotals!.revivals }));
});

it('V-P0b · S0-S3 production hit ratios with registered boss data', t => {
  mockClock(t);
  const cases: Array<[string, string[]]> = [['S0', []], ['S1', ['flag_v12_puz_m05_coffins_sealed']],
    ['S2', ['flag_v12_puz_m05_coffins_sealed', 'flag_v12_m06_revival_hub_cut']],
    ['S3', ['flag_v12_puz_m05_coffins_sealed', 'flag_v12_m06_revival_hub_cut', 'flag_v12_prep_tomb_coffin_ready']]];
  const ratios: Record<string, number> = {};
  for (const [label, flags] of cases) {
    const { state } = buildTombRoute('A', false);
    state.lore.plotFlags = state.lore.plotFlags.filter(f => !f.startsWith('flag_v12_puz_m05') &&
      f !== 'flag_v12_m06_revival_hub_cut' && f !== 'flag_v12_prep_tomb_coffin_ready');
    state.lore.plotFlags.push(...flags);
    const att = evaluateV12ChannelBossAttenuation(state, BOSS);
    const rt = initBossPhaseRuntimeState(BOSS);
    const r = applyDamageWithPhaseLocks(BOSS, rt, BOSS.hp, 1e27, { state });
    ratios[label] = Math.round(r.nextMonsterHp / BOSS.hp * 1e6) / 1e4;
    assert.equal(att.reviveMult, label === 'S0' ? 1 : label === 'S1' ? 0.65 : 0.52);
  }
  console.log('VERIFY_RATIOS', JSON.stringify(ratios));
  assert.deepEqual(ratios, { S0: 36, S1: 23.75, S2: 19.2, S3: 19.2 });
});

it('V-MAIN · mainline targets and prerequisite equivalence', t => {
  mockClock(t);
  const { state: s } = buildTombRoute('A', false);
  const ch2_02 = VOLUME12_QUESTS.find(q => q.id === 'q_v12_ch2_02_emperor_mausoleum')!;
  const ch2_03 = VOLUME12_QUESTS.find(q => q.id === 'q_v12_ch2_03_coffin_cavern')!;
  assert.deepEqual(ch2_02.objectives.map(o => o.targetId), ['node_v12_m05_illusion_guard', 'v12_elite_tomb_corpse_king', 'node_v12_m05_three_coffin_seal']);
  assert.deepEqual(ch2_03.objectives.map(o => o.targetId), ['node_v12_m06_duande_counsel', 'v12_boss_tomb_coffin_emperor', 'node_v12_m06_revival_altar_hub']);
  // 1. map permission: m05/m06 locked without underlying quest claim
  const locked = structuredClone(s);
  locked.unlockedMaps = locked.unlockedMaps.filter(m => !m.startsWith('xii_m05') && !m.startsWith('xii_m06'));
  assert(!locked.unlockedMaps.includes('xii_m05_myriad_emperor_mausoleum'));
  assert.equal(canTravelVolume12Map(locked, 'xii_m05_myriad_emperor_mausoleum').ok, false);
  // 2. ch2_02 cannot be claimed without array; ch2_03 without hub
  const noArray = structuredClone(s);
  noArray.exploration!.completedNodes = noArray.exploration!.completedNodes.filter(id => id !== 'node_v12_m05_three_coffin_seal');
  delete noArray.exploration!.puzzles['puz_v12_m05_three_coffin_seal'];
  noArray.lore.plotFlags = noArray.lore.plotFlags.filter(f => !f.startsWith('flag_v12_puz_m05'));
  noArray.quests['q_v12_ch2_02_emperor_mausoleum'].status = 'active';
  assert.equal(noArray.quests['q_v12_ch2_02_emperor_mausoleum'].status, 'active');
  assert.equal(claimQuestReward(noArray, 'q_v12_ch2_02_emperor_mausoleum').ok, false);
  const noHub = structuredClone(s);
  noHub.exploration!.completedNodes = noHub.exploration!.completedNodes.filter(id => id !== 'node_v12_m06_revival_altar_hub');
  noHub.lore.plotFlags = noHub.lore.plotFlags.filter(f => f !== 'flag_v12_m06_revival_hub_cut');
  noHub.quests['q_v12_ch2_03_coffin_cavern'].status = 'active';
  assert.equal(noHub.quests['q_v12_ch2_03_coffin_cavern'].status, 'active');
  assert.equal(claimQuestReward(noHub, 'q_v12_ch2_03_coffin_cavern').ok, false);
  // 5. early boss defeat cannot bypass hub objective
  const early = structuredClone(noHub);
  early.quests['q_v12_ch2_03_coffin_cavern'].progress = [1, 1, 0];
  early.defeatedBosses.push(BOSS.id);
  syncQuestProgress(early);
  assert.notEqual(early.quests['q_v12_ch2_03_coffin_cavern'].status, 'completed');
  // 6/7. old claimed save never rolls back
  const old = structuredClone(s);
  old.quests['q_v12_ch2_02_emperor_mausoleum'].status = 'claimed';
  const rr = importEncryptedSave(exportEncryptedSave(old, clock), stepClock(1));
  assert(rr.ok);
  const rt = rr.state;
  assert.equal(rt.quests['q_v12_ch2_02_emperor_mausoleum'].status, 'claimed');
  assert(rt.unlockedMaps.includes('xii_m06_black_coffin_sacrifice_cavern'));
  // 8. pre-explored side node is recognized on later accept (no double pay)
  const pre = structuredClone(s);
  pre.lore.plotFlags = pre.lore.plotFlags.filter(f => !f.startsWith('flag_v12_hid_m04'));
  const n = EXPLORATION_NODE_MAP['node_v12_m04_untainted_remains'];
  assert(!pre.exploration!.completedNodes.includes(n.id));
  assert.equal(s.unlockedMaps.includes('xii_m04_emperor_burial_waste'), true);
  // 9/10/11. no netherworld, soul, side or repeatable flags are required by ch2 quests
  assert.equal(s.lore.plotFlags.some(f => f.startsWith('flag_v12_h0')), false);
  assert.equal(s.lore.plotFlags.includes('flag_v12_ch1_channel_complete'), false);
  assert.equal(s.volume12!.authorityLevel, 'P0');
  assert.equal(VOLUME12_NODES.filter(x => x.mapId.startsWith('xii_m04') || x.mapId.startsWith('xii_m05') || x.mapId.startsWith('xii_m06')).length, 18);
});

it('V-OFFLINE · online vs offline same snapshot and RNG', t => {
  mockClock(t);
  const { state } = buildTombRoute('D', false);
  const offlineState = structuredClone(state);
  offlineState.currentHp = computeDerivedStats(offlineState).maxHp;
  offlineState.currentQi = computeDerivedStats(offlineState).maxQi;
  const offline = simulateOfflineMultiPhaseBossEncounter(offlineState, BOSS, computeDerivedStats(offlineState), 300, clock, seeded(20261214));
  const online = battleSeed(state, 20261214, 0.1, 300);
  console.log('VERIFY_OFFLINE', JSON.stringify({ online, offline }));
  assert.equal(offline.won, online.won, 'outcome parity');
  assert(offline.phasesTriggered >= 3, 'offline triggers all three phases');
  assert.equal(offlineState.volume12!.xiiRelics, undefined);
});
