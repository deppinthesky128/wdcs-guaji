// Auto-generated verbatim from docs/design/volume12/content04/frozen/*.json.
// Read-only typed production data layer — runtime never reads docs/reports/ or docs/design/.
// Deferred assets remain strictly stage-gated by activationStage (IMPL-B / IMPL-C).

import type { ElementType, ModPackId, MonsterTier, Volume12AuthorityLevel, Volume12C04ActivationStage } from '../types';

export const VOLUME12_C04_FROZEN_BUDGET = {
  "sourceCount": 92,
  "categoryCounts": {
    "node_main": 27,
    "node_side": 21,
    "node_hidden": 16,
    "node_repeat": 12,
    "puzzle_independent": 1,
    "side_quest": 12,
    "collection_achievement": 3
  },
  "totalCopper": 486500000,
  "totalL1": 240,
  "totalL2": 12,
  "l2ByNodeType": {
    "node_main": 8,
    "node_side": 2,
    "node_hidden": 2
  },
  "totalPills": 36,
  "totalBlackGold": 26,
  "totalDaoTrace": 0,
  "totalPermStat": 0
} as const;

export const VOLUME12_C04_LEGACY_NODE_IDS = [
  "node_v12_m17_unseal_core_gate",
  "node_v12_m18_legion_orders_audit",
  "node_v12_m18_perimeter_seal_telemetry",
  "node_v12_m19_palaces_survey",
  "node_v12_m19_palace_anomaly_array",
  "node_v12_m20_revival_circuit_study",
  "node_v12_m20_coffin_reunion_dissection",
  "node_v12_m21_consciousness_spectrum",
  "node_v12_m21_deep_vein_cross_verify",
  "node_v12_m21_severed_vein_topology"
] as const;
export const VOLUME12_C04_LEGACY_NODE_ID_SET: ReadonlySet<string> = new Set(VOLUME12_C04_LEGACY_NODE_IDS);

export const VOLUME12_C04_NEW_BOSS_IDS = [
  "v12_boss_core_city_warden",
  "v12_boss_core_attendant_blood",
  "v12_boss_core_attendant_wither",
  "v12_boss_core_attendant_erosion",
  "v12_boss_core_attendant_cycle",
  "v12_boss_core_attendant_void",
  "v12_boss_core_attendant_burial",
  "v12_boss_core_attendant_soul",
  "v12_boss_core_attendant_reversal",
  "v12_boss_core_attendant_defilement",
  "v12_boss_core_attendant_origin",
  "v12_boss_core_consciousness_echo"
] as const;
export const VOLUME12_C04_NEW_BOSS_ID_SET: ReadonlySet<string> = new Set(VOLUME12_C04_NEW_BOSS_IDS);

export const VOLUME12_C04_VALID_PREP_FLAGS = [
  "flag_v12_c04_puz_k03_cleared",
  "flag_v12_c04_side_03_cleared",
  "flag_v12_c04_prep_attendant_blood",
  "flag_v12_c04_prep_attendant_wither",
  "flag_v12_c04_prep_attendant_erosion",
  "flag_v12_c04_prep_attendant_cycle",
  "flag_v12_c04_prep_attendant_void",
  "flag_v12_c04_prep_attendant_burial",
  "flag_v12_c04_prep_attendant_soul",
  "flag_v12_c04_palace_study_partial",
  "flag_v12_c04_puz_k06_cleared",
  "flag_v12_c04_prep_attendant_reversal",
  "flag_v12_c04_prep_attendant_defilement",
  "flag_v12_c04_prep_attendant_origin",
  "flag_v12_c04_puz_k09_cleared",
  "flag_v12_c04_puz_k10_cleared",
  "flag_v12_c04_prep_city_warden_k03",
  "flag_v12_c04_prep_echo_k09",
  "flag_v12_c04_prep_echo_k10"
] as const;
export const VOLUME12_C04_VALID_PREP_FLAG_SET: ReadonlySet<string> = new Set(VOLUME12_C04_VALID_PREP_FLAGS);

export interface Volume12C04ChapterMeta {
  readonly mapId: string;
  readonly mapCode: string;
  readonly productionName: string;
  readonly chapterTitle: string;
  readonly minAuthority: Volume12AuthorityLevel;
  readonly corruptionRatePerMin: number;
  readonly allowFreeReturnToPeripheryBufferNetherworld: boolean;
  readonly unlockCondition: Readonly<Record<string, unknown>>;
  readonly mainQuestId: string;
  readonly nodeCounts: {
    readonly main: number;
    readonly side: number;
    readonly hidden: number;
    readonly repeat: number;
    readonly total: number;
    readonly legacyPreserved?: number;
    readonly newNodes?: number;
  };
  readonly sideQuestCount: number;
  readonly puzzleIds: readonly string[];
  readonly monsterIds: readonly string[];
  readonly activationStage: Volume12C04ActivationStage;
}

export interface Volume12C04ItemQty {
  readonly itemId: string;
  readonly qty?: number;
  readonly count?: number;
}

export interface Volume12C04NodeConfig {
  readonly displayIndex: string;
  readonly nodeId: string;
  readonly title: string;
  readonly legacyTitle: string | null;
  readonly mapId: string;
  readonly mapCode: string;
  readonly nodeType: 'main' | 'side' | 'hidden' | 'repeat';
  readonly isLegacyPreserved: boolean;
  readonly isKeyLandmark: boolean;
  readonly durationSec: number;
  readonly cooldownSec: number;
  readonly requiredAuthority: Volume12AuthorityLevel;
  readonly requiredNodes: readonly string[];
  readonly requiredFlags: readonly string[];
  readonly requiredBosses: readonly string[];
  readonly flowRecommendedNodes: readonly string[];
  readonly associatedBossIds: readonly string[];
  readonly hostedPuzzleId: string | null;
  readonly puzzleRewardPolicy: string | null;
  readonly linkedMainQuestId: string | null;
  readonly linkedSideQuestId: string | null;
  readonly researchEvidenceId: string | null;
  readonly hiddenCategory: string | null;
  readonly settlementSourceId: string;
  readonly oneTimeRewards: {
    readonly copper: number;
    readonly items: readonly { readonly itemId: string; readonly qty: number }[];
    readonly plotFlags: readonly string[];
    readonly preservedProductionReward: boolean;
    readonly randomStatBonusPct?: number;
  };
  readonly repeatRewards?: {
    readonly copper: number;
    readonly items: readonly { readonly itemId: string; readonly count: number }[];
    readonly l2Qty: number;
    readonly daoTrace: number;
    readonly cooldownRule: string;
  } | null;
  readonly narrative: string;
  readonly explorationFeedback: string;
  readonly activationStage: Volume12C04ActivationStage;
}

export interface Volume12C04MainQuestObjectiveSpec {
  readonly type: 'explore' | 'kill' | 'boss';
  readonly targetId: string;
  readonly targetName: string;
  readonly required: number;
  readonly explicitAuthorityTracking?: boolean;
  readonly doesNotAlterLegacyClaimEligibilityForCompletedSaves?: boolean;
}

export interface Volume12C04MainQuestConfig {
  readonly questId: string;
  readonly title: string;
  readonly chapterTitle: string;
  readonly requiredMapId: string;
  readonly prereqQuestId: string;
  readonly requiredPlotFlags: readonly string[];
  readonly originalObjectives: readonly Volume12C04MainQuestObjectiveSpec[];
  readonly appendedObjectives: readonly Volume12C04MainQuestObjectiveSpec[];
  readonly implicitAuthorityNodesExplicitlyTracked: readonly {
    readonly nodeId: string;
    readonly title: string;
    readonly gatesAuthorityOrLayer: string;
  }[];
  readonly preservedReward: {
    readonly copper: number;
    readonly items?: readonly { readonly itemId: string; readonly count: number }[];
    readonly plotFlags?: readonly string[];
  };
  readonly compatPolicy: {
    readonly oldSaveClaimedOrCompletedNoRelock: boolean;
    readonly noDuplicateLegacyReward: boolean;
    readonly noIndirectP6OrP7HardLock: boolean;
    readonly noOptionalSideOrNetherworldDependency: boolean;
  };
  readonly activationStage: Volume12C04ActivationStage;
}

export interface Volume12C04ChapterChallengeConfig {
  readonly challengeId: string;
  readonly category: string;
  readonly mapId: string;
  readonly name: string;
  readonly targetMonsterIds: readonly string[];
  readonly requiredCount?: number;
  readonly requiredPerMonsterCount?: number;
  readonly blocksMainQuestClaim: boolean;
  readonly blocksPalaceEmperorChallenge?: boolean;
  readonly blocksAuthorityUpgrade: boolean;
  readonly gatesXii22: boolean;
  readonly linkedOptionalPrep?: readonly string[];
  readonly usedByTitleUnlock?: string;
  readonly countsForTenAncestorsKill?: boolean;
  readonly doesNotGrantP8OrEndgameResearch?: boolean;
  readonly activationStage: Volume12C04ActivationStage;
}

export interface Volume12C04SideQuestConfig {
  readonly questId: string;
  readonly key: string;
  readonly title: string;
  readonly type: 'side';
  readonly mapId: string;
  readonly mapCode: string;
  readonly minAuthority: Volume12AuthorityLevel;
  readonly giverNpcId: string;
  readonly settlementSourceId: string;
  readonly description: string;
  readonly acceptConditions: {
    readonly mapUnlocked: boolean;
    readonly minAuthority: Volume12AuthorityLevel;
    readonly requiredPlotFlags: readonly string[];
    readonly doesNotDependOnOtherSideQuests: boolean;
  };
  readonly objectives: readonly {
    readonly type: 'explore' | 'kill' | 'boss';
    readonly targetId: string;
    readonly targetName: string;
    readonly required: number;
  }[];
  readonly rewards: {
    readonly copper: number;
    readonly items: readonly { readonly itemId: string; readonly qty: number }[];
    readonly relicId: string;
    readonly relicName: string;
    readonly completionFlag: string;
  };
  readonly decouplingRule:
    | string
    | {
        readonly blocksMainline: boolean;
        readonly blocksAuthority: boolean;
        readonly blocksXii17OrXii22: boolean;
      };
  readonly activationStage: Volume12C04ActivationStage;
  readonly relicActivationStage: Volume12C04ActivationStage;
}

export interface Volume12C04PuzzleStageConfig {
  readonly stageId: string;
  readonly prompt: string;
  readonly options: readonly {
    readonly optionId: string;
    readonly index: number;
    readonly text: string;
  }[];
  readonly correctIndex: number;
  readonly answerOptionId: string;
  readonly evidenceNodeId: string;
  readonly evidenceHint: string;
  readonly correctFeedback: string;
  readonly wrongFeedback: string;
}

export interface Volume12C04PuzzleConfig {
  readonly puzzleId: string;
  readonly key: string;
  readonly title: string;
  readonly mapId: string;
  readonly category: string;
  readonly hostNodeId: string;
  readonly requiredNodeId: string;
  readonly rewardMode: 'independent' | 'merged_with_host_node';
  readonly settlementSourceId: string | null;
  readonly preservesLegacyHostReward: boolean;
  readonly completionFlag: string;
  readonly partialCompletionFlag?: string;
  readonly partialPrepThreshold: number | null;
  readonly grantsPrep?: readonly string[];
  readonly grantsPrepOnPartial2?: readonly string[];
  readonly grantsPrepOnFull?: readonly string[];
  readonly note?: string;
  readonly stages: readonly Volume12C04PuzzleStageConfig[];
  readonly stagesCount: number;
  readonly hostDisplayIndex: string;
  readonly requiredDisplayIndex: string;
  readonly requiredBossesOnHost: readonly string[];
  readonly activationStage: Volume12C04ActivationStage;
}

export interface Volume12C04HiddenEventConfig {
  readonly eventId: string;
  readonly index: number;
  readonly displayIndex: string;
  readonly nodeId: string;
  readonly mapId: string;
  readonly name: string;
  readonly category: string;
  readonly deterministic: boolean;
  readonly randomGateProbability: number;
  readonly requiredAuthority: Volume12AuthorityLevel;
  readonly requiredNodes: readonly string[];
  readonly requiredFlags: readonly string[];
  readonly requiredBosses: readonly string[];
  readonly settlementSourceId: string;
  readonly rewards: {
    readonly copper: number;
    readonly items: readonly { readonly itemId: string; readonly qty: number }[];
    readonly plotFlags: readonly string[];
    readonly preservedProductionReward?: boolean;
  };
  readonly narrative: string;
  readonly feedback: string;
  readonly blocksMainline: boolean;
  readonly activationStage: Volume12C04ActivationStage;
}

export interface Volume12C04RepeatNodeConfig {
  readonly displayIndex: string;
  readonly nodeId: string;
  readonly mapId: string;
  readonly title: string;
  readonly requiredAuthority: Volume12AuthorityLevel;
  readonly requiredNodes: readonly string[];
  readonly durationSec: number;
  readonly cooldownSec: number;
  readonly cooldownFormula: string;
  readonly firstClearSettlementSourceId: string;
  readonly firstClearRewards: {
    readonly copper: number;
    readonly items: readonly { readonly itemId: string; readonly qty: number }[];
    readonly plotFlags: readonly string[];
    readonly preservedProductionReward: boolean;
  };
  readonly subsequentRepeatRewards: {
    readonly copper: number;
    readonly items: readonly { readonly itemId: string; readonly count: number }[];
    readonly l2Qty: number;
    readonly daoTrace: number;
    readonly cooldownRule: string;
  };
  readonly forbidsSubsequentL2: boolean;
  readonly forbidsSubsequentDaoTrace: boolean;
  readonly forbidsSubsequentFirstClearReplay: boolean;
  readonly activationStage: Volume12C04ActivationStage;
}

export interface Volume12C04MonsterConfig {
  readonly id: string;
  readonly name: string;
  readonly title?: string;
  readonly status: 'existing_preserved' | 'existing_preserved_mech_activated' | 'new_formal';
  readonly mapId: string;
  readonly tier: MonsterTier;
  readonly minAuthority: Volume12AuthorityLevel;
  readonly level: number;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly attackSpeed: number;
  readonly hitRate: number;
  readonly dodgeRate: number;
  readonly ignoreDefRate: number | null;
  readonly ignoreDodgeRate: number | null;
  readonly critDmgReduction: number | null;
  readonly element: ElementType;
  readonly xpReward: number;
  readonly cultivationReward: number;
  readonly copperMin: number;
  readonly copperMax: number;
  readonly drops: readonly {
    readonly itemId: string;
    readonly chance: number;
    readonly minQty: number;
    readonly maxQty: number;
  }[];
  readonly respawnSec: number | null;
  readonly effectiveRespawnSec: number;
  readonly bossCategory: string | null;
  readonly v12BossCategory: string | null;
  readonly excludeFromBossCategory: boolean;
  readonly targetOrder: number;
  readonly countsAsTenAncestor: boolean;
  readonly writesAncestorsTracker: boolean;
  readonly onDefeatPlotFlags: readonly string[];
  readonly linkedQuests: readonly string[];
  readonly activationStage: Volume12C04ActivationStage;
}

export interface Volume12C04PrepEntry {
  readonly flagId: string;
  readonly sourceType: string;
  readonly sourceId: string;
  readonly requiredStageCount?: number;
  readonly requiresAlso?: string | readonly string[];
  readonly targetBossId: string;
  readonly effectSummary: string;
}

export interface Volume12C04RewardLedgerEntry {
  readonly settlementSourceId: string;
  readonly sourceCategory: 'node_main' | 'node_side' | 'node_hidden' | 'node_repeat' | 'puzzle_independent' | 'side_quest' | 'collection_achievement';
  readonly sourceRef: string;
  readonly displayIndex: string;
  readonly mapId: string;
  readonly copper: number;
  readonly l1Qty: number;
  readonly l2Qty: number;
  readonly pillId: string | null;
  readonly pillQty: number;
  readonly blackGoldQty: number;
  readonly daoTrace: number;
  readonly permStat: number;
  readonly mergedPuzzleId?: string | null;
  readonly relicId?: string | null;
  readonly titleGranted?: string | null;
  readonly note: string;
  readonly activationStage: Volume12C04ActivationStage;
}

export interface Volume12C04RelicConfig {
  readonly relicId: string;
  readonly name: string;
  readonly mapId: string;
  readonly sourceQuestId: string;
  readonly description: string;
  readonly activationStage: Volume12C04ActivationStage;
}

export interface Volume12C04AchievementConfig {
  readonly achievementId: string;
  readonly name: string;
  readonly requiredRelicCount: number;
  readonly rewardCopper: number;
  readonly settlementSourceId: string;
  readonly titleGranted: string | null;
  readonly titleAlsoRequires?: string | null;
  readonly description: string;
  readonly activationStage: Volume12C04ActivationStage;
}

export interface Volume12C04TitleConfig {
  readonly titleId: string;
  readonly name: string;
  readonly tier: string;
  readonly unlockSummary: string;
  readonly equippedBonuses: Readonly<Record<string, number>>;
  readonly passiveBonuses: Readonly<Record<string, number>>;
  readonly zeroPermanentStats: boolean;
  readonly blocksProgression: boolean;
  readonly activationStage: Volume12C04ActivationStage;
}

export interface Volume12C04EvidenceSpec {
  readonly evidenceId: string;
  readonly title: string;
  readonly mapId: string;
  readonly sourceNodeId: string;
  readonly displayIndex: string;
  readonly researchPctDelta: number;
  readonly createsFourthTrack: boolean;
  readonly note: string;
}

export interface Volume12C04TenPalaceMechConfig {
  readonly palaceIndex: number;
  readonly palaceName: string;
  readonly monsterId: string;
  readonly name: string;
  readonly mechName: string;
  readonly mechCategory: string;
  readonly usesFiniteRevival: boolean;
  readonly trigger: string;
  readonly baseParams: Readonly<Record<string, unknown>>;
  readonly prepSource: Readonly<Record<string, unknown>>;
  readonly prepParams: Readonly<Record<string, unknown>>;
  readonly isolationNote?: string;
  readonly stateFields: readonly string[];
  readonly terminationCondition: string;
  readonly hudTemplate: string;
}

export interface Volume12C04CoreBossMechConfig {
  readonly monsterId: string;
  readonly name: string;
  readonly mapId: string;
  readonly role: string;
  readonly doesNotGateAuthorityOrMainline?: boolean;
  readonly mechName: string;
  readonly trigger: string;
  readonly preservedBaseStats?: boolean | Readonly<Record<string, unknown>>;
  readonly preservedEmptyPhases?: boolean;
  readonly cycleTotalSec?: number;
  readonly mutuallyExclusivePhases?: boolean;
  readonly phasesSchedule?: readonly Readonly<Record<string, unknown>>[];
  readonly prepIndependenceRule?: string;
  readonly tiers?: Readonly<Record<string, unknown>>;
  readonly explicitProhibitions: Readonly<Record<string, unknown>>;
  readonly stateFields: readonly string[];
  readonly hudTemplate: string;
}

export const VOLUME12_C04_CHAPTER_META: readonly Volume12C04ChapterMeta[] = [
  {
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "productionName": "XII-17 始祖沉眠门庭",
    "chapterTitle": "叩问高原",
    "minAuthority": "P4",
    "corruptionRatePerMin": 4.8,
    "allowFreeReturnToPeripheryBufferNetherworld": false,
    "unlockCondition": {
      "minRealmIndex": 29,
      "requireImmortal": true,
      "completeQuestId": "q_v12_ch5_03_anlan_severed_mt",
      "requiredPlotFlags": [
        "flag_v12_ten_fiends_all_cleared",
        "flag_v12_jidao_anlan_defeated"
      ]
    },
    "mainQuestId": "q_v12_ch5_04_slumber_gate",
    "nodeCounts": {
      "total": 12,
      "main": 5,
      "side": 3,
      "hidden": 2,
      "repeat": 2,
      "legacyPreserved": 1,
      "newNodes": 11
    },
    "sideQuestCount": 2,
    "puzzleIds": [
      "puz_v12_c04_k01_triple_order",
      "puz_v12_c04_k02_nameless_memory"
    ],
    "monsterIds": [],
    "activationStage": "IMPL-A"
  },
  {
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "productionName": "XII-18 万帝镇守城",
    "chapterTitle": "万帝归寂",
    "minAuthority": "P5",
    "corruptionRatePerMin": 5,
    "allowFreeReturnToPeripheryBufferNetherworld": true,
    "unlockCondition": {
      "minRealmIndex": 29,
      "requireImmortal": true,
      "completeQuestId": "q_v12_ch5_04_slumber_gate"
    },
    "mainQuestId": "q_v12_ch6_01_bastion",
    "nodeCounts": {
      "total": 16,
      "main": 6,
      "side": 5,
      "hidden": 3,
      "repeat": 2,
      "legacyPreserved": 2,
      "newNodes": 14
    },
    "sideQuestCount": 2,
    "puzzleIds": [
      "puz_v12_c04_k03_bastion_array",
      "puz_v12_c04_k04_era_roster"
    ],
    "monsterIds": [
      "v12_mob_core_legion_xianwang",
      "v12_boss_core_city_warden"
    ],
    "activationStage": "IMPL-A"
  },
  {
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "productionName": "XII-19 黑暗石殿群",
    "chapterTitle": "十殿溯源",
    "minAuthority": "P5",
    "corruptionRatePerMin": 5.4,
    "allowFreeReturnToPeripheryBufferNetherworld": true,
    "unlockCondition": {
      "minRealmIndex": 29,
      "requireImmortal": true,
      "completeQuestId": "q_v12_ch6_01_bastion"
    },
    "mainQuestId": "q_v12_ch6_02_stone_palaces",
    "nodeCounts": {
      "total": 24,
      "main": 13,
      "side": 5,
      "hidden": 4,
      "repeat": 2,
      "legacyPreserved": 2,
      "newNodes": 22
    },
    "sideQuestCount": 3,
    "puzzleIds": [
      "puz_v12_c04_k05_ten_palaces_dao",
      "puz_v12_c04_k06_consciousness_array"
    ],
    "monsterIds": [
      "v12_boss_core_palace_emperor",
      "v12_boss_core_attendant_blood",
      "v12_boss_core_attendant_wither",
      "v12_boss_core_attendant_erosion",
      "v12_boss_core_attendant_cycle",
      "v12_boss_core_attendant_void",
      "v12_boss_core_attendant_burial",
      "v12_boss_core_attendant_soul",
      "v12_boss_core_attendant_reversal",
      "v12_boss_core_attendant_defilement",
      "v12_boss_core_attendant_origin"
    ],
    "activationStage": "IMPL-A"
  },
  {
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "productionName": "XII-20 始祖沉眠之庭",
    "chapterTitle": "古棺不灭",
    "minAuthority": "P6",
    "corruptionRatePerMin": 5.8,
    "allowFreeReturnToPeripheryBufferNetherworld": true,
    "unlockCondition": {
      "minRealmIndex": 29,
      "requireImmortal": true,
      "completeQuestId": "q_v12_ch6_02_stone_palaces"
    },
    "mainQuestId": "q_v12_ch6_03_slumber_court",
    "nodeCounts": {
      "total": 16,
      "main": 6,
      "side": 4,
      "hidden": 3,
      "repeat": 3,
      "legacyPreserved": 2,
      "newNodes": 14
    },
    "sideQuestCount": 2,
    "puzzleIds": [
      "puz_v12_c04_k07_coffin_deconstruct",
      "puz_v12_c04_k08_primordial_circuit"
    ],
    "monsterIds": [],
    "activationStage": "IMPL-A"
  },
  {
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "productionName": "XII-21 高原意识深渊",
    "chapterTitle": "高原有灵",
    "minAuthority": "P6",
    "corruptionRatePerMin": 6.2,
    "allowFreeReturnToPeripheryBufferNetherworld": true,
    "unlockCondition": {
      "minRealmIndex": 29,
      "requireImmortal": true,
      "completeQuestId": "q_v12_ch6_03_slumber_court"
    },
    "mainQuestId": "q_v12_ch6_04_consciousness_abyss",
    "nodeCounts": {
      "total": 18,
      "main": 7,
      "side": 4,
      "hidden": 4,
      "repeat": 3,
      "legacyPreserved": 3,
      "newNodes": 15
    },
    "sideQuestCount": 3,
    "puzzleIds": [
      "puz_v12_c04_k09_consciousness_spectrum",
      "puz_v12_c04_k10_cross_verify"
    ],
    "monsterIds": [
      "v12_boss_core_consciousness_echo"
    ],
    "activationStage": "IMPL-A"
  }
];
export const VOLUME12_C04_CHAPTER_META_MAP: Readonly<Record<string, Volume12C04ChapterMeta>> = Object.fromEntries(VOLUME12_C04_CHAPTER_META.map((c) => [c.mapId, c]));

