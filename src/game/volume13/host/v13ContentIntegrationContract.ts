/**
 * Stage XIII-IMPL-5-R1 (WP-01 D27 & WP-07): Authoritative Chapter & Map Integration Contract
 * Strictly reconciled with FROZEN-01 / FROZEN-01-R1 and compiled V13Registry:
 * - 8 Chapters (CONTENT-01..CONTENT-08) × 4 Official Maps = 32 Official Maps (XIII-01..XIII-32)
 * - 8 Independent Hidden Maps (XIII-H01..XIII-H08) -> 32 + 8 = 40 Maps total
 * - 6 Independent Reconstructed Worlds (RW01..RW06) strictly excluded from the 40 maps
 * - XIII-33..XIII-40 strictly FORBIDDEN
 * - FB01 anchored at XIII-31 (CONTENT-08); RB24 anchored at XIII-32 (CONTENT-08 optional trial)
 * - All formal chapters strictly remain PENDING_CONTENT with rewardMintingAllowed: false
 */

import type { V13PermissionLevel, V13RealmStage } from '../types';
import {
  getCanonicalV13MapName,
  V13_OFFICIAL_MAP_CONTRACTS,
  V13_HIDDEN_MAP_CONTRACTS,
  V13_RECONSTRUCTED_WORLD_REGISTRY,
} from '../domain/exploration/mapRegistry';
import { V13_SIX_RECONSTRUCTED_WORLDS } from '../domain/worldReconstruction/worldRegistry';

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

export interface V13ChapterMapEntry {
  readonly mapId: string;
  readonly name: string;
  readonly unlockStage: V13RealmStage;
  readonly specialRole?: 'FB01_ULTIMATE_TRIAL' | 'XIII32_HUB_AND_RB24_OPTIONAL';
}

export interface V13HiddenMapEntry {
  readonly mapId: string;
  readonly name: string;
  readonly chapter: number;
  readonly stageId: V13ContentStageId;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly requiredForNormalMainline: false;
  readonly openStatus: 'PENDING_CONTENT';
}

export interface V13ContentStageContract {
  readonly chapterNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  readonly stageId: V13ContentStageId;
  readonly title: string;
  readonly officialMaps: readonly V13ChapterMapEntry[];
  readonly mapIds: readonly string[];
  readonly associatedHiddenMapIds: readonly string[];
  readonly explorationNodeBudget: number;
  readonly mainQuestBudget: number;
  readonly sideQuestBudget: number;
  readonly hiddenEventBudget: number;
  readonly repeatableEventBudget: number;
  readonly regularMonsterBudget: number;
  readonly bossIds: readonly string[];
  readonly fb01LocatedHere: boolean;
  readonly rb24OptionalTrialHere: boolean;
  readonly permissionEvents: readonly string[];
  readonly proofEvents: readonly string[];
  readonly daoFruitSources: readonly string[];
  readonly resourceSources: readonly string[];
  readonly realmPrerequisite: V13RealmStage;
  readonly permissionPrerequisite: V13PermissionLevel;
  readonly nextChapterUnlockCondition: string;
  readonly formalDataSources: readonly string[];
  readonly targetSystems: readonly string[];
  readonly status: V13ContentOpenStatus;
  readonly hostWiringReady: boolean;
  readonly uiSlotReady: boolean;
  readonly contentDelivered: boolean;
  readonly rewardMintingAllowed: boolean;
}

export const V13_FORBIDDEN_MAP_ID_PATTERN = /^XIII-(3[3-9]|40)$/;
export const V13_OFFICIAL_EXPLORE_NODE_BUDGET_TOTAL = 464 as const;
export const V13_HIDDEN_MAP_EXPLORE_NODE_BUDGET_TOTAL = 96 as const;
export const V13_TOTAL_EXPLORE_NODE_BUDGET = 560 as const;
export const V13_OFFICIAL_HIDDEN_EVENT_BUDGET_TOTAL = 42 as const;
export const V13_HIDDEN_MAP_HIDDEN_EVENT_BUDGET_TOTAL = 6 as const;
export const V13_TOTAL_HIDDEN_EVENT_BUDGET = 48 as const;
export const V13_OFFICIAL_CHAPTER_BOSS_COUNT = 7 as const;
export const V13_TOTAL_BOSS_COUNT = 61 as const;

