/**
 * Stage XIII-CONTENT-08-R1 (WP-10 / D89):
 * Unified Global Acceptance Aggregator.
 *
 * Strict Rules:
 * - `allPassed` is NEVER manually set or hardcoded to `true`.
 * - Every required sub-check MUST be explicitly present and boolean `true`.
 * - Any `false`, `null`, `undefined`, NaN, or missing required field immediately sets `allPassed = false`.
 * - Enforces all D83-D90 numerical & invariant thresholds directly from structured evidence payloads.
 */

export interface Content08R1SubcheckResult {
  readonly id: string;
  readonly category:
    | 'D83_ROUTES_ENDINGS'
    | 'D84_ECONOMY'
    | 'D85_T12_ATOMIC'
    | 'D86_FB01_MATRIX'
    | 'D87_CH8_COMBAT'
    | 'D88_MAIN_QUESTS'
    | 'D89_FAULT_AND_SCOPE'
    | 'D90_BROWSER_E2E';
  readonly passed: boolean;
  readonly reason: string;
}

export interface Content08R1AcceptanceInput {
  readonly threePlaythrough?: {
    readonly routeA?: {
      readonly passed?: boolean | null;
      readonly finalRealm?: string | null;
      readonly finalAuthority?: string | null;
      readonly finalEnding?: string | null;
      readonly fb01Cleared?: boolean | null;
      readonly e072Granted?: boolean | null;
      readonly transcendScriptureGranted?: boolean | null;
      readonly mainQuestsCompleted?: number | null;
    } | null;
    readonly routeB?: {
      readonly passed?: boolean | null;
      readonly finalRealm?: string | null;
      readonly finalAuthority?: string | null;
      readonly finalEnding?: string | null;
      readonly fb01Cleared?: boolean | null;
      readonly mainQuestsCompleted?: number | null;
      readonly nodesCompleted?: number | null;
    } | null;
    readonly routeC?: {
      readonly passed?: boolean | null;
      readonly finalRealm?: string | null;
      readonly independentFromB?: boolean | null;
    } | null;
  } | null;
  readonly endingEligibility?: {
    readonly eternalGuardian?: {
      readonly verifiedInRouteA?: boolean | null;
      readonly authorityTier?: string | null;
    } | null;
    readonly transcendAllWorlds?: {
      readonly verifiedInRouteB?: boolean | null;
      readonly authorityTier?: string | null;
    } | null;
    readonly eternalLongevityBlocked?: boolean | null;
  } | null;
  readonly t12Atomic?: {
    readonly passed?: boolean | null;
    readonly ritualStagesCompleted?: number | null;
    readonly realmAfter?: string | null;
    readonly authorityTierAfter?: string | null;
    readonly daoFruitAfter?: number | null;
    readonly allSevenProofsAtS3?: boolean | null;
    readonly worldHeartAfter?: number | null;
    readonly transcendMarkAfter?: number | null;
    readonly negativeControlsPassed?: number | null;
    readonly negativeControlsTotal?: number | null;
    readonly realmsLength?: number | null;
  } | null;
  readonly economyConservation?: {
    readonly passed?: boolean | null;
    readonly preT12WorldHeartSupply?: number | null;
    readonly preT12WorldHeartMandatoryCost?: number | null;
    readonly preT12WorldHeartSurplus?: number | null;
    readonly preT12TranscendMarkSupply?: number | null;
    readonly preT12TranscendMarkMandatoryCost?: number | null;
    readonly preT12TranscendMarkSurplus?: number | null;
    readonly fourPhasesReconciled?: boolean | null;
    readonly d15DeepGradCost?: number | null;
    readonly d15FullCollectionCost?: number | null;
  } | null;
  readonly ch8Combat?: {
    readonly passed?: boolean | null;
    readonly rb22TtkSec?: number | null;
    readonly rb22ActiveCombatSec?: number | null;
    readonly rb23TtkSec?: number | null;
    readonly rb23ActiveCombatSec?: number | null;
    readonly rb24TtkSec?: number | null;
    readonly rb24ActiveCombatSec?: number | null;
    readonly regularMonsterCount?: number | null;
    readonly regularMonsterTotalFights?: number | null;
    readonly zeroPhaseSkip?: boolean | null;
    readonly allFinite?: boolean | null;
  } | null;
  readonly fb01AndMatrix?: {
    readonly fb01Passed?: boolean | null;
    readonly fb01TtkSec?: number | null;
    readonly fb01BuildsPassedCount?: number | null;
    readonly fb01FaultControlsPassed?: number | null;
    readonly fb01FaultControlsTotal?: number | null;
    readonly combatMatrixTotalScenarios?: number | null;
    readonly combatMatrixPassed?: boolean | null;
  } | null;
  readonly browserE2e?: {
    readonly passed?: boolean | null;
    readonly desktopGuardianPassed?: boolean | null;
    readonly desktopTrueEndingPassed?: boolean | null;
    readonly mobileGuardianPassed?: boolean | null;
    readonly mobileTrueEndingPassed?: boolean | null;
    readonly desktopMainQuestsCompleted?: number | null;
    readonly mobileMainQuestsCompleted?: number | null;
    readonly consoleErrorCount?: number | null;
    readonly pageErrorCount?: number | null;
  } | null;
  readonly scopeGuard?: {
    readonly v13RuntimeVerified?: boolean | null;
    readonly fourLayerClosedLoopPassed?: boolean | null;
    readonly hiddenMapsBlocked?: boolean | null;
    readonly reconstructedWorldsUnactivated?: boolean | null;
    readonly eternalLongevityBlocked?: boolean | null;
  } | null;
}

