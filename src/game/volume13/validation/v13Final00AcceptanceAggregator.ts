/**
 * Stage XIII-FINAL-00 (WP-07 / D133):
 * Raw-evidence fail-closed Acceptance Aggregator & 115 Mandatory Negative Controls
 * (90 inherited CONTENT-10-R1 controls + 25 new FINAL-00 raw-evidence controls).
 *
 * Strict rule: NEVER trusts summary `passed: true` alone. Evaluates concrete raw-evidence
 * counts, conservation invariants, named-field boundaries, UI 6-world completion metrics,
 * and strict non-FINAL status flags.
 */
import {
  runContent10R1NegativeControls90,
  type Content10AcceptanceEvidenceInput,
  type Content10R1ExtraEvidenceFlags,
  type Content10NegativeControlCase,
} from './v13Content10AcceptanceAggregator';

export interface Final00RawEvidenceInput {
  // WP-00: Baseline & Manifest Integrity
  readonly parentCommitMatchesFixed: boolean;
  readonly mainBaselineUntouched: boolean;
  readonly historicalReportsUntouched: boolean;

  // WP-01 / D127: Low-resource full 12-column ledger
  readonly d127StartTimeCrystal: number;
  readonly d127StartVoidEssence: number;
  readonly d127DirectInjectionCount: number;
  readonly d127UnreleasedWorldYieldCount: number;
  readonly d127LedgerRowCount: number;
  readonly d127LedgerConservationViolationCount: number;
  readonly d127AllSixWorldsWs5Count: number;
  readonly d127AllSixWorldsWl10Count: number;
  readonly d127StartupCopperPaid: number;
  readonly d127EvolutionCopperPaid: number;

  // WP-02 / D128: Reserve & Migration raw evidence
  readonly d128ReserveSafeAllowedCount: number;
  readonly d128ReserveDangerousBlockedCount: number;
  readonly d128ReserveFailedTxMutationCount: number;
  readonly d128FutureDagIncludesLockedWorldCount: number;
  readonly d128FutureDagDoubleCount: number;
  readonly d128MigrationScenarioCount: number;
  readonly d128MigrationLedgerRowCount: number;
  readonly d128NewSaveExemptionCount: number;

  // WP-03 / D129: Switch conservation & 3-slot graduation simulation
  readonly d129Switch100xDriftCount: number;
  readonly d129Switch1000xDriftCount: number;
  readonly d129ThreeSlotSimArchetypeCount: number;
  readonly d129ThreeSlotSimMaxConcurrentSlots: number;

  // WP-04 / D130: Row-level combat matrices & FB01 24-build + P5 per-second timeline
  readonly d130FullMatrix2562RowCount: number;
  readonly d130FullMatrixContentBlockedCount: number;
  readonly d130FullMatrixNonFiniteCount: number;
  readonly d130FullMatrixPhaseSkipCount: number;
  readonly d130HiddenBoss144RowCount: number;
  readonly d130HiddenBoss144PassedCount: number;
  readonly d130WorldBoss108RowCount: number;
  readonly d130WorldBoss108PassedCount: number;
  readonly d130WorldBossHp15InversionCount: number;
  readonly d130Fb01BuildRowCount: number;
  readonly d130Fb01G6OutOfWindowCount: number;
  readonly d130Fb01P5TimelineSecondCount: number;

  // WP-05 / D131: 3 Independent routes + separate WDCS1 saves + E01..E10
  readonly d131IndependentRoutesPassedCount: number;
  readonly d131DistinctWdcs1SaveCount: number;
  readonly d131RouteCRealPaymentInsufficientObserved: boolean;
  readonly d131RouteCRealWorldBossDefeatObserved: boolean;
  readonly d131MinimalEternalLongevityControlsPassed: boolean;

  // WP-06 / D132: Real HTTP dist/ Browser E2E (Desktop + Mobile + 6 viewports)
  readonly d132DesktopSixWorldsCompletedCount: number;
  readonly d132MobileSixWorldsCompletedCount: number;
  readonly d132ResponsiveViewportPassedCount: number;
  readonly d132BrowserConsoleErrorCount: number;
  readonly d132BrowserPageErrorCount: number;
  readonly d132BrowserNetworkErrorCount: number;
  readonly d132BrowserOverflowCount: number;
  readonly d132ReloadPersistenceVerified: boolean;

