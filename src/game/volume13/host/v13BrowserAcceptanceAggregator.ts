/**
 * Stage XIII-CONTENT-07-R1 (WP-02 / D72):
 * Strict browser E2E acceptance aggregator.
 * NEVER computes allPassed solely from consoleErrorCount === 0.
 * Every required check on BOTH Desktop (1440x900) and Mobile (390x844),
 * plus 5-viewport responsive checks, screenshots, and timeline assertions must pass.
 */

export interface V13ResponsiveCheckRecord {
  readonly viewport: string;
  readonly width: number;
  readonly height: number;
  readonly horizontalOverflowPx: number;
  readonly shot: string;
}

export interface V13ViewportRunRecord {
  readonly viewport: string;
  readonly width: number;
  readonly height: number;
  readonly startedFromCleanV12TrueEnding: boolean;
  readonly manualEntryExecuted: boolean;
  readonly badgeAfterEntry: string;
  readonly badgeCh6End: string;
  readonly badgeCh7T09: string;
  readonly badgeCh7End: string;
  readonly badgeAfterReload: string;
  readonly ch7CanonicalNamesPresent: boolean;
  readonly daoFruitEnd: number;
  readonly p07StageEnd: string;
  readonly ch7Closed: boolean;
  readonly ch8Locked: boolean;
  readonly persistedStorageKeyCount: number;
  readonly consoleErrorCount: number;
  readonly pageErrorCount: number;
  readonly requiredActionsExecuted: number;
  readonly requiredActionsExpected: number;
  readonly requiredAssertionsExecuted: number;
  readonly requiredAssertionsExpected: number;
  readonly earlyExit: boolean;
  readonly responsiveChecks: readonly V13ResponsiveCheckRecord[];
}

export interface V13BrowserAcceptanceInput {
  readonly distServedOverHttp: boolean;
  readonly desktop1440x900: V13ViewportRunRecord | null;
  readonly mobile390x844: V13ViewportRunRecord | null;
  readonly screenshotCount: number;
  readonly expectedMinScreenshots: number;
  readonly allScreenshotsExistOnDisk: boolean;
  readonly resultsFileComplete: boolean;
}

export interface V13BrowserAcceptanceEvaluation {
  readonly allPassed: boolean;
  readonly failedChecks: readonly string[];
  readonly desktopPassed: boolean;
  readonly mobilePassed: boolean;
  readonly responsivePassed: boolean;
  readonly artifactPassed: boolean;
  readonly checkedRuleCount: number;
}

function evaluateViewport(prefix: string, vp: V13ViewportRunRecord | null, failures: string[]): boolean {
  const before = failures.length;
  if (!vp) {
    failures.push(`${prefix}:missing_viewport_result`);
    return false;
  }
  if (!vp.startedFromCleanV12TrueEnding) failures.push(`${prefix}:not_started_from_clean_v12_true_ending`);
  if (!vp.manualEntryExecuted) failures.push(`${prefix}:manual_entry_not_executed`);
  if (!vp.badgeAfterEntry || vp.badgeAfterEntry.trim() === '') failures.push(`${prefix}:entry_badge_empty`);
  if (!vp.badgeCh7End || vp.badgeCh7End.trim() === '') failures.push(`${prefix}:terminal_badge_empty`);
  if (!vp.badgeCh7End.includes('T10')) failures.push(`${prefix}:terminal_realm_not_T10(${vp.badgeCh7End})`);
  if (!vp.badgeCh7End.includes('Q10')) failures.push(`${prefix}:terminal_permission_not_Q10(${vp.badgeCh7End})`);
  if (!vp.badgeAfterReload || !vp.badgeAfterReload.includes('T10') || !vp.badgeAfterReload.includes('Q10')) {
    failures.push(`${prefix}:reload_recovery_failed(${vp.badgeAfterReload})`);
  }
  if (!vp.ch7CanonicalNamesPresent) failures.push(`${prefix}:ch7_canonical_map_names_missing`);
  if (vp.daoFruitEnd !== 255) failures.push(`${prefix}:dao_fruit_not_255(${vp.daoFruitEnd})`);
  if (vp.p07StageEnd !== 'S2') failures.push(`${prefix}:p07_not_S2(${vp.p07StageEnd})`);
  if (!vp.ch7Closed) failures.push(`${prefix}:ch7_not_closed`);
  if (!vp.ch8Locked) failures.push(`${prefix}:ch8_not_locked`);
  if (vp.consoleErrorCount > 0) failures.push(`${prefix}:console_errors(${vp.consoleErrorCount})`);
  if (vp.pageErrorCount > 0) failures.push(`${prefix}:page_errors(${vp.pageErrorCount})`);
  if (vp.requiredActionsExecuted < vp.requiredActionsExpected || vp.requiredActionsExpected <= 0) {
    failures.push(`${prefix}:required_actions_incomplete(${vp.requiredActionsExecuted}/${vp.requiredActionsExpected})`);
  }
  if (vp.requiredAssertionsExecuted < vp.requiredAssertionsExpected || vp.requiredAssertionsExpected <= 0) {
    failures.push(`${prefix}:required_assertions_incomplete(${vp.requiredAssertionsExecuted}/${vp.requiredAssertionsExpected})`);
  }
  if (vp.earlyExit) failures.push(`${prefix}:test_early_exit`);
  return failures.length === before;
}

export function evaluateV13BrowserAcceptance(input: V13BrowserAcceptanceInput): V13BrowserAcceptanceEvaluation {
  const failures: string[] = [];
  if (!input.distServedOverHttp) failures.push('global:dist_not_served_over_http');

  const desktopPassed = evaluateViewport('desktop1440x900', input.desktop1440x900, failures);
  const mobilePassed = evaluateViewport('mobile390x844', input.mobile390x844, failures);

  const respBefore = failures.length;
  const respChecks = input.desktop1440x900?.responsiveChecks ?? [];
  if (respChecks.length < 5) {
    failures.push(`responsive:fewer_than_5_viewports(${respChecks.length})`);
  }
  for (const rc of respChecks) {
    if (rc.horizontalOverflowPx > 0) {
      failures.push(`responsive:horizontal_overflow(${rc.viewport}:${rc.horizontalOverflowPx}px)`);
    }
    if (!rc.shot) {
      failures.push(`responsive:missing_shot(${rc.viewport})`);
    }
  }
  const responsivePassed = failures.length === respBefore;

  const artBefore = failures.length;
  if (input.screenshotCount < input.expectedMinScreenshots) {
    failures.push(`artifact:insufficient_screenshots(${input.screenshotCount}<${input.expectedMinScreenshots})`);
  }
  if (!input.allScreenshotsExistOnDisk) {
    failures.push('artifact:screenshots_missing_on_disk');
  }
  if (!input.resultsFileComplete) {
    failures.push('artifact:results_file_incomplete');
  }
  const artifactPassed = failures.length === artBefore;

  return {
    allPassed: failures.length === 0,
    failedChecks: failures,
    desktopPassed,
    mobilePassed,
    responsivePassed,
    artifactPassed,
    checkedRuleCount: 38,
  };
}
