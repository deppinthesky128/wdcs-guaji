import { ITEMS } from '../../src/game/data/items.ts';
const slots = {};
for (const d of Object.values(ITEMS)) {
  if (d.category !== 'equipment') continue;
  const r = d.reqRealmIndex ?? 0;
  if (r >= 26) { (slots[d.slot] ||= []).push({ id: d.id, name: d.name, realm: r, v12: d.v12GearResonanceTier ?? null, mod: d.modId ?? null, atk: d.baseStats?.atk ?? 0, def: d.baseStats?.def ?? 0 }); }
}
for (const sl of ['weapon','top','cloak','helmet','shoes','belt','gloves','necklace','ring','ring2','bottom','shoulder']) {
  const list = (slots[sl] || []).sort((a,b)=>b.realm-a.realm || (b.v12||0)-(a.v12||0));
  console.log('==', sl, list.length);
  for (const x of list.slice(0, 14)) console.log('  ', x.id, '|', x.name, '| realm', x.realm, '| v12tier', x.v12, '| atk', x.atk, '| mod', x.mod);
}
