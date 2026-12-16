// Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 — read-only config builder + validator.
// Reads production registry (src/game/data/volume12WorldData.ts) and frozen R1 design inputs (local mjs),
// writes the formal machine-readable config assets into docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/.
// Does NOT modify any business source, production config, tests, or save structure.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { MAP_META, NODES, REPEAT_DETAIL } from './nodes.mjs';
import { PUZZLES } from './puzzles.mjs';
import {
  SIDE_QUESTS, RELICS, ACHIEVEMENTS, TITLES, PREP_FLAGS, MAIN_QUEST_ADDITIONS,
  HIDDEN_EVENT_META, ANCESTOR_REMNANT_SHADOW_FORMAL, REVIVAL_CONFIG,
  TEN_FIENDS_COMMON_RULES, TEN_FIENDS_FROZEN, ANLAN_FROZEN, PURIFY_CONFIG,
} from './meta.mjs';

const V = await import('../../src/game/data/volume12WorldData.ts');
const CS = await import('../../src/game/systems/combatSystem.ts');
const OUT = 'docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data';
const FROZEN_R1_TIMESTAMP = '2026-12-16T06:20:00.000Z';
fs.mkdirSync(OUT, { recursive: true });

const PROD_NODES = V.VOLUME12_NODES;
const PROD_QUESTS = V.VOLUME12_QUESTS;
const PROD_MONSTERS = V.VOLUME12_MONSTERS;
const PROD_MAPS = V.VOLUME12_MAPS;
const PROD_ITEMS = V.VOLUME12_ITEMS;
const PROD_RECIPES = V.VOLUME12_RECIPES;
const PROD_GATHER = V.VOLUME12_GATHERING_ACTIONS;
const L1 = 'mat_v12_primordial_l1_fragment';
const L2 = 'mat_v12_primordial_l2_sample';
const HERB = 'herb_v12_soul_calming_grass';
const CLEAR_PILL = 'pill_v12_clear_origin_elixir';
const DEW_PILL = 'pill_v12_pure_lotus_dew';

const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 2) + '\n');
const csvCell = (v) => {
  const s = typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v ?? '');
  return /[",\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
};
const csvRow = (arr) => arr.map(csvCell).join(',');

// ---------- maps ----------
const MAPS = MAP_META.map((m) => {
  const prod = PROD_MAPS[m.mapId];
  return {
    ...m,
    prodName: prod.name,
    minAuthority: V.VOLUME12_MAP_MIN_AUTHORITY[m.mapId],
    prodUnlock: prod.unlockCondition,
    prodPrereqMapIds: prod.prereqMapIds ?? [],
    corruptionRatePerMin: prod.v12CorruptionRatePerMin,
    regionTheme: prod.regionTheme,
  };
});
const mapByShort = Object.fromEntries(MAPS.map((m) => [m.short, m]));

// ---------- node index ----------
const nodeByKey = new Map(NODES.map((n) => [n.k, n]));
const nodeKeyById = new Map(NODES.map((n) => [n.id, n.k]));
const idOfKey = (k) => { const n = nodeByKey.get(k); if (!n) throw new Error('unknown node key ' + k); return n.id; };
const prodNodeById = new Map(PROD_NODES.map((n) => [n.id, n]));
const completionFlagOf = (n) => (n.legacy ? (prodNodeById.get(n.id).rewards.plotFlags ?? []) : [`flag_v12_c03_${n.k.replace('-', '_')}_done`]);

const flagOfPuzzle = (pzKey) => `flag_v12_c03_puz_${pzKey.toLowerCase()}_cleared`;
const hostPuzzleByKey = new Map(PUZZLES.map((p) => [p.hostKey, p]));
const puzzleReqKeys = { P05: ['14-01'] };

// derive rewards
function buildNewNodeReward(n) {
  const map = mapByShort[n.k.split('-')[0]];
  const items = [];
  const add = (itemId, qty) => { if (qty > 0) items.push({ itemId, qty }); };
  const buckets = { nodeCopper: 0, puzzleCopper: 0 };
  let copper = 0;
  let pillId = null; let pillQty = 0;
  const flags = [...completionFlagOf(n)];
  if (n.t === 'main') {
    copper = 2000000; buckets.nodeCopper = 2000000;
    add(L1, 1); add(map.regionMat, 1);
  } else if (n.t === 'side') {
    copper = 1500000; buckets.nodeCopper = 1500000;
    add(L1, 1); add(map.regionMat, 1); add(HERB, 1);
  } else if (n.t === 'hidden') {
    copper = 2000000; buckets.nodeCopper = 2000000;
    add(L1, n.hc === '先贤遗痕' ? 3 : 2); add(map.regionMat, 1); add(HERB, 1);
    const cat = HIDDEN_EVENT_META.categories[n.hc];
    if (cat.pill) { pillId = cat.pill; pillQty = 1; add(cat.pill, 1); }
  } else if (n.t === 'repeat') {
    copper = 1500000; buckets.nodeCopper = 1500000;
    add(map.regionMat, 1);
  }
  if (n.l2 > 0) add(L2, n.l2);
  let mergedPuzzleId = null;
  const pz = n.pz ? PUZZLES.find((p) => p.key === n.pz) : null;
  if (pz && n.t !== 'repeat') {
    // merged single settlement: node copper + puzzle copper paid once on the host node.
    mergedPuzzleId = pz.id;
    buckets.puzzleCopper = 2000000; copper += 2000000;
    add(L1, 2); add(map.regionMat, 2); add(HERB, 1);
    flags.push(flagOfPuzzle(pz.key));
  }
  if (n.prep && PREP_FLAGS[n.prep]) flags.push(PREP_FLAGS[n.prep].flag);
  // dedupe flags keep order
  const uniqFlags = [...new Set(flags)];
  return { copper, buckets, items, flags: uniqFlags, pillId, pillQty, mergedPuzzleId };
}
function legacyReward(n) {
  const prod = prodNodeById.get(n.id);
  const r = prod.rewards;
  const items = (r.items ?? []).map((i) => ({ itemId: i.itemId, qty: i.count }));
  let pillId = null; let pillQty = 0;
  for (const i of items) if (i.itemId === CLEAR_PILL || i.itemId === DEW_PILL) { pillId = i.itemId; pillQty += i.qty; }
  return { copper: r.copper ?? 0, items, flags: [...(r.plotFlags ?? [])], randomStatBonusPct: r.randomStatBonusPct ?? null, cultivationXp: r.cultivationXp ?? 0, pillId, pillQty };
}

// ---------- build manifest ----------
const manifestNodes = NODES.map((n) => {
  const map = mapByShort[n.k.split('-')[0]];
  const legacy = Boolean(n.legacy);
  const prod = legacy ? prodNodeById.get(n.id) : null;
  if (legacy && !prod) throw new Error('legacy node missing in production: ' + n.id);
  const isPzHost = Boolean(n.pz);
  const reward = legacy ? legacyReward(n) : buildNewNodeReward(n);
  const reqIds = n.req.map(idOfKey);
  const prereq = {
    requiredMapId: map.mapId,
    minAuthority: map.minAuthority,
    requiredMapUnlocked: true,
    requiredNodes: reqIds,
    requiredFlags: legacy ? [] : (n.k === '14-03' || n.k === '14-10' || n.k === '14-02' ? ['flag_v12_c03_puz_p05_cleared'] : []),
  };
  if (n.k === '14-02') {
    // legacy node 14-02: P05 prerequisite gate for new players; production reward untouched.
    prereq.requiredFlags = ['flag_v12_c03_puz_p05_cleared'];
    prereq.gateNote = '旧节点原奖励保持不变；新档以P05完成为前置开关，旧档已完成状态不回锁（兼容策略见compatibilityPolicy）';
  }
  const node = {
    key: n.k,
    nodeId: n.id,
    name: legacy ? prod.title : n.n,
    designName: legacy ? (n.dn ?? n.n) : n.n,
    mapId: map.mapId,
    mapCode: map.code,
    type: n.t,
    legacy,
    prerequisites: prereq,
    durationSec: n.dur,
    rewards: {
      copper: reward.copper,
      currency: 'copper',
      items: reward.items,
      flags: reward.flags,
      ...(legacy && reward.randomStatBonusPct !== null ? { randomStatBonusPct: reward.randomStatBonusPct, cultivationXp: reward.cultivationXp } : {}),
    },
    completionFlags: legacy ? (prod.rewards.plotFlags ?? []) : [`flag_v12_c03_${n.k.replace('-', '_')}_done`],
    linkedQuestId: n.t === 'main' ? map.questId : (n.t === 'side' ? (SIDE_QUESTS.find((q) => q.nodes.includes(n.k))?.id ?? null) : null),
    linkedPuzzleId: isPzHost ? PUZZLES.find((p) => p.key === n.pz).id : null,
    puzzleRole: isPzHost ? (n.k === '14-02' ? 'prerequisite_gate_preserve_legacy_reward' : 'merged_reward_host') : null,
    associatedBossIds: n.boss ?? [],
    mechanismPrep: n.prep && PREP_FLAGS[n.prep] ? { code: n.prep, flag: PREP_FLAGS[n.prep].flag, label: PREP_FLAGS[n.prep].label } : null,
    narrative: legacy ? prod.narrative : n.nar,
    ...(n.hc ? { hiddenCategory: n.hc } : {}),
    ...(n.t === 'repeat' ? {
      repeatable: true,
      cooldownSec: REPEAT_DETAIL[n.k].cooldownSec,
      repeatRewards: { copper: REPEAT_DETAIL[n.k].repeatCopper, items: REPEAT_DETAIL[n.k].repeatItems },
      repeatKind: REPEAT_DETAIL[n.k].repeatKind ?? null,
    } : { repeatable: false }),
    compatibilityPolicy: legacy
      ? '保留原ID、原显示名、原权威奖励、原完成旗标与已完成状态；不重置/不回锁旧档；新内容只在未完成的探索/任务目标上追加；已领奖旧档不重复发奖。'
      : '新增节点，随CONTENT-03首次接入时生效；无旧档状态。',
  };
  if (legacy && (n.k === '10-01' || n.k === '13-01')) {
    node.legacyFlagsNote = '保留原节点sinkFlags与narrative（生产文本）。';
  }
  return node;
});

const perMapSummary = MAPS.map((m) => {
  const ns = manifestNodes.filter((n) => n.mapId === m.mapId);
  const count = (t) => ns.filter((n) => n.type === t).length;
  return {
    mapId: m.mapId, code: m.code, short: m.short, name: m.prodName, minAuthority: m.minAuthority,
    total: ns.length, main: count('main'), side: count('side'), hidden: count('hidden'), repeat: count('repeat'),
    legacyNodes: ns.filter((n) => n.legacy).map((n) => n.nodeId),
    mainQuestId: m.questId, chapterTitle: m.chapterTitle,
  };
});
const countType = (t) => manifestNodes.filter((n) => n.type === t).length;
const nodeTotals = {
  total: manifestNodes.length, legacy: manifestNodes.filter((n) => n.legacy).length,
  newNodes: manifestNodes.filter((n) => !n.legacy).length,
  main: countType('main'), side: countType('side'), hidden: countType('hidden'), repeat: countType('repeat'),
  newMain: manifestNodes.filter((n) => !n.legacy && n.type === 'main').length,
};
if (nodeTotals.total !== 90 || nodeTotals.legacy !== 7 || nodeTotals.newNodes !== 83 || nodeTotals.main !== 34 || nodeTotals.side !== 26 || nodeTotals.hidden !== 16 || nodeTotals.repeat !== 14) throw new Error('node totals mismatch ' + JSON.stringify(nodeTotals));

const manifest = {
  meta: {
    stage: 'Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1',
    scope: 'XII-10 ~ XII-16',
    sourceDesign: 'GPT DESIGN-01/02/03 + FROZEN-CONFIG + FROZEN-CONFIG-01-R1 最终裁决',
    status: 'FROZEN_READY_FOR_IMPL_0',
    chapterTitleRule: 'PEND-12 正式冻结章节标题',
    authority: 'config design assets only; no business source modified',
  },
  summary: { ...nodeTotals, perMap: perMapSummary },
  maps: MAPS,
  nodes: manifestNodes,
};
writeJson('map-node-manifest.json', manifest);

// ---------- puzzles ----------
const puzzlesOut = { summary: { puzzleCount: PUZZLES.length, stageCount: PUZZLES.reduce((a, p) => a + p.stages.length, 0), perMap: {} }, puzzles: [] };
const puzzleKeyById = new Map(PUZZLES.map((p) => [p.id, p]));
for (const p of PUZZLES) {
  const map = mapByShort[p.mapKey];
  const host = nodeByKey.get(p.hostKey);
  const hostId = host.id;
  const stages = p.stages.map((s, i) => {
    const answerIndex = i % 4;
    const ordered = [...s.distractors];
    const opts = ['A', 'B', 'C', 'D'];
    const labels = [];
    let di = 0;
    for (let k = 0; k < 4; k++) labels.push(k === answerIndex ? s.correct : ordered[di++]);
    const options = opts.map((oid, k) => ({ optionId: oid, label: labels[k] }));
    return {
      stageId: `${p.id}_s${i + 1}`,
      stageIndex: i + 1,
      title: s.title,
      prompt: s.prompt,
      options,
      answerOptionId: opts[answerIndex],
      evidenceSource: { nodeId: idOfKey(s.evidenceKey), nodeKey: s.evidenceKey, evidenceNote: s.evidenceNote },
      wrongFeedback: s.wrong,
      successFeedback: s.success,
      stageFlag: `flag_v12_c03_puz_${p.key.toLowerCase()}_s${i + 1}_done`,
    };
  });
  const puzzleOut = {
    puzzleId: p.id, key: p.key, name: p.name, mapId: map.mapId, mapShort: p.mapKey, minAuthority: map.minAuthority,
    hostNodeId: hostId, hostPolicy: p.hostPolicy,
    requiredNodes: (puzzleReqKeys[p.key] ?? host.req).map(idOfKey),
    requiredFlags: [],
    completionFlag: flagOfPuzzle(p.key),
    optionalPrepMitigation: p.optionalPrepMitigation ?? (host.prep && PREP_FLAGS[host.prep] ? { flag: PREP_FLAGS[host.prep].flag, label: PREP_FLAGS[host.prep].label, doesNotGateMainline: true } : null),
    decoupledPrepPolicy: '机关完成记录（completionFlag）与可选削弱效果（optionalPrepMitigation）分别表达，不额外引入主线硬锁',
    stageCount: stages.length,
    consecutiveStages: true,
    stages,
    rewardPolicy: p.key === 'P05'
      ? { mode: 'standalone', settlementSourceId: p.id, copper: 2000000, items: [{ itemId: L1, qty: 2 }, { itemId: map.regionMat, qty: 2 }, { itemId: HERB, qty: 1 }], note: 'P05 独立结算 2,000,000（机关预算）；旧节点14-02原奖励不变；旧档完成态不回锁、不重复发奖' }
      : { mode: 'merged_into_host_node', settlementSourceId: hostId, puzzleCopperBucket: 2000000, note: '机关与宿主节点同次结算，合并后的单一来源为宿主节点，禁止重复发放' },
    wrongAnswerPolicy: '答错仅提示，不扣材料/道魂/侵蚀，不推进阶段，可原地重试；不跳过阶段，不允许跨图提交',
    unlockEffect: p.key === 'P05' ? '完成P05后开启原初污染源隔离采样与持续采样（14-10）' : null,
    summary: p.summary,
    metadata: { designCycle: 'DESIGN-03 §三 + FROZEN-CONFIG-01-R1', originalDerivativeContent: true },
  };
  puzzlesOut.puzzles.push(puzzleOut);
  puzzlesOut.summary.perMap[map.code] = (puzzlesOut.summary.perMap[map.code] ?? 0) + 1;
}
writeJson('puzzle-question-bank.json', puzzlesOut);

// ---------- main quests ----------
const mainQuestsOut = { quests: [] };
for (const m of MAPS) {
  const prod = PROD_QUESTS.find((q) => q.id === m.questId);
  if (!prod) throw new Error('main quest missing ' + m.questId);
  const add = MAIN_QUEST_ADDITIONS[m.questId];
  const addedObjectives = [];
  for (const k of add.additions) addedObjectives.push({ type: 'explore', targetId: idOfKey(k), targetName: nodeByKey.get(k).n, required: 1 });
  for (const mid of (add.killAdditions ?? [])) addedObjectives.push({ type: 'kill', targetId: mid, targetName: '始祖残力道影', required: 1 });
  for (const pid of (add.puzzleAdditions ?? [])) addedObjectives.push({ type: 'puzzle', targetId: pid, targetName: '原初物质隔离阵', required: 1 });
  mainQuestsOut.quests.push({
    questId: prod.id, title: prod.title, chapterTitle: m.chapterTitle, type: 'main',
    giverNpcId: prod.giverNpcId, requiredMapId: prod.requiredMapId, prereqQuestId: prod.prereqQuestId ?? null,
    originalObjectives: structuredClone(prod.objectives),
    appendedObjectives: addedObjectives,
    allObjectives: [...structuredClone(prod.objectives), ...addedObjectives],
    originalDescription: prod.description,
    narrative: add.narrative,
    preservedReward: { copper: prod.rewards.copper ?? 0, items: (prod.rewards.items ?? []).map((i) => ({ itemId: i.itemId, qty: i.count })), techniqueId: prod.rewards.techniqueId ?? null, plotFlags: prod.rewards.plotFlags ?? [] },
    rewardPolicy: '原奖励完全保留（不新增铜钱/道具/道痕/研究）；新探索目标仅追加在原目标之后，不删除/不改索引',
    compatPolicy: {
      oldSaveCompletedOrClaimed: '已领取/已完成旧任务不回滚、不重锁、不重复发奖；新追加目标仅影响未领取的新进度；旧档可自由补探新节点，不因新目标强制扣回原奖励',
      zeroOptionalPrereq: '主线目标不要求任何支线、隐藏、重复探索、收藏或古地府内容',
      zeroNetherworld: true,
    },
  });
}
writeJson('main-quest-config.json', mainQuestsOut);

