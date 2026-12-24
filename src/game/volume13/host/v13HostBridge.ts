/**
 * Stage XIII-IMPL-5-R1 (WP-01..WP-04, D27..D30): Single Authoritative UI-to-Kernel Bridge
 * - Evaluates the single top-level entry【超脱诸世】& 7 official pages
 * - D28: NEVER mutates unlocked/authorityTier directly or trusts caller booleans v12Completed/backupVerified
 * - D29: Decouples Q0 navigation (overview & worlds_atlas open at Q0) from business action permissions
 * - Prevents UI components from mutating Volume13State directly
 */

import type { GameState } from '../../types';
import {
  Volume13State,
  V13PermissionLevel,
  V13Ch1ContentState,
  V13Ch2ContentState,
  V13Ch3ContentState,
  V13Ch4ContentState,
  V13Ch5ContentState,
  V13Ch6ContentState,
  V13Ch7ContentState,
  V13Ch8ContentState,
  V13WorldStateMode,
  V13AnchorLevel,
  V13ProofState,
  V13_HOST_EQUIPMENT_SLOT_IDS,
  V13HostEquipmentSlotId,
} from '../types';
import { getCh1ContentState } from '../content/ch1/ch1Engine';
import { getCh2ContentState } from '../content/ch2/ch2Engine';
import { getCh3ContentState } from '../content/ch3/ch3Engine';
import { ensureCh4ContentState } from '../content/ch4/ch4Engine';
import { ensureCh5ContentState } from '../content/ch5/ch5Engine';
import { ensureCh6ContentState } from '../content/ch6/ch6Engine';
import { ensureCh7ContentState } from '../content/ch7/ch7Engine';
import { ensureCh8ContentState } from '../content/ch8/ch8Engine';
import { V13_STAGE_CONFIG_MAP } from '../domain/realmConfig';
import {
  evaluateV13EntryEligibility,
  type V13EntryEligibilityReport,
} from '../domain/entryService';
import { evaluateV13EquipmentLoadout, V13_HOST_RING_SLOT_IDS } from '../combat/equipmentService';
import {
  evaluateEndingEligibility,
  selectAndCommitEndingAtomic,
  evaluateHubXiii32Permissions,
} from '../domain/endings/endingService';
import { V13CanonicalEndingId } from '../domain/endings/endingRegistry';
import { V13_SIX_RECONSTRUCTED_WORLDS, V13WorldId } from '../domain/worldReconstruction/worldRegistry';
import { isOriginReconstructionReserveActive } from '../domain/worldReconstruction/originReserveService';
import { setActiveReconstructionWorld, setPassiveYieldWorldSlots } from '../domain/worldReconstruction/worldService';
import { settlePassiveReconstructedWorlds } from '../domain/worldReconstruction/worldSettlementService';
import {
  V13_CONTENT_INTEGRATION_CONTRACTS,
  V13_HIDDEN_MAP_ENTRIES,
  V13_MAP_AUTHORITY_SUMMARY,
  V13ContentStageContract,
  V13HiddenMapEntry,
} from './v13ContentIntegrationContract';
import { buildV13UserFeedback, V13UserFeedback } from './v13ErrorFeedback';
import { measureV13SaveSize, V13SaveSizeReport } from './v13HostSaveCoordinator';

export type V13OfficialPageId =
  | 'overview'
  | 'worlds_atlas'
  | 'causal_tree'
  | 'dao_hall'
  | 'authority_hall'
  | 'true_self_hall'
  | 'world_hub';

export interface V13OfficialPageSpec {
  readonly id: V13OfficialPageId;
  readonly label: string;
  readonly shortLabel: string;
  readonly requiredPermission: V13PermissionLevel;
  readonly readOnlyPreviewAllowed: true;
  readonly description: string;
}

/**
 * D29 Navigation & Growth Permission Decoupling:
 * - overview & worlds_atlas open immediately at Q0 (legal entry T00/Q0) so Chapter 1 core research (Q1) is reachable
 * - Remaining 5 pages align with frozen gameplay unlock milestones; locked pages allow read-only preview of goals
 *   without ever granting business action permissions.
 */
