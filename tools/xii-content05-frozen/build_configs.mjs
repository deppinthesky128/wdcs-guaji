// Stage XII-CONTENT-05-FROZEN-CONFIG-01 — formal config generator (read-only w.r.t. src).
// Reads archived candidate JSONs and baseline audit panels, writes 28 formal frozen configs.
import fs from 'node:fs';
import path from 'node:path';
import { NODE_TEXT, SIDE_QUESTS, HIDDEN_EVENTS, RELIC_NAMES } from './data_nodes.mjs';
import { PUZZLE_STAGES } from './data_puzzles.mjs';

const ROOT = process.cwd();
const CAND = path.join(ROOT, 'docs/design/volume12/content05/candidate');
const OUT = path.join(ROOT, 'docs/design/volume12/content05/frozen');
const BASE = path.join(ROOT, 'docs/design/volume12/content05/baseline');
fs.mkdirSync(OUT, { recursive: true });
const rd = (f) => JSON.parse(fs.readFileSync(path.join(CAND, f), 'utf8'));
const rdBase = (f) => JSON.parse(fs.readFileSync(path.join(BASE, f), 'utf8'));
const write = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');

const SHA = '8c6f3dbfb2fce7630e9c4d106bd7858893512bbb';
const AUDIT_SHA = '1682a568270eabd68918074196b265d4ddc2528a';
const NOW = '2026-12-18T01:30:00+08:00';
const STAGE = 'Stage XII-CONTENT-05-FROZEN-CONFIG-01';

const MAPS = {
  m22: 'xii_m22_myriad_ancestor_altar_periphery',
  m23: 'xii_m23_ten_ancestor_oblivion_hall',
  m24: 'xii_m24_primordial_ultimate_altar',
};
const mk = (mapId) => (mapId.includes('m22') ? 'm22' : mapId.includes('m23') ? 'm23' : 'm24');

const exCand = rd('exploration-reward-candidate.json');
const sqCand = rd('side-quest-reward-candidate.json');
const pzCand = rd('combat-preparation-candidate.json');
const bossCand = rd('boss-balance-candidate.json');
const revCand = rd('ancestor-revival-economy-candidate.json');
const ancMechCand = rd('ancestor-mechanics-candidate.json');
const apMechCand = rd('altar-protector-mechanics-candidate.json');
const altarCand = rd('altar-source-balance-candidate.json');
const plateauCand = rd('plateau-consciousness-candidate.json');
const attrGrowthCand = rd('attribute-growth-economy-candidate.json');
const ledgerCand = rd('attribute-reward-ledger-candidate.json');

const env = (records, extra = {}) => ({
  schemaVersion: '1.0',
  stage: STAGE,
  status: 'FORMAL_FROZEN_CONFIG',
  productionCommit: SHA,
  auditBaselineCommit: AUDIT_SHA,
  generatedAt: NOW,
  verificationMethod: 'CONFIG_FROZEN_FROM_AUDIT_AND_CANDIDATE; runtime effects of unimplemented systems are DEFERRED_TO_IMPL',
  ...extra,
  records,
});

// ------------------------------------------------------------------ budget tables
const ONCE = {
  mainQuest: { 'q_v12_ch7_01_altar_periphery': 20, 'q_v12_ch7_02_ten_ancestors': 60, 'q_v12_ch7_03_ultimate_altar_finale': 120 },
  exploreMain: { m22: 4, m23: 12, m24: 20 },
  exploreSide: { m22: 4, m23: 8, m24: 10 },
  exploreHidden: { m22: 6, m23: 12, m24: 16 },
  exploreRepeatFirst: { m22: 8, m23: 14, m24: 20 },
  exploreRepeatCycle: { m22: 8, m23: 10, m24: 12 },
  sideQuest: { m22: 12, m23: 24, m24: 40 },
  protectorFirst: 150,
  protectorRepeat: 18,
  ancestorFirst: 700,
  ancestorRepeat: {
    v12_boss_ancestor_01_gaoyang: 28, v12_boss_ancestor_02_cangyuan: 29, v12_boss_ancestor_03_moshu: 30,
    v12_boss_ancestor_04_qijin: 32, v12_boss_ancestor_05_huanyou: 33, v12_boss_ancestor_06_loushang: 34,
    v12_boss_ancestor_07_mingyan: 36, v12_boss_ancestor_08_xue: 38, v12_boss_ancestor_09_chaoji: 40,
    v12_boss_ancestor_10_kuihuang: 45,
  },
  altarNodeFirst: 1600,
  plateauFirst: 6500,
  terminalTermination: 13000,
  mobRepeat: 0.6,
};
const PUZZLE_STAGE_REWARD = { puz_v12_c05_k01: 10, puz_v12_c05_k02: 12, puz_v12_c05_k03: 10, puz_v12_c05_k04: 12, puz_v12_c05_k05: 12, puz_v12_c05_k06: 10, puz_v12_c05_k07: 10, puz_v12_c05_k08: 14, puz_v12_c05_k09: 14, puz_v12_c05_k10: 14 };

const mapTitle = { m22: 'XII-22 万祖祭坛外围', m23: 'XII-23 十祖寂灭殿', m24: 'XII-24 原初终极祭坛' };
const mapMeta = {
  m22: { code: 'v12_ch7_01', title: '第七篇·万祖祭坛外围', subtitle: '终局序幕 · 护法再临与先贤集结' },
  m23: { code: 'v12_ch7_02', title: '第七篇·十祖寂灭殿', subtitle: '十大始祖本体 · 复生回流实证' },
  m24: { code: 'v12_ch7_03', title: '第七篇·原初终极祭坛', subtitle: '四源祭柱 · 高原意识 · 双结局决议' },
};

// ------------------------------------------------------------------ nodes
const seqByMap = {};
const nodes = exCand.nodes.map((c) => {
  const m = mk(c.mapId);
  const idx = c.displayIndex;
  const txt = NODE_TEXT[idx];
  if (!txt) throw new Error('missing node text ' + idx);
  seqByMap[m] = (seqByMap[m] || 0) + 1;
  const mainOrder = c.nodeType === 'main' ? seqByMap[m] : null;
  return {
    nodeId: c.nodeId,
    displayIndex: idx,
    name: txt.name,
    description: txt.desc,
    mapId: c.mapId,
    mapKey: m,
    nodeType: c.nodeType,
    legacyPreserved: c.legacyPreserved,
    legacyProductionId: c.legacyPreserved ? c.nodeId : null,
    durationSec: c.durationSec,
    cooldownSec: c.cooldownSec,
    prereqAuthority: c.prereqAuthority,
    mainOrder,
    linkedPuzzleId: idx === '22-03' ? 'puz_v12_c05_k01' : idx === '23-04' ? 'puz_v12_c05_k04' : idx === '24-06' ? 'puz_v12_c05_k08' : null,
    linkedBossId: idx === '22-05' ? 'v12_boss_anlan_altar_protector' : idx === '23-02' ? 'v12_boss_ancestor_01_gaoyang' : idx === '23-11' ? 'v12_boss_ancestor_10_kuihuang' : idx === '24-09' ? 'v12_boss_plateau_consciousness' : null,
    daoTraceKept: idx === '22-01' ? 4 : idx === '23-01' ? 5 : idx === '24-01' ? 2 : 0,
    daoTraceNote: idx === '22-01' || idx === '23-01' || idx === '24-01' ? '保留原有生产道痕（合计 11），不随本节新增；全终局道痕仍为 34' : '新增节点零道痕',
    firstRewardAttrPoints: ONCE[c.nodeType === 'main' ? 'exploreMain' : c.nodeType === 'side' ? 'exploreSide' : c.nodeType === 'hidden' ? 'exploreHidden' : 'exploreRepeatFirst'][m],
    firstReward: {
      attrPoints: ONCE[c.nodeType === 'main' ? 'exploreMain' : c.nodeType === 'side' ? 'exploreSide' : c.nodeType === 'hidden' ? 'exploreHidden' : 'exploreRepeatFirst'][m],
      l1: c.firstRewardL1 ?? 0,
      l2: c.firstRewardL2 ?? 0,
      blackGold: c.firstRewardBlackGold ?? 0,
      pureLotusDew: c.firstRewardPureLotusDew ?? 0,
      daoTrace: idx === '22-01' ? 4 : idx === '23-01' ? 5 : idx === '24-01' ? 2 : 0,
    },
    rewardSourceId: `c05_ledger_node_${c.nodeId}_first`,
    repeatReward: c.nodeType === 'repeat'
      ? { attrPoints: ONCE.exploreRepeatCycle[m], l1: c.repeatRewardL1 ?? 0, l2: 0, blackGold: c.repeatRewardBlackGold ?? 0, cooldownSec: c.cooldownSec, rewardSourceId: `c05_ledger_node_${c.nodeId}_repeat` }
      : null,
    completionCondition: c.nodeType === 'repeat'
      ? '完成定时探索读条并领取首次奖励；之后按 completedAt + cooldownSec*1000 进入重复冷却，到期后可再次完成并领取重复奖励'
      : '完成定时探索读条（durationSec 秒）并结算首赏；一次性，不重复发放',
    flags: c.nodeType === 'hidden' ? [HIDDEN_EVENTS[idx].flag] : [],
    mutexRule: '单槽活动互斥：同一时刻仅可进行一项战斗/探索/采集活动；重复节点独立冷却',
    sourceStatus: c.legacyPreserved ? 'PRODUCTION_ID_PRESERVED' : 'FROZEN_NEW_ID',
  };
});
const nodeById = Object.fromEntries(nodes.map((n) => [n.nodeId, n]));
const mainNodesByMap = { m22: [], m23: [], m24: [] };
for (const n of nodes) if (n.nodeType === 'main') mainNodesByMap[n.mapKey].push(n);

// ------------------------------------------------------------------ puzzle bank
const puzzles = pzCand.puzzles.map((p) => {
  const data = PUZZLE_STAGES[p.puzzleId];
  if (!data) throw new Error('missing puzzle data ' + p.puzzleId);
  const stages = data.stages.map((s, i) => {
    const stageNo = i + 1;
    const options = s.options.map((text, k) => ({ key: 'ABCD'[k], text }));
    const correct = options.find((o) => o.key === s.ans);
    if (!correct) throw new Error('bad ans ' + p.puzzleId + ' ' + stageNo);
    return {
      stage: stageNo,
      question: s.question,
      options,
      correctOption: s.ans,
      clue: s.clue,
      correctFeedback: s.ok,
      wrongFeedback: s.bad,
      completionCondition: '选择唯一正确选项并提交；答错不扣进度、不扣奖励、可重试',
      rewardAttrPoints: PUZZLE_STAGE_REWARD[p.puzzleId],
      rewardSourceId: `c05_ledger_${p.puzzleId}_s${stageNo}`,
    };
  });
  return {
    puzzleId: p.puzzleId,
    code: p.code,
    name: p.name,
    mapId: p.mapId,
    mapKey: mk(p.mapId),
    optionalOnly: true,
    totalRewardAttrPoints: stages.reduce((a, x) => a + x.rewardAttrPoints, 0),
    stageCount: stages.length,
    prepEffect: data.prepEffect,
    candidatePrepEffect: p.prepEffect,
    snapshotRule: '开战时锁定准备快照；战斗中不可动态重乘，不改变 Boss 三围、不替代先贤印记',
    hardLock: false,
    stages,
  };
});

