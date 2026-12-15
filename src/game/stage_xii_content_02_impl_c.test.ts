import assert from 'node:assert/strict';
import { it } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExplorationView } from '../components/ExplorationView';
import { CombatView } from '../components/CombatView';
import { VOLUME12_NODES, VOLUME12_QUESTS, VOLUME12_PUZZLES, VOLUME12_MAPS, VOLUME12_MONSTERS } from './data/volume12WorldData';
import { MONSTERS } from './data/maps';
import { clock, stepClock } from './stage_xii_content_02_player';
import { submitPuzzleAttempt } from './systems/explorationSystem';
import { acceptQuest, claimQuestReward, syncQuestProgress, syncUnlockedMaps } from './systems/questSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { stopActivity } from './systems/engine';
import { evaluateV12ChannelBossAttenuation, canTravelVolume12Map, getV12CollectionTitle, syncV12CollectionAchievements } from './systems/volume12System';
import { applyDamageWithPhaseLocks, initBossPhaseRuntimeState, simulateOfflineMultiPhaseBossEncounter } from './systems/bossPhaseEngine';
import { importEncryptedSave, exportEncryptedSave } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { getItemCount, sellInventoryItem } from './systems/inventorySystem';
import { buildPolesRoute, battlePoles, BOSS_P } from './testHelpers/fourPolesVerifySamples';
import { panelOf, go } from './testHelpers/tombVerifySamples';
import { seeded as seedFn } from './stage_xii_content_02_fixtures';

const node = (id: string) => VOLUME12_NODES.find(n => n.id === id)!;

it('C1 · Four-poles registration: 18 nodes, 3 side quests, 4-stage array, boss freeze and S0-S3 attenuation', t => {
  t.mock.method(Date, 'now', () => clock);
  const chNodes = VOLUME12_NODES.filter(n => ['xii_m07_east_pole_sunken_star', 'xii_m08_four_poles_broken_plain', 'xii_m09_prison_pillar_abyss'].includes(n.mapId));
  assert.equal(chNodes.length, 18);
  assert.deepEqual(['main', 'side', 'hidden', 'repeatable'].map(c => chNodes.filter(n => n.category === c).length), [5, 7, 3, 3]);
  assert.deepEqual(['node_v12_m07_sunken_star_ore', 'node_v12_m08_domain_rift', 'node_v12_m09_pillar_law_residue'].map(id => {
    const n = node(id); return [n.observationDurationSec, n.cooldownSec, n.rewards.copper, n.repeatRewards!.copper];
  }), [[15, 60, 1000000, 450000], [18, 75, 1100000, 550000], [20, 90, 1200000, 650000]]);
  const puz = VOLUME12_PUZZLES['puz_v12_m08_four_poles_coord_array'];
  assert.equal(puz.stages.length, 4);
  assert.deepEqual(puz.stages.map(s => s.id), ['stg_poles_1_east', 'stg_poles_2_south', 'stg_poles_3_west', 'stg_poles_4_north']);
  assert.deepEqual(puz.stages.map(s => s.solution[0]), ['A', 'B', 'B', 'A']);
  const boss = MONSTERS.v12_boss_four_poles_emperor;
  assert.equal(boss.v12MechanismTag, 'v12_mech_four_poles_suppression');
  assert.deepEqual([boss.level, boss.hp, boss.atk, boss.def, boss.attackSpeed, boss.ignoreDefRate, boss.critDmgReduction], [325, 2.8e25, 7.8e23, 4.5e23, 1.22, 0.54, 0.57]);
  const { state } = buildPolesRoute('G1', false);
  const strip = () => state.lore.plotFlags.filter(f => !f.startsWith('flag_v12_puz_m08') && f !== 'flag_v12_m09_law_hub_vented' && f !== 'flag_v12_prep_four_poles_ready');
  const cases: Array<[string, string[], { debuffMult: number; dmgReductionMult: number; debuffDurationMult: number }]> = [
    ['S0', [], { debuffMult: 1, dmgReductionMult: 1, debuffDurationMult: 1 }],
    ['S1', ['flag_v12_puz_m08_coords_calibrated'], { debuffMult: 0.6, dmgReductionMult: 0.7, debuffDurationMult: 1 }],
    ['S2', ['flag_v12_puz_m08_coords_calibrated', 'flag_v12_m09_law_hub_vented'], { debuffMult: 0.6, dmgReductionMult: 0.56, debuffDurationMult: 1 }],
    ['S3', ['flag_v12_puz_m08_coords_calibrated', 'flag_v12_m09_law_hub_vented', 'flag_v12_prep_four_poles_ready'], { debuffMult: 0.6, dmgReductionMult: 0.56, debuffDurationMult: 0.7 }],
  ];
  for (const [label, flags, exp] of cases) {
    const s = structuredClone(state);
    s.lore.plotFlags = [...strip(), ...flags];
    const att = evaluateV12ChannelBossAttenuation(s, boss);
    assert.equal(Number(att.debuffMult.toFixed(6)), exp.debuffMult, label);
    assert.equal(Number(att.dmgReductionMult.toFixed(6)), exp.dmgReductionMult, label);
    assert.equal(Number(att.debuffDurationMult.toFixed(6)), exp.debuffDurationMult, label);
  }
  assert.equal(VOLUME12_MAPS.xii_m10_grey_fog_border.unlockCondition.requiredPlotFlags!.length, 3);
});

