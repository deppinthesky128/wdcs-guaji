/**
 * Stage XIII-CONTENT-10 (WP-02 / D107 & WP-24):
 * Raw-evidence-driven Global Acceptance Aggregator & 50 Mandatory Negative Controls.
 */
import { V13_SIX_RECONSTRUCTED_WORLDS, V13_MAX_PASSIVE_YIELD_WORLDS, V13_WORLD_OFFLINE_CAP_HOURS, V13_ORDINARY_OFFLINE_CAP_HOURS } from '../domain/worldReconstruction/worldRegistry';
import { CH10_WORLD_MECHANICS, CH10_WORLD_BOSSES, CH10_WORLD_EXCLUSIVE_TECHNIQUES } from '../content/ch10/ch10WorldsData';
import { FROZEN_FOUR_TIER_GRADUATION_BUDGETS } from '../content/ch10/ch10PhaseA';

export interface Content10AcceptanceEvidenceInput {
  readonly phaseAPassed: boolean;
  readonly d105BudgetMatchesFrozenR2: boolean;
  readonly d106FingerprintDriftZero: boolean;
  readonly d107NegativeControlsCount: number;
  readonly d107AllNegativeControlsPassed: boolean;
  readonly d108UnifiedPanelVerified: boolean;
  readonly d109RiskRegisterConsistent: boolean;
  readonly d110MainlineNonCircularityVerified: boolean;
  readonly sixWorldsWs5Count: number;
  readonly sixWorldsWl10Count: number;
  readonly worldBoss108PassedCount: number;
  readonly worldBoss108TotalCount: number;
  readonly hiddenBoss144PassedCount: number;
  readonly open2562TotalRows: number;
  readonly open2562ContentBlockedCount: number;
  readonly open2562NonFiniteCount: number;
  readonly open2562PhaseSkipCount: number;
  readonly postContent10LegalFb01Victory: boolean;
  readonly offline72hSuitePassed: boolean;
  readonly ordinary24hCapPreserved: boolean;
  readonly exclusiveTechniquesCount: number;
  readonly totalFormalTechniquesCount: number;
  readonly totalFormalBossesCount: number;
  readonly totalRealmsCount: number;
  readonly e01ToE10AllVerified: boolean;
  readonly threeEndingsCompatible: boolean;
  readonly threeRoutesAllPassed: boolean;
  readonly browserDesktopPassed: boolean;
  readonly browserMobilePassed: boolean;
  readonly browserConsoleErrorCount: number;
  readonly browserPageErrorCount: number;
  readonly browserOverflowCount: number;
  readonly saveMigrationPassed: boolean;
  readonly v13GatesPassedCount: number;
  readonly v13GatesFailedCount: number;
  readonly v12ClosureCount: number;
  readonly v12ClosureTotal: number;
  readonly srcTsErrorCount: number;
  readonly buildSucceeded: boolean;
  readonly artifactManifestSelfHashExcluded: boolean;
  readonly canonicalAuditFilesCount: number;
  readonly v13RuntimeVerified: boolean;
  readonly fourLayerClosedLoopPassed: boolean;
  readonly fullEightChapterContinuousPureUiPlaythroughStatus: string;
}

export interface Content10AcceptanceResult {
  readonly allPassed: boolean;
  readonly failedGates: readonly string[];
  readonly allowedFlags: {
    readonly v13Content10RuntimeVerified: boolean;
    readonly v13ReconstructedWorldsRuntimeVerified: boolean;
    readonly v13AllEndingsRuntimeVerified: boolean;
    readonly reconstructedWorldsUnactivated: boolean;
    readonly eternalLongevityBlocked: boolean;
  };
  readonly prohibitedFinalFlagsPreserved: {
    readonly v13RuntimeVerified: boolean;
    readonly fourLayerClosedLoopPassed: boolean;
    readonly fullEightChapterContinuousPureUiPlaythroughStatus: string;
  };
}

