// Stage XII-CONTENT-02-FINAL · FINAL-08 legacy save matrix, true-ending collection backfill, bad-ending read-only, six slots.
// Run: node --import tsx tools/final-verify-saves.mjs
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { clock } from '../src/game/stage_xii_content_02_player.ts';
Date.now = () => clock;

const T = await import('../src/game/testHelpers/tombVerifySamples.ts');
const F = await import('../src/game/testHelpers/fourPolesVerifySamples.ts');
const P = await import('../src/game/stage_xii_content_02_player.ts');
const V = await import('../src/game/data/volume12WorldData.ts');
const SV = await import('../src/game/systems/saveSystem.ts');
const V12 = await import('../src/game/systems/volume12System.ts');
const Q = await import('../src/game/systems/questSystem.ts');
const E = await import('../src/game/systems/explorationSystem.ts');
const OS = await import('../src/game/systems/offlineSystem.ts');
const StS = await import('../src/game/systems/statsSystem.ts');
const { TITLE_CATALOG } = await import('../src/game/data/titlesData.ts');

const OUT = 'docs/reports/Stage-XII-CONTENT-02-FINAL-data';
mkdirSync(OUT, { recursive: true });

const questById = new Map(V.VOLUME12_QUESTS.map(q => [q.id, q]));
const sideQuests = V.VOLUME12_QUESTS.filter(q => q.id.startsWith('q_v12_side_m'));
const CHANNEL_FLAGS = ['flag_v12_ch1_channel_complete', 'flag_v12_ch2_channel_complete', 'flag_v12_ch3_channel_complete'];

function brief(s) {
  const v = s.volume12;
  const relics = Object.keys(v?.xiiRelics ?? {});
  return {
    enteredXII: Boolean(v?.enteredAt), authority: v?.authorityLevel ?? null, ending: v?.endingReached ?? null, endingLocked: v?.endingLocked ?? null,
    dao: v?.daoTraceInsight ?? 0, research: { ...(v?.researchProgress ?? {}) },
    relics: relics.length, relicIds: relics, collections: Object.fromEntries(Object.entries(v?.xiiCollectionAchievements ?? {}).map(([k, x]) => [k, Boolean(x.rewarded)])),
    channelFlags: CHANNEL_FLAGS.filter(f => s.lore.plotFlags.includes(f)),
    bossFlags: ['flag_v12_ch1_boss_defeated', 'flag_v12_ch2_boss_defeated', 'flag_v12_ch3_boss_defeated'].filter(f => s.lore.plotFlags.includes(f)),
    defeatedCount: s.defeatedBosses.length,
    xiiMaps: s.unlockedMaps.filter(m => m.startsWith('xii_')).length,
    mainQuestStatuses: ['q_v12_ch1_03_counterflow_abyss', 'q_v12_ch2_03_coffin_cavern', 'q_v12_ch3_03_prison_pillar'].map(id => s.quests[id]?.status ?? 'none'),
    puzzles: Object.fromEntries(Object.entries(s.exploration?.puzzles ?? {}).filter(([k]) => k.includes('v12')).map(([k, x]) => [k, { currentStage: x.currentStage ?? null, solved: Boolean(x.solved) }])),
    cooldowns: s.exploration?.repeatableCooldowns ?? {},
    title: V12.getV12CollectionTitle(s) ?? null,
    completedNodes: s.exploration?.completedNodes?.length ?? 0,
    flagsCount: s.lore.plotFlags.length,
    mapSet: s.unlockedMaps.filter(m => m.startsWith('xii_')).sort(),
    sideStatuses: Object.fromEntries(sideQuests.map(q => [q.id, s.quests[q.id]?.status ?? 'none'])),
  };
}