it('C2 · Four-poles coordinate array: progression, retry, cross-map/offline rejection, WDCS1 and single reward', t => {
  t.mock.method(Date, 'now', () => clock);
  const { state } = buildPolesRoute('G1', false);
  const puz = VOLUME12_PUZZLES['puz_v12_m08_four_poles_coord_array'];
  // Route already solved the array; roll it back to the pre-array snapshot and replay through production.
  const s = structuredClone(state);
  s.exploration!.completedNodes = s.exploration!.completedNodes.filter(id => id !== 'node_v12_m08_four_poles_coord_array');
  delete s.exploration!.puzzles[puz.id];
  s.lore.plotFlags = s.lore.plotFlags.filter(f => !f.startsWith('flag_v12_puz_m08'));
  s.quests['q_v12_ch3_02_four_poles_plain'].status = 'active';
  s.quests['q_v12_ch3_02_four_poles_plain'].progress = [1, 1, 0];
  go(s, 'xii_m08_four_poles_broken_plain');
  for (const [i, st] of puz.stages.entries()) {
    assert(!submitPuzzleAttempt(s, puz.id, ['D']).ok);
    assert(submitPuzzleAttempt(s, puz.id, st.solution).ok);
    assert(s.lore.plotFlags.includes(st.stageFlag!));
    const rr = importEncryptedSave(exportEncryptedSave(s, clock), stepClock(1));
    assert(rr.ok);
    const rt = rr.state;
    assert.equal(rt.exploration!.puzzles[puz.id].currentStage, i + 1);
  }
  const copper = s.copper;
  assert(!submitPuzzleAttempt(s, puz.id, ['A']).ok);
  assert.equal(s.copper, copper);
  const other = structuredClone(s);
  go(other, 'xii_m07_east_pole_sunken_star');
  assert(!submitPuzzleAttempt(other, puz.id, ['A']).ok);
  const offline = structuredClone(s);
  delete offline.exploration!.puzzles[puz.id];
  assert(!submitPuzzleAttempt(offline, puz.id, ['A']).ok);
});