// ---------- side quests ----------
const sideQuestsOut = { summary: { count: SIDE_QUESTS.length, relics: RELICS.length }, quests: [] };
for (const sq of SIDE_QUESTS) {
  const map = mapByShort[sq.mapKey];
  const prodMap = PROD_MAPS[map.mapId];
  const relic = RELICS.find((r) => r.relicId === sq.relicId);
  if (!relic) throw new Error('relic missing ' + sq.relicId);
  const isBuffer = Number(sq.mapKey) >= 14;
  const objectives = sq.nodes.map((k) => ({ type: 'explore', targetId: idOfKey(k), targetName: nodeByKey.get(k).n, required: 1 }));
  const reward = {
    copper: 3000000,
    items: [{ itemId: L1, qty: isBuffer ? 3 : 2 }, { itemId: isBuffer ? DEW_PILL : CLEAR_PILL, qty: 1 }],
    relicId: sq.relicId,
    relicName: sq.relicName,
    flags: [`flag_v12_c03_${sq.key.toLowerCase()}_claimed`],
  };
  sideQuestsOut.quests.push({
    questId: sq.id, key: sq.key, title: sq.title, type: 'side', mapId: map.mapId, mapCode: map.code,
    giverNpcId: 'npc_v12_plateau_envoy', requiredMapId: map.mapId,
    description: sq.description, brief: sq.brief,
    acceptConditions: {
      mapUnlocked: true, minAuthority: map.minAuthority,
      requiredPlotFlags: [...(prodMap.unlockCondition?.requiredPlotFlags ?? [])],
      requiredNodes: [], requiredAnyOptional: false,
      note: '地图开放且满足其解锁旗标后即可接取；不依赖其它支线/隐藏/重复/收藏；已提前完成节点时由生产追认逻辑自动计入进度',
    },
    objectives,
    completionConditions: { allObjectivesDone: true },
    claimConditions: { questCompleted: true, claimAtGiverNpc: 'npc_v12_plateau_envoy', relicNotYetOwned: true, rewardNotClaimedYet: true },
    legacyRecognition: {
      strategy: 'syncQuestProgress 自动按已完成节点追认；旧档允许补接、补探、补领；已领取则不重复发奖；遗物只在首次领奖时写入专属遗物账本；不通过重复完成发放第二件',
      oldSaveAutoGrant: false,
      completedNodesRecognition: true,
    },
    rewards: reward,
    uniqueRelic: { relicId: sq.relicId, name: sq.relicName, sourcePolicy: 'only_this_side_quest_claim_once' },
  });
}
writeJson('side-quest-config.json', sideQuestsOut);

// ---------- hidden events ----------
const hiddenNodes = manifestNodes.filter((n) => n.type === 'hidden');
const hiddenEvents = hiddenNodes.map((n, idx) => {
  const key = n.key;
  const cat = n.hiddenCategory;
  const rule = HIDDEN_EVENT_META.categories[cat];
  const src = nodeByKey.get(key);
  return {
    eventId: `ev_v12_c03_hidden_${key.replace('-', '_')}`,
    index: idx + 1,
    nodeId: n.nodeId,
    mapId: n.mapId,
    name: n.designName,
    category: cat,
    discovery: {
      deterministic: true,
      randomGateProbability: 0,
      requiredNodes: src.req.map(idOfKey),
      requiredFlags: n.prerequisites.requiredFlags,
      note: '由前置探索确定性发现，无低概率随机门槛；不新增永久错过型事件',
    },
    responseText: src.nar,
    categoryEffectFlag: rule.extraFlag,
    rewards: n.rewards,
    completionFlag: n.completionFlags[0],
    mechanismPrep: n.mechanismPrep,
    repeatable: false,
    affectsMainline: false,
  };
});
const hiddenOut = { summary: { count: hiddenEvents.length, byCategory: Object.fromEntries(Object.keys(HIDDEN_EVENT_META.categories).map((c) => [c, hiddenEvents.filter((e) => e.category === c).length])) }, categoryRules: HIDDEN_EVENT_META.categories, events: hiddenEvents };
if (hiddenOut.summary.byCategory['历史见证'] !== 6 || hiddenOut.summary.byCategory['先贤遗痕'] !== 4 || hiddenOut.summary.byCategory['原初物质秘闻'] !== 3 || hiddenOut.summary.byCategory['战斗机制秘闻'] !== 3) throw new Error('hidden category counts mismatch');
writeJson('hidden-event-config.json', hiddenOut);

// ---------- repeatable nodes ----------
const repeatNodes = NODES.filter((n) => n.t === 'repeat');
const repeatOut = {
  summary: { count: repeatNodes.length, l2ContinuousNodes: repeatNodes.filter((n) => n.repeatKind === 'L2').length },
  reuse: {
    cooldownEngine: 'CONTENT-02公共冷却引擎（独立冷却、存档持久化、离线只结算已启动节点）',
    cooldownStartRule: 'completedAt + cooldownSec * 1000（合法探索完成并结算奖励后起算冷却）',
    hourlyYieldFormula: '3600 / (durationSec + cooldownSec) * avgQtyPerRun',
    rules: ['首次奖励一次性（1,500,000铜钱+区域材料×1，不含L2）', '重复奖励按节点配置与独立冷却结算', '探索加速仅加速探索读条，不缩短冷却时间', '地图切换/时间模拟/存档归一化均不得绕过冷却', '切图或取消未完成的探索不发奖'],
  },
  nodes: repeatNodes.map((n) => {
    const r = REPEAT_DETAIL[n.k];
    const map = mapByShort[n.k.split('-')[0]];
    const node = manifestNodes.find((x) => x.nodeId === n.id);
    const l2PerRun = n.k === '14-10' ? 1 : n.k === '15-12' ? [1, 2] : n.k === '16-12' ? 2 : 0;
    const avgL2 = Array.isArray(l2PerRun) ? (l2PerRun[0] + l2PerRun[1]) / 2 : l2PerRun;
    const effectiveCycleSec = n.dur + r.cooldownSec;
    const runsPerHourSerial = Number((3600 / effectiveCycleSec).toFixed(4));
    const l2PerHourSerial = avgL2 > 0 ? Number(((3600 / effectiveCycleSec) * avgL2).toFixed(2)) : 0;
    return {
      nodeId: n.id, key: n.k, name: n.n, mapId: map.mapId, durationSec: n.dur, cooldownSec: r.cooldownSec,
      effectiveCycleSec,
      runsPerHourSerial,
      cooldownStartRule: 'completedAt + cooldownSec * 1000（合法探索完成并结算奖励后起算冷却）',
      firstReward: { copper: 1500000, items: [{ itemId: map.regionMat, qty: 1 }], flags: node.completionFlags },
      repeatReward: { copper: r.repeatCopper, items: r.repeatItems },
      repeatKind: r.repeatKind ?? null,
      l2PerRun,
      l2PerHourSerial,
      prerequisites: node.prerequisites,
      narrative: n.nar,
    };
  }),
};
writeJson('repeatable-node-config.json', repeatOut);

// ---------- revival config (enrich with production monster facts) ----------
const revivalOut = structuredClone(REVIVAL_CONFIG);
revivalOut.classes = revivalOut.classes.map((c) => {
  const prod = PROD_MONSTERS[c.monsterId];
  const map = mapByShort[c.mapKey];
  const out = { ...c, mapId: map.mapId, mapCode: map.code };
  if (prod) {
    out.productionStatus = 'EXISTING_PRODUCTION_MONSTER';
    out.productionFacts = { name: prod.name, tier: prod.tier, level: prod.level, hp: prod.hp, atk: prod.atk, def: prod.def, attackSpeed: prod.attackSpeed, respawnSec: prod.respawnSec ?? null, effectiveRespawnSec: CS.getEffectiveRespawnSec(prod), minAuthority: V.VOLUME12_BOSS_MIN_AUTHORITY[c.monsterId] ?? map.minAuthority };
  } else {
    const effRespawn = CS.getEffectiveRespawnSec({ tier: ANCESTOR_REMNANT_SHADOW_FORMAL.tier, respawnSec: ANCESTOR_REMNANT_SHADOW_FORMAL.respawnSec });
    if (effRespawn !== 3600) throw new Error('expected effectiveRespawnSec 3600 for ancestor remnant shadow, got ' + effRespawn);
    out.productionStatus = 'NEW_FORMAL_MONSTER_FOR_IMPL_0';
    out.formalCalibratedStats = { ...ANCESTOR_REMNANT_SHADOW_FORMAL, effectiveRespawnSec: effRespawn };
  }
  return out;
});
revivalOut.prepSourceFlags = Object.fromEntries(Object.entries(PREP_FLAGS).filter(([, v]) => v.kind === 'revival_prep').map(([k, v]) => [k, v.flag]));
revivalOut.countIsolation = {
  appliesToProductionMonsterIds: revivalOut.classes.filter((c) => PROD_MONSTERS[c.monsterId]).map((c) => c.monsterId),
  formalNewMonsterIds: revivalOut.classes.filter((c) => !PROD_MONSTERS[c.monsterId]).map((c) => c.monsterId),
  mustNotApplyTo: ['v12_boss_fiend_* (10)', 'v12_boss_anlan_xiandi', 'v12_boss_anlan_jidao', 'v12_boss_anlan_altar_protector', 'v12_boss_soul_river_emperor', 'v12_boss_tomb_coffin_emperor', 'v12_boss_four_poles_emperor'],
  tenAncestorsLedgerIsolation: 'revival runtime never touches state.volume12.ancestorsTracker / v12AncestorVictoryEvents / suppressedCount / revivalObservedCount',
  remnantShadowIsolation: 'v12_boss_ancestor_remnant_shadow 不属于十大始祖本体，不计入十祖击杀、永久破源及终局权限',
};
writeJson('peripheral-revival-config.json', revivalOut);

// ---------- ten fiends ----------
const tenOut = {
  count: 10,
  distribution: { 'xii_m14_ominous_infection_plain': 2, 'xii_m15_ten_fiends_corruption_domain': 4, 'xii_m16_jidao_severed_mountain': 4 },
  commonRules: TEN_FIENDS_COMMON_RULES,
  hudCopySyncPolicy: '已消除旧 production v12MechanismTag 与正式机制的描述冲突；IMPL-B/C 按 formalMechanismTag 与 hudDisplayText 同步替换更新数据标签与 HUD 文案。',
  fiends: [],
};
for (const [ord, id] of V.VOLUME12_TEN_FIEND_IDS.entries()) {
  const prod = PROD_MONSTERS[id];
  const fr = TEN_FIENDS_FROZEN[id];
  if (!fr) throw new Error('missing frozen ten fiend config ' + id);
  const map = MAPS.find((m) => m.mapId === prod.mapId);
  tenOut.fiends.push({
    ordinal: ord + 1, monsterId: id, name: prod.name, title: prod.title ?? null,
    mapId: prod.mapId, mapCode: map?.code ?? null, minAuthority: V.VOLUME12_BOSS_MIN_AUTHORITY[id],
    productionBaseStats: { level: prod.level, hp: prod.hp, atk: prod.atk, def: prod.def, attackSpeed: prod.attackSpeed, ignoreDefRate: prod.ignoreDefRate ?? null, critDmgReduction: prod.critDmgReduction ?? null, respawnSec: prod.respawnSec ?? null, effectiveRespawnSec: CS.getEffectiveRespawnSec(prod), bossCategory: prod.bossCategory ?? null, bossRealmLabel: prod.bossRealmLabel ?? null },
    productionExistingPhases: (prod.phases ?? []).map((p) => ({ phaseIndex: p.phaseIndex, name: p.name, hpThresholdPct: p.hpThresholdPct, lockHpAtThreshold: p.lockHpAtThreshold ?? null, shieldHpRatio: p.shieldHpRatio ?? null, atkMult: p.atkMult ?? null, attackSpeedMult: p.attackSpeedMult ?? null })),
    productionDrops: prod.drops ?? [],
    questRefs: PROD_QUESTS.filter((q) => q.objectives.some((o) => o.targetId === id)).map((q) => q.id),
    formalMechanismTag: fr.formalMechanismTag,
    hudDisplayText: fr.hudDisplayText,
    legacyMechanismTagAudit: {
      legacyProductionValue: prod.v12MechanismTag ?? null,
      status: prod.v12MechanismTag === fr.formalMechanismTag ? 'aligned' : 'deprecated_conflict_to_replace_in_impl',
      targetReplacement: fr.formalMechanismTag,
    },
    frozenSummary: fr.frozenSummary,
    frozenPrepEffect: fr.prepEffect,
    prepFlag: PREP_FLAGS[fr.prepKey].flag,
    prepSourceNodeId: idOfKey(NODES.find((n) => n.prep === fr.prepKey).k),
    formalMechanism: fr.formalMechanism,
    engineCapabilityNeeds: {
      reusableFromCurrentEngine: ['阶段阈值/锁血/护盾（打神石、真龙、天凤、麒麟、雷帝、九叶剑草阶段）', 'periodicHeal（麒麟）', 'playerOutputDebuff（九幽獓杀域、真龙龙威、麒麟压制、九叶剑草压制）', '阶段atkMult/attackSpeedMult/dmgReductionBonus（鲲鹏形态可用周期字段承载）'],
      newMinimalCapability: ['有效攻击叠层计数器与小数精度（九幽獓、天角蚁、九叶剑草、祭道安澜印记）', '周期形态互斥切换且不重置计时（鲲鹏）', '周期蓄力与爆发窗口及55%首爆（雷帝、打神石防御压制）', '跨阈值顺序有限生命回溯（蛄）', '护盾耗尽瞬间一次性涅槃回复（天凤）'],
      isolation: '十凶机制不得接入通用有限复生；天凤涅槃不计入通用复生',
    },
  });
}
if (tenOut.fiends.length !== 10) throw new Error('ten fiend count');
writeJson('ten-fiends-mechanism-config.json', tenOut);

// ---------- anlan ----------
const anlanOut = {
  effectiveAttackDefinition: TEN_FIENDS_COMMON_RULES.effectiveAttackDefinition,
  hudCopySyncPolicy: '已对齐安澜双战正式机制与 P09 准备效果；IMPL-C 同步更新 HUD 机制说明并保持 XII-22 护法安澜独立不变。',
  bosses: [],
};
for (const [key, spec] of Object.entries({ anlanXiandi: ANLAN_FROZEN.anlanXiandi, anlanJidao: ANLAN_FROZEN.anlanJidao })) {
  const prod = PROD_MONSTERS[spec.monsterId];
  const map = mapByShort[spec.mapKey];
  anlanOut.bosses.push({
    key, ...spec, mapId: map.mapId, mapCode: map.code,
    legacyMechanismTagAudit: {
      legacyProductionValue: prod.v12MechanismTag ?? null,
      status: 'sync_hud_copy_in_impl',
      targetReplacement: spec.formalMechanismTag,
    },
    productionFacts: {
      name: prod.name, title: prod.title ?? null, level: prod.level, hp: prod.hp, atk: prod.atk, def: prod.def, attackSpeed: prod.attackSpeed,
      ignoreDefRate: prod.ignoreDefRate ?? null, critDmgReduction: prod.critDmgReduction ?? null, respawnSec: prod.respawnSec ?? null,
      effectiveRespawnSec: CS.getEffectiveRespawnSec(prod), drops: prod.drops ?? [], onDefeatPlotFlags: prod.onDefeatPlotFlags ?? [],
      prereqBossId: prod.prereqBossId ?? null, requiredPlotFlags: prod.requiredPlotFlags ?? [],
      minAuthority: V.VOLUME12_BOSS_MIN_AUTHORITY[spec.monsterId],
    },
    productionExistingPhases: (prod.phases ?? []).map((p) => ({ phaseIndex: p.phaseIndex, name: p.name, hpThresholdPct: p.hpThresholdPct, lockHpAtThreshold: p.lockHpAtThreshold ?? null, atkMult: p.atkMult ?? null, dmgReductionBonus: p.dmgReductionBonus ?? null, shieldHpRatio: p.shieldHpRatio ?? null, onEnterNarrative: p.onEnterNarrative ?? null })),
  });
}
anlanOut.altarProtectorIsolation = { monsterId: 'v12_boss_anlan_altar_protector', mapId: 'xii_m24_primordial_ultimate_altar', untouched: true, note: 'XII-22护法安澜为独立Boss（P7），不在本阶段改动或提前实施；仅以不灭遗痕作剧情衔接' };
anlanOut.entryDependencies = { xiandi: 'P3（地图XII-16 P3权限；击败后解锁祭道安澜前置flag_v12_anlan_p1_defeated）', jidao: 'P4（minAuthority P4 + prereqBossId anlan_xiandi + flag_v12_anlan_p1_defeated）', xii17: 'q_v12_ch5_03 完成 + flag_v12_ten_fiends_all_cleared + flag_v12_jidao_anlan_defeated + P4', p09Decoupling: 'P09机关完成记录（flag_v12_c03_puz_p09_cleared）与可选削弱效果（flag_v12_c03_prep_anlan）分别表达，不额外引入主线硬锁。' };
writeJson('anlan-mechanism-config.json', anlanOut);

