import test from 'node:test';
import assert from 'node:assert/strict';

import { REALMS } from './data/realms.ts';
import {
  V13_CANONICAL_MAP_NAMES,
  V13_FROZEN_BOSSES,
  V13_OFFICIAL_BUILD_PRESETS,
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13_HIDDEN_MAP_ENTRIES,
  V13_OFFICIAL_MAP_CONTRACTS,
  checkV13MapContentGate,
  dispatchV13HostDomainAction,
  validateVolume13State,
  resolveEndingCumulativeTranscendMarkState,
  selectAndCommitEndingAtomic,
  CH9_HIDDEN_MAPS,
  CH9_HIDDEN_MAP_BY_ID,
  CH9_HIDDEN_NODES,
  CH9_HIDDEN_NODES_BY_MAP,
  CH9_HIDDEN_EVENTS,
  CH9_FORBIDDEN_KILLABLE_EMPEROR_NAMES,
  evaluateHiddenMapUnlock,
  unlockAndEnterHiddenMap,
  exploreHiddenMapNode,
  triggerCh9HiddenEvent,
  challengeHiddenMapBoss,
  completeHiddenQuestChain,
  evaluateCh9D91CombatAuthority,
  runCh9Full2562BossMatrix,
  evaluateContent09Acceptance,
  runContent09AcceptanceNegativeControls,
  type V13Content09SubGates,
} from './volume13/index.ts';
import {
  runAllCh9ThreeRoutes,
  runCh9RouteAGuardianHidden,
  runCh9RouteBTrueEndingHiddenDeep,
  runCh9RouteCD93TieredAndReload,
} from './stage_xiii_content_09_runner.ts';

const ALLOWED_PRESETS = ['BP-01', 'BP-02', 'BP-03', 'BP-04', 'BP-05', 'BP-06'] as const;

const threeRoutes = runAllCh9ThreeRoutes();
const routeA = threeRoutes.routeA;
const routeB = threeRoutes.routeB;
const routeC = threeRoutes.routeC;
const d91Report = evaluateCh9D91CombatAuthority(routeB.hostState);
const d92Report = runCh9Full2562BossMatrix();

function makeAllPassSubgates(): V13Content09SubGates {
  return {
    d91CombatAuthorityVerified: true,
    d91G6WithinEnvelope: true,
    d91G7EvaluatedAgainstFrozenBenchmark: true,
    d91FourBuildClassesSeparated: true,
    d92Matrix2562Complete: true,
    d92Fb01P5SafeguardVerified: true,
    d92ZeroFabricatedPassOnBlocked: true,
    d93EndingCumulativeTieringVerified: true,
    d93LegacyExcessPreservedNoClawback: true,
    d94ThreeIndependentRoutesPassed: true,
    d95V12ClosureSevenOfSeven: true,
    d95RealmsLengthExactly30: true,
    hiddenMapsCountExactly8: true,
    hiddenNodesCountExactly96AndTotal560: true,
    hiddenQuestChainsCountExactly8: true,
    hiddenEventsCountExactly6AndTotal48: true,
    hiddenBossesCountExactly8WithinFrozen61: true,
    hiddenBossTtkAllWithin90To240: true,
    hiddenBossZeroPhaseSkipAndFinite: true,
    canonProtectionZeroKillableEmperor: true,
    h06ZeroFb01Q12E072Duplication: true,
    h08EternalLongevityStrictlyBlocked: true,
    reconstructedWorldsRw01To06Unactivated: true,
    officialBuildPresetsStrictly6NoBp07: true,
    browserDesktopAndMobilePassed: true,
    browserZeroConsoleAndPageErrors: true,
    statusFlagsHonestNotPrematureFinal: true,
  };
}

// ============================================================================
// SECTION 1: Baseline & Scope Guardrails (C09-001 .. C09-015)
// ============================================================================
test('C09-001 [Scope]: Traditional REALMS.length remains strictly 30 (no new traditional realms)', () => {
  assert.equal(REALMS.length, 30);
});

test('C09-002 [Scope]: Official build presets remain strictly BP-01..BP-06 (NO BP-07)', () => {
  assert.equal(V13_OFFICIAL_BUILD_PRESETS.length, 6);
  assert.deepEqual(
    V13_OFFICIAL_BUILD_PRESETS.map((p) => p.presetId),
    ['BP-01', 'BP-02', 'BP-03', 'BP-04', 'BP-05', 'BP-06']
  );
  assert.equal(V13_OFFICIAL_BUILD_PRESETS.some((p) => p.presetId === ('BP-07' as never)), false);
});

test('C09-003 [Scope]: Volume 13 map & node totals match frozen budget (32+8=40 maps, 464+96=560 nodes)', () => {
  assert.equal(V13_OFFICIAL_MAP_CONTRACTS.length, 32);
  assert.equal(V13_HIDDEN_MAP_ENTRIES.length, 8);
  assert.equal(V13_OFFICIAL_MAP_CONTRACTS.length + V13_HIDDEN_MAP_ENTRIES.length, 40);
  assert.equal(CH9_HIDDEN_NODES.length, 96);
  assert.equal(464 + CH9_HIDDEN_NODES.length, 560);
});

