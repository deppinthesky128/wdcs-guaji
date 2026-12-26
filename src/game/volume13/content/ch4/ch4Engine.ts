/**
 * Stage XIII-CONTENT-04 (WP-01..WP-13):
 * Authoritative Chapter 4「大道尽头」Runtime Engine.
 *
 * Guarantees:
 * - Every permanent state mutation routes through executeV13Transaction + approved domain services
 *   (recordV13EventCompletion, grantV13Permission, recordV13DaoInsight, upgradeV13DaoLevel,
 *    setV13ActiveDaoBuild, applyV13OfficialBuildPreset, discoverAndResearchBasicFusion,
 *    researchAdvancedFusion, grantV13AuthorityQualificationTier, advanceV13ProofState, grantV13DaoFruit).
 * - Strict content open gate: ONLY CONTENT-01..04 (XIII-01..16) are open;
 *   CONTENT-05..08 (XIII-17..32), all 8 independent hidden maps (XIII-H01..H08),
 *   and all 6 reconstructed worlds (RW01..RW06) remain PENDING_CONTENT.
 * - Realm stays strictly at T04; T05 breakthrough is hard-blocked until CONTENT-05
 *   while deterministic R2 economy supplies the full T05 preparation prefix.
 * - Real panel combat engine honoring 0.35s APS floor + bounded overflow conversion,
 *   strict HP truncation / zero phase skip on RB10..RB12 & 4-phase CB04,
 *   DAO-02 no-tax vitality recovery, DAO-03 <=25% HP +25% dmg & 30% heal suppression cap,
 *   bounded recoverable XIII-15 Dao suppression, distinct 6-build behavior, finite tick guard (<=900), zero NaN/Infinity.
 */

import type { GameState } from '../../../types';
import { computeDerivedStats } from '../../../systems/statsSystem';
import {
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  type V13ActiveDaoBuild,
  type V13AutoExploreStrategyId,
  type V13Ch4ContentState,
  type V13DaoLevel,
  type V13PersistenceAdapter,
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
import { grantV13AuthorityQualificationTier } from '../../domain/authority/authorityService';
import { V13_NINE_DAOS, getV13DaoEffectParameters } from '../../domain/dao/daoRegistry';
import { recordV13DaoInsight, upgradeV13DaoLevel } from '../../domain/dao/daoService';
import {
  discoverAndResearchBasicFusion,
  researchAdvancedFusion,
} from '../../domain/fusion/fusionService';
import {
  V13_ADVANCED_FUSION_MAP,
  V13_BASIC_FUSION_MAP,
} from '../../domain/fusion/fusionRegistry';
import {
  V13_OFFICIAL_BUILD_PRESET_MAP,
  V13_OFFICIAL_BUILD_PRESETS,
} from '../../domain/loadout/buildPresets';
import {
  applyV13OfficialBuildPreset,
  previewV13DaoBuildEffects,
  setV13ActiveDaoBuild,
} from '../../domain/loadout/buildService';
import { V13_MAIN_OFFLINE_CAP_MS, V13_STAGE_CONFIG_MAP } from '../../domain/realmConfig';
import { checkV13MapContentGate } from '../../host/v13ContentIntegrationContract';
import {
  CH4_DF_S05_SUB_KEYS,
  CH4_EXPLORATION_NODES,
  CH4_MAP_MAP,
  CH4_NODE_MAP,
  type V13Ch4MapId,
} from './ch4ExplorationData';
import {
  CH4_HIDDEN_EVENT_MAP,
  CH4_MAIN_QUEST_MAP,
  CH4_REPEATABLE_EVENT_MAP,
  CH4_SIDE_QUEST_MAP,
} from './ch4QuestsAndEventsData';
import {
  CH4_APS_MIN_INTERVAL_SEC,
  CH4_BOSS_MAP,
  CH4_MAX_COMBAT_TICKS,
  CH4_MONSTER_MAP,
  type V13Ch4BossDef,
} from './ch4CombatData';
import {
  CH4_OPTIONAL_SINKS,
  CH4_T05_PREPARATION_REQUIRED_COST,
} from './ch4EconomyLedger';

export const CH4_MAX_SUPPRESSION_STACKS = 3 as const;
export const CH4_SUPPRESSION_PER_STACK_PENALTY = 0.12 as const;
export const CH4_OPEN_CAUSAL_BRANCH_IDS = Object.freeze(['CT-B01', 'CT-B02', 'CT-B03', 'CT-B04', 'CT-B05'] as const);
export const CH4_LOCKED_CAUSAL_BRANCH_IDS = Object.freeze(['CT-B06', 'CT-B07'] as const);

export interface Ch4ActionResult {
  readonly ok: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
  readonly state: Volume13State;
  readonly summary?: string;
}

export interface V13HostCombatDataflowTrace {
  readonly hasHostState: boolean;
  readonly hostRealmIndex: number;
  readonly r29InternalTier: number;
  readonly daoTraceInsight: number;
  readonly equippedItemIds: readonly string[];
  readonly activeSkillIds: readonly string[];
  readonly v12DerivedRaw: {
    readonly atk: number;
    readonly def: number;
    readonly maxHp: number;
    readonly combatPower: number;
  };
  readonly v13Stage: string;
  readonly v13StageMultipliers: {
    readonly atkMult: number;
    readonly defMult: number;
    readonly hpMult: number;
  };
  readonly preNormalization: {
    readonly atk: number;
    readonly def: number;
    readonly maxHp: number;
  };
  readonly normalizationFactors: {
    readonly hostAtkFactor: number;
    readonly hostDefFactor: number;
    readonly hostHpFactor: number;
  };
  readonly postNormalization: {
    readonly atk: number;
    readonly def: number;
    readonly maxHp: number;
  };
  readonly daoBuild: {
    readonly primaryDaoId: string | null;
    readonly secondaryDaoIds: readonly string[];
    readonly fusionId: string | null;
    readonly fusionSynergyPct: number;
    readonly daoLevelsCount: number;
    readonly authorityLevelsSum: number;
    readonly causalNodesUnlocked: number;
  };
}

export interface Ch4CombatPlayerPanel {
  readonly stage: 'T04';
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
  readonly suppressionStacks: number;
  readonly authorityIds: readonly string[];
  readonly dataflowTrace?: V13HostCombatDataflowTrace;
}

export interface Ch4CombatSimulationResult {
  readonly targetId: string;
  readonly targetName: string;
  readonly isBoss: boolean;
  readonly victory: boolean;
  readonly ticks: number;
  readonly durationSec: number;
  readonly playerRemainingHp: number;
  readonly targetRemainingHp: number;
  readonly effectiveAttackIntervalSec: number;
  readonly overflowDamageBonusPct: number;
  readonly phasesTriggered: readonly string[];
  readonly truncatedPhaseTransitions: number;
  readonly dao02TotalHealed: number;
  readonly dao03LowHpBonusTriggers: number;
  readonly dao03HealSuppressedTotal: number;
  readonly transientDaoSuppressionTicks: number;
  readonly averageDps: number;
  readonly buildSignature: string;
}

export interface Ch4PresetAvailability {
  readonly presetId: string;
  readonly name: string;
  readonly primaryDaoId: string;
  readonly secondaryDaoIds: readonly [string, string];
  readonly recommendedFusionId: string;
  readonly requiredAuthorityId: string | null;
  readonly status: 'READY' | 'BLOCKED_BY_DAO_LEVEL' | 'BLOCKED_BY_AUTHORITY';
  readonly reason: string;
}

export function createDefaultCh4ContentState(): V13Ch4ContentState {
  return {
    unlockedMapIds: ['XIII-13'],
    activeMapId: 'XIII-13',
    completedNodeIds: [],
    completedMainQuestIds: [],
    completedSideQuestIds: [],
    triggeredHiddenEventIds: [],
    repeatableEventCounts: {},
    defeatedMonsterCounts: {},
    defeatedBossCounts: {},
    optionalSinkPurchases: {},
    daoConstructInitialized: false,
    fusionSystemUnlockedInCh4: false,
    suppressionStackCount: 0,
    suppressionRecoveredCount: 0,
    daoEndTrialCompleted: false,
    dfS05SubItemsCompleted: [],
    t05PrepChecked: false,
    chapterClosed: false,
    lastOfflineSettledAt: 0,
    lastAutoExploreStrategy: 'mainline_first',
    recentLogs: [],
  };
}

export function ensureCh4ContentState(state: Volume13State): V13Ch4ContentState {
  return state.ch4Content ?? createDefaultCh4ContentState();
}

function appendLog(logs: string[], entry: string): string[] {
  const next = [...logs, entry];
  return next.length > 40 ? next.slice(next.length - 40) : next;
}

function addBigIntDecimal(a: string, b: string): string {
  try {
    return (BigInt(a || '0') + BigInt(b || '0')).toString();
  } catch {
    return a || '0';
  }
}

function hasPermissionAtLeast(current: Volume13State['authorityTier'], required: Volume13State['authorityTier']): boolean {
  return V13_PERMISSION_LEVELS.indexOf(current) >= V13_PERMISSION_LEVELS.indexOf(required);
}

function hasStageAtLeast(current: Volume13State['realmStage'], required: Volume13State['realmStage']): boolean {
  return V13_REALM_STAGES.indexOf(current) >= V13_REALM_STAGES.indexOf(required);
}

function checkCh4EntryGate(state: Volume13State): { ok: boolean; errorCode: string | null; errorDetail: string | null } {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked' };
  }
  if (!hasStageAtLeast(state.realmStage, 'T04')) {
    return { ok: false, errorCode: 'ERR_CH4_REQUIRES_T04', errorDetail: `Chapter 4 requires realmStage >= T04 (got ${state.realmStage})` };
  }
  if (!hasPermissionAtLeast(state.authorityTier, 'Q5')) {
    return { ok: false, errorCode: 'ERR_CH4_REQUIRES_Q5', errorDetail: `Chapter 4 requires permission >= Q5 (got ${state.authorityTier})` };
  }
  if (!state.ch3Content?.chapterClosed) {
    return { ok: false, errorCode: 'ERR_CH4_REQUIRES_CH3_CLOSED', errorDetail: 'Chapter 3 must be completed before entering Chapter 4' };
  }
  return { ok: true, errorCode: null, errorDetail: null };
}

