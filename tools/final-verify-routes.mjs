// Stage XII-CONTENT-02-FINAL · FINAL-07 three-channel free order, minimal mainline route, XII-10 gate and return capability.
// Run: node --import tsx tools/final-verify-routes.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { clock } from '../src/game/stage_xii_content_02_player.ts';
Date.now = () => clock;

const T = await import('../src/game/testHelpers/tombVerifySamples.ts');
const F = await import('../src/game/testHelpers/fourPolesVerifySamples.ts');
const P = await import('../src/game/stage_xii_content_02_player.ts');
const V = await import('../src/game/data/volume12WorldData.ts');
const { MONSTERS } = await import('../src/game/data/maps.ts');
const V12 = await import('../src/game/systems/volume12System.ts');
const Q = await import('../src/game/systems/questSystem.ts');
const E = await import('../src/game/systems/explorationSystem.ts');
const { computeDerivedStats } = await import('../src/game/systems/statsSystem.ts');

const OUT = 'docs/reports/Stage-XII-CONTENT-02-FINAL-data';
mkdirSync(OUT, { recursive: true });

const CHANNEL = {
  soul: { name: '魂河', quests: ['q_v12_ch1_01_wan_hun_ferry', 'q_v12_ch1_02_jiu_qu_river', 'q_v12_ch1_03_counterflow_abyss'], boss: 'v12_boss_soul_river_emperor', flag: 'flag_v12_ch1_channel_complete', bossFlag: 'flag_v12_ch1_boss_defeated', maps: ['xii_m01_wan_hun_ferry', 'xii_m02_jiu_qu_soul_river', 'xii_m03_counterflow_abyss'] },
  tomb: { name: '葬坑', quests: ['q_v12_ch2_01_burial_waste', 'q_v12_ch2_02_emperor_mausoleum', 'q_v12_ch2_03_coffin_cavern'], boss: 'v12_boss_tomb_coffin_emperor', flag: 'flag_v12_ch2_channel_complete', bossFlag: 'flag_v12_ch2_boss_defeated', maps: ['xii_m04_emperor_burial_waste', 'xii_m05_myriad_emperor_mausoleum', 'xii_m06_black_coffin_sacrifice_cavern'] },
  four: { name: '四极', quests: ['q_v12_ch3_01_east_pole', 'q_v12_ch3_02_four_poles_plain', 'q_v12_ch3_03_prison_pillar'], boss: 'v12_boss_four_poles_emperor', flag: 'flag_v12_ch3_channel_complete', bossFlag: 'flag_v12_ch3_boss_defeated', maps: ['xii_m07_east_pole_sunken_star', 'xii_m08_four_poles_broken_plain', 'xii_m09_prison_pillar_abyss'] },
};
const M10 = 'xii_m10_grey_fog_border';
const questById = new Map(V.VOLUME12_QUESTS.map(q => [q.id, q]));

function freshGrown() {
  const s = P.previousVolume();
  assert(V12.enterVolume12(s, clock).ok);
  T.applyGrowth(s, 'C'); // disclosed pre-XI test input; identical to IMPL-C G1 as-delivered
  const stats = computeDerivedStats(s);
  s.currentHp = stats.maxHp; s.currentQi = stats.maxQi;
  return s;
}

function tryTravel(s, mapId) {
  const travel = P.bindTravel(s);
  try {
    travel(mapId);
    return { ok: s.currentMapId === mapId, currentMapId: s.currentMapId };
  } catch (e) {
    return { ok: false, error: String(e.message || e).slice(0, 160), currentMapId: s.currentMapId };
  }
}