export const VOLUME12_C04_NODES: readonly Volume12C04NodeConfig[] = [
  {
    "displayIndex": "17-01",
    "nodeId": "node_v12_c04_m17_02",
    "title": "万古秩序碑",
    "legacyTitle": null,
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P4",
    "requiredNodes": [],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch5_04_slumber_gate",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_order_stele",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m17_02",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_01_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "核心门庭入口的墨色巨碑上没有名字，只刻着约束一切镇守者的秩序条文，无形威压自门内向外扩散。",
    "explorationFeedback": "你记录了秩序碑的法则纹路，首次确认核心门庭内的镇守者并非依自身意志行动。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "17-02",
    "nodeId": "node_v12_c04_m17_03",
    "title": "黑暗律令古阵",
    "legacyTitle": null,
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": true,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_c04_m17_02"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": "puz_v12_c04_k01_triple_order",
    "puzzleRewardPolicy": "merged_with_host_node",
    "linkedMainQuestId": "q_v12_ch5_04_slumber_gate",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_order_array",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m17_03",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_02_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "门庭深处铺展着单向向外供能的黑暗律令古阵，所有纹路都把源头指向高原腹地。",
    "explorationFeedback": "三重秩序验证完成后，你确认门庭古阵只是更大秩序的外延端口。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "17-03",
    "nodeId": "node_v12_c04_m17_04",
    "title": "核心镇守残痕",
    "legacyTitle": null,
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_c04_m17_03"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch5_04_slumber_gate",
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m17_04",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_03_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "门庭石阶残留着历代守门强者的道痕与空壳残甲，意识早已被秩序剥离。",
    "explorationFeedback": "残痕印证了核心镇守体系的残酷规律：凡归入秩序者，终将失名。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "17-04",
    "nodeId": "node_v12_c04_m17_05",
    "title": "通往万帝城的道路",
    "legacyTitle": null,
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": true,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_c04_m17_04"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch5_04_slumber_gate",
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m17_05",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_04_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "穿过门庭尽头的黑色长道，远处浮现出层叠森严的万帝镇守城廓。",
    "explorationFeedback": "万帝城方向的前哨路标已勘明，准备迎候核心门户启封。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "17-05",
    "nodeId": "node_v12_m17_unseal_core_gate",
    "title": "门庭启封（核验档案·启封始祖沉眠门庭）",
    "legacyTitle": "核验档案·启封始祖沉眠门庭",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "nodeType": "main",
    "isLegacyPreserved": true,
    "isKeyLandmark": true,
    "durationSec": 2,
    "cooldownSec": 0,
    "requiredAuthority": "P4",
    "requiredNodes": [],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [
      "node_v12_c04_m17_05"
    ],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch5_04_slumber_gate",
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "legacy_node_m17_unseal_core_gate",
    "oneTimeRewards": {
      "copper": 1500000,
      "items": [],
      "randomStatBonusPct": 0.01,
      "plotFlags": [
        "flag_v12_m17_core_gate_opened"
      ],
      "preservedProductionReward": true
    },
    "narrative": "【原生产门庭启封节点保留】核验十凶与祭道安澜全部战绩，正式开启通往第六篇高原核心的通道。",
    "explorationFeedback": "始祖沉眠门庭已正式启封，核心区域 XII-18 对你开放。",
    "activationStage": "LEGACY_ACTIVE"
  },
  {
    "displayIndex": "17-06",
    "nodeId": "node_v12_c04_m17_06",
    "title": "无名镇守者",
    "legacyTitle": null,
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_c04_m17_02"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_01",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m17_06",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_06_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "石柱旁端坐着一具失去灵魂波动的古老镇守者遗躯，肩甲铭文处是一片被生生抹平的空白。",
    "explorationFeedback": "你在遗躯旁寻到失落编号的线索，指向那枚破碎的铭牌。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "17-07",
    "nodeId": "node_v12_c04_m17_07",
    "title": "破碎的帝者铭牌",
    "legacyTitle": null,
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_c04_m17_06"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": "puz_v12_c04_k02_nameless_memory",
    "puzzleRewardPolicy": "merged_with_host_node",
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_01",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m17_07",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_07_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "残缺的帝者铭牌背面微弱亮起乱古末期巡守序列的编号，只欠最后一段音节拼合。",
    "explorationFeedback": "失名者的记忆机关拼合完成，铭牌上的警告字迹清晰浮现。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "17-08",
    "nodeId": "node_v12_c04_m17_08",
    "title": "高原旧日律令",
    "legacyTitle": null,
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_c04_m17_02"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_02",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m17_08",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_08_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "比万古秩序碑更斑驳的断壁上残存着旧日律令残句，记述了秩序覆盖一切生灵前的景象。",
    "explorationFeedback": "对照新旧律令的差异，你取下了那片破碎律令碑片。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "17-09",
    "nodeId": "node_v12_c04_m17_09",
    "title": "被抹去的名字",
    "legacyTitle": null,
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_c04_m17_06"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": "历史见证",
    "settlementSourceId": "rew_c04_m17_09",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_09_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "刮开镇守者护心镜内层的灰泥，一行早已被外部涂抹的名字在微光下重现。",
    "explorationFeedback": "隐藏见证完成：即使沦为秩序傀儡，仍有人将真名藏在甲胄最深处。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "17-10",
    "nodeId": "node_v12_c04_m17_10",
    "title": "秩序之外的残响",
    "legacyTitle": null,
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_c04_m17_03"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_order_echo",
    "hiddenCategory": "先贤遗痕",
    "settlementSourceId": "rew_c04_m17_10",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_10_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "黑暗律令古阵的死角处留着一道不属于高原的逆向频率，像是某位先贤强行刻下的观察标记。",
    "explorationFeedback": "获得先贤遗留的秩序盲区实证，未触及主线权限却拓展了你对门庭结构的认知。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "17-11",
    "nodeId": "node_v12_c04_m17_11",
    "title": "门庭黑金残矿",
    "legacyTitle": null,
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "nodeType": "repeat",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 35,
    "cooldownSec": 180,
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_m17_unseal_core_gate"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m17_11",
    "oneTimeRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_11_done"
      ],
      "preservedProductionReward": false
    },
    "repeatRewards": {
      "copper": 450000,
      "items": [
        {
          "itemId": "mat_v12_core_black_gold",
          "count": 1
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "narrative": "门庭界壁剥落的黑金矿脉仍随外逸秩序脉动而缓慢富集，可按周期采收。",
    "explorationFeedback": "完成门庭黑金残矿采样，下次富集冷却计时开启。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "17-12",
    "nodeId": "node_v12_c04_m17_12",
    "title": "核心秩序残片",
    "legacyTitle": null,
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "nodeType": "repeat",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 40,
    "cooldownSec": 240,
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_c04_m17_02"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m17_12",
    "oneTimeRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_12_done"
      ],
      "preservedProductionReward": false
    },
    "repeatRewards": {
      "copper": 550000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "narrative": "秩序碑周遭定期剥落的低阶结晶携带着门庭外溢的 L1 原初微粒。",
    "explorationFeedback": "成功回收核心秩序残片，冷却期间无法重复抽取。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-01",
    "nodeId": "node_v12_m18_legion_orders_audit",
    "title": "万帝城外（截取万帝军团增幅调令）",
    "legacyTitle": "截取万帝军团增幅调令",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "main",
    "isLegacyPreserved": true,
    "isKeyLandmark": false,
    "durationSec": 2,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_01_bastion",
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "legacy_node_m18_legion_orders_audit",
    "oneTimeRewards": {
      "copper": 1500000,
      "items": [],
      "randomStatBonusPct": 0.01,
      "plotFlags": [
        "flag_v12_m18_legion_audited"
      ],
      "preservedProductionReward": true
    },
    "narrative": "【原生产调令节点保留】截取万帝镇守城外围黑暗帝军的高阶调度玉简。",
    "explorationFeedback": "已截获军团调令并取得高原意识研究进度。",
    "activationStage": "LEGACY_ACTIVE"
  },
  {
    "displayIndex": "18-02",
    "nodeId": "node_v12_c04_m18_02",
    "title": "黑暗帝军巡守线",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m18_legion_orders_audit"
    ],
    "requiredFlags": [],
    "requiredBosses": [
      "v12_mob_core_legion_xianwang"
    ],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_mob_core_legion_xianwang"
    ],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_01_bastion",
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m18_02",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_02_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "击溃巡守城的军团诡异仙王后，你顺着暗金巡守道摸清了内城战阵的轮值规律。",
    "explorationFeedback": "军团巡守线已瓦解，取得战阵规律线索。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-03",
    "nodeId": "node_v12_m18_perimeter_seal_telemetry",
    "title": "外城封锁古阵（核心外围·封锁阵网遥测校准）",
    "legacyTitle": "核心外围 · 封锁阵网遥测校准",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "main",
    "isLegacyPreserved": true,
    "isKeyLandmark": true,
    "durationSec": 15,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m18_legion_orders_audit"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_01_bastion",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_l1_seal_matrix",
    "hiddenCategory": null,
    "settlementSourceId": "legacy_node_m18_perimeter_seal_telemetry",
    "oneTimeRewards": {
      "copper": 0,
      "items": [],
      "randomStatBonusPct": 0.01,
      "plotFlags": [
        "flag_v12_core_l1_seal_mapped"
      ],
      "preservedProductionReward": true
    },
    "narrative": "【原生产 L1 遥测节点保留】顶住侵蚀测绘封锁阵网拓扑脉络，构筑核心外围抑蚀阵列。",
    "explorationFeedback": "外城封锁阵网校准完成，获得 ev_core_l1_seal_matrix 实证与外围抑蚀减免。",
    "activationStage": "LEGACY_ACTIVE"
  },
  {
    "displayIndex": "18-04",
    "nodeId": "node_v12_c04_m18_04",
    "title": "万帝镇守中枢",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": true,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m18_perimeter_seal_telemetry"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": "puz_v12_c04_k03_bastion_array",
    "puzzleRewardPolicy": "independent",
    "linkedMainQuestId": "q_v12_ch6_01_bastion",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_order_bastion_hub",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m18_04",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_04_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "镇守中枢悬于城心高台，万帝共振的三层阵纹在此交汇。",
    "explorationFeedback": "逆向推演万帝镇守阵成功！可选削弱万帝镇守使的多层共振庇护。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-05",
    "nodeId": "node_v12_c04_m18_05",
    "title": "内城帝座",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": true,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m18_04"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_boss_core_city_warden"
    ],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_01_bastion",
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m18_05",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_05_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "内城孤寂高台上矗立着万帝镇守使的铁座——这座城的主人正静候任何试图穿城而过的来者（挑战为可选章节试炼，不阻塞 P6）。",
    "explorationFeedback": "内城帝座格局已入掌握，镇守使的共振规律不再神秘。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-06",
    "nodeId": "node_v12_c04_m18_06",
    "title": "通往十殿的古道",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m18_05"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_01_bastion",
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m18_06",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_06_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "自镇守城北门延伸出十条漆黑石阶，尽头隐约可见十座风格迥异的暗石殿堂轮廓。",
    "explorationFeedback": "通往黑暗石殿群的古道入口已标定完成。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-07",
    "nodeId": "node_v12_c04_m18_07",
    "title": "帝军残营",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m18_legion_orders_audit"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_03",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m18_07",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_07_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "万帝城隅的废弃营盘保留着黑暗帝军战前的整备器具，灶冷旗斜。",
    "explorationFeedback": "清点了帝军残营遗留甲械，找出了军团兵籍的流转方向。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-08",
    "nodeId": "node_v12_c04_m18_08",
    "title": "镇守者兵籍",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m18_07"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_04",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m18_08",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_08_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "铁柜中压着厚厚的历代镇守者兵籍，战死者的名字后方无一例外地标着“再编”而非“销号”。",
    "explorationFeedback": "兵籍线索已记录，可与纪元大祭档案拼合推演。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-09",
    "nodeId": "node_v12_c04_m18_09",
    "title": "失落的帝军旗",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m18_02"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_03",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m18_09",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_09_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "城堞裂隙里斜插着一面浸染黑血的黑暗帝军残旗，旗面暗纹与巡守线完全一致。",
    "explorationFeedback": "取下失落的帝军旗残片，完成《万帝残军》核心物证收集。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-10",
    "nodeId": "node_v12_c04_m18_10",
    "title": "纪元大祭档案",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m18_08"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": "puz_v12_c04_k04_era_roster",
    "puzzleRewardPolicy": "merged_with_host_node",
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_04",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m18_10",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_10_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "兵籍库底层密匣藏着数个纪元以来的大祭兵源统计，揭示出大祭军团冷酷的消耗性质。",
    "explorationFeedback": "纪元兵籍推演完成，揭露了万帝城守军的真实身份。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-11",
    "nodeId": "node_v12_c04_m18_11",
    "title": "镇守阵逆向推演",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m18_perimeter_seal_telemetry"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_03",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m18_11",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_11_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "对照外城封锁古阵的脉络，你在支路残碑上演算出了削弱万帝镇守使共振的共振盲点。",
    "explorationFeedback": "镇守阵逆向推演完成！结合 K03 推演可进一步压低万帝镇守使共振减伤至 4%。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-12",
    "nodeId": "node_v12_c04_m18_12",
    "title": "城墙下的帝骨",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m18_02"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": "历史见证",
    "settlementSourceId": "rew_c04_m18_12",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_12_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "城墙根部的夯土里竟砌着一排曾反抗高原秩序的仙帝骸骨，骨骼表面仍残留反叛誓纹。",
    "explorationFeedback": "见证了未载入正史的反抗帝骨，镇守城并非天生铁板一块。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-13",
    "nodeId": "node_v12_c04_m18_13",
    "title": "被封存的兵籍",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m18_08"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": "历史见证",
    "settlementSourceId": "rew_c04_m18_13",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_13_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "兵籍夹层里藏着一册被红线划绝的“异常失踪名单”，注明这些人曾在战死前斩断自身复生锚点。",
    "explorationFeedback": "发现早期修士主动斩断复生再编链路的隐秘记录。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-14",
    "nodeId": "node_v12_c04_m18_14",
    "title": "万帝城地下阵眼",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m18_11"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_order_underground_eye",
    "hiddenCategory": "战斗机制秘闻",
    "settlementSourceId": "rew_c04_m18_14",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_14_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "沿着镇守阵逆向推演指向的地下裂隙下探，一座直通镇守中枢的备用阵眼脉络显露出来。",
    "explorationFeedback": "确认了镇守城地下共振中继结构，但谨守不破坏既有权限边界的原则。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-15",
    "nodeId": "node_v12_c04_m18_15",
    "title": "镇守阵残余回收",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "repeat",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 40,
    "cooldownSec": 240,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m18_04"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m18_15",
    "oneTimeRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_15_done"
      ],
      "preservedProductionReward": false
    },
    "repeatRewards": {
      "copper": 600000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "narrative": "镇守中枢运转间隙持续析出受阵纹淬炼的 L1 污染结晶。",
    "explorationFeedback": "回收完毕，进入 240 秒稳定再析出冷却。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-16",
    "nodeId": "node_v12_c04_m18_16",
    "title": "黑金古库",
    "legacyTitle": null,
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "nodeType": "repeat",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 45,
    "cooldownSec": 300,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m18_legion_orders_audit"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m18_16",
    "oneTimeRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_16_done"
      ],
      "preservedProductionReward": false
    },
    "repeatRewards": {
      "copper": 700000,
      "items": [
        {
          "itemId": "mat_v12_core_black_gold",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "narrative": "万帝军团废弃军械库内定期回流重凝出的万帝黑金锭料。",
    "explorationFeedback": "从黑金古库采收完成，冷却计时 300 秒开启。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-01",
    "nodeId": "node_v12_m19_palaces_survey",
    "title": "十殿入口（测绘十大石殿道则差异）",
    "legacyTitle": "测绘十大石殿道则差异",
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "main",
    "isLegacyPreserved": true,
    "isKeyLandmark": false,
    "durationSec": 2,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_02_stone_palaces",
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "legacy_node_m19_palaces_survey",
    "oneTimeRewards": {
      "copper": 1500000,
      "items": [],
      "randomStatBonusPct": 0.01,
      "plotFlags": [
        "flag_v12_m19_palaces_mapped"
      ],
      "preservedProductionReward": true
    },
    "narrative": "【原生产石殿测绘节点保留】于十座黑暗石殿交汇的迎仙台测绘各殿道则指向。",
    "explorationFeedback": "十殿基础测绘完成，十座石殿与 K05 入口通道均已标定。",
    "activationStage": "LEGACY_ACTIVE"
  },
  {
    "displayIndex": "19-02",
    "nodeId": "node_v12_c04_m19_02",
    "title": "血源殿",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_boss_core_attendant_blood"
    ],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_02_stone_palaces",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_palace_blood",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_02",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_02_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "第一殿地面流淌着暗红肉息，壁刻着血肉重构的秩序法旨——血源帝侍正于此殿待战。",
    "explorationFeedback": "勘明血源殿每次有效攻击汲取生命并存在单场累计上限的血肉规律。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-03",
    "nodeId": "node_v12_c04_m19_03",
    "title": "枯寂殿",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_boss_core_attendant_wither"
    ],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_02_stone_palaces",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_palace_wither",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_03",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_03_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "第二殿草木化灰、灵脉干涸，周期性散逸枯寂场压制外来者的恢复效率。",
    "explorationFeedback": "录得枯寂殿 6 秒首触、12 秒循环的生机衰减实证。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-04",
    "nodeId": "node_v12_c04_m19_04",
    "title": "蚀道殿",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_boss_core_attendant_erosion"
    ],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_02_stone_palaces",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_palace_erosion",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_04",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_04_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "第三殿满壁道则蚀痕，每一次实质命中都会积累道则污染，6 层满盈即爆发输出压制。",
    "explorationFeedback": "掌握蚀道殿有效攻击叠层与 5 秒爆发压制的触发节律。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-05",
    "nodeId": "node_v12_c04_m19_05",
    "title": "轮灭殿",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_boss_core_attendant_cycle"
    ],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_02_stone_palaces",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_palace_cycle",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_05",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_05_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "第四殿刻着截断式轮回阵图：不同于外围无限重凝的幻想，此殿亲随仅存一次有限复生。",
    "explorationFeedback": "获得轮灭殿单次 18% HP 重凝实证及珍贵 L2 样本。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-06",
    "nodeId": "node_v12_c04_m19_06",
    "title": "虚无殿",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_boss_core_attendant_void"
    ],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_02_stone_palaces",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_palace_void",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_06",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_06_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "第五殿光影半虚半实，虚化之时道身卸力减伤，显化实体之时则攻伐大盛。",
    "explorationFeedback": "探明虚无殿每 8 秒虚实互斥轮转的战斗节奏。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-07",
    "nodeId": "node_v12_c04_m19_07",
    "title": "葬世殿",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_boss_core_attendant_burial"
    ],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_02_stone_palaces",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_palace_burial",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_07",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_07_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "第六殿镇压着历代破灭纪元的余压，积满八层压制后的下一次重击足以崩裂诸天守御。",
    "explorationFeedback": "记录葬世殿 8 层叠势替代普攻重击的高压威能规律。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-08",
    "nodeId": "node_v12_c04_m19_08",
    "title": "魂寂殿",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_boss_core_attendant_soul"
    ],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_02_stone_palaces",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_palace_soul",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_08",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_08_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "第七殿殿壁回荡着令人道心停滞的寂灭潮汐，周期压迫神魂输出。",
    "explorationFeedback": "标定魂寂殿 7 秒首触、14 秒周期的神魂输出压制规律。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-09",
    "nodeId": "node_v12_c04_m19_09",
    "title": "逆命殿",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_boss_core_attendant_reversal"
    ],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_02_stone_palaces",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_palace_reversal",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_09",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_09_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "第八殿镌刻着单向逆命星盘，亲随受创跌至 35% 生机临界时会触发一次生命回溯。",
    "explorationFeedback": "确认逆命殿 35% HP 单次阈值回溯且不清空减益的机制边界。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-10",
    "nodeId": "node_v12_c04_m19_10",
    "title": "万秽殿",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_boss_core_attendant_defilement"
    ],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_02_stone_palaces",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_palace_defilement",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_10",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_10_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "第九殿污浊原初雾气盘桓不去，每十秒向交战者注入一缕真实侵蚀。",
    "explorationFeedback": "探明万秽殿战斗侵蚀须经由玩家统一抗蚀与侵蚀规则结算的事实。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-11",
    "nodeId": "node_v12_c04_m19_11",
    "title": "归源殿",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_boss_core_attendant_origin"
    ],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_02_stone_palaces",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_palace_origin",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_11",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_11_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "第十殿深处连通高原供能管线，每隔十二秒尝试凝结一次 10% 本源护盾，单场至多两次。",
    "explorationFeedback": "掌握归源殿本源护盾不覆盖既盾、单场限两次的判定法则并取得 L2 样本。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-12",
    "nodeId": "node_v12_m19_palace_anomaly_array",
    "title": "十殿异常古阵（核心外围·石殿异常规则矢谱标定）",
    "legacyTitle": "核心外围 · 石殿异常规则矢谱标定",
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "main",
    "isLegacyPreserved": true,
    "isKeyLandmark": true,
    "durationSec": 18,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey",
      "node_v12_m18_perimeter_seal_telemetry"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": "puz_v12_c04_k05_ten_palaces_dao",
    "puzzleRewardPolicy": "merged_preserve_legacy_host_reward",
    "linkedMainQuestId": "q_v12_ch6_02_stone_palaces",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_l1_anomaly_vector",
    "hiddenCategory": null,
    "settlementSourceId": "legacy_node_m19_palace_anomaly_array",
    "oneTimeRewards": {
      "copper": 0,
      "items": [],
      "randomStatBonusPct": 0.01,
      "plotFlags": [
        "flag_v12_core_l1_anomaly_calibrated"
      ],
      "preservedProductionReward": true
    },
    "narrative": "【原生产 L1 矢谱标定节点保留】整合十大石殿道则数据与 K05 十殿道统辨识，剥离石殿对总阵的掩护。",
    "explorationFeedback": "完成核心外围 L1 闭环并可解开前七殿战术准备！",
    "activationStage": "LEGACY_ACTIVE"
  },
  {
    "displayIndex": "19-13",
    "nodeId": "node_v12_c04_m19_13",
    "title": "石殿总镇守者（意识干预破阵）",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": true,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palace_anomaly_array"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_boss_core_palace_emperor"
    ],
    "hostedPuzzleId": "puz_v12_c04_k06_consciousness_array",
    "puzzleRewardPolicy": "merged_with_host_node",
    "linkedMainQuestId": "q_v12_ch6_02_stone_palaces",
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_13",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_13_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "镇殿仙帝大殿前方悬立着聚拢十殿意识波纹的干预阵核；必须在直面镇殿仙帝之前破解 K06，方能剥离其 20% 意识增幅并掌握第八至第十殿破绽。",
    "explorationFeedback": "完成干预阵勘测（可提交 K06 破解 20% 意识增幅，并在备战后迎战始祖亲随镇殿仙帝）。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-14",
    "nodeId": "node_v12_c04_m19_14",
    "title": "血肉重构实验",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m19_02"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_05",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_14",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_14_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "血源殿偏室陈列着用黑金器皿盛放的肉身重构实验样本，记述了血源一系怎样将吞噬生机刻入本能。",
    "explorationFeedback": "取得血源重构实验手稿，看破血源汲血与有限续航的界限。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-15",
    "nodeId": "node_v12_c04_m19_15",
    "title": "道则污染记录",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m19_04"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_06",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_15",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_15_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "蚀道殿档案龛保存着各殿亲随道统异化前后的对比录，印证高原秩序如何缓慢污染大道。",
    "explorationFeedback": "整理道则污染档案，为《十殿黑暗道统》集齐前半实证。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-16",
    "nodeId": "node_v12_c04_m19_16",
    "title": "轮回残存阵图",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m19_05"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_05",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_16",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_16_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "轮灭殿暗室壁绘着半幅残缺的重凝法阵，恰恰证明亲随级的轮灭复生缺少古棺源头的持续补给。",
    "explorationFeedback": "描摹轮回残存阵图，《血肉与轮灭》两殿差异彻底明晰。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-17",
    "nodeId": "node_v12_c04_m19_17",
    "title": "十殿意识共鸣",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_07",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_17",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_17_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "十殿正中空留着面向更深处的朝拜方位，虽有十座石殿共鸣，却无一尊真正属于十大始祖本人居坐。",
    "explorationFeedback": "记录十殿共鸣朝向，完成《空置的始祖之座》全部调查目标。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-18",
    "nodeId": "node_v12_c04_m19_18",
    "title": "黑暗道统总录",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m19_17"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_06",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_18",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_18_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "十殿书库总案将十大亲随各司其职的黑暗道统汇编成册，明确界定亲随与始祖本体之别。",
    "explorationFeedback": "录成《十殿黑暗道统》总录，可于支线任务领受遗物与奖励。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-19",
    "nodeId": "node_v12_c04_m19_19",
    "title": "被封存的第十一份记录",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palace_anomaly_array"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_palace_11th_record",
    "hiddenCategory": "原初物质秘闻",
    "settlementSourceId": "rew_c04_m19_19",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_19_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "十殿典籍夹缝中滑出第十二、第十一份加密石片——曾有试图跨过十殿界限者被统合进了意识总阵。",
    "explorationFeedback": "获得第十一份封存密录，补全石殿总阵的隐秘来历。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-20",
    "nodeId": "node_v12_c04_m19_20",
    "title": "失控的亲随实验",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m19_14"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": "战斗机制秘闻",
    "settlementSourceId": "rew_c04_m19_20",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_20_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "地窖中封着半具血肉过度膨胀而自毁的试验体——证明强行无上限叠合恢复只会导致自身崩毁。",
    "explorationFeedback": "解释了为何血源与轮灭等亲随机制在世界观上必须受到严格上限约束。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-21",
    "nodeId": "node_v12_c04_m19_21",
    "title": "石殿供能源头",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m19_11"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": "原初物质秘闻",
    "settlementSourceId": "rew_c04_m19_21",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_21_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "掀开归源殿祭坛石砖，一条细如发丝却流淌着极高纯度黑暗物质微光的脉管朝向沉眠之庭蜿蜒而去。",
    "explorationFeedback": "发现十殿与 XII-20 沉眠古棺之间的直连供能管道。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-22",
    "nodeId": "node_v12_c04_m19_22",
    "title": "始祖留下的空座",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m19_13"
    ],
    "requiredFlags": [
      "flag_v12_ch6_palace_guard_cleared"
    ],
    "requiredBosses": [
      "v12_boss_core_palace_emperor"
    ],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": "历史见证",
    "settlementSourceId": "rew_c04_m19_22",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_22_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "击败镇殿仙帝后走入石殿最深处的崇高空座——十大始祖的席位空空如也，真正沉眠的本体还在十祖寂灭殿等待终局。",
    "explorationFeedback": "坐实十殿亲随与十大始祖本体的彻底隔离，十祖终战仍在更深处。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-23",
    "nodeId": "node_v12_c04_m19_23",
    "title": "黑暗道统残片",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "repeat",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 45,
    "cooldownSec": 240,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_23",
    "oneTimeRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_23_done"
      ],
      "preservedProductionReward": false
    },
    "repeatRewards": {
      "copper": 650000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "narrative": "十殿外阶散落着各殿道则碰撞凝成的黑色碎晶，可周期采集。",
    "explorationFeedback": "回收黑暗道统残片完毕，冷却 240 秒。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-24",
    "nodeId": "node_v12_c04_m19_24",
    "title": "石殿本源残余",
    "legacyTitle": null,
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "nodeType": "repeat",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 50,
    "cooldownSec": 300,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palace_anomaly_array"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m19_24",
    "oneTimeRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_24_done"
      ],
      "preservedProductionReward": false
    },
    "repeatRewards": {
      "copper": 750000,
      "items": [
        {
          "itemId": "mat_v12_core_black_gold",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "narrative": "异常古阵剥落后渗出的沉积黑金微粒，定期凝结于总坛沟槽。",
    "explorationFeedback": "石殿本源残余采集完成，进入 300 秒冷却。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-01",
    "nodeId": "node_v12_c04_m20_01",
    "title": "沉眠之庭入口",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_03_slumber_court",
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m20_01",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_01_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "沉眠之庭内灰雾浓得化不开，十具隐约庞大的黑石古棺分列十方，似死实活地吞吐微光。",
    "explorationFeedback": "完成沉眠之庭外围地形勘测，并取得一枚净世莲心露储备。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-02",
    "nodeId": "node_v12_c04_m20_02",
    "title": "万古沉眠古棺",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m20_01"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_03_slumber_court",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_coffin_shell",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m20_02",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_02_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "走近黑石古棺外廓，棺壁并非单纯石质，而是饱吸了高纯度原初物质的活性载体。",
    "explorationFeedback": "采集到表层沉眠样本（含 1 份珍贵 L2 样本），确认古棺外廓特征。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-03",
    "nodeId": "node_v12_c04_m20_03",
    "title": "血肉重凝痕迹",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m20_02"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_03_slumber_court",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_coffin_flesh",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m20_03",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_03_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "棺周地面的残灰中反复出现肉身微丝重聚的瞬息影像，这是始祖复活第一层的最直观证据。",
    "explorationFeedback": "确认肉身重构仅是复活表象并取得 1 份 L2 样本，尚需查明能量回路。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-04",
    "nodeId": "node_v12_m20_revival_circuit_study",
    "title": "古棺供能回路（破译始祖沉眠原初滋养回路）",
    "legacyTitle": "破译始祖沉眠原初滋养回路",
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "main",
    "isLegacyPreserved": true,
    "isKeyLandmark": false,
    "durationSec": 2,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [
      "node_v12_c04_m20_03"
    ],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_03_slumber_court",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_coffin_circuit",
    "hiddenCategory": null,
    "settlementSourceId": "legacy_node_m20_revival_circuit_study",
    "oneTimeRewards": {
      "copper": 1500000,
      "items": [],
      "randomStatBonusPct": 0.01,
      "plotFlags": [
        "flag_v12_revival_mechanism_cracked"
      ],
      "preservedProductionReward": true
    },
    "narrative": "【原生产复活回路节点保留】破译十座古棺底部原初物质「死亡—回流—重聚」输液脉管体系。",
    "explorationFeedback": "复活回路主线节点完成（+15% revival 权威研究），通往深剖重聚节点已敞开。",
    "activationStage": "LEGACY_ACTIVE"
  },
  {
    "displayIndex": "20-05",
    "nodeId": "node_v12_m20_coffin_reunion_dissection",
    "title": "古棺复生解构（十棺原初输液脉管与骨灰重聚剖解）",
    "legacyTitle": "始祖沉眠庭 · 十棺原初输液脉管与骨灰重聚剖解",
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "main",
    "isLegacyPreserved": true,
    "isKeyLandmark": true,
    "durationSec": 25,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m20_revival_circuit_study"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": "puz_v12_c04_k07_coffin_deconstruct",
    "puzzleRewardPolicy": "merged_preserve_legacy_host_reward",
    "linkedMainQuestId": "q_v12_ch6_03_slumber_court",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_coffin_dissection",
    "hiddenCategory": null,
    "settlementSourceId": "legacy_node_m20_coffin_reunion_dissection",
    "oneTimeRewards": {
      "copper": 0,
      "items": [],
      "randomStatBonusPct": 0.01,
      "plotFlags": [
        "flag_v12_m20_coffin_dissected"
      ],
      "preservedProductionReward": true
    },
    "narrative": "【原生产古棺深剖节点保留】顶住高压侵蚀，逐层解剖「残骸—输液脉管—意识锚点—高原主动修复」四层机制。",
    "explorationFeedback": "主线级古棺复生四层解构完成（+15% revival），K07 同步验证。",
    "activationStage": "LEGACY_ACTIVE"
  },
  {
    "displayIndex": "20-06",
    "nodeId": "node_v12_c04_m20_06",
    "title": "复生锚点总录",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": true,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m20_coffin_reunion_dissection"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_03_slumber_court",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_coffin_anchor",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m20_06",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_06_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "归纳四层古棺证据后的最终总录表明：只要高原意识与终极祭坛仍在，始祖即可凭古棺与锚点无限复活。",
    "explorationFeedback": "封存复生锚点总录（含 1 份 L2 样本），严守不在本阶段提前斩破真源的边界。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-07",
    "nodeId": "node_v12_c04_m20_07",
    "title": "残缺的重凝古棺",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m20_02"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_08",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m20_07",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_07_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "庭院边角停放着一口早已失去锚点回响的黑石空棺，虽偶尔凝聚出骨骼轮廓，却始终无法睁眼苏醒。",
    "explorationFeedback": "证实脱离意识锚定后肉身无法完成真正复活。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-08",
    "nodeId": "node_v12_c04_m20_08",
    "title": "原初物质残留",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m20_revival_circuit_study"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_09",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m20_08",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_08_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "回流回路支管旁凝结着周期性波动的原初物质残留，其脉冲节律与高原深渊同步。",
    "explorationFeedback": "测定供能脉冲节律，为 K08 原初供能回路推演备好前证。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-09",
    "nodeId": "node_v12_c04_m20_09",
    "title": "意识回归实验",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m20_coffin_reunion_dissection"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_08",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m20_09",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_09_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "观测记录中详细记述了微弱始祖残留念头如何顺着古棺铁钉锚点重新灌入重组肉身。",
    "explorationFeedback": "拔取半截失效的沉眠古棺残钉并归档实验记录。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-10",
    "nodeId": "node_v12_c04_m20_10",
    "title": "古棺供能干扰",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m20_08"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": "puz_v12_c04_k08_primordial_circuit",
    "puzzleRewardPolicy": "merged_with_host_node",
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_09",
    "researchEvidenceId": "ev_core_coffin_interrupt",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m20_10",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_10_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "顺着原初脉冲节点进行短暂局部断供实验，观察到冗余网状管线在数息间即自动绕行修复。",
    "explorationFeedback": "完成 K08 局部干扰验证并获得 1 份 L2 样本，明确冗余根源只在 XII-24 终极祭坛。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-11",
    "nodeId": "node_v12_c04_m20_11",
    "title": "无法重凝的古棺",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m20_07"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": "原初物质秘闻",
    "settlementSourceId": "rew_c04_m20_11",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_11_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "这口古棺的主人似乎早在被高原抹杀时便彻底崩毁真灵，连原初物质也无法替他重聚哪怕一丝念头。",
    "explorationFeedback": "暗合“真灵全寂则棺不能起”的深层隐秘，取得净世莲心露。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-12",
    "nodeId": "node_v12_c04_m20_12",
    "title": "被高原舍弃的残躯",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m20_03"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": "先贤遗痕",
    "settlementSourceId": "rew_c04_m20_12",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_12_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "古棺阴影外散落着未被收入棺阵的战败古皇残躯，高原意识甚至懒得将这等败者再编入队列。",
    "explorationFeedback": "揭示高原分配原初滋养资源的冷酷筛选标准。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-13",
    "nodeId": "node_v12_c04_m20_13",
    "title": "古棺深处的意识",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m20_09"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": "原初物质秘闻",
    "settlementSourceId": "rew_c04_m20_13",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_13_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "在意识回归观测的最微末频段，似乎响起了一声绝非十大始祖自身的低沉统御之音……",
    "explorationFeedback": "捕捉到深渊本体意识在古棺最底层的遥远共震并取得 1 份 L2 样本。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-14",
    "nodeId": "node_v12_c04_m20_14",
    "title": "重凝物质回收",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "repeat",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 45,
    "cooldownSec": 240,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m20_03"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m20_14",
    "oneTimeRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_14_done"
      ],
      "preservedProductionReward": false
    },
    "repeatRewards": {
      "copper": 700000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 3
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "narrative": "血肉重凝点外缘随节律逸散出大量可用于研析的 L1 污染碎片。",
    "explorationFeedback": "回收完毕，240 秒后再行收集。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-15",
    "nodeId": "node_v12_c04_m20_15",
    "title": "古棺黑金残余",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "repeat",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 50,
    "cooldownSec": 300,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m20_revival_circuit_study"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m20_15",
    "oneTimeRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_15_done"
      ],
      "preservedProductionReward": false
    },
    "repeatRewards": {
      "copper": 800000,
      "items": [
        {
          "itemId": "mat_v12_core_black_gold",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "narrative": "古棺阵台沉降下的加固黑金屑粒随时间重新聚块。",
    "explorationFeedback": "采收古棺黑金残余完成，进入 300 秒冷却。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-16",
    "nodeId": "node_v12_c04_m20_16",
    "title": "复生回路采样",
    "legacyTitle": null,
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "nodeType": "repeat",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 55,
    "cooldownSec": 300,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m20_coffin_reunion_dissection"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m20_16",
    "oneTimeRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_16_done"
      ],
      "preservedProductionReward": false
    },
    "repeatRewards": {
      "copper": 850000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "count": 1
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "narrative": "顺着脉管安全溢口取回少许 L1 样本及静神清源辅助药材（严格禁止产出 L2）。",
    "explorationFeedback": "复生回路采样完成，严格遵守零 L2 重复产出约束。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-01",
    "nodeId": "node_v12_c04_m21_01",
    "title": "意识深渊入口",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_04_consciousness_abyss",
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m21_01",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_01_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "跨入高原最深处的无光断崖，脚下不再有实质山石，唯有无数混杂记忆与秩序低语的意识深渊在翻涌。",
    "explorationFeedback": "稳定心境踏入意识深渊，储备净世莲心露 1 份以防深渊侵蚀。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-02",
    "nodeId": "node_v12_c04_m21_02",
    "title": "高原意识残响",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m21_01"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_04_consciousness_abyss",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_consciousness_echo",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m21_02",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_02_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "无数被吞噬的纪元念头混融为一体，使这片诡异高原呈现出了统筹全盘的“有灵”特质。",
    "explorationFeedback": "确认高原并非单纯死物，而是聚合历代大祭与原初规则而成的意志整体。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-03",
    "nodeId": "node_v12_m21_consciousness_spectrum",
    "title": "意识波谱观测（测绘高原朦胧意识波谱）",
    "legacyTitle": "测绘高原朦胧意识波谱",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "main",
    "isLegacyPreserved": true,
    "isKeyLandmark": false,
    "durationSec": 2,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [
      "node_v12_c04_m21_02"
    ],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_04_consciousness_abyss",
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "legacy_node_m21_consciousness_spectrum",
    "oneTimeRewards": {
      "copper": 1500000,
      "items": [],
      "randomStatBonusPct": 0.01,
      "plotFlags": [
        "flag_v12_plateau_consciousness_studied",
        "flag_v12_altar_nodes_located"
      ],
      "preservedProductionReward": true
    },
    "narrative": "【原生产意识波谱节点保留】建立高原聚合意识 20 秒三态周期（凝聚/压制/失稳）基础波谱档案。",
    "explorationFeedback": "意识波谱测绘完成（+15% consciousness 研究），解锁共振探测与 K09 推演线索。",
    "activationStage": "LEGACY_ACTIVE"
  },
  {
    "displayIndex": "21-04",
    "nodeId": "node_v12_c04_m21_04",
    "title": "原初物质共振",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": true,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m21_consciousness_spectrum"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": "puz_v12_c04_k09_consciousness_spectrum",
    "puzzleRewardPolicy": "merged_with_host_node",
    "linkedMainQuestId": "q_v12_ch6_04_consciousness_abyss",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_consciousness_resonance",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m21_04",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_04_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "在意识波谱与原初雾海交错的共振面上，20 秒三态循环的盲区显露于前——通过 K09 即可掌握应对局部意识投影之法。",
    "explorationFeedback": "完成 K09 高原意识波谱阵推演与 L2 样本回收，可在迎战深渊投影前激活战前削弱！",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-05",
    "nodeId": "node_v12_m21_deep_vein_cross_verify",
    "title": "深层意识交叉验证（核心深层·回流与沉渊双极互证）",
    "legacyTitle": "核心深层 · 回流与沉渊双极互证",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "main",
    "isLegacyPreserved": true,
    "isKeyLandmark": true,
    "durationSec": 20,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m20_revival_circuit_study",
      "node_v12_m21_consciousness_spectrum"
    ],
    "requiredFlags": [
      "flag_v12_core_l1_anomaly_calibrated"
    ],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_04_consciousness_abyss",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_l2_deep_cross_verify",
    "hiddenCategory": null,
    "settlementSourceId": "legacy_node_m21_deep_vein_cross_verify",
    "oneTimeRewards": {
      "copper": 0,
      "items": [],
      "randomStatBonusPct": 0.01,
      "plotFlags": [
        "flag_v12_core_l2_cross_verified"
      ],
      "preservedProductionReward": true
    },
    "narrative": "【原生产核心 L2 互证节点保留】将核心外围 L1 标定、沉眠古棺复活回路与高原意识波谱三方对表，锁定断脉所在。",
    "explorationFeedback": "核心深层 L2 双极互证完成！满足 P7 核心断脉研究结构前提之一。",
    "activationStage": "LEGACY_ACTIVE"
  },
  {
    "displayIndex": "21-06",
    "nodeId": "node_v12_c04_m21_06",
    "title": "局部意识投影",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "main",
    "isLegacyPreserved": false,
    "isKeyLandmark": true,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m21_deep_vein_cross_verify"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [
      "v12_boss_core_consciousness_echo"
    ],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_04_consciousness_abyss",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_consciousness_projection",
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m21_06",
    "oneTimeRewards": {
      "copper": 4500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_06_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "深渊边缘凝出了一道高原意识的局部投影（挑战属于章节重要交锋，但严守不新增 XII-22/P7 硬锁与绝不提前破坏终极本体边界）。",
    "explorationFeedback": "记下投影 8/6/6 秒三态互换特征并取得 1 份 L2 样本，直指终极祭坛之门。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-07",
    "nodeId": "node_v12_m21_severed_vein_topology",
    "title": "通往终极祭坛的路径（核心断脉区域·断脉坐标与封锁枢纽测绘）",
    "legacyTitle": "核心断脉区域 · 断脉坐标与封锁枢纽测绘",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "main",
    "isLegacyPreserved": true,
    "isKeyLandmark": true,
    "durationSec": 25,
    "cooldownSec": 0,
    "requiredAuthority": "P7",
    "requiredNodes": [
      "node_v12_m21_deep_vein_cross_verify"
    ],
    "requiredFlags": [
      "flag_v12_core_l2_cross_verified"
    ],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": "q_v12_ch6_04_consciousness_abyss",
    "linkedSideQuestId": null,
    "researchEvidenceId": "ev_core_l3_severed_vein_map",
    "hiddenCategory": null,
    "settlementSourceId": "legacy_node_m21_severed_vein_topology",
    "oneTimeRewards": {
      "copper": 0,
      "items": [],
      "randomStatBonusPct": 0.01,
      "plotFlags": [
        "flag_v12_core_l3_severed_vein_mapped"
      ],
      "preservedProductionReward": true
    },
    "narrative": "【原生产 P7 断脉测绘节点保留】在 P7 权能下定位通往终极祭坛外围的核心断脉与封锁枢纽，绝不提前触发终局破源。",
    "explorationFeedback": "断脉枢纽拓扑图录完成，CONTENT-04 核心五图圆满收束，可继续推进 CONTENT-05 终局。",
    "activationStage": "LEGACY_ACTIVE"
  },
  {
    "displayIndex": "21-08",
    "nodeId": "node_v12_c04_m21_08",
    "title": "万古纪元残梦",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m21_01"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_10",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m21_08",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_08_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "深渊表面飘荡着历代逝去文明化作的碎片梦境，记录着他们被同化前最后一次回望星海的瞬间。",
    "explorationFeedback": "收束了一段纪元残梦结晶，完成支线《万古残梦》。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-09",
    "nodeId": "node_v12_c04_m21_09",
    "title": "高原意识低语",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m21_consciousness_spectrum"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_11",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m21_09",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_09_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "低语并非言语，而是以秩序共振直接叩击元神，诱使外来仙帝放下戒备融入大祭。",
    "explorationFeedback": "抵御住了低语同化并拓印出深渊波谱残页，完成支线《高原低语》。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-10",
    "nodeId": "node_v12_c04_m21_10",
    "title": "原初波谱干扰",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m21_04"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_12",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m21_10",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_10_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "借用静心定神法则拨动共振点，短暂撕开了一条原初物质与意识波谱之间的失稳间隙。",
    "explorationFeedback": "取得失稳增益的实证规律，为 K10 交叉验证铺平道路。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-11",
    "nodeId": "node_v12_c04_m21_11",
    "title": "意识与物质边界",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "side",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 4,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m21_10"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": "puz_v12_c04_k10_cross_verify",
    "puzzleRewardPolicy": "merged_with_host_node",
    "linkedMainQuestId": null,
    "linkedSideQuestId": "q_v12_c04_side_12",
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m21_11",
    "oneTimeRewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_11_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "交叉对证原初物质、古棺复活与意识深渊波谱三界交汇点，彻底确立“高原有灵”全卷核心闭环。",
    "explorationFeedback": "完成 K10 交叉验证（可提升深渊投影失稳期承伤易伤倍率至 +30%）并取得 1 份 L2 样本！",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-12",
    "nodeId": "node_v12_c04_m21_12",
    "title": "无法解释的波谱",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m21_09"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": "原初物质秘闻",
    "settlementSourceId": "rew_c04_m21_12",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_12_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "在所有已知波谱外层，偶尔闪过一丝高于祭道认知之外的陌生余波，旋即沉入 XII-24 最深处。",
    "explorationFeedback": "为终极祭坛留下一缕未解伏笔，严格不剧透亦不越权激活终局。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-13",
    "nodeId": "node_v12_c04_m21_13",
    "title": "黑暗大祭残忆",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m21_08"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": "历史见证",
    "settlementSourceId": "rew_c04_m21_13",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_13_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "残梦最底端回放着某一纪元初起大祭之夜的天穹崩碎惨景。",
    "explorationFeedback": "记录大祭初临时的真相见证，感念先贤举刃之艰难。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-14",
    "nodeId": "node_v12_c04_m21_14",
    "title": "意识深处的空白",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m21_11"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": "先贤遗痕",
    "settlementSourceId": "rew_c04_m21_14",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_14_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "即便在庞大如渊的高原意识核心外围，依然存有一道被硬生生斩断过的空白裂口——像是一剑万古留下的永劫伤痕。",
    "explorationFeedback": "见证先贤曾真正创伤过高原意识的铁证，重燃终局希望。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-15",
    "nodeId": "node_v12_c04_m21_15",
    "title": "被抹去的原初记录",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "hidden",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 3,
    "cooldownSec": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m21_deep_vein_cross_verify"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": "原初物质秘闻",
    "settlementSourceId": "rew_c04_m21_15",
    "oneTimeRewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_15_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "从双重交叉坐标的反面抽出一枚刻意遭秩序抹除的原始试验录，附带封存完好的高纯度样本。",
    "explorationFeedback": "取得核心五图最后一份隐藏一次性 L2 样本与珍贵药露！",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-16",
    "nodeId": "node_v12_c04_m21_16",
    "title": "意识残响观测",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "repeat",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 45,
    "cooldownSec": 240,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m21_consciousness_spectrum"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m21_16",
    "oneTimeRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_16_done"
      ],
      "preservedProductionReward": false
    },
    "repeatRewards": {
      "copper": 750000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 3
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "narrative": "记录深渊边缘散逸的意识晶化碎屑。",
    "explorationFeedback": "观测回收完成，240 秒冷却计时开启。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-17",
    "nodeId": "node_v12_c04_m21_17",
    "title": "原初共振采样",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "repeat",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 50,
    "cooldownSec": 300,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m21_04"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m21_17",
    "oneTimeRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_17_done"
      ],
      "preservedProductionReward": false
    },
    "repeatRewards": {
      "copper": 850000,
      "items": [
        {
          "itemId": "mat_v12_core_black_gold",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "narrative": "在波谱共振面稳态段采收淬化成形的深渊黑金。",
    "explorationFeedback": "共振采样完成，冷却 300 秒。",
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-18",
    "nodeId": "node_v12_c04_m21_18",
    "title": "深渊物质回收",
    "legacyTitle": null,
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "nodeType": "repeat",
    "isLegacyPreserved": false,
    "isKeyLandmark": false,
    "durationSec": 55,
    "cooldownSec": 300,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m21_deep_vein_cross_verify"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "flowRecommendedNodes": [],
    "associatedBossIds": [],
    "hostedPuzzleId": null,
    "puzzleRewardPolicy": null,
    "linkedMainQuestId": null,
    "linkedSideQuestId": null,
    "researchEvidenceId": null,
    "hiddenCategory": null,
    "settlementSourceId": "rew_c04_m21_18",
    "oneTimeRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_18_done"
      ],
      "preservedProductionReward": false
    },
    "repeatRewards": {
      "copper": 950000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "count": 1
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "narrative": "沿着双极互证标注的安全回流涡旋打捞净世莲心露及 L1 样本。",
    "explorationFeedback": "深渊物质回收完毕，300 秒后再启用（重复产出严禁包含 L2）。",
    "activationStage": "IMPL-A"
  }
];
export const VOLUME12_C04_NODE_MAP: Readonly<Record<string, Volume12C04NodeConfig>> = Object.fromEntries(VOLUME12_C04_NODES.map((n) => [n.nodeId, n]));

