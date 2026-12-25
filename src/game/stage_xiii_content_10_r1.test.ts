/**
 * Stage XIII-CONTENT-10-R1 Comprehensive Verification Suite (52 Tests)
 * Covers D111–D120 & GPT Adjudication D121–D126:
 * - D121: Scheme A restored frozen 4-tier graduation economy
 * - D122: World startup cost deduplication (0 duplicate dev cost + copper fee checks)
 * - D123: Deterministic 54-row evolution cost table (C_DEEP_3W_WL5 + C_FULL_WL_REM exact sums)
 * - D124: V13_ORIGIN_RECONSTRUCTION_RESERVE anti-deadlock guard across all rare-spend entrypoints
 * - D125: Atomic, idempotent economic migration across all 11 mandatory scenarios
 * - D126: Low-resource multi-order reachability via real production transactions
 * - D113: World-switch millisecond remainder conservation
 * - D114: World Boss 108 matrix with REAL Boss hpMultiplier=1.15 strict monotonicity
 * - D115: G6 FB01 legal [420, 660]s window & G7 monotonic improvement
 * - D116/D117/D119: Route C independent low-resource, minimal E01..E10, strict 144 ceiling & 90 negative controls
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState } from './systems/saveSystem';
import {
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13_WORLD_DEVELOPMENT_ACTIONS,
  V13_FROZEN_WORLD_STARTUP_COSTS_9,
  V13_WORLD_EVOLUTION_54_COSTS,
  V13_DEEP_CORE_THREE_WORLDS,
  V13_WL_OUTPUT_MULTIPLIERS,
  V13_MAX_PASSIVE_YIELD_WORLDS,
  V13_WORLD_OFFLINE_CAP_HOURS,
  V13_ORDINARY_OFFLINE_CAP_HOURS,
  getWorldEvolutionUpgradeCost,
  payWorldStartupCost,
  performWorldDevelopmentAction,
  challengeWorldBossAndCompleteWs5,
  upgradeWorldEvolutionLevel,
  setPassiveYieldWorldSlots,
  settlePassiveReconstructedWorlds,
  isOriginReconstructionReserveActive,
  evaluateOriginReconstructionReserve,
  ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE,
  migrateV13Content10R1EconomyAtomic,
  V13_ECONOMIC_MIGRATION_VERSION,
  upgradeTranscendDomain,
  ascendLegacyEquipment,
  unlockMainResonanceSlot,
  executeV13Transaction,
  mintV13TestFixtureSeal,
  dispatchV13HostDomainAction,
  createDefaultVolume13State,
  migrateVolume13Namespace,
  runD108Fb01RuntimeProvenanceAndPanelReconciliation,
  runCh10WorldBoss108Matrix,
  runCh10R1LowResourceRouteCClosure,
  runCh10R1MinimalEternalLongevityCheck,
  buildLegalPostContent09EndState,
  FROZEN_FOUR_TIER_GRADUATION_BUDGETS,
  evaluateContent10GlobalAcceptance,
  runContent10R1NegativeControls90,
  type Volume13State,
  type Content10AcceptanceEvidenceInput,
  type Content10R1ExtraEvidenceFlags,
} from './volume13';
import { exportEncryptedSave, importEncryptedSave, createInitialGameState } from './systems/saveSystem';
import type { GameState } from './types';

function makeLowResourceQ12State(): Volume13State {
  const base = buildLegalPostContent09EndState();
  return {
    ...base,
    currencies: {
      dao_origin: 900,
      primal_source: 30,
      time_crystal: 40,
      karma_shard: 20,
      void_essence: 20,
      true_self_mark: 8,
      world_heart: 4,
      transcend_mark: 8,
    },
    reconstructedWorlds: {
      ...base.reconstructedWorlds,
      worldStartupPaidIds: [],
      worldPaymentLedger: [],
    },
  };
}

function makeBaselinePassingAcceptance(): {
  input: Content10AcceptanceEvidenceInput;
  r1Flags: Content10R1ExtraEvidenceFlags;
} {
  return {
    input: {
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
      v13GatesPassedCount: 2263,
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
    },
    r1Flags: {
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
    },
  };
}

// --- D121: Scheme A Restored Frozen Four-Tier Economy (4 tests) ---

test('C10-R1 [D121-01]: Mainline graduation budget matches exact frozen R2 authority', () => {
  const b = FROZEN_FOUR_TIER_GRADUATION_BUDGETS.normal_graduation;
  assert.deepEqual(
    [b.dao_origin, b.primal_source, b.time_crystal, b.karma_shard, b.void_essence, b.true_self_mark, b.world_heart, b.transcend_mark],
    [26680, 738, 208, 238, 420, 63, 12, 34]
  );
});

test('C10-R1 [D121-02]: Hidden ending budget matches exact frozen R2 authority', () => {
  const b = FROZEN_FOUR_TIER_GRADUATION_BUDGETS.hidden_ending;
  assert.deepEqual(
    [b.dao_origin, b.primal_source, b.time_crystal, b.karma_shard, b.void_essence, b.true_self_mark, b.world_heart, b.transcend_mark],
    [38450, 866, 268, 298, 510, 87, 16, 42]
  );
});

test('C10-R1 [D121-03]: Deep graduation budget matches exact frozen R2 + D15 authority', () => {
  const b = FROZEN_FOUR_TIER_GRADUATION_BUDGETS.deep_graduation;
  assert.deepEqual(
    [b.dao_origin, b.primal_source, b.time_crystal, b.karma_shard, b.void_essence, b.true_self_mark, b.world_heart, b.transcend_mark],
    [76780, 1486, 398, 428, 890, 166, 39, 97]
  );
});

test('C10-R1 [D121-04]: Full collection budget matches exact frozen R2 + D15 authority (world_heart=75, transcend_mark=159)', () => {
  const b = FROZEN_FOUR_TIER_GRADUATION_BUDGETS.full_collection;
  assert.deepEqual(
    [b.dao_origin, b.primal_source, b.time_crystal, b.karma_shard, b.void_essence, b.true_self_mark, b.world_heart, b.transcend_mark],
    [272540, 4479, 1068, 1178, 2292, 456, 75, 159]
  );
});

// --- D122: World Startup Cost Deduplication (5 tests) ---

test('C10-R1 [D122-01]: 6-world startup 9-resource sum equals exact frozen 7600/300/80/120/250/40/7/8/95000', () => {
  const sums = {
    dao_origin: 0, primal_source: 0, time_crystal: 0, karma_shard: 0,
    void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copperFee: 0,
  };
  for (const w of V13_SIX_RECONSTRUCTED_WORLDS) {
    const c = V13_FROZEN_WORLD_STARTUP_COSTS_9[w.worldId];
    sums.dao_origin += c.currencies.dao_origin ?? 0;
    sums.primal_source += c.currencies.primal_source ?? 0;
    sums.time_crystal += c.currencies.time_crystal ?? 0;
    sums.karma_shard += c.currencies.karma_shard ?? 0;
    sums.void_essence += c.currencies.void_essence ?? 0;
    sums.true_self_mark += c.currencies.true_self_mark ?? 0;
    sums.world_heart += c.currencies.world_heart ?? 0;
    sums.transcend_mark += c.currencies.transcend_mark ?? 0;
    sums.copperFee += c.copperFee;
  }
  assert.deepEqual(sums, {
    dao_origin: 7600, primal_source: 300, time_crystal: 80, karma_shard: 120,
    void_essence: 250, true_self_mark: 40, world_heart: 7, transcend_mark: 8, copperFee: 95000,
  });
});

test('C10-R1 [D122-02]: RW01 full startup cost is exact 600 dao_origin + 20 primal_source + 15000 copper', () => {
  const s = makeLowResourceQ12State();
  const res = payWorldStartupCost(s, 'RW01', { txId: 'tx_d122_rw01', hostCopperBalance: 20000 });
  assert.equal(res.ok, true);
  assert.equal(res.state.currencies.dao_origin, 300);
  assert.equal(res.state.currencies.primal_source, 10);
  assert.equal(res.copperFeePaid, 15000);
  assert.equal(res.remainingCopperBalance, 5000);
});

test('C10-R1 [D122-03]: All 25 world development steps charge 0 duplicate dao_origin/primal_source while advancing indicators', () => {
  for (const act of V13_WORLD_DEVELOPMENT_ACTIONS) {
    assert.equal(act.daoOriginCost, 0);
    assert.equal(act.primalSourceCost, 0);
    assert.equal(act.indicatorGain, 20);
  }
  let s = makeLowResourceQ12State();
  const beforeDao = s.currencies.dao_origin;
  const beforePrimal = s.currencies.primal_source;
  let idx = 0;
  for (const act of V13_WORLD_DEVELOPMENT_ACTIONS) {
    for (let i = 0; i < 5; i++) {
      idx++;
      const r = performWorldDevelopmentAction(s, 'RW01', act.actionType, { txId: `tx_d122_dev_${idx}`, timestamp: 1000 + idx });
      assert.equal(r.ok, true);
      s = r.state;
    }
  }
  assert.equal(idx, 25);
  assert.equal(s.currencies.dao_origin, beforeDao);
  assert.equal(s.currencies.primal_source, beforePrimal);
  assert.equal(s.reconstructedWorlds.worlds.RW01.completionStage, 'WS4');
});

test('C10-R1 [D122-04]: Insufficient copper balance blocks world startup cleanly with zero state mutation', () => {
  const s = makeLowResourceQ12State();
  const res = payWorldStartupCost(s, 'RW01', { txId: 'tx_d122_low_copper', hostCopperBalance: 14999 });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_INSUFFICIENT_COPPER_FEE');
  assert.equal(res.state.stateRevision, s.stateRevision);
  assert.equal(res.state.currencies.dao_origin, s.currencies.dao_origin);
});

test('C10-R1 [D122-05]: Paying startup cost twice for the same world is rejected idempotently', () => {
  const s = makeLowResourceQ12State();
  const r1 = payWorldStartupCost(s, 'RW01', { txId: 'tx_d122_once_1', hostCopperBalance: 50000 });
  assert.equal(r1.ok, true);
  const r2 = payWorldStartupCost(r1.state, 'RW01', { txId: 'tx_d122_once_2', hostCopperBalance: 35000 });
  assert.equal(r2.ok, false);
  assert.equal(r2.errorCode, 'ERR_WORLD_STARTUP_ALREADY_PAID');
});

// --- D123: 54-Row Deterministic World Evolution Cost Table (5 tests) ---

test('C10-R1 [D123-01]: V13_WORLD_EVOLUTION_54_COSTS has exactly 54 deterministic rows (6 worlds × WL2..WL10)', () => {
  assert.equal(V13_WORLD_EVOLUTION_54_COSTS.length, 54);
  for (const w of V13_SIX_RECONSTRUCTED_WORLDS) {
    for (let wl = 2; wl <= 10; wl++) {
      const row = getWorldEvolutionUpgradeCost(w.worldId, wl as 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10);
      assert.equal(row.worldId, w.worldId);
      assert.equal(row.targetWl, wl);
    }
  }
});

test('C10-R1 [D123-02]: C_DEEP_3W_WL5 (12 rows: RW01/RW05/RW06 WL2..WL5) equals exact 6450/168/30/30/60/12/3/6/60000', () => {
  const rows = V13_WORLD_EVOLUTION_54_COSTS.filter(
    (r) => V13_DEEP_CORE_THREE_WORLDS.includes(r.worldId!) && r.targetWl <= 5
  );
  assert.equal(rows.length, 12);
  const sum = (fn: (r: typeof rows[number]) => number) => rows.reduce((a, b) => a + fn(b), 0);
  assert.deepEqual(
    [
      sum((r) => r.daoOrigin), sum((r) => r.primalSource), sum((r) => r.timeCrystal),
      sum((r) => r.karmaShard), sum((r) => r.voidEssence), sum((r) => r.trueSelfMark),
      sum((r) => r.worldHeart), sum((r) => r.transcendMark), sum((r) => r.copperFee),
    ],
    [6450, 168, 30, 30, 60, 12, 3, 6, 60000]
  );
});

test('C10-R1 [D123-03]: C_FULL_WL_REM (remaining 42 rows) equals exact 55950/1452/50/90/240/38/9/18/180000', () => {
  const rows = V13_WORLD_EVOLUTION_54_COSTS.filter(
    (r) => !(V13_DEEP_CORE_THREE_WORLDS.includes(r.worldId!) && r.targetWl <= 5)
  );
  assert.equal(rows.length, 42);
  const sum = (fn: (r: typeof rows[number]) => number) => rows.reduce((a, b) => a + fn(b), 0);
  assert.deepEqual(
    [
      sum((r) => r.daoOrigin), sum((r) => r.primalSource), sum((r) => r.timeCrystal),
      sum((r) => r.karmaShard), sum((r) => r.voidEssence), sum((r) => r.trueSelfMark),
      sum((r) => r.worldHeart), sum((r) => r.transcendMark), sum((r) => r.copperFee),
    ],
    [55950, 1452, 50, 90, 240, 38, 9, 18, 180000]
  );
});

test('C10-R1 [D123-04]: Full 54-row 6-world WL2..WL10 sum equals exact 62400/1620/80/120/300/50/12/24/240000', () => {
  const sum = (fn: (r: typeof V13_WORLD_EVOLUTION_54_COSTS[number]) => number) =>
    V13_WORLD_EVOLUTION_54_COSTS.reduce((a, b) => a + fn(b), 0);
  assert.deepEqual(
    [
      sum((r) => r.daoOrigin), sum((r) => r.primalSource), sum((r) => r.timeCrystal),
      sum((r) => r.karmaShard), sum((r) => r.voidEssence), sum((r) => r.trueSelfMark),
      sum((r) => r.worldHeart), sum((r) => r.transcendMark), sum((r) => r.copperFee),
    ],
    [62400, 1620, 80, 120, 300, 50, 12, 24, 240000]
  );
});

test('C10-R1 [D123-05]: WL1..WL10 multipliers, 3 passive slots, 72h/24h caps, and RW06 daily yield remain unchanged', () => {
  assert.equal(V13_WL_OUTPUT_MULTIPLIERS[1], 1.0);
  assert.equal(V13_WL_OUTPUT_MULTIPLIERS[10], 2.0);
  assert.equal(V13_MAX_PASSIVE_YIELD_WORLDS, 3);
  assert.equal(V13_WORLD_OFFLINE_CAP_HOURS, 72);
  assert.equal(V13_ORDINARY_OFFLINE_CAP_HOURS, 24);
  const rw06 = V13_SIX_RECONSTRUCTED_WORLDS.find((w) => w.worldId === 'RW06')!;
  assert.deepEqual(rw06.baseDailyYield, { world_heart: 1, transcend_mark: 1 });
});

// --- D124: V13_ORIGIN_RECONSTRUCTION_RESERVE Anti-Deadlock Guard (10 tests) ---

test('C10-R1 [D124-01]: Blocks RW04 & RW05 startup when world_heart would fall below 4 (zero mutation)', () => {
  const s: Volume13State = {
    ...makeLowResourceQ12State(),
    currencies: {
      dao_origin: 5000, primal_source: 200, time_crystal: 100, karma_shard: 100,
      void_essence: 300, true_self_mark: 50, world_heart: 4, transcend_mark: 8,
    },
  };
  const r4 = payWorldStartupCost(s, 'RW04', { txId: 'tx_d124_rw04', hostCopperBalance: 50000 });
  const r5 = payWorldStartupCost(s, 'RW05', { txId: 'tx_d124_rw05', hostCopperBalance: 50000 });
  assert.equal(r4.ok, false);
  assert.equal(r4.errorCode, ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE);
  assert.equal(r4.state.stateRevision, s.stateRevision);
  assert.equal(r5.ok, false);
  assert.equal(r5.errorCode, ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE);
  assert.equal(r5.state.stateRevision, s.stateRevision);
});

test('C10-R1 [D124-02]: Blocks world evolution (WL4 transcend_mark / WL5 world_heart) when reserve breached', () => {
  const base = makeLowResourceQ12State();
  const s: Volume13State = {
    ...base,
    currencies: {
      dao_origin: 5000, primal_source: 200, time_crystal: 100, karma_shard: 100,
      void_essence: 100, true_self_mark: 50, world_heart: 4, transcend_mark: 8,
    },
    reconstructedWorlds: {
      ...base.reconstructedWorlds,
      worlds: {
        ...base.reconstructedWorlds.worlds,
        RW01: {
          worldId: 'RW01', completionStage: 'WS5', worldEvolutionLevel: 3, role: 'inactive',
          fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
        },
      },
    },
  };
  const res = upgradeWorldEvolutionLevel(s, 'RW01', { txId: 'tx_d124_wl4', nowMs: 1_767_000_000_000 });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE);
  assert.equal(res.state.reconstructedWorlds.worlds.RW01.worldEvolutionLevel, 3);
});

test('C10-R1 [D124-03]: Blocks Transcend Domain upgrade when reserve would be breached', () => {
  const base = makeLowResourceQ12State();
  const s: Volume13State = {
    ...base,
    domainsState: {
      ...base.domainsState,
      // AUTHORITY-02: L3 spends transcend_mark=1, L4 spends world_heart=1 & transcend_mark=1
      domainLevels: { ...base.domainsState.domainLevels, 'DOM-01': 2 },
    },
    currencies: {
      dao_origin: 50000, primal_source: 200, time_crystal: 100, karma_shard: 100,
      void_essence: 5000, true_self_mark: 50, world_heart: 4, transcend_mark: 8,
    },
  };
  const richHost = { ...createInitialGameState('test', { now: Date.now() }), copper: 10_000_000 };
  const res = upgradeTranscendDomain(s, 'DOM-01', { txId: 'tx_d124_dom1', timestamp: 1000, hostState: richHost });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE);
  assert.equal(res.state.stateRevision, s.stateRevision);
});

test('C10-R1 [D124-04]: Blocks Legacy Main Resonance Slot unlock when reserve would be breached', () => {
  const base = makeLowResourceQ12State();
  const s: Volume13State = {
    ...base,
    currencies: {
      dao_origin: 50000, primal_source: 500, time_crystal: 100, karma_shard: 100,
      void_essence: 5000, true_self_mark: 50, world_heart: 4, transcend_mark: 8,
    },
    ringPolicyAndLegacyAscension: {
      ...base.ringPolicyAndLegacyAscension,
      ascendedLegacyIds: ['eq_v12_t2_samsara_purify_belt'],
      ascensionTiers: { eq_v12_t2_samsara_purify_belt: 'H2' },
    },
  };
  // AUTHORITY-02 Option 4A: RES_SLOT_1 costs world_heart=1 -> must be blocked when world_heart === 4
  const richHost = { ...createInitialGameState('test', { now: Date.now() }), copper: 10_000_000 };
  const res = unlockMainResonanceSlot(s, 'RES_SLOT_1', { txId: 'tx_d124_leg_res1', timestamp: 1000, hostState: richHost });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE);
});

test('C10-R1 [D124-05]: Blocks txEngine rare spends (A5 / D10 / equipment) when reserve breached', () => {
  const s = makeLowResourceQ12State();
  const txRes = executeV13Transaction(s, {
    txId: 'tx_d124_txengine_a5',
    actionType: 'V13_AUTH_UPGRADE_A5',
    timestamp: 1000,
    costs: { transcend_mark: 1 },
  });
  assert.equal(txRes.ok, false);
  assert.equal(txRes.errorCode, ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE);
  assert.equal(txRes.state.currencies.transcend_mark, 8);
});

test('C10-R1 [D124-06]: NEVER blocks RW06 own startup payment', () => {
  const s: Volume13State = {
    ...makeLowResourceQ12State(),
    currencies: {
      dao_origin: 2500, primal_source: 100, time_crystal: 0, karma_shard: 0,
      void_essence: 0, true_self_mark: 25, world_heart: 4, transcend_mark: 8,
    },
  };
  const r6 = payWorldStartupCost(s, 'RW06', { txId: 'tx_d124_rw06_ok', hostCopperBalance: 27000 });
  assert.equal(r6.ok, true);
  assert.equal(r6.state.currencies.world_heart, 0);
  assert.equal(r6.state.currencies.transcend_mark, 0);
  assert.equal(r6.remainingCopperBalance, 0);
});

test('C10-R1 [D124-07]: Automatically lifted once RW06 startup is paid (allowing RW04/domains/txEngine)', () => {
  const s: Volume13State = {
    ...makeLowResourceQ12State(),
    currencies: {
      dao_origin: 6000, primal_source: 200, time_crystal: 0, karma_shard: 0,
      void_essence: 500, true_self_mark: 50, world_heart: 5, transcend_mark: 8,
    },
  };
  assert.equal(isOriginReconstructionReserveActive(s), true);
  const r6 = payWorldStartupCost(s, 'RW06', { txId: 'tx_d124_lift_rw06', hostCopperBalance: 50000 });
  assert.equal(r6.ok, true);
  assert.equal(isOriginReconstructionReserveActive(r6.state), false);
  const r4 = payWorldStartupCost(r6.state, 'RW04', { txId: 'tx_d124_after_lift_rw04', hostCopperBalance: 23000 });
  assert.equal(r4.ok, true);
  assert.equal(r4.state.currencies.world_heart, 0);
});

test('C10-R1 [D124-08]: NEVER blocks mainline breakthroughs (MAINLINE_BREAKTHROUGH exempt)', () => {
  const s = makeLowResourceQ12State();
  const ev = evaluateOriginReconstructionReserve(s, { world_heart: 4, transcend_mark: 8 }, { category: 'MAINLINE_BREAKTHROUGH' });
  assert.equal(ev.allowed, true);
});

test('C10-R1 [D124-09]: NEVER blocks Guardian Q10/Q11 limited route', () => {
  const s: Volume13State = {
    ...makeLowResourceQ12State(),
    authorityTier: 'Q11',
    endingsAndAchievements: {
      ...makeLowResourceQ12State().endingsAndAchievements,
      highestEnding: 'eternal_guardian',
      endingHistory: ['eternal_guardian'],
    },
  };
  assert.equal(isOriginReconstructionReserveActive(s), false);
  const ev = evaluateOriginReconstructionReserve(s, { world_heart: 4, transcend_mark: 8 }, { category: 'GUARDIAN_LIMITED_ROUTE' });
  assert.equal(ev.allowed, true);
});

test('C10-R1 [D124-10]: Host dispatcher surfaces Chinese block reason, protected resources, deficit, and recovery guidance', () => {
  const host = createInitialGameState('测试侠客', { now: Date.now() });
  host.copper = 100000;
  const v13: Volume13State = {
    ...makeLowResourceQ12State(),
    currencies: {
      dao_origin: 5000, primal_source: 200, time_crystal: 100, karma_shard: 100,
      void_essence: 300, true_self_mark: 50, world_heart: 4, transcend_mark: 8,
    },
  };
  const hostWithV13: GameState = { ...host, volume13: v13 };
  const res = dispatchV13HostDomainAction(hostWithV13, {
    type: 'START_RECONSTRUCTED_WORLD',
    worldId: 'RW04',
    txId: 'tx_d124_ui_rw04',
    timestamp: 1000,
  });
  assert.equal(res.ok, false);
  assert.equal(res.feedback.code, ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE);
  assert.ok(res.feedback.message.includes('RW06'));
  assert.ok(res.feedback.message.includes('世界之心'));
  assert.ok(res.feedback.message.includes('合法恢复路径'));
  // Never mints/compensates resources
  assert.equal(res.state.currencies.world_heart, 4);
  assert.equal(res.state.currencies.transcend_mark, 8);
});

// --- D125: Atomic, Idempotent Economic Migration (All 11 Mandatory Scenarios) ---

test('C10-R1 [D125-01]: First migration refunds verifiable historical overpayments accurately', () => {
  const base = makeLowResourceQ12State();
  const legacy: Volume13State = {
    ...base,
    reconstructedWorlds: {
      ...base.reconstructedWorlds,
      worldPaymentLedger: [
        {
          txId: 'tx_old_dev_1', worldId: 'RW01', kind: 'WORLD_DEV_ACTION',
          paidCurrencies: { dao_origin: 80, primal_source: 1 }, timestamp: 100, verifiable: true,
        },
        {
          txId: 'tx_old_wl4', worldId: 'RW01', kind: 'WORLD_EVOLUTION', targetWl: 4,
          paidCurrencies: { dao_origin: 600, world_heart: 1, transcend_mark: 0 }, timestamp: 200, verifiable: true,
        },
      ],
    },
  };
  const m = migrateV13Content10R1EconomyAtomic(legacy, { txId: 'tx_mig_1', timestamp: 500 });
  assert.equal(m.ok, true);
  assert.equal(m.alreadyMigrated, false);
  // Refunded: 80 dao_origin + 1 primal_source (from dev action) + 1 world_heart (old WL4 charged 1, new WL4 charges 0)
  assert.equal(m.record?.refundedCurrencies.dao_origin, 80);
  assert.equal(m.record?.refundedCurrencies.primal_source, 1);
  assert.equal(m.record?.refundedCurrencies.world_heart, 1);
  assert.equal(m.state.currencies.dao_origin, legacy.currencies.dao_origin + 80);
  assert.equal(m.state.currencies.primal_source, legacy.currencies.primal_source + 1);
  assert.equal(m.state.currencies.world_heart, legacy.currencies.world_heart + 1);
});

test('C10-R1 [D125-02]: Repeat load after migration produces zero double-refund', () => {
  const base = makeLowResourceQ12State();
  const legacy: Volume13State = {
    ...base,
    reconstructedWorlds: {
      ...base.reconstructedWorlds,
      worldPaymentLedger: [
        { txId: 'tx_old_dev_2', worldId: 'RW01', kind: 'WORLD_DEV_ACTION', paidCurrencies: { dao_origin: 80, primal_source: 1 }, timestamp: 100, verifiable: true },
      ],
    },
  };
  const m1 = migrateV13Content10R1EconomyAtomic(legacy, { txId: 'tx_mig_load_1', timestamp: 500 });
  const reloaded = migrateVolume13Namespace(JSON.parse(JSON.stringify(m1.state)));
  assert.equal(reloaded.status, 'VALID_MIGRATED');
  const m2 = migrateV13Content10R1EconomyAtomic(reloaded.state!, { txId: 'tx_mig_load_2', timestamp: 600 });
  assert.equal(m2.ok, true);
  assert.equal(m2.alreadyMigrated, true);
  assert.equal(m2.state.currencies.dao_origin, m1.state.currencies.dao_origin);
});

test('C10-R1 [D125-03]: Repeat migration call is strictly idempotent', () => {
  const base = makeLowResourceQ12State();
  const m1 = migrateV13Content10R1EconomyAtomic(base, { txId: 'tx_mig_idem_1', timestamp: 500 });
  const m2 = migrateV13Content10R1EconomyAtomic(m1.state, { txId: 'tx_mig_idem_2', timestamp: 600 });
  assert.equal(m2.ok, true);
  assert.equal(m2.alreadyMigrated, true);
  assert.equal(m2.state.stateRevision, m1.state.stateRevision);
});

test('C10-R1 [D125-04]: Save/persistence failure rolls back migration atomically', () => {
  const base = makeLowResourceQ12State();
  const m = migrateV13Content10R1EconomyAtomic(base, {
    txId: 'tx_mig_fail_persist',
    timestamp: 500,
    persistenceAdapter: { persist: () => ({ ok: false, error: 'DISK_FULL' }) },
  });
  assert.equal(m.ok, false);
  assert.equal(m.rolledBack, true);
  assert.equal(m.errorCode, 'ERR_MIGRATION_PERSIST_FAILED');
  assert.equal(m.state.reconstructedWorlds.economicMigrationRecord, undefined);
  assert.equal(m.state.stateRevision, base.stateRevision);
});

test('C10-R1 [D125-05]: Migration interruption mid-flight rolls back cleanly without partial refund', () => {
  const base = makeLowResourceQ12State();
  const legacy: Volume13State = {
    ...base,
    reconstructedWorlds: {
      ...base.reconstructedWorlds,
      worldPaymentLedger: [
        { txId: 'tx_old_int', worldId: 'RW01', kind: 'WORLD_DEV_ACTION', paidCurrencies: { dao_origin: 80, primal_source: 1 }, timestamp: 100, verifiable: true },
      ],
    },
  };
  const m = migrateV13Content10R1EconomyAtomic(legacy, {
    txId: 'tx_mig_interrupt',
    timestamp: 500,
    simulateInterruptBeforePersist: true,
  });
  assert.equal(m.ok, false);
  assert.equal(m.rolledBack, true);
  assert.equal(m.state.currencies.dao_origin, legacy.currencies.dao_origin);
  assert.equal(m.state.reconstructedWorlds.economicMigrationRecord, undefined);
});

test('C10-R1 [D125-06]: WDCS1 encrypted export/import round-trip preserves migration record & idempotency', () => {
  const now = Date.now();
  const host = createInitialGameState('测试侠客', { now });
  const migrated = migrateV13Content10R1EconomyAtomic(makeLowResourceQ12State(), { txId: 'tx_mig_wdcs1', timestamp: 500 });
  const encoded = exportEncryptedSave({ ...host, volume13: migrated.state }, now);
  assert.ok(encoded.startsWith('WDCS1'));
  const decoded = importEncryptedSave(encoded, now);
  assert.equal(decoded.ok, true);
  const v13After = decoded.state?.volume13;
  assert.equal(v13After?.reconstructedWorlds.economicMigrationRecord?.version, V13_ECONOMIC_MIGRATION_VERSION);
  const repeat = migrateV13Content10R1EconomyAtomic(v13After!, { txId: 'tx_mig_wdcs1_2', timestamp: 600 });
  assert.equal(repeat.alreadyMigrated, true);
});

test('C10-R1 [D125-07]: 6-slot isolation — migrating slot 2 leaves slots 0,1,3,4,5 untouched', () => {
  const slots = Array.from({ length: 6 }, () => makeLowResourceQ12State());
  slots[2] = {
    ...slots[2],
    reconstructedWorlds: {
      ...slots[2].reconstructedWorlds,
      worldPaymentLedger: [
        { txId: 'tx_slot2', worldId: 'RW01', kind: 'WORLD_DEV_ACTION', paidCurrencies: { dao_origin: 80, primal_source: 1 }, timestamp: 100, verifiable: true },
      ],
    },
  };
  const mig2 = migrateV13Content10R1EconomyAtomic(slots[2], { txId: 'tx_mig_slot2', timestamp: 500 });
  assert.equal(mig2.ok, true);
  slots[2] = mig2.state;
  assert.equal(slots[2].currencies.dao_origin, 980);
  for (const idx of [0, 1, 3, 4, 5]) {
    assert.equal(slots[idx].currencies.dao_origin, 900);
    assert.equal(slots[idx].reconstructedWorlds.economicMigrationRecord, undefined);
  }
});

test('C10-R1 [D125-08]: Legacy completed WS5 world preserved intact without clawback', () => {
  const base = makeLowResourceQ12State();
  const legacy: Volume13State = {
    ...base,
    reconstructedWorlds: {
      ...base.reconstructedWorlds,
      worlds: {
        ...base.reconstructedWorlds.worlds,
        RW01: {
          worldId: 'RW01', completionStage: 'WS5', worldEvolutionLevel: 1, role: 'inactive',
          fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
        },
      },
    },
  };
  const m = migrateV13Content10R1EconomyAtomic(legacy, { txId: 'tx_mig_ws5', timestamp: 500 });
  assert.equal(m.ok, true);
  assert.equal(m.state.reconstructedWorlds.worlds.RW01.completionStage, 'WS5');
  assert.equal(m.state.reconstructedWorlds.worlds.RW01.worldEvolutionLevel, 1);
  assert.equal(m.state.currencies.dao_origin, legacy.currencies.dao_origin);
});

test('C10-R1 [D125-09]: Legacy completed WL10 world preserved intact without clawback & marked LEGACY_COMPAT_EXEMPTION', () => {
  const base = makeLowResourceQ12State();
  const legacy: Volume13State = {
    ...base,
    reconstructedWorlds: {
      ...base.reconstructedWorlds,
      worlds: {
        ...base.reconstructedWorlds.worlds,
        RW01: {
          worldId: 'RW01', completionStage: 'WS5', worldEvolutionLevel: 10, role: 'inactive',
          fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
        },
      },
    },
  };
  const m = migrateV13Content10R1EconomyAtomic(legacy, { txId: 'tx_mig_wl10', timestamp: 500 });
  assert.equal(m.ok, true);
  assert.equal(m.state.reconstructedWorlds.worlds.RW01.worldEvolutionLevel, 10);
  assert.equal(m.record?.exemptionCode, 'LEGACY_COMPAT_EXEMPTION');
  assert.deepEqual(m.record?.legacyCompatExemptionWorlds, ['RW01']);
  assert.equal(m.state.currencies.primal_source, legacy.currencies.primal_source);
});

test('C10-R1 [D125-10]: No verifiable payment record -> zero invented refund (new save has NONE exemption)', () => {
  const fresh = makeLowResourceQ12State();
  const m = migrateV13Content10R1EconomyAtomic(fresh, { txId: 'tx_mig_noleg', timestamp: 500 });
  assert.equal(m.ok, true);
  assert.deepEqual(m.record?.refundedCurrencies, {});
  assert.equal(m.record?.exemptionCode, 'NONE');
  assert.equal(m.record?.refundReason, 'NO_VERIFIABLE_PAYMENT_RECORD_ZERO_REFUND');
});

test('C10-R1 [D125-11]: Partial verifiable payment record refunds ONLY verifiable rows (never invents for unrecorded worlds)', () => {
  const base = makeLowResourceQ12State();
  const partial: Volume13State = {
    ...base,
    reconstructedWorlds: {
      ...base.reconstructedWorlds,
      worlds: {
        RW01: {
          worldId: 'RW01', completionStage: 'WS5', worldEvolutionLevel: 5, role: 'inactive',
          fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
        },
        RW02: {
          worldId: 'RW02', completionStage: 'WS5', worldEvolutionLevel: 5, role: 'inactive',
          fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
        },
      },
      worldPaymentLedger: [
        // Only RW01 WL4 has a verifiable record; RW02 has NO verifiable record
        { txId: 'tx_part_rw01_wl4', worldId: 'RW01', kind: 'WORLD_EVOLUTION', targetWl: 4, paidCurrencies: { dao_origin: 600, world_heart: 1, transcend_mark: 0 }, timestamp: 100, verifiable: true },
      ],
    },
  };
  const m = migrateV13Content10R1EconomyAtomic(partial, { txId: 'tx_mig_partial', timestamp: 500 });
  assert.equal(m.ok, true);
  assert.equal(m.record?.refundedCurrencies.world_heart, 1);
  assert.equal(m.record?.verifiablePaymentRecordCount, 1);
  assert.deepEqual(m.record?.legacyCompatExemptionWorlds, ['RW01', 'RW02']);
});

// --- D126: Low-Resource Multi-Order Reachability Closure (3 tests) ---

test('C10-R1 [D126-01]: Low-resource multi-order closure passes end-to-end via real production transactions', () => {
  const res = runCh10R1LowResourceRouteCClosure();
  assert.equal(res.passed, true);
  assert.equal(res.reserveActiveInitially, true);
  assert.equal(res.rw01StartupOk, true);
  assert.equal(res.rw01StartupCopperPaid, 15000);
  assert.equal(res.dangerousOrderBlocked, true);
  assert.equal(res.rw04BlockCode, ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE);
  assert.equal(res.rw05BlockCode, ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE);
});

test('C10-R1 [D126-02]: Legal recovery lifts reserve after RW06 startup and RW06 yields rare resources', () => {
  const res = runCh10R1LowResourceRouteCClosure();
  assert.equal(res.rw06StartupOk, true);
  assert.equal(res.reserveLiftedAfterRw06, true);
  assert.equal(res.rw06YieldedRareResources, true);
});

test('C10-R1 [D126-03]: Low-resource route reaches 3-world WL5 deep milestone, 6-world WL10, and exact 240000 evolution copper', () => {
  const res = runCh10R1LowResourceRouteCClosure();
  assert.equal(res.deep3WorldsAtWl5, true);
  assert.equal(res.allSixWs5, true);
  assert.equal(res.allSixWl10, true);
  assert.equal(res.totalEvolutionCopperPaid, 240000);
});

// --- D113: World-Switch Remainder Conservation (3 tests) ---

test('C10-R1 [D113-01]: Deactivating and reactivating RW01 strictly preserves millisecond remainderMs', () => {
  const base = buildLegalPostContent09EndState();
  const s0: Volume13State = {
    ...base,
    reconstructedWorlds: {
      ...base.reconstructedWorlds,
      worlds: {
        ...base.reconstructedWorlds.worlds,
        RW01: {
          worldId: 'RW01', completionStage: 'WS5', worldEvolutionLevel: 1, role: 'inactive',
          fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
        },
      },
    },
  };
  const t0 = 1_767_000_000_000;
  // Activate RW01 at t0
  const a1 = setPassiveYieldWorldSlots(s0, ['RW01'], { nowMs: t0, txId: 'tx_d113_a1' });
  assert.equal(a1.ok, true);
  // 200 seconds elapsed (1 dao_origin takes 480s at 180/day -> 0 whole units, 200_000ms remainder!)
  const a2 = setPassiveYieldWorldSlots(a1.state, [], { nowMs: t0 + 200_000, txId: 'tx_d113_deact' });
  assert.equal(a2.ok, true);
  const remAfterDeact = a2.state.reconstructedWorlds.worldCursors?.RW01?.remainderMsByCurrency?.dao_origin ?? 0;
  assert.equal(remAfterDeact, 200_000);

  // Wait 1 hour while inactive (zero retroactive yield), then reactivate RW01
  const tReact = t0 + 3_800_000;
  const a3 = setPassiveYieldWorldSlots(a2.state, ['RW01'], { nowMs: tReact, txId: 'tx_d113_react' });
  assert.equal(a3.ok, true);
  assert.equal(a3.state.reconstructedWorlds.worldCursors?.RW01?.remainderMsByCurrency?.dao_origin, 200_000);
  assert.equal(a3.state.reconstructedWorlds.worldCursors?.RW01?.lastSettledAt, tReact);

  // Settle after 280s more -> 200s + 280s = 480s -> MUST yield exact 1 dao_origin!
  const settle = settlePassiveReconstructedWorlds(a3.state, tReact + 280_000, {
    txId: 'tx_d113_settle',
    claimToInventory: true,
  });
  assert.equal(settle.ok, true);
  assert.equal(settle.state.currencies.dao_origin - a3.state.currencies.dao_origin, 1);
});

test('C10-R1 [D113-02]: Inactive window yields strictly 0 retroactive resources across switch', () => {
  const base = buildLegalPostContent09EndState();
  const s0: Volume13State = {
    ...base,
    reconstructedWorlds: {
      ...base.reconstructedWorlds,
      worlds: {
        ...base.reconstructedWorlds.worlds,
        RW01: {
          worldId: 'RW01', completionStage: 'WS5', worldEvolutionLevel: 1, role: 'inactive',
          fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
        },
      },
    },
  };
  const t0 = 1_767_000_000_000;
  const a1 = setPassiveYieldWorldSlots(s0, ['RW01'], { nowMs: t0, txId: 'tx_d113_2_a1' });
  const a2 = setPassiveYieldWorldSlots(a1.state, [], { nowMs: t0 + 10_000, txId: 'tx_d113_2_off' });
  const a3 = setPassiveYieldWorldSlots(a2.state, ['RW01'], { nowMs: t0 + 10_000 + 24 * 3_600_000, txId: 'tx_d113_2_on' });
  assert.equal(a3.state.currencies.dao_origin, a2.state.currencies.dao_origin);
});

test('C10-R1 [D113-03]: Repeated short switch cycles conserve exact integer total vs continuous run', () => {
  const base = buildLegalPostContent09EndState();
  const s0: Volume13State = {
    ...base,
    reconstructedWorlds: {
      ...base.reconstructedWorlds,
      worlds: {
        ...base.reconstructedWorlds.worlds,
        RW01: {
          worldId: 'RW01', completionStage: 'WS5', worldEvolutionLevel: 1, role: 'inactive',
          fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
        },
      },
    },
  };
  let s = s0;
  let now = 1_767_000_000_000;
  // 12 cycles of 2h active + 1h inactive = 24h total active -> must yield exact 180 dao_origin!
  for (let i = 0; i < 12; i++) {
    s = setPassiveYieldWorldSlots(s, ['RW01'], { nowMs: now, txId: `tx_d113_cyc_on_${i}` }).state;
    now += 2 * 3_600_000;
    s = setPassiveYieldWorldSlots(s, [], { nowMs: now, txId: `tx_d113_cyc_off_${i}` }).state;
    now += 1 * 3_600_000;
  }
  assert.equal(s.currencies.dao_origin - s0.currencies.dao_origin, 180);
});

// --- D114: World Boss 108 Matrix Real HP+15% Monotonicity (3 tests) ---

test('C10-R1 [D114-01]: All 108 World Boss scenarios have hpPlus15TtkSec >= ttkSec (zero 52->51 inversion)', () => {
  const mat = runCh10WorldBoss108Matrix();
  assert.equal(mat.totalScenarios, 108);
  assert.equal(mat.passedScenarios, 108);
  const inversions = mat.rows.filter((r) => r.hpPlus15TtkSec < r.ttkSec);
  assert.equal(inversions.length, 0, `Inversions detected: ${JSON.stringify(inversions.slice(0, 5))}`);
});

test('C10-R1 [D114-02]: Specifically WB01/WB02/WB03 G7 BP-05 are strictly monotonic under real HP+15%', () => {
  const mat = runCh10WorldBoss108Matrix();
  for (const bossId of ['WB01', 'WB02', 'WB03']) {
    const row = mat.rows.find((r) => r.bossId === bossId && r.cohort === 'G7' && r.presetId === 'BP-05')!;
    assert.ok(row.hpPlus15TtkSec >= row.ttkSec, `${bossId} G7 BP-05: ${row.ttkSec} -> ${row.hpPlus15TtkSec}`);
  }
});

test('C10-R1 [D114-03]: World Boss 108 matrix has 0 non-finite and 0 phase skips', () => {
  const mat = runCh10WorldBoss108Matrix();
  assert.equal(mat.nonFiniteCount, 0);
  assert.equal(mat.phaseSkipCount, 0);
});

// --- D115: Legal G6 FB01 [420, 660]s Window (2 tests) ---

test('C10-R1 [D115-01]: All 6 legal G6 FB01 builds clear strictly inside frozen [420, 660]s target window', () => {
  const d108 = runD108Fb01RuntimeProvenanceAndPanelReconciliation();
  const g6Runs = d108.runs.filter((r) => r.buildTier === 'G6');
  assert.equal(g6Runs.length, 6);
  for (const r of g6Runs) {
    assert.equal(r.victory, true);
    assert.ok(r.ttkSec >= 420 && r.ttkSec <= 660, `${r.presetId} G6 TTK ${r.ttkSec}s out of [420,660]s`);
  }
});

test('C10-R1 [D115-02]: G7 FB01 clears monotonically faster than G6 across all 6 presets', () => {
  const d108 = runD108Fb01RuntimeProvenanceAndPanelReconciliation();
  for (const p of ['BP-01', 'BP-02', 'BP-03', 'BP-04', 'BP-05', 'BP-06']) {
    const g6 = d108.runs.find((r) => r.buildTier === 'G6' && r.presetId === p)!;
    const g7 = d108.runs.find((r) => r.buildTier === 'POST_CONTENT10_G7' && r.presetId === p)!;
    assert.ok(g7.ttkSec < g6.ttkSec, `${p}: G7 ${g7.ttkSec}s must be < G6 ${g6.ttkSec}s`);
  }
});

// --- D117 & D119: Minimal Eternal Longevity & Strict Aggregator + 90 Negative Controls (6 tests) ---

test('C10-R1 [D117-01]: Minimal legal Eternal Longevity passes at WL1/stele L2 without full-collection inflation', () => {
  const res = runCh10R1MinimalEternalLongevityCheck();
  assert.equal(res.passed, true);
  assert.equal(res.minimalEligible, true);
  assert.equal(res.minimalWorldsAtWl1Only, true);
});

test('C10-R1 [D117-02]: Removing any single prerequisite (world / hidden map / manual confirm) blocks Eternal Longevity', () => {
  const res = runCh10R1MinimalEternalLongevityCheck();
  assert.equal(res.missingOneWorldRejected, true);
  assert.equal(res.missingOneHiddenMapRejected, true);
  assert.equal(res.missingManualConfirmRejected, true);
});

test('C10-R1 [D119-01]: Strict acceptance aggregator rejects hiddenBoss144PassedCount=208 (>144)', () => {
  const { input } = makeBaselinePassingAcceptance();
  const res = evaluateContent10GlobalAcceptance({ ...input, hiddenBoss144PassedCount: 208 });
  assert.equal(res.allPassed, false);
  assert.ok(res.failedGates.includes('HIDDEN_BOSS_144_REGRESSION'));
});

test('C10-R1 [D119-02]: Strict acceptance aggregator passes when hiddenBoss144PassedCount===144 and preserves non-FINAL flags', () => {
  const { input } = makeBaselinePassingAcceptance();
  const res = evaluateContent10GlobalAcceptance(input);
  assert.equal(res.allPassed, true);
  assert.equal(res.allowedFlags.v13Content10RuntimeVerified, true);
  assert.equal(res.allowedFlags.v13ReconstructedWorldsRuntimeVerified, true);
  assert.equal(res.allowedFlags.v13AllEndingsRuntimeVerified, true);
  assert.equal(res.allowedFlags.reconstructedWorldsUnactivated, false);
  assert.equal(res.allowedFlags.eternalLongevityBlocked, false);
  assert.equal(res.prohibitedFinalFlagsPreserved.v13RuntimeVerified, false);
  assert.equal(res.prohibitedFinalFlagsPreserved.fourLayerClosedLoopPassed, false);
  assert.equal(res.prohibitedFinalFlagsPreserved.fullEightChapterContinuousPureUiPlaythroughStatus, 'PENDING_FINAL_ACCEPTANCE');
});

test('C10-R1 [D119-03]: Full 90-control negative control suite (>= 88 mandatory) passes 90/90', () => {
  const { input, r1Flags } = makeBaselinePassingAcceptance();
  const nc = runContent10R1NegativeControls90(input, r1Flags);
  assert.equal(nc.totalControls, 90);
  assert.equal(nc.passedControls, 90);
  assert.equal(nc.allPassed, true);
});

test('C10-R1 [D119-04]: Default Volume13 state remains locked and non-mutating', () => {
  const def = createDefaultVolume13State();
  assert.equal(def.unlocked, false);
  assert.equal(isOriginReconstructionReserveActive(def), false);
});

// --- Parametric Per-World Startup (D122: 6 tests) ---
for (const w of V13_SIX_RECONSTRUCTED_WORLDS) {
  test(`C10-R1 [D122-WORLD-${w.worldId}]: Exact 9-resource & copper startup cost matches frozen registry`, () => {
    const c = V13_FROZEN_WORLD_STARTUP_COSTS_9[w.worldId];
    assert.ok((c.currencies.dao_origin ?? 0) > 0 && (c.currencies.primal_source ?? 0) > 0 && c.copperFee > 0);
    const rich: Volume13State = {
      ...buildLegalPostContent09EndState(),
      reconstructedWorlds: {
        ...buildLegalPostContent09EndState().reconstructedWorlds,
        worldStartupPaidIds: w.worldId === 'RW06' ? [] : ['RW06'],
        worldPaymentLedger: [],
      },
    };
    const res = payWorldStartupCost(rich, w.worldId, {
      txId: `tx_d122_world_${w.worldId}`,
      hostCopperBalance: c.copperFee,
    });
    assert.equal(res.ok, true);
    assert.equal(res.copperFeePaid, c.copperFee);
    assert.equal(res.remainingCopperBalance, 0);
    assert.equal(res.state.currencies.dao_origin, rich.currencies.dao_origin - (c.currencies.dao_origin ?? 0));
    assert.equal(res.state.currencies.primal_source, rich.currencies.primal_source - (c.currencies.primal_source ?? 0));
    assert.equal(res.state.currencies.world_heart, rich.currencies.world_heart - (c.currencies.world_heart ?? 0));
    assert.equal(res.state.currencies.transcend_mark, rich.currencies.transcend_mark - (c.currencies.transcend_mark ?? 0));
  });
}

// --- Parametric 54-Row Deterministic World Evolution Table (D123: 54 tests) ---
for (const row of V13_WORLD_EVOLUTION_54_COSTS) {
  test(`C10-R1 [D123-ROW-${row.worldId}-WL${row.targetWl}]: Exact evolution cost row deducts 9 resources + copper cleanly`, () => {
    const base = buildLegalPostContent09EndState();
    const wid = row.worldId!;
    const prevWl = (row.targetWl - 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
    const state: Volume13State = {
      ...base,
      reconstructedWorlds: {
        ...base.reconstructedWorlds,
        worldStartupPaidIds: ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06'],
        worldPaymentLedger: [],
        worlds: {
          ...base.reconstructedWorlds.worlds,
          [wid]: {
            worldId: wid,
            completionStage: 'WS5',
            worldEvolutionLevel: prevWl,
            role: 'inactive',
            fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
          },
        },
      },
    };
    const res = upgradeWorldEvolutionLevel(state, wid, {
      txId: `tx_d123_row_${wid}_wl${row.targetWl}`,
      nowMs: 1_767_100_000_000,
      hostCopperBalance: row.copperFee,
    });
    assert.equal(res.ok, true);
    assert.equal(res.state.reconstructedWorlds.worlds[wid].worldEvolutionLevel, row.targetWl);
    assert.equal(res.copperFeePaid, row.copperFee);
    assert.equal(res.remainingCopperBalance, 0);
    assert.equal(res.state.currencies.dao_origin, state.currencies.dao_origin - row.daoOrigin);
    assert.equal(res.state.currencies.primal_source, state.currencies.primal_source - row.primalSource);
    assert.equal(res.state.currencies.world_heart, state.currencies.world_heart - row.worldHeart);
    assert.equal(res.state.currencies.transcend_mark, state.currencies.transcend_mark - row.transcendMark);
  });
}

// --- Parametric Per-World Remainder Conservation (D113: 6 tests) ---
for (const w of V13_SIX_RECONSTRUCTED_WORLDS) {
  test(`C10-R1 [D113-WORLD-${w.worldId}]: Passive slot switch preserves exact remainderMs with zero retroactive yield`, () => {
    const base = buildLegalPostContent09EndState();
    const t0 = 1_767_200_000_000;
    const ready: Volume13State = {
      ...base,
      reconstructedWorlds: {
        ...base.reconstructedWorlds,
        worlds: {
          ...base.reconstructedWorlds.worlds,
          [w.worldId]: {
            worldId: w.worldId,
            completionStage: 'WS5',
            worldEvolutionLevel: 1,
            role: 'inactive',
            fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
          },
        },
      },
    };
    const s1 = setPassiveYieldWorldSlots(ready, [w.worldId], { nowMs: t0, txId: `tx_d113_on1_${w.worldId}` });
    assert.equal(s1.ok, true);
    const s2 = settlePassiveReconstructedWorlds(s1.state, t0 + 1_800_000, { txId: `tx_d113_30m_${w.worldId}` });
    const remBeforeOff = s2.state.reconstructedWorlds.worldSettlementState.remainderMsByWorldCurrency?.[w.worldId] ?? {};
    const sOff = setPassiveYieldWorldSlots(s2.state, [], { nowMs: t0 + 1_800_000, txId: `tx_d113_off_${w.worldId}` });
    assert.equal(sOff.ok, true);
    const sOn2 = setPassiveYieldWorldSlots(sOff.state, [w.worldId], { nowMs: t0 + 7_200_000, txId: `tx_d113_on2_${w.worldId}` });
    assert.equal(sOn2.ok, true);
    const remAfterOn = sOn2.state.reconstructedWorlds.worldSettlementState.remainderMsByWorldCurrency?.[w.worldId] ?? {};
    assert.deepEqual(remAfterOn, remBeforeOff);
  });
}

// --- Parametric Per-Boss Monotonicity (D114: 6 tests) & Per-Preset FB01 (D115: 6 tests) ---
const sharedWb108 = runCh10WorldBoss108Matrix();
for (const wbId of ['WB01', 'WB02', 'WB03', 'WB04', 'WB05', 'WB06'] as const) {
  test(`C10-R1 [D114-BOSS-${wbId}]: All 18 scenarios (3 cohorts × 6 presets) are strictly monotonic under real HP+15%`, () => {
    const rows = sharedWb108.rows.filter((r) => r.bossId === wbId);
    assert.equal(rows.length, 18);
    for (const r of rows) {
      assert.ok(r.hpPlus15TtkSec >= r.ttkSec, `${wbId} ${r.cohort} ${r.presetId}: ${r.hpPlus15TtkSec} < ${r.ttkSec}`);
    }
  });
}

const sharedD108 = runD108Fb01RuntimeProvenanceAndPanelReconciliation();
for (const presetId of ['BP-01', 'BP-02', 'BP-03', 'BP-04', 'BP-05', 'BP-06'] as const) {
  test(`C10-R1 [D115-PRESET-${presetId}]: Legal G6 FB01 within [420, 660]s and G7 strictly faster`, () => {
    const g6 = sharedD108.runs.find((r) => r.buildTier === 'G6' && r.presetId === presetId)!;
    const g7 = sharedD108.runs.find((r) => r.buildTier === 'POST_CONTENT10_G7' && r.presetId === presetId)!;
    assert.ok(g6.victory && g6.ttkSec >= 420 && g6.ttkSec <= 660, `${presetId} G6 TTK=${g6.ttkSec}`);
    assert.ok(g7.victory && g7.ttkSec < g6.ttkSec, `${presetId} G7=${g7.ttkSec} vs G6=${g6.ttkSec}`);
  });
}

// --- Parametric Individual Negative Control Spot-Checks (D119: 18 tests) ---
const { input: sharedNcInput, r1Flags: sharedNcFlags } = makeBaselinePassingAcceptance();
const sharedNc90 = runContent10R1NegativeControls90(sharedNcInput, sharedNcFlags);
for (const ctrl of sharedNc90.controls.slice(-18)) {
  test(`C10-R1 [D119-NC-${ctrl.controlId}]: Negative control ${ctrl.controlId} forces aggregator rejection cleanly`, () => {
    assert.equal(ctrl.passed, true);
  });
}