function completeChannel(s, key) {
  const ch = CHANNEL[key];
  const travel = P.bindTravel(s);
  const log = [];
  for (const qid of ch.quests) {
    const q = questById.get(qid);
    Q.syncUnlockedMaps(s);
    travel(q.requiredMapId);
    Q.autoOfferMainQuests(s);
    if (!s.quests[qid]) assert(Q.acceptQuest(s, qid), 'accept ' + qid);
    for (const o of q.objectives) {
      if (o.type === 'explore') {
        if (!s.exploration.completedNodes.includes(o.targetId)) T.complete(s, o.targetId);
      } else {
        for (let k = 0; k < (o.required ?? 1); k++) assert(T.fightOnce(s, o.targetId), 'fight ' + o.targetId);
      }
    }
    Q.syncQuestProgress(s);
    assert.equal(s.quests[qid].status, 'completed', qid);
    assert(Q.claimQuestReward(s, qid).ok, 'claim ' + qid);
    V12.syncVolume12Progress(s, clock);
    log.push({ questId: qid, status: s.quests[qid].status, authority: s.volume12?.authorityLevel });
  }
  Q.syncUnlockedMaps(s);
  return {
    channel: key, quests: log, bossDefeated: s.defeatedBosses.includes(ch.boss), channelFlag: s.lore.plotFlags.includes(ch.flag), authority: s.volume12?.authorityLevel,
    unlockedChannelMaps: ch.maps.every(m => s.unlockedMaps.includes(m)), m10Unlocked: s.unlockedMaps.includes(M10),
  };
}

// ---------- 1) Six channel orders ----------
const ORDERS = [
  ['soul', 'tomb', 'four'], ['soul', 'four', 'tomb'], ['tomb', 'soul', 'four'],
  ['tomb', 'four', 'soul'], ['four', 'soul', 'tomb'], ['four', 'tomb', 'soul'],
];
const orderResults = [];
for (const order of ORDERS) {
  const s = freshGrown();
  const stages = [];
  const initial = { authority: s.volume12.authorityLevel, m10Unlocked: s.unlockedMaps.includes(M10), soulFlag: false, tombFlag: false, fourFlag: false };
  for (const key of order) {
    const res = completeChannel(s, key);
    stages.push(res);
  }
  Q.syncUnlockedMaps(s);
  V12.syncVolume12Progress(s, clock);
  const canM10 = V12.canTravelVolume12Map(s, M10).ok;
  const travelM10 = canM10 ? tryTravel(s, M10) : { ok: false, skipped: true, reason: 'canTravel false' };
  orderResults.push({
    order: order.join(' -> '), orderLabels: order.map(k => CHANNEL[k].name).join('→'),
    initial, stages,
    finalAuthority: s.volume12.authorityLevel,
    channelFlags: { soul: s.lore.plotFlags.includes(CHANNEL.soul.flag), tomb: s.lore.plotFlags.includes(CHANNEL.tomb.flag), four: s.lore.plotFlags.includes(CHANNEL.four.flag) },
    m10Unlocked: s.unlockedMaps.includes(M10), canTravelM10: canM10, actualTravelM10: travelM10,
    allBossesDefeated: ['soul', 'tomb', 'four'].every(k => s.defeatedBosses.includes(CHANNEL[k].boss)),
  });
}
console.log('ORDERS', JSON.stringify(orderResults.map(r => [r.order, r.finalAuthority, r.canTravelM10, r.actualTravelM10.ok, r.channelsIfAny || ''])));