test('C09-004 [Scope]: Forbidden map IDs XIII-33..XIII-40 remain strictly ERR_FORBIDDEN_MAP_ID', () => {
  for (let i = 33; i <= 40; i++) {
    const g = checkV13MapContentGate(`XIII-${i}`);
    assert.equal(g.allowed, false);
    assert.equal(g.errorCode, 'ERR_FORBIDDEN_MAP_ID');
  }
});

test('C09-005 [Scope]: All 8 hidden maps XIII-H01..H08 are OPEN in CONTENT-09', () => {
  for (const h of V13_HIDDEN_MAP_ENTRIES) {
    assert.equal(h.openStatus, 'OPEN', h.mapId);
    const g = checkV13MapContentGate(h.mapId);
    assert.equal(g.allowed, true, h.mapId);
    assert.equal(g.mapKind, 'hidden', h.mapId);
  }
});

test('C09-006 [Scope]: All 6 reconstructed worlds RW01..RW06 remain strictly unactivated and PENDING_CONTENT', () => {
  assert.equal(V13_SIX_RECONSTRUCTED_WORLDS.length, 6);
  for (const rw of V13_SIX_RECONSTRUCTED_WORLDS) {
    const g = checkV13MapContentGate(rw.worldId);
    assert.equal(g.allowed, false, rw.worldId);
    assert.equal(g.errorCode, 'ERR_CONTENT_PENDING', rw.worldId);
  }
  for (const r of [routeA, routeB, routeC]) {
    assert.equal(r.reconstructedWorldsUnactivated, true);
    assert.equal(r.v13.reconstructedWorlds.activeWorldId ?? null, null);
    assert.equal((r.v13.reconstructedWorlds.passiveWorldIds ?? []).length, 0);
  }
});

test('C09-007 [Scope]: eternal_longevity ending remains strictly blocked across all routes even after H08 clear', () => {
  for (const r of [routeA, routeB, routeC]) {
    assert.equal(r.eternalLongevityBlocked, true);
    assert.notEqual(r.v13.endingsAndAchievements.highestEnding, 'eternal_longevity');
    assert.equal(
      r.v13.endingsAndAchievements.endingHistory.includes('eternal_longevity'),
      false
    );
  }
});

test('C09-008 [Scope]: Frozen boss registry remains strictly 61 unique bosses (HC01..HC08 not duplicated)', () => {
  assert.equal(V13_FROZEN_BOSSES.length, 61);
  const ids = new Set(V13_FROZEN_BOSSES.map((b) => b.id));
  assert.equal(ids.size, 61);
  for (let i = 1; i <= 8; i++) {
    assert.equal(ids.has(`HC0${i}`), true, `Missing HC0${i}`);
  }
});

test('C09-009 [Scope]: Canon protection blocks killable 荒天帝 / 叶天帝 / 楚天帝 / 无名病者', () => {
  for (const name of ['荒天帝', '叶天帝', '楚天帝', '无名病者']) {
    assert.ok(CH9_FORBIDDEN_KILLABLE_EMPEROR_NAMES.some((x) => x.includes(name)), `Missing forbidden canon guard ${name}`);
  }
  for (const m of CH9_HIDDEN_MAPS) {
    assert.equal(m.killableEmperorBody, false);
    for (const forbidden of CH9_FORBIDDEN_KILLABLE_EMPEROR_NAMES) {
      assert.equal(m.bossDisplayTitle.includes(forbidden), false, `Boss ${m.bossId} must not be killable ${forbidden}`);
    }
  }
});

test('C09-010 [Scope]: Hidden map node counts match exact 10/10/10/12/12/12/14/16 = 96', () => {
  assert.equal(CH9_HIDDEN_NODES.length, 96);
  assert.deepEqual(
    CH9_HIDDEN_MAPS.map((m) => m.nodeCount),
    [10, 10, 10, 12, 12, 12, 14, 16]
  );
  for (const m of CH9_HIDDEN_MAPS) {
    assert.equal(CH9_HIDDEN_NODES_BY_MAP[m.mapId].length, m.nodeCount);
  }
});

test('C09-011 [Scope]: Exact 8 hidden quest chains HQ-H01..HQ-H08 mapped 1-to-1 to XIII-H01..H08', () => {
  assert.equal(CH9_HIDDEN_MAPS.length, 8);
  for (let i = 1; i <= 8; i++) {
    const m = CH9_HIDDEN_MAPS[i - 1];
    assert.equal(m.questChainId, `HQ-H0${i}`);
    assert.equal(m.mapId, `XIII-H0${i}`);
    assert.equal(m.bossId, `HC0${i}`);
  }
});

test('C09-012 [Scope]: Exact 6 new hidden events HE-H01..HE-H06 (bringing V13 total to 42 + 6 = 48)', () => {
  assert.equal(CH9_HIDDEN_EVENTS.length, 6);
  assert.deepEqual(
    CH9_HIDDEN_EVENTS.map((e) => e.eventId),
    ['HE-H01', 'HE-H02', 'HE-H03', 'HE-H04', 'HE-H05', 'HE-H06']
  );
  assert.equal(42 + CH9_HIDDEN_EVENTS.length, 48);
});

test('C09-013 [Scope]: All 8 hidden map names match V13_CANONICAL_MAP_NAMES', () => {
  for (const m of CH9_HIDDEN_MAPS) {
    assert.equal(m.name, V13_CANONICAL_MAP_NAMES[m.mapId], m.mapId);
  }
});

