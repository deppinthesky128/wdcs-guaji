// Auto-converged from Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 authoritative configuration pack.
// Read-only typed production data layer — runtime never reads docs/reports/.
// All unresolved candidate/pending fields are removed; every non-legacy asset stays dormant behind its activationStage until IMPL-A/B/C.

import type {
  ModPackId,
  Volume12AuthorityLevel,
  Volume12C03ActivationStage,
} from '../types';

export const VOLUME12_C03_EFFECTIVE_ATTACK_DEFINITION =
  "Boss主动攻击事件实际造成正数玩家生命伤害；多段攻击按一次事件计数；闪避、零伤害、反伤、环境侵蚀不计入。" as const;

export const VOLUME12_C03_PREP_FLAGS = {
  fiend01NineNether: 'flag_v12_c03_prep_fiend_01_nine_nether',
  fiend02GodStone: 'flag_v12_c03_prep_fiend_02_god_stone',
  fiend03HornedAnt: 'flag_v12_c03_prep_fiend_03_horned_ant',
  fiend04Kunpeng: 'flag_v12_c03_prep_fiend_04_kunpeng',
  fiend05TrueDragon: 'flag_v12_c03_prep_fiend_05_true_dragon',
  fiend06Phoenix: 'flag_v12_c03_prep_fiend_06_phoenix',
  fiend07Qilin: 'flag_v12_c03_prep_fiend_07_qilin',
  fiend08ThunderEmperor: 'flag_v12_c03_prep_fiend_08_thunder_emperor',
  fiend09Gu: 'flag_v12_c03_prep_fiend_09_gu',
  fiend10NineLeafGrass: 'flag_v12_c03_prep_fiend_10_nine_leaf_grass',
  m16FourFiends: 'flag_v12_c03_prep_m16_four_fiends',
  anlan: 'flag_v12_c03_prep_anlan',
  revivalR1: 'flag_v12_c03_revival_prep_r1',
  revivalR2: 'flag_v12_c03_revival_prep_r2',
  revivalR3: 'flag_v12_c03_revival_prep_r3',
  revivalR4: 'flag_v12_c03_revival_prep_r4',
} as const;

export const VOLUME12_C03_LEGACY_NODE_IDS = [
  'node_v12_m10_grey_fog_observation',
  'node_v12_m11_sacrifice_cycle_audit',
  'node_v12_m12_yefan_henren_and_diguan',
  'node_v12_m13_huang_solitary_projection',
  'node_v12_m14_isolation_sampling',
  'node_v12_m15_fiend_dao_analysis',
  'node_v12_m16_anlan_mist_record',
] as const;

export interface Volume12C03ChapterMeta {
  readonly short: string;
  readonly mapId: string;
  readonly code: string;
  readonly name: string;
  readonly minAuthority: Volume12AuthorityLevel;
  readonly questId: string;
  readonly chapterTitle: string;
  readonly regionMatId: string;
  readonly regionMatName: string;
  readonly corruptionRatePerMin: number;
  readonly activationStage: Volume12C03ActivationStage;
}

export interface Volume12C03ItemQty {
  readonly itemId: string;
  readonly qty: number | readonly [number, number];
}

export interface Volume12C03NodeConfig {
  readonly key: string;
  readonly nodeId: string;
  readonly name: string;
  readonly designName: string;
  readonly mapId: string;
  readonly mapCode: string;
  readonly type: 'main' | 'side' | 'hidden' | 'repeat';
  readonly legacy: boolean;
  readonly activationStage: Volume12C03ActivationStage;
  readonly durationSec: number;
  readonly repeatable: boolean;
  readonly cooldownSec: number | null;
  readonly prerequisites: {
    readonly requiredMapId: string;
    readonly minAuthority: Volume12AuthorityLevel;
    readonly requiredMapUnlocked: boolean;
    readonly requiredNodes: readonly string[];
    readonly requiredFlags: readonly string[];
  };
  readonly rewards: {
    readonly copper: number;
    readonly items: readonly { readonly itemId: string; readonly qty: number }[];
    readonly flags: readonly string[];
    readonly randomStatBonusPct?: number;
  };
  readonly repeatRewards: {
    readonly copper: number;
    readonly items: readonly Volume12C03ItemQty[];
  } | null;
  readonly repeatKind: string | null;
  readonly completionFlags: readonly string[];
  readonly linkedQuestId: string | null;
  readonly linkedPuzzleId: string | null;
  readonly puzzleRole: string | null;
  readonly associatedBossIds: readonly string[];
  readonly mechanismPrep: {
    readonly code: string;
    readonly flag: string;
    readonly label: string;
  } | null;
  readonly narrative: string;
}

export interface Volume12C03QuestObjectiveSpec {
  readonly type: 'explore' | 'kill' | 'boss' | 'puzzle';
  readonly targetId: string;
  readonly targetName: string;
  readonly required: number;
}

export interface Volume12C03MainQuestConfig {
  readonly questId: string;
  readonly title: string;
  readonly chapterTitle: string;
  readonly requiredMapId: string;
  readonly prereqQuestId: string | null;
  readonly activationStage: Volume12C03ActivationStage;
  readonly originalObjectives: readonly Volume12C03QuestObjectiveSpec[];
  readonly appendedObjectives: readonly Volume12C03QuestObjectiveSpec[];
  readonly preservedReward: {
    readonly copper: number;
    readonly items: readonly { readonly itemId: string; readonly qty: number }[];
    readonly techniqueId: string | null;
    readonly plotFlags: readonly string[];
  };
  readonly narrative: string;
}

export interface Volume12C03SideQuestConfig {
  readonly questId: string;
  readonly key: string;
  readonly title: string;
  readonly mapId: string;
  readonly mapCode: string;
  readonly giverNpcId: string;
  readonly requiredMapId: string;
  readonly activationStage: Volume12C03ActivationStage;
  readonly description: string;
  readonly brief: string;
  readonly acceptConditions: {
    readonly mapUnlocked: boolean;
    readonly minAuthority: Volume12AuthorityLevel;
    readonly requiredPlotFlags: readonly string[];
    readonly requiredNodes: readonly string[];
  };
  readonly objectives: readonly Volume12C03QuestObjectiveSpec[];
  readonly rewards: {
    readonly copper: number;
    readonly items: readonly { readonly itemId: string; readonly qty: number }[];
    readonly relicId: string;
    readonly relicName: string;
    readonly flags: readonly string[];
  };
}

export interface Volume12C03PuzzleStageConfig {
  readonly stageId: string;
  readonly stageIndex: number;
  readonly title: string;
  readonly prompt: string;
  readonly options: readonly { readonly optionId: string; readonly label: string }[];
  readonly answerOptionId: string;
  readonly evidenceSourceNodeId: string;
  readonly evidenceSourceNodeKey: string;
  readonly evidenceNote: string;
  readonly wrongFeedback: string;
  readonly successFeedback: string;
  readonly stageFlag: string;
}

export interface Volume12C03PuzzleConfig {
  readonly puzzleId: string;
  readonly key: string;
  readonly name: string;
  readonly mapId: string;
  readonly mapShort: string;
  readonly minAuthority: Volume12AuthorityLevel;
  readonly activationStage: Volume12C03ActivationStage;
  readonly hostNodeId: string;
  readonly hostPolicy: string;
  readonly requiredNodes: readonly string[];
  readonly requiredFlags: readonly string[];
  readonly completionFlag: string;
  readonly optionalPrepMitigation: {
    readonly flag: string;
    readonly mode: string;
    readonly doesNotGateMainline: boolean;
    readonly multiplierOnAcquiredFiendPrep: number | null;
    readonly autoGrantsIndividualFiendFlags: boolean | null;
    readonly targetMonsterIds: readonly string[];
    readonly requiredIndividualFlags: readonly string[];
    readonly label: string;
  } | null;
  readonly decoupledPrepPolicy: string;
  readonly stageCount: number;
  readonly stages: readonly Volume12C03PuzzleStageConfig[];
  readonly rewardPolicy: {
    readonly mode: 'merged_into_host_node' | 'standalone';
    readonly settlementSourceId: string;
    readonly copper: number;
    readonly items: readonly { readonly itemId: string; readonly qty: number }[];
  };
  readonly summary: string;
}

export interface Volume12C03HiddenEventConfig {
  readonly eventId: string;
  readonly index: number;
  readonly nodeId: string;
  readonly mapId: string;
  readonly name: string;
  readonly category: '历史见证' | '先贤遗痕' | '原初物质秘闻' | '战斗机制秘闻';
  readonly activationStage: Volume12C03ActivationStage;
  readonly deterministic: boolean;
  readonly randomGateProbability: number;
  readonly requiredNodes: readonly string[];
  readonly requiredFlags: readonly string[];
  readonly responseText: string;
  readonly categoryEffectFlag: string;
  readonly completionFlag: string;
  readonly rewards: {
    readonly copper: number;
    readonly items: readonly { readonly itemId: string; readonly qty: number }[];
    readonly flags: readonly string[];
  };
  readonly mechanismPrep: {
    readonly code: string;
    readonly flag: string;
    readonly label: string;
  } | null;
}

export interface Volume12C03RepeatNodeConfig {
  readonly nodeId: string;
  readonly key: string;
  readonly name: string;
  readonly mapId: string;
  readonly activationStage: Volume12C03ActivationStage;
  readonly durationSec: number;
  readonly cooldownSec: number;
  readonly effectiveCycleSec: number;
  readonly runsPerHourSerial: number;
  readonly cooldownStartRule: string;
  readonly firstReward: {
    readonly copper: number;
    readonly items: readonly { readonly itemId: string; readonly qty: number }[];
    readonly flags: readonly string[];
  };
  readonly repeatReward: {
    readonly copper: number;
    readonly items: readonly Volume12C03ItemQty[];
  };
  readonly l2PerRun: number | readonly [number, number];
  readonly avgL2PerRun: number;
  readonly l2PerHourSerial: number;
}

export interface Volume12C03RevivalClassConfig {
  readonly classId: string;
  readonly monsterId: string;
  readonly name: string;
  readonly mapId: string;
  readonly mapCode: string;
  readonly tier: 'normal' | 'elite' | 'boss';
  readonly maxRevivals: number;
  readonly healRatio: number;
  readonly recondenseSec: number;
  readonly effectiveHpMultiplier: number;
  readonly activationStage: Volume12C03ActivationStage;
}

export interface Volume12C03RevivalPrepTierConfig {
  readonly tier: 'R0' | 'R1' | 'R2' | 'R3' | 'R4';
  readonly healMult: number;
  readonly revivesDelta: number;
  readonly flag: string | null;
  readonly label: string;
}

export interface Volume12C03TenFiendMechanismConfig {
  readonly ordinal: number;
  readonly monsterId: string;
  readonly name: string;
  readonly mapId: string;
  readonly mapCode: string;
  readonly minAuthority: Volume12AuthorityLevel;
  readonly activationStage: Volume12C03ActivationStage;
  readonly prepFlag: string;
  readonly prepSourceNodeId: string;
  readonly formalMechanismTag: string;
  readonly hudDisplayText: readonly string[];
  readonly legacyProductionMechanismTag: string;
  readonly mechanicType: string;
  readonly prepMultiplier: number;
  readonly prepAppliesTo: string;
  readonly p08AdditionalMultiplier: number | null;
  readonly p08CombinedMultiplier: number | null;
  readonly formalMechanism: Readonly<Record<string, unknown>>;
}

export interface Volume12C03AnlanMechanismConfig {
  readonly key: 'anlanXiandi' | 'anlanJidao';
  readonly monsterId: string;
  readonly name: string;
  readonly mapId: string;
  readonly mapCode: string;
  readonly minAuthority: Volume12AuthorityLevel;
  readonly activationStage: Volume12C03ActivationStage;
  readonly prereqBossId: string | null;
  readonly requiredPlotFlags: readonly string[];
  readonly effectiveRespawnSec: number;
  readonly formalMechanismTag: string;
  readonly hudDisplayText: readonly string[];
  readonly legacyProductionMechanismTag: string;
  readonly prepFlag: string;
  readonly sourcePuzzleId: string;
  readonly formalMechanism: Readonly<Record<string, unknown>>;
  readonly formalPrepEffect: Readonly<Record<string, unknown>>;
}

export interface Volume12C03RelicConfig {
  readonly relicId: string;
  readonly name: string;
  readonly series: 'outer_epoch_relics' | 'buffer_dao_relics';
  readonly mapKey: string;
  readonly sourceQuestId: string;
  readonly description: string;
  readonly activationStage: Volume12C03ActivationStage;
}

export interface Volume12C03AchievementConfig {
  readonly achievementId: string;
  readonly name: string;
  readonly series: string;
  readonly requiredRelicIds: readonly string[];
  readonly requiredCount: number;
  readonly copper: number;
  readonly titleId: string | null;
  readonly titleName: string | null;
  readonly description: string;
  readonly activationStage: Volume12C03ActivationStage;
}

export interface Volume12C03TitleConfig {
  readonly titleId: string;
  readonly name: string;
  readonly source: string;
  readonly description: string;
  readonly tier: 'legendary';
  readonly equippedBonuses: Readonly<Record<string, never>>;
  readonly passiveBonuses: Readonly<Record<string, never>>;
  readonly zeroAttribute: true;
  readonly activationStage: Volume12C03ActivationStage;
}

export interface Volume12C03RewardLedgerRow {
  readonly settlementSourceId: string;
  readonly category: string;
  readonly mapId: string;
  readonly name: string;
  readonly legacyExisting: boolean;
  readonly inNewBudget: boolean;
  readonly activationStage: Volume12C03ActivationStage;
  readonly copper: number;
  readonly bucketNodeCopper: number;
  readonly bucketPuzzleCopper: number;
  readonly bucketQuestCopper: number;
  readonly bucketAchievementCopper: number;
  readonly l1Qty: number;
  readonly l2Qty: number;
  readonly pillId: string | null;
  readonly pillQty: number;
  readonly relicId: string | null;
  readonly titleId: string | null;
  readonly flagRewards: readonly string[];
  readonly mergedPuzzleId: string | null;
  readonly items: readonly { readonly itemId: string; readonly qty: number }[];
}

export const VOLUME12_C03_CHAPTER_META: readonly Volume12C03ChapterMeta[] = [
  {
    "short": "10",
    "mapId": "xii_m10_grey_fog_border",
    "code": "XII-10",
    "name": "XII-10 灰雾边境",
    "minAuthority": "P2",
    "questId": "q_v12_ch4_01_grey_fog",
    "chapterTitle": "灰雾之下",
    "regionMatId": "mat_v12_grey_fog_wood",
    "regionMatName": "驱雾灵木",
    "corruptionRatePerMin": 2.2,
    "activationStage": "IMPL-A"
  },
  {
    "short": "11",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "code": "XII-11",
    "name": "XII-11 万古祭战原",
    "minAuthority": "P2",
    "questId": "q_v12_ch4_02_war_plain",
    "chapterTitle": "万古皆祭",
    "regionMatId": "mat_v12_grey_fog_wood",
    "regionMatName": "驱雾灵木",
    "corruptionRatePerMin": 2.5,
    "activationStage": "IMPL-A"
  },
  {
    "short": "12",
    "mapId": "xii_m12_era_samsara_sea",
    "code": "XII-12",
    "name": "XII-12 纪元轮回海",
    "minAuthority": "P2",
    "questId": "q_v12_ch4_03_samsara_sea",
    "chapterTitle": "纪元轮回",
    "regionMatId": "mat_v12_grey_fog_wood",
    "regionMatName": "驱雾灵木",
    "corruptionRatePerMin": 2.9,
    "activationStage": "IMPL-A"
  },
  {
    "short": "13",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "code": "XII-13",
    "name": "XII-13 荒帝独战遗址",
    "minAuthority": "P2",
    "questId": "q_v12_ch4_04_huang_projection",
    "chapterTitle": "荒帝断源",
    "regionMatId": "mat_v12_grey_fog_wood",
    "regionMatName": "驱雾灵木",
    "corruptionRatePerMin": 3.2,
    "activationStage": "IMPL-B"
  },
  {
    "short": "14",
    "mapId": "xii_m14_ominous_infection_plain",
    "code": "XII-14",
    "name": "XII-14 不祥侵染原",
    "minAuthority": "P3",
    "questId": "q_v12_ch5_01_infection_plain",
    "chapterTitle": "原初隔离",
    "regionMatId": "mat_v12_fiend_bone_shard",
    "regionMatName": "十凶扭曲道骨",
    "corruptionRatePerMin": 3.6,
    "activationStage": "IMPL-B"
  },
  {
    "short": "15",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "code": "XII-15",
    "name": "XII-15 十凶堕化域",
    "minAuthority": "P3",
    "questId": "q_v12_ch5_02_ten_fiends_domain",
    "chapterTitle": "十凶堕化",
    "regionMatId": "mat_v12_fiend_bone_shard",
    "regionMatName": "十凶扭曲道骨",
    "corruptionRatePerMin": 4,
    "activationStage": "IMPL-C"
  },
  {
    "short": "16",
    "mapId": "xii_m16_jidao_severed_mountain",
    "code": "XII-16",
    "name": "XII-16 祭道断界山",
    "minAuthority": "P3",
    "questId": "q_v12_ch5_03_anlan_severed_mt",
    "chapterTitle": "祭道断界",
    "regionMatId": "mat_v12_fiend_bone_shard",
    "regionMatName": "十凶扭曲道骨",
    "corruptionRatePerMin": 4.5,
    "activationStage": "IMPL-C"
  }
];

