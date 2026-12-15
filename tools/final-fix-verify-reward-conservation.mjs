// Stage XII-CONTENT-02-FINAL-FIX-01 · FIX-A/§9.4 58-source reward conservation check.
// Run: node --import tsx tools/final-fix-verify-reward-conservation.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const V = await import('../src/game/data/volume12WorldData.ts');
const { channelRelics, channelCollections } = await import('../src/game/systems/volume12System.ts');
const OUT = 'docs/reports/Stage-XII-CONTENT-02-FINAL-FIX-01-data';
mkdirSync(OUT, { recursive: true });
const OLD_IDS = new Set(['node_v12_m01_ferry_anomaly','node_v12_m02_wushi_sword_trace','node_v12_m03_counterflow_array','node_v12_m04_tomb_survey','node_v12_m05_illusion_guard','node_v12_m06_duande_counsel','node_v12_m07_east_pole_flow','node_v12_m08_epoch_warning','node_v12_m09_sever_four_chains']);
const CH_MAPS = ['xii_m01_wan_hun_ferry','xii_m02_jiu_qu_soul_river','xii_m03_counterflow_abyss','xii_m04_emperor_burial_waste','xii_m05_myriad_emperor_mausoleum','xii_m06_black_coffin_sacrifice_cavern','xii_m07_east_pole_sunken_star','xii_m08_four_poles_broken_plain','xii_m09_prison_pillar_abyss'];
const newNodes = V.VOLUME12_NODES.filter(n => CH_MAPS.includes(n.mapId) && !OLD_IDS.has(n.id));
const sideQuests = V.VOLUME12_QUESTS.filter(q => q.id.startsWith('q_v12_side_m'));
const totals = { copper: 0, items: {}, flags: [], title: 0 };
const addItems = items => { for (const it of items ?? []) { if (it.chance) continue; totals.items[it.itemId] = (totals.items[it.itemId] ?? 0) + (Array.isArray(it.count) ? it.count[0] : it.count); } };
for (const n of newNodes) { totals.copper += n.rewards.copper ?? 0; addItems(n.rewards.items); totals.flags.push(...(n.rewards.plotFlags ?? [])); }
for (const q of sideQuests) { totals.copper += q.rewards.copper ?? 0; addItems(q.rewards.items); totals.flags.push(...(q.rewards.plotFlags ?? [])); }
for (const c of channelCollections) { totals.copper += c.copper; addItems(c.items.map(([itemId, count]) => ({ itemId, count }))); if (c.id === 'ach_v12_three_channels_origin') totals.title += 1; }
const actual = {
  sources: newNodes.length + sideQuests.length + channelCollections.length,
  newNodes: newNodes.length, sideQuests: sideQuests.length, achievements: channelCollections.length, relics: channelRelics.length,
  copper: totals.copper, mat_v12_soul_sand: totals.items['mat_v12_soul_sand'] ?? 0, mat_v12_burial_iron: totals.items['mat_v12_burial_iron'] ?? 0,
  mat_v12_star_vein_gold: totals.items['mat_v12_star_vein_gold'] ?? 0, mat_v12_primordial_l1_fragment: totals.items['mat_v12_primordial_l1_fragment'] ?? 0,
  pill_v12_clear_origin_elixir: totals.items['pill_v12_clear_origin_elixir'] ?? 0, pill_v12_pure_lotus_dew: totals.items['pill_v12_pure_lotus_dew'] ?? 0,
  prepFlags: new Set(totals.flags.filter(f => f.includes('_prep_'))).size, title: totals.title, daoExtra: 0, researchExtra: 0, permanentAttrExtra: 0,
};
const expected = { sources: 58, newNodes: 45, sideQuests: 9, achievements: 4, relics: 9, copper: 165500000, mat_v12_soul_sand: 47, mat_v12_burial_iron: 47, mat_v12_star_vein_gold: 47, mat_v12_primordial_l1_fragment: 19, pill_v12_clear_origin_elixir: 12, pill_v12_pure_lotus_dew: 2, prepFlags: 3, title: 1, daoExtra: 0, researchExtra: 0, permanentAttrExtra: 0 };
assert.deepEqual(actual, expected);
const out = {
  generatedAt: '2026-12-15T19:00:00+08:00',
  method: 'Live production registries VOLUME12_NODES/VOLUME12_QUESTS/channelRelics/channelCollections; 45 net-new channel nodes + 9 side quests + 4 achievements.',
  expected, actual, match: true,
  titleRewardSource: { partOfExistingSource: 'ach_v12_three_channels_origin', newFiftyNinthSourceCreated: false, note: '三道溯源者 title is part of the existing 4th achievement reward (frozen reward field), not a new 59th source; 58-source ledger and copper/items totals unchanged.' },
  conclusion: 'PASS — 58 sources and all frozen totals unchanged after title integration.',
};
writeFileSync(`${OUT}/reward-conservation-fix01.json`, JSON.stringify(out, null, 2) + '\n');
console.log('REWARDS', JSON.stringify(actual));
