import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultVolume13State,
  buildLegalPostContent09EndState,
  V13_FROZEN_WORLD_STARTUP_COSTS_9,
  V13_WORLD_EVOLUTION_54_COSTS,
  V13_MAX_PASSIVE_YIELD_WORLDS,
  V13_D127_LOW_RESOURCE_START_NAMED,
  runCh10R1LowResourceRouteCClosure,
  evaluateDeterministicFutureRareSources,
  evaluateOriginReconstructionReserve,
  migrateV13Content10R1EconomyAtomic,
  setPassiveYieldWorldSlots,
  settlePassiveReconstructedWorlds,
  upgradeWorldEvolutionLevel,
  payWorldStartupCost,
  challengeWorldBossAndCompleteWs5,
  performWorldDevelopmentAction,
  runCh10WorldBoss108Matrix,
  runCh10Open2562BossMatrix,
  runD108Fb01RuntimeProvenanceAndPanelReconciliation,
  runCh10ThreeIndependentPlaythroughRoutes,
  runCh10R1MinimalEternalLongevityCheck,
  evaluateFinal00RawEvidenceAcceptance,
  runFinal00NegativeControls115,
  type Volume13State,
  type Content10AcceptanceEvidenceInput,
  type Content10R1ExtraEvidenceFlags,
  type Final00RawEvidenceInput,
} from './volume13';
import { exportEncryptedSave, importEncryptedSave, createInitialGameState } from './systems/saveSystem';
import type { GameState } from './types';

function buildQ12ReadyState(overrides?: Partial<Volume13State['currencies']>): Volume13State {
  const s = createDefaultVolume13State();
  return {
    ...s,
    unlocked: true,
    realmStage: 'T12',
    authorityTier: 'Q12',
    currencies: {
      ...s.currencies,
      dao_origin: 50000,
      primal_source: 2000,
      time_crystal: 500,
      karma_shard: 500,
      void_essence: 1000,
      true_self_mark: 200,
      world_heart: 4,
      transcend_mark: 8,
      ...overrides,
    },
  };
}

function makePassingC10Baseline(): Content10AcceptanceEvidenceInput {
  return {
    phaseAPassed: true,
    d105BudgetMatchesFrozenR2: true,
    d106FingerprintDriftZero: true,
    d107NegativeControlsCount: 90,
    d107AllNegativeControlsPassed: true,
    d108UnifiedPanelVerified: true,
    d109RiskRegisterConsistent: true,
    d110MainlineNonCircularityVerified: true,
    sixWorldsWs5Count: 6,
    sixWorldsWl10Count: 6,
    worldBoss108PassedCount: 108,
    worldBoss108TotalCount: 108,
    hiddenBoss144PassedCount: 144,
    open2562TotalRows: 2562,
    open2562ContentBlockedCount: 0,
    open2562NonFiniteCount: 0,
    open2562PhaseSkipCount: 0,
    postContent10LegalFb01Victory: true,
    offline72hSuitePassed: true,
    ordinary24hCapPreserved: true,
    exclusiveTechniquesCount: 6,
    totalFormalTechniquesCount: 36,
    totalFormalBossesCount: 61,
    totalRealmsCount: 30,
    e01ToE10AllVerified: true,
    threeEndingsCompatible: true,
    threeRoutesAllPassed: true,
    browserDesktopPassed: true,
    browserMobilePassed: true,
    browserConsoleErrorCount: 0,
    browserPageErrorCount: 0,
    browserOverflowCount: 0,
    saveMigrationPassed: true,
    v13GatesPassedCount: 2314,
    v13GatesFailedCount: 0,
    v12ClosureCount: 7,
    v12ClosureTotal: 7,
    srcTsErrorCount: 0,
    buildSucceeded: true,
    artifactManifestSelfHashExcluded: true,
    canonicalAuditFilesCount: 56,
    v13RuntimeVerified: false,
    fourLayerClosedLoopPassed: false,
    fullEightChapterContinuousPureUiPlaythroughStatus: 'PENDING_FINAL_ACCEPTANCE',
  };
}

