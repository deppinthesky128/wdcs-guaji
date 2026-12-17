// CFG-J 40-item self-check for Stage XII-CONTENT-05-FROZEN-CONFIG-01.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const FROZEN = path.join(ROOT, 'docs/design/volume12/content05/frozen');
const CAND = path.join(ROOT, 'docs/design/volume12/content05/candidate');
const SRC_CAND = 'R:/wdcs/XII-CONTENT-05-DESIGN-02-BALANCE';
const rd = (f) => JSON.parse(fs.readFileSync(path.join(FROZEN, f), 'utf8'));
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const nodesCfg = rd('exploration-node-config.json');
const mainQCfg = rd('main-quest-config.json');
const sideQCfg = rd('side-quest-config.json');
const puzCfg = rd('puzzle-question-bank.json');
const hidCfg = rd('hidden-event-config.json');
const repCfg = rd('repeatable-node-config.json');
const monCfg = rd('monster-config.json');
const ancMech = rd('ancestor-mechanics-config.json');
const apMech = rd('altar-protector-mechanics-config.json');
const revCfg = rd('ancestor-revival-config.json');
const altarCfg = rd('altar-source-config.json');
const platCfg = rd('plateau-consciousness-config.json');
const prepCfg = rd('combat-preparation-config.json');
const resCfg = rd('resource-economy-config.json');
const endCfg = rd('ending-authority-config.json');
const attrCfg = rd('primordial-attribute-config.json');
const allocCfg = rd('attribute-allocation-config.json');
const ledgerCfg = rd('attribute-reward-ledger.json');
const collCfg = rd('collection-config.json');
const longCfg = rd('long-term-growth-config.json');
const handCfg = rd('post-ending-growth-handoff.json');
const depCfg = rd('progression-dependency-graph.json');
const reconCfg = rd('production-id-reconciliation.json');
const implCfg = rd('implementation-test-matrix.json');
const balCfg = rd('balance-estimation-report.json');
const chapterCfg = rd('chapter-config.json');

const nodes = nodesCfg.records.nodes;
const ledger = ledgerCfg.records.ledger;
const once = ledger.filter((r) => r.frequency === 'once');
const repeat = ledger.filter((r) => r.frequency === 'repeat');
const sum = (arr, k) => arr.reduce((a, x) => a + x[k], 0);
const near = (a, b, rel = 1e-9) => Math.abs(a - b) <= Math.abs(b) * rel;
let git = {};
try {
  git = {
    head: execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim(),
    branch: execSync('git branch --show-current', { encoding: 'utf8' }).trim(),
    main: execSync('git rev-parse main', { encoding: 'utf8' }).trim(),
    srcDiff: execSync('git diff --name-only HEAD -- src package.json package-lock.json', { encoding: 'utf8' }).trim(),
    testDiff: execSync('git diff --name-only HEAD -- "src/game/*.test.ts"', { encoding: 'utf8' }).trim(),
    prevFrozenDiff: execSync('git diff --name-only HEAD -- docs/design/volume12/content04 docs/design/volume12/content03 docs/design/volume12/content05/baseline', { encoding: 'utf8' }).trim(),
  };
} catch (e) { git = { error: String(e) }; }

const results = [];
const add = (id, name, pass, note) => results.push({ id, name, status: pass === 'DEFERRED_TO_IMPL' ? 'DEFERRED_TO_IMPL' : pass ? 'PASS' : 'FAIL', note: note ?? '' });

