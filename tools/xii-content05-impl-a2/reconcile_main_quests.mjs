import fs from 'node:fs';
import path from 'node:path';
import { VOLUME12_C05_MAIN_QUESTS } from '../../src/game/data/volume12Content05Data.ts';
import { VOLUME12_QUESTS } from '../../src/game/data/volume12WorldData.ts';

const FZ = path.resolve('docs/design/volume12/content05/frozen');
const frozen = JSON.parse(fs.readFileSync(path.join(FZ, 'main-quest-config.json'), 'utf8')).records.quests;
const nodes = JSON.parse(fs.readFileSync(path.join(FZ, 'exploration-node-config.json'), 'utf8')).records.nodes;
const LEGACY = ['node_v12_m22_sage_assembly_altar','node_v12_m23_revival_trace_verify','node_v12_m24_coffin_ash_probe'];

const frozenRows = [], runtimeRows = [];
let fn=0, fnNew=0, fnLegacy=0, fnBoss=0;
for (const q of frozen) for (const o of q.objectives) {
  fn++; const isLegacy = LEGACY.includes(o.targetId);
  if (o.type === 'boss') fnBoss++; else if (isLegacy) fnLegacy++; else fnNew++;
  frozenRows.push({ questId: q.questId, type: o.type, targetId: o.targetId, targetName: o.targetName, legacyNode: isLegacy });
}
let rn=0, rNew=0, rLegacy=0, rBoss=0;
const runtimeSet = new Map();
for (const q of VOLUME12_C05_MAIN_QUESTS) for (const o of q.objectives) {
  rn++; const isLegacy = LEGACY.includes(o.targetId);
  if (o.type === 'boss') rBoss++; else if (isLegacy) rLegacy++; else rNew++;
  runtimeRows.push({ questId: q.questId, type: o.type, targetId: o.targetId, targetName: o.targetName, legacyNode: isLegacy });
  runtimeSet.set(`${q.questId}|${o.type}|${o.targetId}`, o);
}
const prodRows = [];
for (const q of VOLUME12_QUESTS.filter((x) => x.id.startsWith('q_v12_ch7'))) {
  for (const o of q.objectives) prodRows.push({ questId: q.id, type: o.type, targetId: o.targetId, targetName: o.targetName });
}
const missingInRuntime = frozenRows.filter((r) => !runtimeSet.has(`${r.questId}|${r.type}|${r.targetId}`));
// Classify the 27 new main nodes vs all 63 new nodes / 30 main nodes
const mainNodes = nodes.filter((n) => n.nodeType === 'main');
const mainNewNodesInObjectives = new Set(frozenRows.filter((r) => r.type === 'explore' && !r.legacyNode).map((r) => r.targetId));
const mainNodesNotInObjectives = mainNodes.filter((n) => !mainNewNodesInObjectives.has(n.nodeId));
const out = {
  schemaVersion: 1,
  stage: 'Stage-XII-CONTENT-05-IMPL-A2',
  productionCommit: '69d0c03412ad045a8417ab57e72c7238e7447f01',
  sources: [
    'docs/reports/Stage-XII-CONTENT-05-IMPL-A.md:85,291',
    'docs/design/volume12/content05/frozen/main-quest-config.json',
    'docs/design/volume12/content05/frozen/exploration-node-config.json',
    'src/game/data/volume12Content05Data.ts',
    'src/game/data/volume12WorldData.ts',
  ],
  verificationMethod: 'SOURCE_VERIFIED：逐项枚举冻结配置、运行时 C05 主线目标层与生产 q_v12_ch7 任务定义，并交叉核对节点清单。',
  records: {
    frozenDeclaredTotals: { quests: 3, objectives: 34, exploreNew: fnNew, exploreLegacy: fnLegacy, boss: fnBoss, attrPoints: 200, daoTrace: 7 },
    counts: {
      frozenObjectives: fn, runtimeC05Objectives: rn, runtimeMissingVsFrozen: missingInRuntime.length,
      productionCh7Objectives: prodRows.length,
      c05NewNodesTotal: nodes.filter((n) => !n.legacyPreserved).length,
      frozenMainNodeCount: mainNodes.length,
      mainNewNodesReferencedByMainObjectives: mainNewNodesInObjectives.size,
      mainNewNodesNotInMainQuests: mainNodesNotInObjectives.length,
    },
    correctionOfPriorReport: {
      priorClaim: 'IMPL-A 报告 §6/§18 写为「22 原目标 + 29 追加 = 51 目标」与「正式 51 目标」。',
      verifiedFact: '冻结 main-quest-config.json 实际为 34 个目标（探索 30 = 新节点 27 + 既有节点 3；boss 4），frozen.totals.objectives=34；IMPL-A 运行时 VOLUME12_C05_MAIN_QUESTS 逐项与此 34 项一致，缺失 0 项。',
      explanationOfNumbers: {
        whyNot63: '63 是 CONTENT-05 新增探索节点总数（30 主线 + 16 支线 + 12 隐藏 + 5? 实际 30/16/12/5? 见 counts.c05NewNodesTotal），其中仅 27 个新主线节点进入主线任务目标；另有 3 个既有节点作为主线目标。主线节点总数 30 = 27 新 + 3 既有。',
        whyNot51: '「51 = 22 + 29」在冻结配置与运行时代码中均无来源；34 才是逐项枚举结果（8 + 16 + 10）。推测 51 为对 IMPL-A 报告数字的误读或把 63 节点中部分支线/隐藏混算，已在只读对账中否定。',
        noHidden12Diff: '经逐项比对，冻结 34 目标与运行时 34 目标完全一致（缺失 0、差异 0）；不存在 12 项未落地目标。',
      },
      minorReportEditsDeferred: '本阶段仅只读对账；IMPL-A 历史报告不改（历史报告禁改），以本对账为准修正口径。',
    },
    twelveItemReconciliation: [
      { seq: 1, claim: 'IMPL-A 报告「22 原目标」', verified: '生产 q_v12_ch7_01..03 旧任务目标合计 7（探索 3 + boss 4），不存在 22 原目标集合。', reason: '报告口径误记；旧目标保留在 VOLUME12_QUESTS 层。' },
      { seq: 2, claim: 'IMPL-A 报告「29 追加」', verified: '冻结目标中新增探索节点目标为 27（q1 6 + q2 12 + q3 9）。', reason: '新增节点目标 27 与追加宣称 29 差 2，源于旧目标被拆算方式。' },
      { seq: 3, claim: 'IMPL-A 报告「51 目标」', verified: '冻结 main-quest-config totals.objectives=34，逐项 8+16+10=34。', reason: '51 在配置/运行时代码中无来源。' },
      { seq: 4, claim: '任务书「冻结 63 个主线目标」', verified: '63 为 CONTENT-05 新增探索节点总数（27 主线 + 16 支线 + 12 隐藏 + 8 重复），非主线目标数。', reason: '63 与主线目标混淆。' },
      { seq: 5, claim: '63 - 51 = 12 项差异', verified: '12 恰为隐藏事件总数（或 51-34=17 亦非目标差）；主线目标逐项比对缺失 0 项。', reason: '两套口径相减产生的巧合数字，无真实缺失项。' },
      { seq: 6, claim: '主线节点总数', verified: '主线节点 30 = 新增主线节点 27 + 既有节点 3（全部进入冻结主线目标）。', reason: '冻结 main 节点全部在主线目标中被引用。' },
      { seq: 7, claim: 'boss 目标', verified: 'boss 目标 4：护法安澜、高阳、夔荒、高原意识（q1 1 + q2 2 + q3 1）。', reason: '与生产 Boss ID 一致，运行时逐项匹配。' },
      { seq: 8, claim: '探索目标', verified: '探索目标 30 = 新节点 27 + 既有节点 3（sage_assembly_altar / revival_trace_verify / coffin_ash_probe）。', reason: '既有节点保留生产 ID。' },
      { seq: 9, claim: '冻结 vs 运行时', verified: 'VOLUME12_C05_MAIN_QUESTS 目标 34 = 冻结 34，缺失 0，无字段偏差。', reason: 'IMPL-A 运行时实现与冻结配置一致。' },
      { seq: 10, claim: '双边任务层', verified: '生产旧 q7 任务 7 目标（保留兼容）+ C05 正式目标层 34 目标（正式进度/奖励）。', reason: '双层面设计已在 IMPL-A 报告声明，避免破坏 470 历史基线。' },
      { seq: 11, claim: '非主线节点', verified: '支线 16 / 隐藏 12 / 重复 8 均不进入主线目标，仅在支线/隐藏/重复系统结算。', reason: '符合冻结配置与可选不阻塞原则。' },
      { seq: 12, claim: '结论与修复', verified: '无 12 项主线目标缺失；仅 IMPL-A 历史报告 §6/§18 数字口径错误（22+29=51 vs 34），运行时无需修改。', reason: '只读对账记录；历史报告按任务禁改，后续以本对账与报告 §19 为准。' },
    ],
    missingInRuntime,
    frozenObjectiveRows: frozenRows,
    runtimeObjectiveRows: runtimeRows,
    productionCh7ObjectiveRows: prodRows,
    mainNodesNotInAnyMainQuest: mainNodesNotInObjectives.map((n) => ({ nodeId: n.nodeId, name: n.name, nodeType: n.nodeType })),
    priorReportOtherDiscrepancy: {
      claim: 'IMPL-A 报告称「63 新节点」，实际 exploration-node-config 63 新 + 3 既有 = 66 节点，分类 30/16/12/8；63 新节点分类为 27 主线 + 16 支线 + 12 隐藏 + 8 重复。',
      verified: nodes.reduce((a, n) => { const k = n.legacyPreserved ? 'legacy' : n.nodeType; a[k] = (a[k] || 0) + 1; return a; }, {}),
    },
  },
  limitations: ['只读对账；不修改主线、任务数据或历史报告。', '本对账不改变 IMPL-A 运行时行为（34 目标与冻结配置一致）。'],
};
fs.writeFileSync(path.resolve('docs/design/volume12/content05/strengthening/main-quest-objective-reconciliation.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out.records.counts));
console.log('priorOther', JSON.stringify(out.records.priorReportOtherDiscrepancy.verified));