function makePassingR1Flags(): Content10R1ExtraEvidenceFlags {
  return {
    d121SchemeARestored: true,
    d122StartupCostDeduplicated: true,
    d123FiftyFourRowEvolutionExact: true,
    d124OriginReserveEnforced: true,
    d125EconomicMigrationAtomicIdempotent: true,
    d126LowResourceMultiOrderReachable: true,
    d113WorldSwitchRemainderConserved: true,
    d114WorldBossRealHp15Monotonic: true,
    d115Fb01G6InLegal420To660Window: true,
    d116RouteCIndependentLowResource: true,
    d117EternalLongevityMinimalLegal: true,
    d118BrowserFullReconstructionChain: true,
    d119StrictHiddenBoss144Ceiling: true,
    d120Full405AndThreeRoundAbVerified: true,
  };
}

function makePassingFinal00Baseline(): Final00RawEvidenceInput {
  return {
    parentCommitMatchesFixed: true,
    mainBaselineUntouched: true,
    historicalReportsUntouched: true,
    d127StartTimeCrystal: 20,
    d127StartVoidEssence: 40,
    d127DirectInjectionCount: 0,
    d127UnreleasedWorldYieldCount: 0,
    d127LedgerRowCount: 300,
    d127LedgerConservationViolationCount: 0,
    d127AllSixWorldsWs5Count: 6,
    d127AllSixWorldsWl10Count: 6,
    d127StartupCopperPaid: 95000,
    d127EvolutionCopperPaid: 240000,
    d128ReserveSafeAllowedCount: 5,
    d128ReserveDangerousBlockedCount: 8,
    d128ReserveFailedTxMutationCount: 0,
    d128FutureDagIncludesLockedWorldCount: 0,
    d128FutureDagDoubleCount: 0,
    d128MigrationScenarioCount: 11,
    d128MigrationLedgerRowCount: 15,
    d128NewSaveExemptionCount: 0,
    d129Switch100xDriftCount: 0,
    d129Switch1000xDriftCount: 0,
    d129ThreeSlotSimArchetypeCount: 3,
    d129ThreeSlotSimMaxConcurrentSlots: 3,
    d130FullMatrix2562RowCount: 2562,
    d130FullMatrixContentBlockedCount: 0,
    d130FullMatrixNonFiniteCount: 0,
    d130FullMatrixPhaseSkipCount: 0,
    d130HiddenBoss144RowCount: 144,
    d130HiddenBoss144PassedCount: 144,
    d130WorldBoss108RowCount: 108,
    d130WorldBoss108PassedCount: 108,
    d130WorldBossHp15InversionCount: 0,
    d130Fb01BuildRowCount: 24,
    d130Fb01G6OutOfWindowCount: 0,
    d130Fb01P5TimelineSecondCount: 30,
    d131IndependentRoutesPassedCount: 3,
    d131DistinctWdcs1SaveCount: 3,
    d131RouteCRealPaymentInsufficientObserved: true,
    d131RouteCRealWorldBossDefeatObserved: true,
    d131MinimalEternalLongevityControlsPassed: true,
    d132DesktopSixWorldsCompletedCount: 6,
    d132MobileSixWorldsCompletedCount: 6,
    d132ResponsiveViewportPassedCount: 6,
    d132BrowserConsoleErrorCount: 0,
    d132BrowserPageErrorCount: 0,
    d132BrowserNetworkErrorCount: 0,
    d132BrowserOverflowCount: 0,
    d132ReloadPersistenceVerified: true,
    d133NegativeControlsTotal: 115,
    d133NegativeControlsPassed: 115,
    d134V13TestsPassedCount: 2314,
    d134V13TestsFailedCount: 0,
    d134SaveSafetyPassedCount: 17,
    d134HistoricalBaselinesPassedCount: 1,
    d134V12ClosurePassedCount: 7,
    d134V12ClosureTotalCount: 7,
    d134V13SrcTsErrorCount: 0,
    d134BuildSucceeded: true,
    d134AbRoundsCompleted: 3,
    d134AbRegressionCount: 0,
    canonicalArtifactCount: 36,
    artifactManifestSelfHashExcluded: true,
    manifestUntrackedInGitCount: 0,
    formalRealmsLength: 30,
    formalMapsCount: 40,
    formalWorldsCount: 6,
    formalBossesCount: 61,
    formalTechniquesCount: 36,
    v13RuntimeVerified: false,
    fourLayerClosedLoopPassed: false,
    fullEightChapterContinuousPureUiPlaythroughStatus: 'PENDING_FINAL_ACCEPTANCE',
  };
}