export function enterCh4Map(
  state: Volume13State,
  req: {
    mapId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const mapGate = checkV13MapContentGate(req.mapId);
  if (!mapGate.allowed) {
    return {
      ok: false,
      errorCode: mapGate.errorCode ?? 'ERR_V13_CONTENT_NOT_OPEN',
      errorDetail: mapGate.reason ?? `Map ${req.mapId} is not open in CONTENT-04`,
      state,
    };
  }
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) {
    return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  }
  const mapDef = CH4_MAP_MAP[req.mapId as V13Ch4MapId];
  if (!mapDef) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_UNKNOWN_MAP',
      errorDetail: `Map ${req.mapId} is not a Chapter 4 official map (XIII-13..XIII-16)`,
      state,
    };
  }
  if (!hasPermissionAtLeast(state.authorityTier, mapDef.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_MAP_PERMISSION_NOT_MET',
      errorDetail: `Map ${mapDef.mapId} requires ${mapDef.requiredPermission} (current ${state.authorityTier})`,
      state,
    };
  }
  const ch4 = ensureCh4ContentState(state);
  if (mapDef.prerequisiteBossId && (ch4.defeatedBossCounts[mapDef.prerequisiteBossId] ?? 0) < 1) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_MAP_PREREQ_BOSS_NOT_DEFEATED',
      errorDetail: `Map ${mapDef.mapId} requires defeating ${mapDef.prerequisiteBossId} first`,
      state,
    };
  }

  const authSeal = mintV13DomainAuthSeal('ch4Engine', `CH4_ENTER_MAP:${mapDef.mapId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH4_ENTER_MAP:${mapDef.mapId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        if (!draft.ch4Content.unlockedMapIds.includes(mapDef.mapId)) {
          draft.ch4Content.unlockedMapIds.push(mapDef.mapId);
        }
        draft.ch4Content.activeMapId = mapDef.mapId;
        draft.worldExploration.currentMapId = mapDef.mapId;
        draft.ch4Content.recentLogs = appendLog(
          draft.ch4Content.recentLogs,
          `进入 ${mapDef.mapId}「${mapDef.name}」`
        );
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    summary: tx.ok ? `已进入 ${mapDef.mapId}「${mapDef.name}」` : undefined,
  };
}

export function exploreCh4Node(
  state: Volume13State,
  req: {
    nodeId: string;
    offlineMode?: boolean;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) {
    return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  }
  const node = CH4_NODE_MAP[req.nodeId];
  if (!node) {
    return { ok: false, errorCode: 'ERR_CH4_UNKNOWN_NODE', errorDetail: `Unknown Ch4 node ${req.nodeId}`, state };
  }
  if (req.offlineMode && node.onlineOnly) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_NODE_ONLINE_ONLY',
      errorDetail: `Node ${node.nodeId} (${node.name}) requires online confirmation`,
      state,
    };
  }
  if (!hasPermissionAtLeast(state.authorityTier, node.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_NODE_PERMISSION_NOT_MET',
      errorDetail: `Node ${node.nodeId} requires ${node.requiredPermission} (current ${state.authorityTier})`,
      state,
    };
  }
  const ch4 = ensureCh4ContentState(state);
  const mapDef = CH4_MAP_MAP[node.mapId];
  if (mapDef.prerequisiteBossId && (ch4.defeatedBossCounts[mapDef.prerequisiteBossId] ?? 0) < 1) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_MAP_PREREQ_BOSS_NOT_DEFEATED',
      errorDetail: `Map ${node.mapId} requires defeating ${mapDef.prerequisiteBossId} first`,
      state,
    };
  }
  if (node.prerequisiteNodeId && !ch4.completedNodeIds.includes(node.prerequisiteNodeId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_NODE_PREREQ_NOT_MET',
      errorDetail: `Node ${node.nodeId} requires completing ${node.prerequisiteNodeId} first`,
      state,
    };
  }
  if (ch4.completedNodeIds.includes(node.nodeId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_NODE_ALREADY_COMPLETED',
      errorDetail: `Node ${node.nodeId} is already completed`,
      state,
    };
  }

  const authSeal = mintV13DomainAuthSeal('ch4Engine', `CH4_EXPLORE_NODE:${node.nodeId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH4_EXPLORE_NODE:${node.nodeId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: node.firstClearDaoOrigin,
        primal_source: node.firstClearPrimalSource,
        void_essence: node.firstClearVoidEssence,
      },
      permanentClaim: { category: 'questOneTime', claimId: `CH4_NODE:${node.nodeId}` },
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        if (!draft.ch4Content.unlockedMapIds.includes(node.mapId)) {
          draft.ch4Content.unlockedMapIds.push(node.mapId);
        }
        draft.ch4Content.activeMapId = node.mapId;
        draft.worldExploration.currentMapId = node.mapId;
        draft.ch4Content.completedNodeIds.push(node.nodeId);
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
        if (node.dfS05SubKey && !draft.ch4Content.dfS05SubItemsCompleted.includes(node.dfS05SubKey)) {
          draft.ch4Content.dfS05SubItemsCompleted.push(node.dfS05SubKey);
        }
        // XIII-15 bounded recoverable suppression environment
        if (node.mapId === 'XIII-15') {
          if (node.nodeId === 'CH4_N35' || node.nodeId === 'CH4_N42') {
            if (draft.ch4Content.suppressionStackCount > 0) {
              draft.ch4Content.suppressionStackCount = 0;
              draft.ch4Content.suppressionRecoveredCount += 1;
            }
          } else if (node.kind === 'regular' || node.kind === 'mechanism') {
            draft.ch4Content.suppressionStackCount = Math.min(
              CH4_MAX_SUPPRESSION_STACKS,
              draft.ch4Content.suppressionStackCount + 1
            );
          }
        }
        draft.daoExp = addBigIntDecimal(draft.daoExp, node.firstClearDaoExp);
        draft.ch4Content.recentLogs = appendLog(
          draft.ch4Content.recentLogs,
          `探索 ${node.nodeId}「${node.name}」：道源+${node.firstClearDaoOrigin}、虚无精粹+${node.firstClearVoidEssence}`
        );
      },
    },
    req.persistenceAdapter,
    authSeal
  );

  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    summary: tx.ok ? `完成节点 ${node.nodeId}「${node.name}」` : undefined,
  };
}

export function completeCh4DaoConstructAndGrantQ6(
  state: Volume13State,
  req: {
    offlineMode?: boolean;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  if (req.offlineMode) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_Q6_ONLINE_ONLY',
      errorDetail: 'Q6 Dao construct ritual requires online confirmation',
      state,
    };
  }
  const ch4 = ensureCh4ContentState(state);
  if (!ch4.completedNodeIds.includes('CH4_N06')) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_Q6_NODE_REQUIRED',
      errorDetail: 'Must complete CH4_N06 (大道构筑仪坛) before Q6 authorization',
      state,
    };
  }
  if (ch4.daoConstructInitialized && hasPermissionAtLeast(state.authorityTier, 'Q6')) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_Q6_ALREADY_GRANTED',
      errorDetail: 'Q6 Dao construct is already initialized',
      state,
    };
  }

  let cur = state;
  if (!hasPermissionAtLeast(cur.authorityTier, 'Q6')) {
    const completionId = `COMP_Q6_${req.txId}`;
    const issuerSeal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
    const rec = recordV13EventCompletion(cur, {
      eventId: 'EVT_V13_Q6_XIII13_DAO_CONSTRUCT',
      completionId,
      txId: `${req.txId}:rec`,
      timestamp: req.timestamp,
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: 'SYSTEM_XIII13_DAO_CONSTRUCT',
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      persistenceAdapter: req.persistenceAdapter,
      issuerSeal,
    });
    if (!rec.ok && rec.errorCode !== 'ERR_V13_COMPLETION_ALREADY_RECORDED') {
      return { ok: false, errorCode: rec.errorCode, errorDetail: rec.errorDetail, state };
    }
    cur = rec.state;

    const perm = grantV13Permission(cur, {
      targetPermission: 'Q6',
      sourceEventId: 'EVT_V13_Q6_XIII13_DAO_CONSTRUCT',
      completionVoucher: 'VOUCHER:Q6:XIII13_DAO_CONSTRUCT',
      completionId,
      txId: `${req.txId}:q6`,
      timestamp: req.timestamp + 1,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!perm.ok) {
      return { ok: false, errorCode: perm.errorCode, errorDetail: perm.errorDetail, state: cur };
    }
    cur = perm.state;
  }

  // Record initial insight on all 9 Daos & mark daoConstructInitialized
  for (let i = 0; i < V13_NINE_DAOS.length; i++) {
    const dao = V13_NINE_DAOS[i];
    if ((cur.daosAndFusions.daoInsights?.[dao.daoId] ?? 0) < 100) {
      const ins = recordV13DaoInsight(cur, {
        daoId: dao.daoId,
        insightGain: 100,
        txId: `${req.txId}:ins:${dao.daoId}`,
        timestamp: req.timestamp + 2 + i,
        persistenceAdapter: req.persistenceAdapter,
      });
      if (ins.ok) cur = ins.state;
    }
  }

  const authSeal = mintV13DomainAuthSeal('ch4Engine', 'CH4_INIT_DAO_CONSTRUCT', false);
  const mark = executeV13Transaction(
    cur,
    {
      txId: `${req.txId}:mark`,
      actionType: 'CH4_INIT_DAO_CONSTRUCT',
      timestamp: req.timestamp + 20,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_ADVANCE'],
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        draft.ch4Content.daoConstructInitialized = true;
        draft.ch4Content.recentLogs = appendLog(
          draft.ch4Content.recentLogs,
          '完成大道构筑仪坛：获得 Q6 权限，正式开放九大道主副构筑与因果树 CT-B04'
        );
      },
    },
    req.persistenceAdapter,
    authSeal
  );

  return {
    ok: mark.ok,
    errorCode: mark.errorCode,
    errorDetail: mark.errorDetail,
    state: mark.state,
    summary: mark.ok ? '已取得 Q6 权限并开放九大道构筑与 CT-B04' : undefined,
  };
}

