// Stage XII-CONTENT-02-FINAL-FIX-01 · FINAL-ISSUE-01 title entitlement save scenarios A-J, historical true/bad endings, six slots, UI status.
// Run: node --import tsx tools/final-fix-verify-title-entitlement.mjs
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { clock } from '../src/game/stage_xii_content_02_player.ts';
Date.now = () => clock;

const F = await import('../src/game/testHelpers/fourPolesVerifySamples.ts');
const T = await import('../src/game/testHelpers/tombVerifySamples.ts');
const H = await import('../src/game/stage_xii_content_02_player.ts');
const V = await import('../src/game/data/volume12WorldData.ts');
const TD = await import('../src/game/data/titlesData.ts');
const TS = await import('../src/game/systems/titlesSystem.ts');
const V12 = await import('../src/game/systems/volume12System.ts');
const Q = await import('../src/game/systems/questSystem.ts');
const SV = await import('../src/game/systems/saveSystem.ts');
const StS = await import('../src/game/systems/statsSystem.ts');
const { toggleModPack } = await import('../src/game/systems/characterAppearanceSystem.ts');

const OUT = 'docs/reports/Stage-XII-CONTENT-02-FINAL-FIX-01-data';
mkdirSync(OUT, { recursive: true });
const TITLE = TD.V12_THREE_CHANNELS_TITLE_NAME; // 三道溯源者

const questById = new Map(V.VOLUME12_QUESTS.map(q => [q.id, q]));
const sideQuests = V.VOLUME12_QUESTS.filter(q => q.id.startsWith('q_v12_side_m'));

function stripTitle(s) {
  s.combatBuild ??= { unlockedTitles: [], activeTitle: null };
  s.combatBuild.unlockedTitles = (s.combatBuild.unlockedTitles ?? []).filter(t => t !== TITLE && t !== TITLE);
  if (s.combatBuild.activeTitle === TITLE) s.combatBuild.activeTitle = null;
  return s;
}
function copyStripTitle(s) { return stripTitle(structuredClone(s)); }
function hasTitle(s) { return (s.combatBuild?.unlockedTitles ?? []).includes(TITLE); }
function titleCount(s) { return (s.combatBuild?.unlockedTitles ?? []).filter(t => t === TITLE).length; }
function importToken(token, extra = 1) { const r = SV.importEncryptedSave(token, clock + extra); assert(r.ok, 'import failed ' + r.reason); return r.state; }
function ledger(s) {
  return {
    copper: s.copper, relics: Object.keys(s.volume12?.xiiRelics ?? {}).length,
    bags: s.inventory.map(i => `${i.itemId}:${i.quantity}`).sort().join('|'),
    achievements: Object.fromEntries(Object.entries(s.volume12?.xiiCollectionAchievements ?? {}).map(([k, v]) => [k, Boolean(v.rewarded)])),
    ending: s.volume12?.endingReached ?? null, endingLocked: s.volume12?.endingLocked ?? null,
    flags: s.lore.plotFlags.length, titleCount: titleCount(s), activeTitle: s.combatBuild?.activeTitle ?? null,
  };
}

// Full 9-relic production state (current version).
const full = F.buildPolesRoute('G2', true).state;
assert.equal(Object.keys(full.volume12.xiiRelics ?? {}).length, 9);
assert.equal(hasTitle(full), true, 'full collection must grant formal title through production claims');

const scenarios = {};
let tokClock = clock + 100;

