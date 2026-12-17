import fs from 'node:fs';
import path from 'node:path';
import * as W from '../../src/game/data/volume12WorldData.ts';
import * as C03 from '../../src/game/data/volume12Content03Data.ts';
import * as C04 from '../../src/game/data/volume12Content04Data.ts';
import { TITLE_CATALOG } from '../../src/game/data/titlesData.ts';

const OUT = path.resolve('docs/design/volume12/content05/baseline/_raw');
fs.mkdirSync(OUT, { recursive: true });
const write = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1));

const ALTAR = W.VOLUME12_DARK_ALTAR_MAP_IDS;
const ALTAR_SET = new Set(ALTAR);

// 1. maps
const maps = {};
for (const mid of ALTAR) {
  const m = W.VOLUME12_MAPS[mid];
  const nodes = W.VOLUME12_NODES.filter(n => n.mapId === mid);
  const monsters = Object.values(W.VOLUME12_MONSTERS).filter(x => x.mapId === mid).map(x => x.id);
  const puzzles = Object.values(W.VOLUME12_PUZZLES || {}).filter(p => p.mapId === mid).map(p => p.id);
  const quests = W.VOLUME12_QUESTS.filter(q => q.requiredMapId === mid || q.mapId === mid || (q.mapIds || []).includes(mid) || (q.objectives || []).some(o => String(o.targetId || '').includes('m2'))).filter(q => { const req = q.requiredMapId; if (req) return req === mid; return (q.objectives||[]).some(o => W.VOLUME12_NODES.some(n => n.id===o.targetId && n.mapId===mid) || (W.VOLUME12_MONSTERS[o.targetId] && W.VOLUME12_MONSTERS[o.targetId].mapId===mid)); }).map(q => ({ id: q.id, title: q.title, objectives: q.objectives, rewards: q.rewards, prereqQuestId: q.prereqQuestId }));
  const gather = W.VOLUME12_GATHERING_ACTIONS.filter(g => g.mapId === mid).map(g => g.id);
  maps[mid] = { map: m, nodes, monsters, puzzles, quests, gather };
}
write('maps.json', maps);

// 2. monsters (full defs for altar maps + ancestors + protectors + plateau)
const allMon = Object.values(W.VOLUME12_MONSTERS);
const altarMon = allMon.filter(m => ALTAR_SET.has(m.mapId) || W.VOLUME12_ANCESTOR_BOSS_IDS.includes(m.id));
write('monsters_altar_full.json', {
  ids: altarMon.map(m => m.id),
  totalV12Monsters: allMon.length,
  monsters: Object.fromEntries(altarMon.map(m => [m.id, m])),
  allMonsterIds: allMon.map(m => ({ id: m.id, name: m.name, mapId: m.mapId, tier: m.tier, level: m.level })),
});

// 3. dao trace sources
const daoAll = W.VOLUME12_DAO_TRACE_REWARD_SOURCES;
const daoAltar = daoAll.filter(s => ALTAR_SET.has(s.mapId));
write('dao_trace_sources.json', {
  total: daoAll.length,
  sum: daoAll.reduce((a, s) => a + s.amount, 0),
  byCategory: daoAll.reduce((a, s) => { a[s.category] = (a[s.category] || 0) + s.amount; return a; }, {}),
  altarTotal: daoAltar.reduce((a, s) => a + s.amount, 0),
  altarSources: daoAltar,
  all: daoAll,
});

// 4. research
write('research.json', {
  naturalSources: W.VOLUME12_RESEARCH_NATURAL_SOURCES,
  materialActions: W.VOLUME12_RESEARCH_MATERIAL_ACTIONS,
  max: W.VOLUME12_RESEARCH_PCT_MAX,
});

// 5. achievements & titles
const v12Ach = W.VOLUME12_ACHIEVEMENTS;
const titles = Object.entries(TITLE_CATALOG).map(([k, v]) => ({ key: k, ...v }));
write('achievements_titles.json', {
  v12Achievements: v12Ach,
  titleCatalogCount: titles.length,
  v12Titles: titles.filter(t => JSON.stringify(t).includes('第十二卷') || JSON.stringify(t).includes('V12') || String(t.id||'').includes('v12') || String(t.id||'').includes('title_v12')),
  allTitles: titles.map(t => ({ key: t.key, id: t.id ?? null, name: t.name, tier: t.tier, source: t.source, equippedBonuses: t.equippedBonuses })),
});

console.log('done', Object.keys(maps), 'altarSources', daoAltar.length, daoAltar.reduce((a,s)=>a+s.amount,0), 'monsters', altarMon.length, 'titles', titles.length);
