import assert from 'node:assert/strict';
import { it } from 'node:test';
import { VOLUME12_NODES, VOLUME12_QUESTS, VOLUME12_MAPS, VOLUME12_PUZZLES, VOLUME12_MONSTERS } from './data/volume12WorldData';
import { MONSTERS } from './data/maps';
import { channelRelics, channelCollections, evaluateV12ChannelBossAttenuation, getV12CollectionTitle } from './systems/volume12System';
import { enterVolume12 } from './systems/volume12System';
import { previousVolume, clock } from './stage_xii_content_02_player';
import { buildTombRoute } from './testHelpers/tombVerifySamples';
import { startCombatActivity } from './systems/combatSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { go } from './testHelpers/tombVerifySamples';
import { syncQuestProgress } from './systems/questSystem';

const CH_MAPS = [
  'xii_m01_wan_hun_ferry', 'xii_m02_jiu_qu_soul_river', 'xii_m03_counterflow_abyss',
  'xii_m04_emperor_burial_waste', 'xii_m05_myriad_emperor_mausoleum', 'xii_m06_black_coffin_sacrifice_cavern',
  'xii_m07_east_pole_sunken_star', 'xii_m08_four_poles_broken_plain', 'xii_m09_prison_pillar_abyss',
];
const OLD_IDS = new Set([
  'node_v12_m01_ferry_anomaly', 'node_v12_m02_wushi_sword_trace', 'node_v12_m03_counterflow_array',
  'node_v12_m04_tomb_survey', 'node_v12_m05_illusion_guard', 'node_v12_m06_duande_counsel',
  'node_v12_m07_east_pole_flow', 'node_v12_m08_epoch_warning', 'node_v12_m09_sever_four_chains',
]);
const FLAGS = {
  soul: ['flag_v12_puz_m02_jiuqu_cleared', 'flag_v12_m03_hub_suppressed', 'flag_v12_prep_soul_river_ready'],
  tomb: ['flag_v12_puz_m05_coffins_sealed', 'flag_v12_m06_revival_hub_cut', 'flag_v12_prep_tomb_coffin_ready'],
  four: ['flag_v12_puz_m08_coords_calibrated', 'flag_v12_m09_law_hub_vented', 'flag_v12_prep_four_poles_ready'],
};

it('FINAL-F1 · Three-channel content inventory, frozen bosses, puzzles, relics and 58-source totals', () => {
  for (const id of CH_MAPS) assert(VOLUME12_MAPS[id], id);
  const chNodes = VOLUME12_NODES.filter(n => CH_MAPS.includes(n.mapId));
  assert.equal(chNodes.length, 54);
  const counts = chNodes.reduce<Record<string, number>>((a, n) => { a[n.category] = (a[n.category] ?? 0) + 1; return a; }, {});
  assert.deepEqual(counts, { main: 15, side: 21, hidden: 9, repeatable: 9 });
  const newNodes = chNodes.filter(n => !OLD_IDS.has(n.id));
  assert.equal(newNodes.length, 45);
  assert.deepEqual(['main', 'side', 'hidden', 'repeatable'].map(c => newNodes.filter(n => n.category === c).length), [6, 21, 9, 9]);
  const sideQuests = VOLUME12_QUESTS.filter(q => q.id.startsWith('q_v12_side_m'));
  assert.equal(sideQuests.length, 9);
  assert.equal(channelRelics.length, 9);
  assert.equal(channelCollections.length, 4);
  assert.deepEqual(channelCollections.map(c => c.relics.length), [3, 3, 3, 9]);
  assert.deepEqual(channelCollections.map(c => c.copper), [10000000, 12000000, 15000000, 30000000]);
  // 58 one-time sources ledger from production registries only.
  const ledger = [...newNodes.map(n => ({ copper: n.rewards.copper ?? 0, items: n.rewards.items ?? [], flags: n.rewards.plotFlags ?? [] })),
    ...sideQuests.map(q => ({ copper: q.rewards.copper ?? 0, items: q.rewards.items ?? [], flags: q.rewards.plotFlags ?? [] })),
    ...channelCollections.map(c => ({ copper: c.copper, items: c.items.map(([itemId, count]) => ({ itemId, count })), flags: [] as string[] }))];
  assert.equal(ledger.length, 58);
  const totals: Record<string, number> = { copper: 0 };
  for (const s of ledger) {
    totals.copper += s.copper;
    for (const it of s.items) totals[it.itemId] = (totals[it.itemId] ?? 0) + (Array.isArray(it.count) ? it.count[0] : it.count);
  }
  assert.equal(totals.copper, 165500000);
  assert.equal(totals['mat_v12_soul_sand'], 47);
  assert.equal(totals['mat_v12_burial_iron'], 47);
  assert.equal(totals['mat_v12_star_vein_gold'], 47);
  assert.equal(totals['mat_v12_primordial_l1_fragment'], 19);
  assert.equal(totals['pill_v12_clear_origin_elixir'], 12);
  assert.equal(totals['pill_v12_pure_lotus_dew'], 2);
  for (const n of newNodes) {
    assert.equal(Boolean(n.skipV12StatSnapshotBonus), true, n.id + ' must not add stat snapshot bonus');
    assert.equal(Boolean((n.rewards as { randomStatBonusPct?: number }).randomStatBonusPct), false, n.id);
  }
  // Puzzles: 3 channel arrays, 3/3/4 stages.
  for (const [pid, stages] of [['puz_v12_m02_jiuqu_return_array', 3], ['puz_v12_m05_three_coffin_seal', 3], ['puz_v12_m08_four_poles_coord_array', 4]] as const) {
    assert.equal(VOLUME12_PUZZLES[pid].stages.length, stages, pid);
    assert.deepEqual(VOLUME12_PUZZLES[pid].rewards, {}, pid + ' adds no dao/research reward');
  }
  // Bosses frozen params.
  assert.deepEqual(['v12_boss_soul_river_emperor', 'v12_boss_tomb_coffin_emperor', 'v12_boss_four_poles_emperor'].map(id => {
    const b = MONSTERS[id]; return [b.level, b.hp, b.atk, b.def];
  }), [[315, 6.0e24, 2.5e23, 1.5e23], [320, 1.3e25, 4.4e23, 2.6e23], [325, 2.8e25, 7.8e23, 4.5e23]]);
  assert.equal((MONSTERS.v12_boss_four_poles_emperor as any).attackSpeed, 1.22);
  assert.equal((MONSTERS.v12_boss_four_poles_emperor as any).ignoreDefRate, 0.54);
  assert.equal((MONSTERS.v12_boss_four_poles_emperor as any).critDmgReduction, 0.57);
  assert.equal((VOLUME12_MONSTERS.v12_boss_four_poles_emperor as any).v12MechanismTag, 'v12_mech_four_poles_suppression');
  assert.equal((VOLUME12_MONSTERS.v12_boss_soul_river_emperor as any).v12MechanismTag, 'v12_mech_soul_river_convergence');
  assert.equal((VOLUME12_MONSTERS.v12_boss_tomb_coffin_emperor as any).v12MechanismTag, 'v12_mech_tomb_coffin_revival');
  // Title is a zero-stat derived memorial title; collection achievement record exists.
  assert.equal(channelCollections.find(c => c.id === 'ach_v12_three_channels_origin')!.relics.length, 9);
});