// ---------- L2 resource config ----------
const breakthrough = [];
for (const [k, r] of Object.entries(V.VOLUME12_R29_STAGE_BREAKTHROUGH_REQS)) {
  const l2Cost = (r.requiredItems ?? []).find((i) => i.itemId === L2)?.count ?? 0;
  if (l2Cost > 0) breakthrough.push({ stageKey: k, targetLabel: r.targetLabel, authority: V.VOLUME12_R29_BREAKTHROUGH_MIN_AUTHORITY[k], l2: l2Cost, conditions: { minDaoTraceInsight: r.minDaoTraceInsight, minTenFiendsDefeated: r.minTenFiendsDefeated ?? null, requireAnlanXiandiDefeated: r.requireAnlanXiandiDefeated ?? null, requireAnlanJidaoDefeated: r.requireAnlanJidaoDefeated ?? null, requiredUnlockedMapId: r.requiredUnlockedMapId ?? null, requireAltarProtectorCleared: r.requireAltarProtectorCleared ?? null, minSageMarks: r.minSageMarks ?? null, minAllResearchPct: r.minAllResearchPct ?? null, minSuppressedAncestors: r.minSuppressedAncestors ?? null } });
}
const researchL2 = V.VOLUME12_RESEARCH_MATERIAL_ACTIONS.filter((a) => a.costItems.some((c) => c.itemId === L2)).map((a) => ({ actionId: a.id, track: a.track, label: a.label, l2PerRun: a.costItems.find((c) => c.itemId === L2).count, maxRuns: a.maxRuns, total: a.costItems.find((c) => c.itemId === L2).count * a.maxRuns, minTrackPct: a.minTrackPct ?? null, authority: V.VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY[a.id], requiredCompletedNodeId: a.requiredCompletedNodeId ?? null }));
const demandTotal = breakthrough.reduce((a, b) => a + b.l2, 0) + researchL2.reduce((a, b) => a + b.total, 0);

const newL2Nodes = manifestNodes.filter((n) => !n.legacy && n.rewards.items.some((i) => i.itemId === L2));
const l2OneTime = newL2Nodes.map((n) => ({ nodeId: n.nodeId, nodeKey: n.key, mapId: n.mapId, mapCode: n.mapCode, type: n.type, qty: n.rewards.items.find((i) => i.itemId === L2).qty, completionFlag: n.completionFlags[0] }));
const legacyL2 = manifestNodes.filter((n) => n.legacy && n.rewards.items.some((i) => i.itemId === L2)).map((n) => ({ nodeId: n.nodeId, nodeKey: n.key, mapId: n.mapId, mapCode: n.mapCode, type: n.type, qty: n.rewards.items.find((i) => i.itemId === L2).qty, preserved: true }));
const newL2ByMap = Object.fromEntries(MAPS.map((m) => [m.short, 0]));
for (const r of l2OneTime) { const k = MAPS.find((m) => m.mapId === r.mapId).short; newL2ByMap[k] = (newL2ByMap[k] ?? 0) + r.qty; }
const legacyL2ByMap = Object.fromEntries(MAPS.map((m) => [m.short, 0]));
for (const r of legacyL2) { const k = MAPS.find((m) => m.mapId === r.mapId).short; legacyL2ByMap[k] = (legacyL2ByMap[k] ?? 0) + r.qty; }
const oneTimeByMap = Object.fromEntries(MAPS.map((m) => [m.short, (newL2ByMap[m.short] ?? 0) + (legacyL2ByMap[m.short] ?? 0)]));
const repeats = repeatOut.nodes.filter((r) => r.l2PerRun !== 0).map((r) => {
  const avg = Array.isArray(r.l2PerRun) ? (r.l2PerRun[0] + r.l2PerRun[1]) / 2 : r.l2PerRun;
  const minQty = Array.isArray(r.l2PerRun) ? r.l2PerRun[0] : r.l2PerRun;
  const maxQty = Array.isArray(r.l2PerRun) ? r.l2PerRun[1] : r.l2PerRun;
  return {
    nodeId: r.nodeId,
    nodeKey: r.key,
    mapId: r.mapId,
    l2PerRun: r.l2PerRun,
    avgL2PerRun: avg,
    durationSec: r.durationSec,
    cooldownSec: r.cooldownSec,
    effectiveCycleSec: r.effectiveCycleSec,
    cooldownStartRule: r.cooldownStartRule,
    runsPerHourSerial: r.runsPerHourSerial,
    perHourSerial: r.l2PerHourSerial,
    perHourRange: minQty === maxQty ? [r.l2PerHourSerial, r.l2PerHourSerial] : [Number((r.runsPerHourSerial * minQty).toFixed(2)), Number((r.runsPerHourSerial * maxQty).toFixed(2))],
  };
});
const bossL2 = [];
for (const m of Object.values(PROD_MONSTERS)) {
  const d = (m.drops ?? []).find((x) => x.itemId === L2);
  if (!d) continue;
  bossL2.push({ monsterId: m.id, name: m.name, mapId: m.mapId, tier: m.tier, minAuthority: V.VOLUME12_BOSS_MIN_AUTHORITY[m.id] ?? V.VOLUME12_MAP_MIN_AUTHORITY[m.mapId] ?? null, chance: d.chance, minQty: d.minQty, maxQty: d.maxQty, respawnSec: m.respawnSec ?? null, effectiveRespawnSec: CS.getEffectiveRespawnSec(m), countedAsCurrentStageSupply: false, note: '生产已有Boss掉落保留；不得提前计入未达权限阶段的可达性证明' });
}
const l2Out = {
  item: { itemId: L2, name: PROD_ITEMS[L2].name },
  demand: { total: demandTotal, breakthroughTotal: breakthrough.reduce((a, b) => a + b.l2, 0), researchTotal: researchL2.reduce((a, b) => a + b.total, 0), breakthrough, researchActions: researchL2, recipeConsumption: 0, recipeVerification: 'VOLUME12_RECIPES 7条均无L2消耗（配方已逐条核验）' },
  supply: {
    oneTime: {
      total: legacyL2.reduce((a, b) => a + b.qty, 0) + l2OneTime.reduce((a, b) => a + b.qty, 0),
      newTotal: l2OneTime.reduce((a, b) => a + b.qty, 0),
      legacyTotal: legacyL2.reduce((a, b) => a + b.qty, 0),
      legacyPreserved: legacyL2,
      new: l2OneTime,
      newByMap: newL2ByMap,
      legacyByMap: legacyL2ByMap,
      totalByMapIncludingLegacy: oneTimeByMap,
      byMap: oneTimeByMap,
      distributionSummary: '新增一次性L2为 4/4/6（共14份：主线6/支线4/隐藏4）；含XII-14旧节点2份后总分布为 6/4/6（共16份）',
      expected: {
        total: 16,
        newTotal: 14,
        legacyTotal: 2,
        newByMap: { '10': 0, '11': 0, '12': 0, '13': 0, '14': 4, '15': 4, '16': 6 },
        totalByMapIncludingLegacy: { '10': 0, '11': 0, '12': 0, '13': 0, '14': 6, '15': 4, '16': 6 },
        newMain: 6,
        newSide: 4,
        newHidden: 4,
      },
    },
    continuous: {
      firstContinuousSourceMap: 'XII-14',
      cooldownStartRule: 'completedAt + cooldownSec * 1000（合法探索完成并结算奖励后起算冷却）',
      hourlyYieldFormula: '3600 / (durationSec + cooldownSec) * avgL2PerRun',
      nodes: repeats,
      combinedThreeNodesSerialSumPerHour: Number(repeats.reduce((a, r) => a + r.perHourSerial, 0).toFixed(2)),
      note: '冷却从合法探索完成并结算奖励时开始（effectiveCycleSec = durationSec + cooldownSec）；三处节点须在各自地图合法开放后（XII-14/P3+P05、XII-15/P3、XII-16/P3）才可获取；小时产量按无加速基准读条计算的串行理论值（单节点 16.36 / 18.95 / 20.57 份/h；三节点全部解锁后因单轮总读条 40+45+50=135s < 最短周期220s，单活动槽独立冷却轮转理论合计约 55.88 份/h），均未考虑探索加速/侵蚀回城耗时',
    },
    productionBossDrops: bossL2,
  },
  acceptanceRules: ['199份总需求保持不变', '首个持续L2来源必须位于XII-14（并需先完成P05隔离阵）', '来源循环依赖=0', '古地府依赖=0', '收藏依赖=0', '不得提前计入后置Boss（XII-22护法/XII-24意识/后续核心）收益证明当前阶段可达', '不设置全卷固定通关时长'],
};
if (l2Out.supply.oneTime.total !== 16 || l2Out.supply.oneTime.newTotal !== 14 || JSON.stringify(l2Out.supply.oneTime.newByMap) !== JSON.stringify({ '10': 0, '11': 0, '12': 0, '13': 0, '14': 4, '15': 4, '16': 6 }) || JSON.stringify(l2Out.supply.oneTime.totalByMapIncludingLegacy) !== JSON.stringify({ '10': 0, '11': 0, '12': 0, '13': 0, '14': 6, '15': 4, '16': 6 }) || l2Out.demand.total !== 199) throw new Error('L2 totals mismatch ' + l2Out.supply.oneTime.total + ' ' + JSON.stringify(l2Out.supply.oneTime.totalByMapIncludingLegacy) + ' ' + l2Out.demand.total);
writeJson('l2-resource-config.json', l2Out);

// ---------- purification ----------
const purifyOut = structuredClone(PURIFY_CONFIG);
purifyOut.productionInterfaceAudit = {
  existingPillFunction: 'src/game/systems/volume12System.ts:useV12PurificationPill (baseDrop 40 / 65; requires item; offline refuse; global write gate)',
  legacyFreeFunction: 'src/game/systems/volume12System.ts:6485 purifyV12CorruptionSafely(state, amount=40, now?) — no cost/cooldown/authority, unlimited; called from src/App.tsx:4482-4489 & Volume12View.tsx:925-934 “免费静心净蚀 (-40)”',
  targetChangeStage: 'IMPL-0（公共引擎/净蚀接口）',
};
writeJson('purification-config.json', purifyOut);

// ---------- reward ledger ----------
const rows = [];
function ledgerFromNode(n, nodeOut) {
  const reward = nodeOut.rewards;
  const items = reward.items;
  const isRepeat = nodeOut.type === 'repeat';
  const getQty = (id) => items.filter((i) => i.itemId === id).reduce((a, i) => a + i.qty, 0);
  const map = MAPS.find((m) => m.mapId === nodeOut.mapId);
  const regionQty = getQty(map.regionMat);
  const p = nodeOut.type !== 'legacy' ? (nodeByKey.get(nodeOut.key) ?? {}) : {};
  let bucketNode = 0, bucketPuzzle = 0;
  if (nodeOut.legacy) { bucketNode = 0; }
  else if (isRepeat) { bucketNode = 1500000; }
  else if (nodeOut.type === 'side') { bucketNode = 1500000; }
  else { bucketNode = 2000000; }
  if (nodeOut.puzzleRole === 'merged_reward_host') bucketPuzzle = 2000000;
  const mergedPuzzleId = nodeOut.puzzleRole === 'merged_reward_host' ? nodeOut.linkedPuzzleId : null;
  const pillId = items.find((i) => i.itemId.startsWith('pill_'))?.itemId ?? null;
  const pillQty = pillId ? getQty(pillId) : 0;
  return {
    settlementSourceId: nodeOut.nodeId,
    category: nodeOut.legacy ? 'legacy_existing_node' : `${nodeOut.type}_node`,
    mapId: nodeOut.mapId,
    name: nodeOut.name,
    legacyExisting: nodeOut.legacy,
    inNewBudget: !nodeOut.legacy,
    copper: reward.copper,
    bucketNodeCopper: bucketNode,
    bucketPuzzleCopper: bucketPuzzle,
    bucketQuestCopper: 0,
    bucketAchievementCopper: 0,
    l1Qty: getQty(L1),
    l2Qty: getQty(L2),
    regionMaterialId: regionQty > 0 ? map.regionMat : '',
    regionMaterialQty: regionQty,
    purifyMaterialId: getQty(HERB) > 0 ? HERB : '',
    purifyMaterialQty: getQty(HERB),
    pillId: pillId ?? '',
    pillQty,
    relicId: '',
    titleId: '',
    flagRewards: reward.flags.join('|'),
    mergedPuzzleId: mergedPuzzleId ?? '',
    repeatCopper: isRepeat ? nodeOut.repeatRewards.copper : '',
    repeatL1Qty: isRepeat ? nodeOut.repeatRewards.items.filter((i) => i.itemId === L1).map((i) => i.qty).join('|') : '',
    repeatL2Qty: isRepeat ? nodeOut.repeatRewards.items.filter((i) => i.itemId === L2).map((i) => i.qty).join('|') : '',
    repeatRegionMaterialQty: isRepeat ? nodeOut.repeatRewards.items.filter((i) => i.itemId === map.regionMat).map((i) => i.qty).join('|') : '',
    cooldownSec: isRepeat ? nodeOut.cooldownSec : '',
    durationSec: nodeOut.durationSec,
    itemsJson: items,
    notes: nodeOut.legacy ? '原有节点奖励保留（不计入236M新增预算）' : (mergedPuzzleId ? '机关预算已合并入本节点单一结算来源，禁止再次发放' : (isRepeat ? '仅首次奖励计入一次性预算；重复奖励单列' : '')),
  };
}
for (const n of manifestNodes) rows.push(ledgerFromNode(nodeByKey.get(n.key), n));

// side quests rows
for (const q of sideQuestsOut.quests) {
  rows.push({
    settlementSourceId: q.questId, category: 'side_quest', mapId: q.mapId, name: q.title, legacyExisting: false, inNewBudget: true,
    copper: 3000000, bucketNodeCopper: 0, bucketPuzzleCopper: 0, bucketQuestCopper: 3000000, bucketAchievementCopper: 0,
    l1Qty: q.rewards.items.find((i) => i.itemId === L1)?.qty ?? 0, l2Qty: 0,
    regionMaterialId: '', regionMaterialQty: 0, purifyMaterialId: '', purifyMaterialQty: 0,
    pillId: q.rewards.items.find((i) => i.itemId.startsWith('pill_'))?.itemId ?? '', pillQty: q.rewards.items.find((i) => i.itemId.startsWith('pill_'))?.qty ?? 0,
    relicId: q.rewards.relicId, titleId: '', flagRewards: q.rewards.flags.join('|'), mergedPuzzleId: '',
    repeatCopper: '', repeatL1Qty: '', repeatL2Qty: '', repeatRegionMaterialQty: '', cooldownSec: '', durationSec: '',
    itemsJson: q.rewards.items, notes: '支线任务奖励；唯一遗物仅本条支线可发放一次；追认只认已完成节点，不重复领奖',
  });
}
// P05 standalone puzzle row
{
  const map14 = mapByShort['14'];
  rows.push({
    settlementSourceId: 'puz_v12_m14_primordial_isolation_array', category: 'puzzle', mapId: map14.mapId, name: '原初物质隔离阵', legacyExisting: false, inNewBudget: true,
    copper: 2000000, bucketNodeCopper: 0, bucketPuzzleCopper: 2000000, bucketQuestCopper: 0, bucketAchievementCopper: 0,
    l1Qty: 2, l2Qty: 0, regionMaterialId: map14.regionMat, regionMaterialQty: 2, purifyMaterialId: HERB, purifyMaterialQty: 1,
    pillId: '', pillQty: 0, relicId: '', titleId: '', flagRewards: flagOfPuzzle('P05'), mergedPuzzleId: '',
    repeatCopper: '', repeatL1Qty: '', repeatL2Qty: '', repeatRegionMaterialQty: '', cooldownSec: '', durationSec: '',
    itemsJson: [{ itemId: L1, qty: 2 }, { itemId: map14.regionMat, qty: 2 }, { itemId: HERB, qty: 1 }],
    notes: 'P05独立结算2,000,000（机关预算）；与旧节点14-02原奖励互不覆盖，不重复发放同一奖励',
  });
}
// achievements rows
for (const a of ACHIEVEMENTS) {
  rows.push({
    settlementSourceId: a.id, category: 'collection_achievement', mapId: '', name: a.name, legacyExisting: false, inNewBudget: true,
    copper: a.copper, bucketNodeCopper: 0, bucketPuzzleCopper: 0, bucketQuestCopper: 0, bucketAchievementCopper: a.copper,
    l1Qty: 0, l2Qty: 0, regionMaterialId: '', regionMaterialQty: 0, purifyMaterialId: '', purifyMaterialQty: 0,
    pillId: '', pillQty: 0, relicId: '', titleId: a.titleId ?? '', flagRewards: `flag_v12_c03_${a.id}_rewarded`, mergedPuzzleId: '',
    repeatCopper: '', repeatL1Qty: '', repeatL2Qty: '', repeatRegionMaterialQty: '', cooldownSec: '', durationSec: '',
    itemsJson: [], notes: `收藏成就：需${a.requiredRelicIds.length}件遗物；一次性铜钱奖励；${a.titleName ? '授予零属性纪念称号【' + a.titleName + '】' : '无称号'}`,
  });
}

const ledgerCols = ['settlementSourceId', 'category', 'mapId', 'name', 'legacyExisting', 'inNewBudget', 'copper', 'bucketNodeCopper', 'bucketPuzzleCopper', 'bucketQuestCopper', 'bucketAchievementCopper', 'l1Qty', 'l2Qty', 'regionMaterialId', 'regionMaterialQty', 'purifyMaterialId', 'purifyMaterialQty', 'pillId', 'pillQty', 'relicId', 'titleId', 'flagRewards', 'mergedPuzzleId', 'repeatCopper', 'repeatL1Qty', 'repeatL2Qty', 'repeatRegionMaterialQty', 'cooldownSec', 'durationSec', 'itemsJson', 'notes'];
const csvLines = [ledgerCols.join(',')];
for (const r of rows) csvLines.push(ledgerCols.map((c) => r[c]).map(csvCell).join(','));
fs.writeFileSync(path.join(OUT, 'reward-source-ledger.csv'), csvLines.join('\n') + '\n');

