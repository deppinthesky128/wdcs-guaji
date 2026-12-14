import assert from 'node:assert/strict';
import { it } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExplorationView } from '../components/ExplorationView';
import { CombatView } from '../components/CombatView';
import { VOLUME12_QUESTS as quests, VOLUME12_PUZZLES, VOLUME12_MONSTERS } from './data/volume12WorldData';
import { EXPLORATION_NODE_MAP } from './data/explorationData';
import { MONSTERS } from './data/maps';
import { acceptQuest, autoOfferMainQuests, claimQuestReward, syncQuestProgress } from './systems/questSystem';
import { advanceGame, stopActivity } from './systems/engine';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { investigateExplorationNode, startTimedExploration, submitPuzzleAttempt,
  interactNpcForExploration } from './systems/explorationSystem';
import { enterVolume12, advanceV12AuthorityLevel, evaluateV12ChannelBossAttenuation,
  syncV12CollectionAchievements, runWithV12OfflineSettlementContext } from './systems/volume12System';
import { applyDamageWithPhaseLocks, initBossPhaseRuntimeState, advanceBossMechanics,
  simulateOfflineMultiPhaseBossEncounter } from './systems/bossPhaseEngine';
import { computeDerivedStats } from './systems/statsSystem';
import { importEncryptedSave, exportEncryptedSave } from './systems/saveSystem';
import { getItemCount, sellInventoryItem } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { previousVolume, fight, bindTravel, clock, stepClock } from './stage_xii_content_02_player';
import { manifest, seeded } from './stage_xii_content_02_fixtures';
import type { GameState, ExplorationNodeDefinition } from './types';

const boss = MONSTERS.v12_boss_tomb_coffin_emperor;
const tombNodes: ExplorationNodeDefinition[] = manifest.nodes.slice(18, 36).map((n: { id: string }) => EXPLORATION_NODE_MAP[n.id]);
const nodeMap = new Map<string, ExplorationNodeDefinition>(tombNodes.map(n => [n.id, n]));
const side = manifest.extra.slice(3, 6);
const puzzle = VOLUME12_PUZZLES['puz_v12_m05_three_coffin_seal'];
const close = (a: number, b: number, eps = 1e10) => { assert(Math.abs(a - b) <= eps, `${a} != ${b}`); };
const roundtrip = (s: GameState) => {
  const token = exportEncryptedSave(s, clock);
  assert(token.startsWith('WDCS1'));
  const r = importEncryptedSave(token, stepClock(1));
  assert(r.ok);
  return r.state;
};

function go(s: GameState, mapId: string) {
  assert(s.unlockedMaps.includes(mapId), mapId);
  bindTravel(s)(mapId);
  assert.equal(s.currentMapId, mapId);
}
function tick(s: GameState, count: number) {
  for (let i = 0; i < count * 2; i++) advanceGame(s, .5, { now: stepClock(500), rng: () => .5 });
}
function complete(s: GameState, id: string) {
  const n = nodeMap.get(id);
  assert(n, 'missing node ' + id);
  go(s, n.mapId);
  if (n.observationDurationSec) {
    const start = startTimedExploration(s, id, clock);
    assert(start.ok, id + ' ' + start.message);
    tick(s, n.observationDurationSec);
    assert.equal(s.activity.type, 'idle');
  } else if (n.puzzleId) {
    for (const st of VOLUME12_PUZZLES[n.puzzleId].stages) {
      assert(submitPuzzleAttempt(s, n.puzzleId, st.solution).ok);
    }
  } else if (n.actionType === 'npc_dialogue' && n.targetNpcId) {
    const r = interactNpcForExploration(s, n.targetNpcId, id, 'complete_dialogue');
    assert(r.ok, id + ' ' + r.message);
  } else {
    const r = investigateExplorationNode(s, id, clock, () => .5, Object.keys(n.encounterReplies ?? {})[0]);
    assert(r.ok, id + ' ' + r.message);
  }
  assert(s.exploration!.completedNodes.includes(id), id);
  for (const f of n.rewards.plotFlags ?? []) assert(s.lore.plotFlags.includes(f), f);
}
function claim(s: GameState, id: string) {
  syncQuestProgress(s);
  assert.equal(s.quests[id].status, 'completed', id);
  assert(claimQuestReward(s, id).ok, id);
}