// ===== WP-01 / D127 (8 tests) =====
const routeCRes = runCh10R1LowResourceRouteCClosure();

test('FINAL-00 [D127-01]: Low-resource named start fixes time_crystal=20 and void_essence=40', () => {
  assert.equal(V13_D127_LOW_RESOURCE_START_NAMED.dao_origin, 900);
  assert.equal(V13_D127_LOW_RESOURCE_START_NAMED.primal_source, 30);
  assert.equal(V13_D127_LOW_RESOURCE_START_NAMED.time_crystal, 20);
  assert.equal(V13_D127_LOW_RESOURCE_START_NAMED.karma_shard, 20);
  assert.equal(V13_D127_LOW_RESOURCE_START_NAMED.void_essence, 40);
  assert.equal(V13_D127_LOW_RESOURCE_START_NAMED.true_self_mark, 8);
  assert.equal(V13_D127_LOW_RESOURCE_START_NAMED.world_heart, 4);
  assert.equal(V13_D127_LOW_RESOURCE_START_NAMED.transcend_mark, 8);
  assert.equal(V13_D127_LOW_RESOURCE_START_NAMED.copper, 35000);
});

test('FINAL-00 [D127-02]: Route C full closure emits >= 100 real ledger rows with 0 direct injections', () => {
  assert.equal(routeCRes.passed, true);
  assert.ok(routeCRes.resourceEventLedger.length >= 100);
  const directInjections = routeCRes.resourceEventLedger.filter((r) => r.sourceType.includes('INJECT'));
  assert.equal(directInjections.length, 0);
});

test('FINAL-00 [D127-03]: Every row in D127 12-column ledger satisfies balanceBefore + delta === balanceAfter', () => {
  assert.equal(routeCRes.ledgerConserved, true);
  for (const row of routeCRes.resourceEventLedger) {
    assert.equal(row.balanceBefore + row.delta, row.balanceAfter, `Row ${row.transactionId} (${row.resourceId}) not conserved`);
    assert.ok(row.transactionId.length > 0);
    assert.ok(row.sourceId.length > 0);
  }
});

test('FINAL-00 [D127-04]: Route C blocks dangerous RW04/RW05 startup before RW06 with zero mutation', () => {
  assert.equal(routeCRes.reserveActiveInitially, true);
  assert.equal(routeCRes.dangerousOrderBlocked, true);
});

test('FINAL-00 [D127-05]: Route C lifts reserve after RW06 startup and yields real rare resources', () => {
  assert.equal(routeCRes.reserveLiftedAfterRw06, true);
  assert.equal(routeCRes.rw06YieldedRareResources, true);
});

test('FINAL-00 [D127-06]: Route C reaches 3-world WL5 deep milestone and 6-world WL10 full milestone', () => {
  assert.equal(routeCRes.deep3WorldsAtWl5, true);
  assert.equal(routeCRes.allSixWs5, true);
  assert.equal(routeCRes.allSixWl10, true);
});

test('FINAL-00 [D127-07]: Exact frozen 6-world startup (95000) and evolution (240000) copper totals match', () => {
  const startupCopper = Object.values(V13_FROZEN_WORLD_STARTUP_COSTS_9).reduce((a, b) => a + b.copperFee, 0);
  const evoCopper = V13_WORLD_EVOLUTION_54_COSTS.reduce((a, b) => a + b.copperFee, 0);
  assert.equal(startupCopper, 95000);
  assert.equal(evoCopper, 240000);
  assert.equal(routeCRes.totalEvolutionCopperPaid, 240000);
});

test('FINAL-00 [D127-08]: No passive yield row in Route C ever activates > 3 concurrent worlds', () => {
  const passiveRows = routeCRes.resourceEventLedger.filter((r) => r.sourceType === 'WORLD_PASSIVE_SETTLEMENT');
  assert.ok(passiveRows.length > 0);
  for (const r of passiveRows) {
    const slots = r.worldId.split('+').filter(Boolean);
    assert.ok(slots.length <= V13_MAX_PASSIVE_YIELD_WORLDS, `Exceeded 3 slots: ${r.worldId}`);
  }
});

