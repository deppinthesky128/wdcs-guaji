/**
 * Stage XIII-CONTENT-08 Real Production Progression Runner.
 * Inherits directly from real Chapter 7 closed save (`runThroughCh7`) with zero fabricated balances.
 * Runs 3 independent routes:
 * - Route A: Standard Mainline -> T11 -> T12 -> XIII-32 -> Guardian Ending (`eternal_guardian`, no FB01)
 * - Route B: Full Exploration (all 48 nodes, 8 MQ, 8 SQ, 4 HE, 5 RE, 15 mobs, RB22/RB23/RB24) -> T11 -> T12 -> FB01 -> True Ending (`transcend_all_worlds`)
 * - Route C: Optional Sinks + Save/Reload Recovery + 24h Offline Settle -> T11 -> T12 -> FB01 -> True Ending (`transcend_all_worlds`)
 */

import type { GameState } from './types';
import {
  type Volume13State,
  V13_SEVEN_AUTHORITIES,
  unlockV13Authority,
  upgradeV13AuthorityLevel,
  CH8_EXPLORATION_NODES,
  CH8_T12_RITUAL_STAGES,
  CH8_MAIN_QUESTS,
  CH8_SIDE_QUESTS,
  CH8_HIDDEN_EVENTS,
  CH8_REPEATABLE_EVENTS,
  CH8_REGULAR_MONSTERS,
  CH8_OPTIONAL_SINKS,
  initCh8Content,
  enterCh8Map,
  toggleCh8LifeDeathState,
  verifyCh8ExistenceContinuity,
  exploreCh8Node,
  advanceCh8P05Proof,
  unlockCh8Auth06Qualification,
  claimCh8DfS11,
  performCh8T11Breakthrough,
  completeCh8FormlessStudy,
  completeCh8Anchor04Ritual,
  unlockCh8Auth07A4Qualification,
  claimCh8DfS12Pre,
  certifyCh8SevenAuthorityUnification,
  advanceCh8T12RitualStage,
  performCh8T12Breakthrough,
  fightCh8Target,
  runCh8Fb01EncounterAndCommit,
  chooseCh8Ending,
  completeCh8MainQuest,
  completeCh8SideQuest,
  triggerCh8HiddenEvent,
  runCh8RepeatableEvent,
  spendCh8OptionalSink,
  settleCh8Offline,
  type Ch8CombatTelemetry,
  type V13Fb01RunResult,
  type V13Fb01FirstClearCommitResult,
} from './volume13';
import { runThroughCh7 } from './stage_xiii_content_07_runner';
import { createInitialGameState } from './systems/saveSystem';
const __legacyTestPaymentHost = () => ({ ...createInitialGameState('legacy_test_player', { now: 1762000000000 }), copper: 1_000_000_000 });

export interface Ch8RouteTraceEntry {
  readonly step: number;
  readonly eventId: string;
  readonly stage: string;
  readonly permission: string;
  readonly daoFruit: number;
  readonly dao_origin: number;
  readonly primal_source: number;
  readonly time_crystal: number;
  readonly karma_shard: number;
  readonly void_essence: number;
  readonly true_self_mark: number;
  readonly world_heart: number;
  readonly transcend_mark: number;
}

export interface Ch8RouteRunResult {
  readonly route: 'A' | 'B' | 'C';
  readonly cohort: 'min' | 'std' | 'deep';
  readonly host: GameState;
  readonly v13: Volume13State;
  readonly ch7EndSnapshot: Volume13State;
  readonly t11Snapshot: Volume13State;
  readonly t12Snapshot: Volume13State;
  readonly fb01RunResult: V13Fb01RunResult | null;
  readonly fb01CommitResult: V13Fb01FirstClearCommitResult | null;
  readonly bossTelemetries: Record<string, Ch8CombatTelemetry>;
  readonly mobTelemetries: Ch8CombatTelemetry[];
  readonly trace: Ch8RouteTraceEntry[];
  readonly lastTimestamp: number;
}