const CHAPTER_TO_STAGE_ID: Readonly<Record<number, V13ContentStageId>> = Object.freeze({
  1: 'CONTENT-01',
  2: 'CONTENT-02',
  3: 'CONTENT-03',
  4: 'CONTENT-04',
  5: 'CONTENT-05',
  6: 'CONTENT-06',
  7: 'CONTENT-07',
  8: 'CONTENT-08',
});

export const V13_HIDDEN_MAP_ENTRIES: readonly V13HiddenMapEntry[] = Object.freeze(
  V13_HIDDEN_MAP_CONTRACTS.map((m) =>
    Object.freeze({
      mapId: m.mapId,
      name: m.name,
      chapter: m.chapter,
      stageId: CHAPTER_TO_STAGE_ID[m.chapter] ?? 'CONTENT-02',
      requiredStage: m.requiredStage,
      requiredPermission: m.requiredPermission,
      requiredForNormalMainline: false as const,
      openStatus: 'PENDING_CONTENT' as const,
    })
  )
);

export const V13_CONTENT_INTEGRATION_CONTRACTS: readonly V13ContentStageContract[] = Object.freeze([
  {
    chapterNumber: 1,
    stageId: 'CONTENT-01',
    title: '第一篇·高原余烬',
    officialMaps: Object.freeze<readonly V13ChapterMapEntry[]>([
      { mapId: 'XIII-01', name: getCanonicalV13MapName('XIII-01'), unlockStage: 'T00' },
      { mapId: 'XIII-02', name: getCanonicalV13MapName('XIII-02'), unlockStage: 'T00' },
      { mapId: 'XIII-03', name: getCanonicalV13MapName('XIII-03'), unlockStage: 'T00' },
      { mapId: 'XIII-04', name: getCanonicalV13MapName('XIII-04'), unlockStage: 'T00' },
    ]),
    mapIds: Object.freeze(['XIII-01', 'XIII-02', 'XIII-03', 'XIII-04']),
    associatedHiddenMapIds: Object.freeze([]),
    explorationNodeBudget: 48,
    mainQuestBudget: 8,
    sideQuestBudget: 9,
    hiddenEventBudget: 4,
    repeatableEventBudget: 5,
    regularMonsterBudget: 15,
    bossIds: Object.freeze(['RB01', 'RB02', 'RB03', 'CB01']),
    fb01LocatedHere: false,
    rb24OptionalTrialHere: false,
    permissionEvents: Object.freeze(['V13_FORMAL_ENTRY(Q0)', 'EVT_V13_Q1_CH1_CORE_RESEARCH(Q1)']),
    proofEvents: Object.freeze([]),
    daoFruitSources: Object.freeze(['DF_S01(+26)']),
    resourceSources: Object.freeze(['dao_origin', 'primal_source']),
    realmPrerequisite: 'T00',
    permissionPrerequisite: 'Q0',
    nextChapterUnlockCondition: '完成第一篇核心研究(Q1)、突破T01并击败章节首领CB01原初残念',
    formalDataSources: Object.freeze(['FROZEN-01/content-registry.json', 'FROZEN-01/permission-matrix.json', 'FROZEN-01/boss-registry.json']),
    targetSystems: Object.freeze(['entry_ritual', 'overview_q0', 'worlds_atlas_q0', 'ch1_core_research_q1', 'dao_exp_curve']),
    status: 'OPEN',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: true,
    rewardMintingAllowed: true,
  },
  {
    chapterNumber: 2,
    stageId: 'CONTENT-02',
    title: '第二篇·万古岁月',
    officialMaps: Object.freeze<readonly V13ChapterMapEntry[]>([
      { mapId: 'XIII-05', name: getCanonicalV13MapName('XIII-05'), unlockStage: 'T01' },
      { mapId: 'XIII-06', name: getCanonicalV13MapName('XIII-06'), unlockStage: 'T01' },
      { mapId: 'XIII-07', name: getCanonicalV13MapName('XIII-07'), unlockStage: 'T01' },
      { mapId: 'XIII-08', name: getCanonicalV13MapName('XIII-08'), unlockStage: 'T01' },
    ]),
    mapIds: Object.freeze(['XIII-05', 'XIII-06', 'XIII-07', 'XIII-08']),
    associatedHiddenMapIds: Object.freeze(['XIII-H01']),
    explorationNodeBudget: 56,
    mainQuestBudget: 8,
    sideQuestBudget: 10,
    hiddenEventBudget: 5,
    repeatableEventBudget: 5,
    regularMonsterBudget: 15,
    bossIds: Object.freeze(['RB04', 'RB05', 'RB06', 'CB02']),
    fb01LocatedHere: false,
    rb24OptionalTrialHere: false,
    permissionEvents: Object.freeze(['EVT_V13_Q2_XIII05_TIME_ANCHOR(Q2)', 'EVT_V13_Q3_XIII08_TIME_TRIAL(Q3)']),
    proofEvents: Object.freeze(['EVT_PROOF_P03_S1', 'EVT_PROOF_P03_S2']),
    daoFruitSources: Object.freeze(['DF_S02(+26)']),
    resourceSources: Object.freeze(['dao_origin', 'time_crystal']),
    realmPrerequisite: 'T01',
    permissionPrerequisite: 'Q1',
    nextChapterUnlockCondition: '完成XIII-05岁月锚点(Q2)、XIII-08岁月试炼(Q3)并突破T02',
    formalDataSources: Object.freeze(['FROZEN-01/content-registry.json', 'FROZEN-01/world-exploration.json', 'FROZEN-01/proof-registry.json']),
    targetSystems: Object.freeze(['world_state_branch', 'anchor_growth', 'dao_hall']),
    status: 'OPEN',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: true,
    rewardMintingAllowed: true,
  },
  {
    chapterNumber: 3,
    stageId: 'CONTENT-03',
    title: '第三篇·诸世因果',
    officialMaps: Object.freeze<readonly V13ChapterMapEntry[]>([
      { mapId: 'XIII-09', name: getCanonicalV13MapName('XIII-09'), unlockStage: 'T02' },
      { mapId: 'XIII-10', name: getCanonicalV13MapName('XIII-10'), unlockStage: 'T02' },
      { mapId: 'XIII-11', name: getCanonicalV13MapName('XIII-11'), unlockStage: 'T02' },
      { mapId: 'XIII-12', name: getCanonicalV13MapName('XIII-12'), unlockStage: 'T02' },
    ]),
    mapIds: Object.freeze(['XIII-09', 'XIII-10', 'XIII-11', 'XIII-12']),
    associatedHiddenMapIds: Object.freeze(['XIII-H02']),
    explorationNodeBudget: 64,
    mainQuestBudget: 8,
    sideQuestBudget: 12,
    hiddenEventBudget: 6,
    repeatableEventBudget: 5,
    regularMonsterBudget: 15,
    bossIds: Object.freeze(['RB07', 'RB08', 'RB09', 'CB03']),
    fb01LocatedHere: false,
    rb24OptionalTrialHere: false,
    permissionEvents: Object.freeze(['EVT_V13_Q4_XIII09_CAUSAL_TREE(Q4)', 'EVT_V13_Q5_XIII12_CAUSAL_CONVERGE(Q5)']),
    proofEvents: Object.freeze(['EVT_PROOF_P02_S1', 'EVT_PROOF_P02_S2']),
    daoFruitSources: Object.freeze(['DF_S03(+26)', 'DF_S04(+20)']),
    resourceSources: Object.freeze(['dao_origin', 'karma_shard', 'time_crystal']),
    realmPrerequisite: 'T02',
    permissionPrerequisite: 'Q3',
    nextChapterUnlockCondition: '完成XIII-09因果树(Q4)、XIII-12因果收束(Q5)并突破T04',
    formalDataSources: Object.freeze(['FROZEN-01/content-registry.json', 'FROZEN-01/causal-tree.json', 'FROZEN-01/proof-registry.json']),
    targetSystems: Object.freeze(['causal_tree', 'authority_hall', 'auto_authority']),
    status: 'OPEN',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: true,
    rewardMintingAllowed: true,
  },
  {
    chapterNumber: 4,
    stageId: 'CONTENT-04',
    title: '第四篇·大道尽头',
    officialMaps: Object.freeze<readonly V13ChapterMapEntry[]>([
      { mapId: 'XIII-13', name: getCanonicalV13MapName('XIII-13'), unlockStage: 'T04' },
      { mapId: 'XIII-14', name: getCanonicalV13MapName('XIII-14'), unlockStage: 'T04' },
      { mapId: 'XIII-15', name: getCanonicalV13MapName('XIII-15'), unlockStage: 'T04' },
      { mapId: 'XIII-16', name: getCanonicalV13MapName('XIII-16'), unlockStage: 'T04' },
    ]),
    mapIds: Object.freeze(['XIII-13', 'XIII-14', 'XIII-15', 'XIII-16']),
    associatedHiddenMapIds: Object.freeze(['XIII-H03']),
    explorationNodeBudget: 64,
    mainQuestBudget: 8,
    sideQuestBudget: 11,
    hiddenEventBudget: 5,
    repeatableEventBudget: 5,
    regularMonsterBudget: 15,
    bossIds: Object.freeze(['RB10', 'RB11', 'RB12', 'CB04']),
    fb01LocatedHere: false,
    rb24OptionalTrialHere: false,
    permissionEvents: Object.freeze(['EVT_V13_Q6_XIII13_DAO_CONSTRUCT(Q6)', 'EVT_V13_Q7_XIII16_DAO_TRIAL(Q7)']),
    proofEvents: Object.freeze(['EVT_PROOF_P01_S1', 'EVT_PROOF_P01_S2']),
    daoFruitSources: Object.freeze(['DF_S05(+28)']),
    resourceSources: Object.freeze(['dao_origin', 'void_essence', 'primal_source']),
    realmPrerequisite: 'T04',
    permissionPrerequisite: 'Q5',
    nextChapterUnlockCondition: '完成XIII-13大道构筑(Q6)、XIII-16大道试炼(Q7)并准备T05突破前置（T05正式突破于第五篇开放）',
    formalDataSources: Object.freeze(['FROZEN-01/content-registry.json', 'FROZEN-01/dao-registry.json', 'FROZEN-01/fusion-registry.json']),
    targetSystems: Object.freeze(['dao_hall', 'fusion_research', 'build_presets', 'true_self_hall']),
    status: 'OPEN',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: true,
    rewardMintingAllowed: true,
  },
  {
    chapterNumber: 5,
    stageId: 'CONTENT-05',
    title: '第五篇·诸世之外',
    officialMaps: Object.freeze<readonly V13ChapterMapEntry[]>([
      { mapId: 'XIII-17', name: getCanonicalV13MapName('XIII-17'), unlockStage: 'T04' },
      { mapId: 'XIII-18', name: getCanonicalV13MapName('XIII-18'), unlockStage: 'T05' },
      { mapId: 'XIII-19', name: getCanonicalV13MapName('XIII-19'), unlockStage: 'T05' },
      { mapId: 'XIII-20', name: getCanonicalV13MapName('XIII-20'), unlockStage: 'T05' },
    ]),
    mapIds: Object.freeze(['XIII-17', 'XIII-18', 'XIII-19', 'XIII-20']),
    associatedHiddenMapIds: Object.freeze(['XIII-H05']),
    explorationNodeBudget: 56,
    mainQuestBudget: 8,
    sideQuestBudget: 10,
    hiddenEventBudget: 5,
    repeatableEventBudget: 5,
    regularMonsterBudget: 15,
    bossIds: Object.freeze(['RB13', 'RB14', 'RB15', 'CB05']),
    fb01LocatedHere: false,
    rb24OptionalTrialHere: false,
    permissionEvents: Object.freeze(['EVT_V13_Q8_XIII17_REALM_BORDER_TRIAL(Q8)']),
    proofEvents: Object.freeze(['EVT_PROOF_P04_S1', 'EVT_PROOF_P04_S2']),
    daoFruitSources: Object.freeze(['DF_S06(+28)']),
    resourceSources: Object.freeze(['dao_origin', 'void_essence', 'karma_shard', 'primal_source']),
    realmPrerequisite: 'T04',
    permissionPrerequisite: 'Q7',
    nextChapterUnlockCondition: '完成XIII-17前置并突破T05、开启存在锚点ANCHOR-03与Q8、击败CB05、获得P04与DF_S06(+28)并突破T06（T07于第六篇开放）',
    formalDataSources: Object.freeze(['FROZEN-01/content-registry.json', 'FROZEN-01/authority-registry.json', 'FROZEN-01/domain-registry.json']),
    targetSystems: Object.freeze(['world_state_void', 'anchor_existence', 'authority_leave_world', 'existence_stability', 'build_preset_bp05']),
    status: 'OPEN',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: true,
    rewardMintingAllowed: true,
  },
  {
    chapterNumber: 6,
    stageId: 'CONTENT-06',
    title: '第六篇·真我唯一',
    officialMaps: Object.freeze<readonly V13ChapterMapEntry[]>([
      { mapId: 'XIII-21', name: '万世真我镜海', unlockStage: 'T06' },
      { mapId: 'XIII-22', name: '昔日之我', unlockStage: 'T07' },
      { mapId: 'XIII-23', name: '未来之我', unlockStage: 'T07' },
      { mapId: 'XIII-24', name: '唯一真我之境', unlockStage: 'T07' },
    ]),
    mapIds: Object.freeze(['XIII-21', 'XIII-22', 'XIII-23', 'XIII-24']),
    associatedHiddenMapIds: Object.freeze(['XIII-H06']),
    explorationNodeBudget: 64,
    mainQuestBudget: 8,
    sideQuestBudget: 10,
    hiddenEventBudget: 6,
    repeatableEventBudget: 5,
    regularMonsterBudget: 15,
    bossIds: Object.freeze(['RB16', 'RB17', 'RB18', 'CB06']),
    fb01LocatedHere: false,
    rb24OptionalTrialHere: false,
    permissionEvents: Object.freeze(['EVT_V13_Q9_XIII24_TRUE_SELF_CONVERGE(Q9)']),
    proofEvents: Object.freeze(['EVT_PROOF_P06_S1', 'EVT_PROOF_P06_S2']),
    daoFruitSources: Object.freeze(['DF_S07(+22)', 'DF_S08(+28)']),
    resourceSources: Object.freeze(['dao_origin', 'primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark']),
    realmPrerequisite: 'T06',
    permissionPrerequisite: 'Q8',
    nextChapterUnlockCondition: '完成XIII-21前置与DF_S07(+22)突破T07、通过六重真我试炼与十三遗碑、击败CB06、解锁Q9与P06(S2)及DF_S08(+28)并突破T08（T09于第七篇开放）',
    formalDataSources: Object.freeze(['FROZEN-01/content-registry.json', 'FROZEN-01/true-self-trials.json', 'FROZEN-01/legacy-stele-registry.json']),
    targetSystems: Object.freeze(['true_self_hall', 'legacy_steles', 'legacy_ascension', 'causal_branch_ct_b06']),
    status: 'OPEN',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: true,
    rewardMintingAllowed: true,
  },
  {
    chapterNumber: 7,
    stageId: 'CONTENT-07',
    title: '第七篇·原初之地',
    officialMaps: Object.freeze<readonly V13ChapterMapEntry[]>([
      { mapId: 'XIII-25', name: '原初物质之海', unlockStage: 'T08' },
      { mapId: 'XIII-26', name: '铜棺葬世之地', unlockStage: 'T08' },
      { mapId: 'XIII-27', name: '无名病者旧居', unlockStage: 'T08' },
      { mapId: 'XIII-28', name: '一切起始之地', unlockStage: 'T09' },
    ]),
    mapIds: Object.freeze(['XIII-25', 'XIII-26', 'XIII-27', 'XIII-28']),
    associatedHiddenMapIds: Object.freeze(['XIII-H04', 'XIII-H07']),
    explorationNodeBudget: 64,
    mainQuestBudget: 8,
    sideQuestBudget: 10,
    hiddenEventBudget: 7,
    repeatableEventBudget: 5,
    regularMonsterBudget: 15,
    bossIds: Object.freeze(['RB19', 'RB20', 'RB21', 'CB07']),
    fb01LocatedHere: false,
    rb24OptionalTrialHere: false,
    permissionEvents: Object.freeze(['EVT_V13_Q10_XIII28_PRIMAL_PROOF(Q10)']),
    proofEvents: Object.freeze(['EVT_PROOF_P07_S1', 'EVT_PROOF_P07_S2']),
    daoFruitSources: Object.freeze(['DF_S09(+26)', 'DF_S10(+25)']),
    resourceSources: Object.freeze(['dao_origin', 'primal_source', 'transcend_mark']),
    realmPrerequisite: 'T08',
    permissionPrerequisite: 'Q9',
    nextChapterUnlockCondition: '完成XIII-28原初证明(Q10)并突破T10',
    formalDataSources: Object.freeze(['FROZEN-01/content-registry.json', 'FROZEN-01/proof-registry.json', 'FROZEN-01/world-reconstruction.json']),
    targetSystems: Object.freeze(['authority_unification_cert', 'world_hub', 'world_offline_72h']),
    status: 'PENDING_CONTENT',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: false,
    rewardMintingAllowed: false,
  },
  {
    chapterNumber: 8,
    stageId: 'CONTENT-08',
    title: '第八篇·超脱诸世',
    officialMaps: Object.freeze<readonly V13ChapterMapEntry[]>([
      { mapId: 'XIII-29', name: '生死之外', unlockStage: 'T10' },
      { mapId: 'XIII-30', name: '永恒无相之境', unlockStage: 'T11' },
      { mapId: 'XIII-31', name: '三世铜棺终极之地', unlockStage: 'T12', specialRole: 'FB01_ULTIMATE_TRIAL' },
      { mapId: 'XIII-32', name: '超脱彼岸', unlockStage: 'T11', specialRole: 'XIII32_HUB_AND_RB24_OPTIONAL' },
    ]),
    mapIds: Object.freeze(['XIII-29', 'XIII-30', 'XIII-31', 'XIII-32']),
    associatedHiddenMapIds: Object.freeze(['XIII-H08']),
    explorationNodeBudget: 48,
    mainQuestBudget: 8,
    sideQuestBudget: 8,
    hiddenEventBudget: 4,
    repeatableEventBudget: 5,
    regularMonsterBudget: 15,
    bossIds: Object.freeze(['RB22', 'RB23', 'FB01@XIII-31', 'RB24@XIII-32(OPTIONAL)']),
    fb01LocatedHere: true,
    rb24OptionalTrialHere: true,
    permissionEvents: Object.freeze(['C_BT_T12(Q11)', 'EVT_V13_FB01_FIRST_CLEAR(Q12)']),
    proofEvents: Object.freeze(['EVT_PROOF_P05_S1', 'EVT_PROOF_P05_S2']),
    daoFruitSources: Object.freeze(['DF_S11(+25)', 'DF_S12_PRE(+5)', 'T12_BREAKTHROUGH(+15)']),
    resourceSources: Object.freeze(['dao_origin', 'primal_source', 'world_heart', 'transcend_mark', 'true_self_mark']),
    realmPrerequisite: 'T10',
    permissionPrerequisite: 'Q10',
    nextChapterUnlockCondition: '完成T11后可合法经安全通道入XIII-32达成万古守望者结局；或完成T12原子突破(Q11)、于XIII-31击败FB01获Q12/D14/E072并在XIII-32抉择终局（RB24为独立可选挑战）',
    formalDataSources: Object.freeze(['FROZEN-01/content-registry.json', 'FROZEN-01/final-trial-contract.json', 'FROZEN-01/ending-registry.json']),
    targetSystems: Object.freeze(['fb01_hud', 'q12_atomic_commit', 'e072_zero_cost', 'hub_xiii_32', 'endings_panel', 'rb24_optional_trial']),
    status: 'PENDING_CONTENT',
    hostWiringReady: true,
    uiSlotReady: true,
    contentDelivered: false,
    rewardMintingAllowed: false,
  },
]);