it('C3 · P0 guardian locks: 65% shield, 25% phase 3, no early rewards, single settlement and cycle reset', t => {
  t.mock.method(Date, 'now', () => clock);
  const { state } = buildPolesRoute('G1', false);
  state.defeatedBosses = state.defeatedBosses.filter(id => id !== BOSS_P.id);
  state.lore.plotFlags = state.lore.plotFlags.filter(f => f !== 'flag_v12_ch3_boss_defeated');
  stopActivity(state);
  const rt = initBossPhaseRuntimeState(BOSS_P);
  const before = { copper: state.copper, inv: state.inventory.length, dao: state.volume12!.daoTraceInsight };
  const seen: string[] = [];
  const shield = Math.round(BOSS_P.hp * 0.16);
  let hp = BOSS_P.hp;
  for (let i = 0; i < 8 && hp > 0; i++) {
    const r = applyDamageWithPhaseLocks(BOSS_P, rt, hp, 1e27, { state });
    if (r.enteredPhase) seen.push(r.enteredPhase.name);
    if (i === 0) {
      assert.equal(r.nextMonsterHp, Math.floor(BOSS_P.hp * 0.65));
      assert.equal(rt.shieldHp, shield);
      assert.equal(state.defeatedBosses.includes(BOSS_P.id), false);
    }
    if (i === 1) assert.equal(rt.shieldHp, 0, 'shield broken by next hit');
    hp = r.nextMonsterHp;
  }
  assert.deepEqual(seen, ['天柱护界', '法则崩解']);
  assert.equal(hp, 0);
  assert.equal(state.defeatedBosses.includes(BOSS_P.id), false, 'phase engine never grants kill rewards');
  assert.deepEqual({ copper: state.copper, inv: state.inventory.length, dao: state.volume12!.daoTraceInsight }, before);
  // Restart resets runtime (no inherited shield/window).
  const restarted = initBossPhaseRuntimeState(BOSS_P);
  assert.equal(restarted.currentPhaseIndex, 1);
  assert.equal(restarted.shieldHp, 0);
  assert.equal(restarted.mechElapsedSec, 0);
  // Offline simulation shares the same registered definition and agrees on outcome.
  const snap = buildPolesRoute('G1', false).state;
  const stats = computeDerivedStats(snap);
  const offState = structuredClone(snap); offState.currentHp = stats.maxHp; offState.currentQi = stats.maxQi;
  const off = simulateOfflineMultiPhaseBossEncounter(offState, BOSS_P, stats, 300, clock, seedFn(20261214));
  const on = battlePoles(snap, 20261214, 0.1, 300);
  assert.equal(off.won, on.won);
  assert.equal(off.phasesTriggered, 3);
  assert.equal(on.phasesSeen.length >= 3, true);
});

it('C4 · UI SSR and side quest / relic flow', t => {
  t.mock.method(Date, 'now', () => clock);
  const { state } = buildPolesRoute('G2', true);
  const html = renderToStaticMarkup(createElement(ExplorationView, { state, initialMapId: 'xii_m07_east_pole_sunken_star' } as any));
  assert(html.includes('四极支线') || html.includes('四极遗物'), 'four poles side panel');
  const full = structuredClone(state);
  go(full, BOSS_P.mapId);
  stopActivity(full);
  const st = startCombatActivity(full, BOSS_P.mapId, BOSS_P.id, false, clock);
  assert(st.ok);
  tickCombat(full, 0.1, seedFn(20261214), clock + 100);
  const battleHtml = renderToStaticMarkup(createElement(CombatView, { state: full, stats: computeDerivedStats(full) } as any));
  assert(battleHtml.includes('四极镇压'));
  // All three side quests yield their unique relics and regional + total achievements.
  assert.equal(Object.keys(state.volume12!.xiiRelics!).length, 9);
  assert.deepEqual(Object.keys(state.volume12!.xiiCollectionAchievements!).sort(), ['ach_v12_four_poles_anchor', 'ach_v12_soul_river_seeker', 'ach_v12_three_channels_origin', 'ach_v12_tomb_guardian'].sort());
  assert.equal(getV12CollectionTitle(state), '三道溯源者');
  for (const relic of ['relic_xii_c07_east_pole_boundary_stone', 'relic_xii_c08_broken_plain_stele_shard', 'relic_xii_c09_four_poles_pillar_chart']) {
    assert(state.volume12!.xiiRelics![relic]);
    assert.equal(getItemCount(state, relic), 0);
    assert(!sellInventoryItem(state, relic).ok);
  }
  const copper = state.copper;
  assert.deepEqual(syncV12CollectionAchievements(state, clock), []);
  assert.equal(state.copper, copper);
  assert(state.lore.plotFlags.includes('flag_v12_prep_four_poles_ready'));
  // 8/9 relics does not pay total achievement.
  const eight = structuredClone(state);
  delete eight.volume12!.xiiRelics!['relic_xii_c09_four_poles_pillar_chart'];
  delete eight.volume12!.xiiCollectionAchievements!.ach_v12_three_channels_origin;
  assert.deepEqual(syncV12CollectionAchievements(eight, clock + 1), []);
});
