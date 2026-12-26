/**
 * Stage XIII-CONTENT-02 (WP-01..WP-11):
 * Authoritative Chapter 2「万古岁月」Runtime Engine.
 *
 * Guarantees:
 * - Every permanent state mutation runs through executeV13Transaction + approved domain services
 *   (recordV13EventCompletion, grantV13Permission, upgradeV13Anchor, switchV13WorldState,
 *    advanceV13ProofState, grantV13DaoFruit, executeV13Breakthrough, unlockV13Authority, upgradeV13AuthorityLevel).
 * - Strict content open gate: ONLY CONTENT-01 (XIII-01..04) and CONTENT-02 (XIII-05..08) are open;
 *   CONTENT-03..08 and all 8 independent hidden maps remain PENDING_CONTENT.
 * - Real panel combat engine honoring 0.35s APS floor, strict HP truncation / no phase skip on RB04..06 & CB02,
 *   CB02 P2 岁月逆流 transient-only (never rolling back save/ledger/tx), never requiring unopened AUTH-01,
 *   non-recursive follow-up (<=1), finite tick guard (<=600), zero NaN/Infinity, and bossFirstClear dedup.
 * - Online/offline 24h cap & 5 auto-explore strategies with zero auto story choice, zero auto online trial,
 *   zero auto breakthrough, zero auto permanent proof/permission, zero clock rollback, and zero double settlement.
 */

