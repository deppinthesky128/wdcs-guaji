import test from 'node:test';
import assert from 'node:assert/strict';
import {
  runCh10R1LowResourceRouteCClosure,
  runD108Fb01RuntimeProvenanceAndPanelReconciliation,
} from './volume13';
import {
  auditFinal01RawArtifactBundle,
  runFinal01NegativeControlSuite,
  type Final01RawArtifactBundle,
} from './volume13/validation/v13Final01FourLayerAuditor';

function buildMinimalValidFinal01Bundle(): Final01RawArtifactBundle {
  const ledgerLines = ['tx_id,timestamp_ms,source,call_chain,resource,before_balance,delta,after_balance'];
  let bal = 1000;
  for (let i = 1; i <= 120; i++) {
    const delta = i % 2 === 0 ? -5 : 10;
    const after = bal + delta;
    ledgerLines.push(`TX-${i},${1700000000000 + i * 1000},test_src,test:chain,dao_origin,${bal},${delta},${after}`);
    bal = after;
  }

  const dailyLines = [
    'day,dao_origin_balance,primal_source_balance,time_crystal_balance,karma_shard_balance,void_essence_balance,true_self_mark_balance,world_heart_balance,transcend_mark_balance,copper_balance,milestones_paid,total_paid_events_cum',
  ];
  for (let d = 1; d <= 40; d++) {
    dailyLines.push(`${d},${d * 100},${d * 10},${d * 5},${d * 5},${d * 8},${d * 2},${d},${d},${d * 1000},${d === 20 ? 'MAINLINE' : ''},${d >= 20 ? 1 : 0}`);
  }

  const cmLines = ['boss_id,gear_tier,build_id,precombat_match_class,classified_from_outcome'];
  const builds = ['BP01', 'BP02', 'BP03', 'BP04', 'BP05', 'BP06'];
  for (let i = 0; i < 6; i++) {
    cmLines.push(`RB01,G1,${builds[i]},UNDERGEARED,false`);
  }
  for (let i = 6; i < 2562; i++) {
    cmLines.push(`BOSS_${i},G5,BP01,LEGAL_G5,false`);
  }

  const fbLines = ['buildClass,gearTier,presetId,inputRawDps,sheetHp,sheetDef,p5Reached,ttkSec'];
  const classes = [
    { cls: 'LEGAL_G6', tier: 'G6', ttk: 520 },
    { cls: 'LEGAL_G7', tier: 'G7', ttk: 410 },
    { cls: 'OFF_BUILD', tier: 'G6', ttk: 610 },
    { cls: 'UNDERGEARED', tier: 'G5', ttk: 0 },
  ];
  for (const c of classes) {
    for (const bp of builds) {
      fbLines.push(`${c.cls},${c.tier},${bp},120000,950000,45000,true,${c.ttk}`);
    }
  }

  const wbLines = ['world_id,gear_tier,preset_id,monotonic_hp15_passed'];
  for (let i = 0; i < 108; i++) {
    wbLines.push(`RW0${(i % 6) + 1},G7,BP01,true`);
  }

  const refundLines = ['scenario,resource,actual_refund'];
  for (let i = 0; i < 144; i++) {
    refundLines.push(`SC-${i},world_heart,${i < 89 ? 5 : 0}`);
  }

  const abLines = ['suiteId,round,orderIndex,target,exitCode,passed,wallMs'];
  for (const suite of ['B33-PERF', 'B34-PERF']) {
    for (let r = 1; r <= 10; r++) {
      abLines.push(`${suite},${r},1,parent,0,true,120`);
      abLines.push(`${suite},${r},2,current,0,true,118`);
    }
  }

  const uiProf = {
    independentRunFromLegalV12TrueEnding: true,
    desktopSaveReused: false,
    directStateInjectionUsed: false,
    totals: {
      nodesCompleted: 464,
      mainQuestsCompleted: 64,
      mapsCleared: 32,
      allChaptersReloadPersisted: true,
    },
    finalState: { realmStage: 'T12', authorityTier: 'Q12' },
    errors: { consoleErrors: [], pageErrors: [], localFailedRequests: [] },
  };

  const sixWorldProf = {
    allSixWs5: true,
    allSixWl2: true,
    allSixBossDefeated: true,
    allSixTechUnlocked: true,
    allSixWarehouseClaimed: true,
    allSixZeroDup: true,
    reload1Persisted: true,
    eternalLongevityPersisted: true,
    overflowPx: 0,
  };

  return {
    d143Worldview: {
      frozenCounts: {
        realmsLength: 30,
        totalMaps: 40,
        reconstructedWorlds: 6,
        totalNodes: 560,
        mainlineQuests: 64,
        sideQuests: 80,
        hiddenChains: 8,
        hiddenEvents: 48,
        repeatableEvents: 40,
        regularMonsters: 120,
        bosses: 61,
        daos: 9,
        fusions: 48,
        authorities: 7,
        domains: 3,
        equipment: 72,
        techniques: 36,
        skills: 27,
        steles: 13,
        trueSelfTrials: 6,
        builds: 6,
        endings: 3,
      },
      loreGuardrails: { passed: true },
    },
    d144EightChapterUi: { desktop: uiProf, mobile: uiProf },
    d145Progression: {
      q11T12AtomicVerified: true,
      q12OnlyViaFb01FirstClear: true,
      e072ActualPaid: 0,
      viableBuildsCount: 6,
    },
    d146LedgerCsv: ledgerLines.join('\n'),
    d146DailySimCsv: dailyLines.join('\n'),
    d146Budgets: {
      budgets: {
        mainline: { world_heart: 12 },
        full_collection: { world_heart: 75 },
      },
    },
    d147CombatMatrixCsv: cmLines.join('\n'),
    d147Fb01Csv: fbLines.join('\n'),
    d147WorldBossCsv: wbLines.join('\n'),
    d148HiddenAndEndings: {
      hiddenRealmsClearedCount: 8,
      branchedFromWp02Checkpoints: true,
      endingRoutes: {
        routeA: { passed: true },
        routeB: { passed: true },
        routeC: { passed: true },
      },
    },
    d149SixWorldUi: {
      desktop: sixWorldProf,
      mobile: sixWorldProf,
      viewportMatrix: [
        { width: 390, height: 844, overflowPx: 0 },
        { width: 412, height: 915, overflowPx: 0 },
        { width: 768, height: 1024, overflowPx: 0 },
        { width: 1024, height: 768, overflowPx: 0 },
        { width: 1280, height: 800, overflowPx: 0 },
        { width: 1440, height: 900, overflowPx: 0 },
      ],
    },
    d149SixWorldTimelineCsv: 'step,worldId,action\n1,RW01,start\n',
    d150SaveSafety: { allChecksPassed: true },
    d150RefundLedgerCsv: refundLines.join('\n'),
    d151GatesAndPerf: { thresholdsModified: false, allCoreGatesPassed: true },
    d151PerfAbCsv: abLines.join('\n'),
    policyFlags: {
      FINAL02Authorized: false,
      ReleaseAuthorized: false,
    },
    manifestCheck: { checkedCount: 20, mismatches: [], missingFiles: [] },
  };
}