export const VOLUME12_C03_NODES: readonly Volume12C03NodeConfig[] = [
  {
    "key": "10-01",
    "nodeId": "node_v12_m10_grey_fog_observation",
    "name": "灰雾边境·初次原初物质观测",
    "designName": "灰雾渡界台",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "type": "main",
    "legacy": true,
    "activationStage": "LEGACY_ACTIVE",
    "durationSec": 2,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m10_grey_fog_border",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [],
      "flags": [
        "flag_v12_m10_fog_observed"
      ],
      "randomStatBonusPct": 0.01
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_m10_fog_observed"
    ],
    "linkedQuestId": "q_v12_ch4_01_grey_fog",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "你首次承受并稳住原初物质外溢压迫，证实普通击杀在外围无法根除复活循环。"
  },
  {
    "key": "10-02",
    "nodeId": "node_v12_m10_nameless_warden_camp",
    "name": "无名巡守遗营",
    "designName": "无名巡守遗营",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m10_grey_fog_border",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m10_grey_fog_observation"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_02_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_10_02_done"
    ],
    "linkedQuestId": "q_v12_ch4_01_grey_fog",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "残破营帐沿旧界碑排开，熄灭多年的篝火旁还压着半页巡守名录，墨迹被灰雾浸得发黑。"
  },
  {
    "key": "10-03",
    "nodeId": "node_v12_m10_grey_fog_rebirth_site",
    "name": "灰雾重生地",
    "designName": "灰雾重生地",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m10_grey_fog_border",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m10_nameless_warden_camp"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_03_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_10_03_done"
    ],
    "linkedQuestId": "q_v12_ch4_01_grey_fog",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "一具诡异生灵的残躯在灰雾中重新拼合，你亲眼见到肉身崩解之后，灰雾如何将散逸的黑暗物质牵引归来。"
  },
  {
    "key": "10-04",
    "nodeId": "node_v12_m10_origin_sever_stele",
    "name": "断源观测碑",
    "designName": "断源观测碑",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m10_grey_fog_border",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m10_grey_fog_rebirth_site"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_04_done",
        "flag_v12_c03_puz_p01_cleared",
        "flag_v12_c03_revival_prep_r1"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_10_04_done"
    ],
    "linkedQuestId": "q_v12_ch4_01_grey_fog",
    "linkedPuzzleId": "puz_v12_m10_fog_reflow_observation",
    "puzzleRole": "merged_reward_host",
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "revival_r1",
      "flag": "flag_v12_c03_revival_prep_r1",
      "label": "灰雾回流观测（R1：复生血量×0.85）"
    },
    "narrative": "古碑刻满“源流”二字，你以灰雾回流三象校准观测法门，初步掌握了削弱诡异复生强度的线索。"
  },
  {
    "key": "10-05",
    "nodeId": "node_v12_m10_broken_warden_token",
    "name": "破损巡守令",
    "designName": "破损巡守令",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m10_grey_fog_border",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m10_grey_fog_observation"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_05_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_10_05_done"
    ],
    "linkedQuestId": "q_v12_side_m10_unreturned_warden",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "半截玄铁令牌陷在灰土里，背面刻着“镇雾”与一个被划去的名字，像是某位巡守者最后的身份凭证。"
  },
  {
    "key": "10-06",
    "nodeId": "node_v12_m10_abandoned_shelter",
    "name": "被遗弃的避难所",
    "designName": "被遗弃的避难所",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m10_grey_fog_border",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m10_broken_warden_token"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_06_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_10_06_done"
    ],
    "linkedQuestId": "q_v12_side_m10_unreturned_warden",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "避难点贴着一排早已干涸的净蚀符纸，墙角留有几只空药瓶与手绘的营地路线图。"
  },
  {
    "key": "10-07",
    "nodeId": "node_v12_m10_call_in_deep_fog",
    "name": "灰雾深处的呼唤",
    "designName": "灰雾深处的呼唤",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m10_grey_fog_border",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m10_grey_fog_rebirth_site"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_07_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_10_07_done"
    ],
    "linkedQuestId": "q_v12_side_m10_fog_obsession",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "雾中传来断续的低唤，你循声拨开灰幕，发现那并非求救，而是被侵染意识残留在雾层的回响。"
  },
  {
    "key": "10-08",
    "nodeId": "node_v12_m10_lingering_obsession",
    "name": "未曾消散的执念",
    "designName": "未曾消散的执念",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m10_grey_fog_border",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m10_broken_warden_token",
        "node_v12_m10_abandoned_shelter"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_08_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_10_08_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "避难所后的暗格里封着一枚旧识海残片：诡异生灵倒下之前，也曾是某个纪元里守着家园的修行者。"
  },
  {
    "key": "10-09",
    "nodeId": "node_v12_m10_nameless_last_sword",
    "name": "无名修士的最后一剑",
    "designName": "无名修士的最后一剑",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m10_grey_fog_border",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m10_broken_warden_token",
        "node_v12_m10_call_in_deep_fog"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_09_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_10_09_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "灰岩上嵌着一道早已被风沙磨钝的剑痕，剑意不烈，却始终没有被灰雾同化。"
  },
  {
    "key": "10-10",
    "nodeId": "node_v12_m10_fogwood_grove",
    "name": "驱雾古木林",
    "designName": "驱雾古木林",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 20,
    "repeatable": true,
    "cooldownSec": 90,
    "prerequisites": {
      "requiredMapId": "xii_m10_grey_fog_border",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m10_grey_fog_observation"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_10_done"
      ]
    },
    "repeatRewards": {
      "copper": 200000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ]
    },
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_10_10_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "驱雾灵木在灰雾中仍保持着清冽木气，随手可伐，是外围最稳定的补给与净蚀药材来源之一。"
  },
  {
    "key": "10-11",
    "nodeId": "node_v12_m10_grey_fog_deposit",
    "name": "灰雾凝结层",
    "designName": "灰雾凝结层",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 25,
    "repeatable": true,
    "cooldownSec": 120,
    "prerequisites": {
      "requiredMapId": "xii_m10_grey_fog_border",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m10_origin_sever_stele"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_11_done"
      ]
    },
    "repeatRewards": {
      "copper": 250000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ]
    },
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_10_11_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "雾气在岩缝里凝成半透明的薄层，剥开后可见细碎的原初微粒与零星木芯。"
  },
  {
    "key": "11-01",
    "nodeId": "node_v12_m11_sacrifice_cycle_audit",
    "name": "万古祭战原·大祭周期战痕考证",
    "designName": "万古祭战碑林",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "type": "main",
    "legacy": true,
    "activationStage": "LEGACY_ACTIVE",
    "durationSec": 2,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [],
      "flags": [
        "flag_v12_m11_cycle_verified"
      ],
      "randomStatBonusPct": 0.01
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_m11_cycle_verified"
    ],
    "linkedQuestId": "q_v12_ch4_02_war_plain",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "一次次黑暗大祭周而复始，皆为始祖补充养分。"
  },
  {
    "key": "11-02",
    "nodeId": "node_v12_m11_ruined_civilization_city",
    "name": "残破文明遗城",
    "designName": "残破文明遗城",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m11_sacrifice_cycle_audit"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_02_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_11_02_done"
    ],
    "linkedQuestId": "q_v12_ch4_02_war_plain",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "断墙之间散落着不同纪元的器物纹样，同一处废墟里竟层叠着数代文明的兴亡。"
  },
  {
    "key": "11-03",
    "nodeId": "node_v12_m11_broken_sacrifice_array",
    "name": "断裂祭祀古阵",
    "designName": "断裂祭祀古阵",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m11_ruined_civilization_city"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_03_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_11_03_done"
    ],
    "linkedQuestId": "q_v12_ch4_02_war_plain",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "阵纹断裂处仍在缓慢汲取天地灵机，指向高原深处的方向与灰雾回流的脉路完全重合。"
  },
  {
    "key": "11-04",
    "nodeId": "node_v12_m11_great_sacrifice_chronicle_stele",
    "name": "大祭纪年碑",
    "designName": "大祭纪年碑",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m11_broken_sacrifice_array"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_04_done",
        "flag_v12_c03_puz_p02_cleared",
        "flag_v12_c03_revival_prep_r2"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_11_04_done"
    ],
    "linkedQuestId": "q_v12_ch4_02_war_plain",
    "linkedPuzzleId": "puz_v12_m11_great_sacrifice_chronicle",
    "puzzleRole": "merged_reward_host",
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "revival_r2",
      "flag": "flag_v12_c03_revival_prep_r2",
      "label": "大祭纪年推演（R2：复生血量×0.70）"
    },
    "narrative": "纪年碑以四段碑文记录大祭全程，你按探索所得逐段核对，确认黑暗大祭从未真正结束。"
  },
  {
    "key": "11-05",
    "nodeId": "node_v12_m11_undying_corpse_field",
    "name": "不灭尸骸战场",
    "designName": "不灭尸骸战场",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m11_great_sacrifice_chronicle_stele"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_05_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_11_05_done"
    ],
    "linkedQuestId": "q_v12_ch4_02_war_plain",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "仙帝骸骨与诡异残躯交错铺满焦原；在这里，你必须直面会从灰雾中再度站起的复生诡异仙王。"
  },
  {
    "key": "11-06",
    "nodeId": "node_v12_m11_buried_civilization_tome",
    "name": "沉埋的文明典籍",
    "designName": "沉埋的文明典籍",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m11_ruined_civilization_city"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_06_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_11_06_done"
    ],
    "linkedQuestId": "q_v12_side_m11_forgotten_civilization",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "焦土下层压着一册尚未腐尽的典籍，记载着一个已无人记得的纪元如何走向终结。"
  },
  {
    "key": "11-07",
    "nodeId": "node_v12_m11_last_sacrifice_city",
    "name": "最后一座祭战城",
    "designName": "最后一座祭战城",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m11_buried_civilization_tome"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_07_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_11_07_done"
    ],
    "linkedQuestId": "q_v12_side_m11_forgotten_civilization",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "城门早毁，城基却仍维持着守御阵形，仿佛城中人直到最后一刻都未曾退让。"
  },
  {
    "key": "11-08",
    "nodeId": "node_v12_m11_myriad_altar_ruin",
    "name": "万灵祭祀残坛",
    "designName": "万灵祭祀残坛",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m11_broken_sacrifice_array"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_08_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_11_08_done"
    ],
    "linkedQuestId": "q_v12_side_m11_last_banner",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "祭坛残槽里凝着暗色沉淀，曾在此汇聚的万灵之力被抽离一空，只余下冰冷的流程刻痕。"
  },
  {
    "key": "11-09",
    "nodeId": "node_v12_m11_broken_halberd_ancient_armor",
    "name": "断戟与古甲",
    "designName": "断戟与古甲",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m11_myriad_altar_ruin"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_09_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_11_09_done"
    ],
    "linkedQuestId": "q_v12_side_m11_last_banner",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "折断的兵刃与残甲半埋于灰土，甲片内衬着一缕仍未散尽的战意。"
  },
  {
    "key": "11-10",
    "nodeId": "node_v12_m11_unrecorded_epoch",
    "name": "未被记录的纪元",
    "designName": "未被记录的纪元",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m11_buried_civilization_tome",
        "node_v12_m11_broken_halberd_ancient_armor"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_10_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_11_10_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "典籍缺页处夹着一片更古老的刻片，它属于一个连碑林都没有留下名字的纪元。"
  },
  {
    "key": "11-11",
    "nodeId": "node_v12_m11_no_return_banner",
    "name": "无人归来的战旗",
    "designName": "无人归来的战旗",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m11_last_sacrifice_city",
        "node_v12_m11_broken_halberd_ancient_armor"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_11_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_11_11_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "战旗插在城基最高处，旗面早已褪色，旗杆却没有倒下——出发的人没有一个回来。"
  },
  {
    "key": "11-12",
    "nodeId": "node_v12_m11_epoch_bone_stratum",
    "name": "纪元埋骨层",
    "designName": "纪元埋骨层",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 25,
    "repeatable": true,
    "cooldownSec": 120,
    "prerequisites": {
      "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m11_undying_corpse_field"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_12_done"
      ]
    },
    "repeatRewards": {
      "copper": 250000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ]
    },
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_11_12_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "层层叠压的残骨之间夹着驱雾灵木与净蚀草药，岁月把它们一起压成了暗色的埋骨层。"
  },
  {
    "key": "11-13",
    "nodeId": "node_v12_m11_sacrifice_power_stratum",
    "name": "祭力沉积带",
    "designName": "祭力沉积带",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 30,
    "repeatable": true,
    "cooldownSec": 150,
    "prerequisites": {
      "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m11_broken_sacrifice_array"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_13_done"
      ]
    },
    "repeatRewards": {
      "copper": 300000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ]
    },
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_11_13_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "古阵下游沉积着一层暗灰晶砂，刮开后可见逸散的原初微粒。"
  },
  {
    "key": "12-01",
    "nodeId": "node_v12_m12_samsara_ferry",
    "name": "纪元轮回渡口",
    "designName": "纪元轮回渡口",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_01_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_12_01_done"
    ],
    "linkedQuestId": "q_v12_ch4_03_samsara_sea",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "灰海在此汇成一条倒流的河，渡口无舟，远处却有万千岁月的光影在水面浮沉。"
  },
  {
    "key": "12-02",
    "nodeId": "node_v12_m12_yefan_henren_and_diguan",
    "name": "逆乱时空残影·帝关石昊跨时空支线",
    "designName": "帝关旧影",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "main",
    "legacy": true,
    "activationStage": "LEGACY_ACTIVE",
    "durationSec": 2,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [],
      "flags": [
        "flag_v12_sage_yefan_henren_mark",
        "flag_v12_sage_diguan_shihao_mark",
        "flag_v12_m12_projection_viewed"
      ],
      "randomStatBonusPct": 0.01
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_sage_yefan_henren_mark",
      "flag_v12_sage_diguan_shihao_mark",
      "flag_v12_m12_projection_viewed"
    ],
    "linkedQuestId": "q_v12_ch4_03_samsara_sea",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "时光长河彼岸少年石昊屹立边荒帝关，你收获【叶凡·狠人·石昊先贤印记】与不灭经感悟，未干涉主线大势。"
  },
  {
    "key": "12-03",
    "nodeId": "node_v12_m12_myriad_emperor_echo",
    "name": "天帝残响",
    "designName": "天帝残响",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m12_yefan_henren_and_diguan",
        "node_v12_m12_samsara_ferry"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_03_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_12_03_done"
    ],
    "linkedQuestId": "q_v12_ch4_03_samsara_sea",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "水面映出两股截然不同却同样沉重的意志，那是曾向黑暗举起兵刃的先贤留影。"
  },
  {
    "key": "12-04",
    "nodeId": "node_v12_m12_epoch_reconstruction_array",
    "name": "纪元重构古阵",
    "designName": "纪元重构古阵",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m12_myriad_emperor_echo"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_04_done",
        "flag_v12_c03_puz_p03_cleared",
        "flag_v12_c03_revival_prep_r3"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_12_04_done"
    ],
    "linkedQuestId": "q_v12_ch4_03_samsara_sea",
    "linkedPuzzleId": "puz_v12_m12_epoch_reconstruction_array",
    "puzzleRole": "merged_reward_host",
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "revival_r3",
      "flag": "flag_v12_c03_revival_prep_r3",
      "label": "纪元轮回重构（R3：复生血量×0.70 且复生次数-1）"
    },
    "narrative": "古阵以残响为引、因果为线，你将零散投影一一归位，第一次拼出相对完整的历史记录。"
  },
  {
    "key": "12-05",
    "nodeId": "node_v12_m12_war_emperor_shadow",
    "name": "万古祭战帝影",
    "designName": "万古祭战帝影",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m12_epoch_reconstruction_array"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_05_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_12_05_done"
    ],
    "linkedQuestId": "q_v12_ch4_03_samsara_sea",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "海面掀起巨浪，万古祭战诡异仙帝的帝影自轮回投影中显形，这是外围真正的首次帝级考验。"
  },
  {
    "key": "12-06",
    "nodeId": "node_v12_m12_nameless_epoch_dawn",
    "name": "无名纪元的黎明",
    "designName": "无名纪元的黎明",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m12_samsara_ferry"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_06_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_12_06_done"
    ],
    "linkedQuestId": "q_v12_side_m12_samsara_traveler",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "倒流河水中偶有一瞬晨光，那不是当前纪元的天明，而是某个已被抹去的文明曾迎来的黎明。"
  },
  {
    "key": "12-07",
    "nodeId": "node_v12_m12_ancient_boat_in_samsara",
    "name": "轮回海中的古舟",
    "designName": "轮回海中的古舟",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m12_nameless_epoch_dawn"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_07_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_12_07_done"
    ],
    "linkedQuestId": "q_v12_side_m12_samsara_traveler",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "一艘半沉的古舟搁在浅滩上，舟身纹饰跨越多个纪元，像是有人曾试图溯流而上。"
  },
  {
    "key": "12-08",
    "nodeId": "node_v12_m12_truncated_history",
    "name": "被截断的历史",
    "designName": "被截断的历史",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m12_yefan_henren_and_diguan"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_08_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_12_08_done"
    ],
    "linkedQuestId": "q_v12_side_m12_undying_epoch_lamp",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "一幕投影在中途骤然断裂，像被人从岁月长河里硬生生截去了一段。"
  },
  {
    "key": "12-09",
    "nodeId": "node_v12_m12_sage_scripture_legacy",
    "name": "先贤遗留道卷",
    "designName": "先贤遗留道卷",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m12_truncated_history"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_09_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_12_09_done"
    ],
    "linkedQuestId": "q_v12_side_m12_undying_epoch_lamp",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "残卷散落在投影岸边，字句间附着微弱道韵，记录着先贤对抗黑暗大祭的推演手记。"
  },
  {
    "key": "12-10",
    "nodeId": "node_v12_m12_undying_lantern",
    "name": "不曾熄灭的灯火",
    "designName": "不曾熄灭的灯火",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m12_nameless_epoch_dawn",
        "node_v12_m12_ancient_boat_in_samsara"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_10_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_12_10_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "古舟舱底亮着一盏小小的灯，火焰细弱却从未熄灭，像某个文明留给后世的一句回应。"
  },
  {
    "key": "12-11",
    "nodeId": "node_v12_m12_stele_beyond_time",
    "name": "时间之外的碑文",
    "designName": "时间之外的碑文",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m12_myriad_emperor_echo",
        "node_v12_m12_sage_scripture_legacy"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_11_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_12_11_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "投影深处的石碑不在任何纪元的时间线上，碑文记录的却是大祭反复降临的完整年月。"
  },
  {
    "key": "12-12",
    "nodeId": "node_v12_m12_echo_at_samsara_end",
    "name": "轮回尽头的回声",
    "designName": "轮回尽头的回声",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m12_epoch_reconstruction_array",
        "node_v12_m12_sage_scripture_legacy"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_12_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_12_12_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "河水尽头传来一声悠长回响，像是高原深处有什么存在，隔着无数纪元回头望了一眼。"
  },
  {
    "key": "12-13",
    "nodeId": "node_v12_m12_echo_confluence",
    "name": "纪元残响汇流处",
    "designName": "纪元残响汇流处",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 30,
    "repeatable": true,
    "cooldownSec": 150,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m12_war_emperor_shadow"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_13_done"
      ]
    },
    "repeatRewards": {
      "copper": 300000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ]
    },
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_12_13_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "两股残响在浅湾交汇，凝成可采的灵息与细碎原初微粒，取之不尽却需静候回流。"
  },
  {
    "key": "12-14",
    "nodeId": "node_v12_m12_samsara_law_stratum",
    "name": "轮回法则沉积层",
    "designName": "轮回法则沉积层",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-A",
    "durationSec": 35,
    "repeatable": true,
    "cooldownSec": 180,
    "prerequisites": {
      "requiredMapId": "xii_m12_era_samsara_sea",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m12_epoch_reconstruction_array"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_14_done"
      ]
    },
    "repeatRewards": {
      "copper": 350000,
      "items": [
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 2
        },
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        }
      ]
    },
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_12_14_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "潮汐退去后留下一层细密法则晶砂，是修行者参悟岁月流转、稳固道基的良材。"
  },
  {
    "key": "13-01",
    "nodeId": "node_v12_m13_huang_solitary_projection",
    "name": "史诗投影·荒天帝独战八大始祖",
    "designName": "独战断界碑",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "main",
    "legacy": true,
    "activationStage": "LEGACY_ACTIVE",
    "durationSec": 2,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [],
      "flags": [
        "flag_v12_sage_huang_mark",
        "flag_v12_m13_huang_viewed"
      ],
      "randomStatBonusPct": 0.01
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_sage_huang_mark",
      "flag_v12_m13_huang_viewed"
    ],
    "linkedQuestId": "q_v12_ch4_04_huang_projection",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "断剑挥斩八祖而不息！你明悟「断源」乃唯一破局，获取【荒天帝先贤印记】并开启高原缓冲地带入口。"
  },
  {
    "key": "13-02",
    "nodeId": "node_v12_m13_eternal_sword_marks",
    "name": "万古剑痕",
    "designName": "万古剑痕",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m13_huang_solitary_projection"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_02_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_13_02_done"
    ],
    "linkedQuestId": "q_v12_ch4_04_huang_projection",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "大地裂谷里布满纵横剑痕，历经万古仍不消散，每一道都指向同一个方向：断其根源。"
  },
  {
    "key": "13-03",
    "nodeId": "node_v12_m13_ancestor_force_infection_zone",
    "name": "始祖残力侵染区",
    "designName": "始祖残力侵染区",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m13_eternal_sword_marks"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_03_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_13_03_done"
    ],
    "linkedQuestId": "q_v12_ch4_04_huang_projection",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [
      "v12_boss_ancestor_remnant_shadow"
    ],
    "mechanismPrep": null,
    "narrative": "始祖残留的诡异道力在此汇聚成影，它们并非本体，却足以阻住后来者的脚步。"
  },
  {
    "key": "13-04",
    "nodeId": "node_v12_m13_tahua_dao_shadow_terrace",
    "name": "他化道影台",
    "designName": "他化道影台",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m13_ancestor_force_infection_zone"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_04_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_13_04_done"
    ],
    "linkedQuestId": "q_v12_ch4_04_huang_projection",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "石台刻满他化自在的剑理残式，你借道影推演，感受那种化去自我、化用万法的意境。"
  },
  {
    "key": "13-05",
    "nodeId": "node_v12_m13_origin_sever_deduction_array",
    "name": "断源推演古阵",
    "designName": "断源推演古阵",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m13_tahua_dao_shadow_terrace"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_05_done",
        "flag_v12_c03_puz_p04_cleared",
        "flag_v12_c03_revival_prep_r4"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_13_05_done"
    ],
    "linkedQuestId": "q_v12_ch4_04_huang_projection",
    "linkedPuzzleId": "puz_v12_m13_origin_sever_deduction_array",
    "puzzleRole": "merged_reward_host",
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "revival_r4",
      "flag": "flag_v12_c03_revival_prep_r4",
      "label": "荒帝断源推演（R4：复生血量×0.50 且复生次数-1）"
    },
    "narrative": "古阵将荒帝战痕拆为四步推演；当最后一步亮起，你终于看清“击杀”与“断绝”之间的差别。"
  },
  {
    "key": "13-06",
    "nodeId": "node_v12_m13_huang_emperor_final_echo",
    "name": "荒帝遗音",
    "designName": "荒帝遗音",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m13_origin_sever_deduction_array"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_06_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_13_06_done"
    ],
    "linkedQuestId": "q_v12_ch4_04_huang_projection",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "风中传来跨越万古的余音：“此土不祥，杀之不尽，除非断其根源。”第四篇的探索在此收束。"
  },
  {
    "key": "13-07",
    "nodeId": "node_v12_m13_broken_time_river",
    "name": "断裂的岁月长河",
    "designName": "断裂的岁月长河",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m13_eternal_sword_marks"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_07_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_13_07_done"
    ],
    "linkedQuestId": "q_v12_side_m13_eternal_sole_walker",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "一道长河断口悬在虚空，河床里残留着被战斗余波截碎的旧日光影。"
  },
  {
    "key": "13-08",
    "nodeId": "node_v12_m13_infinite_sword_intent_depths",
    "name": "无尽剑意深处",
    "designName": "无尽剑意深处",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m13_broken_time_river"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_08_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_13_08_done"
    ],
    "linkedQuestId": "q_v12_side_m13_eternal_sole_walker",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "越往深处，剑意越淡，却越难走出；那是一位先贤将毕生剑理留在了这片缺口里。"
  },
  {
    "key": "13-09",
    "nodeId": "node_v12_m13_unfinished_origin_deduction",
    "name": "未完成的断源推演",
    "designName": "未完成的断源推演",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m13_origin_sever_deduction_array"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_09_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_13_09_done"
    ],
    "linkedQuestId": "q_v12_side_m13_unfinished_origin_way",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "古阵旁留着一卷只写到一半的推演记，最后一行墨迹尚新，主人却已不在。"
  },
  {
    "key": "13-10",
    "nodeId": "node_v12_m13_eternity_watching_stele",
    "name": "守望万古的石碑",
    "designName": "守望万古的石碑",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m13_huang_solitary_projection"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_10_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_13_10_done"
    ],
    "linkedQuestId": "q_v12_side_m13_unfinished_origin_way",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "石碑背风而立，像一位不肯离去的守夜人，碑面只刻着寥寥数行纪年。"
  },
  {
    "key": "13-11",
    "nodeId": "node_v12_m13_tahua_eternity_afterimage",
    "name": "他化万古残影",
    "designName": "他化万古残影",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m13_tahua_dao_shadow_terrace",
        "node_v12_m13_infinite_sword_intent_depths"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_11_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_13_11_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "剑意最深处凝出一道淡淡残影，它没有神志，只重复着同一个化剑而去的动作。"
  },
  {
    "key": "13-12",
    "nodeId": "node_v12_m13_ancestor_retreat_mark",
    "name": "始祖退却之痕",
    "designName": "始祖退却之痕",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m13_ancestor_force_infection_zone",
        "node_v12_m13_eternity_watching_stele"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_12_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_13_12_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "岩层上有一道巨大的退却凹痕，边缘仍残留着被荒帝战意逼退的气息。"
  },
  {
    "key": "13-13",
    "nodeId": "node_v12_m13_silent_solitary_walker",
    "name": "无声的独行者",
    "designName": "无声的独行者",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m13_huang_emperor_final_echo",
        "node_v12_m13_unfinished_origin_deduction"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_13_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_13_13_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "遗音之后是一段漫长寂静；在遗迹最深处，你为那位独战万古的先贤立下一块无名小碑。"
  },
  {
    "key": "13-14",
    "nodeId": "node_v12_m13_huang_battle_mark_aftermath",
    "name": "荒帝战痕余韵",
    "designName": "荒帝战痕余韵",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 40,
    "repeatable": true,
    "cooldownSec": 180,
    "prerequisites": {
      "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
      "minAuthority": "P2",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m13_huang_emperor_final_echo"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_14_done"
      ]
    },
    "repeatRewards": {
      "copper": 400000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ]
    },
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_13_14_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "战痕余韵在遗址中反复回荡，静坐片刻便可拾得残余道韵与药草。"
  },
  {
    "key": "14-01",
    "nodeId": "node_v12_m14_ominous_infection_border",
    "name": "不祥侵染边界",
    "designName": "不祥侵染边界",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m14_ominous_infection_plain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_01_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_14_01_done"
    ],
    "linkedQuestId": "q_v12_ch5_01_infection_plain",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "缓冲地带的灰雾骤然浓稠，脚下土地已带轻微腐响；你收敛气息，以净蚀心法稳住心神。"
  },
  {
    "key": "14-02",
    "nodeId": "node_v12_m14_isolation_sampling",
    "name": "高浓原初碎片隔离采样",
    "designName": "原初污染源",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "type": "main",
    "legacy": true,
    "activationStage": "LEGACY_ACTIVE",
    "durationSec": 2,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m14_ominous_infection_plain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [],
      "requiredFlags": [
        "flag_v12_c03_puz_p05_cleared"
      ]
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 2
        }
      ],
      "flags": [
        "flag_v12_m14_l2_sampled"
      ],
      "randomStatBonusPct": 0.01
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_m14_l2_sampled"
    ],
    "linkedQuestId": "q_v12_ch5_01_infection_plain",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "样本安稳入匣，你的抗蚀与大道重塑认知再进一步。"
  },
  {
    "key": "14-03",
    "nodeId": "node_v12_m14_nine_nether_kill_zone",
    "name": "九幽杀域",
    "designName": "九幽杀域",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m14_ominous_infection_plain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m14_isolation_sampling"
      ],
      "requiredFlags": [
        "flag_v12_c03_puz_p05_cleared"
      ]
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_03_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_14_03_done"
    ],
    "linkedQuestId": "q_v12_ch5_01_infection_plain",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [
      "v12_boss_fiend_nine_nether"
    ],
    "mechanismPrep": null,
    "narrative": "杀意尚未散尽，道坛上残留着九幽獓的暗红痕印；你取走一缕残力封存为研究样本。"
  },
  {
    "key": "14-04",
    "nodeId": "node_v12_m14_myriad_seal_platform",
    "name": "万法镇封台",
    "designName": "万法镇封台",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m14_ominous_infection_plain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m14_nine_nether_kill_zone"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_04_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_14_04_done"
    ],
    "linkedQuestId": "q_v12_ch5_01_infection_plain",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [
      "v12_boss_fiend_god_stone"
    ],
    "mechanismPrep": null,
    "narrative": "镇封纹路仍在缓慢收束，打神石留下的镇压余韵让你对“封”与“破”的道路有了新的理解。"
  },
  {
    "key": "14-05",
    "nodeId": "node_v12_m14_deserted_purify_camp",
    "name": "废弃净蚀营地",
    "designName": "废弃净蚀营地",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m14_ominous_infection_plain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m14_ominous_infection_border"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_05_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_14_05_done"
    ],
    "linkedQuestId": "q_v12_side_m14_purifier_last_wish",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "营地里还留着尚未干涸的净蚀药池，石壁上刻着一行小字：先稳住自己，才谈得上研究原初。"
  },
  {
    "key": "14-06",
    "nodeId": "node_v12_m14_runaway_primordial_sample",
    "name": "失控的原初样本",
    "designName": "失控的原初样本",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m14_ominous_infection_plain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m14_deserted_purify_camp"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_06_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_14_06_done"
    ],
    "linkedQuestId": "q_v12_side_m14_purifier_last_wish",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "一只封存罐被原初物质撑裂，你小心引出残余样本，重新完成了稳定封存。"
  },
  {
    "key": "14-07",
    "nodeId": "node_v12_m14_dao_pattern_in_depths",
    "name": "侵染深处的道纹",
    "designName": "侵染深处的道纹",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m14_ominous_infection_plain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m14_nine_nether_kill_zone"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_07_done",
        "flag_v12_c03_prep_fiend_01_nine_nether"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_14_07_done"
    ],
    "linkedQuestId": "q_v12_side_m14_primordial_mystery",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "fiend_01_nine_nether",
      "flag": "flag_v12_c03_prep_fiend_01_nine_nether",
      "label": "九幽杀域推演（杀域压制强度×0.70）"
    },
    "narrative": "侵染最深处浮现的暗红道纹与九幽獓杀意同源，你记下其节律，为迎战此獓添了一分把握。"
  },
  {
    "key": "14-08",
    "nodeId": "node_v12_m14_untainted_crystal_core",
    "name": "未被污染的晶核",
    "designName": "未被污染的晶核",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m14_ominous_infection_plain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m14_runaway_primordial_sample",
        "node_v12_m14_dao_pattern_in_depths"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_08_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_14_08_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "层层污染包裹的中心，竟悬着一枚澄澈晶核——原初物质并非只带来侵蚀，也并非全然混沌。"
  },
  {
    "key": "14-09",
    "nodeId": "node_v12_m14_primordial_anomaly_record",
    "name": "原初物质异常记录",
    "designName": "原初物质异常记录",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m14_ominous_infection_plain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m14_deserted_purify_camp",
        "node_v12_m14_dao_pattern_in_depths"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_09_done",
        "flag_v12_c03_prep_fiend_02_god_stone"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_14_09_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "fiend_02_god_stone",
      "flag": "flag_v12_c03_prep_fiend_02_god_stone",
      "label": "万法镇封推演（防御压制及护盾量×0.75）"
    },
    "narrative": "残破记录写着镇封之力对原初物质的异常反应，对照打神石残韵，你推演出削弱其镇压的手段。"
  },
  {
    "key": "14-10",
    "nodeId": "node_v12_m14_isolation_sampling_station",
    "name": "隔离采样区",
    "designName": "隔离采样区",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 40,
    "repeatable": true,
    "cooldownSec": 180,
    "prerequisites": {
      "requiredMapId": "xii_m14_ominous_infection_plain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m14_isolation_sampling"
      ],
      "requiredFlags": [
        "flag_v12_c03_puz_p05_cleared"
      ]
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_10_done"
      ]
    },
    "repeatRewards": {
      "copper": 400000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ]
    },
    "repeatKind": "L2",
    "completionFlags": [
      "flag_v12_c03_14_10_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "封闭阵台每过一段时间便重新凝出一份稳定 L2 样本，须按流程隔离取用。"
  },
  {
    "key": "14-11",
    "nodeId": "node_v12_m14_purify_spirit_herb_patch",
    "name": "净蚀灵植群",
    "designName": "净蚀灵植群",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 30,
    "repeatable": true,
    "cooldownSec": 120,
    "prerequisites": {
      "requiredMapId": "xii_m14_ominous_infection_plain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m14_ominous_infection_border"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_11_done"
      ]
    },
    "repeatRewards": {
      "copper": 300000,
      "items": [
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ]
    },
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_14_11_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "灵植沿着地脉裂隙生长，叶片带着淡淡清凉气息，是炼制净蚀丹药的上好辅材。"
  },
  {
    "key": "14-12",
    "nodeId": "node_v12_m14_ominous_crystal_stratum",
    "name": "不祥结晶沉积层",
    "designName": "不祥结晶沉积层",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-B",
    "durationSec": 35,
    "repeatable": true,
    "cooldownSec": 150,
    "prerequisites": {
      "requiredMapId": "xii_m14_ominous_infection_plain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m14_isolation_sampling"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_12_done"
      ]
    },
    "repeatRewards": {
      "copper": 350000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ]
    },
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_14_12_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "地缝里结着细密的不祥晶砂，轻刮即落，间杂少量原初碎屑与枯木残片。"
  },
  {
    "key": "15-01",
    "nodeId": "node_v12_m15_fiend_dao_analysis",
    "name": "十凶堕化道坛解析",
    "designName": "十凶堕化门庭",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "type": "main",
    "legacy": true,
    "activationStage": "LEGACY_ACTIVE",
    "durationSec": 2,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [],
      "flags": [
        "flag_v12_m15_fiends_analyzed"
      ],
      "randomStatBonusPct": 0.01
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_m15_fiends_analyzed"
    ],
    "linkedQuestId": "q_v12_ch5_02_ten_fiends_domain",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "纵然十凶之力被不祥扭曲，依旧能够通过解析源流寻出破绽。"
  },
  {
    "key": "15-02",
    "nodeId": "node_v12_m15_extreme_star_collapse_altar",
    "name": "极力崩星道坛",
    "designName": "极力崩星道坛",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m15_fiend_dao_analysis"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_02_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_15_02_done"
    ],
    "linkedQuestId": "q_v12_ch5_02_ten_fiends_domain",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [
      "v12_boss_fiend_horned_ant"
    ],
    "mechanismPrep": null,
    "narrative": "道坛上残留着被极限力量压裂的星痕，天角蚁的崩星余威仍在空气里震颤。"
  },
  {
    "key": "15-03",
    "nodeId": "node_v12_m15_yin_yang_rotation_altar",
    "name": "阴阳轮转道坛",
    "designName": "阴阳轮转道坛",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m15_extreme_star_collapse_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_03_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_15_03_done"
    ],
    "linkedQuestId": "q_v12_ch5_02_ten_fiends_domain",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [
      "v12_boss_fiend_kunpeng"
    ],
    "mechanismPrep": null,
    "narrative": "半数坛面凝霜、半数灼热，阴阳二气在此交替流转，留下鲲鹏特有的极速余韵。"
  },
  {
    "key": "15-04",
    "nodeId": "node_v12_m15_decaying_dragon_might_altar",
    "name": "腐朽龙威道坛",
    "designName": "腐朽龙威道坛",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m15_yin_yang_rotation_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_04_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_15_04_done"
    ],
    "linkedQuestId": "q_v12_ch5_02_ten_fiends_domain",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [
      "v12_boss_fiend_true_dragon"
    ],
    "mechanismPrep": null,
    "narrative": "龙鳞碎片散落一地，沉重威压从腐朽中透出，那是真龙被侵染后的堕落龙威。"
  },
  {
    "key": "15-05",
    "nodeId": "node_v12_m15_black_flame_nirvana_altar",
    "name": "黑炎涅槃道坛",
    "designName": "黑炎涅槃道坛",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m15_decaying_dragon_might_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_05_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_15_05_done"
    ],
    "linkedQuestId": "q_v12_ch5_02_ten_fiends_domain",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [
      "v12_boss_fiend_heavenly_phoenix"
    ],
    "mechanismPrep": null,
    "narrative": "余烬仍有温度，黑炎在灰中明灭；天凤的涅槃之焰被原初物质染成了不祥的颜色。"
  },
  {
    "key": "15-06",
    "nodeId": "node_v12_m15_ultimate_strength_stele",
    "name": "力之极境残碑",
    "designName": "力之极境残碑",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m15_fiend_dao_analysis"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_06_done",
        "flag_v12_c03_prep_fiend_03_horned_ant"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_15_06_done"
    ],
    "linkedQuestId": "q_v12_side_m15_extreme_yin_yang",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "fiend_03_horned_ant",
      "flag": "flag_v12_c03_prep_fiend_03_horned_ant",
      "label": "极力崩星推演（极力每层攻击增益×0.75）"
    },
    "narrative": "残碑只余半截，碑上刻着力道的层级；对照天角蚁的崩星痕，你摸清了其力量积累的节奏。"
  },
  {
    "key": "15-07",
    "nodeId": "node_v12_m15_yin_yang_reversal_array",
    "name": "阴阳逆转古阵",
    "designName": "阴阳逆转古阵",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m15_yin_yang_rotation_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 3500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_07_done",
        "flag_v12_c03_puz_p06_cleared",
        "flag_v12_c03_prep_fiend_04_kunpeng"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_15_07_done"
    ],
    "linkedQuestId": "q_v12_side_m15_extreme_yin_yang",
    "linkedPuzzleId": "puz_v12_m15_yin_yang_reversal_array",
    "puzzleRole": "merged_reward_host",
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "fiend_04_kunpeng",
      "flag": "flag_v12_c03_prep_fiend_04_kunpeng",
      "label": "阴阳轮转推演（阴阳形态增量×0.75）"
    },
    "narrative": "古阵阴阳鱼眼早已错位，却能映出太阴与太阳的轮转真意；你借阵推演，找到了削弱鲲鹏形态增益的关键。"
  },
  {
    "key": "15-08",
    "nodeId": "node_v12_m15_true_dragon_undying_scale",
    "name": "真龙不灭鳞",
    "designName": "真龙不灭鳞",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m15_decaying_dragon_might_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_08_done",
        "flag_v12_c03_prep_fiend_05_true_dragon"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_15_08_done"
    ],
    "linkedQuestId": "q_v12_side_m15_dragon_phoenix_secret",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "fiend_05_true_dragon",
      "flag": "flag_v12_c03_prep_fiend_05_true_dragon",
      "label": "腐朽龙威推演（龙威压制及护盾量×0.75）"
    },
    "narrative": "一片逆鳞嵌在石缝中，鳞面暗纹记着龙威压制的疏导路径，也揭示了腐朽之下仍存的护体之法。"
  },
  {
    "key": "15-09",
    "nodeId": "node_v12_m15_nirvana_ancient_nest",
    "name": "涅槃古巢",
    "designName": "涅槃古巢",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m15_black_flame_nirvana_altar",
        "node_v12_m15_true_dragon_undying_scale"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 3500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_09_done",
        "flag_v12_c03_puz_p07_cleared",
        "flag_v12_c03_prep_fiend_06_phoenix"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_15_09_done"
    ],
    "linkedQuestId": "q_v12_side_m15_dragon_phoenix_secret",
    "linkedPuzzleId": "puz_v12_m15_dragon_phoenix_resonance",
    "puzzleRole": "merged_reward_host",
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "fiend_06_phoenix",
      "flag": "flag_v12_c03_prep_fiend_06_phoenix",
      "label": "黑炎涅槃推演（涅槃恢复量×0.75）"
    },
    "narrative": "灰烬堆成的旧巢仍残留涅槃纹路，你以残羽与余烬推演制约之法，为削弱黑炎涅槃做好准备。"
  },
  {
    "key": "15-10",
    "nodeId": "node_v12_m15_untainted_bloodline_mark",
    "name": "未被侵染的血脉印记",
    "designName": "未被侵染的血脉印记",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m15_ultimate_strength_stele",
        "node_v12_m15_nirvana_ancient_nest"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_10_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_15_10_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "石壁深处封着一缕未被侵染的原始血脉印记，它与十凶残韵相冲，透出另一种可能的极致大道。"
  },
  {
    "key": "15-11",
    "nodeId": "node_v12_m15_true_purpose_of_altars",
    "name": "堕化道坛的真正用途",
    "designName": "堕化道坛的真正用途",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m15_yin_yang_reversal_array",
        "node_v12_m15_true_dragon_undying_scale"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_11_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_15_11_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "四座道坛的布局并非随意，它们将十凶散溢的大道之力汇聚、滤洗，再送往高原更深处。"
  },
  {
    "key": "15-12",
    "nodeId": "node_v12_m15_ten_fiends_dao_residue",
    "name": "十凶道则残力",
    "designName": "十凶道则残力",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 45,
    "repeatable": true,
    "cooldownSec": 240,
    "prerequisites": {
      "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m15_black_flame_nirvana_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_12_done"
      ]
    },
    "repeatRewards": {
      "copper": 450000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": [
            1,
            2
          ]
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ]
    },
    "repeatKind": "L2",
    "completionFlags": [
      "flag_v12_c03_15_12_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "道坛空隙里沉积着十凶争斗后的道则残力，每隔一段时间便会重新凝出可封存的 L2 样本。"
  },
  {
    "key": "15-13",
    "nodeId": "node_v12_m15_corrupted_bloodline_stratum",
    "name": "堕化血脉沉积层",
    "designName": "堕化血脉沉积层",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 40,
    "repeatable": true,
    "cooldownSec": 180,
    "prerequisites": {
      "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m15_decaying_dragon_might_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_13_done"
      ]
    },
    "repeatRewards": {
      "copper": 400000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ]
    },
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_15_13_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "地脉低洼处沉积着一层暗金色的残骨与血纹碎屑，是炼制高阶器械的辅材。"
  },
  {
    "key": "16-01",
    "nodeId": "node_v12_m16_anlan_mist_record",
    "name": "封存安澜投雾转化档案",
    "designName": "断界山门",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "type": "main",
    "legacy": true,
    "activationStage": "LEGACY_ACTIVE",
    "durationSec": 2,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m16_jidao_severed_mountain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [],
      "flags": [
        "flag_v12_m16_anlan_archived"
      ],
      "randomStatBonusPct": 0.01
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_m16_anlan_archived"
    ],
    "linkedQuestId": "q_v12_ch5_03_anlan_severed_mt",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "原初物质不仅赋予复生，亦能强行拔升强敌至祭道境界，化作极度危险的祭坛护法。"
  },
  {
    "key": "16-02",
    "nodeId": "node_v12_m16_reverse_auspice_thunder_altar",
    "name": "逆瑞寂雷双坛",
    "designName": "逆瑞寂雷双坛",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m16_jidao_severed_mountain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m16_anlan_mist_record"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_02_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_16_02_done"
    ],
    "linkedQuestId": "q_v12_ch5_03_anlan_severed_mt",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [
      "v12_boss_fiend_qilin",
      "v12_boss_fiend_thunder_emperor"
    ],
    "mechanismPrep": null,
    "narrative": "一座道坛祥瑞逆转、一座道坛黑雷盘踞，麒麟与雷帝的残余道则在此交织成阻路天险。"
  },
  {
    "key": "16-03",
    "nodeId": "node_v12_m16_time_severing_dao_altar",
    "name": "光阴斩道双坛",
    "designName": "光阴斩道双坛",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m16_jidao_severed_mountain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m16_reverse_auspice_thunder_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_03_done",
        "flag_v12_c03_puz_p08_cleared"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_16_03_done"
    ],
    "linkedQuestId": "q_v12_ch5_03_anlan_severed_mt",
    "linkedPuzzleId": "puz_v12_m16_time_silence_deduction",
    "puzzleRole": "merged_reward_host",
    "associatedBossIds": [
      "v12_boss_fiend_gu",
      "v12_boss_fiend_nine_leaf_grass"
    ],
    "mechanismPrep": null,
    "narrative": "光阴碎片与斩道剑意各据一坛；你以推演固定流转的时序，辨析那两道同样锋利的尽头。"
  },
  {
    "key": "16-04",
    "nodeId": "node_v12_m16_crimson_spear_immortal_platform",
    "name": "赤锋不朽战台",
    "designName": "赤锋不朽战台",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m16_jidao_severed_mountain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m16_time_severing_dao_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_04_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_16_04_done"
    ],
    "linkedQuestId": "q_v12_ch5_03_anlan_severed_mt",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [
      "v12_boss_anlan_xiandi"
    ],
    "mechanismPrep": null,
    "narrative": "战台之上，赤锋矛与不朽盾的气机相互交替；这是仙帝安澜留给后来者的第一重考验。"
  },
  {
    "key": "16-05",
    "nodeId": "node_v12_m16_jidao_severing_peak",
    "name": "祭道断界之巅",
    "designName": "祭道断界之巅",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "type": "main",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m16_jidao_severed_mountain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m16_crimson_spear_immortal_platform"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 4000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_05_done",
        "flag_v12_c03_puz_p09_cleared"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_16_05_done"
    ],
    "linkedQuestId": "q_v12_ch5_03_anlan_severed_mt",
    "linkedPuzzleId": "puz_v12_m16_jidao_severing_array",
    "puzzleRole": "merged_reward_host",
    "associatedBossIds": [
      "v12_boss_anlan_jidao"
    ],
    "mechanismPrep": null,
    "narrative": "断界之巅灰雾倒卷，祭道·安澜的身影在雾中凝实；你以一路积累的道则，迎接最后一场考验。"
  },
  {
    "key": "16-06",
    "nodeId": "node_v12_m16_source_of_auspice_reversal",
    "name": "祥瑞逆转之源",
    "designName": "祥瑞逆转之源",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m16_jidao_severed_mountain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m16_reverse_auspice_thunder_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_06_done",
        "flag_v12_c03_prep_fiend_07_qilin"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_16_06_done"
    ],
    "linkedQuestId": "q_v12_side_m16_jidao_severing_proof",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "fiend_07_qilin",
      "flag": "flag_v12_c03_prep_fiend_07_qilin",
      "label": "祥瑞逆转推演（周期回血量×0.60；若含P08则×0.48）"
    },
    "narrative": "石隙中残留着被逆转的祥瑞道则，你记下其回血与转镇压的规律，为削弱麒麟做好准备。"
  },
  {
    "key": "16-07",
    "nodeId": "node_v12_m16_silent_lightning_ruin_array",
    "name": "寂灭雷劫残阵",
    "designName": "寂灭雷劫残阵",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m16_jidao_severed_mountain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m16_reverse_auspice_thunder_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_07_done",
        "flag_v12_c03_prep_fiend_08_thunder_emperor"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_16_07_done"
    ],
    "linkedQuestId": "q_v12_side_m16_time_silence",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "fiend_08_thunder_emperor",
      "flag": "flag_v12_c03_prep_fiend_08_thunder_emperor",
      "label": "寂灭黑雷推演（雷劫额外攻击增益×0.70；若含P08则×0.56）"
    },
    "narrative": "残阵仍按旧律聚雷，你顺着阵纹摸清雷劫的蓄积与爆发节律，找出削弱雷帝雷劫增益的法门。"
  },
  {
    "key": "16-08",
    "nodeId": "node_v12_m16_broken_time_marks",
    "name": "破碎的光阴刻痕",
    "designName": "破碎的光阴刻痕",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m16_jidao_severed_mountain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m16_time_severing_dao_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_08_done",
        "flag_v12_c03_prep_fiend_09_gu"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_16_08_done"
    ],
    "linkedQuestId": "q_v12_side_m16_time_silence",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "fiend_09_gu",
      "flag": "flag_v12_c03_prep_fiend_09_gu",
      "label": "错乱光阴推演（单次回溯恢复上限×0.60；若含P08则×0.48）"
    },
    "narrative": "岩面刻痕忽新忽旧，蛄的错乱光阴在此留下余痕；你以道则定住一小片时序，推演其回溯限度。"
  },
  {
    "key": "16-09",
    "nodeId": "node_v12_m16_nine_leaf_sword_stele",
    "name": "九叶剑意遗碑",
    "designName": "九叶剑意遗碑",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "type": "side",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 4,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m16_jidao_severed_mountain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m16_time_severing_dao_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_09_done",
        "flag_v12_c03_prep_fiend_10_nine_leaf_grass"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_16_09_done"
    ],
    "linkedQuestId": "q_v12_side_m16_jidao_severing_proof",
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": {
      "code": "fiend_10_nine_leaf_grass",
      "flag": "flag_v12_c03_prep_fiend_10_nine_leaf_grass",
      "label": "九叶斩道推演（斩道额外伤害及压制×0.75；若含P08则×0.60）"
    },
    "narrative": "遗碑刻着九重剑意的起落，你从中看出剑意积累的节奏，也悟出限制斩道攻击倍率的应对。"
  },
  {
    "key": "16-10",
    "nodeId": "node_v12_m16_crack_in_undying_shield",
    "name": "不朽盾的裂痕",
    "designName": "不朽盾的裂痕",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m16_jidao_severed_mountain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m16_crimson_spear_immortal_platform",
        "node_v12_m16_source_of_auspice_reversal"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_10_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_16_10_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "战台背面的石壁留着一道盾形裂纹，那是仙帝安澜昔日败北与蜕变之间的缝隙，被后人悄悄拓下。"
  },
  {
    "key": "16-11",
    "nodeId": "node_v12_m16_price_of_jidao_path",
    "name": "祭道之路的代价",
    "designName": "祭道之路的代价",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "type": "hidden",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 3,
    "repeatable": false,
    "cooldownSec": null,
    "prerequisites": {
      "requiredMapId": "xii_m16_jidao_severed_mountain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m16_jidao_severing_peak",
        "node_v12_m16_nine_leaf_sword_stele"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_11_done"
      ]
    },
    "repeatRewards": null,
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_16_11_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "峰顶余雾中浮着一段断续低语：原初物质能重塑境界，也会吞噬过往；这条道路从不免费。"
  },
  {
    "key": "16-12",
    "nodeId": "node_v12_m16_jidao_severing_primordial_source",
    "name": "断界原初残源",
    "designName": "断界原初残源",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 50,
    "repeatable": true,
    "cooldownSec": 300,
    "prerequisites": {
      "requiredMapId": "xii_m16_jidao_severed_mountain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m16_jidao_severing_peak"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_12_done"
      ]
    },
    "repeatRewards": {
      "copper": 500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ]
    },
    "repeatKind": "L2",
    "completionFlags": [
      "flag_v12_c03_16_12_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "断界裂隙深处每隔一段时间便会渗出一份高浓原初样本，是缓冲地带稳定的高阶 L2 来源。"
  },
  {
    "key": "16-13",
    "nodeId": "node_v12_m16_jidao_law_stratum",
    "name": "祭道法则沉积层",
    "designName": "祭道法则沉积层",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "type": "repeat",
    "legacy": false,
    "activationStage": "IMPL-C",
    "durationSec": 45,
    "repeatable": true,
    "cooldownSec": 240,
    "prerequisites": {
      "requiredMapId": "xii_m16_jidao_severed_mountain",
      "minAuthority": "P3",
      "requiredMapUnlocked": true,
      "requiredNodes": [
        "node_v12_m16_time_severing_dao_altar"
      ],
      "requiredFlags": []
    },
    "rewards": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_13_done"
      ]
    },
    "repeatRewards": {
      "copper": 450000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 2
        },
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        }
      ]
    },
    "repeatKind": null,
    "completionFlags": [
      "flag_v12_c03_16_13_done"
    ],
    "linkedQuestId": null,
    "linkedPuzzleId": null,
    "puzzleRole": null,
    "associatedBossIds": [],
    "mechanismPrep": null,
    "narrative": "峰壁剥落处沉积着细密法则碎屑与残骨，适合收集以炼制高阶器物。"
  }
];