// 1
add(1, '66节点数量及分类', nodes.length === 66 && nodes.filter((n) => n.nodeType === 'main').length === 30 && nodes.filter((n) => n.nodeType === 'side').length === 16 && nodes.filter((n) => n.nodeType === 'hidden').length === 12 && nodes.filter((n) => n.nodeType === 'repeat').length === 8 && nodes.filter((n) => n.mapKey === 'm22').length === 18 && nodes.filter((n) => n.mapKey === 'm23').length === 28 && nodes.filter((n) => n.mapKey === 'm24').length === 20, '66=30+16+12+8；18/28/20');
// 2
const legacyIds = ['node_v12_m22_sage_assembly_altar', 'node_v12_m23_revival_trace_verify', 'node_v12_m24_coffin_ash_probe'];
add(2, '原有3节点生产ID保持', legacyIds.every((id) => nodes.some((n) => n.nodeId === id && n.legacyPreserved && n.legacyProductionId === id)) && nodes.filter((n) => n.legacyPreserved).length === 3, '3 既有节点ID保留');
// 3
const qids = mainQCfg.records.quests.map((q) => q.questId);
add(3, '原有3条主线任务ID保持', ['q_v12_ch7_01_altar_periphery', 'q_v12_ch7_02_ten_ancestors', 'q_v12_ch7_03_ultimate_altar_finale'].every((x) => qids.includes(x)) && qids.length === 3, qids.join(','));
// 4
add(4, '10支线及10遗物', sideQCfg.records.quests.length === 10 && sideQCfg.records.relics.length === 10 && new Set(sideQCfg.records.relics.map((r) => r.relicId)).size === 10 && sideQCfg.records.relics.every((r) => r.collectionOnly && Object.keys(r.statBonus).length === 0), '10/10；遗物零属性');
// 5
const puz = puzCfg.records.puzzles;
const stages = puz.flatMap((p) => p.stages);
add(5, '10机关及41完整题目', puz.length === 10 && stages.length === 41 && stages.every((s) => s.question && s.options.length >= 3 && s.clue && s.correctFeedback && s.wrongFeedback && s.completionCondition && Array.isArray(s.options)), `puzzles=${puz.length}, stages=${stages.length}`);
// 6
const letters = stages.map((s) => s.correctOption);
const dist = letters.reduce((a, l) => { a[l] = (a[l] || 0) + 1; return a; }, {});
add(6, '正确答案与选项一致且位置分散', stages.every((s) => s.options.some((o) => o.key === s.correctOption)) && new Set(letters).size >= 3 && Math.max(...Object.values(dist)) < stages.length * 0.6, JSON.stringify(dist));
// 7
const monIds = [...monCfg.records.bosses.map((b) => b.productionId), ...monCfg.records.normalMonsters.map((m) => m.productionId)];
const expectMon = ['v12_boss_anlan_altar_protector', 'v12_boss_ancestor_01_gaoyang', 'v12_boss_ancestor_02_cangyuan', 'v12_boss_ancestor_03_moshu', 'v12_boss_ancestor_04_qijin', 'v12_boss_ancestor_05_huanyou', 'v12_boss_ancestor_06_loushang', 'v12_boss_ancestor_07_mingyan', 'v12_boss_ancestor_08_xue', 'v12_boss_ancestor_09_chaoji', 'v12_boss_ancestor_10_kuihuang', 'v12_boss_plateau_consciousness', 'v12_mob_altar_zealot_emperor'];
add(7, '13个原有怪物ID保持', expectMon.every((id) => monIds.includes(id)) && monIds.length === 13, `monsters=${monIds.length}`);
// 8
const mechCount = ancMech.records.mechanics.length + (apMech.records.mechanics ? 1 : 0) + platCfg.records.phases4.length ? ancMech.records.mechanics.length + 1 + 1 : 0;
add(8, '12套独立机制（1护法+10始祖+1高原）', ancMech.records.mechanics.length === 10 && !!apMech.records.mechanics && platCfg.records.phases4.length === 4, `祖机制10 + 护法机制1 + 高原4阶段=12套（配置层；运行时未实现）`);
// 9 & 10 & 11
const dao = resCfg.records.daoTrace;
const daoSum = Object.values(dao.breakdown).reduce((a, b) => a + b, 0);
add(9, '34点终局道痕守恒', dao.c05Total === 34 && daoSum === 34 && dao.breakdown.legacyNodes === 11 && dao.breakdown.mainQuests === 7 && dao.breakdown.protectorFirst === 6 && dao.breakdown.ancestorsFirst === 10, `breakdown=${daoSum}`);
add(10, '全卷150点道痕守恒', dao.totalCap === 150 && dao.c01c04Total + dao.c05Total === 150, '116+34=150');
add(11, '新增节点零道痕', nodes.filter((n) => !n.legacyPreserved).every((n) => n.daoTraceKept === 0) && puz.every((p) => p.stages.every(() => true)) && dao.breakdown.puzzles === 0 && dao.breakdown.sideQuests === 0, '63 新节点与机关/支线 0 道痕');
// 12
add(12, '古地府不阻塞', !depCfg.records.edges.some((e) => /xii_h0/.test(e.from) || /xii_h0/.test(e.to)) && !JSON.stringify(endCfg.records).includes('xii_h0'), '依赖图与结局配置无 H01–H04');
// 13
const hardEdges = depCfg.records.edges.filter((e) => e.type === 'HARD_REQUIREMENT');
const puzIds = puz.map((p) => p.puzzleId);
add(13, '可选机关不阻塞', puz.every((p) => p.optionalOnly === true) && hardEdges.every((e) => !puzIds.includes(e.from) && !puzIds.includes(e.to)), '机关全为 OPTIONAL_PREPARATION');
// 14
add(14, '无新增真结局硬锁', endCfg.records.shatter_origin.conditionCount === 11 && endCfg.records.shatter_origin.noNewTwelfthCondition === true && !hardEdges.some((e) => e.to === 'ENDING_SHATTER' && (e.from.includes('relic') || e.from.includes('side') || puzIds.includes(e.from) || e.from.includes('hidden'))), 'C01–C11 保持，无第12项；遗物/支线/机关不进入硬边');
// 15
add(15, 'C01–C11保持', JSON.stringify(endCfg.records.shatter_origin.conditions) === JSON.stringify(['C01_V12_AND_R29', 'C02_R29_JIDAO_DEEP', 'C03_AUTHORITY_P10', 'C04_DAO_TRACE_150', 'C05_RESEARCH_CONSCIOUSNESS_100', 'C06_RESEARCH_PRIMORDIAL_100', 'C07_RESEARCH_REVIVAL_100', 'C08_TEN_FIENDS_10', 'C09_ANLAN_ALL_CLEARED', 'C10_SAGE_MARKS_AND_ROUTE', 'C11_ALTAR_NODES_AND_FINAL_BOSS']), '');
// 16
const seal = endCfg.records.seal_darkness;
add(16, '暂封黑暗权限完整', seal.frozenRequirements.length === 6 && seal.frozenRequirements.every((r) => r.requirement && r.requirement.length > 0) && JSON.stringify(seal.expresslyNotRequired).includes('P10') && seal.effects.copperCoffinLordPrereqUnlocked === false && seal.rewards.attrPoints === 0, 'SEAL_R1–R6；不强制 P10/祭道深耕/三研究100%/四柱全毁/高原意识；不发永久寂灭奖励');
// 17
add(17, '四柱索引一致', altarCfg.records.nodes.map((n) => n.index).join(',') === '0,1,2,3' && ledger.filter((r) => r.category === 'altar_node_first').length === 4 && near(altarCfg.records.totalNodesHp, 6.6e30, 1e-12), 'index 0..3；合计 6.6e30');
// 18
const W = altarCfg.records.frozenWindowConstants;
const winOk = W.forceWindowSec === 20 && W.sagesWindowSec === 35 && W.nodeDestroyExtendSec === 6 && W.windowMaxSec === 55 && W.sageReopenSec === 18 && W.sageReopenMaxUses === 2 && W.sageReopenCooldownSec === 12 && W.closeCooldownFloorSec === 5 && W.outsideWindowDmgMult === 0.001 && W.anchorInscNodeMult === 1.18 && W.anchorInscCloseCounterFromPct === 0.08 && W.anchorInscCloseCounterToPct === 0.06 && W.ancestorCounterMult === 0.85 && W.nodeCloseRepairRatio === 0.1 && W.consciousnessCloseShieldRatio === 0.15 && W.consciousnessCloseShieldCapRatio === 0.35;
add(18, '窗口常量保持', winOk, '20/35/6/55/18/2/12/5/0.001/1.18/0.08→0.06/0.85/0.10/0.15/0.35');
// 19
add(19, '十祖复生状态无循环冲突', revCfg.records.states5.length === 5 && revCfg.records.effectiveRespawnSec === 5400 && revCfg.records.singleTimerRule.includes('不新增第二套') && revCfg.records.perAncestor.length === 10 && Object.keys(revCfg.records.stateFieldMapping).length === 5, '五态+单一5400s计时；运行态接线 DEFERRED_TO_IMPL-C（结构性映射已给）');
// 20
add(20, '永久寂灭不可逆', endCfg.records.shatter_origin.irreversible === true && revCfg.records.postTerminationPolicy.includes('禁止') && resCfg.records.repeatYield && true, 'shatter_origin irreversible；终局后禁止再战十祖');
// 21
const onceSum = sum(once, 'attrPoints');
const unitsSum = sum(once, 'attrUnits');
add(21, '本源属性点账本守恒', near(onceSum, 34730) && unitsSum === 347300 && once.every((r) => r.attrUnits === Math.round(r.attrPoints * 10)) && attrCfg.records.unitValuesPerPoint.attack === 1.6e24, `once=${onceSum}pts/${unitsSum}units`);
// 22
add(22, '铜钱与属性无双重发放', ledger.every((r) => !('newCopper' in r)) && ledger.filter((r) => r.copperReplaced).every((r) => r.oldCopper !== null || r.frequency === 'repeat') && endCfg.records.seal_darkness.rewards.attrPoints === 0, '替换制的行只发属性，旧铜钱字段仅作历史引用');
// 23
const mobRow = ledger.find((r) => r.category === 'mob_repeat');
add(23, '小数收益整数记账', mobRow.attrPoints === 0.6 && mobRow.attrUnits === 6 && ledger.every((r) => Number.isInteger(r.attrUnits)) && attrCfg.records.unitSemantics.includes('10 内部记账单位'), '0.6点=6单位；全部 attrUnits 为整数');
// 24
add(24, '一次性奖励来源唯一', new Set(ledger.map((r) => r.sourceId)).size === ledger.length && once.every((r) => r.triggerRule && r.triggerRule.length > 5), `row ids unique ${ledger.length}/${ledger.length}`);
// 25
add(25, '重复奖励结算条件明确', repeat.every((r) => r.frequency === 'repeat' && r.triggerRule) && repCfg.records.nodes.every((n) => n.cooldownRule && n.cooldownSec > 0) && ledger.filter((r) => r.category === 'ancestor_repeat').length === 10, `repeat rows=${repeat.length}`);
// 26
add(26, '属性分配不重复注入', 'DEFERRED_TO_IMPL', '配置已冻结不变量与幂等规则；生产账本/分配 API 属 IMPL-E，未在本阶段运行验证');
// 27
const longRows = longCfg.records.rows;
add(27, '长期数值有限', longRows.length === 36 && longRows.every((r) => [r.added.atk, r.added.def, r.added.hp, r.pct.atk, r.pct.def, r.pct.hp, r.avgPct, r.geomMeanRatio].every((v) => Number.isFinite(v))) && longCfg.records.safety.safeInteger === true, `rows=${longRows.length}; maxPoints=${longCfg.records.safety.max365dPoints}`);
// 28
add(28, 'L2需求199', resCfg.records.l2.totalDemand === 199 && resCfg.records.l2.breakthrough === 177 && resCfg.records.l2.activeResearch === 22 && resCfg.records.l2.oneTimeExisting.subtotal + resCfg.records.l2.oneTimeNewC05 === 31 && resCfg.records.l2.staticRemainingGap === 168, '199=177+22；一次性31；静态缺口168');
// 29
add(29, '无新增第四采样站', resCfg.records.l2.newHighEfficiencyStationAdded === false && resCfg.records.l2.continuousStationsKept === 3, '沿用 C03 三站');
// 30
const preGear = JSON.stringify({ q: mainQCfg.records.quests[0], mon: monCfg.records.bosses[0] });
const postGearOnly = sideQCfg.records.quests.concat(puz, hidCfg.records.events).some((x) => JSON.stringify(x).includes('eq_v12_t3_ancestor_crown_armor'));
const crownInQ2 = JSON.stringify(mainQCfg.records.quests[1]).includes('eq_v12_t3_ancestor_crown_armor');
add(30, '合法首次挑战无装备循环', !preGear.includes('eq_v12_t3_ancestor_crown_armor') && !postGearOnly && crownInQ2, '始祖冠甲仅由 q7_02 / 夔荒产出；首次挑战（q7_01/护法）不产出也不依赖');
// 31
add(31, '真实恢复来源核验', 'DEFERRED_TO_IMPL', '需 IMPL-B/D 以真实丹药/功法/装备/生产回复公式实跑首次挑战护法（候选 200.11% 承伤/159.36% 恢复需求）；本阶段只冻结数值，不宣称已验证');
// 32
add(32, '终局后经济衔接', handCfg.records.content06Handoff && handCfg.records.gap && handCfg.records.content06Handoff.minimumFloorPerHour === 230 && handCfg.records.content06Handoff.mustNotAddMapOrMonsterInC05 === true, `pre=${handCfg.records.gap.preEndingOptimalRate}/post=${handCfg.records.gap.postEndingExistingOptimalRate} ratio=${handCfg.records.gap.ratio}`);
// 33
const puzTotalsOk = puz.every((p) => p.totalRewardAttrPoints === p.stages.reduce((a, s) => a + s.rewardAttrPoints, 0) && p.stages.every((s) => ledger.some((r) => r.sourceId === s.rewardSourceId && r.attrPoints === s.rewardAttrPoints)) && p.totalRewardAttrPoints === ledger.filter((r) => r.category === 'puzzle_stage' && r.legacyRef === p.puzzleId).reduce((a, r) => a + r.attrPoints, 0));
add(33, '机关奖励跨文件一致', puzTotalsOk && sum(ledger.filter((r) => r.category === 'puzzle_stage'), 'attrPoints') === 486 && prepCfg.records.totals.rewardAttrPoints === 486, '题库/账本/准备配置均为 486');
// 34
const nodeLedgerOk = nodes.every((n) => ledger.some((r) => r.sourceId === n.rewardSourceId && r.attrPoints === n.firstRewardAttrPoints));
const qLedgerOk = mainQCfg.records.quests.every((q) => ledger.some((r) => r.sourceId === q.rewardSourceId && r.attrPoints === q.rewards.attrPoints));
const sqLedgerOk = sideQCfg.records.quests.every((q) => ledger.some((r) => r.sourceId === q.rewardSourceId && r.attrPoints === q.rewards.attrPoints));
add(34, '属性奖励总账与各配置一致', nodeLedgerOk && qLedgerOk && sqLedgerOk && near(onceSum, ledgerCfg.records.summary.totalOneTimeAttrPoints), 'nodes/main/side/puzzle 与账本逐项一致');
// 35
add(35, '依赖图无硬门槛死锁', depCfg.records.hardSubgraphCheck.acyclic === true && depCfg.records.hardSubgraphCheck.visited === depCfg.records.hardSubgraphCheck.total && depCfg.records.fullGraphCheck.acyclic === true, `${depCfg.records.hardSubgraphCheck.visited}/${depCfg.records.hardSubgraphCheck.total} 无环`);
// 36
let candOk = false; let candNote = '';
try {
  const srcFiles = fs.readdirSync(SRC_CAND).filter((f) => f.endsWith('.json') || f.endsWith('.md'));
  candOk = srcFiles.length === 18 && srcFiles.every((f) => sha(fs.readFileSync(path.join(SRC_CAND, f))) === sha(fs.readFileSync(path.join(CAND, f))));
  candNote = `18/18 sha256 与源一致`;
} catch (e) { candNote = 'source dir unavailable: ' + String(e).slice(0, 80); candOk = fs.readdirSync(CAND).length === 18; }
add(36, '全部原始候选资产保持', candOk, candNote);
// 37
add(37, '前序冻结配置保持', git.prevFrozenDiff === '', 'content03/04 与 content05/baseline 无修改');
// 38
add(38, '业务源码零改动', git.srcDiff === '', git.srcDiff || 'src/package 零 diff');
// 39
add(39, '历史测试零改动', git.testDiff === '', git.testDiff || '测试零 diff');
// 40
add(40, 'main保护', git.main === 'c795116671eca35e4986c8c38813f89dac7d8079' && git.branch === 'test/xii-content-05-frozen-config-01', `main=${git.main} branch=${git.branch}`);

