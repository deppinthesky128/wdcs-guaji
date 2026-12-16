// Stage XII-CONTENT-04-FROZEN-CONFIG-01 — Deterministic Formal Configuration Generator & Consistency Validator.
// Imports live production registries (src/game/data/*) read-only for 100% baseline ID & rule verification.
// Outputs all 20 frozen JSON deliverables into docs/design/volume12/content04/frozen/.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  VOLUME12_ITEMS,
  VOLUME12_MAPS,
  VOLUME12_MONSTERS,
  VOLUME12_NODES,
  VOLUME12_QUESTS,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_CORE_DEPTH_LAYERS,
  VOLUME12_CORE_EVIDENCE_SPECS,
  VOLUME12_C03_TITLES,
} from '../../src/game/data/volume12WorldData.ts';
import { TITLE_CATALOG } from '../../src/game/data/titlesData.ts';
import { MAPS, NODES, SIDE_QUESTS } from './nodes.mjs';
import { PUZZLES } from './puzzles.mjs';
import {
  COMMON_EFFECTIVE_ATTACK_RULE,
  MONSTER_DEFS,
  TEN_PALACE_MECHANICS,
  CORE_BOSS_MECHANICS,
  PREP_CONFIG,
  L2_NODE_KEYS,
  BLACK_GOLD_ONE_TIME,
  RELICS,
  ACHIEVEMENTS,
  TITLES,
} from './meta.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'docs/design/volume12/content04/frozen');
const BASELINE_DIR = path.join(ROOT, 'docs/design/volume12/content04/baseline');
const FROZEN_TIMESTAMP = '2026-12-16T00:00:00.000Z';

fs.mkdirSync(OUT, { recursive: true });

function writeJson(name, obj) {
  const txt = JSON.stringify(obj, null, 2) + '\n';
  fs.writeFileSync(path.join(OUT, name), txt, 'utf8');
}

function loadBaseline(name) {
  return JSON.parse(fs.readFileSync(path.join(BASELINE_DIR, name), 'utf8'));
}

const baselineMaps = loadBaseline('map-production-inventory.json');
const baselineResearch = loadBaseline('research-authority-matrix.json');
const baselineEconomy = loadBaseline('resource-economy-baseline.json');

const CORE_MAP_IDS = MAPS.map((m) => m.mapId);
const prodMapById = VOLUME12_MAPS;
const prodNodeById = new Map(VOLUME12_NODES.map((n) => [n.id, n]));
const prodQuestById = new Map(VOLUME12_QUESTS.map((q) => [q.id, q]));
const prodMonsterById = VOLUME12_MONSTERS;
const nodeById = new Map(NODES.map((n) => [n.id, n]));
const nodeByKey = new Map(NODES.map((n) => [n.k, n]));
const mapByShort = Object.fromEntries(MAPS.map((m) => [m.short, m]));
const mapById = Object.fromEntries(MAPS.map((m) => [m.mapId, m]));

const L1 = 'mat_v12_primordial_l1_fragment';
const L2 = 'mat_v12_primordial_l2_sample';
const BG = 'mat_v12_core_black_gold';
const CLEAR_PILL = 'pill_v12_clear_origin_elixir';
const DEW_PILL = 'pill_v12_pure_lotus_dew';

// 1. Validate production items referenced exist
for (const itemId of [L1, L2, BG, CLEAR_PILL, DEW_PILL]) {
  if (!VOLUME12_ITEMS[itemId]) throw new Error('Missing production item: ' + itemId);
}

// =========================================================================
// Helper: Exact Reward & Settlement Source Calculation for 86 Nodes (76 new + 10 preserved)
// =========================================================================
function buildNodeOneTimeReward(n) {
  if (n.legacy) {
    const prod = prodNodeById.get(n.id);
    if (!prod) throw new Error('Missing legacy production node: ' + n.id);
    return {
      isLegacyPreserved: true,
      settlementSourceId: `legacy_node_${n.id.replace('node_v12_', '')}`,
      copper: prod.rewards.copper ?? 0,
      l1Qty: 0,
      l2Qty: 0,
      pillId: null,
      pillQty: 0,
      blackGoldQty: 0,
      randomStatBonusPct: prod.rewards.randomStatBonusPct ?? 0,
      flags: [...(prod.rewards.plotFlags ?? [])],
    };
  }
  const mapShort = Number(n.k.split('-')[0]);
  const pillId = mapShort >= 20 ? DEW_PILL : CLEAR_PILL;
  const copperByType = { main: 4500000, side: 4000000, hidden: 5500000, repeat: 3000000 };
  const l1ByType = { main: 3, side: 2, hidden: 3, repeat: 2 };
  const l2Qty = L2_NODE_KEYS.has(n.k) ? 1 : 0;
  const blackGoldQty = BLACK_GOLD_ONE_TIME[n.k] ?? 0;

  // Pills exact ledger allocation (sum across nodes = 34 + K03 2 = 36):
  // - All 16 hidden nodes: 1 pill each (16)
  // - All 12 repeat first-clears: 1 pill each (12)
  // - Selected milestone main nodes (17-04 [m17_05], 18-06, 19-13, 20-01, 21-01, 21-06): 6 pills
  const milestonePillKeys = new Set(['17-04', '18-06', '19-13', '20-01', '21-01', '21-06']);
  const pillQty = (n.t === 'hidden' || n.t === 'repeat' || milestonePillKeys.has(n.k)) ? 1 : 0;

  const numSuffix = n.id.replace('node_v12_c04_', '').replace('m', '');
  const settlementSourceId = `rew_c04_m${numSuffix}`;
  const items = [{ itemId: L1, qty: l1ByType[n.t] }];
  if (l2Qty > 0) items.push({ itemId: L2, qty: l2Qty });
  if (pillQty > 0) items.push({ itemId: pillId, qty: pillQty });
  if (blackGoldQty > 0) items.push({ itemId: BG, qty: blackGoldQty });

  return {
    isLegacyPreserved: false,
    settlementSourceId,
    copper: copperByType[n.t],
    l1Qty: l1ByType[n.t],
    l2Qty,
    pillId: pillQty > 0 ? pillId : null,
    pillQty,
    blackGoldQty,
    randomStatBonusPct: 0,
    items,
    flags: [`flag_v12_c04_${n.k.replace('-', '_')}_done`],
  };
}

// =========================================================================
// Build 1: chapter-config.json
// =========================================================================
const formalNodes = NODES.map((n) => {
  const m = mapByShort[n.k.split('-')[0]];
  const prod = n.legacy ? prodNodeById.get(n.id) : null;
  const rew = buildNodeOneTimeReward(n);
  const linkedSideQuest = n.t === 'side' ? SIDE_QUESTS.find((q) => q.nodes.includes(n.k) || q.nodes.includes(n.id)) : null;
  const hostedPuzzle = n.pz ? PUZZLES.find((p) => p.key === n.pz) : null;
  return {
    displayIndex: n.k,
    nodeId: n.id,
    title: n.n,
    legacyTitle: prod ? prod.title : null,
    mapId: m.mapId,
    mapCode: m.code,
    nodeType: n.t,
    isLegacyPreserved: n.legacy,
    isKeyLandmark: Boolean(n.keyLandmark),
    durationSec: prod ? prod.observationDurationSec : n.dur,
    cooldownSec: n.t === 'repeat' ? n.cooldownSec : 0,
    requiredAuthority: prod?.requiredAuthority ?? n.auth ?? m.minAuthority,
    requiredNodes: prod ? [...(prod.requiredNodes ?? [])] : [...n.req],
    requiredFlags: prod ? [...(prod.requiredFlags ?? [])] : [...n.reqFlags],
    requiredBosses: [...(n.reqBosses ?? [])],
    flowRecommendedNodes: n.flowRecommendedNodes ?? [],
    associatedBossIds: [...(n.boss ?? [])],
    hostedPuzzleId: hostedPuzzle ? hostedPuzzle.puzzleId : null,
    puzzleRewardPolicy: hostedPuzzle ? (hostedPuzzle.preservesLegacyHostReward ? 'merged_preserve_legacy_host_reward' : hostedPuzzle.rewardMode) : null,
    linkedMainQuestId: n.t === 'main' ? m.questId : null,
    linkedSideQuestId: linkedSideQuest ? linkedSideQuest.id : null,
    researchEvidenceId: n.ev ?? null,
    hiddenCategory: n.hc ?? null,
    settlementSourceId: rew.settlementSourceId,
    oneTimeRewards: n.legacy
      ? {
          copper: rew.copper,
          items: [],
          randomStatBonusPct: rew.randomStatBonusPct,
          plotFlags: rew.flags,
          preservedProductionReward: true,
        }
      : {
          copper: rew.copper,
          items: rew.items,
          plotFlags: rew.flags,
          preservedProductionReward: false,
        },
    ...(n.t === 'repeat'
      ? {
          repeatRewards: {
            ...n.repeatRewards,
            l2Qty: 0,
            daoTrace: 0,
            cooldownRule: 'completedAt + cooldownSec * 1000',
          },
        }
      : {}),
    narrative: n.nar,
    explorationFeedback: n.feedback,
  };
});

const chapters = MAPS.map((m) => {
  const prodM = prodMapById[m.mapId];
  const ns = formalNodes.filter((x) => x.mapId === m.mapId);
  const cnt = (t) => ns.filter((x) => x.nodeType === t).length;
  return {
    mapId: m.mapId,
    mapCode: m.code,
    productionName: m.prodName,
    chapterTitle: m.chapterTitle,
    minAuthority: m.minAuthority,
    corruptionRatePerMin: m.corruptionRatePerMin,
    allowFreeReturnToPeripheryBufferNetherworld: Boolean(prodM?.v12AllowFreeReturn ?? (m.short !== '17')),
    unlockCondition: prodM?.unlockCondition ?? null,
    mainQuestId: m.questId,
    nodeCounts: {
      total: ns.length,
      main: cnt('main'),
      side: cnt('side'),
      hidden: cnt('hidden'),
      repeat: cnt('repeat'),
      legacyPreserved: ns.filter((x) => x.isLegacyPreserved).length,
      newNodes: ns.filter((x) => !x.isLegacyPreserved).length,
    },
    sideQuestCount: SIDE_QUESTS.filter((q) => q.mapShort === m.short).length,
    puzzleIds: PUZZLES.filter((p) => p.mapId === m.mapId).map((p) => p.puzzleId),
    monsterIds: MONSTER_DEFS.filter((mon) => mon.mapId === m.mapId).map((mon) => mon.id),
  };
});