export const V13_OFFICIAL_PAGES: readonly V13OfficialPageSpec[] = Object.freeze([
  {
    id: 'overview',
    label: '超脱总览',
    shortLabel: '总览',
    requiredPermission: 'Q0',
    readOnlyPreviewAllowed: true,
    description: '境界T00～T12、超脱道验、道果、权限与存档状态总览（Q0合法入卷即可访问）',
  },
  {
    id: 'worlds_atlas',
    label: '诸世图鉴',
    shortLabel: '诸世',
    requiredPermission: 'Q0',
    readOnlyPreviewAllowed: true,
    description: '八篇32张正式地图、8张独立隐藏地图及第一篇核心研究入口（Q0合法入卷即可访问）',
  },
  {
    id: 'dao_hall',
    label: '大道殿',
    shortLabel: '大道',
    requiredPermission: 'Q2',
    readOnlyPreviewAllowed: true,
    description: '九大道演化、融合研究与六大构筑预设（Q2开放操作，低权限可只读预览）',
  },
  {
    id: 'causal_tree',
    label: '因果树',
    shortLabel: '因果',
    requiredPermission: 'Q4',
    readOnlyPreviewAllowed: true,
    description: '因果分支、世界态与可回溯节点管理（对齐XIII-09因果树Q4开放）',
  },
  {
    id: 'authority_hall',
    label: '权能殿',
    shortLabel: '权能',
    requiredPermission: 'Q4',
    readOnlyPreviewAllowed: true,
    description: '超脱权能、七权归一认证、三大超脱道域与六种自动权能策略',
  },
  {
    id: 'true_self_hall',
    label: '真我殿',
    shortLabel: '真我',
    requiredPermission: 'Q6',
    readOnlyPreviewAllowed: true,
    description: '真我试炼、十三长生碑共鸣与历史装备升华（上限5件生效）',
  },
  {
    id: 'world_hub',
    label: '诸世中枢',
    shortLabel: '中枢',
    requiredPermission: 'Q7',
    readOnlyPreviewAllowed: true,
    description: '六大独立重构世界（RW01～RW06，72h独立离线）与三大结局手动抉择',
  },
]);

const TIER_RANK: Readonly<Record<string, number>> = Object.freeze({
  Q0: 0, Q1: 1, Q2: 2, Q3: 3, Q4: 4, Q5: 5, Q6: 6,
  Q7: 7, Q8: 8, Q9: 9, Q10: 10, Q11: 11, Q12: 12,
});

export interface V13HostContext {
  /** Authoritative host GameState; when supplied, entry eligibility is verified directly from real V12 authority */
  readonly hostGameState?: GameState;
  /** Legacy advisory flag (NEVER trusted as formal entry authority) */
  readonly v12Completed?: boolean;
  readonly quarantineReadOnly?: boolean;
  readonly equippedV13Ids?: readonly string[];
  readonly designatedPrimaryRingIds?: readonly string[];
}

export interface V13PageAccessState {
  readonly id: V13OfficialPageId;
  readonly label: string;
  readonly shortLabel: string;
  readonly requiredPermission: V13PermissionLevel;
  readonly accessible: boolean;
  readonly actionPermitted: boolean;
  readonly readOnlyPreview: boolean;
  readonly lockReason: string | null;
}