export const VOLUME12_C03_MAIN_QUESTS: readonly Volume12C03MainQuestConfig[] = [
  {
    "questId": "q_v12_ch4_01_grey_fog",
    "title": "高原外围·踏足灰雾边境",
    "chapterTitle": "灰雾之下",
    "requiredMapId": "xii_m10_grey_fog_border",
    "prereqQuestId": null,
    "activationStage": "IMPL-A",
    "originalObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m10_grey_fog_observation",
        "targetName": "完成灰雾边境初测",
        "required": 1
      },
      {
        "type": "kill",
        "targetId": "v12_mob_grey_fog_trooper",
        "targetName": "击败灰雾诡卒",
        "required": 2
      }
    ],
    "appendedObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m10_nameless_warden_camp",
        "targetName": "无名巡守遗营",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m10_grey_fog_rebirth_site",
        "targetName": "灰雾重生地",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m10_origin_sever_stele",
        "targetName": "断源观测碑",
        "required": 1
      }
    ],
    "preservedReward": {
      "copper": 9000000,
      "items": [
        {
          "itemId": "eq_v12_t1_grey_mist_armor",
          "qty": 1
        }
      ],
      "techniqueId": null,
      "plotFlags": []
    },
    "narrative": "《灰雾之下》：你第一次确认，被击杀的诡异生灵能够重新凝聚；高原并非在孕育诡异，而是在维持诡异生命的存在。"
  },
  {
    "questId": "q_v12_ch4_02_war_plain",
    "title": "万古祭战·复生诡异考证",
    "chapterTitle": "万古皆祭",
    "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
    "prereqQuestId": "q_v12_ch4_01_grey_fog",
    "activationStage": "IMPL-A",
    "originalObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m11_sacrifice_cycle_audit",
        "targetName": "考证大祭周期战痕",
        "required": 1
      },
      {
        "type": "kill",
        "targetId": "v12_elite_reviving_xianwang",
        "targetName": "击败复生诡异仙王",
        "required": 1
      }
    ],
    "appendedObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m11_ruined_civilization_city",
        "targetName": "残破文明遗城",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m11_broken_sacrifice_array",
        "targetName": "断裂祭祀古阵",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m11_great_sacrifice_chronicle_stele",
        "targetName": "大祭纪年碑",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m11_undying_corpse_field",
        "targetName": "不灭尸骸战场",
        "required": 1
      }
    ],
    "preservedReward": {
      "copper": 10000000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 4
        }
      ],
      "techniqueId": null,
      "plotFlags": []
    },
    "narrative": "《万古皆祭》：你确认黑暗大祭具有跨纪元的重复性，诡异复生与大祭祭力归流之间存在联系。"
  },
  {
    "questId": "q_v12_ch4_03_samsara_sea",
    "title": "纪元轮回·叶凡狠人帝关残影",
    "chapterTitle": "纪元轮回",
    "requiredMapId": "xii_m12_era_samsara_sea",
    "prereqQuestId": "q_v12_ch4_02_war_plain",
    "activationStage": "IMPL-A",
    "originalObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m12_yefan_henren_and_diguan",
        "targetName": "参悟叶凡狠人与帝关投影",
        "required": 1
      },
      {
        "type": "boss",
        "targetId": "v12_boss_periphery_war_emperor",
        "targetName": "击败万古祭战诡异仙帝",
        "required": 1
      }
    ],
    "appendedObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m12_samsara_ferry",
        "targetName": "纪元轮回渡口",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m12_myriad_emperor_echo",
        "targetName": "天帝残响",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m12_epoch_reconstruction_array",
        "targetName": "纪元重构古阵",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m12_war_emperor_shadow",
        "targetName": "万古祭战帝影",
        "required": 1
      }
    ],
    "preservedReward": {
      "copper": 12000000,
      "items": [
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "techniqueId": "tech_eternal_immortality",
      "plotFlags": []
    },
    "narrative": "《纪元轮回》：你以残响重构历史因果，继承先贤未熄的意志，却无法也不去改写他们走过的道路。"
  },
  {
    "questId": "q_v12_ch4_04_huang_projection",
    "title": "外围终局·荒帝独战八祖实证",
    "chapterTitle": "荒帝断源",
    "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
    "prereqQuestId": "q_v12_ch4_03_samsara_sea",
    "activationStage": "IMPL-B",
    "originalObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m13_huang_solitary_projection",
        "targetName": "见证荒独战八祖投影",
        "required": 1
      }
    ],
    "appendedObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m13_eternal_sword_marks",
        "targetName": "万古剑痕",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m13_ancestor_force_infection_zone",
        "targetName": "始祖残力侵染区",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m13_tahua_dao_shadow_terrace",
        "targetName": "他化道影台",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m13_origin_sever_deduction_array",
        "targetName": "断源推演古阵",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m13_huang_emperor_final_echo",
        "targetName": "荒帝遗音",
        "required": 1
      },
      {
        "type": "kill",
        "targetId": "v12_boss_ancestor_remnant_shadow",
        "targetName": "始祖残力道影",
        "required": 1
      }
    ],
    "preservedReward": {
      "copper": 15000000,
      "items": [],
      "techniqueId": "tech_tahua_free_method",
      "plotFlags": [
        "flag_v12_ch4_periphery_complete"
      ]
    },
    "narrative": "《荒帝断源》：从独战投影到他化道影台，你理解了“击败诡异并非终点”；唯有找到复生根源，才有斩断轮回的可能。"
  },
  {
    "questId": "q_v12_ch5_01_infection_plain",
    "title": "缓冲地带·压制首批堕化十凶",
    "chapterTitle": "原初隔离",
    "requiredMapId": "xii_m14_ominous_infection_plain",
    "prereqQuestId": "q_v12_ch4_04_huang_projection",
    "activationStage": "IMPL-B",
    "originalObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m14_isolation_sampling",
        "targetName": "完成 L2 原初样本隔离采集",
        "required": 1
      },
      {
        "type": "boss",
        "targetId": "v12_boss_fiend_nine_nether",
        "targetName": "击败诡异·九幽獓",
        "required": 1
      },
      {
        "type": "boss",
        "targetId": "v12_boss_fiend_god_stone",
        "targetName": "击败诡异·打神石",
        "required": 1
      }
    ],
    "appendedObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m14_ominous_infection_border",
        "targetName": "不祥侵染边界",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m14_nine_nether_kill_zone",
        "targetName": "九幽杀域",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m14_myriad_seal_platform",
        "targetName": "万法镇封台",
        "required": 1
      },
      {
        "type": "puzzle",
        "targetId": "puz_v12_m14_primordial_isolation_array",
        "targetName": "原初物质隔离阵",
        "required": 1
      }
    ],
    "preservedReward": {
      "copper": 18000000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 5
        }
      ],
      "techniqueId": null,
      "plotFlags": []
    },
    "narrative": "《原初隔离》：你以自身道则隔绝原初物质的侵染，选择理解其力量而非借其堕落；隔离采样体系自此建立。"
  },
  {
    "questId": "q_v12_ch5_02_ten_fiends_domain",
    "title": "十凶堕化域·平定中段四凶",
    "chapterTitle": "十凶堕化",
    "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
    "prereqQuestId": "q_v12_ch5_01_infection_plain",
    "activationStage": "IMPL-C",
    "originalObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m15_fiend_dao_analysis",
        "targetName": "解析十凶大道扭曲",
        "required": 1
      },
      {
        "type": "boss",
        "targetId": "v12_boss_fiend_horned_ant",
        "targetName": "击败诡异·天角蚁",
        "required": 1
      },
      {
        "type": "boss",
        "targetId": "v12_boss_fiend_kunpeng",
        "targetName": "击败诡异·鲲鹏",
        "required": 1
      },
      {
        "type": "boss",
        "targetId": "v12_boss_fiend_true_dragon",
        "targetName": "击败诡异·真龙",
        "required": 1
      },
      {
        "type": "boss",
        "targetId": "v12_boss_fiend_heavenly_phoenix",
        "targetName": "击败诡异·天凤",
        "required": 1
      }
    ],
    "appendedObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m15_extreme_star_collapse_altar",
        "targetName": "极力崩星道坛",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m15_yin_yang_rotation_altar",
        "targetName": "阴阳轮转道坛",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m15_decaying_dragon_might_altar",
        "targetName": "腐朽龙威道坛",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m15_black_flame_nirvana_altar",
        "targetName": "黑炎涅槃道坛",
        "required": 1
      }
    ],
    "preservedReward": {
      "copper": 25000000,
      "items": [
        {
          "itemId": "eq_v12_t2_fiends_guard_cloak",
          "qty": 1
        }
      ],
      "techniqueId": null,
      "plotFlags": []
    },
    "narrative": "《十凶堕化》：极致大道被原初物质扭曲成灾；你所面对的不仅是强敌，更是大道失去秩序之后的可怖形态。"
  },
  {
    "questId": "q_v12_ch5_03_anlan_severed_mt",
    "title": "祭道断界山·十凶终战与安澜两阶段",
    "chapterTitle": "祭道断界",
    "requiredMapId": "xii_m16_jidao_severed_mountain",
    "prereqQuestId": "q_v12_ch5_02_ten_fiends_domain",
    "activationStage": "IMPL-C",
    "originalObjectives": [
      {
        "type": "boss",
        "targetId": "v12_boss_fiend_qilin",
        "targetName": "击败诡异·麒麟",
        "required": 1
      },
      {
        "type": "boss",
        "targetId": "v12_boss_fiend_thunder_emperor",
        "targetName": "击败诡异·雷帝",
        "required": 1
      },
      {
        "type": "boss",
        "targetId": "v12_boss_fiend_gu",
        "targetName": "击败诡异·蛄",
        "required": 1
      },
      {
        "type": "boss",
        "targetId": "v12_boss_fiend_nine_leaf_grass",
        "targetName": "击败诡异·九叶剑草",
        "required": 1
      },
      {
        "type": "boss",
        "targetId": "v12_boss_anlan_xiandi",
        "targetName": "击败一阶段·仙帝安澜",
        "required": 1
      },
      {
        "type": "boss",
        "targetId": "v12_boss_anlan_jidao",
        "targetName": "击败二阶段·祭道安澜",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m16_anlan_mist_record",
        "targetName": "封存安澜投雾转化档案",
        "required": 1
      }
    ],
    "appendedObjectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m16_reverse_auspice_thunder_altar",
        "targetName": "逆瑞寂雷双坛",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m16_time_severing_dao_altar",
        "targetName": "光阴斩道双坛",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m16_crimson_spear_immortal_platform",
        "targetName": "赤锋不朽战台",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m16_jidao_severing_peak",
        "targetName": "祭道断界之巅",
        "required": 1
      }
    ],
    "preservedReward": {
      "copper": 40000000,
      "items": [],
      "techniqueId": null,
      "plotFlags": [
        "flag_v12_ten_fiends_all_cleared",
        "flag_v12_ch5_anlan_done"
      ]
    },
    "narrative": "《祭道断界》：安澜借高原之力跨越仙帝极限，你以一路积累的修行、研究与道则走出另一条路，两条道路在断界山巅分出胜负。"
  }
];

export const VOLUME12_C03_SIDE_QUESTS: readonly Volume12C03SideQuestConfig[] = [
  {
    "questId": "q_v12_side_m10_unreturned_warden",
    "key": "S01",
    "title": "未归的巡守者",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m10_grey_fog_border",
    "activationStage": "IMPL-A",
    "description": "寻找曾进入高原的无名修士留下的记录，重建其最后的探索路线。",
    "brief": "巡守遗营与避难所中残留着一位无名巡守者的痕迹；沿其最后路线查证，带回能证明他未曾离开的令牌。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P2",
      "requiredPlotFlags": [
        "flag_v12_ch1_channel_complete",
        "flag_v12_ch2_channel_complete",
        "flag_v12_ch3_channel_complete"
      ],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m10_broken_warden_token",
        "targetName": "破损巡守令",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m10_abandoned_shelter",
        "targetName": "被遗弃的避难所",
        "required": 1
      }
    ],
    "rewards": {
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
      "relicId": "relic_xii_c03_01_nameless_warden_token",
      "relicName": "无名巡守令",
      "flags": [
        "flag_v12_c03_s01_claimed"
      ]
    }
  },
  {
    "questId": "q_v12_side_m10_fog_obsession",
    "key": "S02",
    "title": "灰雾中的旧日执念",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m10_grey_fog_border",
    "activationStage": "IMPL-A",
    "description": "追踪灰雾深处反复响起的呼唤，辨明诡异生灵被侵染前的记忆残片。",
    "brief": "那声音不像求救，更像旧日记忆在雾中回响。循声查证，取回凝结的残忆晶。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P2",
      "requiredPlotFlags": [
        "flag_v12_ch1_channel_complete",
        "flag_v12_ch2_channel_complete",
        "flag_v12_ch3_channel_complete"
      ],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m10_call_in_deep_fog",
        "targetName": "灰雾深处的呼唤",
        "required": 1
      }
    ],
    "rewards": {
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
      "relicId": "relic_xii_c03_02_fog_memory_crystal",
      "relicName": "灰雾残忆晶",
      "flags": [
        "flag_v12_c03_s02_claimed"
      ]
    }
  },
  {
    "questId": "q_v12_side_m11_forgotten_civilization",
    "key": "S03",
    "title": "被遗忘的文明",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
    "activationStage": "IMPL-A",
    "description": "收集沉埋的文明典籍并走访最后一座祭战城，重构被大祭抹去的纪元记忆。",
    "brief": "焦土下的文明没有碑林留名，却仍留有典籍与城基。补全这段被遗忘的历史。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P2",
      "requiredPlotFlags": [],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m11_buried_civilization_tome",
        "targetName": "沉埋的文明典籍",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m11_last_sacrifice_city",
        "targetName": "最后一座祭战城",
        "required": 1
      }
    ],
    "rewards": {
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
      "relicId": "relic_xii_c03_03_eternal_civ_scroll",
      "relicName": "万古文明残卷",
      "flags": [
        "flag_v12_c03_s03_claimed"
      ]
    }
  },
  {
    "questId": "q_v12_side_m11_last_banner",
    "key": "S04",
    "title": "最后一面战旗",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m11_eternal_sacrifice_war_plain",
    "activationStage": "IMPL-A",
    "description": "查明万灵祭祀残坛的力量流向，并在断戟古甲间寻找最后一面战旗的痕迹。",
    "brief": "出发的人没有一个回来，但他们的战旗还在。查清祭坛旧事，带回这面旗。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P2",
      "requiredPlotFlags": [],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m11_myriad_altar_ruin",
        "targetName": "万灵祭祀残坛",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m11_broken_halberd_ancient_armor",
        "targetName": "断戟与古甲",
        "required": 1
      }
    ],
    "rewards": {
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
      "relicId": "relic_xii_c03_04_undying_war_banner",
      "relicName": "不灭祭战旗",
      "flags": [
        "flag_v12_c03_s04_claimed"
      ]
    }
  },
  {
    "questId": "q_v12_side_m12_samsara_traveler",
    "key": "S05",
    "title": "轮回海中的旅人",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m12_era_samsara_sea",
    "activationStage": "IMPL-A",
    "description": "调查无名纪元黎明时分的残响与搁浅在时光浅滩上的古舟，拼出跨纪元旅人的去向。",
    "brief": "有位旅人曾试图溯流而上。查明无名纪元的黎明与古舟的来历，带回舟上残片。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P2",
      "requiredPlotFlags": [],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m12_nameless_epoch_dawn",
        "targetName": "无名纪元的黎明",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m12_ancient_boat_in_samsara",
        "targetName": "轮回海中的古舟",
        "required": 1
      }
    ],
    "rewards": {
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
      "relicId": "relic_xii_c03_05_epoch_boat_shard",
      "relicName": "纪元古舟残片",
      "flags": [
        "flag_v12_c03_s05_claimed"
      ]
    }
  },
  {
    "questId": "q_v12_side_m12_undying_epoch_lamp",
    "key": "S06",
    "title": "不曾熄灭的纪元",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m12_era_samsara_sea",
    "activationStage": "IMPL-A",
    "description": "补齐被截断的历史片段，沿先贤遗留道卷寻找那个从未熄灭的纪元灯火。",
    "brief": "断掉的一段历史里也许藏着灯火的去向。读先贤道卷，找到那盏灯留下的灯芯。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P2",
      "requiredPlotFlags": [],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m12_truncated_history",
        "targetName": "被截断的历史",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m12_sage_scripture_legacy",
        "targetName": "先贤遗留道卷",
        "required": 1
      }
    ],
    "rewards": {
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
      "relicId": "relic_xii_c03_06_eternal_lantern_wick",
      "relicName": "万古长明灯芯",
      "flags": [
        "flag_v12_c03_s06_claimed"
      ]
    }
  },
  {
    "questId": "q_v12_side_m13_eternal_sole_walker",
    "key": "S07",
    "title": "独战万古",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
    "activationStage": "IMPL-B",
    "description": "调查断裂的岁月长河与无尽剑意深处，记录那位独行者留在历史裂隙中的战痕。",
    "brief": "岁月长河上有被斩断的伤口，剑意最深处有一个独自走下去的身影。将其战痕拓下。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P2",
      "requiredPlotFlags": [],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m13_broken_time_river",
        "targetName": "断裂的岁月长河",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m13_infinite_sword_intent_depths",
        "targetName": "无尽剑意深处",
        "required": 1
      }
    ],
    "rewards": {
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
      "relicId": "relic_xii_c03_07_huang_battle_mark_rubbing",
      "relicName": "荒帝战痕拓印",
      "flags": [
        "flag_v12_c03_s07_claimed"
      ]
    }
  },
  {
    "questId": "q_v12_side_m13_unfinished_origin_way",
    "key": "S08",
    "title": "未完成的断源之路",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m13_huang_solitary_battle_ruins",
    "activationStage": "IMPL-B",
    "description": "续读未完成的断源推演、走访守望万古的石碑，将先贤留下的推演残卷带回。",
    "brief": "一卷推演只写了一半，主人已不在。把余下线索查清，带回那卷残稿。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P2",
      "requiredPlotFlags": [],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m13_unfinished_origin_deduction",
        "targetName": "未完成的断源推演",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m13_eternity_watching_stele",
        "targetName": "守望万古的石碑",
        "required": 1
      }
    ],
    "rewards": {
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
      "relicId": "relic_xii_c03_08_origin_sever_deduction_scroll",
      "relicName": "断源推演残卷",
      "flags": [
        "flag_v12_c03_s08_claimed"
      ]
    }
  },
  {
    "questId": "q_v12_side_m14_purifier_last_wish",
    "key": "S09",
    "title": "净蚀者的遗愿",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m14_ominous_infection_plain",
    "activationStage": "IMPL-B",
    "description": "重开废弃净蚀营地并稳定失控的原初样本，完成前任净蚀者未竟的收容工作。",
    "brief": "净蚀营地的主人没能完成最后一次封存。稳住失控的样本，带回他那枚清源古玉。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P3",
      "requiredPlotFlags": [
        "flag_v12_ch4_periphery_complete"
      ],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m14_deserted_purify_camp",
        "targetName": "废弃净蚀营地",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m14_runaway_primordial_sample",
        "targetName": "失控的原初样本",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 3000000,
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
      "relicId": "relic_xii_c03_09_clear_origin_jade",
      "relicName": "清源古玉",
      "flags": [
        "flag_v12_c03_s09_claimed"
      ]
    }
  },
  {
    "questId": "q_v12_side_m14_primordial_mystery",
    "key": "S10",
    "title": "原初物质之谜",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m14_ominous_infection_plain",
    "activationStage": "IMPL-B",
    "description": "深入侵染道纹最浓处，探明原初物质如何扭曲大道、又为何能维持诡异生灵的重构。",
    "brief": "道纹深处留着原初物质最真实的形态。取回一枚仍被完好封存的晶核。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P3",
      "requiredPlotFlags": [
        "flag_v12_ch4_periphery_complete"
      ],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m14_dao_pattern_in_depths",
        "targetName": "侵染深处的道纹",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 3000000,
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
      "relicId": "relic_xii_c03_10_sealed_primordial_crystal",
      "relicName": "封存原初晶核",
      "flags": [
        "flag_v12_c03_s10_claimed"
      ]
    }
  },
  {
    "questId": "q_v12_side_m15_extreme_yin_yang",
    "key": "S11",
    "title": "极力与阴阳",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
    "activationStage": "IMPL-C",
    "description": "观读力之极境残碑并推演阴阳逆转古阵，掌握天角蚁与鲲鹏两座堕化道坛的机制门道。",
    "brief": "极致的力量与极速的阴阳，被原初物质翻成了灾祸。把这两门道则留下，凝成双道印。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P3",
      "requiredPlotFlags": [],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m15_ultimate_strength_stele",
        "targetName": "力之极境残碑",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m15_yin_yang_reversal_array",
        "targetName": "阴阳逆转古阵",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 3000000,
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
      "relicId": "relic_xii_c03_11_extreme_dual_dao_seal",
      "relicName": "极境双道印",
      "flags": [
        "flag_v12_c03_s11_claimed"
      ]
    }
  },
  {
    "questId": "q_v12_side_m15_dragon_phoenix_secret",
    "key": "S12",
    "title": "龙凤不灭之秘",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m15_ten_fiends_corruption_domain",
    "activationStage": "IMPL-C",
    "description": "查证真龙不灭鳞与涅槃古巢，理解腐朽龙威与黑炎涅槃之间的共同破绽。",
    "brief": "龙鳞不灭，凤巢尚温。把龙凤两道残纹一并带回，其中藏着它们被侵染后的破绽。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P3",
      "requiredPlotFlags": [],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m15_true_dragon_undying_scale",
        "targetName": "真龙不灭鳞",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m15_nirvana_ancient_nest",
        "targetName": "涅槃古巢",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 3000000,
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
      "relicId": "relic_xii_c03_12_dragon_phoenix_nirvana_mark",
      "relicName": "龙凤涅槃残纹",
      "flags": [
        "flag_v12_c03_s12_claimed"
      ]
    }
  },
  {
    "questId": "q_v12_side_m16_time_silence",
    "key": "S13",
    "title": "光阴与寂灭",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m16_jidao_severed_mountain",
    "activationStage": "IMPL-C",
    "description": "复原寂灭雷劫残阵、踏查破碎的光阴刻痕，为迎战雷帝与蛄做好最后的机制准备。",
    "brief": "雷劫有周期，光阴有裂口。将这两道痕迹拓下带回，你便握住了一份时与劫的刻印。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P3",
      "requiredPlotFlags": [],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m16_silent_lightning_ruin_array",
        "targetName": "寂灭雷劫残阵",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m16_broken_time_marks",
        "targetName": "破碎的光阴刻痕",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 3000000,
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
      "relicId": "relic_xii_c03_13_eternal_time_engraving",
      "relicName": "万古光阴刻印",
      "flags": [
        "flag_v12_c03_s13_claimed"
      ]
    }
  },
  {
    "questId": "q_v12_side_m16_jidao_severing_proof",
    "key": "S14",
    "title": "祭道断界之证",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "giverNpcId": "npc_v12_plateau_envoy",
    "requiredMapId": "xii_m16_jidao_severed_mountain",
    "activationStage": "IMPL-C",
    "description": "追寻祥瑞逆转之源与九叶剑意遗碑，记录断界山上四凶各自道则的实证。",
    "brief": "祥瑞被扭成灾异，剑意被截成绝路。带回这两份实证，它们将作为你走过断界山的证明。",
    "acceptConditions": {
      "mapUnlocked": true,
      "minAuthority": "P3",
      "requiredPlotFlags": [],
      "requiredNodes": []
    },
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_v12_m16_source_of_auspice_reversal",
        "targetName": "祥瑞逆转之源",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_v12_m16_nine_leaf_sword_stele",
        "targetName": "九叶剑意遗碑",
        "required": 1
      }
    ],
    "rewards": {
      "copper": 3000000,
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
      "relicId": "relic_xii_c03_14_undying_severing_stele",
      "relicName": "不朽断界残碑",
      "flags": [
        "flag_v12_c03_s14_claimed"
      ]
    }
  }
];