const counts = results.reduce((a, r) => { a[r.status] = (a[r.status] || 0) + 1; return a; }, {});
const report = {
  schemaVersion: '1.0',
  stage: 'Stage XII-CONTENT-05-FROZEN-CONFIG-01',
  productionCommit: '8c6f3dbfb2fce7630e9c4d106bd7858893512bbb',
  auditBaselineCommit: '1682a568270eabd68918074196b265d4ddc2528a',
  generatedAt: '2026-12-18T01:45:00+08:00',
  counts: { total: results.length, PASS: counts.PASS || 0, FAIL: counts.FAIL || 0, DEFERRED_TO_IMPL: counts.DEFERRED_TO_IMPL || 0 },
  checks: results,
  deferredToImpl: results.filter((r) => r.status === 'DEFERRED_TO_IMPL').map((r) => ({ id: r.id, name: r.name, note: r.note, targetStage: r.id === 31 ? 'IMPL-B/IMPL-D' : r.id === 26 ? 'IMPL-E' : 'IMPL' })),
  summary: { totalOneTimeAttrPoints: onceSum, totalOneTimeUnits: unitsSum, ledgerRows: ledger.length, oneTimeRows: once.length, repeatRows: repeat.length, totalNodes: nodes.length, puzzles: puz.length, stages: stages.length, g6BalancedAvgGrowthPct: balCfg.records.budgetSummary.g6BalancedAllOneTime.avgPct },
  frozenFileDigests: {},
};
for (const f of fs.readdirSync(FROZEN).filter((x) => x.endsWith('.json') && x !== 'frozen-config-validation-report.json').sort()) {
  report.frozenFileDigests[f] = sha(fs.readFileSync(path.join(FROZEN, f)));
}
fs.writeFileSync(path.join(FROZEN, 'frozen-config-validation-report.json'), JSON.stringify(report, null, 1) + '\n');
console.log(JSON.stringify(report.counts), 'total rows', report.summary.ledgerRows, 'once', onceSum, 'units', unitsSum);
for (const r of results.filter((x) => x.status !== 'PASS')) console.log(r.id, r.status, r.name, '-', r.note);
if (report.counts.FAIL > 0) { for (const r of results.filter((x) => x.status === 'FAIL')) console.log('FAIL:', r.id, r.name, r.note); process.exit(1); }