export interface V13UiViewModel {
  readonly entryLabel: '超脱诸世';
  readonly entryVisible: boolean;
  readonly entryUnlocked: boolean;
  readonly entryEligible: boolean;
  readonly entryEligibilityReport: V13EntryEligibilityReport | null;
  readonly requiresExplicitEntryModal: boolean;
  readonly autoEntryForbidden: true;
  readonly quarantineReadOnly: boolean;
  readonly hasPendingCommitUnknown: boolean;
  readonly realmStage: string;
  readonly realmName: string;
  readonly authorityTier: V13PermissionLevel;
  readonly daoExp: string;
  readonly daoFruit: number;
  readonly currencies: Volume13State['currencies'];
  readonly bossFirstClear: readonly string[];
  readonly ch1Content: V13Ch1ContentState;
  readonly ch2Content: V13Ch2ContentState;
  readonly ch3Content: V13Ch3ContentState;
  readonly ch4Content: V13Ch4ContentState;
  readonly ch5Content: V13Ch5ContentState;
  readonly ch6Content: V13Ch6ContentState;
  readonly ch7Content: V13Ch7ContentState;
  readonly ch8Content: V13Ch8ContentState;
  readonly currentWorldState: V13WorldStateMode;
  readonly anchorLevels: Readonly<Record<string, V13AnchorLevel>>;
  readonly proofStates: Readonly<Record<string, V13ProofState>>;
  readonly unlockedAuthorities: readonly string[];
  readonly pages: readonly V13PageAccessState[];
  readonly contentContracts: readonly V13ContentStageContract[];
  readonly hiddenMaps: readonly V13HiddenMapEntry[];
  readonly mapAuthoritySummary: typeof V13_MAP_AUTHORITY_SUMMARY;
  readonly equipmentBridge: {
    readonly hostSlotCount: 19;
    readonly hostSlotIds: readonly V13HostEquipmentSlotId[];
    readonly hostRingSlotIds: readonly V13HostEquipmentSlotId[];
    readonly maxActivePrimaryRings: 2;
    readonly maxActiveLegacyAscensions: 5;
    readonly activeLegacyAscensionCount: number;
    readonly e072ActualPaidDaoOrigin: 0;
    readonly loadoutValid: boolean;
  };
  readonly worldsSummary: {
    readonly totalOfficialWorlds: 6;
    readonly activeWorldId: string | null;
    readonly passiveWorldIds: readonly string[];
    readonly maxPassiveWorlds: 3;
    readonly worldOfflineCapHours: 72;
    readonly ordinaryOfflineCapHours: 24;
    readonly worldStages: Readonly<Record<string, string>>;
    readonly worldEvolutionLevels: Readonly<Record<string, number>>;
    readonly warehousePending: Readonly<Record<string, number>>;
    readonly originReserveActive: boolean;
    readonly worldStartupPaidIds: readonly string[];
    readonly worldIndicators: Readonly<Record<string, { stability: number; prosperity: number; daoIntegrity: number; causalOrder: number; lifeEvolution: number }>>;
  };
  readonly endingsSummary: {
    readonly highestEnding: string | null;
    readonly endingHistory: readonly string[];
    readonly guardianEligible: boolean;
    readonly trueEndingEligible: boolean;
    readonly hiddenEndingEligible: boolean;
    readonly eternalLongevityChecks: readonly { readonly code: string; readonly satisfied: boolean; readonly reason: string }[];
    readonly hubXiii32Tier: string;
    readonly autoEndingSelectionForbidden: true;
  };
  readonly saveSizeReport: V13SaveSizeReport;
}

export function evaluateV13NavigationMatrix(state: Volume13State): readonly V13PageAccessState[] {
  const rank = TIER_RANK[state.authorityTier] ?? 0;
  return V13_OFFICIAL_PAGES.map((p) => {
    if (!state.unlocked) {
      return {
        id: p.id,
        label: p.label,
        shortLabel: p.shortLabel,
        requiredPermission: p.requiredPermission,
        accessible: false,
        actionPermitted: false,
        readOnlyPreview: false,
        lockReason: '需先完成第十二卷全部入卷前置并经正式入卷事务确认踏入【超脱诸世】',
      };
    }
    const reqRank = TIER_RANK[p.requiredPermission] ?? 0;
    const actionPermitted = rank >= reqRank;
    return {
      id: p.id,
      label: p.label,
      shortLabel: p.shortLabel,
      requiredPermission: p.requiredPermission,
      accessible: actionPermitted,
      actionPermitted,
      readOnlyPreviewAllowed: p.readOnlyPreviewAllowed,
      readOnlyPreview: !actionPermitted && p.readOnlyPreviewAllowed,
      lockReason: actionPermitted
        ? null
        : `操作需权限 ${p.requiredPermission}（当前 ${state.authorityTier}，仅开放目标只读预览）`,
    };
  });
}