export const VOLUME12_C03_PUZZLES: readonly Volume12C03PuzzleConfig[] = [
  {
    "puzzleId": "puz_v12_m10_fog_reflow_observation",
    "key": "P01",
    "name": "灰雾回流观测",
    "mapId": "xii_m10_grey_fog_border",
    "mapShort": "10",
    "minAuthority": "P2",
    "activationStage": "IMPL-A",
    "hostNodeId": "node_v12_m10_origin_sever_stele",
    "hostPolicy": "merged_single_settlement",
    "requiredNodes": [
      "node_v12_m10_grey_fog_rebirth_site"
    ],
    "requiredFlags": [],
    "completionFlag": "flag_v12_c03_puz_p01_cleared",
    "optionalPrepMitigation": {
      "flag": "flag_v12_c03_revival_prep_r1",
      "mode": "direct_optional_mitigation",
      "doesNotGateMainline": true,
      "multiplierOnAcquiredFiendPrep": null,
      "autoGrantsIndividualFiendFlags": null,
      "targetMonsterIds": [],
      "requiredIndividualFlags": [],
      "label": "灰雾回流观测（R1：复生血量×0.85）"
    },
    "decoupledPrepPolicy": "机关完成记录（completionFlag）与可选削弱效果（optionalPrepMitigation）分别表达，不额外引入主线硬锁",
    "stageCount": 3,
    "stages": [
      {
        "stageId": "puz_v12_m10_fog_reflow_observation_s1",
        "stageIndex": 1,
        "title": "第一象：死而不散",
        "prompt": "灰雾诡异生灵遭受致命一击后，最先出现的现象是什么？",
        "options": [
          {
            "optionId": "A",
            "label": "肉身崩解，黑暗物质逸散"
          },
          {
            "optionId": "B",
            "label": "道则自虚空中无端重凝"
          },
          {
            "optionId": "C",
            "label": "灰雾瞬间退散、污染彻底清净"
          },
          {
            "optionId": "D",
            "label": "整片区域被传送回界台"
          }
        ],
        "answerOptionId": "A",
        "evidenceSourceNodeId": "node_v12_m10_grey_fog_rebirth_site",
        "evidenceSourceNodeKey": "10-03",
        "evidenceNote": "灰雾重生地实見：诡异生灵倒下时肉身先崩解，残存黑暗物质并未消散。",
        "wrongFeedback": "观测记录与界台残痕不符。致命一击落下时，消散的只是形体，并非全部。",
        "successFeedback": "记录完成：肉身崩解只是复生的起点，第一步已确认。",
        "stageFlag": "flag_v12_c03_puz_p01_s1_done"
      },
      {
        "stageId": "puz_v12_m10_fog_reflow_observation_s2",
        "stageIndex": 2,
        "title": "第二象：灰雾牵引",
        "prompt": "肉身崩解之后，逸散的黑暗物质会如何被牵引？",
        "options": [
          {
            "optionId": "A",
            "label": "黑暗物质自行燃烧殆尽"
          },
          {
            "optionId": "B",
            "label": "四周灰雾回流汇聚，裹住残存的道则碎屑"
          },
          {
            "optionId": "C",
            "label": "坠入地脉被镇封"
          },
          {
            "optionId": "D",
            "label": "被最近的活物吸走"
          }
        ],
        "answerOptionId": "B",
        "evidenceSourceNodeId": "node_v12_m10_grey_fog_rebirth_site",
        "evidenceSourceNodeKey": "10-03",
        "evidenceNote": "灰雾重生地实見：灰雾缓缓汇聚，将散逸物质与道则碎片一同带回。",
        "wrongFeedback": "灰雾并没有散开，也没有自行熄灭；再回想重组前的雾气流向。",
        "successFeedback": "记录完成：灰雾回流是重凝的载体，第二步已确认。",
        "stageFlag": "flag_v12_c03_puz_p01_s2_done"
      },
      {
        "stageId": "puz_v12_m10_fog_reflow_observation_s3",
        "stageIndex": 3,
        "title": "第三象：道则重凝",
        "prompt": "灰雾回流之后，诡异生灵以何种方式重新站起？",
        "options": [
          {
            "optionId": "A",
            "label": "原地留下一具普通尸骸"
          },
          {
            "optionId": "B",
            "label": "化作无意识雾团飘走"
          },
          {
            "optionId": "C",
            "label": "残存道则重新交织，凝出新的形体与冰冷眼眸"
          },
          {
            "optionId": "D",
            "label": "只恢复声音而不成形"
          }
        ],
        "answerOptionId": "C",
        "evidenceSourceNodeId": "node_v12_m10_nameless_warden_camp",
        "evidenceSourceNodeKey": "10-02",
        "evidenceNote": "无名巡守遗营的旧笔记：巡守者留下“雾聚则形生，形生则道复”的观测句。",
        "wrongFeedback": "灰雾中的呼唤并不是尽头；遗营记录的“形生”才是第三象。",
        "successFeedback": "记录完成：道则重凝使诡异生灵重新归来——灰雾回流三象观测闭环。",
        "stageFlag": "flag_v12_c03_puz_p01_s3_done"
      }
    ],
    "rewardPolicy": {
      "mode": "merged_into_host_node",
      "settlementSourceId": "node_v12_m10_origin_sever_stele",
      "copper": 2000000,
      "items": []
    },
    "summary": "以灰雾边境的实地观测为证据，按顺序还原诡异生灵复生的三象。"
  },
  {
    "puzzleId": "puz_v12_m11_great_sacrifice_chronicle",
    "key": "P02",
    "name": "大祭纪年碑",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapShort": "11",
    "minAuthority": "P2",
    "activationStage": "IMPL-A",
    "hostNodeId": "node_v12_m11_great_sacrifice_chronicle_stele",
    "hostPolicy": "merged_single_settlement",
    "requiredNodes": [
      "node_v12_m11_broken_sacrifice_array"
    ],
    "requiredFlags": [],
    "completionFlag": "flag_v12_c03_puz_p02_cleared",
    "optionalPrepMitigation": {
      "flag": "flag_v12_c03_revival_prep_r2",
      "mode": "direct_optional_mitigation",
      "doesNotGateMainline": true,
      "multiplierOnAcquiredFiendPrep": null,
      "autoGrantsIndividualFiendFlags": null,
      "targetMonsterIds": [],
      "requiredIndividualFlags": [],
      "label": "大祭纪年推演（R2：复生血量×0.70）"
    },
    "decoupledPrepPolicy": "机关完成记录（completionFlag）与可选削弱效果（optionalPrepMitigation）分别表达，不额外引入主线硬锁",
    "stageCount": 4,
    "stages": [
      {
        "stageId": "puz_v12_m11_great_sacrifice_chronicle_s1",
        "stageIndex": 1,
        "title": "一、文明繁盛",
        "prompt": "纪年碑第一段应记录大祭周期的起点。哪一个是最初阶段？",
        "options": [
          {
            "optionId": "A",
            "label": "文明繁盛：诸天修行鼎盛，纪元灯火最亮之时"
          },
          {
            "optionId": "B",
            "label": "黑暗降临：祭力已吞没天穹"
          },
          {
            "optionId": "C",
            "label": "万灵凋零：生机尽绝"
          },
          {
            "optionId": "D",
            "label": "本源归流：一切化入高原"
          }
        ],
        "answerOptionId": "A",
        "evidenceSourceNodeId": "node_v12_m11_sacrifice_cycle_audit",
        "evidenceSourceNodeKey": "11-01",
        "evidenceNote": "万古祭战碑林多座残碑都从同一句开始：繁华之世，道法昌明。",
        "wrongFeedback": "大祭并非从毁灭开始。纪年碑往往先记一个纪元的鼎盛光景。",
        "successFeedback": "第一段归位：大祭是在文明繁盛之际降临的。",
        "stageFlag": "flag_v12_c03_puz_p02_s1_done"
      },
      {
        "stageId": "puz_v12_m11_great_sacrifice_chronicle_s2",
        "stageIndex": 2,
        "title": "二、黑暗降临",
        "prompt": "文明鼎盛之后，碑文记载的转折是什么？",
        "options": [
          {
            "optionId": "A",
            "label": "万灵直接归于本源"
          },
          {
            "optionId": "B",
            "label": "黑暗降临：不祥灰雾漫过天地，祭力开始渗入万域"
          },
          {
            "optionId": "C",
            "label": "先贤尽数凯旋"
          },
          {
            "optionId": "D",
            "label": "后辈登上祭道之巅"
          }
        ],
        "answerOptionId": "B",
        "evidenceSourceNodeId": "node_v12_m11_ruined_civilization_city",
        "evidenceSourceNodeKey": "11-02",
        "evidenceNote": "残破文明遗城的器物层中，鼎盛纹样之上突然叠满灰雾蚀痕。",
        "wrongFeedback": "遗址中没有“直接归流”的痕迹；先有黑暗覆压，才有后来的一切。",
        "successFeedback": "第二段归位：黑暗大祭的第二步是黑暗压境。",
        "stageFlag": "flag_v12_c03_puz_p02_s2_done"
      },
      {
        "stageId": "puz_v12_m11_great_sacrifice_chronicle_s3",
        "stageIndex": 3,
        "title": "三、万灵凋零",
        "prompt": "黑暗压境之后，纪年碑第三段对应哪一种景象？",
        "options": [
          {
            "optionId": "A",
            "label": "诸天强者共治大祭"
          },
          {
            "optionId": "B",
            "label": "高原从此不再开启"
          },
          {
            "optionId": "C",
            "label": "万灵凋零：众生与文明在长夜中走向寂灭"
          },
          {
            "optionId": "D",
            "label": "纪元重新迎来繁盛"
          }
        ],
        "answerOptionId": "C",
        "evidenceSourceNodeId": "node_v12_m11_broken_sacrifice_array",
        "evidenceSourceNodeKey": "11-03",
        "evidenceNote": "断裂祭祀古阵下压着成片枯竭的灵机与文明残骸，指向漫长凋零期。",
        "wrongFeedback": "如果万灵得存，后续便不会有“祭力归流”。再看古阵下的遗迹层。",
        "successFeedback": "第三段归位：长夜收割万象，纪元步入凋零。",
        "stageFlag": "flag_v12_c03_puz_p02_s3_done"
      },
      {
        "stageId": "puz_v12_m11_great_sacrifice_chronicle_s4",
        "stageIndex": 4,
        "title": "四、本源归流",
        "prompt": "纪年碑第四段、也是最末一段指向什么？",
        "options": [
          {
            "optionId": "A",
            "label": "祭力消散于风"
          },
          {
            "optionId": "B",
            "label": "新的纪元原地重生"
          },
          {
            "optionId": "C",
            "label": "灰雾自行退去再无踪跡"
          },
          {
            "optionId": "D",
            "label": "本源归流：一切祭力流向高原深处，等待下一次循环"
          }
        ],
        "answerOptionId": "D",
        "evidenceSourceNodeId": "node_v12_m11_broken_sacrifice_array",
        "evidenceSourceNodeKey": "11-03",
        "evidenceNote": "断裂祭祀古阵残存的流向刻痕，全都指向高原方向。",
        "wrongFeedback": "阵纹不是散乱的；它们象条条暗渠，汇总之后指向同一处更深处。",
        "successFeedback": "第四段归位：大祭从未结束，本源归流之后又是新的纪元——纪年碑重构完成。",
        "stageFlag": "flag_v12_c03_puz_p02_s4_done"
      }
    ],
    "rewardPolicy": {
      "mode": "merged_into_host_node",
      "settlementSourceId": "node_v12_m11_great_sacrifice_chronicle_stele",
      "copper": 2000000,
      "items": []
    },
    "summary": "据碑林、遗城与古阵证据，按序复原黑暗大祭在每一纪元的完整流程。"
  },
  {
    "puzzleId": "puz_v12_m12_epoch_reconstruction_array",
    "key": "P03",
    "name": "纪元重构古阵",
    "mapId": "xii_m12_era_samsara_sea",
    "mapShort": "12",
    "minAuthority": "P2",
    "activationStage": "IMPL-A",
    "hostNodeId": "node_v12_m12_epoch_reconstruction_array",
    "hostPolicy": "merged_single_settlement",
    "requiredNodes": [
      "node_v12_m12_myriad_emperor_echo"
    ],
    "requiredFlags": [],
    "completionFlag": "flag_v12_c03_puz_p03_cleared",
    "optionalPrepMitigation": {
      "flag": "flag_v12_c03_revival_prep_r3",
      "mode": "direct_optional_mitigation",
      "doesNotGateMainline": true,
      "multiplierOnAcquiredFiendPrep": null,
      "autoGrantsIndividualFiendFlags": null,
      "targetMonsterIds": [],
      "requiredIndividualFlags": [],
      "label": "纪元轮回重构（R3：复生血量×0.70 且复生次数-1）"
    },
    "decoupledPrepPolicy": "机关完成记录（completionFlag）与可选削弱效果（optionalPrepMitigation）分别表达，不额外引入主线硬锁",
    "stageCount": 4,
    "stages": [
      {
        "stageId": "puz_v12_m12_epoch_reconstruction_array_s1",
        "stageIndex": 1,
        "title": "一、获取残响",
        "prompt": "重构纪元的第一步，面对纷乱的水面光影应当先做什么？",
        "options": [
          {
            "optionId": "A",
            "label": "获取残响：记录帝关旧影、天帝残响与无名纪元回响的投射轨迹"
          },
          {
            "optionId": "B",
            "label": "直接改写历史，阻止悲剧发生"
          },
          {
            "optionId": "C",
            "label": "把残影当作敌人斩杀"
          },
          {
            "optionId": "D",
            "label": "将投影全部驱散清净"
          }
        ],
        "answerOptionId": "A",
        "evidenceSourceNodeId": "node_v12_m12_samsara_ferry",
        "evidenceSourceNodeKey": "12-01",
        "evidenceNote": "纪元轮回渡口的观测：涉水者不能改变投影，只能先记下它们出现的方位与次序。",
        "wrongFeedback": "投影只是历史的回响，贸然对抗只会令残响四散。先取残响。",
        "successFeedback": "第一步成立：先完整采集残响，才有了重构的基础。",
        "stageFlag": "flag_v12_c03_puz_p03_s1_done"
      },
      {
        "stageId": "puz_v12_m12_epoch_reconstruction_array_s2",
        "stageIndex": 2,
        "title": "二、确认历史",
        "prompt": "取得残响之后，应如何区分真实历史与混乱投影？",
        "options": [
          {
            "optionId": "A",
            "label": "凭个人想象补写空白处"
          },
          {
            "optionId": "B",
            "label": "确认历史：比对各纪元石碑与残响，筛去被祭力扭曲的假象"
          },
          {
            "optionId": "C",
            "label": "只采信最醒目的那一道巨影"
          },
          {
            "optionId": "D",
            "label": "把所有残响都当成同一纪元"
          }
        ],
        "answerOptionId": "B",
        "evidenceSourceNodeId": "node_v12_m12_yefan_henren_and_diguan",
        "evidenceSourceNodeKey": "12-02",
        "evidenceNote": "帝关旧影前的碑刻与投影互相印证，你确认了这位少年守护者真实存在过。",
        "wrongFeedback": "历史不是随意编造的故事，也不能只凭投影大小论断。",
        "successFeedback": "第二步成立：证据互证，历史轮廓得以确认。",
        "stageFlag": "flag_v12_c03_puz_p03_s2_done"
      },
      {
        "stageId": "puz_v12_m12_epoch_reconstruction_array_s3",
        "stageIndex": 3,
        "title": "三、拼接因果",
        "prompt": "历史片段确认后，重构古阵的第三阶段要求什么？",
        "options": [
          {
            "optionId": "A",
            "label": "将因果倒置以改写结局"
          },
          {
            "optionId": "B",
            "label": "随机抽取片段替换真实记录"
          },
          {
            "optionId": "C",
            "label": "拼接因果：把残响、纪年与先贤足迹按先后次序接成因果链"
          },
          {
            "optionId": "D",
            "label": "切断所有投影之间的联系"
          }
        ],
        "answerOptionId": "C",
        "evidenceSourceNodeId": "node_v12_m12_myriad_emperor_echo",
        "evidenceSourceNodeKey": "12-03",
        "evidenceNote": "天帝残响与帝关旧影之间存在呼应：先有黑暗压境，才有先贤举刃。",
        "wrongFeedback": "古阵出异象，正是因为因果顺序错位；不能倒置也不能随机替换。",
        "successFeedback": "第三步成立：因果相接，碎片不再冲突。",
        "stageFlag": "flag_v12_c03_puz_p03_s3_done"
      },
      {
        "stageId": "puz_v12_m12_epoch_reconstruction_array_s4",
        "stageIndex": 4,
        "title": "四、恢复记录",
        "prompt": "纪元重构的最后一步是什么？",
        "options": [
          {
            "optionId": "A",
            "label": "让先贤复生并代替你战斗"
          },
          {
            "optionId": "B",
            "label": "回到过去阻止大祭发生"
          },
          {
            "optionId": "C",
            "label": "将记录封入高原不再示人"
          },
          {
            "optionId": "D",
            "label": "恢复记录：在不改变历史大势的前提下，还原一份相对完整的纪元实录"
          }
        ],
        "answerOptionId": "D",
        "evidenceSourceNodeId": "node_v12_m12_samsara_ferry",
        "evidenceSourceNodeKey": "12-01",
        "evidenceNote": "渡口石碑末行写着：后来者只能继承意志，不能替前人走完他们的路。",
        "wrongFeedback": "我们无法改变已发生的过往；能做的，是让后来者读懂它。",
        "successFeedback": "第四步成立：纪元实录恢复完成，历史因果不被改写而永存。",
        "stageFlag": "flag_v12_c03_puz_p03_s4_done"
      }
    ],
    "rewardPolicy": {
      "mode": "merged_into_host_node",
      "settlementSourceId": "node_v12_m12_epoch_reconstruction_array",
      "copper": 2000000,
      "items": []
    },
    "summary": "按四条历史残响的顺序拼合因果，从混乱投影中恢复相对完整的纪元记录。"
  },
  {
    "puzzleId": "puz_v12_m13_origin_sever_deduction_array",
    "key": "P04",
    "name": "断源推演古阵",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapShort": "13",
    "minAuthority": "P2",
    "activationStage": "IMPL-B",
    "hostNodeId": "node_v12_m13_origin_sever_deduction_array",
    "hostPolicy": "merged_single_settlement",
    "requiredNodes": [
      "node_v12_m13_tahua_dao_shadow_terrace"
    ],
    "requiredFlags": [],
    "completionFlag": "flag_v12_c03_puz_p04_cleared",
    "optionalPrepMitigation": {
      "flag": "flag_v12_c03_revival_prep_r4",
      "mode": "direct_optional_mitigation",
      "doesNotGateMainline": true,
      "multiplierOnAcquiredFiendPrep": null,
      "autoGrantsIndividualFiendFlags": null,
      "targetMonsterIds": [],
      "requiredIndividualFlags": [],
      "label": "荒帝断源推演（R4：复生血量×0.50 且复生次数-1）"
    },
    "decoupledPrepPolicy": "机关完成记录（completionFlag）与可选削弱效果（optionalPrepMitigation）分别表达，不额外引入主线硬锁",
    "stageCount": 4,
    "stages": [
      {
        "stageId": "puz_v12_m13_origin_sever_deduction_array_s1",
        "stageIndex": 1,
        "title": "一、击溃肉身",
        "prompt": "断源推演的第一阶段对应哪一种认识？",
        "options": [
          {
            "optionId": "A",
            "label": "击溃肉身：以力破形，只能赢下一次战斗"
          },
          {
            "optionId": "B",
            "label": "阻断高原力量回流"
          },
          {
            "optionId": "C",
            "label": "理解真正断源的必要条件"
          },
          {
            "optionId": "D",
            "label": "压制诡异大道使之臣服"
          }
        ],
        "answerOptionId": "A",
        "evidenceSourceNodeId": "node_v12_m13_eternal_sword_marks",
        "evidenceSourceNodeKey": "13-02",
        "evidenceNote": "万古剑痕的最浅一道刻在入口，记录着最初级的胜利——仅仅斩碎敌躯。",
        "wrongFeedback": "形骸只是表象。剑痕最浅一道，只记着“斩形”。",
        "successFeedback": "第一阶段成立：击溃肉身只是第一步。",
        "stageFlag": "flag_v12_c03_puz_p04_s1_done"
      },
      {
        "stageId": "puz_v12_m13_origin_sever_deduction_array_s2",
        "stageIndex": 2,
        "title": "二、压制大道",
        "prompt": "击溃肉身之后，推演进入第二阶段，认识是什么？",
        "options": [
          {
            "optionId": "A",
            "label": "斩断灰雾循环"
          },
          {
            "optionId": "B",
            "label": "压制大道：以道则压住诡异力量，令其一时不能反噬"
          },
          {
            "optionId": "C",
            "label": "直接终结所有纪元"
          },
          {
            "optionId": "D",
            "label": "化用原初物质融于己身"
          }
        ],
        "answerOptionId": "B",
        "evidenceSourceNodeId": "node_v12_m13_ancestor_force_infection_zone",
        "evidenceSourceNodeKey": "13-03",
        "evidenceNote": "始祖残力侵染区的痕迹表明：仅毁其形，残余道力仍会聚成新的威胁。",
        "wrongFeedback": "躯壳碎裂后，道则余韵仍在；第二阶段的重点在“压制其道”。",
        "successFeedback": "第二阶段成立：压其道则，方可稳一时之局。",
        "stageFlag": "flag_v12_c03_puz_p04_s2_done"
      },
      {
        "stageId": "puz_v12_m13_origin_sever_deduction_array_s3",
        "stageIndex": 3,
        "title": "三、阻断回流",
        "prompt": "推演的第三阶段为何比单纯获胜更进一步？",
        "options": [
          {
            "optionId": "A",
            "label": "让所有残骸聚成更强的敌人"
          },
          {
            "optionId": "B",
            "label": "将战场彻底抹去"
          },
          {
            "optionId": "C",
            "label": "阻断回流：切断散逸力量向高原回流的路径"
          },
          {
            "optionId": "D",
            "label": "用同样的原初物质强化自身"
          }
        ],
        "answerOptionId": "C",
        "evidenceSourceNodeId": "node_v12_m13_tahua_dao_shadow_terrace",
        "evidenceSourceNodeKey": "13-04",
        "evidenceNote": "他化道影台推演所示：诡异的力量并非凭空重聚，而源源不断归于一处。",
        "wrongFeedback": "只压制不截流，力量终会回到高原重新分配。",
        "successFeedback": "第三阶段成立：截断回流，才能让胜利不再被悄然收回。",
        "stageFlag": "flag_v12_c03_puz_p04_s3_done"
      },
      {
        "stageId": "puz_v12_m13_origin_sever_deduction_array_s4",
        "stageIndex": 4,
        "title": "四、理解断源",
        "prompt": "断源推演的最终认识是什么？",
        "options": [
          {
            "optionId": "A",
            "label": "此时已可彻底破源、永绝后患"
          },
          {
            "optionId": "B",
            "label": "击杀更多普通诡异即可终结大祭"
          },
          {
            "optionId": "C",
            "label": "把根源转嫁给其他纪元"
          },
          {
            "optionId": "D",
            "label": "理解断源：认清唯有斩断复生根源才能终结轮回，而非在此刻贸然开启终局之力"
          }
        ],
        "answerOptionId": "D",
        "evidenceSourceNodeId": "node_v12_m13_huang_solitary_projection",
        "evidenceSourceNodeKey": "13-01",
        "evidenceNote": "独战断界碑上的独行者身影，直到最后也没有等到“根源”现身；答案只留给了后来者。",
        "wrongFeedback": "荒帝留下的只是道路的开端，而非终局的钥匙。",
        "successFeedback": "第四阶段成立：你理解了断源的方向；第四篇的故事在此收束。",
        "stageFlag": "flag_v12_c03_puz_p04_s4_done"
      }
    ],
    "rewardPolicy": {
      "mode": "merged_into_host_node",
      "settlementSourceId": "node_v12_m13_origin_sever_deduction_array",
      "copper": 2000000,
      "items": []
    },
    "summary": "依荒帝战痕与四处遗址推演“断源”的四重认识，只建立理论，不提前开放终局破源。"
  },
  {
    "puzzleId": "puz_v12_m14_primordial_isolation_array",
    "key": "P05",
    "name": "原初物质隔离阵",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapShort": "14",
    "minAuthority": "P3",
    "activationStage": "IMPL-B",
    "hostNodeId": "node_v12_m14_isolation_sampling",
    "hostPolicy": "prerequisite_gate_preserve_legacy_reward",
    "requiredNodes": [
      "node_v12_m14_ominous_infection_border"
    ],
    "requiredFlags": [],
    "completionFlag": "flag_v12_c03_puz_p05_cleared",
    "optionalPrepMitigation": null,
    "decoupledPrepPolicy": "机关完成记录（completionFlag）与可选削弱效果（optionalPrepMitigation）分别表达，不额外引入主线硬锁",
    "stageCount": 3,
    "stages": [
      {
        "stageId": "puz_v12_m14_primordial_isolation_array_s1",
        "stageIndex": 1,
        "title": "一、定位污染",
        "prompt": "隔离采样流程的第一步应当做什么？",
        "options": [
          {
            "optionId": "A",
            "label": "定位污染：确认高浓度原初物质在边界内的扩散范围"
          },
          {
            "optionId": "B",
            "label": "直接徒手接触样本"
          },
          {
            "optionId": "C",
            "label": "先把整个区域净化一空"
          },
          {
            "optionId": "D",
            "label": "立刻将样本吞服炼化"
          }
        ],
        "answerOptionId": "A",
        "evidenceSourceNodeId": "node_v12_m14_ominous_infection_border",
        "evidenceSourceNodeKey": "14-01",
        "evidenceNote": "不祥侵染边界的地垄上，灰雾沿裂隙由内向外渗透，污染源轮廓由此可见。",
        "wrongFeedback": "未辨明范围就动手，只会让侵蚀扩散得更快。",
        "successFeedback": "定位完成：污染边界与浓度梯次已记录。",
        "stageFlag": "flag_v12_c03_puz_p05_s1_done"
      },
      {
        "stageId": "puz_v12_m14_primordial_isolation_array_s2",
        "stageIndex": 2,
        "title": "二、封锁扩散",
        "prompt": "定位污染之后，下一步应当采取什么措施？",
        "options": [
          {
            "optionId": "A",
            "label": "继续扩大采样口以便多取样本"
          },
          {
            "optionId": "B",
            "label": "封锁扩散：以隔离阵封住外围，截断样本与外界的接触"
          },
          {
            "optionId": "C",
            "label": "放弃采样直接离开"
          },
          {
            "optionId": "D",
            "label": "用火焰将区域焚毁"
          }
        ],
        "answerOptionId": "B",
        "evidenceSourceNodeId": "node_v12_m14_ominous_infection_border",
        "evidenceSourceNodeKey": "14-01",
        "evidenceNote": "边界处残余的旧阵基表明，封禁阵纹必须在下风外圈先布置。",
        "wrongFeedback": "此刻多取样本或放任不管，都会造成二次污染。",
        "successFeedback": "封锁完成：隔离阵合拢，污染不再外溢。",
        "stageFlag": "flag_v12_c03_puz_p05_s2_done"
      },
      {
        "stageId": "puz_v12_m14_primordial_isolation_array_s3",
        "stageIndex": 3,
        "title": "三、稳定提取",
        "prompt": "隔离阵合拢后，最后一步如何取得可用的 L2 样本？",
        "options": [
          {
            "optionId": "A",
            "label": "直接击碎原初结晶"
          },
          {
            "optionId": "B",
            "label": "用普通矿袋随手装走"
          },
          {
            "optionId": "C",
            "label": "稳定提取：在阵眼稳压后隔离封匣，依流程取出样本并归档"
          },
          {
            "optionId": "D",
            "label": "等其自行扩散后再收集"
          }
        ],
        "answerOptionId": "C",
        "evidenceSourceNodeId": "node_v12_m14_ominous_infection_border",
        "evidenceSourceNodeKey": "14-01",
        "evidenceNote": "废弃净蚀营地的操作手册写着：压住呼吸、稳其脉息、然后落匣。",
        "wrongFeedback": "原初样本不能粗暴破坏；稳定封存才能保持其研究价值。",
        "successFeedback": "隔离提取完成：原初污染源处已可安全采样，稳定 L2 供给链开启。",
        "stageFlag": "flag_v12_c03_puz_p05_s3_done"
      }
    ],
    "rewardPolicy": {
      "mode": "standalone",
      "settlementSourceId": "puz_v12_m14_primordial_isolation_array",
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ]
    },
    "summary": "缓冲地带入口的隔离采样三阶段流程；完成后方可稳定处理原初样本并开放持续采样。"
  },
  {
    "puzzleId": "puz_v12_m15_yin_yang_reversal_array",
    "key": "P06",
    "name": "阴阳逆转古阵",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapShort": "15",
    "minAuthority": "P3",
    "activationStage": "IMPL-C",
    "hostNodeId": "node_v12_m15_yin_yang_reversal_array",
    "hostPolicy": "merged_single_settlement",
    "requiredNodes": [
      "node_v12_m15_yin_yang_rotation_altar"
    ],
    "requiredFlags": [],
    "completionFlag": "flag_v12_c03_puz_p06_cleared",
    "optionalPrepMitigation": {
      "flag": "flag_v12_c03_prep_fiend_04_kunpeng",
      "mode": "direct_optional_mitigation",
      "doesNotGateMainline": true,
      "multiplierOnAcquiredFiendPrep": null,
      "autoGrantsIndividualFiendFlags": null,
      "targetMonsterIds": [],
      "requiredIndividualFlags": [],
      "label": "阴阳轮转推演（阴阳形态增量×0.75）"
    },
    "decoupledPrepPolicy": "机关完成记录（completionFlag）与可选削弱效果（optionalPrepMitigation）分别表达，不额外引入主线硬锁",
    "stageCount": 3,
    "stages": [
      {
        "stageId": "puz_v12_m15_yin_yang_reversal_array_s1",
        "stageIndex": 1,
        "title": "一、识别太阴",
        "prompt": "古阵第一阶段要求先辨明哪一种形态？",
        "options": [
          {
            "optionId": "A",
            "label": "太阴：守势为主，减伤增强、蛰伏待机"
          },
          {
            "optionId": "B",
            "label": "太阳：攻势为主，破甲猛增"
          },
          {
            "optionId": "C",
            "label": "混沌：无攻无守"
          },
          {
            "optionId": "D",
            "label": "涅槃：灰雾重生"
          }
        ],
        "answerOptionId": "A",
        "evidenceSourceNodeId": "node_v12_m15_yin_yang_rotation_altar",
        "evidenceSourceNodeKey": "15-03",
        "evidenceNote": "阴阳轮转道坛半数坛面凝霜，正是太阴守势的外显。",
        "wrongFeedback": "先出现的并非灼热那一半。看道坛凝霜的一侧。",
        "successFeedback": "太阴已辨明：其为减伤守势。",
        "stageFlag": "flag_v12_c03_puz_p06_s1_done"
      },
      {
        "stageId": "puz_v12_m15_yin_yang_reversal_array_s2",
        "stageIndex": 2,
        "title": "二、识别太阳",
        "prompt": "太阴之后，古阵要求认清太阳形态的特征。何者为太阳？",
        "options": [
          {
            "optionId": "A",
            "label": "太阳：防御至上，回血加速"
          },
          {
            "optionId": "B",
            "label": "太阳：攻势凌厉，攻击与攻速同步上扬"
          },
          {
            "optionId": "C",
            "label": "太阳：仅改变外貌无异能"
          },
          {
            "optionId": "D",
            "label": "太阳：与太阴完全相同的效果"
          }
        ],
        "answerOptionId": "B",
        "evidenceSourceNodeId": "node_v12_m15_yin_yang_rotation_altar",
        "evidenceSourceNodeKey": "15-03",
        "evidenceNote": "道坛另一半坛面灼热焦灼，栖着鲲鹏极速暴烈的余韵。",
        "wrongFeedback": "两态互斥、各司攻守。太阳应主攻。",
        "successFeedback": "太阳已辨明：其为攻速增益的攻势形态。",
        "stageFlag": "flag_v12_c03_puz_p06_s2_done"
      },
      {
        "stageId": "puz_v12_m15_yin_yang_reversal_array_s3",
        "stageIndex": 3,
        "title": "三、阴阳归衡",
        "prompt": "古阵最后一步的结论是什么？",
        "options": [
          {
            "optionId": "A",
            "label": "只攻太阳形态即可永绝后患"
          },
          {
            "optionId": "B",
            "label": "太阴与太阳的增益可以同时叠加"
          },
          {
            "optionId": "C",
            "label": "阴阳归衡：两态轮转互斥，削弱关键在压住其形态增益而非硬拼"
          },
          {
            "optionId": "D",
            "label": "破坏道坛便能令鲲鹏自灭"
          }
        ],
        "answerOptionId": "C",
        "evidenceSourceNodeId": "node_v12_m15_yin_yang_rotation_altar",
        "evidenceSourceNodeKey": "15-03",
        "evidenceNote": "阴阳轮转道坛的阵纹与古阵互证：两态互斥、各司攻守，过犹不及。",
        "wrongFeedback": "两种形态相互切换、彼此清除，不能共存；但硬拼不是答案。",
        "successFeedback": "阴阳归衡完成：你已经掌握削弱鲲鹏形态增益的法门。",
        "stageFlag": "flag_v12_c03_puz_p06_s3_done"
      }
    ],
    "rewardPolicy": {
      "mode": "merged_into_host_node",
      "settlementSourceId": "node_v12_m15_yin_yang_reversal_array",
      "copper": 2000000,
      "items": []
    },
    "summary": "借阴阳古阵推演鲲鹏的太阴、太阳两态轮转，找到削弱其形态增益的关键。"
  },
  {
    "puzzleId": "puz_v12_m15_dragon_phoenix_resonance",
    "key": "P07",
    "name": "龙凤道则共鸣",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapShort": "15",
    "minAuthority": "P3",
    "activationStage": "IMPL-C",
    "hostNodeId": "node_v12_m15_nirvana_ancient_nest",
    "hostPolicy": "merged_single_settlement",
    "requiredNodes": [
      "node_v12_m15_black_flame_nirvana_altar",
      "node_v12_m15_true_dragon_undying_scale"
    ],
    "requiredFlags": [],
    "completionFlag": "flag_v12_c03_puz_p07_cleared",
    "optionalPrepMitigation": {
      "flag": "flag_v12_c03_prep_fiend_06_phoenix",
      "mode": "direct_optional_mitigation",
      "doesNotGateMainline": true,
      "multiplierOnAcquiredFiendPrep": null,
      "autoGrantsIndividualFiendFlags": null,
      "targetMonsterIds": [],
      "requiredIndividualFlags": [],
      "label": "黑炎涅槃推演（涅槃恢复量×0.75）"
    },
    "decoupledPrepPolicy": "机关完成记录（completionFlag）与可选削弱效果（optionalPrepMitigation）分别表达，不额外引入主线硬锁",
    "stageCount": 3,
    "stages": [
      {
        "stageId": "puz_v12_m15_dragon_phoenix_resonance_s1",
        "stageIndex": 1,
        "title": "一、识别龙威",
        "prompt": "共鸣古阵的第一阶段从真龙的道则开始。真龙的核心威胁是什么？",
        "options": [
          {
            "optionId": "A",
            "label": "龙威压制：周期性压制对手输出，并伴有护体龙鳞"
          },
          {
            "optionId": "B",
            "label": "雷劫蓄积"
          },
          {
            "optionId": "C",
            "label": "只为炫技的普通咆哮"
          },
          {
            "optionId": "D",
            "label": "完全无害的祥瑞之气"
          }
        ],
        "answerOptionId": "A",
        "evidenceSourceNodeId": "node_v12_m15_decaying_dragon_might_altar",
        "evidenceSourceNodeKey": "15-04",
        "evidenceNote": "腐朽龙威道坛散落的残鳞仍压得空气沉重，龙威的压制律清晰可辨。",
        "wrongFeedback": "这是龙之威压，而不是雷或火。残鳞上的纹路已说明一切。",
        "successFeedback": "龙威已识别：其威胁在压制与护鳞。",
        "stageFlag": "flag_v12_c03_puz_p07_s1_done"
      },
      {
        "stageId": "puz_v12_m15_dragon_phoenix_resonance_s2",
        "stageIndex": 2,
        "title": "二、识别涅槃",
        "prompt": "真龙之后，第二阶段的核心是天凤的哪一种道则？",
        "options": [
          {
            "optionId": "A",
            "label": "万里冰封"
          },
          {
            "optionId": "B",
            "label": "涅槃：濒死之际以黑炎重凝，恢复部分生命并转入更强形态"
          },
          {
            "optionId": "C",
            "label": "只攻不守的蛮力"
          },
          {
            "optionId": "D",
            "label": "永久沉眠不起"
          }
        ],
        "answerOptionId": "B",
        "evidenceSourceNodeId": "node_v12_m15_black_flame_nirvana_altar",
        "evidenceSourceNodeKey": "15-05",
        "evidenceNote": "黑炎涅槃道坛余烬仍温，灰中隐有重燃的执念。",
        "wrongFeedback": "凤凰的特性在于逢死而重燃，不在蛮力。",
        "successFeedback": "涅槃已识别：其关键在于一次性重燃。",
        "stageFlag": "flag_v12_c03_puz_p07_s2_done"
      },
      {
        "stageId": "puz_v12_m15_dragon_phoenix_resonance_s3",
        "stageIndex": 3,
        "title": "三、分离侵染",
        "prompt": "龙凤共鸣的最后一步，要如何应对这两股被扭曲的道则？",
        "options": [
          {
            "optionId": "A",
            "label": "同时抹去龙与凤的道则存在"
          },
          {
            "optionId": "B",
            "label": "把二者之力全部吸入体内"
          },
          {
            "optionId": "C",
            "label": "分离侵染：辨明被原初物质改写之处，削弱龙威与涅槃的强化幅度而非摧毁本源"
          },
          {
            "optionId": "D",
            "label": "只追打其中一方"
          }
        ],
        "answerOptionId": "C",
        "evidenceSourceNodeId": "node_v12_m15_true_dragon_undying_scale",
        "evidenceSourceNodeKey": "15-08",
        "evidenceNote": "真龙不灭鳞与涅槃古巢的纹路相互呼应：被侵染的只是它们原有的极致之道。",
        "wrongFeedback": "处境尚未明朗，不能妄言毁其本源；更不可贪图其力。",
        "successFeedback": "共鸣完成：龙凤道则被理清，你已掌握削弱其机制的手段。",
        "stageFlag": "flag_v12_c03_puz_p07_s3_done"
      }
    ],
    "rewardPolicy": {
      "mode": "merged_into_host_node",
      "settlementSourceId": "node_v12_m15_nirvana_ancient_nest",
      "copper": 2000000,
      "items": []
    },
    "summary": "以龙鳞与古巢两处遗痕推演真龙龙威与天凤涅槃，分离侵染、削弱其机制。"
  },
  {
    "puzzleId": "puz_v12_m16_time_silence_deduction",
    "key": "P08",
    "name": "光阴寂灭推演",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapShort": "16",
    "minAuthority": "P3",
    "activationStage": "IMPL-C",
    "hostNodeId": "node_v12_m16_time_severing_dao_altar",
    "hostPolicy": "merged_single_settlement",
    "requiredNodes": [
      "node_v12_m16_reverse_auspice_thunder_altar"
    ],
    "requiredFlags": [],
    "completionFlag": "flag_v12_c03_puz_p08_cleared",
    "optionalPrepMitigation": {
      "flag": "flag_v12_c03_prep_m16_four_fiends",
      "mode": "enhance_existing_prep_only",
      "doesNotGateMainline": true,
      "multiplierOnAcquiredFiendPrep": 0.8,
      "autoGrantsIndividualFiendFlags": false,
      "targetMonsterIds": [
        "v12_boss_fiend_qilin",
        "v12_boss_fiend_thunder_emperor",
        "v12_boss_fiend_gu",
        "v12_boss_fiend_nine_leaf_grass"
      ],
      "requiredIndividualFlags": [
        "flag_v12_c03_prep_fiend_07_qilin",
        "flag_v12_c03_prep_fiend_08_thunder_emperor",
        "flag_v12_c03_prep_fiend_09_gu",
        "flag_v12_c03_prep_fiend_10_nine_leaf_grass"
      ],
      "label": "仅对已取得的XII-16四凶专属准备参数再×0.80；不自动授予四凶专属准备旗标；机关完成记录与可选削弱效果分别表达，不额外引入主线硬锁。"
    },
    "decoupledPrepPolicy": "机关完成记录（completionFlag）与可选削弱效果（optionalPrepMitigation）分别表达，不额外引入主线硬锁",
    "stageCount": 4,
    "stages": [
      {
        "stageId": "puz_v12_m16_time_silence_deduction_s1",
        "stageIndex": 1,
        "title": "一、辨识逆瑞",
        "prompt": "断界山试炼的第一段推演，要以哪一道特征为起点？",
        "options": [
          {
            "optionId": "A",
            "label": "逆瑞：周期回血并在低血时转为十息周期、六息持续的输出压制"
          },
          {
            "optionId": "B",
            "label": "祥瑞正常降临"
          },
          {
            "optionId": "C",
            "label": "寒冰封园"
          },
          {
            "optionId": "D",
            "label": "没有任何征兆"
          }
        ],
        "answerOptionId": "A",
        "evidenceSourceNodeId": "node_v12_m16_reverse_auspice_thunder_altar",
        "evidenceSourceNodeKey": "16-02",
        "evidenceNote": "逆瑞寂雷双坛的半边坛面，祥瑞纹样颠倒成凶兆，由周期生机转为压制律动，正是麒麟的残韵。",
        "wrongFeedback": "“逆瑞”并不只是字面凶兆——先看清祥瑞是如何从回血翻面为输出压制的。",
        "successFeedback": "逆瑞已辨识：周期回血与低血转输出压制是四凶第一道试题。",
        "stageFlag": "flag_v12_c03_puz_p08_s1_done"
      },
      {
        "stageId": "puz_v12_m16_time_silence_deduction_s2",
        "stageIndex": 2,
        "title": "二、观测雷劫",
        "prompt": "辨识逆瑞之后，雷帝的寂灭黑雷应如何观察？",
        "options": [
          {
            "optionId": "A",
            "label": "雷电毫无规律随时落下"
          },
          {
            "optionId": "B",
            "label": "雷劫：半血以下开启四息蓄积、四息爆发循环，集中破防强攻"
          },
          {
            "optionId": "C",
            "label": "雷云只作照明之用"
          },
          {
            "optionId": "D",
            "label": "每击都是瞬发无蓄力"
          }
        ],
        "answerOptionId": "B",
        "evidenceSourceNodeId": "node_v12_m16_reverse_auspice_thunder_altar",
        "evidenceSourceNodeKey": "16-02",
        "evidenceNote": "寂雷道坛残阵的雷痕在后半程呈现四息一聚、四息倾泻之势，周期分明。",
        "wrongFeedback": "雷并没有乱来；阵痕里能看到半血后聚与发的节律。",
        "successFeedback": "雷劫已观测：55%锁血后即刻爆发，继而四息蓄积、四息爆发，是雷帝之力。",
        "stageFlag": "flag_v12_c03_puz_p08_s2_done"
      },
      {
        "stageId": "puz_v12_m16_time_silence_deduction_s3",
        "stageIndex": 3,
        "title": "三、固定光阴",
        "prompt": "面对蛄的错乱光阴，第三段推演应当采取什么思路？",
        "options": [
          {
            "optionId": "A",
            "label": "任由时光任意倒流"
          },
          {
            "optionId": "B",
            "label": "让整个人生重新来过"
          },
          {
            "optionId": "C",
            "label": "固定光阴：锁住一段时序，断其反复回溯伤势的余地"
          },
          {
            "optionId": "D",
            "label": "以蛮力砸碎全部碑刻"
          }
        ],
        "answerOptionId": "C",
        "evidenceSourceNodeId": "node_v12_m16_time_severing_dao_altar",
        "evidenceSourceNodeKey": "16-03",
        "evidenceNote": "光阴斩道双坛的光阴刻痕忽新忽旧，但阵基仍有一条不动的基准线。",
        "wrongFeedback": "回溯只能动其小段，不可牵动全盘；先要找到那个被固定的点。",
        "successFeedback": "光阴已固定：你识破了有限回溯的边界。",
        "stageFlag": "flag_v12_c03_puz_p08_s3_done"
      },
      {
        "stageId": "puz_v12_m16_time_silence_deduction_s4",
        "stageIndex": 4,
        "title": "四、破解剑意",
        "prompt": "四步推演的最后一步，针对九叶剑草应从哪里入手？",
        "options": [
          {
            "optionId": "A",
            "label": "硬接每一剑而不作判断"
          },
          {
            "optionId": "B",
            "label": "把剑意全部纳入己身"
          },
          {
            "optionId": "C",
            "label": "断言它毫无威胁"
          },
          {
            "optionId": "D",
            "label": "破解剑意：看清九重剑意与斩道压制的累积路数，限制其伤害倍率"
          }
        ],
        "answerOptionId": "D",
        "evidenceSourceNodeId": "node_v12_m16_reverse_auspice_thunder_altar",
        "evidenceSourceNodeKey": "16-02",
        "evidenceNote": "双坛的剑痕与雷纹交错可辨：九叶剑草的威胁在于剑意蓄满后的斩道一击。",
        "wrongFeedback": "剑意有积累过程，也就有可破解的节律。",
        "successFeedback": "剑意已破解：四凶机制要点尽在胸中，山门已为你敞开。",
        "stageFlag": "flag_v12_c03_puz_p08_s4_done"
      }
    ],
    "rewardPolicy": {
      "mode": "merged_into_host_node",
      "settlementSourceId": "node_v12_m16_time_severing_dao_altar",
      "copper": 2000000,
      "items": []
    },
    "summary": "在断界山前四坛以四步推演辨识麒麟、雷帝、蛄、九叶剑草的道则应力点。"
  },
  {
    "puzzleId": "puz_v12_m16_jidao_severing_array",
    "key": "P09",
    "name": "祭道断界古阵",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapShort": "16",
    "minAuthority": "P3",
    "activationStage": "IMPL-C",
    "hostNodeId": "node_v12_m16_jidao_severing_peak",
    "hostPolicy": "merged_single_settlement",
    "requiredNodes": [
      "node_v12_m16_crimson_spear_immortal_platform"
    ],
    "requiredFlags": [],
    "completionFlag": "flag_v12_c03_puz_p09_cleared",
    "optionalPrepMitigation": {
      "flag": "flag_v12_c03_prep_anlan",
      "mode": "direct_optional_mitigation",
      "doesNotGateMainline": true,
      "multiplierOnAcquiredFiendPrep": null,
      "autoGrantsIndividualFiendFlags": null,
      "targetMonsterIds": [],
      "requiredIndividualFlags": [],
      "label": "机关完成记录（flag_v12_c03_puz_p09_cleared）与可选削弱效果（flag_v12_c03_prep_anlan）分别表达，不额外引入主线硬锁。"
    },
    "decoupledPrepPolicy": "机关完成记录（completionFlag）与可选削弱效果（optionalPrepMitigation）分别表达，不额外引入主线硬锁",
    "stageCount": 4,
    "stages": [
      {
        "stageId": "puz_v12_m16_jidao_severing_array_s1",
        "stageIndex": 1,
        "title": "一、观测不朽盾",
        "prompt": "古阵第一段，要从安澜仙帝的哪一种力量入手？",
        "options": [
          {
            "optionId": "A",
            "label": "不朽盾：以守为主，护御自身并削弱来势"
          },
          {
            "optionId": "B",
            "label": "赤锋矛：纯粹的杀伐进攻"
          },
          {
            "optionId": "C",
            "label": "黑洞吞噬"
          },
          {
            "optionId": "D",
            "label": "完全不具备防御"
          }
        ],
        "answerOptionId": "A",
        "evidenceSourceNodeId": "node_v12_m16_crimson_spear_immortal_platform",
        "evidenceSourceNodeKey": "16-04",
        "evidenceNote": "赤锋不朽战台上，安澜首阶段以不朽盾守势应敌，护体道韵凝而不散。",
        "wrongFeedback": "先守后攻——第一阶段的安澜并不是以矛势起手。",
        "successFeedback": "不朽盾已观测：守势是其第一道防线。",
        "stageFlag": "flag_v12_c03_puz_p09_s1_done"
      },
      {
        "stageId": "puz_v12_m16_jidao_severing_array_s2",
        "stageIndex": 2,
        "title": "二、辨识赤锋矛",
        "prompt": "第二阶段切换之后，赤锋矛的可怕之处在于什么？",
        "options": [
          {
            "optionId": "A",
            "label": "只是摆设的仪仗兵刃"
          },
          {
            "optionId": "B",
            "label": "赤锋矛：破御强化、攻击大增，是攻守转换的杀伐形态"
          },
          {
            "optionId": "C",
            "label": "只守不攻"
          },
          {
            "optionId": "D",
            "label": "免疫一切攻击"
          }
        ],
        "answerOptionId": "B",
        "evidenceSourceNodeId": "node_v12_m16_crimson_spear_immortal_platform",
        "evidenceSourceNodeKey": "16-04",
        "evidenceNote": "战台石壁的刻痕记录着第二阶段的狂暴：矛势一旦展开，防御几近被剥离。",
        "wrongFeedback": "不朽盾与赤锋矛相生相克；矛的出现意味着攻势全面展开。",
        "successFeedback": "赤锋矛已辨识：攻守转换之间，绝不可掉以轻心。",
        "stageFlag": "flag_v12_c03_puz_p09_s2_done"
      },
      {
        "stageId": "puz_v12_m16_jidao_severing_array_s3",
        "stageIndex": 3,
        "title": "三、解析祭道力量",
        "prompt": "安澜蜕变之后，第三段推演应当解析什么？",
        "options": [
          {
            "optionId": "A",
            "label": "祭道之力无上限、不可战胜"
          },
          {
            "optionId": "B",
            "label": "祭道只是换了个名号"
          },
          {
            "optionId": "C",
            "label": "祭道力量：以原初物质重塑自身，盾可再生、印记可累加，皆有限度"
          },
          {
            "optionId": "D",
            "label": "祭道之后不再有护盾"
          }
        ],
        "answerOptionId": "C",
        "evidenceSourceNodeId": "node_v12_m16_crimson_spear_immortal_platform",
        "evidenceSourceNodeKey": "16-04",
        "evidenceNote": "断界山巅的灰雾与战台残痕相合：蜕变后的安澜仍未脱“力有尽时”的规律。",
        "wrongFeedback": "原初物质令他跨过极限，却没有让他变成无敌；一切机制都有上限。",
        "successFeedback": "祭道力量已解析：再生与印记都有尽头。",
        "stageFlag": "flag_v12_c03_puz_p09_s3_done"
      },
      {
        "stageId": "puz_v12_m16_jidao_severing_array_s4",
        "stageIndex": 4,
        "title": "四、推演断界",
        "prompt": "最后一段推演，你要得出怎样的结论？",
        "options": [
          {
            "optionId": "A",
            "label": "效仿安澜投入原初灰雾"
          },
          {
            "optionId": "B",
            "label": "此刻立刻逃回界台"
          },
          {
            "optionId": "C",
            "label": "宣称已掌握终局破源之力"
          },
          {
            "optionId": "D",
            "label": "推演断界：以一路积累的道则与准备直面祭道·安澜，走出不同于堕化的道路"
          }
        ],
        "answerOptionId": "D",
        "evidenceSourceNodeId": "node_v12_m16_crimson_spear_immortal_platform",
        "evidenceSourceNodeKey": "16-04",
        "evidenceNote": "断界山巅之前的那句话回荡：两条道路，终将在此分出胜负。",
        "wrongFeedback": "这条路你一路走来早已选定——不是堕化，也不是逃离。",
        "successFeedback": "推演断界完成：祭道断界古阵已解，你为最后的选择做好了准备。",
        "stageFlag": "flag_v12_c03_puz_p09_s4_done"
      }
    ],
    "rewardPolicy": {
      "mode": "merged_into_host_node",
      "settlementSourceId": "node_v12_m16_jidao_severing_peak",
      "copper": 2000000,
      "items": []
    },
    "summary": "在安澜双战之后，以四段推演复核不朽盾、赤锋矛与祭道力量，为断界之巅的抉择作最后准备。"
  }
];