export const V13_MAP_AUTHORITY_SUMMARY = Object.freeze({
  officialMapCount: V13_OFFICIAL_MAP_CONTRACTS.length,
  hiddenMapCount: V13_HIDDEN_MAP_CONTRACTS.length,
  totalMaps: V13_OFFICIAL_MAP_CONTRACTS.length + V13_HIDDEN_MAP_CONTRACTS.length,
  independentReconstructedWorldCount: V13_RECONSTRUCTED_WORLD_REGISTRY.length,
  reconstructedWorldIds: Object.freeze(V13_SIX_RECONSTRUCTED_WORLDS.map((w) => w.worldId)),
  reconstructedWorldsExcludedFrom40Maps: true as const,
  forbiddenMapIdsRange: 'XIII-33..XIII-40' as const,
  fb01MapId: 'XIII-31' as const,
  rb24MapId: 'XIII-32' as const,
  rb24OptionalChallenge: true as const,
});

export const V13_CONTENT_01_READINESS = Object.freeze({
  stageId: 'CONTENT-01' as const,
  title: '第一篇·高原余烬',
  maps: Object.freeze([
    { mapId: 'XIII-01', name: '高原寂灭之墟', unlockStage: 'T00' as const },
    { mapId: 'XIII-02', name: '黑暗祭坛残界', unlockStage: 'T00' as const },
    { mapId: 'XIII-03', name: '万古无声之地', unlockStage: 'T00' as const },
    { mapId: 'XIII-04', name: '铜棺遗迹', unlockStage: 'T00' as const },
  ]),
  realmTransition: 'T00->T01' as const,
  permissionTransition: 'Q0->Q1' as const,
  q1GrantEventId: 'EVT_V13_Q1_CH1_CORE_RESEARCH' as const,
  chapterBossId: 'CB01' as const,
  chapterBossName: '原初残念',
  lawfulDaoFruitSource: 'DF_S01' as const,
  lawfulDaoFruitAmount: 26 as const,
  lawfulResourceSources: Object.freeze(['dao_origin', 'primal_source']),
  contentStatus: 'OPEN' as const,
  rewardMintingAllowed: true as const,
});

