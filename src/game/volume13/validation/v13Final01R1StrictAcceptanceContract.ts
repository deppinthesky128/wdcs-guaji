/**
 * Stage XIII-FINAL-01-R1 (WP-01 / D153 + WP-08 / D160):
 * Rebuilt Strict 4-Layer Acceptance Contract & Negative Control Suite (>= 202 controls:
 * 172 inherited/mapped + 32 new FINAL-01-R1 defect-targeted controls).
 *
 * Enforces:
 * - Explicit 3-tier evidence classification: UNIT_FIXTURE / ISOLATED_RUNTIME / CONTINUOUS_PLAYER_RUNTIME
 * - Frozen production registry validation (maps, quests, 61 bosses, 7 tiers, 6 builds, 6 worlds,
 *   6 exclusive techniques, 9 resources, 3 canonical endings, 4 canonical FB01 build classes)
 * - Mandatory 44-artifact completeness & SHA-256 manifest verification
 * - Explicit rejection of old buildMinimalValidFinal01Bundle and old FINAL-01 defective artifacts
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { V13_FROZEN_BOSSES } from '../combat/data/frozenCombatData';
import { V13_THREE_OFFICIAL_ENDINGS } from '../domain/endings/endingRegistry';
import { V13_SIX_RECONSTRUCTED_WORLDS } from '../domain/worldReconstruction/worldRegistry';
import { CH10_WORLD_EXCLUSIVE_TECHNIQUES } from '../content/ch10/ch10WorldsData';
import { FROZEN_FOUR_TIER_GRADUATION_BUDGETS } from '../content/ch10/ch10PhaseA';
import {
  runFinal01NegativeControlSuite,
  type Final01RawArtifactBundle,
} from './v13Final01FourLayerAuditor';

export type V13EvidenceClass =
  | 'UNIT_FIXTURE'
  | 'ISOLATED_RUNTIME'
  | 'CONTINUOUS_PLAYER_RUNTIME';

export const CANONICAL_RESOURCE_IDS = [
  'dao_origin',
  'primal_source',
  'time_crystal',
  'karma_shard',
  'void_essence',
  'true_self_mark',
  'world_heart',
  'transcend_mark',
  'copper',
] as const;

export const CANONICAL_ENDING_IDS = V13_THREE_OFFICIAL_ENDINGS.map((e) => e.endingId);
export const FORBIDDEN_ENDING_IDS = ['return_to_origin'] as const;

export const CANONICAL_WORLD_IDS = V13_SIX_RECONSTRUCTED_WORLDS.map((w) => w.worldId);
export const CANONICAL_EXCLUSIVE_TECHNIQUE_IDS = CH10_WORLD_EXCLUSIVE_TECHNIQUES.map((t) => t.techniqueId);

export const CANONICAL_GEAR_TIERS = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'] as const;
export const CANONICAL_BUILD_IDS = ['BP-01', 'BP-02', 'BP-03', 'BP-04', 'BP-05', 'BP-06'] as const;
export const CANONICAL_BUILD_ALIASES = ['BP01', 'BP02', 'BP03', 'BP04', 'BP05', 'BP06'] as const;

export const CANONICAL_FB01_BUILD_CLASSES = [
  'CURRENT_LEGAL_G6',
  'ISOLATED_FROZEN_G7',
  'POST_CONTENT09_LEGAL_G7',
  'POST_CONTENT10_LEGAL_G7',
] as const;

export const CANONICAL_BOSS_ID_SET: ReadonlySet<string> = new Set(
  V13_FROZEN_BOSSES.map((b) => b.id)
);

export const CANONICAL_MAINLINE_MAP_IDS: readonly string[] = Array.from(
  { length: 32 },
  (_, i) => `XIII-${String(i + 1).padStart(2, '0')}`
);
export const CANONICAL_HIDDEN_MAP_IDS: readonly string[] = Array.from(
  { length: 8 },
  (_, i) => `XIII-H0${i + 1}`
);

export const REQUIRED_FINAL_01_R1_ARTIFACTS = [
  'fixed-baseline-verification.json',
  'gpt-defect-reproduction.json',
  'acceptance-contract-schema.json',
  'evidence-classification-registry.json',
  'required-artifact-semantic-mapping.json',
  'old-minimal-bundle-rejection-results.json',
  'old-final01-artifact-rejection-results.json',
  'desktop-continuous-save-lineage.json',
  'mobile-continuous-save-lineage.json',
  'wdcs1-checkpoint-verification.json',
  'ui-state-injection-audit.json',
  'pre-fb01-q11-checkpoint-manifest.json',
  'three-archetype-activity-assumptions.json',
  'high-efficiency-daily-economic-ledger.csv',
  'standard-daily-economic-ledger.csv',
  'casual-daily-economic-ledger.csv',
  'actual-graduation-payment-ledger.csv',
  'graduation-milestone-reconciliation.json',
  'nine-resource-source-provenance.json',
  'canonical-ending-registry-reconciliation.json',
  'guardian-route-timeline.json',
  'transcendence-longevity-route-timeline.json',
  'low-resource-recovery-route-timeline.json',
  'ending-reward-atomicity-results.json',
  'desktop-continuous-six-world-timeline.json',
  'mobile-continuous-six-world-timeline.json',
  'six-world-resource-payment-ledger.csv',
  'exclusive-technique-acquisition-results.json',
  'precombat-classification-source-audit.json',
  'combat-provenance-reconciliation.json',
  'fb01-complete-p5-runtime-traces.json',
  'trusted-historical-refund-reconciliation.json',
  'migration-rollback-and-idempotency-results.json',
  'b33-b34-failure-root-cause-analysis.json',
  'b33-b34-internal-measurement-ab.csv',
  'historical-regression-fingerprint-diff.json',
  'raw-artifact-negative-control-results.json',
  'worldview-layer-acceptance.json',
  'gameplay-layer-acceptance.json',
  'numeric-layer-acceptance.json',
  'engineering-layer-acceptance.json',
  'four-layer-acceptance-result.json',
  'risk-register.json',
  'artifact-manifest.json',
] as const;

export interface StrictAuditFailure {
  layer: 'L1_WORLDVIEW' | 'L2_GAMEPLAY_UI' | 'L3_NUMERIC_ECONOMY' | 'L4_ENGINEERING_SAVE_PERF' | 'CONTRACT';
  gateId: string;
  code: string;
  detail: string;
  evidenceRef?: string;
}

export interface StrictFourLayerAuditResult {
  passed: boolean;
  verdict: 'PASS' | 'BLOCKED';
  layers: {
    L1_WORLDVIEW: boolean;
    L2_GAMEPLAY_UI: boolean;
    L3_NUMERIC_ECONOMY: boolean;
    L4_ENGINEERING_SAVE_PERF: boolean;
  };
  failures: StrictAuditFailure[];
  checkedMetrics: Record<string, number | boolean | string>;
}

export interface Final01R1StrictArtifactBundle {
  evidenceClass: V13EvidenceClass;
  worldviewCounts: Record<string, number>;
  loreGuardrails: {
    noExternalCrossoverOrSciFiLeak: boolean;
    v12ToV13ContinuityVerified: boolean;
    allFormalNamesCanonicalChinese: boolean;
  };
  canonicalEndingRegistry: {
    officialEndingIds: string[];
    returnToOriginInProduction: boolean;
  };
  desktopLineage: {
    evidenceClass: V13EvidenceClass;
    profile: 'desktop';
    independentRunFromLegalV12: boolean;
    directStateInjectionUsed: boolean;
    artificialResourceGrantUsed: boolean;
    checkpointsVerified: number;
    chapterContinuityAllValid: boolean;
    mapsCleared: number;
    nodesCompleted: number;
    mainQuestsCompleted: number;
    allChaptersReloadPersisted: boolean;
    totalUiClicks: number;
    finalRealm: string;
    finalPermission: string;
    finalFingerprint: string;
    lineageDigest: string;
  };
  mobileLineage: {
    evidenceClass: V13EvidenceClass;
    profile: 'mobile';
    independentRunFromLegalV12: boolean;
    directStateInjectionUsed: boolean;
    artificialResourceGrantUsed: boolean;
    checkpointsVerified: number;
    chapterContinuityAllValid: boolean;
    mapsCleared: number;
    nodesCompleted: number;
    mainQuestsCompleted: number;
    allChaptersReloadPersisted: boolean;
    totalUiClicks: number;
    finalRealm: string;
    finalPermission: string;
    finalFingerprint: string;
    lineageDigest: string;
  };
  preFb01Q11Checkpoint: {
    evidenceClass: V13EvidenceClass;
    sha256: string;
    realmStage: string;
    authorityTier: string;
    fb01Cleared: boolean;
    wdcs1Valid: boolean;
  };
  routeA: {
    evidenceClass: V13EvidenceClass;
    startAuthorityTier: string;
    startFb01Cleared: boolean;
    selectedEndingId: string;
    rw01Rw02Allowed: boolean;
    rw03ToRw06Blocked: boolean;
    q12Unpolluted: boolean;
    fb01RewardUnpolluted: boolean;
    e072Unpolluted: boolean;
    eternalLongevityUnpolluted: boolean;
    rewardTranscendMarkTotal: number;
  };
  routeB: {
    evidenceClass: V13EvidenceClass;
    startAuthorityTier: string;
    fb01ClearedLegally: boolean;
    q12EarnedLegally: boolean;
    selectedTrueEndingId: string;
    hiddenRealmsCleared: number;
    e01ToE10Satisfied: boolean;
    finalConfirmedEndingId: string;
    guardianUpgradeDeltaVerified: boolean;
  };
  routeC: {
    evidenceClass: V13EvidenceClass;
    strictLowResourceStart: boolean;
    insufficientFundsTriggered: boolean;
    worldBossDefeatTriggered: boolean;
    legalRecoveryExecuted: boolean;
    originReserveProtected: boolean;
    offlineSettlementVerified: boolean;
    saveFailureRollbackVerified: boolean;
    duplicateClaimRejected: boolean;
    allSixWorldsReachable: boolean;
    substitutedByAnotherEnding: boolean;
  };
  desktopSixWorld: {
    evidenceClass: V13EvidenceClass;
    profile: 'desktop';
    artificialResourceInjectionUsed: boolean;
    artificialSteleInjectionUsed: boolean;
    actionCount: number;
    allSixStarted: boolean;
    allSix25Dev: boolean;
    allSixBossDefeated: boolean;
    allSixWs5: boolean;
    allSixWl2: boolean;
    threeSlotRotationVerified: boolean;
    fourthSlotBlocked: boolean;
    remainderConservationVerified: boolean;
    oldMultiplierPreSettleVerified: boolean;
    allSixWarehouseClaimed: boolean;
    claimedExclusiveTechniqueIds: string[];
    equippedOrUsedExclusiveTechniqueIds: string[];
    usedWl1FallbackForTechnique: boolean;
    rw06RareOutputFromUnlockedWorld: boolean;
    overflowPx: number;
  };
  mobileSixWorld: {
    evidenceClass: V13EvidenceClass;
    profile: 'mobile';
    artificialResourceInjectionUsed: boolean;
    artificialSteleInjectionUsed: boolean;
    actionCount: number;
    allSixStarted: boolean;
    allSix25Dev: boolean;
    allSixBossDefeated: boolean;
    allSixWs5: boolean;
    allSixWl2: boolean;
    threeSlotRotationVerified: boolean;
    fourthSlotBlocked: boolean;
    remainderConservationVerified: boolean;
    oldMultiplierPreSettleVerified: boolean;
    allSixWarehouseClaimed: boolean;
    claimedExclusiveTechniqueIds: string[];
    equippedOrUsedExclusiveTechniqueIds: string[];
    usedWl1FallbackForTechnique: boolean;
    rw06RareOutputFromUnlockedWorld: boolean;
    overflowPx: number;
  };
  highEfficiencyDailyCsv: string;
  standardDailyCsv: string;
  casualDailyCsv: string;
  actualGraduationPaymentLedgerCsv: string;
  graduationReconciliation: {
    allThreeArchetypesReachable: boolean;
    archetypeDays: {
      HIGH_EFFICIENCY: { mainlineDay: number; hiddenDay: number; deepDay: number; fullCollectionDay: number };
      STANDARD: { mainlineDay: number; hiddenDay: number; deepDay: number; fullCollectionDay: number };
      CASUAL: { mainlineDay: number; hiddenDay: number; deepDay: number; fullCollectionDay: number };
    };
    budgetsExactMatch: boolean;
  };
  combatMatrix2562Csv: string;
  worldBoss108Csv: string;
  fb01Runs24Csv: string;
  fb01P5RuntimeTraces: {
    runsWithRealProductionStats: number;
    runsWithCompleteP5Trace: number;
  };
  precombatSourceAudit: {
    independentOfOutcome: boolean;
    postHocReclassificationDetected: boolean;
  };
  refundLedgerCsv: string;
  migrationSafety: {
    trustedHistoricalReceiptsVerified: boolean;
    forgedReceiptRejected: boolean;
    duplicateMigrationZeroRefund: boolean;
    saveFailureAtomicRollback: boolean;
    newSaveZeroWaiver: boolean;
    legacyUnderpayNoClawback: boolean;
    sixSlotIsolationVerified: boolean;
    wdcs1RoundtripVerified: boolean;
  };
  perfRootCause: {
    b33PerfAssertionPassed: boolean;
    b34PerfAssertionPassed: boolean;
    b33FailureSubtest: string;
    b34FailureSubtests: string[];
    thresholdsModified: boolean;
    internalMeasurementAttributed: boolean;
    perfAnchorStatus: 'ATTRIBUTED_NO_INTERNAL_REGRESSION' | 'OPEN' | 'REGRESSION_DETECTED';
  };
  perfInternalAbCsv: string;
  requiredArtifactCoverage: {
    requiredCount: number;
    presentCount: number;
    missingArtifacts: string[];
    manifestMismatches: string[];
  };
  policyFlags: {
    FINAL02Authorized: boolean;
    ReleaseAuthorized: boolean;
  };
}

export function parseStrictCsv(csvText: string): Record<string, string>[] {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQ = !inQ;
        }
      } else if (ch === ',' && !inQ) {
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
    const row: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) row[headers[j]] = (cols[j] ?? '').trim();
    rows.push(row);
  }
  return rows;
}

function normalizeBuildId(raw: string): string {
  if (/^BP-0[1-6]$/.test(raw)) return raw;
  if (/^BP0[1-6]$/.test(raw)) return `BP-${raw.slice(2)}`;
  return raw;
}

const EXPECTED_FROZEN_COUNTS: Record<string, number> = {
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

export function auditFinal01R1StrictBundle(bundle: Final01R1StrictArtifactBundle): StrictFourLayerAuditResult {
  const failures: StrictAuditFailure[] = [];
  const fail = (
    layer: StrictAuditFailure['layer'],
    gateId: string,
    code: string,
    detail: string,
    evidenceRef?: string
  ) => failures.push({ layer, gateId, code, detail, evidenceRef });

  // === CONTRACT: Evidence class & Policy ===
  if (bundle.evidenceClass !== 'CONTINUOUS_PLAYER_RUNTIME') {
    fail('CONTRACT', 'D153', 'ERR_EVIDENCE_CLASS_NOT_CONTINUOUS', `Top-level evidenceClass=${bundle.evidenceClass}, must be CONTINUOUS_PLAYER_RUNTIME`);
  }
  if (bundle.policyFlags.FINAL02Authorized || bundle.policyFlags.ReleaseAuthorized) {
    fail('CONTRACT', 'POLICY', 'ERR_UNAUTHORIZED_STAGE_ESCALATION', 'FINAL02Authorized and ReleaseAuthorized must remain false');
  }
  if (
    bundle.requiredArtifactCoverage.missingArtifacts.length > 0 ||
    bundle.requiredArtifactCoverage.presentCount < REQUIRED_FINAL_01_R1_ARTIFACTS.length
  ) {
    fail(
      'CONTRACT',
      'D153',
      'ERR_MISSING_REQUIRED_ARTIFACT',
      `Missing required canonical artifacts: ${bundle.requiredArtifactCoverage.missingArtifacts.join(', ') || 'count < 44'}`
    );
  }
  if (bundle.requiredArtifactCoverage.manifestMismatches.length > 0) {
    fail(
      'CONTRACT',
      'D153',
      'ERR_MANIFEST_HASH_MISMATCH',
      `Manifest SHA-256 mismatches: ${bundle.requiredArtifactCoverage.manifestMismatches.join(', ')}`
    );
  }

  // === L1: Worldview & Canonical Ending Registry ===
  for (const [k, expected] of Object.entries(EXPECTED_FROZEN_COUNTS)) {
    if (bundle.worldviewCounts[k] !== expected) {
      fail('L1_WORLDVIEW', 'D143', `ERR_FROZEN_COUNT_${k.toUpperCase()}`, `Expected ${k}=${expected}, got ${bundle.worldviewCounts[k]}`);
    }
  }
  if (
    !bundle.loreGuardrails.noExternalCrossoverOrSciFiLeak ||
    !bundle.loreGuardrails.v12ToV13ContinuityVerified ||
    !bundle.loreGuardrails.allFormalNamesCanonicalChinese
  ) {
    fail('L1_WORLDVIEW', 'D143', 'ERR_LORE_GUARDRAIL_FAILED', 'Worldview lore guardrails failed');
  }
  const endingSet = new Set(bundle.canonicalEndingRegistry.officialEndingIds);
  if (
    bundle.canonicalEndingRegistry.returnToOriginInProduction ||
    endingSet.has('return_to_origin') ||
    endingSet.size !== 3 ||
    !CANONICAL_ENDING_IDS.every((id) => endingSet.has(id))
  ) {
    fail(
      'L1_WORLDVIEW',
      'D156',
      'ERR_INVALID_ENDING_REGISTRY',
      `Canonical endings must be exactly [${CANONICAL_ENDING_IDS.join(', ')}] with zero return_to_origin`
    );
  }

  // === L2: Continuous Dual-End Lineage, 3 Canonical Routes, Continuous 6-World UI ===
  if ((bundle.desktopLineage as unknown) === (bundle.mobileLineage as unknown)) {
    fail('L2_GAMEPLAY_UI', 'D154', 'ERR_SHARED_DUAL_END_OBJECT', 'Desktop and Mobile lineage objects cannot be identical references');
  }
  if (bundle.desktopLineage.lineageDigest === bundle.mobileLineage.lineageDigest) {
    fail('L2_GAMEPLAY_UI', 'D154', 'ERR_IDENTICAL_DUAL_END_LINEAGE', 'Desktop and Mobile lineage digests must prove independent runs');
  }
  for (const lin of [bundle.desktopLineage, bundle.mobileLineage]) {
    if (lin.evidenceClass !== 'CONTINUOUS_PLAYER_RUNTIME') {
      fail('L2_GAMEPLAY_UI', 'D154', 'ERR_LINEAGE_NOT_CONTINUOUS', `${lin.profile} lineage evidenceClass=${lin.evidenceClass}`);
    }
    if (!lin.independentRunFromLegalV12 || lin.directStateInjectionUsed || lin.artificialResourceGrantUsed) {
      fail('L2_GAMEPLAY_UI', 'D154', 'ERR_UI_STATE_INJECTION_DETECTED', `${lin.profile} lineage failed injection/independence check`);
    }
    if (
      lin.checkpointsVerified < 9 ||
      !lin.chapterContinuityAllValid ||
      lin.mapsCleared !== 32 ||
      lin.nodesCompleted !== 464 ||
      lin.mainQuestsCompleted !== 64 ||
      !lin.allChaptersReloadPersisted ||
      lin.finalRealm !== 'T12' ||
      lin.finalPermission !== 'Q12'
    ) {
      fail('L2_GAMEPLAY_UI', 'D154', 'ERR_CONTINUOUS_PLAYTHROUGH_INCOMPLETE', `${lin.profile} 8-chapter continuous playthrough incomplete`);
    }
  }
  if (
    bundle.preFb01Q11Checkpoint.evidenceClass !== 'CONTINUOUS_PLAYER_RUNTIME' ||
    !bundle.preFb01Q11Checkpoint.wdcs1Valid ||
    bundle.preFb01Q11Checkpoint.realmStage !== 'T12' ||
    bundle.preFb01Q11Checkpoint.authorityTier !== 'Q11' ||
    bundle.preFb01Q11Checkpoint.fb01Cleared
  ) {
    fail('L2_GAMEPLAY_UI', 'D154', 'ERR_INVALID_PRE_FB01_Q11_CHECKPOINT', 'Pre-FB01 checkpoint must be valid T12/Q11 with fb01Cleared=false');
  }

  // D156: Canonical 3 Routes
  if (
    bundle.routeA.evidenceClass !== 'CONTINUOUS_PLAYER_RUNTIME' ||
    bundle.routeA.startAuthorityTier !== 'Q11' ||
    bundle.routeA.startFb01Cleared
  ) {
    fail('L2_GAMEPLAY_UI', 'D156', 'ERR_ROUTE_A_INVALID_START', 'Route A must start from T12/Q11 pre-FB01 checkpoint');
  }
  if (bundle.routeA.selectedEndingId !== 'eternal_guardian') {
    fail('L2_GAMEPLAY_UI', 'D156', 'ERR_ROUTE_A_WRONG_ENDING', `Route A ending must be eternal_guardian, got ${bundle.routeA.selectedEndingId}`);
  }
  if (
    !bundle.routeA.rw01Rw02Allowed ||
    !bundle.routeA.rw03ToRw06Blocked ||
    !bundle.routeA.q12Unpolluted ||
    !bundle.routeA.fb01RewardUnpolluted ||
    !bundle.routeA.e072Unpolluted ||
    !bundle.routeA.eternalLongevityUnpolluted ||
    bundle.routeA.rewardTranscendMarkTotal !== 2
  ) {
    fail('L2_GAMEPLAY_UI', 'D156', 'ERR_ROUTE_A_POLLUTION_OR_GATE', 'Route A guardian boundary or reward tier (2) violated');
  }
  if (
    bundle.routeB.evidenceClass !== 'CONTINUOUS_PLAYER_RUNTIME' ||
    bundle.routeB.startAuthorityTier !== 'Q11' ||
    !bundle.routeB.fb01ClearedLegally ||
    !bundle.routeB.q12EarnedLegally ||
    bundle.routeB.selectedTrueEndingId !== 'transcend_all_worlds' ||
    bundle.routeB.hiddenRealmsCleared !== 8 ||
    !bundle.routeB.e01ToE10Satisfied ||
    bundle.routeB.finalConfirmedEndingId !== 'eternal_longevity' ||
    !bundle.routeB.guardianUpgradeDeltaVerified
  ) {
    fail('L2_GAMEPLAY_UI', 'D156', 'ERR_ROUTE_B_INVALID', 'Route B transcend_all_worlds -> 8 hidden -> E01..E10 -> eternal_longevity failed');
  }
  if (
    bundle.routeC.evidenceClass !== 'CONTINUOUS_PLAYER_RUNTIME' ||
    !bundle.routeC.strictLowResourceStart ||
    !bundle.routeC.insufficientFundsTriggered ||
    !bundle.routeC.worldBossDefeatTriggered ||
    !bundle.routeC.legalRecoveryExecuted ||
    !bundle.routeC.originReserveProtected ||
    !bundle.routeC.offlineSettlementVerified ||
    !bundle.routeC.saveFailureRollbackVerified ||
    !bundle.routeC.duplicateClaimRejected ||
    !bundle.routeC.allSixWorldsReachable ||
    bundle.routeC.substitutedByAnotherEnding
  ) {
    fail('L2_GAMEPLAY_UI', 'D156', 'ERR_ROUTE_C_INVALID', 'Route C low-resource recovery & 6-world reachability failed or was substituted');
  }

  // D157: Continuous 6-World Operation (Desktop & Mobile)
  if ((bundle.desktopSixWorld as unknown) === (bundle.mobileSixWorld as unknown)) {
    fail('L2_GAMEPLAY_UI', 'D157', 'ERR_SHARED_SIX_WORLD_OBJECT', 'Desktop and Mobile six-world objects cannot be shared');
  }
  for (const sw of [bundle.desktopSixWorld, bundle.mobileSixWorld]) {
    if (sw.evidenceClass !== 'CONTINUOUS_PLAYER_RUNTIME') {
      fail('L2_GAMEPLAY_UI', 'D157', 'ERR_SIX_WORLD_NOT_CONTINUOUS', `${sw.profile} six-world evidenceClass=${sw.evidenceClass}`);
    }
    if (sw.artificialResourceInjectionUsed) {
      fail('L2_GAMEPLAY_UI', 'D157', 'ERR_SIX_WORLD_ARTIFICIAL_RESOURCES', `${sw.profile} used artificial resource injection`);
    }
    if (sw.artificialSteleInjectionUsed) {
      fail('L2_GAMEPLAY_UI', 'D157', 'ERR_SIX_WORLD_ARTIFICIAL_STELES', `${sw.profile} used artificial stele level injection`);
    }
    if (sw.usedWl1FallbackForTechnique) {
      fail('L2_GAMEPLAY_UI', 'D157', 'ERR_WL1_FALLBACK_FOR_TECHNIQUE', `${sw.profile} used WL1>=1 fallback instead of formal technique unlock`);
    }
    if (sw.actionCount < 50) {
      fail('L2_GAMEPLAY_UI', 'D157', 'ERR_SIX_WORLD_TIMELINE_TOO_SHORT', `${sw.profile} six-world action count=${sw.actionCount} (<50)`);
    }
    const claimedSet = new Set(sw.claimedExclusiveTechniqueIds);
    const equippedSet = new Set(sw.equippedOrUsedExclusiveTechniqueIds);
    const allTechsValid =
      CANONICAL_EXCLUSIVE_TECHNIQUE_IDS.every((tid) => claimedSet.has(tid)) &&
      CANONICAL_EXCLUSIVE_TECHNIQUE_IDS.every((tid) => equippedSet.has(tid));
    if (!allTechsValid) {
      fail('L2_GAMEPLAY_UI', 'D157', 'ERR_EXCLUSIVE_TECHNIQUE_UNVERIFIED', `${sw.profile} missing canonical exclusive technique unlock/use`);
    }
    if (
      !sw.allSixStarted ||
      !sw.allSix25Dev ||
      !sw.allSixBossDefeated ||
      !sw.allSixWs5 ||
      !sw.allSixWl2 ||
      !sw.threeSlotRotationVerified ||
      !sw.fourthSlotBlocked ||
      !sw.remainderConservationVerified ||
      !sw.oldMultiplierPreSettleVerified ||
      !sw.allSixWarehouseClaimed ||
      !sw.rw06RareOutputFromUnlockedWorld ||
      sw.overflowPx > 0
    ) {
      fail('L2_GAMEPLAY_UI', 'D157', 'ERR_SIX_WORLD_CONTINUOUS_INCOMPLETE', `${sw.profile} continuous 6-world operation failed invariant checks`);
    }
  }

  // === L3: Real 3-Archetype 9-Resource Graduation & Combat Provenance ===
  const heRows = parseStrictCsv(bundle.highEfficiencyDailyCsv);
  const stRows = parseStrictCsv(bundle.standardDailyCsv);
  const caRows = parseStrictCsv(bundle.casualDailyCsv);
  const payRows = parseStrictCsv(bundle.actualGraduationPaymentLedgerCsv);

  if (heRows.length < 20 || stRows.length < 20 || caRows.length < 20) {
    fail('L3_NUMERIC_ECONOMY', 'D155', 'ERR_THREE_ARCHETYPES_MISSING', 'All 3 archetypes (HIGH_EFFICIENCY/STANDARD/CASUAL) must have daily ledgers');
  }
  if (
    bundle.highEfficiencyDailyCsv.trim() === bundle.standardDailyCsv.trim() ||
    bundle.standardDailyCsv.trim() === bundle.casualDailyCsv.trim()
  ) {
    fail('L3_NUMERIC_ECONOMY', 'D155', 'ERR_SINGLE_PLAYER_MASQUERADING_AS_THREE', 'Archetype daily ledgers must be genuinely distinct');
  }
  for (const [label, rows] of [
    ['HIGH_EFFICIENCY', heRows],
    ['STANDARD', stRows],
    ['CASUAL', caRows],
  ] as const) {
    if (rows.length === 0) continue;
    const day1 = rows[0];
    if (Number(day1.unlocked_worlds_count ?? 0) === 0 && Number(day1.world_production_dao_origin ?? 0) > 0) {
      fail('L3_NUMERIC_ECONOMY', 'D155', 'ERR_UNLOCKED_WORLD_EARLY_OUTPUT', `${label} produced world output before unlocking any world`);
    }
    if (Number(day1.active_slots ?? 0) > Number(day1.unlocked_worlds_count ?? 0)) {
      fail('L3_NUMERIC_ECONOMY', 'D155', 'ERR_SLOTS_EXCEED_UNLOCKED_WORLDS', `${label} day 1 active_slots exceeds unlocked worlds`);
    }
    const maxSlots = Math.max(...rows.map((r) => Number(r.active_slots ?? 0)));
    if (maxSlots > 3) {
      fail('L3_NUMERIC_ECONOMY', 'D155', 'ERR_PASSIVE_SLOTS_OVER_3', `${label} exceeded 3 passive slots (${maxSlots})`);
    }
    const uniqueDailyDao = new Set(rows.slice(0, Math.min(30, rows.length)).map((r) => r.daily_dao_origin_income));
    if (uniqueDailyDao.size <= 1) {
      fail('L3_NUMERIC_ECONOMY', 'D155', 'ERR_FIXED_CONSTANT_INCOME', `${label} has flat constant daily income`);
    }
  }

  // Milestone ordering: Mainline <= Hidden <= Deep <= Full Collection for every archetype
  for (const arch of ['HIGH_EFFICIENCY', 'STANDARD', 'CASUAL'] as const) {
    const d = bundle.graduationReconciliation.archetypeDays[arch];
    if (
      d.mainlineDay <= 0 ||
      d.hiddenDay < d.mainlineDay ||
      d.deepDay < d.hiddenDay ||
      d.fullCollectionDay < d.deepDay
    ) {
      fail(
        'L3_NUMERIC_ECONOMY',
        'D155',
        'ERR_GRADUATION_PREREQUISITE_ORDER',
        `${arch} graduation milestone order violated: M=${d.mainlineDay}, H=${d.hiddenDay}, D=${d.deepDay}, F=${d.fullCollectionDay}`
      );
    }
  }
  if (!bundle.graduationReconciliation.allThreeArchetypesReachable || !bundle.graduationReconciliation.budgetsExactMatch) {
    fail('L3_NUMERIC_ECONOMY', 'D155', 'ERR_GRADUATION_UNREACHABLE_OR_BUDGET_MISMATCH', '3-archetype graduation reachability or frozen budget match failed');
  }

  // Actual itemized graduation payment ledger checks
  const paidResources = new Set(payRows.map((r) => r.resourceId));
  if (payRows.length < 36 || !CANONICAL_RESOURCE_IDS.every((res) => paidResources.has(res))) {
    fail('L3_NUMERIC_ECONOMY', 'D155', 'ERR_PAYMENT_LEDGER_MISSING_RESOURCES', 'Itemized graduation payment ledger must cover all 9 canonical resources');
  }
  let badPaymentRow = 0;
  let bulkBudgetShortcut = 0;
  for (const r of payRows) {
    if (
      !r.actionId ||
      !r.transactionId ||
      !r.resourceId ||
      !r.prerequisiteState ||
      !r.resultingGrowthState ||
      Number(r.actualPaid) !== Number(r.canonicalCost) ||
      Math.abs((Number(r.balanceBefore) - Number(r.actualPaid)) - Number(r.balanceAfter)) > 1e-6
    ) {
      badPaymentRow++;
    }
    if (/^(MAINLINE|HIDDEN|DEEP|FULL_COLLECTION)_GRADUATION(_DELTA)?$/.test(r.actionId)) {
      bulkBudgetShortcut++;
    }
  }
  if (badPaymentRow > 0) {
    fail('L3_NUMERIC_ECONOMY', 'D155', 'ERR_PAYMENT_LEDGER_INTEGRITY', `${badPaymentRow} payment ledger rows failed schema/arithmetic check`);
  }
  if (bulkBudgetShortcut > 0) {
    fail('L3_NUMERIC_ECONOMY', 'D155', 'ERR_BULK_BUDGET_DEDUCTION_SHORTCUT', `${bulkBudgetShortcut} rows deducted bulk graduation budget instead of itemized growth actions`);
  }

  // D158: Combat Provenance
  if (!bundle.precombatSourceAudit.independentOfOutcome || bundle.precombatSourceAudit.postHocReclassificationDetected) {
    fail('L3_NUMERIC_ECONOMY', 'D158', 'ERR_PRECOMBAT_OUTCOME_LEAK', 'Pre-combat classification must be independent of combat outcome');
  }
  const cmRows = parseStrictCsv(bundle.combatMatrix2562Csv);
  if (cmRows.length !== 2562) {
    fail('L3_NUMERIC_ECONOMY', 'D158', 'ERR_COMBAT_MATRIX_COUNT', `Expected 2562 combat rows, got ${cmRows.length}`);
  }
  const cmCombos = new Set<string>();
  let invalidBossIds = 0;
  let dupCmCombos = 0;
  for (const r of cmRows) {
    if (!CANONICAL_BOSS_ID_SET.has(r.boss_id)) invalidBossIds++;
    const key = `${r.boss_id}|${r.gear_tier}|${normalizeBuildId(r.build_id)}`;
    if (cmCombos.has(key)) dupCmCombos++;
    cmCombos.add(key);
    if (r.classified_from_outcome === 'true') {
      fail('L3_NUMERIC_ECONOMY', 'D158', 'ERR_COMBAT_CLASSIFIED_FROM_OUTCOME', `Row ${key} classified from outcome`);
      break;
    }
  }
  if (invalidBossIds > 0) {
    fail('L3_NUMERIC_ECONOMY', 'D158', 'ERR_SYNTHETIC_BOSS_ID', `Found ${invalidBossIds} non-canonical Boss IDs in 2562 matrix`);
  }
  if (dupCmCombos > 0) {
    fail('L3_NUMERIC_ECONOMY', 'D158', 'ERR_DUPLICATE_COMBAT_COMBO', `Found ${dupCmCombos} duplicate (boss, tier, build) combos in 2562 matrix`);
  }

  const wbRows = parseStrictCsv(bundle.worldBoss108Csv);
  const wbCombos = new Set<string>();
  let wbDups = 0;
  let wbBadWorld = 0;
  let wbMonoFail = 0;
  for (const r of wbRows) {
    if (!CANONICAL_WORLD_IDS.includes(r.world_id as any)) wbBadWorld++;
    const key = `${r.world_id}|${r.gear_tier}|${normalizeBuildId(r.preset_id)}`;
    if (wbCombos.has(key)) wbDups++;
    wbCombos.add(key);
    if (r.monotonic_hp15_passed !== 'true') wbMonoFail++;
  }
  if (wbDups > 0) {
    fail('L3_NUMERIC_ECONOMY', 'D158', 'ERR_DUPLICATE_WORLD_BOSS_COMBO', `Found ${wbDups} duplicate World Boss (world, tier, preset) combos`);
  }
  if (wbRows.length !== 108 || wbBadWorld > 0 || wbMonoFail > 0) {
    fail(
      'L3_NUMERIC_ECONOMY',
      'D158',
      'ERR_WORLD_BOSS_108_PROVENANCE',
      `World Boss 108 check failed: rows=${wbRows.length}, badWorld=${wbBadWorld}, monoFail=${wbMonoFail}`
    );
  }

  const fbRows = parseStrictCsv(bundle.fb01Runs24Csv);
  const fbClassesSeen = new Set(fbRows.map((r) => r.buildClass));
  const invalidFbClasses = fbRows.filter((r) => !CANONICAL_FB01_BUILD_CLASSES.includes(r.buildClass as any));
  if (
    fbRows.length !== 24 ||
    invalidFbClasses.length > 0 ||
    !CANONICAL_FB01_BUILD_CLASSES.every((c) => fbClassesSeen.has(c))
  ) {
    fail(
      'L3_NUMERIC_ECONOMY',
      'D158',
      'ERR_INVALID_FB01_BUILD_CLASS',
      `FB01 24 runs must use exact canonical 4 build classes (${CANONICAL_FB01_BUILD_CLASSES.join(', ')})`
    );
  }
  if (bundle.fb01P5RuntimeTraces.runsWithRealProductionStats < 24 || bundle.fb01P5RuntimeTraces.runsWithCompleteP5Trace < 24) {
    fail('L3_NUMERIC_ECONOMY', 'D158', 'ERR_FB01_TRACE_OR_STATS_UNPROVEN', 'FB01 runs must prove real production stats and complete P5 runtime traces');
  }

  // === L4: Trusted Refund Migration & B33/B34 Internal Performance Attribution ===
  const refRows = parseStrictCsv(bundle.refundLedgerCsv);
  const nonZeroRefunds = refRows.filter((r) => Number(r.actual_refund ?? r.actualRefund ?? 0) > 0).length;
  if (refRows.length < 144 || nonZeroRefunds < 89) {
    fail('L4_ENGINEERING_SAVE_PERF', 'D158', 'ERR_REFUND_LEDGER_INSUFFICIENT', `Refund rows=${refRows.length}, nonZero=${nonZeroRefunds}`);
  }
  if (
    !bundle.migrationSafety.trustedHistoricalReceiptsVerified ||
    !bundle.migrationSafety.forgedReceiptRejected ||
    !bundle.migrationSafety.duplicateMigrationZeroRefund ||
    !bundle.migrationSafety.saveFailureAtomicRollback ||
    !bundle.migrationSafety.newSaveZeroWaiver ||
    !bundle.migrationSafety.legacyUnderpayNoClawback ||
    !bundle.migrationSafety.sixSlotIsolationVerified ||
    !bundle.migrationSafety.wdcs1RoundtripVerified
  ) {
    fail('L4_ENGINEERING_SAVE_PERF', 'D158', 'ERR_MIGRATION_SAFETY_FAILED', 'Save migration / trusted receipt / rollback / isolation check failed');
  }

  const abRows = parseStrictCsv(bundle.perfInternalAbCsv);
  const baselinesSeen = new Set(abRows.map((r) => r.baseline));
  if (
    abRows.length < 60 ||
    !baselinesSeen.has('main') ||
    !baselinesSeen.has('parent') ||
    !baselinesSeen.has('current')
  ) {
    fail('L4_ENGINEERING_SAVE_PERF', 'D159', 'ERR_PERF_AB_THREE_BASELINES_MISSING', `Need >=60 rows across main/parent/current, got ${abRows.length}`);
  }
  if (
    bundle.perfRootCause.thresholdsModified ||
    !bundle.perfRootCause.b33PerfAssertionPassed ||
    !bundle.perfRootCause.b34PerfAssertionPassed ||
    !bundle.perfRootCause.internalMeasurementAttributed ||
    bundle.perfRootCause.perfAnchorStatus !== 'ATTRIBUTED_NO_INTERNAL_REGRESSION'
  ) {
    fail(
      'L4_ENGINEERING_SAVE_PERF',
      'D159',
      'ERR_PERF_REGRESSION_UNATTRIBUTED',
      `B33/B34 performance attribution incomplete: status=${bundle.perfRootCause.perfAnchorStatus}`
    );
  }

  const layers = {
    L1_WORLDVIEW: !failures.some((f) => f.layer === 'L1_WORLDVIEW'),
    L2_GAMEPLAY_UI: !failures.some((f) => f.layer === 'L2_GAMEPLAY_UI'),
    L3_NUMERIC_ECONOMY: !failures.some((f) => f.layer === 'L3_NUMERIC_ECONOMY'),
    L4_ENGINEERING_SAVE_PERF: !failures.some((f) => f.layer === 'L4_ENGINEERING_SAVE_PERF'),
  };
  const passed = failures.length === 0;
  return {
    passed,
    verdict: passed ? 'PASS' : 'BLOCKED',
    layers,
    failures,
    checkedMetrics: {
      requiredArtifactsCount: REQUIRED_FINAL_01_R1_ARTIFACTS.length,
      combatMatrixRows: cmRows.length,
      worldBossRows: wbRows.length,
      fb01Rows: fbRows.length,
      paymentLedgerRows: payRows.length,
      refundLedgerRows: refRows.length,
      perfAbRows: abRows.length,
      failureCount: failures.length,
    },
  };
}

/**
 * Evaluates a legacy FINAL-01 Final01RawArtifactBundle (such as old buildMinimalValidFinal01Bundle
 * or old FINAL-01 artifacts on disk) under the rebuilt D153 strict contract to PROVE rejection.
 */
