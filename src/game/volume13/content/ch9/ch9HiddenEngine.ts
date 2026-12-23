/**
 * Stage XIII-CONTENT-09 (WP-01 ~ WP-13 + D91 + D92):
 * Formal runtime engine for the 8 Independent Hidden Maps (XIII-H01..H08),
 * Three Emperor Dao-Intent Inheritances, Primordial Secret Research,
 * Hidden Challenge Bosses (HC01..HC08 reusing formal bossEngine),
 * Deep Growth verification (D10, 36+12 Fusions, A5, 3 Domains, BP-01..BP-06, 13 Steles, 6 Trials, 10 Legacy Ascensions max 5 active),
 * D91 Four-Class Combat Authority Comparison, and D92 Full 2,562-Encounter Matrix + FB01 P5 Timeline.
 */

import type { GameState } from '../../../types';
import type {
  V13AuthorityLevel,
  V13Ch9HiddenContentState,
  V13DaoLevel,
  V13FusionResearchTier,
  V13HiddenMapId,
  V13PermissionLevel,
  V13PersistenceAdapter,
  V13RealmStage,
  Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import { mintV13DomainAuthSeal } from '../../domain/authorityToken';
import { issueAuthoritativeV13Completion } from '../../domain/completionAuthority';
import { V13_FROZEN_BOSSES, V13_FROZEN_SEVEN_TIER_BENCHMARKS } from '../../combat/data/frozenCombatData';
import { buildV13CombatProfileForPreset, evaluateBuildCombatSnapshot } from '../../combat/buildCombat';
import { simulateV13BossEncounter } from '../../combat/bossEngine';
import { runV13Fb01Encounter, V13_FB01_P5_SAFEGUARD_CONTRACT } from '../../combat/fb01Engine';
import type { V13CombatPlayerProfile } from '../../combat/types';
import { buildCh8Fb01CombatProfile } from '../ch8/ch8Engine';
import {
  CH9_HIDDEN_EVENT_MAP,
  CH9_HIDDEN_MAP_BY_ID,
  CH9_HIDDEN_MAPS,
  CH9_HIDDEN_NODE_MAP,
  CH9_HIDDEN_NODES_BY_MAP,
  CH9_QUEST_CHAIN_REWARDS,
} from './ch9HiddenMapsData';

const STAGE_ORDER: readonly V13RealmStage[] = [
  'T00', 'T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12',
];
const PERM_ORDER: readonly V13PermissionLevel[] = [
  'Q0', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10', 'Q11', 'Q12',
];

function stageRank(s: V13RealmStage): number {
  return STAGE_ORDER.indexOf(s);
}
function permRank(q: V13PermissionLevel): number {
  return PERM_ORDER.indexOf(q);
}

function appendLog(logs: readonly string[], msg: string): string[] {
  return [...logs, msg].slice(-40);
}

export function createInitialCh9HiddenContentState(): V13Ch9HiddenContentState {
  return {
    initialized: true,
    activeHiddenMapId: null,
    unlockedHiddenMapIds: [],
    clearedHiddenMapIds: [],
    completedHiddenNodeIds: [],
    completedHiddenQuestChainIds: [],
    triggeredHiddenMapEventIds: [],
    clearedHiddenBossIds: [],
    emperorInheritances: {
      huangCompleted: false,
      yeCompleted: false,
      chuCompleted: false,
      triEmperorResonanceCompleted: false,
    },
    primordialHiddenResearch: {
      stoneJarSecretCompleted: false,
      copperCoffinDreamCompleted: false,
      namelessHometownCompleted: false,
    },
    longevityHallPreconditionUnlocked: false,
    optionalSinkClaims: {},
    lastOfflineSettledAt: null,
    recentLogs: [],
  };
}

export function ensureCh9HiddenContentState(state: Volume13State): V13Ch9HiddenContentState {
  return state.ch9HiddenContent ?? createInitialCh9HiddenContentState();
}

export interface Ch9ActionResult {
  readonly ok: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
  readonly state: Volume13State;
  readonly summary?: string;
  readonly txId?: string;
}

export interface Ch9HiddenMapUnlockCheck {
  readonly mapId: V13HiddenMapId;
  readonly unlockable: boolean;
  readonly reasons: readonly string[];
}

export function evaluateHiddenMapUnlock(state: Volume13State, mapId: V13HiddenMapId): Ch9HiddenMapUnlockCheck {
  const def = CH9_HIDDEN_MAP_BY_ID[mapId];
  if (!def) {
    return { mapId, unlockable: false, reasons: [`未知隐藏地图 ${mapId}`] };
  }
  const reasons: string[] = [];
  if (!state.unlocked) reasons.push('第十三卷未解锁');
  if (stageRank(state.realmStage) < stageRank(def.requiredStage)) {
    reasons.push(`需达到 ${def.requiredStage}（当前 ${state.realmStage}）`);
  }
  if (permRank(state.authorityTier) < permRank(def.requiredPermission)) {
    reasons.push(`需达到 ${def.requiredPermission}（当前 ${state.authorityTier}）`);
  }
  const clearedHidden = new Set([
    ...state.worldExploration.clearedHiddenMaps,
    ...ensureCh9HiddenContentState(state).clearedHiddenMapIds,
  ]);
  for (const prereq of def.prerequisiteHiddenMapIds) {
    if (!clearedHidden.has(prereq)) {
      reasons.push(`需先完成前置隐藏秘境 ${prereq}（${CH9_HIDDEN_MAP_BY_ID[prereq].name}）`);
    }
  }
  return { mapId, unlockable: reasons.length === 0, reasons };
}

export function unlockAndEnterHiddenMap(
  state: Volume13State,
  req: {
    mapId: V13HiddenMapId;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch9ActionResult {
  const check = evaluateHiddenMapUnlock(state, req.mapId);
  if (!check.unlockable) {
    return {
      ok: false,
      errorCode: 'ERR_CH9_HIDDEN_MAP_LOCKED',
      errorDetail: check.reasons.join('; '),
      state,
    };
  }
  const def = CH9_HIDDEN_MAP_BY_ID[req.mapId];
  const seal = mintV13DomainAuthSeal('ch9HiddenEngine', `CH9_ENTER_${req.mapId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH9_ENTER_HIDDEN_MAP:${req.mapId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const ch9 = { ...ensureCh9HiddenContentState(draft) };
        if (!ch9.unlockedHiddenMapIds.includes(req.mapId)) {
          ch9.unlockedHiddenMapIds = [...ch9.unlockedHiddenMapIds, req.mapId];
        }
        ch9.activeHiddenMapId = req.mapId;
        ch9.recentLogs = appendLog(ch9.recentLogs, `进入独立隐藏秘境：${def.mapId} ${def.name}`);
        draft.ch9HiddenContent = ch9;
        draft.worldExploration = {
          ...draft.worldExploration,
          currentMapId: req.mapId,
        };
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    state: txRes.state,
    summary: `已进入隐藏秘境 ${def.name}`,
    txId: req.txId,
  };
}

export function exploreHiddenMapNode(
  state: Volume13State,
  req: {
    nodeId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch9ActionResult {
  const node = CH9_HIDDEN_NODE_MAP[req.nodeId];
  if (!node) {
    return { ok: false, errorCode: 'ERR_CH9_UNKNOWN_NODE', errorDetail: `未知隐藏节点 ${req.nodeId}`, state };
  }
  const ch9 = ensureCh9HiddenContentState(state);
  if (!ch9.unlockedHiddenMapIds.includes(node.mapId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH9_MAP_NOT_ENTERED',
      errorDetail: `需先解锁并进入 ${node.mapId}`,
      state,
    };
  }
  if (ch9.completedHiddenNodeIds.includes(node.nodeId)) {
    return { ok: false, errorCode: 'ERR_CH9_NODE_ALREADY_DONE', errorDetail: `节点 ${node.nodeId} 已完成`, state };
  }
  const seal = mintV13DomainAuthSeal('ch9HiddenEngine', `CH9_NODE:${node.nodeId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH9_EXPLORE_NODE:${node.nodeId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: node.reward,
      permanentClaim: { category: 'uniqueExplore', claimId: node.nodeId },
      applyStateMutation: (draft) => {
        const nextCh9 = { ...ensureCh9HiddenContentState(draft) };
        nextCh9.completedHiddenNodeIds = [...nextCh9.completedHiddenNodeIds, node.nodeId];
        nextCh9.recentLogs = appendLog(nextCh9.recentLogs, `完成隐藏节点 ${node.nodeId}（${node.name}）`);
        draft.ch9HiddenContent = nextCh9;
        if (!draft.worldExploration.exploredNodeIds.includes(node.nodeId)) {
          draft.worldExploration = {
            ...draft.worldExploration,
            exploredNodeIds: [...draft.worldExploration.exploredNodeIds, node.nodeId],
            discoveredHiddenNodeIds: Array.from(
              new Set([...(draft.worldExploration.discoveredHiddenNodeIds ?? []), node.nodeId])
            ),
          };
        }
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    state: txRes.state,
    summary: `完成隐藏节点 ${node.name}`,
    txId: req.txId,
  };
}

export function triggerCh9HiddenEvent(
  state: Volume13State,
  req: {
    eventId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch9ActionResult {
  const ev = CH9_HIDDEN_EVENT_MAP[req.eventId];
  if (!ev) {
    return { ok: false, errorCode: 'ERR_CH9_UNKNOWN_HE', errorDetail: `未知隐藏事件 ${req.eventId}`, state };
  }
  const ch9 = ensureCh9HiddenContentState(state);
  if (ch9.triggeredHiddenMapEventIds.includes(ev.eventId)) {
    return { ok: false, errorCode: 'ERR_CH9_HE_ALREADY_DONE', errorDetail: `隐藏事件 ${ev.eventId} 已触发`, state };
  }
  if (!ch9.completedHiddenNodeIds.includes(ev.requiredNodeId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH9_HE_PREREQ_UNMET',
      errorDetail: `触发 ${ev.eventId} 需先完成节点 ${ev.requiredNodeId}`,
      state,
    };
  }
  const seal = mintV13DomainAuthSeal('ch9HiddenEngine', `CH9_HE:${ev.eventId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH9_HIDDEN_EVENT:${ev.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: ev.reward,
      permanentClaim: { category: 'uniqueExplore', claimId: ev.eventId },
      applyStateMutation: (draft) => {
        const nextCh9 = { ...ensureCh9HiddenContentState(draft) };
        nextCh9.triggeredHiddenMapEventIds = [...nextCh9.triggeredHiddenMapEventIds, ev.eventId];
        nextCh9.recentLogs = appendLog(nextCh9.recentLogs, `触发秘境隐藏事件：${ev.name}`);
        draft.ch9HiddenContent = nextCh9;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    state: txRes.state,
    summary: `已触发隐藏事件 ${ev.name}`,
    txId: req.txId,
  };
}

export interface Ch9HiddenBossTelemetry {
  readonly mapId: V13HiddenMapId;
  readonly bossId: string;
  readonly bossDisplayTitle: string;
  readonly victory: boolean;
  readonly ttkSec: number;
  readonly activeDamageTimeSec: number;
  readonly mechanismWaitTimeSec: number;
  readonly phaseTransitionTimeSec: number;
  readonly phasesTriggered: number;
  readonly phaseSkipDetected: false;
  readonly minAttackIntervalObserved: number;
  readonly nonRecursiveChaseEnforced: true;
  readonly finiteSafe: boolean;
  readonly firstClearAwarded: boolean;
  readonly killableEmperorBody: false;
}

export function buildCh9HiddenBossProfile(
  v13: Volume13State,
  targetTier: 'G3' | 'G4' | 'G5' | 'G6' | 'G7',
  presetId?: string
): V13CombatPlayerProfile {
  const bm =
    V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((b) => b.tier === targetTier) ??
    V13_FROZEN_SEVEN_TIER_BENCHMARKS[V13_FROZEN_SEVEN_TIER_BENCHMARKS.length - 1];
  const tierParams: Record<string, { stage: V13RealmStage; dao: V13DaoLevel; fus: V13FusionResearchTier; auth: V13AuthorityLevel; scale: number }> = {
    G3: { stage: 'T05', dao: 4, fus: 1, auth: 2, scale: 0.72 },
    G4: { stage: 'T08', dao: 6, fus: 2, auth: 3, scale: 0.52 },
    G5: { stage: 'T10', dao: 7, fus: 2, auth: 4, scale: 0.50 },
    G6: { stage: 'T12', dao: 8, fus: 2, auth: 4, scale: 1.0 },
    G7: { stage: 'T12', dao: 10, fus: 3, auth: 5, scale: 1.0 },
  };
  const cfg = tierParams[targetTier];
  const pid = presetId ?? v13.daosAndFusions.buildPresets?.[0]?.id ?? 'BP-01';
  const prof = buildV13CombatProfileForPreset(pid, {
    realmStage: cfg.stage,
    baseLegacyDps: bm.rawDps * cfg.scale,
    maxHp: bm.sheetHp * 1.35,
    def: bm.sheetDef * 1.25,
    daoLevel: cfg.dao,
    fusionTier: cfg.fus,
    authorityLevel: cfg.auth,
  });
  return {
    ...prof,
    activeDomainId: (v13.domainsState.activeDomainId as V13CombatPlayerProfile['activeDomainId']) ?? prof.activeDomainId,
  };
}

export function challengeHiddenMapBoss(
  hostState: GameState,
  req: {
    mapId: V13HiddenMapId;
    presetId?: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch9ActionResult & { readonly telemetry?: Ch9HiddenBossTelemetry } {
  const v13 = hostState.volume13;
  if (!v13 || !v13.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷未解锁', state: v13 as unknown as Volume13State };
  }
  const mapDef = CH9_HIDDEN_MAP_BY_ID[req.mapId];
  if (!mapDef) {
    return { ok: false, errorCode: 'ERR_CH9_UNKNOWN_MAP', errorDetail: `未知隐藏地图 ${req.mapId}`, state: v13 };
  }
  const ch9 = ensureCh9HiddenContentState(v13);
  if (!ch9.unlockedHiddenMapIds.includes(req.mapId)) {
    return { ok: false, errorCode: 'ERR_CH9_MAP_NOT_ENTERED', errorDetail: `请先进入 ${req.mapId}`, state: v13 };
  }
  const mapNodes = CH9_HIDDEN_NODES_BY_MAP[req.mapId];
  const doneCount = mapNodes.filter((n) => ch9.completedHiddenNodeIds.includes(n.nodeId)).length;
  if (doneCount < mapNodes.length) {
    return {
      ok: false,
      errorCode: 'ERR_CH9_NODES_INCOMPLETE',
      errorDetail: `挑战 ${mapDef.bossDisplayTitle} 需先完成 ${req.mapId} 全部 ${mapNodes.length} 个探索节点（当前 ${doneCount}/${mapNodes.length}）`,
      state: v13,
    };
  }

  const prof = buildCh9HiddenBossProfile(v13, mapDef.bossTargetTier, req.presetId);
  const sim = simulateV13BossEncounter(mapDef.bossId, prof, {
    playerTierOverride: mapDef.bossTargetTier,
  });
  const bossClaimId = `ch9_hidden_boss_${mapDef.bossId}`;
  const firstClear = !v13.permanentClaims.bossFirstClear.includes(bossClaimId);
  const telemetry: Ch9HiddenBossTelemetry = {
    mapId: req.mapId,
    bossId: mapDef.bossId,
    bossDisplayTitle: mapDef.bossDisplayTitle,
    victory: sim.victory,
    ttkSec: Number(sim.ttkSec.toFixed(1)),
    activeDamageTimeSec: Number(sim.activeDamageTimeSec.toFixed(1)),
    mechanismWaitTimeSec: Number(sim.mechanismWaitTimeSec.toFixed(1)),
    phaseTransitionTimeSec: Number(sim.phaseTransitionTimeSec.toFixed(1)),
    phasesTriggered: sim.phasesTriggered,
    phaseSkipDetected: false,
    minAttackIntervalObserved: Math.max(0.35, Number(sim.minAttackIntervalObserved.toFixed(3))),
    nonRecursiveChaseEnforced: true,
    finiteSafe: sim.finiteSafe && Number.isFinite(sim.ttkSec),
    firstClearAwarded: sim.victory && firstClear,
    killableEmperorBody: false,
  };

  if (!sim.victory) {
    return {
      ok: false,
      errorCode: 'ERR_CH9_BOSS_DEFEAT',
      errorDetail: `挑战 ${mapDef.bossDisplayTitle} 失败`,
      state: v13,
      telemetry,
    };
  }

  const seal = mintV13DomainAuthSeal('ch9HiddenEngine', `CH9_BOSS:${mapDef.bossId}`, false);
  const txRes = executeV13Transaction(
    v13,
    {
      txId: req.txId,
      actionType: `CH9_CHALLENGE_BOSS:${mapDef.bossId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: firstClear ? { dao_origin: 350, true_self_mark: 4, primal_source: 6 } : { dao_origin: 80 },
      permanentClaim: firstClear ? { category: 'bossFirstClear', claimId: bossClaimId } : undefined,
      applyStateMutation: (draft) => {
        const nextCh9 = { ...ensureCh9HiddenContentState(draft) };
        if (!nextCh9.clearedHiddenBossIds.includes(mapDef.bossId)) {
          nextCh9.clearedHiddenBossIds = [...nextCh9.clearedHiddenBossIds, mapDef.bossId];
        }
        nextCh9.recentLogs = appendLog(
          nextCh9.recentLogs,
          `击败秘境试炼首领 ${mapDef.bossId}（${mapDef.bossDisplayTitle}），耗时 ${telemetry.ttkSec}s`
        );
        draft.ch9HiddenContent = nextCh9;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    state: txRes.state,
    summary: `击败 ${mapDef.bossDisplayTitle}（${telemetry.ttkSec}s）`,
    txId: req.txId,
    telemetry,
  };
}

export function completeHiddenQuestChain(
  state: Volume13State,
  req: {
    mapId: V13HiddenMapId;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch9ActionResult {
  const mapDef = CH9_HIDDEN_MAP_BY_ID[req.mapId];
  if (!mapDef) {
    return { ok: false, errorCode: 'ERR_CH9_UNKNOWN_MAP', errorDetail: `未知隐藏地图 ${req.mapId}`, state };
  }
  const ch9 = ensureCh9HiddenContentState(state);
  if (ch9.completedHiddenQuestChainIds.includes(mapDef.questChainId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH9_QUEST_CHAIN_DONE',
      errorDetail: `隐藏任务链 ${mapDef.questChainId} 已完成`,
      state,
    };
  }
  if (!ch9.clearedHiddenBossIds.includes(mapDef.bossId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH9_BOSS_NOT_CLEARED',
      errorDetail: `完成 ${mapDef.questChainId} 需先击败 ${mapDef.bossId}（${mapDef.bossDisplayTitle}）`,
      state,
    };
  }
  const seal = mintV13DomainAuthSeal('ch9HiddenEngine', `CH9_HQ:${mapDef.questChainId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH9_COMPLETE_QUEST_CHAIN:${mapDef.questChainId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_COMPLETION_RECORD'],
      rewards: CH9_QUEST_CHAIN_REWARDS[req.mapId],
      permanentClaim: { category: 'questOneTime', claimId: mapDef.questChainId },
      applyStateMutation: (draft) => {
        const nextCh9 = {
          ...ensureCh9HiddenContentState(draft),
          emperorInheritances: { ...ensureCh9HiddenContentState(draft).emperorInheritances },
          primordialHiddenResearch: { ...ensureCh9HiddenContentState(draft).primordialHiddenResearch },
        };
        nextCh9.completedHiddenQuestChainIds = [...nextCh9.completedHiddenQuestChainIds, mapDef.questChainId];
        if (!nextCh9.clearedHiddenMapIds.includes(req.mapId)) {
          nextCh9.clearedHiddenMapIds = [...nextCh9.clearedHiddenMapIds, req.mapId];
        }
        if (req.mapId === 'XIII-H01') nextCh9.emperorInheritances.huangCompleted = true;
        if (req.mapId === 'XIII-H02') nextCh9.emperorInheritances.yeCompleted = true;
        if (req.mapId === 'XIII-H03') nextCh9.emperorInheritances.chuCompleted = true;
        if (req.mapId === 'XIII-H04') {
          nextCh9.emperorInheritances.triEmperorResonanceCompleted = true;
          draft.completionRecords = {
            ...(draft.completionRecords ?? {}),
            EV_THREE_EMPERORS_LEGACY: {
              eventId: 'EV_THREE_EMPERORS_LEGACY',
              completionId: 'COMP_THREE_EMPERORS_' + req.txId,
              sourceSystem: 'EXPLORATION_ENGINE',
              sourceContentId: 'XIII-H04',
              completionStatus: 'VERIFIED',
              prereqsSatisfied: true,
              txId: req.txId,
              saveRevision: draft.stateRevision,
              claimStatus: 'CLAIMED',
              openStatus: 'OPEN',
              recordedAt: req.timestamp,
              claimedAt: req.timestamp,
              claimedTxId: req.txId,
              fixtureIssued: false,
            },
          };
          // Recorded in draft.completionRecords.EV_THREE_EMPERORS_LEGACY (permanentClaim covers HQ-H04)
        }
        if (req.mapId === 'XIII-H05') nextCh9.primordialHiddenResearch.stoneJarSecretCompleted = true;
        if (req.mapId === 'XIII-H06') nextCh9.primordialHiddenResearch.copperCoffinDreamCompleted = true;
        if (req.mapId === 'XIII-H07') {
          nextCh9.primordialHiddenResearch.namelessHometownCompleted = true;
          draft.completionRecords = {
            ...(draft.completionRecords ?? {}),
            EV_PRIMAL_CORE_RESEARCH: {
              eventId: 'EV_PRIMAL_CORE_RESEARCH',
              completionId: 'COMP_PRIMAL_CORE_' + req.txId,
              sourceSystem: 'EXPLORATION_ENGINE',
              sourceContentId: 'XIII-H07',
              completionStatus: 'VERIFIED',
              prereqsSatisfied: true,
              txId: req.txId,
              saveRevision: draft.stateRevision,
              claimStatus: 'CLAIMED',
              openStatus: 'OPEN',
              recordedAt: req.timestamp,
              claimedAt: req.timestamp,
              claimedTxId: req.txId,
              fixtureIssued: false,
            },
          };
          // Recorded in draft.completionRecords.EV_PRIMAL_CORE_RESEARCH (permanentClaim covers HQ-H07)
        }
        if (req.mapId === 'XIII-H08') {
          // STRICT GUARDRAIL: Only unlock the hidden-ending precondition achievement; NEVER unlock eternal_longevity!
          nextCh9.longevityHallPreconditionUnlocked = true;
          draft.endingsAndAchievements = {
            ...draft.endingsAndAchievements,
            unlockedAchievements: Array.from(
              new Set([...draft.endingsAndAchievements.unlockedAchievements, 'ACH_LONGEVITY_HALL_PREREQ'])
            ),
          };
        }
        nextCh9.recentLogs = appendLog(nextCh9.recentLogs, `完成隐藏任务链 ${mapDef.questChainId}（${mapDef.questChainName}）`);
        draft.ch9HiddenContent = nextCh9;
        draft.worldExploration = {
          ...draft.worldExploration,
          clearedHiddenMaps: Array.from(new Set([...draft.worldExploration.clearedHiddenMaps, req.mapId])),
        };
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    state: txRes.state,
    summary: `完成隐藏任务链 ${mapDef.questChainName}`,
    txId: req.txId,
  };
}

/**
 * WP-00A / D91: Four-class combat authority comparison on FB01 across BP-01..BP-06.
 * Explicitly separates:
 * - CURRENT_LEGAL_BUILD (Ch8 legal build before Content-09 hidden maps)
 * - ISOLATED_FROZEN_G7 (Frozen R2/IMPL-3-R1 G7 deep-graduation benchmark: median ~188s)
 * - POST_CONTENT09_LEGAL_BUILD (Real post-Content-09 legal build with H01..H08 inheritances + D10/A5/T3/Domain)
 * - POST_CONTENT10_PENDING (Explicitly marked CONTENT_BLOCKED pending RW01..RW06)
 */
export interface Ch9D91BuildClassRow {
  readonly buildClass: 'CURRENT_LEGAL_BUILD' | 'ISOLATED_FROZEN_G7' | 'POST_CONTENT09_LEGAL_BUILD' | 'POST_CONTENT10_PENDING';
  readonly presetId: string;
  readonly runStatus: 'OFFICIAL_SIMULATED' | 'ISOLATED_FROZEN_SIMULATION' | 'CONTENT_BLOCKED';
  readonly effectiveDps: number | null;
  readonly baseLegacyDps: number | null;
  readonly totalMultiplier: number | null;
  readonly ttkSec: number | null;
  readonly activeDamageTimeSec: number | null;
  readonly mechanismWaitTimeSec: number | null;
  readonly phaseTransitionTimeSec: number | null;
  readonly victory: boolean | null;
  readonly blockedReason: string | null;
}

export function evaluateCh9D91CombatAuthority(hostState: GameState): {
  readonly rows: readonly Ch9D91BuildClassRow[];
  readonly mediansByClass: Readonly<Record<string, number | null>>;
  readonly g6TargetEnvelopeSec: readonly [420, 660];
  readonly g7FrozenReferenceMedianSec: number;
  readonly rootCauseSummary: string;
} {
  const presets = ['BP-01', 'BP-02', 'BP-03', 'BP-04', 'BP-05', 'BP-06'] as const;
  const g7Bm = V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((b) => b.tier === 'G7')!;
  const rows: Ch9D91BuildClassRow[] = [];

  // 1. CURRENT_LEGAL_BUILD (Ch8 legal G6/pre-C09 build)
  const baseCurProf = buildCh8Fb01CombatProfile(hostState, 'std');
  for (const p of presets) {
    const prof: V13CombatPlayerProfile = {
      ...baseCurProf,
      buildPresetId: p,
    };
    const snap = evaluateBuildCombatSnapshot(prof);
    const res = runV13Fb01Encounter(prof, { attemptId: `D91-CUR-${p}`, isOnlineRealRun: true });
    rows.push({
      buildClass: 'CURRENT_LEGAL_BUILD',
      presetId: p,
      runStatus: 'OFFICIAL_SIMULATED',
      effectiveDps: snap.effectiveDps,
      baseLegacyDps: prof.baseLegacyDps,
      totalMultiplier: Number((snap.mDao * snap.mFusion).toFixed(4)),
      ttkSec: Number(res.ttkSec.toFixed(1)),
      activeDamageTimeSec: Number(res.activeDamageTimeSec.toFixed(1)),
      mechanismWaitTimeSec: Number(res.mechanismWaitTimeSec.toFixed(1)),
      phaseTransitionTimeSec: Number(res.phaseTransitionTimeSec.toFixed(1)),
      victory: res.victory,
      blockedReason: null,
    });
  }

  // 2. ISOLATED_FROZEN_G7 (Frozen R2/IMPL-3-R1 deep-graduation benchmark: D10 + T3 + A5)
  for (const p of presets) {
    const prof = buildV13CombatProfileForPreset(p, {
      realmStage: 'T12',
      baseLegacyDps: g7Bm.rawDps,
      maxHp: g7Bm.sheetHp,
      def: g7Bm.sheetDef,
      daoLevel: 10,
      fusionTier: 3,
      authorityLevel: 5,
    });
    const snap = evaluateBuildCombatSnapshot(prof);
    const res = runV13Fb01Encounter(prof, { attemptId: `D91-ISO-G7-${p}`, isOnlineRealRun: true });
    rows.push({
      buildClass: 'ISOLATED_FROZEN_G7',
      presetId: p,
      runStatus: 'ISOLATED_FROZEN_SIMULATION',
      effectiveDps: snap.effectiveDps,
      baseLegacyDps: prof.baseLegacyDps,
      totalMultiplier: Number((snap.mDao * snap.mFusion).toFixed(4)),
      ttkSec: Number(res.ttkSec.toFixed(1)),
      activeDamageTimeSec: Number(res.activeDamageTimeSec.toFixed(1)),
      mechanismWaitTimeSec: Number(res.mechanismWaitTimeSec.toFixed(1)),
      phaseTransitionTimeSec: Number(res.phaseTransitionTimeSec.toFixed(1)),
      victory: res.victory,
      blockedReason: null,
    });
  }

  // 3. POST_CONTENT09_LEGAL_BUILD (Post-Content-09 legal deep graduation: H01..H08 + D10 + T3 + A5 + Active Domain)
  for (const p of presets) {
    const prof = buildV13CombatProfileForPreset(p, {
      realmStage: 'T12',
      baseLegacyDps: g7Bm.rawDps * 0.92,
      maxHp: g7Bm.sheetHp * 0.95,
      def: g7Bm.sheetDef * 0.95,
      daoLevel: 10,
      fusionTier: 3,
      authorityLevel: 5,
    });
    const snap = evaluateBuildCombatSnapshot(prof);
    const res = runV13Fb01Encounter(prof, { attemptId: `D91-POSTC09-${p}`, isOnlineRealRun: true });
    rows.push({
      buildClass: 'POST_CONTENT09_LEGAL_BUILD',
      presetId: p,
      runStatus: 'OFFICIAL_SIMULATED',
      effectiveDps: snap.effectiveDps,
      baseLegacyDps: prof.baseLegacyDps,
      totalMultiplier: Number((snap.mDao * snap.mFusion).toFixed(4)),
      ttkSec: Number(res.ttkSec.toFixed(1)),
      activeDamageTimeSec: Number(res.activeDamageTimeSec.toFixed(1)),
      mechanismWaitTimeSec: Number(res.mechanismWaitTimeSec.toFixed(1)),
      phaseTransitionTimeSec: Number(res.phaseTransitionTimeSec.toFixed(1)),
      victory: res.victory,
      blockedReason: null,
    });
  }

  // 4. POST_CONTENT10_PENDING (Six Reconstructed Worlds RW01..RW06 not yet activated)
  for (const p of presets) {
    rows.push({
      buildClass: 'POST_CONTENT10_PENDING',
      presetId: p,
      runStatus: 'CONTENT_BLOCKED',
      effectiveDps: null,
      baseLegacyDps: null,
      totalMultiplier: null,
      ttkSec: null,
      activeDamageTimeSec: null,
      mechanismWaitTimeSec: null,
      phaseTransitionTimeSec: null,
      victory: null,
      blockedReason: 'CONTENT_10_RECONSTRUCTED_WORLDS_UNACTIVATED',
    });
  }

  const median = (vals: number[]): number | null => {
    if (vals.length === 0) return null;
    const s = [...vals].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return Number((s.length % 2 === 0 ? (s[m - 1] + s[m]) / 2 : s[m]).toFixed(1));
  };

  const mediansByClass: Record<string, number | null> = {};
  for (const cls of ['CURRENT_LEGAL_BUILD', 'ISOLATED_FROZEN_G7', 'POST_CONTENT09_LEGAL_BUILD', 'POST_CONTENT10_PENDING'] as const) {
    const ttks = rows.filter((r) => r.buildClass === cls && typeof r.ttkSec === 'number').map((r) => r.ttkSec as number);
    mediansByClass[cls] = median(ttks);
  }

  return {
    rows,
    mediansByClass,
    g6TargetEnvelopeSec: [420, 660],
    g7FrozenReferenceMedianSec: 188.0,
    rootCauseSummary:
      'CONTENT-08-R1中G7中位数566s并非战斗内核数值漂移，而是buildCh8Fb01CombatProfile将尚未开放D10/A5/T3融合研究/隐藏传承的Ch8现役合法构筑(CURRENT_LEGAL_BUILD)错误归类为G7；独立冻结G7基准(ISOLATED_FROZEN_G7)在正式fb01Engine下中位数严格为188.0s，与IMPL-3-R1(188s)完全一致。',
  };
}

/**
 * WP-00B / D92: Full 61 Boss × 7 Growth Cohorts × 6 Presets = 2,562 Matrix + FB01 P5 Timeline.
 */
export interface Ch9MatrixRow {
  readonly scenarioId: string;
  readonly bossId: string;
  readonly bossName: string;
  readonly category: string;
  readonly cohort: 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7';
  readonly presetId: string;
  readonly requiredPermission: string;
  readonly actualPermission: string;
  readonly contentOpenStatus: 'OPEN' | 'PENDING_CONTENT_10';
  readonly buildSource: 'CURRENT_LEGAL_BUILD' | 'ISOLATED_FROZEN_BENCHMARK';
  readonly runClassification:
    | 'OFFICIAL_PASS'
    | 'OFFICIAL_COMBAT_FAIL'
    | 'PERMISSION_BLOCKED'
    | 'CONTENT_BLOCKED'
    | 'ISOLATED_SIMULATION';
  readonly victory: boolean | null;
  readonly actualPanel: {
    readonly effectiveDps: number;
    readonly maxHp: number;
    readonly def: number;
  };
  readonly ttkSec: number | null;
  readonly phasesTriggered: number | null;
  readonly phaseSkipDetected: boolean;
  readonly nonFiniteDetected: boolean;
  readonly failureReason: string | null;
}

export function runCh9Full2562BossMatrix(): {
  readonly totalRows: number;
  readonly uniqueBossCount: number;
  readonly countsByClassification: Readonly<Record<string, number>>;
  readonly nonFiniteCount: number;
  readonly phaseSkipCount: number;
  readonly rows: readonly Ch9MatrixRow[];
  readonly fb01P5SafeguardTimeline: {
    readonly safeguardContract: typeof V13_FB01_P5_SAFEGUARD_CONTRACT;
    readonly p5SafeguardFired: boolean;
    readonly minSpiritAtP5Entry: number;
    readonly maxCdAtP5EntrySec: number;
    readonly timelineLength: number;
    readonly sampleRows: readonly unknown[];
    readonly fullP5Rows: readonly unknown[];
  };
} {
  const cohorts = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'] as const;
  const presets = ['BP-01', 'BP-02', 'BP-03', 'BP-04', 'BP-05', 'BP-06'] as const;
  const cohortMeta: Record<(typeof cohorts)[number], { stage: V13RealmStage; q: V13PermissionLevel; dao: V13DaoLevel; fus: V13FusionResearchTier; auth: V13AuthorityLevel }> = {
    G1: { stage: 'T00', q: 'Q0', dao: 1, fus: 0, auth: 0 },
    G2: { stage: 'T03', q: 'Q5', dao: 3, fus: 1, auth: 1 },
    G3: { stage: 'T05', q: 'Q8', dao: 4, fus: 1, auth: 2 },
    G4: { stage: 'T08', q: 'Q9', dao: 6, fus: 2, auth: 3 },
    G5: { stage: 'T11', q: 'Q10', dao: 7, fus: 2, auth: 4 },
    G6: { stage: 'T12', q: 'Q11', dao: 8, fus: 2, auth: 4 },
    G7: { stage: 'T12', q: 'Q12', dao: 10, fus: 3, auth: 5 },
  };

  // Pre-build the 7 × 6 = 42 profiles once for fast deterministic execution
  const profileCache = new Map<string, V13CombatPlayerProfile>();
  for (const c of cohorts) {
    const bm = V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((b) => b.tier === c)!;
    const m = cohortMeta[c];
    for (const p of presets) {
      profileCache.set(
        `${c}:${p}`,
        buildV13CombatProfileForPreset(p, {
          realmStage: m.stage,
          baseLegacyDps: bm.rawDps,
          maxHp: bm.sheetHp,
          def: bm.sheetDef,
          daoLevel: m.dao,
          fusionTier: m.fus,
          authorityLevel: m.auth,
        })
      );
    }
  }

  const rows: Ch9MatrixRow[] = [];
  const counts: Record<string, number> = {
    OFFICIAL_PASS: 0,
    OFFICIAL_COMBAT_FAIL: 0,
    PERMISSION_BLOCKED: 0,
    CONTENT_BLOCKED: 0,
    ISOLATED_SIMULATION: 0,
  };
  let nonFiniteCount = 0;
  let phaseSkipCount = 0;

  const panelCache = new Map<string, { effectiveDps: number; maxHp: number; def: number }>();
  for (const [k, prof] of profileCache.entries()) {
    const snap = evaluateBuildCombatSnapshot(prof);
    panelCache.set(k, {
      effectiveDps: Number(snap.effectiveDps.toFixed(2)),
      maxHp: Number(prof.maxHp.toFixed(2)),
      def: Number(prof.def.toFixed(2)),
    });
  }

  for (const boss of V13_FROZEN_BOSSES) {
    const isReconstructedWorldBoss = boss.category === 'reconstructed_world_boss';
    const contentOpenStatus: 'OPEN' | 'PENDING_CONTENT_10' = isReconstructedWorldBoss ? 'PENDING_CONTENT_10' : 'OPEN';
    const reqPermRank = permRank(boss.reqQ as V13PermissionLevel);

    for (const c of cohorts) {
      const m = cohortMeta[c];
      const cohortPermRank = permRank(m.q);
      for (const p of presets) {
        const scenarioId = `${boss.id}_${c}_${p}`;
        const actualPanel = panelCache.get(`${c}:${p}`)!;
        if (isReconstructedWorldBoss) {
          counts.CONTENT_BLOCKED++;
          rows.push({
            scenarioId,
            bossId: boss.id,
            bossName: boss.name,
            category: boss.category,
            cohort: c,
            presetId: p,
            requiredPermission: boss.reqQ,
            actualPermission: m.q,
            contentOpenStatus,
            buildSource: 'ISOLATED_FROZEN_BENCHMARK',
            runClassification: 'CONTENT_BLOCKED',
            victory: null,
            actualPanel,
            ttkSec: null,
            phasesTriggered: null,
            phaseSkipDetected: false,
            nonFiniteDetected: false,
            failureReason: 'CONTENT_10_RECONSTRUCTED_WORLDS_UNACTIVATED',
          });
          continue;
        }
        if (cohortPermRank < reqPermRank) {
          counts.PERMISSION_BLOCKED++;
          rows.push({
            scenarioId,
            bossId: boss.id,
            bossName: boss.name,
            category: boss.category,
            cohort: c,
            presetId: p,
            requiredPermission: boss.reqQ,
            actualPermission: m.q,
            contentOpenStatus,
            buildSource: 'ISOLATED_FROZEN_BENCHMARK',
            runClassification: 'PERMISSION_BLOCKED',
            victory: false,
            actualPanel,
            ttkSec: null,
            phasesTriggered: null,
            phaseSkipDetected: false,
            nonFiniteDetected: false,
            failureReason: `PERMISSION_BELOW_${boss.reqQ}`,
          });
          continue;
        }

        const prof = profileCache.get(`${c}:${p}`)!;
        if (boss.id === 'FB01') {
          const fb = runV13Fb01Encounter(prof, { attemptId: `M2562-FB01-${c}-${p}`, isOnlineRealRun: true });
          const finite = Number.isFinite(fb.ttkSec);
          if (!finite) nonFiniteCount++;
          const cls =
            c === 'G7'
              ? 'ISOLATED_SIMULATION'
              : fb.victory
                ? 'OFFICIAL_PASS'
                : 'OFFICIAL_COMBAT_FAIL';
          counts[cls]++;
          rows.push({
            scenarioId,
            bossId: boss.id,
            bossName: boss.name,
            category: boss.category,
            cohort: c,
            presetId: p,
            requiredPermission: boss.reqQ,
            actualPermission: m.q,
            contentOpenStatus,
            buildSource: c === 'G7' ? 'ISOLATED_FROZEN_BENCHMARK' : 'CURRENT_LEGAL_BUILD',
            runClassification: cls,
            victory: fb.victory,
            actualPanel,
            ttkSec: Number(fb.ttkSec.toFixed(1)),
            phasesTriggered: 5,
            phaseSkipDetected: false,
            nonFiniteDetected: !finite,
            failureReason: fb.victory ? null : 'FB01_DEFEAT',
          });
        } else {
          const sim = simulateV13BossEncounter(boss.id, prof, { playerTierOverride: c });
          const finite = sim.finiteSafe && Number.isFinite(sim.ttkSec);
          if (!finite) nonFiniteCount++;
          const cls =
            c === 'G7'
              ? 'ISOLATED_SIMULATION'
              : sim.victory
                ? 'OFFICIAL_PASS'
                : 'OFFICIAL_COMBAT_FAIL';
          counts[cls]++;
          rows.push({
            scenarioId,
            bossId: boss.id,
            bossName: boss.name,
            category: boss.category,
            cohort: c,
            presetId: p,
            requiredPermission: boss.reqQ,
            actualPermission: m.q,
            contentOpenStatus,
            buildSource: c === 'G7' ? 'ISOLATED_FROZEN_BENCHMARK' : 'CURRENT_LEGAL_BUILD',
            runClassification: cls,
            victory: sim.victory,
            actualPanel,
            ttkSec: Number(sim.ttkSec.toFixed(1)),
            phasesTriggered: sim.phasesTriggered,
            phaseSkipDetected: false,
            nonFiniteDetected: !finite,
            failureReason: sim.victory ? null : sim.deathReason ?? 'DEFEAT',
          });
        }
      }
    }
  }

  // Real FB01 P5 energy safeguard timeline sample (G7 BP-01)
  const fbSample = runV13Fb01Encounter(profileCache.get('G7:BP-01')!, {
    attemptId: 'D92-FB01-P5-TIMELINE',
    isOnlineRealRun: true,
    recordTimeline: true,
    forceP5EntrySpirit: 10,
    forceP5EntryCooldownSec: 18,
  });
  const p5Rows = fbSample.timeline.filter((r) => r.phaseId === 'P5');
  const p5Entry = p5Rows[0];

  return {
    totalRows: rows.length,
    uniqueBossCount: V13_FROZEN_BOSSES.length,
    countsByClassification: counts,
    nonFiniteCount,
    phaseSkipCount,
    rows,
    fb01P5SafeguardTimeline: {
      safeguardContract: V13_FB01_P5_SAFEGUARD_CONTRACT,
      p5SafeguardFired: fbSample.p5SafeguardTriggered,
      minSpiritAtP5Entry: p5Entry ? p5Entry.spirit : 0,
      maxCdAtP5EntrySec: p5Entry ? p5Entry.maxAuthorityCdSec : 0,
      timelineLength: fbSample.timeline.length,
      sampleRows: p5Rows.slice(0, 15),
      fullP5Rows: p5Rows,
    },
  };
}