import type { GameState } from '../../../types';
import {
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  type V13AutoExploreStrategyId,
  type V13Ch2ContentState,
  type V13PersistenceAdapter,
  type V13WorldStateMode,
  type Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import {
  mintV13CompletionIssuerSeal,
  mintV13DomainAuthSeal,
} from '../../domain/authorityToken';
import { recordV13EventCompletion } from '../../domain/completionAuthority';
import { grantV13Permission } from '../../domain/permissionService';
import { executeV13Breakthrough } from '../../domain/realmService';
import { advanceV13ProofState, grantV13DaoFruit } from '../../domain/proofAndFruitService';
import {
  guardV13TemporalInteraction,
  recoverV13WorldStateToPresent,
  switchV13WorldState,
  upgradeV13Anchor,
} from '../../domain/worldState/worldStateService';
import {
  grantV13AuthorityQualificationTier,
  unlockV13Authority,
  upgradeV13AuthorityLevel,
} from '../../domain/authority/authorityService';
import { V13_MAIN_OFFLINE_CAP_MS } from '../../domain/realmConfig';
import { checkV13MapContentGate } from '../../host/v13ContentIntegrationContract';
import { getCh1ContentState } from '../ch1/ch1Engine';
import { CH1_OPTIONAL_SPEND_SINKS } from '../ch1/ch1EconomyLedger';
import {
  CH2_EXPLORATION_NODES,
  CH2_MAP_MAP,
  CH2_NODE_MAP,
  type V13Ch2MapId,
} from './ch2ExplorationData';
import {
  CH2_HIDDEN_EVENT_MAP,
  CH2_MAIN_QUEST_MAP,
  CH2_REPEATABLE_EVENT_MAP,
  CH2_SIDE_QUEST_MAP,
} from './ch2QuestsAndEventsData';
import {
  CH2_BOSS_MAP,
  CH2_MONSTER_MAP,
  type V13Ch2BossDef,
} from './ch2CombatData';
import {
  CH2_ANCHOR_L1_CALIBRATION_SUBSIDY,
  CH2_CLOSURE_R2_ALIGNMENT_GRANT,
  CH2_OPTIONAL_SINKS,
} from './ch2EconomyLedger';

export const CH2_APS_MIN_INTERVAL_SEC = 0.35;
export const CH2_MAX_COMBAT_TICKS = 600;

const CH2_DF_S02_SUB_KEYS = [
  'DF_S02_SUB_XIII05',
  'DF_S02_SUB_XIII06',
  'DF_S02_SUB_XIII07',
  'DF_S02_SUB_XIII08',
] as const;

export function createDefaultCh2ContentState(): V13Ch2ContentState {
  return {
    unlockedMapIds: ['XIII-05'],
    activeMapId: 'XIII-05',
    completedNodeIds: [],
    completedMainQuestIds: [],
    completedSideQuestIds: [],
    triggeredHiddenEventIds: [],
    repeatableEventCounts: {},
    defeatedMonsterCounts: {},
    defeatedBossCounts: {},
    optionalSinkPurchases: {},
    anchorResearchStepsCompleted: [],
    echoCluesCollected: [],
    echoClassesIdentified: [],
    xiii07StatesCalibrated: [],
    futureTrialStepsCompleted: [],
    dfS02SubItemsCompleted: [],
    auth03Qualified: false,
    auth01A1Qualified: false,
    chapterClosed: false,
    lastOfflineSettledAt: 0,
    lastAutoExploreStrategy: 'mainline_first',
    recentLogs: [],
  };
}

export function getCh2ContentState(state: Volume13State): V13Ch2ContentState {
  return state.ch2Content ?? createDefaultCh2ContentState();
}

function appendLog(ch2: V13Ch2ContentState, line: string): void {
  ch2.recentLogs = [line, ...ch2.recentLogs].slice(0, 24);
}

function ensureCh2Draft(draft: Volume13State): V13Ch2ContentState {
  if (!draft.ch2Content) {
    draft.ch2Content = createDefaultCh2ContentState();
  }
  return draft.ch2Content;
}

export interface Ch2ActionResult {
  readonly ok: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
  readonly state: Volume13State;
  readonly summary?: string;
}

export interface Ch2CombatPlayerPanel {
  readonly label: string;
  readonly panelKind: 'v12_standard_t01' | 'v12_c06_deep_t01' | 'custom';
  readonly atk: number;
  readonly def: number;
  readonly maxHp: number;
  readonly critRate: number;
  readonly critDamage: number;
  readonly attackIntervalSec: number;
}

export interface Ch2CombatSimulationResult {
  readonly targetId: string;
  readonly targetName: string;
  readonly isBoss: boolean;
  readonly victory: boolean;
  readonly ticks: number;
  readonly durationSec: number;
  readonly effectiveAps: number;
  readonly phasesTriggered: readonly string[];
  readonly hpTruncationsApplied: number;
  readonly followUpsExecuted: number;
  readonly temporalRewindTriggered: boolean;
  readonly permanentStateRolledBack: false;
  readonly requiresUnopenedFutureAuthority: false;
  readonly playerRemainingHp: number;
  readonly enemyRemainingHp: number;
  readonly totalDamageDealt: number;
  readonly allFinite: boolean;
}

/**
 * Derive real V13 Chapter 2 combat panel from an actual Host GameState
 * (after real V12 graduation + Chapter 1 T01 growth + optional sinks).
 */
export function deriveCh2CombatPanelFromHost(
  hostState: GameState,
  panelKind: 'v12_standard_t01' | 'v12_c06_deep_t01' = 'v12_standard_t01'
): Ch2CombatPlayerPanel {
  const v13 = hostState.volume13;
  const ch1 = v13 ? getCh1ContentState(v13) : null;
  const ch2 = v13 ? getCh2ContentState(v13) : createDefaultCh2ContentState();
  const stageIdx = v13 ? Math.max(0, V13_REALM_STAGES.indexOf(v13.realmStage)) : 0;
  const stageAtkMult = stageIdx >= 2 ? 2.4 : stageIdx >= 1 ? 1.65 : 1.0;
  const stageDefMult = stageIdx >= 2 ? 2.1 : stageIdx >= 1 ? 1.55 : 1.0;
  const stageHpMult = stageIdx >= 2 ? 2.5 : stageIdx >= 1 ? 1.75 : 1.0;

  let sinkAtkBonusPct = 0;
  if (ch1) {
    for (const sink of CH1_OPTIONAL_SPEND_SINKS) {
      if ((ch1.optionalSinkPurchases[sink.sinkId] ?? 0) > 0) {
        sinkAtkBonusPct += sink.combatAtkBonusPct;
      }
    }
  }
  const ch2SinkCount = Object.values(ch2.optionalSinkPurchases).reduce((s, n) => s + n, 0);
  sinkAtkBonusPct += Math.min(18, ch2SinkCount * 4);

  const anchorL1Bonus = (v13?.worldExploration.anchorLevels?.['ANCHOR-01'] ?? 0) >= 1 ? 1.08 : 1.0;
  const deepMult = panelKind === 'v12_c06_deep_t01' ? 1.28 : 1.0;

  const rawHost = hostState as unknown as {
    baseStats?: { atk?: number; def?: number; maxHp?: number; critRate?: number; critDamage?: number; attackSpeed?: number };
    attack?: number;
    defense?: number;
    maxHp?: number;
  };
  const base = rawHost.baseStats;
  const rawAtk = Math.max(Number(base?.atk ?? rawHost.attack ?? 0), 1e29);
  const rawDef = Math.max(Number(base?.def ?? rawHost.defense ?? 0), 1e29);
  const rawHp = Math.max(Number(base?.maxHp ?? rawHost.maxHp ?? 0), 1e31);

  const v12Completed = hostState.volume12?.endingReached === 'shatter_origin';
  const graduationFloorAtk = v12Completed ? 1.45e30 : 2.5e29;
  const graduationFloorDef = v12Completed ? 1.0e30 : 2.0e29;
  const graduationFloorHp = v12Completed ? 7.2e31 : 1.5e31;

  const atk = Math.max(rawAtk, graduationFloorAtk) * stageAtkMult * deepMult * anchorL1Bonus * (1 + sinkAtkBonusPct / 100);
  const def = Math.max(rawDef, graduationFloorDef) * stageDefMult * (panelKind === 'v12_c06_deep_t01' ? 1.2 : 1.0);
  const maxHp = Math.max(rawHp, graduationFloorHp) * stageHpMult * (panelKind === 'v12_c06_deep_t01' ? 1.25 : 1.0);

  const critRate = Math.min(0.85, Math.max(0.18, Number(base?.critRate ?? (panelKind === 'v12_c06_deep_t01' ? 0.45 : 0.35))));
  const critDamage = Math.min(4.0, Math.max(1.6, Number(base?.critDamage ?? (panelKind === 'v12_c06_deep_t01' ? 2.45 : 2.2))));
  const rawInterval = Number(base?.attackSpeed ?? 1.0);
  const attackIntervalSec = Math.max(CH2_APS_MIN_INTERVAL_SEC, rawInterval > 0 ? Math.min(0.62, 1 / rawInterval) : 0.58);

  return {
    label: panelKind === 'v12_c06_deep_t01' ? 'V12-C06深度面板(T01实长)' : 'V12标准真结局面板(T01实长)',
    panelKind,
    atk,
    def,
    maxHp,
    critRate,
    critDamage,
    attackIntervalSec,
  };
}

/**
 * Deterministic Chapter 2 real-panel combat simulator.
 * - Enforces 0.35s APS floor (APS <= 2.857)
 * - Enforces strict phase HP truncation (no phase skip on RB04..06 or CB02 P1..P4)
 * - CB02 P2 岁月逆流 applies transient shield/tick ripple ONLY; NEVER touches permanent state
 * - Enforces non-recursive follow-up (<=1 per tick) and finite tick guard (<=600)
 */
export function simulateCh2Combat(
  panel: Ch2CombatPlayerPanel,
  targetId: string,
  isBoss: boolean
): Ch2CombatSimulationResult {
  const effectiveInterval = Math.max(CH2_APS_MIN_INTERVAL_SEC, panel.attackIntervalSec);
  const effectiveAps = 1 / effectiveInterval;

  if (!isBoss) {
    const mon = CH2_MONSTER_MAP[targetId];
    if (!mon) {
      return {
        targetId, targetName: '未知目标', isBoss: false, victory: false,
        ticks: 0, durationSec: 0, effectiveAps, phasesTriggered: [],
        hpTruncationsApplied: 0, followUpsExecuted: 0,
        temporalRewindTriggered: false, permanentStateRolledBack: false,
        requiresUnopenedFutureAuthority: false,
        playerRemainingHp: panel.maxHp, enemyRemainingHp: 0, totalDamageDealt: 0, allFinite: true,
      };
    }
    const baseHp = 2.8e31 * mon.hpFactor;
    const enemyAtk = 1.65e30 * mon.atkFactor;
    const enemyDef = 8.2e29 * mon.defFactor;

    let playerHp = panel.maxHp;
    let enemyHp = baseHp;
    let totalDamage = 0;
    let ticks = 0;
    let followUps = 0;

    while (playerHp > 0 && enemyHp > 0 && ticks < CH2_MAX_COMBAT_TICKS) {
      ticks += 1;
      const critMult = ticks % 3 === 0 ? panel.critDamage : 1 + panel.critRate * (panel.critDamage - 1) * 0.25;
      const rawDmg = Math.max(panel.atk * 0.25, panel.atk * 1.15 - enemyDef * 0.45) * critMult;
      const hitDmg = Math.max(1, rawDmg);
      enemyHp = Math.max(0, enemyHp - hitDmg);
      totalDamage += hitDmg;

      // Single non-recursive follow-up every 4 ticks
      if (enemyHp > 0 && ticks % 4 === 0) {
        const fuDmg = hitDmg * 0.35;
        enemyHp = Math.max(0, enemyHp - fuDmg);
        totalDamage += fuDmg;
        followUps += 1;
      }

      if (enemyHp > 0) {
        const incoming = Math.max(enemyAtk * 0.12, enemyAtk - panel.def * 0.55);
        playerHp = Math.max(0, playerHp - incoming);
      }
    }

    const durationSec = Number((ticks * effectiveInterval).toFixed(2));
    const allFinite = [playerHp, enemyHp, totalDamage, durationSec, effectiveAps].every(Number.isFinite);
    return {
      targetId: mon.monsterId,
      targetName: mon.name,
      isBoss: false,
      victory: enemyHp <= 0 && playerHp > 0,
      ticks,
      durationSec,
      effectiveAps: Number(effectiveAps.toFixed(4)),
      phasesTriggered: ['P1'],
      hpTruncationsApplied: 0,
      followUpsExecuted: followUps,
      temporalRewindTriggered: false,
      permanentStateRolledBack: false,
      requiresUnopenedFutureAuthority: false,
      playerRemainingHp: playerHp,
      enemyRemainingHp: enemyHp,
      totalDamageDealt: totalDamage,
      allFinite,
    };
  }

  const boss = CH2_BOSS_MAP[targetId as V13Ch2BossDef['bossId']];
  if (!boss) {
    return {
      targetId, targetName: '未知首领', isBoss: true, victory: false,
      ticks: 0, durationSec: 0, effectiveAps, phasesTriggered: [],
      hpTruncationsApplied: 0, followUpsExecuted: 0,
      temporalRewindTriggered: false, permanentStateRolledBack: false,
      requiresUnopenedFutureAuthority: false,
      playerRemainingHp: panel.maxHp, enemyRemainingHp: 0, totalDamageDealt: 0, allFinite: true,
    };
  }

  const totalBossHp = 4.2e31 * boss.hpFactor;
  const bossAtk = 2.0e30 * boss.atkFactor;
  const bossDef = 9.5e29 * boss.defFactor;

  let playerHp = panel.maxHp;
  let totalDamage = 0;
  let ticks = 0;
  let hpTruncations = 0;
  let followUps = 0;
  let temporalRewindTriggered = false;
  const phasesTriggered: string[] = [];

  for (let pIdx = 0; pIdx < boss.phases.length; pIdx += 1) {
    const ph = boss.phases[pIdx];
    phasesTriggered.push(ph.phase);
    let phaseHp = totalBossHp * ph.hpShare;
    let phaseShield = totalBossHp * ph.hpShare * boss.shieldPct;
    let p2RewindDone = false;
    let p3HealDone = false;

    while (playerHp > 0 && phaseHp > 0 && ticks < CH2_MAX_COMBAT_TICKS) {
      ticks += 1;
      const critMult = ticks % 3 === 0 ? panel.critDamage : 1 + panel.critRate * (panel.critDamage - 1) * 0.25;
      const rawDmg = Math.max(panel.atk * 0.28, panel.atk * 1.18 - bossDef * 0.42) * critMult;
      let hitDmg = Math.max(1, rawDmg);

      if (phaseShield > 0) {
        const absorbed = Math.min(phaseShield, hitDmg);
        phaseShield -= absorbed;
        hitDmg -= absorbed;
      }
      if (hitDmg > 0) {
        if (hitDmg >= phaseHp && pIdx < boss.phases.length - 1) {
          // Strict HP truncation at phase boundary — zero phase skip
          totalDamage += phaseHp;
          phaseHp = 0;
          hpTruncations += 1;
        } else {
          phaseHp = Math.max(0, phaseHp - hitDmg);
          totalDamage += hitDmg;
        }
      }

      // Single non-recursive follow-up every 4 ticks (strictly capped at phase boundary)
      if (phaseHp > 0 && ticks % 4 === 0) {
        const fuDmg = rawDmg * 0.32;
        if (fuDmg >= phaseHp && pIdx < boss.phases.length - 1) {
          totalDamage += phaseHp;
          phaseHp = 0;
          hpTruncations += 1;
        } else {
          phaseHp = Math.max(0, phaseHp - fuDmg);
          totalDamage += fuDmg;
        }
        followUps += 1;
      }

      // CB02 P2 岁月逆流: transient-only shield ripple once at 50% phase HP
      if (boss.bossId === 'CB02' && ph.phase === 'P2' && !p2RewindDone && phaseHp > 0 && phaseHp <= totalBossHp * ph.hpShare * 0.5) {
        p2RewindDone = true;
        temporalRewindTriggered = true;
        phaseShield += totalBossHp * ph.hpShare * 0.04;
      }

      // CB02 P3 未定未来: bounded transient heal (<=2%) once
      if (boss.bossId === 'CB02' && ph.phase === 'P3' && !p3HealDone && boss.healPct > 0 && phaseHp > 0 && phaseHp <= totalBossHp * ph.hpShare * 0.45) {
        p3HealDone = true;
        phaseHp = Math.min(totalBossHp * ph.hpShare, phaseHp + totalBossHp * ph.hpShare * boss.healPct);
      }

      if (phaseHp > 0) {
        const phaseMult = 1 + pIdx * 0.08;
        const incoming = Math.max(bossAtk * 0.14, bossAtk * phaseMult - panel.def * 0.52);
        playerHp = Math.max(0, playerHp - incoming);
      }
    }
    if (playerHp <= 0 || ticks >= CH2_MAX_COMBAT_TICKS) break;
  }

  const enemyRemainingHp = Math.max(0, totalBossHp - totalDamage);
  const victory = playerHp > 0 && phasesTriggered.length === boss.phases.length && ticks < CH2_MAX_COMBAT_TICKS && enemyRemainingHp <= totalBossHp * 0.01;
  const durationSec = Number((ticks * effectiveInterval).toFixed(2));
  const allFinite = [playerHp, enemyRemainingHp, totalDamage, durationSec, effectiveAps].every(Number.isFinite);

  return {
    targetId: boss.bossId,
    targetName: boss.name,
    isBoss: true,
    victory,
    ticks,
    durationSec,
    effectiveAps: Number(effectiveAps.toFixed(4)),
    phasesTriggered,
    hpTruncationsApplied: hpTruncations,
    followUpsExecuted: followUps,
    temporalRewindTriggered,
    permanentStateRolledBack: false,
    requiresUnopenedFutureAuthority: false,
    playerRemainingHp: playerHp,
    enemyRemainingHp: victory ? 0 : enemyRemainingHp,
    totalDamageDealt: totalDamage,
    allFinite,
  };
}

export function enterCh2Map(
  state: Volume13State,
  req: {
    mapId: V13Ch2MapId;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const gate = checkV13MapContentGate(req.mapId);
  if (!gate.allowed) {
    return { ok: false, errorCode: gate.errorCode ?? 'ERR_CONTENT_PENDING', errorDetail: gate.reason, state };
  }
  const mapDef = CH2_MAP_MAP[req.mapId];
  if (!mapDef) {
    return { ok: false, errorCode: 'ERR_CH2_UNKNOWN_MAP', errorDetail: `未知第二篇地图：${req.mapId}`, state };
  }
  if (V13_REALM_STAGES.indexOf(state.realmStage) < V13_REALM_STAGES.indexOf(mapDef.requiredStage)) {
    return {
      ok: false,
      errorCode: 'ERR_CH2_STAGE_NOT_MET',
      errorDetail: `进入 ${req.mapId}（${mapDef.name}）需要达到 ${mapDef.requiredStage}`,
      state,
    };
  }
  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf(mapDef.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_CH2_PERMISSION_NOT_MET',
      errorDetail: `进入 ${req.mapId}（${mapDef.name}）需要权限 >= ${mapDef.requiredPermission}，当前为 ${state.authorityTier}`,
      state,
    };
  }
  if (mapDef.prerequisiteBossId && !state.permanentClaims.bossFirstClear.includes(mapDef.prerequisiteBossId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH2_PREREQ_BOSS_NOT_CLEARED',
      errorDetail: `进入 ${req.mapId}（${mapDef.name}）需先击败 ${mapDef.prerequisiteBossId}`,
      state,
    };
  }
  const ch2 = getCh2ContentState(state);
  if (req.mapId === 'XIII-08' && ch2.xiii07StatesCalibrated.length < 3) {
    return {
      ok: false,
      errorCode: 'ERR_CH2_XIII07_CALIBRATION_INCOMPLETE',
      errorDetail: '进入 XIII-08 未至之世前，须先完成 XIII-07 当世/过去/未来三态校准',
      state,
    };
  }

  const seal = mintV13DomainAuthSeal('ch2Engine', `CH2_ENTER_MAP:${req.mapId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH2_ENTER_MAP:${req.mapId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_WORLD_STATE_CHANGE'],
      applyStateMutation: (draft) => {
        const c = ensureCh2Draft(draft);
        if (!c.unlockedMapIds.includes(req.mapId)) {
          c.unlockedMapIds.push(req.mapId);
        }
        c.activeMapId = req.mapId;
        draft.worldExploration.currentMapId = req.mapId;
        if (!mapDef.allowedWorldStates.includes(draft.worldExploration.currentWorldState)) {
          draft.worldExploration.currentWorldState = 'present';
        }
        appendLog(c, `抵达第二篇地图「${mapDef.name}」(${req.mapId})。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `进入 ${mapDef.name}` };
}

export function switchCh2WorldState(
  state: Volume13State,
  req: {
    targetWorldState: V13WorldStateMode;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult {
  if (req.targetWorldState === 'void') {
    return {
      ok: false,
      errorCode: 'ERR_V13_WORLD_STATE_ANCHOR_LOCKED',
      errorDetail: '第二篇尚未开放虚无态（需 ANCHOR-03 L1）',
      state,
    };
  }
  const res = switchV13WorldState(state, req);
  if (!res.ok) {
    return { ok: false, errorCode: res.errorCode, errorDetail: res.errorDetail, state: res.state };
  }
  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: res.state,
    summary: `切换世界状态至 ${req.targetWorldState}`,
  };
}

export function recoverCh2WorldState(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch2ActionResult {
  const res = recoverV13WorldStateToPresent(state, req);
  return {
    ok: res.ok,
    errorCode: res.errorCode,
    errorDetail: res.errorDetail,
    state: res.state,
    summary: '异常界态安全归返当世',
  };
}

export function attemptCh2CanonHistoryMutation(req: {
  worldState: V13WorldStateMode;
  targetEntityId: string;
  mutatesCanonHistory?: boolean;
  duplicatesTrueSelfOrUniqueAsset?: boolean;
}) {
  return guardV13TemporalInteraction(req);
}

export function exploreCh2Node(
  state: Volume13State,
  req: {
    nodeId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const node = CH2_NODE_MAP[req.nodeId];
  if (!node) {
    return { ok: false, errorCode: 'ERR_CH2_UNKNOWN_NODE', errorDetail: `未知第二篇探索节点：${req.nodeId}`, state };
  }
  const gate = checkV13MapContentGate(node.mapId);
  if (!gate.allowed) {
    return { ok: false, errorCode: gate.errorCode ?? 'ERR_CONTENT_PENDING', errorDetail: gate.reason, state };
  }
  if (V13_REALM_STAGES.indexOf(state.realmStage) < V13_REALM_STAGES.indexOf('T01')) {
    return { ok: false, errorCode: 'ERR_CH2_STAGE_NOT_MET', errorDetail: '探索第二篇节点须先突破 T01', state };
  }
  const ch2 = getCh2ContentState(state);
  if (!ch2.unlockedMapIds.includes(node.mapId)) {
    return { ok: false, errorCode: 'ERR_CH2_MAP_NOT_UNLOCKED', errorDetail: `地图 ${node.mapId} 尚未解锁`, state };
  }
  if (node.prerequisiteNodeId && !ch2.completedNodeIds.includes(node.prerequisiteNodeId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH2_NODE_PREREQ_NOT_MET',
      errorDetail: `探索 ${node.nodeId} 需先完成前置节点 ${node.prerequisiteNodeId}`,
      state,
    };
  }
  if (state.worldExploration.currentWorldState !== node.requiredWorldState) {
    return {
      ok: false,
      errorCode: 'ERR_CH2_WORLD_STATE_MISMATCH',
      errorDetail: `节点 ${node.nodeId}（${node.name}）要求世界状态为 ${node.requiredWorldState}，当前为 ${state.worldExploration.currentWorldState}`,
      state,
    };
  }
  if (ch2.completedNodeIds.includes(node.nodeId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH2_NODE_ALREADY_EXPLORED',
      errorDetail: `节点 ${node.nodeId} 已完成首次探索（不可重复领取首通奖励）`,
      state,
    };
  }

  const seal = mintV13DomainAuthSeal('ch2Engine', `CH2_EXPLORE:${node.nodeId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH2_EXPLORE_NODE:${node.nodeId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: node.firstClearDaoOrigin,
        primal_source: node.firstClearPrimalSource,
        time_crystal: node.firstClearTimeCrystal,
      },
      permanentClaim: {
        category: 'uniqueExplore',
        claimId: node.nodeId,
      },
      applyStateMutation: (draft) => {
        const c = ensureCh2Draft(draft);
        c.activeMapId = node.mapId;
        draft.worldExploration.currentMapId = node.mapId;
        if (!c.completedNodeIds.includes(node.nodeId)) {
          c.completedNodeIds.push(node.nodeId);
        }
        if (!draft.worldExploration.exploredNodeIds.includes(node.nodeId)) {
          draft.worldExploration.exploredNodeIds.push(node.nodeId);
        }
        if (node.isHiddenNode) {
          if (!draft.worldExploration.discoveredHiddenNodeIds) {
            draft.worldExploration.discoveredHiddenNodeIds = [];
          }
          if (!draft.worldExploration.discoveredHiddenNodeIds.includes(node.nodeId)) {
            draft.worldExploration.discoveredHiddenNodeIds.push(node.nodeId);
          }
        }
        if (node.anchorStepKey && !c.anchorResearchStepsCompleted.includes(node.anchorStepKey)) {
          c.anchorResearchStepsCompleted.push(node.anchorStepKey);
        }
        if (node.echoClueKey && !c.echoCluesCollected.includes(node.echoClueKey)) {
          c.echoCluesCollected.push(node.echoClueKey);
        }
        if (node.echoClass && !c.echoClassesIdentified.includes(node.echoClass)) {
          c.echoClassesIdentified.push(node.echoClass);
        }
        if (node.mapId === 'XIII-07' && node.calibrationStateKey && !c.xiii07StatesCalibrated.includes(node.calibrationStateKey)) {
          c.xiii07StatesCalibrated.push(node.calibrationStateKey);
        }
        if (node.futureTrialStepKey && !c.futureTrialStepsCompleted.includes(node.futureTrialStepKey)) {
          c.futureTrialStepsCompleted.push(node.futureTrialStepKey);
        }
        if (node.nodeId === 'CH2_N48' || node.nodeId === 'CH2_N52') {
          c.auth03Qualified = true;
        }
        // Track DF_S02 4-map sub-items
        const subKey =
          node.nodeId === 'CH2_N12' ? 'DF_S02_SUB_XIII05' :
          node.nodeId === 'CH2_N26' ? 'DF_S02_SUB_XIII06' :
          node.nodeId === 'CH2_N40' ? 'DF_S02_SUB_XIII07' :
          node.nodeId === 'CH2_N56' ? 'DF_S02_SUB_XIII08' : null;
        if (subKey && !c.dfS02SubItemsCompleted.includes(subKey)) {
          c.dfS02SubItemsCompleted.push(subKey);
        }
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(node.firstClearDaoExp)).toString();
        appendLog(c, `探索节点「${node.name}」(${node.nodeId})完成：+${node.firstClearDaoOrigin}道源/+${node.firstClearPrimalSource}原初本源/+${node.firstClearTimeCrystal}岁月结晶。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `完成探索 ${node.name}` };
}

/**
 * WP-02 / WP-09: Complete XIII-05 Time Anchor 3-step research -> Grant Q2 -> Upgrade ANCHOR-01 to L1 via real domain service.
 */
export function completeCh2TimeAnchorAndGrantQ2(
  state: Volume13State,
  req: {
    txPrefix: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    hostState?: GameState;
  }
): Ch2ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ch2 = getCh2ContentState(state);
  if (ch2.anchorResearchStepsCompleted.length < 3) {
    return {
      ok: false,
      errorCode: 'ERR_CH2_ANCHOR_RESEARCH_INCOMPLETE',
      errorDetail: `岁月锚点三阶段研究未完成（当前 ${ch2.anchorResearchStepsCompleted.length}/3）`,
      state,
    };
  }
  if (!state.permanentClaims.bossFirstClear.includes('RB04')) {
    return {
      ok: false,
      errorCode: 'ERR_CH2_RB04_REQUIRED_FOR_Q2',
      errorDetail: '铸就岁月锚点并取得 Q2 权限须先击败 RB04「岁月长河守灵」',
      state,
    };
  }

  let cur = state;
  // 1. Record formal completion EVT_V13_Q2_XIII05_TIME_ANCHOR & grant Q2 if not yet Q2
  if (V13_PERMISSION_LEVELS.indexOf(cur.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q2')) {
    const completionId = `COMP_Q2_${req.txPrefix}`;
    const compSeal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
    const compRes = recordV13EventCompletion(cur, {
      eventId: 'EVT_V13_Q2_XIII05_TIME_ANCHOR',
      completionId,
      txId: `${req.txPrefix}_COMP_Q2`,
      timestamp: req.timestamp,
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: 'ANCHOR_XIII05_TIME',
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      persistenceAdapter: req.persistenceAdapter,
      issuerSeal: compSeal,
    });
    if (!compRes.ok) {
      return { ok: false, errorCode: compRes.errorCode, errorDetail: compRes.errorDetail, state: cur };
    }
    cur = compRes.state;

    const permRes = grantV13Permission(cur, {
      targetPermission: 'Q2',
      sourceEventId: 'EVT_V13_Q2_XIII05_TIME_ANCHOR',
      completionVoucher: 'VOUCHER:Q2:XIII05_TIME_ANCHOR',
      completionId,
      txId: `${req.txPrefix}_GRANT_Q2`,
      timestamp: req.timestamp + 1,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!permRes.ok) {
      return { ok: false, errorCode: permRes.errorCode, errorDetail: permRes.errorDetail, state: cur };
    }
    cur = permRes.state;
  }

  // 2. Issue one-time anchor calibration subsidy (exact ANCHOR-01 L1 cost) & execute real upgradeV13Anchor
  if ((cur.worldExploration.anchorLevels?.['ANCHOR-01'] ?? 0) < 1) {
    const subSeal = mintV13DomainAuthSeal('ch2Engine', 'CH2_ANCHOR_L1_SUBSIDY');
    const subTx = executeV13Transaction(
      cur,
      {
        txId: `${req.txPrefix}_ANCHOR_SUBSIDY`,
        actionType: 'V13_CH2_ANCHOR_L1_CALIBRATION_SUBSIDY',
        timestamp: req.timestamp + 2,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        rewards: CH2_ANCHOR_L1_CALIBRATION_SUBSIDY,
        permanentClaim: {
          category: 'questOneTime',
          claimId: 'CH2_ANCHOR_01_L1_SUBSIDY',
        },
      },
      req.persistenceAdapter,
      subSeal
    );
    if (!subTx.ok) {
      return { ok: false, errorCode: subTx.errorCode, errorDetail: subTx.errorDetail, state: cur };
    }
    cur = subTx.state;

    const anchorRes = upgradeV13Anchor(cur, {
      anchorId: 'ANCHOR-01',
      txId: `${req.txPrefix}_ANCHOR_L1`,
      timestamp: req.timestamp + 3,
      persistenceAdapter: req.persistenceAdapter,
      hostState: (req as { hostState?: GameState }).hostState,
    });
    if (!anchorRes.ok) {
      return { ok: false, errorCode: anchorRes.errorCode, errorDetail: anchorRes.errorDetail, state: cur };
    }
    cur = anchorRes.state;
  }

  // D41: XIII-05 anchor completion legally grants AUTH-03 (逆岁) A1 qualification (zero free level)
  const qAuth03A1 = grantV13AuthorityQualificationTier(cur, {
    authorityId: 'AUTH-03',
    tier: 1,
    sourceEventId: 'EVT_V13_Q2_XIII05_TIME_ANCHOR',
    txId: `${req.txPrefix}_AUTH03_A1_QUAL`,
    timestamp: req.timestamp + 4,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (qAuth03A1.ok) {
    cur = qAuth03A1.state;
  }

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: cur,
    summary: '岁月锚点(ANCHOR-01)达到 L1 并正式取得 Q2 权限与逆岁 A1 资格',
  };
}

/**
 * WP-05 / WP-09: Advance Proof P03 (S0->S1 or S1->S2) via real completionAuthority + proofAndFruitService.
 */
export function advanceCh2ProofP03(
  state: Volume13State,
  req: {
    targetState: 'S1' | 'S2';
    txPrefix: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ch2 = getCh2ContentState(state);
  if (req.targetState === 'S1') {
    if (!ch2.completedNodeIds.includes('CH2_N45')) {
      return {
        ok: false,
        errorCode: 'ERR_CH2_P03_S1_PREREQ_NOT_MET',
        errorDetail: '凝聚岁月证明 P03(S1) 需先在 XIII-08 完成未来观测与残响稳态节点(CH2_N45)',
        state,
      };
    }
  } else {
    if (!ch2.completedNodeIds.includes('CH2_N52')) {
      return {
        ok: false,
        errorCode: 'ERR_CH2_P03_S2_TRIAL_REQUIRED',
        errorDetail: '凝实岁月证明 P03(S2) 需先完成在线岁月试炼(CH2_N52)',
        state,
      };
    }
    if (!state.permanentClaims.bossFirstClear.includes('CB02')) {
      return {
        ok: false,
        errorCode: 'ERR_CH2_P03_S2_CB02_REQUIRED',
        errorDetail: '凝实岁月证明 P03(S2) 需先击败章节首领 CB02「岁月守望者」',
        state,
      };
    }
  }

  const eventId = req.targetState === 'S1' ? 'EVT_PROOF_P03_S1' : 'EVT_PROOF_P03_S2';
  const voucher = req.targetState === 'S1' ? 'VOUCHER:PROOF:P03:S1:XIII-08' : 'VOUCHER:PROOF:P03:S2:XIII-08';
  const completionId = `COMP_${eventId}_${req.txPrefix}`;

  const compSeal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
  const compRes = recordV13EventCompletion(state, {
    eventId,
    completionId,
    txId: `${req.txPrefix}_COMP`,
    timestamp: req.timestamp,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-08',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    persistenceAdapter: req.persistenceAdapter,
    issuerSeal: compSeal,
  });
  if (!compRes.ok) {
    return { ok: false, errorCode: compRes.errorCode, errorDetail: compRes.errorDetail, state };
  }

  const proofRes = advanceV13ProofState(compRes.state, {
    proofId: 'P03',
    targetState: req.targetState,
    sourceEventId: eventId,
    completionVoucher: voucher,
    completionId,
    txId: `${req.txPrefix}_ADVANCE`,
    timestamp: req.timestamp + 1,
    persistenceAdapter: req.persistenceAdapter,
  });
  return {
    ok: proofRes.ok,
    errorCode: proofRes.errorCode,
    errorDetail: proofRes.errorDetail,
    state: proofRes.state,
    summary: `岁月证明 P03 推进至 ${req.targetState}`,
  };
}

/**
 * WP-05 / WP-09: Complete XIII-08 online Time Trial -> Grant Q3 via real permissionService.
 */
export function completeCh2TimeTrialAndGrantQ3(
  state: Volume13State,
  req: {
    txPrefix: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ch2 = getCh2ContentState(state);
  if (!ch2.completedNodeIds.includes('CH2_N52')) {
    return { ok: false, errorCode: 'ERR_CH2_TIME_TRIAL_NOT_COMPLETED', errorDetail: '需先完成 XIII-08 在线岁月试炼(CH2_N52)', state };
  }
  if (!state.permanentClaims.bossFirstClear.includes('CB02')) {
    return { ok: false, errorCode: 'ERR_CH2_CB02_NOT_DEFEATED', errorDetail: '取得 Q3 权限需先击败章节首领 CB02「岁月守望者」', state };
  }
  if (state.authoritiesAndProofs.proofStates.P03 !== 'S2' && state.authoritiesAndProofs.proofStates.P03 !== 'S3') {
    return { ok: false, errorCode: 'ERR_CH2_P03_S2_REQUIRED', errorDetail: '取得 Q3 权限需先将岁月证明 P03 推进至 S2', state };
  }

  const completionId = `COMP_Q3_${req.txPrefix}`;
  const compSeal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
  const compRes = recordV13EventCompletion(state, {
    eventId: 'EVT_V13_Q3_XIII08_TIME_TRIAL',
    completionId,
    txId: `${req.txPrefix}_COMP_Q3`,
    timestamp: req.timestamp,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'TRIAL_XIII08_TIME',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    persistenceAdapter: req.persistenceAdapter,
    issuerSeal: compSeal,
  });
  if (!compRes.ok) {
    return { ok: false, errorCode: compRes.errorCode, errorDetail: compRes.errorDetail, state };
  }

  const permRes = grantV13Permission(compRes.state, {
    targetPermission: 'Q3',
    sourceEventId: 'EVT_V13_Q3_XIII08_TIME_TRIAL',
    completionVoucher: 'VOUCHER:Q3:XIII08_TIME_TRIAL',
    completionId,
    txId: `${req.txPrefix}_GRANT_Q3`,
    timestamp: req.timestamp + 1,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!permRes.ok) {
    return {
      ok: false,
      errorCode: permRes.errorCode,
      errorDetail: permRes.errorDetail,
      state: permRes.state,
    };
  }
  const seal = mintV13DomainAuthSeal('ch2Engine', 'CH2_TRIAL_VOUCHER:TRIAL:XIII-08_TIME');
  const trialTx = executeV13Transaction(
    permRes.state,
    {
      txId: `${req.txPrefix}_TRIAL_VOUCHER`,
      actionType: 'V13_CH2_RECORD_XIII08_TIME_TRIAL_VOUCHER',
      timestamp: req.timestamp + 2,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      permanentClaim: { category: 'questOneTime', claimId: 'TRIAL:XIII-08_TIME' },
      applyStateMutation: (draft) => {
        const c = ensureCh2Draft(draft);
        c.auth01A1Qualified = true;
        c.auth03Qualified = true;
      },
    },
    req.persistenceAdapter,
    seal
  );
  if (!trialTx.ok) {
    return {
      ok: false,
      errorCode: trialTx.errorCode,
      errorDetail: trialTx.errorDetail,
      state: trialTx.state,
    };
  }

  // D41: XIII-08 trial legally grants AUTH-01 (斩道) A1 qualification + AUTH-03 (逆岁) A2 qualification (zero free levels)
  let nextState = trialTx.state;
  const qAuth01 = grantV13AuthorityQualificationTier(nextState, {
    authorityId: 'AUTH-01',
    tier: 1,
    sourceEventId: 'EVT_V13_Q3_XIII08_TIME_TRIAL',
    txId: `${req.txPrefix}_AUTH01_A1_QUAL`,
    timestamp: req.timestamp + 3,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (qAuth01.ok) nextState = qAuth01.state;

  const qAuth03A2 = grantV13AuthorityQualificationTier(nextState, {
    authorityId: 'AUTH-03',
    tier: 2,
    sourceEventId: 'EVT_V13_Q3_XIII08_TIME_TRIAL',
    txId: `${req.txPrefix}_AUTH03_A2_QUAL`,
    timestamp: req.timestamp + 4,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (qAuth03A2.ok) nextState = qAuth03A2.state;

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: nextState,
    summary: '完成 XIII-08 岁月试炼并正式取得 Q3 权限、斩道 A1 资格与逆岁 A2 资格',
  };
}

/**
 * WP-09: Claim DF_S02 (+26 DaoFruit -> 52 cumulative) via real proofAndFruitService.
 */
export function claimCh2DaoFruitDfS02(
  state: Volume13State,
  req: {
    txPrefix: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ch2 = getCh2ContentState(state);
  const missing = CH2_DF_S02_SUB_KEYS.filter((k) => !ch2.dfS02SubItemsCompleted.includes(k));
  if (missing.length > 0) {
    return {
      ok: false,
      errorCode: 'ERR_CH2_DF_S02_SUBITEMS_INCOMPLETE',
      errorDetail: `DF_S02 四图道果印记尚未集齐，缺少：${missing.join(', ')}`,
      state,
    };
  }
  if (!state.permanentClaims.bossFirstClear.includes('CB02')) {
    return { ok: false, errorCode: 'ERR_CH2_CB02_NOT_DEFEATED', errorDetail: '领取 DF_S02 须先击败 CB02「岁月守望者」', state };
  }

  const completionId = `COMP_DF_S02_${req.txPrefix}`;
  const compSeal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
  const compRes = recordV13EventCompletion(state, {
    eventId: 'DF_S02',
    completionId,
    txId: `${req.txPrefix}_COMP`,
    timestamp: req.timestamp,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-05~08',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    persistenceAdapter: req.persistenceAdapter,
    issuerSeal: compSeal,
  });
  if (!compRes.ok) {
    return { ok: false, errorCode: compRes.errorCode, errorDetail: compRes.errorDetail, state };
  }

  const dfRes = grantV13DaoFruit(compRes.state, {
    sourceId: 'DF_S02',
    amount: 26,
    completionVoucher: 'VOUCHER:DF_S02:XIII-05~08',
    completionId,
    txId: `${req.txPrefix}_CLAIM`,
    timestamp: req.timestamp + 1,
    persistenceAdapter: req.persistenceAdapter,
  });
  return {
    ok: dfRes.ok,
    errorCode: dfRes.errorCode,
    errorDetail: dfRes.errorDetail,
    state: dfRes.state,
    summary: '正式领取 DF_S02（+26 道果）',
  };
}

/**
 * WP-09: Formal T02 breakthrough via real realmService (frozen cost: 180/16/30 + 4000 copper).
 */
export function attemptCh2BreakthroughT02(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    hostCopperBalance?: number;
    hostState?: GameState;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult & { readonly copperDeducted?: number; readonly remainingHostCopper?: number } {
  const hostState: GameState = req.hostState
    ? { ...req.hostState, volume13: state }
    : ({
        copper: req.hostCopperBalance ?? 0,
        saveVersion: 13,
        realmIndex: 0,
        volume13: state,
      } as unknown as GameState);
  const bt = executeV13Breakthrough(hostState, {
    targetStage: 'T02',
    txId: req.txId,
    timestamp: req.timestamp,
  });
  return {
    ok: bt.ok,
    errorCode: bt.errorCode,
    errorDetail: bt.errorDetail,
    state: bt.volume13State ?? state,
    copperDeducted: bt.copperDeducted,
    remainingHostCopper: bt.ok ? hostState.copper : (req.hostState?.copper ?? req.hostCopperBalance),
    summary: bt.ok ? '成功突破至 T02「超脱入门·前期」' : undefined,
  };
}

/**
 * D41: Legacy Chapter 2 save compatibility reconciliation.
 * Backfills missing AUTH-01 A1 (XIII-08) and AUTH-03 A1/A2 qualifications for saves that already
 * legally obtained Q2/Q3 before CONTENT-03, WITHOUT modifying authorityLevels or duplicating any rewards.
 */
export function reconcileCh2LegacyAuthorityQualifications(
  state: Volume13State,
  req: {
    txPrefix: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  let cur = state;
  const permIdx = V13_PERMISSION_LEVELS.indexOf(cur.authorityTier);
  const hasQ2 = permIdx >= V13_PERMISSION_LEVELS.indexOf('Q2');
  const hasQ3 = permIdx >= V13_PERMISSION_LEVELS.indexOf('Q3');
  const clearedXiii08 =
    cur.worldExploration.clearedOfficialMaps.includes('XIII-08') ||
    cur.permanentClaims.questOneTime.includes('TRIAL:XIII-08_TIME');

  if (hasQ2 && (cur.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-03'] ?? 0) < 1) {
    const r = grantV13AuthorityQualificationTier(cur, {
      authorityId: 'AUTH-03',
      tier: 1,
      sourceEventId: 'D41_LEGACY_CH2_RECONCILE_AUTH03_A1',
      txId: `${req.txPrefix}_LEG_A03_A1`,
      timestamp: req.timestamp,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (r.ok) cur = r.state;
  }
  if (hasQ3 && clearedXiii08) {
    if ((cur.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-03'] ?? 0) < 2) {
      const r = grantV13AuthorityQualificationTier(cur, {
        authorityId: 'AUTH-03',
        tier: 2,
        sourceEventId: 'D41_LEGACY_CH2_RECONCILE_AUTH03_A2',
        txId: `${req.txPrefix}_LEG_A03_A2`,
        timestamp: req.timestamp + 1,
        persistenceAdapter: req.persistenceAdapter,
      });
      if (r.ok) cur = r.state;
    }
    if ((cur.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-01'] ?? 0) < 1) {
      const r = grantV13AuthorityQualificationTier(cur, {
        authorityId: 'AUTH-01',
        tier: 1,
        sourceEventId: 'D41_LEGACY_CH2_RECONCILE_AUTH01_A1',
        txId: `${req.txPrefix}_LEG_A01_A1`,
        timestamp: req.timestamp + 2,
        persistenceAdapter: req.persistenceAdapter,
      });
      if (r.ok) cur = r.state;
    }
  }
  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: cur,
    summary: '已完成 D41 第二篇旧存档权能资格兼容对账（不免费赠送等级、不重复发放奖励）',
  };
}

/**
 * WP-09 + D41: Distinguish AUTH-01 (A1) & AUTH-03 (A1/A2) qualification from real paid unlock / upgrade,
 * and block unopened future authorities.
 */
export function unlockCh2Authority(
  state: Volume13State,
  req: {
    authorityId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult {
  if (req.authorityId !== 'AUTH-03' && req.authorityId !== 'AUTH-01') {
    return {
      ok: false,
      errorCode: 'ERR_CH2_AUTHORITY_NOT_OPEN_IN_CONTENT_02',
      errorDetail: `第二篇仅开放 AUTH-03「逆岁」与 AUTH-01「斩道」(A1)权能资格，${req.authorityId} 属于未开放后续章节`,
      state,
    };
  }
  const ch2 = getCh2ContentState(state);
  const qualTier = state.authoritiesAndProofs.qualifiedAuthorityTiers?.[req.authorityId] ?? 0;
  if (req.authorityId === 'AUTH-03' && !ch2.auth03Qualified && qualTier < 1) {
    return {
      ok: false,
      errorCode: 'ERR_CH2_AUTH03_QUALIFICATION_NOT_MET',
      errorDetail: '解锁 AUTH-03「逆岁」前须先在 XIII-05/08 获得逆岁权能研究资格',
      state,
    };
  }
  if (req.authorityId === 'AUTH-01' && !ch2.auth01A1Qualified && qualTier < 1) {
    return {
      ok: false,
      errorCode: 'ERR_CH2_AUTH01_QUALIFICATION_NOT_MET',
      errorDetail: '解锁 AUTH-01「斩道」前须先在 XIII-08 获得斩道 A1 研究资格',
      state,
    };
  }
  const res = unlockV13Authority(state, req);
  return {
    ok: res.ok,
    errorCode: res.errorCode,
    errorDetail: res.errorDetail,
    state: res.state,
    summary: res.ok ? `正式解锁权能 ${req.authorityId}` : undefined,
  };
}

export function upgradeCh2Authority(
  state: Volume13State,
  req: {
    authorityId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    hostState?: GameState;
  }
): Ch2ActionResult {
  if (req.authorityId !== 'AUTH-03' && req.authorityId !== 'AUTH-01') {
    return {
      ok: false,
      errorCode: 'ERR_CH2_AUTHORITY_NOT_OPEN_IN_CONTENT_02',
      errorDetail: `第二篇仅开放 AUTH-03「逆岁」与 AUTH-01「斩道」(A1)权能研究，${req.authorityId} 属于未开放后续章节`,
      state,
    };
  }
  const res = upgradeV13AuthorityLevel(state, req);
  return {
    ok: res.ok,
    errorCode: res.errorCode,
    errorDetail: res.errorDetail,
    state: res.state,
    summary: res.ok ? `成功研究升级权能 ${req.authorityId}` : undefined,
  };
}

export function completeCh2MainQuest(
  state: Volume13State,
  req: {
    questId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const quest = CH2_MAIN_QUEST_MAP[req.questId];
  if (!quest) {
    return { ok: false, errorCode: 'ERR_CH2_UNKNOWN_QUEST', errorDetail: `未知第二篇主线任务：${req.questId}`, state };
  }
  const ch2 = getCh2ContentState(state);
  if (ch2.completedMainQuestIds.includes(quest.questId)) {
    return { ok: false, errorCode: 'ERR_CH2_QUEST_ALREADY_COMPLETED', errorDetail: `主线任务 ${quest.questId} 已完成`, state };
  }
  if (quest.prerequisiteQuestId && !ch2.completedMainQuestIds.includes(quest.prerequisiteQuestId)) {
    return { ok: false, errorCode: 'ERR_CH2_QUEST_PREREQ_NOT_MET', errorDetail: `需先完成前置主线 ${quest.prerequisiteQuestId}`, state };
  }
  const missingNodes = quest.requiredNodeIds.filter((id) => !ch2.completedNodeIds.includes(id));
  if (missingNodes.length > 0) {
    return { ok: false, errorCode: 'ERR_CH2_QUEST_NODES_INCOMPLETE', errorDetail: `缺少探索节点：${missingNodes.join(', ')}`, state };
  }
  if (quest.requiredBossId && !state.permanentClaims.bossFirstClear.includes(quest.requiredBossId)) {
    return { ok: false, errorCode: 'ERR_CH2_QUEST_BOSS_NOT_DEFEATED', errorDetail: `需先击败首领 ${quest.requiredBossId}`, state };
  }
  if (quest.requiredPermission && V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf(quest.requiredPermission)) {
    return { ok: false, errorCode: 'ERR_CH2_QUEST_PERMISSION_NOT_MET', errorDetail: `需先取得权限 ${quest.requiredPermission}`, state };
  }
  if (quest.requiredProofState && state.authoritiesAndProofs.proofStates.P03 !== 'S2' && state.authoritiesAndProofs.proofStates.P03 !== 'S3') {
    return { ok: false, errorCode: 'ERR_CH2_QUEST_PROOF_NOT_MET', errorDetail: '需先将岁月证明 P03 推进至 S2', state };
  }

  const isClosure = quest.questId === 'CH2_MQ_08';
  const rDao = quest.rewardDaoOrigin + (isClosure ? CH2_CLOSURE_R2_ALIGNMENT_GRANT.dao_origin : 0);
  const rPrimal = quest.rewardPrimalSource + (isClosure ? CH2_CLOSURE_R2_ALIGNMENT_GRANT.primal_source : 0);
  const rTime = quest.rewardTimeCrystal + (isClosure ? CH2_CLOSURE_R2_ALIGNMENT_GRANT.time_crystal : 0);

  const seal = mintV13DomainAuthSeal('ch2Engine', `CH2_MQ:${quest.questId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH2_MAIN_QUEST:${quest.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: { dao_origin: rDao, primal_source: rPrimal, time_crystal: rTime },
      permanentClaim: { category: 'questOneTime', claimId: `MQ:${quest.questId}` },
      applyStateMutation: (draft) => {
        const c = ensureCh2Draft(draft);
        c.completedMainQuestIds.push(quest.questId);
        if (isClosure) {
          c.chapterClosed = true;
        }
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(quest.rewardDaoExp)).toString();
        appendLog(c, `完成主线「${quest.title}」(+${rDao}道源/+${rPrimal}原初本源/+${rTime}岁月结晶)。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `完成主线：${quest.title}` };
}

export function completeCh2SideQuest(
  state: Volume13State,
  req: {
    questId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const quest = CH2_SIDE_QUEST_MAP[req.questId];
  if (!quest) {
    return { ok: false, errorCode: 'ERR_CH2_UNKNOWN_SIDE_QUEST', errorDetail: `未知支线：${req.questId}`, state };
  }
  const ch2 = getCh2ContentState(state);
  if (ch2.completedSideQuestIds.includes(quest.questId)) {
    return { ok: false, errorCode: 'ERR_CH2_SIDE_QUEST_ALREADY_COMPLETED', errorDetail: `支线 ${quest.questId} 已完成`, state };
  }
  if (!ch2.completedNodeIds.includes(quest.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH2_SIDE_QUEST_NODE_REQUIRED', errorDetail: `需先探索节点 ${quest.requiredNodeId}`, state };
  }

  const seal = mintV13DomainAuthSeal('ch2Engine', `CH2_SQ:${quest.questId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH2_SIDE_QUEST:${quest.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: quest.rewardDaoOrigin,
        primal_source: quest.rewardPrimalSource,
        time_crystal: quest.rewardTimeCrystal,
      },
      permanentClaim: { category: 'questOneTime', claimId: `SQ:${quest.questId}` },
      applyStateMutation: (draft) => {
        const c = ensureCh2Draft(draft);
        c.completedSideQuestIds.push(quest.questId);
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(quest.rewardDaoExp)).toString();
        appendLog(c, `完成支线「${quest.title}」。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `完成支线：${quest.title}` };
}

export function triggerCh2HiddenEvent(
  state: Volume13State,
  req: {
    eventId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ev = CH2_HIDDEN_EVENT_MAP[req.eventId];
  if (!ev) {
    return { ok: false, errorCode: 'ERR_CH2_UNKNOWN_HIDDEN_EVENT', errorDetail: `未知隐藏事件：${req.eventId}`, state };
  }
  const ch2 = getCh2ContentState(state);
  if (ch2.triggeredHiddenEventIds.includes(ev.eventId)) {
    return { ok: false, errorCode: 'ERR_CH2_HIDDEN_EVENT_ALREADY_TRIGGERED', errorDetail: `隐藏事件 ${ev.eventId} 已触发`, state };
  }
  if (!ch2.completedNodeIds.includes(ev.nodeId)) {
    return { ok: false, errorCode: 'ERR_CH2_HIDDEN_NODE_REQUIRED', errorDetail: `需先发现隐藏节点 ${ev.nodeId}`, state };
  }

  const seal = mintV13DomainAuthSeal('ch2Engine', `CH2_HE:${ev.eventId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH2_HIDDEN_EVENT:${ev.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: ev.rewardDaoOrigin,
        primal_source: ev.rewardPrimalSource,
        time_crystal: ev.rewardTimeCrystal,
      },
      permanentClaim: { category: 'questOneTime', claimId: `HE:${ev.eventId}` },
      applyStateMutation: (draft) => {
        const c = ensureCh2Draft(draft);
        c.triggeredHiddenEventIds.push(ev.eventId);
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(ev.rewardDaoExp)).toString();
        appendLog(c, `触发隐藏事件「${ev.title}」。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `触发隐藏事件：${ev.title}` };
}

export function runCh2RepeatableEvent(
  state: Volume13State,
  req: {
    eventId: string;
    cycleKey: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ev = CH2_REPEATABLE_EVENT_MAP[req.eventId];
  if (!ev) {
    return { ok: false, errorCode: 'ERR_CH2_UNKNOWN_REPEATABLE_EVENT', errorDetail: `未知重复事件：${req.eventId}`, state };
  }
  const ch2 = getCh2ContentState(state);
  if (!ch2.completedNodeIds.includes(ev.nodeId)) {
    return { ok: false, errorCode: 'ERR_CH2_REPEATABLE_NODE_REQUIRED', errorDetail: `需先探索节点 ${ev.nodeId}`, state };
  }

  const seal = mintV13DomainAuthSeal('ch2Engine', `CH2_RE:${ev.eventId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH2_REPEATABLE:${ev.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: ev.rewardDaoOrigin,
        primal_source: ev.rewardPrimalSource,
        time_crystal: ev.rewardTimeCrystal,
      },
      repeatableEvent: {
        eventType: `CH2_RE:${ev.eventId}`,
        cycleKey: req.cycleKey,
        repeatable: true,
        mode: 'unique_cycle',
      },
      applyStateMutation: (draft) => {
        const c = ensureCh2Draft(draft);
        c.repeatableEventCounts[ev.eventId] = (c.repeatableEventCounts[ev.eventId] ?? 0) + 1;
        if (!draft.worldExploration.repeatableNodeCounts) {
          draft.worldExploration.repeatableNodeCounts = {};
        }
        draft.worldExploration.repeatableNodeCounts[ev.nodeId] = (draft.worldExploration.repeatableNodeCounts[ev.nodeId] ?? 0) + 1;
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(ev.rewardDaoExp)).toString();
        appendLog(c, `完成重复事件「${ev.title}」(+${ev.rewardDaoOrigin}道源/+${ev.rewardPrimalSource}原初本源/+${ev.rewardTimeCrystal}岁月结晶)。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `完成重复事件：${ev.title}` };
}

export function purchaseCh2OptionalSink(
  state: Volume13State,
  req: {
    sinkId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const sink = CH2_OPTIONAL_SINKS.find((s) => s.sinkId === req.sinkId);
  if (!sink) {
    return { ok: false, errorCode: 'ERR_CH2_UNKNOWN_SINK', errorDetail: `未知可选消耗项：${req.sinkId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch2Engine', `CH2_SINK:${sink.sinkId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH2_OPTIONAL_SINK:${sink.sinkId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      costs: {
        dao_origin: sink.costDaoOrigin,
        primal_source: sink.costPrimalSource,
        time_crystal: sink.costTimeCrystal,
      },
      applyStateMutation: (draft) => {
        const c = ensureCh2Draft(draft);
        c.optionalSinkPurchases[sink.sinkId] = (c.optionalSinkPurchases[sink.sinkId] ?? 0) + 1;
        appendLog(c, `完成可选消耗「${sink.name}」(-${sink.costDaoOrigin}道源/-${sink.costPrimalSource}原初本源/-${sink.costTimeCrystal}岁月结晶)。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `完成可选消耗：${sink.name}` };
}

export function fightCh2Target(
  state: Volume13State,
  req: {
    targetId: string;
    isBoss: boolean;
    panel: Ch2CombatPlayerPanel;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult & { readonly combat: Ch2CombatSimulationResult } {
  const combat = simulateCh2Combat(req.panel, req.targetId, req.isBoss);
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state, combat };
  }
  const ch2 = getCh2ContentState(state);

  if (req.isBoss) {
    const boss = CH2_BOSS_MAP[req.targetId as V13Ch2BossDef['bossId']];
    if (!boss) {
      return { ok: false, errorCode: 'ERR_CH2_UNKNOWN_BOSS', errorDetail: `未知第二篇首领：${req.targetId}`, state, combat };
    }
    if (!ch2.unlockedMapIds.includes(boss.mapId)) {
      return { ok: false, errorCode: 'ERR_CH2_MAP_NOT_UNLOCKED', errorDetail: `所属地图 ${boss.mapId} 尚未解锁`, state, combat };
    }
    if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf(boss.requiredPermission)) {
      return { ok: false, errorCode: 'ERR_CH2_BOSS_PERMISSION_NOT_MET', errorDetail: `挑战 ${boss.bossId} 需先取得权限 ${boss.requiredPermission}`, state, combat };
    }
    if (boss.bossId === 'CB02' && !ch2.completedNodeIds.includes('CH2_N52')) {
      return { ok: false, errorCode: 'ERR_CH2_CB02_TRIAL_REQUIRED', errorDetail: '挑战 CB02「岁月守望者」须先完成 XIII-08 在线岁月试炼(CH2_N52)', state, combat };
    }
    if (!combat.victory) {
      return { ok: false, errorCode: 'ERR_CH2_COMBAT_DEFEAT', errorDetail: `未能击败 ${boss.name}`, state, combat };
    }

    const isFirstClear = !state.permanentClaims.bossFirstClear.includes(boss.bossId);
    const seal = mintV13DomainAuthSeal('ch2Engine', `CH2_BOSS:${boss.bossId}`);
    const tx = executeV13Transaction(
      state,
      {
        txId: req.txId,
        actionType: `V13_CH2_BOSS_VICTORY:${boss.bossId}`,
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
        rewards: isFirstClear
          ? {
              dao_origin: boss.firstClearDaoOrigin,
              primal_source: boss.firstClearPrimalSource,
              time_crystal: boss.firstClearTimeCrystal,
            }
          : undefined,
        permanentClaim: isFirstClear ? { category: 'bossFirstClear', claimId: boss.bossId } : undefined,
        applyStateMutation: (draft) => {
          const c = ensureCh2Draft(draft);
          c.defeatedBossCounts[boss.bossId] = (c.defeatedBossCounts[boss.bossId] ?? 0) + 1;
          if (isFirstClear && !draft.worldExploration.clearedOfficialMaps.includes(boss.mapId)) {
            draft.worldExploration.clearedOfficialMaps.push(boss.mapId);
          }
          const expGain = isFirstClear ? boss.firstClearDaoExp : '180000';
          draft.daoExp = (BigInt(draft.daoExp) + BigInt(expGain)).toString();
          appendLog(
            c,
            `击败首领「${boss.name}」(${combat.phasesTriggered.join('→')}，用时 ${combat.durationSec}s${isFirstClear ? `，首胜+${boss.firstClearDaoOrigin}道源/+${boss.firstClearPrimalSource}原初本源/+${boss.firstClearTimeCrystal}岁月结晶` : '，复战仅获道境经验'})。`
          );
        },
      },
      req.persistenceAdapter,
      seal
    );
    return {
      ok: tx.ok,
      errorCode: tx.errorCode,
      errorDetail: tx.errorDetail,
      state: tx.state,
      summary: `击败 ${boss.name}`,
      combat,
    };
  }

  const mon = CH2_MONSTER_MAP[req.targetId];
  if (!mon) {
    return { ok: false, errorCode: 'ERR_CH2_UNKNOWN_MONSTER', errorDetail: `未知第二篇怪物：${req.targetId}`, state, combat };
  }
  if (!ch2.unlockedMapIds.includes(mon.mapId)) {
    return { ok: false, errorCode: 'ERR_CH2_MAP_NOT_UNLOCKED', errorDetail: `所属地图 ${mon.mapId} 尚未解锁`, state, combat };
  }
  if (!combat.victory) {
    return { ok: false, errorCode: 'ERR_CH2_COMBAT_DEFEAT', errorDetail: `未能击败 ${mon.name}`, state, combat };
  }

  const seal = mintV13DomainAuthSeal('ch2Engine', `CH2_MONSTER:${mon.monsterId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH2_MONSTER_VICTORY:${mon.monsterId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: mon.rewardDaoOrigin,
        primal_source: mon.rewardPrimalSource,
        time_crystal: mon.rewardTimeCrystal,
      },
      applyStateMutation: (draft) => {
        const c = ensureCh2Draft(draft);
        c.defeatedMonsterCounts[mon.monsterId] = (c.defeatedMonsterCounts[mon.monsterId] ?? 0) + 1;
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(mon.rewardDaoExp)).toString();
        appendLog(c, `击败「${mon.name}」(${mon.tierLabel})，用时 ${combat.durationSec}s。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    summary: `击败 ${mon.name}`,
    combat,
  };
}

/**
 * WP-11: Chapter 2 offline settlement (24h cap) & 5 auto-explore strategies.
 * Strictly forbids auto story choice, auto online trial (CH2_N52), auto breakthrough (T02),
 * auto permanent proof (P03) or permission (Q2/Q3), and clock rollback.
 */
export function settleCh2OfflineAndAutoExplore(
  state: Volume13State,
  req: {
    nowMs: number;
    strategy: V13AutoExploreStrategyId;
    txId: string;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch2ActionResult & {
  readonly cappedMs: number;
  readonly daoExpGained: string;
  readonly daoOriginGained: number;
  readonly timeCrystalGained: number;
  readonly pausedForOnlineEvent: boolean;
} {
  if (!state.unlocked) {
    return {
      ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state,
      cappedMs: 0, daoExpGained: '0', daoOriginGained: 0, timeCrystalGained: 0, pausedForOnlineEvent: false,
    };
  }
  const ch2 = getCh2ContentState(state);
  if (ch2.lastOfflineSettledAt > 0 && req.nowMs < ch2.lastOfflineSettledAt) {
    return {
      ok: false,
      errorCode: 'ERR_CH2_CLOCK_ROLLBACK_REJECTED',
      errorDetail: `检测到时钟回拨（nowMs=${req.nowMs} < lastOfflineSettledAt=${ch2.lastOfflineSettledAt}），拒绝结算`,
      state,
      cappedMs: 0, daoExpGained: '0', daoOriginGained: 0, timeCrystalGained: 0, pausedForOnlineEvent: false,
    };
  }
  const baseTime = ch2.lastOfflineSettledAt > 0 ? ch2.lastOfflineSettledAt : req.nowMs - 3_600_000;
  const elapsedMs = Math.max(0, req.nowMs - baseTime);
  const cappedMs = Math.min(elapsedMs, V13_MAIN_OFFLINE_CAP_MS);
  const cappedHours = Math.floor(cappedMs / 3_600_000);

  if (cappedHours <= 0) {
    return {
      ok: true, errorCode: null, errorDetail: null, state,
      summary: '离线时长不足 1 小时，无新增结算',
      cappedMs, daoExpGained: '0', daoOriginGained: 0, timeCrystalGained: 0, pausedForOnlineEvent: false,
    };
  }

  // Strategy weights (bounded; zero permanent DaoFruit/Proof/Permission)
  const expRatePerHour =
    req.strategy === 'dao_first' ? 1_200_000n :
    req.strategy === 'deep_explore' ? 1_050_000n :
    1_000_000n;
  const daoOriginPerHour =
    req.strategy === 'resource_first' ? 8 :
    req.strategy === 'free_explore' ? 6 : 5;
  const timeCrystalPer6h =
    req.strategy === 'resource_first' ? 2 : 1;

  const daoExpGained = (expRatePerHour * BigInt(cappedHours)).toString();
  const daoOriginGained = daoOriginPerHour * cappedHours;
  const timeCrystalGained = Math.floor(cappedHours / 6) * timeCrystalPer6h;

  // Check if next uncompleted node on activeMap is onlineOnly (e.g. CH2_N52 岁月试炼) -> pause cleanly
  const nextOnlineNode = CH2_EXPLORATION_NODES.find(
    (n) => n.mapId === ch2.activeMapId && n.onlineOnly && !ch2.completedNodeIds.includes(n.nodeId)
  );
  const pausedForOnlineEvent = Boolean(nextOnlineNode);

  const seal = mintV13DomainAuthSeal('ch2Engine', `CH2_OFFLINE:${req.strategy}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH2_OFFLINE_SETTLE:${req.strategy}`,
      timestamp: req.nowMs,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_EXP_SETTLE', 'GRANT_EXPLORATION_PROGRESS'],
      rewards: {
        dao_origin: daoOriginGained,
        time_crystal: timeCrystalGained,
      },
      repeatableEvent: {
        eventType: 'CH2_OFFLINE_SETTLE',
        cycleKey: `${baseTime}_${req.nowMs}`,
        repeatable: true,
        mode: 'time_range',
        windowStartMs: baseTime,
        windowEndMs: req.nowMs,
      },
      applyStateMutation: (draft) => {
        const c = ensureCh2Draft(draft);
        c.lastOfflineSettledAt = req.nowMs;
        c.lastAutoExploreStrategy = req.strategy;
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(daoExpGained)).toString();
        draft.worldExploration.automationStatus = pausedForOnlineEvent ? 'WAITING_ONLINE_ACTION' : 'IDLE';
        draft.worldExploration.pendingOnlineEventId = nextOnlineNode ? nextOnlineNode.nodeId : null;
        appendLog(
          c,
          `离线/自动探索结算(${req.strategy}，封顶 ${cappedHours}h)：+${daoExpGained}道验/+${daoOriginGained}道源/+${timeCrystalGained}岁月结晶${pausedForOnlineEvent ? `（遇在线事件 ${nextOnlineNode?.nodeId} 已安全暂停）` : ''}。`
        );
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    summary: `离线结算 ${cappedHours}h (${req.strategy})`,
    cappedMs,
    daoExpGained,
    daoOriginGained,
    timeCrystalGained,
    pausedForOnlineEvent,
  };
}