// ------------------------------------------------------------------ quests
const mainQuests = [
  {
    questId: 'q_v12_ch7_01_altar_periphery', title: '黑暗祭坛·再破护法祭道安澜', type: 'main', mapId: MAPS.m22, mapKey: 'm22',
    prereqQuestId: 'q_v12_ch6_04_consciousness_abyss', requiredAuthority: 'P7',
    description: '于 XII-22 万祖祭坛外围集结先贤共鸣阵，完成外围七处主线探查并再度击破祭坛护法【祭道·安澜】（本图可自由出入，不锁定角色）。',
    objectives: [...mainNodesByMap.m22.map((n) => ({ type: 'explore', targetId: n.nodeId, targetName: n.name, required: 1 })), { type: 'boss', targetId: 'v12_boss_anlan_altar_protector', targetName: '击退护法祭道·安澜', required: 1 }],
    rewards: { attrPoints: ONCE.mainQuest.q_v12_ch7_01_altar_periphery, items: [{ itemId: 'pill_v12_pure_lotus_dew', count: 2 }], daoTrace: 4, copper: 0 },
    rewardSourceId: 'c05_ledger_q_v12_ch7_01_altar_periphery',
    plotFlags: ['flag_v12_c05_ch7_01_complete'], hardLock: true,
  },
  {
    questId: 'q_v12_ch7_02_ten_ancestors', title: '十祖寂灭殿·迎战十大始祖本体', type: 'main', mapId: MAPS.m23, mapKey: 'm23',
    prereqQuestId: 'q_v12_ch7_01_altar_periphery', requiredAuthority: 'P8',
    description: '于 XII-23 十祖寂灭殿逐一迎战十大始祖本体：完成殿内十四处主线探查，首次压制高阳与夔荒并追踪灰雾重聚轨迹，锁定最终祭坛本源坐标。',
    objectives: [...mainNodesByMap.m23.map((n) => ({ type: 'explore', targetId: n.nodeId, targetName: n.name, required: 1 })), { type: 'boss', targetId: 'v12_boss_ancestor_01_gaoyang', targetName: '压制诡异始祖·高阳', required: 1 }, { type: 'boss', targetId: 'v12_boss_ancestor_10_kuihuang', targetName: '压制诡异始祖·夔荒', required: 1 }],
    rewards: { attrPoints: ONCE.mainQuest.q_v12_ch7_02_ten_ancestors, items: [{ itemId: 'eq_v12_t3_ancestor_crown_armor', count: 1 }], daoTrace: 3, copper: 0 },
    rewardSourceId: 'c05_ledger_q_v12_ch7_02_ten_ancestors',
    plotFlags: ['flag_v12_c05_ch7_02_complete'], hardLock: true,
  },
  {
    questId: 'q_v12_ch7_03_ultimate_altar_finale', title: '终极破源·原初终极祭坛决战', type: 'main', mapId: MAPS.m24, mapKey: 'm24',
    prereqQuestId: 'q_v12_ch7_02_ten_ancestors', requiredAuthority: 'P9',
    description: '于 XII-24 原初终极祭坛探明四源祭柱与高原意识阻断位点，完成九处主线探查；主动触发最终决战，击碎四枚本源祭柱并在线击败高原意识。',
    objectives: [...mainNodesByMap.m24.map((n) => ({ type: 'explore', targetId: n.nodeId, targetName: n.name, required: 1 })), { type: 'boss', targetId: 'v12_boss_plateau_consciousness', targetName: '在线击败高原意识', required: 1 }],
    rewards: { attrPoints: ONCE.mainQuest.q_v12_ch7_03_ultimate_altar_finale, items: [], daoTrace: 0, copper: 0 },
    rewardSourceId: 'c05_ledger_q_v12_ch7_03_ultimate_altar_finale',
    plotFlags: ['flag_v12_c05_ch7_03_complete'], hardLock: true,
  },
];

const sideQuests = SIDE_QUESTS.map((sq, i) => {
  const candQ = sqCand.sideQuests[i];
  const m = mk(sq.mapId);
  const nodeIds = sq.nodes.map((idx) => nodes.find((n) => n.displayIndex === idx).nodeId);
  return {
    questId: sq.questId,
    title: sq.title,
    type: 'side',
    mapId: sq.mapId,
    mapKey: m,
    description: sq.desc,
    optionalOnly: true,
    locksTrueEnding: false,
    objectives: nodeIds.map((nid) => ({ type: 'explore', targetId: nid, targetName: nodeById[nid].name, required: 1 })),
    rewards: { attrPoints: ONCE.sideQuest[m], l1: 6, blackGold: 2, relicId: candQ.linkedRelicId, copper: 0 },
    rewardSourceId: `c05_ledger_${sq.questId}`,
    linkedRelicId: candQ.linkedRelicId,
    plotFlags: [`flag_v12_c05_${sq.questId}_cleared`],
  };
});

const relics = SIDE_QUESTS.map((sq, i) => {
  const rid = `relic_xii_c05_${String(i + 1).padStart(2, '0')}`;
  return {
    relicId: rid,
    name: RELIC_NAMES[rid],
    description: sq.relicDesc,
    sourceQuestId: sq.questId,
    mapId: sq.mapId,
    statBonus: {},
    collectionOnly: true,
    zeroPermanentAttr: true,
    newTitleId: null,
    newAchievementId: null,
    note: 'CONTENT-05 不新增称号/成就；遗物仅作收藏与叙事，不提供属性、不锁定真结局',
  };
});

const hiddenEvents = nodes.filter((n) => n.nodeType === 'hidden').map((n) => {
  const he = HIDDEN_EVENTS[n.displayIndex];
  return {
    eventId: `he_v12_c05_${n.displayIndex.replace('-', '_')}`,
    nodeId: n.nodeId,
    mapId: n.mapId,
    title: he.title,
    narrative: he.narrative,
    clue: he.clue,
    plotFlag: he.flag,
    optionalOnly: true,
    rewardAttrPoints: n.firstRewardAttrPoints,
    rewardL2: n.firstReward.l2,
    rewardSourceId: n.rewardSourceId,
    blocksMainline: false,
    blocksTrueEnding: false,
    persistence: '一次性；完成后永续保留 flag，不因旧档归一化或读档重置',
  };
});

const repeatNodes = nodes.filter((n) => n.nodeType === 'repeat').map((n) => ({
  nodeId: n.nodeId, displayIndex: n.displayIndex, name: n.name, mapId: n.mapId, mapKey: n.mapKey,
  durationSec: n.durationSec, cooldownSec: n.cooldownSec,
  firstReward: n.firstReward, repeatReward: n.repeatReward,
  firstRewardSourceId: n.rewardSourceId, repeatRewardSourceId: n.repeatReward.sourceId ?? n.repeatReward.rewardSourceId,
  cooldownRule: 'completedAt + cooldownSec * 1000（合法完成并结算奖励后起算）',
  l2Output: 0, daoTraceOutput: 0,
  legalUseBeforeTerminal: true, legalUseAfterTerminal: true,
  mutexRule: '单槽互斥；独立冷却',
}));

// ------------------------------------------------------------------ ledger
const ledger = [];
const pushRow = (row) => {
  const units = Math.round(row.attrPoints * 10);
  ledger.push({
    sourceId: row.sourceId, category: row.category, legacyRef: row.legacyRef ?? null,
    frequency: row.frequency, newAttrType: 'c05_source_attr_point',
    attrPoints: row.attrPoints, attrUnits: units,
    oldCopper: row.oldCopper ?? null, copperReplaced: row.copperReplaced ?? false,
    triggerRule: row.triggerRule, configRef: row.configRef ?? null, note: row.note ?? '',
  });
};
// main quests
for (const q of mainQuests) pushRow({ sourceId: q.rewardSourceId, category: 'main_quest', legacyRef: q.questId, frequency: 'once', attrPoints: q.rewards.attrPoints, oldCopper: q.questId.includes('ch7_01') ? 120000000 : q.questId.includes('ch7_02') ? 200000000 : 500000000, copperReplaced: true, triggerRule: '任务全部目标完成并领取（一次性，幂等）', configRef: 'main-quest-config.json#' + q.questId, note: `道痕 ${q.rewards.daoTrace} 保留；旧版铜钱被本源属性点替换` });
// nodes
for (const n of nodes) {
  pushRow({ sourceId: n.rewardSourceId, category: `explore_${n.nodeType}`, legacyRef: n.legacyPreserved ? n.nodeId : null, frequency: 'once', attrPoints: n.firstRewardAttrPoints, copperReplaced: false, triggerRule: n.legacyPreserved ? '新档首次合法完成并结算；旧档已结算旧奖励者不追溯补发（legacySourceAlreadySettled）' : '首次合法完成节点探索并结算', configRef: 'exploration-node-config.json#' + n.nodeId, note: n.nodeType === 'repeat' ? '重复节点首次奖励' : '节点首赏' });
  if (n.nodeType === 'repeat') pushRow({ sourceId: n.repeatReward.rewardSourceId, category: 'explore_repeat_cycle', legacyRef: n.nodeId, frequency: 'repeat', attrPoints: n.repeatReward.attrPoints, copperReplaced: false, triggerRule: `冷却完成后再次合法完成（completedAt + ${n.cooldownSec}*1000）`, configRef: 'repeatable-node-config.json#' + n.nodeId, note: '重复奖励，无道痕/无L2' });
}
// puzzles
for (const p of puzzles) for (const s of p.stages) pushRow({ sourceId: s.rewardSourceId, category: 'puzzle_stage', legacyRef: p.puzzleId, frequency: 'once', attrPoints: s.rewardAttrPoints, copperReplaced: false, triggerRule: '正确提交该阶段唯一答案并完成阶段（一次性，幂等）', configRef: `puzzle-question-bank.json#${p.puzzleId}#stage${s.stage}`, note: `${p.code} ${p.name} 第${s.stage}阶段` });
// side quests
for (const q of sideQuests) pushRow({ sourceId: q.rewardSourceId, category: 'side_quest', legacyRef: q.questId, frequency: 'once', attrPoints: q.rewards.attrPoints, copperReplaced: false, triggerRule: '支线目标完成并领取（可选）', configRef: 'side-quest-config.json#' + q.questId, note: `关联遗物 ${q.linkedRelicId}；L1/黑金保留` });
// mob
pushRow({ sourceId: 'c05_ledger_zealot_emperor_repeat', category: 'mob_repeat', legacyRef: 'v12_mob_altar_zealot_emperor', frequency: 'repeat', attrPoints: ONCE.mobRepeat, copperReplaced: true, triggerRule: '每次合法击杀结算 6 内部单位（0.6 点），不取整为 1 点', configRef: 'monster-config.json#v12_mob_altar_zealot_emperor', note: '整数记账单位：10 单位=1 点' });
// protector
pushRow({ sourceId: 'c05_ledger_altar_protector_first', category: 'boss_first', legacyRef: 'v12_boss_anlan_altar_protector', frequency: 'once', attrPoints: ONCE.protectorFirst, oldCopper: 220000000, copperReplaced: true, triggerRule: '首次合法击败并实证记录（defeatedBosses + victory event）', configRef: 'monster-config.json#v12_boss_anlan_altar_protector', note: '旧铜钱区间 1.8e8–2.6e8 被替换；保留 L2 3–5（100%）与 flag' });
pushRow({ sourceId: 'c05_ledger_altar_protector_repeat', category: 'boss_repeat', legacyRef: 'v12_boss_anlan_altar_protector', frequency: 'repeat', attrPoints: ONCE.protectorRepeat, copperReplaced: true, triggerRule: '每次合法击败（3600s 有效刷新）', configRef: 'monster-config.json#v12_boss_anlan_altar_protector', note: '真结局后是否可继续挑战：终局只读仅锁 corrupted/shatter 写操作需 CONTENT-06 核验（见 post-ending handoff）' });
// ancestors
for (const b of bossCand.bosses.filter((x) => x.id.startsWith('v12_boss_ancestor_'))) {
  pushRow({ sourceId: `c05_ledger_${b.id}_first`, category: 'ancestor_first', legacyRef: b.id, frequency: 'once', attrPoints: ONCE.ancestorFirst, oldCopper: b.legacyCopper ? Math.round((b.legacyCopper[0] + b.legacyCopper[1]) / 2) : 0, copperReplaced: true, triggerRule: '首次合法压制并写入 v12AncestorVictoryEvents + ancestorsTracker.suppressedCount>=1（永久保留，不因复生重置）', configRef: 'monster-config.json#' + b.id, note: '首压道痕 1 点保留；复生/再次压制不重复发放' });
  pushRow({ sourceId: `c05_ledger_${b.id}_repeat`, category: 'ancestor_repeat', legacyRef: b.id, frequency: 'repeat', attrPoints: ONCE.ancestorRepeat[b.id], copperReplaced: true, triggerRule: '再次合法压制（仅非永久寂灭态；5400s 刷新）', configRef: 'monster-config.json#' + b.id, note: '真结局 shatter_origin 后 permanentlyTerminated=true 严禁再战/刷取' });
}
// altar nodes
for (const n of altarCand.nodes) pushRow({ sourceId: `c05_ledger_${n.candidateId}_first`, category: 'altar_node_first', legacyRef: `altar_index_${n.index}`, frequency: 'once', attrPoints: ONCE.altarNodeFirst, copperReplaced: false, triggerRule: '首次合法摧毁该祭柱（窗口规则、已毁永不复活）', configRef: `altar-source-config.json#index${n.index}`, note: `${n.name}；仅首次破坏发放，重复不可再得` });
// plateau
pushRow({ sourceId: 'c05_ledger_plateau_consciousness_first', category: 'boss_terminal_once', legacyRef: 'v12_boss_plateau_consciousness', frequency: 'once', attrPoints: ONCE.plateauFirst, oldCopper: 950000000, copperReplaced: true, triggerRule: '首次在 XII-24 终局独立战斗态在线合法击败高原意识（不可用永久寂灭奖励前置）', configRef: 'monster-config.json#v12_boss_plateau_consciousness', note: '保留 L2 5–8（100%，仅终局态，不计入首战前L2供给）' });
// terminal
pushRow({ sourceId: 'c05_ledger_ten_ancestors_permanent_termination', category: 'terminal_true_ending_tx', legacyRef: 'resolveVolume12Ending(shatter_origin)', frequency: 'once', attrPoints: ONCE.terminalTermination, copperReplaced: false, triggerRule: 'resolveVolume12Ending(shatter_origin) 在同一原子事务中校验 C01–C11 全部满足后发放；与十祖 permanentlyTerminated 置位同事务；不可重复、不可由普通击败/离线/导入存档提前触发', configRef: 'ending-authority-config.json#shatter_origin', note: '与 CONTENT-06 成就奖励不重复；本阶段旧成就仍待 CONTENT-06 补发' });

