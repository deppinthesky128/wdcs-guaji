/**
 * Stage XIII-IMPL-5 (WP-23): CONTENT-01..08 Content Integration Contract
 * Declares readiness boundaries for future content stages while strictly enforcing PENDING_CONTENT
 * zero-reward gating during IMPL-5.
 */

export type V13ContentStageId =
  | 'CONTENT-01'
  | 'CONTENT-02'
  | 'CONTENT-03'
  | 'CONTENT-04'
  | 'CONTENT-05'
  | 'CONTENT-06'
  | 'CONTENT-07'
  | 'CONTENT-08';

export type V13ContentOpenStatus = 'PENDING_CONTENT' | 'OPEN';

export interface V13ContentStageContract {
  readonly stageId: V13ContentStageId;
  readonly title: string;
  readonly mapIds: readonly string[];
  readonly targetSystems: readonly string[];
  readonly status: V13ContentOpenStatus;
  readonly hostWiringReady: boolean;
  readonly uiSlotReady: boolean;
  readonly contentDelivered: false;
  readonly rewardMintingAllowed: false;
}

export const V13_CONTENT_INTEGRATION_CONTRACTS: readonly V13ContentStageContract[] = Object.freeze([
  {
    stageId: 'CONTENT-01',
    title: '入卷序章与初涉诸世（XIII-01～XIII-05）',
    mapIds: ['XIII-01', 'XIII-02', 'XIII-03', 'XIII-04', 'XIII-05'],
    targetSystems: ['entry_ritual', 'worlds_atlas', 'dao_exp_curve'],
    status: 'PENDING_CONTENT',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: false,
    rewardMintingAllowed: false,
  },
  {
    stageId: 'CONTENT-02',
    title: '因果初现与小千世界线（XIII-06～XIII-10）',
    mapIds: ['XIII-06', 'XIII-07', 'XIII-08', 'XIII-09', 'XIII-10'],
    targetSystems: ['causal_tree', 'world_state_branch'],
    status: 'PENDING_CONTENT',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: false,
    rewardMintingAllowed: false,
  },
  {
    stageId: 'CONTENT-03',
    title: '九大道果与演化神殿（XIII-11～XIII-15）',
    mapIds: ['XIII-11', 'XIII-12', 'XIII-13', 'XIII-14', 'XIII-15'],
    targetSystems: ['dao_hall', 'fusion_research', 'build_presets'],
    status: 'PENDING_CONTENT',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: false,
    rewardMintingAllowed: false,
  },
  {
    stageId: 'CONTENT-04',
    title: '超脱权能与法则试炼（XIII-16～XIII-20）',
    mapIds: ['XIII-16', 'XIII-17', 'XIII-18', 'XIII-19', 'XIII-20'],
    targetSystems: ['authority_hall', 'authority_combat', 'auto_authority'],
    status: 'PENDING_CONTENT',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: false,
    rewardMintingAllowed: false,
  },
  {
    stageId: 'CONTENT-05',
    title: '三世铜棺与终极证道（XIII-21～XIII-24 / FB01）',
    mapIds: ['XIII-21', 'XIII-22', 'XIII-23', 'XIII-24'],
    targetSystems: ['fb01_hud', 'q12_atomic_commit', 'e072_zero_cost'],
    status: 'PENDING_CONTENT',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: false,
    rewardMintingAllowed: false,
  },
  {
    stageId: 'CONTENT-06',
    title: '真我试炼与长生石碑（XIII-25～XIII-28）',
    mapIds: ['XIII-25', 'XIII-26', 'XIII-27', 'XIII-28'],
    targetSystems: ['true_self_hall', 'legacy_steles', 'legacy_ascension'],
    status: 'PENDING_CONTENT',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: false,
    rewardMintingAllowed: false,
  },
  {
    stageId: 'CONTENT-07',
    title: '六界重构与独立离线（XIII-29～XIII-31 / RW01..RW06）',
    mapIds: ['XIII-29', 'XIII-30', 'XIII-31'],
    targetSystems: ['world_hub', 'world_offline_72h', 'transcend_domains'],
    status: 'PENDING_CONTENT',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: false,
    rewardMintingAllowed: false,
  },
  {
    stageId: 'CONTENT-08',
    title: '诸世中枢与三大终局（XIII-32～XIII-40）',
    mapIds: ['XIII-32', 'XIII-33', 'XIII-34', 'XIII-35', 'XIII-36', 'XIII-37', 'XIII-38', 'XIII-39', 'XIII-40'],
    targetSystems: ['endings_panel', 'hub_xiii_32', 'full_playthrough_closure'],
    status: 'PENDING_CONTENT',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: false,
    rewardMintingAllowed: false,
  },
]);

export interface V13ContentGateCheckResult {
  readonly allowed: boolean;
  readonly status: V13ContentOpenStatus;
  readonly stageId: V13ContentStageId | null;
  readonly rewardMintingAllowed: boolean;
  readonly errorCode?: 'ERR_CONTENT_PENDING';
  readonly reason: string;
}

export function checkV13ContentStageGate(stageId: V13ContentStageId): V13ContentGateCheckResult {
  const contract = V13_CONTENT_INTEGRATION_CONTRACTS.find((c) => c.stageId === stageId);
  if (!contract || contract.status === 'PENDING_CONTENT') {
    return {
      allowed: false,
      status: 'PENDING_CONTENT',
      stageId,
      rewardMintingAllowed: false,
      errorCode: 'ERR_CONTENT_PENDING',
      reason: `${stageId} 处于 PENDING_CONTENT 状态，IMPL-5 禁止提前开放章节内容或发放章节奖励。`,
    };
  }
  return {
    allowed: true,
    status: 'OPEN',
    stageId,
    rewardMintingAllowed: true,
    reason: 'OPEN',
  };
}

export function checkV13MapContentGate(mapId: string): V13ContentGateCheckResult {
  const contract = V13_CONTENT_INTEGRATION_CONTRACTS.find((c) => c.mapIds.includes(mapId));
  if (!contract) {
    return {
      allowed: false,
      status: 'PENDING_CONTENT',
      stageId: null,
      rewardMintingAllowed: false,
      errorCode: 'ERR_CONTENT_PENDING',
      reason: `未知或未登记地图 ${mapId}，禁止产出奖励。`,
    };
  }
  return checkV13ContentStageGate(contract.stageId);
}
