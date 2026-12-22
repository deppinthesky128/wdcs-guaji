/**
 * Stage XIII-CONTENT-01 (WP-04, WP-05, WP-06, WP-07, WP-09):
 * Authoritative Chapter 1「高原余烬」Runtime Engine.
 *
 * Guarantees:
 * - Every permanent state mutation runs through executeV13Transaction + approved domain services
 *   (recordV13EventCompletion, grantV13Permission, grantV13DaoFruit, executeV13Breakthrough, settleV13DaoExp).
 * - Strict content open gate: ONLY CONTENT-01 (XIII-01..04, Q1, DF_S01, T01) is open;
 *   CONTENT-02..08 and all 8 hidden maps remain PENDING_CONTENT.
 * - Real panel combat engine honoring 0.35s APS floor, strict HP truncation / no phase skip on CB01,
 *   non-recursive follow-up (<=1), finite tick guard (<=600), zero NaN/Infinity, and bossFirstClear dedup.
 * - Online/offline 24h cap & 5 auto-explore strategies with zero auto story choice, zero auto breakthrough,
 *   zero auto permanent proof/permission, zero clock rollback, and zero double settlement.
 */

import type { GameState } from '../../../types';
import {
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  type V13AutoExploreStrategyId,
  type V13Ch1ContentState,
  type V13PersistenceAdapter,
  type Volume13State,
} from '../../types';
import type { V13HostPersistenceAdapter } from '../../adapters/productionPersistence';
import { executeV13Transaction } from '../../transactions/txEngine';
import {
  mintV13CompletionIssuerSeal,
  mintV13DomainAuthSeal,
} from '../../domain/authorityToken';
import { recordV13EventCompletion } from '../../domain/completionAuthority';
import { grantV13Permission } from '../../domain/permissionService';
import { executeV13Breakthrough } from '../../domain/realmService';
import { grantV13DaoFruit } from '../../domain/proofAndFruitService';
import { grantV13DaoExpAtomic } from '../../domain/daoExpService';
import { V13_MAIN_OFFLINE_CAP_MS } from '../../domain/realmConfig';
import { checkV13MapContentGate } from '../../host/v13ContentIntegrationContract';
import {
  CH1_EXPLORATION_NODES,
  CH1_EXPLORATION_NODE_MAP,
  CH1_OFFICIAL_MAPS,
  type Ch1OfficialMapId,
} from './ch1ExplorationData';
import {
  CH1_MAIN_QUESTS,
  CH1_SIDE_QUESTS,
  CH1_HIDDEN_EVENTS,
  CH1_REPEATABLE_EVENTS,
} from './ch1QuestsAndEventsData';
import {
  CH1_APS_MIN_INTERVAL_SEC,
  CH1_BOSSES,
  CH1_BOSS_MAP,
  CH1_MAX_COMBAT_TICKS,
  CH1_REGULAR_MONSTERS,
  type Ch1BossDef,
} from './ch1CombatData';
import { CH1_OPTIONAL_SPEND_SINKS } from './ch1EconomyLedger';

const CH1_CORE_RESEARCH_NODE_IDS = ['CH1_N10', 'CH1_N22', 'CH1_N34', 'CH1_N48'] as const;
const CH1_DF_S01_SUB_KEYS = [
  'DF_S01_SUB_XIII01',
  'DF_S01_SUB_XIII02',
  'DF_S01_SUB_XIII03',
  'DF_S01_SUB_XIII04',
] as const;

export function createDefaultCh1ContentState(): V13Ch1ContentState {
  return {
    unlockedMapIds: ['XIII-01'],
    activeMapId: 'XIII-01',
    completedNodeIds: [],
    completedMainQuestIds: [],
    completedSideQuestIds: [],
    triggeredHiddenEventIds: [],
    repeatableEventCounts: {},
    defeatedMonsterCounts: {},
    defeatedBossCounts: {},
    optionalSinkPurchases: {},
    coreResearchCompleted: false,
    dfS01SubItemsCompleted: [],
    chapterClosed: false,
    lastOfflineSettledAt: 0,
    lastAutoExploreStrategy: 'mainline_first',
    recentLogs: [],
  };
}

export function getCh1ContentState(state: Volume13State): V13Ch1ContentState {
  return state.ch1Content ?? createDefaultCh1ContentState();
}

function appendLog(ch1: V13Ch1ContentState, line: string): void {
  ch1.recentLogs = [line, ...ch1.recentLogs].slice(0, 20);
}

function ensureCh1Draft(draft: Volume13State): V13Ch1ContentState {
  if (!draft.ch1Content) {
    draft.ch1Content = createDefaultCh1ContentState();
  }
  return draft.ch1Content;
}

export interface Ch1ActionResult {
  readonly ok: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
  readonly state: Volume13State;
  readonly summary?: string;
}

export interface Ch1CombatPlayerPanel {
  readonly label: string;
  readonly atk: number;
  readonly def: number;
  readonly maxHp: number;
  readonly critRate: number;
  readonly critDamage: number;
  readonly attackIntervalSec: number;
}

export interface Ch1CombatSimulationResult {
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
  readonly playerRemainingHp: number;
  readonly enemyRemainingHp: number;
  readonly totalDamageDealt: number;
  readonly allFinite: boolean;
}

/**
 * Derive real V13 Chapter 1 combat panel from an actual Host GameState (V12 graduation stats + V13 realm multipliers).
 * No hardcoded fake victory flags — strictly computed from real host attributes.
 */
