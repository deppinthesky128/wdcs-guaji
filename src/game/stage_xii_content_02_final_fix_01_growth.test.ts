import assert from 'node:assert/strict';
import { it } from 'node:test';
import { clock } from './stage_xii_content_02_player';
import {
  buildGateCleanBase,
  buildGateCleanG2PreBoss,
  runGateCleanBattle,
  runGateCleanFullRoute,
} from './testHelpers/finalFixSamples';
import { computeDerivedStats } from './systems/statsSystem';

it('FIX01-G1 · Gate-clean G2 sample contains no bypassed talents/titles, no enhancement, no forbidden sources; production S2 battle works', t => {
  t.mock.method(Date, 'now', () => clock);
  const built = buildGateCleanG2PreBoss();
  const s = built.state;
  assert.equal(Object.keys(s.talents?.entries ?? {}).filter(k => s.talents.entries[k]?.unlocked).length, 0);
  assert.deepEqual(s.combatBuild?.unlockedTitles ?? [], []);
  assert.equal(Object.keys(s.quests).filter(id => id.startsWith('q_v12_side_m')).length, 0);
  assert.equal(Object.keys(s.volume12?.xiiRelics ?? {}).length, 0);
  assert.equal(Object.keys(s.volume12?.xiiCollectionAchievements ?? {}).length, 0);
  const weapon = s.equipment.weapon as { itemId: string; enhanceLevel: number };
  assert.equal(weapon.itemId, 'eq_v12_t1_soul_river_blade');
  assert.equal(weapon.enhanceLevel, 0);
  for (const eq of Object.values(s.equipment)) if (eq) assert.equal((eq as { enhanceLevel: number }).enhanceLevel, 0);
  const tech = Object.values(s.techniques) as Array<{ id?: string; equipped?: boolean }>;
  assert(!tech.some(x => x.id === 'tech_eternal_immortality'));
  assert.equal(Object.values(s.beyondDaoBonuses ?? {}).every(v => v === 0), true);
  assert.equal(s.volume12!.authorityLevel, 'P1');
  assert(s.lore.plotFlags.includes('flag_v12_puz_m08_coords_calibrated'));
  assert(s.lore.plotFlags.includes('flag_v12_m09_law_hub_vented'));
  assert(!s.lore.plotFlags.includes('flag_v12_prep_four_poles_ready'));
  assert(!s.defeatedBosses.includes('v12_boss_four_poles_emperor'));
  assert(!s.lore.plotFlags.includes('flag_v12_ch3_channel_complete'));
  const r = runGateCleanBattle(s, 20261214, 0.1, 180);
  assert(r.won, 'gate-clean G2 must win: ' + r.reason);
  assert.deepEqual(r.phaseSequence, [1, 2, 3]);
  assert.equal(r.phaseSkipped, false);
  assert.equal(r.shieldSpawns, 1);
  assert.equal(r.shieldDepletions, 1);
  assert.equal(r.bossDefeatedCount, 1);
  assert.equal(r.killSettlements, 1);
  assert.equal(r.earlySettlement, false);
  assert.equal(r.daoTraceAfter - r.daoTraceBefore, 1);
});

it('FIX01-G2 · Gate-clean entry independence: first maps of all three channels are accessible at XII entry with disclosed inputs only', t => {
  t.mock.method(Date, 'now', () => clock);
  const { state } = buildGateCleanBase();
  assert.equal(state.volume12!.authorityLevel, 'P0');
  assert.equal(Object.keys(state.volume12!.xiiRelics ?? {}).length, 0);
  for (const mapId of ['xii_m01_wan_hun_ferry', 'xii_m04_emperor_burial_waste', 'xii_m07_east_pole_sunken_star']) {
    assert(state.unlockedMaps.includes(mapId), 'entry map unlocked: ' + mapId);
  }
  const p = computeDerivedStats(state);
  assert(p.atk > 0 && p.def > 0 && p.maxHp > 0);
});

it('FIX01-G3 · Full gate-clean mainline route enters XII-10; 30 seeds (20261214-20261243) all defeat guardian with unique settlement', t => {
  t.mock.method(Date, 'now', () => clock);
  const pre = buildGateCleanG2PreBoss();
  const route = runGateCleanFullRoute(20261214, pre);
  assert.equal(route.preState.authority, 'P1');
  assert.equal(route.preState.m10Unlocked, false);
  assert.deepEqual(route.postState.channelFlags, ['flag_v12_ch1_channel_complete', 'flag_v12_ch2_channel_complete', 'flag_v12_ch3_channel_complete']);
  assert.equal(route.postState.authority, 'P2');
  assert.equal(route.postState.m10Unlocked, true);
  assert.equal(route.postState.actualMapIsM10, true);
  assert.equal(route.postState.questStatuses.ch303, 'claimed');
  assert.equal(route.postState.relics, 0);
  assert.equal(route.postState.sideQuests, 0);
  assert.equal(route.postState.netherworldSideQuests, 0);
  assert.equal(route.postState.netherworldNodesCompleted, 0);
  let wins = 0;
  const sequences = new Set<string>();
  for (let i = 0; i < 30; i++) {
    const seed = 20261214 + i;
    const r = runGateCleanBattle(pre.state, seed, 0.1, 180);
    if (r.won) wins++;
    sequences.add(r.phaseSequence.join('>'));
    assert.equal(r.earlySettlement, false, 'seed ' + seed + ' early settlement');
    if (r.won) {
      assert.equal(r.phaseSkipped, false, 'seed ' + seed + ' phase skip');
      assert.equal(r.bossDefeatedCount, 1, 'seed ' + seed + ' defeat count');
      assert.equal(r.killSettlements, 1, 'seed ' + seed + ' settlement count');
      assert.equal(r.shieldSpawns, 1);
      assert.equal(r.shieldDepletions, 1);
      assert.equal(r.daoTraceAfter - r.daoTraceBefore, 1);
      assert.equal(r.questStatusAfter, 'completed');
    }
  }
  assert.equal(wins, 30, 'all 30 S2 seeds should win; got ' + wins);
  assert.deepEqual([...sequences], ['1>2>3']);
});