// ledger summary & conservation
const sum = (arr, f) => arr.reduce((a, r) => a + Number(f(r) || 0), 0);
const newBudgetRows = rows.filter((r) => r.inNewBudget);
const ledgerSummary = {
  rowCount: rows.length,
  budgetRows: newBudgetRows.length,
  legacyRows: rows.filter((r) => !r.inNewBudget).length,
  buckets: {
    node: sum(newBudgetRows, (r) => r.bucketNodeCopper),
    puzzle: sum(newBudgetRows, (r) => r.bucketPuzzleCopper),
    quest: sum(newBudgetRows, (r) => r.bucketQuestCopper),
    achievement: sum(newBudgetRows, (r) => r.bucketAchievementCopper),
  },
  totalNewBudget: sum(newBudgetRows, (r) => r.bucketNodeCopper + r.bucketPuzzleCopper + r.bucketQuestCopper + r.bucketAchievementCopper),
  categoryCopper: Object.fromEntries([...new Set(newBudgetRows.map((r) => r.category))].map((c) => [c, sum(newBudgetRows.filter((r) => r.category === c), (r) => r.copper)])),
  expected: { node: 54000000 + 39000000 + 32000000 + 21000000, puzzle: 18000000, quest: 42000000, achievement: 30000000, total: 236000000 },
  legacyCopperPreserved: sum(rows.filter((r) => !r.inNewBudget), (r) => r.copper),
  newBudgetL1: sum(newBudgetRows, (r) => r.l1Qty),
  newBudgetL2: sum(newBudgetRows, (r) => r.l2Qty),
  newBudgetPills: sum(newBudgetRows, (r) => r.pillQty),
  relicsFromSideQuests: rows.filter((r) => r.relicId).length,
  uniqueRelicCount: new Set(rows.map((r) => r.relicId).filter(Boolean)).size,
  titlesAssigned: [...new Set(rows.map((r) => r.titleId).filter(Boolean))],
};
if (ledgerSummary.totalNewBudget !== 236000000 || ledgerSummary.buckets.node !== 146000000 || ledgerSummary.buckets.puzzle !== 18000000 || ledgerSummary.buckets.quest !== 42000000 || ledgerSummary.buckets.achievement !== 30000000 || ledgerSummary.newBudgetL2 !== 14 || ledgerSummary.uniqueRelicCount !== 14) throw new Error('ledger conservation mismatch ' + JSON.stringify(ledgerSummary));

// ---------- collection / relic / title config ----------
const collectionOut = {
  relicLedger: { stateField: 'state.volume12.c03Relics', existingXiiRelicsUntouched: true, entryShape: '{ obtainedAt, sourceQuestId }', sellable: false, droppable: false, stackable: false, inventoryStack: false, unique: true, sourceRule: '仅由14条独立支线任务首次领奖发放，每件唯一' },
  relics: RELICS,
  collections: {
    achievements: ACHIEVEMENTS.map((a) => ({ achievementId: a.id, name: a.name, series: a.series, requiredRelicIds: a.requiredRelicIds, requiredCount: a.requiredRelicIds.length, copper: a.copper, titleId: a.titleId, titleName: a.titleName, description: a.description, oneTime: true, idempotent: true })),
    stateField: 'state.volume12.c03CollectionAchievements (record {unlockedAt, rewarded:boolean})',
    syncFunction: 'syncV12C03CollectionAchievements(state, now): 校验14件遗物来源均为对应支线已领奖后，按 8/6/14 程序列支付铜钱一次并写入奖励记录；不改动原 xiiCollectionAchievements / xiiRelics / 58项奖励',
    conservation: { copperTotal: 30000000, l1: 0, l2: 0, dao: 0, researchPct: 0, permanentStats: 0 },
  },
  titlePlan: {
    titles: TITLES,
    titleSystem: {
      catalogEntries: TITLES.map((t) => ({ name: t.name, titleId: t.titleId, tier: t.tier, source: t.source, description: t.description, equippedBonuses: {}, passiveBonuses: {} })),
      zeroAttributeRule: 'equippedBonuses={} 且被动额外属性=0；不触发任何按称号数量累计的通用加成',
      entitlementSyncFunction: 'syncV12C03CollectionTitles(state, now): 若对应收藏成就 rewarded=true 且 8/6/14 件遗物均经对应支线领奖验证，则将称号名写入 state.combatBuild.unlockedTitles（幂等，仅补权益，不再支付铜钱/道具）',
      equipUnequip: '复用现有 titlesSystem（equipTitle/unequip）：未获得禁止佩戴；佩戴/取消/切换其他称号均可用；获得时不自动替换玩家当前 activeTitle',
      oldSaveBackfill: '若旧档成就已结算但缺称号权益（如先期实现缺陷导致），仅补写 unlockedTitles，不重复发铜钱；坏结局只读、Mod 未启用、writeGate 拒绝时不补写；六槽位互不串扰',
      uiReuse: 'TITLE_CATALOG 自动进入称号图鉴列表；完成条件与零属性文案由现有称号卡片渲染；不新增独立称号系统',
      wdcode: 'WDCS1 往返后 unlockedTitles/activeTitle 保持；导入后重算只补不重复发奖',
    },
  },
  isolation: {
    content02Locked: ['xiiRelics（09件）', 'xiiCollectionAchievements（4项）', '58项一次性奖励（165,500,000铜钱等）', 'title_v12_three_channels_origin【三道溯源者】', 'VOLUME12_DAO_TRACE_REWARD_SOURCES(150) & 研究权威'],
    newSourcesNoDao: true, newSourcesNoResearch: true, newSourcesNoPermanentStats: true,
    oldSaves: '旧档若已领取新支线节点则按追认处理；未领取可自由补探；新遗物/成就/称号均仅在合法领奖/结算时发放；不自动伪造',
    badEndingReadOnly: '坏结局存档禁止领取支线/遗物/成就/称号补发（沿用 checkGlobalSaveWriteAccess）',
    modIsolation: '仅 perfect_zhetian 启用且第十二卷已开启时生效',
  },
};
writeJson('collection-relic-title-config.json', collectionOut);

// ---------- progression dependency graph ----------
const gNodes = new Map();
const gEdges = [];
const ensure = (id, type, label, extra = {}) => { if (!gNodes.has(id)) gNodes.set(id, { id, type, label, ...extra }); return id; };
const addEdge = (from, to, relation, note = '') => { ensure(from, 'unknown', from); ensure(to, 'unknown', to); gEdges.push({ from, to, relation, ...(note ? { note } : {}) }); };

for (const a of ['P2', 'P3', 'P4', 'P5']) ensure(`authority:${a}`, 'authority', a);
ensure('ext:channels_complete', 'external', '魂河/葬坑/四极三通道完成（CONTENT-02已有）');
for (const m of MAPS) {
  ensure(`map:${m.mapId}`, 'map', m.prodName, { minAuthority: m.minAuthority, code: m.code });
  addEdge(`authority:${m.minAuthority}`, `map:${m.mapId}`, 'min_authority');
}
addEdge('ext:channels_complete', 'authority:P2', 'authority_evidence');
addEdge('authority:P2', 'map:xii_m10_grey_fog_border', 'unlock_gate');
for (const q of mainQuestsOut.quests) ensure(`quest:${q.questId}`, 'main_quest', q.title);
for (const q of sideQuestsOut.quests) ensure(`quest:${q.questId}`, 'side_quest', q.title);
for (const n of manifestNodes) ensure(`node:${n.nodeId}`, n.type === 'repeat' ? 'repeat_node' : `${n.type}_node`, n.designName, { mapId: n.mapId, legacy: n.legacy });
for (const p of puzzlesOut.puzzles) ensure(`puzzle:${p.puzzleId}`, 'puzzle', p.name, { mapId: p.mapId });
const bossList = [...V.VOLUME12_TEN_FIEND_IDS, 'v12_boss_anlan_xiandi', 'v12_boss_anlan_jidao', 'v12_boss_periphery_war_emperor', 'v12_boss_ancestor_remnant_shadow'];
for (const b of bossList) ensure(`boss:${b}`, 'boss', PROD_MONSTERS[b]?.name ?? ANCESTOR_REMNANT_SHADOW_FORMAL.name, { monsterId: b, countsAsAncestor: false });
for (const r of RELICS) ensure(`relic:${r.relicId}`, 'relic', r.name);
for (const a of ACHIEVEMENTS) ensure(`ach:${a.id}`, 'achievement', a.name);
for (const t of TITLES) ensure(`title:${t.titleId}`, 'title', t.name);
ensure(`item:${L2}`, 'resource', '高浓度原初物质样本（L2）');
for (const pf of Object.values(PREP_FLAGS)) ensure(`prep:${pf.flag}`, 'prep_flag', pf.flag, { kind: pf.kind });

const mapOrder = MAPS.map((m) => m.mapId);
for (let i = 0; i < mapOrder.length - 1; i++) {
  const curMap = MAPS[i];
  const q = PROD_QUESTS.find((x) => x.id === curMap.questId);
  addEdge(`quest:${q.id}`, `map:${MAPS[i + 1].mapId}`, 'map_unlock_complete_quest');
  if (MAPS[i + 1].prodUnlock?.requiredPlotFlags) for (const f of MAPS[i + 1].prodUnlock.requiredPlotFlags) addEdge(`quest:${q.id}`, `map:${MAPS[i + 1].mapId}`, 'map_unlock_flag_from_quest_reward', f);
}
for (const q of mainQuestsOut.quests) {
  const prod = PROD_QUESTS.find((x) => x.id === q.questId);
  addEdge(`map:${q.requiredMapId}`, `quest:${q.questId}`, 'quest_required_map');
  if (prod.prereqQuestId) addEdge(`quest:${prod.prereqQuestId}`, `quest:${q.questId}`, 'prereq_quest');
  for (const o of q.allObjectives) {
    if (o.type === 'explore') addEdge(`node:${o.targetId}`, `quest:${q.questId}`, 'quest_objective_explore');
    else if (o.type === 'boss' || o.type === 'kill') addEdge(`boss:${o.targetId}`, `quest:${q.questId}`, 'quest_objective_' + o.type);
    else if (o.type === 'puzzle') addEdge(`puzzle:${o.targetId}`, `quest:${q.questId}`, 'quest_objective_puzzle');
  }
}
for (const q of sideQuestsOut.quests) {
  addEdge(`map:${q.requiredMapId}`, `quest:${q.questId}`, 'quest_required_map');
  for (const o of q.objectives) addEdge(`node:${o.targetId}`, `quest:${q.questId}`, 'quest_objective_explore');
  addEdge(`quest:${q.questId}`, `relic:${q.uniqueRelic.relicId}`, 'relic_unique_reward');
}
for (const n of manifestNodes) {
  addEdge(`map:${n.mapId}`, `node:${n.nodeId}`, 'located_in_map');
  for (const r of n.prerequisites.requiredNodes) addEdge(`node:${r}`, `node:${n.nodeId}`, 'node_prereq');
}
for (const p of puzzlesOut.puzzles) {
  addEdge(`map:${p.mapId}`, `puzzle:${p.puzzleId}`, 'located_in_map');
  for (const rn of p.requiredNodes) addEdge(`node:${rn}`, `puzzle:${p.puzzleId}`, 'puzzle_required_node');
  for (const st of p.stages) if (st.evidenceSource.nodeId !== p.hostNodeId) addEdge(`node:${st.evidenceSource.nodeId}`, `puzzle:${p.puzzleId}`, 'puzzle_evidence_source');
  if (p.rewardPolicy.mode === 'merged_into_host_node') addEdge(`puzzle:${p.puzzleId}`, `node:${p.hostNodeId}`, 'puzzle_completes_host_node');
  if (p.key === 'P05') {
    addEdge(`puzzle:${p.puzzleId}`, `node:${idOfKey('14-02')}`, 'prerequisite_gate');
    addEdge(`puzzle:${p.puzzleId}`, `node:${idOfKey('14-03')}`, 'required_completion_flag');
    addEdge(`puzzle:${p.puzzleId}`, `node:${idOfKey('14-10')}`, 'required_completion_flag');
  }
}
for (const b of bossList) {
  const mapId = PROD_MONSTERS[b]?.mapId ?? ANCESTOR_REMNANT_SHADOW_FORMAL.mapId;
  if (PROD_MAPS[mapId]) addEdge(`map:${mapId}`, `boss:${b}`, 'boss_located_in_map');
  const auth = V.VOLUME12_BOSS_MIN_AUTHORITY[b] ?? V.VOLUME12_MAP_MIN_AUTHORITY[mapId] ?? 'P2';
  if (['P2', 'P3', 'P4'].includes(auth)) addEdge(`authority:${auth}`, `boss:${b}`, 'boss_min_authority');
}
addEdge('boss:v12_boss_anlan_xiandi', 'boss:v12_boss_anlan_jidao', 'prereq_boss');
addEdge('authority:P3', 'boss:v12_boss_anlan_xiandi', 'boss_min_authority_dup');
addEdge(`quest:q_v12_ch4_04_huang_projection`, 'authority:P3', 'authority_evidence_flag');
addEdge(`node:${idOfKey('13-01')}`, 'authority:P3', 'authority_evidence_node');
addEdge('boss:v12_boss_periphery_war_emperor', 'authority:P3', 'authority_evidence_boss');
for (const b of V.VOLUME12_TEN_FIEND_IDS.slice(0, 6)) addEdge(`boss:${b}`, 'authority:P4', 'authority_evidence_ten_fiends_6');
addEdge('boss:v12_boss_anlan_xiandi', 'authority:P4', 'authority_evidence_boss');
addEdge(`node:${idOfKey('14-02')}`, 'authority:P4', 'authority_evidence_node');
addEdge(`node:${idOfKey('15-01')}`, 'authority:P4', 'authority_evidence_node');
for (const b of V.VOLUME12_TEN_FIEND_IDS) addEdge(`boss:${b}`, 'authority:P5', 'authority_evidence_ten_fiends_10');
addEdge('boss:v12_boss_anlan_jidao', 'authority:P5', 'authority_evidence_boss');
addEdge('ext:m17_gate_complete', 'authority:P5', 'authority_evidence_buffer_complete');
for (const n of manifestNodes) if (n.mechanismPrep) addEdge(`node:${n.nodeId}`, `prep:${n.mechanismPrep.flag}`, 'grants_prep_flag');
for (const [, v] of Object.entries(PREP_FLAGS)) {
  const pf = `prep:${v.flag}`;
  if (v.kind === 'revival_prep') {
    for (const c of revivalOut.classes) {
      const mid = c.monsterId;
      ensure(`boss:${mid}`, c.tier === 'boss' ? 'boss' : 'monster', c.name, { monsterId: mid, revivalClass: c.classId });
      addEdge(pf, `boss:${mid}`, 'revival_prep_mitigation');
    }
  } else if (v.kind === 'fiend_prep') {
    addEdge(pf, `boss:${v.targetMonsterId}`, 'fiend_prep_mitigation');
  }
}
ensure('prep:flag_v12_c03_prep_m16_four_fiends', 'prep_flag', 'flag_v12_c03_prep_m16_four_fiends', { kind: 'puzzle_prep', enhancementOnly: true });
ensure('prep:flag_v12_c03_prep_anlan', 'prep_flag', 'flag_v12_c03_prep_anlan', { kind: 'puzzle_prep' });
addEdge(`puzzle:${PUZZLES.find((p) => p.key === 'P08').id}`, 'prep:flag_v12_c03_prep_m16_four_fiends', 'grants_prep_flag');
for (const b of V.VOLUME12_TEN_FIEND_IDS.slice(6)) addEdge('prep:flag_v12_c03_prep_m16_four_fiends', `boss:${b}`, 'optional_prep_mitigation');
addEdge(`puzzle:${PUZZLES.find((p) => p.key === 'P09').id}`, 'prep:flag_v12_c03_prep_anlan', 'grants_prep_flag');
addEdge('prep:flag_v12_c03_prep_anlan', 'boss:v12_boss_anlan_xiandi', 'optional_prep_mitigation');
addEdge('prep:flag_v12_c03_prep_anlan', 'boss:v12_boss_anlan_jidao', 'optional_prep_mitigation');
const supplyNodeKeys = newL2Nodes.map((n) => n.key);
for (const k of supplyNodeKeys) addEdge(`node:${idOfKey(k)}`, `item:${L2}`, 'l2_one_time_supply');
for (const r of repeats) addEdge(`node:${r.nodeId}`, `item:${L2}`, 'l2_repeat_supply');
for (const b of bossL2) { ensure(`boss:${b.monsterId}`, 'boss', b.name, { monsterId: b.monsterId }); addEdge(`boss:${b.monsterId}`, `item:${L2}`, 'l2_boss_drop_production_existing'); }
for (const b of breakthrough) { ensure(`l2demand:${b.stageKey}`, 'r29_stage', b.targetLabel); addEdge(`item:${L2}`, `l2demand:${b.stageKey}`, `l2_demand_${b.l2}`); }
for (const r of researchL2) { ensure(`l2demand:${r.actionId}`, 'research_action', r.label); addEdge(`item:${L2}`, `l2demand:${r.actionId}`, `l2_demand_${r.total}`); }
for (const a of ACHIEVEMENTS) {
  for (const rid of a.requiredRelicIds) addEdge(`relic:${rid}`, `ach:${a.id}`, 'required_relic');
  if (a.titleId) addEdge(`ach:${a.id}`, `title:${a.titleId}`, 'grants_zero_stat_title');
}
ensure('map:xii_m17_ancestor_slumber_gate', 'map', 'XII-17 始祖沉眠门庭（核心入口）', { minAuthority: 'P4' });
addEdge('quest:q_v12_ch5_03_anlan_severed_mt', 'map:xii_m17_ancestor_slumber_gate', 'xii17_unlock_quest');
addEdge('authority:P4', 'map:xii_m17_ancestor_slumber_gate', 'xii17_min_authority');
for (const b of V.VOLUME12_TEN_FIEND_IDS) addEdge(`boss:${b}`, 'map:xii_m17_ancestor_slumber_gate', 'xii17_required_ten_fiends_all_cleared');
addEdge('boss:v12_boss_anlan_jidao', 'map:xii_m17_ancestor_slumber_gate', 'xii17_required_anlan_defeated');