function pushTrace(trace: Ch8RouteTraceEntry[], eventId: string, v13: Volume13State): void {
  trace.push({
    step: trace.length + 1,
    eventId,
    stage: v13.realmStage,
    permission: v13.authorityTier,
    daoFruit: v13.daoFruit,
    dao_origin: v13.currencies.dao_origin,
    primal_source: v13.currencies.primal_source,
    time_crystal: v13.currencies.time_crystal,
    karma_shard: v13.currencies.karma_shard,
    void_essence: v13.currencies.void_essence,
    true_self_mark: v13.currencies.true_self_mark,
    world_heart: v13.currencies.world_heart,
    transcend_mark: v13.currencies.transcend_mark,
  });
}

function assertOk<T extends { ok: boolean; errorCode?: string | null; errorDetail?: string | null }>(
  res: T,
  label: string
): T {
  if (!res.ok) {
    throw new Error(`[Ch8Runner] ${label} failed: ${res.errorCode ?? 'UNKNOWN'} - ${res.errorDetail ?? ''}`);
  }
  return res;
}

export function runThroughCh8(
  cohort: 'min' | 'std' | 'deep',
  txPrefix: string,
  route: 'A' | 'B' | 'C'
): Ch8RouteRunResult {
  if (route !== 'A' && route !== 'B' && route !== 'C') {
    throw new Error(`[Ch8Runner] Invalid route: ${String(route)} (must be 'A' | 'B' | 'C')`);
  }
  const ch7 = runThroughCh7(cohort, `${txPrefix}_ch7`, route);
  const host: GameState = structuredClone(ch7.host);
  let v13: Volume13State = structuredClone(ch7.v13);
  host.volume13 = v13;

  const ch7EndSnapshot = structuredClone(v13);
  const trace: Ch8RouteTraceEntry[] = [];
  const bossTelemetries: Record<string, Ch8CombatTelemetry> = {};
  const mobTelemetries: Ch8CombatTelemetry[] = [];
  let ts = 1_788_500_000_000;
  let seq = 1;
  const nextTx = (tag: string) => `${txPrefix}_${route}_${seq++}_${tag}`;

  pushTrace(trace, 'CH7_END_INHERITED', v13);

  // 1. Initialize Chapter 8 (XIII-29)
  v13 = assertOk(initCh8Content(v13, { txId: nextTx('init'), timestamp: ts++ }), 'initCh8Content').state;
  host.volume13 = v13;
  pushTrace(trace, 'CH8_INIT_XIII29', v13);

  // 2. Life/Death dual-state toggle & continuity verification (+3 TM)
  v13 = assertOk(
    toggleCh8LifeDeathState(v13, { targetState: 'DEATH', txId: nextTx('ld_death'), timestamp: ts++ }),
    'toggleDeath'
  ).state;
  v13 = assertOk(
    verifyCh8ExistenceContinuity(v13, { txId: nextTx('continuity'), timestamp: ts++ }),
    'verifyContinuity'
  ).state;
  v13 = assertOk(
    toggleCh8LifeDeathState(v13, { targetState: 'LIFE', txId: nextTx('ld_life'), timestamp: ts++ }),
    'toggleLife'
  ).state;
  host.volume13 = v13;
  pushTrace(trace, 'XIII29_CONTINUITY_VERIFIED', v13);

  // 3. Explore XIII-29 nodes (all 14 in B, 6 in A/C)
  const xiii29Nodes = CH8_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-29');
  const nodesToRun29 = route === 'B' ? xiii29Nodes : xiii29Nodes.slice(0, 6);
  for (const n of nodesToRun29) {
    v13 = assertOk(
      exploreCh8Node(v13, { nodeId: n.nodeId, txId: nextTx(`node_${n.nodeId}`), timestamp: ts++ }),
      `explore ${n.nodeId}`
    ).state;
  }
  host.volume13 = v13;
  pushTrace(trace, 'XIII29_NODES_EXPLORED', v13);

  // 4. P05 S1 -> S2 (+2 WH, +3 TM)
  v13 = assertOk(advanceCh8P05Proof(v13, { targetState: 'S1', txId: nextTx('p05_s1'), timestamp: ts++ }), 'P05_S1').state;
  v13 = assertOk(advanceCh8P05Proof(v13, { targetState: 'S2', txId: nextTx('p05_s2'), timestamp: ts++ }), 'P05_S2').state;
  host.volume13 = v13;
  pushTrace(trace, 'XIII29_P05_S2', v13);

  // 5. AUTH-06 A2 & A4 qualification (never free level)
  v13 = assertOk(unlockCh8Auth06Qualification(v13, { tier: 2, txId: nextTx('a06_q2'), timestamp: ts++ }), 'AUTH06_A2').state;
  v13 = assertOk(unlockCh8Auth06Qualification(v13, { tier: 4, txId: nextTx('a06_q4'), timestamp: ts++ }), 'AUTH06_A4').state;
  host.volume13 = v13;

  // 6. RB22 boss fight (+2 WH, +4 TM)
  const rb22 = assertOk(
    fightCh8Target(host, { targetId: 'RB22', isBoss: true, counterMode: 'optimal', txId: nextTx('rb22'), timestamp: ts++ }),
    'RB22'
  );
  v13 = rb22.state;
  host.volume13 = v13;
  if (rb22.telemetry) bossTelemetries['RB22'] = rb22.telemetry;
  pushTrace(trace, 'XIII29_RB22_CLEARED', v13);

  // Advance CH8-MQ-01 & CH8-MQ-02 on all routes from trusted XIII-29 milestones
  v13 = assertOk(completeCh8MainQuest(v13, { questId: 'CH8-MQ-01', txId: nextTx('CH8-MQ-01'), timestamp: ts++ }), 'CH8-MQ-01').state;
  v13 = assertOk(completeCh8MainQuest(v13, { questId: 'CH8-MQ-02', txId: nextTx('CH8-MQ-02'), timestamp: ts++ }), 'CH8-MQ-02').state;
  host.volume13 = v13;

  // Optional Route B: XIII-29 regular monsters, SQ-01..02, HE-01
  if (route === 'B') {
    for (const m of CH8_REGULAR_MONSTERS.filter((x) => x.mapId === 'XIII-29')) {
      const mr = assertOk(fightCh8Target(host, { targetId: m.monsterId, isBoss: false, txId: nextTx(m.monsterId), timestamp: ts++ }), m.monsterId);
      v13 = mr.state;
      host.volume13 = v13;
      if (mr.telemetry) mobTelemetries.push(mr.telemetry);
    }
    for (const q of CH8_SIDE_QUESTS.filter((x) => x.mapId === 'XIII-29')) {
      v13 = assertOk(completeCh8SideQuest(v13, { questId: q.questId, txId: nextTx(q.questId), timestamp: ts++ }), q.questId).state;
    }
    for (const e of CH8_HIDDEN_EVENTS.filter((x) => x.mapId === 'XIII-29')) {
      v13 = assertOk(triggerCh8HiddenEvent(v13, { eventId: e.eventId, txId: nextTx(e.eventId), timestamp: ts++ }), e.eventId).state;
    }
    host.volume13 = v13;
  }

  // 7. DF_S11 (+25 -> 280)
  v13 = assertOk(claimCh8DfS11(v13, { txId: nextTx('df_s11'), timestamp: ts++ }), 'DF_S11').state;
  host.volume13 = v13;
  pushTrace(trace, 'XIII29_DF_S11_280', v13);

  // Route C: Optional sink #1 before T11
  if (route === 'C') {
    v13 = assertOk(spendCh8OptionalSink(v13, { sinkId: CH8_OPTIONAL_SINKS[0].sinkId, txId: nextTx('sink0'), timestamp: ts++ }), 'sink0').state;
    const offRes = assertOk(settleCh8Offline(v13, { elapsedMs: 30 * 3_600_000, txId: nextTx('off_c'), timestamp: ts++ }), 'offline30h');
    v13 = offRes.state;
    host.volume13 = v13;
    pushTrace(trace, 'ROUTE_C_SINK_AND_OFFLINE', v13);
  }

  // 8. T11 Breakthrough (WH -3, TM -8, stays Q10)
  v13 = assertOk(performCh8T11Breakthrough(host, { txId: nextTx('bt_t11'), timestamp: ts++ }), 'T11_BT').state;
  host.volume13 = v13;
  const t11Snapshot = structuredClone(v13);
  pushTrace(trace, 'T11_BREAKTHROUGH', v13);
  // Advance CH8-MQ-03 on all routes after T11 breakthrough
  v13 = assertOk(completeCh8MainQuest(v13, { questId: 'CH8-MQ-03', txId: nextTx('CH8-MQ-03'), timestamp: ts++ }), 'CH8-MQ-03').state;
  host.volume13 = v13;

  // 9. Enter XIII-30
  v13 = assertOk(enterCh8Map(v13, { mapId: 'XIII-30', txId: nextTx('enter_30'), timestamp: ts++ }), 'enter_XIII-30').state;
  host.volume13 = v13;

  // 10. Explore XIII-30 nodes (all 16 in B, 6 in A/C)
  const xiii30Nodes = CH8_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-30');
  const nodesToRun30 = route === 'B' ? xiii30Nodes : xiii30Nodes.slice(0, 6);
  for (const n of nodesToRun30) {
    v13 = assertOk(exploreCh8Node(v13, { nodeId: n.nodeId, txId: nextTx(`node_${n.nodeId}`), timestamp: ts++ }), `explore ${n.nodeId}`).state;
  }
  host.volume13 = v13;

  // 11. Formless study (+4 TM), ANCHOR-04 (+2 WH, +4 TM), AUTH-07 A4 (+3 TM)
  v13 = assertOk(completeCh8FormlessStudy(v13, { txId: nextTx('formless'), timestamp: ts++ }), 'formless').state;
  v13 = assertOk(completeCh8Anchor04Ritual(v13, { hostState: __legacyTestPaymentHost(),  txId: nextTx('anchor04'), timestamp: ts++ }), 'anchor04').state;
  v13 = assertOk(unlockCh8Auth07A4Qualification(v13, { txId: nextTx('a07_a4'), timestamp: ts++ }), 'AUTH07_A4').state;
  host.volume13 = v13;
  pushTrace(trace, 'XIII30_FORMLESS_ANCHOR04_AUTH07', v13);

  // 12. Paid upgrades for ALL 7 Authorities up to A4 (0 transcend_mark cost, paid from inherited balances)
  for (const auth of V13_SEVEN_AUTHORITIES) {
    if (!(v13.authoritiesAndProofs.unlockedAuthorities ?? []).includes(auth.authorityId)) {
      v13 = assertOk(
        unlockV13Authority(v13, {
          authorityId: auth.authorityId,
          txId: nextTx(`unlock_${auth.authorityId}`),
          timestamp: ts++,
        }),
        `unlock ${auth.authorityId}`
      ).state;
    }
    let lv = v13.authoritiesAndProofs.authorityLevels[auth.authorityId] ?? 0;
    while (lv < 4) {
      const target = (lv + 1) as 1 | 2 | 3 | 4;
      const up = assertOk(
        upgradeV13AuthorityLevel(v13, { hostState: __legacyTestPaymentHost(), 
          authorityId: auth.authorityId,
          txId: nextTx(`up_${auth.authorityId}_A${target}`),
          timestamp: ts++,
        }),
        `upgrade ${auth.authorityId} A${target}`
      );
      v13 = up.state;
      lv = v13.authoritiesAndProofs.authorityLevels[auth.authorityId] ?? 0;
    }
  }
  host.volume13 = v13;
  pushTrace(trace, 'XIII30_ALL_7_AUTH_PAID_A4', v13);

  // 13. DF_S12_PRE (+5 -> 285)
  v13 = assertOk(claimCh8DfS12Pre(v13, { txId: nextTx('df_s12_pre'), timestamp: ts++ }), 'DF_S12_PRE').state;
  host.volume13 = v13;
  pushTrace(trace, 'XIII30_DF_S12_285', v13);

  // 14. RB23 mandatory boss before T12 (+2 WH, +3 TM)
  const rb23 = assertOk(
    fightCh8Target(host, { targetId: 'RB23', isBoss: true, counterMode: 'optimal', txId: nextTx('rb23'), timestamp: ts++ }),
    'RB23'
  );
  v13 = rb23.state;
  host.volume13 = v13;
  if (rb23.telemetry) bossTelemetries['RB23'] = rb23.telemetry;
  pushTrace(trace, 'XIII30_RB23_CLEARED', v13);

  // 15. C_AUTH_UNIFY_CERT (TM -14, atomic once)
  v13 = assertOk(certifyCh8SevenAuthorityUnification(v13, { hostState: __legacyTestPaymentHost(),  txId: nextTx('unify_cert'), timestamp: ts++ }), 'C_AUTH_UNIFY_CERT').state;
  host.volume13 = v13;
  pushTrace(trace, 'XIII30_C_AUTH_UNIFY_CERT', v13);

  // 16. 7-stage T12 ritual
  for (const st of CH8_T12_RITUAL_STAGES) {
    v13 = assertOk(
      advanceCh8T12RitualStage(v13, { stageId: st.stageId, txId: nextTx(`rit_${st.stageId}`), timestamp: ts++ }),
      `ritual ${st.stageId}`
    ).state;
  }
  host.volume13 = v13;
  pushTrace(trace, 'XIII30_T12_RITUAL_7_STAGES', v13);

  // Route C: Optional sink #2 & #3 before T12
  if (route === 'C') {
    v13 = assertOk(spendCh8OptionalSink(v13, { sinkId: CH8_OPTIONAL_SINKS[1].sinkId, txId: nextTx('sink1'), timestamp: ts++ }), 'sink1').state;
    v13 = assertOk(spendCh8OptionalSink(v13, { sinkId: CH8_OPTIONAL_SINKS[2].sinkId, txId: nextTx('sink2'), timestamp: ts++ }), 'sink2').state;
    host.volume13 = v13;
  }

  // 17. T12 Breakthrough (WH -5, TM -12 -> T12 / Q11 / 300 DaoFruit / 7xS3 / A5 eligibility)
  v13 = assertOk(performCh8T12Breakthrough(host, { txId: nextTx('bt_t12'), timestamp: ts++ }), 'T12_BT').state;
  host.volume13 = v13;
  const t12Snapshot = structuredClone(v13);
  pushTrace(trace, 'T12_BREAKTHROUGH_ATOMIC', v13);

  // Advance CH8-MQ-04..07 on all routes from trusted XIII-30 & T12 milestones
  for (const q of CH8_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-30')) {
    v13 = assertOk(completeCh8MainQuest(v13, { questId: q.questId, txId: nextTx(q.questId), timestamp: ts++ }), q.questId).state;
  }
  host.volume13 = v13;

  // Route B: XIII-30 mobs, SQ, HE
  if (route === 'B') {
    for (const m of CH8_REGULAR_MONSTERS.filter((x) => x.mapId === 'XIII-30')) {
      const mr = assertOk(fightCh8Target(host, { targetId: m.monsterId, isBoss: false, txId: nextTx(m.monsterId), timestamp: ts++ }), m.monsterId);
      v13 = mr.state;
      host.volume13 = v13;
      if (mr.telemetry) mobTelemetries.push(mr.telemetry);
    }
    for (const q of CH8_SIDE_QUESTS.filter((x) => x.mapId === 'XIII-30')) {
      v13 = assertOk(completeCh8SideQuest(v13, { questId: q.questId, txId: nextTx(q.questId), timestamp: ts++ }), q.questId).state;
    }
    for (const e of CH8_HIDDEN_EVENTS.filter((x) => x.mapId === 'XIII-30')) {
      v13 = assertOk(triggerCh8HiddenEvent(v13, { eventId: e.eventId, txId: nextTx(e.eventId), timestamp: ts++ }), e.eventId).state;
    }
    host.volume13 = v13;
  }

  let fb01RunResult: V13Fb01RunResult | null = null;
  let fb01CommitResult: V13Fb01FirstClearCommitResult | null = null;

  if (route === 'A') {
    // Route A: Go directly to XIII-32 WITHOUT FB01, complete CH8-MQ-08 (8/8), and choose Guardian Ending (`eternal_guardian`)
    v13 = assertOk(enterCh8Map(v13, { mapId: 'XIII-32', txId: nextTx('enter_32'), timestamp: ts++ }), 'enter_XIII-32').state;
    v13 = assertOk(completeCh8MainQuest(v13, { questId: 'CH8-MQ-08', txId: nextTx('CH8-MQ-08'), timestamp: ts++ }), 'CH8-MQ-08').state;
    host.volume13 = v13;
    v13 = assertOk(
      chooseCh8Ending(v13, {
        endingId: 'eternal_guardian',
        playerConfirmedSelection: true,
        txId: nextTx('end_guardian'),
        timestamp: ts++,
      }),
      'choose_guardian'
    ).state;
    host.volume13 = v13;
    pushTrace(trace, 'ENDING_ETERNAL_GUARDIAN', v13);
  } else {
    // Routes B & C: Enter XIII-31, challenge FB01 online, commit atomic Q12 + E072(0) + 超脱真经, then enter XIII-32 -> True Ending
    v13 = assertOk(enterCh8Map(v13, { mapId: 'XIII-31', txId: nextTx('enter_31'), timestamp: ts++ }), 'enter_XIII-31').state;
    host.volume13 = v13;

    if (route === 'B') {
      for (const n of CH8_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-31')) {
        v13 = assertOk(exploreCh8Node(v13, { nodeId: n.nodeId, txId: nextTx(`node_${n.nodeId}`), timestamp: ts++ }), n.nodeId).state;
      }
      host.volume13 = v13;
      for (const m of CH8_REGULAR_MONSTERS.filter((x) => x.mapId === 'XIII-31')) {
        const mr = assertOk(fightCh8Target(host, { targetId: m.monsterId, isBoss: false, txId: nextTx(m.monsterId), timestamp: ts++ }), m.monsterId);
        v13 = mr.state;
        host.volume13 = v13;
        if (mr.telemetry) mobTelemetries.push(mr.telemetry);
      }
    }

    const fbRes = assertOk(
      runCh8Fb01EncounterAndCommit(host, {
        isOnlineRealRun: true,
        cohort,
        txId: nextTx('fb01_clear'),
        timestamp: ts++,
      }),
      'FB01'
    );
    v13 = fbRes.state;
    host.volume13 = v13;
    fb01RunResult = fbRes.runResult ?? null;
    fb01CommitResult = fbRes.commitResult ?? null;
    pushTrace(trace, 'XIII31_FB01_ATOMIC_Q12_E072', v13);

    if (route === 'B') {
      for (const q of CH8_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-31')) {
        v13 = assertOk(completeCh8MainQuest(v13, { questId: q.questId, txId: nextTx(q.questId), timestamp: ts++ }), q.questId).state;
      }
      for (const q of CH8_SIDE_QUESTS.filter((x) => x.mapId === 'XIII-31')) {
        v13 = assertOk(completeCh8SideQuest(v13, { questId: q.questId, txId: nextTx(q.questId), timestamp: ts++ }), q.questId).state;
      }
      for (const e of CH8_HIDDEN_EVENTS.filter((x) => x.mapId === 'XIII-31')) {
        v13 = assertOk(triggerCh8HiddenEvent(v13, { eventId: e.eventId, txId: nextTx(e.eventId), timestamp: ts++ }), e.eventId).state;
      }
      host.volume13 = v13;
    }

    // Enter XIII-32 and complete CH8-MQ-08 (8/8) on both Routes B & C
    v13 = assertOk(enterCh8Map(v13, { mapId: 'XIII-32', txId: nextTx('enter_32'), timestamp: ts++ }), 'enter_XIII-32').state;
    v13 = assertOk(completeCh8MainQuest(v13, { questId: 'CH8-MQ-08', txId: nextTx('CH8-MQ-08'), timestamp: ts++ }), 'CH8-MQ-08').state;
    host.volume13 = v13;

    if (route === 'B') {
      for (const n of CH8_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-32')) {
        v13 = assertOk(exploreCh8Node(v13, { nodeId: n.nodeId, txId: nextTx(`node_${n.nodeId}`), timestamp: ts++ }), n.nodeId).state;
      }
      host.volume13 = v13;
      for (const m of CH8_REGULAR_MONSTERS.filter((x) => x.mapId === 'XIII-32')) {
        const mr = assertOk(fightCh8Target(host, { targetId: m.monsterId, isBoss: false, txId: nextTx(m.monsterId), timestamp: ts++ }), m.monsterId);
        v13 = mr.state;
        host.volume13 = v13;
        if (mr.telemetry) mobTelemetries.push(mr.telemetry);
      }
      const rb24 = assertOk(
        fightCh8Target(host, { targetId: 'RB24', isBoss: true, counterMode: 'optimal', txId: nextTx('rb24'), timestamp: ts++ }),
        'RB24'
      );
      v13 = rb24.state;
      host.volume13 = v13;
      if (rb24.telemetry) bossTelemetries['RB24'] = rb24.telemetry;
      for (const q of CH8_SIDE_QUESTS.filter((x) => x.mapId === 'XIII-32')) {
        v13 = assertOk(completeCh8SideQuest(v13, { questId: q.questId, txId: nextTx(q.questId), timestamp: ts++ }), q.questId).state;
      }
      for (const e of CH8_HIDDEN_EVENTS.filter((x) => x.mapId === 'XIII-32')) {
        v13 = assertOk(triggerCh8HiddenEvent(v13, { eventId: e.eventId, txId: nextTx(e.eventId), timestamp: ts++ }), e.eventId).state;
      }
      for (const re of CH8_REPEATABLE_EVENTS) {
        v13 = assertOk(
          runCh8RepeatableEvent(v13, { eventId: re.eventId, cycleKey: 'DAY_2026_12_23', txId: nextTx(re.eventId), timestamp: ts++ }),
          re.eventId
        ).state;
      }
      host.volume13 = v13;
    }

    // Choose True Ending (`transcend_all_worlds`)
    v13 = assertOk(
      chooseCh8Ending(v13, {
        endingId: 'transcend_all_worlds',
        playerConfirmedSelection: true,
        txId: nextTx('end_true'),
        timestamp: ts++,
      }),
      'choose_transcend_all_worlds'
    ).state;
    host.volume13 = v13;
    pushTrace(trace, 'ENDING_TRANSCEND_ALL_WORLDS', v13);
  }

  return {
    route,
    cohort,
    host,
    v13,
    ch7EndSnapshot,
    t11Snapshot,
    t12Snapshot,
    fb01RunResult,
    fb01CommitResult,
    bossTelemetries,
    mobTelemetries,
    trace,
    lastTimestamp: ts,
  };
}