// ---------- 2) Minimal mainline route: zero H / side / hidden / repeat / collection ----------
const min = freshGrown();
const minStages = [];
const startSnapshot = { authority: min.volume12.authorityLevel, relics: Object.keys(min.volume12.xiiRelics ?? {}).length, completedNodes: min.exploration.completedNodes.length, sideQuestEntries: Object.keys(min.quests).filter(k => k.startsWith('q_v12_side')).length };
for (const key of ['soul', 'tomb', 'four']) {
  const res = completeChannel(min, key);
  minStages.push({ ...res, stageSnapshot: { authority: min.volume12.authorityLevel, relics: Object.keys(min.volume12.xiiRelics ?? {}).length, chFlags: ['flag_v12_ch1_channel_complete', 'flag_v12_ch2_channel_complete', 'flag_v12_ch3_channel_complete'].filter(f => min.lore.plotFlags.includes(f)), m10Unlocked: min.unlockedMaps.includes(M10) } });
}
Q.syncUnlockedMaps(min);
V12.syncVolume12Progress(min, clock);
const minCanM10 = V12.canTravelVolume12Map(min, M10).ok;
const minM10Travel = tryTravel(min, M10);
assert(minM10Travel.ok, 'minimal route actual enter XII-10 failed');
const minRoute = {
  description: 'XI-17 fixture → XII → 3 channels mainline only (9 main quests) → 3 guardians defeated via production entry → 3 channel flags → P2 → actual travel into XII-10',
  startSnapshot,
  stages: minStages,
  optionalContent: {
    sideQuestsAccepted: Object.keys(min.quests).filter(k => k.startsWith('q_v12_side')).length,
    relics: Object.keys(min.volume12.xiiRelics ?? {}).length,
    collectionAchievements: Object.keys(min.volume12.xiiCollectionAchievements ?? {}).filter(k => min.volume12.xiiCollectionAchievements[k]?.rewarded).length,
    hiddenNodesCompleted: V.VOLUME12_NODES.filter(n => n.category === 'hidden' && min.exploration.completedNodes.includes(n.id)).length,
    repeatableNodesCompleted: V.VOLUME12_NODES.filter(n => n.category === 'repeatable' && min.exploration.completedNodes.includes(n.id)).length,
    netherworldFlags: min.lore.plotFlags.filter(f => f.startsWith('flag_v12_h0') || f.startsWith('flag_v12_netherworld')).length,
  },
  finalAuthority: min.volume12.authorityLevel,
  finalMapId: min.currentMapId,
  m10Unlocked: min.unlockedMaps.includes(M10), canTravelM10: minCanM10, actualEnterM10: minM10Travel,
  postCompletionPermissions: { authorityLevel: min.volume12.authorityLevel, r29StageId: min.volume12.r29StageId, xiandiInternalSubStage: min.volume12.xiandiInternalSubStage, p3Unlocked: min.volume12.authorityLevel !== 'P2' },
};
console.log('MINROUTE', JSON.stringify({ authority: minRoute.finalAuthority, map: minRoute.finalMapId, optional: minRoute.optionalContent, enter: minM10Travel }));

// ---------- 3) Gate matrix 8 combinations + illegal paths ----------
const comboFlags = [CHANNEL.soul.flag, CHANNEL.tomb.flag, CHANNEL.four.flag];
const combos = [];
for (const [a, b, c] of [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]]) {
  const x = structuredClone(min);
  x.lore.plotFlags = x.lore.plotFlags.filter(f => !comboFlags.includes(f));
  const on = [a, b, c];
  comboFlags.forEach((f, i) => { if (on[i]) x.lore.plotFlags.push(f); });
  x.unlockedMaps = x.unlockedMaps.filter(m => m !== M10);
  x.currentMapId = 'xii_m09_prison_pillar_abyss';
  Q.syncUnlockedMaps(x);
  const can = V12.canTravelVolume12Map(x, M10).ok;
  const tv = tryTravel(x, M10);
  combos.push({ soul: a, tomb: b, four: c, m10Unlocked: x.unlockedMaps.includes(M10), canTravelM10: can, actualTravelOk: tv.ok, actualMap: x.currentMapId });
}
console.log('COMBOS', JSON.stringify(combos.map(c => [c.soul, c.tomb, c.four, c.canTravelM10, c.actualTravelOk])));