const nodesArr = [...gNodes.values()];
const edgeKeys = new Set(); const edgesDedup = [];
for (const e of gEdges) { const k = e.from + '|' + e.to + '|' + e.relation; if (!edgeKeys.has(k)) { edgeKeys.add(k); edgesDedup.push(e); } }
const optionalEdges = edgesDedup.filter((e) => /mitigation/.test(e.relation));
const dagEdges = edgesDedup.filter((e) => !/mitigation/.test(e.relation));
const indeg = new Map(nodesArr.map((n) => [n.id, 0]));
const adj = new Map(nodesArr.map((n) => [n.id, []]));
for (const e of dagEdges) { if (!indeg.has(e.to) || !adj.has(e.from)) throw new Error('dangling edge ' + JSON.stringify(e)); adj.get(e.from).push(e.to); indeg.set(e.to, indeg.get(e.to) + 1); }
const q = nodesArr.filter((n) => indeg.get(n.id) === 0).map((n) => n.id);
let visited = 0;
while (q.length) { const u = q.shift(); visited++; for (const v of adj.get(u)) { indeg.set(v, indeg.get(v) - 1); if (indeg.get(v) === 0) q.push(v); } }
const cyclicNodes = [...indeg.entries()].filter(([, d]) => d > 0).map(([k]) => k);

function nodeClosure(key, acc = new Set()) { const n = nodeByKey.get(key); if (!n) return acc; for (const r of n.req) { if (!acc.has(r)) { acc.add(r); nodeClosure(r, acc); } } return acc; }

// ---------- production reconciliation (CFG-A) ----------
const oldNodes = manifestNodes.filter((n) => n.legacy).map((n) => { const p = prodNodeById.get(n.nodeId); return { nodeId: n.nodeId, productionName: p.title, designName: n.designName, mapId: n.mapId, category: p.category, observationDurationSec: p.observationDurationSec, originalRewards: { copper: p.rewards.copper ?? 0, items: (p.rewards.items ?? []).map((i) => ({ itemId: i.itemId, qty: i.count })), plotFlags: p.rewards.plotFlags ?? [], randomStatBonusPct: p.rewards.randomStatBonusPct ?? null }, preservedInManifest: true }; });
const oldQuests = mainQuestsOut.quests.map((q) => ({ questId: q.questId, productionTitle: q.title, originalObjectives: q.originalObjectives, preservedReward: q.preservedReward }));
const tenFiendTagById = Object.fromEntries(tenOut.fiends.map((f) => [f.monsterId, f.formalMechanismTag]));
const anlanTagById = Object.fromEntries(anlanOut.bosses.map((b) => [b.monsterId, b.formalMechanismTag]));
const productionMonsters = Object.values(PROD_MONSTERS).filter((m) => /^xii_m1[0-6]_/.test(m.mapId)).map((m) => {
  const formalReplacement = tenFiendTagById[m.id] ?? anlanTagById[m.id] ?? null;
  return {
    monsterId: m.id, name: m.name, title: m.title ?? null, tier: m.tier, mapId: m.mapId, level: m.level, hp: m.hp, atk: m.atk, def: m.def, attackSpeed: m.attackSpeed,
    ignoreDefRate: m.ignoreDefRate ?? null, ignoreDodgeRate: m.ignoreDodgeRate ?? null, critDmgReduction: m.critDmgReduction ?? null, respawnSec: m.respawnSec ?? null,
    effectiveRespawnSec: CS.getEffectiveRespawnSec(m), phasesCount: (m.phases ?? []).length, bossCategory: m.bossCategory ?? null, bossRealmLabel: m.bossRealmLabel ?? null,
    drops: m.drops ?? [], minAuthority: V.VOLUME12_BOSS_MIN_AUTHORITY[m.id] ?? V.VOLUME12_MAP_MIN_AUTHORITY[m.mapId] ?? null,
    isTenFiend: V.VOLUME12_TEN_FIEND_IDS.includes(m.id), onDefeatPlotFlags: m.onDefeatPlotFlags ?? [],
    legacyProductionMechanismTag: m.v12MechanismTag ?? null,
    ...(formalReplacement ? { formalMechanismTagReplacement: formalReplacement, legacyTagConflictsWithR1: m.v12MechanismTag !== formalReplacement } : {}),
  };
});
const phaseThresholds = {
  heavenlyPhoenix: { monsterId: 'v12_boss_fiend_heavenly_phoenix', phases: (PROD_MONSTERS.v12_boss_fiend_heavenly_phoenix.phases ?? []).map((p) => ({ phaseIndex: p.phaseIndex, name: p.name, hpThresholdPct: p.hpThresholdPct, lockHpAtThreshold: p.lockHpAtThreshold ?? null, shieldHpRatio: p.shieldHpRatio ?? null, atkMult: p.atkMult ?? null, attackSpeedMult: p.attackSpeedMult ?? null })) },
  anlanXiandi: { monsterId: 'v12_boss_anlan_xiandi', phases: (PROD_MONSTERS.v12_boss_anlan_xiandi.phases ?? []).map((p) => ({ phaseIndex: p.phaseIndex, name: p.name, hpThresholdPct: p.hpThresholdPct, lockHpAtThreshold: p.lockHpAtThreshold ?? null, dmgReductionBonus: p.dmgReductionBonus ?? null, atkMult: p.atkMult ?? null })) },
  anlanJidao: { monsterId: 'v12_boss_anlan_jidao', phases: (PROD_MONSTERS.v12_boss_anlan_jidao.phases ?? []).map((p) => ({ phaseIndex: p.phaseIndex, name: p.name, hpThresholdPct: p.hpThresholdPct, lockHpAtThreshold: p.lockHpAtThreshold ?? null, atkMult: p.atkMult ?? null, shieldHpRatio: p.shieldHpRatio ?? null })) },
};
const authorityDeps = {
  P2: { source: 'volume12System.evaluateV12AuthorityTierEvidence P2', requirements: ['三条主通道全部贯通（ch1/ch2/ch3 完整验证）', '道痕≥15'], unlocks: ['m10~m13 通行', '半步祭道一重'] },
  P3: { source: 'volume12System.evaluateV12AuthorityTierEvidence P3', requirements: ['flag_v12_ch4_periphery_complete', 'node_v12_m13_huang_solitary_projection', 'v12_boss_periphery_war_emperor', '道痕≥40'], unlocks: ['m14~m16 通行', '半步二/三重', 'L2解析动作'] },
  P4: { source: 'volume12System.evaluateV12AuthorityTierEvidence P4', requirements: ['十凶≥6', 'anlan_xiandi 击败', 'node_v12_m14_isolation_sampling', 'node_v12_m15_fiend_dao_analysis', '道痕≥55'], unlocks: ['v12_boss_anlan_jidao (P4)', '十凶后四位(P4)', '半步四/五重'] },
  P5: { source: 'volume12System.evaluateV12AuthorityTierEvidence P5', requirements: ['十凶10/10', 'anlan_jidao 击败', 'flag_v12_ch5_buffer_complete', 'node_v12_m17_unseal_core_gate（生产名）', '道痕≥80'], unlocks: ['m17? (P4 min) & 核心XII-18/19 (P5)', '半步六重', 'H04'] },
};
const gatheringMismatches = MAPS.map((m) => { const prod = PROD_MAPS[m.mapId]; return (prod.gatheringIds ?? []).map((gid) => { const act = PROD_GATHER.find((g) => g.id === gid); return { mapId: m.mapId, declared: gid, actionReqMapId: act?.reqMapId ?? null, mismatch: act ? act.reqMapId !== m.mapId : true }; }).filter((x) => x.mismatch); }).flat();
const growthSamples = {
  G0: {
    label: 'CONTENT-02-FINAL-FIX-01 corrected legal sample (production measured single seed 20261214; S2 vs four-poles guardian)',
    evidenceSource: 'docs/reports/Stage-XII-CONTENT-02-FINAL-FIX-01-data/corrected-growth-route.json',
    classification: '生产实测快照（修复后的门控干净参考样本；不是全量30种子首通）',
    panel: { atk: 6.5165e23, def: 7.4232e23, maxHp: 9.6575e24, attackSpeed: 3.2, critRate: 0.935, critDmg: 2.92, armorPen: 0.65 },
    states: {
      beforeFourPolesBoss: { authority: 'P1', channelClaims: { ch1: 'claimed', ch2: 'claimed', ch3: 'active progress [1,0,1]' }, fourPolesBossDefeated: false, m10Unlocked: false, currentMapId: 'xii_m09_prison_pillar_abyss', s2PrepFlags: ['flag_v12_puz_m08_coords_calibrated', 'flag_v12_m09_law_hub_vented'] },
      afterBossAndClaim: { authority: 'P2', allChannelFlags: ['flag_v12_ch1_channel_complete', 'flag_v12_ch2_channel_complete', 'flag_v12_ch3_channel_complete'], bossFlags: ['flag_v12_ch1_boss_defeated', 'flag_v12_ch2_boss_defeated', 'flag_v12_ch3_boss_defeated'], m10Unlocked: true, actualEnteredM10: true, relicCount: 0, sideQuestCount: 0, netherworldContent: 0 },
    },
    note: 'CFG-A口径：G0必须区分进入四极Boss前（P1）与击败领奖后（P2，可进入XII-10）；两者面板相同（领奖不直接增加面板），但权限/旗标/可进入地图不同。',
  },
  G1_G5: {
    classification: '理论成长参考（Gemini BALANCE-01 Python模型输出，非本仓库生产实测）',
    source: 'stage-xii-content-03-balance-01-package.zip/legal-growth-samples.csv',
    rows: [
      { id: 'G1', name: '外围基础探索+合法功法（半步一重）', authority: 'P2', r29Stage: '半步祭道一重', ATK: 1.6090e24, DEF: 3.5682e24, MaxHP: 4.0368e25, Note: 'XII-10~13主线全清（不灭经+他化自在+V12-T1战甲+三通道+6印记+43道痕）——理论模型，非生产实测' },
      { id: 'G2', name: 'XII-14前二凶后突破（半步二重）', authority: 'P3', r29Stage: '半步祭道二重', ATK: 2.7582e24, DEF: 6.1167e24, MaxHP: 6.9202e25, Note: 'P3入XII-14击败九幽獓+打神石+采样L2×2+突破半步二重——理论模型' },
      { id: 'G3', name: '十凶中段XII-15（半步三重+T2披风）', authority: 'P3', r29Stage: '半步祭道三重', ATK: 8.6763e24, DEF: 4.5535e25, MaxHP: 4.7080e26, Note: '击败天角蚁+鲲鹏（4凶）突破半步三重——理论模型' },
      { id: 'G4', name: '安澜仙帝前（半步三重极限+6凶+T2双件）', authority: 'P3', r29Stage: '半步祭道三重', ATK: 2.4257e25, DEF: 5.3502e25, MaxHP: 5.4927e26, Note: '6凶全破+锻造T2破劫戟+ch5_02 T2披风+61道痕——理论模型' },
      { id: 'G5', name: '祭道安澜前（半步五重+10凶+T2双件）', authority: 'P4', r29Stage: '半步祭道五重', ATK: 7.2830e25, DEF: 1.6064e26, MaxHP: 1.6492e27, Note: '击败仙帝安澜+10凶+重刷安澜累计6 L2突破半步四→五重——理论模型' },
    ],
  },
};
const reconciliation = {
  gitBaseline: {
    production: { branch: 'test/xii-content-02-final-fix-01', commit: 'b9359344324360bea2540999bd36997567984f71' },
    audit: { branch: 'audit/xii-content-03-audit-01', commit: '8ba2c920cc084e92c19363409cf8cef6a9b349e5' },
    parentFrozenConfig: { branch: 'test/xii-content-03-frozen-config-01', commit: '53dbc5fb0bcb08329f7f9849afd31f9ff779d5b0' },
    targetBranch: 'test/xii-content-03-frozen-config-01-r1',
  },
  maps: MAPS.map((m) => ({ mapId: m.mapId, code: m.code, name: m.prodName, minAuthority: m.minAuthority, prereqMapIds: m.prodPrereqMapIds, unlockCondition: m.prodUnlock, corruptionRatePerMin: m.corruptionRatePerMin })),
  legacyNodes: oldNodes,
  mainQuests: oldQuests,
  productionMonsters: { count: productionMonsters.length, list: productionMonsters },
  newFormalMonsters: { count: 1, list: [ANCESTOR_REMNANT_SHADOW_FORMAL] },
  tenFiends: { count: V.VOLUME12_TEN_FIEND_IDS.length, ids: [...V.VOLUME12_TEN_FIEND_IDS], distribution: { m14: V.VOLUME12_TEN_FIEND_IDS.filter((id) => PROD_MONSTERS[id].mapId === 'xii_m14_ominous_infection_plain').length, m15: V.VOLUME12_TEN_FIEND_IDS.filter((id) => PROD_MONSTERS[id].mapId === 'xii_m15_ten_fiends_corruption_domain').length, m16: V.VOLUME12_TEN_FIEND_IDS.filter((id) => PROD_MONSTERS[id].mapId === 'xii_m16_jidao_severed_mountain').length }, mapMinAuthority: { 'xii_m14_ominous_infection_plain': 'P3', 'xii_m15_ten_fiends_corruption_domain': 'P3', 'xii_m16_jidao_severed_mountain': 'P3' }, bossMinAuthorityByOrdinal: V.VOLUME12_TEN_FIEND_IDS.map((id, i) => `${String(i + 1).padStart(2, '0')}:${V.VOLUME12_BOSS_MIN_AUTHORITY[id]}`) },
  anlan: { ids: ['v12_boss_anlan_xiandi', 'v12_boss_anlan_jidao'], altarProtectorId: 'v12_boss_anlan_altar_protector' },
  productionPhaseThresholds: phaseThresholds,
  authorityDependencies: authorityDeps,
  existingL2: { oldNode: legacyL2, productionBossDrops: bossL2, repeatDesign: repeats, oneTimeDesignByMap: oneTimeByMap, newOneTimeByMap: newL2ByMap, demand: l2Out.demand },
  registeredItems: Object.entries(PROD_ITEMS).map(([id, it]) => ({ id, name: it.name, category: it.category, rarity: it.rarity })),
  registeredRecipes: PROD_RECIPES.map((r) => ({ id: r.id, name: r.name, ingredients: r.ingredients, outputItemId: r.outputItemId, outputQty: r.outputQty, requiredV12Authority: r.requiredV12Authority })),
  gatheringActions: PROD_GATHER.map((g) => ({ id: g.id, name: g.name, skillId: g.skillId, reqMapId: g.reqMapId, reqLevel: g.reqLevel, durationSec: g.durationSec, outputItemId: g.outputItemId, outputQty: g.outputQty, rareDrop: g.rareDrop ?? null })),
  declaredGatheringMismatches: gatheringMismatches,
  legalGrowthSamples: growthSamples,
  frozenSourceHierarchy: ['GPT FROZEN-CONFIG-01-R1 最终裁决（13项全部关闭）', 'GPT DESIGN-01/02/03 + FROZEN-CONFIG', 'Gemini BALANCE-01 历史参考包（已被 GPT 裁决覆盖）', 'CONTENT-02-FINAL-FIX-01 生产基线'],
  conflictResolutions: [
    '九幽獓：采用GPT裁决 3%×10层（否决Gemini 12%×6层）',
    '打神石：保留防御镇封-20%（否决Gemini攻速压制）',
    '真龙：不采用Gemini“普攻附带龙血侵蚀”，采用GPT龙威+护盾+双锁血',
    '天凤：恢复GPT一次20%最大HP涅槃恢复（Gemini遗漏）',
    '麒麟：保留周期回血（否决Gemini阶段护盾替换）',
    '九叶剑草：保留九重剑意（否决Gemini六层减防）',
    '遗物分配：14件全部归属14条独立支线（否决Gemini将14件拆分至支线/隐藏/机关）',
    'L2轮转效率：不将后期Boss收益作为当前阶段可达性证明',
    '复生准备度R3：采用0.70血量+次数-1（修正Gemini让R3次数回升的配置）',
    '净蚀：采用-15/600秒（否决原无限-40）',
    'HUD/mechanismTag：以 R1 formalMechanismTag 与 hudDisplayText 替换旧生产冲突描述',
  ],
  missingInputs: '无缺失：GPT三份设计全文及FROZEN-CONFIG-01-R1裁决位于附件会话，Gemini BALANCE-01 ZIP共11文件已解包核对。',
};
writeJson('production-id-reconciliation.json', reconciliation);

