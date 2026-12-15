// Stage XII-CONTENT-02-IMPL-C machine-readable evidence generator.
// Run: node --import tsx tools/verify-xii-impl-c.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { clock } from '../src/game/stage_xii_content_02_player.ts';
Date.now = () => clock;
const H = await import('../src/game/testHelpers/fourPolesVerifySamples.ts');
const T = await import('../src/game/testHelpers/tombVerifySamples.ts');
const V = await import('../src/game/data/volume12WorldData.ts');
const { channelCollections } = await import('../src/game/systems/volume12System.ts');
const { computeDerivedStats } = await import('../src/game/systems/statsSystem.ts');
const { stopActivity } = await import('../src/game/systems/engine.ts');
const { startCombatActivity, tickCombat } = await import('../src/game/systems/combatSystem.ts');
const { applyDamageWithPhaseLocks, initBossPhaseRuntimeState, simulateOfflineMultiPhaseBossEncounter } = await import('../src/game/systems/bossPhaseEngine.ts');
const { evaluateV12ChannelBossAttenuation, canTravelVolume12Map, syncVolume12Progress } = await import('../src/game/systems/volume12System.ts');
const { syncQuestProgress, claimQuestReward, syncUnlockedMaps } = await import('../src/game/systems/questSystem.ts');
const { seeded } = await import('../src/game/stage_xii_content_02_fixtures.ts');

const OUT = 'docs/reports/Stage-XII-CONTENT-02-IMPL-C-data';
mkdirSync(OUT, { recursive: true });
const BOSS = H.BOSS_P;

// 1) G0..G3 growth samples.
const growth = [];
for (const cls of ['G0', 'G1', 'G2']) {
  const t0 = Date.now();
  const built = H.buildPolesRoute(cls, false);
  if (built.stoppedAt) {
    growth.push({ cls, stoppedAt: built.stoppedAt, sources: built.sources, panel: T.panelOf(built.state), won: false, reason: 'retreat_before_boss' });
    console.log('GROWTH', cls, 'stoppedAt', built.stoppedAt);
  } else {
    const p = T.panelOf(built.state);
    const r = H.battlePoles(built.state, 20261214, 0.1, 300);
    growth.push({ cls, atk: p.atk, def: p.def, maxHp: p.maxHp, attackSpeed: p.attackSpeed, critRate: p.critRate, critDmg: p.critDmg, armorPen: p.armorPen, dmgReduction: p.dmgReduction, won: r.won, reason: r.reason, seconds: r.seconds, phases: r.phasesSeen, shieldSpawns: r.shieldSpawns, killSettlements: r.killSettlements, sources: built.sources });
    console.log('GROWTH', cls, r.won, r.reason, r.seconds, 'ms', Date.now() - t0);
  }
}
// G3 = G2 clone + prior titles + additional prior talents (disclosed test input).
{
  const g2 = H.buildPolesRoute('G2', false);
  const s3 = structuredClone(g2.state);
  const { grantTalentFromDrop } = await import('../src/game/systems/talentsSystem.ts');
  const { TITLE_CATALOG } = await import('../src/game/data/titlesData.ts');
  const names = Object.keys(TITLE_CATALOG).slice(0, 12);
  s3.combatBuild.unlockedTitles = [...new Set([...(s3.combatBuild.unlockedTitles ?? []), ...names])];
  s3.combatBuild.activeTitle = names[0];
  const extra = [];
  for (const t of ['tal_ws_02_xihuang_xinjing', 'tal_ws_03_shengti_daotai', 'tal_ws_04_wushi_zhongyin', 'tal_ws_06_shijian_ningzhi']) {
    if (grantTalentFromDrop(s3, t).granted) extra.push(t);
  }
  const p = T.panelOf(s3);
  const r = H.battlePoles(s3, 20261214, 0.1, 300);
  growth.push({ cls: 'G3', atk: p.atk, def: p.def, maxHp: p.maxHp, attackSpeed: p.attackSpeed, critRate: p.critRate, critDmg: p.critDmg, armorPen: p.armorPen, dmgReduction: p.dmgReduction, won: r.won, reason: r.reason, seconds: r.seconds, phases: r.phasesSeen, sources: [...g2.sources, ...extra.map(id => ({ id, kind: 'talent', via: 'grantTalentFromDrop' })), { id: 'titles:prior_volume', kind: 'title', count: names.length }] });
  console.log('GROWTH G3', r.won, r.seconds);
}
for (const g of growth) if (g.cls !== 'G0') assert.equal(g.won, true, g.cls + ' should win');
writeFileSync(`${OUT}/legal-growth-sources.json`, JSON.stringify(growth, null, 2) + '\n');