  // WP-07 / D133: Negative controls
  readonly d133NegativeControlsTotal: number;
  readonly d133NegativeControlsPassed: number;

  // WP-08 / D134: Test, Build, Typecheck & 3-round A/B
  readonly d134V13TestsPassedCount: number;
  readonly d134V13TestsFailedCount: number;
  readonly d134SaveSafetyPassedCount: number;
  readonly d134HistoricalBaselinesPassedCount: number;
  readonly d134V12ClosurePassedCount: number;
  readonly d134V12ClosureTotalCount: number;
  readonly d134V13SrcTsErrorCount: number;
  readonly d134BuildSucceeded: boolean;
  readonly d134AbRoundsCompleted: number;
  readonly d134AbRegressionCount: number;

  // WP-09 / WP-10: Canonical 36 artifacts & formal content counts & prohibited FINAL flags
  readonly canonicalArtifactCount: number;
  readonly artifactManifestSelfHashExcluded: boolean;
  readonly manifestUntrackedInGitCount: number;
  readonly formalRealmsLength: number;
  readonly formalMapsCount: number;
  readonly formalWorldsCount: number;
  readonly formalBossesCount: number;
  readonly formalTechniquesCount: number;
  readonly v13RuntimeVerified: boolean;
  readonly fourLayerClosedLoopPassed: boolean;
  readonly fullEightChapterContinuousPureUiPlaythroughStatus: string;
}

export interface Final00AcceptanceResult {
  readonly allPassed: boolean;
  readonly failedGates: readonly string[];
  readonly allowedFlags: {
    readonly final00RuntimeEvidenceVerified: boolean;
    readonly final01EntryEligible: boolean;
  };
  readonly prohibitedFinalFlagsPreserved: {
    readonly v13RuntimeVerified: boolean;
    readonly fourLayerClosedLoopPassed: boolean;
    readonly fullEightChapterContinuousPureUiPlaythroughStatus: string;
  };
}