const onceRows = ledger.filter((r) => r.frequency === 'once');
const repeatRows = ledger.filter((r) => r.frequency === 'repeat');
const sumPts = (arr) => arr.reduce((a, r) => a + r.attrPoints, 0);
const totalOnce = sumPts(onceRows);
if (Math.abs(totalOnce - 34730) > 1e-9) throw new Error('budget mismatch ' + totalOnce);
const sumUnits = (arr) => arr.reduce((a, r) => a + r.attrUnits, 0);
if (sumUnits(onceRows) !== 347300) throw new Error('unit mismatch');

const ledgerByCat = {};
for (const r of ledger) {
  const k = r.category;
  ledgerByCat[k] = ledgerByCat[k] || { rows: 0, attrPoints: 0, oncePoints: 0, repeatPoints: 0 };
  ledgerByCat[k].rows += 1;
  ledgerByCat[k].attrPoints += r.attrPoints;
  if (r.frequency === 'once') ledgerByCat[k].oncePoints += r.attrPoints; else ledgerByCat[k].repeatPoints += r.attrPoints;
}

const mapSubtotal = { m22: 0, m23: 0, m24: 0, terminal: 0 };
const nodeMapById = Object.fromEntries(nodes.map((n) => [n.nodeId, n.mapKey]));
for (const r of onceRows) {
  if (r.category === 'terminal_true_ending_tx') { mapSubtotal.terminal += r.attrPoints; continue; }
  if (r.category.startsWith('explore_')) { mapSubtotal[nodeMapById[r.legacyRef ?? r.sourceId.replace('c05_ledger_node_', '').replace('_first', '')] ?? 'm22'] += r.attrPoints; continue; }
}
// deterministic per-source map assignment for subtotals
const mapOfRow = (r) => {
  if (r.category === 'terminal_true_ending_tx') return 'terminal';
  if (r.category === 'main_quest' || r.category === 'side_quest') {
    const qid = r.legacyRef;
    const q = [...mainQuests, ...sideQuests].find((x) => x.questId === qid);
    return q ? q.mapKey : 'm22';
  }
  if (r.category.startsWith('explore_')) {
    const nid = r.configRef ? r.configRef.split('#')[1] : '';
    return nodeMapById[nid] ?? 'm22';
  }
  if (r.category === 'puzzle_stage') {
    const pid = r.legacyRef;
    return puzzles.find((p) => p.puzzleId === pid).mapKey;
  }
  if (r.category === 'boss_first' || r.category === 'boss_repeat') return 'm22';
  if (r.category === 'ancestor_first' || r.category === 'ancestor_repeat') return 'm23';
  if (r.category === 'altar_node_first' || r.category === 'boss_terminal_once') return 'm24';
  return 'm22';
};
const sub = { m22: 0, m23: 0, m24: 0, terminal: 0 };
for (const r of onceRows) sub[mapOfRow(r)] += r.attrPoints;
if (sub.m22 + sub.m23 + sub.m24 + sub.terminal !== totalOnce) throw new Error('subtotal mismatch');
const routeMinimalMain = sumPts(onceRows.filter((r) => ['main_quest', 'explore_main', 'boss_first', 'ancestor_first', 'altar_node_first', 'boss_terminal_once', 'terminal_true_ending_tx'].includes(r.category)));
const routeNormal = sumPts(onceRows.filter((r) => !['explore_repeat', 'explore_repeat_cycle'].includes(r.category)));
const routeFull = totalOnce;

// ------------------------------------------------------------------ panels
const auditPanels = rdBase('08-player-growth-panel-baseline.json').records.panelRows.map((t) => ({
  tierId: t.tierId, stageLabel: t.stageLabel, stageOrder: t.stageOrder, authority: t.authorityLevel,
  stats: t.statsSummary,
}));
const panelByTier = Object.fromEntries(auditPanels.map((p) => [p.tierId, p]));
const UNIT = { atk: 1.6e24, def: 5.2e24, hp: 5.2e25 };
const SCHEMES = {
  balanced_40_30_30: { atk: 0.4, def: 0.3, hp: 0.3 },
  all_atk: { atk: 1, def: 0, hp: 0 },
  all_def: { atk: 0, def: 1, hp: 0 },
  all_hp: { atk: 0, def: 0, hp: 1 },
  equal_thirds: { atk: 1 / 3, def: 1 / 3, hp: 1 / 3 },
};
function growth(base, pts, scheme) {
  const s = SCHEMES[scheme];
  const dAtk = pts * s.atk * UNIT.atk;
  const dDef = pts * s.def * UNIT.def;
  const baseHp = base.maxHp ?? base.hp;
  const dHp = pts * s.hp * UNIT.hp;
  const atkPct = dAtk / base.atk;
  const defPct = dDef / base.def;
  const hpPct = dHp / baseHp;
  const avgPct = (atkPct + defPct + hpPct) / 3;
  const geomRatio = Math.cbrt((1 + atkPct) * (1 + defPct) * (1 + hpPct));
  return {
    added: { atk: dAtk, def: dDef, hp: dHp },
    pct: { atk: Number((atkPct * 100).toFixed(4)), def: Number((defPct * 100).toFixed(4)), hp: Number((hpPct * 100).toFixed(4)) },
    avgPct: Number((avgPct * 100).toFixed(4)),
    geomMeanRatio: Number(geomRatio.toFixed(4)),
  };
}
const pointMatrix = [];
for (const pts of [100, 1000, 10000, 100000, 1000000]) {
  for (const tier of ['G1', 'G2', 'G3', 'G4', 'G5', 'G6']) {
    const base = panelByTier[tier].stats;
    for (const scheme of Object.keys(SCHEMES)) {
      const g = growth(base, pts, scheme);
      pointMatrix.push({
        points: pts, tierId: tier, stageLabel: panelByTier[tier].stageLabel, scheme,
        base: { atk: base.atk, def: base.def, hp: base.maxHp ?? base.hp },
        ...g,
        effectivePowerNote: '有效战力参考=三项增幅几何均值（非生产战斗公式）',
      });
    }
  }
}
const milestoneDefs = [
  { id: 'after_XII22', label: '完成 XII-22（含护法首杀与全部可选）', cumulativePoints: sub.m22, baselineTier: 'G1' },
  { id: 'after_XII23', label: '完成 XII-23（含十祖首压与全部可选）', cumulativePoints: sub.m22 + sub.m23, baselineTier: 'G3' },
  { id: 'before_terminal', label: '四源祭柱全毁 + 高原意识首杀（真结局前）', cumulativePoints: sub.m22 + sub.m23 + sub.m24, baselineTier: 'G6' },
  { id: 'after_true_ending', label: '真结局 shatter_origin 永久寂灭事务完成', cumulativePoints: totalOnce, baselineTier: 'G6' },
];
const milestoneGrowth = milestoneDefs.map((m) => {
  const base = panelByTier[m.baselineTier].stats;
  const schemes = {};
  for (const sc of ['balanced_40_30_30', 'all_atk', 'all_def', 'all_hp', 'equal_thirds']) schemes[sc] = growth(base, m.cumulativePoints, sc);
  return { ...m, baselineStats: { atk: base.atk, def: base.def, hp: base.maxHp ?? base.hp }, schemes };
});
const routeBudgets = [
  { route: 'minimum_mainline', label: '最低主线路线（主线任务+30主线节点+必经Boss/祭柱/真结局事务）', points: routeMinimalMain, sharePct: Number(((routeMinimalMain / totalOnce) * 100).toFixed(2)), growthVsG6Balanced: growth(panelByTier.G6.stats, routeMinimalMain, 'balanced_40_30_30') },
  { route: 'normal_exploration', label: '正常探索路线（主线+支线+机关+隐藏+支线任务）', points: routeNormal, sharePct: Number(((routeNormal / totalOnce) * 100).toFixed(2)), growthVsG6Balanced: growth(panelByTier.G6.stats, routeNormal, 'balanced_40_30_30') },
  { route: 'full_100', label: '100% 完成路线（含8处重复节点首赏）', points: routeFull, sharePct: 100, growthVsG6Balanced: growth(panelByTier.G6.stats, routeFull, 'balanced_40_30_30') },
];

// ------------------------------------------------------------------ long term
const LONG_WINDOWS = [1, 8, 24, 72, 168, 720, 2160, 4320, 8760];
const POST_RATE_BASE = 75; // conservative post-ending steady baseline (Gemini candidate)
const longRows = [];
for (const h of LONG_WINDOWS) {
  const pts = POST_RATE_BASE * h;
  for (const sc of ['balanced_40_30_30', 'all_atk', 'all_def', 'all_hp']) {
    const g = growth(panelByTier.G6.stats, pts, sc);
    longRows.push({
      hours: h, days: Number((h / 24).toFixed(2)), ratePerHour: POST_RATE_BASE, totalPoints: pts,
      scheme: sc, ...g,
      safeIntegerCheck: { pointsSafe: Number.isSafeInteger(pts), unitsSafe: Number.isSafeInteger(pts * 10), allFinite: Number.isFinite(g.added.atk) && Number.isFinite(g.added.def) && Number.isFinite(g.added.hp) },
    });
  }
}