export const VOLUME12_C03_HIDDEN_EVENTS: readonly Volume12C03HiddenEventConfig[] = [
  {
    "eventId": "ev_v12_c03_hidden_10_08",
    "index": 1,
    "nodeId": "node_v12_m10_lingering_obsession",
    "mapId": "xii_m10_grey_fog_border",
    "name": "未曾消散的执念",
    "category": "历史见证",
    "activationStage": "IMPL-A",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m10_broken_warden_token",
      "node_v12_m10_abandoned_shelter"
    ],
    "requiredFlags": [],
    "responseText": "避难所后的暗格里封着一枚旧识海残片：诡异生灵倒下之前，也曾是某个纪元里守着家园的修行者。",
    "categoryEffectFlag": "flag_v12_c03_hidden_witness_record",
    "completionFlag": "flag_v12_c03_10_08_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_08_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_10_09",
    "index": 2,
    "nodeId": "node_v12_m10_nameless_last_sword",
    "mapId": "xii_m10_grey_fog_border",
    "name": "无名修士的最后一剑",
    "category": "先贤遗痕",
    "activationStage": "IMPL-A",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m10_broken_warden_token",
      "node_v12_m10_call_in_deep_fog"
    ],
    "requiredFlags": [],
    "responseText": "灰岩上嵌着一道早已被风沙磨钝的剑痕，剑意不烈，却始终没有被灰雾同化。",
    "categoryEffectFlag": "flag_v12_c03_hidden_sage_trace",
    "completionFlag": "flag_v12_c03_10_09_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_09_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_11_10",
    "index": 3,
    "nodeId": "node_v12_m11_unrecorded_epoch",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "未被记录的纪元",
    "category": "历史见证",
    "activationStage": "IMPL-A",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m11_buried_civilization_tome",
      "node_v12_m11_broken_halberd_ancient_armor"
    ],
    "requiredFlags": [],
    "responseText": "典籍缺页处夹着一片更古老的刻片，它属于一个连碑林都没有留下名字的纪元。",
    "categoryEffectFlag": "flag_v12_c03_hidden_witness_record",
    "completionFlag": "flag_v12_c03_11_10_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_10_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_11_11",
    "index": 4,
    "nodeId": "node_v12_m11_no_return_banner",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "无人归来的战旗",
    "category": "历史见证",
    "activationStage": "IMPL-A",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m11_last_sacrifice_city",
      "node_v12_m11_broken_halberd_ancient_armor"
    ],
    "requiredFlags": [],
    "responseText": "战旗插在城基最高处，旗面早已褪色，旗杆却没有倒下——出发的人没有一个回来。",
    "categoryEffectFlag": "flag_v12_c03_hidden_witness_record",
    "completionFlag": "flag_v12_c03_11_11_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_11_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_12_10",
    "index": 5,
    "nodeId": "node_v12_m12_undying_lantern",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "不曾熄灭的灯火",
    "category": "历史见证",
    "activationStage": "IMPL-A",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m12_nameless_epoch_dawn",
      "node_v12_m12_ancient_boat_in_samsara"
    ],
    "requiredFlags": [],
    "responseText": "古舟舱底亮着一盏小小的灯，火焰细弱却从未熄灭，像某个文明留给后世的一句回应。",
    "categoryEffectFlag": "flag_v12_c03_hidden_witness_record",
    "completionFlag": "flag_v12_c03_12_10_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_10_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_12_11",
    "index": 6,
    "nodeId": "node_v12_m12_stele_beyond_time",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "时间之外的碑文",
    "category": "历史见证",
    "activationStage": "IMPL-A",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m12_myriad_emperor_echo",
      "node_v12_m12_sage_scripture_legacy"
    ],
    "requiredFlags": [],
    "responseText": "投影深处的石碑不在任何纪元的时间线上，碑文记录的却是大祭反复降临的完整年月。",
    "categoryEffectFlag": "flag_v12_c03_hidden_witness_record",
    "completionFlag": "flag_v12_c03_12_11_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_11_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_12_12",
    "index": 7,
    "nodeId": "node_v12_m12_echo_at_samsara_end",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "轮回尽头的回声",
    "category": "先贤遗痕",
    "activationStage": "IMPL-A",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m12_epoch_reconstruction_array",
      "node_v12_m12_sage_scripture_legacy"
    ],
    "requiredFlags": [],
    "responseText": "河水尽头传来一声悠长回响，像是高原深处有什么存在，隔着无数纪元回头望了一眼。",
    "categoryEffectFlag": "flag_v12_c03_hidden_sage_trace",
    "completionFlag": "flag_v12_c03_12_12_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_12_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_13_11",
    "index": 8,
    "nodeId": "node_v12_m13_tahua_eternity_afterimage",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "他化万古残影",
    "category": "先贤遗痕",
    "activationStage": "IMPL-B",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m13_tahua_dao_shadow_terrace",
      "node_v12_m13_infinite_sword_intent_depths"
    ],
    "requiredFlags": [],
    "responseText": "剑意最深处凝出一道淡淡残影，它没有神志，只重复着同一个化剑而去的动作。",
    "categoryEffectFlag": "flag_v12_c03_hidden_sage_trace",
    "completionFlag": "flag_v12_c03_13_11_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_11_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_13_12",
    "index": 9,
    "nodeId": "node_v12_m13_ancestor_retreat_mark",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "始祖退却之痕",
    "category": "历史见证",
    "activationStage": "IMPL-B",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m13_ancestor_force_infection_zone",
      "node_v12_m13_eternity_watching_stele"
    ],
    "requiredFlags": [],
    "responseText": "岩层上有一道巨大的退却凹痕，边缘仍残留着被荒帝战意逼退的气息。",
    "categoryEffectFlag": "flag_v12_c03_hidden_witness_record",
    "completionFlag": "flag_v12_c03_13_12_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_12_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_13_13",
    "index": 10,
    "nodeId": "node_v12_m13_silent_solitary_walker",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "无声的独行者",
    "category": "先贤遗痕",
    "activationStage": "IMPL-B",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m13_huang_emperor_final_echo",
      "node_v12_m13_unfinished_origin_deduction"
    ],
    "requiredFlags": [],
    "responseText": "遗音之后是一段漫长寂静；在遗迹最深处，你为那位独战万古的先贤立下一块无名小碑。",
    "categoryEffectFlag": "flag_v12_c03_hidden_sage_trace",
    "completionFlag": "flag_v12_c03_13_13_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 3
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_13_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_14_08",
    "index": 11,
    "nodeId": "node_v12_m14_untainted_crystal_core",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "未被污染的晶核",
    "category": "原初物质秘闻",
    "activationStage": "IMPL-B",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m14_runaway_primordial_sample",
      "node_v12_m14_dao_pattern_in_depths"
    ],
    "requiredFlags": [],
    "responseText": "层层污染包裹的中心，竟悬着一枚澄澈晶核——原初物质并非只带来侵蚀，也并非全然混沌。",
    "categoryEffectFlag": "flag_v12_c03_hidden_primordial_lore",
    "completionFlag": "flag_v12_c03_14_08_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_08_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_14_09",
    "index": 12,
    "nodeId": "node_v12_m14_primordial_anomaly_record",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "原初物质异常记录",
    "category": "原初物质秘闻",
    "activationStage": "IMPL-B",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m14_deserted_purify_camp",
      "node_v12_m14_dao_pattern_in_depths"
    ],
    "requiredFlags": [],
    "responseText": "残破记录写着镇封之力对原初物质的异常反应，对照打神石残韵，你推演出削弱其镇压的手段。",
    "categoryEffectFlag": "flag_v12_c03_hidden_primordial_lore",
    "completionFlag": "flag_v12_c03_14_09_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_09_done",
        "flag_v12_c03_prep_fiend_02_god_stone"
      ]
    },
    "mechanismPrep": {
      "code": "fiend_02_god_stone",
      "flag": "flag_v12_c03_prep_fiend_02_god_stone",
      "label": "万法镇封推演（防御压制及护盾量×0.75）"
    }
  },
  {
    "eventId": "ev_v12_c03_hidden_15_10",
    "index": 13,
    "nodeId": "node_v12_m15_untainted_bloodline_mark",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "未被侵染的血脉印记",
    "category": "战斗机制秘闻",
    "activationStage": "IMPL-C",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m15_ultimate_strength_stele",
      "node_v12_m15_nirvana_ancient_nest"
    ],
    "requiredFlags": [],
    "responseText": "石壁深处封着一缕未被侵染的原始血脉印记，它与十凶残韵相冲，透出另一种可能的极致大道。",
    "categoryEffectFlag": "flag_v12_c03_hidden_combat_secret",
    "completionFlag": "flag_v12_c03_15_10_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_10_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_15_11",
    "index": 14,
    "nodeId": "node_v12_m15_true_purpose_of_altars",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "堕化道坛的真正用途",
    "category": "原初物质秘闻",
    "activationStage": "IMPL-C",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m15_yin_yang_reversal_array",
      "node_v12_m15_true_dragon_undying_scale"
    ],
    "requiredFlags": [],
    "responseText": "四座道坛的布局并非随意，它们将十凶散溢的大道之力汇聚、滤洗，再送往高原更深处。",
    "categoryEffectFlag": "flag_v12_c03_hidden_primordial_lore",
    "completionFlag": "flag_v12_c03_15_11_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_pure_lotus_dew",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_11_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_16_10",
    "index": 15,
    "nodeId": "node_v12_m16_crack_in_undying_shield",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "不朽盾的裂痕",
    "category": "战斗机制秘闻",
    "activationStage": "IMPL-C",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m16_crimson_spear_immortal_platform",
      "node_v12_m16_source_of_auspice_reversal"
    ],
    "requiredFlags": [],
    "responseText": "战台背面的石壁留着一道盾形裂纹，那是仙帝安澜昔日败北与蜕变之间的缝隙，被后人悄悄拓下。",
    "categoryEffectFlag": "flag_v12_c03_hidden_combat_secret",
    "completionFlag": "flag_v12_c03_16_10_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_10_done"
      ]
    },
    "mechanismPrep": null
  },
  {
    "eventId": "ev_v12_c03_hidden_16_11",
    "index": 16,
    "nodeId": "node_v12_m16_price_of_jidao_path",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "祭道之路的代价",
    "category": "战斗机制秘闻",
    "activationStage": "IMPL-C",
    "deterministic": true,
    "randomGateProbability": 0,
    "requiredNodes": [
      "node_v12_m16_jidao_severing_peak",
      "node_v12_m16_nine_leaf_sword_stele"
    ],
    "requiredFlags": [],
    "responseText": "峰顶余雾中浮着一段断续低语：原初物质能重塑境界，也会吞噬过往；这条道路从不免费。",
    "categoryEffectFlag": "flag_v12_c03_hidden_combat_secret",
    "completionFlag": "flag_v12_c03_16_11_done",
    "rewards": {
      "copper": 2000000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        },
        {
          "itemId": "pill_v12_clear_origin_elixir",
          "qty": 1
        },
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_11_done"
      ]
    },
    "mechanismPrep": null
  }
];