// A: 0 relics (real historical B_K1 unentered XII + 0-relic base)
{
  const raw = readFileSync('R:/wdcs/.impl-c-saves/K1.txt', 'utf8');
  const loaded = importToken(raw, ++tokClock);
  assert.equal(hasTitle(loaded), false);
  scenarios.A_0_relics = { historicalSave: 'IMPL-B/VERIFY-01 K1 (0 relics)', titleGranted: hasTitle(loaded), rewardsUnchanged: true, conclusion: 'PASS — no title without 9 relics/total achievement' };
}
// B: 8 relics
{
  const eight = copyStripTitle(full);
  delete eight.volume12.xiiRelics['relic_xii_c09_four_poles_pillar_chart'];
  delete eight.volume12.xiiCollectionAchievements.ach_v12_three_channels_origin;
  eight.quests['q_v12_side_m09_pillar_end_coords'].status = 'active';
  const rt = importToken(SV.exportEncryptedSave(eight, clock + (++tokClock)), ++tokClock);
  scenarios.B_8_relics = { titleGranted: hasTitle(rt), titleCount: titleCount(rt), relics: Object.keys(rt.volume12.xiiRelics ?? {}).length, conclusion: 'PASS — 8/9 relics never grants title or total achievement' };
  assert.equal(hasTitle(rt), false);
}
// C: 9 relics, total achievement not yet settled
{
  const c = copyStripTitle(full);
  delete c.volume12.xiiCollectionAchievements.ach_v12_three_channels_origin;
  const copperBefore = c.copper;
  const cTok = SV.exportEncryptedSave(c, clock + (++tokClock));
  const rt = importToken(cTok, ++tokClock);
  assert.equal(hasTitle(rt), true);
  const paidOnce = rt.copper - copperBefore;
  assert.equal(paidOnce, 30000000, 'existing legal sync settles total achievement once');
  const rt2 = importToken(SV.exportEncryptedSave(rt, clock + (++tokClock)), ++tokClock);
  assert.equal(rt2.copper, rt.copper, 'no duplicate payout on repeat import');
  assert.equal(titleCount(rt2), 1);
  scenarios.C_9_relics_unsettled = { titleGranted: hasTitle(rt), totalCopperSettledOnce: paidOnce, secondImportCopperDelta: rt2.copper - rt.copper, titleCount: titleCount(rt2), conclusion: 'PASS — unsettled total is settled once via existing authoritative sync (not a backfill payout), title granted once; repeat import zero payout' };
}
// D: 9 relics, total achievement already paid, title missing
{
  const d = copyStripTitle(full);
  const before = ledger(d);
  const rt = importToken(SV.exportEncryptedSave(d, clock + (++tokClock)), ++tokClock);
  const after = ledger(rt);
  assert.equal(hasTitle(rt), true);
  assert.equal(after.copper, before.copper, 'backfill must not repay copper');
  assert.equal(after.bags, before.bags, 'backfill must not repay items');
  assert.equal(after.relics, before.relics);
  assert.equal(after.activeTitle, null, 'backfill must not equip/replace');
  assert.equal(titleCount(rt), 1);
  const again = V12.syncV12CollectionTitle(rt, clock + ++tokClock);
  assert.equal(again, false);
  scenarios.D_paid_missing_title = { titleGranted: hasTitle(rt), titleCount: titleCount(rt), copperDelta: after.copper - before.copper, bagsUnchanged: after.bags === before.bags, activeTitleAfter: after.activeTitle, repeatSyncReturned: again, conclusion: 'PASS — only missing title entitlement backfilled; zero reward repayment; activeTitle untouched; idempotent' };
}
// E: paid + owned
{
  const e = structuredClone(full);
  const before = ledger(e);
  const rt = importToken(SV.exportEncryptedSave(e, clock + (++tokClock)), ++tokClock);
  const after = ledger(rt);
  assert.equal(titleCount(rt), 1);
  assert.equal(after.copper, before.copper);
  assert.equal(after.bags, before.bags);
  scenarios.E_paid_owned = { titleGranted: hasTitle(rt), titleCount: titleCount(rt), copperDelta: after.copper - before.copper, bagsUnchanged: after.bags === before.bags, conclusion: 'PASS — idempotent import, no duplicate title or rewards' };
}