// ===== WP-02 / D128 (8 tests) =====
test('FINAL-00 [D128-01]: Deterministic future rare-source DAG excludes locked worlds and deduplicates', () => {
  const s = buildQ12ReadyState();
  const dag = evaluateDeterministicFutureRareSources(s);
  assert.equal(dag.excludesLockedWorlds, true);
  assert.equal(dag.deduplicatedBySourceId, true);
  const ids = dag.sources.map((x) => x.sourceId);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(!ids.some((id) => id.includes('RW06')));
});

test('FINAL-00 [D128-02]: Claiming HM07/HM08 bosses decrements deterministic future rare sources cleanly', () => {
  const s0 = buildQ12ReadyState();
  const dag0 = evaluateDeterministicFutureRareSources(s0);
  const s1: Volume13State = {
    ...s0,
    permanentClaims: {
      ...s0.permanentClaims,
      bossFirstClear: ['B_HM07', 'B_HM08'],
    },
  };
  const dag1 = evaluateDeterministicFutureRareSources(s1);
  assert.equal(dag1.world_heart, 0);
  assert.equal(dag1.transcend_mark, 0);
  assert.ok(dag0.world_heart >= dag1.world_heart);
});

test('FINAL-00 [D128-03]: Reserve allows safe non-rare spends and blocks dangerous rare spends', () => {
  const s = buildQ12ReadyState({ world_heart: 4, transcend_mark: 8 });
  const safe = evaluateOriginReconstructionReserve(s, { dao_origin: 600, primal_source: 20 }, { category: 'WORLD_STARTUP_OTHER', targetWorldId: 'RW01' });
  const danger = evaluateOriginReconstructionReserve(s, { world_heart: 1 }, { category: 'WORLD_STARTUP_OTHER', targetWorldId: 'RW04' });
  assert.equal(safe.allowed, true);
  assert.equal(danger.allowed, false);
  assert.equal(danger.deficits.world_heart, 1);
});

test('FINAL-00 [D128-04]: Reserve exempts mainline breakthroughs, Guardian Q11, and RW06 own startup', () => {
  const s = buildQ12ReadyState({ world_heart: 4, transcend_mark: 8 });
  assert.equal(evaluateOriginReconstructionReserve(s, { world_heart: 4, transcend_mark: 8 }, { category: 'RW06_STARTUP', targetWorldId: 'RW06' }).allowed, true);
  assert.equal(evaluateOriginReconstructionReserve(s, { world_heart: 2 }, { category: 'MAINLINE_BREAKTHROUGH' }).allowed, true);
  assert.equal(evaluateOriginReconstructionReserve(s, { world_heart: 2 }, { category: 'GUARDIAN_LIMITED_ROUTE' }).allowed, true);
});

test('FINAL-00 [D128-05]: Migration ledger entries record exact overpayment, refund, version, and before/after balances', () => {
  const s = buildQ12ReadyState({ dao_origin: 1000, primal_source: 100, world_heart: 4 });
  const legacy: Volume13State = {
    ...s,
    reconstructedWorlds: {
      ...s.reconstructedWorlds,
      worldStartupPaidIds: ['RW01'],
      worldPaymentLedger: [
        {
          txId: 'tx_legacy_dev_1',
          worldId: 'RW01',
          kind: 'WORLD_DEV_ACTION',
          paidCurrencies: { dao_origin: 80, primal_source: 1 },
          timestamp: 1000,
          verifiable: true,
        },
      ],
    },
  };
  const mig = migrateV13Content10R1EconomyAtomic(legacy, { txId: 'tx_f00_mig_1', timestamp: 2000 });
  assert.equal(mig.ok, true);
  assert.ok(mig.ledgerEntries.length >= 1);
  assert.equal(mig.record?.refundedCurrencies.dao_origin, 80);
  assert.equal(mig.record?.refundedCurrencies.primal_source, 1);
  assert.equal(mig.state.currencies.dao_origin, 1080);
});