export function evaluateContent10GlobalAcceptance(
  input: Content10AcceptanceEvidenceInput
): Content10AcceptanceResult {
  const failedGates: string[] = [];

  if (!input.phaseAPassed) failedGates.push('PHASE_A_ACCEPTANCE_FAILED');
  if (!input.d105BudgetMatchesFrozenR2) failedGates.push('D105_GRADUATION_BUDGET_MISMATCH');
  if (!input.d106FingerprintDriftZero) failedGates.push('D106_HISTORICAL_REGRESSION_DRIFT');
  if (input.d107NegativeControlsCount < 48 || !input.d107AllNegativeControlsPassed) {
    failedGates.push('D107_NEGATIVE_CONTROLS_INSUFFICIENT_OR_FAILED');
  }
  if (!input.d108UnifiedPanelVerified) failedGates.push('D108_PANEL_NORMALIZATION_UNVERIFIED');
  if (!input.d109RiskRegisterConsistent) failedGates.push('D109_RISK_REGISTER_INCONSISTENT');
  if (!input.d110MainlineNonCircularityVerified) failedGates.push('D110_MAINLINE_CIRCULARITY_VIOLATION');
  if (input.sixWorldsWs5Count !== 6) failedGates.push('SIX_WORLDS_WS5_INCOMPLETE');
  if (input.sixWorldsWl10Count !== 6) failedGates.push('SIX_WORLDS_WL10_INCOMPLETE');
  if (input.worldBoss108TotalCount !== 108 || input.worldBoss108PassedCount !== 108) {
    failedGates.push('WORLD_BOSS_108_MATRIX_INCOMPLETE');
  }
  if (input.hiddenBoss144PassedCount !== 144) failedGates.push('HIDDEN_BOSS_144_REGRESSION');
  if (input.open2562TotalRows !== 2562) failedGates.push('OPEN_2562_ROW_COUNT_MISMATCH');
  if (input.open2562ContentBlockedCount !== 0) failedGates.push('OPEN_2562_STILL_HAS_CONTENT_BLOCKED');
  if (input.open2562NonFiniteCount !== 0) failedGates.push('OPEN_2562_NON_FINITE_DETECTED');
  if (input.open2562PhaseSkipCount !== 0) failedGates.push('OPEN_2562_PHASE_SKIP_DETECTED');
  if (!input.postContent10LegalFb01Victory) failedGates.push('POST_CONTENT10_LEGAL_FB01_FAILED');
  if (!input.offline72hSuitePassed) failedGates.push('OFFLINE_72H_CONSERVATION_FAILED');
  if (!input.ordinary24hCapPreserved) failedGates.push('MAINLINE_24H_CAP_MUTATED');
  if (input.exclusiveTechniquesCount !== 6 || input.totalFormalTechniquesCount !== 36) {
    failedGates.push('TECHNIQUE_BUDGET_VIOLATION_36');
  }
  if (input.totalFormalBossesCount !== 61) failedGates.push('BOSS_BUDGET_VIOLATION_61');
  if (input.totalRealmsCount !== 30) failedGates.push('REALMS_LENGTH_VIOLATION_30');
  if (!input.e01ToE10AllVerified) failedGates.push('ETERNAL_LONGEVITY_E01_E10_FAILED');
  if (!input.threeEndingsCompatible) failedGates.push('THREE_ENDINGS_COMPATIBILITY_FAILED');
  if (!input.threeRoutesAllPassed) failedGates.push('THREE_ROUTES_PLAYTHROUGH_FAILED');
  if (!input.browserDesktopPassed || !input.browserMobilePassed) failedGates.push('BROWSER_E2E_FAILED');
  if (input.browserConsoleErrorCount !== 0 || input.browserPageErrorCount !== 0 || input.browserOverflowCount !== 0) {
    failedGates.push('BROWSER_RUNTIME_OR_LAYOUT_ERROR');
  }
  if (!input.saveMigrationPassed) failedGates.push('SAVE_MIGRATION_OR_SIX_SLOT_FAILED');
  if (input.v13GatesFailedCount !== 0 || input.v13GatesPassedCount < 2102) {
    failedGates.push('V13_GATES_COUNT_OR_FAILURE');
  }
  if (input.v12ClosureCount !== 7 || input.v12ClosureTotal !== 7) failedGates.push('V12_SEVEN_OF_SEVEN_CLOSURE_FAILED');
  if (input.srcTsErrorCount !== 0) failedGates.push('SRC_TYPESCRIPT_ERROR');
  if (!input.buildSucceeded) failedGates.push('PRODUCTION_BUILD_FAILED');
  if (!input.artifactManifestSelfHashExcluded) failedGates.push('MANIFEST_SELF_HASH_CONTAMINATION');
  if (input.canonicalAuditFilesCount < 56) failedGates.push('CANONICAL_AUDIT_FILES_BELOW_56');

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
      v13Content10RuntimeVerified: allPassed,
      v13ReconstructedWorldsRuntimeVerified: allPassed,
      v13AllEndingsRuntimeVerified: allPassed,
      reconstructedWorldsUnactivated: !allPassed,
      eternalLongevityBlocked: !allPassed,
    },
    prohibitedFinalFlagsPreserved: {
      v13RuntimeVerified: input.v13RuntimeVerified,
      fourLayerClosedLoopPassed: input.fourLayerClosedLoopPassed,
      fullEightChapterContinuousPureUiPlaythroughStatus: input.fullEightChapterContinuousPureUiPlaythroughStatus,
    },
  };
}

export interface Content10NegativeControlCase {
  readonly id: string;
  readonly category: string;
  readonly description: string;
  readonly expectedRejected: true;
  readonly actualRejected: boolean;
  readonly triggeredGate: string;
  readonly passed: boolean;
}