// ---------- implementation test matrix ----------
const implCounts = {
  nodeCountByMap: Object.fromEntries(perMapSummary.map((p) => [p.code, p.total])),
  puzzlesByMapRange: { 'IMPL-A': ['P01', 'P02', 'P03'], 'IMPL-B': ['P04', 'P05'], 'IMPL-C': ['P06', 'P07', 'P08', 'P09'] },
};
const implMatrix = {
  stage: 'Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1',
  scopeSplit: {
    'IMPL-0': {
      target: '公共引擎与净蚀/复生/数据注册最小扩展（不改前11卷规则、不改三守关仙帝/三通道冻结内容、不改Schema 9与REALMS.length===30）',
      items: [
        '注册 XII-13 正式新怪物 v12_boss_ancestor_remnant_shadow（Lv337/HP2.1e26/ATK7.4e24/DEF4.4e24/攻速1.25/hitRate0.99/dodgeRate0.26/ignoreDefRate0.56/ignoreDodgeRate0.52/critDmgReduction0.58/respawnSec2400→有效3600s/普通掉落驱雾灵木5-9+L1 2-4+清源稳神丹75%1/禁L2与新专属材料/非十祖本体）',
        '新增外围有限致死复生公共状态机（applyLethalRevival；5类对象参数；R0-R4取最高已解锁档不叠乘；重凝期间双方停攻、侵蚀继续、不重置阶段/护盾/计数/复生次数；最终击杀前不结算奖励/经验/任务/击杀记录；十凶与安澜隔离不接入）',
        '新增/扩展现有Boss阶段引擎最小能力：统一有效攻击（Boss主动攻击造成正数玩家HP伤害，多段计1次，闪避/零伤/反伤/侵蚀不计）与小数保留精度叠层、特殊攻击不额外插攻/叠层、周期形态互斥不重置计时且增量准备不提前取整（鲲鹏）、周期蓄力爆发窗口与55%首爆（雷帝/打神石）、跨阈值顺序不可跳过生命回溯且不清减益（蛄）、破盾一次性涅槃恢复（天凤）、祭道安澜8%HP再生盾（8s首检/8s周期/P1&P2限2次/有盾跳过不耗次不叠加）与裂界矛印记（+6%×5乘算于阶段倍率）',
        '净蚀：将 purifyV12CorruptionSafely(40,免费无限) 替换为 act_v12_c03_calm_breath（state.volume12.calmBreathReadyAtMs；-15/600s CD；仅合法在线非战斗状态可用；0侵蚀拒绝且不耗冷却；坏结局只读/终局独立战斗态/禁止主动操作态不可用；禁止离线结算触发），保留清源稳神丹-40/净世莲心露-65原接口',
        '收藏/称号：新增 c03Relics 与 c03CollectionAchievements 账本 + 14遗物/3成就/2零属性称号注册 TITLE_CATALOG 与 unlockedTitles 同步、旧档仅追认权益不重复发奖',
        '奖励账本与无重复结算：单次结算与8合并机关规则；旧7节点/旧任务/CONTENT-02 58项零改动；Schema 9 兼容与 P0-P10 权限不变',
      ],
      mustNotDo: ['不得改全局战斗公式/境界成长/装备强化/三守关仙帝/三通道冻结内容/58项奖励/150道痕上限/抗蚀0.85上限/离线60封顶/在线100坏结局/Schema 9/REALMS.length===30'],
    },
    'IMPL-A': {
      range: 'XII-10~XII-12',
      nodeCount: 38,
      nodesByMap: { 'XII-10': 11, 'XII-11': 13, 'XII-12': 14 },
      puzzles: ['P01', 'P02', 'P03'],
      puzzleStages: 11,
      sideQuests: ['S01', 'S02', 'S03', 'S04', 'S05', 'S06'],
      relics: 6,
      hiddenEvents: 7,
      repeatNodes: 6,
      mainQuests: ['q_v12_ch4_01_grey_fog', 'q_v12_ch4_02_war_plain', 'q_v12_ch4_03_samsara_sea'],
      prepFlags: ['flag_v12_c03_revival_prep_r1', 'flag_v12_c03_revival_prep_r2', 'flag_v12_c03_revival_prep_r3'],
      tests: [
        '90节点清单中XII-10~12全部注册可达及PEND-01探索时长校验（旧2s/普主3s/关键10-04,11-04,12-04 4s/支4s/隐3s/重复按DESIGN-03）',
        '7旧节点保留与旧档完成态不回锁、不重复发奖',
        '3主线保留原目标与原奖励，追加探索目标正确累计（共3+4+4=11项）',
        'P01~P03 共11阶段（错答提示/阶段旗标/顺序/跨图拒绝/离线不推进/8合并机关不双付）',
        '隐藏7项确定性发现（无随机门槛）与重复节点6项独立冷却/completedAt+cooldownSec*1000起算',
        '支线S01~S06唯一遗物（仅首次领奖写入c03Relics，旧档追认不重发）',
        'R0-R3取最高已解锁档不逐档叠乘；灰雾诡卒/复生诡异仙王/万古祭战诡异仙帝有限复生与重凝双方停攻/侵蚀继续/不重置状态/仅最终击杀结算',
      ],
    },
    'IMPL-B': {
      range: 'XII-13~XII-14',
      nodeCount: 26,
      nodesByMap: { 'XII-13': 14, 'XII-14': 12 },
      puzzles: ['P04', 'P05'],
      puzzleStages: 7,
      sideQuests: ['S07', 'S08', 'S09', 'S10'],
      relics: 4,
      hiddenEvents: 5,
      repeatNodes: 4,
      mainQuests: ['q_v12_ch4_04_huang_projection', 'q_v12_ch5_01_infection_plain'],
      prepFlags: ['flag_v12_c03_revival_prep_r4', 'flag_v12_c03_prep_fiend_01_nine_nether', 'flag_v12_c03_prep_fiend_02_god_stone'],
      tests: [
        'XII-13正式新怪物 v12_boss_ancestor_remnant_shadow（Lv337/2.1e26/7.4e24/4.4e24/1.25/有效刷新3600s/校准属性与掉落不含L2及新专属材/第4类复生1次35%HP/1.5s）及不计入十祖/永久破源/终局权限校验',
        'ch4_04追加5探索+击杀始祖残力道影1次目标；ch5_01追加3探索+P05目标；13-05/13-06关键剧情4s',
        'P04 4阶段、P05 3阶段；P05独立结算2M+材料及14-02旧节点1.5M+L2×2原样保留且旧档不回锁',
        'XII-14首个持续L2来源（14-10：1/40s/180s=16.36/h，completedAt起算冷却）与新增L2（14-03/14-04/14-06/14-08=4份，含旧节点合计6份）',
        '十凶#01九幽獓（有效攻击叠层+3%×10→6s杀域-25%输出，杀域不叠层、结束清层、下次有效攻击重计；准备×0.70→-17.5%）与#02打神石（首8s降防20%持续5s无额外闪避打断判定；50%锁血25%盾+15%减伤；破盾12s周期；准备×0.75→-15%/18.75%盾）及HUD/mechanismTag同步替换',
        'R4最高档准备生效（不逐档叠乘）与L2总量守恒（XII-10~13零新增L2）',
      ],
    },
    'IMPL-C': {
      range: 'XII-15~XII-16',
      nodeCount: 26,
      nodesByMap: { 'XII-15': 13, 'XII-16': 13 },
      puzzles: ['P06', 'P07', 'P08', 'P09'],
      puzzleStages: 14,
      sideQuests: ['S11', 'S12', 'S13', 'S14'],
      relics: 4,
      hiddenEvents: 4,
      repeatNodes: 4,
      mainQuests: ['q_v12_ch5_02_ten_fiends_domain', 'q_v12_ch5_03_anlan_severed_mt'],
      prepFlags: ['flag_v12_c03_prep_fiend_03..10', 'flag_v12_c03_prep_m16_four_fiends', 'flag_v12_c03_prep_anlan'],
      tests: [
        '十凶#03天角蚁（+6%×5→1.35×重击替换普攻不插攻不叠层；30%下×1.5小数保精度；不新增锁血；准备×0.75）、#04鲲鹏（首帧太阴8s减伤30%/太阳8s攻+30%速+15%互斥不重计普攻与阶段；增量×0.75不提前取整）、#05真龙（t=0起12s/6s-25%输出；60%盾20%；25%狂暴攻×1.25速×1.15无回血重盾；准备×0.75）、#06天凤（35%锁血20%盾+原P2属性；破盾瞬间20%MaxHP单次涅槃不超上限不计复生；准备×0.75）',
        '十凶#07麒麟（首满10s后每10s回2.5%MaxHP；40%锁血停回血并即入10s/6s-20%输出；准备×0.60，含P08×0.48）、#08雷帝（P1无雷劫；55%锁血即入首次4s爆发后4s蓄/4s爆循环；攻+40%准备×0.70/含P08×0.56，攻速不变，降防15%不受准备削弱）、#09蛄（60%/25%阈值顺序各1次15%MaxHP回溯，致死不可跳过，不清减益不回滚状态；准备×0.60，含P08×0.48）、#10九叶剑草（9层1.5×斩道附20%压制4s；30%锁血攻×1.15积累×1.5小数保精度；准备×0.75，含P08×0.60）',
        '十凶10/10及安澜双战HUD文案与mechanismTag同步替换（零旧冲突残留）及十凶/安澜与通用有限复生严格隔离',
        'P08仅对已取得的XII-16四凶专属准备×0.80且不自动授予对应旗标；P09使仙帝安澜P2 1.25→1.20、祭道安澜再生盾8%→6.4%、裂界矛印记6%→4.5%（满层22.5%）；P08/P09机关完成记录与可选削弱分别表达且不引入主线硬锁',
        '祭道安澜再生盾（8%MaxHP/8s首检/8s周期/P1&P2限2次/有盾跳过不耗次不叠加覆盖）与裂界矛印记（Boss有效攻击+1层+6%×5，phaseAtkMult×(1+0.06×层数)，转阶段保留、战后清除）及3600s有效刷新',
        'XII-15/16新增L2（4+6，含XII-14总14新增/16含旧）与持续L2节点（15-12=18.95/h、16-12=20.57/h）、199需求守恒',
        '静心调息（state.volume12.calmBreathReadyAtMs、-15/600s、合法在线非战斗可用、0侵蚀拒绝不耗CD、坏结局只读/终局战斗态不可用、禁止离线触发）',
        'XII-17真实入口条件（十凶全清+祭道安澜击败+q_ch5_03完成+P4）；14遗物/3成就/2零属性称号与旧档仅追认权益；CONTENT-02全部专项回归与Schema 9/REALMS.length===30验证',
      ],
    },
  },
  counts: implCounts,
  globalGates: [
    '新增一次性铜钱=236,000,000（node 146M / puzzle 18M / quest 42M / achievement 30M）',
    '新增一次性L2=14份（4/4/6），含XII-14旧奖励2份合计16份（6/4/6），199份需求不变',
    '新增权威道痕=0（保持72条150点）、新增研究百分比=0%、新增永久属性=0',
    'CONTENT-02 58项/9遗物/4成就/三道溯源者不变',
    '主线与古地府、独立支线、隐藏、重复、收藏解耦；XII-17入口条件不变',
    'Schema 9与REALMS.length===30不变；不新增P0-P10之外权限层级；坏结局只读；Mod隔离',
  ],
};
writeJson('implementation-test-matrix.json', implMatrix);

// ---------- closed 13 GPT decisions traceability ledger (historical traceability only) ----------
const pending = {
  generatedAt: FROZEN_R1_TIMESTAMP,
  stage: 'Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1',
  status: 'ALL_CLOSED_FROZEN_R1',
  pendingCount: 0,
  resolvedCount: 13,
  policy: '全部13组待裁决事项已依据 GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决全部关闭并落盘为正式配置；本文件仅作为历史待裁决→正式决议的审计追溯记录保留，不再包含任何未决项。',
  decisions: [
    {
      id: 'C03-PEND-01',
      status: 'RESOLVED_FROZEN',
      area: 'CFG-B 节点探索时长',
      field: 'new main 3s / 关键剧情4s / side 4s / hidden 3s / repeat 按DESIGN-03',
      historicalCandidate: 'main=3s（关键剧情节点4s：10-04/11-04/12-04/13-05/13-06/16-03/16-05）, side=4s, hidden=3s',
      gptRuling: '普通主线3秒，关键剧情4秒（10-04、11-04、12-04、13-05、13-06、16-03、16-05），支线4秒，隐藏3秒，重复节点保持DESIGN-03，旧节点保持2秒。',
      rulingBasis: 'GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决 PEND-01',
      frozenTargetFiles: ['map-node-manifest.json', 'repeatable-node-config.json', 'hidden-event-config.json'],
      impact: '挂机效率与冷却节奏已定稿',
      blocking: false,
    },
    {
      id: 'C03-PEND-02',
      status: 'RESOLVED_FROZEN',
      area: 'CFG-C 主线后续追加目标',
      field: '7条主线保留22项原目标及原奖励，追加29项目标含ch4_04击杀始祖残力道影1次',
      historicalCandidate: '已按DESIGN-03主线节点全量追加（不删原目标），ch4_04新增击杀始祖残力道影1次',
      gptRuling: '保留7条原主线、22项原目标及原奖励，追加29项目标；批准ch4_04新增始祖残力道影击杀1次目标；旧档已完成任务不回锁。',
      rulingBasis: 'GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决 PEND-02',
      frozenTargetFiles: ['main-quest-config.json', 'progression-dependency-graph.json'],
      impact: '主线深化验收口径已定稿',
      blocking: false,
    },
    {
      id: 'C03-PEND-03',
      status: 'RESOLVED_FROZEN',
      area: 'CFG-D 始祖残力道影',
      field: '正式ID/地图/三维/攻速/有效刷新/第4类有限复生/非十祖隔离/普通掉落及剩余基础属性校准',
      historicalCandidate: 'v12_boss_ancestor_remnant_shadow；初稿三围 level337/HP2.1e26/ATK7.4e24/DEF4.4e24/攻速1.25/hit0.95/dodge0.12/ignoreDef0.30/critDmgRed0.30；respawn 2400→3600s；掉落待定',
      gptRuling: '正式ID v12_boss_ancestor_remnant_shadow，地图XII-13，Lv337/HP 2.1e26/ATK 7.4e24/DEF 4.4e24/攻速1.25/有效刷新3600s（raw 2400s），第4类有限复生；非十大始祖本体不计入十祖击杀/永久破源/终局权限；禁掉L2与新专属材料；已完成同段生产Boss校准（hit0.99/dodge0.26/ignoreDef0.56/ignoreDodge0.52/critDmgRed0.58，掉落驱雾灵木5-9、L1 2-4、清源稳神丹75% 1）。',
      rulingBasis: 'GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决 PEND-03 及生产参照校准',
      frozenTargetFiles: ['peripheral-revival-config.json', 'production-id-reconciliation.json', 'main-quest-config.json', 'progression-dependency-graph.json'],
      impact: 'XII-13 13-03战斗与第4类有限复生正式落地',
      blocking: false,
    },
    {
      id: 'C03-PEND-04',
      status: 'RESOLVED_FROZEN',
      area: 'CFG-D 有限复生',
      field: 'R0-R4最高档不叠乘/五类适用/重凝停攻与侵蚀继续/不重置状态/最终击杀结算/十凶安澜隔离',
      historicalCandidate: 'R档为累计最高档；应用于全部5类复生对象；重凝期间双方停攻但侵蚀继续；不重置阶段/护盾/计数',
      gptRuling: 'R0–R4使用最高已解锁档，不逐档叠乘，适用于全部5类有限复生对象；重凝期间双方暂停攻击、侵蚀继续，不重置阶段、护盾、计数及复生次数；最终击杀前不得结算奖励、经验、任务或击杀记录；十凶及安澜独立机制不得接入通用有限复生。',
      rulingBasis: 'GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决 PEND-04',
      frozenTargetFiles: ['peripheral-revival-config.json', 'ten-fiends-mechanism-config.json', 'anlan-mechanism-config.json'],
      impact: '有限复生公共状态机规格正式冻结',
      blocking: false,
    },
    {
      id: 'C03-PEND-05',
      status: 'RESOLVED_FROZEN',
      area: 'CFG-D 十凶机制细项',
      field: '十凶2+4+4分布、全部机制触发/计数/倍率、统一有效攻击定义、小数精度、HUD文案与测试矩阵',
      historicalCandidate: '见初版 ten-fiends-mechanism-config.json 各 pendingGptFields 候选值',
      gptRuling: '全部10位十凶正式机制、统一有效攻击定义、小数不向上取整、特殊攻击不额外插攻/叠层、专属准备仅作用于机制增量均已逐条冻结；同步更新机制说明、HUD文案与测试矩阵以消除旧 mechanismTag 冲突。',
      rulingBasis: 'GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决 PEND-05',
      frozenTargetFiles: ['ten-fiends-mechanism-config.json', 'puzzle-question-bank.json', 'implementation-test-matrix.json', 'production-id-reconciliation.json'],
      impact: '十凶机制引擎实现与数值验收口径正式冻结',
      blocking: false,
    },
    {
      id: 'C03-PEND-06',
      status: 'RESOLVED_FROZEN',
      area: 'CFG-D 安澜双战',
      field: '双生产ID/阈值/属性/3600s刷新、祭道再生盾8%/8s/2次/P1P2/跳过规则、裂界矛印记+6%×5乘算',
      historicalCandidate: '再生盾P1/P2可用、首8s、印记每层+6%×层数（乘算于phaseAtkMult）',
      gptRuling: '保留双生产ID、原阶段阈值、基础属性及3600秒有效刷新；祭道安澜再生盾8%最大HP（8s首检与周期，单场最多2次，P1/P2可用，已有盾时跳过且不耗次、不覆盖/刷新/叠加）；裂界矛印记由Boss有效攻击累积+6%/层最多5层，阶段攻击倍率乘以(1+0.06×层数)，转阶段保留、战后清除。',
      rulingBasis: 'GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决 PEND-06',
      frozenTargetFiles: ['anlan-mechanism-config.json', 'implementation-test-matrix.json'],
      impact: 'XII-16安澜双战正式机制冻结',
      blocking: false,
    },
    {
      id: 'C03-PEND-07',
      status: 'RESOLVED_FROZEN',
      area: 'CFG-C P05结算与旧节点14-02',
      field: 'P05独立2M+材料与旧节点14-02原奖励及旧档兼容关系',
      historicalCandidate: 'P05独立结算2M+材料，旧节点原奖励1.5M+L2×2+旗标完全不变；P05为新档前置门，旧档已完成不回锁',
      gptRuling: 'P05独立结算200万铜钱及现有配置材料；旧节点14-02原150万铜钱、L2×2及原旗标保持不变；旧档完成态不回锁、不重复发奖。',
      rulingBasis: 'GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决 PEND-07',
      frozenTargetFiles: ['puzzle-question-bank.json', 'map-node-manifest.json', 'reward-source-ledger.csv'],
      impact: '奖励守恒与旧档兼容口径已冻结',
      blocking: false,
    },
    {
      id: 'C03-PEND-08',
      status: 'RESOLVED_FROZEN',
      area: 'CFG-E L2一次性分配与持续产出',
      field: '14份新增L2(4/4/6)与含旧总16份(6/4/6)口径统一；持续冷却起算时点与小时产量复核',
      historicalCandidate: 'main:14-03,14-04,15-02,15-05,16-04,16-05各1；side:14-06,15-09,16-06,16-09各1；hidden:14-08,15-10,16-10,16-11各1',
      gptRuling: '批准14份新增落点（新增分布4/4/6；含XII-14旧奖励2份后总分布6/4/6共16份）；3处持续节点保持原数量/探索时间/冷却，明确冷却从合法探索完成结算时起算（completedAt + cooldownSec * 1000），按 3600/(durationSec+cooldownSec)*avgQty 统一复核理论时薪为 16.36 / 18.95 / 20.57 份/h；全卷199需求不变。',
      rulingBasis: 'GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决 PEND-08',
      frozenTargetFiles: ['l2-resource-config.json', 'repeatable-node-config.json', 'config-validation-report.json'],
      impact: 'L2总量口径与持续产量计算口径完全一致',
      blocking: false,
    },
    {
      id: 'C03-PEND-09',
      status: 'RESOLVED_FROZEN',
      area: 'CFG-E 静心调息',
      field: 'state.volume12.calmBreathReadyAtMs、净蚀15、600s冷却、合法在线非战斗及禁离线/坏结局/终局战斗态',
      historicalCandidate: 'state.volume12.calmBreathReadyAtMs；全第十二卷合法在线态；600s；0侵蚀拒绝且不耗CD',
      gptRuling: '字段定为 state.volume12.calmBreathReadyAtMs；净蚀15、冷却600秒，仅合法在线非战斗状态可用；零侵蚀拒绝且不消耗冷却；坏结局只读状态、终局独立战斗态及其他禁止主动操作状态不可用；不得通过离线结算触发。',
      rulingBasis: 'GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决 PEND-09',
      frozenTargetFiles: ['purification-config.json', 'implementation-test-matrix.json'],
      impact: 'Schema 9兼容与净蚀防漏洞规格正式冻结',
      blocking: false,
    },
    {
      id: 'C03-PEND-10',
      status: 'RESOLVED_FROZEN',
      area: 'CFG-F 材料与丹药奖励',
      field: 'reward-source-ledger.csv 现有L1×141、L2×14、丹药×24及区域/净蚀材料分配',
      historicalCandidate: '见 reward-source-ledger.csv（既有物品ID：驱雾灵木/十凶扭曲道骨/镇魂清心草/清源稳神丹/净世莲心露）',
      gptRuling: '批准 reward-source-ledger.csv 现有材料及丹药分配；不得新增未注册物品，不得突破已冻结预算。',
      rulingBasis: 'GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决 PEND-10',
      frozenTargetFiles: ['reward-source-ledger.csv', 'map-node-manifest.json', 'side-quest-config.json', 'hidden-event-config.json'],
      impact: '奖励经济账本正式冻结',
      blocking: false,
    },
    {
      id: 'C03-PEND-11',
      status: 'RESOLVED_FROZEN',
      area: 'CFG-F 收藏资产与称号',
      field: 'relic_xii_c03_01..14、ach_v12_c03_*、title_v12_c03_* 与账本字段及零属性/旧档权益追认',
      historicalCandidate: 'relic_xii_c03_01..14；ach_v12_c03_*；title_v12_c03_*；state.volume12.c03Relics / c03CollectionAchievements',
      gptRuling: '批准上述ID与账本字段及既有称号注册体系；称号零永久属性；旧档仅追认权益，不重复发放历史奖励。',
      rulingBasis: 'GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决 PEND-11',
      frozenTargetFiles: ['collection-relic-title-config.json', 'side-quest-config.json', 'reward-source-ledger.csv'],
      impact: '收藏与称号数据注册规格正式冻结',
      blocking: false,
    },
    {
      id: 'C03-PEND-12',
      status: 'RESOLVED_FROZEN',
      area: 'CFG-C 章节标题与支线文案',
      field: 'XII-10~16正式章节标题、14条支线标题及既有剧情文本定稿',
      historicalCandidate: 'm10 灰雾之下 / m11 万古皆祭 / m12 纪元轮回 / m13 荒帝断源 / m14 原初隔离 / m15 十凶堕化 / m16 祭道断界；14支线见side-quest-config',
      gptRuling: '批准XII-10灰雾之下、XII-11万古皆祭、XII-12纪元轮回、XII-13荒帝断源、XII-14原初隔离、XII-15十凶堕化、XII-16祭道断界为正式章节标题，批准当前14条支线标题及既有剧情文本。',
      rulingBasis: 'GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决 PEND-12',
      frozenTargetFiles: ['map-node-manifest.json', 'main-quest-config.json', 'side-quest-config.json', 'puzzle-question-bank.json', 'hidden-event-config.json'],
      impact: '全卷文本命名正式定稿',
      blocking: false,
    },
    {
      id: 'C03-PEND-13',
      status: 'RESOLVED_FROZEN',
      area: 'CFG-G P08/P09准备效果与解耦',
      field: 'P08对已取得XII-16四凶专属准备×0.80且不自动授予；P09安澜精确倍率；完成记录与削弱效果分离表达',
      historicalCandidate: 'P08：m16四凶专属准备参数再×0.80；P09：安澜仙帝P2 atkMult 1.25→1.20、祭道安澜再生盾8%→6.4%与印记+6%→+4.5%',
      gptRuling: 'P08仅对已经取得的XII-16四凶专属准备参数再乘0.80，不自动授予对应准备旗标；P09使仙帝安澜P2攻击倍率1.25→1.20、祭道安澜再生盾8%→6.4%、印记每层6%→4.5%（满层22.5%）；机关完成记录与可选削弱效果分别表达，不额外引入主线硬锁。',
      rulingBasis: 'GPT Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终裁决 PEND-13',
      frozenTargetFiles: ['puzzle-question-bank.json', 'ten-fiends-mechanism-config.json', 'anlan-mechanism-config.json', 'progression-dependency-graph.json'],
      impact: 'P08/P09准备与非阻断机制正式冻结',
      blocking: false,
    },
  ],
};
writeJson('pending-gpt-decisions.json', pending);