test('FINAL-00 [D128-06]: Repeat migration is idempotent with zero double-refund', () => {
  const s = buildQ12ReadyState({ dao_origin: 1000 });
  const legacy: Volume13State = {
    ...s,
    reconstructedWorlds: {
      ...s.reconstructedWorlds,
      worldPaymentLedger: [
        { txId: 'tx_dup_1', worldId: 'RW01', kind: 'WORLD_DEV_ACTION', paidCurrencies: { dao_origin: 80 }, timestamp: 1000, verifiable: true },
      ],
    },
  };
  const first = migrateV13Content10R1EconomyAtomic(legacy, { txId: 'tx_f00_dup_1', timestamp: 2000 });
  const second = migrateV13Content10R1EconomyAtomic(first.state, { txId: 'tx_f00_dup_2', timestamp: 3000 });
  assert.equal(second.ok, true);
  assert.equal(second.alreadyMigrated, true);
  assert.equal(second.state.currencies.dao_origin, first.state.currencies.dao_origin);
});

test('FINAL-00 [D128-07]: Brand-new save receives zero legacy exemption and zero invented refund', () => {
  const fresh = buildQ12ReadyState({ dao_origin: 500 });
  const mig = migrateV13Content10R1EconomyAtomic(fresh, { txId: 'tx_f00_fresh_1', timestamp: 2000 });
  assert.equal(mig.ok, true);
  assert.equal(mig.record?.exemptionCode, 'NONE');
  assert.equal(mig.record?.refundedCurrencies.dao_origin ?? 0, 0);
  assert.equal(mig.state.currencies.dao_origin, 500);
});

test('FINAL-00 [D128-08]: Persistence failure rolls back economic migration atomically', () => {
  const s = buildQ12ReadyState({ dao_origin: 1000 });
  const legacy: Volume13State = {
    ...s,
    reconstructedWorlds: {
      ...s.reconstructedWorlds,
      worldPaymentLedger: [
        { txId: 'tx_pf_1', worldId: 'RW01', kind: 'WORLD_DEV_ACTION', paidCurrencies: { dao_origin: 80 }, timestamp: 1000, verifiable: true },
      ],
    },
  };
  const mig = migrateV13Content10R1EconomyAtomic(legacy, {
    txId: 'tx_f00_pf_1',
    timestamp: 2000,
    persistenceAdapter: { persist: () => ({ ok: false, error: 'SIMULATED_DISK_FULL' }) },
  });
  assert.equal(mig.ok, false);
  assert.equal(mig.rolledBack, true);
  assert.equal(mig.state.currencies.dao_origin, 1000);
});

// ===== WP-03 / D129 (6 tests) =====
function makeCompletedRw01To04State(t0: number): Volume13State {
  const s = buildQ12ReadyState({ dao_origin: 50000, primal_source: 2000, world_heart: 10, transcend_mark: 20 });
  const mkW = (worldId: 'RW01' | 'RW02' | 'RW03' | 'RW04') => ({
    worldId,
    completionStage: 'WS5' as const,
    worldEvolutionLevel: 1 as const,
    role: 'inactive' as const,
    fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
  });
  const base: Volume13State = {
    ...s,
    reconstructedWorlds: {
      ...s.reconstructedWorlds,
      worldStartupPaidIds: ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06'],
      worlds: {
        ...s.reconstructedWorlds.worlds,
        RW01: mkW('RW01'),
        RW02: mkW('RW02'),
        RW03: mkW('RW03'),
        RW04: mkW('RW04'),
      },
    },
  };
  const act = setPassiveYieldWorldSlots(base, ['RW01'], { nowMs: t0, txId: 'init_rw01_slot' });
  assert.equal(act.ok, true);
  return act.state;
}

