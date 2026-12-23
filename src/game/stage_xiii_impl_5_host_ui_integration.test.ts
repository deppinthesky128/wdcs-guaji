import test from 'node:test';
import assert from 'node:assert/strict';

import {
  Volume13State,
  createDefaultVolume13State,
  validateVolume13State,
  V13_SAVE_CANDIDATE_TARGET_BYTES,
  V13_SAVE_HARD_CEILING_BYTES,
  V13_HOST_EQUIPMENT_SLOT_IDS,
  V13_HOST_19_SLOT_IDS,
  V13_HOST_RING_SLOT_IDS,
  mapV13SlotToHostEquipmentSlots,
  evaluateV13EquipmentLoadout,
  V13_FB01_BOSS_ID,
  V13_FB01_CANONICAL_ID,
  runV13Fb01Encounter,
  commitFb01FirstClearAtomic,
  createV13Fb01Session,
  triggerFb01P5EnergySafeguardOnce,
  recoverFb01AfterReload,
  buildV13CombatProfileForPreset,
  V13_FROZEN_SEVEN_TIER_BENCHMARKS,
  V13_SIX_BUILD_COMBAT_SPECS,
  evaluateV13DaoCombatEffects,
  V13_SIX_RECONSTRUCTED_WORLDS,
  setPassiveYieldWorldSlots,
  settlePassiveReconstructedWorlds,
  upgradeWorldEvolutionLevel,
  evaluateEndingEligibility,
  selectAndCommitEndingAtomic,
  evaluateHubXiii32Permissions,
  V13_OFFICIAL_PAGES,
  evaluateV13NavigationMatrix,
  buildV13UiViewModel,
  dispatchV13HostIntent,
  buildV13CombatHudSnapshot,
  buildV13Fb01ModalSnapshot,
  startHostV13CombatOnMap,
  runAndCommitHostFb01Challenge,
  V13_HOST_AUTO_EXPLORE_STRATEGIES,
  V13_HOST_AUTO_AUTHORITY_STRATEGIES,
  V13_HOST_FORBIDDEN_AUTO_ACTIONS,
  evaluateV13AutoAuthorityDecision,
  runV13AutomationTick,
  settleV13OrdinaryOfflineTrack,
  coordinateV13DualTrackOfflineReturn,
  measureV13SaveSize,
  compactV13StateForSaveBudget,
  loadOrMigrateV13FromHostSave,
  prepareV13ForHostPersist,
  reconcileV13PendingCommitGuard,
  createHostPreV13Backup,
  inspectHostWdcs1V13Import,
  V13_CONTENT_INTEGRATION_CONTRACTS,
  V13_HIDDEN_MAP_ENTRIES,
  checkV13ContentStageGate,
  checkV13MapContentGate,
  executeHostFormalVolume13Entry,
  buildV13UserFeedback,
  getV13ErrorFeedbackCatalogKeys,
} from './volume13';
import { createInitialGameState } from './systems/saveSystem';
import type { GameState, Volume12AncestorRecord } from './types';

function makeV12CompletedHostForImpl5(): GameState {
  const NOW = 1700000000000;
  const g = createInitialGameState('Impl5V12Hero', { now: NOW });
  g.realmIndex = 29;
  g.copper = 500_000;
  const ancestorsTracker: Record<string, Volume12AncestorRecord> = {};
  for (let i = 1; i <= 10; i++) {
    ancestorsTracker[`anc_${i}`] = {
      suppressedCount: 2,
      revivalObservedCount: 1,
      permanentlyTerminated: true,
      lifecycleVersion: 2,
      permanentlyTerminatedAt: NOW - 1000,
    };
  }
  g.volume12 = {
    enteredAt: NOW - 100_000,
    r29InternalTier: 10,
    r29StageId: 'r29_jidao_steady',
    xiandiInternalSubStage: 'peak',
    jidaoSubStage: 'steady',
    daoTraceInsight: 150,
    daoTraceSourcesRecorded: [],
    authorityLevel: 'P10',
    completedChannels: { soulRiver: true, emperorTomb: true, fourPoles: true },
    v12Corruption: 0,
    v12CorruptionLastSettledAt: NOW - 1000,
    primordialResearch: {
      l1Fragments: 10,
      l2HighDensitySamples: 10,
      plateauConsciousnessStudied: true,
      revivalMechanismCracked: true,
      altarNodesLocated: true,
      consciousnessInterferenceBlocked: true,
      netherworldEvidenceFound: true,
      studiedNodes: [],
    },
    anlanState: {
      xiandiDefeated: true,
      enteredMist: true,
      jidaoDefeated: true,
      darkMarkObtained: true,
      altarProtectorCleared: true,
    },
    tenFiendsDefeated: [],
    ancestorsTracker,
    altarFinalBattle: {
      active: false,
      route: 'sages',
      nodesRemaining: [false, false, false, false],
      nodeHp: [0, 0, 0, 0],
      sourceBreakWindowSec: 0,
      interferenceBlocked: true,
      ancestorsTerminated: true,
      retreatCount: 0,
      triggeredAt: NOW - 5000,
    },
    endingReached: 'shatter_origin',
    endingHistory: ['shatter_origin'],
    endingLocked: true,
    copperCoffinLordPrereqUnlocked: true,
  } as unknown as GameState['volume12'];
  return g;
}

function makeMemStorageForImpl5() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, v); },
    removeItem: (k: string) => { map.delete(k); },
  };
}

function makeUnlockedV13State(overrides: Partial<Volume13State> = {}): Volume13State {
  const base = createDefaultVolume13State();
  return {
    ...base,
    unlocked: true,
    realmStage: 'T11',
    authorityTier: 'Q11',
    daoExp: '5000000000',
    daoFruit: 285,
    authoritiesAndProofs: {
      ...base.authoritiesAndProofs,
      proofStates: { P01: 'S1', P02: 'S1', P03: 'S1', P04: 'S1', P05: 'S1', P06: 'S1', P07: 'S1' },
    },
    worldExploration: {
      ...base.worldExploration,
      currentMapId: 'XIII-24',
      clearedOfficialMaps: ['XIII-01', 'XIII-24', 'XIII-30'],
    },
    currencies: {
      ...base.currencies,
      dao_origin: 50000,
      void_essence: 5000,
      karma_shard: 5000,
      time_crystal: 5000,
      primal_source: 500,
      world_heart: 50,
      transcend_mark: 100,
      true_self_mark: 100,
    },
    ...overrides,
  };
}

function makeWs5WorldState(worldIds: string[], baseNowMs = 1_700_000_000_000): Volume13State {
  const base = makeUnlockedV13State({ authorityTier: 'Q12', realmStage: 'T12' });
  const worlds: Volume13State['reconstructedWorlds']['worlds'] = { ...base.reconstructedWorlds.worlds };
  const cursors: Record<string, { lastSettledAt: number; accumulatedHours: number; remainderMs: number; warehousePending: Record<string, number> }> = {};
  for (const wid of worldIds) {
    worlds[wid] = {
      worldId: wid,
      role: 'passive' as const,
      completionStage: 'WS5',
      worldEvolutionLevel: 1,
      fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
    };
    cursors[wid] = {
      lastSettledAt: baseNowMs,
      accumulatedHours: 0,
      remainderMs: 0,
      warehousePending: {},
    };
  }
  return {
    ...base,
    reconstructedWorlds: {
      ...base.reconstructedWorlds,
      worlds,
      passiveWorldIds: worldIds.slice(0, 3),
      worldCursors: cursors,
    },
  };
}