export const VOLUME12_C04_MAIN_QUESTS: readonly Volume12C04MainQuestConfig[] = [
  {
    "questId": "q_v12_ch5_04_slumber_gate",
    "title": "始祖沉眠门庭·启封高原核心",
    "chapterTitle": "叩问高原",
    "requiredMapId": "xii_m17_ancestor_slumber_gate",
    "prereqQuestId": "q_v12_ch5_03_anlan_severed_mt",
    "requiredPlotFlags": [],
    "originalObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m17_unseal_core_gate",
        "targetName": "核验启封核心大门",
        "required": 1
      }
    ],
    "appendedObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m17_02",
        "targetName": "万古秩序碑",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m17_03",
        "targetName": "黑暗律令古阵",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m17_04",
        "targetName": "核心镇守残痕",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m17_05",
        "targetName": "通往万帝城的道路",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      }
    ],
    "implicitAuthorityNodesExplicitlyTracked": [],
    "preservedReward": {
      "copper": 45000000,
      "plotFlags": [
        "flag_v12_ch5_buffer_complete"
      ]
    },
    "compatPolicy": {
      "oldSaveClaimedOrCompletedNoRelock": true,
      "noDuplicateLegacyReward": true,
      "noIndirectP6OrP7HardLock": true,
      "noOptionalSideOrNetherworldDependency": true
    },
    "activationStage": "IMPL-A"
  },
  {
    "questId": "q_v12_ch6_01_bastion",
    "title": "高原核心·瓦解万帝镇守城",
    "chapterTitle": "万帝归寂",
    "requiredMapId": "xii_m18_myriad_emperor_bastion",
    "prereqQuestId": "q_v12_ch5_04_slumber_gate",
    "requiredPlotFlags": [],
    "originalObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m18_legion_orders_audit",
        "targetName": "截取万帝军团增幅调令",
        "required": 1
      },
      {
        "type": "kill",
        "targetId": "v12_mob_core_legion_xianwang",
        "targetName": "击败军团诡异仙王",
        "required": 2
      }
    ],
    "appendedObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m18_02",
        "targetName": "黑暗帝军巡守线",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_m18_perimeter_seal_telemetry",
        "targetName": "外城封锁古阵（核心外围·封锁阵网遥测校准）",
        "required": 1,
        "explicitAuthorityTracking": true,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m18_04",
        "targetName": "万帝镇守中枢",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m18_05",
        "targetName": "内城帝座",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m18_06",
        "targetName": "通往十殿的古道",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      }
    ],
    "implicitAuthorityNodesExplicitlyTracked": [
      {
        "nodeId": "node_v12_m18_perimeter_seal_telemetry",
        "title": "外城封锁古阵（核心外围·封锁阵网遥测校准）",
        "gatesAuthorityOrLayer": "P6 / coreProgression.layer1Completed"
      }
    ],
    "preservedReward": {
      "copper": 50000000,
      "items": [
        {
          "itemId": "mat_v12_core_black_gold",
          "count": 5
        }
      ]
    },
    "compatPolicy": {
      "oldSaveClaimedOrCompletedNoRelock": true,
      "noDuplicateLegacyReward": true,
      "noIndirectP6OrP7HardLock": true,
      "noOptionalSideOrNetherworldDependency": true
    },
    "activationStage": "IMPL-A"
  },
  {
    "questId": "q_v12_ch6_02_stone_palaces",
    "title": "黑暗石殿·清剿始祖亲随护卫",
    "chapterTitle": "十殿溯源",
    "requiredMapId": "xii_m19_dark_stone_palaces",
    "prereqQuestId": "q_v12_ch6_01_bastion",
    "requiredPlotFlags": [],
    "originalObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m19_palaces_survey",
        "targetName": "测绘十殿道则差异",
        "required": 1
      },
      {
        "type": "boss",
        "targetId": "v12_boss_core_palace_emperor",
        "targetName": "击败始祖亲随镇殿仙帝",
        "required": 1
      }
    ],
    "appendedObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m19_palace_anomaly_array",
        "targetName": "十殿异常古阵（核心外围·石殿异常规则矢谱标定）",
        "required": 1,
        "explicitAuthorityTracking": true,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m19_13",
        "targetName": "石殿总镇守者（意识干预破阵）",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      }
    ],
    "implicitAuthorityNodesExplicitlyTracked": [
      {
        "nodeId": "node_v12_m19_palace_anomaly_array",
        "title": "十殿异常古阵（核心外围·石殿异常规则矢谱标定）",
        "gatesAuthorityOrLayer": "P6 / coreProgression.layer1Completed"
      }
    ],
    "preservedReward": {
      "copper": 65000000,
      "items": [
        {
          "itemId": "eq_v12_t3_void_step_greaves",
          "count": 1
        }
      ]
    },
    "compatPolicy": {
      "oldSaveClaimedOrCompletedNoRelock": true,
      "noDuplicateLegacyReward": true,
      "noIndirectP6OrP7HardLock": true,
      "noOptionalSideOrNetherworldDependency": true
    },
    "activationStage": "IMPL-A"
  },
  {
    "questId": "q_v12_ch6_03_slumber_court",
    "title": "始祖沉眠庭·破解复活滋养回路",
    "chapterTitle": "古棺不灭",
    "requiredMapId": "xii_m20_ancestor_slumber_court",
    "prereqQuestId": "q_v12_ch6_02_stone_palaces",
    "requiredPlotFlags": [],
    "originalObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m20_revival_circuit_study",
        "targetName": "破译沉眠原初滋养回路",
        "required": 1
      }
    ],
    "appendedObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m20_01",
        "targetName": "沉眠之庭入口",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m20_02",
        "targetName": "万古沉眠古棺",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m20_03",
        "targetName": "血肉重凝痕迹",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_m20_coffin_reunion_dissection",
        "targetName": "古棺复生解构（十棺原初输液脉管与骨灰重聚剖解）",
        "required": 1,
        "explicitAuthorityTracking": true,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m20_06",
        "targetName": "复生锚点总录",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      }
    ],
    "implicitAuthorityNodesExplicitlyTracked": [
      {
        "nodeId": "node_v12_m20_coffin_reunion_dissection",
        "title": "古棺复生解构（十棺原初输液脉管与骨灰重聚剖解）",
        "gatesAuthorityOrLayer": "P7 / revival+L2_deep"
      }
    ],
    "preservedReward": {
      "copper": 80000000,
      "plotFlags": [
        "flag_v12_revival_research_done"
      ]
    },
    "compatPolicy": {
      "oldSaveClaimedOrCompletedNoRelock": true,
      "noDuplicateLegacyReward": true,
      "noIndirectP6OrP7HardLock": true,
      "noOptionalSideOrNetherworldDependency": true
    },
    "activationStage": "IMPL-A"
  },
  {
    "questId": "q_v12_ch6_04_consciousness_abyss",
    "title": "高原深渊·洞悉聚合意识本源",
    "chapterTitle": "高原有灵",
    "requiredMapId": "xii_m21_plateau_consciousness_abyss",
    "prereqQuestId": "q_v12_ch6_03_slumber_court",
    "requiredPlotFlags": [],
    "originalObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m21_consciousness_spectrum",
        "targetName": "测绘高原意识波谱",
        "required": 1
      }
    ],
    "appendedObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m21_01",
        "targetName": "意识深渊入口",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m21_02",
        "targetName": "高原意识残响",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m21_04",
        "targetName": "原初物质共振",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_m21_deep_vein_cross_verify",
        "targetName": "深层意识交叉验证（核心深层·回流与沉渊双极互证）",
        "required": 1,
        "explicitAuthorityTracking": true,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m21_06",
        "targetName": "局部意识投影",
        "required": 1,
        "explicitAuthorityTracking": false,
        "doesNotAlterLegacyClaimEligibilityForCompletedSaves": true
      }
    ],
    "implicitAuthorityNodesExplicitlyTracked": [
      {
        "nodeId": "node_v12_m21_deep_vein_cross_verify",
        "title": "深层意识交叉验证（核心深层·回流与沉渊双极互证）",
        "gatesAuthorityOrLayer": "P7 / revival+L2_deep"
      }
    ],
    "preservedReward": {
      "copper": 100000000,
      "plotFlags": [
        "flag_v12_ch6_core_complete"
      ]
    },
    "compatPolicy": {
      "oldSaveClaimedOrCompletedNoRelock": true,
      "noDuplicateLegacyReward": true,
      "noIndirectP6OrP7HardLock": true,
      "noOptionalSideOrNetherworldDependency": true
    },
    "activationStage": "IMPL-A"
  },
  {
    "questId": "q_v12_ch6_05_severed_vein_survey",
    "title": "高原核心 · 断脉坐标与封锁枢纽定标",
    "chapterTitle": "高原有灵 · 核心断脉定标",
    "requiredMapId": "xii_m21_plateau_consciousness_abyss",
    "prereqQuestId": "q_v12_ch6_04_consciousness_abyss",
    "requiredPlotFlags": [
      "flag_v12_core_l2_cross_verified"
    ],
    "originalObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m21_severed_vein_topology",
        "targetName": "完成核心断脉坐标测绘",
        "required": 1
      }
    ],
    "appendedObjectives": [],
    "implicitAuthorityNodesExplicitlyTracked": [],
    "preservedReward": {
      "copper": 0,
      "plotFlags": [
        "flag_v12_core_l3_survey_archived"
      ]
    },
    "compatPolicy": {
      "oldSaveClaimedOrCompletedNoRelock": true,
      "noDuplicateLegacyReward": true,
      "noIndirectP6OrP7HardLock": true,
      "noOptionalSideOrNetherworldDependency": true
    },
    "activationStage": "IMPL-A"
  }
];
export const VOLUME12_C04_MAIN_QUEST_MAP: Readonly<Record<string, Volume12C04MainQuestConfig>> = Object.fromEntries(VOLUME12_C04_MAIN_QUESTS.map((q) => [q.questId, q]));

export const VOLUME12_C04_CHAPTER_CHALLENGES: readonly Volume12C04ChapterChallengeConfig[] = [
  {
    "challengeId": "chg_v12_c04_city_warden",
    "category": "optional_bastion_challenge",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "name": "万帝镇守使 · 城心试炼",
    "targetMonsterIds": [
      "v12_boss_core_city_warden"
    ],
    "requiredCount": 1,
    "blocksMainQuestClaim": false,
    "blocksAuthorityUpgrade": false,
    "gatesXii22": false,
    "linkedOptionalPrep": [
      "puz_v12_c04_k03_bastion_array",
      "q_v12_c04_side_03"
    ],
    "activationStage": "IMPL-B"
  },
  {
    "challengeId": "chg_v12_c04_ten_palaces",
    "category": "ten_palaces_chapter_challenge",
    "mapId": "xii_m19_dark_stone_palaces",
    "name": "黑暗十殿亲随 · 逐殿溯源挑战",
    "targetMonsterIds": [
      "v12_boss_core_attendant_blood",
      "v12_boss_core_attendant_wither",
      "v12_boss_core_attendant_erosion",
      "v12_boss_core_attendant_cycle",
      "v12_boss_core_attendant_void",
      "v12_boss_core_attendant_burial",
      "v12_boss_core_attendant_soul",
      "v12_boss_core_attendant_reversal",
      "v12_boss_core_attendant_defilement",
      "v12_boss_core_attendant_origin"
    ],
    "requiredPerMonsterCount": 1,
    "blocksMainQuestClaim": false,
    "blocksPalaceEmperorChallenge": false,
    "blocksAuthorityUpgrade": false,
    "gatesXii22": false,
    "usedByTitleUnlock": "title_v12_c04_emperor_tracer",
    "countsForTenAncestorsKill": false,
    "activationStage": "IMPL-B"
  },
  {
    "challengeId": "chg_v12_c04_consciousness_echo",
    "category": "abyss_echo_chapter_challenge",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "name": "高原意识 · 深渊投影挑战",
    "targetMonsterIds": [
      "v12_boss_core_consciousness_echo"
    ],
    "requiredCount": 1,
    "blocksMainQuestClaim": false,
    "blocksAuthorityUpgrade": false,
    "gatesXii22": false,
    "doesNotGrantP8OrEndgameResearch": true,
    "activationStage": "IMPL-B"
  }
];
export const VOLUME12_C04_CHAPTER_CHALLENGE_MAP: Readonly<Record<string, Volume12C04ChapterChallengeConfig>> = Object.fromEntries(VOLUME12_C04_CHAPTER_CHALLENGES.map((c) => [c.challengeId, c]));