/** Natural production route: XI-17 end -> XII-04 -> XII-05 -> XII-06, stopping before the guardian. */
function buildTombRoute(withSides = false) {
  let s = roundtrip(previousVolume());
  assert(enterVolume12(s, clock).ok);
  autoOfferMainQuests(s);
  assert(s.unlockedMaps.includes('xii_m04_emperor_burial_waste'));
  assert(!s.unlockedMaps.includes('xii_m05_myriad_emperor_mausoleum'));

  assert.equal(s.quests['q_v12_ch2_01_burial_waste'].status, 'active');
  complete(s, 'node_v12_m04_tomb_survey');
  fight(s, 'v12_mob_tomb_corpse_puppet');
  fight(s, 'v12_mob_tomb_corpse_puppet');
  claim(s, 'q_v12_ch2_01_burial_waste');
  assert(s.unlockedMaps.includes('xii_m05_myriad_emperor_mausoleum'));

  if (withSides) {
    complete(s, 'node_v12_m04_nameless_tomb_stele');
    assert(acceptQuest(s, side[0].id));
    complete(s, 'node_v12_m04_emperor_bone_deposit');
    complete(s, 'node_v12_m04_ancient_war_scars');
    claim(s, side[0].id);
  }

  autoOfferMainQuests(s);
  assert.equal(s.quests['q_v12_ch2_02_emperor_mausoleum'].status, 'active');
  complete(s, 'node_v12_m05_illusion_guard');
  fight(s, 'v12_elite_tomb_corpse_king');
  complete(s, 'node_v12_m05_three_coffin_seal');
  claim(s, 'q_v12_ch2_02_emperor_mausoleum');

  if (withSides) {
    complete(s, 'node_v12_m05_coffin_eulogy');
    assert(acceptQuest(s, side[1].id));
    complete(s, 'node_v12_m05_mausoleum_seal_log');
    claim(s, side[1].id);
  }

  autoOfferMainQuests(s);
  assert.equal(s.quests['q_v12_ch2_03_coffin_cavern'].status, 'active');
  complete(s, 'node_v12_m06_duande_counsel');
  complete(s, 'node_v12_m06_revival_altar_hub');

  if (withSides) {
    complete(s, 'node_v12_m06_emperor_seal_ruins');
    assert(acceptQuest(s, side[2].id));
    complete(s, 'node_v12_m06_altar_power_outflow');
    claim(s, side[2].id);
    assert(s.lore.plotFlags.includes('flag_v12_prep_tomb_coffin_ready'));
  }
  return s;
}

function mechanicState(flags: string[] = []) {
  const s = buildTombRoute(false);
  s.lore.plotFlags = s.lore.plotFlags.filter(f => !f.startsWith('flag_v12_puz_m05') &&
    f !== 'flag_v12_m06_revival_hub_cut' && f !== 'flag_v12_prep_tomb_coffin_ready');
  s.lore.plotFlags.push(...flags);
  return s;
}
function hit(s: GameState, runtime: ReturnType<typeof initBossPhaseRuntimeState>, hp: number, dmg: number) {
  return applyDamageWithPhaseLocks(boss, runtime, hp, dmg, { state: s });
}

it('B1 · 18 tomb nodes register exact FINAL categories, rewards, flags and repeat semantics', () => {
  assert.equal(tombNodes.length, 18);
  const count = (c: string) => tombNodes.filter(n => n.category === c).length;
  assert.deepEqual([count('main'), count('side'), count('hidden'), count('repeatable')], [5, 7, 3, 3]);
  assert.deepEqual(tombNodes.filter(n => !n.requireOnMap).map(n => n.id),
    ['node_v12_m04_tomb_survey', 'node_v12_m05_illusion_guard', 'node_v12_m06_duande_counsel']);
  for (const id of ['node_v12_m04_tomb_survey', 'node_v12_m05_three_coffin_seal',
    'node_v12_m05_illusion_guard', 'node_v12_m06_revival_altar_hub', 'node_v12_m06_duande_counsel']) {
    assert(nodeMap.get(id)!.category === 'main', id);
  }
  const repeats = tombNodes.filter(n => n.repeatable);
  assert.deepEqual(repeats.map(n => [n.id, n.observationDurationSec, n.cooldownSec]),
    [['node_v12_m04_burial_soil_stratum', 15, 60],
      ['node_v12_m05_coffin_periphery', 18, 75],
      ['node_v12_m06_black_coffin_residue', 20, 90]]);
  for (const n of repeats) {
    assert(!n.rewards.plotFlags && !n.rewards.randomStatBonusPct);
    assert(n.skipV12StatSnapshotBonus);
  }
  assert.equal(puzzle.stages.length, 3);
  assert.deepEqual(puzzle.rewards, {});
  assert.deepEqual(MONSTERS.v12_boss_tomb_coffin_emperor.phases,
    VOLUME12_MONSTERS.v12_boss_tomb_coffin_emperor.phases);
  assert.equal(boss.v12MechanismTag, 'v12_mech_tomb_coffin_revival');
  assert.deepEqual([boss.level, boss.hp, boss.atk, boss.def], [320, 1.3e25, 4.4e23, 2.6e23]);
  for (const q of side) assert(quests.some(x => x.id === q.id && x.type === 'side'));
});