export interface Content08R1GlobalAcceptanceResult {
  readonly allPassed: boolean;
  readonly passedCount: number;
  readonly totalCount: number;
  readonly failedChecks: readonly string[];
  readonly subchecks: readonly Content08R1SubcheckResult[];
}

function isFiniteInRange(val: unknown, min: number, max: number): boolean {
  return typeof val === 'number' && Number.isFinite(val) && val >= min && val <= max;
}

export function evaluateContent08R1GlobalAcceptance(
  input: Content08R1AcceptanceInput | null | undefined
): Content08R1GlobalAcceptanceResult {
  const subchecks: Content08R1SubcheckResult[] = [];
  const add = (
    id: string,
    category: Content08R1SubcheckResult['category'],
    condition: boolean,
    reason: string
  ) => {
    subchecks.push({ id, category, passed: condition === true, reason });
  };

  const inp = input ?? {};
  const tp = inp.threePlaythrough;
  const ra = tp?.routeA;
  const rb = tp?.routeB;
  const rc = tp?.routeC;
  const end = inp.endingEligibility;
  const t12 = inp.t12Atomic;
  const econ = inp.economyConservation;
  const c8 = inp.ch8Combat;
  const fb = inp.fb01AndMatrix;
  const br = inp.browserE2e;
  const sc = inp.scopeGuard;

  // D83: Independent Route A (Guardian), Route B (True Ending), Route C (Recovery)
  add(
    'D83_ROUTE_A_PASSED',
    'D83_ROUTES_ENDINGS',
    ra?.passed === true,
    'Route A (Guardian) must explicitly pass'
  );
  add(
    'D83_ROUTE_A_GUARDIAN_NO_FB01_NO_Q12',
    'D83_ROUTES_ENDINGS',
    ra?.finalRealm === 'T12' &&
      ra?.finalAuthority === 'Q11' &&
      ra?.finalEnding === 'eternal_guardian' &&
      ra?.fb01Cleared === false &&
      ra?.e072Granted === false &&
      ra?.transcendScriptureGranted === false,
    'Route A must reach T12/Q11 -> eternal_guardian without FB01, Q12, E072, or transcend scripture'
  );
  add(
    'D83_ROUTE_B_TRUE_ENDING',
    'D83_ROUTES_ENDINGS',
    rb?.passed === true &&
      rb?.finalRealm === 'T12' &&
      rb?.finalAuthority === 'Q12' &&
      rb?.finalEnding === 'transcend_all_worlds' &&
      rb?.fb01Cleared === true &&
      rb?.nodesCompleted === 48,
    'Route B must complete all 48 nodes, FB01, Q12, and transcend_all_worlds'
  );
  add(
    'D83_ROUTE_C_INDEPENDENT_RECOVERY',
    'D83_ROUTES_ENDINGS',
    rc?.passed === true && rc?.finalRealm === 'T12' && rc?.independentFromB === true,
    'Route C must independently recover to T12 with distinct state from Route B'
  );
  add(
    'D83_ENDING_ELIGIBILITY_GUARDIAN_VERIFIED',
    'D83_ROUTES_ENDINGS',
    end?.eternalGuardian?.verifiedInRouteA === true &&
      end?.eternalGuardian?.authorityTier === 'Q11' &&
      end?.transcendAllWorlds?.verifiedInRouteB === true &&
      end?.transcendAllWorlds?.authorityTier === 'Q12' &&
      end?.eternalLongevityBlocked === true,
    'Ending eligibility must verify Guardian in Route A (Q11), True Ending in Route B (Q12), and Longevity blocked'
  );

  // D84: 4-phase Terminal Economy Conservation
  add(
    'D84_ECONOMY_PRE_T12_CONSERVATION',
    'D84_ECONOMY',
    econ?.passed === true &&
      econ?.preT12WorldHeartSupply === 16 &&
      econ?.preT12WorldHeartMandatoryCost === 8 &&
      econ?.preT12WorldHeartSurplus === 8 &&
      econ?.preT12TranscendMarkSupply === 40 &&
      econ?.preT12TranscendMarkMandatoryCost === 34 &&
      econ?.preT12TranscendMarkSurplus === 6,
    'Pre-T12 authority must strictly conserve WH 16-8=8 and TM 40-34=6'
  );
  add(
    'D84_ECONOMY_FOUR_PHASES_AND_D15',
    'D84_ECONOMY',
    econ?.fourPhasesReconciled === true &&
      econ?.d15DeepGradCost === 97 &&
      econ?.d15FullCollectionCost === 159,
    'All 4 economic phases (pre-T12, post-T12, post-FB01, post-ending) and D15 (97/159) must reconcile'
  );

  // D85: T12 Atomic Breakthrough
  add(
    'D85_T12_ATOMIC_COMMIT',
    'D85_T12_ATOMIC',
    t12?.passed === true &&
      t12?.ritualStagesCompleted === 7 &&
      t12?.realmAfter === 'T12' &&
      t12?.authorityTierAfter === 'Q11' &&
      t12?.daoFruitAfter === 300 &&
      t12?.allSevenProofsAtS3 === true &&
      t12?.worldHeartAfter === 8 &&
      t12?.transcendMarkAfter === 6 &&
      t12?.realmsLength === 30,
    'T12 atomic breakthrough must commit 7/7 ritual, T12/Q11/300/7xS3, WH=8, TM=6, REALMS=30'
  );
  add(
    'D85_T12_NEGATIVE_CONTROLS',
    'D85_T12_ATOMIC',
    typeof t12?.negativeControlsTotal === 'number' &&
      t12.negativeControlsTotal >= 12 &&
      t12.negativeControlsPassed === t12.negativeControlsTotal,
    'T12 atomic breakthrough must pass >= 12 negative controls with zero failures'
  );

  // D86: FB01 5-Phase, 6 Builds x G6/G7, 2562 Matrix, >=16 Fault Controls
  add(
    'D86_FB01_ONLINE_FIVE_PHASE_AND_BUILDS',
    'D86_FB01_MATRIX',
    fb?.fb01Passed === true &&
      isFiniteInRange(fb?.fb01TtkSec, 420, 660) &&
      typeof fb?.fb01BuildsPassedCount === 'number' &&
      fb.fb01BuildsPassedCount >= 12,
    'FB01 must pass 5-phase online combat in 420-660s across >= 12 formal build runs (BP-01..06 x G6/G7)'
  );
  add(
    'D86_FB01_FAULT_CONTROLS_AND_2562_MATRIX',
    'D86_FB01_MATRIX',
    typeof fb?.fb01FaultControlsTotal === 'number' &&
      fb.fb01FaultControlsTotal >= 16 &&
      fb.fb01FaultControlsPassed === fb.fb01FaultControlsTotal &&
      fb?.combatMatrixTotalScenarios === 2562 &&
      fb?.combatMatrixPassed === true,
    'FB01 atomic fault controls (>=16) and full 2562-scenario combat matrix must pass'
  );

  // D87: RB22/RB23/RB24 + 15 Regular Monsters x 3 Cohorts
  add(
    'D87_CH8_REGIONAL_BOSSES_CALIBRATED',
    'D87_CH8_COMBAT',
    c8?.passed === true &&
      isFiniteInRange(c8?.rb22TtkSec, 25, 75) &&
      isFiniteInRange(c8?.rb22ActiveCombatSec, 10, 65) &&
      isFiniteInRange(c8?.rb23TtkSec, 25, 75) &&
      isFiniteInRange(c8?.rb23ActiveCombatSec, 10, 65) &&
      isFiniteInRange(c8?.rb24TtkSec, 25, 75) &&
      isFiniteInRange(c8?.rb24ActiveCombatSec, 10, 65) &&
      c8?.zeroPhaseSkip === true &&
      c8?.allFinite === true,
    'RB22/RB23/RB24 must all pass real combat with TTK in 25-75s, activeCombatSec >= 10s, zero phase skip'
  );
  add(
    'D87_CH8_15_REGULAR_MONSTERS_THREE_COHORTS',
    'D87_CH8_COMBAT',
    c8?.regularMonsterCount === 15 &&
      typeof c8?.regularMonsterTotalFights === 'number' &&
      c8.regularMonsterTotalFights >= 45,
    'All 15 Chapter 8 regular monsters must be verified across min/std/deep cohorts (>= 45 mob fights)'
  );

  // D88: 8/8 Main Quests on Standard & Deep Routes
  add(
    'D88_MAIN_QUESTS_8_OF_8',
    'D88_MAIN_QUESTS',
    ra?.mainQuestsCompleted === 8 && rb?.mainQuestsCompleted === 8,
    'All 8 official Chapter 8 main quests must complete from trusted events on both Route A and Route B'
  );

  // D90: Real HTTP dist/ Chromium E2E (Desktop + Mobile, Guardian + True Ending, 8/8 MQ)
  add(
    'D90_BROWSER_E2E_BOTH_ROUTES_AND_MQ',
    'D90_BROWSER_E2E',
    br?.passed === true &&
      br?.desktopGuardianPassed === true &&
      br?.desktopTrueEndingPassed === true &&
      br?.mobileGuardianPassed === true &&
      br?.mobileTrueEndingPassed === true &&
      br?.desktopMainQuestsCompleted === 8 &&
      br?.mobileMainQuestsCompleted === 8 &&
      br?.consoleErrorCount === 0 &&
      br?.pageErrorCount === 0,
    'Real HTTP dist/ Chromium E2E must pass both Guardian and True Ending routes with 8/8 MQ on Desktop & Mobile'
  );

  // D89: Strict Scope & Non-Closed-Loop Boundaries
  add(
    'D89_SCOPE_BOUNDARY_GUARD',
    'D89_FAULT_AND_SCOPE',
    sc?.v13RuntimeVerified === false &&
      sc?.fourLayerClosedLoopPassed === false &&
      sc?.hiddenMapsBlocked === true &&
      sc?.reconstructedWorldsUnactivated === true &&
      sc?.eternalLongevityBlocked === true,
    'Scope guard must preserve v13RuntimeVerified=false, fourLayerClosedLoopPassed=false, hidden/RW/longevity locked'
  );

  const failedChecks = subchecks.filter((s) => !s.passed).map((s) => `${s.id}: ${s.reason}`);
  const passedCount = subchecks.length - failedChecks.length;
  const allPassed = subchecks.length > 0 && failedChecks.length === 0;

  return {
    allPassed,
    passedCount,
    totalCount: subchecks.length,
    failedChecks,
    subchecks,
  };
}
