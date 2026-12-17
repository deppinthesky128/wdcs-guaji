// WP-A2-01 read-only reconnaissance: V12 equipment + materials sources.
import * as W from '../../src/game/data/volume12WorldData.ts';
import * as C03 from '../../src/game/data/volume12Content03Data.ts';
import * as C04 from '../../src/game/data/volume12Content04Data.ts';
import { ITEMS } from '../../src/game/data/items.ts';

const eqSales = [];
const eqItems = Object.values(ITEMS).filter((d) => d.category === 'equipment' && (d.v12GearResonanceTier || /^eq_v12_/.test(d.id)));
console.log('V12 equipment count', eqItems.length);
const sources = {};
const add = (id, s) => { (sources[id] ||= []).push(s); };

const monsters = Object.values(W.VOLUME12_MONSTERS).concat(C03.VOLUME12_C03_NEW_MONSTERS || [], C04.VOLUME12_C04_NEW_MONSTERS || []);
for (const m of monsters) for (const d of (m.drops || [])) add(d.itemId, { kind: 'drop', monster: m.id, chance: d.chance, mapId: m.mapId, respawnSec: m.respawnSec ?? null });
const recipes = [...(W.VOLUME12_RECIPES || []), ...(W.VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES || []), ...(C03.VOLUME12_C03_RECIPES || []), ...(C04.VOLUME12_C04_RECIPES || [])];
for (const r of recipes) add(r.outputItemId, { kind: 'recipe', recipeId: r.id, reqLevel: r.reqLevel, durationSec: r.durationSec, authority: r.requiredV12Authority ?? r.requiredAuthority ?? null, ingredients: r.ingredients, reqPlotFlags: r.requiredV12PlotFlags ?? null });
const quests = W.VOLUME12_QUESTS || [];
for (const q of quests) for (const it of (q.rewards?.items || [])) add(it.itemId, { kind: 'quest', questId: q.id, count: it.count, type: q.type });
for (const n of (W.VOLUME12_NODES || [])) for (const it of (n.rewards?.items || [])) add(it.itemId, { kind: 'node', nodeId: n.id, mapId: n.mapId, count: it.count });
const c05Nodes = W.VOLUME12_C05_NODES || [];
// C05 nodes in generated data module
try {
  const D5 = await import('../../src/game/data/volume12Content05Data.ts');
  for (const n of (D5.VOLUME12_C05_NODES || [])) for (const rw of (n.firstReward?.items || [])) add(rw.itemId, { kind: 'c05_node', nodeId: n.nodeId, mapId: n.mapId, count: rw.count });
  for (const q of (D5.VOLUME12_C05_SIDE_QUESTS || [])) for (const it of ((q.reward && q.reward.items) || q.rewardItems || [])) add(it.itemId || it, { kind: 'c05_side', questId: q.questId, raw: it });
} catch (e) { console.log('c05 import err', e.message); }

for (const d of eqItems) {
  console.log('EQ', d.id, '|', d.name, '| slot', d.slot, '| tier', d.v12GearResonanceTier, '| atk', d.baseStats?.atk, 'def', d.baseStats?.def, 'hp', d.baseStats?.maxHp);
  console.log('   sources:', JSON.stringify(sources[d.id] || []));
}
console.log('--- materials ---');
for (const id of ['mat_v12_soul_sand','mat_v12_burial_iron','mat_v12_star_vein_gold','mat_v12_grey_fog_wood','mat_v12_fiend_bone_shard','mat_v12_core_black_gold','mat_v12_primordial_l1_fragment','mat_v12_primordial_l2_sample','herb_v12_soul_calming_grass','mat_v12_dao_trace_residue']) {
  const g = W.VOLUME12_GATHERING_ACTIONS.filter((a) => a.outputItemId === id || a.rareDrop?.itemId === id).map((a) => ({ id: a.id, map: a.reqMapId, dur: a.durationSec, qty: a.outputQty, rare: a.rareDrop?.chance ?? null, lvl: a.reqLevel }));
  const drops = monsters.filter((m) => (m.drops || []).some((d) => d.itemId === id)).map((m) => ({ id: m.id, chance: (m.drops || []).find((d) => d.itemId === id).chance, respawn: m.respawnSec ?? null, map: m.mapId }));
  console.log('MAT', id, '| gather', JSON.stringify(g), '| drops', JSON.stringify(drops.slice(0, 10)), 'count', drops.length, '| other', JSON.stringify((sources[id] || []).filter((s) => s.kind === 'recipe' || s.kind === 'quest')));
}
console.log('L1 sources by kind', JSON.stringify((sources['mat_v12_primordial_l1_fragment'] || []).reduce((a, s) => { a[s.kind] = (a[s.kind] || 0) + 1; return a; }, {})));