// ------------------------------------------------------------------ repeat schedule estimates
const repeatNodeSchedule = repeatNodes.map((n) => {
  const cycle = n.durationSec + n.cooldownSec;
  return {
    nodeId: n.nodeId, displayIndex: n.displayIndex, points: n.repeatReward.attrPoints,
    durationSec: n.durationSec, cooldownSec: n.cooldownSec, cycleSec: cycle,
    theoreticalPerHour: Number(((n.repeatReward.attrPoints / cycle) * 3600).toFixed(2)),
  };
});
const repeatLoopPoints = repeatNodeSchedule.reduce((a, x) => a + x.points, 0);
const repeatLoopSec = repeatNodeSchedule.reduce((a, x) => a + x.cycleSec, 0);
const repeatLoopRate = Number(((repeatLoopPoints / repeatLoopSec) * 3600).toFixed(2));
const mobRate = Number(((ONCE.mobRepeat / 25) * 3600).toFixed(2));
const protectorRate = Number(((ONCE.protectorRepeat / 3600) * 3600).toFixed(2));
const ancestorRoundPoints = Object.values(ONCE.ancestorRepeat).reduce((a, x) => a + x, 0);
const ancestorTheoryRate = Number(((ancestorRoundPoints / 5400) * 3600).toFixed(2));
// single-slot 5400s schedule (pre-ending): ancestors (action 816s from class-B formula estimates + 10*2s switching) + 1 protector + exploration filler
const ANCESTOR_ACTION_SEC = 816;
const schedule = {};
{
  const horizon = 5400;
  const ancestorPts = ancestorRoundPoints;
  const remain1 = horizon - ANCESTOR_ACTION_SEC;
  const protectorAction = 30; // one re-challenge incl. switching (ESTIMATE)
  const protectorPts = ONCE.protectorRepeat; // one kill per 3600s
  const remain2 = remain1 - protectorAction;
  const fillerPts = (remain2 / 3600) * repeatLoopRate;
  const total = ancestorPts + protectorPts + fillerPts;
  schedule.preEndingOptimal = {
    horizonSec: horizon, ancestorActionSec: ANCESTOR_ACTION_SEC, ancestorPoints: ancestorPts,
    protectorActionSec: protectorAction, protectorPoints: protectorPts, explorationFillerSec: Number(remain2.toFixed(0)),
    explorationFillerPoints: Number(fillerPts.toFixed(2)), totalPoints: Number(total.toFixed(2)),
    ratePerHour: Number(((total / horizon) * 3600).toFixed(2)),
    assumptions: ['十祖按 Class B 估算 TTK 合计 795.8s + 10×2s 切换 = 816s（CANDIDATE_FORMULA_ESTIMATE）', '护法每 3600s 可再战 1 次，动作 30s', '剩余时间以单槽最优填充：8 节点重复探索循环（78点/2625s）', '忽略死亡重试、补药、跨图移动额外耗时与人工操作延迟 → 属理论上限调度，不是实测时薪'],
  };
  const postTotal = protectorPts + ((horizon - protectorAction) / 3600) * repeatLoopRate;
  schedule.postEndingExistingOptimal = {
    horizonSec: horizon, protectorPoints: protectorPts, explorationFillerSec: horizon - protectorAction,
    explorationFillerPoints: Number((((horizon - protectorAction) / 3600) * repeatLoopRate).toFixed(2)),
    totalPoints: Number(postTotal.toFixed(2)), ratePerHour: Number(((postTotal / horizon) * 3600).toFixed(2)),
    ancestorBlocked: true, note: '仅计入真结局后已确认可用的既有渠道（护法 + 重复探索 + 狂信诡帝（低于探索，取探索））',
  };
  schedule.gapRatio = Number((schedule.preEndingOptimal.ratePerHour / schedule.postEndingExistingOptimal.ratePerHour).toFixed(2));
}
// ------------------------------------------------------------------ boss config
const bossList = bossCand.bosses.map((b) => ({
  productionId: b.id,
  name: b.name,
  group: b.group,
  mapId: b.mapId,
  level: b.level,
  requiredAuthority: b.authority,
  preFreezeStats: { hp: b.oldHp, atk: b.oldAtk, def: b.oldDef },
  frozenStats: {
    hp: b.hp, atk: b.atk, def: b.def, attackSpeed: b.attackSpeed, hitRate: b.hitRate, dodgeRate: b.dodgeRate,
    critRate: b.critRate, critDmg: b.critDmg, critDmgReduction: b.critDmgReduction,
    ignoreDefRate: b.ignoreDefRate, ignoreDodgeRate: b.ignoreDodgeRate,
    ...(b.hardMaxHitPct !== undefined ? { hardMaxHitPct: b.hardMaxHitPct, hardMaxHitPctScope: '夔荒专属，禁止扩散' } : {}),
    ...(b.onlineOnly ? { onlineOnly: true } : {}),
  },
  respawnSec: b.respawnSec, effectiveRespawnSec: b.effectiveRespawnSec,
  phaseThresholds: b.phaseThresholds, phaseInvulnSec: b.phaseInvulnSec, phaseShieldRatio: b.phaseShieldRatio, phaseHealRatio: b.phaseHealRatio,
  maxHealBudgetRatio: b.maxHealBudgetRatio, maxShieldBudgetRatio: b.maxShieldBudgetRatio,
  targetOrder: b.id === 'v12_boss_plateau_consciousness' ? 11 : b.id === 'v12_boss_anlan_altar_protector' ? 8 : 10,
  mechanicsRef: b.id === 'v12_boss_plateau_consciousness' ? 'plateau-consciousness-config.json' : b.id === 'v12_boss_anlan_altar_protector' ? 'altar-protector-mechanics-config.json' : 'ancestor-mechanics-config.json',
  dropsKept: b.dropsKept ?? [],
  legacyCopperRange: b.legacyCopper ?? null,
  copperReplacedByAttr: true,
  c05FirstAttrPoints: b.id === 'v12_boss_plateau_consciousness' ? ONCE.plateauFirst : b.id === 'v12_boss_anlan_altar_protector' ? ONCE.protectorFirst : ONCE.ancestorFirst,
  c05RepeatAttrPoints: b.id === 'v12_boss_plateau_consciousness' ? 0 : b.id === 'v12_boss_anlan_altar_protector' ? ONCE.protectorRepeat : ONCE.ancestorRepeat[b.id],
  candidateCalibrationStatus: 'CANDIDATE_FORMATS_ESTIMATE_CALIBRATED_ON_CANDIDATE_PANELS; not runtime-verified (production mechanics for 12 bosses unimplemented)',
}));
const zealot = {
  productionId: 'v12_mob_altar_zealot_emperor', name: '祭坛狂信诡帝', mapId: MAPS.m22, level: 345, requiredAuthority: 'P7',
  preFreezeStats: { hp: 2.5e27, atk: 2e26, def: 1.2e26, attackSpeed: 1.35, hitRate: 0.99, dodgeRate: 0.28 },
  frozenStats: { hp: 2.5e27, atk: 2e26, def: 1.2e26, attackSpeed: 1.35, hitRate: 0.99, dodgeRate: 0.28 },
  respawnSec: null, respawnNote: '生产定义未设置 respawnSec（普通怪，按生产默认处理；审计记为 undefined）',
  dropsKept: [{ itemId: 'mat_v12_primordial_l2_sample', chance: 0.4, minQty: 1, maxQty: 1 }],
  legacyCopperRange: [50000000, 80000000], copperReplacedByAttr: true,
  c05RepeatAttrPoints: ONCE.mobRepeat, c05AttrUnitsPerKill: 6,
  calibrationStatus: 'BASELINE_KEPT',
};

// ------------------------------------------------------------------ dependency graph
const depNodes = [
  { id: 'MAP_M22', type: 'MAP' }, { id: 'Q7_01', type: 'MAIN_QUEST' }, { id: 'BOSS_PROTECTOR', type: 'BOSS' },
  ...nodes.filter((n) => n.mapKey === 'm22').map((n) => ({ id: n.nodeId, type: n.nodeType === 'main' ? 'MAIN_NODE' : n.nodeType === 'side' ? 'SIDE_NODE' : n.nodeType === 'hidden' ? 'HIDDEN_NODE' : 'REPEAT_NODE' })),
  { id: 'MAP_M23', type: 'MAP' }, { id: 'Q7_02', type: 'MAIN_QUEST' },
  ...nodes.filter((n) => n.mapKey === 'm23').map((n) => ({ id: n.nodeId, type: n.nodeType === 'main' ? 'MAIN_NODE' : n.nodeType === 'side' ? 'SIDE_NODE' : n.nodeType === 'hidden' ? 'HIDDEN_NODE' : 'REPEAT_NODE' })),
  { id: 'MAP_M24', type: 'MAP' }, { id: 'Q7_03', type: 'MAIN_QUEST' },
  ...nodes.filter((n) => n.mapKey === 'm24').map((n) => ({ id: n.nodeId, type: n.nodeType === 'main' ? 'MAIN_NODE' : n.nodeType === 'side' ? 'SIDE_NODE' : n.nodeType === 'hidden' ? 'HIDDEN_NODE' : 'REPEAT_NODE' })),
  ...puzzles.map((p) => ({ id: p.puzzleId, type: 'PUZZLE' })), ...sideQuests.map((q) => ({ id: q.questId, type: 'SIDE_QUEST' })), ...relics.map((r) => ({ id: r.relicId, type: 'RELIC' })),
  { id: 'ALTAR_0', type: 'ALTAR_NODE' }, { id: 'ALTAR_1', type: 'ALTAR_NODE' }, { id: 'ALTAR_2', type: 'ALTAR_NODE' }, { id: 'ALTAR_3', type: 'ALTAR_NODE' },
  { id: 'BOSS_PLATEAU', type: 'BOSS' }, { id: 'ENDING_SHATTER', type: 'ENDING' }, { id: 'ENDING_SEAL', type: 'ENDING' },
  { id: 'P7', type: 'AUTHORITY' }, { id: 'P8', type: 'AUTHORITY' }, { id: 'P9', type: 'AUTHORITY' }, { id: 'P10', type: 'AUTHORITY' },
  { id: 'TEN_ANCESTORS', type: 'BOSS_GROUP' }, { id: 'SAGE6', type: 'EVIDENCE' },
];
const depEdges = [];
const hard = (from, to) => depEdges.push({ from, to, type: 'HARD_REQUIREMENT' });
const opt = (from, to, note = '') => depEdges.push({ from, to, type: 'OPTIONAL_PREPARATION', note });
hard('P7', 'MAP_M22'); hard('MAP_M22', 'Q7_01');
for (const n of mainNodesByMap.m22) hard('MAP_M22', n.nodeId);
hard('P7', 'BOSS_PROTECTOR'); hard('Q7_01', 'BOSS_PROTECTOR');
hard('Q7_01', 'MAP_M23'); hard('MAP_M23', 'Q7_02');
for (const n of mainNodesByMap.m23) hard('MAP_M23', n.nodeId);
hard('MAP_M23', 'TEN_ANCESTORS'); hard('TEN_ANCESTORS', 'Q7_02');
hard('Q7_02', 'MAP_M24'); hard('P9', 'MAP_M24'); hard('MAP_M24', 'Q7_03');
for (const n of mainNodesByMap.m24) hard('MAP_M24', n.nodeId);
hard('P10', 'ALTAR_0'); hard('P10', 'ALTAR_1'); hard('P10', 'ALTAR_2'); hard('P10', 'ALTAR_3');
for (let i = 0; i < 4; i += 1) { hard(`ALTAR_${i}`, 'BOSS_PLATEAU'); }
hard('BOSS_PLATEAU', 'Q7_03');
hard('Q7_03', 'ENDING_SHATTER'); hard('P10', 'ENDING_SHATTER');
// seal_darkness NEW rule (per GPT G01)
hard('P9', 'ENDING_SEAL'); hard('BOSS_PROTECTOR', 'ENDING_SEAL'); hard('TEN_ANCESTORS', 'ENDING_SEAL'); hard('SAGE6', 'ENDING_SEAL');
hard('MAP_M24', 'ENDING_SEAL');
// optional collections (not required by any ending)
for (const n of nodes.filter((x) => x.nodeType === 'side' || x.nodeType === 'hidden')) opt('MAP_' + (n.mapKey === 'm22' ? 'M22' : n.mapKey === 'm23' ? 'M23' : 'M24'), n.nodeId, '可选内容（支线/隐藏），不阻塞主线与结局');
for (const p of puzzles) opt('MAP_' + (p.mapKey === 'm22' ? 'M22' : p.mapKey === 'm23' ? 'M23' : 'M24'), p.puzzleId, '可选机关，不阻塞主线与结局');
for (const q of sideQuests) { opt(q.objectives[0].targetId, q.questId, '可选支线'); opt(q.questId, q.linkedRelicId, '收藏遗物'); }
function kahn(nodesArr, edges) {
  const ids = new Set(nodesArr.map((n) => n.id));
  const indeg = Object.fromEntries(nodesArr.map((n) => [n.id, 0]));
  const adj = Object.fromEntries(nodesArr.map((n) => [n.id, []]));
  for (const e of edges) {
    if (!ids.has(e.from) || !ids.has(e.to)) throw new Error(`edge endpoint missing: ${e.from}->${e.to}`);
    adj[e.from].push(e.to); indeg[e.to] += 1;
  }
  const q = Object.keys(indeg).filter((k) => indeg[k] === 0);
  let seen = 0;
  while (q.length) { const u = q.shift(); seen += 1; for (const v of adj[u]) { indeg[v] -= 1; if (indeg[v] === 0) q.push(v); } }
  return { acyclic: seen === nodesArr.length, visited: seen, total: nodesArr.length };
}
const hardEdges = depEdges.filter((e) => e.type === 'HARD_REQUIREMENT');
const depCheckHard = kahn(depNodes, hardEdges);
const depCheckAll = kahn(depNodes, depEdges);
if (!depCheckHard.acyclic || !depCheckAll.acyclic) throw new Error('dependency cycle detected');