export function evaluateLegacyFinal01BundleUnderStrictContract(legacy: Final01RawArtifactBundle): {
  rejected: boolean;
  rejectionCodes: string[];
} {
  const codes: string[] = [];
  // 1. Check 9 resources in ledger
  const ledgerRows = parseStrictCsv(legacy.d146LedgerCsv ?? '');
  const ledgerResources = new Set(ledgerRows.map((r) => r.resource ?? r.resource_id));
  if (!CANONICAL_RESOURCE_IDS.every((res) => ledgerResources.has(res))) {
    codes.push('ERR_SINGLE_OR_INCOMPLETE_RESOURCE_LEDGER');
  }
  // 2. Check synthetic Boss IDs in 2562 matrix
  const cmRows = parseStrictCsv(legacy.d147CombatMatrixCsv ?? '');
  if (cmRows.some((r) => !CANONICAL_BOSS_ID_SET.has(r.boss_id))) {
    codes.push('ERR_SYNTHETIC_BOSS_ID');
  }
  // 3. Check canonical FB01 4 build classes
  const fbRows = parseStrictCsv(legacy.d147Fb01Csv ?? '');
  if (fbRows.some((r) => !CANONICAL_FB01_BUILD_CLASSES.includes(r.buildClass as any))) {
    codes.push('ERR_INVALID_FB01_BUILD_CLASS');
  }
  // 4. Check duplicate World Boss combos
  const wbRows = parseStrictCsv(legacy.d147WorldBossCsv ?? '');
  const wbSet = new Set(wbRows.map((r) => `${r.world_id}|${r.gear_tier}|${normalizeBuildId(r.preset_id)}`));
  if (wbRows.length !== 108 || wbSet.size !== 108) {
    codes.push('ERR_DUPLICATE_WORLD_BOSS_COMBO');
  }
  // 5. Check six-world timeline length
  const swLines = parseStrictCsv(legacy.d149SixWorldTimelineCsv ?? '');
  if (swLines.length < 60) {
    codes.push('ERR_SIX_WORLD_TIMELINE_TOO_SHORT');
  }
  // 6. Check shared dual-end objects
  if (
    legacy.d144EightChapterUi?.desktop &&
    legacy.d144EightChapterUi?.desktop === legacy.d144EightChapterUi?.mobile
  ) {
    codes.push('ERR_SHARED_DUAL_END_OBJECT');
  }
  // 7. Check return_to_origin or wrong Route A ending
  const raEnd = legacy.d148HiddenAndEndings?.endingRoutes?.routeA?.endingId;
  const rbEnd = legacy.d148HiddenAndEndings?.endingRoutes?.routeB?.endingId;
  if (raEnd !== 'eternal_guardian') codes.push('ERR_ROUTE_A_WRONG_ENDING');
  if (rbEnd === 'return_to_origin') codes.push('ERR_FORBIDDEN_ENDING_RETURN_TO_ORIGIN');
  // 8. Check daily sim single-player / fixed income / bulk deduction
  const dailyRows = parseStrictCsv(legacy.d146DailySimCsv ?? '');
  if (dailyRows.some((r) => /HIDDEN_GRADUATION_DELTA|MAINLINE_GRADUATION/.test(r.milestones_paid ?? ''))) {
    codes.push('ERR_BULK_BUDGET_DEDUCTION_SHORTCUT');
  }
  if (dailyRows.length > 0 && Number(dailyRows[0].active_slots ?? 0) === 3) {
    codes.push('ERR_DAY1_THREE_SLOTS_BEFORE_UNLOCK');
  }
  return { rejected: codes.length > 0, rejectionCodes: codes };
}