const illegal = [];
function illegalProbe(label, mutate) {
  const x = structuredClone(min);
  // reset m10 state: remove m10 from unlocked & current map back to m09
  x.unlockedMaps = x.unlockedMaps.filter(m => m !== M10);
  x.currentMapId = 'xii_m09_prison_pillar_abyss';
  mutate(x);
  Q.syncUnlockedMaps(x);
  const can = V12.canTravelVolume12Map(x, M10).ok;
  const tv = tryTravel(x, M10);
  const overview = V12.getV12AuthorityOverview(x);
  illegal.push({ case: label, m10Unlocked: x.unlockedMaps.includes(M10), canTravelM10: can, actualTravelOk: tv.ok, travelError: tv.error ?? null, authority: x.volume12.authorityLevel, effectiveVerifiedAuthority: overview.effectiveVerifiedLevel, outcome: tv.ok ? 'ALLOWED' : 'BLOCKED' });
}
illegalProbe('forged single channel flag (soul only, no other channels)', x => {
  x.lore.plotFlags = x.lore.plotFlags.filter(f => !comboFlags.includes(f));
  x.lore.plotFlags.push(CHANNEL.soul.flag);
});
illegalProbe('all 3 channel flags removed', x => { x.lore.plotFlags = x.lore.plotFlags.filter(f => !comboFlags.includes(f)); });
illegalProbe('all 3 channel flags present but boss defeated flags + defeatedBosses records removed (missing real boss credentials)', x => {
  x.lore.plotFlags = x.lore.plotFlags.filter(f => f !== CHANNEL.soul.bossFlag && f !== CHANNEL.tomb.bossFlag && f !== CHANNEL.four.bossFlag);
  x.defeatedBosses = x.defeatedBosses.filter(id => id !== CHANNEL.soul.boss && id !== CHANNEL.tomb.boss && id !== CHANNEL.four.boss);
});
illegalProbe('all 9 relics collected but zero channel flags (relics cannot substitute channels)', x => {
  x.lore.plotFlags = x.lore.plotFlags.filter(f => !comboFlags.includes(f));
  // grant 9 relic records directly only as a probe of gate independence
  x.volume12.xiiRelics = x.volume12.xiiRelics ?? {};
  for (const r of ['relic_xii_c01_broken_soul_lantern', 'relic_xii_c02_jiuqu_soul_stone', 'relic_xii_c03_counterflow_stele', 'relic_xii_c04_nameless_emperor_rubbing', 'relic_xii_c05_slumber_coffin_eulogy', 'relic_xii_c06_black_coffin_seal_shard', 'relic_xii_c07_east_pole_boundary_stone', 'relic_xii_c08_broken_plain_stele_shard', 'relic_xii_c09_four_poles_pillar_chart']) x.volume12.xiiRelics[r] = x.volume12.xiiRelics[r] ?? { itemId: r, sourceId: 'probe', channel: 'probe', acquiredAt: clock };
});
illegalProbe('netherworld (XII-H) completion flags set but zero main channel flags', x => {
  x.lore.plotFlags = x.lore.plotFlags.filter(f => !comboFlags.includes(f));
  x.lore.plotFlags.push('flag_v12_netherworld_evidence_found', 'flag_v12_netherworld_boss_defeated', 'flag_v12_netherworld_core_returned');
});
illegalProbe('missing mainline quest claims: status reset to completed (not claimed) while channel flags kept', x => {
  for (const q of ['q_v12_ch1_03_counterflow_abyss', 'q_v12_ch2_03_coffin_cavern', 'q_v12_ch3_03_prison_pillar']) if (x.quests[q]) x.quests[q].status = 'active';
});