// ------------------------------------------------------------------ write configs
write('chapter-config.json', env({ chapters: Object.values(mapMeta).map((c, i) => {
  const mk2 = ['m22', 'm23', 'm24'][i];
  return { chapterId: c.code, mapId: MAPS[mk2], mapKey: mk2, title: mapMeta[mk2].title, subtitle: mapMeta[mk2].subtitle, mapName: mapTitle[mk2], nodeCounts: {
    total: nodes.filter((n) => n.mapKey === mk2).length,
    main: nodes.filter((n) => n.mapKey === mk2 && n.nodeType === 'main').length,
    side: nodes.filter((n) => n.mapKey === mk2 && n.nodeType === 'side').length,
    hidden: nodes.filter((n) => n.mapKey === mk2 && n.nodeType === 'hidden').length,
    repeat: nodes.filter((n) => n.mapKey === mk2 && n.nodeType === 'repeat').length,
  }, mainQuestId: mainQuests[i].questId, frozen: true, optionalCollectionDoesNotLockEnding: true };
}) }, { totals: { nodes: 66, main: 30, side: 16, hidden: 12, repeat: 8, mainQuests: 3, sideQuests: 10, puzzles: 10, puzzleStages: 41 } }));

write('exploration-node-config.json', env({ nodes, totals: { total: nodes.length, legacy: 3, new: 63, byMap: { m22: nodes.filter((n) => n.mapKey === 'm22').length, m23: nodes.filter((n) => n.mapKey === 'm23').length, m24: nodes.filter((n) => n.mapKey === 'm24').length } } }, { notes: ['节点与候选ID逐一对应；3个既有生产ID保持不变；描述/名称/完成条件已补齐为正式文本。'] }));

write('main-quest-config.json', env({ quests: mainQuests, totals: { quests: 3, objectives: mainQuests.reduce((a, q) => a + q.objectives.length, 0), attrPoints: mainQuests.reduce((a, q) => a + q.rewards.attrPoints, 0), daoTrace: mainQuests.reduce((a, q) => a + q.rewards.daoTrace, 0) } }));

write('side-quest-config.json', env({ quests: sideQuests, relics, totals: { sideQuests: 10, relics: 10, attrPoints: sideQuests.reduce((a, q) => a + q.rewards.attrPoints, 0), newTitles: 0, newAchievements: 0 } }, { notes: ['10 条支线均为可选；10 件遗物仅收藏，零属性，不新增称号与成就。'] }));

write('puzzle-question-bank.json', env({ puzzles, totals: { puzzles: 10, stages: 41, rewardAttrPoints: puzzles.reduce((a, p) => a + p.totalRewardAttrPoints, 0), daoTrace: 0 } }, { notes: ['41 阶段全部为正式题干/选项/答案/线索/反馈；正确选项分布 A/B/C/D 混合；全部可选，不阻塞主线与真结局。', '机关奖励以 attribute-reward-ledger.json 的 puzzle_stage 41 行为唯一权威（合计 486 点）。'] }));

write('hidden-event-config.json', env({ events: hiddenEvents, totals: { events: 12, attrPoints: hiddenEvents.reduce((a, e) => a + e.rewardAttrPoints, 0), l2: hiddenEvents.reduce((a, e) => a + e.rewardL2, 0) } }, { notes: ['12 个隐藏事件对应 12 个 hidden 节点；其中 3 个各含 1 份一次性 L2（22-13/23-21/24-15），为 CONTENT-05 新增一次性 L2=3。'] }));

write('repeatable-node-config.json', env({ nodes: repeatNodes, totals: { nodes: 8, firstAttrPoints: repeatNodes.reduce((a, n) => a + n.firstReward.attrPoints, 0), repeatAttrPointsPerCycle: repeatLoopPoints, daoTrace: 0, l2: 0 } }, { notes: ['8 处重复节点不产道痕与 L2；单槽互斥；冷却 completedAt + cooldownSec*1000。'] }));

write('monster-config.json', env({ bosses: bossList, normalMonsters: [zealot], totals: { bosses: 12, normalMonsters: 1, productionIdsKept: 13 }, calibrationNote: '12 位 Boss 最终数值采用 GPT 批准候选（D01）；由于 12 套专属机制与装备强化入口在生产尚未实现，BOSS 战斗校准状态为 CANDIDATE_FORMULA_ESTIMATE，实际合法性/可完成性交 IMPL-B/D 验证。' }, { bossCalibrationFlags: { numericScaleFrozen: true, twelveMechanicsImplementedInProduction: false, equipmentEnhancementUpgradeEntryInProduction: false, downgradeNote: '强化等级读取存在（statsSystem.ts:474, v12ScalingMath.ts:251），但生产无任何提升 enhanceLevel 的行动/成本入口；A/B/C 候选面板所用 +10~+20 强化为配置文件假设，DEFERRED_TO_IMPL。' } }));

write('ancestor-mechanics-config.json', env({ mechanics: ancMechCand.mechanics, status: 'PLANNED_FOR_IMPL_B_NOT_RUNTIME_IMPLEMENTED' }, { notes: ['10 套机制字段来自候选并按 GPT 裁决冻结；不与 C03/C04 机制集混用；不修改 bossPhaseEngine 通用语义。'] }));

write('altar-protector-mechanics-config.json', env({ mechanics: apMechCand, status: 'PLANNED_FOR_IMPL_B_NOT_RUNTIME_IMPLEMENTED' }));

write('ancestor-revival-config.json', env({
  states5: ['存世', '已压制', '复生中', '已重聚', '永久寂灭'],
  stateFieldMapping: {
    '存世': 'ancestorsTracker[id] 无记录或 suppressedCount===0 且 permanentlyTerminated===false',
    '已压制': 'suppressedCount>=1 && permanentlyTerminated===false',
    '复生中': '被压制后处于 5400s 通用刷新冷却中（bossRespawns[id] 未到期）',
    '已重聚': 'bossRespawns 到期、可再次挑战（无独立第二计时器）',
    '永久寂灭': 'permanentlyTerminated===true（与 shatter_origin 事务绑定，不可逆）',
  },
  effectiveRespawnSec: 5400, singleTimerRule: '仅沿用 bossRespawns[id] = now + 5400*1000；不新增第二套复生计时器',
  noWaitingForMainline: true, firstSuppressKeepsDaoTrace: true, firstSuppressAttrPointsEach: ONCE.ancestorFirst,
  firstSuppressTotalAttrPoints: ONCE.ancestorFirst * 10, repeatAttrPointsEach: ONCE.ancestorRepeat,
  repeatAttrPointsPerRound: ancestorRoundPoints,
  repeatTheoreticalMaxPerHour: ancestorTheoryRate,
  candidateReportDiscrepancy: { report: { perRound: 336, perHour: 224 }, candidateJson: { perRound: ancestorRoundPoints, perHour: ancestorTheoryRate }, formalAdopted: { perRound: ancestorRoundPoints, perHour: ancestorTheoryRate } },
  perAncestor: revCand.ancestors.map((a) => ({ bossId: a.bossId, name: a.name, effectiveRespawnSec: a.effectiveRespawnSec, firstSuppressDaoTrace: 1, firstSuppressAttrPoints: ONCE.ancestorFirst, repeatSuppressAttrPoints: ONCE.ancestorRepeat[a.bossId], combatInnerReverseIsolation: '逆命回溯仅为战斗内机制，不写 ancestorsTracker、不重置刷新、不触发世界复生' })),
  postTerminationPolicy: '真结局 shatter_origin 后 permanentlyTerminated=true：禁止再次挑战或刷取十祖本体；离线/导入/退出重开均不可恢复。',
  offlineHandling: '离线结算同样仅写首压/再次压制与刷新时间；禁止离线重置永久寂灭；建筑性复生不可由离线恢复。',
}, {}, { notes: ['五态为语义状态，不新增生产枚举/字段；实际字段映射见 stateFieldMapping。'] }));

write('altar-source-config.json', env({
  singleAuthoritativeState: 'v12.altarFinalBattle (nodesRemaining[0..3], nodeHp[0..3], nodeWindowExtended[0..3])',
  frozenWindowConstants: altarCand.frozenWindowConstants,
  freeOrderAllowed: true, destroyedNeverRevive: true,
  totalNodesHp: altarCand.nodes.reduce((a, n) => a + n.hp, 0),
  nodes: altarCand.nodes.map((n) => ({
    index: n.index, candidateId: n.candidateId, name: n.name, productionNodeId: null,
    productionNodeNote: '生产未给 4 枚祭柱分配独立 ID/名称，仅以索引 0..3 存在；candidateId 为配置层标识，IMPL-D 可将其作为展示名键，不得据此假定生产ID存在。',
    oldHp: n.oldHp, hp: n.hp, defMult: n.defMult, windowDmgMult: n.windowDmgMult, anchorDmgMult: n.anchorDmgMult, outsideWindowDmgMult: n.outsideWindowDmgMult, closeRepairRatio: n.closeRepairRatio,
    firstBreakAttrPoints: ONCE.altarNodeFirst, rewardSourceId: `c05_ledger_${n.candidateId}_first`,
    weakenEffectOnPlateau: n.weakenEffectOnPlateau,
  })),
  totals: { nodes: 4, totalNodesHp: altarCand.nodes.reduce((a, n) => a + n.hp, 0), firstBreakAttrPointsTotal: ONCE.altarNodeFirst * 4 },
  hpNote: '四柱候选 HP 合计 = 1.6e30+1.7e30+1.7e30+1.6e30 = 6.6e30；是否可被合法窗口预算击破需 IMPL-D 实测（本轮仅保留候选并记录窗口常量不变）。',
}, { windowTimelineRef: 'ending-authority-config.json + altar-source-config.json#windowTimeline' }, {}));

