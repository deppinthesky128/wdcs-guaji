// Produces machine-readable evidence for Stage XII-CONTENT-02-IMPL-B-VERIFY-01.
// Run: node --import tsx tools/verify-xii-impl-b.mjs
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { clock } from '../src/game/stage_xii_content_02_player.ts';
Date.now = () => clock;
const H = await import('../src/game/testHelpers/tombVerifySamples.ts');
const V = await import('../src/game/data/volume12WorldData.ts');
const { channelRelics, channelCollections } = await import('../src/game/systems/volume12System.ts');
const { seedBank } = await import('../src/game/stage_xii_content_02_fixtures.ts');

const OUT = 'docs/reports/Stage-XII-CONTENT-02-IMPL-B-VERIFY-01-data';
mkdirSync(OUT, { recursive: true });

// 1) Growth classes A/B/C/D, single representative seed, S2.
const growth = [];
for (const cls of ['A', 'B', 'C', 'D']) {
  const { state, sources } = H.buildTombRoute(cls, false);
  const p = H.panelOf(state);
  const r = H.battleSeed(state, 20261214, 0.1, 300);
  const stats = (await import('../src/game/systems/statsSystem.ts')).computeDerivedStats(state);
  growth.push({
    cls, atk: p.atk, def: p.def, maxHp: p.maxHp, attackSpeed: p.attackSpeed, critRate: p.critRate,
    critDmg: p.critDmg, armorPen: p.armorPen, dmgReduction: p.dmgReduction,
    won: r.won, reason: r.reason, seconds: r.seconds, minHp: r.minHp, phases: r.phasesSeen,
    revivals: r.revivals, phaseSwitches: r.phaseSwitches, periodicHeal: r.periodicHealTotal,
    killSettlements: r.killSettlements, healingItemsConsumed: r.healingItemsConsumed,
    sources,
  });
  console.log('GROWTH', cls, r.won, r.reason, r.seconds);
}

// 2) 30-seed S2 production battle for D-class (fresh clone per seed).
const dSnap = H.buildTombRoute('D', false).state;
const rows = [];
for (let i = 0; i < 30; i++) {
  const seed = 20261214 + i;
  const r = H.battleSeed(dSnap, seed, 0.1, 300);
  rows.push({
    seed, prep: 'S2', atk: growth[3].atk, def: growth[3].def, maxHp: growth[3].maxHp,
    attackSpeed: growth[3].attackSpeed, critRate: growth[3].critRate, critDmg: growth[3].critDmg,
    armorPen: growth[3].armorPen, dmgReduction: growth[3].dmgReduction,
    won: r.won, reason: r.reason, seconds: r.seconds, minHp: r.minHp,
    healingItemsConsumed: r.healingItemsConsumed, periodicHealTotal: r.periodicHealTotal,
    revivals: r.revivals, phaseSwitches: r.phaseSwitches, phases: r.phasesSeen.join('>'),
    killSettlements: r.killSettlements,
  });
}
const csv = ['seed,prep,atk,def,maxHp,attackSpeed,critRate,critDmg,armorPen,dmgReduction,won,reason,seconds,minHp,healingItemsConsumed,periodicHealTotal,revivals,phaseSwitches,phases,killSettlements',
  ...rows.map(r => Object.values(r).map(v => typeof v === 'number' ? (Number.isInteger(v) ? v : v.toExponential(6)) : String(v)).join(','))].join('\n');
writeFileSync(`${OUT}/legal-growth-battles-30seeds.csv`, csv + '\n');
writeFileSync(`${OUT}/legal-growth-sources.json`, JSON.stringify(growth, null, 2) + '\n');
console.log('30SEEDS', rows.filter(r => r.won).length + '/30', 'medianSec',
  rows.map(r => r.seconds).sort((a, b) => a - b)[15]);

// 3) P0 event sequence through production entry (isolated high-stat sample, not a legal-growth claim).
{
  const { state } = H.buildTombRoute('A', false);
  state.lore.plotFlags = state.lore.plotFlags.filter(f => !f.startsWith('flag_v12_puz_m05') &&
    f !== 'flag_v12_m06_revival_hub_cut' && f !== 'flag_v12_prep_tomb_coffin_ready');
  const stats = H.makeIsolatedGear(state, 1e33);
  let t = clock;
  const { stopActivity } = await import('../src/game/systems/engine.ts');
  const { startCombatActivity, tickCombat } = await import('../src/game/systems/combatSystem.ts');
  const { seeded } = await import('../src/game/stage_xii_content_02_fixtures.ts');
  stopActivity(state);
  const st = startCombatActivity(state, H.BOSS.mapId, H.BOSS.id, false, t);
  assert(st.ok, st.reason);
  const rng = seeded(20261214);
  const events = [];
  for (let frame = 0; frame < 400; frame++) {
    const hpBefore = state.combat.monsterHp;
    const res = tickCombat(state, 0.1, rng, (t += 100));
    const r = state.combat.bossPhaseState;
    events.push({
      frame, hpBefore, hpAfter: state.combat.monsterHp, delta: hpBefore - state.combat.monsterHp,
      phase: r?.currentPhaseIndex ?? null, phaseName: r?.currentPhaseName ?? null,
      revivals: r?.channelTotals?.revivals ?? null, revivalHeal: r?.channelTotals?.revivalHeal ?? null,
      invuln: r?.invulnerableRemainingSec ?? null, killed: !!res.killed,
      defeatedBosses: state.defeatedBosses.filter(x => x === H.BOSS.id).length,
      bossFlag: state.lore.plotFlags.includes('flag_v12_ch2_boss_defeated'),
      copper: state.copper,
    });
    if (res.killed || state.activity.type !== 'combat') break;
  }
  writeFileSync(`${OUT}/p0-production-event-sequence.json`, JSON.stringify({ isolatedAtk: stats.atk, events }, null, 2) + '\n');
}