export function buildV13UiViewModel(
  state: Volume13State,
  hostCtx: V13HostContext
): V13UiViewModel {
  const realmCfg = V13_STAGE_CONFIG_MAP[state.realmStage];
  const eqEval = evaluateV13EquipmentLoadout(
    hostCtx.equippedV13Ids ?? [],
    hostCtx.designatedPrimaryRingIds ?? []
  );
  const activeLegacyCount = (state.ringPolicyAndLegacyAscension?.activeLegacyAscensionIds ?? []).length;
  const gElig = evaluateEndingEligibility(state, 'eternal_guardian', { playerConfirmedSelection: true });
  const tElig = evaluateEndingEligibility(state, 'transcend_all_worlds', { playerConfirmedSelection: true });
  const hElig = evaluateEndingEligibility(state, 'eternal_longevity', { playerConfirmedSelection: true });
  const hubPerm = evaluateHubXiii32Permissions(state);

  const entryEligibilityReport = hostCtx.hostGameState
    ? evaluateV13EntryEligibility(hostCtx.hostGameState)
    : null;
  const entryEligible = entryEligibilityReport ? entryEligibilityReport.eligible : false;

  return {
    entryLabel: '超脱诸世',
    entryVisible: hostCtx.hostGameState
      ? Boolean(entryEligible || state.unlocked)
      : Boolean(entryEligible || state.unlocked || hostCtx.v12Completed),
    entryUnlocked: state.unlocked,
    entryEligible,
    entryEligibilityReport,
    requiresExplicitEntryModal: entryEligible && !state.unlocked,
    autoEntryForbidden: true,
    quarantineReadOnly: Boolean(hostCtx.quarantineReadOnly),
    hasPendingCommitUnknown: Boolean(state.pendingCommitGuard),
    realmStage: state.realmStage,
    realmName: realmCfg?.name ?? state.realmStage,
    authorityTier: state.authorityTier,
    daoExp: state.daoExp,
    daoFruit: state.daoFruit,
    currencies: { ...state.currencies },
    bossFirstClear: [...(state.permanentClaims?.bossFirstClear ?? [])],
    ch1Content: getCh1ContentState(state),
    ch2Content: getCh2ContentState(state),
    ch3Content: getCh3ContentState(state),
    ch4Content: ensureCh4ContentState(state),
    ch5Content: ensureCh5ContentState(state),
    ch6Content: ensureCh6ContentState(state),
    ch7Content: ensureCh7ContentState(state),
    ch8Content: ensureCh8ContentState(state),
    currentWorldState: state.worldExploration.currentWorldState,
    anchorLevels: { ...(state.worldExploration.anchorLevels ?? {}) },
    proofStates: { ...(state.authoritiesAndProofs.proofStates ?? {}) },
    unlockedAuthorities: [...(state.authoritiesAndProofs.unlockedAuthorities ?? [])],
    pages: evaluateV13NavigationMatrix(state),
    contentContracts: V13_CONTENT_INTEGRATION_CONTRACTS,
    hiddenMaps: V13_HIDDEN_MAP_ENTRIES,
    mapAuthoritySummary: V13_MAP_AUTHORITY_SUMMARY,
    equipmentBridge: {
      hostSlotCount: 19,
      hostSlotIds: V13_HOST_EQUIPMENT_SLOT_IDS,
      hostRingSlotIds: V13_HOST_RING_SLOT_IDS,
      maxActivePrimaryRings: 2,
      maxActiveLegacyAscensions: 5,
      activeLegacyAscensionCount: activeLegacyCount,
      e072ActualPaidDaoOrigin: 0,
      loadoutValid: eqEval.ok,
    },
    worldsSummary: {
      totalOfficialWorlds: V13_SIX_RECONSTRUCTED_WORLDS.length as 6,
      activeWorldId: state.reconstructedWorlds.activeWorldId ?? null,
      passiveWorldIds: [...(state.reconstructedWorlds.passiveWorldIds ?? [])],
      maxPassiveWorlds: 3,
      worldOfflineCapHours: 72,
      ordinaryOfflineCapHours: 24,
      worldStages: Object.fromEntries(
        V13_SIX_RECONSTRUCTED_WORLDS.map((w) => [w.worldId, state.reconstructedWorlds.worlds[w.worldId]?.completionStage ?? 'WS0'])
      ),
      worldEvolutionLevels: Object.fromEntries(
        V13_SIX_RECONSTRUCTED_WORLDS.map((w) => [w.worldId, state.reconstructedWorlds.worlds[w.worldId]?.worldEvolutionLevel ?? 0])
      ),
      warehousePending: { ...(state.reconstructedWorlds.worldSettlementState?.pendingRewards ?? {}) },
      originReserveActive: isOriginReconstructionReserveActive(state),
      worldStartupPaidIds: [...(state.reconstructedWorlds.worldStartupPaidIds ?? [])],
      worldIndicators: Object.fromEntries(
        V13_SIX_RECONSTRUCTED_WORLDS.map((w) => [
          w.worldId,
          state.reconstructedWorlds.worldIndicators?.[w.worldId] ?? {
            stability: 0,
            prosperity: 0,
            daoIntegrity: 0,
            causalOrder: 0,
            lifeEvolution: 0,
          },
        ])
      ),
    },
    endingsSummary: {
      highestEnding: state.endingsAndAchievements.highestEnding,
      endingHistory: [...(state.endingsAndAchievements.endingHistory ?? [])],
      guardianEligible: gElig.eligible,
      trueEndingEligible: tElig.eligible,
      hiddenEndingEligible: hElig.eligible,
      eternalLongevityChecks: hElig.checks.map((c) => ({ code: c.code, satisfied: c.satisfied, reason: c.reason })),
      hubXiii32Tier: hubPerm.tier,
      autoEndingSelectionForbidden: true,
    },
    saveSizeReport: measureV13SaveSize(state),
  };
}