write('plateau-consciousness-config.json', env({
  bossId: plateauCand.bossId, name: plateauCand.name, onlineOnly: true, isolatedFromXii21Echo: true,
  frozenStats: plateauCand.stats, phases4: plateauCand.phases4, prepEffects: plateauCand.prepEffects, hardCaps: plateauCand.hardCaps,
  requiredAuthority: 'P10', legalEntry: 'XII-24 地图 + P10 + C01–C10 + 主动触发终局战 + 4 祭柱全毁（readyForFinalBoss）',
  firstKillAttrPoints: ONCE.plateauFirst, rewardSourceId: 'c05_ledger_plateau_consciousness_first',
  dropsKept: [{ itemId: 'mat_v12_primordial_l2_sample', chance: 1, minQty: 5, maxQty: 8, note: '仅终局态，不计入首次挑战前L2供给' }],
  defeatByNormalCombat: false,
}, { verificationStatus: 'CANDIDATE_FORMULA_ESTIMATE_NOT_RUNTIME_VERIFIED' }));

write('combat-preparation-config.json', env({
  snapshotRule: '开战时刻锁定准备状态快照；战斗中不得动态重算；准备只影响机制/护盾/回血/侵蚀等上限，不改变 Boss 三围与窗口常量',
  optionalOnly: true, blocksMainline: false, blocksTrueEnding: false,
  entries: puzzles.map((p) => ({ puzzleId: p.puzzleId, code: p.code, name: p.name, mapId: p.mapId, prepEffect: p.prepEffect, appliesToBossIds: p.code === 'K01' || p.code === 'K02' ? ['v12_boss_anlan_altar_protector'] : p.code === 'K03' ? [] : p.code === 'K04' ? ['v12_boss_ancestor_01_gaoyang', 'v12_boss_ancestor_02_cangyuan', 'v12_boss_ancestor_03_moshu'] : p.code === 'K05' ? ['v12_boss_ancestor_04_qijin', 'v12_boss_ancestor_05_huanyou', 'v12_boss_ancestor_06_loushang'] : p.code === 'K06' ? ['v12_boss_ancestor_07_mingyan', 'v12_boss_ancestor_08_xue'] : p.code === 'K07' ? ['v12_boss_ancestor_09_chaoji', 'v12_boss_ancestor_10_kuihuang'] : ['v12_boss_plateau_consciousness'], optional: true })),
  totals: { puzzles: 10, stages: 41, rewardAttrPoints: puzzles.reduce((a, p) => a + p.totalRewardAttrPoints, 0) },
}, {}, { notes: ['候选 combat-preparation-candidate.json 汇总为 246 点且与报告 258 点不一致；正式配置以统一权威账本为准：486 点（41 阶段逐阶段记账）。'] }));

write('research-evidence-config.json', env({
  newResearchPctGranted: 0,
  terminalNodes: nodes.filter((n) => n.mapKey === 'm24' && n.nodeType === 'main').map((n) => ({ nodeId: n.nodeId, name: n.name, evidenceFlag: n.flags[0] ?? null, researchNote: '仅叙事/线索，不新增研究百分比（研究 100% 由 C03/C04 既有来源闭环）' })),
  endingConditionSources: [
    { condition: 'C05_RESEARCH_CONSCIOUSNESS_100', source: 'C04/C03 既有研究来源 + flag_v12_plateau_consciousness_studied + flag_v12_consciousness_interference_blocked' },
    { condition: 'C06_RESEARCH_PRIMORDIAL_100', source: '既有自然/主动研究来源合计 100%' },
    { condition: 'C07_RESEARCH_REVIVAL_100', source: '既有来源 + flag_v12_revival_mechanism_cracked / flag_v12_revival_research_done' },
    { condition: 'C10_SAGE_MARKS_AND_ROUTE', source: '六先贤印记（既有）' },
  ],
  noNewHardLock: true,
}, {}, { notes: ['CONTENT-05 不新增研究百分比来源；可选节点/机关不替代研究条件。'] }));

write('ending-authority-config.json', env({
  seal_darkness: {
    endingId: 'seal_darkness', label: '暂封黑暗', irreversible: false,
    legacyDefect: 'GAP-P0-01：生产 resolveVolume12Ending(seal_darkness) 当前无任何前置且 UI 可直接点击（OPEN）',
    newLegalOperation: { operationId: 'op_v12_c05_world_seal', name: '六先贤·诸世镇封', description: '于 XII-24 原初终极祭坛由六位先贤残意合鸣、以六先贤印记与十祖压制实证为凭，发动诸世镇封，暂时镇住黑暗祭坛循环。' },
    frozenRequirements: [
      { id: 'SEAL_R1', requirement: 'authorityLevel >= P9（实证）' },
      { id: 'SEAL_R2', requirement: '合法进入 XII-24 地图（unlockedMaps 含 M24 且 currentMapId===M24）' },
      { id: 'SEAL_R3', requirement: '祭坛护法安澜合法击败（anlanState.altarProtectorCleared && flag_v12_altar_anlan_cleared）' },
      { id: 'SEAL_R4', requirement: '十祖全部合法压制（verifiedSuppressedAncestors.length>=10）' },
      { id: 'SEAL_R5', requirement: '实证集齐 6 枚先贤印记（verifiedSageMarks.length>=6）' },
      { id: 'SEAL_R6', requirement: '合法完成封印操作 op_v12_c05_world_seal（后端原子事务，写入 endingReached=seal_darkness + flag_v12_ending_seal_darkness）' },
    ],
    expresslyNotRequired: ['P10', 'r29_jidao_deep（祭道深耕）', '三研究 100%', '四柱全毁', '击败高原意识'],
    forbiddenBypassPaths: ['resolveVolume12Ending(seal_darkness) 直接调用', '未满足 SEAL_R1–R6 的任意真值注入', '仅隐藏 UI 按钮'],
    effects: { endingReached: 'seal_darkness', endingHistory: ['seal_darkness'], endingLocked: false, altarFinalBattleActive: false, copperCoffinLordPrereqUnlocked: false, permanentTermination: false },
    rewards: { attrPoints: 0, copper: 0, achievement: null, title: null, note: '不得发放永久寂灭奖励；不得解锁铜棺之主；允许后续单向升级为 shatter_origin' },
    implementationStage: 'IMPL-A（首个安全工作包：Fail-Closed 修复）',
    activationPolicy: '结算完成前不得启用 CONTENT-05 新增属性奖励；IMPL-A 必须把旧 seal 路径关闭（后端强制校验 SEAL_R1–R6 且新增 op_v12_c05_world_seal 入口）。',
  },
  shatter_origin: {
    endingId: 'shatter_origin', label: '重创本源（真结局）', irreversible: true,
    conditions: ['C01_V12_AND_R29', 'C02_R29_JIDAO_DEEP', 'C03_AUTHORITY_P10', 'C04_DAO_TRACE_150', 'C05_RESEARCH_CONSCIOUSNESS_100', 'C06_RESEARCH_PRIMORDIAL_100', 'C07_RESEARCH_REVIVAL_100', 'C08_TEN_FIENDS_10', 'C09_ANLAN_ALL_CLEARED', 'C10_SAGE_MARKS_AND_ROUTE', 'C11_ALTAR_NODES_AND_FINAL_BOSS'],
    conditionCount: 11, noNewTwelfthCondition: true,
    atomicTransaction: { id: 'tx_v12_c05_true_ending', steps: ['校验 C01–C11 全部满足', '校验非 irreversibly locked/corrupted', '置 endingReached=shatter_origin/endingLocked=true', '10 祖 permanentlyTerminated=true + battle.ancestorsTerminated=true', 'copperCoffinLordPrereqUnlocked=true + flags', '发放 c05_ledger_ten_ancestors_permanent_termination（13,000 点）——同事务且仅一次', '写入成就记录 ach_v12_true_ending_shatter_origin（奖励仍待 CONTENT-06）'], idempotencyKey: 'shatter_origin_once; ledger row frequency=once; 不可普通击杀提前发放', rollbackOnFailure: '任一校验/写入失败全量回滚，不置 permanentlyTerminated、不发属性点' },
    rewards: { attrPoints: ONCE.terminalTermination, copper: 0, achievementRecord: 'ach_v12_true_ending_shatter_origin（记录；200M/300 点奖励漏发仍待 CONTENT-06）', title: 'CONTENT-06', copperCoffinPrereq: true },
  },
  sharedRules: { noDoubleReward: 'seal_darkness 不发永久寂灭奖励；shatter 事务与十祖 permanentlyTerminated 同事务', legacySaveCompat: '已达成 seal 或旧 shatter 的存档不追溯补发；待 CONTENT-06 裁决', uiMustNotBeSoleGuard: true },
}, {}, { notes: ['G01 新封印条件为正式配置；IMPL-A 前生产漏洞仍在（本阶段不改源码）。'] }));

write('primordial-attribute-config.json', env({
  resource: { cn: '本源属性点', en: 'Primordial Attribute Points', internalKeyProposal: 'volume12.c05AttributeGrowth', ledgerId: 'c05_source_attr_point' },
  independence: { fromCopper: '禁止兑换', fromDaoTrace: '禁止兑换', fromBaseAttributePoints: '禁止兑换', fromExploreStatBonusesLedger: '独立权威账本，不与 v12ExploreStatBonuses 账本合并；只在面板计算时经 post-M_panel 加法通道汇总', noMutualExchange: true },
  unitValuesPerPoint: { attack: UNIT.atk, defense: UNIT.def, maxHp: UNIT.hp, note: '1 点只能选择其中一项属性；数值为加法固定值，不经 M_panel 乘区' },
  unitSemantics: '1 本源属性点 = 10 内部记账单位（整数）；属性分配仅允许消耗完整点数（10 单位）；击杀等小数收益以单位整数入账，不向上取整、不用浮点累加。',
  ledgerSchema: { fields: ['c05AttributeGrowth.totalEarnedUnits', 'c05AttributeGrowth.unallocatedUnits', 'c05AttributeGrowth.allocated.attack', 'c05AttributeGrowth.allocated.defense', 'c05AttributeGrowth.allocated.health'], invariants: ['totalEarnedUnits === unallocatedUnits + (allocated.attack+allocated.defense+allocated.health)*10', '所有字段为非负安全整数', 'totalEarnedUnits 只增不减', 'allocated.* 仅通过显式分配/授权的重置操作改变（本阶段不开放免费重置）'] },
  injection: { channel: 'post_m_panel_additive', formula: 'finalAtk = round(basePanel.atk*M_panel)+v11FixedDelta.atk+v12ExploreAtk + allocated.attack*1.6e24; finalDef = ... + allocated.defense*5.2e24; finalMaxHp = ... + allocated.health*5.2e25', reuseProductionField: 'c05 delta 可与 v12ExploreStatBonuses 在同一 post-M_panel 加法项合并注入，但账本独立、不可写回 v12ExploreStatBonuses 作为唯一真源', deterministic: '由合法分配记录确定性计算，不因反复调用 computeDerivedStats 累加；导入存档不重复注入', noGlobalFormulaChange: true, productionAnchors: ['statsSystem.ts:1156-1174 (v12ExploreStatBonuses post-M_panel additive)', 'statsSystem.ts:474 (enhanceLevel multiplier)', 'statsSystem.ts:621-624 (base attribute legacy conversion)'] },
  precision: { countersSafeInteger: true, statValuesFinite: true, note: '属性值以 1e24–1e25 单位加法注入 1e29 量级面板，远高于 float64 ULP（~1e13）', longTermMaxPointsAt365d: 657000 },
  prohibited: ['普通属性点/铜钱/道痕互换', '浮点长期累加 0.6', '每次击杀向上取整为 1 点', '将本源属性点与 v12ExploreStatBonuses 历史探索属性混为同一账本', '自动分配', '本阶段开放免费无限洗点', '通过重复调用面板计算累加属性'],
}, {}, { verificationStatus: 'CHANNEL_RUNTIME_VERIFIED_AT_PANEL_FUNCTION_LEVEL (v12ExploreStatBonuses additive channel); full ledger pending IMPL-E' }));