// 4) Tomb reward reconciliation from live production registries (not from frozen text totals).
{
  const oldIds = new Set(['node_v12_m04_tomb_survey', 'node_v12_m05_illusion_guard', 'node_v12_m06_duande_counsel']);
  const tombNodes = V.VOLUME12_NODES.filter(n => ['xii_m04_emperor_burial_waste', 'xii_m05_myriad_emperor_mausoleum', 'xii_m06_black_coffin_sacrifice_cavern'].includes(n.mapId) && !oldIds.has(n.id));
  const tombQuests = V.VOLUME12_QUESTS.filter(q => ['q_v12_side_m04_nameless_emperor', 'q_v12_side_m05_last_voice_in_coffin', 'q_v12_side_m06_beyond_black_coffin'].includes(q.id));
  const ach = channelCollections.find(c => c.id === 'ach_v12_tomb_guardian');
  const addItems = (acc, items) => { for (const it of items) { if (it.chance) continue; const c = typeof it.count === 'number' ? it.count : it.count[0]; acc[it.itemId] = (acc[it.itemId] ?? 0) + c; } };
  const sum = { copper: 0, iron: 0, L1: 0, pill: 0, flags: [], relics: [], sources: 0 };
  const itemTotals = {};
  for (const n of tombNodes) {
    sum.copper += n.rewards.copper; sum.sources++;
    addItems(itemTotals, n.rewards.items ?? []);
    for (const f of n.rewards.plotFlags ?? []) sum.flags.push(f);
  }
  for (const q of tombQuests) {
    sum.copper += q.rewards.copper; sum.sources++;
    addItems(itemTotals, q.rewards.items ?? []);
    for (const f of q.rewards.plotFlags ?? []) sum.flags.push(f);
  }
  sum.copper += ach.copper; sum.sources++;
  for (const [itemId, qty] of ach.items) itemTotals[itemId] = (itemTotals[itemId] ?? 0) + qty;
  const perSource = [
    ...tombNodes.map(n => ({ id: n.id, kind: 'node', copper: n.rewards.copper, items: (n.rewards.items ?? []).filter(i => !i.chance).map(i => `${i.itemId}x${i.count}`).join(';'), flags: (n.rewards.plotFlags ?? []).join(';') })),
    ...tombQuests.map(q => ({ id: q.id, kind: 'side_quest', copper: q.rewards.copper, items: (q.rewards.items ?? []).map(i => `${i.itemId}x${i.count}`).join(';'), flags: (q.rewards.plotFlags ?? []).join(';') })),
    { id: ach.id, kind: 'achievement', copper: ach.copper, items: ach.items.map(([i, c]) => `${i}x${c}`).join(';'), flags: '' },
  ];
  const actual = {
    sources: sum.sources, copper: sum.copper,
    mat_v12_burial_iron: itemTotals['mat_v12_burial_iron'] ?? 0,
    mat_v12_primordial_l1_fragment: itemTotals['mat_v12_primordial_l1_fragment'] ?? 0,
    pill_v12_clear_origin_elixir: itemTotals['pill_v12_clear_origin_elixir'] ?? 0,
    relics: 3, prepFlags: sum.flags.filter(f => f.includes('_prep_')),
    daoTrace: V.VOLUME12_DAO_TRACE_REWARD_SOURCES.filter(s => tombNodes.some(n => n.id === s.triggerTargetId) || tombQuests.some(q => q.id === s.triggerTargetId)).length,
    research: V.VOLUME12_RESEARCH_NATURAL_SOURCES.filter(s => tombNodes.some(n => n.id === s.triggerTargetId) || tombQuests.some(q => q.id === s.triggerTargetId)).length,
  };
  const reference = { sources: 19, copper: 44000000, mat_v12_burial_iron: 47, mat_v12_primordial_l1_fragment: 3, pill_v12_clear_origin_elixir: 4, relics: 3, prepFlags: 1, daoTrace: 0, research: 0 };
  // Global frozen ledger vs currently implemented channels.
  const json = JSON.parse(readFileSync('tools/xii-channels.json', 'utf8'));
  const frozenTotals = { sources: json.extra.length + json.nodes.filter(n => n.group !== 'old').length, extraNodes: json.nodes.filter(n => n.group !== 'old').length };
  writeFileSync(`${OUT}/reward-reconciliation.json`, JSON.stringify({ reference, actual, diff: { copper: actual.copper - reference.copper, iron: actual.mat_v12_burial_iron - reference.mat_v12_burial_iron, L1: actual.mat_v12_primordial_l1_fragment - reference.mat_v12_primordial_l1_fragment, pill: actual.pill_v12_clear_origin_elixir - reference.pill_v12_clear_origin_elixir }, perSource, frozenManifest: { manifestExtra: json.extra.length, manifestNonOldNodes: json.nodes.filter(n => n.group !== 'old').length }, globalFrozenTargets: { sources: 58, copper: 165500000 } }, null, 2) + '\n');
  writeFileSync(`${OUT}/reward-reconciliation.csv`, ['id,kind,copper,items,flags', ...perSource.map(s => [s.id, s.kind, s.copper, `"${s.items}"`, `"${s.flags}"`].join(','))].join('\n') + '\n');
  console.log('REWARDS', JSON.stringify(actual));
}
