/**
 * Stage XIII-IMPL-5 (WP-02..WP-15): Single Authoritative UI-to-Kernel Bridge
 * - Evaluates the single top-level entry【超脱诸世】& 7 official pages
 * - Enforces permission gates (Q01..Q12), explicit entry confirmation, explicit ending confirmation
 * - Prevents UI components from mutating Volume13State directly
 */

import {
  Volume13State,
  V13PermissionLevel,
  V13_HOST_EQUIPMENT_SLOT_IDS,
  V13HostEquipmentSlotId,
} from '../types';
import { V13_STAGE_CONFIG_MAP } from '../domain/realmConfig';
import { evaluateV13EquipmentLoadout, V13_HOST_RING_SLOT_IDS } from '../combat/equipmentService';
import {
  evaluateEndingEligibility,
  selectAndCommitEndingAtomic,
  evaluateHubXiii32Permissions,
} from '../domain/endings/endingService';
import { V13CanonicalEndingId } from '../domain/endings/endingRegistry';
import { V13_SIX_RECONSTRUCTED_WORLDS, V13WorldId } from '../domain/worldReconstruction/worldRegistry';
import { setActiveReconstructionWorld, setPassiveYieldWorldSlots } from '../domain/worldReconstruction/worldService';
import { settlePassiveReconstructedWorlds } from '../domain/worldReconstruction/worldSettlementService';
import {
  V13_CONTENT_INTEGRATION_CONTRACTS,
  V13ContentStageContract,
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
  readonly description: string;
}

export const V13_OFFICIAL_PAGES: readonly V13OfficialPageSpec[] = Object.freeze([
  { id: 'overview', label: '超脱总览', shortLabel: '总览', requiredPermission: 'Q1', description: '境界T01～T12、超脱道验、道果、权限与存档状态总览' },
  { id: 'worlds_atlas', label: '诸世图鉴', shortLabel: '诸世', requiredPermission: 'Q1', description: '40张官方地图与CONTENT-01～08开放状态门禁' },
  { id: 'causal_tree', label: '因果树', shortLabel: '因果', requiredPermission: 'Q3', description: '因果分支、世界态与可回溯节点管理' },
  { id: 'dao_hall', label: '大道殿', shortLabel: '大道', requiredPermission: 'Q2', description: '九大道演化、融合研究与六大构筑预设' },
  { id: 'authority_hall', label: '权能殿', shortLabel: '权能', requiredPermission: 'Q4', description: '超脱权能、三大超脱道域与六种自动权能策略' },
  { id: 'true_self_hall', label: '真我殿', shortLabel: '真我', requiredPermission: 'Q6', description: '真我试炼、十三长生碑与历史装备升华（上限5件生效）' },
  { id: 'world_hub', label: '诸世中枢', shortLabel: '中枢', requiredPermission: 'Q7', description: '六大独立重构世界（72h独立离线）与三大结局手动抉择' },
]);

const TIER_RANK: Readonly<Record<string, number>> = Object.freeze({
  Q0: 0, Q1: 1, Q2: 2, Q3: 3, Q4: 4, Q5: 5, Q6: 6,
  Q7: 7, Q8: 8, Q9: 9, Q10: 10, Q11: 11, Q12: 12,
});

export interface V13HostContext {
  readonly v12Completed: boolean;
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
  readonly lockReason: string | null;
}

export interface V13UiViewModel {
  readonly entryLabel: '超脱诸世';
  readonly entryVisible: boolean;
  readonly entryUnlocked: boolean;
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
  readonly pages: readonly V13PageAccessState[];
  readonly contentContracts: readonly V13ContentStageContract[];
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
  };
  readonly endingsSummary: {
    readonly highestEnding: string | null;
    readonly endingHistory: readonly string[];
    readonly guardianEligible: boolean;
    readonly trueEndingEligible: boolean;
    readonly hiddenEndingEligible: boolean;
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
        lockReason: '需先完成第十二卷并手动确认踏入【超脱诸世】',
      };
    }
    const reqRank = TIER_RANK[p.requiredPermission] ?? 0;
    const ok = rank >= reqRank;
    return {
      id: p.id,
      label: p.label,
      shortLabel: p.shortLabel,
      requiredPermission: p.requiredPermission,
      accessible: ok,
      lockReason: ok ? null : `需权限 ${p.requiredPermission}（当前 ${state.authorityTier}）`,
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

  return {
    entryLabel: '超脱诸世',
    entryVisible: hostCtx.v12Completed || state.unlocked,
    entryUnlocked: state.unlocked,
    requiresExplicitEntryModal: hostCtx.v12Completed && !state.unlocked,
    autoEntryForbidden: true,
    quarantineReadOnly: Boolean(hostCtx.quarantineReadOnly),
    hasPendingCommitUnknown: Boolean(state.pendingCommitGuard),
    realmStage: state.realmStage,
    realmName: realmCfg?.name ?? state.realmStage,
    authorityTier: state.authorityTier,
    daoExp: state.daoExp,
    daoFruit: state.daoFruit,
    currencies: { ...state.currencies },
    pages: evaluateV13NavigationMatrix(state),
    contentContracts: V13_CONTENT_INTEGRATION_CONTRACTS,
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
    },
    endingsSummary: {
      highestEnding: state.endingsAndAchievements.highestEnding,
      endingHistory: [...(state.endingsAndAchievements.endingHistory ?? [])],
      guardianEligible: gElig.eligible,
      trueEndingEligible: tElig.eligible,
      hiddenEndingEligible: hElig.eligible,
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
      if (!intent.v12Completed) {
        return { ok: false, state, feedback: buildV13UserFeedback('ERR_V13_NOT_UNLOCKED', '第十二卷尚未完成') };
      }
      if (!intent.playerConfirmedEntry || !intent.backupVerified) {
        return {
          ok: false,
          state,
          feedback: buildV13UserFeedback('ERR_ENTRY_REQUIRES_EXPLICIT_CONFIRMATION'),
        };
      }
      if (state.unlocked) {
        return { ok: true, state, feedback: buildV13UserFeedback('OK', '已处于第十三卷状态') };
      }
      const unlockedState: Volume13State = {
        ...state,
        unlocked: true,
        authorityTier: state.authorityTier === 'Q0' ? 'Q1' : state.authorityTier,
        stateRevision: state.stateRevision + 1,
      };
      return {
        ok: true,
        state: unlockedState,
        feedback: buildV13UserFeedback('OK', '已通过手动确认正式踏入【超脱诸世】！'),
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