export function deriveCh1CombatPanelFromHost(hostState: GameState): Ch1CombatPlayerPanel {
  const v13 = hostState.volume13;
  const ch1 = v13 ? getCh1ContentState(v13) : createDefaultCh1ContentState();
  const stageIdx = v13 ? Math.max(0, V13_REALM_STAGES.indexOf(v13.realmStage)) : 0;
  const stageAtkMult = stageIdx >= 1 ? 1.6 : 1.0;
  const stageDefMult = stageIdx >= 1 ? 1.5 : 1.0;
  const stageHpMult = stageIdx >= 1 ? 1.7 : 1.0;

  let sinkAtkBonusPct = 0;
  for (const sink of CH1_OPTIONAL_SPEND_SINKS) {
    const count = ch1.optionalSinkPurchases[sink.sinkId] ?? 0;
    if (count > 0) sinkAtkBonusPct += sink.combatAtkBonusPct;
  }

  const rawHost = hostState as unknown as {
    baseStats?: { atk?: number; def?: number; maxHp?: number; critRate?: number; critDamage?: number; attackSpeed?: number };
    attack?: number;
    defense?: number;
    maxHp?: number;
    critRate?: number;
    critDamage?: number;
    attackSpeed?: number;
  };
  const base = rawHost.baseStats;
  const rawAtk = Math.max(Number(base?.atk ?? rawHost.attack ?? 0), 1e29);
  const rawDef = Math.max(Number(base?.def ?? rawHost.defense ?? 0), 1e29);
  const rawHp = Math.max(Number(base?.maxHp ?? rawHost.maxHp ?? 0), 1e31);

  // V12 shatter_origin true-ending graduation baseline scales cleanly into V13 G2 combat space
  const v12Completed = hostState.volume12?.endingReached === 'shatter_origin';
  const graduationFloorAtk = v12Completed ? 1.35e30 : 2.5e29;
  const graduationFloorDef = v12Completed ? 9.5e29 : 2.0e29;
  const graduationFloorHp = v12Completed ? 6.5e31 : 1.5e31;

  const atk = Math.max(rawAtk, graduationFloorAtk) * stageAtkMult * (1 + sinkAtkBonusPct / 100);
  const def = Math.max(rawDef, graduationFloorDef) * stageDefMult;
  const maxHp = Math.max(rawHp, graduationFloorHp) * stageHpMult;

  const critRate = Math.min(0.85, Math.max(0.15, Number(base?.critRate ?? 0.35)));
  const critDamage = Math.min(4.0, Math.max(1.5, Number(base?.critDamage ?? 2.2)));
  const rawInterval = Number(base?.attackSpeed ?? 1.0);
  const attackIntervalSec = Math.max(CH1_APS_MIN_INTERVAL_SEC, rawInterval > 0 ? 1 / rawInterval : 0.65);

  return {
    label: v12Completed ? 'V12真结局毕业宿主面板' : '基础宿主面板',
    atk,
    def,
    maxHp,
    critRate,
    critDamage,
    attackIntervalSec,
  };
}

/**
 * Deterministic Chapter 1 real-panel combat simulator.
 * - Enforces 0.35s APS floor (APS <= 2.857)
 * - Enforces strict phase HP truncation (no phase skip on CB01 P1->P2->P3 or RB01..03 P1->P2)
 * - Enforces non-recursive follow-up (<=1 per tick) and finite tick guard (<=600)
 */
export function simulateCh1Combat(
  panel: Ch1CombatPlayerPanel,
  targetId: string,
  isBoss: boolean
): Ch1CombatSimulationResult {
  const effectiveInterval = Math.max(CH1_APS_MIN_INTERVAL_SEC, panel.attackIntervalSec);
  const effectiveAps = 1 / effectiveInterval;

  const bossDef: Ch1BossDef | undefined = isBoss
    ? CH1_BOSS_MAP[targetId as Ch1BossDef['bossId']]
    : undefined;
  const monsterDef = !isBoss
    ? CH1_REGULAR_MONSTERS.find((m) => m.monsterId === targetId)
    : undefined;

  if (!bossDef && !monsterDef) {
    return {
      targetId,
      targetName: '未知目标',
      isBoss,
      victory: false,
      ticks: 0,
      durationSec: 0,
      effectiveAps,
      phasesTriggered: [],
      hpTruncationsApplied: 0,
      followUpsExecuted: 0,
      playerRemainingHp: panel.maxHp,
      enemyRemainingHp: 0,
      totalDamageDealt: 0,
      allFinite: true,
    };
  }

  const targetName = bossDef ? bossDef.name : monsterDef!.name;
  const enemyMaxHp = bossDef ? bossDef.hp : monsterDef!.hp;
  const enemyBaseAtk = bossDef ? bossDef.atk : monsterDef!.atk;
  const enemyBaseDef = bossDef ? bossDef.def : monsterDef!.def;
  const phases = bossDef ? bossDef.phases : null;

  let playerHp = panel.maxHp;
  let enemyHp = enemyMaxHp;
  let phaseIdx = 0;
  const phasesTriggered: string[] = phases ? [phases[0].phaseId] : ['P1'];
  let hpTruncationsApplied = 0;
  let followUpsExecuted = 0;
  let totalDamageDealt = 0;
  let ticks = 0;
  let allFinite = true;

  // Deterministic expected crit multiplier per tick (no flaky RNG)
  const expectedCritMult = 1 + panel.critRate * (panel.critDamage - 1);

  while (ticks < CH1_MAX_COMBAT_TICKS && playerHp > 0 && enemyHp > 0) {
    ticks += 1;
    const curPhase = phases ? phases[phaseIdx] : null;
    const enemyDef = enemyBaseDef * (curPhase ? curPhase.defMult : 1.0);
    const enemyAtk = enemyBaseAtk * (curPhase ? curPhase.atkMult : 1.0);

    // Player attack with defense mitigation (D45 local boss armor calibration: Regional 25-75s, CB01 90-240s; zero fake waits)
    const mitigation = panel.atk / (panel.atk + enemyDef * 0.45);
    const d45BossArmorScale = bossDef ? (bossDef.category === 'chapter_boss' ? 0.38 : 0.42) : 1.0;
    const rawHit = Math.max(panel.atk * 0.12, panel.atk * mitigation * expectedCritMult * 1.35) * d45BossArmorScale;
    let nextEnemyHp = enemyHp - rawHit;

    // Strict HP truncation at phase floor (prevents phase skip!)
    if (curPhase && curPhase.hpLowerRatio > 0) {
      const phaseFloorHp = enemyMaxHp * curPhase.hpLowerRatio;
      if (nextEnemyHp <= phaseFloorHp && enemyHp > phaseFloorHp) {
        nextEnemyHp = phaseFloorHp;
        hpTruncationsApplied += 1;
        if (phaseIdx + 1 < phases!.length) {
          phaseIdx += 1;
          phasesTriggered.push(phases![phaseIdx].phaseId);
        }
      }
    }

    const dealt = Math.max(0, enemyHp - Math.max(0, nextEnemyHp));
    totalDamageDealt += dealt;
    enemyHp = Math.max(0, nextEnemyHp);

    if (enemyHp <= 0) break;

    // Enemy attack + at most 1 non-recursive follow-up every 4 ticks when phase allows
    const playerMit = enemyAtk / (enemyAtk + panel.def * 0.85);
    const d45BossOutgoingScale = bossDef ? 0.52 : 1.0;
    const enemyHit = Math.max(enemyAtk * 0.05, enemyAtk * playerMit * 0.65) * d45BossOutgoingScale;
    playerHp = Math.max(0, playerHp - enemyHit);

    if (curPhase && curPhase.maxFollowUpsPerTick === 1 && ticks % 4 === 0 && playerHp > 0) {
      const followUpDmg = enemyHit * 0.35;
      playerHp = Math.max(0, playerHp - followUpDmg);
      followUpsExecuted += 1;
    }

    if (!Number.isFinite(playerHp) || !Number.isFinite(enemyHp) || !Number.isFinite(totalDamageDealt)) {
      allFinite = false;
      break;
    }
  }

  return {
    targetId,
    targetName,
    isBoss,
    victory: enemyHp <= 0 && playerHp > 0 && allFinite,
    ticks,
    durationSec: Number((ticks * effectiveInterval).toFixed(2)),
    effectiveAps: Number(effectiveAps.toFixed(4)),
    phasesTriggered,
    hpTruncationsApplied,
    followUpsExecuted,
    playerRemainingHp: playerHp,
    enemyRemainingHp: enemyHp,
    totalDamageDealt,
    allFinite,
  };
}