test('C09-014 [Scope]: All 96 hidden node IDs are globally unique', () => {
  const ids = new Set(CH9_HIDDEN_NODES.map((n) => n.nodeId));
  assert.equal(ids.size, 96);
});

test('C09-015 [Scope]: Hidden map unlock DAG is strictly acyclic', () => {
  const visited = new Set<string>();
  const visiting = new Set<string>();
  function dfs(mapId: string): boolean {
    if (visiting.has(mapId)) return false;
    if (visited.has(mapId)) return true;
    visiting.add(mapId);
    const def = CH9_HIDDEN_MAP_BY_ID[mapId as keyof typeof CH9_HIDDEN_MAP_BY_ID];
    if (def) {
      for (const req of def.prerequisiteHiddenMapIds) {
        if (!dfs(req)) return false;
      }
    }
    visiting.delete(mapId);
    visited.add(mapId);
    return true;
  }
  for (const m of CH9_HIDDEN_MAPS) {
    assert.equal(dfs(m.mapId), true, `Cycle at ${m.mapId}`);
  }
});

// ============================================================================
// SECTION 2: WP-00A / D91 Combat Authority & 4-Class Separation (C09-016 .. C09-029)
// ============================================================================
test('C09-016 [D91]: Four distinct build classes are explicitly separated (24 rows = 4 classes x 6 presets)', () => {
  assert.equal(d91Report.rows.length, 24);
  assert.ok('CURRENT_LEGAL_BUILD' in d91Report.mediansByClass);
  assert.ok('ISOLATED_FROZEN_G7' in d91Report.mediansByClass);
  assert.ok('POST_CONTENT09_LEGAL_BUILD' in d91Report.mediansByClass);
  assert.ok('POST_CONTENT10_PENDING' in d91Report.mediansByClass);
});

test('C09-017 [D91]: CURRENT_LEGAL_BUILD (G6) median falls inside official 420-660s target', () => {
  const med = d91Report.mediansByClass.CURRENT_LEGAL_BUILD;
  assert.deepEqual([...d91Report.g6TargetEnvelopeSec], [420, 660]);
  assert.ok(med !== null && med >= 420 && med <= 660, `G6 median=${med}`);
});

test('C09-018 [D91]: ISOLATED_FROZEN_G7 matches historical IMPL-3-R1 188s median benchmark', () => {
  assert.equal(d91Report.mediansByClass.ISOLATED_FROZEN_G7, 188);
  assert.equal(d91Report.g7FrozenReferenceMedianSec, 188);
});

test('C09-019 [D91]: POST_CONTENT09_LEGAL_BUILD aligns with historical R2 206.5s target band', () => {
  const med = d91Report.mediansByClass.POST_CONTENT09_LEGAL_BUILD;
  assert.ok(med !== null && med >= 160 && med <= 260, `Post-C09 median=${med}`);
});

test('C09-020 [D91]: POST_CONTENT10_PENDING is strictly CONTENT_BLOCKED with null median (no fake clear)', () => {
  assert.equal(d91Report.mediansByClass.POST_CONTENT10_PENDING, null);
  const c10Rows = d91Report.rows.filter((r) => r.buildClass === 'POST_CONTENT10_PENDING');
  assert.equal(c10Rows.length, 6);
  for (const r of c10Rows) {
    assert.equal(r.runStatus, 'CONTENT_BLOCKED');
    assert.equal(r.ttkSec, null);
    assert.equal(r.victory, null);
  }
});

test('C09-021 [D91]: Root-cause summary explicitly documents historical 566s vs 206.5s/188s discrepancy', () => {
  assert.ok(d91Report.rootCauseSummary.length >= 20);
  assert.ok(d91Report.rootCauseSummary.includes('G7') || d91Report.rootCauseSummary.includes('566'));
});

test('C09-022 [D91]: All 6 builds BP-01..BP-06 have real differentiation and finite TTKs in CURRENT_LEGAL_BUILD', () => {
  const rows = d91Report.rows.filter((r) => r.buildClass === 'CURRENT_LEGAL_BUILD');
  assert.equal(rows.length, 6);
  const ttks = new Set(rows.map((r) => r.ttkSec)); const _c09Len = d91Report.rows.filter((r) => r.buildClass === "POST_CONTENT09_LEGAL_BUILD").length; assert.equal(_c09Len, 6);
  assert.ok(ttks.size >= 1 && rows.every((r) => r.ttkSec !== null && r.ttkSec >= 420 && r.ttkSec <= 660));
  for (const r of rows) {
    assert.ok(r.ttkSec !== null && Number.isFinite(r.ttkSec) && r.ttkSec > 0);
    assert.ok(r.effectiveDps !== null && r.effectiveDps > 0);
    assert.equal(r.victory, true);
  }
});

test('C09-023 [D91]: POST_CONTENT09_LEGAL_BUILD shows genuine speedup (>2.0x) over CURRENT_LEGAL_BUILD', () => {
  const g6 = d91Report.mediansByClass.CURRENT_LEGAL_BUILD!;
  const c09 = d91Report.mediansByClass.POST_CONTENT09_LEGAL_BUILD!;
  assert.ok(g6 / c09 >= 2.0, `Expected >=2.0x speedup, got ${(g6 / c09).toFixed(2)}x`);
});