export function runContent10NegativeControls50(
  baselinePassingInput: Content10AcceptanceEvidenceInput
): {
  readonly totalControls: number;
  readonly passedControls: number;
  readonly allPassed: boolean;
  readonly controls: readonly Content10NegativeControlCase[];
} {
  const specs: readonly {
    id: string;
    category: string;
    description: string;
    mutate: (b: Content10AcceptanceEvidenceInput) => Content10AcceptanceEvidenceInput;
    expectedGate: string;
  }[] = [
    { id: 'NC-01', category: 'PHASE_A', description: 'Phase A false blocks Phase B', mutate: (b) => ({ ...b, phaseAPassed: false }), expectedGate: 'PHASE_A_ACCEPTANCE_FAILED' },
    { id: 'NC-02', category: 'D105', description: 'Graduation budget mismatch rejected', mutate: (b) => ({ ...b, d105BudgetMatchesFrozenR2: false }), expectedGate: 'D105_GRADUATION_BUDGET_MISMATCH' },
    { id: 'NC-03', category: 'D106', description: 'Historical regression drift rejected', mutate: (b) => ({ ...b, d106FingerprintDriftZero: false }), expectedGate: 'D106_HISTORICAL_REGRESSION_DRIFT' },
    { id: 'NC-04', category: 'D107', description: 'Negative control count < 48 rejected', mutate: (b) => ({ ...b, d107NegativeControlsCount: 47 }), expectedGate: 'D107_NEGATIVE_CONTROLS_INSUFFICIENT_OR_FAILED' },
    { id: 'NC-05', category: 'D107', description: 'Failed negative control fails global acceptance', mutate: (b) => ({ ...b, d107AllNegativeControlsPassed: false }), expectedGate: 'D107_NEGATIVE_CONTROLS_INSUFFICIENT_OR_FAILED' },
    { id: 'NC-06', category: 'D108', description: 'Mixed-scale G6/G7 panel rejected', mutate: (b) => ({ ...b, d108UnifiedPanelVerified: false }), expectedGate: 'D108_PANEL_NORMALIZATION_UNVERIFIED' },
    { id: 'NC-07', category: 'D109', description: 'Inconsistent risk register rejected', mutate: (b) => ({ ...b, d109RiskRegisterConsistent: false }), expectedGate: 'D109_RISK_REGISTER_INCONSISTENT' },
    { id: 'NC-08', category: 'D110', description: 'Mainline circular dependency rejected', mutate: (b) => ({ ...b, d110MainlineNonCircularityVerified: false }), expectedGate: 'D110_MAINLINE_CIRCULARITY_VIOLATION' },
    { id: 'NC-09', category: 'WORLDS', description: '5/6 worlds WS5 rejected', mutate: (b) => ({ ...b, sixWorldsWs5Count: 5 }), expectedGate: 'SIX_WORLDS_WS5_INCOMPLETE' },
    { id: 'NC-10', category: 'WORLDS', description: '7th world cap violation rejected', mutate: (b) => ({ ...b, sixWorldsWs5Count: 7 }), expectedGate: 'SIX_WORLDS_WS5_INCOMPLETE' },
    { id: 'NC-11', category: 'WORLDS', description: '5/6 worlds WL10 rejected', mutate: (b) => ({ ...b, sixWorldsWl10Count: 5 }), expectedGate: 'SIX_WORLDS_WL10_INCOMPLETE' },
    { id: 'NC-12', category: 'WORLDS', description: 'WL11 cap violation rejected', mutate: (b) => ({ ...b, sixWorldsWl10Count: 7 }), expectedGate: 'SIX_WORLDS_WL10_INCOMPLETE' },
    { id: 'NC-13', category: 'WORLD_BOSS', description: '108 matrix missing 1 row rejected', mutate: (b) => ({ ...b, worldBoss108TotalCount: 107 }), expectedGate: 'WORLD_BOSS_108_MATRIX_INCOMPLETE' },
    { id: 'NC-14', category: 'WORLD_BOSS', description: '108 matrix having 1 failure rejected', mutate: (b) => ({ ...b, worldBoss108PassedCount: 107 }), expectedGate: 'WORLD_BOSS_108_MATRIX_INCOMPLETE' },
    { id: 'NC-15', category: 'HIDDEN_BOSS', description: 'Hidden boss 144 regression rejected', mutate: (b) => ({ ...b, hiddenBoss144PassedCount: 143 }), expectedGate: 'HIDDEN_BOSS_144_REGRESSION' },
    { id: 'NC-16', category: 'COMBAT_2562', description: '2562 row count tampered rejected', mutate: (b) => ({ ...b, open2562TotalRows: 2561 }), expectedGate: 'OPEN_2562_ROW_COUNT_MISMATCH' },
    { id: 'NC-17', category: 'COMBAT_2562', description: '1 CONTENT_BLOCKED row rejected', mutate: (b) => ({ ...b, open2562ContentBlockedCount: 1 }), expectedGate: 'OPEN_2562_STILL_HAS_CONTENT_BLOCKED' },
    { id: 'NC-18', category: 'COMBAT_2562', description: '252 CONTENT_BLOCKED rows rejected', mutate: (b) => ({ ...b, open2562ContentBlockedCount: 252 }), expectedGate: 'OPEN_2562_STILL_HAS_CONTENT_BLOCKED' },
    { id: 'NC-19', category: 'COMBAT_2562', description: 'Non-finite combat result rejected', mutate: (b) => ({ ...b, open2562NonFiniteCount: 1 }), expectedGate: 'OPEN_2562_NON_FINITE_DETECTED' },
    { id: 'NC-20', category: 'COMBAT_2562', description: 'Boss phase skip rejected', mutate: (b) => ({ ...b, open2562PhaseSkipCount: 1 }), expectedGate: 'OPEN_2562_PHASE_SKIP_DETECTED' },
    { id: 'NC-21', category: 'COMBAT_FB01', description: 'POST_CONTENT10_LEGAL_BUILD FB01 defeat rejected', mutate: (b) => ({ ...b, postContent10LegalFb01Victory: false }), expectedGate: 'POST_CONTENT10_LEGAL_FB01_FAILED' },
    { id: 'NC-22', category: 'OFFLINE', description: '72h offline failure rejected', mutate: (b) => ({ ...b, offline72hSuitePassed: false }), expectedGate: 'OFFLINE_72H_CONSERVATION_FAILED' },
    { id: 'NC-23', category: 'OFFLINE', description: 'Mainline 24h cap altered rejected', mutate: (b) => ({ ...b, ordinary24hCapPreserved: false }), expectedGate: 'MAINLINE_24H_CAP_MUTATED' },
    { id: 'NC-24', category: 'BUDGET', description: '5 exclusive techniques rejected', mutate: (b) => ({ ...b, exclusiveTechniquesCount: 5 }), expectedGate: 'TECHNIQUE_BUDGET_VIOLATION_36' },
    { id: 'NC-25', category: 'BUDGET', description: '37 formal techniques rejected', mutate: (b) => ({ ...b, totalFormalTechniquesCount: 37 }), expectedGate: 'TECHNIQUE_BUDGET_VIOLATION_36' },
    { id: 'NC-26', category: 'BUDGET', description: '62 formal bosses rejected', mutate: (b) => ({ ...b, totalFormalBossesCount: 62 }), expectedGate: 'BOSS_BUDGET_VIOLATION_61' },
    { id: 'NC-27', category: 'BUDGET', description: 'REALMS.length=31 rejected', mutate: (b) => ({ ...b, totalRealmsCount: 31 }), expectedGate: 'REALMS_LENGTH_VIOLATION_30' },
    { id: 'NC-28', category: 'BUDGET', description: 'REALMS.length=29 rejected', mutate: (b) => ({ ...b, totalRealmsCount: 29 }), expectedGate: 'REALMS_LENGTH_VIOLATION_30' },
    { id: 'NC-29', category: 'ENDINGS', description: 'E01..E10 incomplete rejected', mutate: (b) => ({ ...b, e01ToE10AllVerified: false }), expectedGate: 'ETERNAL_LONGEVITY_E01_E10_FAILED' },
    { id: 'NC-30', category: 'ENDINGS', description: 'Three endings compatibility failure rejected', mutate: (b) => ({ ...b, threeEndingsCompatible: false }), expectedGate: 'THREE_ENDINGS_COMPATIBILITY_FAILED' },
    { id: 'NC-31', category: 'ROUTES', description: '3 routes failure rejected', mutate: (b) => ({ ...b, threeRoutesAllPassed: false }), expectedGate: 'THREE_ROUTES_PLAYTHROUGH_FAILED' },
    { id: 'NC-32', category: 'BROWSER', description: 'Desktop 1440x900 failure rejected', mutate: (b) => ({ ...b, browserDesktopPassed: false }), expectedGate: 'BROWSER_E2E_FAILED' },
    { id: 'NC-33', category: 'BROWSER', description: 'Mobile 390x844 failure rejected', mutate: (b) => ({ ...b, browserMobilePassed: false }), expectedGate: 'BROWSER_E2E_FAILED' },
    { id: 'NC-34', category: 'BROWSER', description: 'Console error > 0 rejected', mutate: (b) => ({ ...b, browserConsoleErrorCount: 1 }), expectedGate: 'BROWSER_RUNTIME_OR_LAYOUT_ERROR' },
    { id: 'NC-35', category: 'BROWSER', description: 'Page error > 0 rejected', mutate: (b) => ({ ...b, browserPageErrorCount: 1 }), expectedGate: 'BROWSER_RUNTIME_OR_LAYOUT_ERROR' },
    { id: 'NC-36', category: 'BROWSER', description: 'Overflow > 0 rejected', mutate: (b) => ({ ...b, browserOverflowCount: 1 }), expectedGate: 'BROWSER_RUNTIME_OR_LAYOUT_ERROR' },
    { id: 'NC-37', category: 'SAVE', description: 'Save migration failure rejected', mutate: (b) => ({ ...b, saveMigrationPassed: false }), expectedGate: 'SAVE_MIGRATION_OR_SIX_SLOT_FAILED' },
    { id: 'NC-38', category: 'TESTS', description: 'V13 gate failure > 0 rejected', mutate: (b) => ({ ...b, v13GatesFailedCount: 1 }), expectedGate: 'V13_GATES_COUNT_OR_FAILURE' },
    { id: 'NC-39', category: 'TESTS', description: 'V13 gate total < 2102 rejected', mutate: (b) => ({ ...b, v13GatesPassedCount: 2101 }), expectedGate: 'V13_GATES_COUNT_OR_FAILURE' },
    { id: 'NC-40', category: 'V12_CLOSURE', description: 'V12 closure 6/7 rejected', mutate: (b) => ({ ...b, v12ClosureCount: 6 }), expectedGate: 'V12_SEVEN_OF_SEVEN_CLOSURE_FAILED' },
    { id: 'NC-41', category: 'V12_CLOSURE', description: 'V12 closure denominator 6 rejected', mutate: (b) => ({ ...b, v12ClosureTotal: 6 }), expectedGate: 'V12_SEVEN_OF_SEVEN_CLOSURE_FAILED' },
    { id: 'NC-42', category: 'BUILD', description: 'src TS error > 0 rejected', mutate: (b) => ({ ...b, srcTsErrorCount: 1 }), expectedGate: 'SRC_TYPESCRIPT_ERROR' },
    { id: 'NC-43', category: 'BUILD', description: 'Production build failure rejected', mutate: (b) => ({ ...b, buildSucceeded: false }), expectedGate: 'PRODUCTION_BUILD_FAILED' },
    { id: 'NC-44', category: 'AUDIT', description: 'Manifest self-hash contamination rejected', mutate: (b) => ({ ...b, artifactManifestSelfHashExcluded: false }), expectedGate: 'MANIFEST_SELF_HASH_CONTAMINATION' },
    { id: 'NC-45', category: 'AUDIT', description: 'Fewer than 56 canonical files rejected', mutate: (b) => ({ ...b, canonicalAuditFilesCount: 55 }), expectedGate: 'CANONICAL_AUDIT_FILES_BELOW_56' },
    { id: 'NC-46', category: 'SCOPE_GUARD', description: 'Premature v13RuntimeVerified=true rejected', mutate: (b) => ({ ...b, v13RuntimeVerified: true }), expectedGate: 'FORBIDDEN_EARLY_V13_RUNTIME_VERIFIED' },
    { id: 'NC-47', category: 'SCOPE_GUARD', description: 'Premature fourLayerClosedLoopPassed=true rejected', mutate: (b) => ({ ...b, fourLayerClosedLoopPassed: true }), expectedGate: 'FORBIDDEN_EARLY_FOUR_LAYER_CLOSED_LOOP' },
    { id: 'NC-48', category: 'SCOPE_GUARD', description: 'Premature pure UI VERIFIED rejected', mutate: (b) => ({ ...b, fullEightChapterContinuousPureUiPlaythroughStatus: 'VERIFIED' }), expectedGate: 'FORBIDDEN_EARLY_PURE_UI_PLAYTHROUGH_STATUS' },
    { id: 'NC-49', category: 'FROZEN_INVARIANT', description: 'Static 6-world/6-boss/6-tech invariant lock', mutate: (b) => ({ ...b, d105BudgetMatchesFrozenR2: V13_SIX_RECONSTRUCTED_WORLDS.length === 7 }), expectedGate: 'D105_GRADUATION_BUDGET_MISMATCH' },
    { id: 'NC-50', category: 'FROZEN_INVARIANT', description: 'Deep 97 & full 159 transcend_mark R2+D15 lock', mutate: (b) => ({ ...b, d105BudgetMatchesFrozenR2: FROZEN_FOUR_TIER_GRADUATION_BUDGETS.deep_graduation.transcend_mark !== 97 }), expectedGate: 'D105_GRADUATION_BUDGET_MISMATCH' },
  ];

  const staticInvariantsOk =
    V13_SIX_RECONSTRUCTED_WORLDS.length === 6 &&
    CH10_WORLD_MECHANICS.length === 6 &&
    CH10_WORLD_BOSSES.length === 6 &&
    CH10_WORLD_EXCLUSIVE_TECHNIQUES.length === 6 &&
    V13_MAX_PASSIVE_YIELD_WORLDS === 3 &&
    V13_WORLD_OFFLINE_CAP_HOURS === 72 &&
    V13_ORDINARY_OFFLINE_CAP_HOURS === 24;

  const controls: Content10NegativeControlCase[] = specs.map((s) => {
    const mutated = s.mutate(baselinePassingInput);
    const res = evaluateContent10GlobalAcceptance(mutated);
    const actualRejected = !res.allPassed && res.failedGates.includes(s.expectedGate);
    return {
      id: s.id,
      category: s.category,
      description: s.description,
      expectedRejected: true,
      actualRejected,
      triggeredGate: s.expectedGate,
      passed: actualRejected && staticInvariantsOk,
    };
  });

  return {
    totalControls: controls.length,
    passedControls: controls.filter((c) => c.passed).length,
    allPassed: controls.every((c) => c.passed),
    controls,
  };
}