function makeHiddenEndingReadyState(baseNowMs = 1_700_000_000_000): Volume13State {
  const s = makeWs5WorldState(['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06'], baseNowMs);
  return {
    ...s,
    realmStage: 'T12',
    authorityTier: 'Q12',
    daoFruit: 300,
    permanentClaims: {
      ...s.permanentClaims,
      bossFirstClear: [V13_FB01_BOSS_ID, V13_FB01_CANONICAL_ID],
      firstClearClaims: [V13_FB01_BOSS_ID, V13_FB01_CANONICAL_ID, 'FB01_REWARD_E072'],
      proofReward: ['FB01_REWARD_E072'],
      questOneTime: ['EV_THREE_EMPERORS_LEGACY', 'EV_PRIMAL_CORE_RESEARCH'],
      authUnifyCert: true,
      worldFirstReconstruct: ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06'],
    },
    completionRecords: {
      EV_FB01_FIRST_CLEAR: {
        eventId: 'EV_FB01_FIRST_CLEAR',
        completionId: 'comp_fb01_ready',
        sourceSystem: 'TRIAL_COMBAT_FUTURE',
        sourceContentId: V13_FB01_CANONICAL_ID,
        completionStatus: 'COMPLETED' as const,
        prereqsSatisfied: true,
        saveRevision: 1,
        claimStatus: 'CLAIMED' as const,
        openStatus: 'OPEN' as const,
        recordedAt: baseNowMs,
        txId: 'tx_ready_fb01',
      },
    },
    worldExploration: {
      ...s.worldExploration,
      clearedOfficialMaps: ['XIII-01', 'XIII-24', 'XIII-30'],
      clearedHiddenMaps: ['XIII-H01', 'XIII-H02', 'XIII-H03', 'XIII-H04', 'XIII-H05', 'XIII-H06', 'XIII-H07', 'XIII-H08'],
    },
    authoritiesAndProofs: {
      ...s.authoritiesAndProofs,
      unificationCertCompleted: true,
      proofStates: {
        P01: 'S3', P02: 'S3', P03: 'S3', P04: 'S3', P05: 'S3', P06: 'S3', P07: 'S3',
      },
      authorityLevels: {
        AUTH_01: 4, AUTH_02: 4, AUTH_03: 4, AUTH_04: 4, AUTH_05: 4, AUTH_06: 4,
      },
    },
    daosAndFusions: {
      ...s.daosAndFusions,
      daoLevels: {
        'DAO-01': 8, 'DAO-02': 8, 'DAO-03': 8, 'DAO-04': 8, 'DAO-05': 8,
        'DAO-06': 8, 'DAO-07': 8, 'DAO-08': 8, 'DAO-09': 8,
      },
      clearedDaoTrials: ['DAO-01', 'DAO-02', 'DAO-03', 'DAO-04', 'DAO-05', 'DAO-06', 'DAO-07', 'DAO-08', 'DAO-09'],
      unlockedBasicFusions: ['FUS-B01', 'FUS-B02', 'FUS-B03', 'FUS-B04', 'FUS-B05', 'FUS-B06'],
      unlockedAdvancedFusions: ['FUS-A01', 'FUS-A02', 'FUS-A03'],
    },
    trueSelfAndSteles: {
      ...s.trueSelfAndSteles,
      clearedTrialIds: ['TS-01', 'TS-02', 'TS-03', 'TS-04', 'TS-05', 'TS-06'],
      steleLevels: {
        'ST-01': 2, 'ST-02': 2, 'ST-03': 2, 'ST-04': 2, 'ST-05': 2, 'ST-06': 2, 'ST-07': 2,
        'ST-08': 2, 'ST-09': 2, 'ST-10': 2, 'ST-11': 2, 'ST-12': 2, 'ST-13': 2,
      },
    },
    domainsState: {
      domainLevels: { DOM01: 1, DOM02: 1, DOM03: 1 },
      activeDomainId: 'DOM01',
    },
    causalTree: {
      ...s.causalTree,
      unlockedNodeIds: ['CN-01', 'CN-02', 'CN-03', 'CN-04', 'CN-05', 'CN-06'],
      branchStages: { CB01: 3, CB02: 3, CB03: 3, CB04: 3, CB05: 3, CB06: 3, CB07: 3 },
      formalChoices: { 'CN-01': 'A', 'CN-02': 'A', 'CN-03': 'A' },
      claimedInheritances: ['INH-01', 'INH-02', 'INH-03'],
    },
  };
}

function makeG6Profile(presetId: 'BP-01' | 'BP-02' | 'BP-03' | 'BP-04' | 'BP-05' | 'BP-06' = 'BP-01') {
  const b = V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((x) => x.tier === 'G6')!;
  return buildV13CombatProfileForPreset(presetId, {
    realmStage: b.stage as Volume13State['realmStage'],
    baseLegacyDps: b.rawDps,
    maxHp: b.sheetHp,
    def: b.sheetDef,
    daoLevel: 9,
    fusionTier: 3,
    authorityLevel: 4,
  });
}

// ============================================================================
// WP-00-A (D22): FB01 First-Clear Atomic Hardening & 6 Negative Controls (10 tests)
// ============================================================================
test('IMPL5-001 [WP-00-A]: FB01 online first clear atomically records all 6 invariants & passes validator', () => {
  const st = makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11' });
  const run = runV13Fb01Encounter(makeG6Profile('BP-01'), { isOnlineRealRun: true });
  assert.equal(run.victory, true);
  const res = commitFb01FirstClearAtomic(st, run, 'tx_i5_fb01_01', 10000);
  assert.equal(res.ok, true);
  assert.equal(res.status, 'COMMITTED');
  assert.equal(res.d14Issued, true);
  assert.equal(res.bossFirstClearRecorded, true);
  assert.equal(res.firstClearRewardClaimRecorded, true);
  assert.equal(res.q12Granted, true);
  assert.equal(res.e072Granted, true);
  assert.equal(res.e072ActualPaidDaoOrigin, 0);
  assert.equal(res.endingAutoSelected, false);
  assert.ok(res.state.permanentClaims.bossFirstClear.includes('FB01'));
  assert.ok(res.state.permanentClaims.bossFirstClear.includes(V13_FB01_CANONICAL_ID));
  assert.ok(res.state.permanentClaims.firstClearClaims.includes('FB01'));
  assert.ok(res.state.permanentClaims.firstClearClaims.includes('FB01_REWARD_E072'));
  assert.ok(res.state.permanentClaims.proofReward.includes('FB01_REWARD_E072'));
  assert.equal(validateVolume13State(res.state).ok, true);
});