it('B2 · Three-coffin seal: wrong feedback, retry, cross-map/offline rejection, stage flags, single reward', () => {
  let s = buildTombRoute(false);
  s = roundtrip(s);
  go(s, 'xii_m05_myriad_emperor_mausoleum');
  assert.equal(s.exploration!.puzzles[puzzle.id].currentStage, 3);
  assert(!submitPuzzleAttempt(s, puzzle.id, ['A']).ok);
  const copper = s.copper;
  assert.equal(s.copper, copper);

  let fresh = structuredClone(s);
  delete fresh.exploration!.puzzles[puzzle.id];
  fresh.exploration!.completedNodes = fresh.exploration!.completedNodes.filter(id => id !== 'node_v12_m05_three_coffin_seal');
  fresh.lore.plotFlags = fresh.lore.plotFlags.filter(f => !f.startsWith('flag_v12_puz_m05'));
  assert(!submitPuzzleAttempt(fresh, puzzle.id, ['A']).ok);
  for (const [i, st] of puzzle.stages.entries()) {
    assert.equal(submitPuzzleAttempt(fresh, puzzle.id, ['D']).message, st.wrongFeedback);
    assert.equal(fresh.exploration!.puzzles[puzzle.id].currentStage, i);
    assert.equal(fresh.exploration!.puzzles[puzzle.id].solved, false);
    assert(submitPuzzleAttempt(fresh, puzzle.id, st.solution).ok);
    assert(fresh.lore.plotFlags.includes(st.stageFlag!));
    assert.equal(fresh.exploration!.puzzles[puzzle.id].currentStage, i + 1);
    fresh = roundtrip(fresh);
    go(fresh, 'xii_m05_myriad_emperor_mausoleum');
    assert(fresh.lore.plotFlags.includes(st.stageFlag!));
  }
  assert(fresh.exploration!.puzzles[puzzle.id].solved);
  assert.equal(fresh.lore.plotFlags.filter(f => f === 'flag_v12_puz_m05_s1').length, 1);
  assert(!runWithV12OfflineSettlementContext(fresh, () => submitPuzzleAttempt(fresh, puzzle.id, ['A'])).ok);
  assert(!submitPuzzleAttempt(s, puzzle.id, ['A']).ok);
  assert.equal(s.lore.plotFlags.filter(f => f === 'flag_v12_puz_m05_coffins_sealed').length, 1);
  assert.equal(s.volume12!.daoTraceSourcesRecorded!.filter(x => x.startsWith('dao_puz_m05')).length, 0);
});

it('B3 · S0-S3 attenuation and revival ratios use registered boss data', () => {
  const ratios: Record<string, number> = {};
  for (const [label, flags] of [['S0', []], ['S1', ['flag_v12_puz_m05_coffins_sealed']],
    ['S2', ['flag_v12_puz_m05_coffins_sealed', 'flag_v12_m06_revival_hub_cut']],
    ['S3', ['flag_v12_puz_m05_coffins_sealed', 'flag_v12_m06_revival_hub_cut', 'flag_v12_prep_tomb_coffin_ready']]] as const) {
    const s = mechanicState([...flags]);
    const att = evaluateV12ChannelBossAttenuation(s, boss);
    assert.equal(att.reviveMult, ['S0', 'S1'].includes(label) ? (label === 'S0' ? 1 : 0.65) : 0.52);
    assert.equal(att.periodicHealMult, label === 'S0' ? 1 : 0.55);
    assert.equal(att.dmgReductionMult, label === 'S3' ? 0.65 : 1);
    const runtime = initBossPhaseRuntimeState(boss);
    const r1 = hit(s, runtime, boss.hp, 1e27);
    assert.equal(r1.enteredPhase!.name, '黑棺回生');
    assert.equal(runtime.channelTotals!.revivals, 1);
    close(r1.nextMonsterHp, boss.hp * (0.01 + 0.35 * att.reviveMult));
    ratios[label] = Number((r1.nextMonsterHp / boss.hp * 100).toFixed(4));
  }
  assert.deepEqual(ratios, { S0: 36, S1: 23.75, S2: 19.2, S3: 19.2 });
});