test('Stage XIII-FINAL-01 D135: full resource event ledger populates timestampMs and callChain with 0 breaks', () => {
  const res = runCh10R1LowResourceRouteCClosure();
  assert.ok(res.resourceEventLedger.length > 500, `Expected >500 ledger events, got ${res.resourceEventLedger.length}`);
  assert.equal(res.singleRowErrors, 0);
  assert.equal(res.continuityGapCount, 0);
  assert.equal(res.startEndDeltaMismatchCount, 0);
  const missingTs = res.resourceEventLedger.filter((e) => !Number.isFinite(e.timestampMs) || (e.timestampMs ?? 0) <= 0).length;
  const missingCallChain = res.resourceEventLedger.filter((e) => !e.callChain || e.callChain.trim().length === 0).length;
  assert.equal(missingTs, 0, `Expected 0 missing timestampMs, got ${missingTs}`);
  assert.equal(missingCallChain, 0, `Expected 0 missing callChain, got ${missingCallChain}`);
});

test('Stage XIII-FINAL-01 D138: FB01 4 build classes x 6 presets (24 runs) populate inputRawDps/sheetHp/sheetDef/p5Reached', () => {
  const res = runD108Fb01RuntimeProvenanceAndPanelReconciliation();
  assert.equal(res.runs.length, 24, `Expected 24 FB01 runs, got ${res.runs.length}`);
  for (const r of res.runs) {
    assert.ok(typeof r.inputRawDps === 'number' && r.inputRawDps > 0, `Missing inputRawDps on ${r.buildTier}/${r.presetId}`);
    assert.ok(typeof r.sheetHp === 'number' && r.sheetHp > 0, `Missing sheetHp on ${r.buildTier}/${r.presetId}`);
    assert.ok(typeof r.sheetDef === 'number' && r.sheetDef > 0, `Missing sheetDef on ${r.buildTier}/${r.presetId}`);
    assert.equal(typeof r.p5Reached, 'boolean', `Missing boolean p5Reached on ${r.buildTier}/${r.presetId}`);
  }
  const g6Rows = res.runs.filter((r) => r.buildTier === 'G6');
  assert.equal(g6Rows.length, 6);
  for (const r of g6Rows) {
    assert.ok(r.ttkSec >= 420 && r.ttkSec <= 660, `G6 ${r.presetId} ttkSec=${r.ttkSec} outside [420, 660]`);
  }
});

test('Stage XIII-FINAL-01 D152: 4-layer raw-evidence auditor passes valid bundle and rejects 172/172 negative controls', () => {
  const validBundle = buildMinimalValidFinal01Bundle();
  const audit = auditFinal01RawArtifactBundle(validBundle);
  assert.equal(audit.passed, true, `Valid bundle failed audit: ${JSON.stringify(audit.failures)}`);
  assert.equal(audit.verdict, 'PASS');

  const neg = runFinal01NegativeControlSuite(validBundle);
  assert.ok(neg.totalControls >= 170, `Expected >=170 negative controls, got ${neg.totalControls}`);
  assert.equal(neg.failedControls, 0, `Failed negative controls: ${JSON.stringify(neg.rows.filter((r) => !r.rejected))}`);
  assert.equal(neg.allRejectedAsExpected, true);
});