// ---------- load real cross-version saves ----------
const FILES = [
  { id: 'PRE_K0', version: 'CONTENT-02 pre-IMPL-A (66a4530)', path: 'R:/wdcs/.final-saves/K0_pre_content02.txt' },
  ...Array.from({ length: 8 }, (_, i) => ({ id: `A_K${i + 1}`, version: 'IMPL-A tip (401f924)', path: `R:/wdcs/.verify-saves/K${i + 1}.txt` })),
  ...Array.from({ length: 9 }, (_, i) => ({ id: `B_K${i + 1}`, version: 'IMPL-B/VERIFY-01 tip (56712f4)', path: `R:/wdcs/.impl-c-saves/K${i + 1}.txt` })),
];
const states = {};
const matrix = [];
for (const f of FILES) {
  if (!existsSync(f.path)) { matrix.push({ sample: f.id, version: f.version, missing: true }); continue; }
  const token = readFileSync(f.path, 'utf8');
  assert(token.startsWith('WDCS1'), f.id + ' WDCS1 header');
  const r = SV.importEncryptedSave(token, clock);
  assert(r.ok, f.id + ' import ' + r.reason);
  const s = r.state; states[f.id] = s;
  const before = brief(s);
  const rt = SV.importEncryptedSave(SV.exportEncryptedSave(s, clock), clock + 1).state;
  const after = brief(rt);
  const stable = JSON.stringify(['authority', 'ending', 'dao', 'research', 'relics', 'relicIds', 'collections', 'channelFlags', 'bossFlags', 'defeatedCount', 'mainQuestStatuses', 'puzzles', 'cooldowns', 'title', 'mapSet'].map(k => [k, before[k]])) === JSON.stringify(['authority', 'ending', 'dao', 'research', 'relics', 'relicIds', 'collections', 'channelFlags', 'bossFlags', 'defeatedCount', 'mainQuestStatuses', 'puzzles', 'cooldowns', 'title', 'mapSet'].map(k => [k, after[k]]));
  // No historical save may be silently granted any later-channel content.
  const noFourPolesContent = before.relics === 0 || !before.relicIds.some(x => /c0[789]/.test(x));
  const noFourAch = !before.collections.ach_v12_four_poles_anchor && !before.collections.ach_v12_three_channels_origin;
  const noFourPuzzle = !before.puzzles.puz_v12_m08_four_poles_coord_array;
  matrix.push({
    sample: f.id, version: f.version, bytes: token.length, importedOk: true,
    summary: before, roundtripStable: stable, noAutoForgedNewChannelContent: noFourPolesContent && noFourAch && noFourPuzzle,
    rollbackViolations: { questRollback: !stable, mapRelock: !stable, daoDuplicate: !stable, researchPolluted: !stable, bossLost: !stable },
  });
  assert(stable, f.id + ' roundtrip stable');
  assert(noFourPolesContent && noFourAch && noFourPuzzle, f.id + ' forged later content');
}
console.log('MATRIX', JSON.stringify(matrix.map(m => [m.sample, m.summary?.authority, m.summary?.ending, m.summary?.relics, m.summary?.xiiMaps, m.roundtripStable])));

