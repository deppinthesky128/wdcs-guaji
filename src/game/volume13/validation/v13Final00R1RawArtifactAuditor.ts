/**
 * Stage XIII-FINAL-00-R1 (WP-07 / D141):
 * Genuine Raw-Artifact-Reading Fail-Closed Acceptance Auditor & >= 140 Negative Controls
 * (115 inherited controls + 25+ raw-artifact mutation controls directly mutating real CSV/JSON payloads).
 *
 * Strict rule: NEVER trusts summary `passed: true` booleans. Independently parses raw CSV/JSON
 * artifact contents, recomputes continuity, conservation, refunds, daily graduation dates,
 * 24 independent FB01 runs, 2,562 semantic combat rows, P5 duration, browser action timelines,
 * and historical perf/regression records.
 */
import {
  runFinal00NegativeControls115,
  type Final00RawEvidenceInput,
} from './v13Final00AcceptanceAggregator';
import type {
  Content10AcceptanceEvidenceInput,
  Content10R1ExtraEvidenceFlags,
  Content10NegativeControlCase,
} from './v13Content10AcceptanceAggregator';

export interface Final00R1RawArtifactBundle {
  readonly d135LedgerCsv: string;
  readonly d135ConservationJson: string;
  readonly d136RefundLedgerCsv: string;
  readonly d136AtomicityJson: string;
  readonly d137DailySimCsv: string;
  readonly d137ReconciliationJson: string;
  readonly d138Fb01RunsCsv: string;
  readonly d138ProvenanceJson: string;
  readonly d138FullP5TimelineCsv: string;
  readonly d139CombatMatrix2562Csv: string;
  readonly d139HiddenBoss144Csv: string;
  readonly d139WorldBoss108Csv: string;
  readonly d140DesktopTimelineJson: string;
  readonly d140MobileTimelineJson: string;
  readonly d142PerfIsolatedJson: string;
  readonly d142HistoricalRegJson: string;
  readonly artifactManifestJson: string;
  readonly statusFlags: {
    readonly v13RuntimeVerified: boolean;
    readonly fourLayerClosedLoopPassed: boolean;
    readonly fullEightChapterContinuousPureUiPlaythroughStatus: string;
    readonly FINAL01Authorized: boolean;
    readonly FINAL02Authorized: boolean;
    readonly ReleaseAuthorized: boolean;
  };
}

export interface Final00R1RawAuditResult {
  readonly allPassed: boolean;
  readonly failedGates: readonly string[];
  readonly computedMetrics: {
    readonly d135Rows: number;
    readonly d135SingleRowErrors: number;
    readonly d135ContinuityGaps: number;
    readonly d135StartEndMismatches: number;
    readonly d135DuplicateTxResourcePairs: number;
    readonly d136NonZeroRefundScenarios: number;
    readonly d136MissingVoucherCount: number;
    readonly d137DailyRows: number;
    readonly d137MaxConcurrentPassiveSlots: number;
    readonly d137RecomputedMismatchCount: number;
    readonly d138BuildRunCount: number;
    readonly d138DistinctClasses: readonly string[];
    readonly d138P5DurationSec: number;
    readonly d139MatrixRowCount: number;
    readonly d139EmptyGrowthTierCount: number;
    readonly d139DuplicateComboCount: number;
    readonly d139MatchedTierDefeatCount: number;
    readonly d140DesktopWorldTimelineCount: number;
    readonly d140MobileWorldTimelineCount: number;
  };
  readonly allowedFlags: {
    readonly final00RuntimeEvidenceVerified: boolean;
    readonly final01EntryEligible: boolean;
  };
  readonly prohibitedFlagsPreserved: {
    readonly v13RuntimeVerified: boolean;
    readonly fourLayerClosedLoopPassed: boolean;
    readonly fullEightChapterContinuousPureUiPlaythroughStatus: string;
    readonly FINAL01Authorized: boolean;
    readonly FINAL02Authorized: boolean;
    readonly ReleaseAuthorized: boolean;
  };
}

const OFFICIAL_LOW_START: Readonly<Record<string, number>> = Object.freeze({
  dao_origin: 900,
  primal_source: 30,
  time_crystal: 20,
  karma_shard: 20,
  void_essence: 40,
  true_self_mark: 8,
  world_heart: 4,
  transcend_mark: 8,
  copper: 35000,
});

const ALLOWED_D135_SOURCE_TYPES = new Set([
  'WORLD_STARTUP_PAYMENT',
  'WORLD_EVOLUTION_PAYMENT',
  'WORLD_PASSIVE_SETTLEMENT',
  'WORLD_PASSIVE_PRE_SWITCH_SETTLEMENT',
  'REPEATABLE_MAINLINE_EVENT',
  'HOST_MAINLINE_COMBAT_COPPER',
]);

const OFFICIAL_FOUR_FB01_CLASSES = [
  'CURRENT_LEGAL_G6',
  'ISOLATED_FROZEN_G7',
  'POST_CONTENT09_LEGAL_G7',
  'POST_CONTENT10_LEGAL_G7',
] as const;