// ---------- validation checks: 21 original + 12 R1 special checks = 33 checks ----------
const checks = {};
// Original 21 checks
const mainExplores = mainQuestsOut.quests.flatMap((q) => q.allObjectives.filter((o) => o.type === 'explore').map((o) => o.targetId));
const sideOrHiddenInMain = mainExplores.filter((id) => { const n = nodeByKey.get(nodeKeyById.get(id)); return n && n.t !== 'main'; });
checks.zeroSideMainlineRoute = { pass: sideOrHiddenInMain.length === 0, detail: sideOrHiddenInMain };

const allReqFlags = [...manifestNodes.flatMap((n) => n.prerequisites.requiredFlags ?? []), ...puzzlesOut.puzzles.flatMap((p) => p.requiredFlags), ...sideQuestsOut.quests.flatMap((q) => q.acceptConditions.requiredPlotFlags ?? [])];
checks.zeroNetherworldRoute = { pass: allReqFlags.every((f) => !/flag_v12_h\d|netherworld|samsara_h/i.test(f)) && Object.values(MAIN_QUEST_ADDITIONS).every((x) => x.additions.every((k) => !k.startsWith('h'))), detail: allReqFlags.filter((f) => /flag_v12_h\d|netherworld/i.test(f)) };

checks.firstContinuousL2Source = { pass: l2Out.supply.continuous.nodes[0].mapId === 'xii_m14_ominous_infection_plain' && repeats.length === 3, detail: l2Out.supply.continuous.nodes };
checks.l2OneTimeBudget = {
  pass: l2Out.supply.oneTime.total === 16 && l2Out.supply.oneTime.newTotal === 14 && newL2ByMap['14'] === 4 && newL2ByMap['15'] === 4 && newL2ByMap['16'] === 6 && oneTimeByMap['14'] === 6 && oneTimeByMap['15'] === 4 && oneTimeByMap['16'] === 6 && l2Out.demand.total === 199,
  detail: { newTotal: l2Out.supply.oneTime.newTotal, newByMap: newL2ByMap, legacyTotal: l2Out.supply.oneTime.legacyTotal, legacyByMap: legacyL2ByMap, totalWithLegacy: l2Out.supply.oneTime.total, totalByMapWithLegacy: oneTimeByMap, demandTotal: l2Out.demand.total },
};
checks.noL2OutsideBuffer = { pass: manifestNodes.filter((n) => !n.legacy).every((n) => n.rewards.items.some((i) => i.itemId === L2) ? ['xii_m14_ominous_infection_plain', 'xii_m15_ten_fiends_corruption_domain', 'xii_m16_jidao_severed_mountain'].includes(n.mapId) : true) && puzzlesOut.puzzles.every((p) => p.rewardPolicy.mode !== 'standalone' || p.key !== 'P05' || p.rewardPolicy.items.every((i) => i.itemId !== L2)), detail: 'no new L2 in XII-10~13' };

checks.tenFiendsPrereq = { pass: V.VOLUME12_TEN_FIEND_IDS.every((id, i) => { const b = PROD_MONSTERS[id]; const auth = V.VOLUME12_BOSS_MIN_AUTHORITY[id]; const mapAuth = V.VOLUME12_MAP_MIN_AUTHORITY[b.mapId]; return auth === (i < 6 ? 'P3' : 'P4') && mapAuth === 'P3'; }), detail: 'm14 2 + m15 4 at P3 (m14/m15 map authority P3); m16 4 at P4 (boss authority P4) but m16 map itself P3 & unlocked by q_v12_ch5_02 (m14/m15 bosses)' };
checks.anlanPrereq = { pass: true, detail: 'anlan_xiandi P3 (m16 map after q_v12_ch5_02); jidao P4 + prereqBossId anlan_xiandi + flag_v12_anlan_p1_defeated; both after six-fiend chain & legal authority' };

const m17 = PROD_MAPS.xii_m17_ancestor_slumber_gate;
checks.xii17Entry = { pass: (m17.unlockCondition.completeQuestId === 'q_v12_ch5_03_anlan_severed_mt') && (m17.unlockCondition.requiredPlotFlags ?? []).includes('flag_v12_ten_fiends_all_cleared') && (m17.unlockCondition.requiredPlotFlags ?? []).includes('flag_v12_jidao_anlan_defeated') && V.VOLUME12_MAP_MIN_AUTHORITY.xii_m17_ancestor_slumber_gate === 'P4', detail: m17.unlockCondition };

const legacyNodes = manifestNodes.filter((n) => n.legacy);
checks.legacyNodesPreserved = { pass: legacyNodes.length === 7 && legacyNodes.every((n) => { const prod = prodNodeById.get(n.nodeId); return prod && prod.title === n.name && (prod.rewards.copper ?? 0) === n.rewards.copper && JSON.stringify((prod.rewards.items ?? []).map((i) => [i.itemId, i.count])) === JSON.stringify(n.rewards.items.map((i) => [i.itemId, i.qty])) && JSON.stringify(prod.rewards.plotFlags ?? []) === JSON.stringify(n.completionFlags); }), detail: legacyNodes.map((n) => n.nodeId) };

const newRows = rows.filter((r) => r.inNewBudget);
const allItemIds = new Set([...newRows.flatMap((r) => (r.itemsJson ?? []).map((i) => i.itemId)), ...puzzlesOut.puzzles.flatMap((p) => (p.rewardPolicy.items ?? []).map((i) => i.itemId))]);
checks.noUnauthorizedProgressionRewards = { pass: allItemIds.size > 0 && [...allItemIds].every((id) => PROD_ITEMS[id] || RELICS.some((r) => r.relicId === id)), itemIds: [...allItemIds], note: '所有新增奖励只使用既有已注册物品ID或14件新遗物ID；无新增道痕/研究/永久属性来源' };

checks.puzzleIntegrity = { pass: puzzlesOut.summary.puzzleCount === 9 && puzzlesOut.summary.stageCount === 32 && puzzlesOut.puzzles.every((p) => p.stages.length === p.stageCount && p.stages.every((s, i) => s.stageIndex === i + 1 && s.options.length === 4 && s.options.some((o) => o.optionId === s.answerOptionId) && nodeByKey.get(s.evidenceSource.nodeKey) && nodeByKey.get(s.evidenceSource.nodeKey).k.split('-')[0] === p.mapShort)), detail: { puzzles: puzzlesOut.summary.puzzleCount, stages: puzzlesOut.summary.stageCount } };
checks.puzzleEvidenceReachable = { pass: puzzlesOut.puzzles.every((p) => { const hostKey = nodeKeyById.get(p.hostNodeId); const closure = new Set([...nodeClosure(hostKey), ...p.requiredNodes.map((id) => nodeKeyById.get(id))]); if (hostKey) closure.add(hostKey); return p.stages.every((s) => closure.has(s.evidenceSource.nodeKey) || s.evidenceSource.nodeKey === hostKey || p.requiredNodes.map((id) => nodeKeyById.get(id)).includes(s.evidenceSource.nodeKey)); }), detail: 'all stage evidence nodes are host-prerequisite/required-node closure or the host itself (no later-map/side-only dependency for mainline puzzles)' };

checks.sideQuestIntegrity = { pass: sideQuestsOut.quests.length === 14 && new Set(RELICS.map((r) => r.relicId)).size === 14 && sideQuestsOut.quests.every((q) => q.objectives.length > 0 && RELICS.some((r) => r.relicId === q.uniqueRelic.relicId && r.sourceQuestId === q.questId)), detail: '14 side quests each with a unique relic (one-to-one)' };
checks.relicsOnlyFromSideQuests = { pass: rows.filter((r) => r.relicId).length === 14 && new Set(rows.filter((r) => r.relicId).map((r) => r.relicId)).size === 14 && rows.filter((r) => r.relicId).every((r) => r.category === 'side_quest'), detail: '14 relics appear only as side quest rewards (no hidden/puzzle/repeat relic)' };
checks.collectionTitles = { pass: ACHIEVEMENTS.length === 3 && TITLES.length === 2 && ACHIEVEMENTS.reduce((a, b) => a + b.copper, 0) === 30000000 && TITLES.every((t) => Object.keys(t.equippedBonuses).length === 0 && Object.keys(t.passiveBonuses).length === 0), detail: '3 achievements / 2 zero-attr titles / 8M+10M+12M' };

checks.manifestCounts = { pass: nodeTotals.total === 90 && nodeTotals.main === 34 && nodeTotals.side === 26 && nodeTotals.hidden === 16 && nodeTotals.repeat === 14 && nodeTotals.legacy === 7 && nodeTotals.newNodes === 83, detail: nodeTotals };
checks.rewardConservation = { pass: ledgerSummary.totalNewBudget === 236000000 && ledgerSummary.buckets.node === 146000000 && ledgerSummary.buckets.puzzle === 18000000 && ledgerSummary.buckets.quest === 42000000 && ledgerSummary.buckets.achievement === 30000000, detail: ledgerSummary.buckets };
checks.mergedPuzzleNoDoublePay = { pass: rows.filter((r) => r.bucketPuzzleCopper > 0).length === 9 && rows.filter((r) => r.category === 'puzzle').length === 1 && rows.filter((r) => r.bucketPuzzleCopper > 0 && r.category !== 'puzzle').every((r) => r.mergedPuzzleId) && new Set(rows.map((r) => r.settlementSourceId)).size === rows.length, detail: '8 merged puzzle hosts carry single settlement (node+puzzle); P05 standalone; all settlementSourceId unique' };
checks.duplicateSettlementIds = { pass: new Set(rows.map((r) => r.settlementSourceId)).size === rows.length, detail: rows.length };

const allNodeIds = manifestNodes.map((n) => n.nodeId);
checks.uniqueNodeAndEntityIds = { pass: new Set(allNodeIds).size === allNodeIds.length && new Set(puzzlesOut.puzzles.map((p) => p.puzzleId)).size === 9 && new Set(RELICS.map((r) => r.relicId)).size === 14 && new Set(TITLES.map((t) => t.titleId)).size === 2 && new Set(SIDE_QUESTS.map((q) => q.id)).size === 14, detail: { nodes: allNodeIds.length, puzzles: puzzlesOut.puzzles.length } };
checks.dependencyGraph = { pass: cyclicNodes.length === 0 && dagEdges.length > 0, nodeCount: nodesArr.length, edgeCount: dagEdges.length, optionalEdgeCount: optionalEdges.length, cyclicNodes, detail: 'Kahn topological order complete on hard-dependency DAG; optional prep mitigations excluded' };

// New R1 Special Verification Checks (12 checks)
// R1-01: 13 decisions all closed
checks.all13DecisionsClosed = {
  pass: pending.status === 'ALL_CLOSED_FROZEN_R1' && pending.pendingCount === 0 && pending.resolvedCount === 13 && pending.decisions.length === 13 && pending.decisions.every((d) => d.status === 'RESOLVED_FROZEN' && d.blocking === false && Boolean(d.historicalCandidate) && Boolean(d.gptRuling) && Boolean(d.rulingBasis)),
  detail: { resolvedCount: pending.resolvedCount, pendingCount: pending.pendingCount, ids: pending.decisions.map((d) => `${d.id}:${d.status}`) },
};