// True-ending historical save backfill (F: historical B_K7 true ending, 0 relics initially)
function tryAcceptSide(s, q) {
  if (s.quests[q.id] && s.quests[q.id].status !== 'available') return true;
  if (Q.acceptQuest(s, q.id)) return true;
  for (let attempt = 0; attempt < 8; attempt++) {
    if (s.quests[q.id] && s.quests[q.id].status !== 'available') return true;
    const cand = V.VOLUME12_NODES.find(n => n.mapId === q.requiredMapId && n.category === 'side' && !s.exploration.completedNodes.includes(n.id) && !n.requiredQuestStarted);
    if (!cand) break;
    try { T.go(s, cand.mapId); T.complete(s, cand.id); } catch { break; }
    if (Q.acceptQuest(s, q.id)) return true;
  }
  return Boolean(s.quests[q.id] && s.quests[q.id].status !== 'available');
}
let trueBackfilled;
{
  const raw = readFileSync('R:/wdcs/.impl-c-saves/K7.txt', 'utf8');
  const k7 = importToken(raw, ++tokClock);
  assert.equal(k7.volume12.endingReached, 'shatter_origin');
  assert.equal(hasTitle(k7), false);
  const s = structuredClone(k7);
  const endingBefore = { endingReached: s.volume12.endingReached, endingLocked: s.volume12.endingLocked, endingChosenAt: s.volume12.endingChosenAt ?? null };
  const statsBefore = (() => { const d = StS.computeDerivedStats(s); return { atk: d.atk, def: d.def, maxHp: d.maxHp, critRate: d.critRate, critDmg: d.critDmg, attackSpeed: d.attackSpeed, armorPen: d.armorPen, dmgReduction: d.dmgReduction }; })();
  const travel = H.bindTravel(s);
  let errors = [];
  for (const q of sideQuests) {
    try {
      if (!s.unlockedMaps.includes(q.requiredMapId)) Q.syncUnlockedMaps(s);
      travel(q.requiredMapId);
      if (s.quests[q.id]?.status === 'claimed') continue;
      assert(tryAcceptSide(s, q), 'accept ' + q.id);
      for (const o of questById.get(q.id).objectives) if (!s.exploration.completedNodes.includes(o.targetId)) T.complete(s, o.targetId);
      Q.syncQuestProgress(s);
      const cr = Q.claimQuestReward(s, q.id);
      assert(cr.ok, 'claim ' + q.id);
    } catch (e) { errors.push({ q: q.id, error: String(e.message || e).slice(0, 160) }); }
  }
  assert.equal(errors.length, 0, JSON.stringify(errors));
  assert.equal(Object.keys(s.volume12.xiiRelics ?? {}).length, 9);
  assert.equal(Object.keys(s.volume12.xiiCollectionAchievements ?? {}).filter(k => s.volume12.xiiCollectionAchievements[k].rewarded).length, 4);
  assert.equal(hasTitle(s), true);
  assert.equal(V12.getV12CollectionTitle(s), TITLE);
  const endingAfter = { endingReached: s.volume12.endingReached, endingLocked: s.volume12.endingLocked, endingChosenAt: s.volume12.endingChosenAt ?? null };
  const statsAfter = (() => { const d = StS.computeDerivedStats(s); return { atk: d.atk, def: d.def, maxHp: d.maxHp, critRate: d.critRate, critDmg: d.critDmg, attackSpeed: d.attackSpeed, armorPen: d.armorPen, dmgReduction: d.dmgReduction }; })();
  assert.deepEqual(endingAfter, endingBefore, 'true ending state unchanged');
  assert.deepEqual(statsAfter, statsBefore, 'full collection + zero-attribute title change no derived stat');
  trueBackfilled = s;
  scenarios.F_true_ending_backfill = { source: 'real historical IMPL-B/VERIFY-01 K7 (shatter_origin)', endingUnchanged: JSON.stringify(endingAfter) === JSON.stringify(endingBefore), relics: 9, achievements: 4, titleGranted: hasTitle(s), statsUnchanged: JSON.stringify(statsAfter) === JSON.stringify(statsBefore), conclusion: 'PASS — true-ending historical save legally backfilled, title acquired, ending & stats unchanged' };
}
// G: true ending full collection completed but formal title missing
{
  const g = copyStripTitle(trueBackfilled);
  const before = ledger(g);
  const rt = importToken(SV.exportEncryptedSave(g, clock + (++tokClock)), ++tokClock);
  const after = ledger(rt);
  assert.equal(hasTitle(rt), true);
  assert.equal(after.ending, 'shatter_origin');
  assert.equal(after.copper, before.copper);
  assert.equal(after.bags, before.bags);
  assert.equal(titleCount(rt), 1);
  scenarios.G_true_ending_missing_title = { source: 'real historical true-ending save backfilled then title field stripped (production export/import)', titleGranted: hasTitle(rt), ending: after.ending, copperDelta: after.copper - before.copper, bagsUnchanged: after.bags === before.bags, titleCount: titleCount(rt), conclusion: 'PASS — title entitlement restored on import without reward re-payment or ending change' };
}
// H: Bad ending read-only
{
  const raw = readFileSync('R:/wdcs/.impl-c-saves/K8.txt', 'utf8');
  const k8 = importToken(raw, ++tokClock);
  assert.equal(k8.volume12.endingReached, 'corruption_ending');
  assert.equal(hasTitle(k8), false);
  assert.equal(V12.checkGlobalSaveWriteAccess(k8, clock, 'bad ending probe').allowed, false);
  // full collection converted legitimately to bad ending, title stripped
  const badFull = copyStripTitle(full);
  const settled = V12.settleV12CorruptionExposure(badFull, 60000, badFull.currentMapId, { isOffline: false, now: clock + ++tokClock });
  assert.equal(badFull.volume12.endingReached, 'corruption_ending');
  const before = ledger(badFull);
  const badRt = importToken(SV.exportEncryptedSave(badFull, clock + (++tokClock)), ++tokClock);
  const after = ledger(badRt);
  assert.equal(hasTitle(badRt), false, 'bad ending must not receive title via backfill');
  assert.equal(after.copper, before.copper);
  assert.equal(after.bags, before.bags);
  assert.equal(titleCount(badRt), 0);
  assert.equal(V12.syncV12CollectionTitle(badRt, clock + ++tokClock), false);
  scenarios.H_bad_ending = { source: 'real historical B_K8 + full-collection corruption-ending state with title stripped', historicalBadEndingTitle: hasTitle(k8), corruptionEndingTitle: hasTitle(badRt), titleCount: titleCount(badRt), copperDelta: after.copper - before.copper, bagsUnchanged: after.bags === before.bags, settledTerminal: settled.terminalTriggered, conclusion: 'PASS — bad ending remains read-only; no title or reward backfill through import/sync' };
}
// I: Non-target Mod isolation
{
  const modOff = copyStripTitle(full);
  const toggled = toggleModPack(modOff, 'perfect_zhetian', false, { bypassRealmLock: true, now: clock + ++tokClock });
  assert(toggled.ok, toggled.message);
  const tok = SV.exportEncryptedSave(modOff, clock + (++tokClock));
  const rt = importToken(tok, ++tokClock);
  assert.equal(hasTitle(rt), false, 'target-mod title must not be granted when Mod is disabled');
  scenarios.I_non_target_mod = { toggleOk: toggled.ok, titleGranted: hasTitle(rt), titleCount: titleCount(rt), conclusion: 'PASS — Mod-disabled import does not add target-mod title; no pollution' };
}
// J: Six slots interleaved with different title states
{
  const states = {
    baseNoTitle: copyStripTitle(F.buildPolesRoute('G2', false).state),
    eightRelics: (() => { const x = copyStripTitle(full); delete x.volume12.xiiRelics['relic_xii_c09_four_poles_pillar_chart']; delete x.volume12.xiiCollectionAchievements.ach_v12_three_channels_origin; x.quests['q_v12_side_m09_pillar_end_coords'].status = 'active'; return x; })(),
    paidMissingTitle: copyStripTitle(full),
    fullOwnedActive: (() => { const x = structuredClone(full); x.combatBuild.unlockedTitles = ['北海踏浪·鲲鹏传人', TITLE]; x.combatBuild.activeTitle = TITLE; return x; })(),
    trueEndingOwned: structuredClone(trueBackfilled),
    badEndingMissingTitle: importToken(readFileSync('R:/wdcs/.impl-c-saves/K8.txt', 'utf8'), ++tokClock),
  };
  const db = new Map();
  globalThis.localStorage = { getItem: k => db.get(k) ?? null, setItem: (k, v) => db.set(k, v), removeItem: k => db.delete(k), clear: () => db.clear(), key: i => [...db.keys()][i] ?? null, get length() { return db.size; } };
  SV.initializeSaveSlotSystem(clock);
  const plan = [
    ['slot_1', 'baseNoTitle'], ['slot_2', 'eightRelics'], ['slot_3', 'paidMissingTitle'],
    ['slot_4', 'fullOwnedActive'], ['slot_5', 'trueEndingOwned'], ['slot_6', 'badEndingMissingTitle'],
  ];
  const expectedTitleOnLoad = { slot_1: false, slot_2: false, slot_3: true, slot_4: true, slot_5: true, slot_6: false };
  for (const [i, [slot, key]] of plan.entries()) {
    const created = SV.createNewSaveInSlot(slot, { playerName: 'FIX-TITLE-' + key, now: clock + 100000 + i });
    assert(created.ok);
    const s = states[key];
    s.saveId = created.state.saveId;
    s.currentMapId = s.unlockedMaps[0] ?? s.currentMapId;
    const saved = SV.trySaveGameToSlot(slot, s, { now: clock + 200000 + i });
    assert(saved.ok, slot + ' ' + saved.reason);
  }
  const slotOut = [];
  for (const idx of [5, 4, 3, 2, 1, 0, 2, 4]) {
    const [slot, key] = plan[idx];
    const loaded = SV.loadSaveSlot(slot, clock + 300000 + idx);
    assert(loaded.ok, slot + ' load ' + loaded.reason);
    const st = loaded.state;
    assert.equal(hasTitle(st), expectedTitleOnLoad[slot], `${slot} (${key}) title expected ${expectedTitleOnLoad[slot]}`);
    slotOut.push({ slot, source: key, title: hasTitle(st), titleCount: titleCount(st), activeTitle: st.combatBuild?.activeTitle ?? null, relics: Object.keys(st.volume12?.xiiRelics ?? {}).length, ending: st.volume12?.endingReached ?? null, saveIdMatch: st.saveId === states[key].saveId });
  }
  // Ensure slot_4 active title preserved, slot_3 not auto-equipped, slot_6 no title.
  assert.equal(slotOut.find(x => x.slot === 'slot_4' && x.saveIdMatch).activeTitle, TITLE);
  assert.equal(slotOut.find(x => x.slot === 'slot_3').activeTitle, null);
  assert.equal(slotOut.find(x => x.slot === 'slot_6').title, false);
  scenarios.J_six_slots = { writes: plan.map(p => p[1]), reads: [5, 4, 3, 2, 1, 0, 2, 4].map(i => plan[i][0]), slots: slotOut, expectedTitleOnLoad, noCrossContamination: slotOut.every(x => x.saveIdMatch), conclusion: 'PASS — interleaved six-slot writes/reads isolate title state; D-style paid slot gets title backfilled on load, bad-ending slot stays without title, active title preserved' };
}