write('attribute-allocation-config.json', env({
  uiSpec: {
    screen: '第十二卷终局面板 · 本源属性点分配区（不修改 UI 源码，仅配置规范）',
    display: ['当前未分配点数（与单位换算）', '本源属性点累计获得', '已分配点数（攻击/防御/生命）', '实际属性增量预览', '确认分配按钮'],
    actions: ['攻击分配', '防御分配', '生命分配', '单次分配 1 点', '批量分配 10 点', '批量分配 100 点', '批量分配 1000 点', '自定义数量', '全部分配', '确认'],
    presets: [1, 10, 100, 1000], customAllowed: true, allocateAllTarget: 'unallocated 的全部完整点数（余数单位保留未分配）',
    defaultAutoAllocate: false, freeReset: false, resetNote: '是否开放后续重置功能留待独立设计；本阶段仅配置规范',
    previewFormula: 'Δatk = attackPts*1.6e24; Δdef = defensePts*5.2e24; Δhp = healthPts*5.2e25（分配前预览，不改状态）',
    inputValidation: ['数量必须为正整数', '不超过未分配完整点数 floor(unallocatedUnits/10)', '分配后 unallocatedUnits>=0', '不产生负值/NaN/Infinity'],
    accessibility: ['键盘可操作', '分配前后点数与增量均有文本反馈', '无未分配点数时按钮禁用'],
  },
  allocationRules: { spendUnit: 10, unallocatedFloorRule: 'floor(unallocatedUnits/10)', atomic: true, idempotencyKey: 'allocationId (UUID) 或 (slot, sequence)', auditLog: 'allocations[] 追加记录：{allocationId, atk, def, hp, unitsSpent, timestamp}', noFreeRespec: true },
}, {}, {}));

write('attribute-reward-ledger.json', env({
  summary: { ledgerRows: ledger.length, oneTimeRows: onceRows.length, repeatRows: repeatRows.length, totalOneTimeAttrPoints: totalOnce, totalOneTimeAttrUnits: sumUnits(onceRows), byCategory: ledgerByCat, byMapSubtotal: sub, routes: { minimum_mainline: routeMinimalMain, normal_exploration: routeNormal, full_100: routeFull } },
  newAttrType: 'c05_source_attr_point', internalUnitsPerPoint: 10,
  accountingRule: 'attrUnits = round(attrPoints * 10); 一次性与重复奖励各自独立；所有一次性来源进入 totalEarnedUnits 一次且仅一次',
  ledger,
  repeatRowsSummary: { rows: repeatRows, note: 'repeat 行不计入一次性预算 34,730；以 attrPoints 表示每次/每击杀收益' },
  categoryPolicy: {
    oneTimeCategorySet: ['main_quest', 'explore_main', 'explore_side', 'explore_hidden', 'explore_repeat', 'puzzle_stage', 'side_quest', 'boss_first', 'ancestor_first', 'altar_node_first', 'boss_terminal_once', 'terminal_true_ending_tx'],
    repeatCategorySet: ['explore_repeat_cycle', 'mob_repeat', 'boss_repeat', 'ancestor_repeat'],
    settlementRules: ['一次性来源必须 anchor 到明确 trigger 条件，完成/领取幂等', 'repeat 来源按次/击杀/冷却结算', '终局 shatter 事务行与永久寂灭同事务且 once', 'seal_darkness 不发放任何上述行'],
  },
  candidateDiff: {
    candidateTotalRows: 126, candidateOneTimeRows: 106, candidateRepeatRows: 20, candidateOneTimePoints: 2585,
    formalTotalRows: ledger.length, formalOneTimeRows: onceRows.length, formalRepeatRows: repeatRows.length, formalOneTimePoints: totalOnce,
    reasons: ['GPT 裁决：2585 点偏低（G6 均衡仅 +1.55%），正式重校准为 34,730 点（G6 均衡 +20.8%）', '候选 10 个 puzzle 汇总行拆分为 41 个 puzzle_stage 阶段行（+31 行），奖励总额按新预算 486 点（候选 246/258 冲突）', '候选 20 个 repeat 行保留（含十祖 345 点/轮，修正报告 336/224 的文本不一致）', '终局永久寂灭 180 → 13,000 点（绑定 shatter 事务）；十祖首压 690 → 7,000 点；祭柱 140 → 6,400 点；高原意识 120 → 6,500 点'],
  },
  legacySaveCompatibilityPolicy: {
    states: ['not_claimed', 'claimed_legacy_copper', 'claimed_new_attr', 'legal_repeat'],
    rules: ['不清除历史铜钱、不兑换历史铜钱、不追溯扣除历史已发奖励', '旧版已结算的一次性铜钱来源不自动补发新版属性首赏', '尚未领取的合法奖励按新版属性配置结算', '重复活动自新版生效后按新规则发放', '禁止铜钱与属性双重发放', '禁止因属性奖励未分配而重新发放'], legacyNodeRule: '3 个既有生产节点与 3 条既有主线：旧档已结算旧奖励者视为 legacy 已结算，不补发属性；未领取者按新配置。',
  },
}, {}, {}));

write('collection-config.json', env({ relics, newTitles: [], newAchievements: [], totals: { relics: 10, titles: 0, achievements: 0 } }, { notes: ['候选 side-quest 报告声明 newTitles 0/newAchievements 0；终局纪念成就留 CONTENT-06。'] }));

// ---------------------------------------------------------------- resource economy
write('resource-economy-config.json', env({
  daoTrace: { totalCap: 150, c01c04Total: 116, c05Total: 34, breakdown: { legacyNodes: 11, mainQuests: 7, protectorFirst: 6, ancestorsFirst: 10, newNodes: 0, puzzles: 0, sideQuests: 0, hiddenEvents: 0, altarNodes: 0, plateau: 0, repeatSources: 0 }, c05NodeLegacy: { 'node_v12_m22_sage_assembly_altar': 4, 'node_v12_m23_revival_trace_verify': 5, 'node_v12_m24_coffin_ash_probe': 2 }, newNodesZero: 63, newPuzzleZero: true, newSideZero: true, newHiddenZero: true, candidateKept: 34 },
  l2: { totalDemand: 199, breakthrough: 177, activeResearch: 22, oneTimeExisting: { c03: 16, c04: 12, subtotal: 28 }, oneTimeNewC05: 3, oneTimeNewSources: [{ nodeId: 'node_v12_c05_m22_13', displayIndex: '22-13', mapId: MAPS.m22, l2: 1 }, { nodeId: 'node_v12_c05_m23_21', displayIndex: '23-21', mapId: MAPS.m23, l2: 1 }, { nodeId: 'node_v12_c05_m24_15', displayIndex: '24-15', mapId: MAPS.m24, l2: 1 }], oneTimeTotal: 31, staticRemainingGap: 168, continuousStationsKept: 3, newHighEfficiencyStationAdded: false, legalBeforePlateau: '不得将高原意识掉落（5–8）计入首次挑战高原意识前供给；护法 3–5/3600s（P7+）与狂信诡帝 0.4/击杀（期望）为合法可重复来源', routes: ['minimum_mainline', 'normal_exploration', 'idle_growth', 'high_growth', 'pre_plateau_all_closed'] },
  copperPolicy: { c05CopperReplacedByAttr: true, legacyCopperKept: true, noConversion: true },
  repeatYield: { mob: { perKill: ONCE.mobRepeat, units: 6, assumedKillSec: 25, perHour: mobRate, l2PerKill: 0.4, l2PerHourAt25s: 57.6 }, protector: { perKill: ONCE.protectorRepeat, effectiveRespawnSec: 3600, perHour: protectorRate, l2PerKill: '3-5' }, ancestorRound: { points: ancestorRoundPoints, effectiveRespawnSec: 5400, theoreticalPerHour: ancestorTheoryRate }, repeatNodes: repeatNodeSchedule, repeatLoop: { points: repeatLoopPoints, cycleSec: repeatLoopSec, perHour: repeatLoopRate }, schedule },
  l2Note: 'L2 199 需求守恒；新增一次性 3 来自隐藏节点（合法无循环）；静态缺口 168 由 C03 三站 + 护法 + 狂信诡帝承接；高原意识掉落不计入首战前。',
}, {}, { verificationMethod: 'CONFIG_FROZEN; yield rates are FORMULA_ESTIMATE (no runtime idle benchmark in this stage)' }));

write('long-term-growth-config.json', env({
  baseline: { tier: 'G6', stats: panelByTier.G6.stats, note: '长期挂机新增点数对比 G6（不含 34,730 一次性点数）' },
  hourlyRate: POST_RATE_BASE, hourlyRateLabel: '真结局后保守稳态基准 75 点/h（Gemini 候选基线；单槽调度上限见 balance-estimation-report）',
  timeWindowsHours: LONG_WINDOWS, allocationSchemes: ['balanced_40_30_30', 'all_atk', 'all_def', 'all_hp'],
  rows: longRows,
  safety: { max365dPoints: POST_RATE_BASE * 8760, max365dUnits: POST_RATE_BASE * 8760 * 10, safeInteger: Number.isSafeInteger(POST_RATE_BASE * 8760 * 10), noDynamicBossScaling: true, noPermanentAttrCap: true, allFinite: longRows.every((r) => r.safeIntegerCheck.allFinite) },
}, {}, {}));

write('post-ending-growth-handoff.json', env({
  principle: '真结局不得成为长期成长经济惩罚；永久寂灭后严禁重开十祖本体；真结局后最优成长效率原则上不低于真结局前合理混合收益；具体新增终局后玩法由 CONTENT-06 负责（本阶段不新增地图/怪物）。',
  existingPostEndingChannels: [
    { channel: 'XII-22 祭坛狂信诡帝重复战斗', ratePerHour: mobRate, verifiedInProduction: 'CHANNEL_EXISTS; points ledger pending IMPL-E', needsContent06: false },
    { channel: '8 处重复探索节点单槽轮换', ratePerHour: repeatLoopRate, verifiedInProduction: 'NODES_PLANNED_IMPL_A; repeat settlement pending IMPL-E', needsContent06: false },
    { channel: '护法安澜周期再战（3600s）', ratePerHour: protectorRate, verifiedInProduction: 'BOSS_EXISTS; 真结局后是否可继续挑战需 CONTENT-06 核验只读锁定范围', needsContent06: 'verify' },
    { channel: '十祖本体再战', ratePerHour: 0, verifiedInProduction: 'PROHIBITED_AFTER_TERMINATION', needsContent06: false },
  ],
  schedule: schedule,
  gap: { preEndingOptimalRate: schedule.preEndingOptimal.ratePerHour, postEndingExistingOptimalRate: schedule.postEndingExistingOptimal.ratePerHour, ratio: schedule.gapRatio, text: '按单槽调度模型，真结局前最优混合约 ' + schedule.preEndingOptimal.ratePerHour + ' 点/h，现有真结局后渠道上限约 ' + schedule.postEndingExistingOptimal.ratePerHour + ' 点/h（缺口约 ' + schedule.gapRatio + '×）；CONTENT-06 需补齐高阶持续渠道。' },
  content06Handoff: { placeholderName: '诸世净化·黑暗本源残余', status: 'PLACEHOLDER_ONLY_NOT_IMPLEMENTED_IN_C05', targetOptimalRatePerHour: '>= ' + Math.max(230, Math.ceil(schedule.preEndingOptimal.ratePerHour)), minimumFloorPerHour: 230, mustNotBeAncestorRevival: true, mustNotBreakTrueEnding: true, mustNotAddMapOrMonsterInC05: true, notes: ['目标下限 230 为十祖理论单轮基准；建议达到 332 以消除最优玩家惩罚', '是否将护法/探索/净化通道设为互斥或并行由 CONTENT-06 裁决'] },
  legacyAchievementGap: 'ach_v12_true_ending_shatter_origin 200M/300 属性点漏发属 CONTENT-06',
}, {}, {}));