export interface Final01R1NegativeControlRow {
  controlId: string;
  category: 'INHERITED_FINAL_01_172' | 'NEW_FINAL_01_R1_DEFECT';
  targetGate: string;
  expectedCode: string;
  rejected: boolean;
  observedCodes: string[];
}

export interface Final01R1NegativeControlSuiteResult {
  totalControls: number;
  inheritedControls: number;
  newDefectControls: number;
  passedControls: number;
  failedControls: number;
  allRejectedAsExpected: boolean;
  rows: Final01R1NegativeControlRow[];
}

export function runFinal01R1NegativeControlSuite(
  validStrictBundle: Final01R1StrictArtifactBundle,
  legacyValidBundleForInherited172: Final01RawArtifactBundle
): Final01R1NegativeControlSuiteResult {
  const rows: Final01R1NegativeControlRow[] = [];

  // 1. Retain/map all 172 inherited FINAL-01 negative controls
  const inherited = runFinal01NegativeControlSuite(legacyValidBundleForInherited172);
  for (const r of inherited.rows) {
    rows.push({
      controlId: `INH-${r.controlId}`,
      category: 'INHERITED_FINAL_01_172',
      targetGate: r.targetLayer,
      expectedCode: r.expectedRejectedCode,
      rejected: r.rejected,
      observedCodes: r.observedCodes,
    });
  }

  // 2. Add 32 brand-new FINAL-01-R1 defect-targeted negative controls (WP-08 / D160)
  const clone = (): Final01R1StrictArtifactBundle => structuredClone(validStrictBundle);
  const newCases: Array<{
    id: string;
    gate: string;
    expectedCode: string;
    mutate: (b: Final01R1StrictArtifactBundle) => void;
  }> = [
    { id: 'R1-NC-01', gate: 'D153', expectedCode: 'ERR_EVIDENCE_CLASS_NOT_CONTINUOUS', mutate: (b) => { b.evidenceClass = 'UNIT_FIXTURE'; } },
    { id: 'R1-NC-02', gate: 'D153', expectedCode: 'ERR_EVIDENCE_CLASS_NOT_CONTINUOUS', mutate: (b) => { b.evidenceClass = 'ISOLATED_RUNTIME'; } },
    { id: 'R1-NC-03', gate: 'D153', expectedCode: 'ERR_MISSING_REQUIRED_ARTIFACT', mutate: (b) => { b.requiredArtifactCoverage.missingArtifacts.push('guardian-route-timeline.json'); } },
    { id: 'R1-NC-04', gate: 'D153', expectedCode: 'ERR_MANIFEST_HASH_MISMATCH', mutate: (b) => { b.requiredArtifactCoverage.manifestMismatches.push('risk-register.json'); } },
    { id: 'R1-NC-05', gate: 'POLICY', expectedCode: 'ERR_UNAUTHORIZED_STAGE_ESCALATION', mutate: (b) => { b.policyFlags.FINAL02Authorized = true; } },
    { id: 'R1-NC-06', gate: 'D155', expectedCode: 'ERR_SINGLE_PLAYER_MASQUERADING_AS_THREE', mutate: (b) => { b.standardDailyCsv = b.highEfficiencyDailyCsv; } },
    { id: 'R1-NC-07', gate: 'D155', expectedCode: 'ERR_FIXED_CONSTANT_INCOME', mutate: (b) => {
      const lines = b.highEfficiencyDailyCsv.split(/\r?\n/);
      const hdr = lines[0].split(',');
      const idx = hdr.indexOf('daily_dao_origin_income');
      b.highEfficiencyDailyCsv = [lines[0], ...lines.slice(1).filter(Boolean).map((l) => { const c = l.split(','); if (idx >= 0) c[idx] = '1850'; return c.join(','); })].join('\n');
    } },
    { id: 'R1-NC-08', gate: 'D155', expectedCode: 'ERR_UNLOCKED_WORLD_EARLY_OUTPUT', mutate: (b) => {
      const lines = b.casualDailyCsv.split(/\r?\n/);
      const hdr = lines[0].split(',');
      const uIdx = hdr.indexOf('unlocked_worlds_count');
      const wIdx = hdr.indexOf('world_production_dao_origin');
      const c = lines[1].split(',');
      if (uIdx >= 0) c[uIdx] = '0';
      if (wIdx >= 0) c[wIdx] = '500';
      lines[1] = c.join(',');
      b.casualDailyCsv = lines.join('\n');
    } },
    { id: 'R1-NC-09', gate: 'D155', expectedCode: 'ERR_GRADUATION_PREREQUISITE_ORDER', mutate: (b) => { b.graduationReconciliation.archetypeDays.HIGH_EFFICIENCY.hiddenDay = 5; b.graduationReconciliation.archetypeDays.HIGH_EFFICIENCY.mainlineDay = 24; } },
    { id: 'R1-NC-10', gate: 'D155', expectedCode: 'ERR_BULK_BUDGET_DEDUCTION_SHORTCUT', mutate: (b) => {
      b.actualGraduationPaymentLedgerCsv = b.actualGraduationPaymentLedgerCsv.replace(/^([^\n]+\n)([^,]+)/, '$1MAINLINE_GRADUATION');
    } },
    { id: 'R1-NC-11', gate: 'D155', expectedCode: 'ERR_PAYMENT_LEDGER_MISSING_RESOURCES', mutate: (b) => {
      const lines = b.actualGraduationPaymentLedgerCsv.split(/\r?\n/);
      b.actualGraduationPaymentLedgerCsv = [lines[0], ...lines.slice(1).filter((l) => l.includes(',dao_origin,'))].join('\n');
    } },
    { id: 'R1-NC-12', gate: 'D156', expectedCode: 'ERR_INVALID_ENDING_REGISTRY', mutate: (b) => { b.canonicalEndingRegistry.officialEndingIds = ['eternal_guardian', 'return_to_origin', 'eternal_longevity']; } },
    { id: 'R1-NC-13', gate: 'D156', expectedCode: 'ERR_ROUTE_A_WRONG_ENDING', mutate: (b) => { b.routeA.selectedEndingId = 'eternal_longevity'; } },
    { id: 'R1-NC-14', gate: 'D156', expectedCode: 'ERR_ROUTE_A_INVALID_START', mutate: (b) => { b.routeA.startAuthorityTier = 'Q12'; } },
    { id: 'R1-NC-15', gate: 'D156', expectedCode: 'ERR_ROUTE_A_POLLUTION_OR_GATE', mutate: (b) => { b.routeA.rewardTranscendMarkTotal = 6; } },
    { id: 'R1-NC-16', gate: 'D156', expectedCode: 'ERR_ROUTE_C_INVALID', mutate: (b) => { b.routeC.substitutedByAnotherEnding = true; } },
    { id: 'R1-NC-17', gate: 'D157', expectedCode: 'ERR_SIX_WORLD_ARTIFICIAL_RESOURCES', mutate: (b) => { b.desktopSixWorld.artificialResourceInjectionUsed = true; } },
    { id: 'R1-NC-18', gate: 'D157', expectedCode: 'ERR_SIX_WORLD_ARTIFICIAL_STELES', mutate: (b) => { b.mobileSixWorld.artificialSteleInjectionUsed = true; } },
    { id: 'R1-NC-19', gate: 'D157', expectedCode: 'ERR_WL1_FALLBACK_FOR_TECHNIQUE', mutate: (b) => { b.desktopSixWorld.usedWl1FallbackForTechnique = true; } },
    { id: 'R1-NC-20', gate: 'D157', expectedCode: 'ERR_EXCLUSIVE_TECHNIQUE_UNVERIFIED', mutate: (b) => { b.mobileSixWorld.equippedOrUsedExclusiveTechniqueIds = ['TECH-04']; } },
    { id: 'R1-NC-21', gate: 'D157', expectedCode: 'ERR_SIX_WORLD_TIMELINE_TOO_SHORT', mutate: (b) => { b.desktopSixWorld.actionCount = 1; } },
    { id: 'R1-NC-22', gate: 'D157', expectedCode: 'ERR_SIX_WORLD_NOT_CONTINUOUS', mutate: (b) => { b.desktopSixWorld.evidenceClass = 'ISOLATED_RUNTIME'; } },
    { id: 'R1-NC-23', gate: 'D154', expectedCode: 'ERR_SHARED_DUAL_END_OBJECT', mutate: (b) => { (b as any).mobileLineage = b.desktopLineage; } },
    { id: 'R1-NC-24', gate: 'D154', expectedCode: 'ERR_UI_STATE_INJECTION_DETECTED', mutate: (b) => { b.desktopLineage.directStateInjectionUsed = true; } },
    { id: 'R1-NC-25', gate: 'D154', expectedCode: 'ERR_INVALID_PRE_FB01_Q11_CHECKPOINT', mutate: (b) => { b.preFb01Q11Checkpoint.fb01Cleared = true; } },
    { id: 'R1-NC-26', gate: 'D158', expectedCode: 'ERR_SYNTHETIC_BOSS_ID', mutate: (b) => { b.combatMatrix2562Csv = b.combatMatrix2562Csv.replace(/\n([^,]+),/, '\nBOSS_FAKE_999,'); } },
    { id: 'R1-NC-27', gate: 'D158', expectedCode: 'ERR_DUPLICATE_WORLD_BOSS_COMBO', mutate: (b) => {
      const lines = b.worldBoss108Csv.split(/\r?\n/);
      lines[2] = lines[1];
      b.worldBoss108Csv = lines.join('\n');
    } },
    { id: 'R1-NC-28', gate: 'D158', expectedCode: 'ERR_INVALID_FB01_BUILD_CLASS', mutate: (b) => { b.fb01Runs24Csv = b.fb01Runs24Csv.replace('CURRENT_LEGAL_G6', 'OFF_BUILD'); } },
    { id: 'R1-NC-29', gate: 'D158', expectedCode: 'ERR_PRECOMBAT_OUTCOME_LEAK', mutate: (b) => { b.precombatSourceAudit.independentOfOutcome = false; } },
    { id: 'R1-NC-30', gate: 'D158', expectedCode: 'ERR_MIGRATION_SAFETY_FAILED', mutate: (b) => { b.migrationSafety.forgedReceiptRejected = false; } },
    { id: 'R1-NC-31', gate: 'D159', expectedCode: 'ERR_PERF_REGRESSION_UNATTRIBUTED', mutate: (b) => { b.perfRootCause.perfAnchorStatus = 'OPEN'; } },
    { id: 'R1-NC-32', gate: 'D159', expectedCode: 'ERR_PERF_AB_THREE_BASELINES_MISSING', mutate: (b) => {
      const lines = b.perfInternalAbCsv.split(/\r?\n/);
      b.perfInternalAbCsv = [lines[0], ...lines.slice(1).filter((l) => !l.includes(',main,'))].join('\n');
    } },
  ];

  for (const nc of newCases) {
    const mutated = clone();
    nc.mutate(mutated);
    const res = auditFinal01R1StrictBundle(mutated);
    const observed = res.failures.map((f) => f.code);
    const rejected = !res.passed && observed.includes(nc.expectedCode);
    rows.push({
      controlId: nc.id,
      category: 'NEW_FINAL_01_R1_DEFECT',
      targetGate: nc.gate,
      expectedCode: nc.expectedCode,
      rejected,
      observedCodes: observed,
    });
  }

  const passedControls = rows.filter((r) => r.rejected).length;
  return {
    totalControls: rows.length,
    inheritedControls: inherited.totalControls,
    newDefectControls: newCases.length,
    passedControls,
    failedControls: rows.length - passedControls,
    allRejectedAsExpected: passedControls === rows.length,
    rows,
  };
}