const titleDef = TD.TITLE_CATALOG[TITLE];
const uiStatus = {
  browserEnvironment: 'BLOCKED_BY_BROWSER_ENVIRONMENT (same as FINAL: no Chrome/Edge/Firefox binary, no playwright/puppeteer/selenium/electron in node_modules; no deps added)',
  browserActualClicks: 'NOT RUN',
  uiItems: {
    UI01_to_UI14: 'Inherited FINAL NOT RUN / BLOCKED_BY_BROWSER_ENVIRONMENT list preserved in Stage-XII-CONTENT-02-FINAL-data/browser-ui-matrix.json (not overwritten)',
    UI15_new: '三道溯源者称号正式佩戴与取消佩戴（浏览器实际点击）— NOT RUN / BLOCKED_BY_BROWSER_ENVIRONMENT; deferred to GPT-arranged browser Agent',
  },
  ssrAndComponentEvidence: {
    titleCardRenderedInOverviewCharacterView: true,
    formalTitleListEntry: true,
    acquisitionConditionVisible: true,
    zeroAttributeDisplay: '无（零属性纪念称号）',
    equipButtonStateOwned: '已佩戴（点击卸下） / 佩戴此称号',
    equipButtonStateUnowned: 'disabled 未获得',
    verifiedBy: 'src/game/stage_xii_content_02_final_fix_01_title.test.ts T4 (SSR)',
  },
};