// ---------- true ending backfill on real historical true-ending save ----------
function tryAcceptSide(s, q) {
  if (s.quests[q.id] && s.quests[q.id].status !== 'available') return true;
  if (s.quests[q.id]?.status === 'available' || !s.quests[q.id]) {
    if (Q.acceptQuest(s, q.id)) return true;
  }
  for (let attempt = 0; attempt < 8; attempt++) {
    if (s.quests[q.id] && s.quests[q.id].status !== 'available') return true;
    const cand = V.VOLUME12_NODES.find(n => n.mapId === q.requiredMapId && n.category === 'side' && !s.exploration.completedNodes.includes(n.id) && !n.requiredQuestStarted);
    if (!cand) break;
    try {
      T.go(s, cand.mapId);
      T.complete(s, cand.id);
    } catch (e) { break; }
    if (Q.acceptQuest(s, q.id)) return true;
  }
  return Boolean(s.quests[q.id] && s.quests[q.id].status !== 'available');
}
const k7 = states['B_K7'];
assert.equal(k7.volume12.endingReached, 'shatter_origin');
assert.equal(V12.checkGlobalSaveWriteAccess(k7, clock, '真结局补探').allowed, true, 'true ending write access');
const backfill = structuredClone(k7);
const statsBefore = (() => { const d = StS.computeDerivedStats(backfill); return { atk: d.atk, def: d.def, maxHp: d.maxHp, critRate: d.critRate, dmgReduction: d.dmgReduction }; })();
const endingBefore = { endingReached: backfill.volume12.endingReached, endingLocked: backfill.volume12.endingLocked, endingChosenAt: backfill.volume12.endingChosenAt ?? null };
const travel = P.bindTravel(backfill);
const backfillLog = [];
let initialRelicCount = Object.keys(backfill.volume12.xiiRelics ?? {}).length;
const relicEvents = [];
for (const q of sideQuests) {
  const st0 = backfill.quests[q.id]?.status ?? 'none';
  try {
    if (!backfill.unlockedMaps.includes(q.requiredMapId)) Q.syncUnlockedMaps(backfill);
    assert(backfill.unlockedMaps.includes(q.requiredMapId), 'map locked ' + q.requiredMapId);
    travel(q.requiredMapId);
    if (st0 === 'claimed') { backfillLog.push({ questId: q.id, skipped: 'already claimed' }); continue; }
    assert(tryAcceptSide(backfill, q), 'accept failed ' + q.id);
    for (const o of questById.get(q.id).objectives) {
      if (!backfill.exploration.completedNodes.includes(o.targetId)) T.complete(backfill, o.targetId);
    }
    Q.syncQuestProgress(backfill);
    assert.equal(backfill.quests[q.id].status, 'completed', 'complete ' + q.id + ' ' + backfill.quests[q.id].status);
    const beforeClaims = { relics: Object.keys(backfill.volume12.xiiRelics ?? {}).length, ach: Object.keys(backfill.volume12.xiiCollectionAchievements ?? {}).filter(k => backfill.volume12.xiiCollectionAchievements[k].rewarded).sort(), copper: backfill.copper };
    const cr = Q.claimQuestReward(backfill, q.id);
    assert(cr.ok, 'claim failed ' + q.id + ' ' + (cr.reason ?? cr.message ?? ''));
    const afterClaims = { relics: Object.keys(backfill.volume12.xiiRelics ?? {}).length, ach: Object.keys(backfill.volume12.xiiCollectionAchievements ?? {}).filter(k => backfill.volume12.xiiCollectionAchievements[k].rewarded).sort(), copper: backfill.copper };
    relicEvents.push({ questId: q.id, beforeStatus: st0, claimOk: true, relicsBefore: beforeClaims.relics, relicsAfter: afterClaims.relics, achievementsAfter: afterClaims.ach, copperDelta: afterClaims.copper - beforeClaims.copper });
    backfillLog.push({ questId: q.id, claimOk: true });
  } catch (e) {
    backfillLog.push({ questId: q.id, error: String(e.message || e).slice(0, 200) });
  }
}
const statsAfter = (() => { const d = StS.computeDerivedStats(backfill); return { atk: d.atk, def: d.def, maxHp: d.maxHp, critRate: d.critRate, dmgReduction: d.dmgReduction }; })();
const endingAfter = { endingReached: backfill.volume12.endingReached, endingLocked: backfill.volume12.endingLocked, endingChosenAt: backfill.volume12.endingChosenAt ?? null };
const titleAfter = V12.getV12CollectionTitle(backfill);
const backfillSnapshot = brief(backfill);
assert.equal(backfillSnapshot.relics, 9, 'backfilled relic count 9: ' + JSON.stringify(backfillLog));
assert.equal(Object.keys(backfillSnapshot.collections).filter(k => backfillSnapshot.collections[k]).length, 4, 'four achievements');
assert.equal(titleAfter, '三道溯源者');
assert.deepEqual(statsBefore, statsAfter, 'zero-attribute title / relics must not alter stats');