export type V13HostIntent =
  | { readonly type: 'CONFIRM_MANUAL_ENTRY'; readonly v12Completed: boolean; readonly playerConfirmedEntry: boolean; readonly backupVerified: boolean }
  | { readonly type: 'SET_ACTIVE_WORLD'; readonly worldId: V13WorldId | null }
  | { readonly type: 'SET_PASSIVE_WORLDS'; readonly worldIds: readonly string[]; readonly nowMs: number; readonly txId: string }
  | { readonly type: 'CLAIM_WORLD_WAREHOUSE'; readonly nowMs: number; readonly txId: string }
  | { readonly type: 'SELECT_ENDING'; readonly endingId: V13CanonicalEndingId; readonly playerConfirmedSelection: boolean; readonly txId: string };

export interface V13HostIntentResult {
  readonly ok: boolean;
  readonly state: Volume13State;
  readonly feedback: V13UserFeedback;
}

/**
 * Legacy narrow intent dispatcher retained for backwards compatibility with non-entry intents.
 * D28 HARDENING: CONFIRM_MANUAL_ENTRY is strictly CLOSED here — it NEVER mutates unlocked/authorityTier
 * and NEVER trusts caller booleans v12Completed / backupVerified. Formal entry MUST go through
 * executeHostFormalVolume13Entry(hostGameState, ...) in v13HostActionDispatcher.ts.
 */
export function dispatchV13HostIntent(
  state: Volume13State,
  intent: V13HostIntent,
  opts: { readonly quarantineReadOnly?: boolean } = {}
): V13HostIntentResult {
  if (opts.quarantineReadOnly) {
    return {
      ok: false,
      state,
      feedback: buildV13UserFeedback('ERR_QUARANTINE_READ_ONLY'),
    };
  }
  if (state.pendingCommitGuard) {
    return {
      ok: false,
      state,
      feedback: buildV13UserFeedback('ERR_COMMIT_UNKNOWN', `请先解除挂起事务 ${state.pendingCommitGuard.txId}`),
    };
  }

  switch (intent.type) {
    case 'CONFIRM_MANUAL_ENTRY': {
      // D28: Direct boolean-trusted entry mutation is permanently forbidden.
      if (!intent.playerConfirmedEntry) {
        return {
          ok: false,
          state,
          feedback: buildV13UserFeedback('ERR_ENTRY_REQUIRES_EXPLICIT_CONFIRMATION'),
        };
      }
      return {
        ok: false,
        state,
        feedback: buildV13UserFeedback(
          'ERR_V13_DIRECT_ENTRY_MUTATION_FORBIDDEN',
          '调用方布尔值 v12Completed/backupVerified 不可作为入卷权威，必须调用 executeHostFormalVolume13Entry(hostGameState, ...)'
        ),
      };
    }

    case 'SET_ACTIVE_WORLD': {
      const res = setActiveReconstructionWorld(state, intent.worldId);
      return {
        ok: res.ok,
        state: res.state,
        feedback: res.ok
          ? buildV13UserFeedback('OK', `当前主重构世界已切换为 ${intent.worldId ?? '无'}`)
          : buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
      };
    }

    case 'SET_PASSIVE_WORLDS': {
      const res = setPassiveYieldWorldSlots(state, intent.worldIds, {
        nowMs: intent.nowMs,
        txId: intent.txId,
      });
      return {
        ok: res.ok,
        state: res.state,
        feedback: res.ok
          ? buildV13UserFeedback('OK', `挂机产出世界已更新（${res.passiveWorldIds.length}/3）`)
          : buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
      };
    }

    case 'CLAIM_WORLD_WAREHOUSE': {
      const res = settlePassiveReconstructedWorlds(state, intent.nowMs, {
        txId: intent.txId,
        claimToInventory: true,
      });
      return {
        ok: res.ok,
        state: res.state,
        feedback: res.ok
          ? buildV13UserFeedback('OK', '已领取全部独立重构世界仓库产出。')
          : buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
      };
    }

    case 'SELECT_ENDING': {
      if (!intent.playerConfirmedSelection) {
        return {
          ok: false,
          state,
          feedback: buildV13UserFeedback('ERR_ENDING_REQUIRES_CONFIRMATION'),
        };
      }
      const res = selectAndCommitEndingAtomic(state, intent.endingId, {
        txId: intent.txId,
        playerConfirmedSelection: true,
      });
      return {
        ok: res.ok,
        state: res.state,
        feedback: res.ok
          ? buildV13UserFeedback('OK', `已手动确认并提交结局：${intent.endingId}`)
          : buildV13UserFeedback(res.errorCode ?? 'ERR_V13_UNKNOWN'),
      };
    }
  }
}