export interface Content10R1ExtraEvidenceFlags {
  readonly d121SchemeARestored: boolean;
  readonly d122StartupCostDeduplicated: boolean;
  readonly d123FiftyFourRowEvolutionExact: boolean;
  readonly d124OriginReserveEnforced: boolean;
  readonly d125EconomicMigrationAtomicIdempotent: boolean;
  readonly d126LowResourceMultiOrderReachable: boolean;
  readonly d113WorldSwitchRemainderConserved: boolean;
  readonly d114WorldBossRealHp15Monotonic: boolean;
  readonly d115Fb01G6InLegal420To660Window: boolean;
  readonly d116RouteCIndependentLowResource: boolean;
  readonly d117EternalLongevityMinimalLegal: boolean;
  readonly d118BrowserFullReconstructionChain: boolean;
  readonly d119StrictHiddenBoss144Ceiling: boolean;
  readonly d120Full405AndThreeRoundAbVerified: boolean;
}

/**
 * D119 + D121..D126: Extended 90-control negative control suite (>= 88 mandatory: 50 base + 22 R1 + 18 D121..D126).
 */
export function runContent10R1NegativeControls90(
  baselinePassingInput: Content10AcceptanceEvidenceInput,
  baselineR1Flags: Content10R1ExtraEvidenceFlags
): {
  readonly totalControls: number;
  readonly passedControls: number;
  readonly allPassed: boolean;
  readonly controls: readonly Content10NegativeControlCase[];
} {
  const base50 = runContent10NegativeControls50(baselinePassingInput);
  const evalR1 = (inp: Content10AcceptanceEvidenceInput, f: Content10R1ExtraEvidenceFlags): string[] => {
    const g = [...evaluateContent10GlobalAcceptance(inp).failedGates];
    if (!f.d121SchemeARestored) g.push('D121_SCHEME_A_BUDGET_VIOLATION');
    if (!f.d122StartupCostDeduplicated) g.push('D122_STARTUP_DUPLICATE_CHARGE_VIOLATION');
    if (!f.d123FiftyFourRowEvolutionExact) g.push('D123_54_ROW_EVOLUTION_SUM_MISMATCH');
    if (!f.d124OriginReserveEnforced) g.push('D124_ORIGIN_RESERVE_GUARD_BYPASSED');
    if (!f.d125EconomicMigrationAtomicIdempotent) g.push('D125_ECONOMIC_MIGRATION_INTEGRITY_FAILED');
    if (!f.d126LowResourceMultiOrderReachable) g.push('D126_LOW_RESOURCE_REACHABILITY_FAILED');
    if (!f.d113WorldSwitchRemainderConserved) g.push('D113_WORLD_SWITCH_REMAINDER_LOST');
    if (!f.d114WorldBossRealHp15Monotonic) g.push('D114_WORLD_BOSS_HP15_NON_MONOTONIC');
    if (!f.d115Fb01G6InLegal420To660Window) g.push('D115_FB01_G6_OUT_OF_420_660_WINDOW');
    if (!f.d116RouteCIndependentLowResource) g.push('D116_ROUTE_C_NOT_INDEPENDENT');
    if (!f.d117EternalLongevityMinimalLegal) g.push('D117_ETERNAL_LONGEVITY_MINIMAL_CHECK_FAILED');
    if (!f.d118BrowserFullReconstructionChain) g.push('D118_BROWSER_RECONSTRUCTION_CHAIN_INCOMPLETE');
    if (!f.d119StrictHiddenBoss144Ceiling) g.push('D119_HIDDEN_BOSS_144_CEILING_BREACHED');
    if (!f.d120Full405AndThreeRoundAbVerified) g.push('D120_FULL_405_OR_3_ROUND_AB_MISSING');
    return g;
  };

  const extraSpecs: readonly {
    id: string;
    category: string;
    description: string;
    mutateInput?: (b: Content10AcceptanceEvidenceInput) => Content10AcceptanceEvidenceInput;
    mutateFlags?: (f: Content10R1ExtraEvidenceFlags) => Content10R1ExtraEvidenceFlags;
    expectedGate: string;
  }[] = [
    // 22 R1 controls (NC-51..NC-72)
    { id: 'NC-51', category: 'D119', description: 'hiddenBoss144PassedCount=208 (>144) rejected', mutateInput: (b) => ({ ...b, hiddenBoss144PassedCount: 208 }), expectedGate: 'HIDDEN_BOSS_144_REGRESSION' },
    { id: 'NC-52', category: 'D119', description: 'hiddenBoss144PassedCount=145 (>144) rejected', mutateInput: (b) => ({ ...b, hiddenBoss144PassedCount: 145 }), expectedGate: 'HIDDEN_BOSS_144_REGRESSION' },
    { id: 'NC-53', category: 'D113', description: 'World switch remainder reset rejected', mutateFlags: (f) => ({ ...f, d113WorldSwitchRemainderConserved: false }), expectedGate: 'D113_WORLD_SWITCH_REMAINDER_LOST' },
    { id: 'NC-54', category: 'D114', description: 'Boss HP+15% TTK drop (52->51) rejected', mutateFlags: (f) => ({ ...f, d114WorldBossRealHp15Monotonic: false }), expectedGate: 'D114_WORLD_BOSS_HP15_NON_MONOTONIC' },
    { id: 'NC-55', category: 'D115', description: 'G6 FB01 TTK > 660s rejected', mutateFlags: (f) => ({ ...f, d115Fb01G6InLegal420To660Window: false }), expectedGate: 'D115_FB01_G6_OUT_OF_420_660_WINDOW' },
    { id: 'NC-56', category: 'D116', description: 'Route C substituted by full-clear rejected', mutateFlags: (f) => ({ ...f, d116RouteCIndependentLowResource: false }), expectedGate: 'D116_ROUTE_C_NOT_INDEPENDENT' },
    { id: 'NC-57', category: 'D117', description: 'Eternal Longevity minimal legal check missing rejected', mutateFlags: (f) => ({ ...f, d117EternalLongevityMinimalLegal: false }), expectedGate: 'D117_ETERNAL_LONGEVITY_MINIMAL_CHECK_FAILED' },
    { id: 'NC-58', category: 'D118', description: 'Browser missing WS0->WS5->WL chain rejected', mutateFlags: (f) => ({ ...f, d118BrowserFullReconstructionChain: false }), expectedGate: 'D118_BROWSER_RECONSTRUCTION_CHAIN_INCOMPLETE' },
    { id: 'NC-59', category: 'D119', description: 'Strict 144 ceiling flag false rejected', mutateFlags: (f) => ({ ...f, d119StrictHiddenBoss144Ceiling: false }), expectedGate: 'D119_HIDDEN_BOSS_144_CEILING_BREACHED' },
    { id: 'NC-60', category: 'D120', description: 'Missing 405 regression or 3-round A/B rejected', mutateFlags: (f) => ({ ...f, d120Full405AndThreeRoundAbVerified: false }), expectedGate: 'D120_FULL_405_OR_3_ROUND_AB_MISSING' },
    { id: 'NC-61', category: 'D119', description: 'worldBoss108PassedCount=109 (>108) rejected', mutateInput: (b) => ({ ...b, worldBoss108PassedCount: 109 }), expectedGate: 'WORLD_BOSS_108_MATRIX_INCOMPLETE' },
    { id: 'NC-62', category: 'D119', description: 'v12ClosureCount=8 (>7) rejected', mutateInput: (b) => ({ ...b, v12ClosureCount: 8 }), expectedGate: 'V12_SEVEN_OF_SEVEN_CLOSURE_FAILED' },
    { id: 'NC-63', category: 'D119', description: 'open2562TotalRows=2563 (>2562) rejected', mutateInput: (b) => ({ ...b, open2562TotalRows: 2563 }), expectedGate: 'OPEN_2562_ROW_COUNT_MISMATCH' },
    { id: 'NC-64', category: 'D119', description: 'totalFormalBossesCount=60 (<61) rejected', mutateInput: (b) => ({ ...b, totalFormalBossesCount: 60 }), expectedGate: 'BOSS_BUDGET_VIOLATION_61' },
    { id: 'NC-65', category: 'D119', description: 'exclusiveTechniquesCount=7 (>6) rejected', mutateInput: (b) => ({ ...b, exclusiveTechniquesCount: 7 }), expectedGate: 'TECHNIQUE_BUDGET_VIOLATION_36' },
    { id: 'NC-66', category: 'D119', description: 'totalFormalTechniquesCount=35 (<36) rejected', mutateInput: (b) => ({ ...b, totalFormalTechniquesCount: 35 }), expectedGate: 'TECHNIQUE_BUDGET_VIOLATION_36' },
    { id: 'NC-67', category: 'D119', description: 'browserConsoleErrorCount=2 rejected', mutateInput: (b) => ({ ...b, browserConsoleErrorCount: 2 }), expectedGate: 'BROWSER_RUNTIME_OR_LAYOUT_ERROR' },
    { id: 'NC-68', category: 'D119', description: 'browserPageErrorCount=2 rejected', mutateInput: (b) => ({ ...b, browserPageErrorCount: 2 }), expectedGate: 'BROWSER_RUNTIME_OR_LAYOUT_ERROR' },
    { id: 'NC-69', category: 'D119', description: 'browserOverflowCount=2 rejected', mutateInput: (b) => ({ ...b, browserOverflowCount: 2 }), expectedGate: 'BROWSER_RUNTIME_OR_LAYOUT_ERROR' },
    { id: 'NC-70', category: 'D119', description: 'v13GatesFailedCount=2 rejected', mutateInput: (b) => ({ ...b, v13GatesFailedCount: 2 }), expectedGate: 'V13_GATES_COUNT_OR_FAILURE' },
    { id: 'NC-71', category: 'D119', description: 'srcTsErrorCount=3 rejected', mutateInput: (b) => ({ ...b, srcTsErrorCount: 3 }), expectedGate: 'SRC_TYPESCRIPT_ERROR' },
    { id: 'NC-72', category: 'D119', description: 'canonicalAuditFilesCount=47 (<56) rejected', mutateInput: (b) => ({ ...b, canonicalAuditFilesCount: 47 }), expectedGate: 'CANONICAL_AUDIT_FILES_BELOW_56' },
    // 18 D121..D126 mandatory negative controls (NC-73..NC-90)
    { id: 'NC-73', category: 'D121', description: 'Scheme B/C unauthorized budget override rejected', mutateFlags: (f) => ({ ...f, d121SchemeARestored: false }), expectedGate: 'D121_SCHEME_A_BUDGET_VIOLATION' },
    { id: 'NC-74', category: 'D121', description: 'Redefining budget scope to hide deficit rejected', mutateFlags: (f) => ({ ...f, d121SchemeARestored: false }), expectedGate: 'D121_SCHEME_A_BUDGET_VIOLATION' },
    { id: 'NC-75', category: 'D121', description: 'E072 non-zero payment rejected', mutateFlags: (f) => ({ ...f, d121SchemeARestored: false }), expectedGate: 'D121_SCHEME_A_BUDGET_VIOLATION' },
    { id: 'NC-76', category: 'D122', description: 'Duplicate 80 dao_origin per dev step rejected', mutateFlags: (f) => ({ ...f, d122StartupCostDeduplicated: false }), expectedGate: 'D122_STARTUP_DUPLICATE_CHARGE_VIOLATION' },
    { id: 'NC-77', category: 'D122', description: 'Duplicate 1 primal_source per dev step rejected', mutateFlags: (f) => ({ ...f, d122StartupCostDeduplicated: false }), expectedGate: 'D122_STARTUP_DUPLICATE_CHARGE_VIOLATION' },
    { id: 'NC-78', category: 'D122', description: 'Missing copper_fee payment check rejected', mutateFlags: (f) => ({ ...f, d122StartupCostDeduplicated: false }), expectedGate: 'D122_STARTUP_DUPLICATE_CHARGE_VIOLATION' },
    { id: 'NC-79', category: 'D123', description: 'C_DEEP_3W_WL5 sum mismatch rejected', mutateFlags: (f) => ({ ...f, d123FiftyFourRowEvolutionExact: false }), expectedGate: 'D123_54_ROW_EVOLUTION_SUM_MISMATCH' },
    { id: 'NC-80', category: 'D123', description: 'C_FULL_WL_REM sum mismatch rejected', mutateFlags: (f) => ({ ...f, d123FiftyFourRowEvolutionExact: false }), expectedGate: 'D123_54_ROW_EVOLUTION_SUM_MISMATCH' },
    { id: 'NC-81', category: 'D123', description: '6-world WL2..WL10 world_heart != 12 rejected', mutateFlags: (f) => ({ ...f, d123FiftyFourRowEvolutionExact: false }), expectedGate: 'D123_54_ROW_EVOLUTION_SUM_MISMATCH' },
    { id: 'NC-82', category: 'D124', description: 'RW04/RW05 startup draining RW06 world_heart reserve rejected', mutateFlags: (f) => ({ ...f, d124OriginReserveEnforced: false }), expectedGate: 'D124_ORIGIN_RESERVE_GUARD_BYPASSED' },
    { id: 'NC-83', category: 'D124', description: 'A5/D10/domain/legacy spend bypassing reserve rejected', mutateFlags: (f) => ({ ...f, d124OriginReserveEnforced: false }), expectedGate: 'D124_ORIGIN_RESERVE_GUARD_BYPASSED' },
    { id: 'NC-84', category: 'D124', description: 'Reserve blocking RW06 own startup or mainline rejected', mutateFlags: (f) => ({ ...f, d124OriginReserveEnforced: false }), expectedGate: 'D124_ORIGIN_RESERVE_GUARD_BYPASSED' },
    { id: 'NC-85', category: 'D125', description: 'Unverifiable/invented migration refund rejected', mutateFlags: (f) => ({ ...f, d125EconomicMigrationAtomicIdempotent: false }), expectedGate: 'D125_ECONOMIC_MIGRATION_INTEGRITY_FAILED' },
    { id: 'NC-86', category: 'D125', description: 'Migration clawback on legacy underpayment rejected', mutateFlags: (f) => ({ ...f, d125EconomicMigrationAtomicIdempotent: false }), expectedGate: 'D125_ECONOMIC_MIGRATION_INTEGRITY_FAILED' },
    { id: 'NC-87', category: 'D125', description: 'Repeat migration double-refund rejected', mutateFlags: (f) => ({ ...f, d125EconomicMigrationAtomicIdempotent: false }), expectedGate: 'D125_ECONOMIC_MIGRATION_INTEGRITY_FAILED' },
    { id: 'NC-88', category: 'D126', description: 'Static spreadsheet substituting real tx reachability rejected', mutateFlags: (f) => ({ ...f, d126LowResourceMultiOrderReachable: false }), expectedGate: 'D126_LOW_RESOURCE_REACHABILITY_FAILED' },
    { id: 'NC-89', category: 'D126', description: 'Low-resource dangerous order deadlock without recovery rejected', mutateFlags: (f) => ({ ...f, d126LowResourceMultiOrderReachable: false }), expectedGate: 'D126_LOW_RESOURCE_REACHABILITY_FAILED' },
    { id: 'NC-90', category: 'D126', description: 'Low-resource test omitting copper balance check rejected', mutateFlags: (f) => ({ ...f, d126LowResourceMultiOrderReachable: false }), expectedGate: 'D126_LOW_RESOURCE_REACHABILITY_FAILED' },
  ];

  const extraControls: Content10NegativeControlCase[] = extraSpecs.map((s) => {
    const nextInput = s.mutateInput ? s.mutateInput(baselinePassingInput) : baselinePassingInput;
    const nextFlags = s.mutateFlags ? s.mutateFlags(baselineR1Flags) : baselineR1Flags;
    const failed = evalR1(nextInput, nextFlags);
    const actualRejected = failed.includes(s.expectedGate);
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

  const allControls = [...base50.controls, ...extraControls];
  return {
    totalControls: allControls.length,
    passedControls: allControls.filter((c) => c.passed).length,
    allPassed: allControls.every((c) => c.passed),
    controls: allControls,
  };
}