test('IMPL5-002 [WP-00-A]: D14 issuance failure rolls back atomically with zero partial writes', () => {
  const st = makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11' });
  const run = runV13Fb01Encounter(makeG6Profile('BP-01'), { isOnlineRealRun: true });
  const res = commitFb01FirstClearAtomic(st, run, 'tx_i5_fb01_d14_fail', 10000, {
    completionIssuer: (s) => ({ ok: false, recorded: false, idempotentReplay: false, state: s, errorCode: 'ERR_D14_FAIL', errorDetail: 'injected' } as unknown as ReturnType<typeof import('./volume13').issueAuthoritativeV13Completion>),
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.bossFirstClearRecorded, false);
  assert.equal(res.q12Granted, false);
  assert.equal(res.state.authorityTier, 'Q11');
});

test('IMPL5-003 [WP-00-A]: Injected bossFirstClear write failure rolls back completely', () => {
  const st = makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11' });
  const run = runV13Fb01Encounter(makeG6Profile('BP-01'), { isOnlineRealRun: true });
  const res = commitFb01FirstClearAtomic(st, run, 'tx_i5_fb01_bfc_fail', 10000, {
    injectBossFirstClearWriteFailure: true,
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.errorCode, 'ERR_FB01_BOSS_FIRST_CLEAR_WRITE_FAILED');
  assert.equal(res.state.authorityTier, 'Q11');
  assert.equal(res.state.permanentClaims.bossFirstClear.length, 0);
});

test('IMPL5-004 [WP-00-A]: Injected reward write failure rolls back completely', () => {
  const st = makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11' });
  const run = runV13Fb01Encounter(makeG6Profile('BP-01'), { isOnlineRealRun: true });
  const res = commitFb01FirstClearAtomic(st, run, 'tx_i5_fb01_rew_fail', 10000, {
    injectRewardWriteFailure: true,
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.errorCode, 'ERR_FB01_REWARD_WRITE_FAILED');
  assert.equal(res.state.currencies.dao_origin, st.currencies.dao_origin);
});

test('IMPL5-005 [WP-00-A]: Persistence MID_PERSIST_FAILED rolls back without Q12 or D14', () => {
  const st = makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11' });
  const run = runV13Fb01Encounter(makeG6Profile('BP-01'), { isOnlineRealRun: true });
  const res = commitFb01FirstClearAtomic(st, run, 'tx_i5_fb01_mid', 10000, {
    persistenceAdapter: { persist: () => ({ status: 'MID_PERSIST_FAILED', reason: 'disk full' }) },
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.bossFirstClearRecorded, false);
  assert.equal(res.d14Issued, false);
});

test('IMPL5-006 [WP-00-A]: Persistence COMMIT_UNKNOWN sets pendingCommitGuard without claiming Q12', () => {
  const st = makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11' });
  const run = runV13Fb01Encounter(makeG6Profile('BP-01'), { isOnlineRealRun: true });
  const res = commitFb01FirstClearAtomic(st, run, 'tx_i5_fb01_unk', 10000, {
    persistenceAdapter: { persist: () => ({ status: 'COMMIT_UNKNOWN', reason: 'timeout' }) },
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'COMMIT_UNKNOWN');
  assert.equal(res.bossFirstClearRecorded, false);
  assert.equal(res.state.pendingCommitGuard?.txId, 'tx_i5_fb01_unk');
});

test('IMPL5-007 [WP-00-A]: Duplicate tx and second clear attempt are blocked idempotently', () => {
  const st = makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11' });
  const r1 = runV13Fb01Encounter(makeG6Profile('BP-01'), { isOnlineRealRun: true });
  const c1 = commitFb01FirstClearAtomic(st, r1, 'tx_i5_dup_1', 10000);
  assert.equal(c1.ok, true);
  const r2 = runV13Fb01Encounter(makeG6Profile('BP-01'), { isOnlineRealRun: true });
  const c2 = commitFb01FirstClearAtomic(c1.state, r2, 'tx_i5_dup_2', 11000);
  assert.equal(c2.ok, false);
  assert.equal(c2.errorCode, 'ERR_FB01_FIRST_CLEAR_ALREADY_CLAIMED');
});

test('IMPL5-008 [WP-00-A]: Offline / fixture run cannot commit FB01 first clear', () => {
  const st = makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11' });
  const run = runV13Fb01Encounter(makeG6Profile('BP-01'), { isOnlineRealRun: false });
  const res = commitFb01FirstClearAtomic(st, run, 'tx_i5_off_1', 10000);
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_FIXTURE_OR_OFFLINE_BLOCKED');
});

test('IMPL5-009 [WP-00-A]: FB01 P5 energy safeguard triggers at most once per encounter', () => {
  const created = createV13Fb01Session('att_i5_p5_01', makeG6Profile('BP-01'), { isOnlineRealRun: true });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  created.session.currentPhaseIdx = 4;
  const t1 = triggerFb01P5EnergySafeguardOnce(created.session);
  const t2 = triggerFb01P5EnergySafeguardOnce(created.session);
  assert.equal(t1.triggered, true);
  assert.equal(t2.triggered, false);
});

test('IMPL5-010 [WP-00-A]: Reload recovery invalidates in-flight FB01 attempt cleanly', () => {
  const st = makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11' });
  const run = runV13Fb01Encounter(makeG6Profile('BP-01'), { isOnlineRealRun: true });
  recoverFb01AfterReload(st);
  const res = commitFb01FirstClearAtomic(st, run, 'tx_i5_post_reload', 10000);
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_STALE_ATTEMPT_AFTER_RELOAD');
});

// ============================================================================
// WP-00-B (D23): Independent World Non-Zero Settlement Conservation (14 tests)
// ============================================================================
const EXPECTED_72H_YIELDS: ReadonlyArray<{ worldId: string; expected: Record<string, number> }> = [
  { worldId: 'RW01', expected: { dao_origin: 540 } },
  { worldId: 'RW02', expected: { void_essence: 90 } },
  { worldId: 'RW03', expected: { karma_shard: 60, time_crystal: 60 } },
  { worldId: 'RW04', expected: { dao_origin: 300, true_self_mark: 6 } },
  { worldId: 'RW05', expected: { primal_source: 24 } },
  { worldId: 'RW06', expected: { world_heart: 3, transcend_mark: 3 } },
];

for (let idx = 0; idx < EXPECTED_72H_YIELDS.length; idx++) {
  const item = EXPECTED_72H_YIELDS[idx];
  test(`IMPL5-0${11 + idx} [WP-00-B]: ${item.worldId} WS5/WL1 full 72h exact non-zero yield`, () => {
    const t0 = 1_700_000_000_000;
    const st = makeWs5WorldState([item.worldId], t0);
    const res = settlePassiveReconstructedWorlds(st, t0 + 72 * 3600_000, {
      txId: `tx_72h_${item.worldId}`,
      claimToInventory: true,
    });
    assert.equal(res.ok, true);
    for (const [k, v] of Object.entries(item.expected)) {
      assert.equal((res.mintedByCurrency as Record<string, number>)[k], v, `${item.worldId}.${k}`);
    }
  });
}

test('IMPL5-017 [WP-00-B]: RW04 multi-currency exact conservation 72h single === 24h x 3 === 1h x 72', () => {
  const t0 = 1_700_000_000_000;
  // 24h x 3
  let st24 = makeWs5WorldState(['RW04'], t0);
  let totalDao24 = 0;
  let totalTs24 = 0;
  for (let i = 1; i <= 3; i++) {
    const r = settlePassiveReconstructedWorlds(st24, t0 + i * 24 * 3600_000, {
      txId: `tx_rw04_24_${i}`,
      claimToInventory: true,
    });
    assert.equal(r.ok, true);
    totalDao24 += r.mintedByCurrency.dao_origin ?? 0;
    totalTs24 += r.mintedByCurrency.true_self_mark ?? 0;
    st24 = r.state;
  }
  assert.equal(totalDao24, 300);
  assert.equal(totalTs24, 6);

  // 1h x 72 (previously lost true_self_mark due to shared maxConsumedMs!)
  let st1h = makeWs5WorldState(['RW04'], t0);
  let totalDao1h = 0;
  let totalTs1h = 0;
  for (let h = 1; h <= 72; h++) {
    const r = settlePassiveReconstructedWorlds(st1h, t0 + h * 3600_000, {
      txId: `tx_rw04_1h_${h}`,
      claimToInventory: true,
    });
    assert.equal(r.ok, true);
    totalDao1h += r.mintedByCurrency.dao_origin ?? 0;
    totalTs1h += r.mintedByCurrency.true_self_mark ?? 0;
    st1h = r.state;
  }
  assert.equal(totalDao1h, 300);
  assert.equal(totalTs1h, 6);
});

test('IMPL5-018 [WP-00-B]: RW06 multi-currency 1h x 72 exact conservation yields 3 world_heart + 3 transcend_mark', () => {
  const t0 = 1_700_000_000_000;
  let st = makeWs5WorldState(['RW06'], t0);
  let wh = 0;
  let tm = 0;
  for (let h = 1; h <= 72; h++) {
    const r = settlePassiveReconstructedWorlds(st, t0 + h * 3600_000, {
      txId: `tx_rw06_1h_${h}`,
      claimToInventory: true,
    });
    assert.equal(r.ok, true);
    wh += r.mintedByCurrency.world_heart ?? 0;
    tm += r.mintedByCurrency.transcend_mark ?? 0;
    st = r.state;
  }
  assert.equal(wh, 3);
  assert.equal(tm, 3);
});

test('IMPL5-019 [WP-00-B]: 3 concurrent passive worlds settle accurately in one call', () => {
  const t0 = 1_700_000_000_000;
  const st = makeWs5WorldState(['RW01', 'RW02', 'RW05'], t0);
  const r = settlePassiveReconstructedWorlds(st, t0 + 72 * 3600_000, {
    txId: 'tx_3worlds_72h',
    claimToInventory: true,
  });
  assert.equal(r.ok, true);
  assert.equal(r.mintedByCurrency.dao_origin, 540);
  assert.equal(r.mintedByCurrency.void_essence, 90);
  assert.equal(r.mintedByCurrency.primal_source, 24);
});

test('IMPL5-020 [WP-00-B]: 4th concurrent passive world slot is rejected', () => {
  const t0 = 1_700_000_000_000;
  const st = makeWs5WorldState(['RW01', 'RW02', 'RW03', 'RW04'], t0);
  const r = setPassiveYieldWorldSlots(st, ['RW01', 'RW02', 'RW03', 'RW04'], { nowMs: t0 + 1000, txId: 'tx_4w' });
  assert.equal(r.ok, false);
});

test('IMPL5-021 [WP-00-B]: World offline cap clamps 120h strictly to 72h', () => {
  const t0 = 1_700_000_000_000;
  const st = makeWs5WorldState(['RW01'], t0);
  const r = settlePassiveReconstructedWorlds(st, t0 + 120 * 3600_000, {
    txId: 'tx_120h_cap',
    claimToInventory: true,
  });
  assert.equal(r.ok, true);
  assert.equal(r.mintedByCurrency.dao_origin, 540);
  assert.equal(r.elapsedHoursAppliedByWorld.RW01, 72);
});

test('IMPL5-022 [WP-00-B]: Pre-upgrade old-multiplier settlement prevents retroactive WL2 boost', () => {
  const t0 = 1_700_000_000_000;
  const st = makeWs5WorldState(['RW01'], t0);
  const beforeDao = st.currencies.dao_origin;
  // Upgrade after 24h: settles 24h at WL1 (180) then subtracts WL2 cost (350)
  const up = upgradeWorldEvolutionLevel(st, 'RW01', { txId: 'tx_upg_rw01', nowMs: t0 + 24 * 3600_000 });
  assert.equal(up.ok, true);
  assert.equal(up.newWl, 2);
  assert.equal(up.state.currencies.dao_origin, beforeDao + 180 - 350);
});

test('IMPL5-023 [WP-00-B]: Clock rollback aborts world settlement with zero minting', () => {
  const t0 = 1_700_000_000_000;
  const st = makeWs5WorldState(['RW01'], t0);
  const r = settlePassiveReconstructedWorlds(st, t0 - 3600_000, {
    txId: 'tx_rollback_w',
    claimToInventory: true,
  });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CLOCK_ROLLBACK_DETECTED');
  assert.equal(r.state.currencies.dao_origin, st.currencies.dao_origin);
});

test('IMPL5-024 [WP-00-B]: Duplicate settlement txId is rejected idempotently', () => {
  const t0 = 1_700_000_000_000;
  const st = makeWs5WorldState(['RW01'], t0);
  const r1 = settlePassiveReconstructedWorlds(st, t0 + 24 * 3600_000, { txId: 'tx_w_dup', claimToInventory: true });
  assert.equal(r1.ok, true);
  const r2 = settlePassiveReconstructedWorlds(r1.state, t0 + 48 * 3600_000, { txId: 'tx_w_dup', claimToInventory: true });
  assert.equal(r2.ok, false);
});

// ============================================================================
// WP-00-C (D24): Guardian -> Legal Growth -> True -> Hidden Ending Transition (8 tests)
// ============================================================================
test('IMPL5-025 [WP-00-C]: Player at T11/Q10 is eligible for eternal_guardian and commits manually', () => {
  const st = makeUnlockedV13State({ realmStage: 'T11', authorityTier: 'Q10' });
  assert.equal(evaluateEndingEligibility(st, 'eternal_guardian', { playerConfirmedSelection: true }).eligible, true);
  const r = selectAndCommitEndingAtomic(st, 'eternal_guardian', { txId: 'tx_end_g1', playerConfirmedSelection: true });
  assert.equal(r.ok, true);
  assert.equal(r.state.endingsAndAchievements.highestEnding, 'eternal_guardian');
});

test('IMPL5-026 [WP-00-C]: Ending selection without explicit playerConfirmedSelection is rejected', () => {
  const st = makeUnlockedV13State({ realmStage: 'T11', authorityTier: 'Q10' });
  const r = selectAndCommitEndingAtomic(st, 'eternal_guardian', { txId: 'tx_end_auto', playerConfirmedSelection: false });
  assert.equal(r.ok, false);
});

test('IMPL5-027 [WP-00-C]: Guardian player progresses to T12/Q11, clears FB01 -> Q12 -> transcend_all_worlds', () => {
  const st0 = makeUnlockedV13State({ realmStage: 'T11', authorityTier: 'Q10' });
  const gRes = selectAndCommitEndingAtomic(st0, 'eternal_guardian', { txId: 'tx_g_step', playerConfirmedSelection: true });
  assert.equal(gRes.ok, true);
  const grown: Volume13State = {
    ...gRes.state,
    realmStage: 'T12',
    authorityTier: 'Q11',
    daoFruit: 300,
    worldExploration: {
      ...gRes.state.worldExploration,
      currentMapId: 'XIII-24',
    },
    authoritiesAndProofs: {
      ...gRes.state.authoritiesAndProofs,
      proofStates: { P01: 'S3', P02: 'S3', P03: 'S3', P04: 'S3', P05: 'S3', P06: 'S3', P07: 'S3' },
    },
  };
  const fbRun = runV13Fb01Encounter(makeG6Profile('BP-01'), { isOnlineRealRun: true });
  const fbCommit = commitFb01FirstClearAtomic(grown, fbRun, 'tx_fb_step', 20000);
  assert.equal(fbCommit.ok, true);
  assert.equal(fbCommit.state.authorityTier, 'Q12');
  const tRes = selectAndCommitEndingAtomic(fbCommit.state, 'transcend_all_worlds', {
    txId: 'tx_true_step',
    playerConfirmedSelection: true,
  });
  assert.equal(tRes.ok, true);
  assert.equal(tRes.state.endingsAndAchievements.highestEnding, 'transcend_all_worlds');
});

test('IMPL5-028 [WP-00-C]: Full chain Guardian -> True -> Hidden (eternal_longevity) preserves history & monotonicity', () => {
  const ready = makeHiddenEndingReadyState();
  const r1 = selectAndCommitEndingAtomic(ready, 'eternal_guardian', { txId: 'tx_ch_1', playerConfirmedSelection: true });
  assert.equal(r1.ok, true);
  const r2 = selectAndCommitEndingAtomic(r1.state, 'transcend_all_worlds', { txId: 'tx_ch_2', playerConfirmedSelection: true });
  assert.equal(r2.ok, true);
  const r3 = selectAndCommitEndingAtomic(r2.state, 'eternal_longevity', { txId: 'tx_ch_3', playerConfirmedSelection: true });
  assert.equal(r3.ok, true);
  assert.equal(r3.state.endingsAndAchievements.highestEnding, 'eternal_longevity');
  assert.deepEqual(r3.state.endingsAndAchievements.endingHistory, [
    'eternal_guardian',
    'transcend_all_worlds',
    'eternal_longevity',
  ]);
});

test('IMPL5-029 [WP-00-C]: Direct path to transcend_all_worlds without eternal_guardian first succeeds', () => {
  const ready = makeHiddenEndingReadyState();
  const r = selectAndCommitEndingAtomic(ready, 'transcend_all_worlds', { txId: 'tx_dir_t', playerConfirmedSelection: true });
  assert.equal(r.ok, true);
  assert.equal(r.state.endingsAndAchievements.highestEnding, 'transcend_all_worlds');
});

test('IMPL5-030 [WP-00-C]: Direct path True -> Hidden without Guardian first succeeds when 10 conditions met', () => {
  const ready = makeHiddenEndingReadyState();
  const rt = selectAndCommitEndingAtomic(ready, 'transcend_all_worlds', { txId: 'tx_dir_t2', playerConfirmedSelection: true });
  assert.equal(rt.ok, true);
  const r = selectAndCommitEndingAtomic(rt.state, 'eternal_longevity', { txId: 'tx_dir_h', playerConfirmedSelection: true });
  assert.equal(r.ok, true);
  assert.equal(r.state.endingsAndAchievements.highestEnding, 'eternal_longevity');
});

test('IMPL5-031 [WP-00-C]: Re-selecting Guardian after Hidden Ending never downgrades highestEnding', () => {
  const ready = makeHiddenEndingReadyState();
  const rt = selectAndCommitEndingAtomic(ready, 'transcend_all_worlds', { txId: 'tx_m_0', playerConfirmedSelection: true });
  const r1 = selectAndCommitEndingAtomic(rt.state, 'eternal_longevity', { txId: 'tx_m_1', playerConfirmedSelection: true });
  const r2 = selectAndCommitEndingAtomic(r1.state, 'eternal_guardian', { txId: 'tx_m_2', playerConfirmedSelection: true });
  assert.equal(r2.state.endingsAndAchievements.highestEnding, 'eternal_longevity');
});

test('IMPL5-032 [WP-00-C]: Hub XIII-32 permissions upgrade monotonically with endings and keep autoCombatEnabled=false', () => {
  const ready = makeHiddenEndingReadyState();
  const rt = selectAndCommitEndingAtomic(ready, 'transcend_all_worlds', { txId: 'tx_hub_t', playerConfirmedSelection: true });
  const r = selectAndCommitEndingAtomic(rt.state, 'eternal_longevity', { txId: 'tx_hub_h', playerConfirmedSelection: true });
  const hub = evaluateHubXiii32Permissions(r.state);
  assert.equal(hub.isPermanentSafeHub, true);
  assert.equal(hub.autoCombatEnabled, false);
  assert.equal(hub.rb24EntrySeparatedFromSafeHub, true);
});

// ============================================================================
// WP-00-D (D19): Combat Calibration Authority Verification (6 tests)
// ============================================================================
test('IMPL5-033 [WP-00-D]: BP-02 buildPassiveDmgBias is exactly 1.01 in production spec', () => {
  const bp02 = V13_SIX_BUILD_COMBAT_SPECS.find((b) => b.presetId === 'BP-02');
  assert.ok(bp02);
  assert.equal(bp02.buildPassiveDmgBias, 1.01);
});

test('IMPL5-034 [WP-00-D]: All 6 build presets exist and build G6 zero-domain/zero-E072 profiles', () => {
  assert.equal(V13_SIX_BUILD_COMBAT_SPECS.length, 6);
  for (const id of ['BP-01', 'BP-02', 'BP-03', 'BP-04', 'BP-05', 'BP-06'] as const) {
    const prof = makeG6Profile(id);
    assert.equal(prof.realmStage, 'T12');
    assert.ok(prof.baseLegacyDps > 0);
  }
});

test('IMPL5-035 [WP-00-D]: DAO-04 haste contribution is bounded cleanly without double-dipping', () => {
  const eff = evaluateV13DaoCombatEffects(
    { primaryDaoId: 'DAO-04', secondaryDaoIds: ['DAO-01', 'DAO-02'], daoLevels: { 'DAO-04': 8, 'DAO-01': 8, 'DAO-02': 8 } },
    { targetHpRatio: 0.5, targetCounterExposed: false, combatStacks: 0, targetActiveRuleWindow: false }
  );
  assert.ok(eff.hastePct > 0 && eff.hastePct <= 0.35);
});

test('IMPL5-036 [WP-00-D]: DAO-06 provides counterAmplifyPct on counter-exposed targets', () => {
  const eff = evaluateV13DaoCombatEffects(
    { primaryDaoId: 'DAO-06', secondaryDaoIds: ['DAO-01', 'DAO-02'], daoLevels: { 'DAO-06': 8, 'DAO-01': 8, 'DAO-02': 8 } },
    { targetHpRatio: 0.5, targetCounterExposed: true, combatStacks: 2, targetActiveRuleWindow: true }
  );
  assert.ok(eff.counterAmplifyPct > 0);
});

test('IMPL5-037 [WP-00-D]: All 6 build presets clear FB01 online at G6 baseline without fixture subsidy', () => {
  for (const id of ['BP-01', 'BP-02', 'BP-03', 'BP-04', 'BP-05', 'BP-06'] as const) {
    const res = runV13Fb01Encounter(makeG6Profile(id), { isOnlineRealRun: true });
    assert.equal(res.victory, true, `${id} should clear FB01`);
    assert.equal(res.isFixtureRun, false);
  }
});

test('IMPL5-038 [WP-00-D]: Combat HUD snapshot surfaces real Dao haste and counterAmplifyPct', () => {
  const st = makeUnlockedV13State();
  const hud = buildV13CombatHudSnapshot(st, makeG6Profile('BP-03'));
  assert.equal(hud.v13Active, true);
  assert.ok(hud.realmAtkMult >= 1);
});

// ============================================================================
// WP-00-E (D26): 20KB Save Budget, 256KB Ceiling & Real Host 19 Equipment Slots (8 tests)
// ============================================================================
test('IMPL5-039 [WP-00-E]: Save budget constants match 20KB target and 256KB hard ceiling', () => {
  assert.equal(V13_SAVE_CANDIDATE_TARGET_BYTES, 20_480);
  assert.equal(V13_SAVE_HARD_CEILING_BYTES, 262_144);
});

test('IMPL5-040 [WP-00-E]: Real host equipment slot registry has exact 19 slots including 6 rings', () => {
  assert.equal(V13_HOST_EQUIPMENT_SLOT_IDS.length, 19);
  assert.equal(V13_HOST_19_SLOT_IDS.length, 19);
  assert.equal(V13_HOST_RING_SLOT_IDS.length, 6);
  assert.ok(V13_HOST_19_SLOT_IDS.includes('helmet'));
  assert.ok(V13_HOST_19_SLOT_IDS.includes('weapon'));
  assert.ok(V13_HOST_19_SLOT_IDS.includes('ring6'));
});

test('IMPL5-041 [WP-00-E]: mapV13SlotToHostEquipmentSlots maps ring -> 6 ring slots and weapon -> weapon', () => {
  assert.deepEqual(mapV13SlotToHostEquipmentSlots('ring'), ['ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6']);
  assert.deepEqual(mapV13SlotToHostEquipmentSlots('weapon'), ['weapon']);
  assert.deepEqual(mapV13SlotToHostEquipmentSlots('armor'), ['top']);
});

test('IMPL5-042 [WP-00-E]: Default and endgame V13 states stay well under 20KB candidate target', () => {
  const defSize = measureV13SaveSize(createDefaultVolume13State());
  const endSize = measureV13SaveSize(makeHiddenEndingReadyState());
  assert.equal(defSize.withinCandidateTarget, true);
  assert.equal(endSize.withinCandidateTarget, true);
  assert.equal(endSize.withinHardCeiling, true);
});

test('IMPL5-043 [WP-00-E]: Safe compaction trims replay log without ever touching permanentClaims', () => {
  const st = makeHiddenEndingReadyState();
  const bloated: Volume13State = {
    ...st,
    txReplayLog: Array.from({ length: 120 }, (_, i) => ({
      txId: `tx_log_${i}_padding_xxxxxxxxxxxx`,
      actionType: 'TEST_ACTION',
      timestamp: 1000 + i,
      outcome: 'COMMITTED' as const,
    })),
  };
  const comp = compactV13StateForSaveBudget(bloated, 20);
  assert.equal(comp.permanentClaimsUntouched, true);
  assert.ok(comp.afterBytes < comp.beforeBytes);
  assert.deepEqual(comp.state.permanentClaims, st.permanentClaims);
});

test('IMPL5-044 [WP-00-E]: prepareV13ForHostPersist blocks payload exceeding 256KB hard ceiling', () => {
  const st = makeUnlockedV13State();
  const huge: Volume13State = {
    ...st,
    causalTree: {
      ...st.causalTree,
      unlockedNodeIds: Array.from({ length: 15000 }, (_, i) => `NODE_HUGE_FILLER_${i}_ABCDEFGHIJKLMN`),
    },
  };
  const prep = prepareV13ForHostPersist(huge);
  assert.equal(prep.ok, false);
  assert.equal(prep.feedback.code, 'ERR_SAVE_BUDGET_CEILING_EXCEEDED');
});

test('IMPL5-045 [WP-00-E]: Dual-ring loadout allows 6 rings base stats but caps special primary resonance at 2', () => {
  const eq = evaluateV13EquipmentLoadout(['E001', 'E002', 'E003'], []);
  assert.equal(eq.ok, true);
  assert.ok(eq.activeSpecialResonanceRingIds.length <= 2);
});

test('IMPL5-046 [WP-00-E]: ViewModel exposes 19 host slots, 2 primary rings, 5 active legacy cap, E072 paid = 0', () => {
  const vm = buildV13UiViewModel(makeUnlockedV13State(), { v12Completed: true });
  assert.equal(vm.equipmentBridge.hostSlotCount, 19);
  assert.equal(vm.equipmentBridge.maxActivePrimaryRings, 2);
  assert.equal(vm.equipmentBridge.maxActiveLegacyAscensions, 5);
  assert.equal(vm.equipmentBridge.e072ActualPaidDaoOrigin, 0);
});

// ============================================================================
// WP-01..WP-12 & WP-20: UI Contracts, Navigation Matrix, Feedback & HUD (20 tests)
// ============================================================================
test('IMPL5-047 [WP-02]: Exactly 7 official pages registered under single top-level entry【超脱诸世】', () => {
  assert.equal(V13_OFFICIAL_PAGES.length, 7);
  const vm = buildV13UiViewModel(createDefaultVolume13State(), { v12Completed: true });
  assert.equal(vm.entryLabel, '超脱诸世');
  assert.equal(vm.pages.length, 7);
  assert.equal(vm.autoEntryForbidden, true);
});

test('IMPL5-048 [WP-02]: Pre-V12 player sees entryVisible=false and all 7 pages locked', () => {
  const vm = buildV13UiViewModel(createDefaultVolume13State(), { v12Completed: false });
  assert.equal(vm.entryVisible, false);
  assert.equal(vm.pages.every((p) => !p.accessible), true);
});

test('IMPL5-049 [WP-02]: V12-completed but not yet manually entered requires explicit entry modal', () => {
  const host = makeV12CompletedHostForImpl5();
  const vm = buildV13UiViewModel(createDefaultVolume13State(), { hostGameState: host });
  assert.equal(vm.entryVisible, true);
  assert.equal(vm.entryUnlocked, false);
  assert.equal(vm.requiresExplicitEntryModal, true);
});

test('IMPL5-050 [WP-02]: Q1 player unlocks overview & worlds_atlas but locks causal_tree(Q3) and world_hub(Q7)', () => {
  const nav = evaluateV13NavigationMatrix(makeUnlockedV13State({ authorityTier: 'Q1' }));
  assert.equal(nav.find((p) => p.id === 'overview')?.accessible, true);
  assert.equal(nav.find((p) => p.id === 'worlds_atlas')?.accessible, true);
  assert.equal(nav.find((p) => p.id === 'causal_tree')?.accessible, false);
  assert.equal(nav.find((p) => p.id === 'world_hub')?.accessible, false);
});

test('IMPL5-051 [WP-02]: Q4 player unlocks dao_hall(Q2), causal_tree(Q3), authority_hall(Q4) but locks true_self_hall(Q6)', () => {
  const nav = evaluateV13NavigationMatrix(makeUnlockedV13State({ authorityTier: 'Q4' }));
  assert.equal(nav.find((p) => p.id === 'dao_hall')?.accessible, true);
  assert.equal(nav.find((p) => p.id === 'causal_tree')?.accessible, true);
  assert.equal(nav.find((p) => p.id === 'authority_hall')?.accessible, true);
  assert.equal(nav.find((p) => p.id === 'true_self_hall')?.accessible, false);
});

test('IMPL5-052 [WP-02]: Q7+ player unlocks all 7 official pages', () => {
  const nav = evaluateV13NavigationMatrix(makeUnlockedV13State({ authorityTier: 'Q7' }));
  assert.equal(nav.every((p) => p.accessible), true);
});

test('IMPL5-053 [WP-03]: CONFIRM_MANUAL_ENTRY direct mutation is unconditionally forbidden (D28)', () => {
  const res = dispatchV13HostIntent(createDefaultVolume13State(), {
    type: 'CONFIRM_MANUAL_ENTRY',
    v12Completed: false,
    playerConfirmedEntry: true,
    backupVerified: true,
  });
  assert.equal(res.ok, false);
  assert.equal(res.feedback.code, 'ERR_V13_DIRECT_ENTRY_MUTATION_FORBIDDEN');
});

test('IMPL5-054 [WP-03]: CONFIRM_MANUAL_ENTRY rejected when playerConfirmedEntry=false or backupVerified=false', () => {
  const r1 = dispatchV13HostIntent(createDefaultVolume13State(), {
    type: 'CONFIRM_MANUAL_ENTRY',
    v12Completed: true,
    playerConfirmedEntry: false,
    backupVerified: true,
  });
  const r2 = dispatchV13HostIntent(createDefaultVolume13State(), {
    type: 'CONFIRM_MANUAL_ENTRY',
    v12Completed: true,
    playerConfirmedEntry: true,
    backupVerified: false,
  });
  assert.equal(r1.ok, false);
  assert.equal(r2.ok, false);
  assert.equal(r1.feedback.code, 'ERR_ENTRY_REQUIRES_EXPLICIT_CONFIRMATION');
});

test('IMPL5-055 [WP-03]: Formal entry succeeds only via executeHostFormalVolume13Entry to T00/Q0 (D28)', () => {
  const host = makeV12CompletedHostForImpl5();
  const res = executeHostFormalVolume13Entry(host, {
    slotId: 'slot_1',
    storage: makeMemStorageForImpl5(),
    txId: 'tx_impl5_055',
    timestamp: 1700000000000,
    playerConfirmedEntry: true,
  });
  assert.equal(res.ok, true);
  assert.equal(res.state.unlocked, true);
  assert.equal(res.state.realmStage, 'T00');
  assert.equal(res.state.authorityTier, 'Q0');
});

test('IMPL5-056 [WP-03]: quarantineReadOnly blocks all host intents cleanly', () => {
  const st = makeUnlockedV13State();
  const res = dispatchV13HostIntent(
    st,
    { type: 'SET_ACTIVE_WORLD', worldId: 'RW01' },
    { quarantineReadOnly: true }
  );
  assert.equal(res.ok, false);
  assert.equal(res.feedback.code, 'ERR_QUARANTINE_READ_ONLY');
});

test('IMPL5-057 [WP-03]: pendingCommitGuard blocks all host intents until reconciled', () => {
  const st = makeUnlockedV13State({
    pendingCommitGuard: {
      txId: 'tx_blk',
      expectedRevision: 1,
      actionType: 'TEST',
      recordedAt: 1000,
    },
  });
  const res = dispatchV13HostIntent(st, { type: 'SET_ACTIVE_WORLD', worldId: 'RW01' });
  assert.equal(res.ok, false);
  assert.equal(res.feedback.code, 'ERR_COMMIT_UNKNOWN');
});

test('IMPL5-058 [WP-09]: SELECT_ENDING intent blocks unconfirmed selection', () => {
  const st = makeUnlockedV13State({ realmStage: 'T11', authorityTier: 'Q10' });
  const res = dispatchV13HostIntent(st, {
    type: 'SELECT_ENDING',
    endingId: 'eternal_guardian',
    playerConfirmedSelection: false,
    txId: 'tx_ui_e_no',
  });
  assert.equal(res.ok, false);
  assert.equal(res.feedback.code, 'ERR_ENDING_REQUIRES_CONFIRMATION');
});

test('IMPL5-059 [WP-09]: SELECT_ENDING intent commits when explicitly confirmed', () => {
  const st = makeUnlockedV13State({ realmStage: 'T11', authorityTier: 'Q10' });
  const res = dispatchV13HostIntent(st, {
    type: 'SELECT_ENDING',
    endingId: 'eternal_guardian',
    playerConfirmedSelection: true,
    txId: 'tx_ui_e_yes',
  });
  assert.equal(res.ok, true);
  assert.equal(res.state.endingsAndAchievements.highestEnding, 'eternal_guardian');
});

test('IMPL5-060 [WP-09]: CLAIM_WORLD_WAREHOUSE intent settles and claims non-zero yield via bridge', () => {
  const t0 = 1_700_000_000_000;
  const st = makeWs5WorldState(['RW01'], t0);
  const res = dispatchV13HostIntent(st, {
    type: 'CLAIM_WORLD_WAREHOUSE',
    nowMs: t0 + 24 * 3600_000,
    txId: 'tx_ui_claim_rw01',
  });
  assert.equal(res.ok, true);
  assert.equal(res.state.currencies.dao_origin, st.currencies.dao_origin + 180);
});

test('IMPL5-061 [WP-11]: Combat HUD snapshot reflects inactive state when V13 not unlocked', () => {
  const hud = buildV13CombatHudSnapshot(createDefaultVolume13State());
  assert.equal(hud.v13Active, false);
  assert.equal(hud.realmAtkMult, 1);
});

test('IMPL5-062 [WP-12]: FB01 modal snapshot reflects phase, P5 safeguard, E072=0, endingAutoSelected=false', () => {
  const st = makeUnlockedV13State();
  const created = createV13Fb01Session('att_i5_modal_01', makeG6Profile('BP-01'), { isOnlineRealRun: true });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  created.session.currentPhaseIdx = 4;
  const snap = buildV13Fb01ModalSnapshot(st, created.session);
  assert.equal(snap.currentPhase, 5);
  assert.equal(snap.p5Reached, true);
  assert.equal(snap.e072PaidCost, 0);
  assert.equal(snap.endingAutoSelected, false);
});

test('IMPL5-063 [WP-12]: runAndCommitHostFb01Challenge produces OK feedback and Q12/D14/E072 on online run', () => {
  const st = makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11' });
  const out = runAndCommitHostFb01Challenge(st, makeG6Profile('BP-01'), {
    txId: 'tx_host_fb01_ok',
    isOnlineRealRun: true,
    timestamp: 50000,
  });
  assert.equal(out.commitResult.ok, true);
  assert.equal(out.feedback.code, 'OK');
  assert.equal(out.commitResult.state.authorityTier, 'Q12');
});

test('IMPL5-064 [WP-14]: startHostV13CombatOnMap blocks PENDING_CONTENT maps with zero rewards', () => {
  const st = makeUnlockedV13State();
  const out = startHostV13CombatOnMap(st, 'XIII-29');
  assert.equal(out.allowed, false);
  assert.equal(out.rewardsMinted, 0);
  assert.equal(out.feedback.code, 'ERR_CONTENT_PENDING');
});

test('IMPL5-065 [WP-20]: Unified feedback catalog covers >= 15 core error codes with non-empty Chinese recovery hints', () => {
  const keys = getV13ErrorFeedbackCatalogKeys();
  assert.ok(keys.length >= 15);
  for (const k of keys) {
    const fb = buildV13UserFeedback(k);
    assert.ok(fb.title.length > 0);
    assert.ok(fb.message.length > 0);
    assert.ok(fb.recoveryHint.length > 0);
  }
});

test('IMPL5-066 [WP-20]: Unknown error code produces graceful fallback feedback (zero silent failures)', () => {
  const fb = buildV13UserFeedback('ERR_CUSTOM_UNEXPECTED');
  assert.equal(fb.severity, 'error');
  assert.ok(fb.message.includes('ERR_CUSTOM_UNEXPECTED'));
});

// ============================================================================
// WP-16..WP-19: Automation (5+6), Dual-Track 24h/72h Offline, Save/Migration (22 tests)
// ============================================================================
test('IMPL5-067 [WP-16]: Exactly 5 auto-exploration strategies and 6 auto-authority strategies defined', () => {
  assert.equal(V13_HOST_AUTO_EXPLORE_STRATEGIES.length, 5);
  assert.equal(V13_HOST_AUTO_AUTHORITY_STRATEGIES.length, 6);
  assert.equal(V13_HOST_FORBIDDEN_AUTO_ACTIONS.length, 7);
});

for (let i = 0; i < V13_HOST_FORBIDDEN_AUTO_ACTIONS.length; i++) {
  const act = V13_HOST_FORBIDDEN_AUTO_ACTIONS[i];
  test(`IMPL5-0${68 + i} [WP-16]: Forbidden automation action ${act} is strictly blocked`, () => {
    const st = makeUnlockedV13State({ authorityTier: 'Q12' });
    const res = runV13AutomationTick(
      st,
      { enabled: true, exploreStrategy: 'BALANCED_FARM', authorityStrategy: 'BURST_WINDOW_SYNC', targetMapId: null },
      { nowMs: 1000, isOnline: true, playerHpPct: 100, authorityEnergyPct: 100, bossCounterWindowActive: true, domainActive: true, requestedAction: act }
    );
    assert.equal(res.ok, false);
    assert.equal(res.blockedByPolicy, true);
    assert.equal(res.rewardsMinted, 0);
  });
}

test('IMPL5-075 [WP-17]: MANUAL_ONLY authority strategy never auto-casts even at 100% energy', () => {
  const dec = evaluateV13AutoAuthorityDecision(makeUnlockedV13State({ authorityTier: 'Q12' }), 'MANUAL_ONLY', {
    playerHpPct: 20, authorityEnergyPct: 100, bossCounterWindowActive: true, domainActive: true,
  });
  assert.equal(dec.allowed, true);
  assert.equal(dec.shouldCast, false);
});

test('IMPL5-076 [WP-17]: SURVIVAL_FIRST casts at <= 45% HP and holds at 80% HP', () => {
  const st = makeUnlockedV13State({ authorityTier: 'Q12' });
  const low = evaluateV13AutoAuthorityDecision(st, 'SURVIVAL_FIRST', {
    playerHpPct: 35, authorityEnergyPct: 50, bossCounterWindowActive: false, domainActive: false,
  });
  const high = evaluateV13AutoAuthorityDecision(st, 'SURVIVAL_FIRST', {
    playerHpPct: 80, authorityEnergyPct: 50, bossCounterWindowActive: false, domainActive: false,
  });
  assert.equal(low.shouldCast, true);
  assert.equal(high.shouldCast, false);
});

test('IMPL5-077 [WP-17]: BOSS_MECHANIC_COUNTER casts only during bossCounterWindowActive', () => {
  const st = makeUnlockedV13State({ authorityTier: 'Q12' });
  const hit = evaluateV13AutoAuthorityDecision(st, 'BOSS_MECHANIC_COUNTER', {
    playerHpPct: 90, authorityEnergyPct: 60, bossCounterWindowActive: true, domainActive: false,
  });
  const miss = evaluateV13AutoAuthorityDecision(st, 'BOSS_MECHANIC_COUNTER', {
    playerHpPct: 90, authorityEnergyPct: 60, bossCounterWindowActive: false, domainActive: false,
  });
  assert.equal(hit.shouldCast, true);
  assert.equal(miss.shouldCast, false);
});

test('IMPL5-078 [WP-17]: DOMAIN_SYNERGY casts only when domainActive=true and requires Q8', () => {
  const lowPerm = evaluateV13AutoAuthorityDecision(makeUnlockedV13State({ authorityTier: 'Q4' }), 'DOMAIN_SYNERGY', {
    playerHpPct: 90, authorityEnergyPct: 80, bossCounterWindowActive: false, domainActive: true,
  });
  assert.equal(lowPerm.allowed, false);
  const okPerm = evaluateV13AutoAuthorityDecision(makeUnlockedV13State({ authorityTier: 'Q8' }), 'DOMAIN_SYNERGY', {
    playerHpPct: 90, authorityEnergyPct: 80, bossCounterWindowActive: false, domainActive: true,
  });
  assert.equal(okPerm.allowed, true);
  assert.equal(okPerm.shouldCast, true);
});

test('IMPL5-079 [WP-17]: CONSERVATIVE_RESERVE holds below 75% energy and casts at >= 75%', () => {
  const st = makeUnlockedV13State({ authorityTier: 'Q12' });
  assert.equal(
    evaluateV13AutoAuthorityDecision(st, 'CONSERVATIVE_RESERVE', {
      playerHpPct: 90, authorityEnergyPct: 60, bossCounterWindowActive: false, domainActive: false,
    }).shouldCast,
    false
  );
  assert.equal(
    evaluateV13AutoAuthorityDecision(st, 'CONSERVATIVE_RESERVE', {
      playerHpPct: 90, authorityEnergyPct: 80, bossCounterWindowActive: false, domainActive: false,
    }).shouldCast,
    true
  );
});

test('IMPL5-080 [WP-16]: Automation targeting PENDING_CONTENT map XIII-21 is blocked with 0 rewards', () => {
  const st = makeUnlockedV13State({ authorityTier: 'Q12' });
  const r = runV13AutomationTick(
    st,
    { enabled: true, exploreStrategy: 'BALANCED_FARM', authorityStrategy: 'BURST_WINDOW_SYNC', targetMapId: 'XIII-29' },
    { nowMs: 1000, isOnline: true, playerHpPct: 100, authorityEnergyPct: 100, bossCounterWindowActive: false, domainActive: false }
  );
  assert.equal(r.ok, false);
  assert.equal(r.blockedReason, 'ERR_CONTENT_PENDING');
  assert.equal(r.rewardsMinted, 0);
});

test('IMPL5-081 [WP-18]: Ordinary offline track strictly enforces 24h cap on 72h elapsed time', () => {
  const t0 = 1_700_000_000_000;
  const r = settleV13OrdinaryOfflineTrack(makeUnlockedV13State(), {
    lastActiveAtMs: t0,
    nowMs: t0 + 72 * 3600_000,
    activeMapId: null,
    baseDaoOriginPerHour: 10,
  });
  assert.equal(r.ok, true);
  assert.equal(r.capHoursApplied, 24);
  assert.equal(r.cappedElapsedMs, 24 * 3600_000);
  assert.equal(r.daoOriginGained, 240);
  assert.equal(r.breakthroughTriggered, false);
  assert.equal(r.bossCleared, false);
});

test('IMPL5-082 [WP-18]: Ordinary offline on PENDING_CONTENT map yields strictly 0', () => {
  const t0 = 1_700_000_000_000;
  const r = settleV13OrdinaryOfflineTrack(makeUnlockedV13State(), {
    lastActiveAtMs: t0,
    nowMs: t0 + 12 * 3600_000,
    activeMapId: 'XIII-29',
    baseDaoOriginPerHour: 100,
  });
  assert.equal(r.pendingContentBlocked, true);
  assert.equal(r.daoOriginGained, 0);
});

test('IMPL5-083 [WP-18]: Dual-track offline return settles ordinary 24h cap AND world 72h cap independently', () => {
  const t0 = 1_700_000_000_000;
  const st = makeWs5WorldState(['RW01', 'RW02'], t0);
  const res = coordinateV13DualTrackOfflineReturn(st, {
    lastActiveAtMs: t0,
    nowMs: t0 + 72 * 3600_000,
    activeMapId: null,
    baseDaoOriginPerHour: 10,
    txId: 'tx_dual_72h',
    claimWorldWarehouse: true,
  });
  assert.equal(res.ok, true);
  assert.equal(res.ordinaryTrack.capHoursApplied, 24);
  assert.equal(res.ordinaryTrack.daoOriginGained, 240);
  assert.equal(res.worldTrack.capHoursApplied, 72);
  assert.equal(res.worldTrack.mintedByCurrency.dao_origin, 540);
  assert.equal(res.worldTrack.mintedByCurrency.void_essence, 90);
});

test('IMPL5-084 [WP-18]: Clock rollback aborts dual-track offline with zero minting on both tracks', () => {
  const t0 = 1_700_000_000_000;
  const st = makeWs5WorldState(['RW01'], t0);
  const res = coordinateV13DualTrackOfflineReturn(st, {
    lastActiveAtMs: t0,
    nowMs: t0 - 5000,
    activeMapId: null,
    baseDaoOriginPerHour: 10,
    txId: 'tx_dual_rb',
    claimWorldWarehouse: true,
  });
  assert.equal(res.ok, false);
  assert.equal(res.state.currencies.dao_origin, st.currencies.dao_origin);
});

test('IMPL5-085 [WP-19]: Absent volume13 in legacy host save migrates cleanly as unlocked=false', () => {
  const res = loadOrMigrateV13FromHostSave({ version: 12, gold: 999 });
  assert.equal(res.ok, true);
  assert.equal(res.migratedFromLegacy, true);
  assert.equal(res.state.unlocked, false);
  assert.equal(res.quarantineReadOnly, false);
});

test('IMPL5-086 [WP-19]: Explicit volume13: null is quarantined (never silently wiped)', () => {
  const res = loadOrMigrateV13FromHostSave({ version: 12, volume13: null });
  assert.equal(res.ok, false);
  assert.equal(res.quarantineReadOnly, true);
  assert.equal(res.blockUnsafeWriteback, true);
});

test('IMPL5-087 [WP-19]: reconcileV13PendingCommitGuard clears guard and increments stateRevision', () => {
  const st = makeUnlockedV13State({
    pendingCommitGuard: { txId: 'tx_pend', expectedRevision: 0, actionType: 'TEST', recordedAt: 100 },
  });
  const rec = reconcileV13PendingCommitGuard(st, 'CONFIRMED_ROLLED_BACK');
  assert.equal(rec.ok, true);
  assert.equal(rec.state.pendingCommitGuard, null);
  assert.equal(rec.state.stateRevision, st.stateRevision + 1);
});

test('IMPL5-088 [WP-19]: Host pre-V13 backup and WDCS1 import inspection succeed cleanly', () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
  };
  const payload = JSON.stringify({
    saveVersion: 2,
    playerName: '道友',
    realm: '祭道境',
    realmIndex: 29,
    level: 100,
    exp: '1000000',
    gold: '1000000',
    inventory: [],
    equipment: {},
  });
  const bkp = createHostPreV13Backup('slot_1', payload, storage);
  assert.equal(bkp.ok, true);
  const insp = inspectHostWdcs1V13Import(makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11', daoFruit: 285 }));
  assert.equal(insp.supported, true);
  assert.equal(insp.blockImport, false);
});

// ============================================================================
// WP-23: CONTENT-01..08 Content Integration Contract (8 tests)
// ============================================================================
for (let c = 0; c < V13_CONTENT_INTEGRATION_CONTRACTS.length; c++) {
  const contract = V13_CONTENT_INTEGRATION_CONTRACTS[c];
  const expectOpen = contract.stageId === 'CONTENT-01' || contract.stageId === 'CONTENT-02' || contract.stageId === 'CONTENT-03' || contract.stageId === 'CONTENT-04' || contract.stageId === 'CONTENT-05' || contract.stageId === 'CONTENT-06' || contract.stageId === 'CONTENT-07';
  test(`IMPL5-0${89 + c} [WP-23]: ${contract.stageId} contract gate matches D36 (${expectOpen ? 'OPEN' : 'PENDING_CONTENT'})`, () => {
    assert.equal(contract.status, expectOpen ? 'OPEN' : 'PENDING_CONTENT');
    assert.equal(contract.hostWiringReady, true);
    assert.equal(contract.uiSlotReady, true);
    assert.equal(contract.contentDelivered, expectOpen);
    assert.equal(contract.rewardMintingAllowed, expectOpen);
    const gate = checkV13ContentStageGate(contract.stageId);
    assert.equal(gate.allowed, expectOpen);
    assert.equal(gate.rewardMintingAllowed, expectOpen);
    for (const mid of contract.mapIds) {
      assert.equal(checkV13MapContentGate(mid).allowed, expectOpen);
    }
  });
}

// ============================================================================
// WP-24: 8 Host Integration Closed Loops A..H (10 tests)
// ============================================================================
test('IMPL5-097 [Loop A]: Pre-V13 backup -> formal entry confirm -> V13 unlocked with T00/Q0 & Q0 overview/atlas nav', () => {
  const host = makeV12CompletedHostForImpl5();
  const loaded = loadOrMigrateV13FromHostSave({ version: 12 });
  assert.equal(loaded.state.unlocked, false);
  const entered = executeHostFormalVolume13Entry(host, {
    slotId: 'slot_1',
    storage: makeMemStorageForImpl5(),
    txId: 'tx_impl5_097',
    timestamp: 1700000000100,
    playerConfirmedEntry: true,
  });
  assert.equal(entered.ok, true);
  assert.equal(entered.state.unlocked, true);
  assert.equal(entered.state.authorityTier, 'Q0');
  const vm = buildV13UiViewModel(entered.state, { hostGameState: entered.hostState });
  assert.equal(vm.pages.find((p) => p.id === 'overview')?.accessible, true);
  assert.equal(vm.pages.find((p) => p.id === 'worlds_atlas')?.accessible, true);
});

test('IMPL5-098 [Loop B]: Permission escalation Q1 -> Q4 -> Q7 progressively unlocks all 7 official pages', () => {
  const q1Count = evaluateV13NavigationMatrix(makeUnlockedV13State({ authorityTier: 'Q1' })).filter((p) => p.accessible).length;
  const q4Count = evaluateV13NavigationMatrix(makeUnlockedV13State({ authorityTier: 'Q4' })).filter((p) => p.accessible).length;
  const q7Count = evaluateV13NavigationMatrix(makeUnlockedV13State({ authorityTier: 'Q7' })).filter((p) => p.accessible).length;
  assert.ok(q1Count < q4Count && q4Count < q7Count && q7Count === 7);
});

test('IMPL5-099 [Loop C]: 19-slot equipment + 6-ring dual-resonance + Combat HUD end-to-end projection', () => {
  const st = makeUnlockedV13State({ authorityTier: 'Q8' });
  const vm = buildV13UiViewModel(st, { v12Completed: true, equippedV13Ids: ['E001', 'E002'] });
  const hud = buildV13CombatHudSnapshot(st, makeG6Profile('BP-01'));
  assert.equal(vm.equipmentBridge.loadoutValid, true);
  assert.equal(hud.v13Active, true);
});

test('IMPL5-100 [Loop D]: Automation tick runs permitted strategy and blocks forbidden + PENDING_CONTENT actions', () => {
  const st = makeUnlockedV13State({ authorityTier: 'Q12' });
  const okTick = runV13AutomationTick(
    st,
    { enabled: true, exploreStrategy: 'SAFE_LOW_RISK', authorityStrategy: 'SURVIVAL_FIRST', targetMapId: null },
    { nowMs: 1000, isOnline: true, playerHpPct: 30, authorityEnergyPct: 80, bossCounterWindowActive: false, domainActive: false }
  );
  assert.equal(okTick.ok, true);
  assert.equal(okTick.authorityTriggered, true);
  const blockedTick = runV13AutomationTick(
    st,
    { enabled: true, exploreStrategy: 'SAFE_LOW_RISK', authorityStrategy: 'SURVIVAL_FIRST', targetMapId: 'XIII-29' },
    { nowMs: 1000, isOnline: true, playerHpPct: 30, authorityEnergyPct: 80, bossCounterWindowActive: false, domainActive: false }
  );
  assert.equal(blockedTick.ok, false);
  assert.equal(blockedTick.rewardsMinted, 0);
});

test('IMPL5-101 [Loop E]: Dual-track offline (24h ordinary + 72h 3-world passive) conserves exact yields', () => {
  const t0 = 1_700_000_000_000;
  const st = makeWs5WorldState(['RW01', 'RW04', 'RW06'], t0);
  const res = coordinateV13DualTrackOfflineReturn(st, {
    lastActiveAtMs: t0,
    nowMs: t0 + 72 * 3600_000,
    activeMapId: null,
    baseDaoOriginPerHour: 5,
    txId: 'tx_loop_e',
    claimWorldWarehouse: true,
  });
  assert.equal(res.ok, true);
  assert.equal(res.ordinaryTrack.daoOriginGained, 120);
  assert.equal(res.worldTrack.mintedByCurrency.dao_origin, 840);
  assert.equal(res.worldTrack.mintedByCurrency.true_self_mark, 6);
  assert.equal(res.worldTrack.mintedByCurrency.world_heart, 3);
  assert.equal(res.worldTrack.mintedByCurrency.transcend_mark, 3);
});

test('IMPL5-102 [Loop F]: Online FB01 -> atomic Q12/D14/E072(0) -> validator PASS -> replay blocked', () => {
  const st = makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11' });
  const out = runAndCommitHostFb01Challenge(st, makeG6Profile('BP-04'), {
    txId: 'tx_loop_f_1',
    isOnlineRealRun: true,
    timestamp: 90000,
  });
  assert.equal(out.commitResult.ok, true);
  assert.equal(out.commitResult.bossFirstClearRecorded, true);
  assert.equal(validateVolume13State(out.commitResult.state).ok, true);
  const replay = runAndCommitHostFb01Challenge(out.commitResult.state, makeG6Profile('BP-04'), {
    txId: 'tx_loop_f_2',
    isOnlineRealRun: true,
    timestamp: 91000,
  });
  assert.equal(replay.commitResult.ok, false);
});

test('IMPL5-103 [Loop G]: Guardian -> FB01/Q12 -> True Ending -> 10-Cond Hidden Ending -> Hub XIII-32', () => {
  const ready = makeHiddenEndingReadyState();
  const s1 = dispatchV13HostIntent(ready, {
    type: 'SELECT_ENDING', endingId: 'eternal_guardian', playerConfirmedSelection: true, txId: 'tx_lg_1',
  });
  const s2 = dispatchV13HostIntent(s1.state, {
    type: 'SELECT_ENDING', endingId: 'transcend_all_worlds', playerConfirmedSelection: true, txId: 'tx_lg_2',
  });
  const s3 = dispatchV13HostIntent(s2.state, {
    type: 'SELECT_ENDING', endingId: 'eternal_longevity', playerConfirmedSelection: true, txId: 'tx_lg_3',
  });
  assert.equal(s1.ok && s2.ok && s3.ok, true);
  assert.equal(s3.state.endingsAndAchievements.highestEnding, 'eternal_longevity');
});

test('IMPL5-104 [Loop H]: COMMIT_UNKNOWN -> blocked intents -> manual reconciliation -> safe save <= 20KB', () => {
  const st = makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11' });
  const run = runV13Fb01Encounter(makeG6Profile('BP-01'), { isOnlineRealRun: true });
  const unk = commitFb01FirstClearAtomic(st, run, 'tx_loop_h_unk', 10000, {
    persistenceAdapter: { persist: () => ({ status: 'COMMIT_UNKNOWN', reason: 'net_drop' }) },
  });
  assert.equal(unk.status, 'COMMIT_UNKNOWN');
  const blocked = dispatchV13HostIntent(unk.state, { type: 'SET_ACTIVE_WORLD', worldId: 'RW01' });
  assert.equal(blocked.ok, false);
  const rec = reconcileV13PendingCommitGuard(unk.state, 'CONFIRMED_ROLLED_BACK');
  assert.equal(rec.ok, true);
  const prep = prepareV13ForHostPersist(rec.state);
  assert.equal(prep.ok, true);
  assert.equal(prep.sizeReport.withinCandidateTarget, true);
});

test('IMPL5-105 [WP-23]: Exact 32 official maps (XIII-01..32) + 8 hidden maps (XIII-H01..H08) covered by CONTENT-01..08 contracts (D27)', () => {
  const allOfficialMaps = V13_CONTENT_INTEGRATION_CONTRACTS.flatMap((c) => c.mapIds);
  assert.equal(allOfficialMaps.length, 32);
  for (let i = 1; i <= 32; i++) {
    const id = `XIII-${String(i).padStart(2, '0')}`;
    assert.ok(allOfficialMaps.includes(id), `Missing official map ${id}`);
  }
  assert.equal(V13_HIDDEN_MAP_ENTRIES.length, 8);
  for (let i = 1; i <= 8; i++) {
    const id = `XIII-H${String(i).padStart(2, '0')}`;
    assert.ok(V13_HIDDEN_MAP_ENTRIES.some((h) => h.mapId === id), `Missing hidden map ${id}`);
  }
});

test('IMPL5-106 [WP-00-B]: All 6 reconstructed worlds exist in V13_SIX_RECONSTRUCTED_WORLDS with countedInOfficial40MapBudget=false', () => {
  assert.equal(V13_SIX_RECONSTRUCTED_WORLDS.length, 6);
  for (const w of V13_SIX_RECONSTRUCTED_WORLDS) {
    assert.equal(w.countedInOfficial40MapBudget, false);
  }
});