export function unlockCh4FusionHall(
  state: Volume13State,
  req: {
    offlineMode?: boolean;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  if (req.offlineMode) {
    return { ok: false, errorCode: 'ERR_CH4_FUSION_UNLOCK_ONLINE_ONLY', errorDetail: 'Fusion hall unlock requires online confirmation', state };
  }
  if (!hasPermissionAtLeast(state.authorityTier, 'Q6')) {
    return { ok: false, errorCode: 'ERR_CH4_REQUIRES_Q6', errorDetail: 'Fusion hall requires Q6', state };
  }
  const ch4 = ensureCh4ContentState(state);
  if (!ch4.completedNodeIds.includes('CH4_N22')) {
    return { ok: false, errorCode: 'ERR_CH4_FUSION_NODE_REQUIRED', errorDetail: 'Must explore CH4_N22 (三千大道融合台) first', state };
  }
  if (ch4.fusionSystemUnlockedInCh4) {
    return { ok: false, errorCode: 'ERR_CH4_FUSION_ALREADY_UNLOCKED', errorDetail: 'Fusion hall is already unlocked', state };
  }

  const authSeal = mintV13DomainAuthSeal('ch4Engine', 'CH4_UNLOCK_FUSION_HALL', false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'CH4_UNLOCK_FUSION_HALL',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_FUSION_RESEARCH'],
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        draft.ch4Content.fusionSystemUnlockedInCh4 = true;
        draft.ch4Content.recentLogs = appendLog(
          draft.ch4Content.recentLogs,
          '激活三千大道融合台：正式开放 36 基础融合与 12 进阶融合（Q7）研究'
        );
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    summary: tx.ok ? '已激活三千大道融合台' : undefined,
  };
}

export function applyCh4DaoSuppression(
  state: Volume13State,
  req: {
    stacks?: number;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const add = Math.max(1, Math.min(CH4_MAX_SUPPRESSION_STACKS, Math.floor(req.stacks ?? 1)));
  const authSeal = mintV13DomainAuthSeal('ch4Engine', 'CH4_APPLY_SUPPRESSION', false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'CH4_APPLY_SUPPRESSION',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        draft.ch4Content.suppressionStackCount = Math.min(
          CH4_MAX_SUPPRESSION_STACKS,
          draft.ch4Content.suppressionStackCount + add
        );
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    summary: tx.ok ? `无道压制层数更新为 ${tx.state.ch4Content?.suppressionStackCount ?? 0}/${CH4_MAX_SUPPRESSION_STACKS}` : undefined,
  };
}

export function recoverCh4DaoSuppression(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const authSeal = mintV13DomainAuthSeal('ch4Engine', 'CH4_RECOVER_SUPPRESSION', false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'CH4_RECOVER_SUPPRESSION',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        draft.ch4Content.suppressionStackCount = 0;
        draft.ch4Content.suppressionRecoveredCount += 1;
        draft.ch4Content.recentLogs = appendLog(
          draft.ch4Content.recentLogs,
          '无道压制已完全净化恢复（0/3 层）'
        );
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    summary: tx.ok ? '无道压制已完全恢复' : undefined,
  };
}

export function completeCh4SuppressionTrialAndGrantAuth01A2(
  state: Volume13State,
  req: {
    offlineMode?: boolean;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  if (req.offlineMode) {
    return { ok: false, errorCode: 'ERR_CH4_AUTH01_A2_ONLINE_ONLY', errorDetail: 'AUTH-01 A2 trial requires online confirmation', state };
  }
  const ch4 = ensureCh4ContentState(state);
  if (!ch4.completedNodeIds.includes('CH4_N38')) {
    return { ok: false, errorCode: 'ERR_CH4_AUTH01_A2_NODE_REQUIRED', errorDetail: 'Must complete CH4_N38 (无道压制试炼坛) first', state };
  }
  let cur = state;
  if ((cur.ch4Content?.suppressionStackCount ?? 0) > 0) {
    const recSup = recoverCh4DaoSuppression(cur, {
      txId: `${req.txId}:recover`,
      timestamp: req.timestamp,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (recSup.ok) cur = recSup.state;
  }

  const qual = grantV13AuthorityQualificationTier(cur, {
    authorityId: 'AUTH-01',
    tier: 2,
    sourceEventId: 'EVT_V13_CH4_AUTH01_A2_TRIAL',
    txId: `${req.txId}:a2`,
    timestamp: req.timestamp + 2,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!qual.ok && qual.errorCode !== 'ERR_V13_AUTH_QUAL_ALREADY_GRANTED') {
    return { ok: false, errorCode: qual.errorCode, errorDetail: qual.errorDetail, state: cur };
  }
  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: qual.state,
    summary: '已通过无道压制试炼，取得斩道(AUTH-01) A2 研究资格（不自动赠送等级）',
  };
}

export function completeCh4DaoEndTrialAndGrantQ7(
  state: Volume13State,
  req: {
    offlineMode?: boolean;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  if (req.offlineMode) {
    return { ok: false, errorCode: 'ERR_CH4_Q7_ONLINE_ONLY', errorDetail: 'Q7 Dao End trial requires online confirmation', state };
  }
  const ch4 = ensureCh4ContentState(state);
  if (!ch4.completedNodeIds.includes('CH4_N54')) {
    return { ok: false, errorCode: 'ERR_CH4_Q7_NODE_REQUIRED', errorDetail: 'Must complete CH4_N54 (大道终焉试炼坛) first', state };
  }
  if ((ch4.defeatedBossCounts['RB12'] ?? 0) < 1) {
    return { ok: false, errorCode: 'ERR_CH4_Q7_REQUIRES_RB12', errorDetail: 'Must defeat RB12 before Q7 trial', state };
  }

  let cur = state;
  if (!hasPermissionAtLeast(cur.authorityTier, 'Q7')) {
    const completionId = `COMP_Q7_${req.txId}`;
    const q7Seal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
    const recQ7 = recordV13EventCompletion(cur, {
      eventId: 'EVT_V13_Q7_XIII16_DAO_TRIAL',
      completionId,
      txId: `${req.txId}:rec_q7`,
      timestamp: req.timestamp,
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: 'TRIAL_XIII16_DAO',
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      persistenceAdapter: req.persistenceAdapter,
      issuerSeal: q7Seal,
    });
    if (!recQ7.ok && recQ7.errorCode !== 'ERR_V13_COMPLETION_ALREADY_RECORDED') {
      return { ok: false, errorCode: recQ7.errorCode, errorDetail: recQ7.errorDetail, state: cur };
    }
    cur = recQ7.state;

    const perm = grantV13Permission(cur, {
      targetPermission: 'Q7',
      sourceEventId: 'EVT_V13_Q7_XIII16_DAO_TRIAL',
      completionVoucher: 'VOUCHER:Q7:XIII16_DAO_TRIAL',
      completionId,
      txId: `${req.txId}:q7`,
      timestamp: req.timestamp + 1,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!perm.ok) {
      return { ok: false, errorCode: perm.errorCode, errorDetail: perm.errorDetail, state: cur };
    }
    cur = perm.state;
  }

  // Grant AUTH-01 A4 qualification per D44 formal table (XIII-16 / Q7)
  const a4Seal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
  const recA4 = recordV13EventCompletion(cur, {
    eventId: 'EVT_V13_CH4_AUTH01_A4_TRIAL',
    completionId: `COMP_CH4_AUTH01_A4_${req.txId}`,
    txId: `${req.txId}:rec_a4`,
    timestamp: req.timestamp + 2,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-16',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    persistenceAdapter: req.persistenceAdapter,
    issuerSeal: a4Seal,
  });
  if (recA4.ok) cur = recA4.state;

  const qualA4 = grantV13AuthorityQualificationTier(cur, {
    authorityId: 'AUTH-01',
    tier: 4,
    sourceEventId: 'EVT_V13_CH4_AUTH01_A4_TRIAL',
    txId: `${req.txId}:a4`,
    timestamp: req.timestamp + 3,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!qualA4.ok && qualA4.errorCode !== 'ERR_V13_AUTH_QUAL_ALREADY_GRANTED') {
    return { ok: false, errorCode: qualA4.errorCode, errorDetail: qualA4.errorDetail, state: cur };
  }
  cur = qualA4.state;

  const authSeal = mintV13DomainAuthSeal('ch4Engine', 'CH4_MARK_DAO_END_TRIAL', false);
  const mark = executeV13Transaction(
    cur,
    {
      txId: `${req.txId}:mark`,
      actionType: 'CH4_MARK_DAO_END_TRIAL',
      timestamp: req.timestamp + 4,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        draft.ch4Content.daoEndTrialCompleted = true;
        draft.ch4Content.recentLogs = appendLog(
          draft.ch4Content.recentLogs,
          '完成大道终焉试炼：获得 Q7 权限与斩道(AUTH-01) A4 研究资格'
        );
      },
    },
    req.persistenceAdapter,
    authSeal
  );

  return {
    ok: mark.ok,
    errorCode: mark.errorCode,
    errorDetail: mark.errorDetail,
    state: mark.state,
    summary: mark.ok ? '已取得 Q7 权限与斩道(AUTH-01) A4 研究资格' : undefined,
  };
}

export function advanceCh4ProofP01(
  state: Volume13State,
  req: {
    targetState: 'S1' | 'S2';
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch4 = ensureCh4ContentState(state);
  if (req.targetState === 'S1') {
    if (!ch4.daoConstructInitialized || !ch4.completedNodeIds.includes('CH4_N53')) {
      return {
        ok: false,
        errorCode: 'ERR_CH4_P01_S1_PREREQ',
        errorDetail: 'P01 S1 requires Dao construct initialized and CH4_N53 (大道证明祭坛) explored',
        state,
      };
    }
  } else {
    if (!hasPermissionAtLeast(state.authorityTier, 'Q7') || !ch4.daoEndTrialCompleted) {
      return {
        ok: false,
        errorCode: 'ERR_CH4_P01_S2_PREREQ',
        errorDetail: 'P01 S2 requires Q7 permission and XIII-16 Dao End trial completion',
        state,
      };
    }
  }

  const eventId = req.targetState === 'S1' ? 'EVT_PROOF_P01_S1' : 'EVT_PROOF_P01_S2';
  const completionId = `COMP_${eventId}_${req.txId}`;
  const seal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
  const rec = recordV13EventCompletion(state, {
    eventId,
    completionId,
    txId: `${req.txId}:rec`,
    timestamp: req.timestamp,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-16',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    persistenceAdapter: req.persistenceAdapter,
    issuerSeal: seal,
  });
  if (!rec.ok && rec.errorCode !== 'ERR_V13_COMPLETION_ALREADY_RECORDED') {
    return { ok: false, errorCode: rec.errorCode, errorDetail: rec.errorDetail, state };
  }

  const adv = advanceV13ProofState(rec.state, {
    proofId: 'P01',
    targetState: req.targetState,
    sourceEventId: eventId,
    completionVoucher: `VOUCHER:PROOF:P01:${req.targetState}:XIII-16`,
    completionId,
    txId: `${req.txId}:adv`,
    timestamp: req.timestamp + 1,
    persistenceAdapter: req.persistenceAdapter,
  });
  return {
    ok: adv.ok,
    errorCode: adv.errorCode,
    errorDetail: adv.errorDetail,
    state: adv.state,
    summary: adv.ok ? `大道证明 P01 已推进至 ${req.targetState}` : undefined,
  };
}

export function claimCh4DaoFruitDfS05(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch4 = ensureCh4ContentState(state);
  const missingSubs = CH4_DF_S05_SUB_KEYS.filter((k) => !ch4.dfS05SubItemsCompleted.includes(k));
  if (missingSubs.length > 0) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_DFS05_SUB_ITEMS_INCOMPLETE',
      errorDetail: `DF_S05 requires all 4 map marks (${missingSubs.join(', ')})`,
      state,
    };
  }
  if ((ch4.defeatedBossCounts['CB04'] ?? 0) < 1) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_DFS05_REQUIRES_CB04',
      errorDetail: 'DF_S05 requires defeating CB04 first',
      state,
    };
  }
  if (state.authoritiesAndProofs.proofStates['P01'] !== 'S2') {
    return {
      ok: false,
      errorCode: 'ERR_CH4_DFS05_REQUIRES_P01_S2',
      errorDetail: `DF_S05 requires P01=S2 (current ${state.authoritiesAndProofs.proofStates['P01'] ?? 'S0'})`,
      state,
    };
  }

  const completionId = `COMP_DF_S05_${req.txId}`;
  const seal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
  const rec = recordV13EventCompletion(state, {
    eventId: 'DF_S05',
    completionId,
    txId: `${req.txId}:rec`,
    timestamp: req.timestamp,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-13~17',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    persistenceAdapter: req.persistenceAdapter,
    issuerSeal: seal,
  });
  if (!rec.ok && rec.errorCode !== 'ERR_V13_COMPLETION_ALREADY_RECORDED') {
    return { ok: false, errorCode: rec.errorCode, errorDetail: rec.errorDetail, state };
  }

  const grant = grantV13DaoFruit(rec.state, {
    sourceId: 'DF_S05',
    amount: 28,
    completionVoucher: 'VOUCHER:DF_S05:XIII-13~17',
    completionId,
    txId: `${req.txId}:df`,
    timestamp: req.timestamp + 1,
    persistenceAdapter: req.persistenceAdapter,
  });
  return {
    ok: grant.ok,
    errorCode: grant.errorCode,
    errorDetail: grant.errorDetail,
    state: grant.state,
    summary: grant.ok ? `领取 DF_S05 道果 +28（累计 ${grant.state.daoFruit}）` : undefined,
  };
}

export function inspectCh4T05Preparation(state: Volume13State, hostCopper = 0) {
  const req = CH4_T05_PREPARATION_REQUIRED_COST;
  const daoOriginReady = state.currencies.dao_origin >= req.dao_origin;
  const primalReady = state.currencies.primal_source >= req.primal_source;
  const voidReady = state.currencies.void_essence >= req.void_essence;
  const copperReady = hostCopper >= req.copperFee;
  const daoFruitReady = state.daoFruit >= req.daoFruitRequired;
  const permissionReady = hasPermissionAtLeast(state.authorityTier, req.requiredPermission);
  const proofsReady =
    state.authoritiesAndProofs.proofStates['P01'] === 'S2' &&
    state.authoritiesAndProofs.proofStates['P02'] === 'S2' &&
    state.authoritiesAndProofs.proofStates['P03'] === 'S2';

  return Object.freeze({
    currentRealmStage: state.realmStage,
    targetFutureStage: 'T05' as const,
    breakthroughAllowedInContent04: false as const,
    blockedReasonCode: 'ERR_CH4_T05_BLOCKED_UNTIL_CONTENT_05' as const,
    required: req,
    actual: Object.freeze({
      dao_origin: state.currencies.dao_origin,
      primal_source: state.currencies.primal_source,
      void_essence: state.currencies.void_essence,
      copper: hostCopper,
      daoFruitCount: state.daoFruit,
      authorityTier: state.authorityTier,
      proofs: {
        P01: state.authoritiesAndProofs.proofStates['P01'],
        P02: state.authoritiesAndProofs.proofStates['P02'],
        P03: state.authoritiesAndProofs.proofStates['P03'],
      },
    }),
    checks: Object.freeze({
      daoOriginReady,
      primalReady,
      voidReady,
      copperReady,
      daoFruitReady,
      permissionReady,
      proofsReady,
    }),
    prefixReadyForContent05:
      daoOriginReady && primalReady && voidReady && copperReady && daoFruitReady && permissionReady && proofsReady,
  });
}

export function attemptCh4BreakthroughT05(state: Volume13State): Ch4ActionResult {
  return {
    ok: false,
    errorCode: 'ERR_CH4_T05_BLOCKED_UNTIL_CONTENT_05',
    errorDetail: 'T05 breakthrough is strictly sealed in Stage XIII-CONTENT-04 and opens in CONTENT-05 (XIII-17..20)',
    state,
  };
}

export function evaluateCh4PresetAvailability(state: Volume13State, presetId: string): Ch4PresetAvailability {
  const preset = V13_OFFICIAL_BUILD_PRESET_MAP[presetId];
  if (!preset) {
    return {
      presetId,
      name: '未知流派',
      primaryDaoId: '',
      secondaryDaoIds: ['', ''],
      recommendedFusionId: '',
      requiredAuthorityId: null,
      status: 'BLOCKED_BY_DAO_LEVEL',
      reason: `Unknown preset ${presetId}`,
    };
  }
  // BP-05 (真我永恒) & BP-06 (万道归一) have endgame authority synergies (AUTH-05/AUTH-07) not yet open in Ch4
  const endgameAuthorityMap: Record<string, string | null> = {
    'BP-01': null,
    'BP-02': null,
    'BP-03': null,
    'BP-04': null,
    'BP-05': 'AUTH-05',
    'BP-06': 'AUTH-07',
  };
  const reqAuth = endgameAuthorityMap[preset.presetId] ?? null;
  if (reqAuth && !(state.authoritiesAndProofs.unlockedAuthorities ?? []).includes(reqAuth)) {
    return {
      ...preset,
      requiredAuthorityId: reqAuth,
      status: 'BLOCKED_BY_AUTHORITY',
      reason: `完整权能联动需 ${reqAuth}（第五/六篇开放）；当前尚未解锁该权能`,
    };
  }
  const daos = [preset.primaryDaoId, ...preset.secondaryDaoIds];
  const missingDaos = daos.filter((id) => (state.daosAndFusions.daoLevels[id] ?? 0) < 1);
  if (missingDaos.length > 0) {
    return {
      ...preset,
      requiredAuthorityId: reqAuth,
      status: 'BLOCKED_BY_DAO_LEVEL',
      reason: `需先修习 ${missingDaos.join('、')} 至 D1`,
    };
  }
  return {
    ...preset,
    requiredAuthorityId: reqAuth,
    status: 'READY',
    reason: '已满足当前篇章全部前置条件',
  };
}

export function upgradeCh4Dao(
  state: Volume13State,
  req: {
    daoId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    hostState?: GameState;
  }
): Ch4ActionResult {
  const res = upgradeV13DaoLevel(state, req);
  return {
    ok: res.ok,
    errorCode: res.errorCode,
    errorDetail: res.errorDetail,
    state: res.state,
    summary: res.ok ? `${req.daoId} 已提升至 D${res.state.daosAndFusions.daoLevels[req.daoId]}` : undefined,
  };
}

export function configureCh4DaoBuild(
  state: Volume13State,
  req: {
    build: V13ActiveDaoBuild;
    inCombat?: boolean;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const res = setV13ActiveDaoBuild(state, req);
  return {
    ok: res.ok,
    errorCode: res.errorCode,
    errorDetail: res.errorDetail,
    state: res.state,
    summary: res.ok ? `已切换大道构筑（主道 ${req.build.primaryDaoId ?? '无'}）` : undefined,
  };
}

export function applyCh4BuildPreset(
  state: Volume13State,
  req: {
    presetId: string;
    equipFusionIfUnlocked?: boolean;
    requireFullAuthoritySynergy?: boolean;
    inCombat?: boolean;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const avail = evaluateCh4PresetAvailability(state, req.presetId);
  if (req.requireFullAuthoritySynergy && avail.status === 'BLOCKED_BY_AUTHORITY') {
    return {
      ok: false,
      errorCode: 'ERR_CH4_PRESET_BLOCKED_BY_AUTHORITY',
      errorDetail: avail.reason,
      state,
    };
  }
  const res = applyV13OfficialBuildPreset(state, {
    presetId: req.presetId,
    equipFusionIfUnlocked: req.equipFusionIfUnlocked,
    inCombat: req.inCombat,
    txId: req.txId,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  return {
    ok: res.ok,
    errorCode: res.errorCode,
    errorDetail: res.errorDetail,
    state: res.state,
    summary: res.ok ? `已应用构筑预设 ${req.presetId}「${avail.name}」` : undefined,
  };
}

export function researchCh4BasicFusion(
  state: Volume13State,
  req: {
    daoA: string;
    daoB: string;
    targetTier: 1 | 2 | 3;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    hostState?: GameState;
  }
): Ch4ActionResult {
  const res = discoverAndResearchBasicFusion(state, req);
  return {
    ok: res.ok,
    errorCode: res.errorCode,
    errorDetail: res.errorDetail,
    state: res.state,
    summary: res.ok ? `基础融合 ${res.fusionId} 推演至 Tier ${req.targetTier}` : undefined,
  };
}

export function researchCh4AdvancedFusion(
  state: Volume13State,
  req: {
    advancedFusionId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    hostState?: GameState;
  }
): Ch4ActionResult {
  const res = researchAdvancedFusion(state, req);
  return {
    ok: res.ok,
    errorCode: res.errorCode,
    errorDetail: res.errorDetail,
    state: res.state,
    summary: res.ok ? `进阶融合 ${res.fusionId} 推演完成` : undefined,
  };
}

export function completeCh4MainQuest(
  state: Volume13State,
  req: {
    questId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const q = CH4_MAIN_QUEST_MAP[req.questId];
  if (!q) return { ok: false, errorCode: 'ERR_CH4_UNKNOWN_MAIN_QUEST', errorDetail: `Unknown quest ${req.questId}`, state };
  const ch4 = ensureCh4ContentState(state);
  if (ch4.completedMainQuestIds.includes(q.questId)) {
    return { ok: false, errorCode: 'ERR_CH4_MAIN_QUEST_ALREADY_COMPLETED', errorDetail: `${q.questId} already completed`, state };
  }
  if (q.prerequisiteQuestId && !ch4.completedMainQuestIds.includes(q.prerequisiteQuestId)) {
    return { ok: false, errorCode: 'ERR_CH4_MAIN_QUEST_PREREQ', errorDetail: `Requires ${q.prerequisiteQuestId}`, state };
  }
  const missingNodes = q.requiredNodeIds.filter((nid) => !ch4.completedNodeIds.includes(nid));
  if (missingNodes.length > 0) {
    return { ok: false, errorCode: 'ERR_CH4_MAIN_QUEST_NODES', errorDetail: `Missing nodes: ${missingNodes.join(', ')}`, state };
  }
  if (q.requiredBossId && (ch4.defeatedBossCounts[q.requiredBossId] ?? 0) < 1) {
    return { ok: false, errorCode: 'ERR_CH4_MAIN_QUEST_BOSS', errorDetail: `Must defeat ${q.requiredBossId}`, state };
  }
  if (q.requiredPermission && !hasPermissionAtLeast(state.authorityTier, q.requiredPermission)) {
    return { ok: false, errorCode: 'ERR_CH4_MAIN_QUEST_PERMISSION', errorDetail: `Requires ${q.requiredPermission}`, state };
  }
  if (q.requiredProofP01State && state.authoritiesAndProofs.proofStates['P01'] !== q.requiredProofP01State) {
    return { ok: false, errorCode: 'ERR_CH4_MAIN_QUEST_PROOF', errorDetail: `Requires P01=${q.requiredProofP01State}`, state };
  }
  if (q.requiredDaoFruit && state.daoFruit < q.requiredDaoFruit) {
    return { ok: false, errorCode: 'ERR_CH4_MAIN_QUEST_DAO_FRUIT', errorDetail: `Requires daoFruit >= ${q.requiredDaoFruit}`, state };
  }

  const authSeal = mintV13DomainAuthSeal('ch4Engine', `CH4_MAIN_QUEST:${q.questId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH4_MAIN_QUEST:${q.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: q.rewardDaoOrigin,
        primal_source: q.rewardPrimalSource,
        void_essence: q.rewardVoidEssence,
      },
      permanentClaim: { category: 'questOneTime', claimId: `MQ:${q.questId}` },
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        draft.ch4Content.completedMainQuestIds.push(q.questId);
        if (q.unlocksMapId && !draft.ch4Content.unlockedMapIds.includes(q.unlocksMapId)) {
          draft.ch4Content.unlockedMapIds.push(q.unlocksMapId);
        }
        if (q.questId === 'CH4_MQ_08') {
          draft.ch4Content.chapterClosed = true;
          draft.ch4Content.t05PrepChecked = true;
        }
        draft.daoExp = addBigIntDecimal(draft.daoExp, q.rewardDaoExp);
        draft.ch4Content.recentLogs = appendLog(
          draft.ch4Content.recentLogs,
          `完成主线 ${q.questId}「${q.title}」`
        );
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    summary: tx.ok ? `完成主线 ${q.questId}「${q.title}」` : undefined,
  };
}

export function completeCh4SideQuest(
  state: Volume13State,
  req: {
    questId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const sq = CH4_SIDE_QUEST_MAP[req.questId];
  if (!sq) return { ok: false, errorCode: 'ERR_CH4_UNKNOWN_SIDE_QUEST', errorDetail: `Unknown side quest ${req.questId}`, state };
  const ch4 = ensureCh4ContentState(state);
  if (ch4.completedSideQuestIds.includes(sq.questId)) {
    return { ok: false, errorCode: 'ERR_CH4_SIDE_QUEST_ALREADY_COMPLETED', errorDetail: `${sq.questId} already completed`, state };
  }
  if (!ch4.completedNodeIds.includes(sq.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH4_SIDE_QUEST_NODE', errorDetail: `Requires ${sq.requiredNodeId}`, state };
  }

  const authSeal = mintV13DomainAuthSeal('ch4Engine', `CH4_SIDE_QUEST:${sq.questId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH4_SIDE_QUEST:${sq.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: sq.rewardDaoOrigin,
        primal_source: sq.rewardPrimalSource,
        void_essence: sq.rewardVoidEssence,
      },
      permanentClaim: { category: 'questOneTime', claimId: `SQ:${sq.questId}` },
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        draft.ch4Content.completedSideQuestIds.push(sq.questId);
        draft.daoExp = addBigIntDecimal(draft.daoExp, sq.rewardDaoExp);
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    summary: tx.ok ? `完成支线 ${sq.questId}「${sq.title}」` : undefined,
  };
}

export function triggerCh4HiddenEvent(
  state: Volume13State,
  req: {
    eventId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const he = CH4_HIDDEN_EVENT_MAP[req.eventId];
  if (!he) return { ok: false, errorCode: 'ERR_CH4_UNKNOWN_HIDDEN_EVENT', errorDetail: `Unknown hidden event ${req.eventId}`, state };
  const ch4 = ensureCh4ContentState(state);
  if (ch4.triggeredHiddenEventIds.includes(he.eventId)) {
    return { ok: false, errorCode: 'ERR_CH4_HIDDEN_EVENT_ALREADY_TRIGGERED', errorDetail: `${he.eventId} already triggered`, state };
  }
  if (!ch4.completedNodeIds.includes(he.requiredHiddenNodeId)) {
    return { ok: false, errorCode: 'ERR_CH4_HIDDEN_EVENT_NODE', errorDetail: `Requires ${he.requiredHiddenNodeId}`, state };
  }

  const authSeal = mintV13DomainAuthSeal('ch4Engine', `CH4_HIDDEN_EVENT:${he.eventId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH4_HIDDEN_EVENT:${he.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: he.rewardDaoOrigin,
        primal_source: he.rewardPrimalSource,
        void_essence: he.rewardVoidEssence,
      },
      permanentClaim: { category: 'questOneTime', claimId: `HE:${he.eventId}` },
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        draft.ch4Content.triggeredHiddenEventIds.push(he.eventId);
        draft.daoExp = addBigIntDecimal(draft.daoExp, he.rewardDaoExp);
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    summary: tx.ok ? `触发隐藏事件 ${he.eventId}「${he.title}」` : undefined,
  };
}

export function runCh4RepeatableEvent(
  state: Volume13State,
  req: {
    eventId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const re = CH4_REPEATABLE_EVENT_MAP[req.eventId];
  if (!re) return { ok: false, errorCode: 'ERR_CH4_UNKNOWN_REPEATABLE_EVENT', errorDetail: `Unknown repeatable event ${req.eventId}`, state };
  const ch4 = ensureCh4ContentState(state);
  if (!ch4.completedNodeIds.includes(re.requiredRepeatableNodeId)) {
    return { ok: false, errorCode: 'ERR_CH4_REPEATABLE_EVENT_NODE', errorDetail: `Requires ${re.requiredRepeatableNodeId}`, state };
  }

  const authSeal = mintV13DomainAuthSeal('ch4Engine', `CH4_REPEATABLE_EVENT:${re.eventId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH4_REPEATABLE_EVENT:${re.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: re.rewardDaoOrigin,
        void_essence: re.rewardVoidEssence,
      },
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        draft.ch4Content.repeatableEventCounts[re.eventId] =
          (draft.ch4Content.repeatableEventCounts[re.eventId] ?? 0) + 1;
        draft.daoExp = addBigIntDecimal(draft.daoExp, re.rewardDaoExp);
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    summary: tx.ok ? `完成重复事件 ${re.eventId}「${re.title}」` : undefined,
  };
}

export function purchaseCh4OptionalSink(
  state: Volume13State,
  req: {
    sinkId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const sink = CH4_OPTIONAL_SINKS.find((s) => s.sinkId === req.sinkId);
  if (!sink) return { ok: false, errorCode: 'ERR_CH4_UNKNOWN_SINK', errorDetail: `Unknown sink ${req.sinkId}`, state };
  if ((ensureCh4ContentState(state).optionalSinkPurchases[sink.sinkId] ?? 0) >= 1) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_SINK_ALREADY_PURCHASED',
      errorDetail: `Optional sink ${sink.sinkId} has already been purchased`,
      state,
    };
  }

  const authSeal = mintV13DomainAuthSeal('ch4Engine', `CH4_SINK:${sink.sinkId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH4_SINK:${sink.sinkId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      costs: {
        dao_origin: sink.costDaoOrigin,
        primal_source: sink.costPrimalSource,
        void_essence: sink.costVoidEssence,
      },
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        draft.ch4Content.optionalSinkPurchases[sink.sinkId] =
          (draft.ch4Content.optionalSinkPurchases[sink.sinkId] ?? 0) + 1;
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    summary: tx.ok ? `已兑换可选收藏「${sink.name}」` : undefined,
  };
}

export function extractV13HostCombatDataflow(
  hostState: GameState | null | undefined,
  v13State: Volume13State
): {
  readonly trace: Omit<V13HostCombatDataflowTrace, 'postNormalization' | 'daoBuild'>;
  readonly hostAtkFactor: number;
  readonly hostDefFactor: number;
  readonly hostHpFactor: number;
} {
  const stageCfg = V13_STAGE_CONFIG_MAP[v13State.realmStage] ?? V13_STAGE_CONFIG_MAP.T04;
  if (!hostState) {
    return {
      trace: {
        hasHostState: false,
        hostRealmIndex: 0,
        r29InternalTier: 0,
        daoTraceInsight: 0,
        equippedItemIds: [],
        activeSkillIds: [],
        v12DerivedRaw: { atk: 0, def: 0, maxHp: 0, combatPower: 0 },
        v13Stage: v13State.realmStage,
        v13StageMultipliers: { atkMult: stageCfg.atkMult, defMult: stageCfg.defMult, hpMult: stageCfg.hpMult },
        preNormalization: { atk: 0, def: 0, maxHp: 0 },
        normalizationFactors: { hostAtkFactor: 1, hostDefFactor: 1, hostHpFactor: 1 },
      },
      hostAtkFactor: 1,
      hostDefFactor: 1,
      hostHpFactor: 1,
    };
  }

  const derived = computeDerivedStats(hostState);
  const rawAtk = Number.isFinite(derived.atk) ? Math.max(1, derived.atk) : 1;
  const rawDef = Number.isFinite(derived.def) ? Math.max(1, derived.def) : 1;
  const rawMaxHp = Number.isFinite(derived.maxHp) ? Math.max(1, derived.maxHp) : 1;
  const rawPower = Number.isFinite(derived.combatPower) ? Math.max(1, derived.combatPower) : 1;

  const equippedItemIds = Object.values(hostState.equipment ?? {})
    .filter((item): item is NonNullable<typeof item> => Boolean(item && typeof item === 'object' && ('itemId' in item || 'id' in item)))
    .map((item) => String((item as { itemId?: string; id?: string }).itemId ?? (item as { id?: string }).id))
    .filter(Boolean)
    .sort();
  const rawSkills: string[] = [
    ...(Array.isArray((hostState as { equippedSkills?: string[] }).equippedSkills)
      ? (hostState as { equippedSkills?: string[] }).equippedSkills!
      : []),
    ...(Array.isArray((hostState as { activeSkills?: string[] }).activeSkills)
      ? (hostState as { activeSkills?: string[] }).activeSkills!
      : []),
    ...(Array.isArray((hostState as { learnedTechniques?: string[] }).learnedTechniques)
      ? (hostState as { learnedTechniques?: string[] }).learnedTechniques!
      : []),
    ...Object.keys((hostState as { skillLevels?: Record<string, number> }).skillLevels ?? {}),
  ];
  const activeSkillIds = Array.from(new Set(rawSkills.filter(Boolean))).slice(0, 24);

  const r29InternalTier = Number(hostState.volume12?.r29InternalTier ?? 0);
  const daoTraceInsight = Number(hostState.volume12?.daoTraceInsight ?? 0);

  // Smooth strictly monotonic log-compression of real V12 derived stats + V12 deep growth markers.
  // Preserves genuine min < std < deep cohort ordering across the full V12 scale (1e4..1e35) without overflowing V13 TTK bands.
  const logAtk = Math.log10(Math.max(10, rawAtk));
  const logDef = Math.log10(Math.max(10, rawDef));
  const logHp = Math.log10(Math.max(10, rawMaxHp));
  const equipBonus = Math.min(0.06, equippedItemIds.length * 0.008);
  const skillBonus = Math.min(0.04, activeSkillIds.length * 0.006);
  const tierBonus = Math.min(0.05, Math.max(0, r29InternalTier) * 0.004);
  const insightBonus = Math.min(0.08, Math.max(0, daoTraceInsight) / 3000);

  const hostAtkFactor = Number(
    Math.min(1.42, Math.max(0.86, 0.86 + Math.max(0, logAtk - 3) * 0.011 + equipBonus + skillBonus + tierBonus + insightBonus)).toFixed(4)
  );
  const hostDefFactor = Number(
    Math.min(1.38, Math.max(0.86, 0.86 + Math.max(0, logDef - 3) * 0.0105 + equipBonus + tierBonus + insightBonus * 0.8)).toFixed(4)
  );
  const hostHpFactor = Number(
    Math.min(1.42, Math.max(0.86, 0.86 + Math.max(0, logHp - 4) * 0.011 + equipBonus * 0.8 + tierBonus + insightBonus * 0.9)).toFixed(4)
  );

  return {
    trace: {
      hasHostState: true,
      hostRealmIndex: Number(hostState.realmIndex ?? 0),
      r29InternalTier,
      daoTraceInsight,
      equippedItemIds,
      activeSkillIds,
      v12DerivedRaw: {
        atk: rawAtk,
        def: rawDef,
        maxHp: rawMaxHp,
        combatPower: rawPower,
      },
      v13Stage: v13State.realmStage,
      v13StageMultipliers: {
        atkMult: stageCfg.atkMult,
        defMult: stageCfg.defMult,
        hpMult: stageCfg.hpMult,
      },
      preNormalization: {
        atk: rawAtk * stageCfg.atkMult,
        def: rawDef * stageCfg.defMult,
        maxHp: rawMaxHp * stageCfg.hpMult,
      },
      normalizationFactors: {
        hostAtkFactor,
        hostDefFactor,
        hostHpFactor,
      },
    },
    hostAtkFactor,
    hostDefFactor,
    hostHpFactor,
  };
}

export function deriveCh4CombatPanelFromHost(
  hostState: GameState | null | undefined,
  v13State: Volume13State,
  override?: Partial<Ch4CombatPlayerPanel>
): Ch4CombatPlayerPanel {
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
  const ch4 = ensureCh4ContentState(v13State);
  const causalUnlocked = v13State.causalTree.unlockedNodeIds.length;
  const authLevelsSum = Object.values(v13State.authoritiesAndProofs.authorityLevels ?? {}).reduce<number>((a, b) => a + (b ?? 0), 0);
  const hostFlow = extractV13HostCombatDataflow(hostState, effectiveV13State);

  const rawSuppression = override?.suppressionStacks !== undefined ? override.suppressionStacks : ch4.suppressionStackCount;
  const suppressionStacks = Math.min(CH4_MAX_SUPPRESSION_STACKS, Math.max(0, rawSuppression));
  const suppressionFactor = Math.max(0.64, 1 - suppressionStacks * CH4_SUPPRESSION_PER_STACK_PENALTY);

  // Active 1 primary (100%) + <=2 secondary (35%) + <=1 fusion synergy (never full-9 stacking)
  const effectiveDaoBonusPct = preview.totalPrimaryStatBonusPct * suppressionFactor;
  const primaryId = effectiveBuild.primaryDaoId;
  const secondaryIds = effectiveBuild.secondaryDaoIds.slice(0, 2);

  // Build-specific stat shaping combined multiplicatively with real normalized V12 host growth (D49)
  let atkMult = (1.0 + effectiveDaoBonusPct / 180 + causalUnlocked * 0.002 + authLevelsSum * 0.015) * hostFlow.hostAtkFactor;
  let defMult = (1.0 + effectiveDaoBonusPct / 240 + causalUnlocked * 0.0018) * hostFlow.hostDefFactor;
  let hpMult = (1.0 + effectiveDaoBonusPct / 200 + authLevelsSum * 0.012) * hostFlow.hostHpFactor;
  let baseInterval = 0.72;
  let critRate = 0.24;
  let critMult = 1.72;
  let dmgReductionPct = 0.1;
  let regenPctPerTick = 0.006;

  if (primaryId === 'DAO-01') {
    // BP-01 独断万古: high burst & crit
    atkMult *= 1.14;
    critRate += 0.12;
    critMult += 0.25;
  } else if (primaryId === 'DAO-02') {
    // BP-02 万古长生: high sustain, vitality regen, dmg reduction
    hpMult *= 1.24;
    defMult *= 1.14;
    dmgReductionPct += 0.1;
    regenPctPerTick += 0.014;
  } else if (primaryId === 'DAO-08' || primaryId === 'DAO-03') {
    // BP-03 诸世归墟: void penetration + execute pressure
    atkMult *= 1.08;
    critRate += 0.08;
    critMult += 0.15;
  } else if (primaryId === 'DAO-04') {
    // BP-04 古今无界: fast attack interval -> hits 0.35s APS floor + bounded overflow conversion
    baseInterval = 0.28;
    critRate += 0.06;
  } else if (primaryId === 'DAO-06') {
    // BP-05 真我永恒: balanced causal resilience
    defMult *= 1.12;
    hpMult *= 1.12;
    dmgReductionPct += 0.08;
    regenPctPerTick += 0.008;
  } else if (primaryId === 'DAO-09') {
    // BP-06 万道归一: all-round primal resonance
    atkMult *= 1.1;
    defMult *= 1.08;
    hpMult *= 1.1;
    critRate += 0.07;
  }

  if (secondaryIds.includes('DAO-02')) regenPctPerTick += 0.005;
  if (secondaryIds.includes('DAO-04') || secondaryIds.includes('DAO-05')) baseInterval = Math.min(baseInterval, 0.56);
  if (secondaryIds.includes('DAO-07')) hpMult *= 1.06;

  const finalAtk = Math.round(9200 * atkMult);
  const finalDef = Math.round(5200 * defMult);
  const finalMaxHp = Math.round(118000 * hpMult);
  const daoLevelsCount = Object.values(effectiveDaoLevels).filter((lv) => (lv ?? 0) > 0).length;

  const base: Ch4CombatPlayerPanel = {
    stage: 'T04',
    atk: finalAtk,
    def: finalDef,
    maxHp: finalMaxHp,
    attackIntervalSec: baseInterval,
    critRate: Math.min(0.85, critRate),
    critMult,
    dmgReductionPct: Math.min(0.45, dmgReductionPct),
    regenPctPerTick,
    primaryDaoId: primaryId,
    secondaryDaoIds: secondaryIds,
    fusionId: effectiveBuild.fusionId,
    fusionSynergyPct: preview.fusionEffect?.synergyBonusPct ?? 0,
    daoLevels: { ...effectiveDaoLevels },
    suppressionStacks,
    authorityIds: [...(v13State.authoritiesAndProofs.unlockedAuthorities ?? [])],
    dataflowTrace: {
      ...hostFlow.trace,
      postNormalization: {
        atk: finalAtk,
        def: finalDef,
        maxHp: finalMaxHp,
      },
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

  return {
    ...base,
    ...override,
  };
}

export function simulateCh4Combat(
  panel: Ch4CombatPlayerPanel,
  targetId: string
): Ch4CombatSimulationResult {
  const boss: V13Ch4BossDef | undefined = (CH4_BOSS_MAP as Record<string, V13Ch4BossDef>)[targetId];
  const monster = CH4_MONSTER_MAP[targetId];
  if (!boss && !monster) {
    throw new Error(`Unknown Chapter 4 combat target: ${targetId}`);
  }

  const targetName = boss ? boss.name : monster.name;
  const isBoss = Boolean(boss);
  const maxTargetHp = boss ? boss.hp : monster.hp;
  let targetHp = maxTargetHp;
  let playerHp = panel.maxHp;

  // APS 0.35s floor + bounded overflow speed-to-damage conversion (<= +35%)
  const rawInterval = Math.max(0.1, panel.attackIntervalSec);
  const effectiveInterval = Math.max(CH4_APS_MIN_INTERVAL_SEC, rawInterval);
  const overflowRatio = rawInterval < CH4_APS_MIN_INTERVAL_SEC ? (CH4_APS_MIN_INTERVAL_SEC / rawInterval - 1) : 0;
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

  const phases = boss ? boss.phases : [];
  let phaseIdx = 0;
  const phasesTriggered: string[] = boss && phases.length > 0 ? [phases[0].phaseId] : [];
  let truncatedPhaseTransitions = 0;
  let dao02TotalHealed = 0;
  let dao03LowHpBonusTriggers = 0;
  let dao03HealSuppressedTotal = 0;
  let transientDaoSuppressionTicks = 0;
  let totalDamageDealt = 0;

  let ticks = 0;
  let elapsedSec = 0;
  let enemySwingTimer = 0;
  const enemyInterval = boss ? boss.attackIntervalSec : monster.attackIntervalSec;

  while (ticks < CH4_MAX_COMBAT_TICKS && targetHp > 0 && playerHp > 0) {
    ticks += 1;
    elapsedSec += effectiveInterval;
    enemySwingTimer += effectiveInterval;

    const activePhase = boss ? phases[phaseIdx] : null;
    const isTransientSuppressed = Boolean(activePhase?.transientDaoSuppression);
    if (isTransientSuppressed) transientDaoSuppressionTicks += 1;

    // Deterministic crit cadence (no Math.random flake)
    const critStride = Math.max(2, Math.round(1 / Math.max(0.1, panel.critRate)));
    const isCrit = ticks % critStride === 0;

    const enemyDef = (boss ? boss.def : monster.def) * (activePhase?.defMult ?? 1.0);
    const dmgTakenMult = activePhase?.damageTakenMult ?? 1.0;
    const fusionFactor = 1 + (panel.fusionSynergyPct / 100) * (isTransientSuppressed ? 0.65 : 1.0);
    const suppressCombatFactor = isTransientSuppressed ? 0.88 : 1.0;

    let dmg = Math.max(panel.atk * 0.28, panel.atk - enemyDef * 0.52);
    dmg *= (1 + overflowDamageBonusPct) * fusionFactor * suppressCombatFactor * dmgTakenMult;
    if (isCrit) dmg *= panel.critMult;

    // DAO-03 (Death Dao): <=25% HP -> +25% (primary) / +8.75% (secondary) damage bonus, zero phase skip
    if (dao03Ratio > 0 && targetHp / maxTargetHp <= 0.25) {
      dmg *= 1 + dao03LowHpBonus;
      dao03LowHpBonusTriggers += 1;
    }

    let nextHp = targetHp - dmg;
    // Strict HP truncation on boss phase thresholds (zero phase skip)
    if (boss && phaseIdx + 1 < phases.length) {
      const nextPhase = phases[phaseIdx + 1];
      const thresholdHp = maxTargetHp * nextPhase.triggerHpRatio;
      if (nextHp <= thresholdHp) {
        nextHp = thresholdHp;
        phaseIdx += 1;
        phasesTriggered.push(nextPhase.phaseId);
        truncatedPhaseTransitions += 1;
      }
    }
    const actualDealt = Math.max(0, targetHp - Math.max(0, nextHp));
    totalDamageDealt += actualDealt;
    targetHp = Math.max(0, nextHp);

    // Boss periodic heal pulse (capped by DAO-03 30% heal suppression)
    if (boss && targetHp > 0 && activePhase?.healPulseRatio && ticks % 14 === 0) {
      const rawHeal = maxTargetHp * activePhase.healPulseRatio;
      const suppressed = rawHeal * dao03HealSuppressCap;
      dao03HealSuppressedTotal += suppressed;
      targetHp = Math.min(maxTargetHp, targetHp + (rawHeal - suppressed));
    }

    // Enemy attack
    if (targetHp > 0 && enemySwingTimer >= enemyInterval) {
      enemySwingTimer -= enemyInterval;
      const enemyAtk = (boss ? boss.atk : monster.atk) * (activePhase?.atkMult ?? 1.0);
      const incoming = Math.max(enemyAtk * 0.16, enemyAtk - panel.def * 0.45) * (1 - panel.dmgReductionPct);
      playerHp = Math.max(0, playerHp - incoming);
    }

    // Player vitality regen + DAO-02 zero-tax regen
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

  const durationSec = Number(elapsedSec.toFixed(2));
  const averageDps = durationSec > 0 ? Number((totalDamageDealt / durationSec).toFixed(2)) : 0;

  return {
    targetId,
    targetName,
    isBoss,
    victory: targetHp <= 0 && playerHp > 0,
    ticks,
    durationSec,
    playerRemainingHp: Number(playerHp.toFixed(2)),
    targetRemainingHp: Number(targetHp.toFixed(2)),
    effectiveAttackIntervalSec: effectiveInterval,
    overflowDamageBonusPct,
    phasesTriggered,
    truncatedPhaseTransitions,
    dao02TotalHealed: Number(dao02TotalHealed.toFixed(2)),
    dao03LowHpBonusTriggers,
    dao03HealSuppressedTotal: Number(dao03HealSuppressedTotal.toFixed(2)),
    transientDaoSuppressionTicks,
    averageDps,
    buildSignature: `${panel.primaryDaoId ?? 'NONE'}|${panel.secondaryDaoIds.join(',')}|${panel.fusionId ?? 'NO_FUSION'}`,
  };
}

export function fightCh4Target(
  hostState: GameState | null | undefined,
  state: Volume13State,
  req: {
    targetId: string;
    txId: string;
    timestamp: number;
    panelOverride?: Partial<Ch4CombatPlayerPanel>;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult & { readonly combat?: Ch4CombatSimulationResult } {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };

  const boss = (CH4_BOSS_MAP as Record<string, V13Ch4BossDef>)[req.targetId];
  const monster = CH4_MONSTER_MAP[req.targetId];
  if (!boss && !monster) {
    return { ok: false, errorCode: 'ERR_CH4_UNKNOWN_TARGET', errorDetail: `Unknown combat target ${req.targetId}`, state };
  }
  const ch4 = ensureCh4ContentState(state);
  if (monster && !ch4.unlockedMapIds.includes(monster.mapId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_MONSTER_MAP_LOCKED',
      errorDetail: `Monster ${monster.monsterId} requires entering map ${monster.mapId} first`,
      state,
    };
  }
  if (boss) {
    if (!hasPermissionAtLeast(state.authorityTier, boss.requiredPermission)) {
      return {
        ok: false,
        errorCode: 'ERR_CH4_BOSS_PERMISSION',
        errorDetail: `${boss.bossId} requires ${boss.requiredPermission}`,
        state,
      };
    }
    if (boss.bossId === 'CB04' && !ch4.completedNodeIds.includes('CH4_N63')) {
      return {
        ok: false,
        errorCode: 'ERR_CH4_CB04_GATE_NODE_REQUIRED',
        errorDetail: 'CB04 requires completing CH4_N63 (执律王座前庭) first',
        state,
      };
    }
  }

  const panel = deriveCh4CombatPanelFromHost(hostState, state, req.panelOverride);
  const sim = simulateCh4Combat(panel, req.targetId);
  if (!sim.victory) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_COMBAT_DEFEAT',
      errorDetail: `Defeated by ${sim.targetName} at ${sim.durationSec}s (target HP left ${sim.targetRemainingHp})`,
      state,
      combat: sim,
    };
  }

  const isFirstBossClear = Boolean(boss && (ch4.defeatedBossCounts[boss.bossId] ?? 0) === 0);
  const combatRewards = boss
    ? isFirstBossClear
      ? {
          dao_origin: boss.firstClearDaoOrigin,
          primal_source: boss.firstClearPrimalSource,
          void_essence: boss.firstClearVoidEssence,
        }
      : {
          dao_origin: Math.floor(boss.firstClearDaoOrigin * 0.25),
          void_essence: 2,
        }
    : monster
      ? {
          dao_origin: monster.rewardDaoOrigin,
          void_essence: monster.rewardVoidEssence,
        }
      : undefined;
  const authSeal = mintV13DomainAuthSeal('ch4Engine', `CH4_COMBAT:${req.targetId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH4_COMBAT:${req.targetId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: combatRewards,
      permanentClaim: isFirstBossClear
        ? { category: 'bossFirstClear', claimId: `CH4_BOSS_FIRST:${boss!.bossId}` }
        : undefined,
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        if (boss) {
          draft.ch4Content.defeatedBossCounts[boss.bossId] =
            (draft.ch4Content.defeatedBossCounts[boss.bossId] ?? 0) + 1;
          if (isFirstBossClear) {
            if (!draft.worldExploration.clearedOfficialMaps) draft.worldExploration.clearedOfficialMaps = [];
            if (!draft.worldExploration.clearedOfficialMaps.includes(boss.mapId)) {
              draft.worldExploration.clearedOfficialMaps.push(boss.mapId);
            }
            draft.daoExp = addBigIntDecimal(draft.daoExp, boss.firstClearDaoExp);
          }
          draft.ch4Content.recentLogs = appendLog(
            draft.ch4Content.recentLogs,
            `击败首领 ${boss.bossId}「${boss.name}」（耗时 ${sim.durationSec}s，阶段 ${sim.phasesTriggered.join('→')}）`
          );
        } else if (monster) {
          draft.ch4Content.defeatedMonsterCounts[monster.monsterId] =
            (draft.ch4Content.defeatedMonsterCounts[monster.monsterId] ?? 0) + 1;
          draft.daoExp = addBigIntDecimal(draft.daoExp, monster.rewardDaoExp);
        }
      },
    },
    req.persistenceAdapter,
    authSeal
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

export function evaluateCh4SixBuildComparison(
  hostState: GameState | null | undefined,
  baseState: Volume13State,
  targetId: 'RB10' | 'RB11' | 'RB12' | 'CB04' = 'CB04'
) {
  return V13_OFFICIAL_BUILD_PRESETS.map((preset) => {
    const availability = evaluateCh4PresetAvailability(baseState, preset.presetId);
    const isLegallyReady = availability.status === 'READY';
    let evalState: Volume13State;
    let verificationCategory: 'LEGAL_RUNTIME_TESTED' | 'ISOLATED_MECHANISM_FIXTURE';
    if (isLegallyReady) {
      // Legal runtime test: use the player's actual researched Dao levels & unlocked fusions without fabricating levels
      evalState = {
        ...baseState,
        daosAndFusions: {
          ...baseState.daosAndFusions,
          activeBuild: {
            primaryDaoId: preset.primaryDaoId,
            secondaryDaoIds: [...preset.secondaryDaoIds],
            fusionId: baseState.daosAndFusions.unlockedBasicFusions.includes(preset.recommendedFusionId)
              ? preset.recommendedFusionId
              : null,
          },
        },
      };
      verificationCategory = 'LEGAL_RUNTIME_TESTED';
    } else {
      // Isolated mechanism fixture ONLY (strictly tagged, never mislabeled as legal player runtime test)
      const cloned: Volume13State = JSON.parse(JSON.stringify(baseState));
      const daos = [preset.primaryDaoId, ...preset.secondaryDaoIds];
      for (const d of daos) {
        cloned.daosAndFusions.daoLevels[d] = Math.max(3, cloned.daosAndFusions.daoLevels[d] ?? 0) as V13DaoLevel;
      }
      if (!cloned.daosAndFusions.unlockedBasicFusions.includes(preset.recommendedFusionId)) {
        cloned.daosAndFusions.unlockedBasicFusions.push(preset.recommendedFusionId);
        if (!cloned.daosAndFusions.basicFusionLevels) cloned.daosAndFusions.basicFusionLevels = {};
        cloned.daosAndFusions.basicFusionLevels[preset.recommendedFusionId] = 1;
      }
      cloned.daosAndFusions.activeBuild = {
        primaryDaoId: preset.primaryDaoId,
        secondaryDaoIds: [...preset.secondaryDaoIds],
        fusionId: preset.recommendedFusionId,
      };
      evalState = cloned;
      verificationCategory = 'ISOLATED_MECHANISM_FIXTURE';
    }
    const panel = deriveCh4CombatPanelFromHost(hostState, evalState);
    const sim = simulateCh4Combat(panel, targetId);
    return {
      presetId: preset.presetId,
      name: preset.name,
      primaryDaoId: preset.primaryDaoId,
      secondaryDaoIds: preset.secondaryDaoIds,
      recommendedFusionId: preset.recommendedFusionId,
      availabilityStatus: availability.status,
      availabilityReason: availability.reason,
      verificationCategory,
      panel: {
        atk: panel.atk,
        def: panel.def,
        maxHp: panel.maxHp,
        effectiveAttackIntervalSec: sim.effectiveAttackIntervalSec,
        overflowDamageBonusPct: sim.overflowDamageBonusPct,
        dmgReductionPct: panel.dmgReductionPct,
      },
      combat: {
        targetId: sim.targetId,
        victory: sim.victory,
        durationSec: sim.durationSec,
        averageDps: sim.averageDps,
        playerRemainingHp: sim.playerRemainingHp,
        dao02TotalHealed: sim.dao02TotalHealed,
        dao03LowHpBonusTriggers: sim.dao03LowHpBonusTriggers,
        dao03HealSuppressedTotal: sim.dao03HealSuppressedTotal,
        phasesTriggered: sim.phasesTriggered,
      },
    };
  });
}

export function settleCh4OfflineAndAutoExplore(
  state: Volume13State,
  req: {
    elapsedMs: number;
    strategy: V13AutoExploreStrategyId;
    mapId?: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch4ActionResult & {
  readonly cappedMs: number;
  readonly gainedDaoOrigin: number;
  readonly gainedVoidEssence: number;
  readonly onlineOnlyBlockedCount: number;
} {
  const entry = checkCh4EntryGate(state);
  if (!entry.ok) {
    return {
      ok: false,
      errorCode: entry.errorCode,
      errorDetail: entry.errorDetail,
      state,
      cappedMs: 0,
      gainedDaoOrigin: 0,
      gainedVoidEssence: 0,
      onlineOnlyBlockedCount: 0,
    };
  }
  if (req.mapId && !['XIII-13', 'XIII-14', 'XIII-15', 'XIII-16'].includes(req.mapId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH4_OFFLINE_UNOPENED_MAP',
      errorDetail: `Map ${req.mapId} is not open in CONTENT-04; offline rewards must be 0`,
      state,
      cappedMs: 0,
      gainedDaoOrigin: 0,
      gainedVoidEssence: 0,
      onlineOnlyBlockedCount: 0,
    };
  }
  const cappedMs = Math.max(0, Math.min(V13_MAIN_OFFLINE_CAP_MS, Math.floor(req.elapsedMs)));
  const hours = Math.floor(cappedMs / 3_600_000);
  // Exact linear per-hour conservation: 24x1h === 1x24h
  const daoOriginPerHour = req.strategy === 'resource_first' ? 6 : 5;
  const voidEssencePerHour = 1;
  const gainedDaoOrigin = hours * daoOriginPerHour;
  const gainedVoidEssence = hours * voidEssencePerHour;
  const onlineOnlyBlockedCount = CH4_EXPLORATION_NODES.filter((n) => n.onlineOnly).length;

  const authSeal = mintV13DomainAuthSeal('ch4Engine', 'CH4_OFFLINE_SETTLE', false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'CH4_OFFLINE_SETTLE',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: gainedDaoOrigin,
        void_essence: gainedVoidEssence,
      },
      applyStateMutation: (draft) => {
        if (!draft.ch4Content) draft.ch4Content = createDefaultCh4ContentState();
        draft.ch4Content.lastOfflineSettledAt = req.timestamp;
        draft.ch4Content.lastAutoExploreStrategy = req.strategy;
        draft.daoExp = addBigIntDecimal(draft.daoExp, String(hours * 250000));
      },
    },
    req.persistenceAdapter,
    authSeal
  );

  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    cappedMs,
    gainedDaoOrigin,
    gainedVoidEssence,
    onlineOnlyBlockedCount,
    summary: tx.ok ? `离线结算 ${hours}h：道源+${gainedDaoOrigin}、虚无精粹+${gainedVoidEssence}` : undefined,
  };
}
