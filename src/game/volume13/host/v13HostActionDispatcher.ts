/**
 * Stage XIII-IMPL-5-R1 (WP-02 D28 & WP-04 D30):
 * - Full-host authoritative Volume 13 formal entry (reuses enterVolume13Formal + real backup + atomic host persist)
 * - Complete type-safe UI-to-Domain Action Dispatcher covering all 25 formal UI operations
 * - Zero re-implementation of domain rules; zero direct UI mutation of authoritative state
 */

import type { GameState } from '../../types';
import { exportEncryptedSave } from '../../systems/saveSystem';
import { challengeV13DaoTrial } from '../domain/dao/daoTrialService';
import type {
  Volume13State,
  V13RealmStage,
  V13WorldStateMode,
  V13TrueSelfDifficulty,
  V13ActiveDaoBuild,
  V13AutoExploreStrategyId,
  V13PersistenceAdapter,
} from '../types';
import {
  switchCh1Map,
  exploreCh1Node,
  completeCh1MainQuest,
  completeCh1SideQuest,
  triggerCh1HiddenEvent,
  runCh1RepeatableEvent,
  purchaseCh1OptionalSink,
  fightCh1Target,
  deriveCh1CombatPanelFromHost,
  submitCh1CoreResearchAndGrantQ1,
  claimCh1DaoFruitDfS01,
  executeCh1T01Breakthrough,
  completeCh1ChapterClosure,
  settleCh1OfflineAndAutoExplore,
} from '../content/ch1/ch1Engine';
import {
  enterCh2Map,
  switchCh2WorldState,
  recoverCh2WorldState,
  exploreCh2Node,
  completeCh2TimeAnchorAndGrantQ2,
  advanceCh2ProofP03,
  completeCh2TimeTrialAndGrantQ3,
  claimCh2DaoFruitDfS02,
  attemptCh2BreakthroughT02,
  unlockCh2Authority,
  upgradeCh2Authority,
  completeCh2MainQuest,
  completeCh2SideQuest,
  triggerCh2HiddenEvent,
  runCh2RepeatableEvent,
  purchaseCh2OptionalSink,
  fightCh2Target,
  deriveCh2CombatPanelFromHost,
  settleCh2OfflineAndAutoExplore,
  reconcileCh2LegacyAuthorityQualifications,
} from '../content/ch2/ch2Engine';
import type { V13Ch2MapId } from '../content/ch2/ch2ExplorationData';
import {
  enterCh3Map,
  exploreCh3Node,
  completeCh3CausalTreeInitAndGrantQ4,
  advanceCh3CausalBranchNode,
  exploreCh3CausalAlternativeProjection,
  advanceCh3ProofP02,
  completeCh3CausalConvergeAndGrantQ5,
  claimCh3DaoFruitDfS03,
  attemptCh3BreakthroughT03,
  completeCh3PostReverseTimeTrial,
  claimCh3DaoFruitDfS04,
  attemptCh3BreakthroughT04,
  unlockCh3Authority,
  upgradeCh3Authority,
  completeCh3MainQuest,
  completeCh3SideQuest,
  triggerCh3HiddenEvent,
  runCh3RepeatableEvent,
  purchaseCh3OptionalSink,
  fightCh3Target,
  deriveCh3CombatPanelFromHost,
  settleCh3OfflineAndAutoExplore,
} from '../content/ch3/ch3Engine';
import type { V13Ch3MapId } from '../content/ch3/ch3ExplorationData';
import {
  enterCh4Map,
  exploreCh4Node,
  completeCh4DaoConstructAndGrantQ6,
  unlockCh4FusionHall,
  applyCh4DaoSuppression,
  recoverCh4DaoSuppression,
  completeCh4SuppressionTrialAndGrantAuth01A2,
  completeCh4DaoEndTrialAndGrantQ7,
  advanceCh4ProofP01,
  claimCh4DaoFruitDfS05,
  attemptCh4BreakthroughT05,
  upgradeCh4Dao,
  configureCh4DaoBuild,
  applyCh4BuildPreset,
  researchCh4BasicFusion,
  researchCh4AdvancedFusion,
  completeCh4MainQuest,
  completeCh4SideQuest,
  triggerCh4HiddenEvent,
  runCh4RepeatableEvent,
  purchaseCh4OptionalSink,
  fightCh4Target,
  settleCh4OfflineAndAutoExplore,
} from '../content/ch4/ch4Engine';
import type { V13Ch4MapId } from '../content/ch4/ch4ExplorationData';
import {
  enterCh5Map,
  exploreCh5Node,
  evacuateCh5FromCriticalZone,
  recoverCh5ExistenceStability,
  performCh5T05Breakthrough,
  unlockCh5Q8Anchor03AndAuth05,
  switchCh5WorldState,
  completeCh5MainQuest,
  completeCh5SideQuest,
  triggerCh5HiddenEvent,
  runCh5RepeatableEvent,
  purchaseCh5OptionalSink,
  fightCh5Target,
  completeCh5P04Proof,
  claimCh5DfS06,
  performCh5T06Breakthrough,
  closeCh5Chapter,
  attemptCh5T07BreakthroughBlocked,
  settleCh5OfflineAndAutoExplore,
} from '../content/ch5/ch5Engine';
import type { V13Ch5MapId } from '../content/ch5/ch5ExplorationData';
import {
  enterCh6Map,
  exploreCh6Node,
  completeCh6MainQuest,
  completeCh6SideQuest,
  triggerCh6HiddenEvent,
  runCh6RepeatableEvent,
  claimCh6OptionalSink,
  fightCh6Target,
  runCh6TrueSelfTrial,
  upgradeCh6LegacyStele,
  claimCh6DfS07,
  performCh6T07Breakthrough,
  unlockCh6Q9Permission,
  completeCh6P06Proof,
  claimCh6DfS08,
  performCh6T08Breakthrough,
  closeCh6Chapter,
  settleCh6Offline,
  runCh6AutoExploreStep,
} from '../content/ch6/ch6Engine';
import {
  initCh7Content,
  enterCh7Map,
  claimCh7Xiii24DeferredWorldHeart,
  exploreCh7Node,
  advanceCh7PrimordialResearch,
  completeCh7MainQuest,
  completeCh7SideQuest,
  triggerCh7HiddenEvent,
  runCh7RepeatableEvent,
  spendCh7OptionalSink,
  fightCh7Target,
  unlockCh7Auth04A4Qualification,
  executeCh7CtB07Node,
  exploreCh7CtB07Projection,
  claimCh7DfS09,
  performCh7T09Breakthrough,
  grantCh7Q10Permission,
  advanceCh7P07Proof,
  claimCh7DfS10,
  performCh7T10Breakthrough,
  closeCh7Chapter,
  settleCh7Offline,
} from '../content/ch7/ch7Engine';
import {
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
} from '../content/ch8/ch8Engine';
import type { V13PrimordialResearchStage } from '../types';
import type { V13Ch6MapId } from '../content/ch6/ch6ExplorationData';
import { reconcileV13LegacyDaoOvercharge } from '../domain/dao/daoService';
import { reconcileD44LegacyAuthorityQualificationsAndLevels } from '../domain/authority/authorityService';
import { createDefaultVolume13State } from '../state/defaultState';
import type { V13StorageBackend } from '../adapters/backupAndImport';
import {
  type V13HostPersistenceAdapter,
  confirmOrRecoverPendingHostCommit,
} from '../adapters/productionPersistence';
import {
  evaluateV13EntryEligibility,
  enterVolume13Formal,
} from '../domain/entryService';
import { executeV13Breakthrough } from '../domain/realmService';
import { enterV13Map, exploreV13Node } from '../domain/exploration/explorationService';
import { switchV13WorldState, upgradeV13Anchor } from '../domain/worldState/worldStateService';
import { unlockV13CausalNode } from '../domain/causal/causalService';
import { upgradeV13DaoLevel } from '../domain/dao/daoService';
import { applyV13OfficialBuildPreset, setV13ActiveDaoBuild } from '../domain/loadout/buildService';
import { discoverAndResearchBasicFusion, researchAdvancedFusion } from '../domain/fusion/fusionService';
import {
  unlockV13Authority,
  upgradeV13AuthorityLevel,
  certifyV13AuthorityUnification,
} from '../domain/authority/authorityService';
import {
  upgradeTranscendDomain,
  switchActiveTranscendDomain,
} from '../domain/transcendDomain/domainService';
import type { V13OfficialDomainId } from '../combat/domainHook';
import { runTrueSelfTrialChallenge } from '../domain/trueSelf/trueSelfService';
import type { V13TrueSelfTrialDef } from '../domain/trueSelf/trueSelfRegistry';
import {
  upgradeLegacyStele,
  type V13HistoricalEvidenceInput,
} from '../domain/legacy/steleService';
import {
  ascendLegacyEquipment,
  setLegacyEquipmentActive,
  unlockMainResonanceSlot,
  assignLegacyEquipmentToResonanceSlot,
} from '../domain/legacy/legacyAscensionService';
import {
  V13_TECHNIQUE_MAP,
  V13_SKILL_MAP,
  getV13TechniqueLevel,
  getV13SkillLevel,
  upgradeV13TechniqueLevel,
  upgradeV13TechniqueBatch,
  upgradeV13SkillLevel,
  upgradeV13SkillBatch,
} from '../combat/techniqueSkillService';
import {
  payWorldStartupCost,
  performWorldDevelopmentAction,
  challengeWorldBossAndCompleteWs5,
  upgradeWorldEvolutionLevel,
  setActiveReconstructionWorld,
  setPassiveYieldWorldSlots,
} from '../domain/worldReconstruction/worldService';
import type { V13WorldDevelopmentActionType } from '../domain/worldReconstruction/worldRegistry';
import type { V13WorldId } from '../domain/worldReconstruction/worldRegistry';
import { settlePassiveReconstructedWorlds } from '../domain/worldReconstruction/worldSettlementService';
import {
  unlockAndEnterHiddenMap,
  exploreHiddenMapNode,
  triggerCh9HiddenEvent,
  challengeHiddenMapBoss,
  completeHiddenQuestChain,
} from '../content/ch9/ch9HiddenEngine';
import type { V13HiddenMapId } from '../types';
import { selectAndCommitEndingAtomic } from '../domain/endings/endingService';
import type { V13CanonicalEndingId } from '../domain/endings/endingRegistry';
import type { V13CombatPlayerProfile } from '../combat/types';
import {
  startHostV13CombatOnMap,
  runAndCommitHostFb01Challenge,
} from './v13HostCombatAdapter';
import {
  runV13AutomationTick,
  type V13AutomationConfig,
  type V13AutomationTickContext,
} from './v13AutomationEngine';
import { checkV13MapContentGate } from './v13ContentIntegrationContract';
import {
  prepareV13ForHostPersist,
  reconcileV13PendingCommitGuard,
} from './v13HostSaveCoordinator';
import { buildV13UserFeedback, type V13UserFeedback } from './v13ErrorFeedback';

export interface V13HostFormalEntryRequest {
  readonly slotId: string;
  readonly storage: V13StorageBackend;
  readonly txId: string;
  readonly timestamp: number;
  readonly playerConfirmedEntry: boolean;
  readonly persistenceAdapter?: V13PersistenceAdapter;
  readonly hostPersistenceAdapter?: V13HostPersistenceAdapter;
}

export interface V13HostFormalEntryResult {
  readonly ok: boolean;
  readonly status: 'COMMITTED' | 'REJECTED' | 'ROLLED_BACK' | 'COMMIT_UNKNOWN';
  readonly errorCode: string | null;
  readonly hostState: GameState;
  readonly state: Volume13State;
  readonly persisted: boolean;
  readonly backupKey: string | null;
  readonly missingRequirements: readonly string[];
  readonly feedback: V13UserFeedback;
}

/**
 * WP-02 (D28): Authoritative full-host Volume 13 formal entry.
 * - Independently verifies V12 real authority via evaluateV13EntryEligibility(hostState)
 * - NEVER trusts caller booleans v12Completed or backupVerified
 * - Performs real WDCS1 pre-V13 backup via enterVolume13Formal
 * - Enters strictly at T00 / Q0 (NEVER Q1)
 * - Persists full host GameState atomically with stale-revision check & COMMIT_UNKNOWN guard (no partial entry)
 */
export function executeHostFormalVolume13Entry(
  hostState: GameState,
  req: V13HostFormalEntryRequest
): V13HostFormalEntryResult {
  const currentV13 = hostState.volume13 ?? createDefaultVolume13State();

  if (!req.playerConfirmedEntry) {
    return {
      ok: false,
      status: 'REJECTED',
      errorCode: 'ERR_ENTRY_REQUIRES_EXPLICIT_CONFIRMATION',
      hostState,
      state: currentV13,
      persisted: false,
      backupKey: null,
      missingRequirements: [],
      feedback: buildV13UserFeedback('ERR_ENTRY_REQUIRES_EXPLICIT_CONFIRMATION'),
    };
  }

  if (currentV13.pendingCommitGuard) {
    return {
      ok: false,
      status: 'REJECTED',
      errorCode: 'ERR_COMMIT_UNKNOWN',
      hostState,
      state: currentV13,
      persisted: false,
      backupKey: null,
      missingRequirements: [],
      feedback: buildV13UserFeedback('ERR_COMMIT_UNKNOWN', `待核对事务 ${currentV13.pendingCommitGuard.txId}`),
    };
  }

  if (hostState.volume13?.unlocked === true) {
    return {
      ok: false,
      status: 'REJECTED',
      errorCode: 'ERR_V13_ALREADY_ENTERED',
      hostState,
      state: hostState.volume13,
      persisted: false,
      backupKey: null,
      missingRequirements: ['ERR_V13_ALREADY_ENTERED'],
      feedback: buildV13UserFeedback('ERR_V13_ALREADY_ENTERED'),
    };
  }

  const eligibility = evaluateV13EntryEligibility(hostState);
  if (!eligibility.eligible) {
    return {
      ok: false,
      status: 'REJECTED',
      errorCode: 'ERR_V13_ENTRY_PREREQS_NOT_MET',
      hostState,
      state: currentV13,
      persisted: false,
      backupKey: null,
      missingRequirements: eligibility.missingRequirements,
      feedback: buildV13UserFeedback(
        'ERR_V13_ENTRY_PREREQS_NOT_MET',
        eligibility.missingRequirements.join(', ')
      ),
    };
  }

  if (req.hostPersistenceAdapter) {
    const revCheck = req.hostPersistenceAdapter.readCurrentRevision();
    if (!revCheck.ok) {
      return {
        ok: false,
        status: 'REJECTED',
        errorCode: 'ERR_V13_ENTRY_TX_FAILED',
        hostState,
        state: currentV13,
        persisted: false,
        backupKey: null,
        missingRequirements: [],
        feedback: buildV13UserFeedback('ERR_V13_ENTRY_TX_FAILED', revCheck.error),
      };
    }
    const localRev = hostState.volume13?.stateRevision ?? 0;
    if ((revCheck.revision ?? 0) > localRev) {
      return {
        ok: false,
        status: 'REJECTED',
        errorCode: 'ERR_V13_STALE_REVISION',
        hostState,
        state: currentV13,
        persisted: false,
        backupKey: null,
        missingRequirements: [],
        feedback: buildV13UserFeedback(
          'ERR_V13_STALE_REVISION',
          `local=${localRev} < persisted=${revCheck.revision}`
        ),
      };
    }
  }

  // Work on an isolated deep clone so live hostState is NEVER partially mutated on backup/tx/persist failure
  const candidateHost: GameState = structuredClone(hostState);
  const rawPreV13SavePayload = exportEncryptedSave(hostState, req.timestamp);

  const entryRes = enterVolume13Formal(candidateHost, {
    slotId: req.slotId,
    rawPreV13SavePayload,
    storage: req.storage,
    txId: req.txId,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });

  if (!entryRes.ok || !entryRes.volume13State) {
    return {
      ok: false,
      status: 'ROLLED_BACK',
      errorCode: entryRes.errorCode ?? 'ERR_V13_ENTRY_TX_FAILED',
      hostState,
      state: currentV13,
      persisted: false,
      backupKey: entryRes.backupKey,
      missingRequirements: entryRes.missingRequirements,
      feedback: buildV13UserFeedback(
        entryRes.errorCode ?? 'ERR_V13_ENTRY_TX_FAILED',
        entryRes.errorDetail ?? undefined
      ),
    };
  }

  // Enforce strict invariant: legal entry MUST land on T00 / Q0 (never Q1)
  if (entryRes.volume13State.realmStage !== 'T00' || entryRes.volume13State.authorityTier !== 'Q0') {
    return {
      ok: false,
      status: 'ROLLED_BACK',
      errorCode: 'ERR_V13_ENTRY_TX_FAILED',
      hostState,
      state: currentV13,
      persisted: false,
      backupKey: entryRes.backupKey,
      missingRequirements: [],
      feedback: buildV13UserFeedback('ERR_V13_ENTRY_TX_FAILED', '入卷后境界/权限必须为 T00/Q0'),
    };
  }

  const budgetCheck = prepareV13ForHostPersist(entryRes.volume13State);
  if (!budgetCheck.ok) {
    return {
      ok: false,
      status: 'ROLLED_BACK',
      errorCode: budgetCheck.feedback.code,
      hostState,
      state: currentV13,
      persisted: false,
      backupKey: entryRes.backupKey,
      missingRequirements: [],
      feedback: budgetCheck.feedback,
    };
  }
  candidateHost.volume13 = budgetCheck.state;

  let persisted = false;
  if (req.hostPersistenceAdapter) {
    const pRes = req.hostPersistenceAdapter.persistHostState(candidateHost);
    if (!pRes.ok) {
      if (pRes.outcomeUnknown) {
        const guardedHost: GameState = structuredClone(hostState);
        const guardedV13: Volume13State = {
          ...(guardedHost.volume13 ?? createDefaultVolume13State()),
          unlocked: false,
          pendingCommitGuard: {
            txId: req.txId,
            actionType: 'V13_FORMAL_ENTRY',
            expectedRevision: candidateHost.volume13.stateRevision,
            recordedAt: req.timestamp,
          },
        };
        guardedHost.volume13 = guardedV13;
        return {
          ok: false,
          status: 'COMMIT_UNKNOWN',
          errorCode: 'ERR_COMMIT_UNKNOWN',
          hostState: guardedHost,
          state: guardedV13,
          persisted: false,
          backupKey: entryRes.backupKey,
          missingRequirements: [],
          feedback: buildV13UserFeedback('ERR_COMMIT_UNKNOWN', pRes.error),
        };
      }
      return {
        ok: false,
        status: 'ROLLED_BACK',
        errorCode: 'ERR_V13_ENTRY_TX_FAILED',
        hostState,
        state: currentV13,
        persisted: false,
        backupKey: entryRes.backupKey,
        missingRequirements: [],
        feedback: buildV13UserFeedback('ERR_V13_ENTRY_TX_FAILED', pRes.error),
      };
    }
    persisted = true;
  }

  return {
    ok: true,
    status: 'COMMITTED',
    errorCode: null,
    hostState: candidateHost,
    state: candidateHost.volume13,
    persisted,
    backupKey: entryRes.backupKey,
    missingRequirements: [],
    feedback: buildV13UserFeedback(
      'OK',
      `已通过正式入卷事务踏入【超脱诸世】（T00 / Q0），入卷前备份：${entryRes.backupKey ?? '已验证'}`
    ),
  };
}