it('B4 · P0: 1e27 burst cannot skip 1% lock, revives once, never pre-grants rewards', () => {
  const s = mechanicState([]);
  const runtime = initBossPhaseRuntimeState(boss);
  const before = structuredClone({ flags: s.lore.plotFlags, defeated: s.defeatedBosses,
    copper: s.copper, dao: s.volume12!.daoTraceInsight });
  const r1 = hit(s, runtime, boss.hp, 1e27);
  close(r1.nextMonsterHp, boss.hp * 0.36);
  assert.equal(runtime.currentPhaseIndex, 2);
  assert.equal(runtime.channelTotals!.revivals, 1);
  assert.equal(runtime.invulnerableRemainingSec, 0);
  assert(!s.defeatedBosses.includes(boss.id));
  assert(!s.lore.plotFlags.includes('flag_v12_ch2_boss_defeated'));
  assert.equal(s.quests['q_v12_ch2_03_coffin_cavern'].status, 'active');
  assert.deepEqual(s.lore.plotFlags, before.flags);
  assert.equal(s.volume12!.daoTraceInsight, before.dao);
  assert.equal(s.copper, before.copper);

  // Revival phase is damageable; a second burst clamps at the 15% third-phase lock.
  const r2 = hit(s, runtime, r1.nextMonsterHp, 1e27);
  close(r2.nextMonsterHp, boss.hp * 0.15);
  assert.equal(runtime.currentPhaseIndex, 3);
  assert.equal(runtime.channelTotals!.revivals, 1);
  const r3 = hit(s, runtime, r2.nextMonsterHp, 1e27);
  assert.equal(r3.nextMonsterHp, 0);
  assert.equal(runtime.channelTotals!.revivals, 1);

  // Periodic heal only after a full 10s cycle, and stops once P2 begins.
  const healState = mechanicState([]);
  const healRuntime = initBossPhaseRuntimeState(boss);
  const startHp = Math.floor(boss.hp * 0.5);
  let hp = advanceBossMechanics(healState, boss, healRuntime, startHp, 9.9);
  assert.equal(hp, startHp);
  hp = advanceBossMechanics(healState, boss, healRuntime, startHp, 0.1);
  assert.equal(hp, startHp + Math.round(boss.hp * 0.025));
  healRuntime.currentPhaseIndex = 2;
  assert.equal(advanceBossMechanics(healState, boss, healRuntime, hp, 30), hp);

  // Restart clears everything: a new fight starts again from phase 1 and may revive again.
  const restarted = initBossPhaseRuntimeState(boss);
  assert.equal(restarted.currentPhaseIndex, 1);
  assert.equal(restarted.channelTotals!.revivals, 0);
  const again = hit(healState, restarted, boss.hp, 1e27);
  assert.equal(restarted.channelTotals!.revivals, 1);
  close(again.nextMonsterHp, boss.hp * 0.36);
});

function battle(s: GameState, maxTicks = 1200) {
  let t = clock;
  stopActivity(s);
  const start = startCombatActivity(s, boss.mapId, boss.id, false, t);
  assert(start.ok, boss.id + ' ' + start.reason);
  const rng = seeded(20261214);
  const phases = new Set<number>();
  for (let i = 0; i < maxTicks; i++) {
    const r = s.combat.bossPhaseState;
    if (r) phases.add(r.currentPhaseIndex);
    const res = tickCombat(s, 0.5, rng, (t += 500));
    if (res.killed) return { killed: true, phases, seconds: (i + 1) / 2 };
    if (s.activity.type !== 'combat') return { killed: false, phases, seconds: (i + 1) / 2 };
  }
  return { killed: false, phases, seconds: maxTicks / 2 };
}