export const VOLUME12_C04_SIDE_QUESTS: readonly Volume12C04SideQuestConfig[] = [
  {
    "questId": "q_v12_c04_side_01",
    "key": "S01",
    "title": "无名帝者",
    "type": "side",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "minAuthority": "P4",
    "giverNpcId": "npc_v12_plateau_envoy",
    "settlementSourceId": "rew_q_v12_c04_side_01",
    "description": "追查核心门庭内端坐化道的无名镇守者生前编号与失落记忆，在抹名秩序下还原一段真名残响。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P4",
      "requiredPlotFlags": [
        "flag_v12_ten_fiends_all_cleared",
        "flag_v12_jidao_anlan_defeated"
      ],
      "doesNotDependOnOtherSideQuests": true
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m17_06",
        "targetName": "无名镇守者",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m17_07",
        "targetName": "破碎的帝者铭牌",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 6000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 4
        }
      ],
      "relicId": "relic_xii_c04_01",
      "relicName": "无名帝者铭牌",
      "completionFlag": "flag_v12_c04_side_01_cleared"
    },
    "decouplingRule": "严禁作为主线任务、P4–P10 权能或 XII-22 准入条件。",
    "activationStage": "IMPL-A",
    "relicActivationStage": "IMPL-C"
  },
  {
    "questId": "q_v12_c04_side_02",
    "key": "S02",
    "title": "秩序之外",
    "type": "side",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "mapCode": "XII-17",
    "minAuthority": "P4",
    "giverNpcId": "npc_v12_plateau_envoy",
    "settlementSourceId": "rew_q_v12_c04_side_02",
    "description": "拓印核心门庭角落里未被新规完全抹净的高原旧日律令断章，比对门庭秩序形成前后的变化。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P4",
      "requiredPlotFlags": [
        "flag_v12_ten_fiends_all_cleared",
        "flag_v12_jidao_anlan_defeated"
      ],
      "doesNotDependOnOtherSideQuests": true
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m17_08",
        "targetName": "高原旧日律令",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 6000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "relicId": "relic_xii_c04_02",
      "relicName": "破碎律令碑片",
      "completionFlag": "flag_v12_c04_side_02_cleared"
    },
    "decouplingRule": "严禁作为主线任务、P4–P10 权能或 XII-22 准入条件。",
    "activationStage": "IMPL-A",
    "relicActivationStage": "IMPL-C"
  },
  {
    "questId": "q_v12_c04_side_03",
    "key": "S03",
    "title": "万帝残军",
    "type": "side",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "minAuthority": "P5",
    "giverNpcId": "npc_v12_plateau_envoy",
    "settlementSourceId": "rew_q_v12_c04_side_03",
    "description": "深入帝军残营、拾取失落残旗并完成镇守阵逆向推演；可配合 K03 进一步削弱万帝镇守使共振。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P5",
      "requiredPlotFlags": [],
      "doesNotDependOnOtherSideQuests": true
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m18_07",
        "targetName": "帝军残营",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m18_09",
        "targetName": "失落的帝军旗",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m18_11",
        "targetName": "镇守阵逆向推演",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 6000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "relicId": "relic_xii_c04_03",
      "relicName": "黑暗帝军残旗",
      "completionFlag": "flag_v12_c04_side_03_cleared"
    },
    "decouplingRule": "严禁作为主线任务、P4–P10 权能或 XII-22 准入条件。",
    "activationStage": "IMPL-A",
    "relicActivationStage": "IMPL-C"
  },
  {
    "questId": "q_v12_c04_side_04",
    "key": "S04",
    "title": "被遗忘的纪元",
    "type": "side",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "mapCode": "XII-18",
    "minAuthority": "P5",
    "giverNpcId": "npc_v12_plateau_envoy",
    "settlementSourceId": "rew_q_v12_c04_side_04",
    "description": "翻检镇守者兵籍与纪元大祭密档，查明无数次大祭征召背后被掩盖的真相。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P5",
      "requiredPlotFlags": [],
      "doesNotDependOnOtherSideQuests": true
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m18_08",
        "targetName": "镇守者兵籍",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m18_10",
        "targetName": "纪元大祭档案",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 6000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "relicId": "relic_xii_c04_04",
      "relicName": "失落纪元兵籍",
      "completionFlag": "flag_v12_c04_side_04_cleared"
    },
    "decouplingRule": "严禁作为主线任务、P4–P10 权能或 XII-22 准入条件。",
    "activationStage": "IMPL-A",
    "relicActivationStage": "IMPL-C"
  },
  {
    "questId": "q_v12_c04_side_05",
    "key": "S05",
    "title": "血肉与轮灭",
    "type": "side",
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "minAuthority": "P5",
    "giverNpcId": "npc_v12_plateau_envoy",
    "settlementSourceId": "rew_q_v12_c04_side_05",
    "description": "比对血源殿血肉重构实验与轮灭殿残存阵图，辨清亲随级续航与始祖真复生的界限。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P5",
      "requiredPlotFlags": [],
      "doesNotDependOnOtherSideQuests": true
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m19_14",
        "targetName": "血肉重构实验",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m19_16",
        "targetName": "轮回残存阵图",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 6000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "relicId": "relic_xii_c04_05",
      "relicName": "血源重构残卷",
      "completionFlag": "flag_v12_c04_side_05_cleared"
    },
    "decouplingRule": "严禁作为主线任务、P4–P10 权能或 XII-22 准入条件。",
    "activationStage": "IMPL-A",
    "relicActivationStage": "IMPL-C"
  },
  {
    "questId": "q_v12_c04_side_06",
    "key": "S06",
    "title": "十殿黑暗道统",
    "type": "side",
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "minAuthority": "P5",
    "giverNpcId": "npc_v12_plateau_envoy",
    "settlementSourceId": "rew_q_v12_c04_side_06",
    "description": "汇集道则污染记录与十殿总录，建档十大石殿道统在原初秩序下的系统性异化。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P5",
      "requiredPlotFlags": [],
      "doesNotDependOnOtherSideQuests": true
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m19_15",
        "targetName": "道则污染记录",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m19_18",
        "targetName": "黑暗道统总录",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 6000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "relicId": "relic_xii_c04_06",
      "relicName": "十殿道统残册",
      "completionFlag": "flag_v12_c04_side_06_cleared"
    },
    "decouplingRule": "严禁作为主线任务、P4–P10 权能或 XII-22 准入条件。",
    "activationStage": "IMPL-A",
    "relicActivationStage": "IMPL-C"
  },
  {
    "questId": "q_v12_c04_side_07",
    "key": "S07",
    "title": "空置的始祖之座",
    "type": "side",
    "mapId": "xii_m19_dark_stone_palaces",
    "mapCode": "XII-19",
    "minAuthority": "P5",
    "giverNpcId": "npc_v12_plateau_envoy",
    "settlementSourceId": "rew_q_v12_c04_side_07",
    "description": "探察十殿虚悬崇拜的核心方位，查明此处为何虽设十殿却无始祖亲临。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P5",
      "requiredPlotFlags": [],
      "doesNotDependOnOtherSideQuests": true
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m19_17",
        "targetName": "十殿意识共鸣",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 6000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "relicId": "relic_xii_c04_07",
      "relicName": "无主石殿印记",
      "completionFlag": "flag_v12_c04_side_07_cleared"
    },
    "decouplingRule": "严禁作为主线任务、P4–P10 权能或 XII-22 准入条件。",
    "activationStage": "IMPL-A",
    "relicActivationStage": "IMPL-C"
  },
  {
    "questId": "q_v12_c04_side_08",
    "key": "S08",
    "title": "不再醒来的古棺",
    "type": "side",
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "minAuthority": "P6",
    "giverNpcId": "npc_v12_plateau_envoy",
    "settlementSourceId": "rew_q_v12_c04_side_08",
    "description": "查验庭院角落里失去意识锚定的黑石空棺，验证无锚不成复生的核心原理。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P6",
      "requiredPlotFlags": [],
      "doesNotDependOnOtherSideQuests": true
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m20_07",
        "targetName": "残缺的重凝古棺",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m20_09",
        "targetName": "意识回归实验",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 6000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "relicId": "relic_xii_c04_08",
      "relicName": "沉眠古棺残钉",
      "completionFlag": "flag_v12_c04_side_08_cleared"
    },
    "decouplingRule": "严禁作为主线任务、P4–P10 权能或 XII-22 准入条件。",
    "activationStage": "IMPL-A",
    "relicActivationStage": "IMPL-C"
  },
  {
    "questId": "q_v12_c04_side_09",
    "key": "S09",
    "title": "复生之外的死亡",
    "type": "side",
    "mapId": "xii_m20_ancestor_slumber_court",
    "mapCode": "XII-20",
    "minAuthority": "P6",
    "giverNpcId": "npc_v12_plateau_envoy",
    "settlementSourceId": "rew_q_v12_c04_side_09",
    "description": "测定古棺支路原初脉冲并进行局部断供实验，看清冗余回流网的全貌。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P6",
      "requiredPlotFlags": [],
      "doesNotDependOnOtherSideQuests": true
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m20_08",
        "targetName": "原初物质残留",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m20_10",
        "targetName": "古棺供能干扰",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 6000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "relicId": "relic_xii_c04_09",
      "relicName": "断裂复生锚片",
      "completionFlag": "flag_v12_c04_side_09_cleared"
    },
    "decouplingRule": "严禁作为主线任务、P4–P10 权能或 XII-22 准入条件。",
    "activationStage": "IMPL-A",
    "relicActivationStage": "IMPL-C"
  },
  {
    "questId": "q_v12_c04_side_10",
    "key": "S10",
    "title": "万古残梦",
    "type": "side",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "minAuthority": "P6",
    "giverNpcId": "npc_v12_plateau_envoy",
    "settlementSourceId": "rew_q_v12_c04_side_10",
    "description": "打捞沉渊浮荡的旧纪元梦境残晶，记住那些在高原吞噬下仍未完全熄灭的文明火光。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P6",
      "requiredPlotFlags": [],
      "doesNotDependOnOtherSideQuests": true
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m21_08",
        "targetName": "万古纪元残梦",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 6000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "relicId": "relic_xii_c04_10",
      "relicName": "纪元意识残晶",
      "completionFlag": "flag_v12_c04_side_10_cleared"
    },
    "decouplingRule": "严禁作为主线任务、P4–P10 权能或 XII-22 准入条件。",
    "activationStage": "IMPL-A",
    "relicActivationStage": "IMPL-C"
  },
  {
    "questId": "q_v12_c04_side_11",
    "key": "S11",
    "title": "高原低语",
    "type": "side",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "minAuthority": "P6",
    "giverNpcId": "npc_v12_plateau_envoy",
    "settlementSourceId": "rew_q_v12_c04_side_11",
    "description": "直面深渊中直叩元神的高原低语，拓印下非人亦非灵的混乱频谱残页。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P6",
      "requiredPlotFlags": [],
      "doesNotDependOnOtherSideQuests": true
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m21_09",
        "targetName": "高原意识低语",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 6000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "relicId": "relic_xii_c04_11",
      "relicName": "深渊波谱残页",
      "completionFlag": "flag_v12_c04_side_11_cleared"
    },
    "decouplingRule": "严禁作为主线任务、P4–P10 权能或 XII-22 准入条件。",
    "activationStage": "IMPL-A",
    "relicActivationStage": "IMPL-C"
  },
  {
    "questId": "q_v12_c04_side_12",
    "key": "S12",
    "title": "原初之外",
    "type": "side",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "mapCode": "XII-21",
    "minAuthority": "P6",
    "giverNpcId": "npc_v12_plateau_envoy",
    "settlementSourceId": "rew_q_v12_c04_side_12",
    "description": "撕开原初波谱与物质边界的瞬间裂缝完成 K10 交叉验证，为迎战深渊投影铺平最后的弱点认知。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P6",
      "requiredPlotFlags": [],
      "doesNotDependOnOtherSideQuests": true
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_c04_m21_10",
        "targetName": "原初波谱干扰",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_c04_m21_11",
        "targetName": "意识与物质边界",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 6000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        }
      ],
      "relicId": "relic_xii_c04_12",
      "relicName": "原初共振印记",
      "completionFlag": "flag_v12_c04_side_12_cleared"
    },
    "decouplingRule": "严禁作为主线任务、P4–P10 权能或 XII-22 准入条件。",
    "activationStage": "IMPL-A",
    "relicActivationStage": "IMPL-C"
  }
];
export const VOLUME12_C04_SIDE_QUEST_MAP: Readonly<Record<string, Volume12C04SideQuestConfig>> = Object.fromEntries(VOLUME12_C04_SIDE_QUESTS.map((q) => [q.questId, q]));