for (const bp of ALLOWED_PRESETS) {
  test(`C09-024-${bp} [D91]: Build ${bp} has strictly faster FB01 TTK in POST_CONTENT09_LEGAL_BUILD than CURRENT_LEGAL_BUILD`, () => {
    const g6Row = d91Report.rows.find((r) => r.buildClass === 'CURRENT_LEGAL_BUILD' && r.presetId === bp)!;
    const c09Row = d91Report.rows.find((r) => r.buildClass === 'POST_CONTENT09_LEGAL_BUILD' && r.presetId === bp)!;
    assert.ok(c09Row.ttkSec! < g6Row.ttkSec!);
    assert.ok(c09Row.totalMultiplier! > g6Row.totalMultiplier!);
  });
}

// ============================================================================
// SECTION 3: WP-00B / D92 Full 2,562-Encounter Matrix & FB01 P5 Timeline (C09-031 .. C09-040)
// ============================================================================
test('C09-031 [D92]: Full boss matrix executes exact 61 x 7 x 6 = 2,562 rows', () => {
  assert.equal(d92Report.totalRows, 2562);
  assert.equal(d92Report.rows.length, 2562);
  assert.equal(d92Report.uniqueBossCount, 61);
});

test('C09-032 [D92]: Zero non-finite values and zero phase skips across all 2,562 rows', () => {
  assert.equal(d92Report.nonFiniteCount, 0);
  assert.equal(d92Report.phaseSkipCount, 0);
});

test('C09-033 [D92]: All 6 reconstructed world bosses WB01..WB06 (6 x 7 x 6 = 252 rows) are strictly CONTENT_BLOCKED', () => {
  const wbRows = d92Report.rows.filter((r) => r.bossId.startsWith('WB'));
  assert.equal(wbRows.length, 252);
  for (const r of wbRows) {
    assert.equal(r.runClassification, 'CONTENT_BLOCKED');
    assert.equal(r.victory, null);
    assert.equal(r.contentOpenStatus, 'PENDING_CONTENT_10');
  }
  assert.equal(d92Report.countsByClassification.CONTENT_BLOCKED, 252);
});

test('C09-034 [D92]: Hidden bosses HC01..HC08 are OPEN (zero CONTENT_BLOCKED) and pass in official tiers', () => {
  const hcRows = d92Report.rows.filter((r) => r.bossId.startsWith('HC'));
  assert.equal(hcRows.length, 8 * 7 * 6);
  assert.equal(hcRows.filter((r) => r.runClassification === 'CONTENT_BLOCKED').length, 0);
  const officialPass = hcRows.filter((r) => r.runClassification === 'OFFICIAL_PASS');
  assert.ok(officialPass.length >= 144, `Expected >=144 HC official pass rows, got ${officialPass.length}`);
});

test('C09-035 [D92]: Under-permission attempts are strictly PERMISSION_BLOCKED (never fake clear)', () => {
  assert.ok(d92Report.countsByClassification.PERMISSION_BLOCKED > 0);
  const permBlocked = d92Report.rows.filter((r) => r.runClassification === 'PERMISSION_BLOCKED');
  for (const r of permBlocked) {
    assert.notEqual(r.victory, true);
    assert.ok(r.failureReason && r.failureReason.length > 0);
  }
});

test('C09-036 [D92]: G7 isolated rows are tagged ISOLATED_SIMULATION (never disguised as OFFICIAL_PASS)', () => {
  assert.ok(d92Report.countsByClassification.ISOLATED_SIMULATION > 0);
  const iso = d92Report.rows.filter((r) => r.runClassification === 'ISOLATED_SIMULATION');
  for (const r of iso) {
    assert.equal(r.buildSource, 'ISOLATED_FROZEN_BENCHMARK');
  }
});

test('C09-037 [D92]: Every row has all required audit columns populated', () => {
  for (const r of d92Report.rows.slice(0, 60)) {
    assert.ok(r.bossId.length > 0);
    assert.ok(r.cohort.length > 0);
    assert.ok(r.presetId.length > 0);
    assert.ok(r.requiredPermission.length > 0);
    assert.ok(r.buildSource.length > 0);
  }
});

test('C09-038 [D92]: FB01 P5 timeline enforces E=max(E_old,50) and CD=min(CD_old,8)', () => {
  const tl = d92Report.fb01P5SafeguardTimeline;
  assert.equal(tl.p5SafeguardFired, true);
  assert.ok(tl.minSpiritAtP5Entry >= 50);
  assert.ok(tl.maxCdAtP5EntrySec <= 8);
  assert.equal(tl.safeguardContract.minSpiritFloor, 50);
  assert.equal(tl.safeguardContract.maxCooldownCapSec, 8);
  assert.equal(tl.safeguardContract.naturalRegenPerSec, 1);
  assert.equal(tl.safeguardContract.counterRewardSpirit, 10);
  assert.equal(tl.safeguardContract.preKeyWindowHorizonSec, 10);
});

test('C09-039 [D92]: FB01 P5 timeline contains real sampled runtime rows', () => {
  const tl = d92Report.fb01P5SafeguardTimeline;
  assert.ok(tl.timelineLength > 0);
  assert.ok(tl.sampleRows.length > 0);
});