// ---------------------------------------------------------------- dependency & meta configs
write('progression-dependency-graph.json', env({
  dependencyTypes: ['HARD_REQUIREMENT', 'OPTIONAL_PREPARATION', 'HISTORICAL_COMPLETION', 'RESOURCE_REQUIREMENT', 'EVIDENCE_REQUIREMENT', 'REWARD_SETTLEMENT'],
  nodes: depNodes, edges: depEdges,
  hardSubgraphCheck: depCheckHard, fullGraphCheck: depCheckAll,
  optionalIsolation: { allOptionalNodes: nodes.filter((n) => n.nodeType !== 'main').length, optionalPuzzles: puzzles.length, sideQuests: sideQuests.length, requiredByHardEnding: 0, note: '所有支线/隐藏/重复/机关/遗物仅 OPTIONAL_PREPARATION，不进入 shatter/seal 硬门槛' },
  netherworld: { independent: true, note: '古地府 H01–H04 无任何硬边指向或来自本图；不阻塞主线与双结局' },
}, {}, {}));

const reconRows = [
  { kind: 'map', productionId: MAPS.m22, confirmed: true, note: 'XII-22 万祖祭坛外围' },
  { kind: 'map', productionId: MAPS.m23, confirmed: true, note: 'XII-23 十祖寂灭殿' },
  { kind: 'map', productionId: MAPS.m24, confirmed: true, note: 'XII-24 原初终极祭坛' },
  { kind: 'node_legacy', productionId: 'node_v12_m22_sage_assembly_altar', confirmed: true, note: '保留 ID、道痕 4、首赏改为 4 属性点' },
  { kind: 'node_legacy', productionId: 'node_v12_m23_revival_trace_verify', confirmed: true, note: '保留 ID、道痕 5、首赏 12 属性点' },
  { kind: 'node_legacy', productionId: 'node_v12_m24_coffin_ash_probe', confirmed: true, note: '保留 ID、道痕 2、首赏 20 属性点' },
  { kind: 'quest', productionId: 'q_v12_ch7_01_altar_periphery', confirmed: true },
  { kind: 'quest', productionId: 'q_v12_ch7_02_ten_ancestors', confirmed: true },
  { kind: 'quest', productionId: 'q_v12_ch7_03_ultimate_altar_finale', confirmed: true },
  ...bossCand.bosses.map((b) => ({ kind: 'monster_boss', productionId: b.id, confirmed: true, note: b.name })),
  { kind: 'monster_normal', productionId: 'v12_mob_altar_zealot_emperor', confirmed: true },
  { kind: 'altar_index', productionId: null, confirmed: 'index_only_0_to_3', note: '生产无独立祭柱 ID；candidateId altar_source_* 为配置层别名，不得当作生产 ID' },
  { kind: 'reward_source', productionId: 'VOLUME12_DAO_TRACE_REWARD_SOURCES (22-24)', confirmed: true, note: '16 行合计 34 点，保留不变' },
  { kind: 'authority', productionId: 'P7/P8/P9/P10', confirmed: true, note: '与审计一致；C02 仍需 r29_jidao_deep' },
];
const reconIssues = [
  { id: 'ID-01', issue: '候选 altar_source_flesh/primordial/consciousness/restoration 在生产不存在独立 ID', resolution: '作为配置层 candidateId 冻结；生产索引 0..3 保持；IMPL-D 若需独立节点 ID 必须新增注册并走迁移' },
  { id: 'ID-02', issue: '候选机关奖励 report 258 vs JSON 246 vs 正式 486', resolution: '以统一权威账本 puzzle_stage 41 行 486 点为唯一来源（GPT 允许重校准预算）' },
  { id: 'ID-03', issue: '候选十祖重复 报告 336/224 vs JSON 345/230', resolution: '正式采用 JSON 数值 345/轮、230 点/h 理论上限并披露差异' },
  { id: 'ID-04', issue: '候选装备强化 +10~+20 无可达生产入口', resolution: '装备强化等级读取存在，但无升级函数/资源成本实现；标记 DEFERRED_TO_IMPL，需 IMPL-B/D 前补核或改用无强化面板重新校准 Boss' },
  { id: 'ID-05', issue: '候选成长面板使用的 9 件装备来源需核验（尤其 eq_v12_t3_ancestor_crown_armor 由 ch7_02/夔荒产出，不可用于首次挑战）', resolution: 'A 类首次挑战面板不得包含始祖冠甲（候选 A 类已剔除）；正式配置要求 IMPL 前提供合法来源证明表' },
  { id: 'ID-06', issue: '候选 summary 称 108/108 WIN 但 extreme 16 含 LOSS/TIMEOUT/BLOCKED 各 1', resolution: '正式报告如实记录 108/108 base WIN；extreme 为 WIN13/LOSS1/TIMEOUT1/BLOCKED1（保留候选原文）' },
  { id: 'ID-07', issue: '候选 34,730? n/a — 一次性预算 2585 偏低', resolution: 'GPT 裁决重校准 → 34,730 点（G6 均衡 +20.80%）' },
];
write('production-id-reconciliation.json', env({ rows: reconRows, conflicts: reconIssues, summary: { confirmedProductionIds: reconRows.filter((r) => r.confirmed === true).length, conflicts: reconIssues.length, candidateFilesArchived: 18 } }, {}, {}));

// balance estimation report (computed)
const budgetSummary = {
  totalOneTimePoints: totalOnce, totalOneTimeUnits: sumUnits(onceRows), totalOneTimeInternalUnits: sumUnits(onceRows),
  byCategory: ledgerByCat, byMap: sub,
  routes: routeBudgets,
  milestoneGrowth,
  g6BalancedAllOneTime: growth(panelByTier.G6.stats, totalOnce, 'balanced_40_30_30'),
  targetCheck: (() => { const g = growth(panelByTier.G6.stats, totalOnce, 'balanced_40_30_30'); return { targetBand: '20%–40% effective panel growth on G6', avgPct: g.avgPct, withinBand: g.avgPct >= 20 && g.avgPct <= 40 }; })(),
};
write('balance-estimation-report.json', env({
  budgetSummary,
  pointEffectMatrix: pointMatrix,
  repeatScheduling: schedule,
  repeatYields: { mob: mobRate, protector: protectorRate, ancestorRound: { points: ancestorRoundPoints, theoreticalPerHour: ancestorTheoryRate }, repeatLoop: { points: repeatLoopPoints, cycleSec: repeatLoopSec, perHour: repeatLoopRate }, repeatNodes: repeatNodeSchedule },
  longTerm: { baseRate: POST_RATE_BASE, windows: LONG_WINDOWS, rows: longRows, summaryAt90d: longRows.filter((r) => r.hours === 2160 && r.scheme === 'balanced_40_30_30')[0] },
  bossCandidateSummary: { source: 'Gemini boss-balance-candidate (GPT 批准为校准起点)', twelveBosses: bossList.length, note: '数值冻结；机制与装备强化尚未在生产实现，战斗时长/胜率为 CANDIDATE_FORMULA_ESTIMATE，待 IMPL-B/D 实测' },
  legalPanelCaveats: ['候选 A/B/C 面板的装备强化等级 +10~+20 当前无生产升级入口；正式配置标记强化可达性 DEFERRED_TO_IMPL', 'A 类使用非始祖冠甲，首次挑战不以 ch7_02/夔荒掉落为前提', '本源属性点挑战前必须来自此前合法来源；永久寂灭 13,000 点不可用于首次高原意识挑战', 'D 类长期面板使用 G6 基线 + 75 点/h 保守假设（非实测时薪）'],
}, {}, { verificationMethod: 'FORMULA_ESTIMATE + CONFIG_CONSERVATION' }));

// implementation matrix
const implStages = [
  { stage: 'IMPL-A', name: '安全修复 + 三图探索内容', items: ['seal_darkness P0 Fail-Closed 修复（SEAL_R1–R6 + op_v12_c05_world_seal）', '66 节点（含 3 既有）与 30 主线/16 支线节点', '10 支线 + 10 遗物 + 12 隐藏事件（3 处 L2）', '10 机关 41 阶段完整题库存入', '阶段激活开关（新奖励未激活前不得发放、不得丢失）'], tests: ['T-A01 seal 直触拒绝', 'T-A02 66 节点守恒', 'T-A03 41 阶段答案唯一/可解', 'T-A04 旧档节点不重发', 'T-A05 可选内容不阻塞'] },
  { stage: 'IMPL-B', name: '护法 + 十大始祖独立机制', items: ['12 位 Boss 最终数值与阶段配置', '护法三阶段机制、十祖 10 套独立机制（限 ID、不污染 bossPhaseEngine）', '准备快照折减', '装备强化入口/成本实现或重校准决定（ID-04）'], tests: ['T-B01 12 Boss 数值一致', 'T-B02 机制触发上限', 'T-B03 阶段不重置累计预算', 'T-B04 装备合法来源与强化成本', 'T-B05 战斗矩阵 108+16 实跑'] },
  { stage: 'IMPL-C', name: '十祖世界复生', items: ['五态语义落地（字段映射）', '首次压制证据/首压道痕/首压属性永久保留', '再次压制 5400s 刷新与再次奖励', '与战斗内逆命回溯隔离'], tests: ['T-C01 首压不重复', 'T-C02 复生不重发首压', 'T-C03 离线/导入不可恢复永久寂灭', 'T-C04 不等待复生可推进主线'] },
  { stage: 'IMPL-D', name: '四源祭坛 + 高原意识 + 双结局', items: ['4 祭柱 HP/效果/窗口时间线', '高原意识 4 阶段与 20 项 prep', 'C01–C11 保持', 'seal_darkness 新前置（已由 A 先行修复）', '终局事务原子化'], tests: ['T-D01 4 柱自由序', 'T-D02 已毁不复活', 'T-D03 窗口闭合反制/修复', 'T-D04 真结局事务原子幂等', 'T-D05 首次高原意识无永久寂灭奖励前置'] },
  { stage: 'IMPL-E', name: '本源属性点账本 + 分配 + 替换 + 旧档', items: ['c05AttributeGrowth 账本（单位整数）', '分配 UI/API', '铜钱→属性替换（86 项一次性+20 重复）', '在线/离线结算', '旧档兼容（四态）', '终局 HUD'], tests: ['T-E01 账本守恒', 'T-E02 0.6 不取整累积', 'T-E03 面板加法不重复注入', 'T-E04 铜钱/属性不双发', 'T-E05 旧档四态', 'T-E06 安全整数/有限性'] },
  { stage: 'FINAL', name: '完整路线与集中验收', items: ['最低主线/正常探索/100%/双结局/旧档/导入导出', '72+ 合法场景', 'DEFERRED 项全部关闭'], tests: ['T-F01..T-F10 完整回归'] },
];
write('implementation-test-matrix.json', env({ stages: implStages, activationPolicy: { rule: 'IMPL-A~D 期间新增属性奖励必须先以「待领取权益」或等价延迟发放机制挂账，待 IMPL-E 账本上线后一次性补发且不重复；禁止在账本未上线时以铜钱/旧字段代发', provisionalEntitlement: 'pendingC05AttrEntitlements[] (legal completion recorded, not paid) → IMPL-E claim idempotent', mustNotLoseOrDouble: true } }, {}, {}));

console.log('CONFIGS WRITTEN');
console.log('totalOnce', totalOnce, 'units', sumUnits(onceRows), 'rows', ledger.length, 'onceRows', onceRows.length, 'repeatRows', repeatRows.length);
console.log('subtotals', sub, 'routes', { min: routeMinimalMain, normal: routeNormal, full: routeFull });
console.log('G6 balanced all-once', JSON.stringify(budgetSummary.g6BalancedAllOneTime));
console.log('schedules', JSON.stringify(schedule));
console.log('dep checks', depCheckHard, depCheckAll);
console.log('puzzles', puzzles.length, puzzles.reduce((a, p) => a + p.totalRewardAttrPoints, 0), 'stages', puzzles.reduce((a, p) => a + p.stages.length, 0));