export const VOLUME12_C04_PUZZLES: readonly Volume12C04PuzzleConfig[] = [
  {
    "puzzleId": "puz_v12_c04_k01_triple_order",
    "key": "K01",
    "title": "K01 三重秩序验证",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "category": "main",
    "hostNodeId": "node_v12_c04_m17_03",
    "requiredNodeId": "node_v12_c04_m17_02",
    "rewardMode": "merged_with_host_node",
    "settlementSourceId": "rew_c04_m17_03",
    "preservesLegacyHostReward": false,
    "completionFlag": "flag_v12_c04_puz_k01_cleared",
    "partialPrepThreshold": null,
    "grantsPrep": [],
    "stages": [
      {
        "stageId": "K01-1",
        "prompt": "17-01 万古秩序碑揭示门庭镇守者的残余力量究竟受何物牵引？",
        "options": [
          {
            "optionId": "K01-1_opt_1",
            "index": 0,
            "text": "各自宗门秘术"
          },
          {
            "optionId": "K01-1_opt_2",
            "index": 1,
            "text": "无形的高原秩序意志"
          },
          {
            "optionId": "K01-1_opt_3",
            "index": 2,
            "text": "古地府残印"
          },
          {
            "optionId": "K01-1_opt_4",
            "index": 3,
            "text": "十凶血脉余威"
          }
        ],
        "correctIndex": 1,
        "answerOptionId": "K01-1_opt_2",
        "evidenceNodeId": "node_v12_c04_m17_02",
        "evidenceHint": "线索来自 17-01 万古秩序碑",
        "correctFeedback": "准确识别：残余力量仍受高原秩序牵引。",
        "wrongFeedback": "请回顾 17-01 万古秩序碑的记录。"
      },
      {
        "stageId": "K01-2",
        "prompt": "核心门庭内的黑暗律令古阵（17-02）在能量流向上呈现何种特征？",
        "options": [
          {
            "optionId": "K01-2_opt_1",
            "index": 0,
            "text": "单向自内向外供能并维持外围封锁"
          },
          {
            "optionId": "K01-2_opt_2",
            "index": 1,
            "text": "完全静止无流动"
          },
          {
            "optionId": "K01-2_opt_3",
            "index": 2,
            "text": "随机向虚空溢散"
          },
          {
            "optionId": "K01-2_opt_4",
            "index": 3,
            "text": "只吸收玩家灵力"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K01-2_opt_1",
        "evidenceNodeId": "node_v12_c04_m17_03",
        "evidenceHint": "线索来自 17-01 万古秩序碑与 17-02 黑暗律令古阵",
        "correctFeedback": "准确判断：古阵由高原深处向门庭单向供能。",
        "wrongFeedback": "注意古阵纹路的流向起点在高原深处。"
      },
      {
        "stageId": "K01-3",
        "prompt": "完成三重秩序验证后，对核心门庭的首要判断是？",
        "options": [
          {
            "optionId": "K01-3_opt_1",
            "index": 0,
            "text": "此地由纯粹野生凶兽统治"
          },
          {
            "optionId": "K01-3_opt_2",
            "index": 1,
            "text": "存在独立于个体生灵之外的统一秩序"
          },
          {
            "optionId": "K01-3_opt_3",
            "index": 2,
            "text": "门庭已彻底废弃"
          },
          {
            "optionId": "K01-3_opt_4",
            "index": 3,
            "text": "可在此直接终结十大始祖"
          }
        ],
        "correctIndex": 1,
        "answerOptionId": "K01-3_opt_2",
        "evidenceNodeId": "node_v12_c04_m17_03",
        "evidenceHint": "线索来自前两阶段秩序验证",
        "correctFeedback": "验证通过：核心门庭存在统一秩序，可继续迈向启封通道。",
        "wrongFeedback": "尚未构成独立统治结论，请结合前两步。"
      }
    ],
    "stagesCount": 3,
    "hostDisplayIndex": "17-02",
    "requiredDisplayIndex": "17-01",
    "requiredBossesOnHost": [],
    "activationStage": "IMPL-A"
  },
  {
    "puzzleId": "puz_v12_c04_k02_nameless_memory",
    "key": "K02",
    "title": "K02 失名者的记忆",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "category": "side",
    "hostNodeId": "node_v12_c04_m17_07",
    "requiredNodeId": "node_v12_c04_m17_06",
    "rewardMode": "merged_with_host_node",
    "settlementSourceId": "rew_c04_m17_07",
    "preservesLegacyHostReward": false,
    "completionFlag": "flag_v12_c04_puz_k02_cleared",
    "partialPrepThreshold": null,
    "grantsPrep": [],
    "stages": [
      {
        "stageId": "K02-1",
        "prompt": "无名镇守者失去自我意识前，最先被秩序抹除的是什么？",
        "options": [
          {
            "optionId": "K02-1_opt_1",
            "index": 0,
            "text": "肉身境界"
          },
          {
            "optionId": "K02-1_opt_2",
            "index": 1,
            "text": "姓名与归属印记"
          },
          {
            "optionId": "K02-1_opt_3",
            "index": 2,
            "text": "手中兵器"
          },
          {
            "optionId": "K02-1_opt_4",
            "index": 3,
            "text": "寿元记录"
          }
        ],
        "correctIndex": 1,
        "answerOptionId": "K02-1_opt_2",
        "evidenceNodeId": "node_v12_c04_m17_06",
        "evidenceHint": "线索来自 17-06 无名镇守者",
        "correctFeedback": "正确：姓名与归属印记最先被秩序抹平。",
        "wrongFeedback": "请检查 17-06 镇守者肩甲上的空缺铭文位置。"
      },
      {
        "stageId": "K02-2",
        "prompt": "破碎的帝者铭牌背面刻着哪一纪元的编号残痕？",
        "options": [
          {
            "optionId": "K02-2_opt_1",
            "index": 0,
            "text": "乱古末期巡守序列"
          },
          {
            "optionId": "K02-2_opt_2",
            "index": 1,
            "text": "荒古初年农桑历"
          },
          {
            "optionId": "K02-2_opt_3",
            "index": 2,
            "text": "凡尘武道纪"
          },
          {
            "optionId": "K02-2_opt_4",
            "index": 3,
            "text": "未来空白纪"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K02-2_opt_1",
        "evidenceNodeId": "node_v12_c04_m17_07",
        "evidenceHint": "线索来自 17-06 与 17-07",
        "correctFeedback": "正确：属于乱古末期的巡守序列。",
        "wrongFeedback": "铭牌纹路带有乱古末期巡守编码特征。"
      },
      {
        "stageId": "K02-3",
        "prompt": "失名者残存的微弱意识在消散前传递了什么警示？",
        "options": [
          {
            "optionId": "K02-3_opt_1",
            "index": 0,
            "text": "不要靠近十祖殿"
          },
          {
            "optionId": "K02-3_opt_2",
            "index": 1,
            "text": "不要相信高原的沉默，它在记录一切"
          },
          {
            "optionId": "K02-3_opt_3",
            "index": 2,
            "text": "立刻返回下界"
          },
          {
            "optionId": "K02-3_opt_4",
            "index": 3,
            "text": "黑金可无限吞噬"
          }
        ],
        "correctIndex": 1,
        "answerOptionId": "K02-3_opt_2",
        "evidenceNodeId": "node_v12_c04_m17_07",
        "evidenceHint": "线索来自前两步拼接的铭牌残响",
        "correctFeedback": "完成拼合：高原的沉默本身就在记录与同化。",
        "wrongFeedback": "再仔细辨认铭牌中残留的最后一段音节。"
      }
    ],
    "stagesCount": 3,
    "hostDisplayIndex": "17-07",
    "requiredDisplayIndex": "17-06",
    "requiredBossesOnHost": [],
    "activationStage": "IMPL-A"
  },
  {
    "puzzleId": "puz_v12_c04_k03_bastion_array",
    "key": "K03",
    "title": "K03 万帝镇守阵",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "category": "main",
    "hostNodeId": "node_v12_c04_m18_04",
    "requiredNodeId": "node_v12_m18_perimeter_seal_telemetry",
    "rewardMode": "independent",
    "settlementSourceId": "rew_c04_puz_k03",
    "preservesLegacyHostReward": false,
    "completionFlag": "flag_v12_c04_puz_k03_cleared",
    "partialPrepThreshold": null,
    "grantsPrep": [
      "flag_v12_c04_puz_k03_cleared",
      "flag_v12_c04_prep_city_warden_k03"
    ],
    "stages": [
      {
        "stageId": "K03-1",
        "prompt": "万帝镇守使在未受干扰的初始状态下，依靠几层城心共振获得护持？",
        "options": [
          {
            "optionId": "K03-1_opt_1",
            "index": 0,
            "text": "三层共振（攻击+36%、额外减伤24%）"
          },
          {
            "optionId": "K03-1_opt_2",
            "index": 1,
            "text": "五层无限回血共振"
          },
          {
            "optionId": "K03-1_opt_3",
            "index": 2,
            "text": "一层护盾每5秒脉冲"
          },
          {
            "optionId": "K03-1_opt_4",
            "index": 3,
            "text": "完全没有任何共振"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K03-1_opt_1",
        "evidenceNodeId": "node_v12_m18_perimeter_seal_telemetry",
        "evidenceHint": "线索来自 18-03 外城封锁古阵遥测",
        "correctFeedback": "正确：万帝镇守使无准备时持有 3 层共振（攻击+36%、额外减伤24%）。",
        "wrongFeedback": "注意 18-03 遥测数据表明城心共振共有三层基座。"
      },
      {
        "stageId": "K03-2",
        "prompt": "为何外城古阵（18-03）能持续向内城帝座输送共振减伤？",
        "options": [
          {
            "optionId": "K03-2_opt_1",
            "index": 0,
            "text": "中枢节点与外城封锁纹网保持同频串联"
          },
          {
            "optionId": "K03-2_opt_2",
            "index": 1,
            "text": "镇守使半血后能无限召唤援军"
          },
          {
            "optionId": "K03-2_opt_3",
            "index": 2,
            "text": "靠下界修士自动上供"
          },
          {
            "optionId": "K03-2_opt_4",
            "index": 3,
            "text": "由古地府幽门直供"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K03-2_opt_1",
        "evidenceNodeId": "node_v12_m18_legion_orders_audit",
        "evidenceHint": "线索来自 18-01 军团调令与 18-03 封锁阵网",
        "correctFeedback": "正确：共振依靠外城与中枢节点的同频串联维持，而非半血额外脉冲或召唤。",
        "wrongFeedback": "万帝镇守城并不存在召唤怪或半血额外脉冲，重点在阵网串联。"
      },
      {
        "stageId": "K03-3",
        "prompt": "在万帝镇守中枢（18-04）拆除共振串联后，镇守使的状态会如何缩减？",
        "options": [
          {
            "optionId": "K03-3_opt_1",
            "index": 0,
            "text": "立即从 3 层降至仅剩 1 层共振（攻击+12%、减伤8%）"
          },
          {
            "optionId": "K03-3_opt_2",
            "index": 1,
            "text": "立即死亡跳过战斗"
          },
          {
            "optionId": "K03-3_opt_3",
            "index": 2,
            "text": "共振层数会在战斗中自行恢复回 3 层"
          },
          {
            "optionId": "K03-3_opt_4",
            "index": 3,
            "text": "直接关闭 P6 权限门槛"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K03-3_opt_1",
        "evidenceNodeId": "node_v12_c04_m18_04",
        "evidenceHint": "线索来自 18-04 中枢阵眼拆解观测",
        "correctFeedback": "正确：完成 K03 后仅剩 1 层共振（攻击+12%、减伤8%），且战中不会回充。",
        "wrongFeedback": "拆除后仅留核心本体 1 层护持，不会跳过战斗也不允许恢复层数。"
      },
      {
        "stageId": "K03-4",
        "prompt": "若在完成 K03 的同时，还完成了支线《万帝残军》（含 18-11 逆向推演），额外收益是什么？",
        "options": [
          {
            "optionId": "K03-4_opt_1",
            "index": 0,
            "text": "进一步将这 1 层共振的额外减伤由 8% 降至 4%（攻击仍为+12%）"
          },
          {
            "optionId": "K03-4_opt_2",
            "index": 1,
            "text": "使镇守使变成十大始祖之一"
          },
          {
            "optionId": "K03-4_opt_3",
            "index": 2,
            "text": "将万帝镇守使改为 P6 主线强制击杀门槛"
          },
          {
            "optionId": "K03-4_opt_4",
            "index": 3,
            "text": "永久开启 XII-24"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K03-4_opt_1",
        "evidenceNodeId": "node_v12_c04_m18_04",
        "evidenceHint": "线索来自 K03 前三步推演与万帝阵网结构",
        "correctFeedback": "推演成功！解锁 K03 战前共振削弱，并独立结算 rew_c04_puz_k03 奖励（镇守使仍为可选挑战）。",
        "wrongFeedback": "支线逆向推演只进一步削弱共振减伤至 4%，不改变镇守使的可选定位。"
      }
    ],
    "stagesCount": 4,
    "hostDisplayIndex": "18-04",
    "requiredDisplayIndex": "18-03",
    "requiredBossesOnHost": [],
    "activationStage": "IMPL-A"
  },
  {
    "puzzleId": "puz_v12_c04_k04_era_roster",
    "key": "K04",
    "title": "K04 纪元兵籍推演",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "category": "side",
    "hostNodeId": "node_v12_c04_m18_10",
    "requiredNodeId": "node_v12_c04_m18_08",
    "rewardMode": "merged_with_host_node",
    "settlementSourceId": "rew_c04_m18_10",
    "preservesLegacyHostReward": false,
    "completionFlag": "flag_v12_c04_puz_k04_cleared",
    "partialPrepThreshold": null,
    "grantsPrep": [],
    "note": "CFG-E明确裁决：K04属于XII-18支线世界观档案推演，不承担XII-19十殿任何战前准备职能。",
    "stages": [
      {
        "stageId": "K04-1",
        "prompt": "镇守者兵籍中反复出现的“调令印记”与何处调令同源？",
        "options": [
          {
            "optionId": "K04-1_opt_1",
            "index": 0,
            "text": "18-01 截取的万帝军团增幅调令"
          },
          {
            "optionId": "K04-1_opt_2",
            "index": 1,
            "text": "下界宗门令牌"
          },
          {
            "optionId": "K04-1_opt_3",
            "index": 2,
            "text": "古地府船票"
          },
          {
            "optionId": "K04-1_opt_4",
            "index": 3,
            "text": "普通黑金矿石"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K04-1_opt_1",
        "evidenceNodeId": "node_v12_c04_m18_08",
        "evidenceHint": "线索来自 18-01 调令与 18-08 镇守者兵籍",
        "correctFeedback": "正确：与 18-01 军团增幅调令同源。",
        "wrongFeedback": "请对比 18-01 调令玉简上的暗纹印记。"
      },
      {
        "stageId": "K04-2",
        "prompt": "历代大祭征召的帝军在战死后，兵籍并未销号，而是流向何处？",
        "options": [
          {
            "optionId": "K04-2_opt_1",
            "index": 0,
            "text": "彻底化道消散"
          },
          {
            "optionId": "K04-2_opt_2",
            "index": 1,
            "text": "转入重凝与复生序列等待再编"
          },
          {
            "optionId": "K04-2_opt_3",
            "index": 2,
            "text": "归还各自故土"
          },
          {
            "optionId": "K04-2_opt_4",
            "index": 3,
            "text": "存入黑金矿脉"
          }
        ],
        "correctIndex": 1,
        "answerOptionId": "K04-2_opt_2",
        "evidenceNodeId": "node_v12_c04_m18_08",
        "evidenceHint": "线索来自 18-07 帝军残营与 18-08 兵籍",
        "correctFeedback": "正确：战死帝军进入复生再编序列，与十殿准备分属不同体系。",
        "wrongFeedback": "兵籍末栏的灰色批注提示他们仍在再编队列中。"
      },
      {
        "stageId": "K04-3",
        "prompt": "兵籍总册末尾的密文指出了大祭军团的真正性质是？",
        "options": [
          {
            "optionId": "K04-3_opt_1",
            "index": 0,
            "text": "受高原秩序调度的消耗性卫戍军团"
          },
          {
            "optionId": "K04-3_opt_2",
            "index": 1,
            "text": "自由意志联盟"
          },
          {
            "optionId": "K04-3_opt_3",
            "index": 2,
            "text": "十凶直属部众"
          },
          {
            "optionId": "K04-3_opt_4",
            "index": 3,
            "text": "可替代十大始祖的主力"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K04-3_opt_1",
        "evidenceNodeId": "node_v12_c04_m18_10",
        "evidenceHint": "线索来自前两步兵籍核对",
        "correctFeedback": "推演完毕：《被遗忘的纪元》核心真相确认。",
        "wrongFeedback": "结合调令同源与复生再编特征再作判断。"
      }
    ],
    "stagesCount": 3,
    "hostDisplayIndex": "18-10",
    "requiredDisplayIndex": "18-08",
    "requiredBossesOnHost": [],
    "activationStage": "IMPL-A"
  },
  {
    "puzzleId": "puz_v12_c04_k05_ten_palaces_dao",
    "key": "K05",
    "title": "K05 十殿道统辨识",
    "mapId": "xii_m19_dark_stone_palaces",
    "category": "main",
    "hostNodeId": "node_v12_m19_palace_anomaly_array",
    "requiredNodeId": "node_v12_m19_palaces_survey",
    "rewardMode": "merged_with_host_node",
    "settlementSourceId": "legacy_node_m19_palace_anomaly_array",
    "preservesLegacyHostReward": true,
    "completionFlag": "flag_v12_c04_puz_k05_cleared",
    "partialPrepThreshold": 2,
    "partialCompletionFlag": "flag_v12_c04_puz_k05_partial_2",
    "grantsPrepOnPartial2": [
      "flag_v12_c04_prep_attendant_blood",
      "flag_v12_c04_prep_attendant_wither",
      "flag_v12_c04_prep_attendant_erosion"
    ],
    "grantsPrepOnFull": [
      "flag_v12_c04_prep_attendant_cycle",
      "flag_v12_c04_prep_attendant_void",
      "flag_v12_c04_prep_attendant_burial",
      "flag_v12_c04_prep_attendant_soul"
    ],
    "stages": [
      {
        "stageId": "K05-1",
        "prompt": "第一至第三殿中，【血源殿】【枯寂殿】【蚀道殿】各自的正式法则机理是？",
        "options": [
          {
            "optionId": "K05-1_opt_1",
            "index": 0,
            "text": "血源有效攻击回血0.8%(总上限20%)、枯寂12s降玩家恢复35%、蚀道6层触发5s输出-25%"
          },
          {
            "optionId": "K05-1_opt_2",
            "index": 1,
            "text": "全都是无限复生且每次攻击加永久属性"
          },
          {
            "optionId": "K05-1_opt_3",
            "index": 2,
            "text": "闪避也能叠层，且枯寂永久锁死恢复"
          },
          {
            "optionId": "K05-1_opt_4",
            "index": 3,
            "text": "只提高铜钱掉落而不影响战斗"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K05-1_opt_1",
        "evidenceNodeId": "node_v12_m19_palaces_survey",
        "evidenceHint": "线索来自 19-01 十殿入口测绘与 19-02..04 外壁观测",
        "correctFeedback": "辨识准确！前三殿各自独立成律，前 2 阶段通过已可解开第 1–3 殿战前准备。",
        "wrongFeedback": "注意前三殿分别对应有效攻回血（总上限20%）、周期降疗与6层输出压制。"
      },
      {
        "stageId": "K05-2",
        "prompt": "十殿之中【唯一】拥有有限复生机制的石殿与其复生规则是？",
        "options": [
          {
            "optionId": "K05-2_opt_1",
            "index": 0,
            "text": "仅【轮灭殿】拥有1次有限复生（恢复18%HP、重凝2秒，无额外护盾；准备后恢复10%HP）"
          },
          {
            "optionId": "K05-2_opt_2",
            "index": 1,
            "text": "十殿全部接入外围 R0–R4 通用复生模板"
          },
          {
            "optionId": "K05-2_opt_3",
            "index": 2,
            "text": "轮灭殿复生后自带 25% 护盾并可无限复活"
          },
          {
            "optionId": "K05-2_opt_4",
            "index": 3,
            "text": "只有虚无殿拥有有限复生"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K05-2_opt_1",
        "evidenceNodeId": "node_v12_m19_palaces_survey",
        "evidenceHint": "线索来自 19-01 与十殿复生隔离测绘（完成第2阶段即可解锁第1–3殿准备）",
        "correctFeedback": "准确无误！仅轮灭殿具备 1 次无盾有限复生（已解锁前3殿战术准备）。",
        "wrongFeedback": "除轮灭殿外其余九殿均严禁接入有限复生，且轮灭无额外护盾。"
      },
      {
        "stageId": "K05-3",
        "prompt": "【虚无帝侍】的【虚实交替】按何种规律运行？",
        "options": [
          {
            "optionId": "K05-3_opt_1",
            "index": 0,
            "text": "开战先入虚化，每8秒在虚化(减伤30%)与实体(攻击+20%)间互斥切换"
          },
          {
            "optionId": "K05-3_opt_2",
            "index": 1,
            "text": "受击即打断重置计时，半血永久无敌"
          },
          {
            "optionId": "K05-3_opt_3",
            "index": 2,
            "text": "65% 与 30% 血量时固定加 30% 闪避"
          },
          {
            "optionId": "K05-3_opt_4",
            "index": 3,
            "text": "虚实两态可同时叠加生效"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K05-3_opt_1",
        "evidenceNodeId": "node_v12_m19_palaces_survey",
        "evidenceHint": "线索来自 19-01 测绘与第五殿法则读数",
        "correctFeedback": "正确：虚实各 8 秒互斥切换，虚化减伤 30%（准备后 20%）、实体攻+20%。",
        "wrongFeedback": "虚无帝侍并非受血线锁触发，而是固定 8 秒虚实交替。"
      },
      {
        "stageId": "K05-4",
        "prompt": "【葬世殿】（8层×1.6倍替代普攻）与【蚀道殿】（6层压制）共同遵循什么计数规则？",
        "options": [
          {
            "optionId": "K05-4_opt_1",
            "index": 0,
            "text": "仅Boss主动有效攻击造成正数HP伤害计数，多段按1次计；闪避、零伤、反伤与环境侵蚀不计入"
          },
          {
            "optionId": "K05-4_opt_2",
            "index": 1,
            "text": "玩家主动攻击与反伤也帮 Boss 叠层"
          },
          {
            "optionId": "K05-4_opt_3",
            "index": 2,
            "text": "每次替攻都会额外再插入一次免费攻击事件"
          },
          {
            "optionId": "K05-4_opt_4",
            "index": 3,
            "text": "环境侵蚀每跳均算作有效攻击"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K05-4_opt_1",
        "evidenceNodeId": "node_v12_m19_palace_anomaly_array",
        "evidenceHint": "线索来自 CONTENT-03 复用有效攻击统一定义与 19-12 标定",
        "correctFeedback": "正确：严格复用统一有效攻击定义，特殊重击仅替换普攻不另插事件。",
        "wrongFeedback": "闪避、零伤害、反伤和环境侵蚀均不纳入有效攻击计数。"
      },
      {
        "stageId": "K05-5",
        "prompt": "【魂寂帝侍】（每14s使玩家输出-30%）在通过 K05 全部准备后会有何削弱？且十殿整体地位如何？",
        "options": [
          {
            "optionId": "K05-5_opt_1",
            "index": 0,
            "text": "魂寂压制持续时间由6秒降至4秒；第4至第7殿准备全部就绪，十殿亲随均不计入十祖击杀"
          },
          {
            "optionId": "K05-5_opt_2",
            "index": 1,
            "text": "十殿亲随击败即视同击杀十大始祖本体"
          },
          {
            "optionId": "K05-5_opt_3",
            "index": 2,
            "text": "K05 会同步改写 P6 主线门坎并直接授 P8"
          },
          {
            "optionId": "K05-5_opt_4",
            "index": 3,
            "text": "魂寂殿从此完全不再触发任何机制"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K05-5_opt_1",
        "evidenceNodeId": "node_v12_m19_palace_anomaly_array",
        "evidenceHint": "线索来自 19-12 矢谱标定总案",
        "correctFeedback": "K05 全部 5 阶段辨识完成！第 1–7 殿战前准备均已合法就绪（保留原 19-12 历史奖励不变）。",
        "wrongFeedback": "K05 完成全部阶段解锁前7殿准备，第八至第十殿准备由 K06 解锁。"
      }
    ],
    "stagesCount": 5,
    "hostDisplayIndex": "19-12",
    "requiredDisplayIndex": "19-01",
    "requiredBossesOnHost": [],
    "activationStage": "IMPL-A"
  },
  {
    "puzzleId": "puz_v12_c04_k06_consciousness_array",
    "key": "K06",
    "title": "K06 石殿意识干预阵",
    "mapId": "xii_m19_dark_stone_palaces",
    "category": "main",
    "hostNodeId": "node_v12_c04_m19_13",
    "requiredNodeId": "node_v12_m19_palace_anomaly_array",
    "rewardMode": "merged_with_host_node",
    "settlementSourceId": "rew_c04_m19_13",
    "preservesLegacyHostReward": false,
    "completionFlag": "flag_v12_c04_puz_k06_cleared",
    "partialPrepThreshold": 2,
    "partialCompletionFlag": "flag_v12_c04_puz_k06_partial_2",
    "grantsPrepOnPartial2": [
      "flag_v12_c04_palace_study_partial"
    ],
    "grantsPrepOnFull": [
      "flag_v12_c04_puz_k06_cleared",
      "flag_v12_c04_prep_attendant_reversal",
      "flag_v12_c04_prep_attendant_defilement",
      "flag_v12_c04_prep_attendant_origin"
    ],
    "note": "CFG-E修复：19-13宿主不再依赖palace_emperor击杀，玩家可在迎战镇殿仙帝及8-10殿之前合法解开K06！",
    "stages": [
      {
        "stageId": "K06-1",
        "prompt": "始祖亲随镇殿仙帝的 20% 意识增幅（ATK×1.20、承伤×1/1.20）源于何处？如何解除？",
        "options": [
          {
            "optionId": "K06-1_opt_1",
            "index": 0,
            "text": "源自石殿上空汇聚的意识干预阵，需在迎战镇殿仙帝前于 19-13 拆解此阵"
          },
          {
            "optionId": "K06-1_opt_2",
            "index": 1,
            "text": "必须在击杀镇殿仙帝之后才能解开干预阵"
          },
          {
            "optionId": "K06-1_opt_3",
            "index": 2,
            "text": "是镇殿仙帝 60%/30% 双盾阶段生成的永久机制"
          },
          {
            "optionId": "K06-1_opt_4",
            "index": 3,
            "text": "源于玩家自身的铜钱消耗量"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K06-1_opt_1",
        "evidenceNodeId": "node_v12_m19_palace_anomaly_array",
        "evidenceHint": "线索来自 19-12 矢谱标定（战前破阵原则）",
        "correctFeedback": "正确！先破阵、后迎战，且生产镇殿仙帝并不存在虚假 60%/30% 双护盾阶段。",
        "wrongFeedback": "战前准备绝不应倒置在 Boss 击杀之后，镇殿仙帝在生产中无 phases 护盾阶段。"
      },
      {
        "stageId": "K06-2",
        "prompt": "攻破 K06 至少前 2 阶段干预节点后，镇殿仙帝与第八至第十殿会发生什么变化？",
        "options": [
          {
            "optionId": "K06-2_opt_1",
            "index": 0,
            "text": "镇殿仙帝意识增幅先削弱至 ATK×1.10、承伤×1/1.10（前2阶段即可生效）"
          },
          {
            "optionId": "K06-2_opt_2",
            "index": 1,
            "text": "镇殿仙帝基础HP从 8.0e27 变为 1.0"
          },
          {
            "optionId": "K06-2_opt_3",
            "index": 2,
            "text": "直接跳开第8–10殿与主线任务 q_v12_ch6_02"
          },
          {
            "optionId": "K06-2_opt_4",
            "index": 3,
            "text": "导致已完成 q_v12_ch6_02 的旧档被回锁"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K06-2_opt_1",
        "evidenceNodeId": "node_v12_c04_m19_13",
        "evidenceHint": "线索来自 19-13 干预阵外环节点（完成本阶段即降低镇殿仙帝增幅至1.10倍）",
        "correctFeedback": "阶段削弱就绪：镇殿仙帝增幅降为 ×1.10，不篡改基础 HP 与旧档完成态。",
        "wrongFeedback": "干预阵按 1.20 → 1.10 → 1.00 分两档削弱攻防增幅，不改基础 HP。"
      },
      {
        "stageId": "K06-3",
        "prompt": "第八殿【逆命】、第九殿【万秽】与第十殿【归源】在高原核心干预下分别遵循什么规则？",
        "options": [
          {
            "optionId": "K06-3_opt_1",
            "index": 0,
            "text": "逆命35%HP一次性回血15%、万秽每10s注1.8基础侵蚀(进权威入口)、归源每12s检10%盾最多2次(不覆盖既盾)"
          },
          {
            "optionId": "K06-3_opt_2",
            "index": 1,
            "text": "逆命每次掉血都无限回满，万秽绕过抗蚀上限0.85，归源每次都覆盖刷新既盾"
          },
          {
            "optionId": "K06-3_opt_3",
            "index": 2,
            "text": "三殿都拥有无限次数有限复生"
          },
          {
            "optionId": "K06-3_opt_4",
            "index": 3,
            "text": "归源殿每1秒生成一个 50% 护盾"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K06-3_opt_1",
        "evidenceNodeId": "node_v12_m19_palace_anomaly_array",
        "evidenceHint": "线索来自 19-12 异常规则矢谱与权威侵蚀入口规范",
        "correctFeedback": "准确洞察深三殿机制！再破最后一道共振枢纽即可解锁此三殿的战前削弱。",
        "wrongFeedback": "注意逆命单场限1次、万秽须走统一抗蚀入口、归源有盾则跳过不耗次不覆盖。"
      },
      {
        "stageId": "K06-4",
        "prompt": "彻底切断石殿意识干预阵后，收获的全部战前准备成果是？",
        "options": [
          {
            "optionId": "K06-4_opt_1",
            "index": 0,
            "text": "镇殿仙帝归于×1.00标准属性，同时解锁第8–10殿准备（逆命8% / 万秽0.9 / 归源7%盾）"
          },
          {
            "optionId": "K06-4_opt_2",
            "index": 1,
            "text": "立即视为已击杀镇殿仙帝并跳过主线战斗"
          },
          {
            "optionId": "K06-4_opt_3",
            "index": 2,
            "text": "额外永久增加主角全属性 20%"
          },
          {
            "optionId": "K06-4_opt_4",
            "index": 3,
            "text": "使 K06 变成进入 XII-20 的强制硬锁机关"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K06-4_opt_1",
        "evidenceNodeId": "node_v12_c04_m19_13",
        "evidenceHint": "线索来自前三步干预阵拆解总录",
        "correctFeedback": "K06 彻底破阵！镇殿仙帝增幅归零，第八至第十殿战前削弱全部合法开启（可选备战，不增主线硬锁）。",
        "wrongFeedback": "K06 剥离增幅并提供8–10殿准备，仍须正面击败镇殿仙帝且不改变主线既有门坎。"
      }
    ],
    "stagesCount": 4,
    "hostDisplayIndex": "19-13",
    "requiredDisplayIndex": "19-12",
    "requiredBossesOnHost": [],
    "activationStage": "IMPL-A"
  },
  {
    "puzzleId": "puz_v12_c04_k07_coffin_deconstruct",
    "key": "K07",
    "title": "K07 古棺复生解构",
    "mapId": "xii_m20_ancestor_slumber_court",
    "category": "main",
    "hostNodeId": "node_v12_m20_coffin_reunion_dissection",
    "requiredNodeId": "node_v12_m20_revival_circuit_study",
    "rewardMode": "merged_with_host_node",
    "settlementSourceId": "legacy_node_m20_coffin_reunion_dissection",
    "preservesLegacyHostReward": true,
    "completionFlag": "flag_v12_c04_puz_k07_cleared",
    "partialPrepThreshold": null,
    "grantsPrep": [],
    "stages": [
      {
        "stageId": "K07-1",
        "prompt": "古棺四层研究的第一层观察表明，始祖复活是否仅靠肉身重凝？",
        "options": [
          {
            "optionId": "K07-1_opt_1",
            "index": 0,
            "text": "是，只要肉身拼回即可苏醒"
          },
          {
            "optionId": "K07-1_opt_2",
            "index": 1,
            "text": "否，肉身重构只是表层载体"
          },
          {
            "optionId": "K07-1_opt_3",
            "index": 2,
            "text": "仅靠铜钱即可完成复活"
          },
          {
            "optionId": "K07-1_opt_4",
            "index": 3,
            "text": "不需要任何载体与物质"
          }
        ],
        "correctIndex": 1,
        "answerOptionId": "K07-1_opt_2",
        "evidenceNodeId": "node_v12_m20_revival_circuit_study",
        "evidenceHint": "线索来自 20-04 古棺供能回路与 20-02/20-03 重凝前置痕迹",
        "correctFeedback": "正确：肉身并非唯一复活条件。",
        "wrongFeedback": "20-03 与空棺痕迹都证明仅有肉身重聚无法真正苏醒。"
      },
      {
        "stageId": "K07-2",
        "prompt": "第二层分析确认，古棺内部维持重凝活性的核心物质供给是？",
        "options": [
          {
            "optionId": "K07-2_opt_1",
            "index": 0,
            "text": "普通下界黑铁"
          },
          {
            "optionId": "K07-2_opt_2",
            "index": 1,
            "text": "原初物质供能回路"
          },
          {
            "optionId": "K07-2_opt_3",
            "index": 2,
            "text": "下界灵泉"
          },
          {
            "optionId": "K07-2_opt_4",
            "index": 3,
            "text": "凡俗丹药"
          }
        ],
        "correctIndex": 1,
        "answerOptionId": "K07-2_opt_2",
        "evidenceNodeId": "node_v12_m20_revival_circuit_study",
        "evidenceHint": "线索来自 20-04 古棺供能回路",
        "correctFeedback": "正确：原初物质持续供能维持重凝。",
        "wrongFeedback": "20-04 测绘了古棺底部的原初输液脉管。"
      },
      {
        "stageId": "K07-3",
        "prompt": "第三层对比发现，若缺失何物，即便原初物质充足也无法完成始祖复生？",
        "options": [
          {
            "optionId": "K07-3_opt_1",
            "index": 0,
            "text": "始祖意识残留与复生锚点"
          },
          {
            "optionId": "K07-3_opt_2",
            "index": 1,
            "text": "十殿亲随陪同在侧"
          },
          {
            "optionId": "K07-3_opt_3",
            "index": 2,
            "text": "门庭铭牌"
          },
          {
            "optionId": "K07-3_opt_4",
            "index": 3,
            "text": "纪念称号"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K07-3_opt_1",
        "evidenceNodeId": "node_v12_m20_coffin_reunion_dissection",
        "evidenceHint": "线索来自 20-05 剖解实证",
        "correctFeedback": "正确：复活必须依赖意识锚定。",
        "wrongFeedback": "“意识与复生锚点”是第三层的核心结论。"
      },
      {
        "stageId": "K07-4",
        "prompt": "第四层短暂干扰局部供能时，观测到了什么深层现象？",
        "options": [
          {
            "optionId": "K07-4_opt_1",
            "index": 0,
            "text": "古棺立刻永久碎裂、十大始祖原地身陨"
          },
          {
            "optionId": "K07-4_opt_2",
            "index": 1,
            "text": "高原主动调动深层力量进行修复"
          },
          {
            "optionId": "K07-4_opt_3",
            "index": 2,
            "text": "什么都没发生"
          },
          {
            "optionId": "K07-4_opt_4",
            "index": 3,
            "text": "直接跳过 XII-22/23 触发真结局"
          }
        ],
        "correctIndex": 1,
        "answerOptionId": "K07-4_opt_2",
        "evidenceNodeId": "node_v12_m20_coffin_reunion_dissection",
        "evidenceHint": "线索来自 20-05 四层深剖全记录",
        "correctFeedback": "解构完成！实证高原存在主动修复行为（严守不在本阶段提前永久破坏根基边界）。",
        "wrongFeedback": "此时只能局部观察并验证高原主动修复机制，不可提前终结始祖。"
      }
    ],
    "stagesCount": 4,
    "hostDisplayIndex": "20-05",
    "requiredDisplayIndex": "20-04",
    "requiredBossesOnHost": [],
    "activationStage": "IMPL-A"
  },
  {
    "puzzleId": "puz_v12_c04_k08_primordial_circuit",
    "key": "K08",
    "title": "K08 原初供能回路",
    "mapId": "xii_m20_ancestor_slumber_court",
    "category": "side",
    "hostNodeId": "node_v12_c04_m20_10",
    "requiredNodeId": "node_v12_c04_m20_08",
    "rewardMode": "merged_with_host_node",
    "settlementSourceId": "rew_c04_m20_10",
    "preservesLegacyHostReward": false,
    "completionFlag": "flag_v12_c04_puz_k08_cleared",
    "partialPrepThreshold": null,
    "grantsPrep": [],
    "stages": [
      {
        "stageId": "K08-1",
        "prompt": "古棺供能回路中的原初物质脉冲呈现何种周期特征？",
        "options": [
          {
            "optionId": "K08-1_opt_1",
            "index": 0,
            "text": "受深渊意识调控的节律脉冲"
          },
          {
            "optionId": "K08-1_opt_2",
            "index": 1,
            "text": "完全无序的乱流"
          },
          {
            "optionId": "K08-1_opt_3",
            "index": 2,
            "text": "每秒翻倍"
          },
          {
            "optionId": "K08-1_opt_4",
            "index": 3,
            "text": "仅在特定称号下流动"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K08-1_opt_1",
        "evidenceNodeId": "node_v12_c04_m20_08",
        "evidenceHint": "线索来自 20-08 原初物质残留测定",
        "correctFeedback": "正确：脉冲节律与深渊意识同频。",
        "wrongFeedback": "观察 20-08 残留样本的节律波纹即可判断。"
      },
      {
        "stageId": "K08-2",
        "prompt": "短暂截断一条支路供能后，系统为何能迅速绕行恢复？",
        "options": [
          {
            "optionId": "K08-2_opt_1",
            "index": 0,
            "text": "回路呈多节点冗余网状结构"
          },
          {
            "optionId": "K08-2_opt_2",
            "index": 1,
            "text": "存在隐藏的第四百分比研究轨"
          },
          {
            "optionId": "K08-2_opt_3",
            "index": 2,
            "text": "玩家操作失误"
          },
          {
            "optionId": "K08-2_opt_4",
            "index": 3,
            "text": "古棺自行瞬移"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K08-2_opt_1",
        "evidenceNodeId": "node_v12_c04_m20_08",
        "evidenceHint": "线索来自 20-08 与 K08-1",
        "correctFeedback": "正确：冗余网状结构使局部断供无法根除复活。",
        "wrongFeedback": "这也是为何必须等至 XII-24 终极祭坛方能彻底破源。"
      },
      {
        "stageId": "K08-3",
        "prompt": "局部供能干扰实验在现阶段的最大价值是？",
        "options": [
          {
            "optionId": "K08-3_opt_1",
            "index": 0,
            "text": "为后续 XII-24 破源提供回路拓扑参数与L2研究实证"
          },
          {
            "optionId": "K08-3_opt_2",
            "index": 1,
            "text": "提前永久击杀十大始祖"
          },
          {
            "optionId": "K08-3_opt_3",
            "index": 2,
            "text": "将全卷 L2 需求由 199 清零"
          },
          {
            "optionId": "K08-3_opt_4",
            "index": 3,
            "text": "解锁无限免费 L2 刷取"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K08-3_opt_1",
        "evidenceNodeId": "node_v12_c04_m20_10",
        "evidenceHint": "线索来自 20-10 局部干扰实测",
        "correctFeedback": "推导完成！归档局部回路干扰实证。",
        "wrongFeedback": "全卷 L2 需求 199 保持不变，现阶段仅为认知与实证积累。"
      }
    ],
    "stagesCount": 3,
    "hostDisplayIndex": "20-10",
    "requiredDisplayIndex": "20-08",
    "requiredBossesOnHost": [],
    "activationStage": "IMPL-A"
  },
  {
    "puzzleId": "puz_v12_c04_k09_consciousness_spectrum",
    "key": "K09",
    "title": "K09 高原意识波谱",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "category": "main",
    "hostNodeId": "node_v12_c04_m21_04",
    "requiredNodeId": "node_v12_m21_consciousness_spectrum",
    "rewardMode": "merged_with_host_node",
    "settlementSourceId": "rew_c04_m21_04",
    "preservesLegacyHostReward": false,
    "completionFlag": "flag_v12_c04_puz_k09_cleared",
    "partialPrepThreshold": null,
    "grantsPrep": [
      "flag_v12_c04_puz_k09_cleared",
      "flag_v12_c04_prep_echo_k09"
    ],
    "stages": [
      {
        "stageId": "K09-1",
        "prompt": "深渊投影在 20 秒三态互斥循环中，最先进入的 0–8 秒阶段是？",
        "options": [
          {
            "optionId": "K09-1_opt_1",
            "index": 0,
            "text": "意识凝聚（Boss减伤35%，准备后降至20%）"
          },
          {
            "optionId": "K09-1_opt_2",
            "index": 1,
            "text": "意识失稳（Boss承伤提高）"
          },
          {
            "optionId": "K09-1_opt_3",
            "index": 2,
            "text": "意识彻底消散"
          },
          {
            "optionId": "K09-1_opt_4",
            "index": 3,
            "text": "无限回血态"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K09-1_opt_1",
        "evidenceNodeId": "node_v12_m21_consciousness_spectrum",
        "evidenceHint": "线索来自 21-03 意识波谱观测",
        "correctFeedback": "正确：0–8 秒为意识凝聚稳定期。",
        "wrongFeedback": "循环顺序严格为：凝聚(0-8s) → 压制(8-14s) → 失稳(14-20s)。"
      },
      {
        "stageId": "K09-2",
        "prompt": "投影进入 8–14 秒【意识压制】窗口时，会伴随什么具体效果？",
        "options": [
          {
            "optionId": "K09-2_opt_1",
            "index": 0,
            "text": "玩家输出降低25%(准备后15%)并在每次进入时附加2.5(准备后1.5)基础侵蚀"
          },
          {
            "optionId": "K09-2_opt_2",
            "index": 1,
            "text": "三态叠加同时生效"
          },
          {
            "optionId": "K09-2_opt_3",
            "index": 2,
            "text": "直接清零玩家修为"
          },
          {
            "optionId": "K09-2_opt_4",
            "index": 3,
            "text": "立即跳转 XII-24"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K09-2_opt_1",
        "evidenceNodeId": "node_v12_m21_consciousness_spectrum",
        "evidenceHint": "线索来自 21-03 波谱压制频段特征",
        "correctFeedback": "正确：每次进入压制期都会附带一次有限基础侵蚀（经由权威入口结算）。",
        "wrongFeedback": "注意三态严格互斥，且侵蚀只在每次进入压制窗口时附加 1 次。"
      },
      {
        "stageId": "K09-3",
        "prompt": "深渊投影进入 14–20 秒【意识失稳】窗口时呈现什么特性？",
        "options": [
          {
            "optionId": "K09-3_opt_1",
            "index": 0,
            "text": "凝聚与压制退去，Boss 承伤提高 20%（若另破 K10 可进一步提高至 30%）"
          },
          {
            "optionId": "K09-3_opt_2",
            "index": 1,
            "text": "Boss 变为无敌不可命中"
          },
          {
            "optionId": "K09-3_opt_3",
            "index": 2,
            "text": "仅在此阶段可获得 P8 权能"
          },
          {
            "optionId": "K09-3_opt_4",
            "index": 3,
            "text": "重置整场战斗计时"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K09-3_opt_1",
        "evidenceNodeId": "node_v12_c04_m21_04",
        "evidenceHint": "线索来自 21-04 原初共振观测",
        "correctFeedback": "正确：失稳期解除减伤并提供易伤机会窗；K09 与 K10 准备效果独立叠加。",
        "wrongFeedback": "失稳期是 14–20 秒的 Boss 易伤窗口，不授予任何 P8 或终局权限。"
      },
      {
        "stageId": "K09-4",
        "prompt": "攻破深渊投影后，对高原意识本体与终局边界的正确认知是？",
        "options": [
          {
            "optionId": "K09-4_opt_1",
            "index": 0,
            "text": "仅检验了局部投影干扰法门，本体仍在 XII-24 终极祭坛"
          },
          {
            "optionId": "K09-4_opt_2",
            "index": 1,
            "text": "高原意识已被彻底消灭，直接进入真结局"
          },
          {
            "optionId": "K09-4_opt_3",
            "index": 2,
            "text": "已提前摧毁古棺复活根基"
          },
          {
            "optionId": "K09-4_opt_4",
            "index": 3,
            "text": "可直接跳过 XII-22/23"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K09-4_opt_1",
        "evidenceNodeId": "node_v12_c04_m21_04",
        "evidenceHint": "线索来自前三步波谱推演",
        "correctFeedback": "K09 验证通过！获得深渊投影【凝聚与压制削弱】准备（可在 21-06 迎战前生效，绝不写 XII-24）。",
        "wrongFeedback": "深渊投影绝非高原意识本体，严守 XII-22/23/24 终局边界。"
      }
    ],
    "stagesCount": 4,
    "hostDisplayIndex": "21-04",
    "requiredDisplayIndex": "21-03",
    "requiredBossesOnHost": [],
    "activationStage": "IMPL-A"
  },
  {
    "puzzleId": "puz_v12_c04_k10_cross_verify",
    "key": "K10",
    "title": "K10 原初物质交叉验证",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "category": "side",
    "hostNodeId": "node_v12_c04_m21_11",
    "requiredNodeId": "node_v12_c04_m21_10",
    "rewardMode": "merged_with_host_node",
    "settlementSourceId": "rew_c04_m21_11",
    "preservesLegacyHostReward": false,
    "completionFlag": "flag_v12_c04_puz_k10_cleared",
    "partialPrepThreshold": null,
    "grantsPrep": [
      "flag_v12_c04_puz_k10_cleared",
      "flag_v12_c04_prep_echo_k10"
    ],
    "stages": [
      {
        "stageId": "K10-1",
        "prompt": "在生产权威体系中，原初污染分析与高原意识波谱由哪两条主轨承载？",
        "options": [
          {
            "optionId": "K10-1_opt_1",
            "index": 0,
            "text": "primordialPct 与 consciousnessPct（复核 revivalPct 共计三系）"
          },
          {
            "optionId": "K10-1_opt_2",
            "index": 1,
            "text": "一条全新的第四百分比研究轨"
          },
          {
            "optionId": "K10-1_opt_3",
            "index": 2,
            "text": "仅靠铜钱总量判定"
          },
          {
            "optionId": "K10-1_opt_4",
            "index": 3,
            "text": "靠遗物成就取代"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K10-1_opt_1",
        "evidenceNodeId": "node_v12_c04_m21_10",
        "evidenceHint": "线索来自 21-04 与 21-10 研究对表",
        "correctFeedback": "正确：沿用既有三系权威研究轨道，绝不新增第四百分比轨。",
        "wrongFeedback": "CORE-04 严禁新建第四条研究百分比轨道。"
      },
      {
        "stageId": "K10-2",
        "prompt": "当意识压制与原初侵蚀在深渊交战中同时触发时，何种防护始终有效？",
        "options": [
          {
            "optionId": "K10-2_opt_1",
            "index": 0,
            "text": "既有 0.85 抗蚀上限、权威净蚀丹药与在线静心调息(-15/600s)"
          },
          {
            "optionId": "K10-2_opt_2",
            "index": 1,
            "text": "跳过抗蚀规则或离线自动静心调息"
          },
          {
            "optionId": "K10-2_opt_3",
            "index": 2,
            "text": "直接穿戴第十二卷新遗物加抗蚀属性"
          },
          {
            "optionId": "K10-2_opt_4",
            "index": 3,
            "text": "无视在线 100 坏结局阈值"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K10-2_opt_1",
        "evidenceNodeId": "node_v12_c04_m21_10",
        "evidenceHint": "线索来自 21-10 原初波谱干扰观测",
        "correctFeedback": "正确：战斗侵蚀直走统一权威入口且不重复计算抗蚀；遗物与称号保持零属性。",
        "wrongFeedback": "离线不能使用静心调息，新遗物与称号也不带永久属性。"
      },
      {
        "stageId": "K10-3",
        "prompt": "完成 K10 交叉验证后，除了确立“高原有灵”核心闭环外，还能取得何种实战准备？",
        "options": [
          {
            "optionId": "K10-3_opt_1",
            "index": 0,
            "text": "独立强化深渊投影 14–20 秒【失稳期】Boss 承伤加成（由 +20% 提升至 +30%）"
          },
          {
            "optionId": "K10-3_opt_2",
            "index": 1,
            "text": "自动替玩家授予以后的 P8 权能"
          },
          {
            "optionId": "K10-3_opt_3",
            "index": 2,
            "text": "让深渊投影不再进入凝聚与压制期"
          },
          {
            "optionId": "K10-3_opt_4",
            "index": 3,
            "text": "自动把 K09 也标记为完成"
          }
        ],
        "correctIndex": 0,
        "answerOptionId": "K10-3_opt_1",
        "evidenceNodeId": "node_v12_c04_m21_11",
        "evidenceHint": "线索来自 21-11 边界交叉验证",
        "correctFeedback": "K10 交叉验证圆满完成！独立解锁深渊投影【失稳易伤+30%】准备，并与 K09 独立互不捆绑！",
        "wrongFeedback": "K10 与 K09 各自独立生效，仅将失稳窗口承伤从 +20% 提高至 +30%。"
      }
    ],
    "stagesCount": 3,
    "hostDisplayIndex": "21-11",
    "requiredDisplayIndex": "21-10",
    "requiredBossesOnHost": [],
    "activationStage": "IMPL-A"
  }
];
export const VOLUME12_C04_PUZZLE_MAP: Readonly<Record<string, Volume12C04PuzzleConfig>> = Object.fromEntries(VOLUME12_C04_PUZZLES.map((p) => [p.puzzleId, p]));

export const VOLUME12_C04_HIDDEN_EVENTS: readonly Volume12C04HiddenEventConfig[] = [
  {
    "eventId": "ev_v12_c04_hidden_17_09",
    "index": 1,
    "displayIndex": "17-09",
    "nodeId": "node_v12_c04_m17_09",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "name": "被抹去的名字",
    "category": "历史见证",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_c04_m17_06"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m17_09",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_09_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "刮开镇守者护心镜内层的灰泥，一行早已被外部涂抹的名字在微光下重现。",
    "feedback": "隐藏见证完成：即使沦为秩序傀儡，仍有人将真名藏在甲胄最深处。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_17_10",
    "index": 2,
    "displayIndex": "17-10",
    "nodeId": "node_v12_c04_m17_10",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "name": "秩序之外的残响",
    "category": "先贤遗痕",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_c04_m17_03"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m17_10",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_10_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "黑暗律令古阵的死角处留着一道不属于高原的逆向频率，像是某位先贤强行刻下的观察标记。",
    "feedback": "获得先贤遗留的秩序盲区实证，未触及主线权限却拓展了你对门庭结构的认知。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_18_12",
    "index": 3,
    "displayIndex": "18-12",
    "nodeId": "node_v12_c04_m18_12",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "name": "城墙下的帝骨",
    "category": "历史见证",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m18_02"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m18_12",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_12_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "城墙根部的夯土里竟砌着一排曾反抗高原秩序的仙帝骸骨，骨骼表面仍残留反叛誓纹。",
    "feedback": "见证了未载入正史的反抗帝骨，镇守城并非天生铁板一块。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_18_13",
    "index": 4,
    "displayIndex": "18-13",
    "nodeId": "node_v12_c04_m18_13",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "name": "被封存的兵籍",
    "category": "历史见证",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m18_08"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m18_13",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_13_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "兵籍夹层里藏着一册被红线划绝的“异常失踪名单”，注明这些人曾在战死前斩断自身复生锚点。",
    "feedback": "发现早期修士主动斩断复生再编链路的隐秘记录。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_18_14",
    "index": 5,
    "displayIndex": "18-14",
    "nodeId": "node_v12_c04_m18_14",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "name": "万帝城地下阵眼",
    "category": "战斗机制秘闻",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m18_11"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m18_14",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_14_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "沿着镇守阵逆向推演指向的地下裂隙下探，一座直通镇守中枢的备用阵眼脉络显露出来。",
    "feedback": "确认了镇守城地下共振中继结构，但谨守不破坏既有权限边界的原则。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_19_19",
    "index": 6,
    "displayIndex": "19-19",
    "nodeId": "node_v12_c04_m19_19",
    "mapId": "xii_m19_dark_stone_palaces",
    "name": "被封存的第十一份记录",
    "category": "原初物质秘闻",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palace_anomaly_array"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m19_19",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_19_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "十殿典籍夹缝中滑出第十二、第十一份加密石片——曾有试图跨过十殿界限者被统合进了意识总阵。",
    "feedback": "获得第十一份封存密录，补全石殿总阵的隐秘来历。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_19_20",
    "index": 7,
    "displayIndex": "19-20",
    "nodeId": "node_v12_c04_m19_20",
    "mapId": "xii_m19_dark_stone_palaces",
    "name": "失控的亲随实验",
    "category": "战斗机制秘闻",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m19_14"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m19_20",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_20_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "地窖中封着半具血肉过度膨胀而自毁的试验体——证明强行无上限叠合恢复只会导致自身崩毁。",
    "feedback": "解释了为何血源与轮灭等亲随机制在世界观上必须受到严格上限约束。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_19_21",
    "index": 8,
    "displayIndex": "19-21",
    "nodeId": "node_v12_c04_m19_21",
    "mapId": "xii_m19_dark_stone_palaces",
    "name": "石殿供能源头",
    "category": "原初物质秘闻",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m19_11"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m19_21",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_21_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "掀开归源殿祭坛石砖，一条细如发丝却流淌着极高纯度黑暗物质微光的脉管朝向沉眠之庭蜿蜒而去。",
    "feedback": "发现十殿与 XII-20 沉眠古棺之间的直连供能管道。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_19_22",
    "index": 9,
    "displayIndex": "19-22",
    "nodeId": "node_v12_c04_m19_22",
    "mapId": "xii_m19_dark_stone_palaces",
    "name": "始祖留下的空座",
    "category": "历史见证",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m19_13"
    ],
    "requiredFlags": [
      "flag_v12_ch6_palace_guard_cleared"
    ],
    "requiredBosses": [
      "v12_boss_core_palace_emperor"
    ],
    "settlementSourceId": "rew_c04_m19_22",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_22_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "击败镇殿仙帝后走入石殿最深处的崇高空座——十大始祖的席位空空如也，真正沉眠的本体还在十祖寂灭殿等待终局。",
    "feedback": "坐实十殿亲随与十大始祖本体的彻底隔离，十祖终战仍在更深处。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_20_11",
    "index": 10,
    "displayIndex": "20-11",
    "nodeId": "node_v12_c04_m20_11",
    "mapId": "xii_m20_ancestor_slumber_court",
    "name": "无法重凝的古棺",
    "category": "原初物质秘闻",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m20_07"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m20_11",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_11_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "这口古棺的主人似乎早在被高原抹杀时便彻底崩毁真灵，连原初物质也无法替他重聚哪怕一丝念头。",
    "feedback": "暗合“真灵全寂则棺不能起”的深层隐秘，取得净世莲心露。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_20_12",
    "index": 11,
    "displayIndex": "20-12",
    "nodeId": "node_v12_c04_m20_12",
    "mapId": "xii_m20_ancestor_slumber_court",
    "name": "被高原舍弃的残躯",
    "category": "先贤遗痕",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m20_03"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m20_12",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_12_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "古棺阴影外散落着未被收入棺阵的战败古皇残躯，高原意识甚至懒得将这等败者再编入队列。",
    "feedback": "揭示高原分配原初滋养资源的冷酷筛选标准。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_20_13",
    "index": 12,
    "displayIndex": "20-13",
    "nodeId": "node_v12_c04_m20_13",
    "mapId": "xii_m20_ancestor_slumber_court",
    "name": "古棺深处的意识",
    "category": "原初物质秘闻",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m20_09"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m20_13",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_13_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "在意识回归观测的最微末频段，似乎响起了一声绝非十大始祖自身的低沉统御之音……",
    "feedback": "捕捉到深渊本体意识在古棺最底层的遥远共震并取得 1 份 L2 样本。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_21_12",
    "index": 13,
    "displayIndex": "21-12",
    "nodeId": "node_v12_c04_m21_12",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "name": "无法解释的波谱",
    "category": "原初物质秘闻",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m21_09"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m21_12",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_12_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "在所有已知波谱外层，偶尔闪过一丝高于祭道认知之外的陌生余波，旋即沉入 XII-24 最深处。",
    "feedback": "为终极祭坛留下一缕未解伏笔，严格不剧透亦不越权激活终局。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_21_13",
    "index": 14,
    "displayIndex": "21-13",
    "nodeId": "node_v12_c04_m21_13",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "name": "黑暗大祭残忆",
    "category": "历史见证",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m21_08"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m21_13",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_13_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "残梦最底端回放着某一纪元初起大祭之夜的天穹崩碎惨景。",
    "feedback": "记录大祭初临时的真相见证，感念先贤举刃之艰难。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_21_14",
    "index": 15,
    "displayIndex": "21-14",
    "nodeId": "node_v12_c04_m21_14",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "name": "意识深处的空白",
    "category": "先贤遗痕",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m21_11"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m21_14",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_14_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "即便在庞大如渊的高原意识核心外围，依然存有一道被硬生生斩断过的空白裂口——像是一剑万古留下的永劫伤痕。",
    "feedback": "见证先贤曾真正创伤过高原意识的铁证，重燃终局希望。",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  },
  {
    "eventId": "ev_v12_c04_hidden_21_15",
    "index": 16,
    "displayIndex": "21-15",
    "nodeId": "node_v12_c04_m21_15",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "name": "被抹去的原初记录",
    "category": "原初物质秘闻",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m21_deep_vein_cross_verify"
    ],
    "requiredFlags": [],
    "requiredBosses": [],
    "settlementSourceId": "rew_c04_m21_15",
    "rewards": {
      "copper": 5500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_15_done"
      ],
      "preservedProductionReward": false
    },
    "narrative": "从双重交叉坐标的反面抽出一枚刻意遭秩序抹除的原始试验录，附带封存完好的高纯度样本。",
    "feedback": "取得核心五图最后一份隐藏一次性 L2 样本与珍贵药露！",
    "blocksMainline": false,
    "activationStage": "IMPL-A"
  }
];
export const VOLUME12_C04_HIDDEN_EVENT_MAP: Readonly<Record<string, Volume12C04HiddenEventConfig>> = Object.fromEntries(VOLUME12_C04_HIDDEN_EVENTS.map((e) => [e.eventId, e]));
export const VOLUME12_C04_HIDDEN_EVENT_BY_NODE_MAP: Readonly<Record<string, Volume12C04HiddenEventConfig>> = Object.fromEntries(VOLUME12_C04_HIDDEN_EVENTS.map((e) => [e.nodeId, e]));

export const VOLUME12_C04_REPEAT_NODES: readonly Volume12C04RepeatNodeConfig[] = [
  {
    "displayIndex": "17-11",
    "nodeId": "node_v12_c04_m17_11",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "title": "门庭黑金残矿",
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_m17_unseal_core_gate"
    ],
    "durationSec": 35,
    "cooldownSec": 180,
    "cooldownFormula": "completedAt + cooldownSec * 1000",
    "firstClearSettlementSourceId": "rew_c04_m17_11",
    "firstClearRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_11_done"
      ],
      "preservedProductionReward": false
    },
    "subsequentRepeatRewards": {
      "copper": 450000,
      "items": [
        {
          "itemId": "mat_v12_core_black_gold",
          "count": 1
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "forbidsSubsequentL2": true,
    "forbidsSubsequentDaoTrace": true,
    "forbidsSubsequentFirstClearReplay": true,
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "17-12",
    "nodeId": "node_v12_c04_m17_12",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "title": "核心秩序残片",
    "requiredAuthority": "P4",
    "requiredNodes": [
      "node_v12_c04_m17_02"
    ],
    "durationSec": 40,
    "cooldownSec": 240,
    "cooldownFormula": "completedAt + cooldownSec * 1000",
    "firstClearSettlementSourceId": "rew_c04_m17_12",
    "firstClearRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_17_12_done"
      ],
      "preservedProductionReward": false
    },
    "subsequentRepeatRewards": {
      "copper": 550000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "forbidsSubsequentL2": true,
    "forbidsSubsequentDaoTrace": true,
    "forbidsSubsequentFirstClearReplay": true,
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-15",
    "nodeId": "node_v12_c04_m18_15",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "title": "镇守阵残余回收",
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_c04_m18_04"
    ],
    "durationSec": 40,
    "cooldownSec": 240,
    "cooldownFormula": "completedAt + cooldownSec * 1000",
    "firstClearSettlementSourceId": "rew_c04_m18_15",
    "firstClearRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_15_done"
      ],
      "preservedProductionReward": false
    },
    "subsequentRepeatRewards": {
      "copper": 600000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "forbidsSubsequentL2": true,
    "forbidsSubsequentDaoTrace": true,
    "forbidsSubsequentFirstClearReplay": true,
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "18-16",
    "nodeId": "node_v12_c04_m18_16",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "title": "黑金古库",
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m18_legion_orders_audit"
    ],
    "durationSec": 45,
    "cooldownSec": 300,
    "cooldownFormula": "completedAt + cooldownSec * 1000",
    "firstClearSettlementSourceId": "rew_c04_m18_16",
    "firstClearRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        },
        {
          "itemId": "mat_v12_core_black_gold",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_18_16_done"
      ],
      "preservedProductionReward": false
    },
    "subsequentRepeatRewards": {
      "copper": 700000,
      "items": [
        {
          "itemId": "mat_v12_core_black_gold",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "forbidsSubsequentL2": true,
    "forbidsSubsequentDaoTrace": true,
    "forbidsSubsequentFirstClearReplay": true,
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-23",
    "nodeId": "node_v12_c04_m19_23",
    "mapId": "xii_m19_dark_stone_palaces",
    "title": "黑暗道统残片",
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palaces_survey"
    ],
    "durationSec": 45,
    "cooldownSec": 240,
    "cooldownFormula": "completedAt + cooldownSec * 1000",
    "firstClearSettlementSourceId": "rew_c04_m19_23",
    "firstClearRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_23_done"
      ],
      "preservedProductionReward": false
    },
    "subsequentRepeatRewards": {
      "copper": 650000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "forbidsSubsequentL2": true,
    "forbidsSubsequentDaoTrace": true,
    "forbidsSubsequentFirstClearReplay": true,
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "19-24",
    "nodeId": "node_v12_c04_m19_24",
    "mapId": "xii_m19_dark_stone_palaces",
    "title": "石殿本源残余",
    "requiredAuthority": "P5",
    "requiredNodes": [
      "node_v12_m19_palace_anomaly_array"
    ],
    "durationSec": 50,
    "cooldownSec": 300,
    "cooldownFormula": "completedAt + cooldownSec * 1000",
    "firstClearSettlementSourceId": "rew_c04_m19_24",
    "firstClearRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_19_24_done"
      ],
      "preservedProductionReward": false
    },
    "subsequentRepeatRewards": {
      "copper": 750000,
      "items": [
        {
          "itemId": "mat_v12_core_black_gold",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "forbidsSubsequentL2": true,
    "forbidsSubsequentDaoTrace": true,
    "forbidsSubsequentFirstClearReplay": true,
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-14",
    "nodeId": "node_v12_c04_m20_14",
    "mapId": "xii_m20_ancestor_slumber_court",
    "title": "重凝物质回收",
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m20_03"
    ],
    "durationSec": 45,
    "cooldownSec": 240,
    "cooldownFormula": "completedAt + cooldownSec * 1000",
    "firstClearSettlementSourceId": "rew_c04_m20_14",
    "firstClearRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_14_done"
      ],
      "preservedProductionReward": false
    },
    "subsequentRepeatRewards": {
      "copper": 700000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 3
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "forbidsSubsequentL2": true,
    "forbidsSubsequentDaoTrace": true,
    "forbidsSubsequentFirstClearReplay": true,
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-15",
    "nodeId": "node_v12_c04_m20_15",
    "mapId": "xii_m20_ancestor_slumber_court",
    "title": "古棺黑金残余",
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m20_revival_circuit_study"
    ],
    "durationSec": 50,
    "cooldownSec": 300,
    "cooldownFormula": "completedAt + cooldownSec * 1000",
    "firstClearSettlementSourceId": "rew_c04_m20_15",
    "firstClearRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_15_done"
      ],
      "preservedProductionReward": false
    },
    "subsequentRepeatRewards": {
      "copper": 800000,
      "items": [
        {
          "itemId": "mat_v12_core_black_gold",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "forbidsSubsequentL2": true,
    "forbidsSubsequentDaoTrace": true,
    "forbidsSubsequentFirstClearReplay": true,
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "20-16",
    "nodeId": "node_v12_c04_m20_16",
    "mapId": "xii_m20_ancestor_slumber_court",
    "title": "复生回路采样",
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m20_coffin_reunion_dissection"
    ],
    "durationSec": 55,
    "cooldownSec": 300,
    "cooldownFormula": "completedAt + cooldownSec * 1000",
    "firstClearSettlementSourceId": "rew_c04_m20_16",
    "firstClearRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_20_16_done"
      ],
      "preservedProductionReward": false
    },
    "subsequentRepeatRewards": {
      "copper": 850000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 3
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "count": 1
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "forbidsSubsequentL2": true,
    "forbidsSubsequentDaoTrace": true,
    "forbidsSubsequentFirstClearReplay": true,
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-16",
    "nodeId": "node_v12_c04_m21_16",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "title": "意识残响观测",
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m21_consciousness_spectrum"
    ],
    "durationSec": 45,
    "cooldownSec": 240,
    "cooldownFormula": "completedAt + cooldownSec * 1000",
    "firstClearSettlementSourceId": "rew_c04_m21_16",
    "firstClearRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_16_done"
      ],
      "preservedProductionReward": false
    },
    "subsequentRepeatRewards": {
      "copper": 750000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 3
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "forbidsSubsequentL2": true,
    "forbidsSubsequentDaoTrace": true,
    "forbidsSubsequentFirstClearReplay": true,
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-17",
    "nodeId": "node_v12_c04_m21_17",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "title": "原初共振采样",
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_c04_m21_04"
    ],
    "durationSec": 50,
    "cooldownSec": 300,
    "cooldownFormula": "completedAt + cooldownSec * 1000",
    "firstClearSettlementSourceId": "rew_c04_m21_17",
    "firstClearRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_17_done"
      ],
      "preservedProductionReward": false
    },
    "subsequentRepeatRewards": {
      "copper": 850000,
      "items": [
        {
          "itemId": "mat_v12_core_black_gold",
          "count": 2
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "forbidsSubsequentL2": true,
    "forbidsSubsequentDaoTrace": true,
    "forbidsSubsequentFirstClearReplay": true,
    "activationStage": "IMPL-A"
  },
  {
    "displayIndex": "21-18",
    "nodeId": "node_v12_c04_m21_18",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "title": "深渊物质回收",
    "requiredAuthority": "P6",
    "requiredNodes": [
      "node_v12_m21_deep_vein_cross_verify"
    ],
    "durationSec": 55,
    "cooldownSec": 300,
    "cooldownFormula": "completedAt + cooldownSec * 1000",
    "firstClearSettlementSourceId": "rew_c04_m21_18",
    "firstClearRewards": {
      "copper": 3000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "plotFlags": [
        "flag_v12_c04_21_18_done"
      ],
      "preservedProductionReward": false
    },
    "subsequentRepeatRewards": {
      "copper": 950000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "count": 3
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "count": 1
        }
      ],
      "l2Qty": 0,
      "daoTrace": 0,
      "cooldownRule": "completedAt + cooldownSec * 1000"
    },
    "forbidsSubsequentL2": true,
    "forbidsSubsequentDaoTrace": true,
    "forbidsSubsequentFirstClearReplay": true,
    "activationStage": "IMPL-A"
  }
];
export const VOLUME12_C04_REPEAT_NODE_MAP: Readonly<Record<string, Volume12C04RepeatNodeConfig>> = Object.fromEntries(VOLUME12_C04_REPEAT_NODES.map((r) => [r.nodeId, r]));

export const VOLUME12_C04_MONSTERS: readonly Volume12C04MonsterConfig[] = [
  {
    "id": "v12_mob_core_legion_xianwang",
    "name": "军团诡异仙王",
    "status": "existing_preserved",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "tier": "normal",
    "minAuthority": "P5",
    "level": 338,
    "hp": 2.5e+26,
    "atk": 2.2e+25,
    "def": 1.3e+25,
    "attackSpeed": 1.25,
    "hitRate": 0.99,
    "dodgeRate": 0.25,
    "ignoreDefRate": null,
    "ignoreDodgeRate": null,
    "critDmgReduction": null,
    "element": "metal",
    "xpReward": 400000000000000000000,
    "cultivationReward": 8e+21,
    "copperMin": 20000000,
    "copperMax": 30000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 0.75,
        "minQty": 1,
        "maxQty": 2
      }
    ],
    "respawnSec": null,
    "effectiveRespawnSec": 0,
    "bossCategory": null,
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 2,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [],
    "linkedQuests": [
      "q_v12_ch6_01_bastion"
    ],
    "activationStage": "LEGACY_ACTIVE"
  },
  {
    "id": "v12_boss_core_palace_emperor",
    "name": "始祖亲随镇殿仙帝",
    "title": "第六篇·十殿亲随仙帝统帅",
    "status": "existing_preserved_mech_activated",
    "mapId": "xii_m19_dark_stone_palaces",
    "tier": "boss",
    "minAuthority": "P5",
    "level": 352,
    "hp": 8e+27,
    "atk": 9.5e+25,
    "def": 5.2e+25,
    "attackSpeed": 1.45,
    "hitRate": 0.99,
    "dodgeRate": 0.35,
    "ignoreDefRate": 0.64,
    "ignoreDodgeRate": 0.62,
    "critDmgReduction": 0.62,
    "element": "metal",
    "xpReward": 1.2e+22,
    "cultivationReward": 2.5e+23,
    "copperMin": 260000000,
    "copperMax": 380000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 1,
        "minQty": 6,
        "maxQty": 10
      },
      {
        "itemId": "eq_v12_t3_void_step_greaves",
        "chance": 0.25,
        "minQty": 1,
        "maxQty": 1
      }
    ],
    "respawnSec": 3600,
    "effectiveRespawnSec": 5400,
    "bossCategory": "xiandi",
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 8,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [
      "flag_v12_ch6_palace_guard_cleared"
    ],
    "linkedQuests": [
      "q_v12_ch6_02_stone_palaces"
    ],
    "activationStage": "LEGACY_ACTIVE"
  },
  {
    "id": "v12_boss_core_city_warden",
    "name": "万帝镇守使",
    "title": "第六篇·万帝城阵枢统帅",
    "status": "new_formal",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "tier": "boss",
    "minAuthority": "P5",
    "level": 347,
    "hp": 3.2e+27,
    "atk": 6.8e+25,
    "def": 2.4e+25,
    "attackSpeed": 1.38,
    "hitRate": 0.99,
    "dodgeRate": 0.3,
    "ignoreDefRate": 0.62,
    "ignoreDodgeRate": 0.58,
    "critDmgReduction": 0.6,
    "element": "earth",
    "xpReward": 4.2e+21,
    "cultivationReward": 8.5e+22,
    "copperMin": 65000000,
    "copperMax": 95000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 1,
        "minQty": 3,
        "maxQty": 5
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "chance": 0.8,
        "minQty": 2,
        "maxQty": 4
      }
    ],
    "respawnSec": 2400,
    "effectiveRespawnSec": 3600,
    "bossCategory": "xiandi",
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 6,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [
      "flag_v12_c04_city_warden_defeated"
    ],
    "linkedQuests": [],
    "activationStage": "IMPL-B"
  },
  {
    "id": "v12_boss_core_attendant_blood",
    "name": "血源帝侍",
    "title": "黑暗第一殿 · 血源亲随",
    "status": "new_formal",
    "mapId": "xii_m19_dark_stone_palaces",
    "tier": "boss",
    "minAuthority": "P5",
    "level": 348,
    "hp": 3.8e+27,
    "atk": 7.2e+25,
    "def": 2.6e+25,
    "attackSpeed": 1.38,
    "hitRate": 0.99,
    "dodgeRate": 0.31,
    "ignoreDefRate": 0.62,
    "ignoreDodgeRate": 0.59,
    "critDmgReduction": 0.6,
    "element": "fire",
    "xpReward": 5e+21,
    "cultivationReward": 1e+23,
    "copperMin": 72000000,
    "copperMax": 105000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 1,
        "minQty": 3,
        "maxQty": 5
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "chance": 0.75,
        "minQty": 2,
        "maxQty": 3
      }
    ],
    "respawnSec": 2400,
    "effectiveRespawnSec": 3600,
    "bossCategory": "xiandi",
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 6,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [
      "flag_v12_c04_palace_01_cleared"
    ],
    "linkedQuests": [],
    "activationStage": "IMPL-B"
  },
  {
    "id": "v12_boss_core_attendant_wither",
    "name": "枯寂帝侍",
    "title": "黑暗第二殿 · 枯寂亲随",
    "status": "new_formal",
    "mapId": "xii_m19_dark_stone_palaces",
    "tier": "boss",
    "minAuthority": "P5",
    "level": 348,
    "hp": 4e+27,
    "atk": 7.4e+25,
    "def": 2.75e+25,
    "attackSpeed": 1.36,
    "hitRate": 0.99,
    "dodgeRate": 0.31,
    "ignoreDefRate": 0.62,
    "ignoreDodgeRate": 0.59,
    "critDmgReduction": 0.6,
    "element": "wood",
    "xpReward": 5.2e+21,
    "cultivationReward": 1.05e+23,
    "copperMin": 75000000,
    "copperMax": 108000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 1,
        "minQty": 3,
        "maxQty": 5
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "chance": 0.75,
        "minQty": 2,
        "maxQty": 3
      }
    ],
    "respawnSec": 2400,
    "effectiveRespawnSec": 3600,
    "bossCategory": "xiandi",
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 6,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [
      "flag_v12_c04_palace_02_cleared"
    ],
    "linkedQuests": [],
    "activationStage": "IMPL-B"
  },
  {
    "id": "v12_boss_core_attendant_erosion",
    "name": "蚀道帝侍",
    "title": "黑暗第三殿 · 蚀道亲随",
    "status": "new_formal",
    "mapId": "xii_m19_dark_stone_palaces",
    "tier": "boss",
    "minAuthority": "P5",
    "level": 349,
    "hp": 4.3e+27,
    "atk": 7.6e+25,
    "def": 2.9e+25,
    "attackSpeed": 1.4,
    "hitRate": 0.99,
    "dodgeRate": 0.32,
    "ignoreDefRate": 0.62,
    "ignoreDodgeRate": 0.6,
    "critDmgReduction": 0.61,
    "element": "water",
    "xpReward": 5.6e+21,
    "cultivationReward": 1.12e+23,
    "copperMin": 78000000,
    "copperMax": 112000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 1,
        "minQty": 3,
        "maxQty": 6
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "chance": 0.8,
        "minQty": 2,
        "maxQty": 4
      }
    ],
    "respawnSec": 2400,
    "effectiveRespawnSec": 3600,
    "bossCategory": "xiandi",
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 6,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [
      "flag_v12_c04_palace_03_cleared"
    ],
    "linkedQuests": [],
    "activationStage": "IMPL-B"
  },
  {
    "id": "v12_boss_core_attendant_cycle",
    "name": "轮灭帝侍",
    "title": "黑暗第四殿 · 轮灭亲随",
    "status": "new_formal",
    "mapId": "xii_m19_dark_stone_palaces",
    "tier": "boss",
    "minAuthority": "P5",
    "level": 349,
    "hp": 4.2e+27,
    "atk": 7.8e+25,
    "def": 2.95e+25,
    "attackSpeed": 1.4,
    "hitRate": 0.99,
    "dodgeRate": 0.32,
    "ignoreDefRate": 0.63,
    "ignoreDodgeRate": 0.6,
    "critDmgReduction": 0.61,
    "element": "earth",
    "xpReward": 5.8e+21,
    "cultivationReward": 1.15e+23,
    "copperMin": 80000000,
    "copperMax": 115000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 1,
        "minQty": 3,
        "maxQty": 6
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "chance": 0.8,
        "minQty": 2,
        "maxQty": 4
      }
    ],
    "respawnSec": 2400,
    "effectiveRespawnSec": 3600,
    "bossCategory": "xiandi",
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 6,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [
      "flag_v12_c04_palace_04_cleared"
    ],
    "linkedQuests": [],
    "activationStage": "IMPL-B"
  },
  {
    "id": "v12_boss_core_attendant_void",
    "name": "虚无帝侍",
    "title": "黑暗第五殿 · 虚无亲随",
    "status": "new_formal",
    "mapId": "xii_m19_dark_stone_palaces",
    "tier": "boss",
    "minAuthority": "P5",
    "level": 349,
    "hp": 4.6e+27,
    "atk": 8e+25,
    "def": 3.1e+25,
    "attackSpeed": 1.42,
    "hitRate": 0.99,
    "dodgeRate": 0.34,
    "ignoreDefRate": 0.63,
    "ignoreDodgeRate": 0.6,
    "critDmgReduction": 0.61,
    "element": "water",
    "xpReward": 6.2e+21,
    "cultivationReward": 1.25e+23,
    "copperMin": 82000000,
    "copperMax": 118000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 1,
        "minQty": 4,
        "maxQty": 6
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "chance": 0.8,
        "minQty": 2,
        "maxQty": 4
      }
    ],
    "respawnSec": 2400,
    "effectiveRespawnSec": 3600,
    "bossCategory": "xiandi",
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 6,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [
      "flag_v12_c04_palace_05_cleared"
    ],
    "linkedQuests": [],
    "activationStage": "IMPL-B"
  },
  {
    "id": "v12_boss_core_attendant_burial",
    "name": "葬世帝侍",
    "title": "黑暗第六殿 · 葬世亲随",
    "status": "new_formal",
    "mapId": "xii_m19_dark_stone_palaces",
    "tier": "boss",
    "minAuthority": "P5",
    "level": 350,
    "hp": 5e+27,
    "atk": 8.3e+25,
    "def": 3.3e+25,
    "attackSpeed": 1.38,
    "hitRate": 0.99,
    "dodgeRate": 0.32,
    "ignoreDefRate": 0.63,
    "ignoreDodgeRate": 0.61,
    "critDmgReduction": 0.61,
    "element": "earth",
    "xpReward": 6.6e+21,
    "cultivationReward": 1.32e+23,
    "copperMin": 86000000,
    "copperMax": 124000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 1,
        "minQty": 4,
        "maxQty": 6
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "chance": 0.85,
        "minQty": 3,
        "maxQty": 4
      }
    ],
    "respawnSec": 2400,
    "effectiveRespawnSec": 3600,
    "bossCategory": "xiandi",
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 6,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [
      "flag_v12_c04_palace_06_cleared"
    ],
    "linkedQuests": [],
    "activationStage": "IMPL-B"
  },
  {
    "id": "v12_boss_core_attendant_soul",
    "name": "魂寂帝侍",
    "title": "黑暗第七殿 · 魂寂亲随",
    "status": "new_formal",
    "mapId": "xii_m19_dark_stone_palaces",
    "tier": "boss",
    "minAuthority": "P5",
    "level": 350,
    "hp": 5.3e+27,
    "atk": 8.5e+25,
    "def": 3.45e+25,
    "attackSpeed": 1.42,
    "hitRate": 0.99,
    "dodgeRate": 0.33,
    "ignoreDefRate": 0.63,
    "ignoreDodgeRate": 0.61,
    "critDmgReduction": 0.61,
    "element": "wood",
    "xpReward": 7e+21,
    "cultivationReward": 1.4e+23,
    "copperMin": 90000000,
    "copperMax": 130000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 1,
        "minQty": 4,
        "maxQty": 6
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "chance": 0.85,
        "minQty": 3,
        "maxQty": 4
      }
    ],
    "respawnSec": 2400,
    "effectiveRespawnSec": 3600,
    "bossCategory": "xiandi",
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 6,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [
      "flag_v12_c04_palace_07_cleared"
    ],
    "linkedQuests": [],
    "activationStage": "IMPL-B"
  },
  {
    "id": "v12_boss_core_attendant_reversal",
    "name": "逆命帝侍",
    "title": "黑暗第八殿 · 逆命亲随",
    "status": "new_formal",
    "mapId": "xii_m19_dark_stone_palaces",
    "tier": "boss",
    "minAuthority": "P5",
    "level": 350,
    "hp": 5.2e+27,
    "atk": 8.7e+25,
    "def": 3.55e+25,
    "attackSpeed": 1.44,
    "hitRate": 0.99,
    "dodgeRate": 0.34,
    "ignoreDefRate": 0.63,
    "ignoreDodgeRate": 0.61,
    "critDmgReduction": 0.62,
    "element": "fire",
    "xpReward": 7.2e+21,
    "cultivationReward": 1.45e+23,
    "copperMin": 92000000,
    "copperMax": 132000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 1,
        "minQty": 4,
        "maxQty": 6
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "chance": 0.85,
        "minQty": 3,
        "maxQty": 4
      }
    ],
    "respawnSec": 2400,
    "effectiveRespawnSec": 3600,
    "bossCategory": "xiandi",
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 6,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [
      "flag_v12_c04_palace_08_cleared"
    ],
    "linkedQuests": [],
    "activationStage": "IMPL-B"
  },
  {
    "id": "v12_boss_core_attendant_defilement",
    "name": "万秽帝侍",
    "title": "黑暗第九殿 · 万秽亲随",
    "status": "new_formal",
    "mapId": "xii_m19_dark_stone_palaces",
    "tier": "boss",
    "minAuthority": "P5",
    "level": 351,
    "hp": 5.8e+27,
    "atk": 9e+25,
    "def": 3.8e+25,
    "attackSpeed": 1.44,
    "hitRate": 0.99,
    "dodgeRate": 0.34,
    "ignoreDefRate": 0.64,
    "ignoreDodgeRate": 0.62,
    "critDmgReduction": 0.62,
    "element": "earth",
    "xpReward": 7.6e+21,
    "cultivationReward": 1.52e+23,
    "copperMin": 96000000,
    "copperMax": 138000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 1,
        "minQty": 4,
        "maxQty": 7
      },
      {
        "itemId": "pill_v12_clear_origin_elixir",
        "chance": 0.5,
        "minQty": 1,
        "maxQty": 1
      }
    ],
    "respawnSec": 2400,
    "effectiveRespawnSec": 3600,
    "bossCategory": "xiandi",
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 6,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [
      "flag_v12_c04_palace_09_cleared"
    ],
    "linkedQuests": [],
    "activationStage": "IMPL-B"
  },
  {
    "id": "v12_boss_core_attendant_origin",
    "name": "归源帝侍",
    "title": "黑暗第十殿 · 归源亲随",
    "status": "new_formal",
    "mapId": "xii_m19_dark_stone_palaces",
    "tier": "boss",
    "minAuthority": "P5",
    "level": 351,
    "hp": 6e+27,
    "atk": 9.2e+25,
    "def": 3.95e+25,
    "attackSpeed": 1.45,
    "hitRate": 0.99,
    "dodgeRate": 0.35,
    "ignoreDefRate": 0.64,
    "ignoreDodgeRate": 0.62,
    "critDmgReduction": 0.62,
    "element": "metal",
    "xpReward": 8e+21,
    "cultivationReward": 1.6e+23,
    "copperMin": 100000000,
    "copperMax": 145000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 1,
        "minQty": 5,
        "maxQty": 7
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "chance": 0.9,
        "minQty": 3,
        "maxQty": 5
      }
    ],
    "respawnSec": 2400,
    "effectiveRespawnSec": 3600,
    "bossCategory": "xiandi",
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 6,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [
      "flag_v12_c04_palace_10_cleared"
    ],
    "linkedQuests": [],
    "activationStage": "IMPL-B"
  },
  {
    "id": "v12_boss_core_consciousness_echo",
    "name": "高原意识·深渊投影",
    "title": "第六篇·深渊意识局部投影",
    "status": "new_formal",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "tier": "boss",
    "minAuthority": "P6",
    "level": 354,
    "hp": 1.4e+28,
    "atk": 1.45e+26,
    "def": 8.2e+25,
    "attackSpeed": 1.48,
    "hitRate": 0.99,
    "dodgeRate": 0.37,
    "ignoreDefRate": 0.64,
    "ignoreDodgeRate": 0.63,
    "critDmgReduction": 0.63,
    "element": "water",
    "xpReward": 1.6e+22,
    "cultivationReward": 3.2e+23,
    "copperMin": 180000000,
    "copperMax": 260000000,
    "drops": [
      {
        "itemId": "mat_v12_core_black_gold",
        "chance": 1,
        "minQty": 6,
        "maxQty": 8
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "chance": 0.6,
        "minQty": 1,
        "maxQty": 1
      }
    ],
    "respawnSec": 2400,
    "effectiveRespawnSec": 3600,
    "bossCategory": "xiandi",
    "v12BossCategory": null,
    "excludeFromBossCategory": false,
    "targetOrder": 7,
    "countsAsTenAncestor": false,
    "writesAncestorsTracker": false,
    "onDefeatPlotFlags": [
      "flag_v12_c04_consciousness_echo_defeated"
    ],
    "linkedQuests": [],
    "activationStage": "IMPL-B"
  }
];
export const VOLUME12_C04_MONSTER_MAP: Readonly<Record<string, Volume12C04MonsterConfig>> = Object.fromEntries(VOLUME12_C04_MONSTERS.map((m) => [m.id, m]));
export const VOLUME12_C04_NEW_MONSTERS: readonly Volume12C04MonsterConfig[] = VOLUME12_C04_MONSTERS.filter((m) => m.status === 'new_formal');

export const VOLUME12_C04_TEN_PALACE_MECHANICS: readonly Volume12C04TenPalaceMechConfig[] = [
  {
    "palaceIndex": 1,
    "palaceName": "第一殿 · 血源殿",
    "monsterId": "v12_boss_core_attendant_blood",
    "name": "血源帝侍",
    "mechName": "血肉汲取",
    "mechCategory": "effective_attack_lifesteal",
    "usesFiniteRevival": false,
    "trigger": "on_effective_boss_attack",
    "baseParams": {
      "healMaxHpPctPerHit": 0.008,
      "maxTotalHealMaxHpRatio": 0.2
    },
    "prepSource": {
      "puzzleId": "puz_v12_c04_k05_ten_palaces_dao",
      "minStagesCleared": 2,
      "prepFlag": "flag_v12_c04_prep_attendant_blood"
    },
    "prepParams": {
      "healMaxHpPctPerHit": 0.0056,
      "maxTotalHealMaxHpRatio": 0.14
    },
    "stateFields": [
      "totalHealedAmount",
      "totalHealedRatio"
    ],
    "terminationCondition": "单场累计回复量达到 20% 最大HP（准备后 14%）后不再触发回血；随战斗结束清除。",
    "hudTemplate": "血肉汲取：有效命中回血 {{healPct}}%（已累计 {{healedPct}}% / {{capPct}}%）"
  },
  {
    "palaceIndex": 2,
    "palaceName": "第二殿 · 枯寂殿",
    "monsterId": "v12_boss_core_attendant_wither",
    "name": "枯寂帝侍",
    "mechName": "生机枯竭",
    "mechCategory": "periodic_heal_suppression",
    "usesFiniteRevival": false,
    "trigger": "periodic_12s_initial_6s",
    "baseParams": {
      "initialOffsetSec": 6,
      "intervalSec": 12,
      "durationSec": 6,
      "playerHealReduction": 0.35
    },
    "prepSource": {
      "puzzleId": "puz_v12_c04_k05_ten_palaces_dao",
      "minStagesCleared": 2,
      "prepFlag": "flag_v12_c04_prep_attendant_wither"
    },
    "prepParams": {
      "initialOffsetSec": 6,
      "intervalSec": 12,
      "durationSec": 6,
      "playerHealReduction": 0.25
    },
    "stateFields": [
      "periodicElapsedSec",
      "playerHealSuppressRemainingSec",
      "playerHealReductionRatio"
    ],
    "terminationCondition": "6秒窗口结束自动恢复正常恢复效率；战斗结束清除。",
    "hudTemplate": "生机枯竭：玩家恢复效率 -{{reductionPct}}%（{{windowText}}）"
  },
  {
    "palaceIndex": 3,
    "palaceName": "第三殿 · 蚀道殿",
    "monsterId": "v12_boss_core_attendant_erosion",
    "name": "蚀道帝侍",
    "mechName": "道则蚀压",
    "mechCategory": "effective_attack_stack_suppress",
    "usesFiniteRevival": false,
    "trigger": "on_effective_boss_attack_6_stacks",
    "baseParams": {
      "stackPerEffectiveAttack": 1,
      "triggerStacks": 6,
      "durationSec": 5,
      "playerOutputSuppressRatio": 0.25,
      "stackPausedDuringSuppress": true,
      "resetStacksAfterSuppress": true
    },
    "prepSource": {
      "puzzleId": "puz_v12_c04_k05_ten_palaces_dao",
      "minStagesCleared": 2,
      "prepFlag": "flag_v12_c04_prep_attendant_erosion"
    },
    "prepParams": {
      "stackPerEffectiveAttack": 1,
      "triggerStacks": 6,
      "durationSec": 5,
      "playerOutputSuppressRatio": 0.18,
      "stackPausedDuringSuppress": true,
      "resetStacksAfterSuppress": true
    },
    "stateFields": [
      "stacks",
      "playerOutputSuppressRemainingSec",
      "playerOutputSuppressRatio"
    ],
    "terminationCondition": "压制持续5秒期间停止叠层，结束后层数清零；战斗结束清除。",
    "hudTemplate": "道则蚀压：叠层 {{stacks}}/6 → 满层玩家输出 -{{suppressPct}}%（5秒）"
  },
  {
    "palaceIndex": 4,
    "palaceName": "第四殿 · 轮灭殿",
    "monsterId": "v12_boss_core_attendant_cycle",
    "name": "轮灭帝侍",
    "mechName": "轮灭有限重凝",
    "mechCategory": "exclusive_single_finite_revival",
    "usesFiniteRevival": true,
    "isolationNote": "十殿唯一具备有限复生之个体；严禁接入 C03 外围 R0–R4 克制表，且无额外护盾。",
    "trigger": "on_fatal_hp_0_once",
    "baseParams": {
      "maxRevives": 1,
      "reviveHpRatio": 0.18,
      "recondenseSec": 2,
      "extraReviveShieldRatio": 0,
      "pauseBothSidesDuringRecondense": true,
      "envErosionContinues": true
    },
    "prepSource": {
      "puzzleId": "puz_v12_c04_k05_ten_palaces_dao",
      "minStagesCleared": 5,
      "prepFlag": "flag_v12_c04_prep_attendant_cycle"
    },
    "prepParams": {
      "maxRevives": 1,
      "reviveHpRatio": 0.1,
      "recondenseSec": 2,
      "extraReviveShieldRatio": 0,
      "pauseBothSidesDuringRecondense": true,
      "envErosionContinues": true
    },
    "stateFields": [
      "revivesUsed",
      "isRecondensing",
      "recondensingRemainingSec"
    ],
    "terminationCondition": "仅第2次击杀结算战斗经验/修为/铜钱/掉落与章节记录；战后彻底清除。",
    "hudTemplate": "轮灭重凝：限1次复生（{{revivePct}}% HP / 重凝2s，无护盾）"
  },
  {
    "palaceIndex": 5,
    "palaceName": "第五殿 · 虚无殿",
    "monsterId": "v12_boss_core_attendant_void",
    "name": "虚无帝侍",
    "mechName": "虚实互斥交替",
    "mechCategory": "periodic_mutually_exclusive_form",
    "usesFiniteRevival": false,
    "trigger": "combat_start_void_then_8s_alternating",
    "baseParams": {
      "initialForm": "void",
      "formDurationSec": 8,
      "mutuallyExclusive": true,
      "timerResetByHitOrAttack": false,
      "voidDmgReduction": 0.3,
      "solidAtkMult": 1.2
    },
    "prepSource": {
      "puzzleId": "puz_v12_c04_k05_ten_palaces_dao",
      "minStagesCleared": 5,
      "prepFlag": "flag_v12_c04_prep_attendant_void"
    },
    "prepParams": {
      "initialForm": "void",
      "formDurationSec": 8,
      "mutuallyExclusive": true,
      "timerResetByHitOrAttack": false,
      "voidDmgReduction": 0.2,
      "solidAtkMult": 1.2
    },
    "stateFields": [
      "currentForm",
      "formRemainingSec"
    ],
    "terminationCondition": "虚实固定每8秒切换、互不叠加，不受受击/出招影响；战斗结束清除。",
    "hudTemplate": "虚实交替：当前【{{formLabel}}】 虚化减伤 {{voidDrPct}}% / 实体攻 ×1.20"
  },
  {
    "palaceIndex": 6,
    "palaceName": "第六殿 · 葬世殿",
    "monsterId": "v12_boss_core_attendant_burial",
    "name": "葬世帝侍",
    "mechName": "葬世重击",
    "mechCategory": "effective_attack_stack_heavy_strike",
    "usesFiniteRevival": false,
    "trigger": "on_effective_boss_attack_8_stacks",
    "baseParams": {
      "stackPerEffectiveAttack": 1,
      "triggerStacks": 8,
      "specialAtkMult": 1.6,
      "replacesNextNormalAttack": true,
      "insertsExtraAttackEvent": false,
      "resetsStacksOnExecute": true
    },
    "prepSource": {
      "puzzleId": "puz_v12_c04_k05_ten_palaces_dao",
      "minStagesCleared": 5,
      "prepFlag": "flag_v12_c04_prep_attendant_burial"
    },
    "prepParams": {
      "stackPerEffectiveAttack": 1,
      "triggerStacks": 8,
      "specialAtkMult": 1.35,
      "replacesNextNormalAttack": true,
      "insertsExtraAttackEvent": false,
      "resetsStacksOnExecute": true
    },
    "stateFields": [
      "stacks",
      "heavyStrikeArmed"
    ],
    "terminationCondition": "满8层后下一次普通攻击替换为倍率重击（无额外攻击事件），执行即清零；战后清除。",
    "hudTemplate": "葬世重击：叠层 {{stacks}}/8 → 下击 ×{{mult}} 替代普攻"
  },
  {
    "palaceIndex": 7,
    "palaceName": "第七殿 · 魂寂殿",
    "monsterId": "v12_boss_core_attendant_soul",
    "name": "魂寂帝侍",
    "mechName": "神魂寂压",
    "mechCategory": "periodic_output_suppression",
    "usesFiniteRevival": false,
    "trigger": "periodic_14s_initial_7s",
    "baseParams": {
      "initialOffsetSec": 7,
      "intervalSec": 14,
      "durationSec": 6,
      "playerOutputSuppressRatio": 0.3
    },
    "prepSource": {
      "puzzleId": "puz_v12_c04_k05_ten_palaces_dao",
      "minStagesCleared": 5,
      "prepFlag": "flag_v12_c04_prep_attendant_soul"
    },
    "prepParams": {
      "initialOffsetSec": 7,
      "intervalSec": 14,
      "durationSec": 4,
      "playerOutputSuppressRatio": 0.3
    },
    "stateFields": [
      "periodicElapsedSec",
      "playerOutputSuppressRemainingSec",
      "playerOutputSuppressRatio"
    ],
    "terminationCondition": "6秒窗口（准备后4秒）结束后玩家恢复全额输出；战后清除。",
    "hudTemplate": "神魂寂压：患者输出 -30%（持续 {{durationSec}}s，每14s一次）"
  },
  {
    "palaceIndex": 8,
    "palaceName": "第八殿 · 逆命殿",
    "monsterId": "v12_boss_core_attendant_reversal",
    "name": "逆命帝侍",
    "mechName": "逆命阈值回溯",
    "mechCategory": "hp_threshold_single_heal",
    "usesFiniteRevival": false,
    "trigger": "on_hp_threshold_0.35_once",
    "baseParams": {
      "hpThresholdRatio": 0.35,
      "maxTriggers": 1,
      "healMaxHpPct": 0.15,
      "lethalDamageCannotSkipThreshold": true,
      "clearsActiveDebuffs": false,
      "rollsBackCombatState": false
    },
    "prepSource": {
      "puzzleId": "puz_v12_c04_k06_consciousness_array",
      "minStagesCleared": 4,
      "prepFlag": "flag_v12_c04_prep_attendant_reversal"
    },
    "prepParams": {
      "hpThresholdRatio": 0.35,
      "maxTriggers": 1,
      "healMaxHpPct": 0.08,
      "lethalDamageCannotSkipThreshold": true,
      "clearsActiveDebuffs": false,
      "rollsBackCombatState": false
    },
    "stateFields": [
      "reversalTriggered"
    ],
    "terminationCondition": "单场至多1次，不允许单次高伤跳过未触阈值，不清除既有的减益与叠层；战后清除。",
    "hudTemplate": "逆命阈值回溯：35% HP 限1次回复 {{healPct}}% 最大HP"
  },
  {
    "palaceIndex": 9,
    "palaceName": "第九殿 · 万秽殿",
    "monsterId": "v12_boss_core_attendant_defilement",
    "name": "万秽帝侍",
    "mechName": "万秽侵蚀注入",
    "mechCategory": "periodic_combat_corruption",
    "usesFiniteRevival": false,
    "trigger": "periodic_10s_initial_5s",
    "baseParams": {
      "initialOffsetSec": 5,
      "intervalSec": 10,
      "rawErosionPerTick": 1.8,
      "routeViaApplyV12Corruption": true,
      "forbidDoubleResistSubtraction": true
    },
    "prepSource": {
      "puzzleId": "puz_v12_c04_k06_consciousness_array",
      "minStagesCleared": 4,
      "prepFlag": "flag_v12_c04_prep_attendant_defilement"
    },
    "prepParams": {
      "initialOffsetSec": 5,
      "intervalSec": 10,
      "rawErosionPerTick": 0.9,
      "routeViaApplyV12Corruption": true,
      "forbidDoubleResistSubtraction": true
    },
    "stateFields": [
      "periodicElapsedSec",
      "erosionTriggerCount"
    ],
    "terminationCondition": "经由权威 applyV12Corruption 扣除侵蚀并遵循 0.85 抗蚀上限与离线 60 封顶；战后清除计时。",
    "hudTemplate": "万秽侵蚀：5s首触/每10s注入 {{rawErosion}} 基础侵蚀"
  },
  {
    "palaceIndex": 10,
    "palaceName": "第十殿 · 归源殿",
    "monsterId": "v12_boss_core_attendant_origin",
    "name": "归源帝侍",
    "mechName": "本源护盾生成",
    "mechCategory": "periodic_non_stacking_shield",
    "usesFiniteRevival": false,
    "trigger": "periodic_12s_initial_6s_max_2",
    "baseParams": {
      "initialOffsetSec": 6,
      "intervalSec": 12,
      "shieldMaxHpRatio": 0.1,
      "maxSuccessShields": 2,
      "skipIfActiveShield": true,
      "consumeCountOnSkip": false,
      "overwriteExistingShield": false
    },
    "prepSource": {
      "puzzleId": "puz_v12_c04_k06_consciousness_array",
      "minStagesCleared": 4,
      "prepFlag": "flag_v12_c04_prep_attendant_origin"
    },
    "prepParams": {
      "initialOffsetSec": 6,
      "intervalSec": 12,
      "shieldMaxHpRatio": 0.07,
      "maxSuccessShields": 2,
      "skipIfActiveShield": true,
      "consumeCountOnSkip": false,
      "overwriteExistingShield": false
    },
    "stateFields": [
      "periodicElapsedSec",
      "shieldHp",
      "shieldsGeneratedCount"
    ],
    "terminationCondition": "单场成功生成2次后停止，已有护盾时跳过且不耗次数/不覆盖；战后清除。",
    "hudTemplate": "本源护盾：{{shieldPct}}% MaxHP 护盾（已生成 {{shieldsGeneratedCount}}/2）"
  }
];
export const VOLUME12_C04_TEN_PALACE_MECH_MAP: Readonly<Record<string, Volume12C04TenPalaceMechConfig>> = Object.fromEntries(VOLUME12_C04_TEN_PALACE_MECHANICS.map((p) => [p.monsterId, p]));
export const VOLUME12_C04_CORE_BOSS_MECHANICS: readonly Volume12C04CoreBossMechConfig[] = [
  {
    "monsterId": "v12_boss_core_city_warden",
    "name": "万帝镇守使",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "role": "optional_bastion_challenge",
    "doesNotGateAuthorityOrMainline": true,
    "mechName": "城心三层共振",
    "trigger": "combat_start_snapshot",
    "tiers": {
      "unprepared": {
        "condition": "未完成 K03",
        "resonanceStacks": 3,
        "atkBonusPct": 0.36,
        "atkMult": 1.36,
        "extraDmgReduction": 0.24,
        "dmgTakenMult": 0.76
      },
      "k03Only": {
        "condition": "仅完成 K03（flag_v12_c04_puz_k03_cleared）",
        "resonanceStacks": 1,
        "atkBonusPct": 0.12,
        "atkMult": 1.12,
        "extraDmgReduction": 0.08,
        "dmgTakenMult": 0.92
      },
      "k03AndSide03": {
        "condition": "同时完成 K03 与 支线 q_v12_c04_side_03（含 18-11）",
        "resonanceStacks": 1,
        "atkBonusPct": 0.12,
        "atkMult": 1.12,
        "extraDmgReduction": 0.04,
        "dmgTakenMult": 0.96
      }
    },
    "explicitProhibitions": {
      "no50PctExtraPulse": true,
      "noMonsterSummon": true,
      "noResonanceStackRecovery": true,
      "noFiniteRevival": true
    },
    "stateFields": [
      "resonanceStacksSnapshot",
      "atkMultSnapshot",
      "extraDmgReductionSnapshot"
    ],
    "hudTemplate": "城心共振：{{stacks}} 层（攻击 ×{{atkMult}}，额外减伤 {{drPct}}%）"
  },
  {
    "monsterId": "v12_boss_core_palace_emperor",
    "name": "始祖亲随镇殿仙帝",
    "mapId": "xii_m19_dark_stone_palaces",
    "role": "main_boss_q_ch6_02",
    "preservedBaseStats": true,
    "preservedEmptyPhases": true,
    "mechName": "石殿意识干预增幅",
    "trigger": "combat_start_snapshot",
    "tiers": {
      "unprepared": {
        "condition": "K06 合法完成阶段 < 2",
        "atkMult": 1.2,
        "dmgTakenMult": 0.8333333333333334,
        "effectiveDmgReductionPct": 0.16666666666666663
      },
      "k06Partial2Stages": {
        "condition": "K06 合法完成至少 2 阶段（flag_v12_c04_palace_study_partial）",
        "atkMult": 1.1,
        "dmgTakenMult": 0.9090909090909091,
        "effectiveDmgReductionPct": 0.09090909090909094
      },
      "k06AllCleared": {
        "condition": "K06 全部 4 阶段完成（flag_v12_c04_puz_k06_cleared）",
        "atkMult": 1,
        "dmgTakenMult": 1,
        "effectiveDmgReductionPct": 0
      }
    },
    "explicitProhibitions": {
      "noInvented60Or30PhaseShields": true,
      "keepProductionBaseHpAndDrops": true,
      "prepMustBeObtainableBeforeBoss": true
    },
    "stateFields": [
      "palaceEmperorAtkMultSnapshot",
      "palaceEmperorDmgTakenMultSnapshot"
    ],
    "hudTemplate": "石殿意识增幅：ATK ×{{atkMult}} / 承伤 ×{{dmgTakenMult}}（K06 分档解除）"
  },
  {
    "monsterId": "v12_boss_core_consciousness_echo",
    "name": "高原意识·深渊投影",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "role": "chapter_challenge_non_blocking_p7_m22",
    "mechName": "20秒三态意识循环",
    "trigger": "periodic_20s_three_mutually_exclusive_phases",
    "cycleTotalSec": 20,
    "mutuallyExclusivePhases": true,
    "phasesSchedule": [
      {
        "phase": "condense",
        "label": "意识凝聚",
        "startSec": 0,
        "endSec": 8,
        "durationSec": 8,
        "base": {
          "bossDmgReduction": 0.35
        },
        "withK09": {
          "bossDmgReduction": 0.2
        },
        "withK10": {
          "bossDmgReduction": 0.35
        }
      },
      {
        "phase": "suppress",
        "label": "意识压制",
        "startSec": 8,
        "endSec": 14,
        "durationSec": 6,
        "base": {
          "playerOutputSuppressRatio": 0.25,
          "onPhaseEntryRawErosion": 2.5
        },
        "withK09": {
          "playerOutputSuppressRatio": 0.15,
          "onPhaseEntryRawErosion": 1.5
        },
        "withK10": {
          "playerOutputSuppressRatio": 0.25,
          "onPhaseEntryRawErosion": 2.5
        }
      },
      {
        "phase": "unstable",
        "label": "意识失稳",
        "startSec": 14,
        "endSec": 20,
        "durationSec": 6,
        "base": {
          "bossDmgTakenBonusRatio": 0.2
        },
        "withK09": {
          "bossDmgTakenBonusRatio": 0.2
        },
        "withK10": {
          "bossDmgTakenBonusRatio": 0.3
        }
      }
    ],
    "prepIndependenceRule": "K09（凝聚减伤+压制/侵蚀削弱）与 K10（失稳承伤提高+20%→+30%）各自独立校验并生效。",
    "explicitProhibitions": {
      "noEarlyWriteXii24State": true,
      "noEarlyGrantP8OrEndgameResearch": true,
      "noArtificialMinCombatDuration": true,
      "noArtificialForcedHpLocks": true
    },
    "stateFields": [
      "echoCycleElapsedSec",
      "echoPhase",
      "echoSuppressEntryTriggeredCycleIndex"
    ],
    "hudTemplate": "深渊三态：{{phaseLabel}}（0–8s凝聚 / 8–14s压制 / 14–20s失稳）"
  }
];
export const VOLUME12_C04_CORE_BOSS_MECH_MAP: Readonly<Record<string, Volume12C04CoreBossMechConfig>> = Object.fromEntries(VOLUME12_C04_CORE_BOSS_MECHANICS.map((b) => [b.monsterId, b]));

export const VOLUME12_C04_PREP_ENTRIES: readonly Volume12C04PrepEntry[] = [
  {
    "flagId": "flag_v12_c04_puz_k03_cleared",
    "sourceType": "puzzle",
    "sourceId": "puz_v12_c04_k03_bastion_array",
    "requiredStageCount": 4,
    "targetBossId": "v12_boss_core_city_warden",
    "effectSummary": "万帝镇守使共振 3层(+36% ATK/24% DR) → 1层(+12% ATK/8% DR)"
  },
  {
    "flagId": "flag_v12_c04_side_03_cleared",
    "sourceType": "side_quest_with_node_m18_11",
    "sourceId": "q_v12_c04_side_03",
    "targetBossId": "v12_boss_core_city_warden",
    "requiresAlso": [
      "flag_v12_c04_puz_k03_cleared"
    ],
    "effectSummary": "配合 K03 将万帝镇守使额外减伤从 8% 进一步降至 4%（攻击仍为+12%）"
  },
  {
    "flagId": "flag_v12_c04_prep_attendant_blood",
    "sourceType": "puzzle_partial",
    "sourceId": "puz_v12_c04_k05_ten_palaces_dao",
    "requiredStageCount": 2,
    "targetBossId": "v12_boss_core_attendant_blood",
    "effectSummary": "血源帝侍回血 0.8%(上限20%) → 0.56%(上限14%)"
  },
  {
    "flagId": "flag_v12_c04_prep_attendant_wither",
    "sourceType": "puzzle_partial",
    "sourceId": "puz_v12_c04_k05_ten_palaces_dao",
    "requiredStageCount": 2,
    "targetBossId": "v12_boss_core_attendant_wither",
    "effectSummary": "枯寂帝侍降疗效率 35% → 25%"
  },
  {
    "flagId": "flag_v12_c04_prep_attendant_erosion",
    "sourceType": "puzzle_partial",
    "sourceId": "puz_v12_c04_k05_ten_palaces_dao",
    "requiredStageCount": 2,
    "targetBossId": "v12_boss_core_attendant_erosion",
    "effectSummary": "蚀道帝侍输出压制 25% → 18%"
  },
  {
    "flagId": "flag_v12_c04_prep_attendant_cycle",
    "sourceType": "puzzle_full",
    "sourceId": "puz_v12_c04_k05_ten_palaces_dao",
    "requiredStageCount": 5,
    "targetBossId": "v12_boss_core_attendant_cycle",
    "effectSummary": "轮灭帝侍复生血量 18% → 10%"
  },
  {
    "flagId": "flag_v12_c04_prep_attendant_void",
    "sourceType": "puzzle_full",
    "sourceId": "puz_v12_c04_k05_ten_palaces_dao",
    "requiredStageCount": 5,
    "targetBossId": "v12_boss_core_attendant_void",
    "effectSummary": "虚无帝侍虚化减伤 30% → 20%"
  },
  {
    "flagId": "flag_v12_c04_prep_attendant_burial",
    "sourceType": "puzzle_full",
    "sourceId": "puz_v12_c04_k05_ten_palaces_dao",
    "requiredStageCount": 5,
    "targetBossId": "v12_boss_core_attendant_burial",
    "effectSummary": "葬世帝侍重击倍率 1.60 → 1.35"
  },
  {
    "flagId": "flag_v12_c04_prep_attendant_soul",
    "sourceType": "puzzle_full",
    "sourceId": "puz_v12_c04_k05_ten_palaces_dao",
    "requiredStageCount": 5,
    "targetBossId": "v12_boss_core_attendant_soul",
    "effectSummary": "魂寂帝侍压制时长 6s → 4s"
  },
  {
    "flagId": "flag_v12_c04_palace_study_partial",
    "sourceType": "puzzle_partial",
    "sourceId": "puz_v12_c04_k06_consciousness_array",
    "requiredStageCount": 2,
    "targetBossId": "v12_boss_core_palace_emperor",
    "effectSummary": "始祖亲随镇殿仙帝意识增幅 ATK×1.20/承伤×1/1.20 → ATK×1.10/承伤×1/1.10"
  },
  {
    "flagId": "flag_v12_c04_puz_k06_cleared",
    "sourceType": "puzzle_full",
    "sourceId": "puz_v12_c04_k06_consciousness_array",
    "requiredStageCount": 4,
    "targetBossId": "v12_boss_core_palace_emperor",
    "effectSummary": "彻底剥离镇殿仙帝意识增幅至 ATK×1.00 / 承伤×1.00"
  },
  {
    "flagId": "flag_v12_c04_prep_attendant_reversal",
    "sourceType": "puzzle_full",
    "sourceId": "puz_v12_c04_k06_consciousness_array",
    "requiredStageCount": 4,
    "targetBossId": "v12_boss_core_attendant_reversal",
    "effectSummary": "逆命帝侍阈值回血 15% → 8%"
  },
  {
    "flagId": "flag_v12_c04_prep_attendant_defilement",
    "sourceType": "puzzle_full",
    "sourceId": "puz_v12_c04_k06_consciousness_array",
    "requiredStageCount": 4,
    "targetBossId": "v12_boss_core_attendant_defilement",
    "effectSummary": "万秽帝侍基础侵蚀 1.8/10s → 0.9/10s"
  },
  {
    "flagId": "flag_v12_c04_prep_attendant_origin",
    "sourceType": "puzzle_full",
    "sourceId": "puz_v12_c04_k06_consciousness_array",
    "requiredStageCount": 4,
    "targetBossId": "v12_boss_core_attendant_origin",
    "effectSummary": "归源帝侍本源护盾 10% → 7%"
  },
  {
    "flagId": "flag_v12_c04_puz_k09_cleared",
    "sourceType": "puzzle",
    "sourceId": "puz_v12_c04_k09_consciousness_spectrum",
    "requiredStageCount": 4,
    "targetBossId": "v12_boss_core_consciousness_echo",
    "effectSummary": "深渊投影凝聚减伤 35%→20%、压制输出-25%→-15%、入压侵蚀 2.5→1.5"
  },
  {
    "flagId": "flag_v12_c04_puz_k10_cleared",
    "sourceType": "puzzle",
    "sourceId": "puz_v12_c04_k10_cross_verify",
    "requiredStageCount": 3,
    "targetBossId": "v12_boss_core_consciousness_echo",
    "effectSummary": "独立提高深渊投影失稳期 Boss 承伤加成 +20% → +30%"
  }
];

export const VOLUME12_C04_REWARD_LEDGER: readonly Volume12C04RewardLedgerEntry[] = [
  {
    "settlementSourceId": "rew_c04_m17_02",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m17_02",
    "displayIndex": "17-01",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m17_03",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m17_03",
    "displayIndex": "17-02",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": "puz_v12_c04_k01_triple_order",
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m17_04",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m17_04",
    "displayIndex": "17-03",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m17_05",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m17_05",
    "displayIndex": "17-04",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m17_06",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m17_06",
    "displayIndex": "17-06",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m17_07",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m17_07",
    "displayIndex": "17-07",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": "puz_v12_c04_k02_nameless_memory",
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m17_08",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m17_08",
    "displayIndex": "17-08",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m17_09",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m17_09",
    "displayIndex": "17-09",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m17_10",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m17_10",
    "displayIndex": "17-10",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m17_11",
    "sourceCategory": "node_repeat",
    "sourceRef": "node_v12_c04_m17_11",
    "displayIndex": "17-11",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "copper": 3000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "重复节点首赏一次性(第2+次见repeatable-node-config)",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m17_12",
    "sourceCategory": "node_repeat",
    "sourceRef": "node_v12_c04_m17_12",
    "displayIndex": "17-12",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "copper": 3000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "重复节点首赏一次性(第2+次见repeatable-node-config)",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_02",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m18_02",
    "displayIndex": "18-02",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_04",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m18_04",
    "displayIndex": "18-04",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_05",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m18_05",
    "displayIndex": "18-05",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_06",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m18_06",
    "displayIndex": "18-06",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_07",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m18_07",
    "displayIndex": "18-07",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_08",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m18_08",
    "displayIndex": "18-08",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_09",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m18_09",
    "displayIndex": "18-09",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_10",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m18_10",
    "displayIndex": "18-10",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": "puz_v12_c04_k04_era_roster",
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_11",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m18_11",
    "displayIndex": "18-11",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_12",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m18_12",
    "displayIndex": "18-12",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_13",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m18_13",
    "displayIndex": "18-13",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_14",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m18_14",
    "displayIndex": "18-14",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_15",
    "sourceCategory": "node_repeat",
    "sourceRef": "node_v12_c04_m18_15",
    "displayIndex": "18-15",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 3000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 1,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "重复节点首赏一次性(第2+次见repeatable-node-config)",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m18_16",
    "sourceCategory": "node_repeat",
    "sourceRef": "node_v12_c04_m18_16",
    "displayIndex": "18-16",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 3000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 1,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "重复节点首赏一次性(第2+次见repeatable-node-config)",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_02",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m19_02",
    "displayIndex": "19-02",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 2,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_03",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m19_03",
    "displayIndex": "19-03",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 2,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_04",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m19_04",
    "displayIndex": "19-04",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 2,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_05",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m19_05",
    "displayIndex": "19-05",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 2,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_06",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m19_06",
    "displayIndex": "19-06",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 2,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_07",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m19_07",
    "displayIndex": "19-07",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 2,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_08",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m19_08",
    "displayIndex": "19-08",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 2,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_09",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m19_09",
    "displayIndex": "19-09",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 2,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_10",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m19_10",
    "displayIndex": "19-10",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 2,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_11",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m19_11",
    "displayIndex": "19-11",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 2,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_13",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m19_13",
    "displayIndex": "19-13",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 2,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": "puz_v12_c04_k06_consciousness_array",
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_14",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m19_14",
    "displayIndex": "19-14",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_15",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m19_15",
    "displayIndex": "19-15",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_16",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m19_16",
    "displayIndex": "19-16",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_17",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m19_17",
    "displayIndex": "19-17",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_18",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m19_18",
    "displayIndex": "19-18",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_19",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m19_19",
    "displayIndex": "19-19",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_20",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m19_20",
    "displayIndex": "19-20",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_21",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m19_21",
    "displayIndex": "19-21",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_22",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m19_22",
    "displayIndex": "19-22",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_23",
    "sourceCategory": "node_repeat",
    "sourceRef": "node_v12_c04_m19_23",
    "displayIndex": "19-23",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 3000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "重复节点首赏一次性(第2+次见repeatable-node-config)",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m19_24",
    "sourceCategory": "node_repeat",
    "sourceRef": "node_v12_c04_m19_24",
    "displayIndex": "19-24",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 3000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "重复节点首赏一次性(第2+次见repeatable-node-config)",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_01",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m20_01",
    "displayIndex": "20-01",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_02",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m20_02",
    "displayIndex": "20-02",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_03",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m20_03",
    "displayIndex": "20-03",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_06",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m20_06",
    "displayIndex": "20-06",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_07",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m20_07",
    "displayIndex": "20-07",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_08",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m20_08",
    "displayIndex": "20-08",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_09",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m20_09",
    "displayIndex": "20-09",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_10",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m20_10",
    "displayIndex": "20-10",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": "puz_v12_c04_k08_primordial_circuit",
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_11",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m20_11",
    "displayIndex": "20-11",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_12",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m20_12",
    "displayIndex": "20-12",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_13",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m20_13",
    "displayIndex": "20-13",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 1,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_14",
    "sourceCategory": "node_repeat",
    "sourceRef": "node_v12_c04_m20_14",
    "displayIndex": "20-14",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 3000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "重复节点首赏一次性(第2+次见repeatable-node-config)",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_15",
    "sourceCategory": "node_repeat",
    "sourceRef": "node_v12_c04_m20_15",
    "displayIndex": "20-15",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 3000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "重复节点首赏一次性(第2+次见repeatable-node-config)",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m20_16",
    "sourceCategory": "node_repeat",
    "sourceRef": "node_v12_c04_m20_16",
    "displayIndex": "20-16",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 3000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "重复节点首赏一次性(第2+次见repeatable-node-config)",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_01",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m21_01",
    "displayIndex": "21-01",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_02",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m21_02",
    "displayIndex": "21-02",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_04",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m21_04",
    "displayIndex": "21-04",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": "puz_v12_c04_k09_consciousness_spectrum",
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_06",
    "sourceCategory": "node_main",
    "sourceRef": "node_v12_c04_m21_06",
    "displayIndex": "21-06",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 4500000,
    "l1Qty": 3,
    "l2Qty": 1,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_08",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m21_08",
    "displayIndex": "21-08",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_09",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m21_09",
    "displayIndex": "21-09",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_10",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m21_10",
    "displayIndex": "21-10",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_11",
    "sourceCategory": "node_side",
    "sourceRef": "node_v12_c04_m21_11",
    "displayIndex": "21-11",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 4000000,
    "l1Qty": 2,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": "puz_v12_c04_k10_cross_verify",
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_12",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m21_12",
    "displayIndex": "21-12",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_13",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m21_13",
    "displayIndex": "21-13",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_14",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m21_14",
    "displayIndex": "21-14",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_15",
    "sourceCategory": "node_hidden",
    "sourceRef": "node_v12_c04_m21_15",
    "displayIndex": "21-15",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 5500000,
    "l1Qty": 3,
    "l2Qty": 1,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "C04新增一次性探索节点",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_16",
    "sourceCategory": "node_repeat",
    "sourceRef": "node_v12_c04_m21_16",
    "displayIndex": "21-16",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 3000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "重复节点首赏一次性(第2+次见repeatable-node-config)",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_17",
    "sourceCategory": "node_repeat",
    "sourceRef": "node_v12_c04_m21_17",
    "displayIndex": "21-17",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 3000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "重复节点首赏一次性(第2+次见repeatable-node-config)",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_m21_18",
    "sourceCategory": "node_repeat",
    "sourceRef": "node_v12_c04_m21_18",
    "displayIndex": "21-18",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 3000000,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "重复节点首赏一次性(第2+次见repeatable-node-config)",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_c04_puz_k03",
    "sourceCategory": "puzzle_independent",
    "sourceRef": "puz_v12_c04_k03_bastion_array",
    "displayIndex": "18-04",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 5000000,
    "l1Qty": 8,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 2,
    "blackGoldQty": 2,
    "daoTrace": 0,
    "permStat": 0,
    "mergedPuzzleId": null,
    "note": "K03独立机关结算(其余9座机关分别依宿主节点或保留历史奖励边界)",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_q_v12_c04_side_01",
    "sourceCategory": "side_quest",
    "sourceRef": "q_v12_c04_side_01",
    "displayIndex": "S01",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "copper": 6000000,
    "l1Qty": 4,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "relicId": "relic_xii_c04_01",
    "note": "支线《无名帝者》→ 唯一遗物 relic_xii_c04_01",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_q_v12_c04_side_02",
    "sourceCategory": "side_quest",
    "sourceRef": "q_v12_c04_side_02",
    "displayIndex": "S02",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "copper": 6000000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "relicId": "relic_xii_c04_02",
    "note": "支线《秩序之外》→ 唯一遗物 relic_xii_c04_02",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_q_v12_c04_side_03",
    "sourceCategory": "side_quest",
    "sourceRef": "q_v12_c04_side_03",
    "displayIndex": "S03",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 6000000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "relicId": "relic_xii_c04_03",
    "note": "支线《万帝残军》→ 唯一遗物 relic_xii_c04_03",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_q_v12_c04_side_04",
    "sourceCategory": "side_quest",
    "sourceRef": "q_v12_c04_side_04",
    "displayIndex": "S04",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "copper": 6000000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "relicId": "relic_xii_c04_04",
    "note": "支线《被遗忘的纪元》→ 唯一遗物 relic_xii_c04_04",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_q_v12_c04_side_05",
    "sourceCategory": "side_quest",
    "sourceRef": "q_v12_c04_side_05",
    "displayIndex": "S05",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 6000000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "relicId": "relic_xii_c04_05",
    "note": "支线《血肉与轮灭》→ 唯一遗物 relic_xii_c04_05",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_q_v12_c04_side_06",
    "sourceCategory": "side_quest",
    "sourceRef": "q_v12_c04_side_06",
    "displayIndex": "S06",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 6000000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "relicId": "relic_xii_c04_06",
    "note": "支线《十殿黑暗道统》→ 唯一遗物 relic_xii_c04_06",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_q_v12_c04_side_07",
    "sourceCategory": "side_quest",
    "sourceRef": "q_v12_c04_side_07",
    "displayIndex": "S07",
    "mapId": "xii_m19_dark_stone_palaces",
    "copper": 6000000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "relicId": "relic_xii_c04_07",
    "note": "支线《空置的始祖之座》→ 唯一遗物 relic_xii_c04_07",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_q_v12_c04_side_08",
    "sourceCategory": "side_quest",
    "sourceRef": "q_v12_c04_side_08",
    "displayIndex": "S08",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 6000000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "relicId": "relic_xii_c04_08",
    "note": "支线《不再醒来的古棺》→ 唯一遗物 relic_xii_c04_08",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_q_v12_c04_side_09",
    "sourceCategory": "side_quest",
    "sourceRef": "q_v12_c04_side_09",
    "displayIndex": "S09",
    "mapId": "xii_m20_ancestor_slumber_court",
    "copper": 6000000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "relicId": "relic_xii_c04_09",
    "note": "支线《复生之外的死亡》→ 唯一遗物 relic_xii_c04_09",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_q_v12_c04_side_10",
    "sourceCategory": "side_quest",
    "sourceRef": "q_v12_c04_side_10",
    "displayIndex": "S10",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 6000000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "relicId": "relic_xii_c04_10",
    "note": "支线《万古残梦》→ 唯一遗物 relic_xii_c04_10",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_q_v12_c04_side_11",
    "sourceCategory": "side_quest",
    "sourceRef": "q_v12_c04_side_11",
    "displayIndex": "S11",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 6000000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "relicId": "relic_xii_c04_11",
    "note": "支线《高原低语》→ 唯一遗物 relic_xii_c04_11",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_q_v12_c04_side_12",
    "sourceCategory": "side_quest",
    "sourceRef": "q_v12_c04_side_12",
    "displayIndex": "S12",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "copper": 6000000,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "relicId": "relic_xii_c04_12",
    "note": "支线《原初之外》→ 唯一遗物 relic_xii_c04_12",
    "activationStage": "IMPL-A"
  },
  {
    "settlementSourceId": "rew_ach_v12_c04_core_explorer",
    "sourceCategory": "collection_achievement",
    "sourceRef": "ach_v12_c04_core_explorer",
    "displayIndex": "ach_v12_c04_core_explorer",
    "mapId": "core_global",
    "copper": 15000000,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "titleGranted": null,
    "note": "集齐 4 件核心遗物成就奖励",
    "activationStage": "IMPL-C"
  },
  {
    "settlementSourceId": "rew_ach_v12_c04_eternal_tracer",
    "sourceCategory": "collection_achievement",
    "sourceRef": "ach_v12_c04_eternal_tracer",
    "displayIndex": "ach_v12_c04_eternal_tracer",
    "mapId": "core_global",
    "copper": 25000000,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "titleGranted": "title_v12_c04_emperor_tracer",
    "note": "集齐 8 件核心遗物成就奖励",
    "activationStage": "IMPL-C"
  },
  {
    "settlementSourceId": "rew_ach_v12_c04_plateau_witness",
    "sourceCategory": "collection_achievement",
    "sourceRef": "ach_v12_c04_plateau_witness",
    "displayIndex": "ach_v12_c04_plateau_witness",
    "mapId": "core_global",
    "copper": 40000000,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "blackGoldQty": 0,
    "daoTrace": 0,
    "permStat": 0,
    "titleGranted": "title_v12_c04_plateau_knower",
    "note": "集齐 12 件核心遗物成就奖励",
    "activationStage": "IMPL-C"
  }
];
export const VOLUME12_C04_REWARD_LEDGER_MAP: Readonly<Record<string, Volume12C04RewardLedgerEntry>> = Object.fromEntries(VOLUME12_C04_REWARD_LEDGER.map((r) => [r.settlementSourceId, r]));

export const VOLUME12_C04_RELICS: readonly Volume12C04RelicConfig[] = [
  {
    "relicId": "relic_xii_c04_01",
    "name": "无名帝者铭牌",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "sourceQuestId": "q_v12_c04_side_01",
    "description": "背面残留乱古末期巡守编号的破碎铭牌，证明哪怕名字被高原抹平，仍有人试图留下记号。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c04_02",
    "name": "破碎律令碑片",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "sourceQuestId": "q_v12_c04_side_02",
    "description": "核心门庭旧日秩序未堕化前留下的石碑残片，与新设律令对照更显冰冷。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c04_03",
    "name": "黑暗帝军残旗",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "sourceQuestId": "q_v12_c04_side_03",
    "description": "浸染黑雾与玄血的万帝城古战旗残幅，背角还压着暗纹军籍烙印。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c04_04",
    "name": "失落纪元兵籍",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "sourceQuestId": "q_v12_c04_side_04",
    "description": "封存了历次黑暗大祭战死后即被“再编”的守军名册，行字冷峻无情。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c04_05",
    "name": "血源重构残卷",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceQuestId": "q_v12_c04_side_05",
    "description": "血源与轮灭两殿留存的比对手稿，揭示亲随有限续航为何无法媲美古棺真源。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c04_06",
    "name": "十殿道统残册",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceQuestId": "q_v12_c04_side_06",
    "description": "梳理十大黑暗石殿各自堕化道则的总录残册，为分辨十亲随体系的重要证物。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c04_07",
    "name": "无主石殿印记",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceQuestId": "q_v12_c04_side_07",
    "description": "自空置崇高石座旁拓下的朝拜印记，印证始祖真身另有所在。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c04_08",
    "name": "沉眠古棺残钉",
    "mapId": "xii_m20_ancestor_slumber_court",
    "sourceQuestId": "q_v12_c04_side_08",
    "description": "曾钉入黑石沉眠古棺边缘的半截乌钉，剥离锚点后便不再受微光滋养。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c04_09",
    "name": "断裂复生锚片",
    "mapId": "xii_m20_ancestor_slumber_court",
    "sourceQuestId": "q_v12_c04_side_09",
    "description": "从脉管分支截取的无活性锚片，保留了冗余网络自动绕行的瞬间纹路。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c04_10",
    "name": "纪元意识残晶",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "sourceQuestId": "q_v12_c04_side_10",
    "description": "沉渊边缘凝聚出一段尚未彻底同化入高原意志的往古文明梦境微晶。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c04_11",
    "name": "深渊波谱残页",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "sourceQuestId": "q_v12_c04_side_11",
    "description": "强行顶住深渊低语录下的意识频率残页，字里行间闪现紊乱的三态节律。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c04_12",
    "name": "原初共振印记",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "sourceQuestId": "q_v12_c04_side_12",
    "description": "在意识与物质交叉边界撕开的瞬息印记，证明“高原有灵”三元互为闭环。",
    "activationStage": "IMPL-C"
  }
];
export const VOLUME12_C04_RELIC_MAP: Readonly<Record<string, Volume12C04RelicConfig>> = Object.fromEntries(VOLUME12_C04_RELICS.map((r) => [r.relicId, r]));

export const VOLUME12_C04_ACHIEVEMENTS: readonly Volume12C04AchievementConfig[] = [
  {
    "achievementId": "ach_v12_c04_core_explorer",
    "name": "核心探秘者",
    "requiredRelicCount": 4,
    "rewardCopper": 15000000,
    "settlementSourceId": "rew_ach_v12_c04_core_explorer",
    "titleGranted": null,
    "description": "于高原核心五图合法收集满 4 件核心遗物，揭示外殿门庭与镇守秩序秘闻。",
    "activationStage": "IMPL-C"
  },
  {
    "achievementId": "ach_v12_c04_eternal_tracer",
    "name": "万古溯源者",
    "requiredRelicCount": 8,
    "rewardCopper": 25000000,
    "settlementSourceId": "rew_ach_v12_c04_eternal_tracer",
    "titleGranted": "title_v12_c04_emperor_tracer",
    "titleAlsoRequires": "ten_palaces_challenge_cleared",
    "description": "收集满 8 件核心遗物并完成十殿溯源探索，见证明代万帝归寂背后的真相。",
    "activationStage": "IMPL-C"
  },
  {
    "achievementId": "ach_v12_c04_plateau_witness",
    "name": "高原见证者",
    "requiredRelicCount": 12,
    "rewardCopper": 40000000,
    "settlementSourceId": "rew_ach_v12_c04_plateau_witness",
    "titleGranted": "title_v12_c04_plateau_knower",
    "titleAlsoRequires": null,
    "description": "集齐全部 12 件核心五图遗物，完整见证从叩问门庭至深渊有灵的整个核心篇章。",
    "activationStage": "IMPL-C"
  }
];
export const VOLUME12_C04_ACHIEVEMENT_MAP: Readonly<Record<string, Volume12C04AchievementConfig>> = Object.fromEntries(VOLUME12_C04_ACHIEVEMENTS.map((a) => [a.achievementId, a]));

export const VOLUME12_C04_TITLES: readonly Volume12C04TitleConfig[] = [
  {
    "titleId": "title_v12_c04_emperor_tracer",
    "name": "万帝寻踪者",
    "tier": "legendary",
    "unlockSummary": "集齐 8 件 CONTENT-04 核心遗物且完成黑暗石殿群十殿亲随章节挑战（零属性纪念称号）。",
    "equippedBonuses": {},
    "passiveBonuses": {},
    "zeroPermanentStats": true,
    "blocksProgression": false,
    "activationStage": "IMPL-C"
  },
  {
    "titleId": "title_v12_c04_plateau_knower",
    "name": "高原知命者",
    "tier": "legendary",
    "unlockSummary": "集齐全部 12 件 CONTENT-04 核心遗物（零属性纪念称号）。",
    "equippedBonuses": {},
    "passiveBonuses": {},
    "zeroPermanentStats": true,
    "blocksProgression": false,
    "activationStage": "IMPL-C"
  }
];
export const VOLUME12_C04_TITLE_MAP: Readonly<Record<string, Volume12C04TitleConfig>> = Object.fromEntries(VOLUME12_C04_TITLES.map((t) => [t.titleId, t]));

export const VOLUME12_C04_EVIDENCE_SPECS: readonly Volume12C04EvidenceSpec[] = [
  {
    "evidenceId": "ev_core_order_stele",
    "title": "万古秩序碑",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "sourceNodeId": "node_v12_c04_m17_02",
    "displayIndex": "17-01",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_order_array",
    "title": "黑暗律令古阵",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "sourceNodeId": "node_v12_c04_m17_03",
    "displayIndex": "17-02",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_order_echo",
    "title": "秩序之外的残响",
    "mapId": "xii_m17_ancestor_slumber_gate",
    "sourceNodeId": "node_v12_c04_m17_10",
    "displayIndex": "17-10",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_order_bastion_hub",
    "title": "万帝镇守中枢",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "sourceNodeId": "node_v12_c04_m18_04",
    "displayIndex": "18-04",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_order_underground_eye",
    "title": "万帝城地下阵眼",
    "mapId": "xii_m18_myriad_emperor_bastion",
    "sourceNodeId": "node_v12_c04_m18_14",
    "displayIndex": "18-14",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_palace_blood",
    "title": "血源殿",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceNodeId": "node_v12_c04_m19_02",
    "displayIndex": "19-02",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_palace_wither",
    "title": "枯寂殿",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceNodeId": "node_v12_c04_m19_03",
    "displayIndex": "19-03",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_palace_erosion",
    "title": "蚀道殿",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceNodeId": "node_v12_c04_m19_04",
    "displayIndex": "19-04",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_palace_cycle",
    "title": "轮灭殿",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceNodeId": "node_v12_c04_m19_05",
    "displayIndex": "19-05",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_palace_void",
    "title": "虚无殿",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceNodeId": "node_v12_c04_m19_06",
    "displayIndex": "19-06",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_palace_burial",
    "title": "葬世殿",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceNodeId": "node_v12_c04_m19_07",
    "displayIndex": "19-07",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_palace_soul",
    "title": "魂寂殿",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceNodeId": "node_v12_c04_m19_08",
    "displayIndex": "19-08",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_palace_reversal",
    "title": "逆命殿",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceNodeId": "node_v12_c04_m19_09",
    "displayIndex": "19-09",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_palace_defilement",
    "title": "万秽殿",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceNodeId": "node_v12_c04_m19_10",
    "displayIndex": "19-10",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_palace_origin",
    "title": "归源殿",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceNodeId": "node_v12_c04_m19_11",
    "displayIndex": "19-11",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_palace_11th_record",
    "title": "被封存的第十一份记录",
    "mapId": "xii_m19_dark_stone_palaces",
    "sourceNodeId": "node_v12_c04_m19_19",
    "displayIndex": "19-19",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_coffin_shell",
    "title": "万古沉眠古棺",
    "mapId": "xii_m20_ancestor_slumber_court",
    "sourceNodeId": "node_v12_c04_m20_02",
    "displayIndex": "20-02",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_coffin_flesh",
    "title": "血肉重凝痕迹",
    "mapId": "xii_m20_ancestor_slumber_court",
    "sourceNodeId": "node_v12_c04_m20_03",
    "displayIndex": "20-03",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_coffin_anchor",
    "title": "复生锚点总录",
    "mapId": "xii_m20_ancestor_slumber_court",
    "sourceNodeId": "node_v12_c04_m20_06",
    "displayIndex": "20-06",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_coffin_interrupt",
    "title": "古棺供能干扰",
    "mapId": "xii_m20_ancestor_slumber_court",
    "sourceNodeId": "node_v12_c04_m20_10",
    "displayIndex": "20-10",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_consciousness_echo",
    "title": "高原意识残响",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "sourceNodeId": "node_v12_c04_m21_02",
    "displayIndex": "21-02",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_consciousness_resonance",
    "title": "原初物质共振",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "sourceNodeId": "node_v12_c04_m21_04",
    "displayIndex": "21-04",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  },
  {
    "evidenceId": "ev_core_consciousness_projection",
    "title": "局部意识投影",
    "mapId": "xii_m21_plateau_consciousness_abyss",
    "sourceNodeId": "node_v12_c04_m21_06",
    "displayIndex": "21-06",
    "researchPctDelta": 0,
    "createsFourthTrack": false,
    "note": "CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。"
  }
];
export const VOLUME12_C04_EVIDENCE_SPEC_MAP: Readonly<Record<string, Volume12C04EvidenceSpec>> = Object.fromEntries(VOLUME12_C04_EVIDENCE_SPECS.map((e) => [e.evidenceId, e]));
export const VOLUME12_C04_EVIDENCE_BY_NODE_MAP: Readonly<Record<string, Volume12C04EvidenceSpec>> = Object.fromEntries(VOLUME12_C04_EVIDENCE_SPECS.map((e) => [e.sourceNodeId, e]));

export const VOLUME12_C04_MOD_ID: ModPackId = 'perfect_zhetian';

