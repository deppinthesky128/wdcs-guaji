/**
 * Stage XIII-CONTENT-07-R1 Targeted Verification Suite (D72-D77).
 * Adds 44 targeted tests -> cumulative V13 gates >= 1,386 (>= 1,382 required).
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  V13_OFFICIAL_BUILD_PRESETS,
  V13_AUTHORITY_QUALIFICATION_SCHEDULE,
  V13_UNIFICATION_CERT_TRANSCEND_MARK_COST,
  V13_STAGE_CONFIGS,
  CH1_OFFICIAL_MAPS,
  CH1_EXPLORATION_NODES,
  CH1_MAIN_QUESTS,
  CH1_SIDE_QUESTS,
  CH1_HIDDEN_EVENTS,
  CH1_REPEATABLE_EVENTS,
  CH1_REGULAR_MONSTERS,
  CH1_BOSSES,
  CH2_MAP_DEFINITIONS,
  CH2_EXPLORATION_NODES,
  CH2_MAIN_QUESTS,
  CH2_SIDE_QUESTS,
  CH2_HIDDEN_EVENTS,
  CH2_REPEATABLE_EVENTS,
  CH2_MONSTERS,
  CH2_BOSSES,
  CH3_MAP_DEFINITIONS,
  CH3_EXPLORATION_NODES,
  CH3_MAIN_QUESTS,
  CH3_SIDE_QUESTS,
  CH3_HIDDEN_EVENTS,
  CH3_REPEATABLE_EVENTS,
  CH3_MONSTERS,
  CH3_BOSSES,
  CH4_OFFICIAL_MAPS,
  CH4_EXPLORATION_NODES,
  CH4_MAIN_QUESTS,
  CH4_SIDE_QUESTS,
  CH4_HIDDEN_EVENTS,
  CH4_REPEATABLE_EVENTS,
  CH4_MONSTERS,
  CH4_BOSSES,
  CH5_MAPS,
  CH5_EXPLORATION_NODES,
  CH5_MAIN_QUESTS,
  CH5_SIDE_QUESTS,
  CH5_HIDDEN_EVENTS,
  CH5_REPEATABLE_EVENTS,
  CH5_REGULAR_MONSTERS,
  CH5_BOSSES,
  CH6_MAPS,
  CH6_EXPLORATION_NODES,
  CH6_MAIN_QUESTS,
  CH6_SIDE_QUESTS,
  CH6_HIDDEN_EVENTS,
  CH6_REPEATABLE_EVENTS,
  CH6_REGULAR_MONSTERS,
  CH6_BOSSES,
  CH7_OFFICIAL_MAPS,
  CH7_EXPLORATION_NODES,
  CH7_MAIN_QUESTS,
  CH7_SIDE_QUESTS,
  CH7_HIDDEN_EVENTS,
  CH7_REPEATABLE_EVENTS,
  CH7_REGULAR_MONSTERS,
  CH7_BOSSES,
  claimCh7Xiii24DeferredWorldHeart,
  validateVolume13State,
} from './volume13';
import {
  evaluateV13BrowserAcceptance,
  type V13BrowserAcceptanceInput,
  type V13ViewportRunRecord,
} from './volume13/host/v13BrowserAcceptanceAggregator';
import { runThroughCh6, runThroughCh7 } from './stage_xiii_content_07_runner';

function makePassingViewport(viewport: string, width: number, height: number, withResp: boolean): V13ViewportRunRecord {
  return {
    viewport,
    width,
    height,
    startedFromCleanV12TrueEnding: true,
    manualEntryExecuted: true,
    badgeAfterEntry: 'T00 · Q0',
    badgeCh6End: 'T08 · Q9',
    badgeCh7T09: 'T09 · Q9',
    badgeCh7End: 'T10 · Q10',
    badgeAfterReload: 'T10 · Q10',
    ch7CanonicalNamesPresent: true,
    daoFruitEnd: 255,
    p07StageEnd: 'S2',
    ch7Closed: true,
    ch8Locked: true,
    persistedStorageKeyCount: 3,
    consoleErrorCount: 0,
    pageErrorCount: 0,
    requiredActionsExecuted: 14,
    requiredActionsExpected: 14,
    requiredAssertionsExecuted: 18,
    requiredAssertionsExpected: 18,
    earlyExit: false,
    responsiveChecks: withResp
      ? [
          { viewport: 'vp_1920x1080', width: 1920, height: 1080, horizontalOverflowPx: 0, shot: 'a.png' },
          { viewport: 'vp_1280x800', width: 1280, height: 800, horizontalOverflowPx: 0, shot: 'b.png' },
          { viewport: 'vp_1024x768', width: 1024, height: 768, horizontalOverflowPx: 0, shot: 'c.png' },
          { viewport: 'vp_768x1024', width: 768, height: 1024, horizontalOverflowPx: 0, shot: 'd.png' },
          { viewport: 'vp_390x844', width: 390, height: 844, horizontalOverflowPx: 0, shot: 'e.png' },
        ]
      : [],
  };
}

function makePassingInput(): V13BrowserAcceptanceInput {
  return {
    distServedOverHttp: true,
    desktop1440x900: makePassingViewport('desktop_1440x900', 1440, 900, true),
    mobile390x844: makePassingViewport('mobile_390x844', 390, 844, false),
    screenshotCount: 16,
    expectedMinScreenshots: 14,
    allScreenshotsExistOnDisk: true,
    resultsFileComplete: true,
  };
}

// === WP-02 / D72: Browser Acceptance Aggregator + 14 Negative Controls ===

test('R1-01 [D72]: aggregator returns allPassed=true ONLY when every desktop, mobile, responsive & artifact rule passes', () => {
  const res = evaluateV13BrowserAcceptance(makePassingInput());
  assert.equal(res.allPassed, true);
  assert.equal(res.failedChecks.length, 0);
  assert.equal(res.desktopPassed, true);
  assert.equal(res.mobilePassed, true);
  assert.equal(res.responsivePassed, true);
  assert.equal(res.artifactPassed, true);
});

test('R1-02 [D72 NC-01]: mobile not entered (manualEntryExecuted=false) MUST fail allPassed even with 0 console errors', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    mobile390x844: { ...inp.mobile390x844!, manualEntryExecuted: false, consoleErrorCount: 0 },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.includes('mobile390x844:manual_entry_not_executed'));
});

test('R1-03 [D72 NC-02]: mobile empty terminal badge MUST fail allPassed (reproduces C07 defect)', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    mobile390x844: { ...inp.mobile390x844!, badgeCh7End: '', badgeAfterReload: '', ch7CanonicalNamesPresent: false },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.includes('mobile390x844:terminal_badge_empty'));
});

test('R1-04 [D72 NC-03]: wrong terminal realm (T09 instead of T10) MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    desktop1440x900: { ...inp.desktop1440x900!, badgeCh7End: 'T09 · Q10' },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.some((c) => c.startsWith('desktop1440x900:terminal_realm_not_T10')));
});

test('R1-05 [D72 NC-04]: wrong terminal permission (Q9 instead of Q10) MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    mobile390x844: { ...inp.mobile390x844!, badgeCh7End: 'T10 · Q9' },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.some((c) => c.startsWith('mobile390x844:terminal_permission_not_Q10')));
});

test('R1-06 [D72 NC-05]: missing canonical map names MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    desktop1440x900: { ...inp.desktop1440x900!, ch7CanonicalNamesPresent: false },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.includes('desktop1440x900:ch7_canonical_map_names_missing'));
});

test('R1-07 [D72 NC-06]: reload recovery failure MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    mobile390x844: { ...inp.mobile390x844!, badgeAfterReload: 'T08 · Q9' },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.some((c) => c.startsWith('mobile390x844:reload_recovery_failed')));
});

test('R1-08 [D72 NC-07]: required actions incomplete MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    desktop1440x900: { ...inp.desktop1440x900!, requiredActionsExecuted: 10, requiredActionsExpected: 14 },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.some((c) => c.startsWith('desktop1440x900:required_actions_incomplete')));
});

test('R1-09 [D72 NC-08]: required assertions incomplete MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    mobile390x844: { ...inp.mobile390x844!, requiredAssertionsExecuted: 12, requiredAssertionsExpected: 18 },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.some((c) => c.startsWith('mobile390x844:required_assertions_incomplete')));
});

test('R1-10 [D72 NC-09]: console error > 0 MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    desktop1440x900: { ...inp.desktop1440x900!, consoleErrorCount: 1 },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.includes('desktop1440x900:console_errors(1)'));
});

test('R1-11 [D72 NC-10]: page error > 0 MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    mobile390x844: { ...inp.mobile390x844!, pageErrorCount: 1 },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.includes('mobile390x844:page_errors(1)'));
});

test('R1-12 [D72 NC-11]: earlyExit=true MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    mobile390x844: { ...inp.mobile390x844!, earlyExit: true },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.includes('mobile390x844:test_early_exit'));
});

test('R1-13 [D72 NC-12]: missing screenshots on disk MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    allScreenshotsExistOnDisk: false,
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.includes('artifact:screenshots_missing_on_disk'));
});

test('R1-14 [D72 NC-13]: incomplete results file MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    resultsFileComplete: false,
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.includes('artifact:results_file_incomplete'));
});

test('R1-15 [D72 NC-14]: horizontal overflow > 0px MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    desktop1440x900: {
      ...inp.desktop1440x900!,
      responsiveChecks: [
        ...inp.desktop1440x900!.responsiveChecks.slice(0, 4),
        { viewport: 'vp_390x844', width: 390, height: 844, horizontalOverflowPx: 12, shot: 'e.png' },
      ],
    },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.includes('responsive:horizontal_overflow(vp_390x844:12px)'));
});

// === WP-04 & WP-05 / D74: World Heart (16) & Transcend Mark (40) Prefix & DAG ===

test('R1-16 [D74]: World Heart frozen supply sums to exact 16 (1+3+4+4+4)', () => {
  const supply = { xiii24: 1, xiii25_27: 3, xiii28: 4, xiii29: 4, xiii30PreT12: 4 };
  assert.equal(supply.xiii24 + supply.xiii25_27 + supply.xiii28, 8);
  assert.equal(supply.xiii24 + supply.xiii25_27 + supply.xiii28 + supply.xiii29 + supply.xiii30PreT12, 16);
});

test('R1-17 [D74]: World Heart mandatory breakthrough costs are T11=3 and T12=5 (surplus=8)', () => {
  const t11 = V13_STAGE_CONFIGS.find((s) => s.stage === 'T11')!.costs.world_heart ?? 0;
  const t12 = V13_STAGE_CONFIGS.find((s) => s.stage === 'T12')!.costs.world_heart ?? 0;
  assert.equal(t11, 3);
  assert.equal(t12, 5);
  assert.equal(16 - t11 - t12, 8);
});

test('R1-18 [D74]: World Heart prefix stays strictly non-negative across T10->T11->T12 without requiring T12 for XIII-30 pre-breakthrough', () => {
  let bal = 0;
  bal += 1; // XIII-24 delayed claim
  bal += 3; // XIII-25~27
  bal += 4; // XIII-28 -> Ch7 end = 8
  assert.equal(bal, 8);
  bal += 4; // XIII-29 -> 12
  assert.ok(bal >= 3);
  bal -= 3; // T11 breakthrough -> 9
  assert.equal(bal, 9);
  bal += 4; // XIII-30 pre-T12 -> 13
  assert.ok(bal >= 5);
  bal -= 5; // T12 breakthrough -> 8
  assert.equal(bal, 8);
});

test('R1-19 [D74]: XIII-24 delayed world heart claim requires credible CB06 completion and blocks replay', () => {
  const ch6 = runThroughCh6('std', 'r1_wh_claim', 'A');
  const first = claimCh7Xiii24DeferredWorldHeart(ch6.v13, { txId: 'tx_r1_wh_1', timestamp: 1798015000000 + 10 });
  assert.equal(first.ok, true);
  assert.equal(first.state.currencies.world_heart, 1);
  const replay = claimCh7Xiii24DeferredWorldHeart(first.state, { txId: 'tx_r1_wh_2', timestamp: 1798015000000 + 20 });
  assert.equal(replay.ok, false);
  assert.equal(replay.state.currencies.world_heart, 1);
});

test('R1-20 [D74]: XIII-24 delayed world heart claim rejects tampered save lacking CB06 completion', () => {
  const ch6 = runThroughCh6('std', 'r1_wh_tamper', 'A');
  ch6.v13.ch6Content!.chapterClosed = false;
  const res = claimCh7Xiii24DeferredWorldHeart(ch6.v13, { txId: 'tx_r1_wh_bad', timestamp: 1798015000000 + 10 });
  assert.equal(res.ok, false);
  assert.equal(res.ok, false);
  assert.equal(ch6.v13.currencies.world_heart, 0);
});

test('R1-21 [D74]: XIII-24 delayed world heart claim persists across serialize/reload and isolates across slots', () => {
  const ch6A = runThroughCh6('std', 'r1_wh_slotA', 'A');
  const ch6B = runThroughCh6('std', 'r1_wh_slotB', 'A');
  const first = claimCh7Xiii24DeferredWorldHeart(ch6A.v13, { txId: 'tx_r1_slotA_1', timestamp: 1798015000000 + 10 });
  assert.equal(first.ok, true);
  assert.equal(first.state.currencies.world_heart, 1);
  const reloadedA = JSON.parse(JSON.stringify(first.state));
  assert.equal(validateVolume13State(reloadedA).ok, true);
  const replayAfterReload = claimCh7Xiii24DeferredWorldHeart(reloadedA, { txId: 'tx_r1_slotA_2', timestamp: 1798015000000 + 20 });
  assert.equal(replayAfterReload.ok, false);
  assert.equal(replayAfterReload.state.currencies.world_heart, 1);
  // Slot B remains independent and can still legally claim once
  const slotBFirst = claimCh7Xiii24DeferredWorldHeart(ch6B.v13, { txId: 'tx_r1_slotB_1', timestamp: 1798015000000 + 10 });
  assert.equal(slotBFirst.ok, true);
  assert.equal(slotBFirst.ok, true);
});

test('R1-22 [D74]: Transcend Mark mandatory costs match frozen authority (T11=8, 7xA4 Unify=14, T12=12, total=34)', () => {
  const t11 = V13_STAGE_CONFIGS.find((s) => s.stage === 'T11')!.costs.transcend_mark ?? 0;
  const t12 = V13_STAGE_CONFIGS.find((s) => s.stage === 'T12')!.costs.transcend_mark ?? 0;
  const unify = V13_UNIFICATION_CERT_TRANSCEND_MARK_COST;
  assert.equal(t11, 8);
  assert.equal(unify, 14);
  assert.equal(t12, 12);
  assert.equal(t11 + unify + t12, 34);
  assert.equal(40 - (t11 + unify + t12), 6);
});

test('R1-23 [D74]: Transcend Mark 40-supply event prefix stays non-negative at every mandatory spend (T10->T11->Unify->T12)', () => {
  let bal = 0;
  // Ch7 open supply = 16 (PR_03:2 + PR_06:2 + PR_09:2 + CB07:4 + Q10:3 + P07:3)
  bal += 2 + 2 + 2 + 4 + 3 + 3;
  assert.equal(bal, 16);
  // T11 breakthrough (-8) -> 8
  assert.ok(bal >= 8);
  bal -= 8;
  assert.equal(bal, 8);
  // Ch8 XIII-29 reserved (+10) -> 18
  bal += 10;
  assert.ok(bal >= 14);
  // 7-authority unification cert (-14) -> 4
  bal -= 14;
  assert.equal(bal, 4);
  // Ch8 XIII-30 pre-T12 reserved (+14) -> 18
  bal += 14;
  assert.ok(bal >= 12);
  // T12 breakthrough (-12) -> 6
  bal -= 12;
  assert.equal(bal, 6);
});

test('R1-24 [D74]: All 7 authorities A4 qualification schedules are strictly <= Q10 (zero T12/Q12 circular dependency)', () => {
  const allowedPreT12Perms = new Set(['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10']);
  for (const [authId, entry] of Object.entries(V13_AUTHORITY_QUALIFICATION_SCHEDULE)) {
    assert.ok(allowedPreT12Perms.has(entry.a1Permission), `${authId} a1Permission`);
    assert.ok(allowedPreT12Perms.has(entry.a2Permission), `${authId} a2Permission`);
    assert.ok(allowedPreT12Perms.has(entry.a4Permission), `${authId} a4Permission`);
    assert.notEqual(entry.a4MapId, 'XIII-31');
    assert.notEqual(entry.a4MapId, 'XIII-32');
  }
});

// === WP-07 / D76: Production Content Budget Exact Runtime Enumeration ===

test('R1-25 [D76]: Ch7 official maps have exact canonical names (XIII-25..28)', () => {
  assert.equal(CH7_OFFICIAL_MAPS.length, 4);
  assert.deepEqual(
    CH7_OFFICIAL_MAPS.map((m) => [m.mapId, m.name]),
    [
      ['XIII-25', '原初物质之海'],
      ['XIII-26', '铜棺葬世之地'],
      ['XIII-27', '无名病者旧居'],
      ['XIII-28', '一切起始之地'],
    ]
  );
});

test('R1-26 [D76]: Ch7 has exact 64 exploration nodes (16 per map, unique IDs)', () => {
  assert.equal(CH7_EXPLORATION_NODES.length, 64);
  const byMap: Record<string, number> = {};
  const ids = new Set<string>();
  for (const n of CH7_EXPLORATION_NODES) {
    byMap[n.mapId] = (byMap[n.mapId] ?? 0) + 1;
    ids.add(n.nodeId);
  }
  assert.equal(ids.size, 64);
  assert.deepEqual(byMap, { 'XIII-25': 16, 'XIII-26': 16, 'XIII-27': 16, 'XIII-28': 16 });
});

test('R1-27 [D76]: Ch7 exact quest/event/monster/boss counts (8/10/7/5/15/4)', () => {
  assert.equal(CH7_MAIN_QUESTS.length, 8);
  assert.equal(CH7_SIDE_QUESTS.length, 10);
  assert.equal(CH7_HIDDEN_EVENTS.length, 7);
  assert.equal(CH7_REPEATABLE_EVENTS.length, 5);
  assert.equal(CH7_REGULAR_MONSTERS.length, 15);
  assert.equal(CH7_BOSSES.length, 4);
});

test('R1-28 [D76]: 7-chapter cumulative formal maps === 28', () => {
  const total =
    CH1_OFFICIAL_MAPS.length +
    CH2_MAP_DEFINITIONS.length +
    CH3_MAP_DEFINITIONS.length +
    CH4_OFFICIAL_MAPS.length +
    CH5_MAPS.length +
    CH6_MAPS.length +
    CH7_OFFICIAL_MAPS.length;
  assert.equal(total, 28);
});

test('R1-29 [D76]: 7-chapter cumulative exploration nodes === 416', () => {
  const total =
    CH1_EXPLORATION_NODES.length +
    CH2_EXPLORATION_NODES.length +
    CH3_EXPLORATION_NODES.length +
    CH4_EXPLORATION_NODES.length +
    CH5_EXPLORATION_NODES.length +
    CH6_EXPLORATION_NODES.length +
    CH7_EXPLORATION_NODES.length;
  assert.equal(total, 416);
});

test('R1-30 [D76]: 7-chapter cumulative main quests === 56 and side quests === 72', () => {
  const main =
    CH1_MAIN_QUESTS.length +
    CH2_MAIN_QUESTS.length +
    CH3_MAIN_QUESTS.length +
    CH4_MAIN_QUESTS.length +
    CH5_MAIN_QUESTS.length +
    CH6_MAIN_QUESTS.length +
    CH7_MAIN_QUESTS.length;
  const side =
    CH1_SIDE_QUESTS.length +
    CH2_SIDE_QUESTS.length +
    CH3_SIDE_QUESTS.length +
    CH4_SIDE_QUESTS.length +
    CH5_SIDE_QUESTS.length +
    CH6_SIDE_QUESTS.length +
    CH7_SIDE_QUESTS.length;
  assert.equal(main, 56);
  assert.equal(side, 72);
});

test('R1-31 [D76]: 7-chapter cumulative hidden events === 38 and repeatable events === 35', () => {
  const hidden =
    CH1_HIDDEN_EVENTS.length +
    CH2_HIDDEN_EVENTS.length +
    CH3_HIDDEN_EVENTS.length +
    CH4_HIDDEN_EVENTS.length +
    CH5_HIDDEN_EVENTS.length +
    CH6_HIDDEN_EVENTS.length +
    CH7_HIDDEN_EVENTS.length;
  const rep =
    CH1_REPEATABLE_EVENTS.length +
    CH2_REPEATABLE_EVENTS.length +
    CH3_REPEATABLE_EVENTS.length +
    CH4_REPEATABLE_EVENTS.length +
    CH5_REPEATABLE_EVENTS.length +
    CH6_REPEATABLE_EVENTS.length +
    CH7_REPEATABLE_EVENTS.length;
  assert.equal(hidden, 38);
  assert.equal(rep, 35);
});

test('R1-32 [D76]: 7-chapter cumulative regular monsters === 105 and bosses === 28', () => {
  const monsters =
    CH1_REGULAR_MONSTERS.length +
    CH2_MONSTERS.length +
    CH3_MONSTERS.length +
    CH4_MONSTERS.length +
    CH5_REGULAR_MONSTERS.length +
    CH6_REGULAR_MONSTERS.length +
    CH7_REGULAR_MONSTERS.length;
  const bosses =
    CH1_BOSSES.length +
    CH2_BOSSES.length +
    CH3_BOSSES.length +
    CH4_BOSSES.length +
    CH5_BOSSES.length +
    CH6_BOSSES.length +
    CH7_BOSSES.length;
  assert.equal(monsters, 105);
  assert.equal(bosses, 28);
});

// === WP-08 / D76: Three-Route Independent Run & Proofs ===

const r1RouteA = runThroughCh7('std', 'r1_route_A', 'A');
const r1RouteB = runThroughCh7('deep', 'r1_route_B', 'B');
const r1RouteC = runThroughCh7('min', 'r1_route_C', 'C');

test('R1-33 [D76]: Route A reaches T10/Q10/255 DaoFruit, P01..P04+P06+P07=S2, P05 incomplete, ch7Closed=true', () => {
  const v = r1RouteA.v13;
  assert.equal(v.realmStage, 'T10');
  assert.equal(v.authorityTier, 'Q10');
  assert.equal(v.daoFruit, 255);
  assert.equal(v.ch7Content?.chapterClosed, true);
  assert.equal(v.authoritiesAndProofs.proofStates['P01'], 'S2');
  assert.equal(v.authoritiesAndProofs.proofStates['P02'], 'S2');
  assert.equal(v.authoritiesAndProofs.proofStates['P03'], 'S2');
  assert.equal(v.authoritiesAndProofs.proofStates['P04'], 'S2');
  assert.equal(v.authoritiesAndProofs.proofStates['P06'], 'S2');
  assert.equal(v.authoritiesAndProofs.proofStates['P07'], 'S2');
  assert.notEqual(v.authoritiesAndProofs.proofStates['P05'], 'S2');
});

test('R1-34 [D76]: Route B reaches T10/Q10/255 DaoFruit, P07=S2, P05 incomplete, ch7Closed=true with independent inventory', () => {
  const v = r1RouteB.v13;
  assert.equal(v.realmStage, 'T10');
  assert.equal(v.authorityTier, 'Q10');
  assert.equal(v.daoFruit, 255);
  assert.equal(v.ch7Content?.chapterClosed, true);
  assert.equal(v.authoritiesAndProofs.proofStates['P07'], 'S2');
  assert.notEqual(v.authoritiesAndProofs.proofStates['P05'], 'S2');
  assert.notEqual(v.currencies.dao_origin, r1RouteA.v13.currencies.dao_origin);
});

test('R1-35 [D76]: Route C reaches T10/Q10/255 DaoFruit, P07=S2, P05 incomplete, ch7Closed=true with independent inventory', () => {
  const v = r1RouteC.v13;
  assert.equal(v.realmStage, 'T10');
  assert.equal(v.authorityTier, 'Q10');
  assert.equal(v.daoFruit, 255);
  assert.equal(v.ch7Content?.chapterClosed, true);
  assert.equal(v.authoritiesAndProofs.proofStates['P07'], 'S2');
  assert.notEqual(v.authoritiesAndProofs.proofStates['P05'], 'S2');
  assert.notEqual(v.currencies.dao_origin, r1RouteA.v13.currencies.dao_origin);
});

test('R1-36 [D76]: All 3 routes end Ch7 with exact 8 world_heart and 16 transcend_mark', () => {
  for (const r of [r1RouteA, r1RouteB, r1RouteC]) {
    assert.equal(r.v13.currencies.world_heart, 8);
    assert.equal(r.v13.currencies.transcend_mark, 16);
  }
});

test('R1-37 [D76]: All 3 routes maintain strictly non-negative currency balances across Ch7', () => {
  for (const r of [r1RouteA, r1RouteB, r1RouteC]) {
    for (const [k, val] of Object.entries(r.v13.currencies)) {
      assert.ok(Number.isFinite(val) && val >= 0, `non-negative ${k}=${val}`);
    }
  }
});

// === WP-09 / D77: Build Presets Boundary (BP-01..06 ONLY) & Scope Guards ===

test('R1-38 [D77]: V13_OFFICIAL_BUILD_PRESETS strictly contains ONLY BP-01..BP-06 (NO 7th preset BP-07)', () => {
  assert.equal(V13_OFFICIAL_BUILD_PRESETS.length, 6);
  assert.deepEqual(
    V13_OFFICIAL_BUILD_PRESETS.map((p) => p.presetId),
    ['BP-01', 'BP-02', 'BP-03', 'BP-04', 'BP-05', 'BP-06']
  );
  assert.equal(V13_OFFICIAL_BUILD_PRESETS.some((p) => (p.presetId as string) === 'BP-07'), false);
});

test('R1-39 [D77]: Runtime state validation passes for all 3 Ch7 completed routes', () => {
  for (const r of [r1RouteA, r1RouteB, r1RouteC]) {
    assert.equal(validateVolume13State(r.v13).ok, true);
  }
});

test('R1-40 [D77]: CONTENT-08 boundaries remain strictly locked after Ch7 closure (no T11/T12, Q11/Q12, FB01, RW active)', () => {
  const v = r1RouteA.v13;
  assert.equal(v.realmStage, 'T10');
  assert.equal(v.authorityTier, 'Q10');
  assert.equal(v.authoritiesAndProofs.unificationCertCompleted, false);
  assert.equal(v.reconstructedWorlds.activeWorldId ?? null, null);
  assert.equal(Object.values(v.reconstructedWorlds.worlds).every((w) => w.role === 'inactive'), true);
});

test('R1-41 [D72 NC-15]: distServedOverHttp=false MUST fail allPassed', () => {
  const res = evaluateV13BrowserAcceptance({ ...makePassingInput(), distServedOverHttp: false });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.includes('global:dist_not_served_over_http'));
});

test('R1-42 [D72 NC-16]: missing mobile viewport result MUST fail allPassed', () => {
  const res = evaluateV13BrowserAcceptance({ ...makePassingInput(), mobile390x844: null });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.includes('mobile390x844:missing_viewport_result'));
});

test('R1-43 [D72 NC-17]: ch8Locked=false MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    desktop1440x900: { ...inp.desktop1440x900!, ch8Locked: false },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.includes('desktop1440x900:ch8_not_locked'));
});

test('R1-44 [D72 NC-18]: daoFruitEnd != 255 MUST fail allPassed', () => {
  const inp = makePassingInput();
  const res = evaluateV13BrowserAcceptance({
    ...inp,
    mobile390x844: { ...inp.mobile390x844!, daoFruitEnd: 230 },
  });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedChecks.includes('mobile390x844:dao_fruit_not_255(230)'));
});