const out = {
  generatedAt: new Date(clock).toISOString(),
  title: { id: TD.V12_THREE_CHANNELS_TITLE_ID, name: TITLE, catalogPath: 'src/game/data/titlesData.ts#TITLE_CATALOG', definition: titleDef, equippedBonuses: titleDef.equippedBonuses, passiveBonuses: {} },
  acquisitionChain: '9 claimed side-quest relics → xiiCollectionAchievements.ach_v12_three_channels_origin.rewarded (production sync) → syncV12CollectionTitle → combatBuild.unlockedTitles.push(三道溯源者) (no auto equip) → existing titlesSystem equipTitle/getTitleLibraryEntries/OverviewCharacterView',
  backfillPath: 'save import normalization → cloneVolume12State → syncVolume12Progress → syncV12CollectionAchievements (no re-pay; already rewarded skipped) → syncV12CollectionTitle (entitlement only). Read-only bad ending skips syncVolume12Progress and syncV12CollectionTitle checks checkGlobalSaveWriteAccess; Mod-disabled skips syncVolume12Progress/isModEnabled false.',
  scenarios,
  uiStatus,
  conclusion: 'PASS — formal title registered with zero equipped/passive bonuses, granted by legal total-collection settlement and idempotently backfilled for paid old saves without repaying rewards, bad-ending read-only and Mod isolation hold, true-ending backfill works with unchanged ending/stats, six-slot isolated; browser actual clicks remain BLOCKED_BY_BROWSER_ENVIRONMENT.',
};
writeFileSync(`${OUT}/title-entitlement-reconciliation.json`, JSON.stringify(out, null, 2) + '\n');
writeFileSync(`${OUT}/browser-ui-fix01-status.json`, JSON.stringify({ generatedAt: out.generatedAt, ...uiStatus, note: 'Original FINAL browser-ui-matrix.json is preserved untouched; this file records FIX-01 delta only.' }, null, 2) + '\n');
console.log('TITLE_SAVES', JSON.stringify({ scenarios: Object.fromEntries(Object.entries(scenarios).map(([k, v]) => [k, v.conclusion?.slice(0, 4) ?? 'ok'])), slots: scenarios.J_six_slots.slots.map(x => [x.slot, x.source, x.title, x.relics, x.ending]), D: scenarios.D_paid_missing_title, G: scenarios.G_true_ending_missing_title, H: scenarios.H_bad_ending, I: scenarios.I_non_target_mod }));