export function verifyFinal01R1ManifestOnDisk(dir: string): {
  requiredCount: number;
  presentCount: number;
  missingArtifacts: string[];
  manifestMismatches: string[];
} {
  const missingArtifacts: string[] = [];
  for (const rel of REQUIRED_FINAL_01_R1_ARTIFACTS) {
    if (!fs.existsSync(path.join(dir, rel))) missingArtifacts.push(rel);
  }
  const manifestPath = path.join(dir, 'artifact-manifest.json');
  const manifestMismatches: string[] = [];
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const entries: Array<{ path: string; sha256: string }> = manifest.files ?? [];
    for (const entry of entries) {
      if (entry.path === 'artifact-manifest.json') continue;
      const full = path.join(dir, entry.path);
      if (!fs.existsSync(full)) {
        manifestMismatches.push(`MISSING:${entry.path}`);
        continue;
      }
      const actual = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
      if (actual !== entry.sha256) manifestMismatches.push(`HASH_MISMATCH:${entry.path}`);
    }
  }
  return {
    requiredCount: REQUIRED_FINAL_01_R1_ARTIFACTS.length,
    presentCount: REQUIRED_FINAL_01_R1_ARTIFACTS.length - missingArtifacts.length,
    missingArtifacts,
    manifestMismatches,
  };
}

export function getFrozenFourBudgetsSummary() {
  return FROZEN_FOUR_TIER_GRADUATION_BUDGETS;
}
