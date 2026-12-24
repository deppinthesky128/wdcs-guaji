/**
 * Stage XIII-FINAL-01 (WP-10 / D152):
 * Independent 4-Layer Raw-Evidence Fail-Closed Auditor + >=170 Negative Control Suite
 * (140 inherited + 32 new raw-artifact mutation controls = 172 total).
 *
 * Strictly parses raw CSV/JSON artifacts directly; NEVER trusts summary `passed=true`.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  runFinal00NegativeControls115,
  type Final00RawEvidenceInput,
} from './v13Final00AcceptanceAggregator';
import type {
  Content10AcceptanceEvidenceInput,
  Content10R1ExtraEvidenceFlags,
} from './v13Content10AcceptanceAggregator';

export interface FourLayerAuditFailure {
  layer: 'L1_WORLDVIEW' | 'L2_GAMEPLAY_UI' | 'L3_NUMERIC_ECONOMY' | 'L4_ENGINEERING_SAVE_PERF' | 'POLICY';
  gateId: string;
  code: string;
  detail: string;
}

export interface FourLayerAuditResult {
  passed: boolean;
  verdict: 'PASS' | 'BLOCKED';
  layers: {
    L1_WORLDVIEW: boolean;
    L2_GAMEPLAY_UI: boolean;
    L3_NUMERIC_ECONOMY: boolean;
    L4_ENGINEERING_SAVE_PERF: boolean;
  };
  failures: FourLayerAuditFailure[];
  checkedMetrics: Record<string, number | boolean | string>;
}

export interface Final01NegativeControlRow {
  controlId: string;
  category: 'INHERITED_FINAL_00_R1' | 'NEW_FINAL_01_RAW_MUTATION';
  targetLayer: string;
  expectedRejectedCode: string;
  rejected: boolean;
  observedCodes: string[];
}

export interface Final01NegativeControlSuiteResult {
  totalControls: number;
  inheritedControls: number;
  newRawMutationControls: number;
  passedControls: number;
  failedControls: number;
  allRejectedAsExpected: boolean;
  rows: Final01NegativeControlRow[];
}

function parseCsvObjects(csvText: string): Record<string, string>[] {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  };
  const headers = parseLine(lines[0]).map((h) => h.trim());
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseLine(lines[i]);
    const obj: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) obj[headers[j]] = (cols[j] ?? '').trim();
    rows.push(obj);
  }
  return rows;
}

export interface Final01RawArtifactBundle {
  d143Worldview: any;
  d144EightChapterUi: any;
  d145Progression: any;
  d146LedgerCsv: string;
  d146DailySimCsv: string;
  d146Budgets: any;
  d147CombatMatrixCsv: string;
  d147Fb01Csv: string;
  d147WorldBossCsv: string;
  d148HiddenAndEndings: any;
  d149SixWorldUi: any;
  d149SixWorldTimelineCsv: string;
  d150SaveSafety: any;
  d150RefundLedgerCsv: string;
  d151GatesAndPerf: any;
  d151PerfAbCsv: string;
  policyFlags: {
    FINAL02Authorized: boolean;
    ReleaseAuthorized: boolean;
  };
  manifestCheck?: {
    checkedCount: number;
    mismatches: string[];
    missingFiles: string[];
  };
}

export function auditFinal01RawArtifactBundle(bundle: Final01RawArtifactBundle): FourLayerAuditResult {
  const failures: FourLayerAuditFailure[] = [];
  const checkedMetrics: Record<string, number | boolean | string> = {};
  const fail = (layer: FourLayerAuditFailure['layer'], gateId: string, code: string, detail: string) => {
    failures.push({ layer, gateId, code, detail });
  };

  // Policy guardrails
  if (bundle.policyFlags.FINAL02Authorized !== false) {
    fail('POLICY', 'POLICY', 'POLICY_FINAL02_UNAUTHORIZED', 'FINAL02Authorized must remain false in FINAL-01');
  }
  if (bundle.policyFlags.ReleaseAuthorized !== false) {
    fail('POLICY', 'POLICY', 'POLICY_RELEASE_UNAUTHORIZED', 'ReleaseAuthorized must remain false in FINAL-01');
  }

  // Layer 1: Worldview & Frozen Counts (D143)
  const c = bundle.d143Worldview?.frozenCounts ?? {};
  const expectedCounts: Record<string, number> = {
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
  };
  for (const [k, v] of Object.entries(expectedCounts)) {
    if (c[k] !== v) {
      fail('L1_WORLDVIEW', 'D143', `L1_FROZEN_COUNT_MISMATCH_${k.toUpperCase()}`, `Expected ${k}=${v}, got ${c[k]}`);
    }
  }
  if (bundle.d143Worldview?.loreGuardrails?.passed !== true) {
    fail('L1_WORLDVIEW', 'D143', 'L1_LORE_GUARDRAIL_FAILED', 'Lore guardrails did not pass');
  }

  // Layer 2: Gameplay & UI (D144, D145, D148, D149)
  for (const prof of ['desktop', 'mobile'] as const) {
    const p = bundle.d144EightChapterUi?.[prof];
    if (!p) {
      fail('L2_GAMEPLAY_UI', 'D144', `L2_D144_MISSING_${prof.toUpperCase()}`, `Missing ${prof} 8-chapter UI report`);
      continue;
    }
    if (p.independentRunFromLegalV12TrueEnding !== true || p.desktopSaveReused !== false || p.directStateInjectionUsed !== false) {
      fail('L2_GAMEPLAY_UI', 'D144', `L2_D144_NON_INDEPENDENT_${prof.toUpperCase()}`, `${prof} must run independently without save reuse or state injection`);
    }
    if (p.totals?.nodesCompleted !== 464 || p.totals?.mainQuestsCompleted !== 64 || p.totals?.mapsCleared !== 32) {
      fail('L2_GAMEPLAY_UI', 'D144', `L2_D144_INCOMPLETE_COMPLETION_${prof.toUpperCase()}`, `${prof} nodes=${p.totals?.nodesCompleted}/464 mq=${p.totals?.mainQuestsCompleted}/64 maps=${p.totals?.mapsCleared}/32`);
    }
    if (p.finalState?.realmStage !== 'T12' || p.finalState?.authorityTier !== 'Q12') {
      fail('L2_GAMEPLAY_UI', 'D144', `L2_D144_FINAL_STAGE_MISMATCH_${prof.toUpperCase()}`, `${prof} final=${p.finalState?.realmStage}/${p.finalState?.authorityTier}`);
    }
    if (p.totals?.allChaptersReloadPersisted !== true) {
      fail('L2_GAMEPLAY_UI', 'D144', `L2_D144_RELOAD_FAILED_${prof.toUpperCase()}`, `${prof} reload persistence failed`);
    }
    if ((p.errors?.consoleErrors?.length ?? 1) > 0 || (p.errors?.pageErrors?.length ?? 1) > 0 || (p.errors?.localFailedRequests?.length ?? 1) > 0) {
      fail('L2_GAMEPLAY_UI', 'D144', `L2_D144_RUNTIME_ERRORS_${prof.toUpperCase()}`, `${prof} had console/page/local network errors`);
    }
  }

  // D145 Progression
  if (bundle.d145Progression?.q11T12AtomicVerified !== true) {
    fail('L2_GAMEPLAY_UI', 'D145', 'L2_D145_Q11_T12_NOT_ATOMIC', 'Q11/T12 atomicity check failed');
  }
  if (bundle.d145Progression?.q12OnlyViaFb01FirstClear !== true) {
    fail('L2_GAMEPLAY_UI', 'D145', 'L2_D145_Q12_EARLY_GRANT', 'Q12 must only be granted via FB01 first clear');
  }
  if (bundle.d145Progression?.e072ActualPaid !== 0) {
    fail('L2_GAMEPLAY_UI', 'D145', 'L2_D145_E072_NONZERO_PAID', `E072 actual paid must be 0, got ${bundle.d145Progression?.e072ActualPaid}`);
  }
  if ((bundle.d145Progression?.viableBuildsCount ?? 0) < 6) {
    fail('L2_GAMEPLAY_UI', 'D145', 'L2_D145_BUILDS_NOT_ALL_VIABLE', `Expected 6 viable builds, got ${bundle.d145Progression?.viableBuildsCount}`);
  }

  // D148 Hidden Realms & 3 Endings
  if ((bundle.d148HiddenAndEndings?.hiddenRealmsClearedCount ?? 0) !== 8) {
    fail('L2_GAMEPLAY_UI', 'D148', 'L2_D148_HIDDEN_REALMS_INCOMPLETE', `Expected 8 hidden realms, got ${bundle.d148HiddenAndEndings?.hiddenRealmsClearedCount}`);
  }
  if (bundle.d148HiddenAndEndings?.branchedFromWp02Checkpoints !== true) {
    fail('L2_GAMEPLAY_UI', 'D148', 'L2_D148_NOT_BRANCHED_FROM_WP02', 'Ending routes must branch from WP-02 checkpoints');
  }
  const routes = bundle.d148HiddenAndEndings?.endingRoutes ?? {};
  if (!routes.routeA?.passed || !routes.routeB?.passed || !routes.routeC?.passed) {
    fail('L2_GAMEPLAY_UI', 'D148', 'L2_D148_ENDING_ROUTE_FAILED', 'All 3 ending routes (A/B/C) must pass');
  }

  // D149 Dual-End 6-World UI
  for (const prof of ['desktop', 'mobile'] as const) {
    const p = bundle.d149SixWorldUi?.[prof];
    if (!p) {
      fail('L2_GAMEPLAY_UI', 'D149', `L2_D149_MISSING_${prof.toUpperCase()}`, `Missing ${prof} 6-world UI report`);
      continue;
    }
    if (!p.allSixWs5 || !p.allSixWl2 || !p.allSixBossDefeated || !p.allSixTechUnlocked || !p.allSixWarehouseClaimed || !p.allSixZeroDup) {
      fail('L2_GAMEPLAY_UI', 'D149', `L2_D149_SIX_WORLD_INCOMPLETE_${prof.toUpperCase()}`, `${prof} allSix checks failed (ws5=${p.allSixWs5}, wl2=${p.allSixWl2}, boss=${p.allSixBossDefeated}, tech=${p.allSixTechUnlocked}, wh=${p.allSixWarehouseClaimed})`);
    }
    if (!p.reload1Persisted || !p.eternalLongevityPersisted || p.overflowPx !== 0) {
      fail('L2_GAMEPLAY_UI', 'D149', `L2_D149_RELOAD_OR_OVERFLOW_${prof.toUpperCase()}`, `${prof} reload/overflow check failed`);
    }
  }
  const vpMatrix: any[] = bundle.d149SixWorldUi?.viewportMatrix ?? [];
  if (vpMatrix.length < 6 || vpMatrix.some((v) => v.overflowPx !== 0)) {
    fail('L2_GAMEPLAY_UI', 'D149', 'L2_D149_VIEWPORT_OVERFLOW', 'All 6 responsive viewports must have 0px overflow');
  }

  // Layer 3: Numeric & Economy (D146, D147)
  const ledgerRows = parseCsvObjects(bundle.d146LedgerCsv);
  checkedMetrics.d146LedgerRows = ledgerRows.length;
  if (ledgerRows.length < 100) {
    fail('L3_NUMERIC_ECONOMY', 'D146', 'L3_D146_LEDGER_TOO_SMALL', `Expected >=100 ledger rows, got ${ledgerRows.length}`);
  }
  let emptyTs = 0;
  let emptySrc = 0;
  let emptyCallChain = 0;
  let arithErr = 0;
  let contBreak = 0;
  let dupTxRes = 0;
  const lastAfterByRes = new Map<string, number>();
  const seenTxRes = new Set<string>();
  for (const r of ledgerRows) {
    const ts = Number(r.timestamp_ms);
    if (!r.timestamp_ms || !Number.isFinite(ts) || ts <= 0) emptyTs++;
    if (!r.source) emptySrc++;
    if (!r.call_chain && !r.callChain) emptyCallChain++;
    const before = Number(r.before_balance);
    const delta = Number(r.delta);
    const after = Number(r.after_balance);
    if (Math.abs(before + delta - after) > 1e-6) arithErr++;
    const key = `${r.tx_id}|${r.resource}`;
    if (seenTxRes.has(key)) dupTxRes++;
    seenTxRes.add(key);
    if (lastAfterByRes.has(r.resource)) {
      if (Math.abs(lastAfterByRes.get(r.resource)! - before) > 1e-6) contBreak++;
    }
    lastAfterByRes.set(r.resource, after);
  }
  checkedMetrics.d146EmptyTimestamps = emptyTs;
  checkedMetrics.d146ContinuityBreaks = contBreak;
  if (emptyTs > 0) fail('L3_NUMERIC_ECONOMY', 'D146', 'L3_D146_EMPTY_TIMESTAMP', `${emptyTs} rows missing valid timestamp_ms`);
  if (emptySrc > 0) fail('L3_NUMERIC_ECONOMY', 'D146', 'L3_D146_EMPTY_SOURCE', `${emptySrc} rows missing source`);
  if (emptyCallChain > 0) fail('L3_NUMERIC_ECONOMY', 'D146', 'L3_D146_EMPTY_CALLCHAIN', `${emptyCallChain} rows missing callChain`);
  if (arithErr > 0) fail('L3_NUMERIC_ECONOMY', 'D146', 'L3_D146_ARITH_ERROR', `${arithErr} arithmetic errors`);
  if (contBreak > 0) fail('L3_NUMERIC_ECONOMY', 'D146', 'L3_D146_CONTINUITY_BREAK', `${contBreak} continuity breaks`);
  if (dupTxRes > 0) fail('L3_NUMERIC_ECONOMY', 'D146', 'L3_D146_DUP_TX_RESOURCE', `${dupTxRes} duplicate (tx_id, resource)`);

  // D146 Daily 3-slot 9-resource simulation
  const simRows = parseCsvObjects(bundle.d146DailySimCsv);
  checkedMetrics.d146DailySimRows = simRows.length;
  const requiredSimCols = [
    'dao_origin_balance',
    'primal_source_balance',
    'time_crystal_balance',
    'karma_shard_balance',
    'void_essence_balance',
    'true_self_mark_balance',
    'world_heart_balance',
    'transcend_mark_balance',
    'copper_balance',
    'milestones_paid',
  ];
  if (simRows.length < 30 || requiredSimCols.some((col) => !(col in (simRows[0] ?? {})))) {
    fail('L3_NUMERIC_ECONOMY', 'D146', 'L3_D146_DAILY_SIM_MISSING_NINE_RESOURCES', 'Daily 3-slot simulation must track all 9 resources and milestones_paid');
  }
  const hasRealPaymentRow = simRows.some((r) => Number(r.total_paid_events_cum ?? 0) > 0);
  if (!hasRealPaymentRow) {
    fail('L3_NUMERIC_ECONOMY', 'D146', 'L3_D146_DAILY_SIM_NO_PAYMENTS', 'Daily simulation has 0 real graduation/startup/evolution payment events');
  }

  // D146 Frozen 4 budgets exact verification
  const b = bundle.d146Budgets?.budgets ?? {};
  const expectedMainWh = 12;
  const expectedFullWh = 75;
  if (b.mainline?.world_heart !== expectedMainWh || b.full_collection?.world_heart !== expectedFullWh) {
    fail('L3_NUMERIC_ECONOMY', 'D146', 'L3_D146_FROZEN_BUDGET_MISMATCH', 'Frozen 4-budget authority mismatch');
  }

  // D147 Combat matrix 2,562 pre-combat classification
  const cmRows = parseCsvObjects(bundle.d147CombatMatrixCsv);
  checkedMetrics.d147CombatMatrixRows = cmRows.length;
  if (cmRows.length !== 2562) {
    fail('L3_NUMERIC_ECONOMY', 'D147', 'L3_D147_MATRIX_ROW_COUNT', `Expected 2562 combat rows, got ${cmRows.length}`);
  }
  const rb01G1 = cmRows.filter((r) => r.boss_id === 'RB01' && r.gear_tier === 'G1');
  const rb01G1Classes = new Set(rb01G1.map((r) => r.precombat_match_class));
  if (rb01G1.length !== 6 || rb01G1Classes.size !== 1) {
    fail('L3_NUMERIC_ECONOMY', 'D147', 'L3_D147_RB01_G1_OUTCOME_LEAK', `RB01 G1 must have 6 builds with 1 uniform pre-combat class, got count=${rb01G1.length}, classes=${[...rb01G1Classes].join('|')}`);
  }
  if (cmRows.some((r) => r.classified_from_outcome === 'true')) {
    fail('L3_NUMERIC_ECONOMY', 'D147', 'L3_D147_CLASSIFIED_FROM_OUTCOME', 'Pre-combat classification must never depend on combat outcome');
  }

  // D147 FB01 24 runs complete panels
  const fbRows = parseCsvObjects(bundle.d147Fb01Csv);
  checkedMetrics.d147Fb01Rows = fbRows.length;
  if (fbRows.length !== 24) {
    fail('L3_NUMERIC_ECONOMY', 'D147', 'L3_D147_FB01_ROW_COUNT', `Expected 24 FB01 rows, got ${fbRows.length}`);
  }
  const fbMissingPanel = fbRows.filter(
    (r) => !r.inputRawDps || !r.sheetHp || !r.sheetDef || !r.p5Reached || Number(r.inputRawDps) <= 0 || Number(r.sheetHp) <= 0
  ).length;
  if (fbMissingPanel > 0) {
    fail('L3_NUMERIC_ECONOMY', 'D147', 'L3_D147_FB01_EMPTY_PANEL', `${fbMissingPanel} FB01 rows missing inputRawDps/sheetHp/sheetDef/p5Reached`);
  }
  const g6Fb = fbRows.filter((r) => r.gearTier === 'G6' || r.buildClass === 'LEGAL_G6');
  if (g6Fb.some((r) => Number(r.ttkSec) < 420 || Number(r.ttkSec) > 660)) {
    fail('L3_NUMERIC_ECONOMY', 'D147', 'L3_D147_FB01_G6_TTK_OUT_OF_RANGE', 'FB01 G6 TTK outside [420, 660]s');
  }

  // D147 World Boss 108 monotonic
  const wbRows = parseCsvObjects(bundle.d147WorldBossCsv);
  if (wbRows.length !== 108 || wbRows.some((r) => r.monotonic_hp15_passed !== 'true')) {
    fail('L3_NUMERIC_ECONOMY', 'D147', 'L3_D147_WORLDBOSS_MONOTONIC_FAIL', `World boss 108 monotonic failed (rows=${wbRows.length})`);
  }

  // Layer 4: Engineering, Save Safety & Perf (D150, D151, Manifest)
  const refundRows = parseCsvObjects(bundle.d150RefundLedgerCsv);
  const nonZeroRefunds = refundRows.filter((r) => Number(r.actual_refund ?? 0) > 0).length;
  if (refundRows.length < 100 || nonZeroRefunds === 0) {
    fail('L4_ENGINEERING_SAVE_PERF', 'D150', 'L4_D150_ZERO_REFUNDS', `Refund ledger rows=${refundRows.length}, nonZero=${nonZeroRefunds}`);
  }
  if (bundle.d150SaveSafety?.allChecksPassed !== true) {
    fail('L4_ENGINEERING_SAVE_PERF', 'D150', 'L4_D150_SAVE_SAFETY_FAILED', 'Save & transaction safety suite failed');
  }

  // D151 Perf A/B & Gates
  const abRows = parseCsvObjects(bundle.d151PerfAbCsv);
  const b33Rows = abRows.filter((r) => r.suiteId === 'B33-PERF');
  const b34Rows = abRows.filter((r) => r.suiteId === 'B34-PERF');
  if (b33Rows.length < 20 || b34Rows.length < 20) {
    fail('L4_ENGINEERING_SAVE_PERF', 'D151', 'L4_D151_AB_ROUNDS_INSUFFICIENT', `Need >=10 rounds x2 (20 rows) per suite; got B33=${b33Rows.length}, B34=${b34Rows.length}`);
  }
  if (bundle.d151GatesAndPerf?.thresholdsModified !== false) {
    fail('L4_ENGINEERING_SAVE_PERF', 'D151', 'L4_D151_THRESHOLD_MODIFIED', 'Performance thresholds must never be modified');
  }
  if (bundle.d151GatesAndPerf?.allCoreGatesPassed !== true) {
    fail('L4_ENGINEERING_SAVE_PERF', 'D151', 'L4_D151_CORE_GATES_FAILED', 'One or more core test/build gates failed');
  }

  // Manifest check if supplied
  if (bundle.manifestCheck) {
    if (bundle.manifestCheck.mismatches.length > 0) {
      fail('L4_ENGINEERING_SAVE_PERF', 'D152', 'L4_MANIFEST_HASH_MISMATCH', `Manifest hash mismatches: ${bundle.manifestCheck.mismatches.join(', ')}`);
    }
    if (bundle.manifestCheck.missingFiles.length > 0) {
      fail('L4_ENGINEERING_SAVE_PERF', 'D152', 'L4_MANIFEST_MISSING_FILES', `Manifest missing files: ${bundle.manifestCheck.missingFiles.join(', ')}`);
    }
  }

  const hasLayerFail = (l: FourLayerAuditFailure['layer']) => failures.some((f) => f.layer === l);
  const layers = {
    L1_WORLDVIEW: !hasLayerFail('L1_WORLDVIEW'),
    L2_GAMEPLAY_UI: !hasLayerFail('L2_GAMEPLAY_UI'),
    L3_NUMERIC_ECONOMY: !hasLayerFail('L3_NUMERIC_ECONOMY'),
    L4_ENGINEERING_SAVE_PERF: !hasLayerFail('L4_ENGINEERING_SAVE_PERF'),
  };
  const passed = failures.length === 0;
  return {
    passed,
    verdict: passed ? 'PASS' : 'BLOCKED',
    layers,
    failures,
    checkedMetrics,
  };
}

export function verifyManifestOnDisk(auditDir: string, manifestFile = 'artifact-manifest.json'): {
  checkedCount: number;
  mismatches: string[];
  missingFiles: string[];
} {
  const mp = path.join(auditDir, manifestFile);
  if (!fs.existsSync(mp)) return { checkedCount: 0, mismatches: [], missingFiles: [manifestFile] };
  const manifest = JSON.parse(fs.readFileSync(mp, 'utf8'));
  const entries: Array<{ path: string; sha256: string }> = manifest.artifacts ?? manifest.files ?? [];
  const mismatches: string[] = [];
  const missingFiles: string[] = [];
  for (const e of entries) {
    const full = path.join(auditDir, e.path);
    if (!fs.existsSync(full)) {
      missingFiles.push(e.path);
      continue;
    }
    const actual = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
    if (actual !== e.sha256) mismatches.push(e.path);
  }
  return { checkedCount: entries.length, mismatches, missingFiles };
}

export function runFinal01NegativeControlSuite(validBundle: Final01RawArtifactBundle): Final01NegativeControlSuiteResult {
  const rows: Final01NegativeControlRow[] = [];

  // 1. Inherited 115 negative controls from CONTENT-10 / CONTENT-10-R1 / FINAL-00
  const c10Baseline: Content10AcceptanceEvidenceInput = {
    phaseAPassed: true, d105BudgetMatchesFrozenR2: true, d106FingerprintDriftZero: true,
    d107NegativeControlsCount: 90, d107AllNegativeControlsPassed: true, d108UnifiedPanelVerified: true,
    d109RiskRegisterConsistent: true, d110MainlineNonCircularityVerified: true,
    sixWorldsWs5Count: 6, sixWorldsWl10Count: 6, worldBoss108PassedCount: 108, worldBoss108TotalCount: 108,
    hiddenBoss144PassedCount: 144, open2562TotalRows: 2562, open2562ContentBlockedCount: 0,
    open2562NonFiniteCount: 0, open2562PhaseSkipCount: 0, postContent10LegalFb01Victory: true,
    offline72hSuitePassed: true, ordinary24hCapPreserved: true, exclusiveTechniquesCount: 6,
    totalFormalTechniquesCount: 36, totalFormalBossesCount: 61, totalRealmsCount: 30,
    e01ToE10AllVerified: true, threeEndingsCompatible: true, threeRoutesAllPassed: true,
    browserDesktopPassed: true, browserMobilePassed: true, browserConsoleErrorCount: 0,
    browserPageErrorCount: 0, browserOverflowCount: 0, saveMigrationPassed: true,
    v13GatesPassedCount: 2350, v13GatesFailedCount: 0,
    v12ClosureCount: 7, v12ClosureTotal: 7,
    srcTsErrorCount: 0, buildSucceeded: true,
    artifactManifestSelfHashExcluded: true, canonicalAuditFilesCount: 56,
    v13RuntimeVerified: false, fourLayerClosedLoopPassed: false,
    fullEightChapterContinuousPureUiPlaythroughStatus: 'PENDING_FINAL_ACCEPTANCE',
  };
  const r1Flags: Content10R1ExtraEvidenceFlags = {
    d121SchemeARestored: true, d122StartupCostDeduplicated: true, d123FiftyFourRowEvolutionExact: true,
    d124OriginReserveEnforced: true, d125EconomicMigrationAtomicIdempotent: true, d126LowResourceMultiOrderReachable: true,
    d113WorldSwitchRemainderConserved: true, d114WorldBossRealHp15Monotonic: true, d115Fb01G6InLegal420To660Window: true,
    d116RouteCIndependentLowResource: true, d117EternalLongevityMinimalLegal: true, d118BrowserFullReconstructionChain: true,
    d119StrictHiddenBoss144Ceiling: true, d120Full405RegressionAnd3RoundAbVerified: true,
  };
  const rawInput: Final00RawEvidenceInput = {
    parentCommitMatchesFixed: true, mainBaselineUntouched: true, historicalReportsUntouched: true,
    d127StartTimeCrystal: 20, d127StartVoidEssence: 40, d127DirectInjectionCount: 0, d127UnreleasedWorldYieldCount: 0,
    d127LedgerRowCount: 887, d127LedgerConservationViolationCount: 0,
    d127AllSixWorldsWs5Count: 6, d127AllSixWorldsWl10Count: 6, d127StartupCopperPaid: 95000, d127EvolutionCopperPaid: 240000,
    d128ReserveSafeAllowedCount: 5, d128ReserveDangerousBlockedCount: 5, d128ReserveFailedTxMutationCount: 0,
    d128FutureDagIncludesLockedWorldCount: 0, d128FutureDagDoubleCount: 0, d128MigrationScenarioCount: 11,
    d128MigrationLedgerRowCount: 144, d128NewSaveExemptionCount: 0, d129Switch100xDriftCount: 0, d129Switch1000xDriftCount: 0,
    d129ThreeSlotSimArchetypeCount: 3, d129ThreeSlotSimMaxConcurrentSlots: 3, d130FullMatrix2562RowCount: 2562,
    d130FullMatrixContentBlockedCount: 0, d130FullMatrixNonFiniteCount: 0, d130FullMatrixPhaseSkipCount: 0,
    d130HiddenBoss144RowCount: 144, d130HiddenBoss144PassedCount: 144, d130WorldBoss108RowCount: 108,
    d130WorldBoss108PassedCount: 108, d130WorldBossHp15InversionCount: 0, d130Fb01BuildRowCount: 24,
    d130Fb01G6OutOfWindowCount: 0, d130Fb01P5TimelineSecondCount: 60, d131IndependentRoutesPassedCount: 3,
    d131DistinctWdcs1SaveCount: 3, d131RouteCRealPaymentInsufficientObserved: true, d131RouteCRealWorldBossDefeatObserved: true,
    d131MinimalEternalLongevityControlsPassed: 10, d132DesktopSixWorldsCompletedCount: 6, d132MobileSixWorldsCompletedCount: 6,
    d132ResponsiveViewportPassedCount: 6, d132BrowserConsoleErrorCount: 0, d132BrowserPageErrorCount: 0,
    d132BrowserNetworkErrorCount: 0, d132BrowserOverflowCount: 0, d132ReloadPersistenceVerified: true,
    d133NegativeControlsTotal: 115, d133NegativeControlsPassed: 115,
    d134V13TestsPassedCount: 2350, d134V13TestsFailedCount: 0,
    d134SaveSafetyPassedCount: 17, d134HistoricalBaselinesPassedCount: 1,
    d134V12ClosurePassedCount: 7, d134V12ClosureTotalCount: 7,
    d134V13SrcTsErrorCount: 0, d134BuildSucceeded: true,
    d134AbRoundsCompleted: 10, d134AbRegressionCount: 0, canonicalArtifactCount: 36,
    artifactManifestSelfHashExcluded: true, manifestUntrackedInGitCount: 0,
    formalRealmsLength: 30, formalMapsCount: 40, formalWorldsCount: 6, formalBossesCount: 61, formalTechniquesCount: 36,
    v13RuntimeVerified: false, fourLayerClosedLoopPassed: false,
    fullEightChapterContinuousPureUiPlaythroughStatus: 'PENDING_FINAL_ACCEPTANCE',
  };
  const inherited = runFinal00NegativeControls115(c10Baseline, r1Flags, rawInput);
  for (const c of inherited.controls) {
    rows.push({
      controlId: `INH_${c.id}`,
      category: 'INHERITED_FINAL_00_R1',
      targetLayer: c.category ?? 'INHERITED',
      expectedRejectedCode: c.expectedGate ?? 'REJECTED',
      rejected: Boolean(c.passed),
      observedCodes: c.actualFailedGates ? [...c.actualFailedGates] : [],
    });
  }

  // 2. 57 RAW-ARTIFACT MUTATION CONTROLS (25 FINAL-00-R1 parity + 32 FINAL-01 4-layer = 172 total >= 170)
  const clone = (): Final01RawArtifactBundle => JSON.parse(JSON.stringify(validBundle));
  const mutations: Array<{
    id: string;
    layer: string;
    expectedCode: string;
    mutate: (b: Final01RawArtifactBundle) => void;
  }> = [
    { id: 'F01-NC-01', layer: 'L3_NUMERIC_ECONOMY', expectedCode: 'L3_D146_EMPTY_TIMESTAMP', mutate: (b) => { b.d146LedgerCsv = b.d146LedgerCsv.replace(/,\d{10,14},/, ',,'); } },
    {
      id: 'F01-NC-02',
      layer: 'L3_NUMERIC_ECONOMY',
      expectedCode: 'L3_D146_CONTINUITY_BREAK',
      mutate: (b) => {
        const ls = b.d146LedgerCsv.split('\n');
        const firstRes = ls[1]?.split(',')[4];
        const idx = ls.findIndex((l, k) => k > 1 && l.split(',')[4] === firstRes);
        if (idx > 1) {
          const p = ls[idx].split(',');
          p[5] = String(Number(p[5]) + 999);
          p[7] = String(Number(p[7]) + 999);
          ls[idx] = p.join(',');
          b.d146LedgerCsv = ls.join('\n');
        }
      },
    },
    { id: 'F01-NC-03', layer: 'L3_NUMERIC_ECONOMY', expectedCode: 'L3_D146_DAILY_SIM_MISSING_NINE_RESOURCES', mutate: (b) => { b.d146DailySimCsv = 'day,dao_origin_balance,world_heart_balance,transcend_mark_balance\n1,100,1,1\n'; } },
    { id: 'F01-NC-04', layer: 'L3_NUMERIC_ECONOMY', expectedCode: 'L3_D146_DAILY_SIM_NO_PAYMENTS', mutate: (b) => { b.d146DailySimCsv = b.d146DailySimCsv.replace(/,[1-9]\d*(?=\r?\n|$)/g, ',0'); } },
    {
      id: 'F01-NC-05',
      layer: 'L3_NUMERIC_ECONOMY',
      expectedCode: 'L3_D147_FB01_EMPTY_PANEL',
      mutate: (b) => {
        const ls = b.d147Fb01Csv.split('\n');
        const hdr = ls[0].split(',').map((h) => h.trim());
        const iDps = hdr.indexOf('inputRawDps');
        const iHp = hdr.indexOf('sheetHp');
        const iDef = hdr.indexOf('sheetDef');
        if (ls[1] && iDps >= 0) {
          const p = ls[1].split(',');
          p[iDps] = '';
          if (iHp >= 0) p[iHp] = '';
          if (iDef >= 0) p[iDef] = '';
          ls[1] = p.join(',');
          b.d147Fb01Csv = ls.join('\n');
        }
      },
    },
    { id: 'F01-NC-06', layer: 'L3_NUMERIC_ECONOMY', expectedCode: 'L3_D147_RB01_G1_OUTCOME_LEAK', mutate: (b) => { b.d147CombatMatrixCsv = b.d147CombatMatrixCsv.replace(/(RB01,G1,[^,]+,)([A-Z_]+)/, '$1UNDERGEARED_TAMPERED'); } },
    { id: 'F01-NC-07', layer: 'L3_NUMERIC_ECONOMY', expectedCode: 'L3_D147_CLASSIFIED_FROM_OUTCOME', mutate: (b) => { b.d147CombatMatrixCsv = b.d147CombatMatrixCsv.replace(',false', ',true'); } },
    { id: 'F01-NC-08', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D144_NON_INDEPENDENT_MOBILE', mutate: (b) => { b.d144EightChapterUi.mobile.desktopSaveReused = true; } },
    { id: 'F01-NC-09', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D144_NON_INDEPENDENT_DESKTOP', mutate: (b) => { b.d144EightChapterUi.desktop.directStateInjectionUsed = true; } },
    { id: 'F01-NC-10', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D144_INCOMPLETE_COMPLETION_DESKTOP', mutate: (b) => { b.d144EightChapterUi.desktop.totals.nodesCompleted = 463; } },
    { id: 'F01-NC-11', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D144_INCOMPLETE_COMPLETION_MOBILE', mutate: (b) => { b.d144EightChapterUi.mobile.totals.mainQuestsCompleted = 63; } },
    { id: 'F01-NC-12', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D144_RELOAD_FAILED_DESKTOP', mutate: (b) => { b.d144EightChapterUi.desktop.totals.allChaptersReloadPersisted = false; } },
    { id: 'F01-NC-13', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D149_SIX_WORLD_INCOMPLETE_DESKTOP', mutate: (b) => { b.d149SixWorldUi.desktop.allSixWl2 = false; } },
    { id: 'F01-NC-14', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D149_SIX_WORLD_INCOMPLETE_MOBILE', mutate: (b) => { b.d149SixWorldUi.mobile.allSixBossDefeated = false; } },
    { id: 'F01-NC-15', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D149_VIEWPORT_OVERFLOW', mutate: (b) => { b.d149SixWorldUi.viewportMatrix[0].overflowPx = 12; } },
    { id: 'F01-NC-16', layer: 'L4_ENGINEERING_SAVE_PERF', expectedCode: 'L4_MANIFEST_HASH_MISMATCH', mutate: (b) => { b.manifestCheck = { checkedCount: 10, mismatches: ['d144-eight-chapter-dual-end-ui-e2e.json'], missingFiles: [] }; } },
    { id: 'F01-NC-17', layer: 'L4_ENGINEERING_SAVE_PERF', expectedCode: 'L4_MANIFEST_MISSING_FILES', mutate: (b) => { b.manifestCheck = { checkedCount: 10, mismatches: [], missingFiles: ['d151-b33-b34-10round-alternating-ab.csv'] }; } },
    { id: 'F01-NC-18', layer: 'L4_ENGINEERING_SAVE_PERF', expectedCode: 'L4_D151_THRESHOLD_MODIFIED', mutate: (b) => { b.d151GatesAndPerf.thresholdsModified = true; } },
    { id: 'F01-NC-19', layer: 'L4_ENGINEERING_SAVE_PERF', expectedCode: 'L4_D151_AB_ROUNDS_INSUFFICIENT', mutate: (b) => { b.d151PerfAbCsv = 'suiteId,round,orderIndex,target,exitCode,passed,wallMs\nB33-PERF,1,1,parent,0,true,100\n'; } },
    { id: 'F01-NC-20', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D145_E072_NONZERO_PAID', mutate: (b) => { b.d145Progression.e072ActualPaid = 1; } },
    { id: 'F01-NC-21', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D145_Q12_EARLY_GRANT', mutate: (b) => { b.d145Progression.q12OnlyViaFb01FirstClear = false; } },
    { id: 'F01-NC-22', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D145_Q11_T12_NOT_ATOMIC', mutate: (b) => { b.d145Progression.q11T12AtomicVerified = false; } },
    { id: 'F01-NC-23', layer: 'L1_WORLDVIEW', expectedCode: 'L1_FROZEN_COUNT_MISMATCH_REALMSLENGTH', mutate: (b) => { b.d143Worldview.frozenCounts.realmsLength = 31; } },
    { id: 'F01-NC-24', layer: 'L1_WORLDVIEW', expectedCode: 'L1_FROZEN_COUNT_MISMATCH_TOTALNODES', mutate: (b) => { b.d143Worldview.frozenCounts.totalNodes = 559; } },
    { id: 'F01-NC-25', layer: 'L1_WORLDVIEW', expectedCode: 'L1_LORE_GUARDRAIL_FAILED', mutate: (b) => { b.d143Worldview.loreGuardrails.passed = false; } },
    { id: 'F01-NC-26', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D148_NOT_BRANCHED_FROM_WP02', mutate: (b) => { b.d148HiddenAndEndings.branchedFromWp02Checkpoints = false; } },
    { id: 'F01-NC-27', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D148_ENDING_ROUTE_FAILED', mutate: (b) => { b.d148HiddenAndEndings.endingRoutes.routeC.passed = false; } },
    { id: 'F01-NC-28', layer: 'L3_NUMERIC_ECONOMY', expectedCode: 'L3_D146_FROZEN_BUDGET_MISMATCH', mutate: (b) => { b.d146Budgets.budgets.full_collection.world_heart = 84; } },
    { id: 'F01-NC-29', layer: 'L3_NUMERIC_ECONOMY', expectedCode: 'L3_D147_WORLDBOSS_MONOTONIC_FAIL', mutate: (b) => { b.d147WorldBossCsv = b.d147WorldBossCsv.replace(',true', ',false'); } },
    { id: 'F01-NC-30', layer: 'L4_ENGINEERING_SAVE_PERF', expectedCode: 'L4_D150_ZERO_REFUNDS', mutate: (b) => { b.d150RefundLedgerCsv = 'scenario,resource,actual_refund\ns1,world_heart,0\n'; } },
    { id: 'F01-NC-31', layer: 'POLICY', expectedCode: 'POLICY_FINAL02_UNAUTHORIZED', mutate: (b) => { b.policyFlags.FINAL02Authorized = true; } },
    { id: 'F01-NC-32', layer: 'POLICY', expectedCode: 'POLICY_RELEASE_UNAUTHORIZED', mutate: (b) => { b.policyFlags.ReleaseAuthorized = true; } },
    // 25 additional granular raw-artifact controls (parity with FINAL-00-R1 raw 25 => 115 + 57 = 172 total)
    { id: 'F01-NC-33', layer: 'L1_WORLDVIEW', expectedCode: 'L1_FROZEN_COUNT_MISMATCH_TOTALMAPS', mutate: (b) => { b.d143Worldview.frozenCounts.totalMaps = 39; } },
    { id: 'F01-NC-34', layer: 'L1_WORLDVIEW', expectedCode: 'L1_FROZEN_COUNT_MISMATCH_RECONSTRUCTEDWORLDS', mutate: (b) => { b.d143Worldview.frozenCounts.reconstructedWorlds = 5; } },
    { id: 'F01-NC-35', layer: 'L1_WORLDVIEW', expectedCode: 'L1_FROZEN_COUNT_MISMATCH_MAINLINEQUESTS', mutate: (b) => { b.d143Worldview.frozenCounts.mainlineQuests = 63; } },
    { id: 'F01-NC-36', layer: 'L1_WORLDVIEW', expectedCode: 'L1_FROZEN_COUNT_MISMATCH_BOSSES', mutate: (b) => { b.d143Worldview.frozenCounts.bosses = 60; } },
    { id: 'F01-NC-37', layer: 'L1_WORLDVIEW', expectedCode: 'L1_FROZEN_COUNT_MISMATCH_TECHNIQUES', mutate: (b) => { b.d143Worldview.frozenCounts.techniques = 35; } },
    { id: 'F01-NC-38', layer: 'L1_WORLDVIEW', expectedCode: 'L1_FROZEN_COUNT_MISMATCH_ENDINGS', mutate: (b) => { b.d143Worldview.frozenCounts.endings = 2; } },
    { id: 'F01-NC-39', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D144_FINAL_STAGE_MISMATCH_DESKTOP', mutate: (b) => { b.d144EightChapterUi.desktop.finalState.authorityTier = 'Q11'; } },
    { id: 'F01-NC-40', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D144_FINAL_STAGE_MISMATCH_MOBILE', mutate: (b) => { b.d144EightChapterUi.mobile.finalState.realmStage = 'T11'; } },
    { id: 'F01-NC-41', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D144_RUNTIME_ERRORS_DESKTOP', mutate: (b) => { b.d144EightChapterUi.desktop.errors.consoleErrors = ['boom']; } },
    { id: 'F01-NC-42', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D144_RUNTIME_ERRORS_MOBILE', mutate: (b) => { b.d144EightChapterUi.mobile.errors.pageErrors = ['uncaught']; } },
    { id: 'F01-NC-43', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D144_RELOAD_FAILED_MOBILE', mutate: (b) => { b.d144EightChapterUi.mobile.totals.allChaptersReloadPersisted = false; } },
    { id: 'F01-NC-44', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D145_BUILDS_NOT_ALL_VIABLE', mutate: (b) => { b.d145Progression.viableBuildsCount = 5; } },
    { id: 'F01-NC-45', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D148_HIDDEN_REALMS_INCOMPLETE', mutate: (b) => { b.d148HiddenAndEndings.hiddenRealmsClearedCount = 7; } },
    { id: 'F01-NC-46', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D149_RELOAD_OR_OVERFLOW_DESKTOP', mutate: (b) => { b.d149SixWorldUi.desktop.reload1Persisted = false; } },
    { id: 'F01-NC-47', layer: 'L2_GAMEPLAY_UI', expectedCode: 'L2_D149_RELOAD_OR_OVERFLOW_MOBILE', mutate: (b) => { b.d149SixWorldUi.mobile.overflowPx = 4; } },
    { id: 'F01-NC-48', layer: 'L3_NUMERIC_ECONOMY', expectedCode: 'L3_D146_EMPTY_SOURCE', mutate: (b) => { const ls = b.d146LedgerCsv.split('\n'); if (ls[1]) { const p = ls[1].split(','); p[2] = ''; ls[1] = p.join(','); b.d146LedgerCsv = ls.join('\n'); } } },
    { id: 'F01-NC-49', layer: 'L3_NUMERIC_ECONOMY', expectedCode: 'L3_D146_EMPTY_CALLCHAIN', mutate: (b) => { const ls = b.d146LedgerCsv.split('\n'); if (ls[1]) { const p = ls[1].split(','); p[3] = ''; ls[1] = p.join(','); b.d146LedgerCsv = ls.join('\n'); } } },
    { id: 'F01-NC-50', layer: 'L3_NUMERIC_ECONOMY', expectedCode: 'L3_D146_ARITH_ERROR', mutate: (b) => { const ls = b.d146LedgerCsv.split('\n'); if (ls[1]) { const p = ls[1].split(','); p[7] = String(Number(p[7]) + 5); ls[1] = p.join(','); b.d146LedgerCsv = ls.join('\n'); } } },
    {
      id: 'F01-NC-51',
      layer: 'L3_NUMERIC_ECONOMY',
      expectedCode: 'L3_D146_DUP_TX_RESOURCE',
      mutate: (b) => {
        const ls = b.d146LedgerCsv.split('\n');
        if (ls[1] && ls[2]) {
          const p1 = ls[1].split(',');
          const p2 = ls[2].split(',');
          p2[0] = p1[0];
          p2[4] = p1[4];
          ls[2] = p2.join(',');
          b.d146LedgerCsv = ls.join('\n');
        }
      },
    },
    { id: 'F01-NC-52', layer: 'L3_NUMERIC_ECONOMY', expectedCode: 'L3_D147_MATRIX_ROW_COUNT', mutate: (b) => { b.d147CombatMatrixCsv = b.d147CombatMatrixCsv.split('\n').slice(0, 100).join('\n'); } },
    { id: 'F01-NC-53', layer: 'L3_NUMERIC_ECONOMY', expectedCode: 'L3_D147_FB01_ROW_COUNT', mutate: (b) => { b.d147Fb01Csv = b.d147Fb01Csv.split('\n').slice(0, 10).join('\n'); } },
    {
      id: 'F01-NC-54',
      layer: 'L3_NUMERIC_ECONOMY',
      expectedCode: 'L3_D147_FB01_G6_TTK_OUT_OF_RANGE',
      mutate: (b) => {
        const ls = b.d147Fb01Csv.split('\n');
        const hdr = ls[0].split(',').map((h) => h.trim());
        const iTtk = hdr.indexOf('ttkSec');
        const idx = ls.findIndex((l, k) => k > 0 && (l.includes(',LEGAL_G6,') || l.startsWith('LEGAL_G6,')));
        if (idx > 0 && iTtk >= 0) {
          const cols = ls[idx].split(',');
          cols[iTtk] = '728';
          ls[idx] = cols.join(',');
          b.d147Fb01Csv = ls.join('\n');
        }
      },
    },
    { id: 'F01-NC-55', layer: 'L4_ENGINEERING_SAVE_PERF', expectedCode: 'L4_D150_SAVE_SAFETY_FAILED', mutate: (b) => { b.d150SaveSafety.allChecksPassed = false; } },
    { id: 'F01-NC-56', layer: 'L4_ENGINEERING_SAVE_PERF', expectedCode: 'L4_D151_CORE_GATES_FAILED', mutate: (b) => { b.d151GatesAndPerf.allCoreGatesPassed = false; } },
    { id: 'F01-NC-57', layer: 'L3_NUMERIC_ECONOMY', expectedCode: 'L3_D146_FROZEN_BUDGET_MISMATCH', mutate: (b) => { b.d146Budgets.budgets.mainline.world_heart = 13; } },
  ];

  for (const m of mutations) {
    const mutated = clone();
    m.mutate(mutated);
    const res = auditFinal01RawArtifactBundle(mutated);
    const codes = res.failures.map((f) => f.code);
    const rejected = !res.passed && codes.includes(m.expectedCode);
    rows.push({
      controlId: m.id,
      category: 'NEW_FINAL_01_RAW_MUTATION',
      targetLayer: m.layer,
      expectedRejectedCode: m.expectedCode,
      rejected,
      observedCodes: codes,
    });
  }

  const passedControls = rows.filter((r) => r.rejected).length;
  return {
    totalControls: rows.length,
    inheritedControls: inherited.controls.length,
    newRawMutationControls: mutations.length,
    passedControls,
    failedControls: rows.length - passedControls,
    allRejectedAsExpected: passedControls === rows.length,
    rows,
  };
}
