import assert from 'node:assert/strict';
import { it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { GameState } from './types';
import { OverviewCharacterView } from '../components/OverviewCharacterView';
import { ExplorationView } from '../components/ExplorationView';
import { clock } from './stage_xii_content_02_player';
import { buildPolesRoute } from './testHelpers/fourPolesVerifySamples';
import { computeDerivedStats } from './systems/statsSystem';
import {
  computeTitleStatBonuses,
  equipTitle,
  getTitleLibraryEntries,
  syncUnlockedTitles,
} from './systems/titlesSystem';
import {
  TITLE_CATALOG,
  V12_THREE_CHANNELS_TITLE_ID,
  V12_THREE_CHANNELS_TITLE_NAME,
} from './data/titlesData';
import {
  getV12CollectionTitle,
  grantUniqueV12Relic,
  syncV12CollectionAchievements,
  syncV12CollectionTitle,
  syncVolume12Progress,
} from './systems/volume12System';
import { exportEncryptedSave, importEncryptedSave, initializeSaveSlotSystem, createNewSaveInSlot, trySaveGameToSlot, loadSaveSlot } from './systems/saveSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { computeTitleStatBonuses as titleBonus } from './systems/titlesSystem';

function fullCollectionState(): GameState {
  return buildPolesRoute('G2', true).state;
}
function stripTitle(state: GameState) {
  state.combatBuild ??= {} as never;
  state.combatBuild.unlockedTitles = (state.combatBuild.unlockedTitles ?? []).filter(t => t !== V12_THREE_CHANNELS_TITLE_NAME);
  if (state.combatBuild.activeTitle === V12_THREE_CHANNELS_TITLE_NAME) state.combatBuild.activeTitle = null;
  state.combatBuild.unlockedTitles = syncUnlockedTitles(state).filter(t => t !== V12_THREE_CHANNELS_TITLE_NAME);
  return state;
}
function cloneStripTitle(state: GameState) { return stripTitle(structuredClone(state)); }

it('T1 · Formal title registration, legal acquisition on total collection and zero-attribute definitions', t => {
  t.mock.method(Date, 'now', () => clock);
  const def = TITLE_CATALOG[V12_THREE_CHANNELS_TITLE_NAME];
  assert(def, '三道溯源者 must be registered in TITLE_CATALOG');
  assert.equal(def.id, V12_THREE_CHANNELS_TITLE_ID);
  assert.equal(def.name, '三道溯源者');
  assert.equal(def.id, 'title_v12_three_channels_origin');
  assert.deepEqual(def.equippedBonuses, {});
  assert(def.description.includes('零属性纪念称号'));
  // Zero-forged-dimension: no keys with non-zero bonus.
  assert.deepEqual(Object.keys(def.equippedBonuses), []);
  // Catalog position preserves historical title fixtures (must not be last; remains after index 30 slice boundary).
  const keys = Object.keys(TITLE_CATALOG);
  const idx = keys.indexOf('三道溯源者');
  assert(idx >= 31 && idx < keys.length - 1, 'new title must not become last nor shift first-30 fixture titles, idx=' + idx);
  // No count-based title bonus exists; only per-title bonuses are summed.
  const s0 = cloneStripTitle(fullCollectionState());
  s0.combatBuild!.unlockedTitles = [];
  s0.combatBuild!.activeTitle = null;
  const sOwned = structuredClone(s0);
  sOwned.combatBuild!.unlockedTitles = [V12_THREE_CHANNELS_TITLE_NAME];
  const summaryBefore = computeTitleStatBonuses(s0);
  const summaryAfter = computeTitleStatBonuses(sOwned);
  assert.equal(summaryAfter.ownedTitles.length, 1);
  assert.deepEqual(summaryAfter.total, { atkPct: 0, defPct: 0, maxHpPct: 0, maxQiPct: 0, critRate: 0, critDmg: 0, dodgeRate: 0, cultivationRatePct: 0 });
  assert.deepEqual(summaryAfter.passive, summaryBefore.passive);
  assert.deepEqual(computeDerivedStats(sOwned), computeDerivedStats(s0));
  // Legal acquisition via production full collection (side quest claims → relics → total achievement → title entitlement).
  const full = fullCollectionState();
  assert.equal(Object.keys(full.volume12!.xiiRelics ?? {}).length, 9);
  assert(full.volume12!.xiiCollectionAchievements!.ach_v12_three_channels_origin?.rewarded);
  assert(full.combatBuild!.unlockedTitles.includes(V12_THREE_CHANNELS_TITLE_NAME));
  assert.equal(getV12CollectionTitle(full), '三道溯源者');
  // Library entry: owned true, unowned false branch and acquisition condition text.
  const entries = getTitleLibraryEntries(full);
  const ownEntry = entries.find(e => e.def.name === '三道溯源者');
  assert(ownEntry && ownEntry.owned);
  const unowned = getTitleLibraryEntries(s0).find(e => e.def.name === '三道溯源者');
  assert(unowned && !unowned.owned);
  assert(unowned.def.source.includes('集齐9件'));
});

it('T2 · 8/9 relics do not unlock title; 9/9 unlock; repeated sync and equip/unequip are idempotent and preserve other titles', t => {
  t.mock.method(Date, 'now', () => clock);
  const full = fullCollectionState();
  // 8/9: remove one relic record, its side quest claim, total achievement and title.
  const eight = cloneStripTitle(full);
  const ninthSource = 'q_v12_side_m09_pillar_end_coords';
  const ninthRelic = 'relic_xii_c09_four_poles_pillar_chart';
  delete eight.volume12!.xiiRelics![ninthRelic];
  delete eight.volume12!.xiiCollectionAchievements!.ach_v12_three_channels_origin;
  eight.quests[ninthSource].status = 'active';
  assert.equal(Object.keys(eight.volume12!.xiiRelics!).length, 8);
  assert.equal(syncV12CollectionTitle(eight, clock + 1), false);
  assert(!eight.combatBuild!.unlockedTitles.includes('三道溯源者'));
  assert.equal(getV12CollectionTitle(eight), undefined);
  // Cannot equip unowned title.
  assert.equal(equipTitle(eight, '三道溯源者').ok, false);
  // Existing other title + active must not be auto-replaced by entitlement grant.
  const ref = structuredClone(full);
  ref.combatBuild!.unlockedTitles = ['北海踏浪·鲲鹏传人'];
  ref.combatBuild!.activeTitle = '北海踏浪·鲲鹏传人';
  assert.equal(syncV12CollectionAchievements(ref, clock + 2).length, 0, 'already-paid rewards not re-paid');
  assert.equal(ref.combatBuild!.activeTitle, '北海踏浪·鲲鹏传人', 'activeTitle must not be replaced');
  assert.deepEqual(ref.combatBuild!.unlockedTitles, ['北海踏浪·鲲鹏传人', '三道溯源者']);
  // Repeated sync idempotent.
  const before = structuredClone(ref);
  assert.equal(syncV12CollectionTitle(ref, clock + 3), false);
  assert.deepEqual(syncV12CollectionAchievements(ref, clock + 4), []);
  assert.deepEqual(ref.combatBuild!.unlockedTitles, before.combatBuild!.unlockedTitles);
  assert.equal(ref.combatBuild!.activeTitle, '北海踏浪·鲲鹏传人');
  // Equip / unequip new title; stats unchanged throughout (all derived fields).
  const fullPlain = fullCollectionState();
  // 1-5. Same-character snapshot: unowned → owned-not-equipped → owned+equipped → unequipped → save/import restored.
  const bare = cloneStripTitle(fullPlain);
  bare.combatBuild!.unlockedTitles = [];
  bare.combatBuild!.activeTitle = null;
  const statsUnowned = computeDerivedStats(bare);
  const ownedNotEquipped = structuredClone(bare);
  ownedNotEquipped.combatBuild!.unlockedTitles = ['三道溯源者'];
  const statsOwnedNotEquipped = computeDerivedStats(ownedNotEquipped);
  assert.deepEqual(statsOwnedNotEquipped, statsUnowned, '1→2 owning zero-attribute title changes no derived stat');
  assert.equal(equipTitle(ownedNotEquipped, '三道溯源者').ok, true);
  assert.equal(ownedNotEquipped.combatBuild!.activeTitle, '三道溯源者');
  const statsEquipped = computeDerivedStats(ownedNotEquipped);
  assert.deepEqual(statsEquipped, statsUnowned, '2→3 equipping zero-attribute title changes no derived stat');
  const bonus = titleBonus(ownedNotEquipped);
  assert.deepEqual(bonus.equipped, { atkPct: 0, defPct: 0, maxHpPct: 0, maxQiPct: 0, critRate: 0, critDmg: 0, dodgeRate: 0, cultivationRatePct: 0 });
  assert.deepEqual(bonus.passive, bonus.equipped);
  assert.deepEqual(bonus.total, bonus.equipped);
  assert.equal(equipTitle(ownedNotEquipped, null).ok, true);
  assert.equal(ownedNotEquipped.combatBuild!.activeTitle, null);
  assert.equal(ownedNotEquipped.combatBuild!.unlockedTitles.includes('三道溯源者'), true);
  const statsUnequipped = computeDerivedStats(ownedNotEquipped);
  assert.deepEqual(statsUnequipped, statsUnowned, '4 unequip returns identical derived stats');
  // 5: equip then WDCS1 roundtrip restores equipped title and identical stats.
  assert.equal(equipTitle(ownedNotEquipped, '三道溯源者').ok, true);
  const rt = importEncryptedSave(exportEncryptedSave(ownedNotEquipped, clock + 20), clock + 21);
  assert(rt.ok);
  assert.equal(rt.state.combatBuild!.activeTitle, '三道溯源者');
  assert(rt.state.combatBuild!.unlockedTitles.includes('三道溯源者'));
  assert.deepEqual(computeDerivedStats(rt.state), statsUnowned, '5 save/import restores zero-attribute title with identical stats');
  // Existing title replacement is explicit user action only; switching back restores its original bonuses.
  const withOther = structuredClone(bare);
  withOther.combatBuild!.unlockedTitles = ['北海踏浪·鲲鹏传人'];
  withOther.combatBuild!.activeTitle = '北海踏浪·鲲鹏传人';
  const otherStats = computeDerivedStats(withOther);
  syncV12CollectionTitle(withOther, clock + 22);
  assert.equal(withOther.combatBuild!.activeTitle, '北海踏浪·鲲鹏传人', 'grant does not auto replace');
  assert.equal(equipTitle(withOther, '三道溯源者').ok, true);
  assert.equal(equipTitle(withOther, '北海踏浪·鲲鹏传人').ok, true);
  assert.deepEqual(computeDerivedStats(withOther), otherStats);
});

it('T3 · Old-save title backfill (paid D/G scenarios), no reward re-payment, WDCS1 roundtrip, bad ending read-only and Mod isolation', async t => {
  t.mock.method(Date, 'now', () => clock);
  const full = fullCollectionState();
  // D: achievement paid, 9 relics, title missing.
  const d = cloneStripTitle(full);
  const dLedger = { copper: d.copper, bags: d.inventory.map(i => `${i.itemId}:${i.quantity}`).join('|'), relics: Object.keys(d.volume12!.xiiRelics!).length };
  const dRt = importEncryptedSave(exportEncryptedSave(d, clock), clock + 1);
  assert(dRt.ok);
  const dRestored = dRt.state;
  assert(dRestored.combatBuild!.unlockedTitles.includes('三道溯源者'), 'paid old save receives missing title on import');
  assert.equal(dRestored.combatBuild!.activeTitle ?? null, null, 'backfill must not equip/auto-replace');
  assert.equal(dRestored.copper, dLedger.copper, 'no copper re-payment');
  assert.equal(dRestored.inventory.map(i => `${i.itemId}:${i.quantity}`).join('|'), dLedger.bags, 'no items re-payment');
  assert.equal(Object.keys(dRestored.volume12!.xiiRelics!).length, dLedger.relics);
  assert.equal(syncV12CollectionTitle(dRestored, clock + 2), false);
  assert.equal(dRestored.combatBuild!.unlockedTitles.filter(x => x === '三道溯源者').length, 1);
  // E: already paid + owned → import zero change and no duplicate.
  const e = structuredClone(full);
  const eTok = exportEncryptedSave(e, clock + 3);
  const eRt = importEncryptedSave(eTok, clock + 4);
  assert(eRt.ok);
  assert.equal(eRt.state.combatBuild!.unlockedTitles.filter(x => x === '三道溯源者').length, 1);
  assert.equal(eRt.state.copper, e.copper);
  // C: 9 relics, total achievement not yet legally settled → existing sync settles once (pays once), title granted; second sync pays zero.
  const c = cloneStripTitle(full);
  delete c.volume12!.xiiCollectionAchievements!.ach_v12_three_channels_origin;
  const cBeforeCopper = c.copper;
  const cRt = importEncryptedSave(exportEncryptedSave(c, clock + 5), clock + 6);
  assert(cRt.ok);
  assert.equal(cRt.state.combatBuild!.unlockedTitles.includes('三道溯源者'), true);
  assert.equal(cRt.state.copper, cBeforeCopper + 30000000, 'unsettled total settled exactly once');
  const cCopperAfter = cRt.state.copper;
  assert.deepEqual(syncV12CollectionAchievements(cRt.state, clock + 7), []);
  assert.equal(cRt.state.copper, cCopperAfter);
  // Failure-retry safety: blocked total-achievement payout must not grant title; freeing inventory then syncing pays once and grants title once.
  const retry = cloneStripTitle(full);
  delete retry.volume12!.xiiCollectionAchievements!.ach_v12_three_channels_origin;
  const overflowItemId = 'mat_v12_primordial_l1_fragment';
  const l1 = retry.inventory.find((i: { itemId: string }) => i.itemId === overflowItemId);
  assert(l1, 'full sample holds an L1 fragment stack');
  l1.quantity = Number.MAX_SAFE_INTEGER - 1; // total achievement grants L1×10 → atomic item grant overflows/fails
  assert.deepEqual(syncV12CollectionAchievements(retry, clock + 19), []);
  assert(!retry.volume12!.xiiCollectionAchievements!.ach_v12_three_channels_origin?.rewarded);
  assert(!retry.combatBuild!.unlockedTitles.includes('三道溯源者'), 'no title before achievement legally paid');
  assert.equal(getV12CollectionTitle(retry), undefined);
  retry.inventory = retry.inventory.filter((i: { itemId: string }) => i.itemId !== overflowItemId);
  const paidRetry = syncV12CollectionAchievements(retry, clock + 20);
  assert.deepEqual(paidRetry, ['ach_v12_three_channels_origin']);
  assert(retry.combatBuild!.unlockedTitles.includes('三道溯源者'));
  assert.equal(retry.combatBuild!.unlockedTitles.filter(x => x === '三道溯源者').length, 1);
  const copperAfterRetry = retry.copper;
  assert.deepEqual(syncV12CollectionAchievements(retry, clock + 21), []);
  assert.equal(retry.copper, copperAfterRetry);
  // A/B: 0 relics and 8 relics never receive title on import.
  const base = buildPolesRoute('G2', false).state;
  const baseLedger = (() => { const b = cloneStripTitle(base); b.volume12!.xiiCollectionAchievements = {}; b.volume12!.xiiRelics = {}; return exportEncryptedSave(b, clock + 8); })();
  const baseRt = importEncryptedSave(baseLedger, clock + 9);
  assert(baseRt.ok);
  assert(!baseRt.state.combatBuild!.unlockedTitles.includes('三道溯源者'));
  const eight = cloneStripTitle(full);
  delete eight.volume12!.xiiRelics!['relic_xii_c09_four_poles_pillar_chart'];
  delete eight.volume12!.xiiCollectionAchievements!.ach_v12_three_channels_origin;
  eight.quests['q_v12_side_m09_pillar_end_coords'].status = 'active';
  const eightRt = importEncryptedSave(exportEncryptedSave(eight, clock + 10), clock + 11);
  assert(eightRt.ok);
  assert(!eightRt.state.combatBuild!.unlockedTitles.includes('三道溯源者'));
  // H: Bad ending read-only blocks title backfill on import and sync.
  const bad = cloneStripTitle(full);
  const settled = (await import('./systems/volume12System')).settleV12CorruptionExposure(bad, 60000, bad.currentMapId, { isOffline: false, now: clock + 12 });
  assert.equal(bad.volume12!.endingReached, 'corruption_ending');
  const badRt = importEncryptedSave(exportEncryptedSave(bad, clock + 13), clock + 14);
  assert(badRt.ok);
  assert(badRt.state.volume12!.endingReached === 'corruption_ending', 'bad ending preserved; settled=' + settled.terminalTriggered);
  assert(!badRt.state.combatBuild!.unlockedTitles.includes('三道溯源者'), 'bad ending must not gain title via backfill');
  assert.equal(syncV12CollectionTitle(badRt.state, clock + 15), false);
  // I: Non-target Mod isolation.
  const modOff = cloneStripTitle(full);
  const toggled = toggleModPack(modOff, 'perfect_zhetian', false, { bypassRealmLock: true, now: clock + 16 });
  assert(toggled.ok, toggled.message);
  const modRt = importEncryptedSave(exportEncryptedSave(modOff, clock + 17), clock + 18);
  assert(modRt.ok);
  assert(!(modRt.state.combatBuild?.unlockedTitles ?? []).includes('三道溯源者'), 'mod-disabled save must not gain target-mod title');
});

it('T4 · SSR title library shows formal title, acquisition condition, zero-attribute card and equip/unequip states; collection reward UI preserved', t => {
  t.mock.method(Date, 'now', () => clock);
  const full = fullCollectionState();
  assert(equipTitle(full, '三道溯源者').ok);
  const stats = computeDerivedStats(full);
  const html = renderToStaticMarkup(
    React.createElement(OverviewCharacterView, {
      state: full, stats,
      onAllocateAttr: () => {}, onNavigate: () => {}, onStartCultivate: () => {},
      onClaimQuest: () => {}, onGoToQuest: () => {}, onEquipTitle: () => {},
    })
  );
  assert(html.includes('三道溯源者'), 'formal title appears in title library');
  assert(html.includes('title-card-三道溯源者'), 'title card rendered');
  assert(html.includes('第十二卷 · 三通道总收藏'), 'acquisition source/condition shown');
  assert(html.includes('集齐9件纪元遗物'), 'acquisition condition visible');
  assert(html.includes('零属性纪念称号'), 'zero-attribute note visible');
  assert(html.includes('无（零属性纪念称号）'), 'zero-attribute bonus display');
  assert(html.includes('已佩戴（点击卸下）'), 'equipped state shown');
  assert(html.includes('已收录 1 / 38'), 'owned/title library count updated');
  // Unowned state: title still visible in library data and equip button disabled.
  const unownedState = cloneStripTitle(full);
  unownedState.combatBuild!.unlockedTitles = [];
  unownedState.combatBuild!.activeTitle = null;
  const unownedEntries = getTitleLibraryEntries(unownedState);
  assert(unownedEntries.some(e => e.def.name === '三道溯源者' && !e.owned));
  // Exploration SSR collection reward indicator still renders for m07 side panel.
  const expHtml = renderToStaticMarkup(React.createElement(ExplorationView, { state: full, initialMapId: 'xii_m07_east_pole_sunken_star' } as never));
  assert(expHtml.includes('四极支线'));
  assert(expHtml.includes('收藏奖励已到账') || expHtml.includes('遗物已收录'));
});

it('T5 · Six-slot interleaved writes/reads isolate title entitlement (including paid-missing-title backfill on load)', t => {
  t.mock.method(Date, 'now', () => clock);
  const full = fullCollectionState();
  const d = cloneStripTitle(full);
  const otherActive = cloneStripTitle(full);
  otherActive.combatBuild!.unlockedTitles = ['北海踏浪·鲲鹏传人'];
  otherActive.combatBuild!.activeTitle = '北海踏浪·鲲鹏传人';
  const fullActive = cloneStripTitle(full);
  fullActive.combatBuild!.unlockedTitles = ['三道溯源者'];
  fullActive.combatBuild!.activeTitle = '三道溯源者';
  const eightNoTitle = cloneStripTitle(full);
  delete eightNoTitle.volume12!.xiiRelics!['relic_xii_c09_four_poles_pillar_chart'];
  delete eightNoTitle.volume12!.xiiCollectionAchievements!.ach_v12_three_channels_origin;
  eightNoTitle.quests['q_v12_side_m09_pillar_end_coords'].status = 'active';
  const states: Array<[string, GameState, boolean, string | null]> = [
    ['slot_1', full, true, null],
    ['slot_2', d, true, null],
    ['slot_3', eightNoTitle, false, null],
    ['slot_4', otherActive, true, '北海踏浪·鲲鹏传人'],
    ['slot_5', eightNoTitle, false, null],
    ['slot_6', fullActive, true, '三道溯源者'],
  ];
  const db = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => db.get(k) ?? null, setItem: (k: string, v: string) => db.set(k, v),
    removeItem: (k: string) => db.delete(k), clear: () => db.clear(), key: (i: number) => [...db.keys()][i] ?? null, get length() { return db.size; },
  };
  initializeSaveSlotSystem(clock);
  for (const [i, [slot, s0]] of states.entries()) {
    const created = createNewSaveInSlot(slot as never, { playerName: 'TITLE-' + slot, now: clock + 10000 + i });
    assert(created.ok);
    const s = structuredClone(s0);
    s.saveId = created.state.saveId;
    s.currentMapId = s.unlockedMaps[0] ?? s.currentMapId;
    const saved = trySaveGameToSlot(slot as never, s, { now: clock + 20000 + i });
    assert(saved.ok, (saved as { reason?: string }).reason);
    states[i][1] = s;
  }
  for (const idx of [5, 4, 3, 2, 1, 0, 1, 5]) {
    const [slot, s0, expectOwned, expectActive] = states[idx];
    const loaded = loadSaveSlot(slot as never, clock + 30000 + idx);
    assert(loaded.ok, (loaded as { reason?: string }).reason);
    const st = loaded.state;
    assert.equal(st.saveId, s0.saveId, slot + ' saveId isolated');
    assert.equal(st.combatBuild!.unlockedTitles.includes('三道溯源者'), expectOwned, slot + ' title ownership');
    assert.equal(st.combatBuild!.unlockedTitles.filter(x => x === '三道溯源者').length, expectOwned ? 1 : 0);
    assert.equal(st.combatBuild!.activeTitle ?? null, expectActive, slot + ' active title');
  }
});