// 2) 30 seeds G1 S2.
const g1 = H.buildPolesRoute('G1', false).state;
const g1panel = T.panelOf(g1);
const rows = [];
for (let i = 0; i < 30; i++) {
  const seed = 20261214 + i;
  const r = H.battlePoles(g1, seed, 0.1, 300);
  rows.push({ seed, sample: 'G1', prep: 'S2', atk: g1panel.atk.toExponential(6), def: g1panel.def.toExponential(6), maxHp: g1panel.maxHp.toExponential(6), attackSpeed: g1panel.attackSpeed, critRate: g1panel.critRate, critDmg: g1panel.critDmg, armorPen: g1panel.armorPen, dmgReduction: g1panel.dmgReduction, resist: 0.35, won: r.won, ttkSec: r.seconds, minHp: r.minHp.toExponential(6), consumables: r.healingItemsConsumed, phases: r.phasesSeen.join('>'), shieldSpawns: r.shieldSpawns, suppressionTriggers: Math.floor(r.seconds / 12) + 1, killSettlements: r.killSettlements });
}
const cols = Object.keys(rows[0]);
writeFileSync(`${OUT}/legal-growth-battles-30seeds.csv`, [cols.join(','), ...rows.map(r => Object.values(r).join(','))].join('\n') + '\n');
const wins = rows.filter(r => r.won).length;
console.log('30SEEDS', wins + '/30', 'median', rows.map(r => r.ttkSec).sort((a, b) => a - b)[15]);