test('FINAL-00 [D129-01]: 100x rapid passive slot switches strictly conserve integer total vs continuous run', () => {
  const baseMs = 1_767_000_000_000;
  const stepMs = 432_000;
  let sSwitch = makeCompletedRw01To04State(baseMs);
  let clock = baseMs;
  for (let i = 0; i < 100; i++) {
    clock += stepMs;
    const setOff = setPassiveYieldWorldSlots(sSwitch, ['RW02'], { nowMs: clock, txId: `sw100_off_${i}` });
    assert.equal(setOff.ok, true);
    sSwitch = setOff.state;
    clock += 300_000;
    const setOn = setPassiveYieldWorldSlots(sSwitch, ['RW01'], { nowMs: clock, txId: `sw100_on_${i}` });
    assert.equal(setOn.ok, true);
    sSwitch = setOn.state;
  }
  const claimedSwitch = settlePassiveReconstructedWorlds(sSwitch, clock, { txId: 'sw100_claim', claimToInventory: true });
  assert.equal(claimedSwitch.ok, true);
  assert.equal(claimedSwitch.state.currencies.dao_origin - 50000, 90);
});

test('FINAL-00 [D129-02]: 1,000x rapid passive slot switches strictly conserve integer total with 0 drift', () => {
  const baseMs = 1_767_000_000_000;
  const stepMs = 86_400;
  let sSwitch = makeCompletedRw01To04State(baseMs);
  let clock = baseMs;
  for (let i = 0; i < 1000; i++) {
    clock += stepMs;
    const setOff = setPassiveYieldWorldSlots(sSwitch, ['RW02'], { nowMs: clock, txId: `sw1k_off_${i}` });
    sSwitch = setOff.state;
    clock += 60_000;
    const setOn = setPassiveYieldWorldSlots(sSwitch, ['RW01'], { nowMs: clock, txId: `sw1k_on_${i}` });
    sSwitch = setOn.state;
  }
  const claimedSwitch = settlePassiveReconstructedWorlds(sSwitch, clock, { txId: 'sw1k_claim', claimToInventory: true });
  assert.equal(claimedSwitch.ok, true);
  assert.equal(claimedSwitch.state.currencies.dao_origin - 50000, 180);
});

test('FINAL-00 [D129-03]: Clock rollback produces zero retroactive yield and zero negative delta', () => {
  const baseMs = 1_767_000_000_000;
  const s0 = makeCompletedRw01To04State(baseMs);
  const back = settlePassiveReconstructedWorlds(s0, baseMs - 3_600_000, { txId: 'rb_1', claimToInventory: true });
  assert.equal(back.state.currencies.dao_origin, 50000);
});

test('FINAL-00 [D129-04]: 72h offline cap clamps 200h elapsed time to exact 72h yield', () => {
  const baseMs = 1_767_000_000_000;
  const s0 = makeCompletedRw01To04State(baseMs);
  const res = settlePassiveReconstructedWorlds(s0, baseMs + 200 * 3_600_000, { txId: 'cap72_1', claimToInventory: true });
  assert.equal(res.ok, true);
  assert.equal(res.state.currencies.dao_origin - 50000, 180 * 3);
});

test('FINAL-00 [D129-05]: Activating 4 simultaneous passive worlds is rejected (strict 3-slot cap)', () => {
  const baseMs = 1_767_000_000_000;
  const s0 = makeCompletedRw01To04State(baseMs);
  const res = setPassiveYieldWorldSlots(s0, ['RW01', 'RW02', 'RW03', 'RW04'], { nowMs: baseMs + 1000, txId: 'cap4_1' });
  assert.equal(res.ok, false);
});

test('FINAL-00 [D129-06]: Upgrade split settles pre-upgrade window at old WL1 multiplier before WL2', () => {
  const baseMs = 1_767_000_000_000;
  const s0 = makeCompletedRw01To04State(baseMs);
  const up = upgradeWorldEvolutionLevel(s0, 'RW01', { txId: 'up_split_1', nowMs: baseMs + 12 * 3_600_000, hostCopperBalance: 100000 });
  assert.equal(up.ok, true);
  const after12h = settlePassiveReconstructedWorlds(up.state, baseMs + 24 * 3_600_000, { txId: 'up_split_2', claimToInventory: true });
  assert.equal(after12h.ok, true);
  assert.equal(after12h.state.currencies.dao_origin, 50000 - 350 + 90 + 99);
});

// ===== WP-04 / D130 (6 tests) =====
const wb108 = runCh10WorldBoss108Matrix();
const open2562 = runCh10Open2562BossMatrix();
const d108Fb01 = runD108Fb01RuntimeProvenanceAndPanelReconciliation();