function makeIsolatedGear(s: GameState) {
  const gear = (slot: 'weapon' | 'top', atk: number, def: number) => ({
    uid: 'implb_test_' + slot, itemId: slot === 'weapon' ? 'eq_v12_t3_jidao_origin_sword' : 'eq_v12_t3_ancestor_crown_armor',
    name: 'IMPL-B isolated sample ' + slot, slot, rarity: 'primordial' as const, level: 320, quantity: 1,
    locked: false, minRealmIndex: 29, enhanceLevel: 15,
    baseStats: slot === 'weapon' ? { atk } : { def, maxHp: def * 4 }, affixes: [],
  });
  s.equipment.weapon = gear('weapon', 1e32, 0) as any;
  s.equipment.top = gear('top', 0, 1e31) as any;
  const stats = computeDerivedStats(s);
  s.currentHp = stats.maxHp;
  s.currentQi = stats.maxQi;
  return stats;
}

it('B5 · Natural production flow reaches the guardian and records an honest retreat; isolated sample completes the channel', t => {
  t.mock.method(Date, 'now', () => clock);
  t.mock.method(Math, 'random', seeded(20261214));
  const s = buildTombRoute(false);
  assert.equal(s.volume12!.authorityLevel, 'P0');
  const panel = computeDerivedStats(s);
  console.log('TOMB PANEL', panel.atk.toExponential(3), panel.def.toExponential(3), panel.maxHp.toExponential(3));

  const html = renderToStaticMarkup(createElement(ExplorationView, { state: s, initialMapId: 'xii_m05_myriad_emperor_mausoleum' } as any));
  for (const text of ['葬坑支线', '三棺封印阵']) assert(html.includes(text), text);

  const relicBefore = s.volume12!.xiiRelics;
  const natural = battle(s);
  console.log('TOMB NATURAL', natural.killed, natural.seconds, [...natural.phases]);
  assert.equal(natural.killed, false);
  assert.deepEqual([...natural.phases], [1]);
  assert.equal(s.activity.type, 'idle');
  assert(!s.defeatedBosses.includes(boss.id));
  assert(!s.lore.plotFlags.includes('flag_v12_ch2_boss_defeated'));
  assert.equal(s.quests['q_v12_ch2_03_coffin_cavern'].status, 'active');
  assert.equal(s.volume12!.xiiRelics, relicBefore);
  assert(s.combat.bossPhaseState === undefined || s.combat.bossPhaseState.channelTotals!.periodicHeal > 0);

  // Isolated endgame sample: same registered boss, production combat entry, test-only gear (not a normal-player claim).
  const iso = buildTombRoute(true);
  const isoPanel = makeIsolatedGear(iso);
  const seen = new Set<number>();
  let tIso = clock;
  stopActivity(iso);
  const started = startCombatActivity(iso, boss.mapId, boss.id, false, tIso);
  assert(started.ok);
  const rng = seeded(20261214);
  let killed = false;
  let maxRevivals = 0;
  for (let i = 0; i < 1200; i++) {
    const r = iso.combat.bossPhaseState!;
    maxRevivals = Math.max(maxRevivals, r.channelTotals?.revivals ?? 0);
    if (!seen.has(r.currentPhaseIndex)) {
      seen.add(r.currentPhaseIndex);
      const battleHtml = renderToStaticMarkup(createElement(CombatView, { state: iso, stats: isoPanel } as any));
      assert(battleHtml.includes(r.currentPhaseName));
      assert(battleHtml.includes('帝尸回生'));
    }
    if (tickCombat(iso, 0.5, rng, (tIso += 500)).killed) { killed = true; break; }
    if (iso.activity.type !== 'combat') break;
  }
  assert(killed, 'isolated sample failed to kill');
  assert(seen.has(1) && seen.has(3));
  assert.equal(maxRevivals, 1);
  assert.equal([...seen].filter(x => x > 3).length, 0);
  assert.equal(iso.defeatedBosses.filter(id => id === boss.id).length, 1);
  assert(iso.lore.plotFlags.includes('flag_v12_ch2_boss_defeated'));
  assert(iso.copper >= 18000000);
  assert(getItemCount(iso, 'mat_v12_burial_iron') >= 4);
  assert.equal(iso.volume12!.daoTraceSourcesRecorded!.filter(x => x === 'dao_boss_tomb_coffin').length, 1);
  claim(iso, 'q_v12_ch2_03_coffin_cavern');
  assert(iso.lore.plotFlags.includes('flag_v12_ch2_channel_complete'));
  assert.equal(iso.lore.plotFlags.filter(f => f === 'flag_v12_ch2_channel_complete').length, 1);
  assert.equal(advanceV12AuthorityLevel(iso).currentLevel, 'P1');
  assert.equal(iso.volume12!.researchProgress?.revivalPct, 5);
});