export type V13HostDomainAction =
  | { readonly type: 'FORMAL_ENTRY'; readonly slotId: string; readonly storage: V13StorageBackend; readonly txId: string; readonly timestamp: number; readonly playerConfirmedEntry: boolean }
  | { readonly type: 'REALM_BREAKTHROUGH'; readonly targetStage: V13RealmStage; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'ENTER_MAP'; readonly mapId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'EXPLORE_NODE'; readonly mapId: string; readonly nodeId: string; readonly isOnline: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'SWITCH_WORLD_STATE'; readonly targetWorldState: V13WorldStateMode; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'GROW_ANCHOR'; readonly anchorId: 'ANCHOR-01' | 'ANCHOR-02' | 'ANCHOR-03' | 'ANCHOR-04'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CHOOSE_CAUSAL_BRANCH'; readonly branchId: string; readonly nodeId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'UNLOCK_OR_UPGRADE_DAO'; readonly daoId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CHALLENGE_DAO_TRIAL'; readonly daoId: string; readonly isOnlineRealRun?: boolean; readonly isAutoExplore?: boolean; readonly saveSlotId?: string; readonly entryMapId?: string; readonly cycleKey?: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'SWITCH_BUILD_PRESET'; readonly presetId?: string; readonly build?: V13ActiveDaoBuild; readonly inCombat?: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'RESEARCH_FUSION'; readonly kind: 'basic'; readonly daoA: string; readonly daoB: string; readonly targetTier: 1 | 2 | 3; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'RESEARCH_FUSION'; readonly kind: 'advanced'; readonly advancedFusionId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'GROW_AUTHORITY'; readonly mode: 'unlock' | 'upgrade'; readonly authorityId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CERTIFY_SEVEN_AUTHORITY_UNIFICATION'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'GROW_OR_SWITCH_DOMAIN'; readonly mode: 'upgrade'; readonly domainId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'GROW_OR_SWITCH_DOMAIN'; readonly mode: 'switch'; readonly domainId: V13OfficialDomainId | null; readonly inActiveCombat: boolean }
  | { readonly type: 'CHALLENGE_TRUE_SELF_TRIAL'; readonly trialId: V13TrueSelfTrialDef['trialId']; readonly difficulty: V13TrueSelfDifficulty; readonly profile: V13CombatPlayerProfile; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'UPGRADE_LEGACY_STELE'; readonly steleId: string; readonly evidenceInput: V13HistoricalEvidenceInput; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'ASCEND_OR_EQUIP_LEGACY_EQUIPMENT'; readonly mode: 'ascend'; readonly itemId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'ASCEND_OR_EQUIP_LEGACY_EQUIPMENT'; readonly mode: 'toggle_active'; readonly itemId: string; readonly activate: boolean }
  | { readonly type: 'UNLOCK_MAIN_RESONANCE_SLOT'; readonly slotId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'ASSIGN_MAIN_RESONANCE_SLOT'; readonly slotId: string; readonly itemId: string | null }
  | { readonly type: 'UPGRADE_V13_TECHNIQUE_LEVEL'; readonly techniqueId: string; readonly txId: string; readonly timestamp: number }
  | {
      readonly type: 'UPGRADE_V13_TECHNIQUE_BATCH';
      readonly techniqueId: string;
      readonly targetLevel: number;
      readonly txId: string;
      readonly timestamp: number;
      readonly expectedStateRevision?: number;
      readonly saveSlotId?: string;
    }
  | { readonly type: 'UPGRADE_V13_SKILL_LEVEL'; readonly skillId: string; readonly txId: string; readonly timestamp: number }
  | {
      readonly type: 'UPGRADE_V13_SKILL_BATCH';
      readonly skillId: string;
      readonly targetLevel: number;
      readonly txId: string;
      readonly timestamp: number;
      readonly expectedStateRevision?: number;
      readonly saveSlotId?: string;
    }
  | { readonly type: 'START_RECONSTRUCTED_WORLD'; readonly worldId: V13WorldId; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'DEVELOP_RECONSTRUCTED_WORLD'; readonly worldId: V13WorldId; readonly actionType?: V13WorldDevelopmentActionType; readonly setActiveOnly?: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CHALLENGE_WORLD_BOSS'; readonly worldId: V13WorldId; readonly profile: V13CombatPlayerProfile; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'EVOLVE_RECONSTRUCTED_WORLD'; readonly worldId: V13WorldId; readonly txId: string; readonly nowMs: number }
  | { readonly type: 'SET_PASSIVE_WORLD_SLOTS'; readonly worldIds: readonly string[]; readonly nowMs: number; readonly txId: string }
  | { readonly type: 'CLAIM_WORLD_WAREHOUSE'; readonly nowMs: number; readonly txId: string }
  | { readonly type: 'SELECT_ENDING'; readonly endingId: V13CanonicalEndingId; readonly playerConfirmedSelection: boolean; readonly txId: string; readonly timestamp?: number }
  | { readonly type: 'TOGGLE_OR_TICK_AUTOMATION'; readonly config: V13AutomationConfig; readonly ctx: V13AutomationTickContext }
  | { readonly type: 'COMBAT_COUNTER_OR_FB01'; readonly mode: 'enter_map_combat'; readonly mapId: string }
  | { readonly type: 'COMBAT_COUNTER_OR_FB01'; readonly mode: 'run_fb01'; readonly profile: V13CombatPlayerProfile; readonly isOnlineRealRun: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'RECONCILE_SAVE_RECOVERY'; readonly resolution: 'CONFIRMED_ON_STORAGE' | 'CONFIRMED_ROLLED_BACK' }
  | { readonly type: 'CH1_SWITCH_MAP'; readonly mapId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH1_EXPLORE_NODE'; readonly nodeId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH1_COMPLETE_MAIN_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH1_COMPLETE_SIDE_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH1_TRIGGER_HIDDEN_EVENT'; readonly eventId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH1_RUN_REPEATABLE_EVENT'; readonly eventId: string; readonly cycleKey: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH1_PURCHASE_OPTIONAL_SINK'; readonly sinkId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH1_FIGHT_TARGET'; readonly targetId: string; readonly isBoss: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH1_SUBMIT_CORE_RESEARCH_Q1'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH1_CLAIM_DAO_FRUIT_DF_S01'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH1_EXECUTE_T01_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH1_COMPLETE_CLOSURE'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH1_SETTLE_OFFLINE_AUTO'; readonly nowMs: number; readonly strategy: V13AutoExploreStrategyId; readonly txId: string }
  | { readonly type: 'CH2_ENTER_MAP'; readonly mapId: V13Ch2MapId; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_SWITCH_WORLD_STATE'; readonly targetWorldState: V13WorldStateMode; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_RECOVER_WORLD_STATE'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_EXPLORE_NODE'; readonly nodeId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_COMPLETE_ANCHOR_Q2'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_ADVANCE_PROOF_P03'; readonly targetState: 'S1' | 'S2'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_COMPLETE_TIME_TRIAL_Q3'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_CLAIM_DAO_FRUIT_DF_S02'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_EXECUTE_T02_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_UNLOCK_AUTHORITY'; readonly authorityId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_UPGRADE_AUTHORITY'; readonly authorityId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_COMPLETE_MAIN_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_COMPLETE_SIDE_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_TRIGGER_HIDDEN_EVENT'; readonly eventId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_RUN_REPEATABLE_EVENT'; readonly eventId: string; readonly cycleKey: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_PURCHASE_OPTIONAL_SINK'; readonly sinkId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_FIGHT_TARGET'; readonly targetId: string; readonly isBoss: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH2_SETTLE_OFFLINE_AUTO'; readonly nowMs: number; readonly strategy: V13AutoExploreStrategyId; readonly txId: string }
  | { readonly type: 'CH2_RECONCILE_D41_LEGACY_QUAL'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_ENTER_MAP'; readonly mapId: V13Ch3MapId; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_EXPLORE_NODE'; readonly nodeId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_INIT_CAUSAL_TREE_Q4'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_ADVANCE_CAUSAL_NODE'; readonly branchId: string; readonly nodeId: string; readonly isAutoExplore?: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_EXPLORE_CAUSAL_PROJECTION'; readonly branchId: string; readonly alternativeChoiceNodeId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_ADVANCE_PROOF_P02'; readonly targetState: 'S1' | 'S2'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_COMPLETE_CONVERGE_Q5'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_CLAIM_DAO_FRUIT_DF_S03'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_EXECUTE_T03_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_COMPLETE_POST_REVERSE_TRIAL'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_CLAIM_DAO_FRUIT_DF_S04'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_EXECUTE_T04_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_UNLOCK_AUTHORITY'; readonly authorityId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_UPGRADE_AUTHORITY'; readonly authorityId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_COMPLETE_MAIN_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_COMPLETE_SIDE_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_TRIGGER_HIDDEN_EVENT'; readonly eventId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_RUN_REPEATABLE_EVENT'; readonly eventId: string; readonly cycleKey: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_PURCHASE_OPTIONAL_SINK'; readonly sinkId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_FIGHT_TARGET'; readonly targetId: string; readonly isBoss: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH3_SETTLE_OFFLINE_AUTO'; readonly nowMs: number; readonly strategy: V13AutoExploreStrategyId; readonly txId: string }
  | { readonly type: 'D44_RECONCILE_LEGACY_AUTH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_ENTER_MAP'; readonly mapId: V13Ch4MapId; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_EXPLORE_NODE'; readonly nodeId: string; readonly offlineMode?: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_COMPLETE_DAO_CONSTRUCT_Q6'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_UNLOCK_FUSION_HALL'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_APPLY_SUPPRESSION'; readonly stacks?: number; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_RECOVER_SUPPRESSION'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_COMPLETE_SUPPRESSION_TRIAL_AUTH01_A2'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_COMPLETE_DAO_END_TRIAL_Q7'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_ADVANCE_PROOF_P01'; readonly targetState: 'S1' | 'S2'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_CLAIM_DAO_FRUIT_DF_S05'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_ATTEMPT_T05_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_UPGRADE_DAO'; readonly daoId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_CONFIGURE_DAO_BUILD'; readonly build: V13ActiveDaoBuild; readonly inCombat?: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_APPLY_BUILD_PRESET'; readonly presetId: string; readonly equipFusionIfUnlocked?: boolean; readonly requireFullAuthoritySynergy?: boolean; readonly inCombat?: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_RESEARCH_BASIC_FUSION'; readonly daoA: string; readonly daoB: string; readonly targetTier: 1 | 2 | 3; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_RESEARCH_ADVANCED_FUSION'; readonly advancedFusionId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_COMPLETE_MAIN_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_COMPLETE_SIDE_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_TRIGGER_HIDDEN_EVENT'; readonly eventId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_RUN_REPEATABLE_EVENT'; readonly eventId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_PURCHASE_OPTIONAL_SINK'; readonly sinkId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_FIGHT_TARGET'; readonly targetId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH4_SETTLE_OFFLINE_AUTO'; readonly elapsedMs: number; readonly strategy: V13AutoExploreStrategyId; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_ENTER_MAP'; readonly mapId: V13Ch5MapId; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_EXPLORE_NODE'; readonly nodeId: string; readonly offlineMode?: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_RECOVER_EXISTENCE'; readonly source: 'SAFE_NODE' | 'ANCHOR_03' | 'EMERGENCY_EVACUATE'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_PERFORM_T05_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_UNLOCK_Q8_ANCHOR03_AUTH05'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_SWITCH_WORLD_STATE'; readonly targetWorldState: V13WorldStateMode; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_COMPLETE_MAIN_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_COMPLETE_SIDE_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_TRIGGER_HIDDEN_EVENT'; readonly eventId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_RUN_REPEATABLE_EVENT'; readonly eventId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_PURCHASE_OPTIONAL_SINK'; readonly sinkId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_FIGHT_TARGET'; readonly targetId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_COMPLETE_PROOF_P04'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_CLAIM_DAO_FRUIT_DF_S06'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_PERFORM_T06_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_CLOSE_CHAPTER'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_ATTEMPT_T07_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_SETTLE_OFFLINE_AUTO'; readonly elapsedMs: number; readonly strategy: V13AutoExploreStrategyId; readonly mapId?: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH5_CRITICAL_SAFE_EVACUATE'; readonly targetSafeMapId?: 'XIII-17'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'D56_RECONCILE_LEGACY_DAO_COST'; readonly legacyCurveConfirmed?: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_ENTER_MAP'; readonly mapId: V13Ch6MapId; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_EXPLORE_NODE'; readonly nodeId: string; readonly offlineMode?: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_COMPLETE_MAIN_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_COMPLETE_SIDE_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_TRIGGER_HIDDEN_EVENT'; readonly eventId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_RUN_REPEATABLE_EVENT'; readonly eventId: string; readonly cycleKey: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_CLAIM_OPTIONAL_SINK'; readonly sinkId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_FIGHT_TARGET'; readonly targetId: string; readonly activeCounterAuthorityOverride?: string | null; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_RUN_TRUE_SELF_TRIAL'; readonly trialId: V13TrueSelfTrialDef['trialId']; readonly difficulty: V13TrueSelfDifficulty; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_UPGRADE_LEGACY_STELE'; readonly steleId: string; readonly evidenceInput?: V13HistoricalEvidenceInput; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_CLAIM_DAO_FRUIT_DF_S07'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_PERFORM_T07_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_UNLOCK_Q9'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_COMPLETE_PROOF_P06'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_CLAIM_DAO_FRUIT_DF_S08'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_PERFORM_T08_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_CLOSE_CHAPTER'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_SETTLE_OFFLINE'; readonly elapsedMs: number; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH6_RUN_AUTO_EXPLORE_STEP'; readonly strategy: V13AutoExploreStrategyId; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_INIT'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_ENTER_MAP'; readonly mapId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_CLAIM_XIII24_WORLD_HEART'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_EXPLORE_NODE'; readonly nodeId: string; readonly isOffline?: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_ADVANCE_PRIMORDIAL_RESEARCH'; readonly researchId: string; readonly targetStage: Exclude<V13PrimordialResearchStage, 'undiscovered'>; readonly evidenceIds?: readonly string[]; readonly crossVerified?: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_COMPLETE_MAIN_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_COMPLETE_SIDE_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_TRIGGER_HIDDEN_EVENT'; readonly eventId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_RUN_REPEATABLE_EVENT'; readonly eventId: string; readonly cycleKey: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_SPEND_OPTIONAL_SINK'; readonly sinkId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_FIGHT_TARGET'; readonly targetId: string; readonly isBoss: boolean; readonly counterMode?: 'auto' | 'optimal' | 'uncountered' | 'wrong_counter'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_UNLOCK_AUTH04_A4_QUAL'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_EXECUTE_CT_B07_NODE'; readonly nodeId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_EXPLORE_CT_B07_PROJECTION'; readonly alternativeChoiceNodeId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_CLAIM_DF_S09'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_PERFORM_T09_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_GRANT_Q10_PERMISSION'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_ADVANCE_P07_PROOF'; readonly targetState: 'S1' | 'S2'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_CLAIM_DF_S10'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_PERFORM_T10_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_CLOSE_CHAPTER'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH7_SETTLE_OFFLINE'; readonly elapsedMs: number; readonly strategy?: V13AutoExploreStrategyId; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_INIT'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_ENTER_MAP'; readonly mapId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_TOGGLE_LIFE_DEATH'; readonly targetState: 'LIFE' | 'DEATH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_VERIFY_CONTINUITY'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_EXPLORE_NODE'; readonly nodeId: string; readonly isOffline?: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_ADVANCE_P05_PROOF'; readonly targetState: 'S1' | 'S2'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_UNLOCK_AUTH06_QUAL'; readonly tier: 2 | 4; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_CLAIM_DF_S11'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_PERFORM_T11_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_COMPLETE_FORMLESS_STUDY'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_COMPLETE_ANCHOR04'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_UNLOCK_AUTH07_A4_QUAL'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_CLAIM_DF_S12_PRE'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_CERTIFY_UNIFICATION'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_ADVANCE_T12_RITUAL'; readonly stageId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_PERFORM_T12_BREAKTHROUGH'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_FIGHT_TARGET'; readonly targetId: string; readonly isBoss: boolean; readonly counterMode?: 'auto' | 'optimal' | 'uncountered' | 'wrong_counter'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_RUN_FB01_ENCOUNTER'; readonly isOnlineRealRun?: boolean; readonly cohort?: 'min' | 'std' | 'deep'; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_CHOOSE_ENDING'; readonly endingId: 'eternal_guardian' | 'transcend_all_worlds' | 'eternal_longevity'; readonly playerConfirmedSelection: boolean; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_COMPLETE_MAIN_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_COMPLETE_SIDE_QUEST'; readonly questId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_TRIGGER_HIDDEN_EVENT'; readonly eventId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_RUN_REPEATABLE_EVENT'; readonly eventId: string; readonly cycleKey: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_SPEND_OPTIONAL_SINK'; readonly sinkId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH8_SETTLE_OFFLINE'; readonly elapsedMs: number; readonly strategy?: V13AutoExploreStrategyId; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH9_ENTER_HIDDEN_MAP'; readonly mapId: V13HiddenMapId; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH9_EXPLORE_NODE'; readonly nodeId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH9_TRIGGER_HIDDEN_EVENT'; readonly eventId: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH9_CHALLENGE_BOSS'; readonly mapId: V13HiddenMapId; readonly presetId?: string; readonly txId: string; readonly timestamp: number }
  | { readonly type: 'CH9_COMPLETE_QUEST_CHAIN'; readonly mapId: V13HiddenMapId; readonly txId: string; readonly timestamp: number };

export interface V13HostDomainActionResult {
  readonly ok: boolean;
  readonly actionType: V13HostDomainAction['type'];
  readonly domainService: string;
  readonly persisted: boolean;
  readonly hostState: GameState;
  readonly state: Volume13State;
  readonly feedback: V13UserFeedback;
  readonly detail?: Record<string, unknown>;
}

function finalizeHostMutation(
  baseHost: GameState,
  nextV13: Volume13State,
  actionType: V13HostDomainAction['type'],
  domainService: string,
  feedback: V13UserFeedback,
  hostPersistenceAdapter?: V13HostPersistenceAdapter,
  detail?: Record<string, unknown>
): V13HostDomainActionResult {
  const prep = prepareV13ForHostPersist(nextV13);
  if (!prep.ok) {
    return {
      ok: false,
      actionType,
      domainService,
      persisted: false,
      hostState: baseHost,
      state: baseHost.volume13 ?? createDefaultVolume13State(),
      feedback: prep.feedback,
      detail,
    };
  }
  const candidateHost: GameState = { ...baseHost, volume13: prep.state };
  if (hostPersistenceAdapter) {
    const pRes = hostPersistenceAdapter.persistHostState(candidateHost);
    if (!pRes.ok) {
      return {
        ok: false,
        actionType,
        domainService,
        persisted: false,
        hostState: baseHost,
        state: baseHost.volume13 ?? createDefaultVolume13State(),
        feedback: buildV13UserFeedback(
          pRes.outcomeUnknown ? 'ERR_COMMIT_UNKNOWN' : 'ERR_V13_PERSIST_FAILED',
          pRes.error
        ),
        detail,
      };
    }
    return {
      ok: true,
      actionType,
      domainService,
      persisted: true,
      hostState: candidateHost,
      state: prep.state,
      feedback,
      detail,
    };
  }
  return {
    ok: true,
    actionType,
    domainService,
    persisted: false,
    hostState: candidateHost,
    state: prep.state,
    feedback,
    detail,
  };
}

/**
 * WP-04 (D30): Unified, type-safe host-to-domain action dispatcher covering all 25 UI operations.
 */
export function dispatchV13HostDomainAction(
  hostState: GameState,
  action: V13HostDomainAction,
  opts: {
    readonly quarantineReadOnly?: boolean;
    readonly hostPersistenceAdapter?: V13HostPersistenceAdapter;
    readonly persistenceAdapter?: V13PersistenceAdapter;
    readonly trustedSaveSlotId?: string;
    readonly trustedNowMs?: number;
    readonly runtimeMode?: 'ONLINE_REAL' | 'OFFLINE' | 'AUTO_EXPLORE' | 'TEST_FIXTURE';
  } = {}
): V13HostDomainActionResult {
  const v13 = hostState.volume13 ?? createDefaultVolume13State();

  if (action.type === 'RECONCILE_SAVE_RECOVERY') {
    if (opts.hostPersistenceAdapter) {
      const rec = confirmOrRecoverPendingHostCommit(hostState, opts.hostPersistenceAdapter);
      const nextV13 = rec.hostState.volume13 ?? v13;
      return {
        ok: rec.ok,
        actionType: action.type,
        domainService: 'productionPersistence.confirmOrRecoverPendingHostCommit',
        persisted: false,
        hostState: rec.hostState,
        state: nextV13,
        feedback: rec.ok
          ? buildV13UserFeedback('OK', `已核对存储状态：${rec.resolution}`)
          : buildV13UserFeedback('ERR_COMMIT_UNKNOWN', rec.error),
        detail: { resolution: rec.resolution },
      };
    }
    const rec = reconcileV13PendingCommitGuard(v13, action.resolution);
    return {
      ok: rec.ok,
      actionType: action.type,
      domainService: 'v13HostSaveCoordinator.reconcileV13PendingCommitGuard',
      persisted: false,
      hostState: { ...hostState, volume13: rec.state },
      state: rec.state,
      feedback: rec.feedback,
      detail: { resolution: rec.resolution },
    };
  }

  if (opts.quarantineReadOnly) {
    return {
      ok: false,
      actionType: action.type,
      domainService: 'v13HostActionDispatcher.quarantineGuard',
      persisted: false,
      hostState,
      state: v13,
      feedback: buildV13UserFeedback('ERR_QUARANTINE_READ_ONLY'),
    };
  }

  if (v13.pendingCommitGuard) {
    return {
      ok: false,
      actionType: action.type,
      domainService: 'v13HostActionDispatcher.commitUnknownGuard',
      persisted: false,
      hostState,
      state: v13,
      feedback: buildV13UserFeedback('ERR_COMMIT_UNKNOWN', `待核对事务 ${v13.pendingCommitGuard.txId}`),
    };
  }

  switch (action.type) {
    case 'FORMAL_ENTRY': {
      const res = executeHostFormalVolume13Entry(hostState, {
        slotId: action.slotId,
        storage: action.storage,
        txId: action.txId,
        timestamp: action.timestamp,
        playerConfirmedEntry: action.playerConfirmedEntry,
        persistenceAdapter: opts.persistenceAdapter,
        hostPersistenceAdapter: opts.hostPersistenceAdapter,
      });
      return {
        ok: res.ok,
        actionType: action.type,
        domainService: 'entryService.enterVolume13Formal',
        persisted: res.persisted,
        hostState: res.hostState,
        state: res.state,
        feedback: res.feedback,
        detail: { status: res.status, backupKey: res.backupKey, missingRequirements: res.missingRequirements },
      };
    }

    case 'REALM_BREAKTHROUGH': {
      const candidateHost: GameState = structuredClone(hostState);
      const res = executeV13Breakthrough(candidateHost, {
        targetStage: action.targetStage,
        txId: action.txId,
        timestamp: action.timestamp,
        hostPersistenceAdapter: opts.hostPersistenceAdapter,
      });
      if (!res.ok || !res.volume13State) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'realmService.executeV13Breakthrough',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail ?? undefined),
          detail: { status: res.status },
        };
      }
      return {
        ok: true,
        actionType: action.type,
        domainService: 'realmService.executeV13Breakthrough',
        persisted: res.persistedHostAtomic,
        hostState: candidateHost,
        state: res.volume13State,
        feedback: buildV13UserFeedback('OK', `已突破至 ${action.targetStage}`),
        detail: { copperDeducted: res.copperDeducted },
      };
    }

    case 'ENTER_MAP': {
      const gate = checkV13MapContentGate(action.mapId);
      if (!gate.allowed) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'explorationService.enterV13Map',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(gate.errorCode ?? 'ERR_CONTENT_PENDING', gate.reason),
          detail: { mapId: action.mapId, mapKind: gate.mapKind, status: gate.status },
        };
      }
      const res = enterV13Map(v13, {
        mapId: action.mapId,
        txId: action.txId,
        timestamp: action.timestamp,
        persistenceAdapter: opts.persistenceAdapter,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'explorationService.enterV13Map',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail ?? undefined),
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        'explorationService.enterV13Map',
        buildV13UserFeedback('OK', `已进入地图 ${action.mapId}`),
        opts.hostPersistenceAdapter
      );
    }

    case 'EXPLORE_NODE': {
      const gate = checkV13MapContentGate(action.mapId);
      if (!gate.allowed) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'explorationService.exploreV13Node',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(gate.errorCode ?? 'ERR_CONTENT_PENDING', gate.reason),
          detail: { mapId: action.mapId, nodeId: action.nodeId, rewardsMinted: 0 },
        };
      }
      const res = exploreV13Node(v13, {
        nodeId: action.nodeId,
        mode: action.isOnline ? 'ONLINE' : 'OFFLINE',
        txId: action.txId,
        timestamp: action.timestamp,
        persistenceAdapter: opts.persistenceAdapter,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'explorationService.exploreV13Node',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail ?? undefined),
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        'explorationService.exploreV13Node',
        buildV13UserFeedback('OK', `已完成探索节点 ${action.nodeId}`),
        opts.hostPersistenceAdapter
      );
    }

    case 'SWITCH_WORLD_STATE': {
      const res = switchV13WorldState(v13, {
        targetWorldState: action.targetWorldState,
        txId: action.txId,
        timestamp: action.timestamp,
        persistenceAdapter: opts.persistenceAdapter,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'worldStateService.switchV13WorldState',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail ?? undefined),
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        'worldStateService.switchV13WorldState',
        buildV13UserFeedback('OK', `世界态已切换至 ${action.targetWorldState}`),
        opts.hostPersistenceAdapter
      );
    }

    case 'GROW_ANCHOR': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const res = upgradeV13Anchor(v13, {
        anchorId: action.anchorId,
        txId: action.txId,
        timestamp: action.timestamp,
        persistenceAdapter: opts.persistenceAdapter,
        hostState: candidateHost,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'worldStateService.upgradeV13Anchor',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail ?? undefined),
        };
      }
      return finalizeHostMutation(
        candidateHost,
        res.state,
        action.type,
        'worldStateService.upgradeV13Anchor',
        buildV13UserFeedback('OK', `锚点 ${action.anchorId} 成长已提交`),
        opts.hostPersistenceAdapter
      );
    }

    case 'CHOOSE_CAUSAL_BRANCH': {
      const res = unlockV13CausalNode(v13, {
        branchId: action.branchId,
        nodeId: action.nodeId,
        txId: action.txId,
        timestamp: action.timestamp,
        persistenceAdapter: opts.persistenceAdapter,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'causalService.unlockV13CausalNode',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail ?? undefined),
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        'causalService.unlockV13CausalNode',
        buildV13UserFeedback('OK', `因果节点 ${action.nodeId} 已提交`),
        opts.hostPersistenceAdapter
      );
    }

    case 'UNLOCK_OR_UPGRADE_DAO': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const res = upgradeV13DaoLevel(v13, {
        daoId: action.daoId,
        txId: action.txId,
        timestamp: action.timestamp,
        persistenceAdapter: opts.persistenceAdapter,
        hostState: candidateHost,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'daoService.upgradeV13DaoLevel',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail ?? undefined),
        };
      }
      return finalizeHostMutation(
        candidateHost,
        res.state,
        action.type,
        'daoService.upgradeV13DaoLevel',
        buildV13UserFeedback('OK', `大道 ${action.daoId} 已进阶`),
        opts.hostPersistenceAdapter
      );
    }

    case 'CHALLENGE_DAO_TRIAL': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const res = challengeV13DaoTrial(candidateHost, {
        daoId: action.daoId,
        isOnlineRealRun: action.isOnlineRealRun,
        isAutoExplore: action.isAutoExplore ?? false,
        runtimeMode: opts.runtimeMode,
        saveSlotId: action.saveSlotId,
        trustedSaveSlotId: opts.trustedSaveSlotId,
        entryMapId: action.entryMapId,
        cycleKey: action.cycleKey,
        txId: action.txId,
        timestamp: action.timestamp,
        trustedNowMs: opts.trustedNowMs ?? Date.now(),
        persistenceAdapter: opts.persistenceAdapter,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'daoTrialService.challengeV13DaoTrial',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_DAO_TRIAL', res.errorDetail ?? undefined),
          detail: { bossId: res.bossId, victory: res.victory, combat: res.combat },
        };
      }
      return finalizeHostMutation(
        candidateHost,
        res.state,
        action.type,
        'daoTrialService.challengeV13DaoTrial',
        buildV13UserFeedback(
          'OK',
          res.isFirstClear
            ? `大道试炼 ${res.bossId} 首通成功（+${res.daoOriginGranted} 大道本源，+${res.transcendMarkGranted} 超脱印记，已解锁 ${action.daoId} D9 资格）`
            : `大道试炼 ${res.bossId} 挑战胜利（+${res.daoOriginGranted} 大道本源）`
        ),
        opts.hostPersistenceAdapter,
        {
          bossId: res.bossId,
          victory: res.victory,
          isFirstClear: res.isFirstClear,
          daoOriginGranted: res.daoOriginGranted,
          transcendMarkGranted: res.transcendMarkGranted,
          combat: res.combat,
        }
      );
    }

    case 'SWITCH_BUILD_PRESET': {
      const res = action.presetId
        ? applyV13OfficialBuildPreset(v13, {
            presetId: action.presetId,
            inCombat: action.inCombat,
            txId: action.txId,
            timestamp: action.timestamp,
            persistenceAdapter: opts.persistenceAdapter,
          })
        : setV13ActiveDaoBuild(v13, {
            build: action.build!,
            inCombat: action.inCombat,
            txId: action.txId,
            timestamp: action.timestamp,
            persistenceAdapter: opts.persistenceAdapter,
          });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: action.presetId
            ? 'buildService.applyV13OfficialBuildPreset'
            : 'buildService.setV13ActiveDaoBuild',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail ?? undefined),
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        action.presetId
          ? 'buildService.applyV13OfficialBuildPreset'
          : 'buildService.setV13ActiveDaoBuild',
        buildV13UserFeedback('OK', `构筑已切换为 ${action.presetId ?? '自定义构筑'}`),
        opts.hostPersistenceAdapter
      );
    }

    case 'RESEARCH_FUSION': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const res =
        action.kind === 'basic'
          ? discoverAndResearchBasicFusion(v13, {
              daoA: action.daoA,
              daoB: action.daoB,
              targetTier: action.targetTier,
              txId: action.txId,
              timestamp: action.timestamp,
              persistenceAdapter: opts.persistenceAdapter,
              hostState: candidateHost,
            })
          : researchAdvancedFusion(v13, {
              advancedFusionId: action.advancedFusionId,
              txId: action.txId,
              timestamp: action.timestamp,
              persistenceAdapter: opts.persistenceAdapter,
              hostState: candidateHost,
            });
      const svc =
        action.kind === 'basic'
          ? 'fusionService.discoverAndResearchBasicFusion'
          : 'fusionService.researchAdvancedFusion';
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: svc,
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail ?? undefined),
        };
      }
      return finalizeHostMutation(
        candidateHost,
        res.state,
        action.type,
        svc,
        buildV13UserFeedback('OK', '融合研究已提交'),
        opts.hostPersistenceAdapter
      );
    }

    case 'GROW_AUTHORITY': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const res =
        action.mode === 'unlock'
          ? unlockV13Authority(v13, {
              authorityId: action.authorityId,
              txId: action.txId,
              timestamp: action.timestamp,
              persistenceAdapter: opts.persistenceAdapter,
            })
          : upgradeV13AuthorityLevel(v13, {
              authorityId: action.authorityId,
              txId: action.txId,
              timestamp: action.timestamp,
              persistenceAdapter: opts.persistenceAdapter,
              hostState: candidateHost,
            });
      const svc =
        action.mode === 'unlock'
          ? 'authorityService.unlockV13Authority'
          : 'authorityService.upgradeV13AuthorityLevel';
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: svc,
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail ?? undefined),
        };
      }
      return finalizeHostMutation(
        candidateHost,
        res.state,
        action.type,
        svc,
        buildV13UserFeedback('OK', `超脱权能 ${action.authorityId} 已更新`),
        opts.hostPersistenceAdapter
      );
    }

    case 'CERTIFY_SEVEN_AUTHORITY_UNIFICATION': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const res = certifyV13AuthorityUnification(v13, {
        txId: action.txId,
        timestamp: action.timestamp,
        persistenceAdapter: opts.persistenceAdapter,
        hostState: candidateHost,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'authorityService.certifyV13AuthorityUnification',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail ?? undefined),
        };
      }
      return finalizeHostMutation(
        candidateHost,
        res.state,
        action.type,
        'authorityService.certifyV13AuthorityUnification',
        buildV13UserFeedback('OK', '七权归一认证已完成'),
        opts.hostPersistenceAdapter
      );
    }

    case 'GROW_OR_SWITCH_DOMAIN': {
      if (action.mode === 'upgrade') {
        const res = upgradeTranscendDomain(v13, action.domainId, {
          txId: action.txId,
          timestamp: action.timestamp,
          hostState,
        });
        if (!res.ok) {
          return {
            ok: false,
            actionType: action.type,
            domainService: 'domainService.upgradeTranscendDomain',
            persisted: false,
            hostState,
            state: v13,
            feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
          };
        }
        const nextHost =
          typeof res.hostCopperAfter === 'number' ? { ...hostState, copper: res.hostCopperAfter } : hostState;
        return finalizeHostMutation(
          nextHost,
          res.state,
          action.type,
          'domainService.upgradeTranscendDomain',
          buildV13UserFeedback('OK', `超脱道域 ${action.domainId} 已升级`),
          opts.hostPersistenceAdapter
        );
      }
      const res = switchActiveTranscendDomain(v13, action.domainId, {
        inActiveCombat: action.inActiveCombat,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'domainService.switchActiveTranscendDomain',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        'domainService.switchActiveTranscendDomain',
        buildV13UserFeedback('OK', `当前超脱道域已切换为 ${action.domainId ?? '无'}`),
        opts.hostPersistenceAdapter
      );
    }

    case 'CHALLENGE_TRUE_SELF_TRIAL': {
      const res = runTrueSelfTrialChallenge(v13, action.trialId, action.difficulty, action.profile, {
        txId: action.txId,
        timestamp: action.timestamp,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'trueSelfService.runTrueSelfTrialChallenge',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
          detail: { victory: res.victory, d14Issued: res.d14Issued },
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        'trueSelfService.runTrueSelfTrialChallenge',
        buildV13UserFeedback(
          'OK',
          `真我试炼 ${action.trialId}（${action.difficulty}）${res.victory ? '通关' : '未胜'}${res.d14Issued ? '，已签发 D14' : ''}`
        ),
        opts.hostPersistenceAdapter,
        { victory: res.victory, d14Issued: res.d14Issued, d14CompletionId: res.d14CompletionId }
      );
    }

    case 'UPGRADE_LEGACY_STELE': {
      const res = upgradeLegacyStele(v13, action.steleId, action.evidenceInput, {
        txId: action.txId,
        timestamp: action.timestamp,
        hostState,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'steleService.upgradeLegacyStele',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
        };
      }
      const nextHost =
        typeof res.hostCopperAfter === 'number' ? { ...hostState, copper: res.hostCopperAfter } : hostState;
      return finalizeHostMutation(
        nextHost,
        res.state,
        action.type,
        'steleService.upgradeLegacyStele',
        buildV13UserFeedback('OK', `长生碑 ${action.steleId} 已升至 L${res.newLevel}`),
        opts.hostPersistenceAdapter,
        { steleId: action.steleId, newLevel: res.newLevel }
      );
    }

    case 'ASCEND_OR_EQUIP_LEGACY_EQUIPMENT': {
      if (action.mode === 'ascend') {
        const res = ascendLegacyEquipment(v13, action.itemId, {
          txId: action.txId,
          timestamp: action.timestamp,
          hostState,
        });
        if (!res.ok) {
          return {
            ok: false,
            actionType: action.type,
            domainService: 'legacyAscensionService.ascendLegacyEquipment',
            persisted: false,
            hostState,
            state: v13,
            feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
          };
        }
        const nextHost =
          typeof res.hostCopperAfter === 'number' ? { ...hostState, copper: res.hostCopperAfter } : hostState;
        return finalizeHostMutation(
          nextHost,
          res.state,
          action.type,
          'legacyAscensionService.ascendLegacyEquipment',
          buildV13UserFeedback('OK', `历史装备 ${action.itemId} 升华成功`),
          opts.hostPersistenceAdapter
        );
      }
      const res = setLegacyEquipmentActive(v13, action.itemId, action.activate);
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'legacyAscensionService.setLegacyEquipmentActive',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        'legacyAscensionService.setLegacyEquipmentActive',
        buildV13UserFeedback('OK', `历史升华装备 ${action.itemId} 已${action.activate ? '启用' : '停用'}`),
        opts.hostPersistenceAdapter
      );
    }

    case 'UNLOCK_MAIN_RESONANCE_SLOT': {
      const res = unlockMainResonanceSlot(v13, action.slotId, {
        txId: action.txId,
        timestamp: action.timestamp,
        hostState,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'legacyAscensionService.unlockMainResonanceSlot',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
        };
      }
      const nextHost =
        res.hostCopperAfter !== null ? { ...hostState, copper: res.hostCopperAfter } : hostState;
      return finalizeHostMutation(
        nextHost,
        res.state,
        action.type,
        'legacyAscensionService.unlockMainResonanceSlot',
        buildV13UserFeedback('OK', `主共鸣印记槽位 ${action.slotId} 已永久解锁`),
        opts.hostPersistenceAdapter
      );
    }

    case 'ASSIGN_MAIN_RESONANCE_SLOT': {
      const res = assignLegacyEquipmentToResonanceSlot(v13, action.slotId, action.itemId);
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'legacyAscensionService.assignLegacyEquipmentToResonanceSlot',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        'legacyAscensionService.assignLegacyEquipmentToResonanceSlot',
        buildV13UserFeedback('OK', `主共鸣槽位 ${action.slotId} 已免费更新（零资源消耗）`),
        opts.hostPersistenceAdapter
      );
    }

    case 'UPGRADE_V13_TECHNIQUE_LEVEL': {
      const res = upgradeV13TechniqueLevel(v13, action.techniqueId, {
        txId: action.txId,
        timestampMs: action.timestamp,
        hostState,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'techniqueSkillService.upgradeV13TechniqueLevel',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail),
        };
      }
      const nextHost =
        res.hostCopperAfter !== null ? { ...hostState, copper: res.hostCopperAfter } : hostState;
      return finalizeHostMutation(
        nextHost,
        res.state,
        action.type,
        'techniqueSkillService.upgradeV13TechniqueLevel',
        buildV13UserFeedback('OK', `功法 ${action.techniqueId} 已升至 L${res.newLevel}`),
        opts.hostPersistenceAdapter
      );
    }

    case 'UPGRADE_V13_TECHNIQUE_BATCH': {
      const curLv = getV13TechniqueLevel(v13, action.techniqueId);
      if (
        V13_TECHNIQUE_MAP[action.techniqueId] &&
        Number.isSafeInteger(action.targetLevel) &&
        action.targetLevel === curLv + 1 &&
        curLv < 5
      ) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'techniqueSkillService.upgradeV13TechniqueBatch',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(
            'ERR_TECHNIQUE_BATCH_MIN_SPAN_REQUIRED',
            `功法 ${action.techniqueId} 当前 L${curLv}，批量修炼目标须在 L${curLv + 2}..L5；单级升级请使用单级入口`
          ),
        };
      }
      const workingHost: GameState = { ...hostState };
      const res = upgradeV13TechniqueBatch(v13, action.techniqueId, action.targetLevel, {
        txId: action.txId,
        timestampMs: action.timestamp,
        expectedStateRevision: action.expectedStateRevision,
        saveSlotId: action.saveSlotId,
        hostState: workingHost,
        persistenceAdapter: opts.persistenceAdapter,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'techniqueSkillService.upgradeV13TechniqueBatch',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail),
        };
      }
      const nextHost =
        res.hostCopperAfter !== null ? { ...hostState, copper: res.hostCopperAfter } : hostState;
      const finalized = finalizeHostMutation(
        nextHost,
        res.state,
        action.type,
        'techniqueSkillService.upgradeV13TechniqueBatch',
        buildV13UserFeedback(
          'OK',
          `功法 ${action.techniqueId} 已批量修炼至 L${res.newLevel}（L${res.previousLevel}→L${res.newLevel}）`
        ),
        opts.hostPersistenceAdapter,
        {
          techniqueId: action.techniqueId,
          previousLevel: res.previousLevel,
          newLevel: res.newLevel,
          paidAll9: res.paidAll9,
        }
      );
      if (!finalized.ok) {
        return {
          ...finalized,
          hostState,
          state: v13,
        };
      }
      return finalized;
    }

    case 'UPGRADE_V13_SKILL_LEVEL': {
      const res = upgradeV13SkillLevel(v13, action.skillId, {
        txId: action.txId,
        timestampMs: action.timestamp,
        hostState,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'techniqueSkillService.upgradeV13SkillLevel',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail),
        };
      }
      const nextHost =
        res.hostCopperAfter !== null ? { ...hostState, copper: res.hostCopperAfter } : hostState;
      return finalizeHostMutation(
        nextHost,
        res.state,
        action.type,
        'techniqueSkillService.upgradeV13SkillLevel',
        buildV13UserFeedback('OK', `技能 ${action.skillId} 已升至 L${res.newLevel}`),
        opts.hostPersistenceAdapter
      );
    }

    case 'UPGRADE_V13_SKILL_BATCH': {
      const curLv = getV13SkillLevel(v13, action.skillId);
      if (
        V13_SKILL_MAP[action.skillId] &&
        Number.isSafeInteger(action.targetLevel) &&
        action.targetLevel === curLv + 1 &&
        curLv < 10
      ) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'techniqueSkillService.upgradeV13SkillBatch',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(
            'ERR_SKILL_BATCH_MIN_SPAN_REQUIRED',
            `技能 ${action.skillId} 当前 L${curLv}，批量参悟目标须在 L${curLv + 2}..L10；单级升级请使用单级入口`
          ),
        };
      }
      const workingHost: GameState = { ...hostState };
      const res = upgradeV13SkillBatch(v13, action.skillId, action.targetLevel, {
        txId: action.txId,
        timestampMs: action.timestamp,
        expectedStateRevision: action.expectedStateRevision,
        saveSlotId: action.saveSlotId,
        hostState: workingHost,
        persistenceAdapter: opts.persistenceAdapter,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'techniqueSkillService.upgradeV13SkillBatch',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', res.errorDetail),
        };
      }
      const nextHost =
        res.hostCopperAfter !== null ? { ...hostState, copper: res.hostCopperAfter } : hostState;
      const finalized = finalizeHostMutation(
        nextHost,
        res.state,
        action.type,
        'techniqueSkillService.upgradeV13SkillBatch',
        buildV13UserFeedback(
          'OK',
          `技能 ${action.skillId} 已批量参悟至 L${res.newLevel}（L${res.previousLevel}→L${res.newLevel}）`
        ),
        opts.hostPersistenceAdapter,
        {
          skillId: action.skillId,
          previousLevel: res.previousLevel,
          newLevel: res.newLevel,
          paidAll9: res.paidAll9,
        }
      );
      if (!finalized.ok) {
        return {
          ...finalized,
          hostState,
          state: v13,
        };
      }
      return finalized;
    }

    case 'START_RECONSTRUCTED_WORLD': {
      const workingHost: GameState = { ...hostState };
      const res = payWorldStartupCost(v13, action.worldId, {
        txId: action.txId,
        timestamp: action.timestamp,
        hostState: workingHost,
      });
      if (!res.ok) {
        const detail = res.reserveBlock
          ? `${res.reserveBlock.reasonZh} ${res.reserveBlock.recoveryGuidanceZh}`
          : undefined;
        return {
          ok: false,
          actionType: action.type,
          domainService: 'worldService.payWorldStartupCost',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', detail),
        };
      }
      const nextHostState: GameState =
        typeof res.remainingCopperBalance === 'number'
          ? { ...hostState, copper: res.remainingCopperBalance }
          : workingHost;
      return finalizeHostMutation(
        nextHostState,
        res.state,
        action.type,
        'worldService.payWorldStartupCost',
        buildV13UserFeedback('OK', `重构世界 ${action.worldId} 启动支付已完成（铜钱费用 ${res.copperFeePaid}）`),
        opts.hostPersistenceAdapter
      );
    }

    case 'DEVELOP_RECONSTRUCTED_WORLD': {
      if (action.setActiveOnly || !action.actionType) {
        const res = setActiveReconstructionWorld(v13, action.worldId);
        if (!res.ok) {
          return {
            ok: false,
            actionType: action.type,
            domainService: 'worldService.setActiveReconstructionWorld',
            persisted: false,
            hostState,
            state: v13,
            feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
          };
        }
        return finalizeHostMutation(
          hostState,
          res.state,
          action.type,
          'worldService.setActiveReconstructionWorld',
          buildV13UserFeedback('OK', `当前主重构世界已切换为 ${action.worldId}`),
          opts.hostPersistenceAdapter
        );
      }
      const res = performWorldDevelopmentAction(v13, action.worldId, action.actionType, {
        txId: action.txId,
        timestamp: action.timestamp,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'worldService.performWorldDevelopmentAction',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        'worldService.performWorldDevelopmentAction',
        buildV13UserFeedback('OK', `重构世界 ${action.worldId} 发展动作 ${action.actionType} 已提交`),
        opts.hostPersistenceAdapter
      );
    }

    case 'CHALLENGE_WORLD_BOSS': {
      const res = challengeWorldBossAndCompleteWs5(v13, action.worldId, action.profile, {
        txId: action.txId,
        timestamp: action.timestamp,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'worldService.challengeWorldBossAndCompleteWs5',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        'worldService.challengeWorldBossAndCompleteWs5',
        buildV13UserFeedback('OK', `重构世界 ${action.worldId} 首领挑战已结算`),
        opts.hostPersistenceAdapter
      );
    }

    case 'EVOLVE_RECONSTRUCTED_WORLD': {
      const workingHost: GameState = { ...hostState };
      const res = upgradeWorldEvolutionLevel(v13, action.worldId, {
        txId: action.txId,
        nowMs: action.nowMs,
        hostState: workingHost,
      });
      if (!res.ok) {
        const detail = res.reserveBlock
          ? `${res.reserveBlock.reasonZh} ${res.reserveBlock.recoveryGuidanceZh}`
          : undefined;
        return {
          ok: false,
          actionType: action.type,
          domainService: 'worldService.upgradeWorldEvolutionLevel',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN', detail),
        };
      }
      const nextHostState: GameState =
        typeof res.remainingCopperBalance === 'number'
          ? { ...hostState, copper: res.remainingCopperBalance }
          : workingHost;
      return finalizeHostMutation(
        nextHostState,
        res.state,
        action.type,
        'worldService.upgradeWorldEvolutionLevel',
        buildV13UserFeedback('OK', `重构世界 ${action.worldId} 已完成世界演化至 WL${res.newWl}`),
        opts.hostPersistenceAdapter
      );
    }

    case 'SET_PASSIVE_WORLD_SLOTS': {
      const res = setPassiveYieldWorldSlots(v13, action.worldIds, {
        nowMs: action.nowMs,
        txId: action.txId,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'worldService.setPassiveYieldWorldSlots',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        'worldService.setPassiveYieldWorldSlots',
        buildV13UserFeedback('OK', `挂机产出世界已更新（${res.passiveWorldIds.length}/3）`),
        opts.hostPersistenceAdapter
      );
    }

    case 'CLAIM_WORLD_WAREHOUSE': {
      const res = settlePassiveReconstructedWorlds(v13, action.nowMs, {
        txId: action.txId,
        claimToInventory: true,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'worldSettlementService.settlePassiveReconstructedWorlds',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        'worldSettlementService.settlePassiveReconstructedWorlds',
        buildV13UserFeedback('OK', '已领取全部独立重构世界仓库产出。'),
        opts.hostPersistenceAdapter,
        { mintedByCurrency: res.mintedByCurrency }
      );
    }

    case 'SELECT_ENDING': {
      if (!action.playerConfirmedSelection) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'endingService.selectAndCommitEndingAtomic',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback('ERR_ENDING_REQUIRES_CONFIRMATION'),
        };
      }
      const res = selectAndCommitEndingAtomic(v13, action.endingId, {
        txId: action.txId,
        playerConfirmedSelection: true,
        timestamp: action.timestamp,
      });
      if (!res.ok) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'endingService.selectAndCommitEndingAtomic',
          persisted: false,
          hostState,
          state: v13,
          feedback: buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
        };
      }
      return finalizeHostMutation(
        hostState,
        res.state,
        action.type,
        'endingService.selectAndCommitEndingAtomic',
        buildV13UserFeedback('OK', `已手动确认并提交结局：${action.endingId}`),
        opts.hostPersistenceAdapter
      );
    }

    case 'TOGGLE_OR_TICK_AUTOMATION': {
      const tick = runV13AutomationTick(v13, action.config, action.ctx);
      return {
        ok: tick.ok && !tick.blockedByPolicy,
        actionType: action.type,
        domainService: 'v13AutomationEngine.runV13AutomationTick',
        persisted: false,
        hostState,
        state: v13,
        feedback: tick.feedback,
        detail: {
          executed: tick.executed,
          blockedByPolicy: tick.blockedByPolicy,
          authorityTriggered: tick.authorityTriggered,
          rewardsMinted: tick.rewardsMinted,
        },
      };
    }

    case 'COMBAT_COUNTER_OR_FB01': {
      if (action.mode === 'enter_map_combat') {
        const res = startHostV13CombatOnMap(v13, action.mapId);
        return {
          ok: res.allowed,
          actionType: action.type,
          domainService: 'v13HostCombatAdapter.startHostV13CombatOnMap',
          persisted: false,
          hostState,
          state: v13,
          feedback: res.feedback,
          detail: { mapId: action.mapId, rewardsMinted: res.rewardsMinted },
        };
      }
      const res = runAndCommitHostFb01Challenge(v13, action.profile, {
        txId: action.txId,
        isOnlineRealRun: action.isOnlineRealRun,
        timestamp: action.timestamp,
      });
      if (!res.commitResult.ok || !res.commitResult.state) {
        return {
          ok: false,
          actionType: action.type,
          domainService: 'v13HostCombatAdapter.runAndCommitHostFb01Challenge',
          persisted: false,
          hostState,
          state: v13,
          feedback: res.feedback,
        };
      }
      return finalizeHostMutation(
        hostState,
        res.commitResult.state,
        action.type,
        'v13HostCombatAdapter.runAndCommitHostFb01Challenge',
        res.feedback,
        opts.hostPersistenceAdapter
      );
    }

    case 'CH1_SWITCH_MAP': {
      const r = switchCh1Map(v13, { mapId: action.mapId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch1Engine.switchCh1Map', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH1_SWITCH_MAP', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch1Engine.switchCh1Map', buildV13UserFeedback('OK', r.summary ?? `已切换至 ${action.mapId}`), opts.hostPersistenceAdapter);
    }

    case 'CH1_EXPLORE_NODE': {
      const r = exploreCh1Node(v13, { nodeId: action.nodeId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch1Engine.exploreCh1Node', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH1_EXPLORE_NODE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch1Engine.exploreCh1Node', buildV13UserFeedback('OK', r.summary ?? '探索节点成功'), opts.hostPersistenceAdapter);
    }

    case 'CH1_COMPLETE_MAIN_QUEST': {
      const r = completeCh1MainQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch1Engine.completeCh1MainQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH1_MAIN_QUEST', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch1Engine.completeCh1MainQuest', buildV13UserFeedback('OK', r.summary ?? '主线任务已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH1_COMPLETE_SIDE_QUEST': {
      const r = completeCh1SideQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch1Engine.completeCh1SideQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH1_SIDE_QUEST', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch1Engine.completeCh1SideQuest', buildV13UserFeedback('OK', r.summary ?? '支线任务已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH1_TRIGGER_HIDDEN_EVENT': {
      const r = triggerCh1HiddenEvent(v13, { eventId: action.eventId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch1Engine.triggerCh1HiddenEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH1_HIDDEN_EVENT', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch1Engine.triggerCh1HiddenEvent', buildV13UserFeedback('OK', r.summary ?? '隐藏事件已触发'), opts.hostPersistenceAdapter);
    }

    case 'CH1_RUN_REPEATABLE_EVENT': {
      const r = runCh1RepeatableEvent(v13, { eventId: action.eventId, cycleKey: action.cycleKey, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch1Engine.runCh1RepeatableEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH1_REPEATABLE_EVENT', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch1Engine.runCh1RepeatableEvent', buildV13UserFeedback('OK', r.summary ?? '可重复事件已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH1_PURCHASE_OPTIONAL_SINK': {
      const r = purchaseCh1OptionalSink(v13, { sinkId: action.sinkId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch1Engine.purchaseCh1OptionalSink', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH1_OPTIONAL_SINK', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch1Engine.purchaseCh1OptionalSink', buildV13UserFeedback('OK', r.summary ?? '可选研习已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH1_FIGHT_TARGET': {
      const panel = deriveCh1CombatPanelFromHost(hostState);
      const r = fightCh1Target(v13, { targetId: action.targetId, isBoss: action.isBoss, panel, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch1Engine.fightCh1Target', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH1_COMBAT', r.errorDetail ?? undefined), detail: { combat: r.combat } };
      }
      const fin = finalizeHostMutation(hostState, r.state, action.type, 'ch1Engine.fightCh1Target', buildV13UserFeedback('OK', `${r.summary ?? '战斗胜利'}（阶段：${r.combat.phasesTriggered.join('→')}，用时 ${r.combat.durationSec}s）`), opts.hostPersistenceAdapter);
      return { ...fin, detail: { combat: r.combat } };
    }

    case 'CH1_SUBMIT_CORE_RESEARCH_Q1': {
      const r = submitCh1CoreResearchAndGrantQ1(v13, { txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch1Engine.submitCh1CoreResearchAndGrantQ1', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH1_Q1', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch1Engine.submitCh1CoreResearchAndGrantQ1', buildV13UserFeedback('OK', r.summary ?? '已获得 Q1 权限'), opts.hostPersistenceAdapter);
    }

    case 'CH1_CLAIM_DAO_FRUIT_DF_S01': {
      const r = claimCh1DaoFruitDfS01(v13, { txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch1Engine.claimCh1DaoFruitDfS01', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH1_DF_S01', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch1Engine.claimCh1DaoFruitDfS01', buildV13UserFeedback('OK', r.summary ?? '已领取 DF_S01 道果'), opts.hostPersistenceAdapter);
    }

    case 'CH1_EXECUTE_T01_BREAKTHROUGH': {
      const r = executeCh1T01Breakthrough(hostState, {
        txId: action.txId,
        timestamp: action.timestamp,
        hostPersistenceAdapter: opts.hostPersistenceAdapter,
      });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch1Engine.executeCh1T01Breakthrough', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH1_T01', r.errorDetail ?? undefined) };
      }
      const nextHost: GameState = { ...hostState, volume13: r.state };
      return {
        ok: true,
        actionType: action.type,
        domainService: 'ch1Engine.executeCh1T01Breakthrough',
        persisted: Boolean(opts.hostPersistenceAdapter),
        hostState: nextHost,
        state: r.state,
        feedback: buildV13UserFeedback('OK', r.summary ?? '成功突破至 T01 祭道圆满'),
        detail: { copperDeducted: r.copperDeducted ?? 0 },
      };
    }

    case 'CH1_COMPLETE_CLOSURE': {
      const r = completeCh1ChapterClosure(v13, { txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch1Engine.completeCh1ChapterClosure', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH1_CLOSURE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch1Engine.completeCh1ChapterClosure', buildV13UserFeedback('OK', r.summary ?? '第一篇「高原余烬」已正式闭环'), opts.hostPersistenceAdapter);
    }

    case 'CH1_SETTLE_OFFLINE_AUTO': {
      const r = settleCh1OfflineAndAutoExplore(v13, { nowMs: action.nowMs, strategy: action.strategy, txId: action.txId });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch1Engine.settleCh1OfflineAndAutoExplore', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH1_OFFLINE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch1Engine.settleCh1OfflineAndAutoExplore', buildV13UserFeedback('OK', r.summary ?? '离线结算已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH2_ENTER_MAP': {
      const r = enterCh2Map(v13, { mapId: action.mapId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.enterCh2Map', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_MAP', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.enterCh2Map', buildV13UserFeedback('OK', r.summary ?? '已进入第二篇地图'), opts.hostPersistenceAdapter);
    }

    case 'CH2_SWITCH_WORLD_STATE': {
      const r = switchCh2WorldState(v13, { targetWorldState: action.targetWorldState, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.switchCh2WorldState', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_WORLD_STATE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.switchCh2WorldState', buildV13UserFeedback('OK', r.summary ?? '世界状态已切换'), opts.hostPersistenceAdapter);
    }

    case 'CH2_RECOVER_WORLD_STATE': {
      const r = recoverCh2WorldState(v13, { txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.recoverCh2WorldState', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_RECOVER', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.recoverCh2WorldState', buildV13UserFeedback('OK', r.summary ?? '已归返当世'), opts.hostPersistenceAdapter);
    }

    case 'CH2_EXPLORE_NODE': {
      const r = exploreCh2Node(v13, { nodeId: action.nodeId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.exploreCh2Node', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_NODE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.exploreCh2Node', buildV13UserFeedback('OK', r.summary ?? '节点探索完成'), opts.hostPersistenceAdapter);
    }

    case 'CH2_COMPLETE_ANCHOR_Q2': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = completeCh2TimeAnchorAndGrantQ2(v13, { txPrefix: action.txId, timestamp: action.timestamp, hostState: candidateHost });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.completeCh2TimeAnchorAndGrantQ2', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_Q2', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch2Engine.completeCh2TimeAnchorAndGrantQ2', buildV13UserFeedback('OK', r.summary ?? '已建立岁月锚点 L1 并获得 Q2'), opts.hostPersistenceAdapter);
    }

    case 'CH2_ADVANCE_PROOF_P03': {
      const r = advanceCh2ProofP03(v13, { targetState: action.targetState, txPrefix: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.advanceCh2ProofP03', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_P03', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.advanceCh2ProofP03', buildV13UserFeedback('OK', r.summary ?? '岁月证明 P03 已推进'), opts.hostPersistenceAdapter);
    }

    case 'CH2_COMPLETE_TIME_TRIAL_Q3': {
      const r = completeCh2TimeTrialAndGrantQ3(v13, { txPrefix: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.completeCh2TimeTrialAndGrantQ3', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_Q3', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.completeCh2TimeTrialAndGrantQ3', buildV13UserFeedback('OK', r.summary ?? '已获得 Q3 权限'), opts.hostPersistenceAdapter);
    }

    case 'CH2_CLAIM_DAO_FRUIT_DF_S02': {
      const r = claimCh2DaoFruitDfS02(v13, { txPrefix: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.claimCh2DaoFruitDfS02', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_DF_S02', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.claimCh2DaoFruitDfS02', buildV13UserFeedback('OK', r.summary ?? '已领取 DF_S02 道果'), opts.hostPersistenceAdapter);
    }

    case 'CH2_EXECUTE_T02_BREAKTHROUGH': {
      // D205: Strictly use real hostState copper — NEVER fabricate Math.max(hostCopper, 4000)
      const workingHost: GameState = { ...hostState };
      const r = attemptCh2BreakthroughT02(v13, { txId: action.txId, timestamp: action.timestamp, hostState: workingHost });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.attemptCh2BreakthroughT02', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_T02', r.errorDetail ?? undefined) };
      }
      const nextHost: GameState =
        typeof r.remainingHostCopper === 'number' ? { ...hostState, copper: r.remainingHostCopper } : workingHost;
      return finalizeHostMutation(nextHost, r.state, action.type, 'ch2Engine.attemptCh2BreakthroughT02', buildV13UserFeedback('OK', r.summary ?? '成功突破至 T02 超脱入门·前期'), opts.hostPersistenceAdapter);
    }

    case 'CH2_UNLOCK_AUTHORITY': {
      const r = unlockCh2Authority(v13, { authorityId: action.authorityId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.unlockCh2Authority', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_AUTH', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.unlockCh2Authority', buildV13UserFeedback('OK', r.summary ?? '已解锁权能'), opts.hostPersistenceAdapter);
    }

    case 'CH2_UPGRADE_AUTHORITY': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = upgradeCh2Authority(v13, { authorityId: action.authorityId, txId: action.txId, timestamp: action.timestamp, hostState: candidateHost });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.upgradeCh2Authority', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_AUTH', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch2Engine.upgradeCh2Authority', buildV13UserFeedback('OK', r.summary ?? '已升级权能'), opts.hostPersistenceAdapter);
    }

    case 'CH2_COMPLETE_MAIN_QUEST': {
      const r = completeCh2MainQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.completeCh2MainQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_MQ', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.completeCh2MainQuest', buildV13UserFeedback('OK', r.summary ?? '主线任务已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH2_COMPLETE_SIDE_QUEST': {
      const r = completeCh2SideQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.completeCh2SideQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_SQ', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.completeCh2SideQuest', buildV13UserFeedback('OK', r.summary ?? '支线任务已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH2_TRIGGER_HIDDEN_EVENT': {
      const r = triggerCh2HiddenEvent(v13, { eventId: action.eventId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.triggerCh2HiddenEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_HE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.triggerCh2HiddenEvent', buildV13UserFeedback('OK', r.summary ?? '隐藏事件已触发'), opts.hostPersistenceAdapter);
    }

    case 'CH2_RUN_REPEATABLE_EVENT': {
      const r = runCh2RepeatableEvent(v13, { eventId: action.eventId, cycleKey: action.cycleKey, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.runCh2RepeatableEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_RE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.runCh2RepeatableEvent', buildV13UserFeedback('OK', r.summary ?? '重复事件已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH2_PURCHASE_OPTIONAL_SINK': {
      const r = purchaseCh2OptionalSink(v13, { sinkId: action.sinkId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.purchaseCh2OptionalSink', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_SINK', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.purchaseCh2OptionalSink', buildV13UserFeedback('OK', r.summary ?? '可选消耗已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH2_FIGHT_TARGET': {
      const panel = deriveCh2CombatPanelFromHost(hostState, 'v12_standard_t01');
      const r = fightCh2Target(v13, { targetId: action.targetId, isBoss: action.isBoss, panel, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.fightCh2Target', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_COMBAT', r.errorDetail ?? undefined), detail: { combat: r.combat } };
      }
      const fin = finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.fightCh2Target', buildV13UserFeedback('OK', `${r.summary ?? '战斗胜利'}（阶段：${r.combat.phasesTriggered.join('→')}，用时 ${r.combat.durationSec}s）`), opts.hostPersistenceAdapter);
      return { ...fin, detail: { combat: r.combat } };
    }

    case 'CH2_SETTLE_OFFLINE_AUTO': {
      const r = settleCh2OfflineAndAutoExplore(v13, { nowMs: action.nowMs, strategy: action.strategy, txId: action.txId });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.settleCh2OfflineAndAutoExplore', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH2_OFFLINE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.settleCh2OfflineAndAutoExplore', buildV13UserFeedback('OK', r.summary ?? '第二篇离线结算已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH2_RECONCILE_D41_LEGACY_QUAL': {
      const r = reconcileCh2LegacyAuthorityQualifications(v13, { txPrefix: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch2Engine.reconcileCh2LegacyAuthorityQualifications', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_D41_RECONCILE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch2Engine.reconcileCh2LegacyAuthorityQualifications', buildV13UserFeedback('OK', r.summary ?? 'D41 旧存档权能资格已兼容补录'), opts.hostPersistenceAdapter);
    }

    case 'CH3_ENTER_MAP': {
      const r = enterCh3Map(v13, { mapId: action.mapId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.enterCh3Map', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_ENTER_MAP', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.enterCh3Map', buildV13UserFeedback('OK', r.summary ?? `已进入 ${action.mapId}`), opts.hostPersistenceAdapter);
    }

    case 'CH3_EXPLORE_NODE': {
      const r = exploreCh3Node(v13, { nodeId: action.nodeId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.exploreCh3Node', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_NODE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.exploreCh3Node', buildV13UserFeedback('OK', r.summary ?? `完成节点 ${action.nodeId}`), opts.hostPersistenceAdapter);
    }

    case 'CH3_INIT_CAUSAL_TREE_Q4': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = completeCh3CausalTreeInitAndGrantQ4(v13, { txPrefix: action.txId, timestamp: action.timestamp, hostState: candidateHost });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.completeCh3CausalTreeInitAndGrantQ4', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_Q4', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch3Engine.completeCh3CausalTreeInitAndGrantQ4', buildV13UserFeedback('OK', r.summary ?? '已激活因果树并晋升 Q4'), opts.hostPersistenceAdapter);
    }

    case 'CH3_ADVANCE_CAUSAL_NODE': {
      const r = advanceCh3CausalBranchNode(v13, {
        branchId: action.branchId,
        nodeId: action.nodeId,
        isAutoExplore: action.isAutoExplore,
        txId: action.txId,
        timestamp: action.timestamp,
      });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.advanceCh3CausalBranchNode', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_CAUSAL', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.advanceCh3CausalBranchNode', buildV13UserFeedback('OK', r.summary ?? `推进因果节点 ${action.nodeId}`), opts.hostPersistenceAdapter);
    }

    case 'CH3_EXPLORE_CAUSAL_PROJECTION': {
      const r = exploreCh3CausalAlternativeProjection(v13, {
        branchId: action.branchId,
        alternativeChoiceNodeId: action.alternativeChoiceNodeId,
        txId: action.txId,
        timestamp: action.timestamp,
      });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.exploreCh3CausalAlternativeProjection', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_PROJECTION', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.exploreCh3CausalAlternativeProjection', buildV13UserFeedback('OK', r.summary ?? '已查看替代投影（零重复永久奖励）'), opts.hostPersistenceAdapter);
    }

    case 'CH3_ADVANCE_PROOF_P02': {
      const r = advanceCh3ProofP02(v13, { targetState: action.targetState, txPrefix: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.advanceCh3ProofP02', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_P02', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.advanceCh3ProofP02', buildV13UserFeedback('OK', r.summary ?? `因果证明 P02 已推进至 ${action.targetState}`), opts.hostPersistenceAdapter);
    }

    case 'CH3_COMPLETE_CONVERGE_Q5': {
      const r = completeCh3CausalConvergeAndGrantQ5(v13, { txPrefix: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.completeCh3CausalConvergeAndGrantQ5', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_Q5', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.completeCh3CausalConvergeAndGrantQ5', buildV13UserFeedback('OK', r.summary ?? '已完成因果收束并晋升 Q5'), opts.hostPersistenceAdapter);
    }

    case 'CH3_CLAIM_DAO_FRUIT_DF_S03': {
      const r = claimCh3DaoFruitDfS03(v13, { txPrefix: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.claimCh3DaoFruitDfS03', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_DF_S03', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.claimCh3DaoFruitDfS03', buildV13UserFeedback('OK', r.summary ?? '已领取 DF_S03 道果'), opts.hostPersistenceAdapter);
    }

    case 'CH3_EXECUTE_T03_BREAKTHROUGH': {
      // D205: Strictly use real hostState copper — NEVER fabricate Math.max(hostCopper, 5000)
      const workingHost: GameState = { ...hostState };
      const r = attemptCh3BreakthroughT03(v13, { txId: action.txId, timestamp: action.timestamp, hostState: workingHost });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.attemptCh3BreakthroughT03', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_T03', r.errorDetail ?? undefined) };
      }
      const nextHost: GameState =
        typeof r.remainingHostCopper === 'number' ? { ...hostState, copper: r.remainingHostCopper } : workingHost;
      return finalizeHostMutation(nextHost, r.state, action.type, 'ch3Engine.attemptCh3BreakthroughT03', buildV13UserFeedback('OK', r.summary ?? '成功突破至 T03 超脱二重·断因'), opts.hostPersistenceAdapter);
    }

    case 'CH3_COMPLETE_POST_REVERSE_TRIAL': {
      const r = completeCh3PostReverseTimeTrial(v13, { txPrefix: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.completeCh3PostReverseTimeTrial', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_POST_TRIAL', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.completeCh3PostReverseTimeTrial', buildV13UserFeedback('OK', r.summary ?? '已完成 XIII-12 后置逆岁试炼'), opts.hostPersistenceAdapter);
    }

    case 'CH3_CLAIM_DAO_FRUIT_DF_S04': {
      const r = claimCh3DaoFruitDfS04(v13, { txPrefix: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.claimCh3DaoFruitDfS04', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_DF_S04', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.claimCh3DaoFruitDfS04', buildV13UserFeedback('OK', r.summary ?? '已领取 DF_S04 道果'), opts.hostPersistenceAdapter);
    }

    case 'CH3_EXECUTE_T04_BREAKTHROUGH': {
      // D205: Strictly use real hostState copper — NEVER fabricate Math.max(hostCopper, 5000)
      const workingHost: GameState = { ...hostState };
      const r = attemptCh3BreakthroughT04(v13, { txId: action.txId, timestamp: action.timestamp, hostState: workingHost });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.attemptCh3BreakthroughT04', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_T04', r.errorDetail ?? undefined) };
      }
      const nextHost: GameState =
        typeof r.remainingHostCopper === 'number' ? { ...hostState, copper: r.remainingHostCopper } : workingHost;
      return finalizeHostMutation(nextHost, r.state, action.type, 'ch3Engine.attemptCh3BreakthroughT04', buildV13UserFeedback('OK', r.summary ?? '成功突破至 T04 超脱三重·逆岁'), opts.hostPersistenceAdapter);
    }

    case 'CH3_UNLOCK_AUTHORITY': {
      const r = unlockCh3Authority(v13, { authorityId: action.authorityId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.unlockCh3Authority', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_AUTH', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.unlockCh3Authority', buildV13UserFeedback('OK', r.summary ?? '已解锁权能'), opts.hostPersistenceAdapter);
    }

    case 'CH3_UPGRADE_AUTHORITY': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = upgradeCh3Authority(v13, { authorityId: action.authorityId, txId: action.txId, timestamp: action.timestamp, hostState: candidateHost });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.upgradeCh3Authority', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_AUTH', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch3Engine.upgradeCh3Authority', buildV13UserFeedback('OK', r.summary ?? '已升级权能'), opts.hostPersistenceAdapter);
    }

    case 'CH3_COMPLETE_MAIN_QUEST': {
      const r = completeCh3MainQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.completeCh3MainQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_MQ', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.completeCh3MainQuest', buildV13UserFeedback('OK', r.summary ?? '第三篇主线任务已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH3_COMPLETE_SIDE_QUEST': {
      const r = completeCh3SideQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.completeCh3SideQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_SQ', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.completeCh3SideQuest', buildV13UserFeedback('OK', r.summary ?? '第三篇支线任务已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH3_TRIGGER_HIDDEN_EVENT': {
      const r = triggerCh3HiddenEvent(v13, { eventId: action.eventId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.triggerCh3HiddenEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_HE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.triggerCh3HiddenEvent', buildV13UserFeedback('OK', r.summary ?? '第三篇隐藏事件已触发'), opts.hostPersistenceAdapter);
    }

    case 'CH3_RUN_REPEATABLE_EVENT': {
      const r = runCh3RepeatableEvent(v13, { eventId: action.eventId, cycleKey: action.cycleKey, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.runCh3RepeatableEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_RE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.runCh3RepeatableEvent', buildV13UserFeedback('OK', r.summary ?? '第三篇重复事件已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH3_PURCHASE_OPTIONAL_SINK': {
      const r = purchaseCh3OptionalSink(v13, { sinkId: action.sinkId, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.purchaseCh3OptionalSink', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_SINK', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.purchaseCh3OptionalSink', buildV13UserFeedback('OK', r.summary ?? '第三篇可选消耗已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH3_FIGHT_TARGET': {
      const panel = deriveCh3CombatPanelFromHost(hostState, v13.realmStage === 'T04' ? 'v12_t04' : v13.realmStage === 'T03' ? 'v12_t03' : 'v12_standard_t02');
      const r = fightCh3Target(v13, { targetId: action.targetId, isBoss: action.isBoss, panel, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.fightCh3Target', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_COMBAT', r.errorDetail ?? undefined), detail: { combat: r.combat } };
      }
      const fin = finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.fightCh3Target', buildV13UserFeedback('OK', `${r.summary ?? '第三篇战斗胜利'}（阶段：${r.combat.phasesTriggered.join('→')}，用时 ${r.combat.durationSec}s）`), opts.hostPersistenceAdapter);
      return { ...fin, detail: { combat: r.combat } };
    }

    case 'CH3_SETTLE_OFFLINE_AUTO': {
      const r = settleCh3OfflineAndAutoExplore(v13, { nowMs: action.nowMs, strategy: action.strategy, txId: action.txId });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'ch3Engine.settleCh3OfflineAndAutoExplore', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH3_OFFLINE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'ch3Engine.settleCh3OfflineAndAutoExplore', buildV13UserFeedback('OK', r.summary ?? '第三篇离线结算已完成'), opts.hostPersistenceAdapter);
    }

    case 'D44_RECONCILE_LEGACY_AUTH': {
      const r = reconcileD44LegacyAuthorityQualificationsAndLevels(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) {
        return { ok: false, actionType: action.type, domainService: 'authorityService.reconcileD44LegacyAuthorityQualificationsAndLevels', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_D44_MIGRATE', r.errorDetail ?? undefined) };
      }
      return finalizeHostMutation(hostState, r.state, action.type, 'authorityService.reconcileD44LegacyAuthorityQualificationsAndLevels', buildV13UserFeedback('OK', 'D44 权能资格与等级旧档兼容纠偏完成'), opts.hostPersistenceAdapter, { migrated: r.migrated, compensatedOverlevels: r.compensatedOverlevels });
    }

    case 'CH4_ENTER_MAP': {
      const r = enterCh4Map(v13, { mapId: action.mapId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.enterCh4Map', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_MAP', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.enterCh4Map', buildV13UserFeedback('OK', r.summary ?? `已进入 ${action.mapId}`), opts.hostPersistenceAdapter);
    }

    case 'CH4_EXPLORE_NODE': {
      const r = exploreCh4Node(v13, { nodeId: action.nodeId, offlineMode: action.offlineMode, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.exploreCh4Node', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_NODE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.exploreCh4Node', buildV13UserFeedback('OK', r.summary ?? `已完成 ${action.nodeId}`), opts.hostPersistenceAdapter);
    }

    case 'CH4_COMPLETE_DAO_CONSTRUCT_Q6': {
      const r = completeCh4DaoConstructAndGrantQ6(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.completeCh4DaoConstructAndGrantQ6', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_Q6', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.completeCh4DaoConstructAndGrantQ6', buildV13UserFeedback('OK', r.summary ?? '已获得 Q6 权限'), opts.hostPersistenceAdapter);
    }

    case 'CH4_UNLOCK_FUSION_HALL': {
      const r = unlockCh4FusionHall(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.unlockCh4FusionHall', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_FUSION', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.unlockCh4FusionHall', buildV13UserFeedback('OK', r.summary ?? '已激活融合台'), opts.hostPersistenceAdapter);
    }

    case 'CH4_APPLY_SUPPRESSION': {
      const r = applyCh4DaoSuppression(v13, { stacks: action.stacks, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.applyCh4DaoSuppression', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_SUPPRESS', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.applyCh4DaoSuppression', buildV13UserFeedback('OK', r.summary ?? '无道压制已更新'), opts.hostPersistenceAdapter);
    }

    case 'CH4_RECOVER_SUPPRESSION': {
      const r = recoverCh4DaoSuppression(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.recoverCh4DaoSuppression', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_RECOVER', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.recoverCh4DaoSuppression', buildV13UserFeedback('OK', r.summary ?? '无道压制已恢复'), opts.hostPersistenceAdapter);
    }

    case 'CH4_COMPLETE_SUPPRESSION_TRIAL_AUTH01_A2': {
      const r = completeCh4SuppressionTrialAndGrantAuth01A2(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.completeCh4SuppressionTrialAndGrantAuth01A2', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_A2', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.completeCh4SuppressionTrialAndGrantAuth01A2', buildV13UserFeedback('OK', r.summary ?? '已取得斩道 A2 资格'), opts.hostPersistenceAdapter);
    }

    case 'CH4_COMPLETE_DAO_END_TRIAL_Q7': {
      const r = completeCh4DaoEndTrialAndGrantQ7(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.completeCh4DaoEndTrialAndGrantQ7', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_Q7', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.completeCh4DaoEndTrialAndGrantQ7', buildV13UserFeedback('OK', r.summary ?? '已取得 Q7 与斩道 A4 资格'), opts.hostPersistenceAdapter);
    }

    case 'CH4_ADVANCE_PROOF_P01': {
      const r = advanceCh4ProofP01(v13, { targetState: action.targetState, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.advanceCh4ProofP01', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_P01', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.advanceCh4ProofP01', buildV13UserFeedback('OK', r.summary ?? `P01 已推进至 ${action.targetState}`), opts.hostPersistenceAdapter);
    }

    case 'CH4_CLAIM_DAO_FRUIT_DF_S05': {
      const r = claimCh4DaoFruitDfS05(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.claimCh4DaoFruitDfS05', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_DFS05', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.claimCh4DaoFruitDfS05', buildV13UserFeedback('OK', r.summary ?? '已领取 DF_S05 (+28)'), opts.hostPersistenceAdapter);
    }

    case 'CH4_ATTEMPT_T05_BREAKTHROUGH': {
      const r = attemptCh4BreakthroughT05(v13);
      return { ok: false, actionType: action.type, domainService: 'ch4Engine.attemptCh4BreakthroughT05', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_T05_BLOCKED_UNTIL_CONTENT_05', r.errorDetail ?? undefined) };
    }

    case 'CH4_UPGRADE_DAO': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = upgradeCh4Dao(v13, { daoId: action.daoId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter, hostState: candidateHost });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.upgradeCh4Dao', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_DAO', r.errorDetail ?? undefined) };
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch4Engine.upgradeCh4Dao', buildV13UserFeedback('OK', r.summary ?? '大道升级成功'), opts.hostPersistenceAdapter);
    }

    case 'CH4_CONFIGURE_DAO_BUILD': {
      const r = configureCh4DaoBuild(v13, { build: action.build, inCombat: action.inCombat, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.configureCh4DaoBuild', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_BUILD', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.configureCh4DaoBuild', buildV13UserFeedback('OK', r.summary ?? '大道构筑已更新'), opts.hostPersistenceAdapter);
    }

    case 'CH4_APPLY_BUILD_PRESET': {
      const r = applyCh4BuildPreset(v13, { presetId: action.presetId, equipFusionIfUnlocked: action.equipFusionIfUnlocked, requireFullAuthoritySynergy: action.requireFullAuthoritySynergy, inCombat: action.inCombat, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.applyCh4BuildPreset', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_PRESET', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.applyCh4BuildPreset', buildV13UserFeedback('OK', r.summary ?? `已切换预设 ${action.presetId}`), opts.hostPersistenceAdapter);
    }

    case 'CH4_RESEARCH_BASIC_FUSION': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = researchCh4BasicFusion(v13, { daoA: action.daoA, daoB: action.daoB, targetTier: action.targetTier, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter, hostState: candidateHost });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.researchCh4BasicFusion', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_FUSION', r.errorDetail ?? undefined) };
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch4Engine.researchCh4BasicFusion', buildV13UserFeedback('OK', r.summary ?? '基础融合推演完成'), opts.hostPersistenceAdapter);
    }

    case 'CH4_RESEARCH_ADVANCED_FUSION': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = researchCh4AdvancedFusion(v13, { advancedFusionId: action.advancedFusionId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter, hostState: candidateHost });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.researchCh4AdvancedFusion', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_ADV_FUSION', r.errorDetail ?? undefined) };
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch4Engine.researchCh4AdvancedFusion', buildV13UserFeedback('OK', r.summary ?? '进阶融合推演完成'), opts.hostPersistenceAdapter);
    }

    case 'CH4_COMPLETE_MAIN_QUEST': {
      const r = completeCh4MainQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.completeCh4MainQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_MQ', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.completeCh4MainQuest', buildV13UserFeedback('OK', r.summary ?? '第四篇主线已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH4_COMPLETE_SIDE_QUEST': {
      const r = completeCh4SideQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.completeCh4SideQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_SQ', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.completeCh4SideQuest', buildV13UserFeedback('OK', r.summary ?? '第四篇支线已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH4_TRIGGER_HIDDEN_EVENT': {
      const r = triggerCh4HiddenEvent(v13, { eventId: action.eventId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.triggerCh4HiddenEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_HE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.triggerCh4HiddenEvent', buildV13UserFeedback('OK', r.summary ?? '第四篇隐藏事件已触发'), opts.hostPersistenceAdapter);
    }

    case 'CH4_RUN_REPEATABLE_EVENT': {
      const r = runCh4RepeatableEvent(v13, { eventId: action.eventId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.runCh4RepeatableEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_RE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.runCh4RepeatableEvent', buildV13UserFeedback('OK', r.summary ?? '第四篇重复事件已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH4_PURCHASE_OPTIONAL_SINK': {
      const r = purchaseCh4OptionalSink(v13, { sinkId: action.sinkId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.purchaseCh4OptionalSink', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_SINK', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.purchaseCh4OptionalSink', buildV13UserFeedback('OK', r.summary ?? '第四篇可选收藏已兑换'), opts.hostPersistenceAdapter);
    }

    case 'CH4_FIGHT_TARGET': {
      const r = fightCh4Target(hostState, v13, { targetId: action.targetId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.fightCh4Target', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_COMBAT', r.errorDetail ?? undefined), detail: { combat: r.combat } };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.fightCh4Target', buildV13UserFeedback('OK', `${r.summary ?? '第四篇战斗胜利'}（阶段：${r.combat?.phasesTriggered.join('→') ?? '常规'}，用时 ${r.combat?.durationSec ?? 0}s）`), opts.hostPersistenceAdapter, { combat: r.combat });
    }

    case 'CH4_SETTLE_OFFLINE_AUTO': {
      const r = settleCh4OfflineAndAutoExplore(v13, { elapsedMs: action.elapsedMs, strategy: action.strategy, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch4Engine.settleCh4OfflineAndAutoExplore', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH4_OFFLINE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch4Engine.settleCh4OfflineAndAutoExplore', buildV13UserFeedback('OK', r.summary ?? '第四篇离线结算已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH5_ENTER_MAP': {
      const r = enterCh5Map(v13, { mapId: action.mapId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.enterCh5Map', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_MAP', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.enterCh5Map', buildV13UserFeedback('OK', r.summary ?? `已进入 ${action.mapId}`), opts.hostPersistenceAdapter);
    }

    case 'CH5_EXPLORE_NODE': {
      const r = exploreCh5Node(v13, { nodeId: action.nodeId, isOffline: action.offlineMode, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.exploreCh5Node', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_NODE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.exploreCh5Node', buildV13UserFeedback('OK', r.summary ?? `已完成 ${action.nodeId}`), opts.hostPersistenceAdapter);
    }

    case 'CH5_RECOVER_EXISTENCE': {
      const r = recoverCh5ExistenceStability(v13, { source: action.source, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.recoverCh5ExistenceStability', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_RECOVER', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.recoverCh5ExistenceStability', buildV13UserFeedback('OK', r.summary ?? '存在感已恢复'), opts.hostPersistenceAdapter, { stabilityAfter: r.stabilityAfter });
    }

    case 'CH5_PERFORM_T05_BREAKTHROUGH': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = performCh5T05Breakthrough(candidateHost, { txId: action.txId, timestamp: action.timestamp, hostPersistenceAdapter: opts.hostPersistenceAdapter, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.performCh5T05Breakthrough', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_T05', r.errorDetail ?? undefined) };
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch5Engine.performCh5T05Breakthrough', buildV13UserFeedback('OK', r.summary ?? '已突破至 T05 诸天道主'), opts.hostPersistenceAdapter);
    }

    case 'CH5_UNLOCK_Q8_ANCHOR03_AUTH05': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = unlockCh5Q8Anchor03AndAuth05(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter, hostState: candidateHost });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.unlockCh5Q8Anchor03AndAuth05', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_Q8', r.errorDetail ?? undefined) };
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch5Engine.unlockCh5Q8Anchor03AndAuth05', buildV13UserFeedback('OK', r.summary ?? '已取得 Q8 权限、ANCHOR-03 与离世权能'), opts.hostPersistenceAdapter);
    }

    case 'CH5_SWITCH_WORLD_STATE': {
      const r = switchCh5WorldState(v13, { targetWorldState: action.targetWorldState, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.switchCh5WorldState', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_WS', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.switchCh5WorldState', buildV13UserFeedback('OK', r.summary ?? `界态已切换为 ${action.targetWorldState}`), opts.hostPersistenceAdapter);
    }

    case 'CH5_COMPLETE_MAIN_QUEST': {
      const r = completeCh5MainQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.completeCh5MainQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_MQ', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.completeCh5MainQuest', buildV13UserFeedback('OK', r.summary ?? '第五篇主线已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH5_COMPLETE_SIDE_QUEST': {
      const r = completeCh5SideQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.completeCh5SideQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_SQ', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.completeCh5SideQuest', buildV13UserFeedback('OK', r.summary ?? '第五篇支线已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH5_TRIGGER_HIDDEN_EVENT': {
      const r = triggerCh5HiddenEvent(v13, { eventId: action.eventId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.triggerCh5HiddenEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_HE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.triggerCh5HiddenEvent', buildV13UserFeedback('OK', r.summary ?? '第五篇隐藏事件已触发'), opts.hostPersistenceAdapter);
    }

    case 'CH5_RUN_REPEATABLE_EVENT': {
      const r = runCh5RepeatableEvent(v13, { eventId: action.eventId, cycleKey: (action as { cycleKey?: string }).cycleKey ?? 'cycle_1', txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.runCh5RepeatableEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_RE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.runCh5RepeatableEvent', buildV13UserFeedback('OK', r.summary ?? '第五篇重复事件已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH5_PURCHASE_OPTIONAL_SINK': {
      const r = purchaseCh5OptionalSink(v13, { sinkId: action.sinkId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.purchaseCh5OptionalSink', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_SINK', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.purchaseCh5OptionalSink', buildV13UserFeedback('OK', r.summary ?? '第五篇可选收藏已兑换'), opts.hostPersistenceAdapter);
    }

    case 'CH5_FIGHT_TARGET': {
      const r = fightCh5Target(hostState, v13, { targetId: action.targetId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.fightCh5Target', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_COMBAT', r.errorDetail ?? undefined), detail: { combat: r.combat } };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.fightCh5Target', buildV13UserFeedback('OK', `${r.summary ?? '第五篇战斗胜利'}（阶段：${r.combat?.phasesTriggered.join('→') ?? '常规'}，用时 ${r.combat?.durationSec ?? 0}s）`), opts.hostPersistenceAdapter, { combat: r.combat });
    }

    case 'CH5_COMPLETE_PROOF_P04': {
      const r = completeCh5P04Proof(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.completeCh5P04Proof', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_P04', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.completeCh5P04Proof', buildV13UserFeedback('OK', r.summary ?? '存在证明 P04 已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH5_CLAIM_DAO_FRUIT_DF_S06': {
      const r = claimCh5DfS06(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.claimCh5DfS06', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_DFS06', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.claimCh5DfS06', buildV13UserFeedback('OK', r.summary ?? '已领取 DF_S06 (+28道果)'), opts.hostPersistenceAdapter);
    }

    case 'CH5_PERFORM_T06_BREAKTHROUGH': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = performCh5T06Breakthrough(candidateHost, { txId: action.txId, timestamp: action.timestamp, hostPersistenceAdapter: opts.hostPersistenceAdapter, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.performCh5T06Breakthrough', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_T06', r.errorDetail ?? undefined) };
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch5Engine.performCh5T06Breakthrough', buildV13UserFeedback('OK', r.summary ?? '已突破至 T06 虚无踏破'), opts.hostPersistenceAdapter);
    }

    case 'CH5_CLOSE_CHAPTER': {
      const r = closeCh5Chapter(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.closeCh5Chapter', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_CLOSE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.closeCh5Chapter', buildV13UserFeedback('OK', r.summary ?? '第五篇「诸世之外」已正式收束'), opts.hostPersistenceAdapter);
    }

    case 'CH5_ATTEMPT_T07_BREAKTHROUGH': {
      const r = attemptCh5T07BreakthroughBlocked(v13);
      return { ok: false, actionType: action.type, domainService: 'ch5Engine.attemptCh5T07BreakthroughBlocked', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_T07_BLOCKED_UNTIL_CONTENT_06', r.errorDetail ?? undefined) };
    }

    case 'CH5_SETTLE_OFFLINE_AUTO': {
      const r = settleCh5OfflineAndAutoExplore(v13, { elapsedMs: action.elapsedMs, strategy: action.strategy, mapId: action.mapId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.settleCh5OfflineAndAutoExplore', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_OFFLINE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.settleCh5OfflineAndAutoExplore', buildV13UserFeedback('OK', r.summary ?? '第五篇离线结算已完成'), opts.hostPersistenceAdapter, { existenceStabilityAfter: r.existenceStabilityAfter });
    }

    case 'CH5_CRITICAL_SAFE_EVACUATE': {
      const r = evacuateCh5FromCriticalZone(v13, { targetSafeMapId: action.targetSafeMapId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch5Engine.evacuateCh5FromCriticalZone', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH5_EVACUATE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch5Engine.evacuateCh5FromCriticalZone', buildV13UserFeedback('OK', r.summary ?? '已零成本安全撤离至 XIII-17'), opts.hostPersistenceAdapter, { evacuated: r.evacuated, beforeStability: r.beforeStability, afterStability: r.afterStability, safeMapId: r.safeMapId, resourceCost: r.resourceCost });
    }

    case 'D56_RECONCILE_LEGACY_DAO_COST': {
      const r = reconcileV13LegacyDaoOvercharge(v13, { legacyCurveConfirmed: action.legacyCurveConfirmed ?? true, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'daoService.reconcileV13LegacyDaoOvercharge', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_D56_RECONCILE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'daoService.reconcileV13LegacyDaoOvercharge', buildV13UserFeedback('OK', r.alreadyReconciled ? '旧档大道研究成本差额此前已完成纠偏' : `旧档大道研究多扣差额已退回 +${r.refundedDaoOrigin} 大道本源`), opts.hostPersistenceAdapter, { refundedDaoOrigin: r.refundedDaoOrigin, alreadyReconciled: r.alreadyReconciled });
    }

    case 'CH6_ENTER_MAP': {
      const r = enterCh6Map(v13, { mapId: action.mapId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.enterCh6Map', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_MAP', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.enterCh6Map', buildV13UserFeedback('OK', r.summary ?? `已进入 ${action.mapId}`), opts.hostPersistenceAdapter);
    }

    case 'CH6_EXPLORE_NODE': {
      const r = exploreCh6Node(v13, { nodeId: action.nodeId, isOffline: action.offlineMode, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.exploreCh6Node', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_NODE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.exploreCh6Node', buildV13UserFeedback('OK', r.summary ?? `已完成 ${action.nodeId}`), opts.hostPersistenceAdapter);
    }

    case 'CH6_COMPLETE_MAIN_QUEST': {
      const r = completeCh6MainQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.completeCh6MainQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_MQ', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.completeCh6MainQuest', buildV13UserFeedback('OK', r.summary ?? '第六篇主线已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH6_COMPLETE_SIDE_QUEST': {
      const r = completeCh6SideQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.completeCh6SideQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_SQ', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.completeCh6SideQuest', buildV13UserFeedback('OK', r.summary ?? '第六篇支线已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH6_TRIGGER_HIDDEN_EVENT': {
      const r = triggerCh6HiddenEvent(v13, { eventId: action.eventId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.triggerCh6HiddenEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_HE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.triggerCh6HiddenEvent', buildV13UserFeedback('OK', r.summary ?? '第六篇隐藏事件已触发'), opts.hostPersistenceAdapter);
    }

    case 'CH6_RUN_REPEATABLE_EVENT': {
      const r = runCh6RepeatableEvent(v13, { eventId: action.eventId, cycleKey: action.cycleKey, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.runCh6RepeatableEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_RE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.runCh6RepeatableEvent', buildV13UserFeedback('OK', r.summary ?? '第六篇重复事件已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH6_CLAIM_OPTIONAL_SINK': {
      const r = claimCh6OptionalSink(v13, { sinkId: action.sinkId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.claimCh6OptionalSink', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_SINK', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.claimCh6OptionalSink', buildV13UserFeedback('OK', r.summary ?? '第六篇可选收藏已兑换'), opts.hostPersistenceAdapter);
    }

    case 'CH6_FIGHT_TARGET': {
      const r = fightCh6Target(hostState, v13, { targetId: action.targetId, panelOverride: action.activeCounterAuthorityOverride !== undefined ? { activeCounterAuthorityOverride: action.activeCounterAuthorityOverride } : undefined, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.fightCh6Target', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_COMBAT', r.errorDetail ?? undefined), detail: { combat: r.combat } };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.fightCh6Target', buildV13UserFeedback('OK', `${r.summary ?? '第六篇战斗胜利'}（用时 ${r.combat?.durationSec ?? 0}s）`), opts.hostPersistenceAdapter, { combat: r.combat });
    }

    case 'CH6_RUN_TRUE_SELF_TRIAL': {
      const r = runCh6TrueSelfTrial(hostState, v13, { trialId: action.trialId, difficulty: action.difficulty, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.runCh6TrueSelfTrial', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_TRIAL', r.errorDetail ?? undefined), detail: { trialResult: r.trialResult } };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.runCh6TrueSelfTrial', buildV13UserFeedback('OK', r.summary ?? `真我试炼 ${action.trialId} 已完成`), opts.hostPersistenceAdapter, { trialResult: r.trialResult });
    }

    case 'CH6_UPGRADE_LEGACY_STELE': {
      const r = upgradeCh6LegacyStele(v13, { steleId: action.steleId, evidenceInput: action.evidenceInput, txId: action.txId, timestamp: action.timestamp, hostState });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.upgradeCh6LegacyStele', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_STELE', r.errorDetail ?? undefined), detail: { steleResult: r.steleResult } };
      const nextHost =
        r.steleResult && typeof r.steleResult.hostCopperAfter === 'number'
          ? { ...hostState, copper: r.steleResult.hostCopperAfter }
          : hostState;
      return finalizeHostMutation(nextHost, r.state, action.type, 'ch6Engine.upgradeCh6LegacyStele', buildV13UserFeedback('OK', r.summary ?? `遗碑 ${action.steleId} 已进阶`), opts.hostPersistenceAdapter, { steleResult: r.steleResult });
    }

    case 'CH6_CLAIM_DAO_FRUIT_DF_S07': {
      const r = claimCh6DfS07(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.claimCh6DfS07', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_DFS07', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.claimCh6DfS07', buildV13UserFeedback('OK', r.summary ?? '已领取 DF_S07 (+22道果)'), opts.hostPersistenceAdapter);
    }

    case 'CH6_PERFORM_T07_BREAKTHROUGH': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = performCh6T07Breakthrough(candidateHost, { txId: action.txId, timestamp: action.timestamp, hostPersistenceAdapter: opts.hostPersistenceAdapter, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.performCh6T07Breakthrough', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_T07', r.errorDetail ?? undefined) };
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch6Engine.performCh6T07Breakthrough', buildV13UserFeedback('OK', r.summary ?? '已突破至 T07 唯我独尊'), opts.hostPersistenceAdapter);
    }

    case 'CH6_UNLOCK_Q9': {
      const r = unlockCh6Q9Permission(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.unlockCh6Q9Permission', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_Q9', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.unlockCh6Q9Permission', buildV13UserFeedback('OK', r.summary ?? '已晋升 Q9 权限'), opts.hostPersistenceAdapter);
    }

    case 'CH6_COMPLETE_PROOF_P06': {
      const r = completeCh6P06Proof(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.completeCh6P06Proof', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_P06', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.completeCh6P06Proof', buildV13UserFeedback('OK', r.summary ?? '唯一证明 P06 已完成'), opts.hostPersistenceAdapter);
    }

    case 'CH6_CLAIM_DAO_FRUIT_DF_S08': {
      const r = claimCh6DfS08(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.claimCh6DfS08', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_DFS08', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.claimCh6DfS08', buildV13UserFeedback('OK', r.summary ?? '已领取 DF_S08 (+28道果)'), opts.hostPersistenceAdapter);
    }

    case 'CH6_PERFORM_T08_BREAKTHROUGH': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = performCh6T08Breakthrough(candidateHost, { txId: action.txId, timestamp: action.timestamp, hostPersistenceAdapter: opts.hostPersistenceAdapter, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.performCh6T08Breakthrough', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_T08', r.errorDetail ?? undefined) };
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch6Engine.performCh6T08Breakthrough', buildV13UserFeedback('OK', r.summary ?? '已突破至 T08 真我唯一'), opts.hostPersistenceAdapter);
    }

    case 'CH6_CLOSE_CHAPTER': {
      const r = closeCh6Chapter(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.closeCh6Chapter', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_CLOSE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.closeCh6Chapter', buildV13UserFeedback('OK', r.summary ?? '第六篇「真我唯一」已正式收束'), opts.hostPersistenceAdapter);
    }

    case 'CH6_SETTLE_OFFLINE': {
      const r = settleCh6Offline(v13, { elapsedMs: action.elapsedMs, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.settleCh6Offline', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_OFFLINE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.settleCh6Offline', buildV13UserFeedback('OK', r.summary ?? '第六篇离线结算已完成'), opts.hostPersistenceAdapter, { effectiveHours: r.effectiveHours, cappedMs: r.cappedMs });
    }

    case 'CH6_RUN_AUTO_EXPLORE_STEP': {
      const r = runCh6AutoExploreStep(v13, { strategy: action.strategy, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch6Engine.runCh6AutoExploreStep', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH6_AUTO', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch6Engine.runCh6AutoExploreStep', buildV13UserFeedback('OK', r.summary ?? '第六篇自动探索步进完成'), opts.hostPersistenceAdapter, { executedNodeId: r.executedNodeId, waitingOnlineNodeId: r.waitingOnlineNodeId });
    }

    case 'CH7_INIT': {
      const r = initCh7Content(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.initCh7Content', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_INIT', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.initCh7Content', buildV13UserFeedback('OK', r.summary ?? '已开启第七篇「原初之地」'), opts.hostPersistenceAdapter);
    }

    case 'CH7_ENTER_MAP': {
      const r = enterCh7Map(v13, { mapId: action.mapId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.enterCh7Map', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_ENTER_MAP', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.enterCh7Map', buildV13UserFeedback('OK', r.summary ?? `已进入 ${action.mapId}`), opts.hostPersistenceAdapter);
    }

    case 'CH7_CLAIM_XIII24_WORLD_HEART': {
      const r = claimCh7Xiii24DeferredWorldHeart(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.claimCh7Xiii24DeferredWorldHeart', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_WH', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.claimCh7Xiii24DeferredWorldHeart', buildV13UserFeedback('OK', r.summary ?? '已合法补领 XIII-24 冻结世界之心 +1'), opts.hostPersistenceAdapter);
    }

    case 'CH7_EXPLORE_NODE': {
      const r = exploreCh7Node(v13, { nodeId: action.nodeId, isOffline: action.isOffline, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.exploreCh7Node', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_NODE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.exploreCh7Node', buildV13UserFeedback('OK', r.summary ?? `已探索 ${action.nodeId}`), opts.hostPersistenceAdapter);
    }

    case 'CH7_ADVANCE_PRIMORDIAL_RESEARCH': {
      const r = advanceCh7PrimordialResearch(v13, { researchId: action.researchId, targetStage: action.targetStage, evidenceIds: action.evidenceIds, crossVerified: action.crossVerified, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.advanceCh7PrimordialResearch', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_PR', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.advanceCh7PrimordialResearch', buildV13UserFeedback('OK', r.summary ?? `原初研究 ${action.researchId} 已推进`), opts.hostPersistenceAdapter);
    }

    case 'CH7_COMPLETE_MAIN_QUEST': {
      const r = completeCh7MainQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.completeCh7MainQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_MQ', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.completeCh7MainQuest', buildV13UserFeedback('OK', `完成主线 ${action.questId}`), opts.hostPersistenceAdapter);
    }

    case 'CH7_COMPLETE_SIDE_QUEST': {
      const r = completeCh7SideQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.completeCh7SideQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_SQ', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.completeCh7SideQuest', buildV13UserFeedback('OK', `完成支线 ${action.questId}`), opts.hostPersistenceAdapter);
    }

    case 'CH7_TRIGGER_HIDDEN_EVENT': {
      const r = triggerCh7HiddenEvent(v13, { eventId: action.eventId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.triggerCh7HiddenEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_HE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.triggerCh7HiddenEvent', buildV13UserFeedback('OK', `触发隐藏事件 ${action.eventId}`), opts.hostPersistenceAdapter);
    }

    case 'CH7_RUN_REPEATABLE_EVENT': {
      const r = runCh7RepeatableEvent(v13, { eventId: action.eventId, cycleKey: action.cycleKey, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.runCh7RepeatableEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_RE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.runCh7RepeatableEvent', buildV13UserFeedback('OK', `完成重复事件 ${action.eventId}`), opts.hostPersistenceAdapter);
    }

    case 'CH7_SPEND_OPTIONAL_SINK': {
      const r = spendCh7OptionalSink(v13, { sinkId: action.sinkId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.spendCh7OptionalSink', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_SINK', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.spendCh7OptionalSink', buildV13UserFeedback('OK', `完成可选消费 ${action.sinkId}`), opts.hostPersistenceAdapter);
    }

    case 'CH7_FIGHT_TARGET': {
      const r = fightCh7Target(v13, { targetId: action.targetId, isBoss: action.isBoss, hostGameState: hostState, counterMode: action.counterMode, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.fightCh7Target', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_COMBAT', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.fightCh7Target', buildV13UserFeedback('OK', `${r.targetName} 战斗${r.victory ? '胜利' : '失利'}（${r.elapsedSec}s）`), opts.hostPersistenceAdapter, { victory: r.victory, elapsedSec: r.elapsedSec, phases: r.phaseRecords.length });
    }

    case 'CH7_UNLOCK_AUTH04_A4_QUAL': {
      const r = unlockCh7Auth04A4Qualification(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.unlockCh7Auth04A4Qualification', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_AUTH04', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.unlockCh7Auth04A4Qualification', buildV13UserFeedback('OK', '已取得破命（AUTH-04）A4 资格'), opts.hostPersistenceAdapter);
    }

    case 'CH7_EXECUTE_CT_B07_NODE': {
      const r = executeCh7CtB07Node(v13, { nodeId: action.nodeId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.executeCh7CtB07Node', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_CT_B07', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.executeCh7CtB07Node', buildV13UserFeedback('OK', `已推进 CT-B07 节点 ${action.nodeId}`), opts.hostPersistenceAdapter);
    }

    case 'CH7_EXPLORE_CT_B07_PROJECTION': {
      const r = exploreCh7CtB07Projection(v13, { alternativeChoiceNodeId: action.alternativeChoiceNodeId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.exploreCh7CtB07Projection', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_CT_B07_PROJ', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.exploreCh7CtB07Projection', buildV13UserFeedback('OK', `已观测 CT-B07 分支投影 ${action.alternativeChoiceNodeId}`), opts.hostPersistenceAdapter);
    }

    case 'CH7_CLAIM_DF_S09': {
      const r = claimCh7DfS09(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.claimCh7DfS09', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_DFS09', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.claimCh7DfS09', buildV13UserFeedback('OK', '已领取 DF_S09 (+26 道果 → 230)'), opts.hostPersistenceAdapter);
    }

    case 'CH7_PERFORM_T09_BREAKTHROUGH': {
      const r = performCh7T09Breakthrough(v13, hostState, { txId: action.txId, timestamp: action.timestamp, hostPersistenceAdapter: opts.hostPersistenceAdapter, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.performCh7T09Breakthrough', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_T09', r.errorDetail ?? undefined) };
      return finalizeHostMutation(r.hostState, r.state, action.type, 'ch7Engine.performCh7T09Breakthrough', buildV13UserFeedback('OK', '已正式突破至 T09【无相超脱】'), opts.hostPersistenceAdapter);
    }

    case 'CH7_GRANT_Q10_PERMISSION': {
      const r = grantCh7Q10Permission(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.grantCh7Q10Permission', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_Q10', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.grantCh7Q10Permission', buildV13UserFeedback('OK', '已晋升 Q10 原初证明权限'), opts.hostPersistenceAdapter);
    }

    case 'CH7_ADVANCE_P07_PROOF': {
      const r = advanceCh7P07Proof(v13, { targetState: action.targetState, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.advanceCh7P07Proof', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_P07', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.advanceCh7P07Proof', buildV13UserFeedback('OK', `P07 原初证道证明推进至 ${action.targetState}`), opts.hostPersistenceAdapter);
    }

    case 'CH7_CLAIM_DF_S10': {
      const r = claimCh7DfS10(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.claimCh7DfS10', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_DFS10', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.claimCh7DfS10', buildV13UserFeedback('OK', '已领取 DF_S10 (+25 道果 → 255)'), opts.hostPersistenceAdapter);
    }

    case 'CH7_PERFORM_T10_BREAKTHROUGH': {
      const r = performCh7T10Breakthrough(v13, hostState, { txId: action.txId, timestamp: action.timestamp, hostPersistenceAdapter: opts.hostPersistenceAdapter, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.performCh7T10Breakthrough', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_T10', r.errorDetail ?? undefined) };
      return finalizeHostMutation(r.hostState, r.state, action.type, 'ch7Engine.performCh7T10Breakthrough', buildV13UserFeedback('OK', '已正式突破至 T10【原初超脱】'), opts.hostPersistenceAdapter);
    }

    case 'CH7_CLOSE_CHAPTER': {
      const r = closeCh7Chapter(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.closeCh7Chapter', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_CLOSE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.closeCh7Chapter', buildV13UserFeedback('OK', '第七篇「原初之地」正式收束'), opts.hostPersistenceAdapter);
    }

    case 'CH7_SETTLE_OFFLINE': {
      const r = settleCh7Offline(v13, { elapsedMs: action.elapsedMs, strategy: action.strategy, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch7Engine.settleCh7Offline', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH7_OFFLINE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch7Engine.settleCh7Offline', buildV13UserFeedback('OK', '第七篇离线结算已完成'), opts.hostPersistenceAdapter, { effectiveElapsedMs: r.effectiveElapsedMs, cappedAt24h: r.cappedAt24h });
    }

    case 'CH8_INIT': {
      const r = initCh8Content(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.initCh8Content', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_INIT', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.initCh8Content', buildV13UserFeedback('OK', r.summary ?? '第八篇初始化完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_ENTER_MAP': {
      const r = enterCh8Map(v13, { mapId: action.mapId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.enterCh8Map', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_ENTER_MAP', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.enterCh8Map', buildV13UserFeedback('OK', r.summary ?? '已切换第八篇地图'), opts.hostPersistenceAdapter);
    }
    case 'CH8_TOGGLE_LIFE_DEATH': {
      const r = toggleCh8LifeDeathState(v13, { targetState: action.targetState, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.toggleCh8LifeDeathState', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_LD', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.toggleCh8LifeDeathState', buildV13UserFeedback('OK', r.summary ?? '已切换生死双态'), opts.hostPersistenceAdapter);
    }
    case 'CH8_VERIFY_CONTINUITY': {
      const r = verifyCh8ExistenceContinuity(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.verifyCh8ExistenceContinuity', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_CONT', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.verifyCh8ExistenceContinuity', buildV13UserFeedback('OK', r.summary ?? '存在连续性验证完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_EXPLORE_NODE': {
      const r = exploreCh8Node(v13, { nodeId: action.nodeId, isOffline: action.isOffline, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.exploreCh8Node', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_NODE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.exploreCh8Node', buildV13UserFeedback('OK', r.summary ?? '节点探索完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_ADVANCE_P05_PROOF': {
      const r = advanceCh8P05Proof(v13, { targetState: action.targetState, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.advanceCh8P05Proof', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_P05', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.advanceCh8P05Proof', buildV13UserFeedback('OK', r.summary ?? 'P05 推进完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_UNLOCK_AUTH06_QUAL': {
      const r = unlockCh8Auth06Qualification(v13, { tier: action.tier, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.unlockCh8Auth06Qualification', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_AUTH06', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.unlockCh8Auth06Qualification', buildV13UserFeedback('OK', r.summary ?? 'AUTH-06 资格开放'), opts.hostPersistenceAdapter);
    }
    case 'CH8_CLAIM_DF_S11': {
      const r = claimCh8DfS11(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.claimCh8DfS11', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_DFS11', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.claimCh8DfS11', buildV13UserFeedback('OK', r.summary ?? 'DF_S11 已领取'), opts.hostPersistenceAdapter);
    }
    case 'CH8_PERFORM_T11_BREAKTHROUGH': {
      const r = performCh8T11Breakthrough(hostState, { txId: action.txId, timestamp: action.timestamp, hostPersistenceAdapter: opts.hostPersistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.performCh8T11Breakthrough', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_T11', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.performCh8T11Breakthrough', buildV13UserFeedback('OK', r.summary ?? 'T11 突破完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_COMPLETE_FORMLESS_STUDY': {
      const r = completeCh8FormlessStudy(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.completeCh8FormlessStudy', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_FORMLESS', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.completeCh8FormlessStudy', buildV13UserFeedback('OK', r.summary ?? '无相研究完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_COMPLETE_ANCHOR04': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = completeCh8Anchor04Ritual(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter, hostState: candidateHost });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.completeCh8Anchor04Ritual', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_A04', r.errorDetail ?? undefined) };
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch8Engine.completeCh8Anchor04Ritual', buildV13UserFeedback('OK', r.summary ?? 'ANCHOR-04 定锚完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_UNLOCK_AUTH07_A4_QUAL': {
      const r = unlockCh8Auth07A4Qualification(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.unlockCh8Auth07A4Qualification', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_AUTH07', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.unlockCh8Auth07A4Qualification', buildV13UserFeedback('OK', r.summary ?? 'AUTH-07 A4 资格开放'), opts.hostPersistenceAdapter);
    }
    case 'CH8_CLAIM_DF_S12_PRE': {
      const r = claimCh8DfS12Pre(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.claimCh8DfS12Pre', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_DFS12', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.claimCh8DfS12Pre', buildV13UserFeedback('OK', r.summary ?? 'DF_S12 已领取'), opts.hostPersistenceAdapter);
    }
    case 'CH8_CERTIFY_UNIFICATION': {
      const candidateHost: GameState = { ...hostState, volume13: v13 };
      const r = certifyCh8SevenAuthorityUnification(v13, { txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter, hostState: candidateHost });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.certifyCh8SevenAuthorityUnification', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_UNIFY', r.errorDetail ?? undefined) };
      return finalizeHostMutation(candidateHost, r.state, action.type, 'ch8Engine.certifyCh8SevenAuthorityUnification', buildV13UserFeedback('OK', r.summary ?? '七权能归一认证完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_ADVANCE_T12_RITUAL': {
      const r = advanceCh8T12RitualStage(v13, { stageId: action.stageId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.advanceCh8T12RitualStage', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_RITUAL', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.advanceCh8T12RitualStage', buildV13UserFeedback('OK', r.summary ?? 'T12 仪式阶段完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_PERFORM_T12_BREAKTHROUGH': {
      const r = performCh8T12Breakthrough(hostState, { txId: action.txId, timestamp: action.timestamp, hostPersistenceAdapter: opts.hostPersistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.performCh8T12Breakthrough', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_T12', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.performCh8T12Breakthrough', buildV13UserFeedback('OK', r.summary ?? 'T12 祭道之上突破完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_FIGHT_TARGET': {
      const r = fightCh8Target(hostState, { targetId: action.targetId, isBoss: action.isBoss, counterMode: action.counterMode, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.fightCh8Target', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_FIGHT', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.fightCh8Target', buildV13UserFeedback('OK', r.summary ?? '战斗胜利'), opts.hostPersistenceAdapter, { telemetry: r.telemetry });
    }
    case 'CH8_RUN_FB01_ENCOUNTER': {
      const r = runCh8Fb01EncounterAndCommit(hostState, { isOnlineRealRun: action.isOnlineRealRun, cohort: action.cohort, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.runCh8Fb01EncounterAndCommit', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_FB01', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.runCh8Fb01EncounterAndCommit', buildV13UserFeedback('OK', r.summary ?? 'FB01 挑战完成'), opts.hostPersistenceAdapter, { runResult: r.runResult, commitResult: r.commitResult });
    }
    case 'CH8_CHOOSE_ENDING': {
      const r = chooseCh8Ending(v13, { endingId: action.endingId, playerConfirmedSelection: action.playerConfirmedSelection, txId: action.txId, timestamp: action.timestamp });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.chooseCh8Ending', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_ENDING', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.chooseCh8Ending', buildV13UserFeedback('OK', r.summary ?? '正式结局已提交'), opts.hostPersistenceAdapter);
    }
    case 'CH8_COMPLETE_MAIN_QUEST': {
      const r = completeCh8MainQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.completeCh8MainQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_MQ', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.completeCh8MainQuest', buildV13UserFeedback('OK', r.summary ?? '主线任务完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_COMPLETE_SIDE_QUEST': {
      const r = completeCh8SideQuest(v13, { questId: action.questId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.completeCh8SideQuest', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_SQ', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.completeCh8SideQuest', buildV13UserFeedback('OK', r.summary ?? '支线任务完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_TRIGGER_HIDDEN_EVENT': {
      const r = triggerCh8HiddenEvent(v13, { eventId: action.eventId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.triggerCh8HiddenEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_HE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.triggerCh8HiddenEvent', buildV13UserFeedback('OK', r.summary ?? '隐藏事件完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_RUN_REPEATABLE_EVENT': {
      const r = runCh8RepeatableEvent(v13, { eventId: action.eventId, cycleKey: action.cycleKey, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.runCh8RepeatableEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_RE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.runCh8RepeatableEvent', buildV13UserFeedback('OK', r.summary ?? '重复事件完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_SPEND_OPTIONAL_SINK': {
      const r = spendCh8OptionalSink(v13, { sinkId: action.sinkId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.spendCh8OptionalSink', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_SINK', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.spendCh8OptionalSink', buildV13UserFeedback('OK', r.summary ?? '可选消费完成'), opts.hostPersistenceAdapter);
    }
    case 'CH8_SETTLE_OFFLINE': {
      const r = settleCh8Offline(v13, { elapsedMs: action.elapsedMs, strategy: action.strategy, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch8Engine.settleCh8Offline', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH8_OFFLINE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch8Engine.settleCh8Offline', buildV13UserFeedback('OK', r.summary ?? '第八篇离线结算完成'), opts.hostPersistenceAdapter, { effectiveMs: r.effectiveMs, cappedAt24h: r.cappedAt24h });
    }
    case 'CH9_ENTER_HIDDEN_MAP': {
      const r = unlockAndEnterHiddenMap(v13, { mapId: action.mapId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch9HiddenEngine.unlockAndEnterHiddenMap', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH9_ENTER', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch9HiddenEngine.unlockAndEnterHiddenMap', buildV13UserFeedback('OK', r.summary ?? '已进入隐藏秘境'), opts.hostPersistenceAdapter);
    }
    case 'CH9_EXPLORE_NODE': {
      const r = exploreHiddenMapNode(v13, { nodeId: action.nodeId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch9HiddenEngine.exploreHiddenMapNode', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH9_NODE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch9HiddenEngine.exploreHiddenMapNode', buildV13UserFeedback('OK', r.summary ?? '已完成隐藏节点'), opts.hostPersistenceAdapter);
    }
    case 'CH9_TRIGGER_HIDDEN_EVENT': {
      const r = triggerCh9HiddenEvent(v13, { eventId: action.eventId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch9HiddenEngine.triggerCh9HiddenEvent', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH9_HE', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch9HiddenEngine.triggerCh9HiddenEvent', buildV13UserFeedback('OK', r.summary ?? '已触发隐藏事件'), opts.hostPersistenceAdapter);
    }
    case 'CH9_CHALLENGE_BOSS': {
      const r = challengeHiddenMapBoss(hostState, { mapId: action.mapId, presetId: action.presetId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch9HiddenEngine.challengeHiddenMapBoss', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH9_BOSS', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch9HiddenEngine.challengeHiddenMapBoss', buildV13UserFeedback('OK', r.summary ?? '击败秘境首领'), opts.hostPersistenceAdapter, { telemetry: r.telemetry });
    }
    case 'CH9_COMPLETE_QUEST_CHAIN': {
      const r = completeHiddenQuestChain(v13, { mapId: action.mapId, txId: action.txId, timestamp: action.timestamp, persistenceAdapter: opts.persistenceAdapter });
      if (!r.ok) return { ok: false, actionType: action.type, domainService: 'ch9HiddenEngine.completeHiddenQuestChain', persisted: false, hostState, state: v13, feedback: buildV13UserFeedback(r.errorCode ?? 'ERR_CH9_HQ', r.errorDetail ?? undefined) };
      return finalizeHostMutation(hostState, r.state, action.type, 'ch9HiddenEngine.completeHiddenQuestChain', buildV13UserFeedback('OK', r.summary ?? '完成隐藏任务链'), opts.hostPersistenceAdapter);
    }
  }
}

export interface V13UiActionCoverageEntry {
  readonly actionType: V13HostDomainAction['type'];
  readonly uiComponent: string;
  readonly trigger: string;
  readonly bridgeInterface: string;
  readonly domainFunction: string;
  readonly permissionCheck: string;
  readonly txEntry: string;
  readonly persistenceAdapter: string;
  readonly errorFeedback: string;
  readonly reloadRecovery: string;
}

export const V13_UI_ACTION_COVERAGE_CATALOG: readonly V13UiActionCoverageEntry[] = Object.freeze([
  { actionType: 'FORMAL_ENTRY', uiComponent: 'V13EntryConfirmModal', trigger: 'Checkbox + 确认踏入按钮', bridgeInterface: 'executeHostFormalVolume13Entry', domainFunction: 'entryService.enterVolume13Formal', permissionCheck: 'evaluateV13EntryEligibility(GameState) -> T00/Q0', txEntry: 'txEngine(V13_FORMAL_ENTRY)', persistenceAdapter: 'V13HostPersistenceAdapter + WDCS1 PreBackup', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted GameState.volume13 + pendingCommitGuard' },
  { actionType: 'REALM_BREAKTHROUGH', uiComponent: 'V13OverviewPage', trigger: '境界突破按钮', bridgeInterface: 'dispatchV13HostDomainAction(REALM_BREAKTHROUGH)', domainFunction: 'realmService.executeV13Breakthrough', permissionCheck: 'validateV13BreakthroughPrerequisites + Q0..Q11', txEntry: 'Full-Host Atomic Tx', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'confirmOrRecoverPendingHostCommit' },
  { actionType: 'ENTER_MAP', uiComponent: 'V13WorldsAtlasPage', trigger: '点击地图进入按钮', bridgeInterface: 'dispatchV13HostDomainAction(ENTER_MAP)', domainFunction: 'explorationService.enterV13Map', permissionCheck: 'checkV13MapContentGate + stage/Q', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'ERR_CONTENT_PENDING / ERR_FORBIDDEN_MAP_ID', reloadRecovery: 'PENDING_CONTENT zero mutation' },
  { actionType: 'EXPLORE_NODE', uiComponent: 'V13WorldsAtlasPage', trigger: '探索节点按钮', bridgeInterface: 'dispatchV13HostDomainAction(EXPLORE_NODE)', domainFunction: 'explorationService.exploreV13Node', permissionCheck: 'checkV13MapContentGate + onlineOnly', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'ERR_CONTENT_PENDING', reloadRecovery: 'PENDING_CONTENT zero reward' },
  { actionType: 'SWITCH_WORLD_STATE', uiComponent: 'V13CausalTreePage', trigger: '界态切换按钮(present/past/future/void)', bridgeInterface: 'dispatchV13HostDomainAction(SWITCH_WORLD_STATE)', domainFunction: 'worldStateService.switchV13WorldState', permissionCheck: 'Q0..Q8 + worldState permission', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted worldExploration.currentWorldState' },
  { actionType: 'GROW_ANCHOR', uiComponent: 'V13CausalTreePage', trigger: '锚点升级按钮(ANCHOR-01..04)', bridgeInterface: 'dispatchV13HostDomainAction(GROW_ANCHOR)', domainFunction: 'worldStateService.upgradeV13Anchor', permissionCheck: 'Q2+ & currency check', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted worldExploration.anchorLevels' },
  { actionType: 'CHOOSE_CAUSAL_BRANCH', uiComponent: 'V13CausalTreePage', trigger: '因果分支解锁按钮', bridgeInterface: 'dispatchV13HostDomainAction(CHOOSE_CAUSAL_BRANCH)', domainFunction: 'causalService.unlockV13CausalNode', permissionCheck: 'Q4+ & canon guard', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted causalTree.unlockedNodeIds' },
  { actionType: 'UNLOCK_OR_UPGRADE_DAO', uiComponent: 'V13DaoHallPage', trigger: '大道进阶按钮(DAO-01..09)', bridgeInterface: 'dispatchV13HostDomainAction(UNLOCK_OR_UPGRADE_DAO)', domainFunction: 'daoService.upgradeV13DaoLevel', permissionCheck: 'Q2+ & dao insight/currency', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted daosAndFusions.daoLevels' },
  { actionType: 'SWITCH_BUILD_PRESET', uiComponent: 'V13DaoHallPage', trigger: '构筑预设切换按钮(BP-01..06)', bridgeInterface: 'dispatchV13HostDomainAction(SWITCH_BUILD_PRESET)', domainFunction: 'buildService.applyV13OfficialBuildPreset', permissionCheck: 'Q2+ & out-of-combat check', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted daosAndFusions.activeBuild' },
  { actionType: 'RESEARCH_FUSION', uiComponent: 'V13DaoHallPage', trigger: '融合研究按钮', bridgeInterface: 'dispatchV13HostDomainAction(RESEARCH_FUSION)', domainFunction: 'fusionService.discoverAndResearchBasicFusion / researchAdvancedFusion', permissionCheck: 'Q2+ & Dao tier', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted unlockedBasicFusions / unlockedAdvancedFusions' },
  { actionType: 'GROW_AUTHORITY', uiComponent: 'V13AuthorityHallPage', trigger: '权能解锁/升级按钮', bridgeInterface: 'dispatchV13HostDomainAction(GROW_AUTHORITY)', domainFunction: 'authorityService.unlockV13Authority / upgradeV13AuthorityLevel', permissionCheck: 'Q4+ & authority prereq', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted authoritiesAndProofs.authorityLevels' },
  { actionType: 'CERTIFY_SEVEN_AUTHORITY_UNIFICATION', uiComponent: 'V13AuthorityHallPage', trigger: '七权归一认证按钮', bridgeInterface: 'dispatchV13HostDomainAction(CERTIFY_SEVEN_AUTHORITY_UNIFICATION)', domainFunction: 'authorityService.certifyV13AuthorityUnification', permissionCheck: '7 authorities A3+', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted unificationCertCompleted' },
  { actionType: 'GROW_OR_SWITCH_DOMAIN', uiComponent: 'V13AuthorityHallPage', trigger: '超脱道域升级/切换按钮', bridgeInterface: 'dispatchV13HostDomainAction(GROW_OR_SWITCH_DOMAIN)', domainFunction: 'domainService.upgradeTranscendDomain / switchActiveTranscendDomain', permissionCheck: 'Q8+ & out-of-combat switch', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted domainsState' },
  { actionType: 'CHALLENGE_TRUE_SELF_TRIAL', uiComponent: 'V13TrueSelfHallPage', trigger: '真我试炼挑战按钮', bridgeInterface: 'dispatchV13HostDomainAction(CHALLENGE_TRUE_SELF_TRIAL)', domainFunction: 'trueSelfService.runTrueSelfTrialChallenge', permissionCheck: 'Q6+ & trial stage/diff', txEntry: 'txEngine + D14', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted trueSelfAndSteles.clearedTrialIds + D14' },
  { actionType: 'UPGRADE_LEGACY_STELE', uiComponent: 'V13TrueSelfHallPage', trigger: '长生碑点亮/升级按钮', bridgeInterface: 'dispatchV13HostDomainAction(UPGRADE_LEGACY_STELE)', domainFunction: 'steleService.upgradeLegacyStele', permissionCheck: 'Historical 3-tier evidence', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted trueSelfAndSteles.steleLevels' },
  { actionType: 'ASCEND_OR_EQUIP_LEGACY_EQUIPMENT', uiComponent: 'V13TrueSelfHallPage', trigger: '历史装备升华/启停按钮', bridgeInterface: 'dispatchV13HostDomainAction(ASCEND_OR_EQUIP_LEGACY_EQUIPMENT)', domainFunction: 'legacyAscensionService.ascendLegacyEquipment / setLegacyEquipmentActive', permissionCheck: 'Max 5 active cap', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted ringPolicyAndLegacyAscension' },
  { actionType: 'DEVELOP_RECONSTRUCTED_WORLD', uiComponent: 'V13WorldHubPage', trigger: '重构世界切换/发展按钮(RW01..06)', bridgeInterface: 'dispatchV13HostDomainAction(DEVELOP_RECONSTRUCTED_WORLD)', domainFunction: 'worldService.setActiveReconstructionWorld / performWorldDevelopmentAction', permissionCheck: 'Q7+ / T12', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted reconstructedWorlds' },
  { actionType: 'CHALLENGE_WORLD_BOSS', uiComponent: 'V13WorldHubPage', trigger: '世界首领挑战按钮', bridgeInterface: 'dispatchV13HostDomainAction(CHALLENGE_WORLD_BOSS)', domainFunction: 'worldService.challengeWorldBossAndCompleteWs5', permissionCheck: 'WS4 + combat check', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted worldBossCleared' },
  { actionType: 'EVOLVE_RECONSTRUCTED_WORLD', uiComponent: 'V13WorldHubPage', trigger: '世界演化升级按钮', bridgeInterface: 'dispatchV13HostDomainAction(EVOLVE_RECONSTRUCTED_WORLD)', domainFunction: 'worldService.upgradeWorldEvolutionLevel', permissionCheck: 'WS5 + material check', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted evolutionLevel' },
  { actionType: 'SET_PASSIVE_WORLD_SLOTS', uiComponent: 'V13WorldHubPage', trigger: '被动世界槽位配置按钮(上限3)', bridgeInterface: 'dispatchV13HostDomainAction(SET_PASSIVE_WORLD_SLOTS)', domainFunction: 'worldService.setPassiveYieldWorldSlots', permissionCheck: 'WS5 + max 3 cap', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted passiveWorldIds' },
  { actionType: 'CLAIM_WORLD_WAREHOUSE', uiComponent: 'V13WorldHubPage', trigger: '领取独立世界仓库产出按钮', bridgeInterface: 'dispatchV13HostDomainAction(CLAIM_WORLD_WAREHOUSE)', domainFunction: 'worldSettlementService.settlePassiveReconstructedWorlds', permissionCheck: '72h cap & conservation', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted currencies + remainderMsByCurrency' },
  { actionType: 'SELECT_ENDING', uiComponent: 'V13WorldHubPage', trigger: '三大结局手动确认按钮', bridgeInterface: 'dispatchV13HostDomainAction(SELECT_ENDING)', domainFunction: 'endingService.selectAndCommitEndingAtomic', permissionCheck: 'playerConfirmedSelection + eligibility', txEntry: 'txEngine', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'persisted endingsAndAchievements' },
  { actionType: 'TOGGLE_OR_TICK_AUTOMATION', uiComponent: 'V13AuthorityHallPage', trigger: '自动化策略切换与启停按钮', bridgeInterface: 'dispatchV13HostDomainAction(TOGGLE_OR_TICK_AUTOMATION)', domainFunction: 'v13AutomationEngine.runV13AutomationTick', permissionCheck: '7 forbidden actions + PENDING_CONTENT block', txEntry: 'Policy-guarded tick', persistenceAdapter: 'Non-mutating or guarded', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'Zero forbidden mutation' },
  { actionType: 'COMBAT_COUNTER_OR_FB01', uiComponent: 'V13CombatHudPanel / V13Fb01Modal', trigger: '战斗反制 / FB01 挑战按钮', bridgeInterface: 'dispatchV13HostDomainAction(COMBAT_COUNTER_OR_FB01)', domainFunction: 'v13HostCombatAdapter.startHostV13CombatOnMap / runAndCommitHostFb01Challenge', permissionCheck: 'Online-only FB01 + Q11 + T12', txEntry: 'fb01Engine atomic commit', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'recoverFb01AfterReload' },
  { actionType: 'RECONCILE_SAVE_RECOVERY', uiComponent: 'V13FeedbackBanner', trigger: 'COMMIT_UNKNOWN 核对恢复按钮', bridgeInterface: 'dispatchV13HostDomainAction(RECONCILE_SAVE_RECOVERY)', domainFunction: 'productionPersistence.confirmOrRecoverPendingHostCommit', permissionCheck: 'pendingCommitGuard present', txEntry: 'Storage read-back reconciliation', persistenceAdapter: 'V13HostPersistenceAdapter', errorFeedback: 'V13FeedbackBanner', reloadRecovery: 'Restores committed or clears guard' },
]);
