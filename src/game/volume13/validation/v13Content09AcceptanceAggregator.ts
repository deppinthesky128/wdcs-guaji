/**
 * Stage XIII-CONTENT-09 (WP-00F / D96):
 * Strict Global Acceptance Aggregator with >= 24 Negative Controls.
 * - allPassed is STRICTLY computed from every mandatory sub-gate (never hardcoded true).
 * - Any failure in D91..D96, 8 hidden maps, 96 nodes, 8 hidden quests, 6 hidden events,
 *   HC01..HC08 combat, canon protection, H06 non-duplication, H08 eternal_longevity block,
 *   RW01..RW06 unactivated guard, BP-07 absence, REALMS.length===30, V12 7/7 closure,
 *   3-route independence, or browser E2E MUST cause allPassed=false.
 */

export interface V13Content09SubGates {
  readonly d91CombatAuthorityVerified: boolean;
  readonly d91G6WithinEnvelope: boolean;
  readonly d91G7EvaluatedAgainstFrozenBenchmark: boolean;
  readonly d91FourBuildClassesSeparated: boolean;
  readonly d92Matrix2562Complete: boolean;
  readonly d92Fb01P5SafeguardVerified: boolean;
  readonly d92ZeroFabricatedPassOnBlocked: boolean;
  readonly d93EndingCumulativeTieringVerified: boolean;
  readonly d93LegacyExcessPreservedNoClawback: boolean;
  readonly d94ThreeIndependentRoutesPassed: boolean;
  readonly d95V12ClosureSevenOfSeven: boolean;
  readonly d95RealmsLengthExactly30: boolean;
  readonly hiddenMapsCountExactly8: boolean;
  readonly hiddenNodesCountExactly96AndTotal560: boolean;
  readonly hiddenQuestChainsCountExactly8: boolean;
  readonly hiddenEventsCountExactly6AndTotal48: boolean;
  readonly hiddenBossesCountExactly8WithinFrozen61: boolean;
  readonly hiddenBossTtkAllWithin90To240: boolean;
  readonly hiddenBossZeroPhaseSkipAndFinite: boolean;
  readonly canonProtectionZeroKillableEmperor: boolean;
  readonly h06ZeroFb01Q12E072Duplication: boolean;
  readonly h08EternalLongevityStrictlyBlocked: boolean;
  readonly reconstructedWorldsRw01To06Unactivated: boolean;
  readonly officialBuildPresetsStrictly6NoBp07: boolean;
  readonly browserDesktopAndMobilePassed: boolean;
  readonly browserZeroConsoleAndPageErrors: boolean;
  readonly statusFlagsHonestNotPrematureFinal: boolean;
}

export interface V13Content09AcceptanceSummary {
  readonly stageId: 'XIII-CONTENT-09';
  readonly allPassed: boolean;
  readonly passedSubGateCount: number;
  readonly totalSubGateCount: number;
  readonly failedSubGates: readonly string[];
  readonly statusFlags: {
    readonly v13Content09RuntimeVerified: boolean;
    readonly v13HiddenMapsRuntimeVerified: boolean;
    readonly v13RuntimeVerified: false;
    readonly fourLayerClosedLoopPassed: false;
    readonly reconstructedWorldsUnactivated: true;
    readonly eternalLongevityBlocked: true;
    readonly fullEightChapterContinuousPureUiPlaythroughStatus: 'PENDING_FINAL_ACCEPTANCE';
  };
}

export function evaluateContent09Acceptance(gates: V13Content09SubGates): V13Content09AcceptanceSummary {
  const entries = Object.entries(gates) as [keyof V13Content09SubGates, boolean][];
  const failedSubGates = entries.filter(([, ok]) => ok !== true).map(([k]) => k);
  const allPassed = failedSubGates.length === 0 && entries.length === 27;
  return {
    stageId: 'XIII-CONTENT-09',
    allPassed,
    passedSubGateCount: entries.length - failedSubGates.length,
    totalSubGateCount: entries.length,
    failedSubGates,
    statusFlags: {
      v13Content09RuntimeVerified: allPassed,
      v13HiddenMapsRuntimeVerified: allPassed,
      v13RuntimeVerified: false,
      fourLayerClosedLoopPassed: false,
      reconstructedWorldsUnactivated: true,
      eternalLongevityBlocked: true,
      fullEightChapterContinuousPureUiPlaythroughStatus: 'PENDING_FINAL_ACCEPTANCE',
    },
  };
}