export const V13_CONTENT_02_READINESS = Object.freeze({
  stageId: 'CONTENT-02' as const,
  chapterNumber: 2 as const,
  title: '第二篇·万古岁月',
  officialMaps: Object.freeze([
    { mapId: 'XIII-05', name: '岁月长河彼岸', unlockStage: 'T01' as const },
    { mapId: 'XIII-06', name: '太古纪元源头', unlockStage: 'T01' as const },
    { mapId: 'XIII-07', name: '当世诸天投影', unlockStage: 'T01' as const },
    { mapId: 'XIII-08', name: '未至之世', unlockStage: 'T01' as const },
  ]),
  realmTransition: 'T01->T02' as const,
  permissionTransition: 'Q1->Q2->Q3' as const,
  q2GrantEventId: 'EVT_V13_Q2_XIII05_TIME_ANCHOR' as const,
  q3GrantEventId: 'EVT_V13_Q3_XIII08_TIME_TRIAL' as const,
  proofId: 'P03' as const,
  proofEvents: Object.freeze(['EVT_PROOF_P03_S1', 'EVT_PROOF_P03_S2']),
  chapterBossId: 'CB02' as const,
  chapterBossName: '岁月守望者',
  lawfulDaoFruitSource: 'DF_S02' as const,
  lawfulDaoFruitAmount: 26 as const,
  lawfulResourceSources: Object.freeze(['dao_origin', 'primal_source', 'time_crystal']),
  contentStatus: 'OPEN' as const,
  rewardMintingAllowed: true as const,
});