export const VOLUME12_C03_REPEAT_NODES: readonly Volume12C03RepeatNodeConfig[] = [
  {
    "nodeId": "node_v12_m10_fogwood_grove",
    "key": "10-10",
    "name": "驱雾古木林",
    "mapId": "xii_m10_grey_fog_border",
    "activationStage": "IMPL-A",
    "durationSec": 20,
    "cooldownSec": 90,
    "effectiveCycleSec": 110,
    "runsPerHourSerial": 32.7273,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_10_done"
      ]
    },
    "repeatReward": {
      "copper": 200000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ]
    },
    "l2PerRun": 0,
    "avgL2PerRun": 0,
    "l2PerHourSerial": 0
  },
  {
    "nodeId": "node_v12_m10_grey_fog_deposit",
    "key": "10-11",
    "name": "灰雾凝结层",
    "mapId": "xii_m10_grey_fog_border",
    "activationStage": "IMPL-A",
    "durationSec": 25,
    "cooldownSec": 120,
    "effectiveCycleSec": 145,
    "runsPerHourSerial": 24.8276,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_10_11_done"
      ]
    },
    "repeatReward": {
      "copper": 250000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ]
    },
    "l2PerRun": 0,
    "avgL2PerRun": 0,
    "l2PerHourSerial": 0
  },
  {
    "nodeId": "node_v12_m11_epoch_bone_stratum",
    "key": "11-12",
    "name": "纪元埋骨层",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "activationStage": "IMPL-A",
    "durationSec": 25,
    "cooldownSec": 120,
    "effectiveCycleSec": 145,
    "runsPerHourSerial": 24.8276,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_12_done"
      ]
    },
    "repeatReward": {
      "copper": 250000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ]
    },
    "l2PerRun": 0,
    "avgL2PerRun": 0,
    "l2PerHourSerial": 0
  },
  {
    "nodeId": "node_v12_m11_sacrifice_power_stratum",
    "key": "11-13",
    "name": "祭力沉积带",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "activationStage": "IMPL-A",
    "durationSec": 30,
    "cooldownSec": 150,
    "effectiveCycleSec": 180,
    "runsPerHourSerial": 20,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_11_13_done"
      ]
    },
    "repeatReward": {
      "copper": 300000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ]
    },
    "l2PerRun": 0,
    "avgL2PerRun": 0,
    "l2PerHourSerial": 0
  },
  {
    "nodeId": "node_v12_m12_echo_confluence",
    "key": "12-13",
    "name": "纪元残响汇流处",
    "mapId": "xii_m12_era_samsara_sea",
    "activationStage": "IMPL-A",
    "durationSec": 30,
    "cooldownSec": 150,
    "effectiveCycleSec": 180,
    "runsPerHourSerial": 20,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_13_done"
      ]
    },
    "repeatReward": {
      "copper": 300000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ]
    },
    "l2PerRun": 0,
    "avgL2PerRun": 0,
    "l2PerHourSerial": 0
  },
  {
    "nodeId": "node_v12_m12_samsara_law_stratum",
    "key": "12-14",
    "name": "轮回法则沉积层",
    "mapId": "xii_m12_era_samsara_sea",
    "activationStage": "IMPL-A",
    "durationSec": 35,
    "cooldownSec": 180,
    "effectiveCycleSec": 215,
    "runsPerHourSerial": 16.7442,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_12_14_done"
      ]
    },
    "repeatReward": {
      "copper": 350000,
      "items": [
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 2
        },
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        }
      ]
    },
    "l2PerRun": 0,
    "avgL2PerRun": 0,
    "l2PerHourSerial": 0
  },
  {
    "nodeId": "node_v12_m13_huang_battle_mark_aftermath",
    "key": "13-14",
    "name": "荒帝战痕余韵",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "activationStage": "IMPL-B",
    "durationSec": 40,
    "cooldownSec": 180,
    "effectiveCycleSec": 220,
    "runsPerHourSerial": 16.3636,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_grey_fog_wood",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_13_14_done"
      ]
    },
    "repeatReward": {
      "copper": 400000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ]
    },
    "l2PerRun": 0,
    "avgL2PerRun": 0,
    "l2PerHourSerial": 0
  },
  {
    "nodeId": "node_v12_m14_isolation_sampling_station",
    "key": "14-10",
    "name": "隔离采样区",
    "mapId": "xii_m14_ominous_infection_plain",
    "activationStage": "IMPL-B",
    "durationSec": 40,
    "cooldownSec": 180,
    "effectiveCycleSec": 220,
    "runsPerHourSerial": 16.3636,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_10_done"
      ]
    },
    "repeatReward": {
      "copper": 400000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 1
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ]
    },
    "l2PerRun": 1,
    "avgL2PerRun": 1,
    "l2PerHourSerial": 16.36
  },
  {
    "nodeId": "node_v12_m14_purify_spirit_herb_patch",
    "key": "14-11",
    "name": "净蚀灵植群",
    "mapId": "xii_m14_ominous_infection_plain",
    "activationStage": "IMPL-B",
    "durationSec": 30,
    "cooldownSec": 120,
    "effectiveCycleSec": 150,
    "runsPerHourSerial": 24,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_11_done"
      ]
    },
    "repeatReward": {
      "copper": 300000,
      "items": [
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ]
    },
    "l2PerRun": 0,
    "avgL2PerRun": 0,
    "l2PerHourSerial": 0
  },
  {
    "nodeId": "node_v12_m14_ominous_crystal_stratum",
    "key": "14-12",
    "name": "不祥结晶沉积层",
    "mapId": "xii_m14_ominous_infection_plain",
    "activationStage": "IMPL-B",
    "durationSec": 35,
    "cooldownSec": 150,
    "effectiveCycleSec": 185,
    "runsPerHourSerial": 19.4595,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_14_12_done"
      ]
    },
    "repeatReward": {
      "copper": 350000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ]
    },
    "l2PerRun": 0,
    "avgL2PerRun": 0,
    "l2PerHourSerial": 0
  },
  {
    "nodeId": "node_v12_m15_ten_fiends_dao_residue",
    "key": "15-12",
    "name": "十凶道则残力",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "activationStage": "IMPL-C",
    "durationSec": 45,
    "cooldownSec": 240,
    "effectiveCycleSec": 285,
    "runsPerHourSerial": 12.6316,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_12_done"
      ]
    },
    "repeatReward": {
      "copper": 450000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": [
            1,
            2
          ]
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ]
    },
    "l2PerRun": [
      1,
      2
    ],
    "avgL2PerRun": 1.5,
    "l2PerHourSerial": 18.95
  },
  {
    "nodeId": "node_v12_m15_corrupted_bloodline_stratum",
    "key": "15-13",
    "name": "堕化血脉沉积层",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "activationStage": "IMPL-C",
    "durationSec": 40,
    "cooldownSec": 180,
    "effectiveCycleSec": 220,
    "runsPerHourSerial": 16.3636,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_15_13_done"
      ]
    },
    "repeatReward": {
      "copper": 400000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 2
        },
        {
          "itemId": "herb_v12_soul_calming_grass",
          "qty": 1
        }
      ]
    },
    "l2PerRun": 0,
    "avgL2PerRun": 0,
    "l2PerHourSerial": 0
  },
  {
    "nodeId": "node_v12_m16_jidao_severing_primordial_source",
    "key": "16-12",
    "name": "断界原初残源",
    "mapId": "xii_m16_jidao_severed_mountain",
    "activationStage": "IMPL-C",
    "durationSec": 50,
    "cooldownSec": 300,
    "effectiveCycleSec": 350,
    "runsPerHourSerial": 10.2857,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_12_done"
      ]
    },
    "repeatReward": {
      "copper": 500000,
      "items": [
        {
          "itemId": "mat_v12_primordial_l2_sample",
          "qty": 2
        },
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ]
    },
    "l2PerRun": 2,
    "avgL2PerRun": 2,
    "l2PerHourSerial": 20.57
  },
  {
    "nodeId": "node_v12_m16_jidao_law_stratum",
    "key": "16-13",
    "name": "祭道法则沉积层",
    "mapId": "xii_m16_jidao_severed_mountain",
    "activationStage": "IMPL-C",
    "durationSec": 45,
    "cooldownSec": 240,
    "effectiveCycleSec": 285,
    "runsPerHourSerial": 12.6316,
    "cooldownStartRule": "completedAt + cooldownSec * 1000",
    "firstReward": {
      "copper": 1500000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 1
        }
      ],
      "flags": [
        "flag_v12_c03_16_13_done"
      ]
    },
    "repeatReward": {
      "copper": 450000,
      "items": [
        {
          "itemId": "mat_v12_fiend_bone_shard",
          "qty": 2
        },
        {
          "itemId": "mat_v12_primordial_l1_fragment",
          "qty": 1
        }
      ]
    },
    "l2PerRun": 0,
    "avgL2PerRun": 0,
    "l2PerHourSerial": 0
  }
];

export const VOLUME12_C03_REVIVAL_CLASSES: readonly Volume12C03RevivalClassConfig[] = [
  {
    "classId": "revival_class_01_fog_trooper",
    "monsterId": "v12_mob_grey_fog_trooper",
    "name": "灰雾诡卒",
    "mapId": "xii_m10_grey_fog_border",
    "mapCode": "XII-10",
    "tier": "normal",
    "maxRevivals": 1,
    "healRatio": 0.25,
    "recondenseSec": 0.4,
    "effectiveHpMultiplier": 1.25,
    "activationStage": "IMPL-A"
  },
  {
    "classId": "revival_class_02_reviving_xianwang",
    "monsterId": "v12_elite_reviving_xianwang",
    "name": "复生诡异仙王",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "mapCode": "XII-11",
    "tier": "elite",
    "maxRevivals": 2,
    "healRatio": 0.4,
    "recondenseSec": 1.5,
    "effectiveHpMultiplier": 1.8,
    "activationStage": "IMPL-A"
  },
  {
    "classId": "revival_class_03_war_emperor",
    "monsterId": "v12_boss_periphery_war_emperor",
    "name": "万古祭战诡异仙帝",
    "mapId": "xii_m12_era_samsara_sea",
    "mapCode": "XII-12",
    "tier": "boss",
    "maxRevivals": 2,
    "healRatio": 0.45,
    "recondenseSec": 2,
    "effectiveHpMultiplier": 1.9,
    "activationStage": "IMPL-A"
  },
  {
    "classId": "revival_class_04_ancestor_shadow",
    "monsterId": "v12_boss_ancestor_remnant_shadow",
    "name": "始祖残力道影",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "mapCode": "XII-13",
    "tier": "boss",
    "maxRevivals": 1,
    "healRatio": 0.35,
    "recondenseSec": 1.5,
    "effectiveHpMultiplier": 1.35,
    "activationStage": "IMPL-B"
  },
  {
    "classId": "revival_class_05_fiend_beast",
    "monsterId": "v12_mob_corrupted_fiend_beast",
    "name": "不祥侵染兽",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "tier": "normal",
    "maxRevivals": 1,
    "healRatio": 0.3,
    "recondenseSec": 0.5,
    "effectiveHpMultiplier": 1.3,
    "activationStage": "IMPL-B"
  }
];

export const VOLUME12_C03_REVIVAL_PREP_TIERS: readonly Volume12C03RevivalPrepTierConfig[] = [
  {
    "tier": "R0",
    "healMult": 1,
    "revivesDelta": 0,
    "flag": null,
    "label": "未调查"
  },
  {
    "tier": "R1",
    "healMult": 0.85,
    "revivesDelta": 0,
    "flag": "flag_v12_c03_revival_prep_r1",
    "label": "灰雾观测（节点10-04）"
  },
  {
    "tier": "R2",
    "healMult": 0.7,
    "revivesDelta": 0,
    "flag": "flag_v12_c03_revival_prep_r2",
    "label": "大祭周期考证（节点11-04）"
  },
  {
    "tier": "R3",
    "healMult": 0.7,
    "revivesDelta": -1,
    "flag": "flag_v12_c03_revival_prep_r3",
    "label": "纪元轮回推演（节点12-04）"
  },
  {
    "tier": "R4",
    "healMult": 0.5,
    "revivesDelta": -1,
    "flag": "flag_v12_c03_revival_prep_r4",
    "label": "荒帝断源推演（节点13-05）"
  }
];

export const VOLUME12_C03_REVIVAL_SEMANTICS = {
  "bothSidesPauseAttacks": true,
  "erosionContinues": true,
  "resetsPhases": false,
  "resetsShields": false,
  "resetsCounters": false,
  "resetsRevivalCount": false,
  "finalKillOnlySettlement": true,
  "retreatOrRestartResetsEncounter": true
} as const;

export const VOLUME12_C03_REVIVAL_EXCLUDED_IDS = {
  "tenFiends": "all 10 ten-fiends (v12_boss_fiend_*)",
  "anlan": [
    "v12_boss_anlan_xiandi",
    "v12_boss_anlan_jidao",
    "v12_boss_anlan_altar_protector"
  ],
  "reason": "十凶、安澜与XII-22护法安澜不得接入通用有限复生系统；天凤涅槃属于自身阶段机制（不计入通用复生）。"
} as const;

export const VOLUME12_C03_TEN_FIENDS_COMMON_RULES = {
  "effectiveAttackDefinition": "Boss主动攻击事件实际造成正数玩家生命伤害；多段攻击按一次事件计数；闪避、零伤害、反伤、环境侵蚀不计入。",
  "decimalAccumulationRule": "小数积累保留精度，不逐次向上取整。",
  "specialAttackRule": "特殊攻击（如重击、斩道攻击）替换当次普通攻击，不额外插入攻击事件，不重复产生叠层。",
  "prepScopeRule": "保留十凶原有专属准备参数。所有准备倍率仅作用于指定机制增量，不直接乘算基础属性；不提前取整。",
  "revivalIsolationRule": "十凶及安澜独立机制不得接入通用有限复生系统；天凤涅槃恢复不计入通用复生。",
  "p08Rule": {
    "flag": "flag_v12_c03_prep_m16_four_fiends",
    "multiplierOnAcquiredFiendPrep": 0.8,
    "autoGrantsIndividualFiendFlags": false,
    "targetMonsterIds": [
      "v12_boss_fiend_qilin",
      "v12_boss_fiend_thunder_emperor",
      "v12_boss_fiend_gu",
      "v12_boss_fiend_nine_leaf_grass"
    ],
    "note": "P08仅对已经取得的XII-16四凶专属准备参数再乘0.80，不自动授予对应准备旗标；机关完成记录与可选削弱效果分别表达，不额外引入主线硬锁。"
  }
} as const;