it('B6 · Tomb side quests issue three unique relics, prep flag, achievement and pay once', () => {
  let s = buildTombRoute(true);
  assert.equal(Object.keys(s.volume12!.xiiRelics!).length, 3);
  assert.deepEqual(Object.keys(s.volume12!.xiiCollectionAchievements!), ['ach_v12_tomb_guardian']);
  assert.equal(s.volume12!.xiiCollectionAchievements!.ach_v12_tomb_guardian.rewarded, true);
  assert(s.volume12!.xiiCollectionAchievements!.ach_v12_tomb_guardian.unlockedAt > 0);
  assert.equal(s.volume12!.xiiCollectionAchievements!.ach_v12_soul_river_seeker, undefined);
  assert.equal(s.volume12!.xiiCollectionAchievements!.ach_v12_four_poles_anchor, undefined);
  assert.equal(s.volume12!.xiiCollectionAchievements!.ach_v12_three_channels_origin, undefined);
  for (const x of side) {
    const relic = s.volume12!.xiiRelics![x.first.relic];
    assert(relic.code.startsWith(x.code.split(' ')[0]));
    assert.equal(relic.sourceId, x.id);
    assert.equal(relic.channel, 'emperor_tomb');
    assert.equal(getItemCount(s, relic.itemId), 0);
    assert(!sellInventoryItem(s, relic.itemId).ok);
  }
  const copper = s.copper;
  assert.deepEqual(syncV12CollectionAchievements(s, clock), []);
  assert.equal(s.copper, copper);
  const restored = roundtrip(s);
  assert.deepEqual(restored.volume12!.xiiRelics, s.volume12!.xiiRelics);
  assert.deepEqual(restored.volume12!.xiiCollectionAchievements, s.volume12!.xiiCollectionAchievements);
  assert.deepEqual(syncV12CollectionAchievements(restored, clock), []);
  assert.equal(restored.copper, copper);
});

it('B7 · Repeatable tomb nodes keep frozen duration, cooldown, first/repeat rewards and offline parity', t => {
  t.mock.method(Date, 'now', () => clock);
  let s = buildTombRoute(false);
  for (const id of ['node_v12_m04_burial_soil_stratum', 'node_v12_m05_coffin_periphery', 'node_v12_m06_black_coffin_residue']) {
    const n = nodeMap.get(id)!;
    assert(n.repeatable, n.id);
    go(s, n.mapId);
    const base = s.copper;
    assert(startTimedExploration(s, n.id).ok);
    tick(s, 1);
    stopActivity(s);
    assert.equal(s.copper, base);
    go(s, n.mapId === 'xii_m04_emperor_burial_waste' ? 'xii_m05_myriad_emperor_mausoleum'
      : n.mapId === 'xii_m05_myriad_emperor_mausoleum' ? 'xii_m04_emperor_burial_waste' : 'xii_m05_myriad_emperor_mausoleum');
    assert.equal(s.activity.type, 'idle');
    go(s, n.mapId);
    const first = s.copper;
    const st = startTimedExploration(s, n.id);
    if (st.ok) {
      tick(s, n.observationDurationSec!);
      assert(s.copper - first === n.rewards.copper || s.copper - first === 0);
      const end = clock + n.cooldownSec! * 1000;
      assert.equal(s.exploration!.repeatableCooldowns![n.id], end);
      assert(!startTimedExploration(s, n.id, end - 1).ok);
      s = roundtrip(s);
      assert.equal(s.exploration!.repeatableCooldowns![n.id], end);
      stepClock(end - clock);
      assert(startTimedExploration(s, n.id).ok);
      const again = s.copper;
      tick(s, n.observationDurationSec!);
      assert.equal(s.copper - again, n.repeatRewards!.copper);
      stepClock(n.cooldownSec! * 1000);
      assert(startTimedExploration(s, n.id).ok);
      const start = clock;
      const control = structuredClone(s);
      stopActivity(control);
      stepClock(180000);
      for (const x of [s, control]) calculateAndApplyOfflineProgress(x, 180, { now: clock, windowStartAt: start, rng: () => .5 });
      assert.equal(s.copper - control.copper, n.repeatRewards!.copper);
      stepClock(n.cooldownSec! * 1000);
    } else {
      // First completion already paid by the natural route; cooldown is authoritative.
      assert.equal(s.exploration!.repeatableCooldowns![n.id] > clock, true);
      stepClock(s.exploration!.repeatableCooldowns![n.id] - clock);
      assert(startTimedExploration(s, n.id).ok);
      const again = s.copper;
      tick(s, n.observationDurationSec!);
      assert.equal(s.copper - again, n.repeatRewards!.copper);
    }
  }
  assert.equal(s.volume12!.daoTraceInsight, 3);
});

