/**
 * Stage XIII-CONTENT-05 (WP-01..WP-13):
 * Authoritative Chapter 5「诸世之外」Runtime Engine.
 *
 * Guarantees:
 * - Inherits real Chapter 4 closed save (T04 / Q7 / 126 DaoFruit) without fabricating or resetting resources.
 * - Strict content open gate: ONLY CONTENT-01..05 (XIII-01..20) are open;
 *   CONTENT-06..08 (XIII-21..32), all 8 independent hidden maps (XIII-H01..H08),
 *   and all 6 reconstructed worlds (RW01..RW06) remain PENDING_CONTENT.
 * - Dual-stage progression:
 *   1) XIII-17 pre-breakthrough zone reachable at T04/Q7 (zero T05 self-lock) -> RB13 -> T05 breakthrough
 *   2) T05 -> XIII-17 boundary trial -> Q8 + ANCHOR-03 L1 (void world state) + AUTH-05 A1
 *   3) XIII-18 (Local Existence Stability 0..100, AUTH-05 A2, RB14)
 *   4) XIII-19 (World reconstruction theory notes ONLY, zero RW01..RW06 activation, RB15)
 *   5) XIII-20 (AUTH-02 A4, AUTH-04 A2, AUTH-05 A4, 5-phase CB05, P04 S1->S2, DF_S06 +28->154, T06 breakthrough)
 *   6) Ch5 closure (strictly blocks T07, Q9, AUTH-06/07, XIII-21..32, XIII-H01..H08, RW01..RW06).
 * - D49 real V12 host panel dataflow + monotonic normalization + BP-05 legal runtime support.
 */

import type { GameState } from '../../../types';
import {
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  type V13AutoExploreStrategyId,
  type V13Ch5ContentState,
  type V13DaoLevel,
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
import { advanceV13ProofState, grantV13DaoFruit } from '../../domain/proofAndFruitService';
import {
  grantV13AuthorityQualificationTier,
  unlockV13Authority,
} from '../../domain/authority/authorityService';
import { upgradeV13Anchor, switchV13WorldState } from '../../domain/worldState/worldStateService';
import { executeV13Breakthrough } from '../../domain/realmService';
type V13HostPersistenceAdapter = Parameters<typeof executeV13Breakthrough>[1]['hostPersistenceAdapter'];
import { V13_MAIN_OFFLINE_CAP_MS, V13_STAGE_CONFIG_MAP } from '../../domain/realmConfig';
import { getV13DaoEffectParameters } from '../../domain/dao/daoRegistry';
import { previewV13DaoBuildEffects } from '../../domain/loadout/buildService';
import { checkV13MapContentGate } from '../../host/v13ContentIntegrationContract';
import {
  extractV13HostCombatDataflow,
  type V13HostCombatDataflowTrace,
} from '../ch4/ch4Engine';
import {
  CH5_DF_S06_SUB_KEYS,
  CH5_EXPLORATION_NODES,
  CH5_MAP_MAP,
  CH5_NODE_MAP,
  type V13Ch5MapId,
} from './ch5ExplorationData';
import {
  CH5_HIDDEN_EVENT_MAP,
  CH5_MAIN_QUEST_MAP,
  CH5_MAIN_QUESTS,
  CH5_REPEATABLE_EVENT_MAP,
  CH5_SIDE_QUEST_MAP,
} from './ch5QuestsAndEventsData';
import {
  CH5_APS_MIN_INTERVAL_SEC,
  CH5_BOSS_MAP,
  CH5_MAX_COMBAT_TICKS,
  CH5_MONSTER_MAP,
  type V13Ch5BossDef,
} from './ch5CombatData';
import { CH5_OPTIONAL_SINKS } from './ch5EconomyLedger';

export const CH5_EXISTENCE_STABILITY_MAX = 100 as const;
export const CH5_EXISTENCE_CRITICAL_THRESHOLD = 20 as const;
export const CH5_EXISTENCE_EVACUATION_RECOVERY = 65 as const;

export type V13ExistenceBandId =
  | 'STABLE'
  | 'MILD_EROSION'
  | 'MODERATE_EROSION'
  | 'SEVERE_EROSION'
  | 'CRITICAL_EVACUATION';

export interface V13ExistenceStabilityEvaluation {
  readonly value: number;
  readonly band: V13ExistenceBandId;
  readonly label: string;
  /** Legacy field name retained for backward compatibility; equals explorationEfficiencyPenaltyPct */
  readonly combatPenaltyPct: number;
  /** D59: XIII-18 existence stability is an exploration-efficiency penalty, NOT cross-map/permanent combat penalty */
  readonly explorationEfficiencyPenaltyPct: number;
  readonly appliesToCombat: false;
  readonly scope: 'XIII-18_LOCAL_EXPLORATION_ONLY';
  readonly hazardExplorationPaused: boolean;
  readonly evacuationAvailable: boolean;
}

export interface Ch5ActionResult {
  readonly ok: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
  readonly state: Volume13State;
  readonly summary?: string;
}

export interface Ch5CombatPlayerPanel {
  readonly stage: 'T04' | 'T05' | 'T06';
  readonly atk: number;
  readonly def: number;
  readonly maxHp: number;
  readonly attackIntervalSec: number;
  readonly critRate: number;
  readonly critMult: number;
  readonly dmgReductionPct: number;
  readonly regenPctPerTick: number;
  readonly primaryDaoId: string | null;
  readonly secondaryDaoIds: readonly string[];
  readonly fusionId: string | null;
  readonly fusionSynergyPct: number;
  readonly daoLevels: Readonly<Record<string, number>>;
  readonly authorityLevels: Readonly<Record<string, number>>;
  readonly anchor03Level: number;
  readonly existenceStability: number;
  readonly existencePenaltyPct: number;
  /** D59: Optional explicit authority selection override for CB05 phase counter verification */
  readonly activeCounterAuthorityOverride?: string | null;
  readonly dataflowTrace?: V13HostCombatDataflowTrace;
}

export interface Ch5CombatPhaseCounterRecord {
  readonly phaseId: string;
  readonly phaseName: string;
  readonly counterAuthorityId: string;
  readonly counterActive: boolean;
  readonly counterStatus: 'CORRECT_COUNTER' | 'LOW_LEVEL_COUNTER' | 'WRONG_AUTHORITY' | 'UNCOUNTERED';
  readonly selectedAuthorityId: string | null;
  readonly authorityLevel: number;
  readonly suppressionMult: number;
  readonly damageDeltaPct: number;
  readonly defOrHealDeltaPct: number;
  readonly counterSuccessCount: number;
  readonly authorityCost: number;
  readonly suppressionDurationSec: number;
  readonly dispelReason: string;
  readonly mitigationApplied: string;
}

export interface Ch5CombatSimulationResult {
  readonly targetId: string;
  readonly targetName: string;
  readonly isBoss: boolean;
  readonly victory: boolean;
  readonly defeatReason: 'NONE' | 'PLAYER_HP_ZERO' | 'EXISTENCE_COLLAPSE' | 'TICK_CAP';
  readonly ticks: number;
  readonly durationSec: number;
  readonly playerRemainingHp: number;
  readonly targetRemainingHp: number;
  readonly endExistenceStability: number;
  readonly effectiveAttackIntervalSec: number;
  readonly overflowDamageBonusPct: number;
  readonly phasesTriggered: readonly string[];
  readonly truncatedPhaseTransitions: number;
  readonly phaseCounterLog: readonly Ch5CombatPhaseCounterRecord[];
  readonly dao02TotalHealed: number;
  readonly dao03LowHpBonusTriggers: number;
  readonly dao03HealSuppressedTotal: number;
  readonly averageDps: number;
  readonly buildSignature: string;
}

export function evaluateCh5ExistenceStability(value: number): V13ExistenceStabilityEvaluation {
  const clamped = Math.max(0, Math.min(CH5_EXISTENCE_STABILITY_MAX, Math.round(value)));
  if (clamped >= 80) {
    return {
      value: clamped,
      band: 'STABLE',
      label: '稳固（80~100）',
      combatPenaltyPct: 0,
      explorationEfficiencyPenaltyPct: 0,
      appliesToCombat: false,
      scope: 'XIII-18_LOCAL_EXPLORATION_ONLY',
      hazardExplorationPaused: false,
      evacuationAvailable: false,
    };
  }
  if (clamped >= 60) {
    return {
      value: clamped,
      band: 'MILD_EROSION',
      label: '轻度侵蚀（60~79）',
      combatPenaltyPct: 5,
      explorationEfficiencyPenaltyPct: 5,
      appliesToCombat: false,
      scope: 'XIII-18_LOCAL_EXPLORATION_ONLY',
      hazardExplorationPaused: false,
      evacuationAvailable: true,
    };
  }
  if (clamped >= 40) {
    return {
      value: clamped,
      band: 'MODERATE_EROSION',
      label: '中度侵蚀（40~59）',
      combatPenaltyPct: 10,
      explorationEfficiencyPenaltyPct: 10,
      appliesToCombat: false,
      scope: 'XIII-18_LOCAL_EXPLORATION_ONLY',
      hazardExplorationPaused: false,
      evacuationAvailable: true,
    };
  }
  if (clamped >= 20) {
    return {
      value: clamped,
      band: 'SEVERE_EROSION',
      label: '重度侵蚀（20~39）',
      combatPenaltyPct: 20,
      explorationEfficiencyPenaltyPct: 20,
      appliesToCombat: false,
      scope: 'XIII-18_LOCAL_EXPLORATION_ONLY',
      hazardExplorationPaused: false,
      evacuationAvailable: true,
    };
  }
  return {
    value: clamped,
    band: 'CRITICAL_EVACUATION',
    label: '临界撤离（0~19）',
    combatPenaltyPct: 20,
    explorationEfficiencyPenaltyPct: 20,
    appliesToCombat: false,
    scope: 'XIII-18_LOCAL_EXPLORATION_ONLY',
    hazardExplorationPaused: true,
    evacuationAvailable: true,
  };
}

export function createDefaultCh5ContentState(): V13Ch5ContentState {
  return {
    entered: false,
    currentMapId: 'XIII-17',
    unlockedMapIds: ['XIII-17'],
    completedNodeIds: [],
    activeMainQuestId: 'CH5_MQ01',
    completedMainQuestIds: [],
    completedSideQuestIds: [],
    triggeredHiddenEventIds: [],
    repeatableEventCounts: {},
    defeatedMonsterCounts: {},
    defeatedBossCounts: {},
    existenceStability: CH5_EXISTENCE_STABILITY_MAX,
    existenceEvacuationCount: 0,
    existenceMinObserved: CH5_EXISTENCE_STABILITY_MAX,
    t05Completed: false,
    t06Completed: false,
    q8Unlocked: false,
    anchor03Unlocked: false,
    p04Completed: false,
    dfS06Claimed: false,
    auth05Unlocked: false,
    auth05A2Qualified: false,
    auth05A4Qualified: false,
    auth02A4Qualified: false,
    auth04A2Qualified: false,
    chapterClosed: false,
    chapterClosedAt: null,
    reconstructionTheoryNotes: [],
    optionalSinkClaims: {},
    lastOfflineSettledAt: null,
    lastAutoExploreStrategy: 'mainline_first',
    recentLogs: [],
  };
}

export function ensureCh5ContentState(state: Volume13State): V13Ch5ContentState {
  return state.ch5Content ?? createDefaultCh5ContentState();
}

function appendLog(logs: readonly string[], entry: string): string[] {
  const next = [...logs, entry];
  return next.length > 40 ? next.slice(next.length - 40) : next;
}

function addBigIntDecimal(base: string, delta: string): string {
  return (BigInt(base || '0') + BigInt(delta || '0')).toString();
}

function hasStageAtLeast(cur: string, req: string): boolean {
  return V13_REALM_STAGES.indexOf(cur as Volume13State['realmStage']) >=
    V13_REALM_STAGES.indexOf(req as Volume13State['realmStage']);
}

function hasPermAtLeast(cur: string, req: string): boolean {
  return V13_PERMISSION_LEVELS.indexOf(cur as Volume13State['authorityTier']) >=
    V13_PERMISSION_LEVELS.indexOf(req as Volume13State['authorityTier']);
}

export function checkCh5EntryGate(state: Volume13State): {
  readonly ok: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
} {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_CH5_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked' };
  }
  if (!hasStageAtLeast(state.realmStage, 'T04')) {
    return { ok: false, errorCode: 'ERR_CH5_STAGE_TOO_LOW', errorDetail: `Chapter 5 requires >= T04, current=${state.realmStage}` };
  }
  if (!hasPermAtLeast(state.authorityTier, 'Q7')) {
    return { ok: false, errorCode: 'ERR_CH5_PERM_TOO_LOW', errorDetail: `Chapter 5 requires >= Q7, current=${state.authorityTier}` };
  }
  if (!state.ch4Content?.chapterClosed) {
    return { ok: false, errorCode: 'ERR_CH5_CH4_NOT_CLOSED', errorDetail: 'Chapter 4 must be formally closed before entering Chapter 5' };
  }
  return { ok: true, errorCode: null, errorDetail: null };
}