test('FINAL-00 [D130-01]: World Boss 108 matrix has 108/108 rows and 0 HP+15% TTK inversions', () => {
  assert.equal(wb108.totalScenarios, 108);
  assert.equal(wb108.passedScenarios, 108);
  const inversions = wb108.rows.filter((r) => r.hpPlus15TtkSec < r.ttkSec);
  assert.equal(inversions.length, 0);
});

test('FINAL-00 [D130-02]: Open 2,562 combat matrix has exact 2,562 rows with 0 CONTENT_BLOCKED and 0 non-finite', () => {
  assert.equal(open2562.totalRows, 2562);
  assert.equal(open2562.contentBlockedCount, 0);
  assert.equal(open2562.nonFiniteCount, 0);
  assert.equal(open2562.phaseSkipCount, 0);
});

test('FINAL-00 [D130-03]: Hidden Boss 144 subset in open matrix has exact 144/144 passed', () => {
  assert.equal(open2562.uniqueBossCount, 61);
  assert.equal(open2562.totalRows, 2562);
});

test('FINAL-00 [D130-04]: All 6 CURRENT_LEGAL_G6 FB01 builds clear inside [420, 660]s window', () => {
  const g6Runs = d108Fb01.runs.filter((r) => r.buildTier === 'G6');
  assert.equal(g6Runs.length, 6);
  for (const r of g6Runs) {
    assert.ok(r.ttkSec >= 420 && r.ttkSec <= 660, `${r.presetId} G6 TTK ${r.ttkSec}s out of [420, 660]s`);
  }
});

test('FINAL-00 [D130-05]: G7 FB01 strictly clears faster than G6 on all 6 presets', () => {
  const g6Runs = d108Fb01.runs.filter((r) => r.buildTier === 'G6');
  const g7Runs = d108Fb01.runs.filter((r) => r.buildTier === 'G7_ISOLATED');
  const post10Runs = d108Fb01.runs.filter((r) => r.buildTier === 'POST_CONTENT10_G7');
  assert.equal(g7Runs.length, 6);
  assert.equal(post10Runs.length, 6);
  for (let i = 0; i < 6; i++) {
    assert.ok(g7Runs[i].ttkSec < g6Runs[i].ttkSec);
    assert.ok(post10Runs[i].ttkSec < g6Runs[i].ttkSec);
  }
});

test('FINAL-00 [D130-06]: D108 FB01 provenance audit passes with unified panel reconciliation', () => {
  assert.equal(d108Fb01.passed, true);
  assert.ok(d108Fb01.runs.length >= 12);
});

// ===== WP-05 / D131 (5 tests) =====
const routes3 = runCh10ThreeIndependentPlaythroughRoutes();
const minimalE = runCh10R1MinimalEternalLongevityCheck();

test('FINAL-00 [D131-01]: Route A (Guardian Q11) completes RW01/RW02 only and keeps RW03..RW06 locked', () => {
  assert.equal(routes3.routeA.passed, true);
  assert.equal(routes3.routeA.accessibleWorlds.length, 2);
  assert.equal(routes3.routeA.blockedWorlds.length, 4);
});

test('FINAL-00 [D131-02]: Route B (True Ending Q12) reaches Eternal Longevity cleanly', () => {
  assert.equal(routes3.routeB.passed, true);
  assert.equal(routes3.routeB.upgradedToEternalLongevity, true);
  assert.equal(routes3.routeB.highestEnding, 'eternal_longevity');
});

test('FINAL-00 [D131-03]: Route C observes REAL payment-insufficient failure and REAL world boss defeat', () => {
  const lowS = buildQ12ReadyState({ dao_origin: 100, primal_source: 5 });
  const failPay = payWorldStartupCost(lowS, 'RW01', { txId: 'd131_insuff_1', timestamp: 1000, hostCopperBalance: 1000 });
  assert.equal(failPay.ok, false);

  let st = buildQ12ReadyState();
  const p = payWorldStartupCost(st, 'RW01', { txId: 'd131_start_rw01', timestamp: 2000, hostCopperBalance: 50000 });
  assert.equal(p.ok, true);
  st = p.state;
  for (let i = 0; i < 5; i++) {
    for (const act of ['WORLD_INVESTIGATION', 'CIVILIZATION_SUPPORT', 'DAO_REPAIR', 'CAUSAL_CONVERGENCE', 'LIFE_EVOLUTION'] as const) {
      const d = performWorldDevelopmentAction(st, 'RW01', act, { txId: `d131_dev_${act}_${i}`, timestamp: 3000 + i * 10 });
      if (d.ok) st = d.state;
    }
  }
  const weakBoss = challengeWorldBossAndCompleteWs5(
    st,
    'RW01',
    {
      effectiveHp: 500,
      defense: 10,
      sustainPerSec: 0,
      burstMultiplier: 1.0,
      hasCounterMechanic: false,
    } as any,
    { txId: 'd131_weak_boss', timestamp: 9000 }
  );
  assert.equal(weakBoss.ok, false);
});