export const VOLUME12_C03_TEN_FIENDS_MECHANISMS: readonly Volume12C03TenFiendMechanismConfig[] = [
  {
    "ordinal": 1,
    "monsterId": "v12_boss_fiend_nine_nether",
    "name": "诡异·九幽獓",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "minAuthority": "P3",
    "activationStage": "IMPL-B",
    "prepFlag": "flag_v12_c03_prep_fiend_01_nine_nether",
    "prepSourceNodeId": "node_v12_m14_dao_pattern_in_depths",
    "formalMechanismTag": "血煞狂躁：有效攻击叠层（+3%×10），满10层触发6s杀域压制输出25%",
    "hudDisplayText": [
      "每记有效攻击叠1层血煞（攻击+3%，上限10层）",
      "满10层开启6秒杀域：玩家输出压制25%（有准备：17.5%），杀域期停止叠层",
      "杀域结束清空层数，下一次有效攻击重新从1层计数"
    ],
    "legacyProductionMechanismTag": "杀戮叠层：每 8s 叠加血煞狂躁（高闪避与爆发打断可克制）",
    "mechanicType": "kill_zone_stacks",
    "prepMultiplier": 0.7,
    "prepAppliesTo": "杀域玩家输出压制强度",
    "p08AdditionalMultiplier": null,
    "p08CombinedMultiplier": null,
    "formalMechanism": {
      "mechanic": "kill_zone_stacks",
      "stackActor": "boss_effective_attack",
      "stackGainPerEffectiveAttack": 1,
      "stackPctPerLayer": 0.03,
      "maxLayers": 10,
      "countFromBattleStart": true,
      "onFullLayers": {
        "domainDurationSec": 6,
        "playerOutputSuppressionPct": 0.25,
        "accumulateDuringDomain": false,
        "clearLayersOnDomainEnd": true,
        "reAccumulateOnNextEffectiveAttack": true
      },
      "prep": {
        "flag": "flag_v12_c03_prep_fiend_01_nine_nether",
        "suppressionMult": 0.7,
        "playerOutputSuppressionPctAfterPrep": 0.175
      }
    }
  },
  {
    "ordinal": 2,
    "monsterId": "v12_boss_fiend_god_stone",
    "name": "诡异·打神石",
    "mapId": "xii_m14_ominous_infection_plain",
    "mapCode": "XII-14",
    "minAuthority": "P3",
    "activationStage": "IMPL-B",
    "prepFlag": "flag_v12_c03_prep_fiend_02_god_stone",
    "prepSourceNodeId": "node_v12_m14_primordial_anomaly_record",
    "formalMechanismTag": "万法镇封：8s/12s防御压制20%（5s）；50%锁血25%护盾及额外减伤15%",
    "hudDisplayText": [
      "首次8秒触发防御压制-20%持续5秒（周期8秒，有准备：-15%）；环境式压制无额外闪避/打断判定",
      "50%锁血开启25%最大HP护盾（有准备：18.75%），护盾期间额外减伤15%",
      "破盾后防御压制周期延长为12秒"
    ],
    "legacyProductionMechanismTag": "陨石镇压：每 12s 降下不祥陨石压制攻速",
    "mechanicType": "periodic_def_suppress_phase_shield",
    "prepMultiplier": 0.75,
    "prepAppliesTo": "防御压制强度与25%护盾量（额外减伤15%与周期不变）",
    "p08AdditionalMultiplier": null,
    "p08CombinedMultiplier": null,
    "formalMechanism": {
      "mechanic": "periodic_def_suppress_phase_shield",
      "periodic": {
        "firstTriggerSec": 8,
        "cycleSec": 8,
        "postShieldBreakCycleSec": 12,
        "effect": "player_effective_def_pct_down",
        "value": 0.2,
        "durationSec": 5,
        "noExtraDodgeOrInterruptCheck": true
      },
      "phases": [
        {
          "phaseIndex": 1,
          "hpThresholdPct": 1
        },
        {
          "phaseIndex": 2,
          "name": "万法镇封",
          "hpThresholdPct": 0.5,
          "lockHpAtThreshold": true,
          "shieldHpRatio": 0.25,
          "shieldExtraDmgReduction": 0.15
        }
      ],
      "prep": {
        "flag": "flag_v12_c03_prep_fiend_02_god_stone",
        "suppressMult": 0.75,
        "shieldHpMult": 0.75,
        "valueAfterPrep": 0.15,
        "shieldHpRatioAfterPrep": 0.1875,
        "shieldExtraDmgReductionFixed": 0.15
      }
    }
  },
  {
    "ordinal": 3,
    "monsterId": "v12_boss_fiend_horned_ant",
    "name": "诡异·天角蚁",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "minAuthority": "P3",
    "activationStage": "IMPL-C",
    "prepFlag": "flag_v12_c03_prep_fiend_03_horned_ant",
    "prepSourceNodeId": "node_v12_m15_ultimate_strength_stele",
    "formalMechanismTag": "极力崩星：有效攻击叠层（+6%×5），满层下一击1.35×重击；30%血以下1.5×叠层",
    "hudDisplayText": [
      "每次有效攻击积累1层极力（每层攻击+6%，有准备：+4.5%），30%HP以下每次积累1.5层（小数保精度）",
      "满5层后下一次正常攻击替换为1.35×重击并清层（不额外插入攻击且不产层），不新增锁血"
    ],
    "legacyProductionMechanismTag": "极力崩星：每第 4 击无视额外 15% 防御",
    "mechanicType": "stack_amplifier",
    "prepMultiplier": 0.75,
    "prepAppliesTo": "极力每层攻击增益（+6%×0.75=+4.5%/层）",
    "p08AdditionalMultiplier": null,
    "p08CombinedMultiplier": null,
    "formalMechanism": {
      "mechanic": "stack_amplifier",
      "stackActor": "boss_effective_attack",
      "stackGainPerEffectiveAttack": 1,
      "maxLayers": 5,
      "atkPerLayerPct": 0.06,
      "belowHpPct": 0.3,
      "belowHpAccumulationMult": 1.5,
      "decimalStackPrecision": true,
      "noNewHpLock": true,
      "onFullLayers": {
        "heavyStrikeAtkMult": 1.35,
        "appliesToNormalAttackBaseline": true,
        "replacesNextAttack": true,
        "clearLayers": true,
        "noExtraAttackInsertion": true,
        "specialAttackDoesNotGenerateStack": true
      },
      "noRevival": true,
      "prep": {
        "flag": "flag_v12_c03_prep_fiend_03_horned_ant",
        "atkPerLayerMult": 0.75,
        "atkPerLayerPctAfterPrep": 0.045,
        "heavyStrikeAtkMultFixed": 1.35
      }
    }
  },
  {
    "ordinal": 4,
    "monsterId": "v12_boss_fiend_kunpeng",
    "name": "诡异·鲲鹏",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "minAuthority": "P3",
    "activationStage": "IMPL-C",
    "prepFlag": "flag_v12_c03_prep_fiend_04_kunpeng",
    "prepSourceNodeId": "node_v12_m15_yin_yang_reversal_array",
    "formalMechanismTag": "阴阳暗暴：8s太阴（减伤30%）/ 8s太阳（攻击+30%、攻速+15%）互斥轮转",
    "hudDisplayText": [
      "开战进入太阴（8s）：减伤30%（有准备：22.5%）",
      "切换太阳（8s）：攻击+30%、攻速+15%（有准备：攻击+22.5%、攻速+11.25%）",
      "两态互斥切换，不重置普攻与阶段计时，增量倍率不提前取整"
    ],
    "legacyProductionMechanismTag": "阴阳暗暴：周期于阴守（反伤高闪）与阳伐（高破甲）间切换",
    "mechanicType": "periodic_dual_stance",
    "prepMultiplier": 0.75,
    "prepAppliesTo": "太阴减伤及太阳攻击/攻速增量部分（不提前取整）",
    "p08AdditionalMultiplier": null,
    "p08CombinedMultiplier": null,
    "formalMechanism": {
      "mechanic": "periodic_dual_stance",
      "startForm": "taiyin",
      "exclusive": true,
      "previousFormClearedOnSwitch": true,
      "resetsAttackTimerOnSwitch": false,
      "resetsPhaseTimerOnSwitch": false,
      "noEarlyRounding": true,
      "forms": {
        "taiyin": {
          "durationSec": 8,
          "dmgReductionBonus": 0.3
        },
        "taiyang": {
          "durationSec": 8,
          "atkMult": 1.3,
          "attackSpeedMult": 1.15
        }
      },
      "prep": {
        "flag": "flag_v12_c03_prep_fiend_04_kunpeng",
        "formGainMult": 0.75,
        "effectsAfterPrep": {
          "taiyinDmgReduction": 0.225,
          "taiyangAtkMult": 1.225,
          "taiyangAttackSpeedMult": 1.1125
        }
      }
    }
  },
  {
    "ordinal": 5,
    "monsterId": "v12_boss_fiend_true_dragon",
    "name": "诡异·真龙",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "minAuthority": "P3",
    "activationStage": "IMPL-C",
    "prepFlag": "flag_v12_c03_prep_fiend_05_true_dragon",
    "prepSourceNodeId": "node_v12_m15_true_dragon_undying_scale",
    "formalMechanismTag": "腐朽龙威：12s/6s龙威压制输出25%；60%护盾20%；25%狂暴（攻击×1.25、攻速×1.15）",
    "hudDisplayText": [
      "自t=0起每12秒开启6秒龙威：玩家输出压制25%（有准备：18.75%）",
      "60%锁血生成20%最大HP龙鳞护盾（有准备：15%）",
      "25%锁血进入狂暴：攻击×1.25、攻速×1.15，不新增回血与重复护盾"
    ],
    "legacyProductionMechanismTag": "腐朽龙威：附带龙血侵蚀（持续累加侵蚀值）",
    "mechanicType": "periodic_output_suppress_plus_phases",
    "prepMultiplier": 0.75,
    "prepAppliesTo": "龙威输出压制强度与60%护盾量",
    "p08AdditionalMultiplier": null,
    "p08CombinedMultiplier": null,
    "formalMechanism": {
      "mechanic": "periodic_output_suppress_plus_phases",
      "cycle": {
        "cycleSec": 12,
        "activeWindowSec": 6,
        "windowStartSec": 0,
        "playerOutputSuppressionPct": 0.25
      },
      "phases": [
        {
          "phaseIndex": 1,
          "hpThresholdPct": 1
        },
        {
          "phaseIndex": 2,
          "name": "龙鳞护盾",
          "hpThresholdPct": 0.6,
          "lockHpAtThreshold": true,
          "shieldHpRatio": 0.2
        },
        {
          "phaseIndex": 3,
          "name": "残鳞狂暴",
          "hpThresholdPct": 0.25,
          "lockHpAtThreshold": true,
          "atkMult": 1.25,
          "attackSpeedMult": 1.15,
          "noAdditionalHeal": true,
          "noRepeatedShield": true
        }
      ],
      "prep": {
        "flag": "flag_v12_c03_prep_fiend_05_true_dragon",
        "suppressionMult": 0.75,
        "shieldHpMult": 0.75,
        "suppressionPctAfterPrep": 0.1875,
        "shieldHpRatioAfterPrep": 0.15
      }
    }
  },
  {
    "ordinal": 6,
    "monsterId": "v12_boss_fiend_heavenly_phoenix",
    "name": "诡异·天凤",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "mapCode": "XII-15",
    "minAuthority": "P3",
    "activationStage": "IMPL-C",
    "prepFlag": "flag_v12_c03_prep_fiend_06_phoenix",
    "prepSourceNodeId": "node_v12_m15_nirvana_ancient_nest",
    "formalMechanismTag": "不祥涅槃：35%锁血20%护盾（攻击/攻速×1.2）；破盾瞬间单次恢复20%最大HP",
    "hudDisplayText": [
      "35%锁血进入二阶段（攻击×1.2、攻速×1.2）并生成20%最大HP护盾",
      "护盾耗尽瞬间触发一次涅槃恢复：恢复20%最大HP（有准备：15%），上限不超过最大HP",
      "单场限一次，不新增独立形态，不计入通用复生"
    ],
    "legacyProductionMechanismTag": "不祥涅槃：触发黑炎重生二段形态",
    "mechanicType": "existing_phases_plus_nirvana_heal",
    "prepMultiplier": 0.75,
    "prepAppliesTo": "涅槃一次性恢复量",
    "p08AdditionalMultiplier": null,
    "p08CombinedMultiplier": null,
    "formalMechanism": {
      "mechanic": "existing_phases_plus_nirvana_heal",
      "preserveExistingPhases": true,
      "existingPhase2": {
        "phaseIndex": 2,
        "name": "不祥涅槃·黑炎重生",
        "hpThresholdPct": 0.35,
        "lockHpAtThreshold": true,
        "shieldHpRatio": 0.2,
        "atkMult": 1.2,
        "attackSpeedMult": 1.2
      },
      "nirvana": {
        "trigger": "on_phase2_shield_depleted",
        "healRatioMaxHp": 0.2,
        "maxTriggersPerBattle": 1,
        "repeatable": false,
        "cappedAtMaxHp": true,
        "noNewForm": true,
        "countsAsPeripheralRevival": false
      },
      "prep": {
        "flag": "flag_v12_c03_prep_fiend_06_phoenix",
        "healMult": 0.75,
        "healRatioAfterPrep": 0.15
      }
    }
  },
  {
    "ordinal": 7,
    "monsterId": "v12_boss_fiend_qilin",
    "name": "诡异·麒麟",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "minAuthority": "P4",
    "activationStage": "IMPL-C",
    "prepFlag": "flag_v12_c03_prep_fiend_07_qilin",
    "prepSourceNodeId": "node_v12_m16_source_of_auspice_reversal",
    "formalMechanismTag": "祥瑞反转：每10s回血2.5%；40%锁血停回血并立即转入10s/6s压制输出20%",
    "hudDisplayText": [
      "一阶段首次满10秒及之后每10秒恢复2.5%最大HP（专属准备：1.5%；含P08：1.2%）",
      "40%锁血永久停止回血，立即进入10秒周期、持续6秒的20%玩家输出压制"
    ],
    "legacyProductionMechanismTag": "祥瑞反转：将正向赐福扭曲转化为护体黑盾",
    "mechanicType": "periodic_heal_then_suppress",
    "prepMultiplier": 0.6,
    "prepAppliesTo": "一阶段每10秒周期回血量（P08仅在已取得麒麟专属准备后生效）",
    "p08AdditionalMultiplier": 0.8,
    "p08CombinedMultiplier": 0.48,
    "formalMechanism": {
      "mechanic": "periodic_heal_then_suppress",
      "periodicHeal": {
        "firstTickAtSec": 10,
        "cycleSec": 10,
        "hpRatioMaxHp": 0.025
      },
      "phase2": {
        "phaseIndex": 2,
        "name": "逆瑞",
        "hpThresholdPct": 0.4,
        "lockHpAtThreshold": true,
        "stopsPeriodicHeal": true,
        "outputSuppression": {
          "cycleSec": 10,
          "durationSec": 6,
          "playerOutputSuppressionPct": 0.2,
          "startImmediatelyOnPhaseEntry": true
        }
      },
      "prep": {
        "flag": "flag_v12_c03_prep_fiend_07_qilin",
        "periodicHealMult": 0.6,
        "healRatioAfterPrep": 0.015,
        "p08ExtraMultOnAcquiredPrep": 0.8,
        "combinedPeriodicHealMultWithP08": 0.48,
        "healRatioAfterPrepAndP08": 0.012,
        "p08RequiresIndividualFlag": true
      }
    }
  },
  {
    "ordinal": 8,
    "monsterId": "v12_boss_fiend_thunder_emperor",
    "name": "诡异·雷帝",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "minAuthority": "P4",
    "activationStage": "IMPL-C",
    "prepFlag": "flag_v12_c03_prep_fiend_08_thunder_emperor",
    "prepSourceNodeId": "node_v12_m16_silent_lightning_ruin_array",
    "formalMechanismTag": "寂灭黑雷：一阶段无雷劫；55%锁血即刻爆发4s并进入4s蓄/4s爆循环（攻+40%、降防15%）",
    "hudDisplayText": [
      "一阶段（>55%HP）不触发雷劫",
      "55%锁血瞬间立即进入4秒爆发，随后按4秒蓄积/4秒爆发循环（攻速不变）",
      "爆发期攻击+40%（专属准备：+28%；含P08：+22.4%），玩家防御压制15%（固定不受准备削弱）"
    ],
    "legacyProductionMechanismTag": "寂灭黑雷：每 10s 降三道黑雷劫附麻痹",
    "mechanicType": "periodic_charge_burst",
    "prepMultiplier": 0.7,
    "prepAppliesTo": "雷劫爆发攻击+40%增量部分（玩家防御压制15%固定不受准备影响；P08仅在已取得雷帝专属准备后生效）",
    "p08AdditionalMultiplier": 0.8,
    "p08CombinedMultiplier": 0.56,
    "formalMechanism": {
      "mechanic": "periodic_charge_burst",
      "phase1TriggersThunder": false,
      "phase2": {
        "phaseIndex": 2,
        "name": "寂灭雷劫",
        "hpThresholdPct": 0.55,
        "lockHpAtThreshold": true,
        "immediateBurstOnPhaseEntry": true,
        "cycleSec": 8,
        "chargeSec": 4,
        "burstSec": 4
      },
      "burst": {
        "bossAtkMult": 1.4,
        "playerEffectiveDefPctDown": 0.15,
        "attackSpeedMult": 1,
        "defSuppressionAffectedByPrep": false
      },
      "prep": {
        "flag": "flag_v12_c03_prep_fiend_08_thunder_emperor",
        "burstAtkGainMult": 0.7,
        "bossAtkMultAfterPrep": 1.28,
        "p08ExtraMultOnAcquiredPrep": 0.8,
        "combinedBurstAtkGainMultWithP08": 0.56,
        "bossAtkMultAfterPrepAndP08": 1.224,
        "playerDefSuppressionFixed": 0.15,
        "p08RequiresIndividualFlag": true
      }
    }
  },
  {
    "ordinal": 9,
    "monsterId": "v12_boss_fiend_gu",
    "name": "诡异·蛄",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "minAuthority": "P4",
    "activationStage": "IMPL-C",
    "prepFlag": "flag_v12_c03_prep_fiend_09_gu",
    "prepSourceNodeId": "node_v12_m16_broken_time_marks",
    "formalMechanismTag": "错乱光阴：60%与25%阈值各触发一次生命回溯（每次上限15%最大HP，禁致死跳过）",
    "hudDisplayText": [
      "首次跨越60%与25%生命阈值时按顺序各触发1次生命回溯，单场最多2次",
      "每次恢复上限15%最大HP（专属准备：9%；含P08：7.2%）",
      "单次高伤/致死伤害不可跳过未触发阈值；不清除任何减益，不回滚其他状态"
    ],
    "legacyProductionMechanismTag": "错乱光阴：周期倒流部分伤势（《他化自在》可压制）",
    "mechanicType": "limited_hp_rewind",
    "prepMultiplier": 0.6,
    "prepAppliesTo": "单次回溯恢复上限（15%→9%→7.2%；P08仅在已取得蛄专属准备后生效）",
    "p08AdditionalMultiplier": 0.8,
    "p08CombinedMultiplier": 0.48,
    "formalMechanism": {
      "mechanic": "limited_hp_rewind",
      "maxTriggersPerBattle": 2,
      "healRatioMaxHp": 0.15,
      "thresholds": [
        {
          "hpPct": 0.6,
          "order": 1,
          "triggerOnce": true
        },
        {
          "hpPct": 0.25,
          "order": 2,
          "triggerOnce": true
        }
      ],
      "sequentialThresholdHandling": true,
      "lethalDamageCannotSkipRewind": true,
      "clearsDebuffs": false,
      "rollsBackOtherState": false,
      "doesNotReset": [
        "triggeredPhases",
        "shields",
        "counters",
        "debuffs",
        "rewards",
        "reviveCounts",
        "playerInventory",
        "quest",
        "time",
        "corruption",
        "save"
      ],
      "prep": {
        "flag": "flag_v12_c03_prep_fiend_09_gu",
        "healRatioMult": 0.6,
        "healRatioAfterPrep": 0.09,
        "p08ExtraMultOnAcquiredPrep": 0.8,
        "combinedHealRatioMultWithP08": 0.48,
        "healRatioAfterPrepAndP08": 0.072,
        "p08RequiresIndividualFlag": true
      }
    }
  },
  {
    "ordinal": 10,
    "monsterId": "v12_boss_fiend_nine_leaf_grass",
    "name": "诡异·九叶剑草",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "minAuthority": "P4",
    "activationStage": "IMPL-C",
    "prepFlag": "flag_v12_c03_prep_fiend_10_nine_leaf_grass",
    "prepSourceNodeId": "node_v12_m16_nine_leaf_sword_stele",
    "formalMechanismTag": "斩道邪剑：9层剑意下一击1.5×斩道附20%压制4s；30%锁血攻击×1.15、叠层×1.5",
    "hudDisplayText": [
      "每次有效攻击积累1层剑意（30%锁血后×1.5=1.5层，小数保精度）",
      "满9层后下一击替换为1.5×斩道攻击（专属准备：1.375×；含P08：1.30×）并附加4秒玩家输出压制20%（专属准备：15%；含P08：12%）后清层",
      "30%锁血进入九剑归一：攻击×1.15、剑意积累×1.5；斩道不额外插攻不叠层"
    ],
    "legacyProductionMechanismTag": "斩道邪剑：暴击削弱防御（《不灭经》可抵御道伤）",
    "mechanicType": "sword_intent_stacks_plus_phase",
    "prepMultiplier": 0.75,
    "prepAppliesTo": "满9层斩道攻击增量伤害（+50%）及4秒输出压制（20%）；P08仅在已取得九叶剑草专属准备后生效",
    "p08AdditionalMultiplier": 0.8,
    "p08CombinedMultiplier": 0.6,
    "formalMechanism": {
      "mechanic": "sword_intent_stacks_plus_phase",
      "intent": {
        "stackActor": "boss_effective_attack",
        "stacksPerEffectiveAttack": 1,
        "maxLayers": 9,
        "decimalStackPrecision": true,
        "atFullLayers": {
          "trigger": "斩道攻击",
          "replacesNextAttack": true,
          "appliesToNormalAttackBaseline": true,
          "severingAtkMult": 1.5,
          "playerOutputSuppressionPct": 0.2,
          "suppressionDurationSec": 4,
          "clearLayers": true,
          "noExtraAttackInsertion": true,
          "specialAttackDoesNotGenerateStack": true
        }
      },
      "phase2": {
        "phaseIndex": 2,
        "name": "九剑归一",
        "hpThresholdPct": 0.3,
        "lockHpAtThreshold": true,
        "phase2AtkMult": 1.15,
        "belowHpAcquisitionMult": 1.5
      },
      "prep": {
        "flag": "flag_v12_c03_prep_fiend_10_nine_leaf_grass",
        "severingGainMult": 0.75,
        "severingAtkMultAfterPrep": 1.375,
        "suppressionPctAfterPrep": 0.15,
        "p08ExtraMultOnAcquiredPrep": 0.8,
        "combinedSeveringGainMultWithP08": 0.6,
        "severingAtkMultAfterPrepAndP08": 1.3,
        "suppressionPctAfterPrepAndP08": 0.12,
        "phase2AtkMultFixed": 1.15,
        "p08RequiresIndividualFlag": true
      }
    }
  }
];

export const VOLUME12_C03_ANLAN_MECHANISMS: readonly Volume12C03AnlanMechanismConfig[] = [
  {
    "key": "anlanXiandi",
    "monsterId": "v12_boss_anlan_xiandi",
    "name": "仙帝·安澜",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "minAuthority": "P3",
    "activationStage": "IMPL-C",
    "prereqBossId": null,
    "requiredPlotFlags": [],
    "effectiveRespawnSec": 3600,
    "formalMechanismTag": "不朽盾守（35%减伤）→ 50%锁血赤锋矛（攻击×1.25；P09准备→×1.20）",
    "hudDisplayText": [
      "一阶段：不朽盾守态势（减伤+35%）",
      "二阶段（50%锁血）：赤锋矛绝伐（攻击×1.25；P09准备：×1.20）",
      "独立特殊首领，不接入通用有限复生；有效刷新3600秒"
    ],
    "legacyProductionMechanismTag": "赤锋矛与不朽盾态势切换；战败后主动投身原初灰雾！",
    "prepFlag": "flag_v12_c03_prep_anlan",
    "sourcePuzzleId": "puz_v12_m16_jidao_severing_array",
    "formalMechanism": {
      "phases": "production_preserved",
      "phase1": {
        "hpThresholdPct": 1,
        "dmgReductionBonus": 0.35
      },
      "phase2": {
        "hpThresholdPct": 0.5,
        "lockHpAtThreshold": true,
        "atkMult": 1.25
      },
      "effectiveRespawnSec": 3600
    },
    "formalPrepEffect": {
      "flag": "flag_v12_c03_prep_anlan",
      "sourcePuzzleId": "puz_v12_m16_jidao_severing_array",
      "phase2AtkMultBase": 1.25,
      "phase2AtkMultWithPrep": 1.2,
      "doesNotGateBattle": true
    }
  },
  {
    "key": "anlanJidao",
    "monsterId": "v12_boss_anlan_jidao",
    "name": "祭道·安澜",
    "mapId": "xii_m16_jidao_severed_mountain",
    "mapCode": "XII-16",
    "minAuthority": "P4",
    "activationStage": "IMPL-C",
    "prereqBossId": "v12_boss_anlan_xiandi",
    "requiredPlotFlags": [
      "flag_v12_anlan_p1_defeated"
    ],
    "effectiveRespawnSec": 3600,
    "formalMechanismTag": "原初再生盾（8%HP/8s/限2次）+ 裂界矛印记（有效攻击+6%×5，乘算阶段倍率）",
    "hudDisplayText": [
      "一阶段起手15%盾；二阶段（55%锁血）攻击×1.30",
      "原初再生盾：开战8秒首检、每8秒检查，P1/P2均可生成8%最大HP护盾（P09：6.4%），单场限成功2次；已有盾时跳过且不耗次/不叠加/不覆盖",
      "裂界矛印记：Boss有效攻击每击+1层（攻击+6%，P09：+4.5%），上限5层（×1.30，P09：×1.225），乘算于阶段倍率，转阶段保留、战后清除"
    ],
    "legacyProductionMechanismTag": "原初不朽盾再生 + 原初裂界矛印记 + 不灭遗痕（转作祭坛护法）",
    "prepFlag": "flag_v12_c03_prep_anlan",
    "sourcePuzzleId": "puz_v12_m16_jidao_severing_array",
    "formalMechanism": {
      "phases": "production_preserved",
      "shieldRegeneration": {
        "hpRatioMaxHp": 0.08,
        "firstCheckSec": 8,
        "cycleSec": 8,
        "maxTriggersPerBattle": 2,
        "allowedPhases": [
          1,
          2
        ],
        "resetsOnPhaseTransition": false,
        "skipIfShieldActive": true,
        "consumeChargeOnSkip": false,
        "overwriteExistingShield": false,
        "refreshExistingShield": false,
        "stackWithExistingShield": false
      },
      "riftSpearMarks": {
        "actor": "boss_effective_attack",
        "effectiveAttackDefinition": "Boss主动攻击事件实际造成正数玩家生命伤害；多段攻击按一次事件计数；闪避、零伤害、反伤、环境侵蚀不计入。",
        "gainPerEffectiveAttack": 1,
        "atkBonusPctPerLayer": 0.06,
        "maxLayers": 5,
        "maxTotalAtkBonusPct": 0.3,
        "maxTotalMarkMult": 1.3,
        "stackingFormula": "finalAtk = baseAtk * phaseAtkMult * (1 + atkBonusPctPerLayer * layers)",
        "preservedOnPhaseTransition": true,
        "clearedOnBattleEnd": true
      },
      "damageCap": "不引入统一15%伤害上限",
      "effectiveRespawnSec": 3600,
      "immortalRemnantNote": "“不灭遗痕”仅作剧情与旗标衔接，不新增战斗复生，不改动XII-22护法安澜。"
    },
    "formalPrepEffect": {
      "flag": "flag_v12_c03_prep_anlan",
      "sourcePuzzleId": "puz_v12_m16_jidao_severing_array",
      "regenShieldHpRatioBase": 0.08,
      "regenShieldHpRatioWithPrep": 0.064,
      "riftSpearMarkAtkPctPerLayerBase": 0.06,
      "riftSpearMarkAtkPctPerLayerWithPrep": 0.045,
      "riftSpearMarkMaxLayersAtkMultBase": 1.3,
      "riftSpearMarkMaxLayersAtkMultWithPrep": 1.225,
      "doesNotGateBattle": true
    }
  }
];

export const VOLUME12_C03_ALTAR_PROTECTOR_ISOLATION = {
  "monsterId": "v12_boss_anlan_altar_protector",
  "mapId": "xii_m24_primordial_ultimate_altar",
  "untouched": true,
  "note": "XII-22护法安澜为独立Boss（P7），不在本阶段改动或提前实施；仅以不灭遗痕作剧情衔接"
} as const;

export const VOLUME12_C03_L2_RESOURCE_CONFIG = {
  itemId: "mat_v12_primordial_l2_sample",
  demandTotal: 199,
  breakthroughTotal: 177,
  researchTotal: 22,
  recipeConsumption: 0,
  oneTimeNewTotal: 14,
  oneTimeLegacyTotal: 2,
  oneTimeTotalWithLegacy: 16,
  oneTimeNewByMap: {"10":0,"11":0,"12":0,"13":0,"14":4,"15":4,"16":6},
  oneTimeLegacyByMap: {"10":0,"11":0,"12":0,"13":0,"14":2,"15":0,"16":0},
  oneTimeTotalByMapIncludingLegacy: {"10":0,"11":0,"12":0,"13":0,"14":6,"15":4,"16":6},
  cooldownStartRule: "completedAt + cooldownSec * 1000（合法探索完成并结算奖励后起算冷却）",
  combinedThreeNodesSerialSumPerHour: 55.88,
  continuousNodes: [
  {
    "nodeId": "node_v12_m14_isolation_sampling_station",
    "nodeKey": "14-10",
    "mapId": "xii_m14_ominous_infection_plain",
    "l2PerRun": 1,
    "avgL2PerRun": 1,
    "durationSec": 40,
    "cooldownSec": 180,
    "effectiveCycleSec": 220,
    "cooldownStartRule": "completedAt + cooldownSec * 1000（合法探索完成并结算奖励后起算冷却）",
    "runsPerHourSerial": 16.3636,
    "perHourSerial": 16.36,
    "perHourRange": [
      16.36,
      16.36
    ]
  },
  {
    "nodeId": "node_v12_m15_ten_fiends_dao_residue",
    "nodeKey": "15-12",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "l2PerRun": [
      1,
      2
    ],
    "avgL2PerRun": 1.5,
    "durationSec": 45,
    "cooldownSec": 240,
    "effectiveCycleSec": 285,
    "cooldownStartRule": "completedAt + cooldownSec * 1000（合法探索完成并结算奖励后起算冷却）",
    "runsPerHourSerial": 12.6316,
    "perHourSerial": 18.95,
    "perHourRange": [
      12.63,
      25.26
    ]
  },
  {
    "nodeId": "node_v12_m16_jidao_severing_primordial_source",
    "nodeKey": "16-12",
    "mapId": "xii_m16_jidao_severed_mountain",
    "l2PerRun": 2,
    "avgL2PerRun": 2,
    "durationSec": 50,
    "cooldownSec": 300,
    "effectiveCycleSec": 350,
    "cooldownStartRule": "completedAt + cooldownSec * 1000（合法探索完成并结算奖励后起算冷却）",
    "runsPerHourSerial": 10.2857,
    "perHourSerial": 20.57,
    "perHourRange": [
      20.57,
      20.57
    ]
  }
],
} as const;

export const VOLUME12_C03_CALM_BREATH_CONFIG = {
  actionId: "act_v12_c03_calm_breath",
  name: "静心调息",
  corruptionDrop: 15,
  cooldownSec: 600,
  cooldownMs: 600000,
  stateField: "state.volume12.calmBreathReadyAtMs",
  schemaVersion: 9,
  onlineOnly: true,
  nonCombatOnly: true,
  requiresMod: "perfect_zhetian" as 'perfect_zhetian',
  requiresEnteredVolume12: true,
  requiresLegalVolume12Map: true,
  forbiddenWhenTerminalReadOnly: true,
  forbiddenInEndgameFinalBattle: true,
  forbiddenWhenManualActionsBlocked: true,
  forbiddenDuringOfflineSettlement: true,
  zeroCorruptionRefusesWithoutCooldown: true,
  activationStage: 'IMPL-C' as Volume12C03ActivationStage,
} as const;

export const VOLUME12_C03_RELICS: readonly Volume12C03RelicConfig[] = [
  {
    "relicId": "relic_xii_c03_01_nameless_warden_token",
    "name": "无名巡守令",
    "series": "outer_epoch_relics",
    "mapKey": "10",
    "sourceQuestId": "q_v12_side_m10_unreturned_warden",
    "description": "半截玄铁令牌，背面“镇雾”二字已被岁月磨浅；那位无名巡守者至死没有离开。",
    "activationStage": "IMPL-A"
  },
  {
    "relicId": "relic_xii_c03_02_fog_memory_crystal",
    "name": "灰雾残忆晶",
    "series": "outer_epoch_relics",
    "mapKey": "10",
    "sourceQuestId": "q_v12_side_m10_fog_obsession",
    "description": "凝结着诡异生灵残存记忆的灰晶，映出它被侵染前仍守着某处家园的旧影。",
    "activationStage": "IMPL-A"
  },
  {
    "relicId": "relic_xii_c03_03_eternal_civ_scroll",
    "name": "万古文明残卷",
    "series": "outer_epoch_relics",
    "mapKey": "11",
    "sourceQuestId": "q_v12_side_m11_forgotten_civilization",
    "description": "从焦土层与祭战城基中拼齐的典籍残页，记着一个已无人记得的文明如何走完最后一夜。",
    "activationStage": "IMPL-A"
  },
  {
    "relicId": "relic_xii_c03_04_undying_war_banner",
    "name": "不灭祭战旗",
    "series": "outer_epoch_relics",
    "mapKey": "11",
    "sourceQuestId": "q_v12_side_m11_last_banner",
    "description": "城基最高处的旧战旗，杆未倒、旗未碎，出发的人却无一归来。",
    "activationStage": "IMPL-A"
  },
  {
    "relicId": "relic_xii_c03_05_epoch_boat_shard",
    "name": "纪元古舟残片",
    "series": "outer_epoch_relics",
    "mapKey": "12",
    "sourceQuestId": "q_v12_side_m12_samsara_traveler",
    "description": "搁浅古舟上剥落的船板，带着多个纪元的漆纹，曾载着一位旅人逆流而上。",
    "activationStage": "IMPL-A"
  },
  {
    "relicId": "relic_xii_c03_06_eternal_lantern_wick",
    "name": "万古长明灯芯",
    "series": "outer_epoch_relics",
    "mapKey": "12",
    "sourceQuestId": "q_v12_side_m12_undying_epoch_lamp",
    "description": "古舟舱底那盏细弱却从未熄灭的灯火留下的灯芯，像文明对后世的一句回应。",
    "activationStage": "IMPL-A"
  },
  {
    "relicId": "relic_xii_c03_07_huang_battle_mark_rubbing",
    "name": "荒帝战痕拓印",
    "series": "outer_epoch_relics",
    "mapKey": "13",
    "sourceQuestId": "q_v12_side_m13_eternal_sole_walker",
    "description": "拓自岁月断口与剑意深处的战痕，笔意收敛却带着独战万古的决绝。",
    "activationStage": "IMPL-B"
  },
  {
    "relicId": "relic_xii_c03_08_origin_sever_deduction_scroll",
    "name": "断源推演残卷",
    "series": "outer_epoch_relics",
    "mapKey": "13",
    "sourceQuestId": "q_v12_side_m13_unfinished_origin_way",
    "description": "先贤只写到一半的推演手稿，补全后的末页记着“断源”二字。",
    "activationStage": "IMPL-B"
  },
  {
    "relicId": "relic_xii_c03_09_clear_origin_jade",
    "name": "清源古玉",
    "series": "buffer_dao_relics",
    "mapKey": "14",
    "sourceQuestId": "q_v12_side_m14_purifier_last_wish",
    "description": "净蚀者贴身的古玉，玉心澄澈，据说能在浊雾中稳住一寸心境。",
    "activationStage": "IMPL-B"
  },
  {
    "relicId": "relic_xii_c03_10_sealed_primordial_crystal",
    "name": "封存原初晶核",
    "series": "buffer_dao_relics",
    "mapKey": "14",
    "sourceQuestId": "q_v12_side_m14_primordial_mystery",
    "description": "被完好封禁的原初晶体，外层漆黑、内里透出异常的清澈。",
    "activationStage": "IMPL-B"
  },
  {
    "relicId": "relic_xii_c03_11_extreme_dual_dao_seal",
    "name": "极境双道印",
    "series": "buffer_dao_relics",
    "mapKey": "15",
    "sourceQuestId": "q_v12_side_m15_extreme_yin_yang",
    "description": "一半沉重一半轻灵的双道印，凝着极致力量与阴阳极速的两极遗则。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c03_12_dragon_phoenix_nirvana_mark",
    "name": "龙凤涅槃残纹",
    "series": "buffer_dao_relics",
    "mapKey": "15",
    "sourceQuestId": "q_v12_side_m15_dragon_phoenix_secret",
    "description": "龙鳞与凤巢余烬留下的残纹，纹路交汇处仍可辨一丝不灭之意。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c03_13_eternal_time_engraving",
    "name": "万古光阴刻印",
    "series": "buffer_dao_relics",
    "mapKey": "16",
    "sourceQuestId": "q_v12_side_m16_time_silence",
    "description": "取自雷劫残阵与光阴裂痕的刻印，时快时慢的纹路在掌心缓缓流动。",
    "activationStage": "IMPL-C"
  },
  {
    "relicId": "relic_xii_c03_14_undying_severing_stele",
    "name": "不朽断界残碑",
    "series": "buffer_dao_relics",
    "mapKey": "16",
    "sourceQuestId": "q_v12_side_m16_jidao_severing_proof",
    "description": "断界山巅剥落的一小块碑体，正面刻着四凶道则，背面留着一道盾形裂纹。",
    "activationStage": "IMPL-C"
  }
];