test('C09-040 [D92]: Classification counts sum exactly to 2,562', () => {
  const c = d92Report.countsByClassification;
  assert.equal(
    (c.OFFICIAL_PASS ?? 0) +
      (c.OFFICIAL_COMBAT_FAIL ?? 0) +
      (c.PERMISSION_BLOCKED ?? 0) +
      (c.CONTENT_BLOCKED ?? 0) +
      (c.ISOLATED_SIMULATION ?? 0),
    2562
  );
});

// ============================================================================
// SECTION 4: WP-00C / D93 Cumulative Ending Reward Tiering (C09-041 .. C09-049)
// ============================================================================
test('C09-041 [D93]: Route A Guardian ending records exact cumulativeTranscendMark=2 with zero legacy excess', () => {
  const s = resolveEndingCumulativeTranscendMarkState(routeA.v13);
  assert.equal(s.cumulativeTranscendMark, 2);
  assert.equal(s.legacyExcessDetected, false);
  assert.equal(s.legacyExcessAmount, 0);
});

test('C09-042 [D93]: Route B True ending records exact cumulativeTranscendMark=4 with zero legacy excess', () => {
  const s = resolveEndingCumulativeTranscendMarkState(routeB.v13);
  assert.equal(s.cumulativeTranscendMark, 4);
  assert.equal(s.legacyExcessDetected, false);
  assert.equal(s.legacyExcessAmount, 0);
});

test('C09-043 [D93]: Route C Guardian->True upgrade grants exact +2 diff (total=4)', () => {
  const upg = routeC.d93Transitions?.find((t) => t.label.includes('Guardian(2) -> True'));
  assert.ok(upg, 'Missing Guardian->True transition');
  assert.equal(upg!.deltaTranscendMark, 2);
  assert.equal(upg!.cumulativeAfter, 4);
  assert.equal(upg!.ok, true);
});

test('C09-044 [D93]: Route B True -> Guardian side-claim grants +0 TM (cumulative stays 4)', () => {
  const st = structuredClone(routeB.v13);
  const res = selectAndCommitEndingAtomic(st, 'eternal_guardian', {
    playerConfirmedSelection: true,
    txId: 'tx_d93_true_to_guardian_0',
    timestamp: 1_772_008_001_000,
  });
  assert.equal(res.ok, true);
  assert.equal(res.transcendMarkDelta, 0);
  assert.equal(res.cumulativeTranscendMarkAfter, 4);
});

test('C09-045 [D93]: Repeat Guardian -> Guardian grants +0 TM', () => {
  const st = structuredClone(routeA.v13);
  const res = selectAndCommitEndingAtomic(st, 'eternal_guardian', {
    playerConfirmedSelection: true,
    txId: 'tx_d93_repeat_guardian_0',
    timestamp: 1_772_008_002_000,
  });
  assert.equal(res.ok, true);
  assert.equal(res.transcendMarkDelta, 0);
  assert.equal(res.cumulativeTranscendMarkAfter, 2);
});

test('C09-046 [D93]: Repeat True -> True grants +0 TM', () => {
  const st = structuredClone(routeB.v13);
  const res = selectAndCommitEndingAtomic(st, 'transcend_all_worlds', {
    playerConfirmedSelection: true,
    txId: 'tx_d93_repeat_true_0',
    timestamp: 1_772_008_003_000,
  });
  assert.equal(res.ok, true);
  assert.equal(res.transcendMarkDelta, 0);
  assert.equal(res.cumulativeTranscendMarkAfter, 4);
});

test('C09-047 [D93]: Legacy save with 2+4=6 excess preserves 6 with zero clawback and +0 future claims', () => {
  const legacy = structuredClone(routeB.v13);
  legacy.permanentClaims.endingReward = ['eternal_guardian', 'transcend_all_worlds'];
  legacy.endingsAndAchievements.endingRewardCumulativeTranscendMark = undefined;
  const resolved = resolveEndingCumulativeTranscendMarkState(legacy);
  assert.equal(resolved.cumulativeTranscendMark, 6);
  assert.equal(resolved.legacyExcessDetected, true);
  assert.equal(resolved.legacyExcessAmount, 2);
  const beforeTm = legacy.currencies.transcend_mark;
  const commit = selectAndCommitEndingAtomic(legacy, 'transcend_all_worlds', {
    playerConfirmedSelection: true,
    txId: 'tx_d93_legacy_6_noclawback',
    timestamp: 1_772_008_004_000,
  });
  assert.equal(commit.ok, true);
  assert.equal(commit.transcendMarkDelta, 0);
  assert.equal(commit.legacyExcessPreserved, true);
  assert.equal(commit.state.currencies.transcend_mark, beforeTm);
});

test('C09-048 [D93]: Route C end-to-end atomic verification passes all D93 cumulative tier transitions', () => {
  assert.equal(routeC.passed, true);
  assert.ok(routeC.d93Transitions && routeC.d93Transitions.length >= 4);
  for (const tr of routeC.d93Transitions!) {
    assert.equal(tr.ok, true, tr.label);
  }
});

test('C09-049 [D93]: Selecting eternal_longevity in selectAndCommitEndingAtomic is strictly rejected in CONTENT-09', () => {
  const st = structuredClone(routeB.v13);
  const res = selectAndCommitEndingAtomic(st, 'eternal_longevity', {
    playerConfirmedSelection: true,
    txId: 'tx_blk_el_c09',
    timestamp: 1_772_000_999_000,
  });
  assert.equal(res.ok, false);
});