it('FINAL-F2 · S0–S3 production attenuation for three guardians matches frozen values', () => {
  const base = previousVolume();
  assert(enterVolume12(base, clock).ok);
  const mk = (flags: string[]) => { const s = structuredClone(base); s.lore.plotFlags = [...s.lore.plotFlags, ...flags]; return s; };
  const four = MONSTERS.v12_boss_four_poles_emperor;
  const expFour = [['S0', [], 0.24, 0.38, 6], ['S1', [FLAGS.four[0]], 0.144, 0.266, 6], ['S2', [FLAGS.four[0], FLAGS.four[1]], 0.144, 0.2128, 6], ['S3', FLAGS.four, 0.144, 0.2128, 4.2]] as const;
  for (const [label, flags, strength, dr, dur] of expFour) {
    const att = evaluateV12ChannelBossAttenuation(mk(flags as unknown as string[]), four);
    assert.equal(Number((0.24 * att.debuffMult).toFixed(4)), strength, label + ' strength');
    assert.equal(Number((0.38 * att.dmgReductionMult).toFixed(4)), dr, label + ' P2 DR');
    assert.equal(Number(Math.max(3, 6 * att.debuffDurationMult).toFixed(1)), dur, label + ' duration');
  }
  const tomb = MONSTERS.v12_boss_tomb_coffin_emperor;
  const expTomb = [['S0', [], 36], ['S1', [FLAGS.tomb[0]], 23.75], ['S2', [FLAGS.tomb[0], FLAGS.tomb[1]], 19.2], ['S3', FLAGS.tomb, 19.2]] as const;
  for (const [label, flags, hpPct] of expTomb) {
    const att = evaluateV12ChannelBossAttenuation(mk(flags as unknown as string[]), tomb);
    assert.equal(Number((1 + 35 * att.reviveMult).toFixed(2)), hpPct, label + ' revival HP');
  }
  const soul = MONSTERS.v12_boss_soul_river_emperor;
  const attSoul = evaluateV12ChannelBossAttenuation(mk([FLAGS.soul[0], FLAGS.soul[1], FLAGS.soul[2]]), soul);
  assert.equal(Number((0.24 * attSoul.debuffMult).toFixed(4)), 0.0924);
  assert.equal(Number((0.4 * attSoul.shieldMult).toFixed(4)), 0.238);
  // Title accessor is pure derived (undefined until total achievement rewarded) and catalog has no stat title.
  assert.equal(getV12CollectionTitle(base), undefined);
});

it('FINAL-F3 · Real offline settlement authoritatively records tomb guardian kill once and grants no duplicate', t => {
  t.mock.method(Date, 'now', () => clock);
  const { state } = buildTombRoute('C', false);
  const boss = MONSTERS.v12_boss_tomb_coffin_emperor;
  go(state, boss.mapId);
  const stats = computeDerivedStats(state);
  state.currentHp = stats.maxHp; state.currentQi = stats.maxQi;
  const now = clock + 600000;
  assert(startCombatActivity(state, boss.mapId, boss.id, false, clock).ok);
  const copperBefore = state.copper;
  const rep = calculateAndApplyOfflineProgress(state, 600, { now, rng: () => 0.5 });
  assert(rep && rep.kills === 1, 'offline settlement kills');
  assert(state.defeatedBosses.filter(id => id === boss.id).length === 1);
  assert(state.lore.plotFlags.includes('flag_v12_ch2_boss_defeated'));
  assert(state.copper > copperBefore);
  syncQuestProgress(state);
  assert.equal(state.quests['q_v12_ch2_03_coffin_cavern'].status, 'completed');
  const copperAfter = state.copper;
  const rep2 = calculateAndApplyOfflineProgress(state, 600, { now: now + 600000, rng: () => 0.5 });
  assert.equal(rep2?.kills ?? 0, 0);
  assert.equal(state.copper, copperAfter);
  assert.equal(state.defeatedBosses.filter(id => id === boss.id).length, 1);
});