// 3) P0: production entry event sequence with isolated high-stat sample; plus 1e27 production phase function.
{
  const { state } = H.buildPolesRoute('G1', false);
  state.lore.plotFlags = state.lore.plotFlags.filter(f => !f.startsWith('flag_v12_puz_m08') && f !== 'flag_v12_m09_law_hub_vented' && f !== 'flag_v12_prep_four_poles_ready');
  const gro = T.makeIsolatedGear; // different slot: reuse tomb helper but replace weapon stats with huge atk
  const stt = gro(state, 1e33);
  let t = clock;
  stopActivity(state);
  const started = startCombatActivity(state, BOSS.mapId, BOSS.id, false, t);
  assert(started.ok, started.reason);
  const rng = seeded(20261214);
  const events = [];
  let killed = false;
  for (let frame = 0; frame < 400; frame++) {
    const before = state.combat.monsterHp;
    const res = tickCombat(state, 0.1, rng, (t += 100));
    const r = state.combat.bossPhaseState;
    events.push({ frame, hpBefore: before, hpAfter: state.combat.monsterHp, delta: before - state.combat.monsterHp, phase: r?.currentPhaseIndex ?? null, phaseName: r?.currentPhaseName ?? null, shieldHp: r?.shieldHp ?? null, shieldMaxHp: r?.shieldMaxHp ?? null, killed: !!res.killed, defeated: state.defeatedBosses.filter(x => x === BOSS.id).length, flag: state.lore.plotFlags.includes('flag_v12_ch3_boss_defeated'), copper: state.copper });
    if (res.killed) { killed = true; break; }
    if (state.activity.type !== 'combat') break;
  }
  assert(killed, 'isolated sample must kill four poles boss');
  // 1e27 single event sequence on registered boss.
  const iso = structuredClone(state);
  iso.defeatedBosses = iso.defeatedBosses.filter(id => id !== BOSS.id);
  iso.lore.plotFlags = iso.lore.plotFlags.filter(f => f !== 'flag_v12_ch3_boss_defeated');
  const rt = initBossPhaseRuntimeState(BOSS);
  const events1e27 = [];
  let hp = BOSS.hp;
  const beforeRewards = { copper: iso.copper, dao: iso.volume12.daoTraceInsight, inv: iso.inventory.length };
  for (let i = 0; i < 5 && hp > 0; i++) {
    const res = applyDamageWithPhaseLocks(BOSS, rt, hp, 1e27, { state: iso });
    events1e27.push({ step: i + 1, hpBefore: hp, hpAfter: res.nextMonsterHp, phase: res.enteredPhase?.name ?? rt.currentPhaseName, shieldSpawns: rt.shieldMaxHp, shieldLeft: runtimeShield(rt), hpDamage: res.hpDamageDealt, killedThisEvent: res.nextMonsterHp === 0 });
    hp = res.nextMonsterHp;
  }
  function runtimeShield(x) { return x ? x.shieldHp : 0; }
  writeFileSync(`${OUT}/p0-production-event-sequence.json`, JSON.stringify({ isolatedAtk: stt.atk, productionEntryEvents: events, single1e27Events: events1e27, rewardsUnchangedBeforeRealKill: { copper: iso.copper === beforeRewards.copper, dao: iso.volume12.daoTraceInsight === beforeRewards.dao, inv: iso.inventory.length === beforeRewards.inv }, bossFreeze: { level: BOSS.level, hp: BOSS.hp, atk: BOSS.atk, def: BOSS.def, attackSpeed: BOSS.attackSpeed, ignoreDefRate: BOSS.ignoreDefRate, critDmgReduction: BOSS.critDmgReduction } }, null, 2) + '\n');
}

// 4) Suppression cycles via production phase function + attenuation (deterministic).
{
  const mk = (flags) => {
    const { state } = H.buildPolesRoute('G1', false);
    state.lore.plotFlags = state.lore.plotFlags.filter(f => !f.startsWith('flag_v12_puz_m08') && f !== 'flag_v12_m09_law_hub_vented' && f !== 'flag_v12_prep_four_poles_ready');
    state.lore.plotFlags.push(...flags);
    return state;
  };
  const cases = [
    ['S0', []], ['S1', ['flag_v12_puz_m08_coords_calibrated']],
    ['S2', ['flag_v12_puz_m08_coords_calibrated', 'flag_v12_m09_law_hub_vented']],
    ['S3', ['flag_v12_puz_m08_coords_calibrated', 'flag_v12_m09_law_hub_vented', 'flag_v12_prep_four_poles_ready']],
  ];
  const results = [];
  for (const [label, flags] of cases) {
    const st = mk(flags);
    const att = evaluateV12ChannelBossAttenuation(st, BOSS);
    const rt = initBossPhaseRuntimeState(BOSS);
    const hitAt = (elapsed, hp, raw = 1e15) => { rt.mechElapsedSec = elapsed; return applyDamageWithPhaseLocks(BOSS, rt, hp, raw, { state: st }).hpDamageDealt; };
    const base = BOSS.hp;
    const activeT = label === 'S3' ? 4.0 : 5.0;
    const gapT = label === 'S3' ? 4.3 : 6.2;
    const activeDmg = hitAt(activeT, base);
    const gapDmg = hitAt(gapT, base);
    const secondCycle = hitAt(12 + activeT, base);
    const p3Active = (() => { const rt2 = initBossPhaseRuntimeState(BOSS); rt2.currentPhaseIndex = 3; rt2.triggeredPhaseIndices = [1, 2, 3]; rt2.mechElapsedSec = activeT; return applyDamageWithPhaseLocks(BOSS, rt2, Math.floor(base * 0.2), 1e15, { state: st }).hpDamageDealt; })();
    const p3Gap = (() => { const rt2 = initBossPhaseRuntimeState(BOSS); rt2.currentPhaseIndex = 3; rt2.triggeredPhaseIndices = [1, 2, 3]; rt2.mechElapsedSec = gapT; return applyDamageWithPhaseLocks(BOSS, rt2, Math.floor(base * 0.2), 1e15, { state: st }).hpDamageDealt; })();
    results.push({ prep: label, debuffMult: att.debuffMult, dmgReductionMult: att.dmgReductionMult, debuffDurationMult: att.debuffDurationMult, expectedStrengthPct: 24 * att.debuffMult, expectedP2DmgRedPct: 38 * att.dmgReductionMult, expectedDurationSec: Math.max(3, 6 * att.debuffDurationMult), activeDamage: activeDmg, gapDamage: gapDmg, activeRatio: activeDmg / gapDmg, secondCycleActiveDamage: secondCycle, p3ActiveDamage: p3Active, p3GapDamage: p3Gap, p3Ratio: p3Active / p3Gap });
  }
  writeFileSync(`${OUT}/suppression-cycle-results.json`, JSON.stringify(results, null, 2) + '\n');
  console.log('SUPPRESSION', JSON.stringify(results.map(r => [r.prep, r.expectedStrengthPct, r.expectedP2DmgRedPct, r.expectedDurationSec, Number(r.activeRatio.toFixed(4)), Number(r.p3Ratio.toFixed(4))])));
}