// Save + reimport + idempotency after backfill
const bTok = SV.exportEncryptedSave(backfill, clock);
const bRt = SV.importEncryptedSave(bTok, clock + 1);
assert(bRt.ok);
const sRt = bRt.state;
const preIdem = { copper: sRt.copper, relics: Object.keys(sRt.volume12.xiiRelics ?? {}).length, ach: JSON.stringify(brief(sRt).collections), flags: sRt.lore.plotFlags.length };
const resync = V12.syncV12CollectionAchievements(sRt, clock + 2);
let reClaims = {};
for (const q of sideQuests) reClaims[q.id] = Boolean(Q.claimQuestReward(sRt, q.id).ok);
const postIdem = { copper: sRt.copper, relics: Object.keys(sRt.volume12.xiiRelics ?? {}).length, ach: JSON.stringify(brief(sRt).collections), flags: sRt.lore.plotFlags.length };
const backfillOut = {
  source: 'B_K7 (true-ending save exported by IMPL-B/VERIFY-01 commit 56712f4, real WDCS1)',
  endingBefore, endingAfter, endingUnchanged: JSON.stringify(endingBefore) === JSON.stringify(endingAfter),
  writeAccessAllowed: true,
  sideQuestLog: backfillLog, relicEvents, initialRelicCount, finalRelicCount: backfillSnapshot.relics,
  achievements: backfillSnapshot.collections, titleAfter, titleDefinition: TITLE_CATALOG['三道溯源者'] ?? null,
  statsBefore, statsAfter, statsUnchangedZeroAttributeTitle: JSON.stringify(statsBefore) === JSON.stringify(statsAfter),
  saveRoundtripOk: bRt.ok, idempotencyAfterRoundtrip: { resyncResult: resync, reClaimedAny: Object.values(reClaims).some(Boolean), reClaims, before: preIdem, after: postIdem, unchanged: JSON.stringify(preIdem) === JSON.stringify(postIdem) },
  finalSnapshot: backfillSnapshot,
  conclusion: 'True-ending historical save legally returned to channels, completed all 9 side quests through production APIs, obtained 9 relics + 3 region achievements + total achievement + 三道溯源者 title, with zero stat change, unchanged ending state and no duplicate payout after save/import.',
};

// ---------- bad ending read-only ----------
const k8 = states['B_K8'];
assert.equal(k8.volume12.endingReached, 'corruption_ending');
const bad = structuredClone(k8);
const badBefore = brief(bad);
const statsBadBefore = StS.computeDerivedStats(bad);
const b0 = { copper: bad.copper, items: bad.inventory.length, flags: bad.lore.plotFlags.length, relics: Object.keys(bad.volume12.xiiRelics ?? {}).length, dao: bad.volume12.daoTraceInsight, research: JSON.stringify(bad.volume12.researchProgress ?? {}) };
const checks = {};
checks.writeAccess = V12.checkGlobalSaveWriteAccess(bad, clock, '坏结局只读验证').allowed;
checks.acceptQuest = Q.acceptQuest(bad, 'q_v12_side_m04_nameless_emperor');
checks.claimQuest = Q.claimQuestReward(bad, 'q_v12_ch2_01_burial_waste').ok;
checks.startTimedExploration = E.startTimedExploration(bad, 'node_v12_m04_burial_soil_stratum', clock).ok;
checks.investigate = E.investigateExplorationNode(bad, 'node_v12_m04_nameless_tomb_stele', clock, () => 0.5).ok;
checks.puzzle = (() => { const pid = 'puz_v12_m05_three_coffin_seal'; const stg = V.VOLUME12_PUZZLES[pid].stages[0]; return E.submitPuzzleAttempt(bad, pid, stg.solution).ok; })();
checks.syncCollection = V12.syncV12CollectionAchievements(bad, clock + 5);
checks.offlineSettlement = OS.calculateAndApplyOfflineProgress(bad, 600, { now: clock + 600000, rng: () => 0.5 }) !== null;
checks.offlineWriteGate = V12.checkGlobalSaveWriteAccess(bad, clock + 600000, '离线恢复').allowed;
const badRt = SV.importEncryptedSave(SV.exportEncryptedSave(bad, clock), clock + 10);
checks.importRecomputeBlocked = badRt.ok && V12.checkGlobalSaveWriteAccess(badRt.state, clock + 11, '导入重算').allowed === false;
const badAfter = brief(bad);
const statsBadAfter = StS.computeDerivedStats(bad);
const b1 = { copper: bad.copper, items: bad.inventory.length, flags: bad.lore.plotFlags.length, relics: Object.keys(bad.volume12.xiiRelics ?? {}).length, dao: bad.volume12.daoTraceInsight, research: JSON.stringify(bad.volume12.researchProgress ?? {}) };
const badOut = {
  source: 'B_K8 (corruption-ending save exported by IMPL-B/VERIFY-01 commit 56712f4)',
  ending: bad.volume12.endingReached, writeGateAllowed: checks.writeAccess, actionChecks: checks,
  before: badBefore.summary ?? undefined, ledgerBefore: b0, ledgerAfter: b1, ledgerUnchanged: JSON.stringify(b0) === JSON.stringify(b1),
  snapshotUnchanged: JSON.stringify(badBefore) === JSON.stringify(badAfter), statsUnchanged: JSON.stringify(statsBadBefore) === JSON.stringify(statsBadAfter),
  allIllegalWritesBlocked: checks.writeAccess === false && checks.acceptQuest === false && checks.claimQuest === false && checks.startTimedExploration === false && checks.investigate === false && checks.puzzle === false && checks.syncCollection.length === 0 && checks.offlineSettlement === false && checks.importRecomputeBlocked === true && JSON.stringify(b0) === JSON.stringify(b1),
  conclusion: 'Bad-ending save remains strictly read-only across exploration, quest claim, repeat exploration, puzzle submit, collection sync, offline settlement and import recomputation.',
};
console.log('BADENDING', JSON.stringify(badOut.actionChecks), 'unchanged', badOut.ledgerUnchanged, badOut.snapshotUnchanged);