export function evaluateFinal00RawEvidenceAcceptance(
  input: Final00RawEvidenceInput
): Final00AcceptanceResult {
  const failedGates: string[] = [];

  // WP-00
  if (!input.parentCommitMatchesFixed) failedGates.push('WP00_PARENT_COMMIT_MISMATCH');
  if (!input.mainBaselineUntouched) failedGates.push('WP00_MAIN_BASELINE_MUTATED');
  if (!input.historicalReportsUntouched) failedGates.push('WP00_HISTORICAL_REPORT_MODIFIED');

  // WP-01 / D127
  if (input.d127StartTimeCrystal !== 20 || input.d127StartVoidEssence !== 40) {
    failedGates.push('D127_LOW_RESOURCE_START_SWAPPED_OR_INVALID');
  }
  if (input.d127DirectInjectionCount !== 0) failedGates.push('D127_DIRECT_INJECTION_DETECTED');
  if (input.d127UnreleasedWorldYieldCount !== 0) failedGates.push('D127_UNRELEASED_WORLD_YIELD_DETECTED');
  if (input.d127LedgerRowCount < 50) failedGates.push('D127_LEDGER_ROWS_INSUFFICIENT');
  if (input.d127LedgerConservationViolationCount !== 0) failedGates.push('D127_LEDGER_BALANCE_NOT_CONSERVED');
  if (input.d127AllSixWorldsWs5Count !== 6 || input.d127AllSixWorldsWl10Count !== 6) {
    failedGates.push('D127_SIX_WORLDS_CLOSURE_INCOMPLETE');
  }
  if (input.d127StartupCopperPaid !== 95000 || input.d127EvolutionCopperPaid !== 240000) {
    failedGates.push('D127_FROZEN_COPPER_TOTAL_MISMATCH');
  }

  // WP-02 / D128
  if (input.d128ReserveSafeAllowedCount < 1 || input.d128ReserveDangerousBlockedCount < 1) {
    failedGates.push('D128_RESERVE_BOUNDARY_UNVERIFIED');
  }
  if (input.d128ReserveFailedTxMutationCount !== 0) failedGates.push('D128_FAILED_TX_MUTATED_STATE');
  if (input.d128FutureDagIncludesLockedWorldCount !== 0 || input.d128FutureDagDoubleCount !== 0) {
    failedGates.push('D128_FUTURE_DAG_INTEGRITY_VIOLATION');
  }
  if (input.d128MigrationScenarioCount < 11 || input.d128MigrationLedgerRowCount < 11) {
    failedGates.push('D128_MIGRATION_SCENARIOS_INCOMPLETE');
  }
  if (input.d128NewSaveExemptionCount !== 0) failedGates.push('D128_NEW_SAVE_EXEMPTION_FORBIDDEN');

  // WP-03 / D129
  if (input.d129Switch100xDriftCount !== 0 || input.d129Switch1000xDriftCount !== 0) {
    failedGates.push('D129_WORLD_SWITCH_CONSERVATION_DRIFT');
  }
  if (input.d129ThreeSlotSimArchetypeCount < 3) failedGates.push('D129_THREE_ARCHETYPES_INCOMPLETE');
  if (input.d129ThreeSlotSimMaxConcurrentSlots > 3 || input.d129ThreeSlotSimMaxConcurrentSlots < 1) {
    failedGates.push('D129_THREE_SLOT_CAP_VIOLATION');
  }

  // WP-04 / D130
  if (input.d130FullMatrix2562RowCount !== 2562) failedGates.push('D130_COMBAT_2562_ROW_COUNT_MISMATCH');
  if (
    input.d130FullMatrixContentBlockedCount !== 0 ||
    input.d130FullMatrixNonFiniteCount !== 0 ||
    input.d130FullMatrixPhaseSkipCount !== 0
  ) {
    failedGates.push('D130_COMBAT_2562_DEFECT_DETECTED');
  }
  if (input.d130HiddenBoss144RowCount !== 144 || input.d130HiddenBoss144PassedCount !== 144) {
    failedGates.push('D130_HIDDEN_BOSS_144_MISMATCH');
  }
  if (
    input.d130WorldBoss108RowCount !== 108 ||
    input.d130WorldBoss108PassedCount !== 108 ||
    input.d130WorldBossHp15InversionCount !== 0
  ) {
    failedGates.push('D130_WORLD_BOSS_108_OR_HP15_INVERSION');
  }
  if (input.d130Fb01BuildRowCount !== 24 || input.d130Fb01G6OutOfWindowCount !== 0) {
    failedGates.push('D130_FB01_24_BUILD_OR_G6_WINDOW_FAILED');
  }
  if (input.d130Fb01P5TimelineSecondCount < 10) failedGates.push('D130_FB01_P5_TIMELINE_EMPTY_OR_SHORT');

  // WP-05 / D131
  if (input.d131IndependentRoutesPassedCount !== 3 || input.d131DistinctWdcs1SaveCount < 3) {
    failedGates.push('D131_THREE_INDEPENDENT_ROUTES_OR_SAVES_MISSING');
  }
  if (!input.d131RouteCRealPaymentInsufficientObserved || !input.d131RouteCRealWorldBossDefeatObserved) {
    failedGates.push('D131_ROUTE_C_REAL_FAILURE_RECOVERY_MISSING');
  }
  if (!input.d131MinimalEternalLongevityControlsPassed) {
    failedGates.push('D131_ETERNAL_LONGEVITY_MINIMAL_CONTROLS_FAILED');
  }

  // WP-06 / D132
  if (input.d132DesktopSixWorldsCompletedCount !== 6 || input.d132MobileSixWorldsCompletedCount !== 6) {
    failedGates.push('D132_BROWSER_SIX_WORLDS_UI_INCOMPLETE');
  }
  if (input.d132ResponsiveViewportPassedCount < 6) failedGates.push('D132_RESPONSIVE_VIEWPORTS_INCOMPLETE');
  if (
    input.d132BrowserConsoleErrorCount !== 0 ||
    input.d132BrowserPageErrorCount !== 0 ||
    input.d132BrowserNetworkErrorCount !== 0 ||
    input.d132BrowserOverflowCount !== 0
  ) {
    failedGates.push('D132_BROWSER_RUNTIME_OR_OVERFLOW_ERROR');
  }
  if (!input.d132ReloadPersistenceVerified) failedGates.push('D132_RELOAD_PERSISTENCE_FAILED');

  // WP-07 / D133
  if (
    input.d133NegativeControlsTotal < 110 ||
    input.d133NegativeControlsPassed !== input.d133NegativeControlsTotal
  ) {
    failedGates.push('D133_NEGATIVE_CONTROLS_BELOW_110_OR_FAILED');
  }

  // WP-08 / D134
  if (input.d134V13TestsFailedCount !== 0 || input.d134V13TestsPassedCount < 2299) {
    failedGates.push('D134_V13_TESTS_BELOW_2299_OR_FAILED');
  }
  if (input.d134SaveSafetyPassedCount < 17) failedGates.push('D134_SAVE_SAFETY_BELOW_17');
  if (input.d134HistoricalBaselinesPassedCount < 1) failedGates.push('D134_HISTORICAL_BASELINES_FAILED');
  if (input.d134V12ClosurePassedCount !== 7 || input.d134V12ClosureTotalCount !== 7) {
    failedGates.push('D134_V12_CLOSURE_NOT_7_OF_7');
  }
  if (input.d134V13SrcTsErrorCount !== 0) failedGates.push('D134_V13_TS_ERRORS_NONZERO');
  if (!input.d134BuildSucceeded) failedGates.push('D134_BUILD_FAILED');
  if (input.d134AbRoundsCompleted < 3 || input.d134AbRegressionCount !== 0) {
    failedGates.push('D134_THREE_ROUND_AB_FAILED_OR_INCOMPLETE');
  }

  // WP-09 / WP-10
  if (input.canonicalArtifactCount < 36) failedGates.push('WP09_CANONICAL_ARTIFACTS_BELOW_36');
  if (!input.artifactManifestSelfHashExcluded) failedGates.push('WP09_MANIFEST_SELF_HASH_CONTAMINATED');
  if (input.manifestUntrackedInGitCount !== 0) failedGates.push('WP09_MANIFEST_HAS_UNTRACKED_FILES');
  if (
    input.formalRealmsLength !== 30 ||
    input.formalMapsCount !== 40 ||
    input.formalWorldsCount !== 6 ||
    input.formalBossesCount !== 61 ||
    input.formalTechniquesCount !== 36
  ) {
    failedGates.push('WP09_FORMAL_CONTENT_COUNT_MUTATED');
  }

  // Strict prohibited FINAL flags
  if (input.v13RuntimeVerified !== false) failedGates.push('FORBIDDEN_EARLY_V13_RUNTIME_VERIFIED');
  if (input.fourLayerClosedLoopPassed !== false) failedGates.push('FORBIDDEN_EARLY_FOUR_LAYER_CLOSED_LOOP');
  if (input.fullEightChapterContinuousPureUiPlaythroughStatus !== 'PENDING_FINAL_ACCEPTANCE') {
    failedGates.push('FORBIDDEN_EARLY_PURE_UI_PLAYTHROUGH_STATUS');
  }

  const allPassed = failedGates.length === 0;
  return {
    allPassed,
    failedGates,
    allowedFlags: {
      final00RuntimeEvidenceVerified: allPassed,
      final01EntryEligible: allPassed,
    },
    prohibitedFinalFlagsPreserved: {
      v13RuntimeVerified: input.v13RuntimeVerified,
      fourLayerClosedLoopPassed: input.fourLayerClosedLoopPassed,
      fullEightChapterContinuousPureUiPlaythroughStatus:
        input.fullEightChapterContinuousPureUiPlaythroughStatus,
    },
  };
}