export interface V13ContentGateCheckResult {
  readonly allowed: boolean;
  readonly status: V13ContentOpenStatus;
  readonly stageId: V13ContentStageId | null;
  readonly mapKind: 'official' | 'hidden' | 'forbidden' | 'unknown';
  readonly rewardMintingAllowed: boolean;
  readonly errorCode?: 'ERR_CONTENT_PENDING' | 'ERR_FORBIDDEN_MAP_ID';
  readonly reason: string;
}

export function checkV13ContentStageGate(stageId: V13ContentStageId): V13ContentGateCheckResult {
  const contract = V13_CONTENT_INTEGRATION_CONTRACTS.find((c) => c.stageId === stageId);
  if (!contract || contract.status === 'PENDING_CONTENT') {
    return {
      allowed: false,
      status: 'PENDING_CONTENT',
      stageId,
      mapKind: 'official',
      rewardMintingAllowed: false,
      errorCode: 'ERR_CONTENT_PENDING',
      reason: `${stageId} 处于 PENDING_CONTENT 状态，当前阶段禁止提前开放章节内容或发放章节奖励。`,
    };
  }
  return {
    allowed: true,
    status: 'OPEN',
    stageId,
    mapKind: 'official',
    rewardMintingAllowed: true,
    reason: 'OPEN',
  };
}