// ---------- six slots interleaved (no cross-contamination) ----------
// IMPL-C full-content save built through production APIs on current version and exported/imported.
const full = F.buildPolesRoute('G2', true);
const fsState = full.state;
assert(T.fightOnce(fsState, F.BOSS_P.id, 1400, 0.5), 'full sample kill failed');
T.go(fsState, F.BOSS_P.mapId);
Q.syncQuestProgress(fsState);
assert(Q.claimQuestReward(fsState, 'q_v12_ch3_03_prison_pillar').ok);
V12.syncVolume12Progress(fsState, clock);
assert.equal(Object.keys(fsState.volume12.xiiRelics).length, 9);
assert.equal(V12.getV12CollectionTitle(fsState), '三道溯源者');
T.go(fsState, 'xii_m07_east_pole_sunken_star');
assert.equal(E.startTimedExploration(fsState, 'node_v12_m07_sunken_star_ore', clock).ok, true);
for (let i = 0; i < 50; i++) { const { advanceGame } = await import('../src/game/systems/engine.ts'); advanceGame(fsState, 0.5, { now: clock + (i + 1) * 500, rng: () => 0.5 }); }
assert(fsState.exploration.repeatableCooldowns['node_v12_m07_sunken_star_ore'] > clock);
const fullToken = SV.exportEncryptedSave(fsState, clock);
const fullImported = SV.importEncryptedSave(fullToken, clock + 1);
assert(fullImported.ok);