export interface V13Content09NegativeControlResult {
  readonly id: string;
  readonly mutatedField: keyof V13Content09SubGates;
  readonly description: string;
  readonly expectedAllPassed: false;
  readonly observedAllPassed: boolean;
  readonly passed: boolean;
}

export function runContent09AcceptanceNegativeControls(
  cleanPassingGates: V13Content09SubGates
): {
  readonly totalControls: number;
  readonly passedControls: number;
  readonly allNegativeControlsPassed: boolean;
  readonly results: readonly V13Content09NegativeControlResult[];
} {
  const descriptions: Record<keyof V13Content09SubGates, string> = {
    d91CombatAuthorityVerified: 'D91 combat authority verification fails',
    d91G6WithinEnvelope: 'D91 G6 median outside 420-660s envelope',
    d91G7EvaluatedAgainstFrozenBenchmark: 'D91 G7 conflated with G6 target instead of frozen benchmark',
    d91FourBuildClassesSeparated: 'D91 fails to separate 4 build classes',
    d92Matrix2562Complete: 'D92 matrix row count != 2562',
    d92Fb01P5SafeguardVerified: 'D92 FB01 P5 energy safeguard timeline missing',
    d92ZeroFabricatedPassOnBlocked: 'D92 fabricates official pass on blocked RW boss',
    d93EndingCumulativeTieringVerified: 'D93 ending reward cumulative tiering fails',
    d93LegacyExcessPreservedNoClawback: 'D93 legacy excess ending reward clawed back',
    d94ThreeIndependentRoutesPassed: 'D94 3-route hidden playthrough fails or cross-contaminates',
    d95V12ClosureSevenOfSeven: 'D95 V12 full closure < 7/7',
    d95RealmsLengthExactly30: 'D95 REALMS.length !== 30',
    hiddenMapsCountExactly8: 'Hidden maps count != 8',
    hiddenNodesCountExactly96AndTotal560: 'Hidden nodes != 96 or total != 560',
    hiddenQuestChainsCountExactly8: 'Hidden quest chains != 8',
    hiddenEventsCountExactly6AndTotal48: 'Hidden events != 6 or total != 48',
    hiddenBossesCountExactly8WithinFrozen61: 'Hidden bosses duplicated outside frozen 61 registry',
    hiddenBossTtkAllWithin90To240: 'Hidden boss TTK out of 90-240s target envelope',
    hiddenBossZeroPhaseSkipAndFinite: 'Hidden boss phase skip or non-finite value detected',
    canonProtectionZeroKillableEmperor: 'Canon violation: killable emperor body detected',
    h06ZeroFb01Q12E072Duplication: 'H06 duplicates FB01/Q12/E072/transcend scripture',
    h08EternalLongevityStrictlyBlocked: 'H08 prematurely unlocks eternal_longevity ending',
    reconstructedWorldsRw01To06Unactivated: 'RW01..RW06 prematurely activated in CONTENT-09',
    officialBuildPresetsStrictly6NoBp07: 'Forbidden BP-07 build preset detected',
    browserDesktopAndMobilePassed: 'Desktop or Mobile browser E2E fails',
    browserZeroConsoleAndPageErrors: 'Browser console or uncaught page error detected',
    statusFlagsHonestNotPrematureFinal: 'Prematurely sets v13RuntimeVerified=true or fourLayerClosedLoopPassed=true',
  };

  const results: V13Content09NegativeControlResult[] = (
    Object.keys(descriptions) as (keyof V13Content09SubGates)[]
  ).map((field, idx) => {
    const mutated: V13Content09SubGates = { ...cleanPassingGates, [field]: false };
    const evalRes = evaluateContent09Acceptance(mutated);
    return {
      id: `NC-C09-${String(idx + 1).padStart(2, '0')}`,
      mutatedField: field,
      description: descriptions[field],
      expectedAllPassed: false,
      observedAllPassed: evalRes.allPassed,
      passed: evalRes.allPassed === false && evalRes.failedSubGates.includes(field),
    };
  });

  const passedControls = results.filter((r) => r.passed).length;
  return {
    totalControls: results.length,
    passedControls,
    allNegativeControlsPassed: passedControls === results.length && results.length >= 24,
    results,
  };
}