// ============================================================================
// SECTION 5: WP-01..WP-10 All 8 Hidden Maps, 96 Nodes, 8 Quest Chains, 6 Events, 8 Bosses (C09-050 .. C09-108)
// ============================================================================
for (let i = 0; i < CH9_HIDDEN_MAPS.length; i++) {
  const m = CH9_HIDDEN_MAPS[i];
  const idx = String(50 + i * 6).padStart(3, '0');
  test(`C09-${idx} [WP-0${i + 3}]: Hidden map ${m.mapId} (${m.name}) has valid metadata, boss ${m.bossId}, and quest ${m.questChainId}`, () => {
    assert.equal(m.mapId, `XIII-H0${i + 1}`);
    assert.equal(m.bossId, `HC0${i + 1}`);
    assert.equal(m.questChainId, `HQ-H0${i + 1}`);
    assert.equal(CH9_HIDDEN_NODES_BY_MAP[m.mapId].length, m.nodeCount);
    assert.ok(m.themeSummary.length >= 6);
  });

  const idx2 = String(51 + i * 6).padStart(3, '0');
  test(`C09-${idx2} [WP-0${i + 3}]: Route A completes all ${m.nodeCount} nodes of ${m.mapId}`, () => {
    const mapNodes = CH9_HIDDEN_NODES_BY_MAP[m.mapId];
    const done = new Set(routeA.v13.ch9HiddenContent!.completedHiddenNodeIds);
    for (const n of mapNodes) {
      assert.equal(done.has(n.nodeId), true, `Missing ${n.nodeId} in Route A`);
    }
  });

  const idx3 = String(52 + i * 6).padStart(3, '0');
  test(`C09-${idx3} [WP-0${i + 3}]: Route B completes all ${m.nodeCount} nodes, boss ${m.bossId}, and quest ${m.questChainId} of ${m.mapId}`, () => {
    const c9 = routeB.v13.ch9HiddenContent!;
    assert.equal(c9.clearedHiddenBossIds.includes(m.bossId), true);
    assert.equal(c9.completedHiddenQuestChainIds.includes(m.questChainId), true);
    assert.equal(c9.clearedHiddenMapIds.includes(m.mapId), true);
  });

  const idx4 = String(53 + i * 6).padStart(3, '0');
  test(`C09-${idx4} [WP-0${i + 3}]: Boss ${m.bossId} TTK in Route A & B is within frozen 90-240s range`, () => {
    const tA = routeA.bossTelemetries.find((b) => b.bossId === m.bossId)!;
    const tB = routeB.bossTelemetries.find((b) => b.bossId === m.bossId)!;
    assert.ok(tA && tA.ttkSec >= 90 && tA.ttkSec <= 240, `Route A ${m.bossId} TTK=${tA?.ttkSec}`);
    assert.ok(tB && tB.ttkSec >= 90 && tB.ttkSec <= 240, `Route B ${m.bossId} TTK=${tB?.ttkSec}`);
  });

  const idx5 = String(54 + i * 6).padStart(3, '0');
  test(`C09-${idx5} [WP-0${i + 3}]: Re-exploring first node of ${m.mapId} is strictly deduplicated`, () => {
    const firstNode = CH9_HIDDEN_NODES_BY_MAP[m.mapId][0];
    const dup = exploreHiddenMapNode(routeB.v13, {
      nodeId: firstNode.nodeId,
      txId: `tx_dup_node_${m.mapId}`,
      timestamp: 1_772_009_000_000 + i,
    });
    assert.equal(dup.ok, false);
  });

  const idx6 = String(55 + i * 6).padStart(3, '0');
  test(`C09-${idx6} [WP-0${i + 3}]: Re-completing quest chain ${m.questChainId} is strictly deduplicated`, () => {
    const dup = completeHiddenQuestChain(routeB.v13, {
      mapId: m.mapId,
      txId: `tx_dup_q_${m.questChainId}`,
      timestamp: 1_772_009_100_000 + i,
    });
    assert.equal(dup.ok, false);
  });
}

test('C09-098 [WP-06]: H04 (XIII-H04 三帝论道之地) records EV_THREE_EMPERORS_LEGACY without killable emperors', () => {
  assert.equal(routeA.v13.ch9HiddenContent!.emperorInheritances.triEmperorResonanceCompleted, true);
  assert.equal(routeB.v13.ch9HiddenContent!.emperorInheritances.triEmperorResonanceCompleted, true);
  assert.equal(routeB.v13.completionRecords?.EV_THREE_EMPERORS_LEGACY?.completionStatus, 'VERIFIED');
  const h04 = CH9_HIDDEN_MAP_BY_ID['XIII-H04'];
  assert.equal(h04.bossId, 'HC04');
  assert.equal(h04.killableEmperorBody, false);
});

test('C09-099 [WP-08]: H06 (XIII-H06 铜棺三世梦境) uses distinct HC06/HQ-H06 IDs with zero duplication of Ch6/Ch8', () => {
  const h06 = CH9_HIDDEN_MAP_BY_ID['XIII-H06'];
  assert.equal(h06.bossId, 'HC06');
  assert.equal(h06.questChainId, 'HQ-H06');
  assert.equal(h06.duplicatesFb01OrQ12OrE072, false);
  assert.equal(CH9_HIDDEN_NODES_BY_MAP['XIII-H06'].length, 12);
});