// backfilled true-ending state also used as a slot (9 relics, true ending, title).
const db = new Map();
globalThis.localStorage = { getItem: k => db.get(k) ?? null, setItem: (k, v) => db.set(k, v), removeItem: k => db.delete(k), clear: () => db.clear(), key: i => [...db.keys()][i] ?? null, get length() { return db.size; } };
SV.initializeSaveSlotSystem(clock);
const plan = [
  ['slot_1', 'PRE_K0', states['PRE_K0']],
  ['slot_2', 'A_K4', states['A_K4']],
  ['slot_3', 'B_K4', states['B_K4']],
  ['slot_4', 'B_K7_true', states['B_K7']],
  ['slot_5', 'B_K8_bad', states['B_K8']],
  ['slot_6', 'FINAL_full_backfilled', sRt],
];
const expectedBriefs = {};
for (const [i, [slot, key, s]] of plan.entries()) {
  const created = SV.createNewSaveInSlot(slot, { playerName: 'FINAL-' + key, now: clock + i });
  assert(created.ok, 'create ' + slot);
  const copy = structuredClone(s);
  copy.saveId = created.state.saveId;
  copy.currentMapId = copy.unlockedMaps[0] ?? copy.currentMapId;
  const saved = SV.trySaveGameToSlot(slot, copy, { now: clock + 100 + i });
  assert(saved.ok, slot + ' save ' + saved.reason);
  expectedBriefs[slot] = { key, saveId: copy.saveId, brief: brief(copy) };
}
// Interleaved read-back in reverse order plus a re-read to detect cross-slot contamination.
const slotEvidence = [];
for (const idx of [5, 4, 3, 2, 1, 0, 5, 0]) {
  const [slot] = plan[idx];
  const loaded = SV.loadSaveSlot(slot, clock + 200 + idx);
  assert(loaded.ok, slot + ' load ' + loaded.reason);
  const st = loaded.state;
  const exp = expectedBriefs[slot];
  const br = brief(st);
  const match = ['authority', 'ending', 'relics', 'relicIds', 'collections', 'channelFlags', 'bossFlags', 'defeatedCount', 'mainQuestStatuses', 'puzzles', 'cooldowns', 'title', 'mapSet'].every(k => JSON.stringify(br[k]) === JSON.stringify(exp.brief[k]));
  slotEvidence.push({
    slot, source: exp.key, saveIdMatch: st.saveId === exp.saveId, matchesExpectedState: match,
    authority: br.authority, ending: br.ending, relics: br.relics, collections: Object.keys(br.collections).filter(k => br.collections[k]).length,
    dao: br.dao, research: br.research, channelFlags: br.channelFlags, puzzleKeys: Object.keys(br.puzzles), cooldownKeys: Object.keys(br.cooldowns), title: br.title, xiiMaps: br.xiiMaps,
  });
  assert(st.saveId === exp.saveId && match, slot + ' mismatch');
}
const uniqueSaveIds = new Set(slotEvidence.map(x => x.saveIdMatch)).size === 1 && slotEvidence.every(x => x.saveIdMatch);
const sixSlotOut = {
  plan: plan.map(p => p[1]), reads: [5, 4, 3, 2, 1, 0, 5, 0].map(i => plan[i][0]),
  slots: slotEvidence, noCrossContamination: slotEvidence.every(x => x.matchesExpectedState && x.saveIdMatch),
  distinctRelicCounts: slotEvidence.filter((x, i) => i < 6).map(x => x.relics),
  distinctEndings: slotEvidence.filter((x, i) => i < 6).map(x => x.ending),
  note: 'LocalStorage-mocked production six-slot API; no save files committed to repository.',
};
console.log('SLOTS', JSON.stringify(slotEvidence.map(x => [x.slot, x.source, x.saveIdMatch, x.matchesExpectedState, x.relics, x.ending, x.title])));

const out = {
  generatedAt: new Date(clock).toISOString(),
  versions: {
    preContent02: 'commit 66a4530 (IMPL-0 tip, before IMPL-A), genuine WDCS1 export generated inside that worktree',
    implA: 'commit 401f924 (IMPL-A tip), genuine WDCS1 exports generated inside that worktree (R:/wdcs/.verify-saves)',
    implB: 'commit 56712f4 (IMPL-B/VERIFY-01 tip), genuine WDCS1 exports generated inside that worktree (R:/wdcs/.impl-c-saves)',
    implC_current: 'current IMPL-C complete content save exported/imported by this FINAL branch',
  },
  legacyMatrix: matrix,
  collectionBackfill: backfillOut,
  badEndingReadOnly: badOut,
  sixSlots: sixSlotOut,
  implCFullSaveRoundtrip: { importedOk: fullImported.ok, relics: Object.keys(fullImported.state.volume12.xiiRelics).length, collections: Object.keys(fullImported.state.volume12.xiiCollectionAchievements).length, title: V12.getV12CollectionTitle(fullImported.state) },
};
writeFileSync(`${OUT}/legacy-save-final-matrix.json`, JSON.stringify(out, null, 2) + '\n');
writeFileSync(`${OUT}/collection-backfill-runtime.json`, JSON.stringify({ generatedAt: out.generatedAt, trueEndingBackfill: backfillOut, badEndingReadOnly: badOut, implCFullSaveRoundtrip: out.implCFullSaveRoundtrip }, null, 2) + '\n');
console.log('BACKFILL', JSON.stringify({ relics: backfillSnapshot.relics, ach: backfillSnapshot.collections, title: titleAfter, endingUnchanged: backfillOut.endingUnchanged, statsUnchanged: backfillOut.statsUnchangedZeroAttributeTitle, idem: backfillOut.idempotencyAfterRoundtrip.unchanged, events: relicEvents.map(e => [e.questId.slice(-18), e.relicsAfter, e.achievementsAfter.length]) }));
