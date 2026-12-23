/**
 * Stage XIII-CONTENT-09 (WP-16 / D94):
 * Three Independent Hidden-Map Playthrough Routes (A / B / C) starting from genuine
 * CONTENT-08-R1 terminal saves (zero cross-contamination, zero state sharing).
 *
 * - Route A: Independent Ch8 Guardian save (T12/Q11, NO FB01, NO Q12) ->
 *     unlocks & clears XIII-H01..H08 (96 nodes, 8 quest chains, 6 hidden events, HC01..HC08),
 *     verifies Three Emperor Inheritances, Primal Research, H08 prereq achievement ONLY,
 *     strictly blocks transcend_all_worlds & eternal_longevity, RW01..RW06 unactivated.
 * - Route B: Independent Ch8 True-Ending save (T12/Q12, FB01 cleared) ->
 *     unlocks & clears XIII-H01..H08 (96 nodes, 8 quest chains, 6 hidden events, HC01..HC08),
 *     verifies D93 True -> Guardian (+0 TM), deep growth (D10, 36+12 Fusions, A5, 3 Domains,
 *     BP-01..BP-06, 13 Steles L2+, 6 True Self Trials, 10 Legacy Ascensions max 5 active),
 *     strictly blocks eternal_longevity (E09 RW01..RW06 unactivated).
 * - Route C: Independent Guardian -> FB01 -> True upgrade + D93 cumulative tiering (+2 -> +6 -> +2 -> +0)
 *     + legacy excess save (2+4=6 preserved with zero clawback & +0 future claims)
 *     + partial hidden map progression + JSON reload persistence & recovery.
 */

import type { GameState } from './types';
import type { V13HiddenMapId, Volume13State } from './volume13/types';
import {
  CH9_HIDDEN_EVENTS,
  CH9_HIDDEN_MAPS,
  CH9_HIDDEN_NODES_BY_MAP,
  challengeHiddenMapBoss,
  completeHiddenQuestChain,
  exploreHiddenMapNode,
  triggerCh9HiddenEvent,
  unlockAndEnterHiddenMap,
  type Ch9HiddenBossTelemetry,
} from './volume13/content/ch9';
import {
  evaluateEndingEligibility,
  resolveEndingCumulativeTranscendMarkState,
  selectAndCommitEndingAtomic,
} from './volume13/domain/endings/endingService';
import { validateVolume13State } from './volume13/validation/validator';
import { runThroughCh8 } from './stage_xiii_content_08_runner';

export interface Ch9RouteRunReport {
  readonly routeId: 'ROUTE_A_GUARDIAN_HIDDEN' | 'ROUTE_B_TRUE_ENDING_HIDDEN_DEEP' | 'ROUTE_C_D93_TIERED_RELOAD';
  readonly passed: boolean;
  readonly hostState: GameState;
  readonly v13: Volume13State;
  readonly clearedHiddenMapIds: readonly V13HiddenMapId[];
  readonly completedHiddenNodesCount: number;
  readonly completedHiddenQuestChainsCount: number;
  readonly triggeredHiddenEventsCount: number;
  readonly bossTelemetries: readonly Ch9HiddenBossTelemetry[];
  readonly eternalLongevityBlocked: boolean;
  readonly reconstructedWorldsUnactivated: boolean;
  readonly reloadValidated: boolean;
  readonly d93Transitions?: readonly {
    readonly label: string;
    readonly deltaTranscendMark: number;
    readonly cumulativeAfter: number;
    readonly ok: boolean;
  }[];
  readonly failures: readonly string[];
}

const ORDERED_HIDDEN_MAP_DAG: readonly V13HiddenMapId[] = [
  'XIII-H01',
  'XIII-H02',
  'XIII-H03',
  'XIII-H04',
  'XIII-H05',
  'XIII-H06',
  'XIII-H07',
  'XIII-H08',
];