export const VOLUME12_C03_ACHIEVEMENTS: readonly Volume12C03AchievementConfig[] = [
  {
    "achievementId": "ach_v12_c03_epoch_all_sacrificed",
    "name": "万古皆祭",
    "series": "outer_epoch_relics",
    "requiredRelicIds": [
      "relic_xii_c03_01_nameless_warden_token",
      "relic_xii_c03_02_fog_memory_crystal",
      "relic_xii_c03_03_eternal_civ_scroll",
      "relic_xii_c03_04_undying_war_banner",
      "relic_xii_c03_05_epoch_boat_shard",
      "relic_xii_c03_06_eternal_lantern_wick",
      "relic_xii_c03_07_huang_battle_mark_rubbing",
      "relic_xii_c03_08_origin_sever_deduction_scroll"
    ],
    "requiredCount": 8,
    "copper": 8000000,
    "titleId": "title_v12_c03_eternal_witness",
    "titleName": "万古见证者",
    "description": "集齐围绕外围八件纪元遗珍，见证万古祭劫之下那些不曾熄灭的文明与身影。",
    "activationStage": "IMPL-C"
  },
  {
    "achievementId": "ach_v12_c03_dao_unyielding",
    "name": "大道不屈",
    "series": "buffer_dao_relics",
    "requiredRelicIds": [
      "relic_xii_c03_09_clear_origin_jade",
      "relic_xii_c03_10_sealed_primordial_crystal",
      "relic_xii_c03_11_extreme_dual_dao_seal",
      "relic_xii_c03_12_dragon_phoenix_nirvana_mark",
      "relic_xii_c03_13_eternal_time_engraving",
      "relic_xii_c03_14_undying_severing_stele"
    ],
    "requiredCount": 6,
    "copper": 10000000,
    "titleId": "title_v12_c03_severing_seeker",
    "titleName": "断界问道者",
    "description": "集齐缓冲六件堕道法则遗珍，在扭曲的极致大道与祭道蜕变之间走出自己的路。",
    "activationStage": "IMPL-C"
  },
  {
    "achievementId": "ach_v12_c03_eternal_severing_record",
    "name": "万古断界录",
    "series": "all_epoch_relics",
    "requiredRelicIds": [
      "relic_xii_c03_01_nameless_warden_token",
      "relic_xii_c03_02_fog_memory_crystal",
      "relic_xii_c03_03_eternal_civ_scroll",
      "relic_xii_c03_04_undying_war_banner",
      "relic_xii_c03_05_epoch_boat_shard",
      "relic_xii_c03_06_eternal_lantern_wick",
      "relic_xii_c03_07_huang_battle_mark_rubbing",
      "relic_xii_c03_08_origin_sever_deduction_scroll",
      "relic_xii_c03_09_clear_origin_jade",
      "relic_xii_c03_10_sealed_primordial_crystal",
      "relic_xii_c03_11_extreme_dual_dao_seal",
      "relic_xii_c03_12_dragon_phoenix_nirvana_mark",
      "relic_xii_c03_13_eternal_time_engraving",
      "relic_xii_c03_14_undying_severing_stele"
    ],
    "requiredCount": 14,
    "copper": 12000000,
    "titleId": null,
    "titleName": null,
    "description": "集齐全部十四件纪元遗珍，将高原外围与缓冲地带的见闻汇成一部万古断界录。",
    "activationStage": "IMPL-C"
  }
];

export const VOLUME12_C03_TITLES: readonly Volume12C03TitleConfig[] = [
  {
    "titleId": "title_v12_c03_eternal_witness",
    "name": "万古见证者",
    "source": "第十二卷 · 万古纪元遗珍收藏（集齐外围8件纪元遗物并结算成就【万古皆祭】）",
    "description": "你见证了被大祭反复抹去的诸纪元，也记住了那些不肯熄灭的灯火。零属性纪念称号。",
    "tier": "legendary",
    "equippedBonuses": {},
    "passiveBonuses": {},
    "zeroAttribute": true,
    "activationStage": "IMPL-C"
  },
  {
    "titleId": "title_v12_c03_severing_seeker",
    "name": "断界问道者",
    "source": "第十二卷 · 堕道法则遗珍收藏（集齐缓冲6件纪元遗物并结算成就【大道不屈】）",
    "description": "在十凶堕化与祭道蜕变之间，你以自身道则寻到一条不借原初物质的路。零属性纪念称号。",
    "tier": "legendary",
    "equippedBonuses": {},
    "passiveBonuses": {},
    "zeroAttribute": true,
    "activationStage": "IMPL-C"
  }
];

export const VOLUME12_C03_REWARD_LEDGER: readonly Volume12C03RewardLedgerRow[] = [
  {
    "settlementSourceId": "node_v12_m10_grey_fog_observation",
    "category": "legacy_existing_node",
    "mapId": "xii_m10_grey_fog_border",
    "name": "灰雾边境·初次原初物质观测",
    "legacyExisting": true,
    "inNewBudget": false,
    "activationStage": "LEGACY_ACTIVE",
    "copper": 1500000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_m10_fog_observed"
    ],
    "mergedPuzzleId": null,
    "items": []
  },
  {
    "settlementSourceId": "node_v12_m10_nameless_warden_camp",
    "category": "main_node",
    "mapId": "xii_m10_grey_fog_border",
    "name": "无名巡守遗营",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_10_02_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m10_grey_fog_rebirth_site",
    "category": "main_node",
    "mapId": "xii_m10_grey_fog_border",
    "name": "灰雾重生地",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_10_03_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m10_origin_sever_stele",
    "category": "main_node",
    "mapId": "xii_m10_grey_fog_border",
    "name": "断源观测碑",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 4000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 2000000,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_10_04_done",
      "flag_v12_c03_puz_p01_cleared",
      "flag_v12_c03_revival_prep_r1"
    ],
    "mergedPuzzleId": "puz_v12_m10_fog_reflow_observation",
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 2
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m10_broken_warden_token",
    "category": "side_node",
    "mapId": "xii_m10_grey_fog_border",
    "name": "破损巡守令",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_10_05_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m10_abandoned_shelter",
    "category": "side_node",
    "mapId": "xii_m10_grey_fog_border",
    "name": "被遗弃的避难所",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_10_06_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m10_call_in_deep_fog",
    "category": "side_node",
    "mapId": "xii_m10_grey_fog_border",
    "name": "灰雾深处的呼唤",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_10_07_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m10_lingering_obsession",
    "category": "hidden_node",
    "mapId": "xii_m10_grey_fog_border",
    "name": "未曾消散的执念",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_10_08_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m10_nameless_last_sword",
    "category": "hidden_node",
    "mapId": "xii_m10_grey_fog_border",
    "name": "无名修士的最后一剑",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_10_09_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 3
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m10_fogwood_grove",
    "category": "repeat_node",
    "mapId": "xii_m10_grey_fog_border",
    "name": "驱雾古木林",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_10_10_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m10_grey_fog_deposit",
    "category": "repeat_node",
    "mapId": "xii_m10_grey_fog_border",
    "name": "灰雾凝结层",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_10_11_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m11_sacrifice_cycle_audit",
    "category": "legacy_existing_node",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "万古祭战原·大祭周期战痕考证",
    "legacyExisting": true,
    "inNewBudget": false,
    "activationStage": "LEGACY_ACTIVE",
    "copper": 1500000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_m11_cycle_verified"
    ],
    "mergedPuzzleId": null,
    "items": []
  },
  {
    "settlementSourceId": "node_v12_m11_ruined_civilization_city",
    "category": "main_node",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "残破文明遗城",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_11_02_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m11_broken_sacrifice_array",
    "category": "main_node",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "断裂祭祀古阵",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_11_03_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m11_great_sacrifice_chronicle_stele",
    "category": "main_node",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "大祭纪年碑",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 4000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 2000000,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_11_04_done",
      "flag_v12_c03_puz_p02_cleared",
      "flag_v12_c03_revival_prep_r2"
    ],
    "mergedPuzzleId": "puz_v12_m11_great_sacrifice_chronicle",
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 2
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m11_undying_corpse_field",
    "category": "main_node",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "不灭尸骸战场",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_11_05_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m11_buried_civilization_tome",
    "category": "side_node",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "沉埋的文明典籍",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_11_06_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m11_last_sacrifice_city",
    "category": "side_node",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "最后一座祭战城",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_11_07_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m11_myriad_altar_ruin",
    "category": "side_node",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "万灵祭祀残坛",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_11_08_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m11_broken_halberd_ancient_armor",
    "category": "side_node",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "断戟与古甲",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_11_09_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m11_unrecorded_epoch",
    "category": "hidden_node",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "未被记录的纪元",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_11_10_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m11_no_return_banner",
    "category": "hidden_node",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "无人归来的战旗",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_11_11_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m11_epoch_bone_stratum",
    "category": "repeat_node",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "纪元埋骨层",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_11_12_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m11_sacrifice_power_stratum",
    "category": "repeat_node",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "祭力沉积带",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_11_13_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m12_samsara_ferry",
    "category": "main_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "纪元轮回渡口",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_12_01_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m12_yefan_henren_and_diguan",
    "category": "legacy_existing_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "逆乱时空残影·帝关石昊跨时空支线",
    "legacyExisting": true,
    "inNewBudget": false,
    "activationStage": "LEGACY_ACTIVE",
    "copper": 1500000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_sage_yefan_henren_mark",
      "flag_v12_sage_diguan_shihao_mark",
      "flag_v12_m12_projection_viewed"
    ],
    "mergedPuzzleId": null,
    "items": []
  },
  {
    "settlementSourceId": "node_v12_m12_myriad_emperor_echo",
    "category": "main_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "天帝残响",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_12_03_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m12_epoch_reconstruction_array",
    "category": "main_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "纪元重构古阵",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 4000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 2000000,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_12_04_done",
      "flag_v12_c03_puz_p03_cleared",
      "flag_v12_c03_revival_prep_r3"
    ],
    "mergedPuzzleId": "puz_v12_m12_epoch_reconstruction_array",
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 2
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m12_war_emperor_shadow",
    "category": "main_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "万古祭战帝影",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_12_05_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m12_nameless_epoch_dawn",
    "category": "side_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "无名纪元的黎明",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_12_06_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m12_ancient_boat_in_samsara",
    "category": "side_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "轮回海中的古舟",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_12_07_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m12_truncated_history",
    "category": "side_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "被截断的历史",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_12_08_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m12_sage_scripture_legacy",
    "category": "side_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "先贤遗留道卷",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_12_09_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m12_undying_lantern",
    "category": "hidden_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "不曾熄灭的灯火",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_12_10_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m12_stele_beyond_time",
    "category": "hidden_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "时间之外的碑文",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_12_11_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m12_echo_at_samsara_end",
    "category": "hidden_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "轮回尽头的回声",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_12_12_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 3
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m12_echo_confluence",
    "category": "repeat_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "纪元残响汇流处",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_12_13_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m12_samsara_law_stratum",
    "category": "repeat_node",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "轮回法则沉积层",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_12_14_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m13_huang_solitary_projection",
    "category": "legacy_existing_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "史诗投影·荒天帝独战八大始祖",
    "legacyExisting": true,
    "inNewBudget": false,
    "activationStage": "LEGACY_ACTIVE",
    "copper": 1500000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_sage_huang_mark",
      "flag_v12_m13_huang_viewed"
    ],
    "mergedPuzzleId": null,
    "items": []
  },
  {
    "settlementSourceId": "node_v12_m13_eternal_sword_marks",
    "category": "main_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "万古剑痕",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_13_02_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m13_ancestor_force_infection_zone",
    "category": "main_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "始祖残力侵染区",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_13_03_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m13_tahua_dao_shadow_terrace",
    "category": "main_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "他化道影台",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_13_04_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m13_origin_sever_deduction_array",
    "category": "main_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "断源推演古阵",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 4000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 2000000,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_13_05_done",
      "flag_v12_c03_puz_p04_cleared",
      "flag_v12_c03_revival_prep_r4"
    ],
    "mergedPuzzleId": "puz_v12_m13_origin_sever_deduction_array",
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 2
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m13_huang_emperor_final_echo",
    "category": "main_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "荒帝遗音",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_13_06_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m13_broken_time_river",
    "category": "side_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "断裂的岁月长河",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_13_07_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m13_infinite_sword_intent_depths",
    "category": "side_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "无尽剑意深处",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_13_08_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m13_unfinished_origin_deduction",
    "category": "side_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "未完成的断源推演",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_13_09_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m13_eternity_watching_stele",
    "category": "side_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "守望万古的石碑",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_13_10_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m13_tahua_eternity_afterimage",
    "category": "hidden_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "他化万古残影",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_13_11_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 3
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m13_ancestor_retreat_mark",
    "category": "hidden_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "始祖退却之痕",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_13_12_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m13_silent_solitary_walker",
    "category": "hidden_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "无声的独行者",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_13_13_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 3
      },
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m13_huang_battle_mark_aftermath",
    "category": "repeat_node",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "荒帝战痕余韵",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_13_14_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_grey_fog_wood",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m14_ominous_infection_border",
    "category": "main_node",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "不祥侵染边界",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_14_01_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m14_isolation_sampling",
    "category": "legacy_existing_node",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "高浓原初碎片隔离采样",
    "legacyExisting": true,
    "inNewBudget": false,
    "activationStage": "LEGACY_ACTIVE",
    "copper": 1500000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 2,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_m14_l2_sampled"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 2
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m14_nine_nether_kill_zone",
    "category": "main_node",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "九幽杀域",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_14_03_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m14_myriad_seal_platform",
    "category": "main_node",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "万法镇封台",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_14_04_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m14_deserted_purify_camp",
    "category": "side_node",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "废弃净蚀营地",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_14_05_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m14_runaway_primordial_sample",
    "category": "side_node",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "失控的原初样本",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_14_06_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m14_dao_pattern_in_depths",
    "category": "side_node",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "侵染深处的道纹",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_14_07_done",
      "flag_v12_c03_prep_fiend_01_nine_nether"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m14_untainted_crystal_core",
    "category": "hidden_node",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "未被污染的晶核",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 1,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_14_08_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m14_primordial_anomaly_record",
    "category": "hidden_node",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "原初物质异常记录",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_14_09_done",
      "flag_v12_c03_prep_fiend_02_god_stone"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m14_isolation_sampling_station",
    "category": "repeat_node",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "隔离采样区",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_14_10_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m14_purify_spirit_herb_patch",
    "category": "repeat_node",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "净蚀灵植群",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_14_11_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m14_ominous_crystal_stratum",
    "category": "repeat_node",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "不祥结晶沉积层",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_14_12_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m15_fiend_dao_analysis",
    "category": "legacy_existing_node",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "十凶堕化道坛解析",
    "legacyExisting": true,
    "inNewBudget": false,
    "activationStage": "LEGACY_ACTIVE",
    "copper": 1500000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_m15_fiends_analyzed"
    ],
    "mergedPuzzleId": null,
    "items": []
  },
  {
    "settlementSourceId": "node_v12_m15_extreme_star_collapse_altar",
    "category": "main_node",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "极力崩星道坛",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_15_02_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m15_yin_yang_rotation_altar",
    "category": "main_node",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "阴阳轮转道坛",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_15_03_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m15_decaying_dragon_might_altar",
    "category": "main_node",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "腐朽龙威道坛",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_15_04_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m15_black_flame_nirvana_altar",
    "category": "main_node",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "黑炎涅槃道坛",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_15_05_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m15_ultimate_strength_stele",
    "category": "side_node",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "力之极境残碑",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_15_06_done",
      "flag_v12_c03_prep_fiend_03_horned_ant"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m15_yin_yang_reversal_array",
    "category": "side_node",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "阴阳逆转古阵",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 3500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 2000000,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_15_07_done",
      "flag_v12_c03_puz_p06_cleared",
      "flag_v12_c03_prep_fiend_04_kunpeng"
    ],
    "mergedPuzzleId": "puz_v12_m15_yin_yang_reversal_array",
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 2
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m15_true_dragon_undying_scale",
    "category": "side_node",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "真龙不灭鳞",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_15_08_done",
      "flag_v12_c03_prep_fiend_05_true_dragon"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m15_nirvana_ancient_nest",
    "category": "side_node",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "涅槃古巢",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 3500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 2000000,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_15_09_done",
      "flag_v12_c03_puz_p07_cleared",
      "flag_v12_c03_prep_fiend_06_phoenix"
    ],
    "mergedPuzzleId": "puz_v12_m15_dragon_phoenix_resonance",
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 2
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m15_untainted_bloodline_mark",
    "category": "hidden_node",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "未被侵染的血脉印记",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 1,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_15_10_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "pill_v12_clear_origin_elixir",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m15_true_purpose_of_altars",
    "category": "hidden_node",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "堕化道坛的真正用途",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_15_11_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m15_ten_fiends_dao_residue",
    "category": "repeat_node",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "十凶道则残力",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_15_12_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m15_corrupted_bloodline_stratum",
    "category": "repeat_node",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "堕化血脉沉积层",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_15_13_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m16_anlan_mist_record",
    "category": "legacy_existing_node",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "封存安澜投雾转化档案",
    "legacyExisting": true,
    "inNewBudget": false,
    "activationStage": "LEGACY_ACTIVE",
    "copper": 1500000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_m16_anlan_archived"
    ],
    "mergedPuzzleId": null,
    "items": []
  },
  {
    "settlementSourceId": "node_v12_m16_reverse_auspice_thunder_altar",
    "category": "main_node",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "逆瑞寂雷双坛",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_16_02_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m16_time_severing_dao_altar",
    "category": "main_node",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "光阴斩道双坛",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 4000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 2000000,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_16_03_done",
      "flag_v12_c03_puz_p08_cleared"
    ],
    "mergedPuzzleId": "puz_v12_m16_time_silence_deduction",
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 2
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m16_crimson_spear_immortal_platform",
    "category": "main_node",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "赤锋不朽战台",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_16_04_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m16_jidao_severing_peak",
    "category": "main_node",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "祭道断界之巅",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 4000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 2000000,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_16_05_done",
      "flag_v12_c03_puz_p09_cleared"
    ],
    "mergedPuzzleId": "puz_v12_m16_jidao_severing_array",
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 2
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m16_source_of_auspice_reversal",
    "category": "side_node",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "祥瑞逆转之源",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_16_06_done",
      "flag_v12_c03_prep_fiend_07_qilin"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m16_silent_lightning_ruin_array",
    "category": "side_node",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "寂灭雷劫残阵",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_16_07_done",
      "flag_v12_c03_prep_fiend_08_thunder_emperor"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m16_broken_time_marks",
    "category": "side_node",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "破碎的光阴刻痕",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_16_08_done",
      "flag_v12_c03_prep_fiend_09_gu"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m16_nine_leaf_sword_stele",
    "category": "side_node",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "九叶剑意遗碑",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 1,
    "l2Qty": 1,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_16_09_done",
      "flag_v12_c03_prep_fiend_10_nine_leaf_grass"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 1
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m16_crack_in_undying_shield",
    "category": "hidden_node",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "不朽盾的裂痕",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 1,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_16_10_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "pill_v12_clear_origin_elixir",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m16_price_of_jidao_path",
    "category": "hidden_node",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "祭道之路的代价",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 2000000,
    "bucketNodeCopper": 2000000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 1,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_16_11_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      },
      {
        "itemId": "pill_v12_clear_origin_elixir",
        "qty": 1
      },
      {
        "itemId": "mat_v12_primordial_l2_sample",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m16_jidao_severing_primordial_source",
    "category": "repeat_node",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "断界原初残源",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_16_12_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "node_v12_m16_jidao_law_stratum",
    "category": "repeat_node",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "祭道法则沉积层",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 1500000,
    "bucketNodeCopper": 1500000,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_16_13_done"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m10_unreturned_warden",
    "category": "side_quest",
    "mapId": "xii_m10_grey_fog_border",
    "name": "未归的巡守者",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "relicId": "relic_xii_c03_01_nameless_warden_token",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s01_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "pill_v12_clear_origin_elixir",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m10_fog_obsession",
    "category": "side_quest",
    "mapId": "xii_m10_grey_fog_border",
    "name": "灰雾中的旧日执念",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "relicId": "relic_xii_c03_02_fog_memory_crystal",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s02_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "pill_v12_clear_origin_elixir",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m11_forgotten_civilization",
    "category": "side_quest",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "被遗忘的文明",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "relicId": "relic_xii_c03_03_eternal_civ_scroll",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s03_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "pill_v12_clear_origin_elixir",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m11_last_banner",
    "category": "side_quest",
    "mapId": "xii_m11_eternal_sacrifice_war_plain",
    "name": "最后一面战旗",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "relicId": "relic_xii_c03_04_undying_war_banner",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s04_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "pill_v12_clear_origin_elixir",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m12_samsara_traveler",
    "category": "side_quest",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "轮回海中的旅人",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "relicId": "relic_xii_c03_05_epoch_boat_shard",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s05_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "pill_v12_clear_origin_elixir",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m12_undying_epoch_lamp",
    "category": "side_quest",
    "mapId": "xii_m12_era_samsara_sea",
    "name": "不曾熄灭的纪元",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-A",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "relicId": "relic_xii_c03_06_eternal_lantern_wick",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s06_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "pill_v12_clear_origin_elixir",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m13_eternal_sole_walker",
    "category": "side_quest",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "独战万古",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "relicId": "relic_xii_c03_07_huang_battle_mark_rubbing",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s07_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "pill_v12_clear_origin_elixir",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m13_unfinished_origin_way",
    "category": "side_quest",
    "mapId": "xii_m13_huang_solitary_battle_ruins",
    "name": "未完成的断源之路",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": "pill_v12_clear_origin_elixir",
    "pillQty": 1,
    "relicId": "relic_xii_c03_08_origin_sever_deduction_scroll",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s08_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "pill_v12_clear_origin_elixir",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m14_purifier_last_wish",
    "category": "side_quest",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "净蚀者的遗愿",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "relicId": "relic_xii_c03_09_clear_origin_jade",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s09_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 3
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m14_primordial_mystery",
    "category": "side_quest",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "原初物质之谜",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "relicId": "relic_xii_c03_10_sealed_primordial_crystal",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s10_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 3
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m15_extreme_yin_yang",
    "category": "side_quest",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "极力与阴阳",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "relicId": "relic_xii_c03_11_extreme_dual_dao_seal",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s11_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 3
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m15_dragon_phoenix_secret",
    "category": "side_quest",
    "mapId": "xii_m15_ten_fiends_corruption_domain",
    "name": "龙凤不灭之秘",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "relicId": "relic_xii_c03_12_dragon_phoenix_nirvana_mark",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s12_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 3
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m16_time_silence",
    "category": "side_quest",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "光阴与寂灭",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "relicId": "relic_xii_c03_13_eternal_time_engraving",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s13_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 3
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "q_v12_side_m16_jidao_severing_proof",
    "category": "side_quest",
    "mapId": "xii_m16_jidao_severed_mountain",
    "name": "祭道断界之证",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 3000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 3000000,
    "bucketAchievementCopper": 0,
    "l1Qty": 3,
    "l2Qty": 0,
    "pillId": "pill_v12_pure_lotus_dew",
    "pillQty": 1,
    "relicId": "relic_xii_c03_14_undying_severing_stele",
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_s14_claimed"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 3
      },
      {
        "itemId": "pill_v12_pure_lotus_dew",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "puz_v12_m14_primordial_isolation_array",
    "category": "puzzle",
    "mapId": "xii_m14_ominous_infection_plain",
    "name": "原初物质隔离阵",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-B",
    "copper": 2000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 2000000,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 0,
    "l1Qty": 2,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_puz_p05_cleared"
    ],
    "mergedPuzzleId": null,
    "items": [
      {
        "itemId": "mat_v12_primordial_l1_fragment",
        "qty": 2
      },
      {
        "itemId": "mat_v12_fiend_bone_shard",
        "qty": 2
      },
      {
        "itemId": "herb_v12_soul_calming_grass",
        "qty": 1
      }
    ]
  },
  {
    "settlementSourceId": "ach_v12_c03_epoch_all_sacrificed",
    "category": "collection_achievement",
    "mapId": "",
    "name": "万古皆祭",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 8000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 8000000,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": "title_v12_c03_eternal_witness",
    "flagRewards": [
      "flag_v12_c03_ach_v12_c03_epoch_all_sacrificed_rewarded"
    ],
    "mergedPuzzleId": null,
    "items": []
  },
  {
    "settlementSourceId": "ach_v12_c03_dao_unyielding",
    "category": "collection_achievement",
    "mapId": "",
    "name": "大道不屈",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 10000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 10000000,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": "title_v12_c03_severing_seeker",
    "flagRewards": [
      "flag_v12_c03_ach_v12_c03_dao_unyielding_rewarded"
    ],
    "mergedPuzzleId": null,
    "items": []
  },
  {
    "settlementSourceId": "ach_v12_c03_eternal_severing_record",
    "category": "collection_achievement",
    "mapId": "",
    "name": "万古断界录",
    "legacyExisting": false,
    "inNewBudget": true,
    "activationStage": "IMPL-C",
    "copper": 12000000,
    "bucketNodeCopper": 0,
    "bucketPuzzleCopper": 0,
    "bucketQuestCopper": 0,
    "bucketAchievementCopper": 12000000,
    "l1Qty": 0,
    "l2Qty": 0,
    "pillId": null,
    "pillQty": 0,
    "relicId": null,
    "titleId": null,
    "flagRewards": [
      "flag_v12_c03_ach_v12_c03_eternal_severing_record_rewarded"
    ],
    "mergedPuzzleId": null,
    "items": []
  }
];

export const VOLUME12_C03_BUDGET_SUMMARY = {
  totalNewCopperBudget: 236000000,
  buckets: {"node":146000000,"puzzle":18000000,"quest":42000000,"achievement":30000000},
  legacyCopperPreserved: 10500000,
  newBudgetL1: 141,
  newBudgetL2: 14,
  newBudgetPills: 24,
  relicsFromSideQuests: 14,
  uniqueCounts: {"nodes":90,"puzzles":9,"stages":32,"sideQuests":14,"hiddenEvents":16,"relics":14,"achievements":3,"titles":2,"repeatNodes":14,"ledgerRows":108},
} as const;

export const VOLUME12_C03_ANCESTOR_REMNANT_SHADOW_SPEC = {
  id: "v12_boss_ancestor_remnant_shadow",
  name: "始祖残力道影",
  title: "第四篇·荒帝遗址道影（始祖残力凝形）",
  tier: "boss",
  mapId: "xii_m13_huang_solitary_battle_ruins",
  minAuthority: "P2",
  level: 337,
  hp: 2.1e+26,
  atk: 7.4e+24,
  def: 4.4e+24,
  attackSpeed: 1.25,
  hitRate: 0.99,
  dodgeRate: 0.26,
  ignoreDefRate: 0.56,
  ignoreDodgeRate: 0.52,
  critDmgReduction: 0.58,
  respawnSec: 2400,
  effectiveRespawnSec: 3600,
  revivalClassId: "revival_class_04_ancestor_shadow",
  bossCategory: "xiandi",
  v12BossCategory: null,
  bossRealmLabel: "高原外围 · 始祖残力道影",
  element: "earth",
  xpReward: 450000000000000000000,
  cultivationReward: 9e+21,
  copperReward: [38000000,58000000] as readonly [number, number],
  spiritStoneChance: 1,
  drops: [{"itemId":"mat_v12_grey_fog_wood","chance":1,"minQty":5,"maxQty":9},{"itemId":"mat_v12_primordial_l1_fragment","chance":1,"minQty":2,"maxQty":4},{"itemId":"pill_v12_clear_origin_elixir","chance":0.75,"minQty":1,"maxQty":1}],
  onDefeatPlotFlags: [] as readonly string[],
  v12MechanismTag: "外围有限复生 · 始祖残力重凝（第4类：1次复生/35%HP/1.5s重凝）",
  description: "荒帝独战遗址中由始祖残余力量凝聚而成的道影，并非十大始祖本体，战败后可依灰雾短暂重凝一次。",
  modId: "perfect_zhetian" as ModPackId,
  isV12PlateauEntity: true,
  ancestorIsolation: {"countsAsAncestor":false,"countsForTenAncestorsKill":false,"countsForPermanentOriginShatter":false,"countsForEndgameAuthority":false,"excludeFromAncestorsTracker":true,"note":"不属于十大始祖本体，不计入十祖击杀、永久破源及终局权限。"},
  dropConstraints: {"forbidsL2Sample":true,"forbidsNewExclusiveMaterials":true,"doesNotExceedFrozenOneTimeBudget":true},
  activationStage: 'IMPL-B' as Volume12C03ActivationStage,
} as const;

// Canonical ID lookup maps (read-only O(1) resolution)
export const VOLUME12_C03_NODE_MAP: Readonly<Record<string, Volume12C03NodeConfig>> =
  Object.fromEntries(VOLUME12_C03_NODES.map((n) => [n.nodeId, n]));
export const VOLUME12_C03_MAIN_QUEST_MAP: Readonly<Record<string, Volume12C03MainQuestConfig>> =
  Object.fromEntries(VOLUME12_C03_MAIN_QUESTS.map((q) => [q.questId, q]));
export const VOLUME12_C03_SIDE_QUEST_MAP: Readonly<Record<string, Volume12C03SideQuestConfig>> =
  Object.fromEntries(VOLUME12_C03_SIDE_QUESTS.map((q) => [q.questId, q]));
export const VOLUME12_C03_PUZZLE_MAP: Readonly<Record<string, Volume12C03PuzzleConfig>> =
  Object.fromEntries(VOLUME12_C03_PUZZLES.map((p) => [p.puzzleId, p]));
export const VOLUME12_C03_HIDDEN_EVENT_MAP: Readonly<Record<string, Volume12C03HiddenEventConfig>> =
  Object.fromEntries(VOLUME12_C03_HIDDEN_EVENTS.map((e) => [e.eventId, e]));
export const VOLUME12_C03_REPEAT_NODE_MAP: Readonly<Record<string, Volume12C03RepeatNodeConfig>> =
  Object.fromEntries(VOLUME12_C03_REPEAT_NODES.map((r) => [r.nodeId, r]));
export const VOLUME12_C03_REVIVAL_CLASS_MAP: Readonly<Record<string, Volume12C03RevivalClassConfig>> =
  Object.fromEntries(VOLUME12_C03_REVIVAL_CLASSES.map((c) => [c.monsterId, c]));
export const VOLUME12_C03_TEN_FIEND_MAP: Readonly<Record<string, Volume12C03TenFiendMechanismConfig>> =
  Object.fromEntries(VOLUME12_C03_TEN_FIENDS_MECHANISMS.map((f) => [f.monsterId, f]));
export const VOLUME12_C03_ANLAN_MAP: Readonly<Record<string, Volume12C03AnlanMechanismConfig>> =
  Object.fromEntries(VOLUME12_C03_ANLAN_MECHANISMS.map((b) => [b.monsterId, b]));
export const VOLUME12_C03_RELIC_MAP: Readonly<Record<string, Volume12C03RelicConfig>> =
  Object.fromEntries(VOLUME12_C03_RELICS.map((r) => [r.relicId, r]));
export const VOLUME12_C03_ACHIEVEMENT_MAP: Readonly<Record<string, Volume12C03AchievementConfig>> =
  Object.fromEntries(VOLUME12_C03_ACHIEVEMENTS.map((a) => [a.achievementId, a]));
export const VOLUME12_C03_TITLE_MAP: Readonly<Record<string, Volume12C03TitleConfig>> =
  Object.fromEntries(VOLUME12_C03_TITLES.map((t) => [t.titleId, t]));
export const VOLUME12_C03_REWARD_LEDGER_MAP: Readonly<Record<string, Volume12C03RewardLedgerRow>> =
  Object.fromEntries(VOLUME12_C03_REWARD_LEDGER.map((r) => [r.settlementSourceId, r]));