export function checkV13MapContentGate(mapId: string): V13ContentGateCheckResult {
  if (V13_FORBIDDEN_MAP_ID_PATTERN.test(mapId)) {
    return {
      allowed: false,
      status: 'PENDING_CONTENT',
      stageId: null,
      mapKind: 'forbidden',
      rewardMintingAllowed: false,
      errorCode: 'ERR_FORBIDDEN_MAP_ID',
      reason: `地图 ${mapId} 属于非法禁止编号（XIII-33～XIII-40 已被 D27 废止），严禁接入或产奖。`,
    };
  }
  const officialContract = V13_CONTENT_INTEGRATION_CONTRACTS.find((c) => c.mapIds.includes(mapId));
  if (officialContract) {
    return checkV13ContentStageGate(officialContract.stageId);
  }
  const hiddenEntry = V13_HIDDEN_MAP_ENTRIES.find((h) => h.mapId === mapId);
  if (hiddenEntry) {
    return {
      allowed: false,
      status: 'PENDING_CONTENT',
      stageId: hiddenEntry.stageId,
      mapKind: 'hidden',
      rewardMintingAllowed: false,
      errorCode: 'ERR_CONTENT_PENDING',
      reason: `独立隐藏地图 ${hiddenEntry.mapId}（${hiddenEntry.name}，归属 ${hiddenEntry.stageId}）处于 PENDING_CONTENT 状态，严禁提前产奖。`,
    };
  }
  return {
    allowed: false,
    status: 'PENDING_CONTENT',
    stageId: null,
    mapKind: 'unknown',
    rewardMintingAllowed: false,
    errorCode: 'ERR_CONTENT_PENDING',
    reason: `未知或未登记地图 ${mapId}，禁止产出奖励。`,
  };
}