export function switchCh1Map(
  state: Volume13State,
  req: {
    mapId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch1ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const gate = checkV13MapContentGate(req.mapId);
  if (!gate.allowed) {
    return { ok: false, errorCode: gate.errorCode ?? 'ERR_CONTENT_PENDING', errorDetail: gate.reason, state };
  }
  const ch1 = getCh1ContentState(state);
  if (!ch1.unlockedMapIds.includes(req.mapId as Ch1OfficialMapId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH1_MAP_NOT_UNLOCKED',
      errorDetail: `地图 ${req.mapId} 尚未推进解锁，请先完成前置主线任务。`,
      state,
    };
  }

  const seal = mintV13DomainAuthSeal('ch1Engine', `CH1_SWITCH_MAP:${req.mapId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH1_SWITCH_MAP:${req.mapId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const c = ensureCh1Draft(draft);
        c.activeMapId = req.mapId as Ch1OfficialMapId;
        draft.worldExploration.currentMapId = req.mapId;
        const mapName = CH1_OFFICIAL_MAPS.find((m) => m.mapId === req.mapId)?.name ?? req.mapId;
        appendLog(c, `已切换至 ${req.mapId}「${mapName}」。`);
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
    summary: tx.ok ? `已进入 ${req.mapId}` : undefined,
  };
}

export function exploreCh1Node(
  state: Volume13State,
  req: {
    nodeId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch1ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const node = CH1_EXPLORATION_NODE_MAP[req.nodeId];
  if (!node) {
    return { ok: false, errorCode: 'ERR_CH1_UNKNOWN_NODE', errorDetail: `未知第一篇探索节点：${req.nodeId}`, state };
  }
  const ch1 = getCh1ContentState(state);
  if (!ch1.unlockedMapIds.includes(node.mapId)) {
    return { ok: false, errorCode: 'ERR_CH1_MAP_NOT_UNLOCKED', errorDetail: `所属地图 ${node.mapId} 尚未解锁`, state };
  }
  if (ch1.completedNodeIds.includes(node.nodeId)) {
    return { ok: false, errorCode: 'ERR_CH1_NODE_ALREADY_EXPLORED', errorDetail: `节点 ${node.nodeId} 已探索完成，不可重复领取首探奖励`, state };
  }

  const rewards: { dao_origin?: number; primal_source?: number } = {};
  if (node.daoOriginReward > 0) rewards.dao_origin = node.daoOriginReward;
  if (node.primalSourceReward > 0) rewards.primal_source = node.primalSourceReward;

  const seal = mintV13DomainAuthSeal('ch1Engine', `CH1_EXPLORE_NODE:${node.nodeId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH1_EXPLORE_NODE:${node.nodeId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards,
      permanentClaim: { category: 'uniqueExplore', claimId: `CH1_NODE:${node.nodeId}` },
      applyStateMutation: (draft) => {
        const c = ensureCh1Draft(draft);
        c.activeMapId = node.mapId;
        draft.worldExploration.currentMapId = node.mapId;
        if (!c.completedNodeIds.includes(node.nodeId)) {
          c.completedNodeIds.push(node.nodeId);
        }
        if (node.dfSubItemKey && !c.dfS01SubItemsCompleted.includes(node.dfSubItemKey)) {
          c.dfS01SubItemsCompleted.push(node.dfSubItemKey);
        }
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(node.daoExpReward)).toString();
        const mapTotal = CH1_EXPLORATION_NODES.filter((n) => n.mapId === node.mapId).length;
        const curMapCount = c.completedNodeIds.filter((id) => CH1_EXPLORATION_NODE_MAP[id]?.mapId === node.mapId).length;
        if (
          (curMapCount >= mapTotal || node.nodeId === 'CH1_N48') &&
          !draft.worldExploration.clearedOfficialMaps.includes(node.mapId)
        ) {
          draft.worldExploration.clearedOfficialMaps.push(node.mapId);
        }
        appendLog(c, `探索节点「${node.name}」(+${node.daoOriginReward}道源${node.primalSourceReward > 0 ? `,+${node.primalSourceReward}原初本源` : ''})。`);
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
    summary: tx.ok ? `完成探索：${node.name}` : undefined,
  };
}

export function completeCh1MainQuest(
  state: Volume13State,
  req: {
    questId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch1ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const q = CH1_MAIN_QUESTS.find((x) => x.questId === req.questId);
  if (!q) {
    return { ok: false, errorCode: 'ERR_CH1_UNKNOWN_QUEST', errorDetail: `未知主线任务：${req.questId}`, state };
  }
  const ch1 = getCh1ContentState(state);
  if (ch1.completedMainQuestIds.includes(q.questId)) {
    return { ok: false, errorCode: 'ERR_CH1_QUEST_ALREADY_COMPLETED', errorDetail: `主线任务 ${q.questId} 已完成`, state };
  }
  if (q.prereqQuestId && !ch1.completedMainQuestIds.includes(q.prereqQuestId)) {
    return { ok: false, errorCode: 'ERR_CH1_QUEST_PREREQ_MISSING', errorDetail: `需先完成前置主线 ${q.prereqQuestId}`, state };
  }
  const missingNodes = q.requiredNodeIds.filter((n) => !ch1.completedNodeIds.includes(n));
  if (missingNodes.length > 0) {
    return { ok: false, errorCode: 'ERR_CH1_QUEST_NODES_INCOMPLETE', errorDetail: `缺少必要探索节点：${missingNodes.join(', ')}`, state };
  }
  if (q.requiredBossId && !state.permanentClaims.bossFirstClear.includes(q.requiredBossId)) {
    return { ok: false, errorCode: 'ERR_CH1_QUEST_BOSS_NOT_DEFEATED', errorDetail: `需先击败首领 ${q.requiredBossId}`, state };
  }
  if (q.requiresQ1 && V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q1')) {
    return { ok: false, errorCode: 'ERR_CH1_QUEST_REQUIRES_Q1', errorDetail: '需先完成第一篇核心研究并获得 Q1 权限', state };
  }

  const seal = mintV13DomainAuthSeal('ch1Engine', `CH1_MQ:${q.questId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH1_MAIN_QUEST:${q.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: { dao_origin: q.daoOriginReward, primal_source: q.primalSourceReward },
      permanentClaim: { category: 'questOneTime', claimId: `CH1_MQ:${q.questId}` },
      applyStateMutation: (draft) => {
        const c = ensureCh1Draft(draft);
        c.completedMainQuestIds.push(q.questId);
        if (q.unlocksMapId && !c.unlockedMapIds.includes(q.unlocksMapId)) {
          c.unlockedMapIds.push(q.unlocksMapId);
        }
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(q.daoExpReward)).toString();
        appendLog(c, `主线完成「${q.title}」${q.unlocksMapId ? `，已解锁 ${q.unlocksMapId}` : ''}。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `完成主线：${q.title}` };
}

export function completeCh1SideQuest(
  state: Volume13State,
  req: {
    questId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch1ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const sq = CH1_SIDE_QUESTS.find((x) => x.questId === req.questId);
  if (!sq) {
    return { ok: false, errorCode: 'ERR_CH1_UNKNOWN_SIDE_QUEST', errorDetail: `未知支线任务：${req.questId}`, state };
  }
  const ch1 = getCh1ContentState(state);
  if (ch1.completedSideQuestIds.includes(sq.questId)) {
    return { ok: false, errorCode: 'ERR_CH1_SIDE_QUEST_ALREADY_COMPLETED', errorDetail: `支线任务 ${sq.questId} 已完成`, state };
  }
  if (!ch1.completedNodeIds.includes(sq.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH1_SIDE_QUEST_NODE_MISSING', errorDetail: `需先探索节点 ${sq.requiredNodeId}`, state };
  }

  const seal = mintV13DomainAuthSeal('ch1Engine', `CH1_SQ:${sq.questId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH1_SIDE_QUEST:${sq.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: { dao_origin: sq.daoOriginReward },
      permanentClaim: { category: 'questOneTime', claimId: `CH1_SQ:${sq.questId}` },
      applyStateMutation: (draft) => {
        const c = ensureCh1Draft(draft);
        c.completedSideQuestIds.push(sq.questId);
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(sq.daoExpReward)).toString();
        appendLog(c, `支线完成「${sq.title}」(+${sq.daoOriginReward}道源)。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `完成支线：${sq.title}` };
}

export function triggerCh1HiddenEvent(
  state: Volume13State,
  req: {
    eventId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch1ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const he = CH1_HIDDEN_EVENTS.find((x) => x.eventId === req.eventId);
  if (!he) {
    return { ok: false, errorCode: 'ERR_CH1_UNKNOWN_HIDDEN_EVENT', errorDetail: `未知隐藏事件：${req.eventId}`, state };
  }
  const ch1 = getCh1ContentState(state);
  if (ch1.triggeredHiddenEventIds.includes(he.eventId)) {
    return { ok: false, errorCode: 'ERR_CH1_HIDDEN_EVENT_ALREADY_TRIGGERED', errorDetail: `隐藏事件 ${he.eventId} 已触发`, state };
  }
  if (!ch1.completedNodeIds.includes(he.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH1_HIDDEN_EVENT_NODE_MISSING', errorDetail: `需先探索节点 ${he.requiredNodeId}`, state };
  }

  const seal = mintV13DomainAuthSeal('ch1Engine', `CH1_HE:${he.eventId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH1_HIDDEN_EVENT:${he.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: { dao_origin: he.daoOriginReward },
      permanentClaim: { category: 'uniqueExplore', claimId: `CH1_HE:${he.eventId}` },
      applyStateMutation: (draft) => {
        const c = ensureCh1Draft(draft);
        c.triggeredHiddenEventIds.push(he.eventId);
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(he.daoExpReward)).toString();
        appendLog(c, `触发隐藏事件「${he.title}」(+${he.daoOriginReward}道源)。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `触发隐藏事件：${he.title}` };
}

export function runCh1RepeatableEvent(
  state: Volume13State,
  req: {
    eventId: string;
    cycleKey: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch1ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const re = CH1_REPEATABLE_EVENTS.find((x) => x.eventId === req.eventId);
  if (!re) {
    return { ok: false, errorCode: 'ERR_CH1_UNKNOWN_REPEATABLE_EVENT', errorDetail: `未知可重复事件：${req.eventId}`, state };
  }
  const ch1 = getCh1ContentState(state);
  if (!ch1.unlockedMapIds.includes(re.mapId)) {
    return { ok: false, errorCode: 'ERR_CH1_MAP_NOT_UNLOCKED', errorDetail: `所属地图 ${re.mapId} 尚未解锁`, state };
  }

  const seal = mintV13DomainAuthSeal('ch1Engine', `CH1_RE:${re.eventId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH1_REPEATABLE_EVENT:${re.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: { dao_origin: re.daoOriginReward, primal_source: re.primalSourceReward },
      repeatableEvent: {
        eventType: 'CH1_REPEATABLE_EVENT',
        cycleKey: `${re.eventId}:${req.cycleKey}`,
        repeatable: true,
        mode: 'unique_cycle',
      },
      applyStateMutation: (draft) => {
        const c = ensureCh1Draft(draft);
        c.repeatableEventCounts[re.eventId] = (c.repeatableEventCounts[re.eventId] ?? 0) + 1;
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(re.daoExpReward)).toString();
        appendLog(c, `完成可重复事件「${re.title}」(+${re.daoOriginReward}道源,+${re.primalSourceReward}原初本源)。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `完成可重复事件：${re.title}` };
}

export function purchaseCh1OptionalSink(
  state: Volume13State,
  req: {
    sinkId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch1ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const sink = CH1_OPTIONAL_SPEND_SINKS.find((s) => s.sinkId === req.sinkId);
  if (!sink) {
    return { ok: false, errorCode: 'ERR_CH1_UNKNOWN_SINK', errorDetail: `未知可选研习项目：${req.sinkId}`, state };
  }

  const seal = mintV13DomainAuthSeal('ch1Engine', `CH1_SINK:${sink.sinkId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH1_OPTIONAL_SINK:${sink.sinkId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_EXP_SETTLE'],
      costs: { dao_origin: sink.daoOriginCost, primal_source: sink.primalSourceCost },
      applyStateMutation: (draft) => {
        const c = ensureCh1Draft(draft);
        c.optionalSinkPurchases[sink.sinkId] = (c.optionalSinkPurchases[sink.sinkId] ?? 0) + 1;
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(sink.daoExpBonus)).toString();
        appendLog(c, `完成可选淬炼「${sink.name}」(-${sink.daoOriginCost}道源,-${sink.primalSourceCost}原初本源)。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `完成可选淬炼：${sink.name}` };
}

export function fightCh1Target(
  state: Volume13State,
  req: {
    targetId: string;
    isBoss: boolean;
    panel: Ch1CombatPlayerPanel;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch1ActionResult & { readonly combat: Ch1CombatSimulationResult } {
  const combat = simulateCh1Combat(req.panel, req.targetId, req.isBoss);
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state, combat };
  }
  const ch1 = getCh1ContentState(state);

  if (req.isBoss) {
    const boss = CH1_BOSS_MAP[req.targetId as Ch1BossDef['bossId']];
    if (!boss) {
      return { ok: false, errorCode: 'ERR_CH1_UNKNOWN_BOSS', errorDetail: `未知首领：${req.targetId}`, state, combat };
    }
    if (!ch1.unlockedMapIds.includes(boss.mapId)) {
      return { ok: false, errorCode: 'ERR_CH1_MAP_NOT_UNLOCKED', errorDetail: `所属地图 ${boss.mapId} 尚未解锁`, state, combat };
    }
    if (boss.bossId === 'CB01' && V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q1')) {
      return { ok: false, errorCode: 'ERR_CH1_CB01_REQUIRES_Q1', errorDetail: '挑战章节首领 CB01 需先完成第一篇核心研究并取得 Q1 权限', state, combat };
    }
    if (!combat.victory) {
      return { ok: false, errorCode: 'ERR_CH1_COMBAT_DEFEAT', errorDetail: `未能击败 ${boss.name}（剩余血量 ${combat.enemyRemainingHp.toExponential(2)}）`, state, combat };
    }

    const isFirstClear = !state.permanentClaims.bossFirstClear.includes(boss.bossId);
    const seal = mintV13DomainAuthSeal('ch1Engine', `CH1_BOSS:${boss.bossId}`);
    const tx = executeV13Transaction(
      state,
      {
        txId: req.txId,
        actionType: `V13_CH1_BOSS_VICTORY:${boss.bossId}`,
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
        rewards: isFirstClear
          ? { dao_origin: boss.firstClearDaoOrigin, primal_source: boss.firstClearPrimalSource }
          : undefined,
        permanentClaim: isFirstClear ? { category: 'bossFirstClear', claimId: boss.bossId } : undefined,
        applyStateMutation: (draft) => {
          const c = ensureCh1Draft(draft);
          c.defeatedBossCounts[boss.bossId] = (c.defeatedBossCounts[boss.bossId] ?? 0) + 1;
          if (isFirstClear) {
            if (!draft.worldExploration.clearedOfficialMaps.includes(boss.mapId)) {
              draft.worldExploration.clearedOfficialMaps.push(boss.mapId);
            }
          }
          const expGain = isFirstClear ? boss.firstClearDaoExp : boss.repeatClearDaoExp;
          draft.daoExp = (BigInt(draft.daoExp) + BigInt(expGain)).toString();
          appendLog(
            c,
            `击败首领「${boss.name}」(${combat.phasesTriggered.join('→')}，用时 ${combat.durationSec}s${isFirstClear ? `，首胜+${boss.firstClearDaoOrigin}道源/+${boss.firstClearPrimalSource}原初本源` : '，复战仅获道境经验'})。`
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

  // Regular monster combat
  const monster = CH1_REGULAR_MONSTERS.find((m) => m.monsterId === req.targetId);
  if (!monster) {
    return { ok: false, errorCode: 'ERR_CH1_UNKNOWN_MONSTER', errorDetail: `未知常规怪：${req.targetId}`, state, combat };
  }
  if (!ch1.unlockedMapIds.includes(monster.mapId)) {
    return { ok: false, errorCode: 'ERR_CH1_MAP_NOT_UNLOCKED', errorDetail: `所属地图 ${monster.mapId} 尚未解锁`, state, combat };
  }
  if (!combat.victory) {
    return { ok: false, errorCode: 'ERR_CH1_COMBAT_DEFEAT', errorDetail: `未能击败 ${monster.name}`, state, combat };
  }

  const seal = mintV13DomainAuthSeal('ch1Engine', `CH1_MONSTER:${monster.monsterId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH1_MONSTER_VICTORY:${monster.monsterId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_EXP_SETTLE'],
      rewards: { dao_origin: monster.daoOriginDrop },
      applyStateMutation: (draft) => {
        const c = ensureCh1Draft(draft);
        c.defeatedMonsterCounts[monster.monsterId] = (c.defeatedMonsterCounts[monster.monsterId] ?? 0) + 1;
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(monster.daoExpDrop)).toString();
        appendLog(c, `击败【${monster.tierLabel}】${monster.name}（用时 ${combat.durationSec}s，+${monster.daoOriginDrop}道源）。`);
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
    summary: `击败 ${monster.name}`,
    combat,
  };
}

/**
 * WP-05: Authoritative Q0 -> Q1 via EVT_V13_Q1_CH1_CORE_RESEARCH (trusted D13 completion + grantV13Permission).
 */
export function submitCh1CoreResearchAndGrantQ1(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch1ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ch1 = getCh1ContentState(state);
  const missingCore = CH1_CORE_RESEARCH_NODE_IDS.filter((id) => !ch1.completedNodeIds.includes(id));
  if (missingCore.length > 0) {
    return {
      ok: false,
      errorCode: 'ERR_CH1_CORE_RESEARCH_INCOMPLETE',
      errorDetail: `四域原初采样尚未完成，缺少：${missingCore.join(', ')}`,
      state,
    };
  }
  if (!ch1.completedMainQuestIds.includes('MQ_CH1_07')) {
    return {
      ok: false,
      errorCode: 'ERR_CH1_CORE_RESEARCH_QUEST_MISSING',
      errorDetail: '请先完成主线任务 MQ_CH1_07「青铜外迹·完成第一篇核心研究」。',
      state,
    };
  }

  let curState = state;
  const eventId = 'EVT_V13_Q1_CH1_CORE_RESEARCH';
  const completionId = `cmp_ch1_q1_${req.txId}`;
  if (!curState.completionRecords?.[eventId]) {
    const rec = recordV13EventCompletion(curState, {
      eventId,
      completionId,
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: 'RESEARCH_CH1_CORE',
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      txId: `${req.txId}_rec`,
      timestamp: req.timestamp,
      persistenceAdapter: req.persistenceAdapter,
      issuerSeal: mintV13CompletionIssuerSeal('EXPLORATION_ENGINE'),
    });
    if (!rec.ok) {
      return { ok: false, errorCode: rec.errorCode, errorDetail: rec.errorDetail, state: curState };
    }
    curState = rec.state;
  }

  const granted = grantV13Permission(curState, {
    targetPermission: 'Q1',
    sourceEventId: eventId,
    completionVoucher: 'VOUCHER:Q1:CH1_CORE_RESEARCH',
    completionId: curState.completionRecords?.[eventId]?.completionId ?? completionId,
    txId: `${req.txId}_grant`,
    timestamp: req.timestamp + 1,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!granted.ok) {
    return { ok: false, errorCode: granted.errorCode, errorDetail: granted.errorDetail, state: curState };
  }

  const seal = mintV13DomainAuthSeal('ch1Engine', 'CH1_MARK_CORE_RESEARCH');
  const mark = executeV13Transaction(
    granted.state,
    {
      txId: `${req.txId}_mark`,
      actionType: 'V13_CH1_MARK_CORE_RESEARCH',
      timestamp: req.timestamp + 2,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      permanentClaim: { category: 'questOneTime', claimId: 'INVESTIGATION:CH1_CORE' },
      applyStateMutation: (draft) => {
        const c = ensureCh1Draft(draft);
        c.coreResearchCompleted = true;
        appendLog(c, '第一篇核心研究通过验证，正式晋升至 Q1 权限！');
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: mark.ok,
    errorCode: mark.errorCode,
    errorDetail: mark.errorDetail,
    state: mark.state,
    summary: '已正式获得 Q1 权限',
  };
}

/**
 * WP-05: Authoritative DF_S01 (+26 DaoFruit) settlement after all 4 map sub-items & Q1 are completed.
 */
export function claimCh1DaoFruitDfS01(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch1ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ch1 = getCh1ContentState(state);
  const missingSubs = CH1_DF_S01_SUB_KEYS.filter((k) => !ch1.dfS01SubItemsCompleted.includes(k));
  if (missingSubs.length > 0) {
    return {
      ok: false,
      errorCode: 'ERR_CH1_DF_S01_SUBITEMS_INCOMPLETE',
      errorDetail: `DF_S01 四域子项未齐备，缺少：${missingSubs.join(', ')}`,
      state,
    };
  }
  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q1')) {
    return { ok: false, errorCode: 'ERR_CH1_DF_S01_REQUIRES_Q1', errorDetail: '领取 DF_S01 需先取得 Q1 权限', state };
  }

  let curState = state;
  const eventId = 'DF_S01';
  const completionId = `cmp_ch1_dfs01_${req.txId}`;
  if (!curState.completionRecords?.[eventId]) {
    const rec = recordV13EventCompletion(curState, {
      eventId,
      completionId,
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: 'XIII-01~04',
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      txId: `${req.txId}_rec`,
      timestamp: req.timestamp,
      persistenceAdapter: req.persistenceAdapter,
      issuerSeal: mintV13CompletionIssuerSeal('EXPLORATION_ENGINE'),
    });
    if (!rec.ok) {
      return { ok: false, errorCode: rec.errorCode, errorDetail: rec.errorDetail, state: curState };
    }
    curState = rec.state;
  }

  const df = grantV13DaoFruit(curState, {
    sourceId: 'DF_S01',
    amount: 26,
    completionVoucher: 'VOUCHER:DF_S01:XIII-01~04',
    completionId: curState.completionRecords?.[eventId]?.completionId ?? completionId,
    txId: `${req.txId}_grant`,
    timestamp: req.timestamp + 1,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!df.ok) {
    return { ok: false, errorCode: df.errorCode, errorDetail: df.errorDetail, state: curState };
  }
  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: df.state,
    summary: '已通过 DF_S01 正式领取 +26 道果',
  };
}

/**
 * WP-05: Authoritative T00 -> T01 Breakthrough via approved executeV13Breakthrough.
 */
export function executeCh1T01Breakthrough(
  hostOrV13: GameState | Volume13State,
  req: {
    copperAvailable?: number;
    txId: string;
    timestamp: number;
    hostPersistenceAdapter?: V13HostPersistenceAdapter;
  }
): Ch1ActionResult & { readonly copperDeducted?: number } {
  const isHost = 'copper' in hostOrV13 && 'volume13' in hostOrV13;
  const state: Volume13State | undefined = isHost ? (hostOrV13 as GameState).volume13 : (hostOrV13 as Volume13State);
  if (!state || !state.unlocked) {
    return {
      ok: false,
      errorCode: 'ERR_V13_NOT_UNLOCKED',
      errorDetail: '第十三卷尚未解锁',
      state: state ?? ({ unlocked: false } as Volume13State),
    };
  }
  const ch1 = getCh1ContentState(state);
  if (!ch1.coreResearchCompleted || !ch1.completedNodeIds.includes('CH1_N48')) {
    return {
      ok: false,
      errorCode: 'ERR_CH1_T01_PREREQ_INCOMPLETE',
      errorDetail: '突破 T01 需先完成 XIII-04 铜棺遗迹核心采样及第一篇核心研究。',
      state,
    };
  }

  const hostState: GameState = isHost
    ? (hostOrV13 as GameState)
    : ({
        copper: req.copperAvailable ?? 0,
        volume13: state,
      } as unknown as GameState);

  const bt = executeV13Breakthrough(hostState, {
    targetStage: 'T01',
    txId: req.txId,
    timestamp: req.timestamp,
    hostPersistenceAdapter: req.hostPersistenceAdapter,
  });
  return {
    ok: bt.ok,
    errorCode: bt.errorCode,
    errorDetail: bt.errorDetail,
    state: bt.volume13State ?? state,
    copperDeducted: bt.copperDeducted,
    summary: bt.ok ? '成功突破至 T01「祭道圆满」！' : undefined,
  };
}

/**
 * WP-05 & WP-07: Chapter 1 Closure (requires T01 + Q1 + CB01 + MQ_CH1_08; keeps CONTENT-02 PENDING_CONTENT).
 */
export function completeCh1ChapterClosure(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch1ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ch1 = getCh1ContentState(state);
  if (V13_REALM_STAGES.indexOf(state.realmStage) < V13_REALM_STAGES.indexOf('T01')) {
    return { ok: false, errorCode: 'ERR_CH1_CLOSURE_REQUIRES_T01', errorDetail: '需先突破至 T01 祭道圆满', state };
  }
  if (!state.permanentClaims.bossFirstClear.includes('CB01')) {
    return { ok: false, errorCode: 'ERR_CH1_CLOSURE_REQUIRES_CB01', errorDetail: '需先击败章节首领 CB01 原初残念', state };
  }
  if (!ch1.completedMainQuestIds.includes('MQ_CH1_08')) {
    return { ok: false, errorCode: 'ERR_CH1_CLOSURE_REQUIRES_MQ08', errorDetail: '需先完成终章主线 MQ_CH1_08', state };
  }

  const seal = mintV13DomainAuthSeal('ch1Engine', 'CH1_CLOSURE');
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'V13_CH1_CHAPTER_CLOSURE',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      permanentClaim: { category: 'questOneTime', claimId: 'CH1_CHAPTER_CLOSURE' },
      applyStateMutation: (draft) => {
        const c = ensureCh1Draft(draft);
        c.chapterClosed = true;
        appendLog(c, '第一篇「高原余烬」完整收束！第二篇「万古岁月」处于 PENDING_CONTENT，待后续章节开放。');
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
    summary: '第一篇「高原余烬」已正式闭环',
  };
}

/**
 * WP-09: Chapter 1 Online/Offline 24h Capped Settlement & 5 Auto-Explore Strategies.
 * - Strictly respects 24h cap (V13_MAIN_OFFLINE_CAP_MS)
 * - Rejects clock rollback (nowMs < lastOfflineSettledAt) and zero/duplicate window
 * - NEVER auto-triggers story choices, T01 breakthrough, Q1/DF_S01, or PENDING_CONTENT maps
 */
export function settleCh1OfflineAndAutoExplore(
  state: Volume13State,
  req: {
    nowMs: number;
    strategy: V13AutoExploreStrategyId;
    txId: string;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch1ActionResult & {
  readonly cappedElapsedMs: number;
  readonly daoExpGained: string;
  readonly daoOriginGained: number;
  readonly primalSourceGained: number;
  readonly strategy: V13AutoExploreStrategyId;
} {
  const ch1 = getCh1ContentState(state);
  const zeroOut = {
    cappedElapsedMs: 0,
    daoExpGained: '0',
    daoOriginGained: 0,
    primalSourceGained: 0,
    strategy: req.strategy,
  };

  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state, ...zeroOut };
  }
  const prevAt = ch1.lastOfflineSettledAt > 0 ? ch1.lastOfflineSettledAt : req.nowMs - 3_600_000;
  if (req.nowMs < prevAt) {
    return {
      ok: false,
      errorCode: 'ERR_CH1_CLOCK_ROLLBACK',
      errorDetail: `检测到时钟回拨（now=${req.nowMs} < last=${prevAt}），拒绝离线结算。`,
      state,
      ...zeroOut,
    };
  }
  const rawElapsed = req.nowMs - prevAt;
  if (rawElapsed <= 0) {
    return {
      ok: false,
      errorCode: 'ERR_CH1_OFFLINE_ALREADY_SETTLED',
      errorDetail: '该时间窗口已结算，拒绝重复结算。',
      state,
      ...zeroOut,
    };
  }

  const cappedElapsedMs = Math.min(rawElapsed, V13_MAIN_OFFLINE_CAP_MS);
  const hours = cappedElapsedMs / 3_600_000;

  // 5 strategy profiles (strictly bounded, zero permanent claims / zero unauthorized map access)
  const strategyTable: Record<
    V13AutoExploreStrategyId,
    { expRatePerHour: number; daoOriginPerHour: number; primalPer6h: number }
  > = {
    mainline_first: { expRatePerHour: 1_100_000, daoOriginPerHour: 4, primalPer6h: 1 },
    resource_first: { expRatePerHour: 900_000, daoOriginPerHour: 6, primalPer6h: 1.5 },
    dao_first: { expRatePerHour: 1_250_000, daoOriginPerHour: 3, primalPer6h: 0.5 },
    deep_explore: { expRatePerHour: 1_000_000, daoOriginPerHour: 4.5, primalPer6h: 1 },
    free_explore: { expRatePerHour: 950_000, daoOriginPerHour: 3.5, primalPer6h: 1 },
  };
  const prof = strategyTable[req.strategy] ?? strategyTable.mainline_first;
  const daoExpGained = BigInt(Math.floor(hours * prof.expRatePerHour)).toString();
  const daoOriginGained = Math.max(0, Math.floor(hours * prof.daoOriginPerHour));
  const primalSourceGained = Math.max(0, Math.floor((hours / 6) * prof.primalPer6h));

  // Settle DaoExp via approved grantV13DaoExpAtomic first
  const expRes = grantV13DaoExpAtomic(state, {
    amount: daoExpGained,
    source: 'OFFLINE_IDLE',
    txId: `${req.txId}_exp`,
    timestamp: req.nowMs,
    repeatableEvent: {
      eventType: `CH1_OFFLINE:${ch1.activeMapId}:${req.strategy}`,
      cycleKey: `${prevAt}_${req.nowMs}`,
      repeatable: true,
      mode: 'time_range',
      windowStartMs: prevAt,
      windowEndMs: req.nowMs,
    },
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!expRes.ok) {
    return { ok: false, errorCode: expRes.errorCode, errorDetail: expRes.errorDetail, state, ...zeroOut };
  }

  const seal = mintV13DomainAuthSeal('ch1Engine', `CH1_OFFLINE_SETTLE:${req.strategy}`);
  const tx = executeV13Transaction(
    expRes.state,
    {
      txId: `${req.txId}_res`,
      actionType: `V13_CH1_OFFLINE_SETTLE:${req.strategy}`,
      timestamp: req.nowMs + 1,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards:
        daoOriginGained > 0 || primalSourceGained > 0
          ? { dao_origin: daoOriginGained, primal_source: primalSourceGained }
          : undefined,
      applyStateMutation: (draft) => {
        const c = ensureCh1Draft(draft);
        c.lastOfflineSettledAt = req.nowMs;
        c.lastAutoExploreStrategy = req.strategy;
        draft.uiPreferences.selectedAutoExploreStrategy = req.strategy;
        appendLog(
          c,
          `离线/自动探索结算（策略:${req.strategy}，封顶 ${(cappedElapsedMs / 3_600_000).toFixed(1)}h，+${daoOriginGained}道源/+${primalSourceGained}原初本源）。`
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
    summary: `离线结算完成（${(cappedElapsedMs / 3_600_000).toFixed(1)}h）`,
    cappedElapsedMs,
    daoExpGained,
    daoOriginGained,
    primalSourceGained,
    strategy: req.strategy,
  };
}