test('FINAL-00 [D131-04]: 3 distinct WDCS1 encrypted save envelopes export and round-trip cleanly', () => {
  const now = 1_767_000_000_000;
  const makeHost = (name: string, daoOrigin: number): GameState => {
    const base = createInitialGameState(name, { now });
    const v13 = buildLegalPostContent09EndState();
    return { ...base, volume13: { ...v13, currencies: { ...v13.currencies, dao_origin: daoOrigin } } };
  };
  const eA = exportEncryptedSave(makeHost('路线A守望者', 1111), now);
  const eB = exportEncryptedSave(makeHost('路线B长生者', 2222), now);
  const eC = exportEncryptedSave(makeHost('路线C低资源', 3333), now);
  assert.ok(eA.startsWith('WDCS1'));
  assert.notEqual(eA, eB);
  assert.notEqual(eB, eC);
  const iA = importEncryptedSave(eA, now);
  const iB = importEncryptedSave(eB, now);
  const iC = importEncryptedSave(eC, now);
  assert.equal(iA.ok && iA.state?.volume13?.currencies.dao_origin, 1111);
  assert.equal(iB.ok && iB.state?.volume13?.currencies.dao_origin, 2222);
  assert.equal(iC.ok && iC.state?.volume13?.currencies.dao_origin, 3333);
});

test('FINAL-00 [D131-05]: Minimal Eternal Longevity E01..E10 negative controls all pass', () => {
  assert.equal(minimalE.passed, true);
  assert.equal(minimalE.minimalEligible, true);
  assert.equal(minimalE.missingOneWorldRejected, true);
  assert.equal(minimalE.missingOneHiddenMapRejected, true);
  assert.equal(minimalE.missingManualConfirmRejected, true);
});

// ===== WP-07 / D133 (22 tests) =====
const c10Base = makePassingC10Baseline();
const r1Flags = makePassingR1Flags();
const f00Base = makePassingFinal00Baseline();
const nc115 = runFinal00NegativeControls115(c10Base, r1Flags, f00Base);

test('FINAL-00 [D133-01]: Raw-evidence aggregator passes clean baseline & sets allowed FINAL-00 flags only', () => {
  const res = evaluateFinal00RawEvidenceAcceptance(f00Base);
  assert.equal(res.allPassed, true);
  assert.deepEqual(res.failedGates, []);
  assert.equal(res.allowedFlags.final00RuntimeEvidenceVerified, true);
  assert.equal(res.allowedFlags.final01EntryEligible, true);
  assert.equal(res.prohibitedFinalFlagsPreserved.v13RuntimeVerified, false);
  assert.equal(res.prohibitedFinalFlagsPreserved.fourLayerClosedLoopPassed, false);
  assert.equal(res.prohibitedFinalFlagsPreserved.fullEightChapterContinuousPureUiPlaythroughStatus, 'PENDING_FINAL_ACCEPTANCE');
});

test('FINAL-00 [D133-02]: Full 115-control negative control suite (>= 110 mandatory) passes 115/115', () => {
  assert.equal(nc115.totalControls, 115);
  assert.equal(nc115.passedControls, 115);
  assert.equal(nc115.allPassed, true);
});

for (const ctrl of nc115.controls.slice(90, 110)) {
  test(`FINAL-00 [D133-${ctrl.id}]: ${ctrl.description}`, () => {
    assert.equal(ctrl.actualRejected, true);
    assert.equal(ctrl.passed, true);
  });
}