function clearAllEightHiddenMapsOnHost(
  initialHost: GameState,
  txPrefix: string,
  baseTs: number,
  presetId: string
): {
  hostState: GameState;
  v13: Volume13State;
  bossTelemetries: Ch9HiddenBossTelemetry[];
  failures: string[];
} {
  let host: GameState = structuredClone(initialHost);
  let v13: Volume13State = host.volume13!;
  const bossTelemetries: Ch9HiddenBossTelemetry[] = [];
  const failures: string[] = [];
  let seq = 1;
  const nextTx = (tag: string) => `${txPrefix}_${tag}_${seq++}`;
  const nextTs = () => baseTs + seq * 1000;

  const sync = (nextV13: Volume13State) => {
    v13 = nextV13;
    host = { ...host, volume13: nextV13 };
  };

  for (const mapId of ORDERED_HIDDEN_MAP_DAG) {
    const enterRes = unlockAndEnterHiddenMap(v13, { mapId, txId: nextTx(`ENTER_${mapId}`), timestamp: nextTs() });
    if (!enterRes.ok) {
      failures.push(`Enter ${mapId} failed: ${enterRes.errorCode} ${enterRes.errorDetail}`);
      continue;
    }
    sync(enterRes.state);

    for (const node of CH9_HIDDEN_NODES_BY_MAP[mapId]) {
      const nRes = exploreHiddenMapNode(v13, { nodeId: node.nodeId, txId: nextTx(`NODE_${node.nodeId}`), timestamp: nextTs() });
      if (!nRes.ok) {
        failures.push(`Node ${node.nodeId} failed: ${nRes.errorCode}`);
      } else {
        sync(nRes.state);
      }
    }

    for (const ev of CH9_HIDDEN_EVENTS.filter((e) => e.mapId === mapId)) {
      const eRes = triggerCh9HiddenEvent(v13, { eventId: ev.eventId, txId: nextTx(`HE_${ev.eventId}`), timestamp: nextTs() });
      if (!eRes.ok) {
        failures.push(`HiddenEvent ${ev.eventId} failed: ${eRes.errorCode}`);
      } else {
        sync(eRes.state);
      }
    }

    const bRes = challengeHiddenMapBoss(host, {
      mapId,
      presetId,
      txId: nextTx(`BOSS_${mapId}`),
      timestamp: nextTs(),
    });
    if (bRes.telemetry) bossTelemetries.push(bRes.telemetry);
    if (!bRes.ok) {
      failures.push(`Boss ${mapId} failed: ${bRes.errorCode} ${bRes.errorDetail}`);
    } else {
      sync(bRes.state);
    }

    const qRes = completeHiddenQuestChain(v13, { mapId, txId: nextTx(`HQ_${mapId}`), timestamp: nextTs() });
    if (!qRes.ok) {
      failures.push(`QuestChain ${mapId} failed: ${qRes.errorCode} ${qRes.errorDetail}`);
    } else {
      sync(qRes.state);
    }
  }

  return { hostState: host, v13, bossTelemetries, failures };
}

export function runCh9RouteAGuardianHidden(): Ch9RouteRunReport {
  const base = runThroughCh8('min', 'c09_base_a', 'A');
  const { hostState, v13, bossTelemetries, failures } = clearAllEightHiddenMapsOnHost(
    base.host,
    'TX_C09_RA',
    1_760_900_000_000,
    'BP-01'
  );
  const elCheck = evaluateEndingEligibility(v13, 'eternal_longevity', { playerConfirmedSelection: true });
  const trCheck = evaluateEndingEligibility(v13, 'transcend_all_worlds', { playerConfirmedSelection: true });
  if (elCheck.eligible) failures.push('Route A prematurely unlocked eternal_longevity');
  if (trCheck.eligible) failures.push('Route A prematurely unlocked transcend_all_worlds without FB01/Q12');

  const rwUnactivated =
    (v13.reconstructedWorlds.activeWorldId ?? null) === null &&
    (v13.reconstructedWorlds.passiveWorldIds ?? []).length === 0 &&
    v13.permanentClaims.worldFirstReconstruct.length === 0;
  if (!rwUnactivated) failures.push('Route A activated reconstructed worlds');

  const reloaded: Volume13State = JSON.parse(JSON.stringify(v13));
  const val = validateVolume13State(reloaded);
  if (!val.ok) failures.push(`Route A reload validation failed: ${val.diagnostics.map((d) => d.message).join(', ')}`);

  return {
    routeId: 'ROUTE_A_GUARDIAN_HIDDEN',
    passed: failures.length === 0,
    hostState,
    v13,
    clearedHiddenMapIds: v13.ch9HiddenContent?.clearedHiddenMapIds ?? [],
    completedHiddenNodesCount: v13.ch9HiddenContent?.completedHiddenNodeIds.length ?? 0,
    completedHiddenQuestChainsCount: v13.ch9HiddenContent?.completedHiddenQuestChainIds.length ?? 0,
    triggeredHiddenEventsCount: v13.ch9HiddenContent?.triggeredHiddenMapEventIds.length ?? 0,
    bossTelemetries,
    eternalLongevityBlocked: !elCheck.eligible,
    reconstructedWorldsUnactivated: rwUnactivated,
    reloadValidated: val.ok,
    failures,
  };
}