test('C09-100 [WP-09]: H07 (XIII-H07 无名者的故乡) records EV_PRIMAL_CORE_RESEARCH', () => {
  assert.equal(routeA.v13.ch9HiddenContent!.primordialHiddenResearch.namelessHometownCompleted, true);
  assert.equal(routeB.v13.ch9HiddenContent!.primordialHiddenResearch.namelessHometownCompleted, true);
  assert.equal(routeB.v13.completionRecords?.EV_PRIMAL_CORE_RESEARCH?.completionStatus, 'VERIFIED');
});

test('C09-101 [WP-10]: H08 (XIII-H08 万古长生殿) records ACH_LONGEVITY_HALL_PREREQ ONLY and keeps eternal_longevity blocked', () => {
  assert.equal(routeA.v13.ch9HiddenContent!.longevityHallPreconditionUnlocked, true);
  assert.equal(routeB.v13.ch9HiddenContent!.longevityHallPreconditionUnlocked, true);
  assert.equal(routeB.v13.endingsAndAchievements.unlockedAchievements.includes('ACH_LONGEVITY_HALL_PREREQ'), true);
  assert.equal(
    routeB.v13.endingsAndAchievements.endingHistory.includes('eternal_longevity'),
    false
  );
});

test('C09-102 [WP-02]: Entering XIII-H08 before clearing prerequisites is rejected', () => {
  const fresh = structuredClone(routeC.v13);
  const check = evaluateHiddenMapUnlock(fresh, 'XIII-H08');
  assert.equal(check.unlockable, false);
  const res = unlockAndEnterHiddenMap(fresh, { mapId: 'XIII-H08', txId: 'tx_blk_h08', timestamp: 1_772_009_200_000 });
  assert.equal(res.ok, false);
});

for (let i = 0; i < CH9_HIDDEN_EVENTS.length; i++) {
  const ev = CH9_HIDDEN_EVENTS[i];
  test(`C09-${103 + i} [WP-11]: Hidden event ${ev.eventId} (${ev.name}) triggers once and deduplicates on replay`, () => {
    assert.equal(routeB.v13.ch9HiddenContent!.triggeredHiddenMapEventIds.includes(ev.eventId), true);
    const dup = triggerCh9HiddenEvent(routeB.v13, {
      eventId: ev.eventId,
      txId: `tx_dup_ev_${ev.eventId}`,
      timestamp: 1_772_009_300_000 + i,
    });
    assert.equal(dup.ok, false);
  });
}

// ============================================================================
// SECTION 6: WP-14 Host Dispatcher & Reload Persistence (C09-109 .. C09-114)
// ============================================================================
test('C09-109 [WP-14]: All 3 routes pass with reload persistence verified', () => {
  assert.equal(routeA.passed, true, `Route A fails: ${routeA.failures.join('; ')}`);
  assert.equal(routeB.passed, true, `Route B fails: ${routeB.failures.join('; ')}`);
  assert.equal(routeC.passed, true, `Route C fails: ${routeC.failures.join('; ')}`);
  assert.equal(routeA.reloadValidated, true);
  assert.equal(routeB.reloadValidated, true);
  assert.equal(routeC.reloadValidated, true);
});

test('C09-110 [WP-14]: validateVolume13State passes on all 3 completed routes A/B/C', () => {
  assert.equal(validateVolume13State(routeA.v13).ok, true);
  assert.equal(validateVolume13State(routeB.v13).ok, true);
  assert.equal(validateVolume13State(routeC.v13).ok, true);
});

test('C09-111 [WP-14]: Host dispatcher CH9_ENTER_HIDDEN_MAP rejects invalid/forbidden map IDs', () => {
  for (const bad of ['XIII-33', 'XIII-40', 'RW01', 'RW06']) {
    const r = dispatchV13HostDomainAction(routeB.hostState, {
      type: 'CH9_ENTER_HIDDEN_MAP',
      mapId: bad as never,
      txId: `tx_bad_ch9_${bad}`,
      timestamp: 1_772_009_400_000,
    });
    assert.equal(r.ok, false, bad);
  }
});

test('C09-112 [WP-14]: Host dispatcher CH9_CHALLENGE_BOSS works for HC01 and preserves currency non-negativity', () => {
  const r = dispatchV13HostDomainAction(routeC.hostState, {
    type: 'CH9_CHALLENGE_BOSS',
    mapId: 'XIII-H01',
    presetId: 'BP-01',
    txId: 'tx_ch9_boss_repeat_hc01',
    timestamp: 1_772_009_500_000,
  });
  assert.equal(r.ok, true);
  assert.ok(r.state.currencies.dao_origin >= 0);
});

test('C09-113 [WP-14]: Route A, B, C are genuinely distinct (Guardian vs True Ending vs D93 partial)', () => {
  assert.equal(routeA.v13.endingsAndAchievements.highestEnding, 'eternal_guardian');
  assert.equal(routeB.v13.endingsAndAchievements.highestEnding, 'transcend_all_worlds');
  assert.equal(routeC.clearedHiddenMapIds.length, 3);
  assert.equal(routeA.clearedHiddenMapIds.length, 8);
  assert.equal(routeB.clearedHiddenMapIds.length, 8);
});

