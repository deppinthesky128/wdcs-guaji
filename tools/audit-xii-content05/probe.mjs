import * as W from '../../src/game/data/volume12WorldData.ts';

const maps = W.VOLUME12_DARK_ALTAR_MAP_IDS;
console.log('DARK_ALTAR_MAPS', maps);
const mapSet = new Set(maps);

const monsters = Object.values(W.VOLUME12_MONSTERS);
console.log('total monsters', monsters.length);
const inMaps = monsters.filter(m => mapSet.has(m.mapId));
for (const m of inMaps) {
  console.log(JSON.stringify({id:m.id,name:m.name,mapId:m.mapId,level:m.level,hp:m.hp,atk:m.atk,def:m.def,boss:m.isBoss,tags:{mech:m.v12MechanismTag,cat:m.v12BossCategory},phases:Array.isArray(m.phases)?m.phases.length:null,keyRank:m.keyRank, dropCount:(m.drops||[]).length, respawn:m.respawnTime ?? m.spawnTimeSec ?? null, keys:Object.keys(m).filter(k=>/v12|phase|reviv|spawn|respawn|drop|exp|gold|cu|atkSpeed|hit|dodge|crit/i.test(k))}));
}
console.log('--- map monster refs ---');
for (const mid of maps) {
  const mp = W.VOLUME12_MAPS[mid];
  console.log(mid, JSON.stringify({bosses: mp.bosses, monsters: mp.monsters, nodeCount:(mp.nodeIds||[]).length, keys:Object.keys(mp)}));
}
console.log('--- nodes ---');
for (const mid of maps) {
  const ns = W.VOLUME12_NODES.filter(n => n.mapId === mid);
  console.log(mid, 'nodes', ns.length, ns.map(n=>n.id).join(','));
}
console.log('--- quests ---');
for (const mid of maps) {
  const qs = W.VOLUME12_QUESTS.filter(q => q.mapId === mid || (q.mapIds||[]).includes(mid));
  console.log(mid, 'quests', qs.length, qs.map(q=>q.id).join(','));
}
console.log('--- puzzles ---');
for (const mid of maps) {
  const ps = Object.values(W.VOLUME12_PUZZLES).filter(p => p.mapId === mid);
  console.log(mid, 'puzzles', ps.length, ps.map(p=>p.id).join(','));
}
console.log('--- gathering ---');
for (const mid of maps) {
  const gs = W.VOLUME12_GATHERING_ACTIONS.filter(g => g.mapId === mid);
  console.log(mid, 'gather', gs.length, gs.map(g=>g.id).join(','));
}