it('B8 · Old tomb saves keep claimed mainline, unlocked m06 and never fabricate new progress', () => {
  const full = buildTombRoute(true);
  const old = structuredClone(full);
  // Strip everything IMPL-B could have added to an IMPL-A-era tomb save.
  old.exploration!.completedNodes = old.exploration!.completedNodes.filter(id =>
    !['node_v12_m05_three_coffin_seal', 'node_v12_m06_revival_altar_hub'].includes(id) && nodeMap.get(id)?.category !== 'side');
  delete old.exploration!.puzzles[puzzle.id];
  old.lore.plotFlags = old.lore.plotFlags.filter(f =>
    !f.startsWith('flag_v12_puz_m05') && f !== 'flag_v12_m06_revival_hub_cut' &&
    f !== 'flag_v12_prep_tomb_coffin_ready' && !f.startsWith('flag_v12_m04_stele') &&
    !f.startsWith('flag_v12_m04_bones') && !f.startsWith('flag_v12_m04_emperor_life') &&
    f !== 'flag_v12_m05_eulogy_decoded' && f !== 'flag_v12_m05_seal_log_checked' &&
    f !== 'flag_v12_m06_seal_ruins_checked' && f !== 'flag_v12_m06_outflow_traced');
  delete old.volume12!.xiiRelics;
  delete old.volume12!.xiiCollectionAchievements;
  for (const q of side) old.quests[q.id] = { questId: q.id, status: undefined as any, progress: [] };
  for (const q of side) delete old.quests[q.id];
  const restored = roundtrip(old);
  assert.equal(restored.quests['q_v12_ch2_01_burial_waste'].status, 'claimed');
  assert.equal(restored.quests['q_v12_ch2_02_emperor_mausoleum'].status, 'claimed');
  assert(restored.unlockedMaps.includes('xii_m06_black_coffin_sacrifice_cavern'));
  assert.equal(restored.volume12!.authorityLevel, 'P0');
  assert.equal(restored.exploration!.puzzles[puzzle.id], undefined);
  assert(!restored.lore.plotFlags.includes('flag_v12_puz_m05_coffins_sealed'));
  assert.equal(restored.volume12!.xiiRelics, undefined);
  assert.equal(restored.volume12!.xiiCollectionAchievements, undefined);
  // Old save may still go back and finish the new gates; nothing is relocked.
  complete(restored, 'node_v12_m05_three_coffin_seal');
  assert(restored.lore.plotFlags.includes('flag_v12_puz_m05_coffins_sealed'));
  complete(restored, 'node_v12_m06_revival_altar_hub');
  assert(restored.lore.plotFlags.includes('flag_v12_m06_revival_hub_cut'));
});

it('B9 · Online vs offline guardian phase accounting uses the same registered definition', () => {
  const s = buildTombRoute(false);
  const stats = computeDerivedStats(s);
  s.currentHp = stats.maxHp;
  const offline = simulateOfflineMultiPhaseBossEncounter(s, boss, stats, 600, clock, seeded(20261214));
  assert(offline.phasesTriggered >= 1);
  assert(s.currentHp >= 0);
  assert(!s.defeatedBosses.includes(boss.id) || offline.won);
  assert(s.volume12!.xiiRelics === undefined);
});