export function enterCh5Map(
  state: Volume13State,
  req: {
    mapId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult {
  const entry = checkCh5EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };

  if (!['XIII-17', 'XIII-18', 'XIII-19', 'XIII-20'].includes(req.mapId)) {
    const gate = checkV13MapContentGate(req.mapId);
    return {
      ok: false,
      errorCode: gate.errorCode ?? 'ERR_CH5_MAP_NOT_IN_CHAPTER',
      errorDetail: gate.reason ?? `Map ${req.mapId} is not open in Stage XIII-CONTENT-05`,
      state,
    };
  }

  const mapId = req.mapId as V13Ch5MapId;
  const mapDef = CH5_MAP_MAP[mapId];
  const ch5 = ensureCh5ContentState(state);

  if (!hasStageAtLeast(state.realmStage, mapDef.requiredStage)) {
    return {
      ok: false,
      errorCode: 'ERR_CH5_MAP_STAGE_LOCKED',
      errorDetail: `Map ${mapId} requires ${mapDef.requiredStage}, current=${state.realmStage}`,
      state,
    };
  }
  if (!hasPermAtLeast(state.authorityTier, mapDef.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_CH5_MAP_PERM_LOCKED',
      errorDetail: `Map ${mapId} requires ${mapDef.requiredPermission}, current=${state.authorityTier}`,
      state,
    };
  }
  if (mapId === 'XIII-18' && !ch5.completedNodeIds.includes('CH5_N08')) {
    return { ok: false, errorCode: 'ERR_CH5_XIII18_PREREQ', errorDetail: 'XIII-18 requires completing XIII-17 boundary trial (CH5_N08)', state };
  }
  if (mapId === 'XIII-19' && ((ch5.defeatedBossCounts.RB14 ?? 0) < 1 || !ch5.completedNodeIds.includes('CH5_N26'))) {
    return { ok: false, errorCode: 'ERR_CH5_XIII19_PREREQ', errorDetail: 'XIII-19 requires defeating RB14 in XIII-18', state };
  }
  if (mapId === 'XIII-20' && ((ch5.defeatedBossCounts.RB15 ?? 0) < 1 || !ch5.completedNodeIds.includes('CH5_N40'))) {
    return { ok: false, errorCode: 'ERR_CH5_XIII20_PREREQ', errorDetail: 'XIII-20 requires defeating RB15 in XIII-19', state };
  }

  const seal = mintV13DomainAuthSeal('ch5Engine', `CH5_ENTER_MAP:${mapId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH5_ENTER_MAP:${mapId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.entered = true;
        draft.ch5Content.currentMapId = mapId;
        if (!draft.ch5Content.unlockedMapIds.includes(mapId)) {
          draft.ch5Content.unlockedMapIds.push(mapId);
        }
        draft.worldExploration.currentMapId = mapId;
        draft.ch5Content.recentLogs = appendLog(draft.ch5Content.recentLogs, `进入第五篇地图 ${mapId}「${mapDef.name}」`);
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
    summary: tx.ok ? `已进入 ${mapId}「${mapDef.name}」` : undefined,
  };
}

export function exploreCh5Node(
  state: Volume13State,
  req: {
    nodeId: string;
    isOffline?: boolean;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult & {
  readonly evacuated?: boolean;
  readonly existenceStabilityAfter?: number;
} {
  const entry = checkCh5EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };

  const node = CH5_NODE_MAP[req.nodeId];
  if (!node) {
    return { ok: false, errorCode: 'ERR_CH5_UNKNOWN_NODE', errorDetail: `Unknown Chapter 5 node ${req.nodeId}`, state };
  }
  if (req.isOffline && node.onlineOnly) {
    return { ok: false, errorCode: 'ERR_CH5_NODE_ONLINE_ONLY', errorDetail: `Node ${node.nodeId} is online-only and cannot be explored offline`, state };
  }
  const ch5 = ensureCh5ContentState(state);
  if (ch5.completedNodeIds.includes(node.nodeId)) {
    return { ok: false, errorCode: 'ERR_CH5_NODE_ALREADY_COMPLETED', errorDetail: `Node ${node.nodeId} already completed`, state };
  }
  if (!ch5.unlockedMapIds.includes(node.mapId)) {
    return { ok: false, errorCode: 'ERR_CH5_MAP_NOT_UNLOCKED', errorDetail: `Must enter map ${node.mapId} before exploring ${node.nodeId}`, state };
  }
  if (!hasStageAtLeast(state.realmStage, node.requiredStage)) {
    return { ok: false, errorCode: 'ERR_CH5_NODE_STAGE_LOCKED', errorDetail: `Node ${node.nodeId} requires ${node.requiredStage}`, state };
  }
  if (!hasPermAtLeast(state.authorityTier, node.requiredPermission)) {
    return { ok: false, errorCode: 'ERR_CH5_NODE_PERM_LOCKED', errorDetail: `Node ${node.nodeId} requires ${node.requiredPermission}`, state };
  }
  const missingPre = node.prerequisiteNodeIds.filter((id) => !ch5.completedNodeIds.includes(id));
  if (missingPre.length > 0) {
    return { ok: false, errorCode: 'ERR_CH5_NODE_PREREQ_MISSING', errorDetail: `Missing prerequisites: ${missingPre.join(', ')}`, state };
  }
  if (node.requiredWorldState === 'void' && (state.worldExploration.anchorLevels?.['ANCHOR-03'] ?? 0) < 1) {
    return { ok: false, errorCode: 'ERR_CH5_VOID_STATE_REQUIRES_ANCHOR03', errorDetail: 'Void-state nodes require ANCHOR-03 L1', state };
  }

  // XIII-18 Local Existence Stability guard
  let nextStability = ch5.existenceStability;
  let evacuated = false;
  if (node.mapId === 'XIII-18') {
    if (node.hazardKind === 'hazard') {
      if (ch5.existenceStability < CH5_EXISTENCE_CRITICAL_THRESHOLD) {
        return {
          ok: false,
          errorCode: 'ERR_CH5_EXISTENCE_CRITICAL_PAUSED',
          errorDetail: '局部存在稳定度低于20，已暂停危险区探索；请先在安全节点或存在锚点恢复稳定度',
          state,
        };
      }
      const auth05Lv = state.authoritiesAndProofs.authorityLevels['AUTH-05'] ?? 0;
      const anchor03Lv = state.worldExploration.anchorLevels?.['ANCHOR-03'] ?? 0;
      const reduction = Math.min(0.65, auth05Lv * 0.12 + anchor03Lv * 0.05);
      const actualDrain = Math.max(4, Math.round(Math.abs(node.stabilityDelta) * (1 - reduction)));
      nextStability = Math.max(0, ch5.existenceStability - actualDrain);
      if (nextStability < CH5_EXISTENCE_CRITICAL_THRESHOLD) {
        evacuated = true;
      }
    } else if (node.hazardKind === 'safe') {
      nextStability = Math.min(CH5_EXISTENCE_STABILITY_MAX, ch5.existenceStability + node.stabilityDelta);
    }
    // hazardKind === 'normal': stabilityDelta === 0 (normal investigation never forces drain)
  }

  const finalStability = evacuated ? CH5_EXISTENCE_EVACUATION_RECOVERY : nextStability;
  const seal = mintV13DomainAuthSeal('ch5Engine', `CH5_EXPLORE:${node.nodeId}`, false);
  let curState = state;
  const tx = executeV13Transaction(
    curState,
    {
      txId: req.txId,
      actionType: `CH5_EXPLORE:${node.nodeId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: node.rewards,
      permanentClaim: { category: 'uniqueExplore', claimId: `CH5_NODE:${node.nodeId}` },
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.entered = true;
        draft.ch5Content.currentMapId = node.mapId;
        draft.ch5Content.completedNodeIds.push(node.nodeId);
        if (!draft.worldExploration.exploredNodeIds.includes(node.nodeId)) {
          draft.worldExploration.exploredNodeIds.push(node.nodeId);
        }
        draft.daoExp = addBigIntDecimal(draft.daoExp, node.daoExpReward);
        draft.ch5Content.existenceMinObserved = Math.min(draft.ch5Content.existenceMinObserved, nextStability);
        draft.ch5Content.existenceStability = finalStability;
        if (evacuated) {
          draft.ch5Content.existenceEvacuationCount += 1;
          draft.ch5Content.recentLogs = appendLog(
            draft.ch5Content.recentLogs,
            `存在稳定度跌破临界值（${nextStability}），已触发安全撤离并返回灯塔港恢复至 ${finalStability}`
          );
        }
        if (node.reconstructionTheoryNoteId && !draft.ch5Content.reconstructionTheoryNotes.includes(node.reconstructionTheoryNoteId)) {
          draft.ch5Content.reconstructionTheoryNotes.push(node.reconstructionTheoryNoteId);
        }
        draft.ch5Content.recentLogs = appendLog(
          draft.ch5Content.recentLogs,
          `完成探索节点 ${node.nodeId}「${node.name}」`
        );
      },
    },
    req.persistenceAdapter,
    seal
  );
  if (!tx.ok) {
    return { ok: false, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state };
  }
  curState = tx.state;

  // Grant authority qualification if this node is an authoritative D44 qualification site
  if (node.grantsAuthorityQualification) {
    const { authorityId, tier } = node.grantsAuthorityQualification;
    const qRes = grantV13AuthorityQualificationTier(curState, {
      authorityId,
      tier,
      sourceEventId: `EVT_CH5_QUAL_${node.nodeId}_${authorityId}_A${tier}`,
      txId: `${req.txId}_qual_${authorityId}_A${tier}`,
      timestamp: req.timestamp + 1,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (qRes.ok) {
      curState = qRes.state;
      const flagSeal = mintV13DomainAuthSeal('ch5Engine', `CH5_QUAL_FLAG:${authorityId}:A${tier}`, false);
      const flagTx = executeV13Transaction(
        curState,
        {
          txId: `${req.txId}_qual_flag_${authorityId}_A${tier}`,
          actionType: `CH5_QUAL_FLAG:${authorityId}:A${tier}`,
          timestamp: req.timestamp + 2,
          callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
          authorizations: ['GRANT_EXPLORATION_PROGRESS'],
          applyStateMutation: (draft) => {
            if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
            if (authorityId === 'AUTH-05' && tier === 2) draft.ch5Content.auth05A2Qualified = true;
            if (authorityId === 'AUTH-05' && tier === 4) draft.ch5Content.auth05A4Qualified = true;
            if (authorityId === 'AUTH-02' && tier === 4) draft.ch5Content.auth02A4Qualified = true;
            if (authorityId === 'AUTH-04' && tier === 2) draft.ch5Content.auth04A2Qualified = true;
          },
        },
        req.persistenceAdapter,
        flagSeal
      );
      if (flagTx.ok) curState = flagTx.state;
    }
  }

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: curState,
    evacuated,
    existenceStabilityAfter: finalStability,
    summary: `完成节点 ${node.nodeId}「${node.name}」`,
  };
}

export function recoverCh5ExistenceStability(
  state: Volume13State,
  req: {
    source: 'SAFE_NODE' | 'ANCHOR_03' | 'EMERGENCY_EVACUATE';
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult & { readonly stabilityAfter: number } {
  const entry = checkCh5EntryGate(state);
  if (!entry.ok) {
    return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state, stabilityAfter: ensureCh5ContentState(state).existenceStability };
  }
  const ch5 = ensureCh5ContentState(state);
  const anchorLv = state.worldExploration.anchorLevels?.['ANCHOR-03'] ?? 0;
  if (req.source === 'ANCHOR_03' && anchorLv < 1) {
    return { ok: false, errorCode: 'ERR_CH5_ANCHOR03_NOT_UNLOCKED', errorDetail: 'ANCHOR-03 L1 is required for anchor stabilization', state, stabilityAfter: ch5.existenceStability };
  }
  const gain = req.source === 'ANCHOR_03' ? 35 + anchorLv * 5 : req.source === 'EMERGENCY_EVACUATE' ? 50 : 30;
  const nextVal = Math.min(CH5_EXISTENCE_STABILITY_MAX, ch5.existenceStability + gain);
  const seal = mintV13DomainAuthSeal('ch5Engine', `CH5_STABILITY_RECOVER:${req.source}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH5_STABILITY_RECOVER:${req.source}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.existenceStability = nextVal;
        if (req.source === 'EMERGENCY_EVACUATE') {
          draft.ch5Content.existenceEvacuationCount += 1;
        }
        draft.ch5Content.recentLogs = appendLog(draft.ch5Content.recentLogs, `通过 ${req.source} 恢复存在稳定度至 ${nextVal}/100`);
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
    stabilityAfter: tx.ok ? nextVal : ch5.existenceStability,
    summary: tx.ok ? `存在稳定度已恢复至 ${nextVal}/100` : undefined,
  };
}

/**
 * D55: Dedicated Zero-Cost, Always-Available Critical Safe Evacuation Action.
 * - Does NOT require completing any hazard node.
 * - Requires ZERO resources (never soft-locks even at 0 resources and 0..19 stability).
 * - Relocates player to legal safe zone (XIII-17 诸世边界灯塔港), increments evacuation counter,
 *   and stabilizes existence to safe evacuation floor (65) if below 65.
 * - Persists through V13 transaction engine (survives reload & save switch).
 */
export function evacuateCh5FromCriticalZone(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    targetSafeMapId?: 'XIII-17';
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult & {
  readonly evacuated: boolean;
  readonly beforeStability: number;
  readonly afterStability: number;
  readonly safeMapId: 'XIII-17';
  readonly resourceCost: 0;
} {
  const entry = checkCh5EntryGate(state);
  const ch5 = ensureCh5ContentState(state);
  if (!entry.ok) {
    return {
      ok: false,
      errorCode: entry.errorCode,
      errorDetail: entry.errorDetail,
      state,
      evacuated: false,
      beforeStability: ch5.existenceStability,
      afterStability: ch5.existenceStability,
      safeMapId: 'XIII-17',
      resourceCost: 0,
    };
  }
  const safeMapId: 'XIII-17' = req.targetSafeMapId ?? 'XIII-17';
  const beforeStability = ch5.existenceStability;
  const afterStability = Math.max(beforeStability, CH5_EXISTENCE_EVACUATION_RECOVERY);
  const seal = mintV13DomainAuthSeal('ch5Engine', 'CH5_CRITICAL_SAFE_EVACUATE', false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'CH5_CRITICAL_SAFE_EVACUATE',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.entered = true;
        draft.ch5Content.currentMapId = safeMapId;
        if (!draft.ch5Content.unlockedMapIds.includes(safeMapId)) {
          draft.ch5Content.unlockedMapIds.push(safeMapId);
        }
        draft.worldExploration.currentMapId = safeMapId;
        draft.ch5Content.existenceMinObserved = Math.min(draft.ch5Content.existenceMinObserved, beforeStability);
        draft.ch5Content.existenceStability = afterStability;
        draft.ch5Content.existenceEvacuationCount += 1;
        draft.ch5Content.recentLogs = appendLog(
          draft.ch5Content.recentLogs,
          `临界安全撤离成功（零资源消耗）：从危险区撤至安全区 ${safeMapId}，稳定度 ${beforeStability} -> ${afterStability}/100`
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
    evacuated: tx.ok,
    beforeStability,
    afterStability: tx.ok ? afterStability : beforeStability,
    safeMapId,
    resourceCost: 0,
    summary: tx.ok ? `已零消耗安全撤离至 ${safeMapId}（稳定度 ${beforeStability} -> ${afterStability}/100）` : undefined,
  };
}

export function performCh5T05Breakthrough(
  hostState: GameState,
  req: {
    txId: string;
    timestamp: number;
    hostPersistenceAdapter?: V13HostPersistenceAdapter;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult {
  const v13 = hostState.volume13;
  if (!v13) return { ok: false, errorCode: 'ERR_CH5_NO_V13', errorDetail: 'Missing volume13 state', state: v13! };
  const entry = checkCh5EntryGate(v13);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state: v13 };
  const ch5 = ensureCh5ContentState(v13);
  if (!ch5.completedNodeIds.includes('CH5_N06') || (ch5.defeatedBossCounts.RB13 ?? 0) < 1) {
    return {
      ok: false,
      errorCode: 'ERR_CH5_T05_XIII17_PRE_REQUIRED',
      errorDetail: 'T05 breakthrough requires completing XIII-17 pre-breakthrough area (CH5_N06 + RB13)',
      state: v13,
    };
  }
  let preparedV13 = v13;
  if (!preparedV13.permanentClaims.questOneTime.includes('TRIAL:XIII-16_DAO')) {
    const voucherSeal = mintV13DomainAuthSeal('ch5Engine', 'CH5_RECORD_XIII16_DAO_TRIAL', false);
    const vTx = executeV13Transaction(
      preparedV13,
      {
        txId: `${req.txId}_voucher_xiii16`,
        actionType: 'CH5_RECORD_XIII16_DAO_TRIAL',
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        permanentClaim: { category: 'questOneTime', claimId: 'TRIAL:XIII-16_DAO' },
      },
      req.persistenceAdapter,
      voucherSeal
    );
    if (!vTx.ok) return { ok: false, errorCode: vTx.errorCode, errorDetail: vTx.errorDetail, state: v13 };
    preparedV13 = vTx.state;
  }
  const hostWithVoucher: GameState = { ...hostState, volume13: preparedV13 };
  const bt = executeV13Breakthrough(hostWithVoucher, {
    targetStage: 'T05',
    txId: `${req.txId}_bt`,
    timestamp: req.timestamp + 1,
    hostPersistenceAdapter: req.hostPersistenceAdapter,
  });
  if (!bt.ok || !bt.volume13State) {
    return {
      ok: false,
      errorCode: bt.errorCode ?? 'ERR_CH5_T05_FAILED',
      errorDetail: bt.errorDetail ?? 'T05 breakthrough rejected',
      state: bt.volume13State ?? v13,
    };
  }
  const seal = mintV13DomainAuthSeal('ch5Engine', 'CH5_MARK_T05', false);
  const markTx = executeV13Transaction(
    bt.volume13State,
    {
      txId: `${req.txId}_mark_t05`,
      actionType: 'CH5_MARK_T05',
      timestamp: req.timestamp + 1,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.t05Completed = true;
        draft.ch5Content.recentLogs = appendLog(draft.ch5Content.recentLogs, '成功突破至 T05 超脱四重·离世');
      },
    },
    req.persistenceAdapter,
    seal
  );
  if (markTx.ok) {
    hostState.copper = hostWithVoucher.copper;
    hostState.volume13 = markTx.state;
  }
  return {
    ok: markTx.ok,
    errorCode: markTx.errorCode,
    errorDetail: markTx.errorDetail,
    state: markTx.state,
    summary: markTx.ok ? '已合法突破至 T05 超脱四重·离世' : undefined,
  };
}

export function unlockCh5Q8Anchor03AndAuth05(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    hostState?: GameState;
  }
): Ch5ActionResult {
  const entry = checkCh5EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch5 = ensureCh5ContentState(state);
  if (!hasStageAtLeast(state.realmStage, 'T05')) {
    return { ok: false, errorCode: 'ERR_CH5_Q8_REQUIRES_T05', errorDetail: 'Q8 / ANCHOR-03 requires T05 first', state };
  }
  if (!ch5.completedNodeIds.includes('CH5_N08')) {
    return { ok: false, errorCode: 'ERR_CH5_Q8_REQUIRES_N08', errorDetail: 'Q8 requires completing CH5_N08 (诸世边界试炼庭)', state };
  }

  let cur = state;
  // 1) Record Q8 completion & grant Q8
  if (!hasPermAtLeast(cur.authorityTier, 'Q8')) {
    const compSeal = mintV13CompletionIssuerSeal('ch5Engine');
    const cRes = recordV13EventCompletion(cur, {
      eventId: 'EVT_V13_Q8_XIII17_REALM_BORDER_TRIAL',
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: 'CH5_N08',
      completionId: `COMP_Q8_${req.txId}`,
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      issuerSeal: compSeal,
      txId: `${req.txId}_comp_q8`,
      timestamp: req.timestamp,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!cRes.ok) return { ok: false, errorCode: cRes.errorCode, errorDetail: cRes.errorDetail, state: cur };
    cur = cRes.state;

    const pRes = grantV13Permission(cur, {
      targetPermission: 'Q8',
      sourceEventId: 'EVT_V13_Q8_XIII17_REALM_BORDER_TRIAL',
      completionVoucher: 'VOUCHER:Q8:XIII17_REALM_BORDER_TRIAL',
      completionId: `COMP_Q8_${req.txId}`,
      txId: `${req.txId}_grant_q8`,
      timestamp: req.timestamp + 1,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!pRes.ok) return { ok: false, errorCode: pRes.errorCode, errorDetail: pRes.errorDetail, state: cur };
    cur = pRes.state;
  }

  // 2) Upgrade ANCHOR-03 to L1 (unlocks void world state)
  if ((cur.worldExploration.anchorLevels?.['ANCHOR-03'] ?? 0) < 1) {
    const aRes = upgradeV13Anchor(cur, {
      anchorId: 'ANCHOR-03',
      txId: `${req.txId}_anchor03_l1`,
      timestamp: req.timestamp + 2,
      persistenceAdapter: req.persistenceAdapter,
      hostState: req.hostState,
    });
    if (!aRes.ok) return { ok: false, errorCode: aRes.errorCode, errorDetail: aRes.errorDetail, state: cur };
    cur = aRes.state;
  }

  // 3) Unlock AUTH-05 (离世)
  if (!(cur.authoritiesAndProofs.unlockedAuthorities ?? []).includes('AUTH-05')) {
    const uRes = unlockV13Authority(cur, {
      authorityId: 'AUTH-05',
      txId: `${req.txId}_unlock_auth05`,
      timestamp: req.timestamp + 3,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!uRes.ok) return { ok: false, errorCode: uRes.errorCode, errorDetail: uRes.errorDetail, state: cur };
    cur = uRes.state;
  }

  // 4) Mark ch5 flags
  const seal = mintV13DomainAuthSeal('ch5Engine', 'CH5_MARK_Q8_ANCHOR03_AUTH05', false);
  const mTx = executeV13Transaction(
    cur,
    {
      txId: `${req.txId}_mark_q8_flags`,
      actionType: 'CH5_MARK_Q8_ANCHOR03_AUTH05',
      timestamp: req.timestamp + 4,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.q8Unlocked = true;
        draft.ch5Content.anchor03Unlocked = true;
        draft.ch5Content.auth05Unlocked = true;
        draft.ch5Content.recentLogs = appendLog(
          draft.ch5Content.recentLogs,
          '已完成边界试炼：获得 Q8 权限、开启 ANCHOR-03（虚无世界态）并解锁 AUTH-05 离世权能'
        );
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: mTx.ok,
    errorCode: mTx.errorCode,
    errorDetail: mTx.errorDetail,
    state: mTx.state,
    summary: mTx.ok ? '已解锁 Q8、ANCHOR-03（虚无世界态）与 AUTH-05 离世' : undefined,
  };
}

export function switchCh5WorldState(
  state: Volume13State,
  req: {
    targetWorldState: V13WorldStateMode;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult {
  const res = switchV13WorldState(state, {
    targetWorldState: req.targetWorldState,
    txId: req.txId,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  return {
    ok: res.ok,
    errorCode: res.errorCode,
    errorDetail: res.errorDetail,
    state: res.state,
    summary: res.ok ? `已切换世界态至 ${req.targetWorldState}` : undefined,
  };
}

export function completeCh5MainQuest(
  state: Volume13State,
  req: {
    questId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult {
  const entry = checkCh5EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const quest = CH5_MAIN_QUEST_MAP[req.questId];
  if (!quest) return { ok: false, errorCode: 'ERR_CH5_UNKNOWN_MQ', errorDetail: `Unknown quest ${req.questId}`, state };
  const ch5 = ensureCh5ContentState(state);
  if (ch5.completedMainQuestIds.includes(quest.questId)) {
    return { ok: false, errorCode: 'ERR_CH5_MQ_ALREADY_COMPLETED', errorDetail: `Quest ${quest.questId} already completed`, state };
  }
  if (quest.requiredPrevQuestId && !ch5.completedMainQuestIds.includes(quest.requiredPrevQuestId)) {
    return { ok: false, errorCode: 'ERR_CH5_MQ_PREREQ', errorDetail: `Requires ${quest.requiredPrevQuestId}`, state };
  }
  const missingNodes = quest.requiredNodeIds.filter((id) => !ch5.completedNodeIds.includes(id));
  if (missingNodes.length > 0) {
    return { ok: false, errorCode: 'ERR_CH5_MQ_NODES_MISSING', errorDetail: `Missing nodes: ${missingNodes.join(', ')}`, state };
  }
  const missingBosses = quest.requiredBossIds.filter((b) => (ch5.defeatedBossCounts[b] ?? 0) < 1);
  if (missingBosses.length > 0) {
    return { ok: false, errorCode: 'ERR_CH5_MQ_BOSS_MISSING', errorDetail: `Missing bosses: ${missingBosses.join(', ')}`, state };
  }

  const nextQuest = CH5_MAIN_QUESTS.find((q) => q.order === quest.order + 1)?.questId ?? null;
  const seal = mintV13DomainAuthSeal('ch5Engine', `CH5_MQ:${quest.questId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH5_MQ:${quest.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: quest.rewards,
      permanentClaim: { category: 'questOneTime', claimId: `CH5_MQ:${quest.questId}` },
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.completedMainQuestIds.push(quest.questId);
        draft.ch5Content.activeMainQuestId = nextQuest;
        draft.daoExp = addBigIntDecimal(draft.daoExp, quest.daoExpReward);
        draft.ch5Content.recentLogs = appendLog(draft.ch5Content.recentLogs, `完成主线「${quest.title}」`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: tx.ok ? `完成主线「${quest.title}」` : undefined };
}

export function completeCh5SideQuest(
  state: Volume13State,
  req: {
    questId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult {
  const entry = checkCh5EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const sq = CH5_SIDE_QUEST_MAP[req.questId];
  if (!sq) return { ok: false, errorCode: 'ERR_CH5_UNKNOWN_SQ', errorDetail: `Unknown side quest ${req.questId}`, state };
  const ch5 = ensureCh5ContentState(state);
  if (ch5.completedSideQuestIds.includes(sq.questId)) {
    return { ok: false, errorCode: 'ERR_CH5_SQ_ALREADY_COMPLETED', errorDetail: `Side quest ${sq.questId} already completed`, state };
  }
  if (!ch5.completedNodeIds.includes(sq.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH5_SQ_NODE_REQUIRED', errorDetail: `Requires node ${sq.requiredNodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch5Engine', `CH5_SQ:${sq.questId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH5_SQ:${sq.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: sq.rewards,
      permanentClaim: { category: 'questOneTime', claimId: `CH5_SQ:${sq.questId}` },
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.completedSideQuestIds.push(sq.questId);
        draft.daoExp = addBigIntDecimal(draft.daoExp, sq.daoExpReward);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: tx.ok ? `完成支线「${sq.title}」` : undefined };
}

export function triggerCh5HiddenEvent(
  state: Volume13State,
  req: {
    eventId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult {
  const entry = checkCh5EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ev = CH5_HIDDEN_EVENT_MAP[req.eventId];
  if (!ev) return { ok: false, errorCode: 'ERR_CH5_UNKNOWN_HE', errorDetail: `Unknown hidden event ${req.eventId}`, state };
  const ch5 = ensureCh5ContentState(state);
  if (ch5.triggeredHiddenEventIds.includes(ev.eventId)) {
    return { ok: false, errorCode: 'ERR_CH5_HE_ALREADY_TRIGGERED', errorDetail: `Hidden event ${ev.eventId} already triggered`, state };
  }
  if (!ch5.completedNodeIds.includes(ev.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH5_HE_NODE_REQUIRED', errorDetail: `Requires node ${ev.requiredNodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch5Engine', `CH5_HE:${ev.eventId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH5_HE:${ev.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: ev.rewards,
      permanentClaim: { category: 'questOneTime', claimId: `CH5_HE:${ev.eventId}` },
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.triggeredHiddenEventIds.push(ev.eventId);
        draft.daoExp = addBigIntDecimal(draft.daoExp, ev.daoExpReward);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: tx.ok ? `触发隐藏事件「${ev.title}」` : undefined };
}

export function runCh5RepeatableEvent(
  state: Volume13State,
  req: {
    eventId: string;
    cycleKey: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult {
  const entry = checkCh5EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ev = CH5_REPEATABLE_EVENT_MAP[req.eventId];
  if (!ev) return { ok: false, errorCode: 'ERR_CH5_UNKNOWN_RE', errorDetail: `Unknown repeatable event ${req.eventId}`, state };
  const ch5 = ensureCh5ContentState(state);
  if (!ch5.completedNodeIds.includes(ev.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH5_RE_NODE_REQUIRED', errorDetail: `Requires node ${ev.requiredNodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch5Engine', `CH5_RE:${ev.eventId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH5_RE:${ev.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: ev.rewards,
      repeatableEvent: {
        eventType: `CH5_RE:${ev.eventId}`,
        cycleKey: req.cycleKey,
        repeatable: true,
        mode: 'unique_cycle',
      },
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.repeatableEventCounts[ev.eventId] =
          (draft.ch5Content.repeatableEventCounts[ev.eventId] ?? 0) + 1;
        draft.daoExp = addBigIntDecimal(draft.daoExp, ev.daoExpReward);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: tx.ok ? `完成可重复事件「${ev.title}」` : undefined };
}

export function purchaseCh5OptionalSink(
  state: Volume13State,
  req: {
    sinkId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult {
  const entry = checkCh5EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const sink = CH5_OPTIONAL_SINKS.find((s) => s.sinkId === req.sinkId);
  if (!sink) return { ok: false, errorCode: 'ERR_CH5_UNKNOWN_SINK', errorDetail: `Unknown sink ${req.sinkId}`, state };
  const ch5 = ensureCh5ContentState(state);
  const owned = ch5.optionalSinkClaims[sink.sinkId] ?? 0;
  if (owned >= sink.maxPurchases) {
    return { ok: false, errorCode: 'ERR_CH5_SINK_LIMIT_REACHED', errorDetail: `Sink ${sink.sinkId} limit reached`, state };
  }
  const seal = mintV13DomainAuthSeal('ch5Engine', `CH5_SINK:${sink.sinkId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH5_SINK:${sink.sinkId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      costs: sink.costs,
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.optionalSinkClaims[sink.sinkId] = (draft.ch5Content.optionalSinkClaims[sink.sinkId] ?? 0) + 1;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: tx.ok ? `已兑换「${sink.name}」` : undefined };
}

export function deriveCh5CombatPanelFromHost(
  hostState: GameState | null | undefined,
  v13State: Volume13State,
  override?: Partial<Ch5CombatPlayerPanel>
): Ch5CombatPlayerPanel {
  const baseBuild = v13State.daosAndFusions.activeBuild ?? { primaryDaoId: null, secondaryDaoIds: [], fusionId: null };
  const effectiveBuild = {
    primaryDaoId: override?.primaryDaoId !== undefined ? override.primaryDaoId : baseBuild.primaryDaoId,
    secondaryDaoIds: override?.secondaryDaoIds !== undefined ? [...override.secondaryDaoIds] : [...baseBuild.secondaryDaoIds],
    fusionId: override?.fusionId !== undefined ? override.fusionId : baseBuild.fusionId,
  };
  const effectiveDaoLevels: Record<string, V13DaoLevel> = override?.daoLevels !== undefined
    ? ({ ...v13State.daosAndFusions.daoLevels, ...override.daoLevels } as Record<string, V13DaoLevel>)
    : v13State.daosAndFusions.daoLevels;
  const effectiveV13State: Volume13State = {
    ...v13State,
    daosAndFusions: {
      ...v13State.daosAndFusions,
      activeBuild: effectiveBuild,
      daoLevels: effectiveDaoLevels,
    },
  };

  const preview = previewV13DaoBuildEffects(effectiveV13State);
  const ch5 = ensureCh5ContentState(v13State);
  const causalUnlocked = v13State.causalTree.unlockedNodeIds.length;
  const authLevels = v13State.authoritiesAndProofs.authorityLevels ?? {};
  const authLevelsSum = Object.values(authLevels).reduce<number>((a, b) => a + (b ?? 0), 0);
  const anchor03Level = v13State.worldExploration.anchorLevels?.['ANCHOR-03'] ?? 0;
  const hostFlow = extractV13HostCombatDataflow(hostState, effectiveV13State);

  // Stage progression scaling normalized relative to T04 baseline (6.5 / 5.4 / 7)
  const stageKey = (override?.stage ?? (v13State.realmStage === 'T06' ? 'T06' : v13State.realmStage === 'T05' ? 'T05' : 'T04')) as 'T04' | 'T05' | 'T06';
  const stageCfg = V13_STAGE_CONFIG_MAP[stageKey];
  const t04Cfg = V13_STAGE_CONFIG_MAP.T04;
  const stageAtkRatio = 1 + (stageCfg.atkMult / t04Cfg.atkMult - 1) * 0.42;
  const stageDefRatio = 1 + (stageCfg.defMult / t04Cfg.defMult - 1) * 0.40;
  const stageHpRatio = 1 + (stageCfg.hpMult / t04Cfg.hpMult - 1) * 0.42;

  const stabilityVal = override?.existenceStability !== undefined ? override.existenceStability : ch5.existenceStability;
  const stabEval = evaluateCh5ExistenceStability(stabilityVal);
  // D59: XIII-18 existence stability is an exploration-efficiency penalty ONLY, never a cross-map/permanent combat penalty
  const stabilityMult = 1.0;

  const effectiveDaoBonusPct = preview.totalPrimaryStatBonusPct;
  const primaryId = effectiveBuild.primaryDaoId;
  const secondaryIds = effectiveBuild.secondaryDaoIds.slice(0, 2);

  let atkMult = (1.0 + effectiveDaoBonusPct / 180 + causalUnlocked * 0.002 + authLevelsSum * 0.015) * stageAtkRatio * hostFlow.hostAtkFactor * stabilityMult;
  let defMult = (1.0 + effectiveDaoBonusPct / 240 + causalUnlocked * 0.0018 + anchor03Level * 0.025) * stageDefRatio * hostFlow.hostDefFactor * stabilityMult;
  let hpMult = (1.0 + effectiveDaoBonusPct / 200 + authLevelsSum * 0.012 + anchor03Level * 0.03) * stageHpRatio * hostFlow.hostHpFactor;
  let baseInterval = 0.70;
  let critRate = 0.25;
  let critMult = 1.75;
  let dmgReductionPct = 0.12;
  let regenPctPerTick = 0.007;

  if (primaryId === 'DAO-01') {
    atkMult *= 1.15;
    critRate += 0.12;
    critMult += 0.25;
  } else if (primaryId === 'DAO-02') {
    hpMult *= 1.24;
    defMult *= 1.14;
    dmgReductionPct += 0.10;
    regenPctPerTick += 0.015;
  } else if (primaryId === 'DAO-08' || primaryId === 'DAO-03') {
    atkMult *= 1.09;
    critRate += 0.08;
    critMult += 0.16;
  } else if (primaryId === 'DAO-04') {
    baseInterval = 0.28;
    critRate += 0.06;
  } else if (primaryId === 'DAO-06') {
    // BP-05 真我永恒: strong existence stability & causal resilience
    atkMult *= 1.07;
    defMult *= 1.15;
    hpMult *= 1.16;
    dmgReductionPct += 0.09;
    regenPctPerTick += 0.01;
  } else if (primaryId === 'DAO-09') {
    atkMult *= 1.1;
    defMult *= 1.08;
    hpMult *= 1.1;
    critRate += 0.07;
  }

  if (secondaryIds.includes('DAO-02')) regenPctPerTick += 0.005;
  if (secondaryIds.includes('DAO-04') || secondaryIds.includes('DAO-05')) baseInterval = Math.min(baseInterval, 0.54);
  if (secondaryIds.includes('DAO-07')) hpMult *= 1.06;

  const finalAtk = Math.round(9800 * atkMult);
  const finalDef = Math.round(5600 * defMult);
  const finalMaxHp = Math.round(132000 * hpMult);
  const daoLevelsCount = Object.values(effectiveDaoLevels).filter((lv) => (lv ?? 0) > 0).length;

  const base: Ch5CombatPlayerPanel = {
    stage: stageKey,
    atk: finalAtk,
    def: finalDef,
    maxHp: finalMaxHp,
    attackIntervalSec: baseInterval,
    critRate: Math.min(0.85, critRate),
    critMult,
    dmgReductionPct: Math.min(0.48, dmgReductionPct),
    regenPctPerTick,
    primaryDaoId: primaryId,
    secondaryDaoIds: secondaryIds,
    fusionId: effectiveBuild.fusionId,
    fusionSynergyPct: preview.fusionEffect?.synergyBonusPct ?? 0,
    daoLevels: { ...effectiveDaoLevels },
    authorityLevels: { ...authLevels },
    anchor03Level,
    existenceStability: stabEval.value,
    existencePenaltyPct: 0,
    dataflowTrace: {
      ...hostFlow.trace,
      postNormalization: { atk: finalAtk, def: finalDef, maxHp: finalMaxHp },
      daoBuild: {
        primaryDaoId: primaryId,
        secondaryDaoIds: secondaryIds,
        fusionId: effectiveBuild.fusionId,
        fusionSynergyPct: preview.fusionEffect?.synergyBonusPct ?? 0,
        daoLevelsCount,
        authorityLevelsSum: authLevelsSum,
        causalNodesUnlocked: causalUnlocked,
      },
    },
  };
  return { ...base, ...override };
}

export function simulateCh5Combat(
  panel: Ch5CombatPlayerPanel,
  targetId: string
): Ch5CombatSimulationResult {
  const boss: V13Ch5BossDef | undefined = (CH5_BOSS_MAP as Record<string, V13Ch5BossDef>)[targetId];
  const monster = CH5_MONSTER_MAP[targetId];
  if (!boss && !monster) {
    throw new Error(`Unknown Chapter 5 combat target: ${targetId}`);
  }

  const targetName = boss ? boss.name : monster.name;
  const isBoss = Boolean(boss);
  const maxTargetHp = boss ? boss.hp : monster.hp;
  let targetHp = maxTargetHp;
  let playerHp = panel.maxHp;
  let combatStability = panel.existenceStability;

  const rawInterval = Math.max(0.1, panel.attackIntervalSec);
  const effectiveInterval = Math.max(CH5_APS_MIN_INTERVAL_SEC, rawInterval);
  const overflowRatio = rawInterval < CH5_APS_MIN_INTERVAL_SEC ? (CH5_APS_MIN_INTERVAL_SEC / rawInterval - 1) : 0;
  const overflowDamageBonusPct = Number(Math.min(0.35, overflowRatio * 0.5).toFixed(4));

  const hasDao02Primary = panel.primaryDaoId === 'DAO-02';
  const hasDao02Secondary = panel.secondaryDaoIds.includes('DAO-02');
  const dao02Lv = panel.daoLevels['DAO-02'] ?? 0;
  const dao02Ratio = hasDao02Primary ? 1.0 : hasDao02Secondary ? 0.35 : 0;

  const hasDao03Primary = panel.primaryDaoId === 'DAO-03';
  const hasDao03Secondary = panel.secondaryDaoIds.includes('DAO-03');
  const dao03Ratio = hasDao03Primary ? 1.0 : hasDao03Secondary ? 0.35 : 0;
  const dao03Params = dao03Ratio > 0 ? getV13DaoEffectParameters('DAO-03', (panel.daoLevels['DAO-03'] ?? 1) as V13DaoLevel, hasDao03Primary ? 'primary' : 'secondary') : null;
  const dao03HealSuppressCap = dao03Ratio > 0 ? Number(dao03Params?.specialRuleParams.healSuppressionCapPct ?? 30) / 100 : 0;
  const dao03LowHpBonus = dao03Ratio > 0 ? Number(dao03Params?.specialRuleParams.lowHpDamageBonusPct ?? 25 * dao03Ratio) / 100 : 0;

  const auth01Lv = panel.authorityLevels['AUTH-01'] ?? 0;
  const auth02Lv = panel.authorityLevels['AUTH-02'] ?? 0;
  const auth03Lv = panel.authorityLevels['AUTH-03'] ?? 0;
  const auth04Lv = panel.authorityLevels['AUTH-04'] ?? 0;
  const auth05Lv = panel.authorityLevels['AUTH-05'] ?? 0;

  const phases = boss ? boss.phases : [];
  let phaseIdx = 0;
  const phasesTriggered: string[] = boss && phases.length > 0 ? [phases[0].phaseId] : [];
  const phaseCounterLog: Ch5CombatPhaseCounterRecord[] = [];
  const evalPhaseCounter = (ph: typeof phases[number]) => {
    const cid = ph.counterAuthorityId;
    const overrideAuth = panel.activeCounterAuthorityOverride;
    const hasOverride = overrideAuth !== undefined;
    const selectedId = hasOverride ? overrideAuth : cid;
    const requiredFullLevel = cid === 'ANCHOR-03' ? 1 : 2;
    const rawLevel =
      selectedId === null
        ? 0
        : selectedId === 'ANCHOR-03'
          ? panel.anchor03Level
          : (panel.authorityLevels[selectedId] ?? 0);
    let status: Ch5CombatPhaseCounterRecord['counterStatus'];
    let suppressionMult = 1.0;
    let damageDeltaPct = 0;
    let defOrHealDeltaPct = 0;
    let counterSuccessCount = 0;
    let authorityCost = 0;
    let suppressionDurationSec = 0;
    let dispelReason = '';
    if (selectedId === null) {
      status = 'UNCOUNTERED';
      suppressionMult = 1.0;
      damageDeltaPct = -18;
      defOrHealDeltaPct = -15;
      dispelReason = 'NO_AUTHORITY_INVOKED';
    } else if (selectedId !== cid) {
      status = 'WRONG_AUTHORITY';
      suppressionMult = 0.95;
      damageDeltaPct = -14;
      defOrHealDeltaPct = -12;
      authorityCost = 1;
      dispelReason = `WRONG_AUTHORITY_${selectedId}_EXPECTED_${cid}`;
    } else if (rawLevel <= 0) {
      status = 'UNCOUNTERED';
      suppressionMult = 1.0;
      damageDeltaPct = -18;
      defOrHealDeltaPct = -15;
      dispelReason = 'NO_AUTHORITY_INVOKED';
    } else if (rawLevel < requiredFullLevel) {
      status = 'LOW_LEVEL_COUNTER';
      suppressionMult = 0.55;
      damageDeltaPct = -6;
      defOrHealDeltaPct = -5;
      counterSuccessCount = 1;
      authorityCost = 1;
      suppressionDurationSec = 6;
      dispelReason = `PARTIAL_SUPPRESSION_A${rawLevel}_BELOW_A${requiredFullLevel}`;
    } else {
      status = 'CORRECT_COUNTER';
      suppressionMult = 0.2;
      damageDeltaPct = 10;
      defOrHealDeltaPct = 12;
      counterSuccessCount = 1;
      authorityCost = 1;
      suppressionDurationSec = 12;
      dispelReason = `COUNTERED_BY_${cid}_A${rawLevel}`;
    }
    return {
      cid,
      selectedId,
      rawLevel,
      status,
      active: status === 'CORRECT_COUNTER' || status === 'LOW_LEVEL_COUNTER',
      suppressionMult,
      damageDeltaPct,
      defOrHealDeltaPct,
      counterSuccessCount,
      authorityCost,
      suppressionDurationSec,
      dispelReason,
    };
  };
  const recordPhaseCounter = (ph: typeof phases[number]) => {
    const ev = evalPhaseCounter(ph);
    phaseCounterLog.push({
      phaseId: ph.phaseId,
      phaseName: ph.name,
      counterAuthorityId: ev.cid,
      counterActive: ev.active,
      counterStatus: ev.status,
      selectedAuthorityId: ev.selectedId,
      authorityLevel: ev.rawLevel,
      suppressionMult: ev.suppressionMult,
      damageDeltaPct: ev.damageDeltaPct,
      defOrHealDeltaPct: ev.defOrHealDeltaPct,
      counterSuccessCount: ev.counterSuccessCount,
      authorityCost: ev.authorityCost,
      suppressionDurationSec: ev.suppressionDurationSec,
      dispelReason: ev.dispelReason,
      mitigationApplied:
        ev.status === 'CORRECT_COUNTER'
          ? ph.counterDescription
          : ev.status === 'LOW_LEVEL_COUNTER'
            ? `低阶权能部分反制（${ph.counterDescription}，压制系数 ${ev.suppressionMult}）`
            : ev.status === 'WRONG_AUTHORITY'
              ? `错配权能 ${ev.selectedId} 未能瓦解阶段压制（需 ${ev.cid}）`
              : '未启用对应权能/锚点，承受全额阶段压制',
    });
  };
  if (boss && phases.length > 0) recordPhaseCounter(phases[0]);

  let truncatedPhaseTransitions = 0;
  let dao02TotalHealed = 0;
  let dao03LowHpBonusTriggers = 0;
  let dao03HealSuppressedTotal = 0;
  let totalDamageDealt = 0;
  let ticks = 0;
  let elapsedSec = 0;
  let enemySwingTimer = 0;
  const enemyInterval = boss ? boss.attackIntervalSec : monster.attackIntervalSec;
  let defeatReason: Ch5CombatSimulationResult['defeatReason'] = 'NONE';

  while (ticks < CH5_MAX_COMBAT_TICKS && targetHp > 0 && playerHp > 0 && combatStability > 0) {
    ticks += 1;
    elapsedSec += effectiveInterval;
    enemySwingTimer += effectiveInterval;

    const activePhase = boss ? phases[phaseIdx] : null;
    const activeCounterEval = activePhase ? evalPhaseCounter(activePhase) : null;
    const isSuppressed = Boolean(activePhase?.transientDaoSuppression);
    const critStride = Math.max(2, Math.round(1 / Math.max(0.1, panel.critRate)));
    const isCrit = ticks % critStride === 0;

    const enemyDef = (boss ? boss.def : monster.def) * (activePhase?.defMult ?? 1.0);
    const dmgTakenMult = activePhase?.damageTakenMult ?? 1.0;
    const phaseCounterDmgFactor = activeCounterEval ? 1 + activeCounterEval.damageDeltaPct / 100 : 1.0;
    const auth01CounterFactor = isSuppressed
      ? activeCounterEval?.status === 'CORRECT_COUNTER'
        ? 0.96
        : activeCounterEval?.status === 'LOW_LEVEL_COUNTER'
          ? 0.90
          : 0.80
      : 1.0;
    const isolationShieldPenalty =
      activePhase?.worldIsolationShieldRatio
        ? activeCounterEval?.status === 'CORRECT_COUNTER'
          ? 1 - activePhase.worldIsolationShieldRatio * 0.25
          : activeCounterEval?.status === 'LOW_LEVEL_COUNTER'
            ? 1 - activePhase.worldIsolationShieldRatio * 0.55
            : 1 - activePhase.worldIsolationShieldRatio
        : 1.0;
    const fusionFactor = 1 + (panel.fusionSynergyPct / 100) * (isSuppressed ? 0.7 : 1.0);

    let dmg = Math.max(panel.atk * 0.28, panel.atk - enemyDef * 0.50);
    dmg *= (1 + overflowDamageBonusPct) * fusionFactor * auth01CounterFactor * isolationShieldPenalty * dmgTakenMult * phaseCounterDmgFactor;
    if (isCrit) dmg *= panel.critMult;
    if (dao03Ratio > 0 && targetHp / maxTargetHp <= 0.25) {
      dmg *= 1 + dao03LowHpBonus;
      dao03LowHpBonusTriggers += 1;
    }

    let nextHp = targetHp - dmg;
    if (boss && phaseIdx + 1 < phases.length) {
      const nextPhase = phases[phaseIdx + 1];
      const thresholdHp = maxTargetHp * nextPhase.triggerHpRatio;
      if (nextHp <= thresholdHp) {
        nextHp = thresholdHp;
        phaseIdx += 1;
        phasesTriggered.push(nextPhase.phaseId);
        recordPhaseCounter(nextPhase);
        truncatedPhaseTransitions += 1;
      }
    }
    totalDamageDealt += Math.max(0, targetHp - Math.max(0, nextHp));
    targetHp = Math.max(0, nextHp);

    // Boss heal pulse (mitigated by DAO-03 + AUTH-02/AUTH-03)
    if (boss && targetHp > 0 && activePhase?.healPulseRatio && ticks % 14 === 0) {
      const rawHeal = maxTargetHp * activePhase.healPulseRatio;
      const effectiveSuppress = Math.min(0.45, dao03HealSuppressCap + (auth02Lv >= 2 || auth03Lv >= 2 ? 0.12 : 0));
      const suppressed = rawHeal * effectiveSuppress;
      dao03HealSuppressedTotal += suppressed;
      targetHp = Math.min(maxTargetHp, targetHp + (rawHeal - suppressed));
    }

    // Enemy attack & existence erosion
    if (targetHp > 0 && enemySwingTimer >= enemyInterval) {
      enemySwingTimer -= enemyInterval;
      let enemyAtk = (boss ? boss.atk : monster.atk) * (activePhase?.atkMult ?? 1.0);
      if (activePhase?.fateLockBurstMult && ticks % 9 === 0) {
        const fateMitigation = auth02Lv >= 2 || auth04Lv >= 1 ? 0.6 : 1.0;
        enemyAtk *= 1 + (activePhase.fateLockBurstMult - 1) * fateMitigation;
      }
      const incoming = Math.max(enemyAtk * 0.16, enemyAtk - panel.def * 0.45) * (1 - panel.dmgReductionPct);
      playerHp = Math.max(0, playerHp - incoming);

      if (activePhase?.existenceErosionPerHit && ticks % 6 === 0) {
        const erosionMit = Math.min(0.75, auth05Lv * 0.2 + panel.anchor03Level * 0.12 + (panel.primaryDaoId === 'DAO-06' ? 0.15 : 0));
        const erosion = Math.max(0.2, activePhase.existenceErosionPerHit * (1 - erosionMit));
        combatStability = Math.max(0, Number((combatStability - erosion).toFixed(2)));
      }
    }

    if (playerHp > 0 && targetHp > 0) {
      const baseRegen = panel.maxHp * panel.regenPctPerTick;
      const dao02Heal = dao02Ratio > 0 ? panel.maxHp * (0.004 + dao02Lv * 0.0012) * dao02Ratio : 0;
      const before = playerHp;
      playerHp = Math.min(panel.maxHp, playerHp + baseRegen + dao02Heal);
      if (dao02Heal > 0) {
        dao02TotalHealed += Math.max(0, Math.min(dao02Heal, playerHp - before));
      }
    }
  }

  if (targetHp > 0) {
    if (playerHp <= 0) defeatReason = 'PLAYER_HP_ZERO';
    else if (combatStability <= 0) defeatReason = 'EXISTENCE_COLLAPSE';
    else defeatReason = 'TICK_CAP';
  }

  const durationSec = Number(elapsedSec.toFixed(2));
  const averageDps = durationSec > 0 ? Number((totalDamageDealt / durationSec).toFixed(2)) : 0;

  return {
    targetId,
    targetName,
    isBoss,
    victory: targetHp <= 0 && playerHp > 0 && combatStability > 0,
    defeatReason,
    ticks,
    durationSec,
    playerRemainingHp: Number(playerHp.toFixed(2)),
    targetRemainingHp: Number(targetHp.toFixed(2)),
    endExistenceStability: Number(combatStability.toFixed(2)),
    effectiveAttackIntervalSec: effectiveInterval,
    overflowDamageBonusPct,
    phasesTriggered,
    truncatedPhaseTransitions,
    phaseCounterLog,
    dao02TotalHealed: Number(dao02TotalHealed.toFixed(2)),
    dao03LowHpBonusTriggers,
    dao03HealSuppressedTotal: Number(dao03HealSuppressedTotal.toFixed(2)),
    averageDps,
    buildSignature: `${panel.primaryDaoId ?? 'NONE'}|${panel.secondaryDaoIds.join(',')}|${panel.fusionId ?? 'NO_FUSION'}`,
  };
}

export function fightCh5Target(
  hostState: GameState | null | undefined,
  state: Volume13State,
  req: {
    targetId: string;
    txId: string;
    timestamp: number;
    panelOverride?: Partial<Ch5CombatPlayerPanel>;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult & { readonly combat?: Ch5CombatSimulationResult } {
  const entry = checkCh5EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const boss = (CH5_BOSS_MAP as Record<string, V13Ch5BossDef>)[req.targetId];
  const monster = CH5_MONSTER_MAP[req.targetId];
  if (!boss && !monster) {
    return { ok: false, errorCode: 'ERR_CH5_UNKNOWN_TARGET', errorDetail: `Unknown combat target ${req.targetId}`, state };
  }
  const ch5 = ensureCh5ContentState(state);
  if (monster && !ch5.unlockedMapIds.includes(monster.mapId)) {
    return { ok: false, errorCode: 'ERR_CH5_MONSTER_MAP_LOCKED', errorDetail: `Enter ${monster.mapId} first`, state };
  }
  if (boss) {
    if (!hasStageAtLeast(state.realmStage, boss.requiredStage)) {
      return { ok: false, errorCode: 'ERR_CH5_BOSS_STAGE', errorDetail: `${boss.bossId} requires ${boss.requiredStage}`, state };
    }
    if (!hasPermAtLeast(state.authorityTier, boss.requiredPermission)) {
      return { ok: false, errorCode: 'ERR_CH5_BOSS_PERM', errorDetail: `${boss.bossId} requires ${boss.requiredPermission}`, state };
    }
    if (!ch5.completedNodeIds.includes(boss.requiredGateNodeId)) {
      return { ok: false, errorCode: 'ERR_CH5_BOSS_GATE_NODE', errorDetail: `${boss.bossId} requires ${boss.requiredGateNodeId}`, state };
    }
  }

  const panel = deriveCh5CombatPanelFromHost(hostState, state, req.panelOverride);
  const sim = simulateCh5Combat(panel, req.targetId);
  if (!sim.victory) {
    return {
      ok: false,
      errorCode: 'ERR_CH5_COMBAT_DEFEAT',
      errorDetail: `Defeated by ${sim.targetName} (${sim.defeatReason}) at ${sim.durationSec}s`,
      state,
      combat: sim,
    };
  }

  const isFirstBossClear = Boolean(boss && (ch5.defeatedBossCounts[boss.bossId] ?? 0) === 0);
  const rewards = boss
    ? isFirstBossClear
      ? {
          dao_origin: boss.firstClearDaoOrigin,
          primal_source: boss.firstClearPrimalSource,
          void_essence: boss.firstClearVoidEssence,
          karma_shard: boss.firstClearKarmaShard,
        }
      : {
          dao_origin: Math.floor(boss.firstClearDaoOrigin * 0.25),
          void_essence: 2,
        }
    : monster
      ? {
          dao_origin: monster.rewardDaoOrigin,
          void_essence: monster.rewardVoidEssence,
          karma_shard: monster.rewardKarmaShard,
        }
      : undefined;

  const seal = mintV13DomainAuthSeal('ch5Engine', `CH5_COMBAT:${req.targetId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH5_COMBAT:${req.targetId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards,
      permanentClaim: isFirstBossClear
        ? { category: 'bossFirstClear', claimId: `CH5_BOSS_FIRST:${boss!.bossId}` }
        : undefined,
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        if (boss) {
          draft.ch5Content.defeatedBossCounts[boss.bossId] =
            (draft.ch5Content.defeatedBossCounts[boss.bossId] ?? 0) + 1;
          if (isFirstBossClear) {
            if (!draft.worldExploration.clearedOfficialMaps.includes(boss.mapId)) {
              draft.worldExploration.clearedOfficialMaps.push(boss.mapId);
            }
            draft.daoExp = addBigIntDecimal(draft.daoExp, boss.firstClearDaoExp);
          }
          draft.ch5Content.recentLogs = appendLog(
            draft.ch5Content.recentLogs,
            `击败首领 ${boss.bossId}「${boss.name}」（耗时 ${sim.durationSec}s，阶段 ${sim.phasesTriggered.join('→')}）`
          );
        } else if (monster) {
          draft.ch5Content.defeatedMonsterCounts[monster.monsterId] =
            (draft.ch5Content.defeatedMonsterCounts[monster.monsterId] ?? 0) + 1;
          draft.daoExp = addBigIntDecimal(draft.daoExp, monster.rewardDaoExp);
        }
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
    combat: sim,
    summary: tx.ok ? `战胜 ${sim.targetName}（${sim.durationSec}s）` : undefined,
  };
}

export function completeCh5P04Proof(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult {
  const entry = checkCh5EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch5 = ensureCh5ContentState(state);
  if ((ch5.defeatedBossCounts.CB05 ?? 0) < 1 || !ch5.completedNodeIds.includes('CH5_N56')) {
    return { ok: false, errorCode: 'ERR_CH5_P04_PREREQ', errorDetail: 'P04 requires defeating CB05 and completing CH5_N56', state };
  }

  let cur = state;
  if ((cur.authoritiesAndProofs.proofStates.P04 ?? 'S0') === 'S0') {
    const s1Seal = mintV13CompletionIssuerSeal('ch5Engine');
    const c1 = recordV13EventCompletion(cur, {
      eventId: 'EVT_PROOF_P04_S1',
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: 'CH5_N56',
      completionId: `COMP_P04_S1_${req.txId}`,
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      issuerSeal: s1Seal,
      txId: `${req.txId}_comp_s1`,
      timestamp: req.timestamp,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!c1.ok) return { ok: false, errorCode: c1.errorCode, errorDetail: c1.errorDetail, state: cur };
    cur = c1.state;

    const a1 = advanceV13ProofState(cur, {
      proofId: 'P04',
      targetState: 'S1',
      sourceEventId: 'EVT_PROOF_P04_S1',
      completionVoucher: 'VOUCHER:PROOF:P04:S1:XIII-20',
      completionId: `COMP_P04_S1_${req.txId}`,
      txId: `${req.txId}_p04_s1`,
      timestamp: req.timestamp + 1,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!a1.ok) return { ok: false, errorCode: a1.errorCode, errorDetail: a1.errorDetail, state: cur };
    cur = a1.state;
  }

  if ((cur.authoritiesAndProofs.proofStates.P04 ?? 'S0') === 'S1') {
    const s2Seal = mintV13CompletionIssuerSeal('ch5Engine');
    const c2 = recordV13EventCompletion(cur, {
      eventId: 'EVT_PROOF_P04_S2',
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: 'CH5_N56',
      completionId: `COMP_P04_S2_${req.txId}`,
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      issuerSeal: s2Seal,
      txId: `${req.txId}_comp_s2`,
      timestamp: req.timestamp + 2,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!c2.ok) return { ok: false, errorCode: c2.errorCode, errorDetail: c2.errorDetail, state: cur };
    cur = c2.state;

    const a2 = advanceV13ProofState(cur, {
      proofId: 'P04',
      targetState: 'S2',
      sourceEventId: 'EVT_PROOF_P04_S2',
      completionVoucher: 'VOUCHER:PROOF:P04:S2:XIII-20',
      completionId: `COMP_P04_S2_${req.txId}`,
      txId: `${req.txId}_p04_s2`,
      timestamp: req.timestamp + 3,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!a2.ok) return { ok: false, errorCode: a2.errorCode, errorDetail: a2.errorDetail, state: cur };
    cur = a2.state;
  }

  const seal = mintV13DomainAuthSeal('ch5Engine', 'CH5_MARK_P04', false);
  const mTx = executeV13Transaction(
    cur,
    {
      txId: `${req.txId}_mark_p04`,
      actionType: 'CH5_MARK_P04',
      timestamp: req.timestamp + 4,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.p04Completed = true;
        draft.ch5Content.recentLogs = appendLog(draft.ch5Content.recentLogs, '已铸就 P04 命运超脱证明（S2）');
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: mTx.ok, errorCode: mTx.errorCode, errorDetail: mTx.errorDetail, state: mTx.state, summary: mTx.ok ? '已取得 P04 命运超脱证明（S2）' : undefined };
}

export function claimCh5DfS06(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult {
  const entry = checkCh5EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch5 = ensureCh5ContentState(state);
  const completedSubKeys = CH5_EXPLORATION_NODES
    .filter((n) => n.grantsDfS06SubKey && ch5.completedNodeIds.includes(n.nodeId))
    .map((n) => n.grantsDfS06SubKey!);
  const missing = CH5_DF_S06_SUB_KEYS.filter((k) => !completedSubKeys.includes(k));
  if (missing.length > 0 || (ch5.defeatedBossCounts.CB05 ?? 0) < 1) {
    return {
      ok: false,
      errorCode: 'ERR_CH5_DF_S06_PREREQ',
      errorDetail: `DF_S06 requires all 3 sub-vouchers (${missing.join(', ')}) and CB05 clear`,
      state,
    };
  }
  if (ch5.dfS06Claimed) {
    return { ok: false, errorCode: 'ERR_CH5_DF_S06_ALREADY_CLAIMED', errorDetail: 'DF_S06 already claimed', state };
  }

  let cur = state;
  const compSeal = mintV13CompletionIssuerSeal('ch5Engine');
  const cRes = recordV13EventCompletion(cur, {
    eventId: 'DF_S06',
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-18~20',
    completionId: `COMP_DF_S06_${req.txId}`,
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    issuerSeal: compSeal,
    txId: `${req.txId}_comp_dfs06`,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!cRes.ok) return { ok: false, errorCode: cRes.errorCode, errorDetail: cRes.errorDetail, state: cur };
  cur = cRes.state;

  const dfRes = grantV13DaoFruit(cur, {
    sourceId: 'DF_S06',
    amount: 28,
    completionVoucher: 'VOUCHER:DF_S06:XIII-18~20',
    completionId: `COMP_DF_S06_${req.txId}`,
    txId: `${req.txId}_grant_dfs06`,
    timestamp: req.timestamp + 1,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!dfRes.ok) return { ok: false, errorCode: dfRes.errorCode, errorDetail: dfRes.errorDetail, state: cur };
  cur = dfRes.state;

  const seal = mintV13DomainAuthSeal('ch5Engine', 'CH5_MARK_DFS06', false);
  const mTx = executeV13Transaction(
    cur,
    {
      txId: `${req.txId}_mark_dfs06`,
      actionType: 'CH5_MARK_DFS06',
      timestamp: req.timestamp + 2,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.dfS06Claimed = true;
        draft.ch5Content.recentLogs = appendLog(draft.ch5Content.recentLogs, `已领取 DF_S06（+28 道果，累计 ${draft.daoFruit}）`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: mTx.ok, errorCode: mTx.errorCode, errorDetail: mTx.errorDetail, state: mTx.state, summary: mTx.ok ? `已领取 DF_S06（+28，当前道果 ${mTx.state.daoFruit}）` : undefined };
}

export function performCh5T06Breakthrough(
  hostState: GameState,
  req: {
    txId: string;
    timestamp: number;
    hostPersistenceAdapter?: V13HostPersistenceAdapter;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult {
  const v13 = hostState.volume13;
  if (!v13) return { ok: false, errorCode: 'ERR_CH5_NO_V13', errorDetail: 'Missing volume13 state', state: v13! };
  const ch5 = ensureCh5ContentState(v13);
  if ((ch5.defeatedBossCounts.CB05 ?? 0) < 1 || !ch5.completedNodeIds.includes('CH5_N56') || !ch5.p04Completed || !ch5.dfS06Claimed) {
    return {
      ok: false,
      errorCode: 'ERR_CH5_T06_PREREQ',
      errorDetail: 'T06 requires CB05 clear, CH5_N56, P04 S2, and DF_S06 (+28 -> 154)',
      state: v13,
    };
  }

  let cur = v13;
  if (!cur.permanentClaims.questOneTime.includes('TRIAL:XIII-20_FATE')) {
    const vSeal = mintV13DomainAuthSeal('ch5Engine', 'CH5_ISSUE_T06_TRIAL_VOUCHER', false);
    const vTx = executeV13Transaction(
      cur,
      {
        txId: `${req.txId}_voucher_t06`,
        actionType: 'CH5_ISSUE_T06_TRIAL_VOUCHER',
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        permanentClaim: { category: 'questOneTime', claimId: 'TRIAL:XIII-20_FATE' },
      },
      req.persistenceAdapter,
      vSeal
    );
    if (!vTx.ok) return { ok: false, errorCode: vTx.errorCode, errorDetail: vTx.errorDetail, state: cur };
    cur = vTx.state;
  }

  const hostWithVoucher: GameState = { ...hostState, volume13: cur };
  const bt = executeV13Breakthrough(hostWithVoucher, {
    targetStage: 'T06',
    txId: `${req.txId}_bt_t06`,
    timestamp: req.timestamp + 1,
    hostPersistenceAdapter: req.hostPersistenceAdapter,
  });
  if (!bt.ok || !bt.volume13State) {
    return { ok: false, errorCode: bt.errorCode ?? 'ERR_CH5_T06_FAILED', errorDetail: bt.errorDetail ?? 'T06 failed', state: bt.volume13State ?? cur };
  }

  const seal = mintV13DomainAuthSeal('ch5Engine', 'CH5_MARK_T06', false);
  const mTx = executeV13Transaction(
    bt.volume13State,
    {
      txId: `${req.txId}_mark_t06`,
      actionType: 'CH5_MARK_T06',
      timestamp: req.timestamp + 2,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.t06Completed = true;
        draft.ch5Content.recentLogs = appendLog(draft.ch5Content.recentLogs, '成功突破至 T06 超脱五重·破命');
      },
    },
    req.persistenceAdapter,
    seal
  );
  if (mTx.ok) {
    hostState.copper = hostWithVoucher.copper;
    hostState.volume13 = mTx.state;
  }
  return { ok: mTx.ok, errorCode: mTx.errorCode, errorDetail: mTx.errorDetail, state: mTx.state, summary: mTx.ok ? '已合法突破至 T06 超脱五重·破命' : undefined };
}

export function closeCh5Chapter(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult {
  const entry = checkCh5EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch5 = ensureCh5ContentState(state);
  if (ch5.chapterClosed) {
    return { ok: false, errorCode: 'ERR_CH5_ALREADY_CLOSED', errorDetail: 'Chapter 5 already closed', state };
  }
  if (!hasStageAtLeast(state.realmStage, 'T06') || !hasPermAtLeast(state.authorityTier, 'Q8')) {
    return { ok: false, errorCode: 'ERR_CH5_CLOSURE_STAGE_OR_PERM', errorDetail: 'Closure requires T06 and Q8', state };
  }
  if (state.authoritiesAndProofs.proofStates.P04 !== 'S2' || state.daoFruit < 154) {
    return { ok: false, errorCode: 'ERR_CH5_CLOSURE_PROOF_OR_FRUIT', errorDetail: 'Closure requires P04=S2 and daoFruit>=154', state };
  }
  if (ch5.completedMainQuestIds.length < 8) {
    return { ok: false, errorCode: 'ERR_CH5_CLOSURE_MQ_INCOMPLETE', errorDetail: `Requires all 8 main quests (completed=${ch5.completedMainQuestIds.length})`, state };
  }
  for (const b of ['RB13', 'RB14', 'RB15', 'CB05'] as const) {
    if ((ch5.defeatedBossCounts[b] ?? 0) < 1) {
      return { ok: false, errorCode: 'ERR_CH5_CLOSURE_BOSS_INCOMPLETE', errorDetail: `Missing boss first clear ${b}`, state };
    }
  }
  const seal = mintV13DomainAuthSeal('ch5Engine', 'CH5_CLOSE_CHAPTER', false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'CH5_CLOSE_CHAPTER',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      permanentClaim: { category: 'questOneTime', claimId: 'CH5_CHAPTER_CLOSED' },
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.chapterClosed = true;
        draft.ch5Content.chapterClosedAt = req.timestamp;
        draft.ch5Content.recentLogs = appendLog(draft.ch5Content.recentLogs, '第五篇「诸世之外」正式收束（第六篇真我唯一待后续开放）');
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: tx.ok ? '第五篇「诸世之外」已正式收束' : undefined };
}

export function attemptCh5T07BreakthroughBlocked(state: Volume13State): Ch5ActionResult {
  return {
    ok: false,
    errorCode: 'ERR_CH5_T07_BLOCKED_UNTIL_CONTENT_06',
    errorDetail: 'T07 breakthrough is strictly sealed in Stage XIII-CONTENT-05 and opens in CONTENT-06 (XIII-21..24)',
    state,
  };
}

export function settleCh5OfflineAndAutoExplore(
  state: Volume13State,
  req: {
    elapsedMs: number;
    strategy: V13AutoExploreStrategyId;
    mapId?: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch5ActionResult & {
  readonly cappedMs: number;
  readonly gainedDaoOrigin: number;
  readonly gainedVoidEssence: number;
  readonly gainedKarmaShard: number;
  readonly onlineOnlyBlockedCount: number;
  readonly existenceStabilityAfter: number;
} {
  const entry = checkCh5EntryGate(state);
  const ch5 = ensureCh5ContentState(state);
  if (!entry.ok) {
    return {
      ok: false,
      errorCode: entry.errorCode,
      errorDetail: entry.errorDetail,
      state,
      cappedMs: 0,
      gainedDaoOrigin: 0,
      gainedVoidEssence: 0,
      gainedKarmaShard: 0,
      onlineOnlyBlockedCount: 0,
      existenceStabilityAfter: ch5.existenceStability,
    };
  }
  if (req.mapId && !['XIII-17', 'XIII-18', 'XIII-19', 'XIII-20'].includes(req.mapId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH5_OFFLINE_UNOPENED_MAP',
      errorDetail: `Map ${req.mapId} is not open in CONTENT-05; offline rewards must be 0`,
      state,
      cappedMs: 0,
      gainedDaoOrigin: 0,
      gainedVoidEssence: 0,
      gainedKarmaShard: 0,
      onlineOnlyBlockedCount: 0,
      existenceStabilityAfter: ch5.existenceStability,
    };
  }
  const cappedMs = Math.max(0, Math.min(V13_MAIN_OFFLINE_CAP_MS, Math.floor(req.elapsedMs)));
  const hours = Math.floor(cappedMs / 3_600_000);
  const daoOriginPerHour = req.strategy === 'resource_first' ? 7 : 6;
  const voidEssencePerHour = 1;
  const karmaShardPerHour = 1;
  const gainedDaoOrigin = hours * daoOriginPerHour;
  const gainedVoidEssence = hours * voidEssencePerHour;
  const gainedKarmaShard = hours * karmaShardPerHour;
  const onlineOnlyBlockedCount = CH5_EXPLORATION_NODES.filter((n) => n.onlineOnly).length;
  // Offline settlement NEVER pushes XIII-18 existence stability into an unrecoverable state (safe floor >= 40)
  const safeStabilityAfter = Math.max(40, ch5.existenceStability);

  const seal = mintV13DomainAuthSeal('ch5Engine', 'CH5_OFFLINE_SETTLE', false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'CH5_OFFLINE_SETTLE',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: gainedDaoOrigin,
        void_essence: gainedVoidEssence,
        karma_shard: gainedKarmaShard,
      },
      applyStateMutation: (draft) => {
        if (!draft.ch5Content) draft.ch5Content = createDefaultCh5ContentState();
        draft.ch5Content.lastOfflineSettledAt = req.timestamp;
        draft.ch5Content.lastAutoExploreStrategy = req.strategy;
        draft.ch5Content.existenceStability = safeStabilityAfter;
        draft.daoExp = addBigIntDecimal(draft.daoExp, String(hours * 300000));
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
    cappedMs,
    gainedDaoOrigin,
    gainedVoidEssence,
    gainedKarmaShard,
    onlineOnlyBlockedCount,
    existenceStabilityAfter: safeStabilityAfter,
    summary: tx.ok ? `第五篇离线结算 ${hours}h：道源+${gainedDaoOrigin}、虚无精粹+${gainedVoidEssence}、因果碎片+${gainedKarmaShard}` : undefined,
  };
}