/**
 * D133: Full 115-control Negative Control Suite (>= 110 mandatory):
 * - 90 inherited CONTENT-10-R1 controls (NC-01..NC-90)
 * - 25 new FINAL-00 raw-evidence fail-closed controls (NC-91..NC-115)
 */
export function runFinal00NegativeControls115(
  baselineC10Input: Content10AcceptanceEvidenceInput,
  baselineR1Flags: Content10R1ExtraEvidenceFlags,
  baselineFinal00Input: Final00RawEvidenceInput
): {
  readonly totalControls: number;
  readonly passedControls: number;
  readonly allPassed: boolean;
  readonly controls: readonly Content10NegativeControlCase[];
} {
  const base90 = runContent10R1NegativeControls90(baselineC10Input, baselineR1Flags);

  const extra25Specs: readonly {
    id: string;
    category: string;
    description: string;
    mutate: (b: Final00RawEvidenceInput) => Final00RawEvidenceInput;
    expectedGate: string;
  }[] = [
    { id: 'NC-91', category: 'D127', description: 'Swapped low-resource start (time_crystal=40, void_essence=20) rejected', mutate: (b) => ({ ...b, d127StartTimeCrystal: 40, d127StartVoidEssence: 20 }), expectedGate: 'D127_LOW_RESOURCE_START_SWAPPED_OR_INVALID' },
    { id: 'NC-92', category: 'D127', description: 'Direct currency injection (>0) in Route C ledger rejected', mutate: (b) => ({ ...b, d127DirectInjectionCount: 1 }), expectedGate: 'D127_DIRECT_INJECTION_DETECTED' },
    { id: 'NC-93', category: 'D127', description: 'Unreleased world yield (>0) in Route C ledger rejected', mutate: (b) => ({ ...b, d127UnreleasedWorldYieldCount: 1 }), expectedGate: 'D127_UNRELEASED_WORLD_YIELD_DETECTED' },
    { id: 'NC-94', category: 'D127', description: 'Non-conserved ledger row (before+delta!=after) rejected', mutate: (b) => ({ ...b, d127LedgerConservationViolationCount: 1 }), expectedGate: 'D127_LEDGER_BALANCE_NOT_CONSERVED' },
    { id: 'NC-95', category: 'D127', description: 'Evolution copper != 240000 rejected', mutate: (b) => ({ ...b, d127EvolutionCopperPaid: 235000 }), expectedGate: 'D127_FROZEN_COPPER_TOTAL_MISMATCH' },
    { id: 'NC-96', category: 'D128', description: 'Failed reserve tx mutating state rejected', mutate: (b) => ({ ...b, d128ReserveFailedTxMutationCount: 1 }), expectedGate: 'D128_FAILED_TX_MUTATED_STATE' },
    { id: 'NC-97', category: 'D128', description: 'Future rare DAG counting locked world rejected', mutate: (b) => ({ ...b, d128FutureDagIncludesLockedWorldCount: 1 }), expectedGate: 'D128_FUTURE_DAG_INTEGRITY_VIOLATION' },
    { id: 'NC-98', category: 'D128', description: 'Future rare DAG double-counting source rejected', mutate: (b) => ({ ...b, d128FutureDagDoubleCount: 1 }), expectedGate: 'D128_FUTURE_DAG_INTEGRITY_VIOLATION' },
    { id: 'NC-99', category: 'D128', description: 'New save receiving legacy exemption rejected', mutate: (b) => ({ ...b, d128NewSaveExemptionCount: 1 }), expectedGate: 'D128_NEW_SAVE_EXEMPTION_FORBIDDEN' },
    { id: 'NC-100', category: 'D129', description: '100x switch conservation drift (>0) rejected', mutate: (b) => ({ ...b, d129Switch100xDriftCount: 1 }), expectedGate: 'D129_WORLD_SWITCH_CONSERVATION_DRIFT' },
    { id: 'NC-101', category: 'D129', description: '1,000x switch conservation drift (>0) rejected', mutate: (b) => ({ ...b, d129Switch1000xDriftCount: 1 }), expectedGate: 'D129_WORLD_SWITCH_CONSERVATION_DRIFT' },
    { id: 'NC-102', category: 'D129', description: 'Graduation simulation summing 6 simultaneous worlds (>3 slots) rejected', mutate: (b) => ({ ...b, d129ThreeSlotSimMaxConcurrentSlots: 6 }), expectedGate: 'D129_THREE_SLOT_CAP_VIOLATION' },
    { id: 'NC-103', category: 'D130', description: '2,562 combat matrix missing rows rejected', mutate: (b) => ({ ...b, d130FullMatrix2562RowCount: 2560 }), expectedGate: 'D130_COMBAT_2562_ROW_COUNT_MISMATCH' },
    { id: 'NC-104', category: 'D130', description: 'World boss HP+15% TTK inversion (>0) rejected', mutate: (b) => ({ ...b, d130WorldBossHp15InversionCount: 1 }), expectedGate: 'D130_WORLD_BOSS_108_OR_HP15_INVERSION' },
    { id: 'NC-105', category: 'D130', description: 'FB01 matrix missing 24 builds rejected', mutate: (b) => ({ ...b, d130Fb01BuildRowCount: 18 }), expectedGate: 'D130_FB01_24_BUILD_OR_G6_WINDOW_FAILED' },
    { id: 'NC-106', category: 'D130', description: 'Empty FB01 P5 per-second timeline rejected', mutate: (b) => ({ ...b, d130Fb01P5TimelineSecondCount: 0 }), expectedGate: 'D130_FB01_P5_TIMELINE_EMPTY_OR_SHORT' },
    { id: 'NC-107', category: 'D131', description: 'Fewer than 3 distinct WDCS1 route saves rejected', mutate: (b) => ({ ...b, d131DistinctWdcs1SaveCount: 2 }), expectedGate: 'D131_THREE_INDEPENDENT_ROUTES_OR_SAVES_MISSING' },
    { id: 'NC-108', category: 'D131', description: 'Route C missing real world boss defeat rejected', mutate: (b) => ({ ...b, d131RouteCRealWorldBossDefeatObserved: false }), expectedGate: 'D131_ROUTE_C_REAL_FAILURE_RECOVERY_MISSING' },
    { id: 'NC-109', category: 'D132', description: 'Desktop browser E2E completing only 1/6 worlds rejected', mutate: (b) => ({ ...b, d132DesktopSixWorldsCompletedCount: 1 }), expectedGate: 'D132_BROWSER_SIX_WORLDS_UI_INCOMPLETE' },
    { id: 'NC-110', category: 'D132', description: 'Mobile browser E2E completing only 5/6 worlds rejected', mutate: (b) => ({ ...b, d132MobileSixWorldsCompletedCount: 5 }), expectedGate: 'D132_BROWSER_SIX_WORLDS_UI_INCOMPLETE' },
    { id: 'NC-111', category: 'D132', description: 'Browser network error (>0) rejected', mutate: (b) => ({ ...b, d132BrowserNetworkErrorCount: 1 }), expectedGate: 'D132_BROWSER_RUNTIME_OR_OVERFLOW_ERROR' },
    { id: 'NC-112', category: 'D134', description: 'V13 tests < 2299 rejected', mutate: (b) => ({ ...b, d134V13TestsPassedCount: 2259 }), expectedGate: 'D134_V13_TESTS_BELOW_2299_OR_FAILED' },
    { id: 'NC-113', category: 'D134', description: '3-round A/B incomplete (<3 rounds) rejected', mutate: (b) => ({ ...b, d134AbRoundsCompleted: 2 }), expectedGate: 'D134_THREE_ROUND_AB_FAILED_OR_INCOMPLETE' },
    { id: 'NC-114', category: 'WP09', description: 'Manifest referencing untracked .log files (>0) rejected', mutate: (b) => ({ ...b, manifestUntrackedInGitCount: 3 }), expectedGate: 'WP09_MANIFEST_HAS_UNTRACKED_FILES' },
    { id: 'NC-115', category: 'WP10', description: 'Premature v13RuntimeVerified=true in FINAL-00 rejected', mutate: (b) => ({ ...b, v13RuntimeVerified: true }), expectedGate: 'FORBIDDEN_EARLY_V13_RUNTIME_VERIFIED' },
  ];

  const extraControls: Content10NegativeControlCase[] = extra25Specs.map((s) => {
    const res = evaluateFinal00RawEvidenceAcceptance(s.mutate(baselineFinal00Input));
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

  const allControls = [...base90.controls, ...extraControls];
  return {
    totalControls: allControls.length,
    passedControls: allControls.filter((c) => c.passed).length,
    allPassed: allControls.every((c) => c.passed),
    controls: allControls,
  };
}