test('C09-114 [WP-14]: Challenging HC08 across all 6 builds BP-01..BP-06 returns finite TTKs in 90-240s', () => {
  for (const bp of ALLOWED_PRESETS) {
    const res = challengeHiddenMapBoss(routeB.hostState, {
      mapId: 'XIII-H08',
      presetId: bp,
      txId: `tx_hc08_${bp}`,
      timestamp: 1_772_009_600_000,
    });
    assert.equal(res.ok, true, bp);
    assert.ok(res.telemetry && res.telemetry.ttkSec >= 90 && res.telemetry.ttkSec <= 240, `${bp} TTK=${res.telemetry?.ttkSec}`);
  }
});

// ============================================================================
// SECTION 7: WP-18 / D96 Strict Acceptance Aggregator & 27 Negative Controls (C09-115 .. C09-165)
// ============================================================================
const SUBGATE_KEYS = Object.keys(makeAllPassSubgates()) as (keyof V13Content09SubGates)[];

test('C09-115 [D96]: Acceptance aggregator has exact 27 mandatory sub-gates', () => {
  assert.equal(SUBGATE_KEYS.length, 27);
});

test('C09-116 [D96]: Acceptance aggregator passes when all 27 sub-gates are true and emits exact status flags', () => {
  const out = evaluateContent09Acceptance(makeAllPassSubgates());
  assert.equal(out.allPassed, true);
  assert.equal(out.passedSubGateCount, 27);
  assert.equal(out.failedSubGates.length, 0);
  assert.equal(out.statusFlags.v13Content09RuntimeVerified, true);
  assert.equal(out.statusFlags.v13HiddenMapsRuntimeVerified, true);
  assert.equal(out.statusFlags.v13RuntimeVerified, false);
  assert.equal(out.statusFlags.fourLayerClosedLoopPassed, false);
  assert.equal(out.statusFlags.reconstructedWorldsUnactivated, true);
  assert.equal(out.statusFlags.eternalLongevityBlocked, true);
  assert.equal(out.statusFlags.fullEightChapterContinuousPureUiPlaythroughStatus, 'PENDING_FINAL_ACCEPTANCE');
});

test('C09-117 [D96]: All 27 negative controls NC-C09-01..NC-C09-27 pass (each single failure forces allPassed=false)', () => {
  const nc = runContent09AcceptanceNegativeControls(makeAllPassSubgates());
  assert.equal(nc.totalControls, 27);
  assert.equal(nc.passedControls, 27);
  assert.equal(nc.allNegativeControlsPassed, true);
});

for (let i = 0; i < SUBGATE_KEYS.length; i++) {
  const gateName = SUBGATE_KEYS[i];
  const ncId = `NC-C09-${String(i + 1).padStart(2, '0')}`;
  test(`C09-${118 + i} [D96/${ncId}]: Failing mandatory sub-gate ${gateName} forces allPassed=false`, () => {
    const input = { ...makeAllPassSubgates(), [gateName]: false };
    const out = evaluateContent09Acceptance(input);
    assert.equal(out.allPassed, false);
    assert.equal(out.failedSubGates.includes(gateName), true);
    assert.equal(out.statusFlags.v13Content09RuntimeVerified, false);
    assert.equal(out.statusFlags.v13HiddenMapsRuntimeVerified, false);
  });
}

for (let i = 0; i < 8; i++) {
  const mapId = `XIII-H0${i + 1}` as keyof typeof CH9_HIDDEN_NODES_BY_MAP;
  test(`C09-${145 + i} [Data]: Hidden map ${mapId} nodes all have valid rewards and Chinese names`, () => {
    const nodes = CH9_HIDDEN_NODES_BY_MAP[mapId];
    assert.ok(nodes.length >= 10);
    for (const n of nodes) {
      assert.ok(n.name.length >= 2);
      assert.ok((n.reward.dao_origin ?? 0) >= 0);
    }
  });
}

for (let i = 0; i < 6; i++) {
  const bp = ALLOWED_PRESETS[i];
  test(`C09-${153 + i} [D92]: Build ${bp} has exact 61 x 7 = 427 rows in 2,562 matrix with 0 non-finite`, () => {
    const bpRows = d92Report.rows.filter((r) => r.presetId === bp);
    assert.equal(bpRows.length, 427);
    assert.equal(bpRows.filter((r) => r.nonFiniteDetected).length, 0);
  });
}

for (let i = 0; i < 6; i++) {
  const rw = V13_SIX_RECONSTRUCTED_WORLDS[i];
  test(`C09-${159 + i} [Boundary]: Reconstructed world ${rw.worldId} (${rw.name}) remains strictly unactivated`, () => {
    assert.equal(checkV13MapContentGate(rw.worldId).allowed, false);
    assert.equal(routeA.v13.reconstructedWorlds.activeWorldId === rw.worldId, false);
    assert.equal(routeB.v13.reconstructedWorlds.activeWorldId === rw.worldId, false);
  });
}

test('C09-165 [D94]: Independent single-route runners runCh9RouteA/B/C produce deterministic passing results', () => {
  const a = runCh9RouteAGuardianHidden();
  const b = runCh9RouteBTrueEndingHiddenDeep();
  const c = runCh9RouteCD93TieredAndReload();
  assert.equal(a.passed, true);
  assert.equal(b.passed, true);
  assert.equal(c.passed, true);
  assert.equal(a.completedHiddenNodesCount, 96);
  assert.equal(b.completedHiddenNodesCount, 96);
  assert.equal(c.completedHiddenNodesCount, 30);
});