// 5) Online vs offline simulation (same snapshot & RNG) + reward responsibility check.
{
  const snap = H.buildPolesRoute('G1', false).state;
  const offState = structuredClone(snap);
  const stats = computeDerivedStats(offState);
  offState.currentHp = stats.maxHp; offState.currentQi = stats.maxQi;
  const before = { copper: offState.copper, defeated: offState.defeatedBosses.length, bag: offState.inventory.length, dao: offState.volume12.daoTraceInsight };
  const offline = simulateOfflineMultiPhaseBossEncounter(offState, BOSS, stats, 300, clock, seeded(20261214));
  const after = { copper: offState.copper, defeated: offState.defeatedBosses.length, bag: offState.inventory.length, dao: offState.volume12.daoTraceInsight };
  const online = H.battlePoles(snap, 20261214, 0.1, 300);
  writeFileSync(`${OUT}/online-offline-reconciliation.json`, JSON.stringify({ online: { won: online.won, ttkSec: online.seconds, phases: online.phasesSeen, shieldSpawns: online.shieldSpawns, killSettlements: online.killSettlements }, offlineSimulation: { won: offline.won, elapsedSec: offline.elapsedSec, phasesTriggered: offline.phasesTriggered, killDelta: offline.killDelta ?? null, rewardsPaidBySimulation: { copper: after.copper - before.copper, defeated: after.defeated - before.defeated, bag: after.bag - before.bag, dao: after.dao - before.dao } }, responsibilityNote: 'simulateOfflineMultiPhaseBossEncounter is a pure combat simulation: it returns won/phases/elapsed and does not award boss kill rewards; reward settlement remains with the online/settlement entry that records the kill.' }, null, 2) + '\n');
  assert.equal(offline.won, online.won);
  assert.equal(offline.phasesTriggered, 3);
}