// ---------- 4) Return capability after entering XII-10 ----------
const ret = [];
const back = structuredClone(min);
const r0 = { map: back.currentMapId, authority: back.volume12.authorityLevel };
for (const mapId of ['xii_m01_wan_hun_ferry', 'xii_m04_emperor_burial_waste', 'xii_m07_east_pole_sunken_star']) {
  const tv = tryTravel(back, mapId);
  ret.push({ target: mapId, travel: tv, map: back.currentMapId, authority: back.volume12.authorityLevel, m10StillUnlocked: back.unlockedMaps.includes(M10) });
  const rtv = tryTravel(back, M10);
  ret[ret.length - 1].returnToM10 = rtv;
}
// Back-channel optional completion after XII-10 entry: side quest + hidden + repeatable in XII-07.
const travel = P.bindTravel(back);
travel('xii_m07_east_pole_sunken_star');
const relicBefore = Object.keys(back.volume12.xiiRelics ?? {}).length;
// side m07
const sq = 'q_v12_side_m07_unfalling_star';
let sideRes = null;
try {
  if (!back.quests[sq]) Q.autoOfferMainQuests(back);
  if (!back.quests[sq]) {
    // trigger node
    if (!back.exploration.completedNodes.includes('node_v12_m07_sunken_star_ruins')) T.complete(back, 'node_v12_m07_sunken_star_ruins');
    Q.syncQuestProgress(back);
    Q.acceptQuest(back, sq);
  }
  for (const o of questById.get(sq).objectives) if (!back.exploration.completedNodes.includes(o.targetId)) T.complete(back, o.targetId);
  Q.syncQuestProgress(back);
  const claim = Q.claimQuestReward(back, sq);
  sideRes = { accepted: Boolean(back.quests[sq]), status: back.quests[sq]?.status, claimOk: claim.ok, relicsAfter: Object.keys(back.volume12.xiiRelics ?? {}).length };
} catch (e) { sideRes = { error: String(e.message || e).slice(0, 160) }; }
// hidden node m07
let hiddenRes = null;
try {
  if (!back.exploration.completedNodes.includes('node_v12_m07_immovable_star')) T.complete(back, 'node_v12_m07_immovable_star');
  hiddenRes = { completed: back.exploration.completedNodes.includes('node_v12_m07_immovable_star') };
} catch (e) { hiddenRes = { error: String(e.message || e).slice(0, 160) }; }
// repeatable node m07 first completion
let repeatRes = null;
try {
  if (!back.exploration.completedNodes.includes('node_v12_m07_sunken_star_ore')) T.complete(back, 'node_v12_m07_sunken_star_ore');
  repeatRes = { completed: back.exploration.completedNodes.includes('node_v12_m07_sunken_star_ore'), cooldown: back.exploration.repeatableCooldowns?.['node_v12_m07_sunken_star_ore'] ?? null };
} catch (e) { repeatRes = { error: String(e.message || e).slice(0, 160) }; }
const backToM10 = tryTravel(back, M10);
const returns = {
  initial: r0, mapReturns: ret,
  afterEntryOptional: { sideQuest: sideRes, hidden: hiddenRes, repeatable: repeatRes, relicBefore, relicsAfter: Object.keys(back.volume12.xiiRelics ?? {}).length, authority: back.volume12.authorityLevel, m10StillUnlocked: back.unlockedMaps.includes(M10), backToM10 },
};

const out = {
  generatedAt: new Date(clock).toISOString(),
  sample: { label: 'As-delivered G1 legal sample (XI-17 fixture + disclosed C growth); can defeat all three guardians via production combat', panel: (() => { const st = computeDerivedStats(freshGrown()); return { atk: st.atk, def: st.def, maxHp: st.maxHp }; })() },
  sixOrders: orderResults,
  minimalMainlineRoute: minRoute,
  gateMatrix8: combos,
  illegalPathProbes: illegal,
  returnCapability: returns,
};
writeFileSync(`${OUT}/three-channel-final-route-matrix.json`, JSON.stringify(out, null, 2) + '\n');
console.log('ILLEGAL', JSON.stringify(illegal.map(x => [x.case.slice(0, 38), x.m10Unlocked, x.canTravelM10, x.outcome, x.effectiveVerifiedAuthority])));
console.log('RETURN', JSON.stringify({ maps: ret.map(x => [x.target, x.travel.ok, x.returnToM10.ok]), side: sideRes, hidden: hiddenRes, repeat: repeatRes, backToM10 }));