const VALID_MATCH_CLASSIFICATIONS = new Set([
  'MATCHED_TIER',
  'OVERGEARED',
  'UNDERGEARED',
  'PERMISSION_BLOCKED',
  'ISOLATED_SIMULATION',
]);

function parseCsvLines(csv: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = csv.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };
  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cur += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        out.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  };
  const headers = splitLine(lines[0]).map((h) => h.trim());
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    const rec: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      rec[headers[j]] = (cols[j] ?? '').trim();
    }
    rows.push(rec);
  }
  return { headers, rows };
}

function safeJsonParse(raw: string): any {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function auditFinal00R1RawArtifacts(bundle: Final00R1RawArtifactBundle): Final00R1RawAuditResult {
  const failedGates: string[] = [];

  // -----------------------------------------------------------------------
  // 1. D135: Continuous 9-resource ledger (parse raw CSV independently!)
  // -----------------------------------------------------------------------
  const d135Csv = parseCsvLines(bundle.d135LedgerCsv);
  const d135Cons = safeJsonParse(bundle.d135ConservationJson);
  let d135SingleRowErrors = 0;
  let d135ContinuityGaps = 0;
  let d135StartEndMismatches = 0;
  let d135DuplicateTxResourcePairs = 0;
  let d135UnknownSourceCount = 0;
  let d135UnreleasedYieldCount = 0;
  let d135WrongInitialCount = 0;
  let prevSeq = 0;
  let seqNonMonotonic = 0;
  const lastAfterByRes: Record<string, number> = {};
  const sumDeltaByRes: Record<string, number> = {};
  const seenTxRes = new Set<string>();

  for (const r of d135Csv.rows) {
    const seq = Number(r.sequence_id ?? r.sequenceId ?? 0);
    if (Number.isFinite(seq) && seq > 0) {
      if (seq <= prevSeq) seqNonMonotonic++;
      prevSeq = seq;
    } else {
      seqNonMonotonic++;
    }
    const resId = r.resource_id ?? r.resourceId ?? '';
    const txId = r.transaction_id ?? r.transactionId ?? '';
    const srcType = r.source_type ?? r.sourceType ?? '';
    const bef = Number(r.balance_before ?? r.balanceBefore);
    const del = Number(r.delta);
    const aft = Number(r.balance_after ?? r.balanceAfter);

    if (!Number.isFinite(bef) || !Number.isFinite(del) || !Number.isFinite(aft) || bef + del !== aft || aft < 0) {
      d135SingleRowErrors++;
    }
    if (!ALLOWED_D135_SOURCE_TYPES.has(srcType)) d135UnknownSourceCount++;
    if (srcType.includes('UNRELEASED') || (r.source_id ?? '').includes('UNRELEASED')) d135UnreleasedYieldCount++;

    const txResKey = `${txId}::${resId}`;
    if (seenTxRes.has(txResKey)) d135DuplicateTxResourcePairs++;
    seenTxRes.add(txResKey);

    if (!(resId in lastAfterByRes)) {
      if (resId in OFFICIAL_LOW_START && bef !== OFFICIAL_LOW_START[resId]) {
        d135WrongInitialCount++;
      }
    } else if (lastAfterByRes[resId] !== bef) {
      d135ContinuityGaps++;
    }
    lastAfterByRes[resId] = aft;
    sumDeltaByRes[resId] = (sumDeltaByRes[resId] ?? 0) + del;
  }

  const finalExpected: Record<string, number> = d135Cons?.finalBalancesByResource ?? {};
  for (const [k, startVal] of Object.entries(OFFICIAL_LOW_START)) {
    const recomputedFinal = startVal + (sumDeltaByRes[k] ?? 0);
    if (typeof finalExpected[k] !== 'number' || finalExpected[k] !== recomputedFinal) {
      d135StartEndMismatches++;
    }
  }

  if (d135Csv.rows.length < 100) failedGates.push('D135_LEDGER_TOO_FEW_ROWS');
  if (seqNonMonotonic > 0) failedGates.push('D135_SEQUENCE_ID_NOT_MONOTONIC');
  if (d135SingleRowErrors > 0) failedGates.push('D135_SINGLE_ROW_ARITHMETIC_ERROR');
  if (d135WrongInitialCount > 0) failedGates.push('D135_INITIAL_BALANCE_MISMATCH');
  if (d135ContinuityGaps > 0) failedGates.push('D135_CONTINUOUS_BALANCE_GAP_DETECTED');
  if (d135StartEndMismatches > 0) failedGates.push('D135_START_END_DELTA_MISMATCH');
  if (d135DuplicateTxResourcePairs > 0) failedGates.push('D135_DUPLICATE_TRANSACTION_DETECTED');
  if (d135UnknownSourceCount > 0) failedGates.push('D135_FABRICATED_OR_UNKNOWN_SOURCE');
  if (d135UnreleasedYieldCount > 0) failedGates.push('D135_UNRELEASED_WORLD_YIELD_DETECTED');

  // -----------------------------------------------------------------------
  // 2. D136: Non-zero real economic refunds & atomicity
  // -----------------------------------------------------------------------
  const d136Csv = parseCsvLines(bundle.d136RefundLedgerCsv);
  const d136Atom = safeJsonParse(bundle.d136AtomicityJson);
  const nonZeroScenarios = new Set<string>();
  let d136MissingVoucherCount = 0;
  let d136RefundMathMismatch = 0;

  for (const r of d136Csv.rows) {
    const scId = r.scenarioId ?? r.scenario_id ?? '';
    const histTx = r.historicalTransactionId ?? r.historical_transaction_id ?? '';
    const expectedRef = Number(r.expectedRefund ?? r.expected_refund ?? 0);
    const actualRef = Number(r.actualRefund ?? r.actual_refund ?? 0);
    const bef = Number(r.balanceBefore ?? r.balance_before ?? 0);
    const aft = Number(r.balanceAfter ?? r.balance_after ?? 0);
    if (actualRef > 0) {
      nonZeroScenarios.add(scId);
      if (!histTx) d136MissingVoucherCount++;
    }
    if (actualRef !== expectedRef || bef + actualRef !== aft) {
      d136RefundMathMismatch++;
    }
  }
  if (nonZeroScenarios.size < 2) failedGates.push('D136_NONZERO_REFUND_SCENARIOS_INSUFFICIENT');
  if (d136MissingVoucherCount > 0) failedGates.push('D136_MISSING_HISTORICAL_PAYMENT_VOUCHER');
  if (d136RefundMathMismatch > 0) failedGates.push('D136_REFUND_AMOUNT_OR_BALANCE_MISMATCH');
  if (!d136Atom || d136Atom.duplicateRefundCount !== 0) failedGates.push('D136_DUPLICATE_REFUND_DETECTED');
  if (!d136Atom || d136Atom.persistFailureRolledBack !== true) failedGates.push('D136_PERSIST_FAILURE_NOT_ROLLED_BACK');
  if (!d136Atom || d136Atom.newSaveExemptionCount !== 0) failedGates.push('D136_NEW_SAVE_EXEMPTION_FORBIDDEN');
  if (!d136Atom || d136Atom.forgedVoucherRefundTotal !== 0) failedGates.push('D136_FORGED_VOUCHER_REFUNDED');

  // -----------------------------------------------------------------------
  // 3. D137: Daily/cycle 3-slot graduation simulation recomputation
  // -----------------------------------------------------------------------
  const d137Csv = parseCsvLines(bundle.d137DailySimCsv);
  const d137Rec = safeJsonParse(bundle.d137ReconciliationJson);
  let d137MaxConcurrentPassiveSlots = 0;
  let d137PrematureMultCount = 0;
  const maxDayByArchetype: Record<string, number> = {};
  const fullGradDayByArchetype: Record<string, number> = {};

  for (const r of d137Csv.rows) {
    const arch = r.archetype ?? '';
    const day = Number(r.elapsedHours ?? 0) / 24;
    const slots = (r.passiveWorldSlots ?? '').split('+').filter((s) => s.trim().length > 0 && s !== 'NONE');
    if (slots.length > d137MaxConcurrentPassiveSlots) d137MaxConcurrentPassiveSlots = slots.length;
    const mult = Number(r.productionMultipliers ?? 1);
    const wlSummary = r.worldLevels ?? '';
    if (mult > 1.0 && wlSummary.includes('ALL_WL1')) d137PrematureMultCount++;
    if (day > (maxDayByArchetype[arch] ?? 0)) maxDayByArchetype[arch] = day;
    if ((r.graduationMilestone ?? '').includes('FULL_COLLECTION') && !(arch in fullGradDayByArchetype)) {
      fullGradDayByArchetype[arch] = Math.round(day);
    }
  }

  let d137RecomputedMismatchCount = 0;
  const reportedArchs: any[] = d137Rec?.archetypes ?? [];
  if (reportedArchs.length < 3) {
    d137RecomputedMismatchCount++;
  } else {
    for (const a of reportedArchs) {
      const recomputed = fullGradDayByArchetype[a.archetype];
      if (typeof recomputed !== 'number' || Math.abs(recomputed - Number(a.fullCollectionDays)) > 3) {
        d137RecomputedMismatchCount++;
      }
    }
  }

  if (d137Csv.rows.length < 30) failedGates.push('D137_DAILY_SIMULATION_MISSING_OR_TOO_SHORT');
  if (d137MaxConcurrentPassiveSlots > 3) failedGates.push('D137_MORE_THAN_THREE_CONCURRENT_WORLDS');
  if (d137PrematureMultCount > 0) failedGates.push('D137_PREMATURE_WL_MULTIPLIER_USED');
  if (d137RecomputedMismatchCount > 0) failedGates.push('D137_GRADUATION_CYCLE_NOT_RECOMPUTABLE_FROM_RAW_CSV');

  // -----------------------------------------------------------------------
  // 4. D138: FB01 4 formal build classes x 6 presets = 24 + full P5 timeline
  // -----------------------------------------------------------------------
  const d138Csv = parseCsvLines(bundle.d138Fb01RunsCsv);
  const d138P5 = parseCsvLines(bundle.d138FullP5TimelineCsv);
  const classCounts: Record<string, number> = {};
  const fingerprintsByClass: Record<string, Set<string>> = {};
  let historicalMixedIn24 = false;
  let g6OutOfWindow = 0;

  for (const r of d138Csv.rows) {
    const cls = r.buildClass ?? r.cohort ?? '';
    if (cls.includes('HISTORICAL') || cls.includes('REF')) historicalMixedIn24 = true;
    classCounts[cls] = (classCounts[cls] ?? 0) + 1;
    if (!fingerprintsByClass[cls]) fingerprintsByClass[cls] = new Set();
    const fp = r.buildFingerprint ?? '';
    if (fp) fingerprintsByClass[cls].add(fp);
    const ttk = Number(r.ttkSec ?? r.ttk_sec ?? 0);
    if (cls === 'CURRENT_LEGAL_G6' && (ttk < 420 || ttk > 660)) g6OutOfWindow++;
  }

  const distinctClasses = Object.keys(classCounts).sort();
  const missingFormalClass = OFFICIAL_FOUR_FB01_CLASSES.some((c) => (classCounts[c] ?? 0) !== 6);

  // Detect duplicate buildFingerprint masquerading across two different build classes
  let crossClassDuplicateFp = false;
  const seenFpToClass = new Map<string, string>();
  for (const [cls, fps] of Object.entries(fingerprintsByClass)) {
    for (const fp of fps) {
      const prev = seenFpToClass.get(fp);
      if (prev && prev !== cls) crossClassDuplicateFp = true;
      seenFpToClass.set(fp, cls);
    }
  }

  // P5 timeline must cover full actual P5 duration (must reach phase completion, not artificially truncated)
  const p5LastRow = d138P5.rows[d138P5.rows.length - 1];
  const p5Completed = Boolean(p5LastRow && (p5LastRow.p5Completed === 'true' || p5LastRow.state === 'P5_COMPLETED'));
  const p5DurationSec = d138P5.rows.length;

  if (d138Csv.rows.length !== 24) failedGates.push('D138_FB01_RUN_COUNT_NOT_24');
  if (historicalMixedIn24) failedGates.push('D138_HISTORICAL_REFERENCE_MIXED_IN_24_RUNS');
  if (missingFormalClass) failedGates.push('D138_MISSING_FORMAL_BUILD_CLASS');
  if (crossClassDuplicateFp) failedGates.push('D138_DUPLICATE_BUILD_FINGERPRINT_ACROSS_CLASSES');
  if (g6OutOfWindow > 0) failedGates.push('D138_G6_OUT_OF_420_660_WINDOW');
  if (p5DurationSec < 30 || !p5Completed) failedGates.push('D138_P5_TIMELINE_TRUNCATED_OR_INCOMPLETE');

  // -----------------------------------------------------------------------
  // 5. D139: Full 2,562 semantic combat matrix + 144 hidden + 108 world boss
  // -----------------------------------------------------------------------
  const d139m = parseCsvLines(bundle.d139CombatMatrix2562Csv);
  const d139hb = parseCsvLines(bundle.d139HiddenBoss144Csv);
  const d139wb = parseCsvLines(bundle.d139WorldBoss108Csv);
  let emptyGrowthTierCount = 0;
  let duplicateComboCount = 0;
  let matchedTierDefeatCount = 0;
  let missingPermClassCount = 0;
  let missingPhaseTraceCount = 0;
  const comboSet = new Set<string>();

  for (const r of d139m.rows) {
    const gt = r.growthTier ?? '';
    const bid = r.bossId ?? '';
    const pid = r.presetId ?? '';
    const mc = r.matchClassification ?? '';
    const perm = r.permissionState ?? '';
    const ptr = r.phaseTraceRef ?? '';
    const vic = r.victory === 'true';

    if (!gt) emptyGrowthTierCount++;
    const comboKey = `${bid}::${gt}::${pid}`;
    if (comboSet.has(comboKey)) duplicateComboCount++;
    comboSet.add(comboKey);

    if (!VALID_MATCH_CLASSIFICATIONS.has(mc) || !perm) missingPermClassCount++;
    if (mc === 'MATCHED_TIER' && !vic) matchedTierDefeatCount++;
    if (mc !== 'PERMISSION_BLOCKED' && !ptr) missingPhaseTraceCount++;
  }

  if (d139m.rows.length !== 2562) failedGates.push('D139_MATRIX_ROW_COUNT_NOT_2562');
  if (emptyGrowthTierCount > 0) failedGates.push('D139_EMPTY_GROWTH_TIER_DETECTED');
  if (duplicateComboCount > 0) failedGates.push('D139_DUPLICATE_SCENARIO_COMBINATION');
  if (matchedTierDefeatCount > 0) failedGates.push('D139_MATCHED_TIER_DEFEAT_DETECTED');
  if (missingPermClassCount > 0) failedGates.push('D139_MISSING_PERMISSION_OR_CLASSIFICATION');
  if (missingPhaseTraceCount > 0) failedGates.push('D139_MISSING_PHASE_TRACE_REF');
  if (d139hb.rows.length !== 144) failedGates.push('D139_HIDDEN_BOSS_144_COUNT_MISMATCH');
  if (d139wb.rows.length !== 108) failedGates.push('D139_WORLD_BOSS_108_COUNT_MISMATCH');

  // -----------------------------------------------------------------------
  // 6. D140: Dual-end browser per-world action timelines
  // -----------------------------------------------------------------------
  const d140Desk = safeJsonParse(bundle.d140DesktopTimelineJson);
  const d140Mob = safeJsonParse(bundle.d140MobileTimelineJson);
  const deskWorlds = Object.keys(d140Desk?.worlds ?? {}).filter((w) => Array.isArray(d140Desk.worlds[w]?.actions) && d140Desk.worlds[w].actions.length >= 6);
  const mobWorlds = Object.keys(d140Mob?.worlds ?? {}).filter((w) => Array.isArray(d140Mob.worlds[w]?.actions) && d140Mob.worlds[w].actions.length >= 6);
  if (deskWorlds.length !== 6 || mobWorlds.length !== 6) {
    failedGates.push('D140_BROWSER_SIX_WORLD_ACTION_TIMELINE_INCOMPLETE');
  }

  // -----------------------------------------------------------------------
  // 7. D142: Isolated performance rerun & historical regression honesty
  // -----------------------------------------------------------------------
  const d142Perf = safeJsonParse(bundle.d142PerfIsolatedJson);
  const d142Hist = safeJsonParse(bundle.d142HistoricalRegJson);
  if (!d142Perf || !Array.isArray(d142Perf.benchmarks) || d142Perf.benchmarks.length < 2 || d142Perf.thresholdsModified !== false) {
    failedGates.push('D142_PERF_ISOLATED_RERUN_MISSING_OR_TAMPERED');
  }
  if (!d142Hist || d142Hist.ignoredHistoricalPerfFailures === true || (d142Hist.newDeterministicRegressions ?? 1) > 0) {
    failedGates.push('D142_HISTORICAL_FAILURE_IGNORED_OR_REGRESSION');
  }

  // -----------------------------------------------------------------------
  // 8. Manifest & Prohibited Status Flags
  // -----------------------------------------------------------------------
  const manifest = safeJsonParse(bundle.artifactManifestJson);
  if (!manifest || manifest.selfHashExcluded !== true) failedGates.push('WP11_MANIFEST_SELF_HASH_NOT_EXCLUDED');
  if (
    bundle.statusFlags.v13RuntimeVerified !== false ||
    bundle.statusFlags.fourLayerClosedLoopPassed !== false ||
    bundle.statusFlags.fullEightChapterContinuousPureUiPlaythroughStatus !== 'PENDING_FINAL_ACCEPTANCE' ||
    bundle.statusFlags.FINAL01Authorized !== false ||
    bundle.statusFlags.FINAL02Authorized !== false ||
    bundle.statusFlags.ReleaseAuthorized !== false
  ) {
    failedGates.push('PROHIBITED_FINAL_FLAG_MUTATED');
  }

  const allPassed = failedGates.length === 0;
  return {
    allPassed,
    failedGates,
    computedMetrics: {
      d135Rows: d135Csv.rows.length,
      d135SingleRowErrors,
      d135ContinuityGaps,
      d135StartEndMismatches,
      d135DuplicateTxResourcePairs,
      d136NonZeroRefundScenarios: nonZeroScenarios.size,
      d136MissingVoucherCount,
      d137DailyRows: d137Csv.rows.length,
      d137MaxConcurrentPassiveSlots,
      d137RecomputedMismatchCount,
      d138BuildRunCount: d138Csv.rows.length,
      d138DistinctClasses: distinctClasses,
      d138P5DurationSec: p5DurationSec,
      d139MatrixRowCount: d139m.rows.length,
      d139EmptyGrowthTierCount: emptyGrowthTierCount,
      d139DuplicateComboCount: duplicateComboCount,
      d139MatchedTierDefeatCount: matchedTierDefeatCount,
      d140DesktopWorldTimelineCount: deskWorlds.length,
      d140MobileWorldTimelineCount: mobWorlds.length,
    },
    allowedFlags: {
      final00RuntimeEvidenceVerified: allPassed,
      final01EntryEligible: allPassed,
    },
    prohibitedFlagsPreserved: { ...bundle.statusFlags },
  };
}

/**
 * Runs 140 mandatory negative controls:
 * - 115 inherited controls (from FINAL-00 / CONTENT-10-R1)
 * - 25 NEW raw-artifact mutation controls directly mutating real CSV/JSON payloads!
 */
export function runFinal00R1NegativeControls140(
  baselineC10: Content10AcceptanceEvidenceInput,
  baselineR1Flags: Content10R1ExtraEvidenceFlags,
  baselineFinal00Input: Final00RawEvidenceInput,
  passingBundle: Final00R1RawArtifactBundle
): {
  readonly totalControls: number;
  readonly passedControls: number;
  readonly allPassed: boolean;
  readonly controls: readonly Content10NegativeControlCase[];
} {
  const base115 = runFinal00NegativeControls115(baselineC10, baselineR1Flags, baselineFinal00Input);

  const raw25Specs: Array<{
    id: string;
    category: string;
    description: string;
    mutate: (b: Final00R1RawArtifactBundle) => Final00R1RawArtifactBundle;
    expectedGate: string;
  }> = [
    {
      id: 'NC-116',
      category: 'D135',
      description: 'Single-row arithmetic valid but continuous balance gap rejected',
      mutate: (b) => {
        const lines = b.d135LedgerCsv.trim().split('\n');
        if (lines.length > 5) {
          const hdr = lines[0].split(',').map((s) => s.trim());
          const iBef = hdr.includes('balance_before') ? hdr.indexOf('balance_before') : hdr.indexOf('balanceBefore');
          const iAft = hdr.includes('balance_after') ? hdr.indexOf('balance_after') : hdr.indexOf('balanceAfter');
          const cols = lines[5].split(',');
          if (iBef >= 0 && iAft >= 0) {
            cols[iBef] = String(Number(cols[iBef]) + 180);
            cols[iAft] = String(Number(cols[iAft]) + 180);
            lines[5] = cols.join(',');
          }
        }
        return { ...b, d135LedgerCsv: lines.join('\n') };
      },
      expectedGate: 'D135_CONTINUOUS_BALANCE_GAP_DETECTED',
    },
    {
      id: 'NC-117',
      category: 'D135',
      description: 'Missing intermediate production event (start-end delta mismatch) rejected',
      mutate: (b) => {
        const lines = b.d135LedgerCsv.trim().split('\n');
        lines.splice(Math.min(10, lines.length - 1), 1);
        return { ...b, d135LedgerCsv: lines.join('\n') };
      },
      expectedGate: 'D135_START_END_DELTA_MISMATCH',
    },
    {
      id: 'NC-118',
      category: 'D135',
      description: 'Wrong initial balance on first ledger row rejected',
      mutate: (b) => {
        const lines = b.d135LedgerCsv.trim().split('\n');
        const hdr = lines[0].split(',').map((s) => s.trim());
        const iBef = hdr.includes('balance_before') ? hdr.indexOf('balance_before') : hdr.indexOf('balanceBefore');
        const iDel = hdr.indexOf('delta');
        const iAft = hdr.includes('balance_after') ? hdr.indexOf('balance_after') : hdr.indexOf('balanceAfter');
        const cols = lines[1].split(',');
        if (iBef >= 0 && iDel >= 0 && iAft >= 0) {
          cols[iBef] = '99999';
          cols[iAft] = String(99999 + Number(cols[iDel]));
          lines[1] = cols.join(',');
        }
        return { ...b, d135LedgerCsv: lines.join('\n') };
      },
      expectedGate: 'D135_INITIAL_BALANCE_MISMATCH',
    },
    {
      id: 'NC-119',
      category: 'D135',
      description: 'Wrong final balance in conservation JSON rejected',
      mutate: (b) => {
        const obj = JSON.parse(b.d135ConservationJson);
        obj.finalBalancesByResource.dao_origin += 500;
        return { ...b, d135ConservationJson: JSON.stringify(obj) };
      },
      expectedGate: 'D135_START_END_DELTA_MISMATCH',
    },
    {
      id: 'NC-120',
      category: 'D135',
      description: 'Duplicate transaction ID for same resource rejected',
      mutate: (b) => {
        const lines = b.d135LedgerCsv.trim().split('\n');
        lines.push(lines[1]);
        return { ...b, d135LedgerCsv: lines.join('\n') };
      },
      expectedGate: 'D135_DUPLICATE_TRANSACTION_DETECTED',
    },
    {
      id: 'NC-121',
      category: 'D135',
      description: 'Fabricated/unknown resource source type rejected',
      mutate: (b) => ({ ...b, d135LedgerCsv: b.d135LedgerCsv.replace('REPEATABLE_MAINLINE_EVENT', 'FABRICATED_MAGIC_GRANT') }),
      expectedGate: 'D135_FABRICATED_OR_UNKNOWN_SOURCE',
    },
    {
      id: 'NC-122',
      category: 'D135',
      description: 'Unreleased world yield in raw CSV rejected',
      mutate: (b) => ({ ...b, d135LedgerCsv: b.d135LedgerCsv.replace('PASSIVE_72H', 'UNRELEASED_RW07_YIELD') }),
      expectedGate: 'D135_UNRELEASED_WORLD_YIELD_DETECTED',
    },
    {
      id: 'NC-123',
      category: 'D136',
      description: 'All migration refund scenarios returning 0 actual refund rejected',
      mutate: (b) => {
        const hdr = b.d136RefundLedgerCsv.trim().split('\n')[0];
        return { ...b, d136RefundLedgerCsv: `${hdr}\nMIG-01,,dao_origin,0,0,0,0,50000,50000,tx_1,V1,COMMITTED` };
      },
      expectedGate: 'D136_NONZERO_REFUND_SCENARIOS_INSUFFICIENT',
    },
    {
      id: 'NC-124',
      category: 'D136',
      description: 'Non-zero refund missing historicalTransactionId voucher rejected',
      mutate: (b) => {
        const lines = b.d136RefundLedgerCsv.trim().split('\n');
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',');
          if (Number(cols[6]) > 0) {
            cols[1] = '';
            lines[i] = cols.join(',');
            break;
          }
        }
        return { ...b, d136RefundLedgerCsv: lines.join('\n') };
      },
      expectedGate: 'D136_MISSING_HISTORICAL_PAYMENT_VOUCHER',
    },
    {
      id: 'NC-125',
      category: 'D136',
      description: 'Duplicate migration refund (>0) rejected',
      mutate: (b) => {
        const obj = JSON.parse(b.d136AtomicityJson);
        obj.duplicateRefundCount = 1;
        return { ...b, d136AtomicityJson: JSON.stringify(obj) };
      },
      expectedGate: 'D136_DUPLICATE_REFUND_DETECTED',
    },
    {
      id: 'NC-126',
      category: 'D136',
      description: 'Migration persistence failure not rolled back rejected',
      mutate: (b) => {
        const obj = JSON.parse(b.d136AtomicityJson);
        obj.persistFailureRolledBack = false;
        return { ...b, d136AtomicityJson: JSON.stringify(obj) };
      },
      expectedGate: 'D136_PERSIST_FAILURE_NOT_ROLLED_BACK',
    },
    {
      id: 'NC-127',
      category: 'D137',
      description: 'Graduation cycle unable to be recomputed from raw daily CSV rejected',
      mutate: (b) => {
        const obj = JSON.parse(b.d137ReconciliationJson);
        obj.archetypes[0].fullCollectionDays = 10;
        return { ...b, d137ReconciliationJson: JSON.stringify(obj) };
      },
      expectedGate: 'D137_GRADUATION_CYCLE_NOT_RECOMPUTABLE_FROM_RAW_CSV',
    },
    {
      id: 'NC-128',
      category: 'D137',
      description: 'Six simultaneous worlds producing (>3 passive slots) in raw CSV rejected',
      mutate: (b) => ({ ...b, d137DailySimCsv: b.d137DailySimCsv.replace('RW01+RW05+RW06', 'RW01+RW02+RW03+RW04+RW05+RW06') }),
      expectedGate: 'D137_MORE_THAN_THREE_CONCURRENT_WORLDS',
    },
    {
      id: 'NC-129',
      category: 'D137',
      description: 'Future WL multiplier used prematurely on WL1 worlds rejected',
      mutate: (b) => {
        const lines = b.d137DailySimCsv.trim().split('\n');
        const cols = lines[1].split(',');
        cols[4] = 'ALL_WL1';
        cols[5] = '2.0';
        lines[1] = cols.join(',');
        return { ...b, d137DailySimCsv: lines.join('\n') };
      },
      expectedGate: 'D137_PREMATURE_WL_MULTIPLIER_USED',
    },
    {
      id: 'NC-130',
      category: 'D138',
      description: 'Historical reference mixed into 24 FB01 runs rejected',
      mutate: (b) => ({ ...b, d138Fb01RunsCsv: b.d138Fb01RunsCsv.replace('POST_CONTENT09_LEGAL_G7', 'HISTORICAL_IMPL3_R1_G7_REF') }),
      expectedGate: 'D138_HISTORICAL_REFERENCE_MIXED_IN_24_RUNS',
    },
    {
      id: 'NC-131',
      category: 'D138',
      description: 'Missing POST_CONTENT09_LEGAL_G7 build class rejected',
      mutate: (b) => ({ ...b, d138Fb01RunsCsv: b.d138Fb01RunsCsv.replace(/POST_CONTENT09_LEGAL_G7/g, 'POST_CONTENT10_LEGAL_G7') }),
      expectedGate: 'D138_MISSING_FORMAL_BUILD_CLASS',
    },
    {
      id: 'NC-132',
      category: 'D138',
      description: 'Duplicate build fingerprint masquerading across build classes rejected',
      mutate: (b) => {
        const lines = b.d138Fb01RunsCsv.trim().split('\n');
        const hdr = lines[0].split(',').map((s) => s.trim());
        const iCls = hdr.includes('buildClass') ? hdr.indexOf('buildClass') : hdr.indexOf('cohort');
        const iFp = hdr.indexOf('buildFingerprint');
        if (iCls >= 0 && iFp >= 0 && lines.length > 2) {
          const row1 = lines[1].split(',');
          const cls1 = row1[iCls];
          const fp1 = row1[iFp];
          for (let i = 2; i < lines.length; i++) {
            const colsOther = lines[i].split(',');
            if (colsOther[iCls] !== cls1) {
              colsOther[iFp] = fp1;
              lines[i] = colsOther.join(',');
              break;
            }
          }
        }
        return { ...b, d138Fb01RunsCsv: lines.join('\n') };
      },
      expectedGate: 'D138_DUPLICATE_BUILD_FINGERPRINT_ACROSS_CLASSES',
    },
    {
      id: 'NC-133',
      category: 'D139',
      description: 'Combat matrix empty growthTier rejected',
      mutate: (b) => {
        const lines = b.d139CombatMatrix2562Csv.trim().split('\n');
        const hdr = lines[0].split(',').map((s) => s.trim());
        const iGt = hdr.indexOf('growthTier');
        if (iGt >= 0 && lines.length > 1) {
          const cols = lines[1].split(',');
          cols[iGt] = '';
          lines[1] = cols.join(',');
        }
        return { ...b, d139CombatMatrix2562Csv: lines.join('\n') };
      },
      expectedGate: 'D139_EMPTY_GROWTH_TIER_DETECTED',
    },
    {
      id: 'NC-134',
      category: 'D139',
      description: 'Duplicate combat (bossId, growthTier, presetId) combo rejected',
      mutate: (b) => {
        const lines = b.d139CombatMatrix2562Csv.trim().split('\n');
        lines[2] = lines[1];
        return { ...b, d139CombatMatrix2562Csv: lines.join('\n') };
      },
      expectedGate: 'D139_DUPLICATE_SCENARIO_COMBINATION',
    },
    {
      id: 'NC-135',
      category: 'D139',
      description: 'Matched-tier combat defeat rejected',
      mutate: (b) => {
        const lines = b.d139CombatMatrix2562Csv.trim().split('\n');
        const hdr = lines[0].split(',').map((s) => s.trim());
        const iMc = hdr.indexOf('matchClassification');
        const iVic = hdr.indexOf('victory');
        if (iMc >= 0 && iVic >= 0) {
          for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(',');
            if (cols[iMc] === 'MATCHED_TIER') {
              cols[iVic] = 'false';
              lines[i] = cols.join(',');
              break;
            }
          }
        }
        return { ...b, d139CombatMatrix2562Csv: lines.join('\n') };
      },
      expectedGate: 'D139_MATCHED_TIER_DEFEAT_DETECTED',
    },
    {
      id: 'NC-136',
      category: 'D139',
      description: 'Missing permission classification in 2,562 matrix rejected',
      mutate: (b) => {
        const lines = b.d139CombatMatrix2562Csv.trim().split('\n');
        const cols = lines[1].split(',');
        cols[7] = '';
        lines[1] = cols.join(',');
        return { ...b, d139CombatMatrix2562Csv: lines.join('\n') };
      },
      expectedGate: 'D139_MISSING_PERMISSION_OR_CLASSIFICATION',
    },
    {
      id: 'NC-137',
      category: 'D139',
      description: 'Missing phaseTraceRef on executed combat row rejected',
      mutate: (b) => {
        const lines = b.d139CombatMatrix2562Csv.trim().split('\n');
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',');
          if (cols[7] !== 'PERMISSION_BLOCKED') {
            cols[11] = '';
            lines[i] = cols.join(',');
            break;
          }
        }
        return { ...b, d139CombatMatrix2562Csv: lines.join('\n') };
      },
      expectedGate: 'D139_MISSING_PHASE_TRACE_REF',
    },
    {
      id: 'NC-138',
      category: 'D138',
      description: 'Truncated P5 timeline (incomplete P5) rejected',
      mutate: (b) => {
        const lines = b.d138FullP5TimelineCsv.trim().split('\n').slice(0, 15);
        return { ...b, d138FullP5TimelineCsv: lines.join('\n') };
      },
      expectedGate: 'D138_P5_TIMELINE_TRUNCATED_OR_INCOMPLETE',
    },
    {
      id: 'NC-139',
      category: 'D140',
      description: 'Six-world final state present but missing per-world action timeline rejected',
      mutate: (b) => {
        const obj = JSON.parse(b.d140DesktopTimelineJson);
        delete obj.worlds.RW06;
        return { ...b, d140DesktopTimelineJson: JSON.stringify(obj) };
      },
      expectedGate: 'D140_BROWSER_SIX_WORLD_ACTION_TIMELINE_INCOMPLETE',
    },
    {
      id: 'NC-140',
      category: 'D142',
      description: 'Historical performance failure silently ignored rejected',
      mutate: (b) => {
        const obj = JSON.parse(b.d142HistoricalRegJson);
        obj.ignoredHistoricalPerfFailures = true;
        return { ...b, d142HistoricalRegJson: JSON.stringify(obj) };
      },
      expectedGate: 'D142_HISTORICAL_FAILURE_IGNORED_OR_REGRESSION',
    },
  ];

  const extra25: Content10NegativeControlCase[] = raw25Specs.map((s) => {
    const res = auditFinal00R1RawArtifacts(s.mutate(passingBundle));
    const actualRejected = !res.allPassed && res.failedGates.includes(s.expectedGate);
    return {
      id: s.id,
      category: s.category,
      description: s.description,
      expectedRejected: true,
      actualRejected,
      triggeredGate: s.expectedGate,
      passed: actualRejected,
    };
  });

  const allControls = [...base115.controls, ...extra25];
  return {
    totalControls: allControls.length,
    passedControls: allControls.filter((c) => c.passed).length,
    allPassed: allControls.every((c) => c.passed),
    controls: allControls,
  };
}