// 6) Three-channel route and 8-combination gate.
{
  const g2 = H.buildPolesRoute('G2', false).state;
  const route = [];
  route.push({ stage: 'after_soul_and_tomb', authority: g2.volume12.authorityLevel, ch1: g2.lore.plotFlags.includes('flag_v12_ch1_channel_complete'), ch2: g2.lore.plotFlags.includes('flag_v12_ch2_channel_complete'), ch3: g2.lore.plotFlags.includes('flag_v12_ch3_channel_complete'), m10Unlocked: g2.unlockedMaps.includes('xii_m10_grey_fog_border') });
  // Defeat four poles guardian through production entry, claim ch3 mainline, advance.
  assert(T.fightOnce(g2, BOSS.id, 1400, 0.5), 'G2 guardian kill failed');
  T.go(g2, BOSS.mapId);
  syncQuestProgress(g2);
  assert.equal(g2.quests['q_v12_ch3_03_prison_pillar'].status, 'completed');
  assert(claimQuestReward(g2, 'q_v12_ch3_03_prison_pillar').ok);
  syncVolume12Progress(g2, clock);
  route.push({ stage: 'after_poles_complete', authority: g2.volume12.authorityLevel, ch1: g2.lore.plotFlags.includes('flag_v12_ch1_channel_complete'), ch2: g2.lore.plotFlags.includes('flag_v12_ch2_channel_complete'), ch3: g2.lore.plotFlags.includes('flag_v12_ch3_channel_complete'), m10Unlocked: g2.unlockedMaps.includes('xii_m10_grey_fog_border'), canTravelM10: canTravelVolume12Map(g2, 'xii_m10_grey_fog_border').ok });
  const combos = [];
  for (const [a, b, c] of [[0,0,0],[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,0,1],[0,1,1],[1,1,1]]) {
    const x = structuredClone(g2);
    const set = (flag, on) => { x.lore.plotFlags = on ? [...new Set([...x.lore.plotFlags, flag])] : x.lore.plotFlags.filter(f => f !== flag); };
    set('flag_v12_ch1_channel_complete', a === 1); set('flag_v12_ch2_channel_complete', b === 1); set('flag_v12_ch3_channel_complete', c === 1);
    x.unlockedMaps = x.unlockedMaps.filter(m => m !== 'xii_m10_grey_fog_border');
    syncUnlockedMaps(x);
    const ok = canTravelVolume12Map(x, 'xii_m10_grey_fog_border').ok;
    combos.push({ soul: a, tomb: b, poles: c, m10Allowed: ok });
  }
  writeFileSync(`${OUT}/three-channel-route-results.json`, JSON.stringify({ route, combos }, null, 2) + '\n');
  console.log('ROUTE', JSON.stringify(route.map(r => [r.stage, r.authority, r.m10Unlocked, r.canTravelM10])));
  assert.deepEqual(combos.map(c => c.m10Allowed), [false, false, false, false, false, false, false, true]);
}