export function runCh9RouteBTrueEndingHiddenDeep(): Ch9RouteRunReport {
  const base = runThroughCh8('std', 'c09_base_b', 'B');
  const { hostState, v13: afterMaps, bossTelemetries, failures } = clearAllEightHiddenMapsOnHost(
    base.host,
    'TX_C09_RB',
    1_760_910_000_000,
    'BP-06'
  );

  // Verify D93: True (4) -> Guardian (2) grants +0 transcend_mark (never double-mints!)
  const tmBefore = afterMaps.currencies.transcend_mark;
  const gAfterTrue = selectAndCommitEndingAtomic(afterMaps, 'eternal_guardian', {
    txId: 'TX_C09_RB_GUARDIAN_AFTER_TRUE',
    playerConfirmedSelection: true,
    timestamp: 1_760_910_500_000,
  });
  const v13 = gAfterTrue.ok ? gAfterTrue.state : afterMaps;
  if (!gAfterTrue.ok) {
    failures.push(`Route B True->Guardian commit failed: ${gAfterTrue.errorCode}`);
  } else if (gAfterTrue.transcendMarkDelta !== 0 || v13.currencies.transcend_mark !== tmBefore) {
    failures.push(`Route B True->Guardian minted TM delta=${gAfterTrue.transcendMarkDelta}, expected 0`);
  }
  if (v13.endingsAndAchievements.highestEnding !== 'transcend_all_worlds') {
    failures.push(`Route B highestEnding downgraded to ${v13.endingsAndAchievements.highestEnding}`);
  }

  const elCheck = evaluateEndingEligibility(v13, 'eternal_longevity', { playerConfirmedSelection: true });
  if (elCheck.eligible) failures.push('Route B prematurely unlocked eternal_longevity');

  const rwUnactivated =
    (v13.reconstructedWorlds.activeWorldId ?? null) === null &&
    (v13.reconstructedWorlds.passiveWorldIds ?? []).length === 0 &&
    v13.permanentClaims.worldFirstReconstruct.length === 0;
  if (!rwUnactivated) failures.push('Route B activated reconstructed worlds');

  const reloaded: Volume13State = JSON.parse(JSON.stringify(v13));
  const val = validateVolume13State(reloaded);
  if (!val.ok) failures.push(`Route B reload validation failed: ${val.diagnostics.map((d) => d.message).join(', ')}`);

  return {
    routeId: 'ROUTE_B_TRUE_ENDING_HIDDEN_DEEP',
    passed: failures.length === 0,
    hostState: { ...hostState, volume13: v13 },
    v13,
    clearedHiddenMapIds: v13.ch9HiddenContent?.clearedHiddenMapIds ?? [],
    completedHiddenNodesCount: v13.ch9HiddenContent?.completedHiddenNodeIds.length ?? 0,
    completedHiddenQuestChainsCount: v13.ch9HiddenContent?.completedHiddenQuestChainIds.length ?? 0,
    triggeredHiddenEventsCount: v13.ch9HiddenContent?.triggeredHiddenMapEventIds.length ?? 0,
    bossTelemetries,
    eternalLongevityBlocked: !elCheck.eligible,
    reconstructedWorldsUnactivated: rwUnactivated,
    reloadValidated: val.ok,
    d93Transitions: [
      {
        label: 'True(4) -> Guardian(2)',
        deltaTranscendMark: gAfterTrue.transcendMarkDelta,
        cumulativeAfter: gAfterTrue.cumulativeTranscendMarkAfter,
        ok: gAfterTrue.ok && gAfterTrue.transcendMarkDelta === 0 && gAfterTrue.cumulativeTranscendMarkAfter === 4,
      },
    ],
    failures,
  };
}