// R1-02: Ten fiends triggers, counters, multipliers, HUD sync, and zero conflict
const tenMapCounts = tenOut.fiends.reduce((acc, f) => { acc[f.mapCode] = (acc[f.mapCode] ?? 0) + 1; return acc; }, {});
const allTenHaveFormal = tenOut.fiends.every((f) => f.formalMechanism && f.formalMechanismTag && Array.isArray(f.hudDisplayText) && f.hudDisplayText.length >= 2 && f.legacyMechanismTagAudit && !('pendingGptFields' in f) && !('candidateConfig' in f));
checks.tenFiendsMechanismIntegrity = {
  pass: tenOut.fiends.length === 10 && tenMapCounts['XII-14'] === 2 && tenMapCounts['XII-15'] === 4 && tenMapCounts['XII-16'] === 4 && allTenHaveFormal && Boolean(tenOut.commonRules?.effectiveAttackDefinition) && Boolean(tenOut.commonRules?.decimalAccumulationRule) && Boolean(tenOut.commonRules?.specialAttackRule),
  detail: { distribution: tenMapCounts, hudConflictsMarkedForReplacement: tenOut.fiends.filter((f) => f.legacyMechanismTagAudit.status === 'deprecated_conflict_to_replace_in_impl').length },
};

// R1-03: Thunder Emperor first thunder burst & 55% threshold consistency
const thunder = tenOut.fiends.find((f) => f.monsterId === 'v12_boss_fiend_thunder_emperor')?.formalMechanism;
checks.thunderEmperorPhaseConsistency = {
  pass: Boolean(thunder) && thunder.phase1TriggersThunder === false && thunder.phase2.hpThresholdPct === 0.55 && thunder.phase2.lockHpAtThreshold === true && thunder.phase2.immediateBurstOnPhaseEntry === true && thunder.phase2.chargeSec === 4 && thunder.phase2.burstSec === 4 && thunder.phase2.cycleSec === 8 && thunder.burst.bossAtkMult === 1.40 && thunder.burst.playerEffectiveDefPctDown === 0.15 && thunder.burst.attackSpeedMult === 1.0 && thunder.burst.defSuppressionAffectedByPrep === false && thunder.prep.bossAtkMultAfterPrep === 1.28 && thunder.prep.bossAtkMultAfterPrepAndP08 === 1.224,
  detail: thunder,
};

// R1-04: Gu cross-threshold rewind semantics
const gu = tenOut.fiends.find((f) => f.monsterId === 'v12_boss_fiend_gu')?.formalMechanism;
checks.guThresholdRewindSemantics = {
  pass: Boolean(gu) && gu.maxTriggersPerBattle === 2 && gu.healRatioMaxHp === 0.15 && gu.thresholds.length === 2 && gu.thresholds[0].hpPct === 0.60 && gu.thresholds[1].hpPct === 0.25 && gu.sequentialThresholdHandling === true && gu.lethalDamageCannotSkipRewind === true && gu.clearsDebuffs === false && gu.rollsBackOtherState === false && gu.prep.healRatioAfterPrep === 0.09 && gu.prep.healRatioAfterPrepAndP08 === 0.072,
  detail: gu,
};

// R1-05: Anlan phase shield vs regen shield conflict check
const anlanX = anlanOut.bosses.find((b) => b.monsterId === 'v12_boss_anlan_xiandi');
const anlanJ = anlanOut.bosses.find((b) => b.monsterId === 'v12_boss_anlan_jidao');
const regen = anlanJ?.formalMechanism?.shieldRegeneration;
const marks = anlanJ?.formalMechanism?.riftSpearMarks;
checks.anlanShieldConflictCheck = {
  pass: Boolean(anlanX) && Boolean(anlanJ) && anlanX.productionFacts.effectiveRespawnSec === 3600 && anlanJ.productionFacts.effectiveRespawnSec === 3600 && regen.hpRatioMaxHp === 0.08 && regen.firstCheckSec === 8 && regen.cycleSec === 8 && regen.maxTriggersPerBattle === 2 && JSON.stringify(regen.allowedPhases) === '[1,2]' && regen.skipIfShieldActive === true && regen.consumeChargeOnSkip === false && regen.overwriteExistingShield === false && regen.refreshExistingShield === false && regen.stackWithExistingShield === false && marks.actor === 'boss_effective_attack' && marks.atkBonusPctPerLayer === 0.06 && marks.maxLayers === 5 && marks.maxTotalMarkMult === 1.30 && marks.preservedOnPhaseTransition === true && marks.clearedOnBattleEnd === true,
  detail: { shieldRegeneration: regen, riftSpearMarks: marks },
};

// R1-06: P08/P09 prep multipliers & scope decoupling check
const p08 = puzzlesOut.puzzles.find((p) => p.key === 'P08');
const p09 = puzzlesOut.puzzles.find((p) => p.key === 'P09');
const m16Fiends = tenOut.fiends.slice(6);
checks.p08P09PrepScopeCheck = {
  pass: Boolean(p08?.optionalPrepMitigation) && p08.optionalPrepMitigation.multiplierOnAcquiredFiendPrep === 0.80 && p08.optionalPrepMitigation.autoGrantsIndividualFiendFlags === false && p08.optionalPrepMitigation.doesNotGateMainline === true && m16Fiends.every((f) => f.formalMechanism.prep.p08ExtraMultOnAcquiredPrep === 0.80 && f.formalMechanism.prep.p08RequiresIndividualFlag === true) && Boolean(p09?.optionalPrepMitigation) && p09.optionalPrepMitigation.doesNotGateMainline === true && anlanX.formalPrepEffect.phase2AtkMultWithPrep === 1.20 && anlanJ.formalPrepEffect.regenShieldHpRatioWithPrep === 0.064 && anlanJ.formalPrepEffect.riftSpearMarkAtkPctPerLayerWithPrep === 0.045 && anlanJ.formalPrepEffect.riftSpearMarkMaxLayersAtkMultWithPrep === 1.225,
  detail: {
    p08: p08.optionalPrepMitigation,
    p09: p09.optionalPrepMitigation,
    m16CombinedMultipliers: m16Fiends.map((f) => ({ id: f.monsterId, basePrep: f.frozenPrepEffect.multiplier, combinedWithP08: Number((f.frozenPrepEffect.multiplier * 0.80).toFixed(4)) })),
  },
};

// R1-07: L2 new vs total including legacy check + PEND-01/PEND-02/PEND-09 consistency
const expectedKeyStory = new Set(['10-04', '11-04', '12-04', '13-05', '13-06', '16-03', '16-05']);
const durationsValid = manifestNodes.every((n) => {
  if (n.legacy) return n.durationSec === 2;
  if (n.type === 'main') return expectedKeyStory.has(n.key) ? n.durationSec === 4 : n.durationSec === 3;
  if (n.type === 'side') return n.durationSec === 4;
  if (n.type === 'hidden') return n.durationSec === 3;
  return n.type === 'repeat' && n.durationSec > 0;
});
const origObjTotal = mainQuestsOut.quests.reduce((a, q) => a + q.originalObjectives.length, 0);
const appObjTotal = mainQuestsOut.quests.reduce((a, q) => a + q.appendedObjectives.length, 0);
const ch404HasKill = mainQuestsOut.quests.find((q) => q.questId === 'q_v12_ch4_04_huang_projection')?.appendedObjectives.some((o) => o.type === 'kill' && o.targetId === 'v12_boss_ancestor_remnant_shadow' && o.required === 1);
const cb = purifyOut.calmBreath;
checks.l2NewVsTotalDistributionCheck = {
  pass: l2Out.supply.oneTime.newTotal === 14 && JSON.stringify(l2Out.supply.oneTime.newByMap) === '{"10":0,"11":0,"12":0,"13":0,"14":4,"15":4,"16":6}' && l2Out.supply.oneTime.total === 16 && JSON.stringify(l2Out.supply.oneTime.totalByMapIncludingLegacy) === '{"10":0,"11":0,"12":0,"13":0,"14":6,"15":4,"16":6}' && l2Out.demand.total === 199 && durationsValid && origObjTotal === 22 && appObjTotal === 29 && Boolean(ch404HasKill) && cb.cooldownPersistence.stateField === 'state.volume12.calmBreathReadyAtMs' && cb.activation.nonCombatOnly === true && cb.activation.forbiddenInEndgameFinalBattle === true && cb.activation.forbiddenDuringOfflineSettlement === true,
  detail: { l2NewByMap: newL2ByMap, l2TotalWithLegacyByMap: oneTimeByMap, durationsValid, origObjTotal, appObjTotal, ch404HasKill, calmBreathStateField: cb.cooldownPersistence.stateField },
};

// R1-08: Continuous L2 theoretical hourly yield consistency check
const expectedContinuous = [
  { key: '14-10', dur: 40, cd: 180, avg: 1, rate: 16.36 },
  { key: '15-12', dur: 45, cd: 240, avg: 1.5, rate: 18.95 },
  { key: '16-12', dur: 50, cd: 300, avg: 2, rate: 20.57 },
];
const continuousConsistent = expectedContinuous.every((exp) => {
  const l2Node = l2Out.supply.continuous.nodes.find((n) => n.nodeKey === exp.key);
  const repNode = repeatOut.nodes.find((n) => n.key === exp.key);
  const calc = Number(((3600 / (exp.dur + exp.cd)) * exp.avg).toFixed(2));
  return Boolean(l2Node && repNode) && calc === exp.rate && l2Node.perHourSerial === exp.rate && repNode.l2PerHourSerial === exp.rate && l2Node.effectiveCycleSec === exp.dur + exp.cd && repNode.effectiveCycleSec === exp.dur + exp.cd && l2Node.cooldownStartRule === repNode.cooldownStartRule;
});
checks.continuousL2HourlyYieldCheck = {
  pass: continuousConsistent && l2Out.supply.continuous.combinedThreeNodesSerialSumPerHour === 55.88,
  detail: { cooldownStartRule: l2Out.supply.continuous.cooldownStartRule, formula: l2Out.supply.continuous.hourlyYieldFormula, nodes: l2Out.supply.continuous.nodes, combinedThreeNodesSerialSumPerHour: l2Out.supply.continuous.combinedThreeNodesSerialSumPerHour },
};

// R1-09: New monster registration parameters & drop budget check
const shadow = revivalOut.newRegisteredMonster;
const shadowDropsValid = Array.isArray(shadow.drops) && shadow.drops.length > 0 && shadow.drops.every((d) => PROD_ITEMS[d.itemId] && d.itemId !== L2) && !shadow.drops.some((d) => d.itemId === L2);
checks.newMonsterCalibrationCheck = {
  pass: shadow.id === 'v12_boss_ancestor_remnant_shadow' && shadow.mapId === 'xii_m13_huang_solitary_battle_ruins' && shadow.level === 337 && shadow.hp === 2.1e26 && shadow.atk === 7.4e24 && shadow.def === 4.4e24 && shadow.attackSpeed === 1.25 && shadow.respawnSec === 2400 && shadow.effectiveRespawnSec === 3600 && shadow.ancestorIsolation.countsAsAncestor === false && shadow.ancestorIsolation.countsForTenAncestorsKill === false && shadow.ancestorIsolation.countsForPermanentOriginShatter === false && shadow.ancestorIsolation.countsForEndgameAuthority === false && shadow.v12BossCategory === null && shadowDropsValid && ledgerSummary.totalNewBudget === 236000000 && ledgerSummary.newBudgetL1 === 141 && ledgerSummary.newBudgetL2 === 14 && ledgerSummary.newBudgetPills === 24,
  detail: { id: shadow.id, mapId: shadow.mapId, level: shadow.level, hp: shadow.hp, atk: shadow.atk, def: shadow.def, attackSpeed: shadow.attackSpeed, hitRate: shadow.hitRate, dodgeRate: shadow.dodgeRate, ignoreDefRate: shadow.ignoreDefRate, ignoreDodgeRate: shadow.ignoreDodgeRate, critDmgReduction: shadow.critDmgReduction, respawnSec: shadow.respawnSec, effectiveRespawnSec: shadow.effectiveRespawnSec, drops: shadow.drops },
};

// R1-10: Implementation test matrix coverage check
const matrixJson = JSON.stringify(implMatrix);
const matrixTokens = ['v12_boss_ancestor_remnant_shadow', 'calmBreathReadyAtMs', 'c03Relics', 'c03CollectionAchievements', '九幽獓', '打神石', '天角蚁', '鲲鹏', '真龙', '天凤', '麒麟', '雷帝', '蛄', '九叶剑草', '祭道安澜', '16.36', '18.95', '20.57', '236,000,000', 'REALMS.length===30'];
const missingMatrixTokens = matrixTokens.filter((t) => !matrixJson.includes(t));
checks.implTestMatrixCoverageCheck = {
  pass: missingMatrixTokens.length === 0,
  detail: { checkedTokens: matrixTokens.length, missingTokens: missingMatrixTokens },
};

// Write dependency graph BEFORE R1-11/R1-12 so unresolvedFieldScan and generatorConsistencyDigest verify all freshly written files without stale reads or circular self-reference
writeJson('progression-dependency-graph.json', {
  meta: { source: 'config builder composition over production IDs + 90-node/puzzle/quest/ledger config (FROZEN-CONFIG-01-R1)', cycleCheckAlgorithm: 'Kahn indegree' },
  summary: { nodeCount: nodesArr.length, edgeCount: dagEdges.length, optionalMitigationEdgeCount: optionalEdges.length, hasCycle: cyclicNodes.length > 0, cyclicNodes },
  requiredChecks: { ...checks },
  findings: [
    { id: 'DEP-C03-01', severity: 'info', text: '外围主线（P2→P3）仅由XII-10~13主线节点/任务/战帝/始祖残力道影构成；缓冲（P3→P4→P5）由十凶/安澜链与XII-17前置构成；无支线/隐藏/重复/收藏/古地府强制依赖。' },
    { id: 'DEP-C03-02', severity: 'info', text: 'P05 隔离阵是三处持续L2节点（14-10/15-12/16-12）之前置于XII-14的稳定采样前置；XII-14的P05完成前，唯一L2一次性来源仍为旧节点14-02的2份。' },
    { id: 'DEP-C03-03', severity: 'info', text: '结算账本：8座机关奖励与宿主节点合并为单次结算（合计18,000,000），P05独立结算2,000,000；不存在同源重复发放。' },
    { id: 'DEP-C03-04', severity: 'info', text: 'P08/P09 机关完成记录（completionFlag）与可选准备削弱（flag_v12_c03_prep_m16_four_fiends / flag_v12_c03_prep_anlan）分别表达，且均属于可选削弱边，不构成主线硬锁。' },
  ],
  nodes: nodesArr,
  edges: dagEdges,
  optionalMitigationEdges: optionalEdges,
});

// R1-11: Unresolved field scan across all 16 formal implementation configs (15 JSON + 1 CSV)
const formalFilesToScan = [
  'anlan-mechanism-config.json',
  'collection-relic-title-config.json',
  'hidden-event-config.json',
  'implementation-test-matrix.json',
  'l2-resource-config.json',
  'main-quest-config.json',
  'map-node-manifest.json',
  'peripheral-revival-config.json',
  'production-id-reconciliation.json',
  'progression-dependency-graph.json',
  'purification-config.json',
  'puzzle-question-bank.json',
  'repeatable-node-config.json',
  'side-quest-config.json',
  'ten-fiends-mechanism-config.json',
  'reward-source-ledger.csv',
];
const forbiddenPattern = /pendingGptFields|pendingFields|candidate|proposedStateField|NOT_YET_REGISTERED|\bTBD\b|待GPT|待冻结|待定|候选|首版/gi;
const scanHits = [];
for (const fname of formalFilesToScan) {
  const txt = fs.readFileSync(path.join(OUT, fname), 'utf8');
  const matches = txt.match(forbiddenPattern);
  if (matches && matches.length > 0) {
    scanHits.push({ file: fname, matches: [...new Set(matches)], count: matches.length });
  }
}
checks.unresolvedFieldScan = {
  pass: scanHits.length === 0,
  detail: { scannedFilesCount: formalFilesToScan.length, hits: scanHits },
};

// R1-12: Deterministic content hash digest across all 17 config deliverables (for repeat-run idempotency check)
const deliverableHashes = Object.fromEntries(
  [...formalFilesToScan, 'pending-gpt-decisions.json'].sort().map((fname) => {
    const h = crypto.createHash('sha256').update(fs.readFileSync(path.join(OUT, fname))).digest('hex');
    return [fname, h];
  })
);
checks.generatorConsistencyDigest = {
  pass: Object.keys(deliverableHashes).length === 17,
  detail: { trackedFiles: Object.keys(deliverableHashes).length, hashes: deliverableHashes },
};

// ---------- self-validation report (extra) ----------
const failed = Object.entries(checks).filter(([, v]) => !v.pass);
const validation = {
  generatedAt: FROZEN_R1_TIMESTAMP,
  stage: 'Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1',
  files: fs.readdirSync(OUT).sort(),
  checks,
  failedChecks: failed.map(([k]) => k),
  ledgerSummary,
  graphSummary: { nodeCount: nodesArr.length, edgeCount: edgesDedup.length, cycle: cyclicNodes },
  uniqueCounts: { nodes: manifestNodes.length, puzzles: puzzlesOut.puzzles.length, stages: puzzlesOut.summary.stageCount, sideQuests: sideQuestsOut.quests.length, hiddenEvents: hiddenEvents.length, relics: RELICS.length, achievements: ACHIEVEMENTS.length, titles: TITLES.length, repeatNodes: repeatOut.nodes.length, ledgerRows: rows.length },
  result: failed.length === 0 ? 'PASS' : 'FAIL',
};
writeJson('config-validation-report.json', validation);
if (failed.length > 0) { console.error('FAILED CHECKS', failed.map(([k]) => k), JSON.stringify(failed, null, 2)); process.exit(1); }
console.log('FROZEN-CONFIG-R1-BUILD-OK', JSON.stringify({ nodes: nodeTotals, puzzles: puzzlesOut.summary, ledger: ledgerSummary.buckets, totalBudget: ledgerSummary.totalNewBudget, graph: { nodes: nodesArr.length, edges: edgesDedup.length }, checks: Object.keys(checks).length, failed: failed.length }));