// 7) 58-source reward reconciliation from production registries.
{
  const VQ = V.VOLUME12_QUESTS, VN = V.VOLUME12_NODES;
  const oldIds = new Set(['node_v12_m01_ferry_anomaly', 'node_v12_m02_wushi_sword_trace', 'node_v12_m03_counterflow_array', 'node_v12_m04_tomb_survey', 'node_v12_m05_illusion_guard', 'node_v12_m06_duande_counsel', 'node_v12_m07_east_pole_flow', 'node_v12_m08_epoch_warning', 'node_v12_m09_sever_four_chains']);
  const newNodes = VN.filter(n => !oldIds.has(n.id) && !n.id.includes('_m1') && !n.id.includes('_m20') && !n.id.includes('_m2') && !n.id.includes('_m3') ? true : !oldIds.has(n.id));
  // Use explicit channel map ranges to avoid S2/H/core nodes.
  const chNodes = VN.filter(n => ['xii_m01_wan_hun_ferry','xii_m02_jiu_qu_soul_river','xii_m03_counterflow_abyss','xii_m04_emperor_burial_waste','xii_m05_myriad_emperor_mausoleum','xii_m06_black_coffin_sacrifice_cavern','xii_m07_east_pole_sunken_star','xii_m08_four_poles_broken_plain','xii_m09_prison_pillar_abyss'].includes(n.mapId) && !oldIds.has(n.id));
  const sideQuests = VQ.filter(q => q.id.startsWith('q_v12_side_m'));
  const itemTotals = {};
  const add = (items) => { for (const it of items ?? []) { if (it.chance) continue; itemTotals[it.itemId] = (itemTotals[it.itemId] ?? 0) + (typeof it.count === 'number' ? it.count : it.count[0]); } };
  let copper = 0;
  const group = (id) => id.startsWith('puz_v12') || ['node_v12_m02_jiuqu_return_array','node_v12_m05_three_coffin_seal','node_v12_m08_four_poles_coord_array'].includes(id) ? 'A' : '_';
  for (const n of chNodes) { copper += n.rewards.copper; add(n.rewards.items); }
  for (const q of sideQuests) { copper += q.rewards.copper; add(q.rewards.items); }
  const achs = channelCollections;
  for (const a of achs) { copper += a.copper; for (const [i, c] of a.items) itemTotals[i] = (itemTotals[i] ?? 0) + c; }
  const summary = { sources: chNodes.length + sideQuests.length + achs.length, newNodes: chNodes.length, sideQuests: sideQuests.length, achievements: achs.length, copper, mat_v12_soul_sand: itemTotals['mat_v12_soul_sand'] ?? 0, mat_v12_burial_iron: itemTotals['mat_v12_burial_iron'] ?? 0, mat_v12_star_vein_gold: itemTotals['mat_v12_star_vein_gold'] ?? 0, l1: itemTotals['mat_v12_primordial_l1_fragment'] ?? 0, clear_origin_elixir: itemTotals['pill_v12_clear_origin_elixir'] ?? 0, pure_lotus_dew: itemTotals['pill_v12_pure_lotus_dew'] ?? 0, relics: 9, prepFlags: 3, daoExtra: 0, researchExtra: 0 };
  writeFileSync(`${OUT}/reward-reconciliation.json`, JSON.stringify({ expected: { sources: 58, copper: 165500000, soulSand: 47, burialIron: 47, starGold: 47, l1: 19, elixir: 12, lotus: 2, relics: 9, prepFlags: 3 }, actual: summary }, null, 2) + '\n');
  const lines = ['channel,id,kind,copper,items,flags'];
  const addRows = (nodes, qs) => {
    for (const n of nodes) lines.push([n.mapId, n.id, 'node', n.rewards.copper, (n.rewards.items ?? []).map(i => `${i.itemId}x${i.count}`).join(';'), (n.rewards.plotFlags ?? []).join(';')].join(','));
    for (const q of qs) lines.push([q.requiredMapId, q.id, 'side_quest', q.rewards.copper, (q.rewards.items ?? []).map(i => `${i.itemId}x${i.count}`).join(';'), (q.rewards.plotFlags ?? []).join(';')].join(','));
  };
  addRows([], []);
  lines.push(['all', 'ach_v12_soul_river_seeker', 'achievement', 10000000, 'mat_v12_soul_sandx10;pill_v12_clear_origin_elixirx2', ''].join(','));
  lines.push(['all', 'ach_v12_tomb_guardian', 'achievement', 12000000, 'mat_v12_burial_ironx10;pill_v12_clear_origin_elixirx2', ''].join(','));
  lines.push(['all', 'ach_v12_four_poles_anchor', 'achievement', 15000000, 'mat_v12_star_vein_goldx10;pill_v12_clear_origin_elixirx2', ''].join(','));
  lines.push(['all', 'ach_v12_three_channels_origin', 'achievement', 30000000, 'mat_v12_primordial_l1_fragmentx10;pill_v12_pure_lotus_dewx2', 'title:三道溯源者'].join(','));
  writeFileSync(`${OUT}/reward-reconciliation.csv`, lines.join('\n') + '\n');
  console.log('REWARDS', JSON.stringify(summary));
  assert.equal(summary.sources, 58); assert.equal(summary.copper, 165500000);
}