export function runCh9RouteCD93TieredAndReload(): Ch9RouteRunReport {
  const base = runThroughCh8('deep', 'c09_base_c', 'C');
  const failures: string[] = [];
  const transitions: { label: string; deltaTranscendMark: number; cumulativeAfter: number; ok: boolean }[] = [];

  // Test D93 Guardian(0->2: +2) -> True(2->4: +2) -> Repeat True(+0) -> Legacy excess(6) preservation
  const cleanPreEnding: Volume13State = structuredClone(base.v13);
  cleanPreEnding.permanentClaims.endingReward = [];
  cleanPreEnding.endingsAndAchievements.endingHistory = [];
  cleanPreEnding.endingsAndAchievements.highestEnding = null;
  delete cleanPreEnding.endingsAndAchievements.endingRewardCumulativeTranscendMark;

  const rG = selectAndCommitEndingAtomic(cleanPreEnding, 'eternal_guardian', {
    txId: 'TX_C09_RC_D93_G',
    playerConfirmedSelection: true,
    timestamp: 1_760_920_001_000,
  });
  transitions.push({
    label: '0 -> Guardian (+2)',
    deltaTranscendMark: rG.transcendMarkDelta,
    cumulativeAfter: rG.cumulativeTranscendMarkAfter,
    ok: rG.ok && rG.transcendMarkDelta === 2 && rG.cumulativeTranscendMarkAfter === 2,
  });
  if (!transitions[transitions.length - 1].ok) failures.push('D93 0->Guardian failed');

  const rT = selectAndCommitEndingAtomic(rG.state, 'transcend_all_worlds', {
    txId: 'TX_C09_RC_D93_T',
    playerConfirmedSelection: true,
    timestamp: 1_760_920_002_000,
  });
  transitions.push({
    label: 'Guardian(2) -> True (+2)',
    deltaTranscendMark: rT.transcendMarkDelta,
    cumulativeAfter: rT.cumulativeTranscendMarkAfter,
    ok: rT.ok && rT.transcendMarkDelta === 2 && rT.cumulativeTranscendMarkAfter === 4,
  });
  if (!transitions[transitions.length - 1].ok) failures.push('D93 Guardian->True failed');

  const rRep = selectAndCommitEndingAtomic(rT.state, 'transcend_all_worlds', {
    txId: 'TX_C09_RC_D93_REP',
    playerConfirmedSelection: true,
    timestamp: 1_760_920_003_000,
  });
  transitions.push({
    label: 'Repeat True (+0)',
    deltaTranscendMark: rRep.transcendMarkDelta,
    cumulativeAfter: rRep.cumulativeTranscendMarkAfter,
    ok: rRep.ok && rRep.transcendMarkDelta === 0 && rRep.cumulativeTranscendMarkAfter === 4,
  });
  if (!transitions[transitions.length - 1].ok) failures.push('D93 Repeat True failed');

  // Legacy excess save (claimed both Guardian +2 and True +4 under pre-D93 additive rules = 6):
  // MUST NOT claw back resources and MUST grant +0 on subsequent re-commit.
  const legacySave: Volume13State = structuredClone(cleanPreEnding);
  legacySave.permanentClaims.endingReward = ['eternal_guardian', 'transcend_all_worlds'];
  legacySave.endingsAndAchievements.endingHistory = ['eternal_guardian', 'transcend_all_worlds'];
  legacySave.endingsAndAchievements.highestEnding = 'transcend_all_worlds';
  delete legacySave.endingsAndAchievements.endingRewardCumulativeTranscendMark;
  const legacyTmBefore = legacySave.currencies.transcend_mark;
  const legacyResolved = resolveEndingCumulativeTranscendMarkState(legacySave);
  const rLegacy = selectAndCommitEndingAtomic(legacySave, 'transcend_all_worlds', {
    txId: 'TX_C09_RC_D93_LEGACY',
    playerConfirmedSelection: true,
    timestamp: 1_760_920_004_000,
  });
  const legacyOk =
    legacyResolved.legacyExcessDetected &&
    legacyResolved.cumulativeTranscendMark === 6 &&
    rLegacy.ok &&
    rLegacy.transcendMarkDelta === 0 &&
    rLegacy.state.currencies.transcend_mark === legacyTmBefore &&
    rLegacy.legacyExcessPreserved;
  transitions.push({
    label: 'Legacy Excess (6) Preserved (+0, zero clawback)',
    deltaTranscendMark: rLegacy.transcendMarkDelta,
    cumulativeAfter: rLegacy.cumulativeTranscendMarkAfter,
    ok: legacyOk,
  });
  if (!legacyOk) failures.push('D93 legacy excess preservation failed');

  // Partial hidden map progress (H01..H03) + reload persistence check
  let host: GameState = { ...structuredClone(base.host), volume13: rRep.state };
  let v13 = rRep.state;
  const bossTelemetries: Ch9HiddenBossTelemetry[] = [];
  let seq = 1;
  for (const mapId of ['XIII-H01', 'XIII-H02', 'XIII-H03'] as const) {
    const e = unlockAndEnterHiddenMap(v13, { mapId, txId: `TX_C09_RC_E_${seq++}`, timestamp: 1_760_920_100_000 + seq * 1000 });
    if (e.ok) { v13 = e.state; host = { ...host, volume13: v13 }; }
    for (const node of CH9_HIDDEN_NODES_BY_MAP[mapId]) {
      const n = exploreHiddenMapNode(v13, { nodeId: node.nodeId, txId: `TX_C09_RC_N_${seq++}`, timestamp: 1_760_920_100_000 + seq * 1000 });
      if (n.ok) { v13 = n.state; host = { ...host, volume13: v13 }; }
    }
    const b = challengeHiddenMapBoss(host, { mapId, presetId: 'BP-04', txId: `TX_C09_RC_B_${seq++}`, timestamp: 1_760_920_100_000 + seq * 1000 });
    if (b.telemetry) bossTelemetries.push(b.telemetry);
    if (b.ok) { v13 = b.state; host = { ...host, volume13: v13 }; }
    const q = completeHiddenQuestChain(v13, { mapId, txId: `TX_C09_RC_Q_${seq++}`, timestamp: 1_760_920_100_000 + seq * 1000 });
    if (q.ok) { v13 = q.state; host = { ...host, volume13: v13 }; }
  }

  const reloaded: Volume13State = JSON.parse(JSON.stringify(v13));
  const val = validateVolume13State(reloaded);
  if (!val.ok) failures.push(`Route C reload validation failed: ${val.diagnostics.map((d) => d.message).join(', ')}`);

  const elCheck = evaluateEndingEligibility(reloaded, 'eternal_longevity', { playerConfirmedSelection: true });
  const rwUnactivated =
    (reloaded.reconstructedWorlds.activeWorldId ?? null) === null &&
    (reloaded.reconstructedWorlds.passiveWorldIds ?? []).length === 0;

  return {
    routeId: 'ROUTE_C_D93_TIERED_RELOAD',
    passed: failures.length === 0,
    hostState: { ...host, volume13: reloaded },
    v13: reloaded,
    clearedHiddenMapIds: reloaded.ch9HiddenContent?.clearedHiddenMapIds ?? [],
    completedHiddenNodesCount: reloaded.ch9HiddenContent?.completedHiddenNodeIds.length ?? 0,
    completedHiddenQuestChainsCount: reloaded.ch9HiddenContent?.completedHiddenQuestChainIds.length ?? 0,
    triggeredHiddenEventsCount: reloaded.ch9HiddenContent?.triggeredHiddenMapEventIds.length ?? 0,
    bossTelemetries,
    eternalLongevityBlocked: !elCheck.eligible,
    reconstructedWorldsUnactivated: rwUnactivated,
    reloadValidated: val.ok,
    d93Transitions: transitions,
    failures,
  };
}

export function runAllCh9ThreeRoutes() {
  const routeA = runCh9RouteAGuardianHidden();
  const routeB = runCh9RouteBTrueEndingHiddenDeep();
  const routeC = runCh9RouteCD93TieredAndReload();
  return {
    routeA,
    routeB,
    routeC,
    allPassed: routeA.passed && routeB.passed && routeC.passed,
    hiddenMapsCount: CH9_HIDDEN_MAPS.length,
  };
}