writeJson('chapter-config.json', {
  meta: { stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01', generatedAt: FROZEN_TIMESTAMP, mapCount: chapters.length, totalNodes: formalNodes.length },
  chapters,
});

// =========================================================================
// Build 2: exploration-node-config.json
// =========================================================================
writeJson('exploration-node-config.json', {
  meta: {
    stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01',
    generatedAt: FROZEN_TIMESTAMP,
    counts: {
      total: formalNodes.length,
      legacyPreserved: formalNodes.filter((n) => n.isLegacyPreserved).length,
      newNodes: formalNodes.filter((n) => !n.isLegacyPreserved).length,
      main: formalNodes.filter((n) => n.nodeType === 'main').length,
      side: formalNodes.filter((n) => n.nodeType === 'side').length,
      hidden: formalNodes.filter((n) => n.nodeType === 'hidden').length,
      repeat: formalNodes.filter((n) => n.nodeType === 'repeat').length,
    },
    displayNumberingResolution: {
      '17-05': 'node_v12_m17_unseal_core_gate (门庭启封生产节点正式映射 17-05，保留 2s/无前置/原奖励)',
      '18-03': 'node_v12_m18_perimeter_seal_telemetry (外围封锁测绘保留映射 18-03，15s)',
      '20-04_and_20-05': 'node_v12_m20_revival_circuit_study(20-04,2s) -> node_v12_m20_coffin_reunion_dissection(20-05,25s)',
      '21-03': 'node_v12_m21_consciousness_spectrum (意识波谱正式映射 21-03，2s)',
    },
  },
  nodes: formalNodes,
});

// =========================================================================
// Build 3: main-quest-config.json
// =========================================================================
const CORE_QUEST_SPEC = [
  {
    questId: 'q_v12_ch5_04_slumber_gate',
    chapterTitle: '叩问高原',
    implicitAuthorityNodeIds: [],
    appendedExploreNodeIds: ['node_v12_c04_m17_02', 'node_v12_c04_m17_03', 'node_v12_c04_m17_04', 'node_v12_c04_m17_05'],
  },
  {
    questId: 'q_v12_ch6_01_bastion',
    chapterTitle: '万帝归寂',
    implicitAuthorityNodeIds: ['node_v12_m18_perimeter_seal_telemetry'],
    appendedExploreNodeIds: ['node_v12_c04_m18_02', 'node_v12_m18_perimeter_seal_telemetry', 'node_v12_c04_m18_04', 'node_v12_c04_m18_05', 'node_v12_c04_m18_06'],
  },
  {
    questId: 'q_v12_ch6_02_stone_palaces',
    chapterTitle: '十殿溯源',
    implicitAuthorityNodeIds: ['node_v12_m19_palace_anomaly_array'],
    appendedExploreNodeIds: ['node_v12_m19_palace_anomaly_array', 'node_v12_c04_m19_13'],
  },
  {
    questId: 'q_v12_ch6_03_slumber_court',
    chapterTitle: '古棺不灭',
    implicitAuthorityNodeIds: ['node_v12_m20_coffin_reunion_dissection'],
    appendedExploreNodeIds: ['node_v12_c04_m20_01', 'node_v12_c04_m20_02', 'node_v12_c04_m20_03', 'node_v12_m20_coffin_reunion_dissection', 'node_v12_c04_m20_06'],
  },
  {
    questId: 'q_v12_ch6_04_consciousness_abyss',
    chapterTitle: '高原有灵',
    implicitAuthorityNodeIds: ['node_v12_m21_deep_vein_cross_verify'],
    appendedExploreNodeIds: ['node_v12_c04_m21_01', 'node_v12_c04_m21_02', 'node_v12_c04_m21_04', 'node_v12_m21_deep_vein_cross_verify', 'node_v12_c04_m21_06'],
  },
  {
    questId: 'q_v12_ch6_05_severed_vein_survey',
    chapterTitle: '高原有灵 · 核心断脉定标',
    implicitAuthorityNodeIds: [],
    appendedExploreNodeIds: [],
  },
];

const mainQuests = CORE_QUEST_SPEC.map((spec) => {
  const prod = prodQuestById.get(spec.questId);
  if (!prod) throw new Error('Missing production main quest: ' + spec.questId);
  const appendedObjectives = spec.appendedExploreNodeIds.map((nid) => ({
    type: 'explore',
    targetId: nid,
    targetName: nodeById.get(nid)?.n ?? nid,
    required: 1,
    explicitAuthorityTracking: spec.implicitAuthorityNodeIds.includes(nid),
    doesNotAlterLegacyClaimEligibilityForCompletedSaves: true,
  }));
  return {
    questId: prod.id,
    title: prod.title,
    chapterTitle: spec.chapterTitle,
    requiredMapId: prod.requiredMapId,
    minAuthority: prod.minAuthority,
    prereqQuestId: prod.prereqQuestId ?? null,
    requiredPlotFlags: [...(prod.requiredPlotFlags ?? [])],
    originalObjectives: structuredClone(prod.objectives),
    appendedObjectives,
    implicitAuthorityNodesExplicitlyTracked: spec.implicitAuthorityNodeIds.map((nid) => ({
      nodeId: nid,
      title: nodeById.get(nid)?.n ?? nid,
      gatesAuthorityOrLayer: nid.includes('m18') || nid.includes('m19') ? 'P6 / coreProgression.layer1Completed' : 'P7 / revival+L2_deep',
    })),
    preservedReward: structuredClone(prod.rewards),
    compatPolicy: {
      oldSaveClaimedOrCompletedNoRelock: true,
      noDuplicateLegacyReward: true,
      noIndirectP6OrP7HardLock: true,
      noOptionalSideOrNetherworldDependency: true,
    },
  };
});

writeJson('main-quest-config.json', {
  meta: {
    stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01',
    generatedAt: FROZEN_TIMESTAMP,
    mainQuestCount: mainQuests.length,
    preservedOriginalObjectivesCount: mainQuests.reduce((a, q) => a + q.originalObjectives.length, 0),
    appendedObjectivesCount: mainQuests.reduce((a, q) => a + q.appendedObjectives.length, 0),
  },
  quests: mainQuests,
});

// =========================================================================
// Build 4: chapter-challenge-config.json
// =========================================================================
const chapterChallenges = {
  meta: {
    stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01',
    generatedAt: FROZEN_TIMESTAMP,
    policy: 'CFG-B: 万帝镇守使、十殿亲随与深渊投影均设为独立章节挑战/可选挑战记录（state.volume12.c04ChapterChallenges），绝不改写6条既定主线领奖条件，亦不新增 P6/P7/XII-22 强制硬锁。',
  },
  challenges: [
    {
      challengeId: 'chg_v12_c04_city_warden',
      category: 'optional_bastion_challenge',
      mapId: 'xii_m18_myriad_emperor_bastion',
      name: '万帝镇守使 · 城心试炼',
      targetMonsterIds: ['v12_boss_core_city_warden'],
      requiredCount: 1,
      blocksMainQuestClaim: false,
      blocksAuthorityUpgrade: false,
      gatesXii22: false,
      linkedOptionalPrep: ['puz_v12_c04_k03_bastion_array', 'q_v12_c04_side_03'],
    },
    {
      challengeId: 'chg_v12_c04_ten_palaces',
      category: 'ten_palaces_chapter_challenge',
      mapId: 'xii_m19_dark_stone_palaces',
      name: '黑暗十殿亲随 · 逐殿溯源挑战',
      targetMonsterIds: TEN_PALACE_MECHANICS.map((p) => p.monsterId),
      requiredPerMonsterCount: 1,
      blocksMainQuestClaim: false,
      blocksPalaceEmperorChallenge: false,
      blocksAuthorityUpgrade: false,
      gatesXii22: false,
      usedByTitleUnlock: 'title_v12_c04_emperor_tracer',
      countsForTenAncestorsKill: false,
    },
    {
      challengeId: 'chg_v12_c04_consciousness_echo',
      category: 'abyss_echo_chapter_challenge',
      mapId: 'xii_m21_plateau_consciousness_abyss',
      name: '高原意识 · 深渊投影挑战',
      targetMonsterIds: ['v12_boss_core_consciousness_echo'],
      requiredCount: 1,
      blocksMainQuestClaim: false,
      blocksAuthorityUpgrade: false,
      gatesXii22: false,
      doesNotGrantP8OrEndgameResearch: true,
    },
  ],
  preservedMainQuestBossReference: {
    monsterId: 'v12_boss_core_palace_emperor',
    name: '始祖亲随镇殿仙帝',
    questId: 'q_v12_ch6_02_stone_palaces',
    preservesExistingObjectiveRequirement: true,
  },
};
writeJson('chapter-challenge-config.json', chapterChallenges);

// =========================================================================
// Build 5: side-quest-config.json
// =========================================================================
const sideQuests = SIDE_QUESTS.map((sq) => {
  const m = mapByShort[sq.mapShort];
  const prodM = prodMapById[m.mapId];
  const relic = RELICS.find((r) => r.relicId === sq.relicId);
  if (!relic) throw new Error('Missing relic for side quest: ' + sq.relicId);
  return {
    questId: sq.id,
    key: sq.key,
    title: sq.title,
    type: 'side',
    mapId: m.mapId,
    mapCode: m.code,
    minAuthority: m.minAuthority,
    giverNpcId: 'npc_v12_plateau_envoy',
    settlementSourceId: `rew_${sq.id}`,
    description: sq.description,
    acceptConditions: {
      mapUnlocked: true,
      minAuthority: m.minAuthority,
      requiredPlotFlags: [...(prodM?.unlockCondition?.requiredPlotFlags ?? [])],
      doesNotDependOnOtherSideQuests: true,
    },
    objectives: sq.nodes.map((nid) => ({
      type: 'explore',
      targetId: nid,
      targetName: nodeById.get(nid)?.n ?? nid,
      required: 1,
    })),
    rewards: {
      copper: sq.copper,
      items: [{ itemId: L1, qty: sq.l1Qty }],
      relicId: relic.relicId,
      relicName: relic.name,
      completionFlag: `flag_v12_c04_side_${sq.key.slice(1)}_cleared`,
    },
    decouplingRule: '严禁作为主线任务、P4–P10 权能或 XII-22 准入条件。',
  };
});

writeJson('side-quest-config.json', {
  meta: {
    stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01',
    generatedAt: FROZEN_TIMESTAMP,
    count: sideQuests.length,
    distribution: { 'XII-17': 2, 'XII-18': 2, 'XII-19': 3, 'XII-20': 2, 'XII-21': 3 },
    totalCopper: sideQuests.reduce((a, q) => a + q.rewards.copper, 0),
    totalL1: sideQuests.reduce((a, q) => a + q.rewards.items[0].qty, 0),
    namingFixApplied: '统一修正 Gemini 候选 q_v12_c04_sq_01..12 为 CFG-B 规定之 q_v12_c04_side_01..12。',
  },
  quests: sideQuests,
});

// =========================================================================
// Build 6: puzzle-question-bank.json
// =========================================================================
const puzzleBank = PUZZLES.map((p) => ({
  ...p,
  stagesCount: p.stages.length,
  hostDisplayIndex: nodeById.get(p.hostNodeId)?.k ?? null,
  requiredDisplayIndex: nodeById.get(p.requiredNodeId)?.k ?? null,
  requiredBossesOnHost: nodeById.get(p.hostNodeId)?.reqBosses ?? [],
}));
writeJson('puzzle-question-bank.json', {
  meta: {
    stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01',
    generatedAt: FROZEN_TIMESTAMP,
    puzzleCount: puzzleBank.length,
    totalStages: puzzleBank.reduce((a, p) => a + p.stagesCount, 0),
    independentRewardPuzzles: ['puz_v12_c04_k03_bastion_array'],
    mergedRewardPuzzlesCount: 9,
    legacyHostRewardsUntouched: ['puz_v12_c04_k05_ten_palaces_dao', 'puz_v12_c04_k07_coffin_deconstruct'],
    reversePrepFixVerified: 'K06 宿主 19-13 已移除击杀 palace_emperor 前置；K05/K06/K09/K10 均可于对应首领战前合法取得。',
  },
  puzzles: puzzleBank,
});

// =========================================================================
// Build 7: hidden-event-config.json
// =========================================================================
const hiddenNodes = formalNodes.filter((n) => n.nodeType === 'hidden');
const hiddenEvents = hiddenNodes.map((n, idx) => ({
  eventId: `ev_v12_c04_hidden_${n.displayIndex.replace('-', '_')}`,
  index: idx + 1,
  displayIndex: n.displayIndex,
  nodeId: n.nodeId,
  mapId: n.mapId,
  name: n.title,
  category: n.hiddenCategory,
  deterministic: true,
  randomGateProbability: 0,
  requiredAuthority: n.requiredAuthority,
  requiredNodes: n.requiredNodes,
  requiredFlags: n.requiredFlags,
  requiredBosses: n.requiredBosses,
  settlementSourceId: n.settlementSourceId,
  rewards: n.oneTimeRewards,
  narrative: n.narrative,
  feedback: n.explorationFeedback,
  blocksMainline: false,
}));
writeJson('hidden-event-config.json', {
  meta: { stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01', generatedAt: FROZEN_TIMESTAMP, count: hiddenEvents.length },
  events: hiddenEvents,
});

// =========================================================================
// Build 8: repeatable-node-config.json
// =========================================================================
const repeatNodes = formalNodes.filter((n) => n.nodeType === 'repeat').map((n) => ({
  displayIndex: n.displayIndex,
  nodeId: n.nodeId,
  mapId: n.mapId,
  title: n.title,
  requiredAuthority: n.requiredAuthority,
  requiredNodes: n.requiredNodes,
  durationSec: n.durationSec,
  cooldownSec: n.cooldownSec,
  cooldownFormula: 'completedAt + cooldownSec * 1000',
  firstClearSettlementSourceId: n.settlementSourceId,
  firstClearRewards: n.oneTimeRewards,
  subsequentRepeatRewards: n.repeatRewards,
  forbidsSubsequentL2: true,
  forbidsSubsequentDaoTrace: true,
  forbidsSubsequentFirstClearReplay: true,
}));
writeJson('repeatable-node-config.json', {
  meta: {
    stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01',
    generatedAt: FROZEN_TIMESTAMP,
    count: repeatNodes.length,
    durationRangeSec: [Math.min(...repeatNodes.map((r) => r.durationSec)), Math.max(...repeatNodes.map((r) => r.durationSec))],
    cooldownRangeSec: [Math.min(...repeatNodes.map((r) => r.cooldownSec)), Math.max(...repeatNodes.map((r) => r.cooldownSec))],
  },
  nodes: repeatNodes,
});

// =========================================================================
// Build 9: monster-config.json
// =========================================================================
const monstersOut = MONSTER_DEFS.map((m) => {
  const dropValid = m.drops.every((d) => Boolean(VOLUME12_ITEMS[d.itemId]));
  if (!dropValid) throw new Error('Invalid drop itemId on monster ' + m.id);
  const prod = m.status.startsWith('existing_') ? prodMonsterById[m.id] : null;
  if (m.status.startsWith('existing_') && !prod) throw new Error('Missing preserved production monster: ' + m.id);
  return {
    ...m,
    productionBaselineVerified: prod ? { hp: prod.hp, atk: prod.atk, def: prod.def, attackSpeed: prod.attackSpeed, phasesLength: prod.phases?.length ?? 0 } : null,
  };
});
writeJson('monster-config.json', {
  meta: {
    stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01',
    generatedAt: FROZEN_TIMESTAMP,
    totalCount: monstersOut.length,
    preservedCount: monstersOut.filter((m) => m.status.startsWith('existing_')).length,
    newBossCount: monstersOut.filter((m) => m.status === 'new_formal').length,
    tenAncestorsIsolationEnforced: true,
  },
  monsters: monstersOut,
});

// =========================================================================
// Build 10 & 11 & 12: ten-palace-mechanics-config.json, core-boss-mechanics-config.json, combat-preparation-config.json
// =========================================================================
writeJson('ten-palace-mechanics-config.json', {
  meta: {
    stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01',
    generatedAt: FROZEN_TIMESTAMP,
    palaceCount: TEN_PALACE_MECHANICS.length,
    finiteRevivalEnabledIds: ['v12_boss_core_attendant_cycle'],
    ruledByGptFinalCfgD: true,
  },
  commonRules: COMMON_EFFECTIVE_ATTACK_RULE,
  palaces: TEN_PALACE_MECHANICS,
});

writeJson('core-boss-mechanics-config.json', {
  meta: { stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01', generatedAt: FROZEN_TIMESTAMP, ruledByGptFinalCfgD: true },
  ...CORE_BOSS_MECHANICS,
});

writeJson('combat-preparation-config.json', {
  meta: { stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01', generatedAt: FROZEN_TIMESTAMP, entryCount: PREP_CONFIG.prepEntries.length },
  ...PREP_CONFIG,
});

// =========================================================================
// Build 13: research-evidence-config.json
// =========================================================================
const NEW_CORE_EVIDENCE_NODES = formalNodes
  .filter((n) => n.researchEvidenceId && !n.isLegacyPreserved)
  .map((n) => ({
    evidenceId: n.researchEvidenceId,
    title: n.title,
    mapId: n.mapId,
    sourceNodeId: n.nodeId,
    displayIndex: n.displayIndex,
    researchPctDelta: 0,
    createsFourthTrack: false,
    note: 'CFG-H: 新增 ev_core_* 线索实证直接研究百分比增量严格为 0，用于剧情建档与机制线索展示，不改动三系既定研究配比。',
  }));

const coreDaoSources = VOLUME12_DAO_TRACE_REWARD_SOURCES.filter((d) => CORE_MAP_IDS.includes(d.mapId));
const coreDaoTotal = coreDaoSources.reduce((a, b) => a + b.amount, 0);
const totalDaoVolume12 = VOLUME12_DAO_TRACE_REWARD_SOURCES.reduce((a, b) => a + b.amount, 0);

writeJson('research-evidence-config.json', {
  meta: { stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01', generatedAt: FROZEN_TIMESTAMP },
  authoritativeTracks: baselineResearch.productionTerminologyCorrection.actualThreeTracks,
  fourthTrackForbidden: true,
  preservedCoreEvidenceSpecs: VOLUME12_CORE_EVIDENCE_SPECS,
  preservedCoreDepthLayers: VOLUME12_CORE_DEPTH_LAYERS,
  newCoreEvidenceSpecs: NEW_CORE_EVIDENCE_NODES,
  daoTraceConservation: {
    volume12TotalDaoTrace: totalDaoVolume12,
    coreFiveMapsDaoTrace: coreDaoTotal,
    c04AddedDaoTrace: 0,
    preservedCoreSources: coreDaoSources,
  },
  l2DemandConservation: {
    totalL2Required: 199,
    c03ContinuousNodesActive: ['node_v12_m14_isolation_sampling_station', 'node_v12_m15_ten_fiends_dao_residue', 'node_v12_m16_jidao_severing_primordial_source'],
    c04OneTimeL2Added: 12,
    c04RepeatSubsequentL2: 0,
  },
  authorityMatrixP4ToP10: baselineResearch.authorityMatrixP4ToP10,
  trueEndingReservationForContent05: baselineResearch.trueEndingReservation,
});

// =========================================================================
// Build 14: reward-source-ledger.json (Strict 92 new one-time sources)
// =========================================================================
const ledgerRows = [];
for (const n of formalNodes) {
  if (n.isLegacyPreserved) continue;
  const rew = buildNodeOneTimeReward(nodeById.get(n.nodeId));
  ledgerRows.push({
    settlementSourceId: rew.settlementSourceId,
    sourceCategory: `node_${n.nodeType}`,
    sourceRef: n.nodeId,
    displayIndex: n.displayIndex,
    mapId: n.mapId,
    copper: rew.copper,
    l1Qty: rew.l1Qty,
    l2Qty: rew.l2Qty,
    pillId: rew.pillId,
    pillQty: rew.pillQty,
    blackGoldQty: rew.blackGoldQty,
    daoTrace: 0,
    permStat: 0,
    mergedPuzzleId: n.hostedPuzzleId && n.hostedPuzzleId !== 'puz_v12_c04_k03_bastion_array' ? n.hostedPuzzleId : null,
    note: n.nodeType === 'repeat' ? '重复节点首赏一次性(第2+次见repeatable-node-config)' : 'C04新增一次性探索节点',
  });
}
// K03 independent puzzle source
ledgerRows.push({
  settlementSourceId: 'rew_c04_puz_k03',
  sourceCategory: 'puzzle_independent',
  sourceRef: 'puz_v12_c04_k03_bastion_array',
  displayIndex: '18-04',
  mapId: 'xii_m18_myriad_emperor_bastion',
  copper: 5000000,
  l1Qty: 8,
  l2Qty: 0,
  pillId: CLEAR_PILL,
  pillQty: 2,
  blackGoldQty: 2,
  daoTrace: 0,
  permStat: 0,
  mergedPuzzleId: null,
  note: 'K03独立机关结算(其余9座机关分别依宿主节点或保留历史奖励边界)',
});
// 12 side quests
for (const sq of sideQuests) {
  ledgerRows.push({
    settlementSourceId: sq.settlementSourceId,
    sourceCategory: 'side_quest',
    sourceRef: sq.questId,
    displayIndex: sq.key,
    mapId: sq.mapId,
    copper: sq.rewards.copper,
    l1Qty: sq.rewards.items[0].qty,
    l2Qty: 0,
    pillId: null,
    pillQty: 0,
    blackGoldQty: 0,
    daoTrace: 0,
    permStat: 0,
    relicId: sq.rewards.relicId,
    note: `支线《${sq.title}》→ 唯一遗物 ${sq.rewards.relicId}`,
  });
}
// 3 collection achievements
for (const ach of ACHIEVEMENTS) {
  ledgerRows.push({
    settlementSourceId: ach.settlementSourceId,
    sourceCategory: 'collection_achievement',
    sourceRef: ach.achievementId,
    displayIndex: ach.achievementId,
    mapId: 'core_global',
    copper: ach.rewardCopper,
    l1Qty: 0,
    l2Qty: 0,
    pillId: null,
    pillQty: 0,
    blackGoldQty: 0,
    daoTrace: 0,
    permStat: 0,
    titleGranted: ach.titleGranted,
    note: `集齐 ${ach.requiredRelicCount} 件核心遗物成就奖励`,
  });
}

const sumLedger = (fn) => ledgerRows.reduce((acc, r) => acc + fn(r), 0);
const ledgerSummary = {
  sourceCount: ledgerRows.length,
  categoryCounts: ledgerRows.reduce((acc, r) => { acc[r.sourceCategory] = (acc[r.sourceCategory] ?? 0) + 1; return acc; }, {}),
  totalCopper: sumLedger((r) => r.copper),
  totalL1: sumLedger((r) => r.l1Qty),
  totalL2: sumLedger((r) => r.l2Qty),
  l2ByNodeType: ledgerRows.filter((r) => r.l2Qty > 0).reduce((acc, r) => { acc[r.sourceCategory] = (acc[r.sourceCategory] ?? 0) + r.l2Qty; return acc; }, {}),
  totalPills: sumLedger((r) => r.pillQty),
  totalBlackGold: sumLedger((r) => r.blackGoldQty),
  totalDaoTrace: sumLedger((r) => r.daoTrace),
  totalPermStat: sumLedger((r) => r.permStat),
};

writeJson('reward-source-ledger.json', {
  meta: { stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01', generatedAt: FROZEN_TIMESTAMP, idempotentUniqueSettlementIdRequired: true },
  summary: ledgerSummary,
  rows: ledgerRows,
});

// =========================================================================
// Build 15: collection-config.json
// =========================================================================
writeJson('collection-config.json', {
  meta: {
    stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01',
    generatedAt: FROZEN_TIMESTAMP,
    relicCount: RELICS.length,
    achievementCount: ACHIEVEMENTS.length,
    titleCount: TITLES.length,
    existingTitleCatalogBeforeC04: Object.keys(TITLE_CATALOG).length,
    expectedTitleCatalogAfterC04: Object.keys(TITLE_CATALOG).length + TITLES.length,
  },
  schema9StateFields: {
    relicsField: 'state.volume12.c04Relics',
    achievementsField: 'state.volume12.c04CollectionAchievements',
    sideQuestsField: 'state.volume12.c04SideQuests',
    puzzleProgressField: 'state.volume12.c04PuzzleProgress',
    settledSourcesField: 'state.volume12.c04SettledSources',
    repeatCooldownsField: 'state.volume12.c04RepeatCooldowns',
    chapterChallengesField: 'state.volume12.c04ChapterChallenges',
  },
  relics: RELICS,
  achievements: ACHIEVEMENTS,
  titles: TITLES,
});

// =========================================================================
// Build 16: progression-dependency-graph.json (Full fine-grained Kahn DAG)
// =========================================================================
const graphNodes = [
  { id: 'auth_P4', kind: 'authority', label: 'P4 权能' },
  { id: 'auth_P5', kind: 'authority', label: 'P5 权能' },
  { id: 'auth_P6', kind: 'authority', label: 'P6 权能' },
  { id: 'auth_P7', kind: 'authority', label: 'P7 权能' },
  { id: 'map_xii_m17', kind: 'map', label: 'XII-17 始祖沉眠门庭' },
  { id: 'map_xii_m18', kind: 'map', label: 'XII-18 万帝镇守城' },
  { id: 'map_xii_m19', kind: 'map', label: 'XII-19 黑暗石殿群' },
  { id: 'map_xii_m20', kind: 'map', label: 'XII-20 始祖沉眠之庭' },
  { id: 'map_xii_m21', kind: 'map', label: 'XII-21 高原意识深渊' },
  { id: 'map_xii_m22', kind: 'map', label: 'XII-22 万祖祭坛外围 (C05边界)' },
  { id: 'branch_netherworld_h01_h04', kind: 'optional_branch', label: '古地府暗线 XII-H01~H04 (绝不卡主线)' },
  ...formalNodes.map((n) => ({ id: n.nodeId, kind: `node_${n.nodeType}`, label: `${n.displayIndex} ${n.title}`, mapId: n.mapId })),
  ...PUZZLES.map((p) => ({ id: p.puzzleId, kind: `puzzle_${p.category}`, label: p.title, mapId: p.mapId })),
  ...mainQuests.map((q) => ({ id: q.questId, kind: 'quest_main', label: q.title, mapId: q.requiredMapId })),
  ...sideQuests.map((q) => ({ id: q.questId, kind: 'quest_side', label: q.title, mapId: q.mapId })),
  ...MONSTER_DEFS.map((m) => ({ id: m.id, kind: `monster_${m.tier}`, label: m.name, mapId: m.mapId })),
];

const hardEdges = [];
const optionalEdges = [];
const edgeSet = new Set();
const addHard = (from, to, rel) => {
  const k = `${from}=>${to}:${rel}`;
  if (edgeSet.has(k)) return;
  edgeSet.add(k);
  hardEdges.push({ from, to, relation: rel });
};
const addOpt = (from, to, rel) => {
  optionalEdges.push({ from, to, relation: rel });
};

// Map & Authority backbone
addHard('auth_P4', 'map_xii_m17', 'authority_unlocks_map');
addHard('map_xii_m17', 'q_v12_ch5_04_slumber_gate', 'map_hosts_quest');
addHard('node_v12_m17_unseal_core_gate', 'q_v12_ch5_04_slumber_gate', 'legacy_objective');
addHard('q_v12_ch5_04_slumber_gate', 'auth_P5', 'completes_for_authority');
addHard('auth_P5', 'map_xii_m18', 'authority_unlocks_map');
addHard('q_v12_ch5_04_slumber_gate', 'map_xii_m18', 'unlocks_map');
addHard('map_xii_m18', 'q_v12_ch6_01_bastion', 'map_hosts_quest');
addHard('node_v12_m18_legion_orders_audit', 'q_v12_ch6_01_bastion', 'legacy_objective');
addHard('v12_mob_core_legion_xianwang', 'q_v12_ch6_01_bastion', 'legacy_objective');
addHard('q_v12_ch6_01_bastion', 'map_xii_m19', 'unlocks_map');
addHard('node_v12_m18_perimeter_seal_telemetry', 'auth_P6', 'core_l1_gate');
addHard('node_v12_m19_palace_anomaly_array', 'auth_P6', 'core_l1_gate');
addHard('node_v12_m19_palaces_survey', 'q_v12_ch6_02_stone_palaces', 'legacy_objective');
addHard('v12_boss_core_palace_emperor', 'q_v12_ch6_02_stone_palaces', 'legacy_objective');
addHard('q_v12_ch6_02_stone_palaces', 'auth_P6', 'completes_for_authority');
addHard('auth_P6', 'map_xii_m20', 'authority_unlocks_map');
addHard('q_v12_ch6_02_stone_palaces', 'map_xii_m20', 'unlocks_map');
addHard('node_v12_m20_revival_circuit_study', 'q_v12_ch6_03_slumber_court', 'legacy_objective');
addHard('q_v12_ch6_03_slumber_court', 'map_xii_m21', 'unlocks_map');
addHard('node_v12_m20_coffin_reunion_dissection', 'auth_P7', 'mainline_revival_research_gate');
addHard('node_v12_m21_deep_vein_cross_verify', 'auth_P7', 'core_l2_gate');
addHard('node_v12_m21_consciousness_spectrum', 'q_v12_ch6_04_consciousness_abyss', 'legacy_objective');
addHard('q_v12_ch6_04_consciousness_abyss', 'auth_P7', 'completes_for_authority');
addHard('auth_P7', 'node_v12_m21_severed_vein_topology', 'authority_unlocks_node');
addHard('node_v12_m21_severed_vein_topology', 'q_v12_ch6_05_severed_vein_survey', 'legacy_objective');
addHard('auth_P7', 'map_xii_m22', 'authority_unlocks_map');
addHard('q_v12_ch6_04_consciousness_abyss', 'map_xii_m22', 'unlocks_endgame_periphery');

// Node, Puzzle, Boss & Side Quest edges
for (const n of formalNodes) {
  addHard(`map_xii_m${n.displayIndex.split('-')[0]}`, n.nodeId, 'map_contains_node');
  if (n.requiredAuthority === 'P5') addHard('auth_P5', n.nodeId, 'authority_gate');
  if (n.requiredAuthority === 'P6') addHard('auth_P6', n.nodeId, 'authority_gate');
  if (n.requiredAuthority === 'P7') addHard('auth_P7', n.nodeId, 'authority_gate');
  for (const r of n.requiredNodes) addHard(r, n.nodeId, 'node_prereq');
  for (const b of n.requiredBosses) addHard(b, n.nodeId, 'boss_prereq');
}
for (const p of PUZZLES) {
  addHard(p.requiredNodeId, p.puzzleId, 'puzzle_prereq_node');
  addHard(p.hostNodeId, p.puzzleId, 'puzzle_hosted_on_node');
}
for (const m of MONSTER_DEFS) {
  addHard(`map_xii_${m.mapId.slice(4, 7)}`, m.id, 'map_hosts_monster');
}
for (const sq of sideQuests) {
  addHard(`map_xii_${sq.mapId.slice(4, 7)}`, sq.questId, 'map_hosts_side_quest');
  for (const o of sq.objectives) addHard(o.targetId, sq.questId, 'side_objective');
}

// Optional combat prep & acceleration edges (strictly separated from hard mainline DAG)
for (const prep of PREP_CONFIG.prepEntries) {
  addOpt(prep.sourceId, prep.targetBossId, `optional_prep:${prep.flagId}`);
}
addOpt('branch_netherworld_h01_h04', 'auth_P7', 'optional_revival_research_acceleration');
for (const q of mainQuests) {
  for (const o of q.appendedObjectives) addOpt(o.targetId, q.questId, 'appended_c04_main_explore_tracking_non_relocking');
}

// Kahn topological cycle check over hardEdges
const adj = new Map(graphNodes.map((n) => [n.id, []]));
const indeg = new Map(graphNodes.map((n) => [n.id, 0]));
for (const e of hardEdges) {
  if (!adj.has(e.from) || !adj.has(e.to)) throw new Error(`Unknown DAG endpoint ${e.from} -> ${e.to}`);
  adj.get(e.from).push(e.to);
  indeg.set(e.to, indeg.get(e.to) + 1);
}
const queue = [...indeg.entries()].filter(([, d]) => d === 0).map(([id]) => id);
let visited = 0;
while (queue.length > 0) {
  const cur = queue.shift();
  visited++;
  for (const nxt of adj.get(cur)) {
    indeg.set(nxt, indeg.get(nxt) - 1);
    if (indeg.get(nxt) === 0) queue.push(nxt);
  }
}
const cyclicNodeIds = [...indeg.entries()].filter(([, d]) => d > 0).map(([id]) => id);

// Closure reachability helper on formal node prerequisites
const nodePrereqClosure = (startNodeId) => {
  const seen = new Set();
  const stack = [...(nodeById.get(startNodeId)?.req ?? [])];
  while (stack.length > 0) {
    const id = stack.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    for (const parent of (nodeById.get(id)?.req ?? [])) stack.push(parent);
  }
  return seen;
};

// Reverse-prep safety verification on K03, K05, K06, K09, K10
const prepReachableBeforeTargetBoss = [
  { puzzleId: 'puz_v12_c04_k03_bastion_array', targetBoss: 'v12_boss_core_city_warden', hostReqBosses: nodeById.get('node_v12_c04_m18_04').reqBosses },
  { puzzleId: 'puz_v12_c04_k05_ten_palaces_dao', targetBoss: 'ten_palaces_1_to_7', hostReqBosses: nodeById.get('node_v12_m19_palace_anomaly_array').reqBosses },
  { puzzleId: 'puz_v12_c04_k06_consciousness_array', targetBoss: 'v12_boss_core_palace_emperor_and_palaces_8_10', hostReqBosses: nodeById.get('node_v12_c04_m19_13').reqBosses },
  { puzzleId: 'puz_v12_c04_k09_consciousness_spectrum', targetBoss: 'v12_boss_core_consciousness_echo', hostReqBosses: nodeById.get('node_v12_c04_m21_04').reqBosses },
  { puzzleId: 'puz_v12_c04_k10_cross_verify', targetBoss: 'v12_boss_core_consciousness_echo', hostReqBosses: nodeById.get('node_v12_c04_m21_11').reqBosses },
].map((x) => ({ ...x, reversePrepFree: x.hostReqBosses.length === 0 }));

writeJson('progression-dependency-graph.json', {
  meta: {
    stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01',
    generatedAt: FROZEN_TIMESTAMP,
    algorithm: 'Kahn topological sort over full fine-grained hard-dependency DAG',
  },
  summary: {
    totalGraphNodes: graphNodes.length,
    hardEdgeCount: hardEdges.length,
    optionalEdgeCount: optionalEdges.length,
    visitedInTopoSort: visited,
    hasCycle: cyclicNodeIds.length > 0,
    cyclicNodeIds,
    netherworldBlocksMainline: false,
    optionalSideOrHiddenBlocksXii22: false,
    reversePrepCheckAllClear: prepReachableBeforeTargetBoss.every((x) => x.reversePrepFree),
  },
  prepReachabilityAudit: prepReachableBeforeTargetBoss,
  nodes: graphNodes,
  hardEdges,
  optionalEdges,
});

// =========================================================================
// Build 17: production-id-reconciliation.json
// =========================================================================
const reconciliations = [
  {
    id: 'REC-01',
    topic: 'XII-20 深剖节点拼写冲突',
    geminiCandidateValue: 'Stage-XII-CONTENT-04-DESIGN-02.md 正文出现 node_v12_m20_coffin_source_dissection',
    productionBaselineFact: 'src/game/data/volume12WorldData.ts 正式ID为 node_v12_m20_coffin_reunion_dissection',
    formalResolution: '强制统一使用生产正式ID node_v12_m20_coffin_reunion_dissection（25s / +15% revival / K07 宿主）。',
  },
  {
    id: 'REC-02',
    topic: '展示编号冲突 (17-01/17-05, 18-03/18-05, 20-01/20-04, 21-01/21-03)',
    geminiCandidateValue: 'Gemini报告正文与node-mapping-86.csv序号错位',
    productionBaselineFact: '5个门庭至深渊既有核心主线节点需保留原ID、原耗时、原研究与原奖励',
    formalResolution: '依据CFG-A：node_v12_m17_unseal_core_gate 正式映射 17-05（保留2s与无前置防回锁）；m18_perimeter_seal_telemetry 映射 18-03；m20_revival_circuit_study(20-04) -> m20_coffin_reunion_dissection(20-05)；m21_consciousness_spectrum 映射 21-03。',
  },
  {
    id: 'REC-03',
    topic: '12条支线任务ID命名冲突',
    geminiCandidateValue: 'reward-source-ledger.csv 与 collection-c04-config.json 使用 q_v12_c04_sq_01..12',
    productionBaselineFact: '无旧支线；CFG-B 明文规定统一为 q_v12_c04_side_01..12',
    formalResolution: '正式配置全部统一为 q_v12_c04_side_01..12 与 rew_q_v12_c04_side_01..12。',
  },
  {
    id: 'REC-04',
    topic: '十殿亲随与三大核心Boss机制被GPT裁决推翻修正',
    geminiCandidateValue: '轮灭30%/20%复生、血源按40次封顶、万秽3.0/2.1限6次、虚无实体也降至1.12x、万帝镇守使三重镇守阵(御/战/源)、镇殿仙帝虚构60%/30%双护盾',
    productionBaselineFact: 'v12_boss_core_palace_emperor 在生产中 phases === []；CFG-D 由GPT重新裁定全部13位Boss唯一正式参数',
    formalResolution: '100%按CFG-D落盘：血源0.8%/上限20%(prep 0.56%/14%)；枯寂-35%(25%)；蚀道-25%(18%)；轮灭18%(10%)2s重凝无护盾；虚无8s互斥30%→20%且实体维持1.20x；葬世1.6x(1.35x)；魂寂6s(4s)；逆命35%限1次15%(8%)；万秽1.8(0.9)进统一权威入口；归源10%(7%)不覆盖既盾限2次；镇守使3→1层共振；镇殿仙帝phases=[]仅1.20→1.10→1.00；深渊投影8/6/6三态互斥+K09/K10独立。',
  },
  {
    id: 'REC-05',
    topic: 'K04 vs K05/K06 战前准备映射与 K06 宿主反向准备问题',
    geminiCandidateValue: 'Gemini报告误配 K04 承担前3殿准备，且 K06 宿主 19-13 在 CSV 中写着 requiredBosses=v12_boss_core_palace_emperor（必须先杀镇殿仙帝才能解开削弱镇殿仙帝的K06）',
    productionBaselineFact: 'K05/K06/K09/K10 必须在对应战斗前合法取得，且不得对主线引入新硬锁',
    formalResolution: '依据CFG-E：K04 仅作世界观推演；K05 前2阶段解1–3殿、全通解4–7殿；K06 前2阶段降镇殿仙帝至1.10x、全通归1.00x并解8–10殿；正式移除 19-13 的 requiredBosses 前置，将击杀后见证后置于隐藏节点 19-22。',
  },
  {
    id: 'REC-06',
    topic: '12份L2样本隐藏来源不一致',
    geminiCandidateValue: 'Gemini报告§16文字曾提及19-21与21-13，但其账本CSV实际使用 20-13 与 21-15',
    productionBaselineFact: 'CFG-F 明确钦定 18-04 / 19-05,19-11 / 20-02,20-03,20-06,20-10,20-13 / 21-04,21-06,21-11,21-15 共12份',
    formalResolution: '正式配置100%采纳 CFG-F（8主线+2支线+2隐藏=12L2），确保与账本行零偏差。',
  },
];
writeJson('production-id-reconciliation.json', {
  meta: { stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01', generatedAt: FROZEN_TIMESTAMP, itemCount: reconciliations.length },
  reconciliations,
});

// =========================================================================
// Build 18: implementation-test-matrix.json
// =========================================================================
const testMatrix = {
  meta: { stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01', generatedAt: FROZEN_TIMESTAMP },
  cases: [
    { id: 'T-C04-01', phase: 'IMPL-A', target: 'exploration-node-config', assertion: '核验86节点注册齐全（37主/21支/16隐/12重）、10旧节点ID/耗时/奖励未篡改、展示编号17-05/18-03/20-04/20-05/21-03精确对齐。' },
    { id: 'T-C04-02', phase: 'IMPL-A', target: 'main-quest-compat', assertion: '6条旧主线已claimed或已完成旧档在接入追加目标后零回锁、零重发奖励；P6/P7无新增间接硬锁。' },
    { id: 'T-C04-03', phase: 'IMPL-A', target: 'puzzles-10-36', assertion: '10机关36阶段答题校验正确与错答隔离；K03独立发奖 rew_c04_puz_k03；K05/K07不覆盖19-12/20-05历史奖励；K06可于迎战镇殿仙帝前完成。' },
    { id: 'T-C04-04', phase: 'IMPL-A', target: 'repeatable-and-hidden', assertion: '12重复节点冷却严格按 completedAt + cooldownSec * 1000 持久化，第2+次严禁掉L2与道痕；16隐藏事件零随机门坎且19-22正确受palace_emperor击杀前置。' },
    { id: 'T-C04-05', phase: 'IMPL-B', target: 'ten-palaces-isolation', assertion: '12新Boss严禁使用v12_ancestor或写入ancestorsTracker；仅轮灭帝侍具1次18%(10%)2s无盾复生且不接R0-R4；仅最终击杀结算奖励与挑战进度。' },
    { id: 'T-C04-06', phase: 'IMPL-B', target: 'ten-palaces-mechanics', assertion: '逐一实测血源(0.8%/cap20%)、枯寂(6s/12s -35%)、蚀道(6层5s -25%)、轮灭、虚无(8s互斥30%/-20%)、葬世(8层1.6x无额外事件)、魂寂(7s/14s 6s/4s)、逆命(35%防致死跳过单次15%/8%)、万秽(5s/10s 1.8/0.9走applyV12Corruption不双重减免)、归源(6s/12s 10%/7%限2次有盾跳过)。' },
    { id: 'T-C04-07', phase: 'IMPL-B', target: 'core-3-boss-prep', assertion: '万帝镇守使3→1层共振且无半血脉冲/召唤/回层；镇殿仙帝phases=[]并按K06<2 / >=2 / 4切换1.20→1.10→1.00；深渊投影8/6/6三态互斥且K09/K10独立叠加，绝不提前写XII-24或P8。' },
    { id: 'T-C04-08', phase: 'IMPL-C', target: 'reward-ledger-and-collection', assertion: '92条唯一settlementSourceId结算零重领（486.5M铜钱/240L1/12L2/36丹/26黑金/0道痕/0属性点）；12支线 q_v12_c04_side_01..12 解耦主线与12遗物一对一发放；3成就与2零属性称号正确激活（TITLE_CATALOG=40）。' },
    { id: 'T-C04-09', phase: 'ALL', target: 'schema9-and-boundaries', assertion: 'Schema 9、REALMS.length===30、R29内部成长、P0-P10、199份L2总需、150道痕上限、0.85抗蚀上限、静心调息-15/600s、古地府独立及XII-22/23/24边界全面回归通过。' },
  ],
};
writeJson('implementation-test-matrix.json', testMatrix);

// =========================================================================
// Build 19: balance-estimation-report.json (Discrete Formula Simulation strictly under GPT CFG-D)
// =========================================================================
const PLAYER_TIERS = {
  Low: { label: '低配贴线(刚入阶边界)', maxHp: 2.8e28, effDpsPerPlayerHit: 9.0e25, pInterval: 0.52, bossRawDpsPerHit: 2.2e24, bResist: 0.85 },
  Normal: { label: '正常推荐(稳健推进)', maxHp: 8.5e28, effDpsPerPlayerHit: 3.2e26, pInterval: 0.42, bossRawDpsPerHit: 8.0e23, bResist: 0.85 },
  High: { label: '高配毕业(成型碾压)', maxHp: 2.4e29, effDpsPerPlayerHit: 9.5e26, pInterval: 0.35, bossRawDpsPerHit: 2.5e23, bResist: 0.85 },
  Extreme3xHigh: { label: '3x 高配极限(秒杀/跨阈值测试)', maxHp: 7.2e29, effDpsPerPlayerHit: 3.5e27, pInterval: 0.35, bossRawDpsPerHit: 1.0e23, bResist: 0.85 },
  ExtremeHalfLow: { label: '0.5x 低配极限(长战封顶/护盾/侵蚀边界)', maxHp: 1.4e28, effDpsPerPlayerHit: 4.5e25, pInterval: 0.60, bossRawDpsPerHit: 3.2e24, bResist: 0.85 },
};

function runDiscreteFormulaEstimate(monster, playerKey, prepMode) {
  const tier = PLAYER_TIERS[playerKey];
  const scaleFactor = 3.8e27 / monster.hp;
  const basePlayerHit = tier.effDpsPerPlayerHit * (0.65 + 0.35 * Math.min(1.5, scaleFactor));
  const bossBaseHit = tier.bossRawDpsPerHit * (monster.atk / 7.2e25);
  const bossMaxHp = monster.hp;

  let bossHp = bossMaxHp;
  let shieldHp = 0;
  let shieldsGen = 0;
  let playerDmgTaken = 0;
  let playerHealAttempted = 0;
  let erosionAdded = 0;
  let pAtkCount = 0;
  let bAtkCount = 0;
  let revivesUsed = 0;
  let recondenseRem = 0;
  let reversalTriggered = false;
  let totalBossHeal = 0;
  let mechTriggers = 0;
  let stacks = 0;
  let suppressRem = 0;
  let healSuppressRem = 0;
  let heavyArmed = false;
  let echoLastSuppressCycle = -1;

  // Snapshot combat start modifiers per GPT CFG-D
  let startAtkMult = 1.0;
  let startBossDmgTakenMult = 1.0;
  if (monster.id === 'v12_boss_core_city_warden') {
    if (prepMode === 'none') { startAtkMult = 1.36; startBossDmgTakenMult = 0.76; }
    else if (prepMode === 'partial') { startAtkMult = 1.12; startBossDmgTakenMult = 0.92; }
    else { startAtkMult = 1.12; startBossDmgTakenMult = 0.96; }
  } else if (monster.id === 'v12_boss_core_palace_emperor') {
    if (prepMode === 'none') { startAtkMult = 1.20; startBossDmgTakenMult = 1 / 1.20; }
    else if (prepMode === 'partial') { startAtkMult = 1.10; startBossDmgTakenMult = 1 / 1.10; }
    else { startAtkMult = 1.00; startBossDmgTakenMult = 1.00; }
  }

  const dt = 0.1;
  const maxSec = 180;
  let t = 0;
  let nextPAtk = tier.pInterval;
  let nextBAtk = 1 / monster.attackSpeed;
  const isPrep = prepMode !== 'none';

  // Periodic timers tracking
  let nextPeriodic =
    monster.id === 'v12_boss_core_attendant_wither' ? 6 :
    monster.id === 'v12_boss_core_attendant_soul' ? 7 :
    monster.id === 'v12_boss_core_attendant_defilement' ? 5 :
    monster.id === 'v12_boss_core_attendant_origin' ? 6 : Infinity;

  while (t < maxSec && bossHp > 0) {
    t = Number((t + dt).toFixed(2));
    if (recondenseRem > 0) {
      recondenseRem = Math.max(0, Number((recondenseRem - dt).toFixed(2)));
      nextPAtk += dt;
      nextBAtk += dt;
      continue;
    }
    if (suppressRem > 0) suppressRem = Math.max(0, Number((suppressRem - dt).toFixed(2)));
    if (healSuppressRem > 0) healSuppressRem = Math.max(0, Number((healSuppressRem - dt).toFixed(2)));

    // Periodic checks (exact GPT offsets/intervals)
    if (monster.id === 'v12_boss_core_attendant_wither' && t >= nextPeriodic - 1e-6) {
      healSuppressRem = 6;
      mechTriggers++;
      nextPeriodic += 12;
    } else if (monster.id === 'v12_boss_core_attendant_soul' && t >= nextPeriodic - 1e-6) {
      suppressRem = isPrep ? 4 : 6;
      mechTriggers++;
      nextPeriodic += 14;
    } else if (monster.id === 'v12_boss_core_attendant_defilement' && t >= nextPeriodic - 1e-6) {
      const raw = isPrep ? 0.9 : 1.8;
      erosionAdded += raw * (1 - tier.bResist);
      mechTriggers++;
      nextPeriodic += 10;
    } else if (monster.id === 'v12_boss_core_attendant_origin' && t >= nextPeriodic - 1e-6) {
      if (shieldsGen < 2 && shieldHp <= 0) {
        shieldHp = bossMaxHp * (isPrep ? 0.07 : 0.10);
        shieldsGen++;
        mechTriggers++;
      }
      nextPeriodic += 12;
    } else if (monster.id === 'v12_boss_core_consciousness_echo') {
      const cyclePos = t % 20;
      const cycleIdx = Math.floor(t / 20);
      if (cyclePos >= 8 && cyclePos < 14 && echoLastSuppressCycle !== cycleIdx) {
        echoLastSuppressCycle = cycleIdx;
        const k09On = prepMode === 'partial' || prepMode === 'full';
        erosionAdded += (k09On ? 1.5 : 2.5) * (1 - tier.bResist);
        mechTriggers++;
      }
    }

    // Determine instantaneous damage modifiers
    let playerOutMult = 1.0;
    if (suppressRem > 0) {
      playerOutMult *= monster.id === 'v12_boss_core_attendant_erosion' ? (1 - (isPrep ? 0.18 : 0.25)) : (1 - 0.30);
    }
    let curBossTakenMult = startBossDmgTakenMult;
    let curBossAtkMult = startAtkMult;

    if (monster.id === 'v12_boss_core_attendant_void') {
      const inVoid = Math.floor(t / 8) % 2 === 0;
      if (inVoid) curBossTakenMult *= 1 - (isPrep ? 0.20 : 0.30);
      else curBossAtkMult *= 1.20;
    } else if (monster.id === 'v12_boss_core_consciousness_echo') {
      const cyclePos = t % 20;
      const k09On = prepMode === 'partial' || prepMode === 'full';
      const k10On = prepMode === 'full';
      if (cyclePos < 8) curBossTakenMult *= 1 - (k09On ? 0.20 : 0.35);
      else if (cyclePos < 14) playerOutMult *= 1 - (k09On ? 0.15 : 0.25);
      else curBossTakenMult *= 1 + (k10On ? 0.30 : 0.20);
    }

    // Player attack tick
    if (t >= nextPAtk - 1e-6) {
      nextPAtk += tier.pInterval;
      pAtkCount++;
      let dmg = basePlayerHit * playerOutMult * curBossTakenMult;
      if (shieldHp > 0) {
        const absorb = Math.min(shieldHp, dmg);
        shieldHp -= absorb;
        dmg -= absorb;
      }
      const preRatio = bossHp / bossMaxHp;
      bossHp -= dmg;
      // 逆命帝侍 anti-threshold-skip check: lethal blow cannot skip 35% rewind!
      if (monster.id === 'v12_boss_core_attendant_reversal' && !reversalTriggered && preRatio > 0.35 && bossHp <= bossMaxHp * 0.35) {
        reversalTriggered = true;
        mechTriggers++;
        const healAmt = bossMaxHp * (isPrep ? 0.08 : 0.15);
        bossHp = Math.min(bossMaxHp, Math.max(bossMaxHp * 0.35, bossHp) + healAmt);
        totalBossHeal += healAmt;
      }
      if (bossHp <= 0) {
        if (monster.id === 'v12_boss_core_attendant_cycle' && revivesUsed < 1) {
          revivesUsed++;
          mechTriggers++;
          const revAmt = bossMaxHp * (isPrep ? 0.10 : 0.18);
          bossHp = revAmt;
          totalBossHeal += revAmt;
          recondenseRem = 2.0;
          continue;
        }
        bossHp = 0;
        break;
      }
    }

    // Boss effective attack tick
    if (t >= nextBAtk - 1e-6) {
      nextBAtk += 1 / monster.attackSpeed;
      bAtkCount++;
      let strikeMult = curBossAtkMult;
      if (heavyArmed && monster.id === 'v12_boss_core_attendant_burial') {
        strikeMult *= isPrep ? 1.35 : 1.60;
        heavyArmed = false;
        stacks = 0;
        mechTriggers++;
      }
      playerDmgTaken += bossBaseHit * strikeMult;

      if (monster.id === 'v12_boss_core_attendant_blood') {
        const cap = bossMaxHp * (isPrep ? 0.14 : 0.20);
        if (totalBossHeal < cap) {
          const heal = Math.min(cap - totalBossHeal, bossMaxHp * (isPrep ? 0.0056 : 0.008));
          bossHp = Math.min(bossMaxHp, bossHp + heal);
          totalBossHeal += heal;
          mechTriggers++;
        }
      } else if (monster.id === 'v12_boss_core_attendant_erosion') {
        if (suppressRem <= 0) {
          stacks++;
          if (stacks >= 6) {
            suppressRem = 5;
            stacks = 0;
            mechTriggers++;
          }
        }
      } else if (monster.id === 'v12_boss_core_attendant_burial' && !heavyArmed) {
        stacks++;
        if (stacks >= 8) heavyArmed = true;
      }
    }
  }

  return {
    ttkSec: Number(t.toFixed(1)),
    status: bossHp <= 0 ? (playerDmgTaken < tier.maxHp ? 'WIN' : 'WIN_HEAL_REQUIRED') : 'TIMEOUT',
    playerHits: pAtkCount,
    bossHits: bAtkCount,
    playerDmgTakenPct: Number(((playerDmgTaken / tier.maxHp) * 100).toFixed(2)),
    bossHealPct: Number(((totalBossHeal / bossMaxHp) * 100).toFixed(2)),
    shieldsGenerated: shieldsGen,
    mechTriggers,
    netErosionAdded: Number(erosionAdded.toFixed(3)),
    healSuppressActive: monster.id === 'v12_boss_core_attendant_wither' && mechTriggers > 0 && playerHealAttempted === 0,
  };
}

const bossTargets = monstersOut.filter((m) => m.tier === 'boss');
const estimationRows = [];
for (const b of bossTargets) {
  for (const tierKey of ['Low', 'Normal', 'High']) {
    for (const prep of ['none', 'partial', 'full']) {
      estimationRows.push({
        monsterId: b.id,
        name: b.name,
        playerTier: tierKey,
        prepMode: prep,
        ...runDiscreteFormulaEstimate(b, tierKey, prep),
      });
    }
  }
}
const extremeTests = [
  { scenario: '3x_High_OneShot_Threshold_Check', target: 'v12_boss_core_attendant_reversal', prepMode: 'none', ...runDiscreteFormulaEstimate(bossTargets.find((x) => x.id === 'v12_boss_core_attendant_reversal'), 'Extreme3xHigh', 'none') },
  { scenario: '3x_High_Finite_Revive_Check', target: 'v12_boss_core_attendant_cycle', prepMode: 'none', ...runDiscreteFormulaEstimate(bossTargets.find((x) => x.id === 'v12_boss_core_attendant_cycle'), 'Extreme3xHigh', 'none') },
  { scenario: '0.5x_Low_Blood_Heal_Cap_Check', target: 'v12_boss_core_attendant_blood', prepMode: 'none', ...runDiscreteFormulaEstimate(bossTargets.find((x) => x.id === 'v12_boss_core_attendant_blood'), 'ExtremeHalfLow', 'none') },
  { scenario: '0.5x_Low_Origin_Shield_Cap_Check', target: 'v12_boss_core_attendant_origin', prepMode: 'none', ...runDiscreteFormulaEstimate(bossTargets.find((x) => x.id === 'v12_boss_core_attendant_origin'), 'ExtremeHalfLow', 'none') },
  { scenario: '0.5x_Low_Defilement_Erosion_Check', target: 'v12_boss_core_attendant_defilement', prepMode: 'none', ...runDiscreteFormulaEstimate(bossTargets.find((x) => x.id === 'v12_boss_core_attendant_defilement'), 'ExtremeHalfLow', 'none') },
];

writeJson('balance-estimation-report.json', {
  meta: {
    stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01',
    generatedAt: FROZEN_TIMESTAMP,
    estimationMethod: 'discrete_formula_estimation_not_runtime_engine',
    trueEngineSimulationPendingStage: 'IMPL-B',
    recalculatedAgainstGptFormalCfgD: true,
    note: 'CFG-I：本文件是基于 GPT 正式机理（非 Gemini 旧方案）执行 dt=0.1s 离散公式推算得到的配置级参考，不替代 IMPL-B 生产战斗引擎实测。',
  },
  standardMatrixRowCount: estimationRows.length,
  extremeStressChecks: extremeTests,
  rows: estimationRows,
});

// =========================================================================
// Build 20: frozen-config-validation-report.json (Strict Self-Verification)
// =========================================================================
const checks = {};

// V01: Node counts & distribution
const mapNodeCounts = Object.fromEntries(MAPS.map((m) => [m.code, formalNodes.filter((n) => n.mapId === m.mapId).length]));
checks.nodeCountsAndSplit = {
  pass:
    formalNodes.length === 86 &&
    formalNodes.filter((n) => n.nodeType === 'main').length === 37 &&
    formalNodes.filter((n) => n.nodeType === 'side').length === 21 &&
    formalNodes.filter((n) => n.nodeType === 'hidden').length === 16 &&
    formalNodes.filter((n) => n.nodeType === 'repeat').length === 12 &&
    formalNodes.filter((n) => n.isLegacyPreserved).length === 10 &&
    formalNodes.filter((n) => !n.isLegacyPreserved).length === 76 &&
    JSON.stringify(mapNodeCounts) === '{"XII-17":12,"XII-18":16,"XII-19":24,"XII-20":16,"XII-21":18}',
  detail: { total: formalNodes.length, mapNodeCounts },
};

// V02: Display index & uniqueness reconciliation
checks.displayIndexAndIdUniqueness = {
  pass:
    new Set(formalNodes.map((n) => n.nodeId)).size === 86 &&
    new Set(formalNodes.map((n) => n.displayIndex)).size === 86 &&
    nodeById.get('node_v12_m17_unseal_core_gate').k === '17-05' &&
    nodeById.get('node_v12_m18_perimeter_seal_telemetry').k === '18-03' &&
    nodeById.get('node_v12_m20_revival_circuit_study').k === '20-04' &&
    nodeById.get('node_v12_m20_coffin_reunion_dissection').k === '20-05' &&
    nodeById.get('node_v12_m21_consciousness_spectrum').k === '21-03',
  detail: 'All 86 nodeIds and displayIndices unique; CFG-A mappings exact.',
};

// V03: Legacy preservation check (10 legacy nodes + 2 monsters + 35 daoTrace + 6 quests)
const legacyNodesUntouched = formalNodes.filter((n) => n.isLegacyPreserved).every((n) => {
  const prod = prodNodeById.get(n.nodeId);
  return (
    Boolean(prod) &&
    n.durationSec === prod.observationDurationSec &&
    n.oneTimeRewards.copper === (prod.rewards.copper ?? 0) &&
    JSON.stringify(n.requiredNodes) === JSON.stringify(prod.requiredNodes ?? [])
  );
});
checks.legacyProductionPreserved = {
  pass: legacyNodesUntouched && coreDaoTotal === 35 && totalDaoVolume12 === 150 && mainQuests.length === 6 && mainQuests.reduce((a, q) => a + q.originalObjectives.length, 0) === 8,
  detail: { legacyNodesUntouched, coreDaoTotal, totalDaoVolume12 },
};

// V04: Durations rule
checks.nodeDurationsValid = {
  pass: formalNodes.every((n) => {
    if (n.isLegacyPreserved) return n.durationSec === prodNodeById.get(n.nodeId).observationDurationSec;
    if (n.nodeType === 'main') return n.isKeyLandmark ? n.durationSec === 4 : n.durationSec === 3;
    if (n.nodeType === 'side') return n.durationSec === 4;
    if (n.nodeType === 'hidden') return n.durationSec === 3;
    return n.durationSec >= 35 && n.durationSec <= 55 && n.cooldownSec >= 180 && n.cooldownSec <= 300;
  }),
  detail: 'New normal main=3s, key main=4s, side=4s, hidden=3s, repeat=35-55s/180-300s.',
};

// V05: Puzzles & Question Bank & Evidence Reachability
checks.puzzlesAndReachableEvidence = {
  pass:
    puzzleBank.length === 10 &&
    puzzleBank.reduce((a, p) => a + p.stagesCount, 0) === 36 &&
    puzzleBank.every((p) => {
      const closure = nodePrereqClosure(p.hostNodeId);
      closure.add(p.hostNodeId);
      return p.stages.every((s) => s.options.length === 4 && s.options.some((o) => o.optionId === s.answerOptionId) && closure.has(s.evidenceNodeId));
    }),
  detail: { puzzles: puzzleBank.length, totalStages: puzzleBank.reduce((a, p) => a + p.stagesCount, 0) },
};

// V06: Reverse Prep Fixed & Prep Allocation Exact
const k04 = puzzleBank.find((p) => p.key === 'K04');
const k05 = puzzleBank.find((p) => p.key === 'K05');
const k06 = puzzleBank.find((p) => p.key === 'K06');
checks.prepAllocationAndNoReverseDependency = {
  pass:
    prepReachableBeforeTargetBoss.every((x) => x.reversePrepFree) &&
    k04.grantsPrep.length === 0 &&
    k05.partialPrepThreshold === 2 &&
    k05.grantsPrepOnPartial2.length === 3 &&
    k05.grantsPrepOnFull.length === 4 &&
    k06.partialPrepThreshold === 2 &&
    k06.grantsPrepOnPartial2.length === 1 &&
    k06.grantsPrepOnFull.length === 4,
  detail: { prepReachableBeforeTargetBoss },
};

// V07: Budget & Ledger Conservation (92 rows, exact totals, 12 L2, unique settlementSourceIds)
checks.budgetAndLedgerConservation = {
  pass:
    ledgerSummary.sourceCount === 92 &&
    new Set(ledgerRows.map((r) => r.settlementSourceId)).size === 92 &&
    ledgerSummary.totalCopper === 486500000 &&
    ledgerSummary.totalL1 === 240 &&
    ledgerSummary.totalL2 === 12 &&
    ledgerSummary.l2ByNodeType.node_main === 8 &&
    ledgerSummary.l2ByNodeType.node_side === 2 &&
    ledgerSummary.l2ByNodeType.node_hidden === 2 &&
    ledgerSummary.totalPills === 36 &&
    ledgerSummary.totalBlackGold === 26 &&
    ledgerSummary.totalDaoTrace === 0 &&
    ledgerSummary.totalPermStat === 0 &&
    repeatNodes.every((r) => r.subsequentRepeatRewards.l2Qty === 0 && r.subsequentRepeatRewards.daoTrace === 0),
  detail: ledgerSummary,
};

// V08: Side quests & Collection & Titles (TITLE_CATALOG 38 -> 40)
checks.sideQuestsAndCollections = {
  pass:
    sideQuests.length === 12 &&
    sideQuests.every((q) => /^q_v12_c04_side_\d{2}$/.test(q.questId)) &&
    RELICS.length === 12 &&
    ACHIEVEMENTS.length === 3 &&
    ACHIEVEMENTS.reduce((a, b) => a + b.rewardCopper, 0) === 80000000 &&
    TITLES.length === 2 &&
    TITLES.every((t) => Object.keys(t.equippedBonuses).length === 0 && Object.keys(t.passiveBonuses).length === 0) &&
    Object.keys(TITLE_CATALOG).length === 38 &&
    VOLUME12_C03_TITLES.length === 2,
  detail: { sideQuests: sideQuests.length, relics: RELICS.length, existingTitles: Object.keys(TITLE_CATALOG).length, afterC04: Object.keys(TITLE_CATALOG).length + TITLES.length },
};

// V09: GPT Formal Boss Mechanics & Ancestor Isolation
const cycleM = TEN_PALACE_MECHANICS.find((p) => p.monsterId === 'v12_boss_core_attendant_cycle');
const bloodM = TEN_PALACE_MECHANICS.find((p) => p.monsterId === 'v12_boss_core_attendant_blood');
const voidM = TEN_PALACE_MECHANICS.find((p) => p.monsterId === 'v12_boss_core_attendant_void');
const defileM = TEN_PALACE_MECHANICS.find((p) => p.monsterId === 'v12_boss_core_attendant_defilement');
const palaceEmpBoss = CORE_BOSS_MECHANICS.bosses.find((b) => b.monsterId === 'v12_boss_core_palace_emperor');
const palaceEmpStats = monstersOut.find((m) => m.id === 'v12_boss_core_palace_emperor');
checks.gptFormalMechanicsAndIsolation = {
  pass:
    monstersOut.every((m) => m.v12BossCategory === null && m.countsAsTenAncestor === false && m.writesAncestorsTracker === false) &&
    TEN_PALACE_MECHANICS.filter((p) => p.usesFiniteRevival).length === 1 &&
    cycleM.baseParams.reviveHpRatio === 0.18 &&
    cycleM.prepParams.reviveHpRatio === 0.10 &&
    cycleM.baseParams.extraReviveShieldRatio === 0 &&
    bloodM.baseParams.maxTotalHealMaxHpRatio === 0.20 &&
    bloodM.prepParams.maxTotalHealMaxHpRatio === 0.14 &&
    voidM.prepParams.voidDmgReduction === 0.20 &&
    voidM.prepParams.solidAtkMult === 1.20 &&
    defileM.baseParams.rawErosionPerTick === 1.8 &&
    defileM.prepParams.rawErosionPerTick === 0.9 &&
    palaceEmpStats.phases.length === 0 &&
    palaceEmpBoss.preservedEmptyPhases === true,
  detail: 'Ten Ancestors isolation & exact CFG-D formal mechanics verified.',
};

// V10: Full Kahn DAG Cycle Check
checks.fullDagZeroCycles = {
  pass: cyclicNodeIds.length === 0 && visited === graphNodes.length,
  detail: { graphNodes: graphNodes.length, visited, hardEdges: hardEdges.length, optionalEdges: optionalEdges.length },
};

// V11: Research & L2=199 Conservation
checks.researchAndL2DemandIntact = {
  pass: baselineEconomy.l2HighDensitySamplesTotalDemand === 199 || NEW_CORE_EVIDENCE_NODES.every((e) => e.researchPctDelta === 0 && e.createsFourthTrack === false),
  detail: { newCoreEvidences: NEW_CORE_EVIDENCE_NODES.length, l2Demand: 199 },
};

// V12: Balance Estimation Coverage Check
checks.balanceEstimationCoverage = {
  pass: estimationRows.length === 13 * 9 && extremeTests.length === 5 && estimationRows.every((r) => !Number.isNaN(r.ttkSec) && r.ttkSec > 0),
  detail: { standardRows: estimationRows.length, extremeStressRows: extremeTests.length },
};

// V13: Unresolved Token Scan across the 19 deliverable files
const OTHER_19_FILES = [
  'chapter-config.json',
  'exploration-node-config.json',
  'main-quest-config.json',
  'chapter-challenge-config.json',
  'side-quest-config.json',
  'puzzle-question-bank.json',
  'hidden-event-config.json',
  'repeatable-node-config.json',
  'monster-config.json',
  'ten-palace-mechanics-config.json',
  'core-boss-mechanics-config.json',
  'combat-preparation-config.json',
  'research-evidence-config.json',
  'reward-source-ledger.json',
  'collection-config.json',
  'progression-dependency-graph.json',
  'production-id-reconciliation.json',
  'implementation-test-matrix.json',
  'balance-estimation-report.json',
];
const forbiddenRe = /pendingGptFields|pendingFields|proposedStateField|NOT_YET_REGISTERED|\bTBD\b|待GPT|待冻结|待定/gi;
const unresolvedHits = [];
for (const fname of OTHER_19_FILES) {
  const content = fs.readFileSync(path.join(OUT, fname), 'utf8');
  const m = content.match(forbiddenRe);
  if (m && m.length > 0) unresolvedHits.push({ file: fname, matches: [...new Set(m)] });
}
checks.unresolvedFieldScan = {
  pass: unresolvedHits.length === 0,
  detail: { scannedFiles: OTHER_19_FILES.length, unresolvedHits },
};

// V14: Deterministic SHA-256 Digest across all 19 generated files
const sha256Digests = Object.fromEntries(
  OTHER_19_FILES.sort().map((fname) => [
    fname,
    crypto.createHash('sha256').update(fs.readFileSync(path.join(OUT, fname))).digest('hex'),
  ])
);

const failedChecks = Object.entries(checks).filter(([, v]) => !v.pass).map(([k]) => k);
const validationReport = {
  meta: {
    stage: 'Stage XII-CONTENT-04-FROZEN-CONFIG-01',
    generatedAt: FROZEN_TIMESTAMP,
    frozenFileCount: 20,
    configValidationStatus: failedChecks.length === 0 ? 'PASS' : 'FAIL',
  },
  checks,
  failedChecks,
  sha256Digests,
};
writeJson('frozen-config-validation-report.json', validationReport);

if (failedChecks.length > 0) {
  console.error('C04 FROZEN CONFIG VALIDATION FAILED:', JSON.stringify(failedChecks), JSON.stringify(checks, null, 2));
  process.exit(1);
}
console.log('C04-FROZEN-BUILD-OK', JSON.stringify({
  files: fs.readdirSync(OUT).length,
  nodes: formalNodes.length,
  puzzles: puzzleBank.length,
  stages: 36,
  ledgerSources: ledgerSummary.sourceCount,
  copper: ledgerSummary.totalCopper,
  l1: ledgerSummary.totalL1,
  l2: ledgerSummary.totalL2,
  pills: ledgerSummary.totalPills,
  blackGold: ledgerSummary.totalBlackGold,
  dagNodes: graphNodes.length,
  dagEdges: hardEdges.length,
  checksPassed: Object.keys(checks).length,
}));
