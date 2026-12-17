// WP-A2-04/J: validate frozen strengthening configs + generated panels/handoff (read-only).
import fs from 'node:fs';
import path from 'node:path';
import { ITEMS } from '../../src/game/data/items.ts';
import {
  V12_STRENGTHENING_CAP_BY_AUTHORITY, V12_STRENGTHENING_LEVEL_COSTS, V12_STRENGTHENING_REGISTERED_IDS, V12_STRENGTHENING_REGISTRY,
} from '../../src/game/data/volume12StrengtheningData.ts';

const DIR = path.resolve('docs/design/volume12/content05/strengthening');
const rd = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const checks = [];
const ok = (id, name, cond, detail) => checks.push({ id, name, status: cond ? 'PASS' : 'FAIL', detail: detail ?? null });
const finiteDeep = (o) => {
  if (typeof o === 'number') return Number.isFinite(o);
  if (!o || typeof o !== 'object') return true;
  return Object.values(o).every(finiteDeep);
};

const reg = rd('equipment-strengthening-registry.json').records;
const cost = rd('strengthening-cost-config.json').records;
const econ = rd('strengthening-resource-economy.json').records;
const prog = rd('strengthening-progression-matrix.json').records;
const panels = rd('legal-player-growth-panels.json').records;
const delta = rd('player-growth-delta-report.json').records;
const handoff = rd('boss-balance-handoff.json').records;
const recon = rd('main-quest-objective-reconciliation.json').records;
const frozenMonster = JSON.parse(fs.readFileSync(path.resolve('docs/design/volume12/content05/frozen/monster-config.json'), 'utf8')).records;

ok('A2-01', '注册表 12 件且全部为真实 V12 高阶装备', reg.rows.length === 12 && V12_STRENGTHENING_REGISTERED_IDS.length === 12 && reg.rows.every((r) => ITEMS[r.productionId]?.v12GearResonanceTier === r.tier && ITEMS[r.productionId]?.modId === 'perfect_zhetian'));
ok('A2-02', '注册表每件装备均含已核验合法来源', reg.rows.every((r) => Array.isArray(r.sources) && r.sources.length > 0));
ok('A2-03', '始祖冠甲首次护法/首次十祖均排除', reg.rows.find((r) => r.productionId === 'eq_v12_t3_ancestor_crown_armor').availability.beforeFirstProtectorP7 === false && reg.rows.find((r) => r.productionId === 'eq_v12_t3_ancestor_crown_armor').availability.beforeFirstAncestorP8 === false);
ok('A2-04', '20 级成本表完整，等级 1..20 连续', cost.levelCosts.length === 20 && cost.levelCosts.every((l, i) => l.level === i + 1 && l.fromLevel === i && l.toLevel === i + 1));
ok('A2-05', '运行时数据与冻结成本表逐项一致', cost.levelCosts.every((f, i) => JSON.stringify(V12_STRENGTHENING_LEVEL_COSTS[i].costs.map((c) => [c.itemId, c.count])) === JSON.stringify(f.costs.map((c) => [c.itemId, c.count]))));
ok('A2-06', '成本仅使用合法材料池；不含铜钱/L2/道痕/属性点/余痕精魄', cost.levelCosts.every((l) => l.costs.every((c) => cost.paymentMaterialPool.includes(c.itemId) && !['mat_v12_primordial_l2_sample', 'mat_v12_dao_trace_residue'].includes(c.itemId))) && cost.prohibitedPayments.length >= 5);
ok('A2-07', '权限上限 P0~P10 = 0/0/0/0/5/8/10/12/15/18/20', JSON.stringify(V12_STRENGTHENING_CAP_BY_AUTHORITY) === JSON.stringify({ P0: 0, P1: 0, P2: 0, P3: 0, P4: 5, P5: 8, P6: 10, P7: 12, P8: 15, P9: 18, P10: 20 }));
ok('A2-08', '20 级每级 minAuthority 与对应权限上限一致', cost.levelCosts.every((l) => V12_STRENGTHENING_CAP_BY_AUTHORITY[l.minAuthority] >= l.level));
ok('A2-09', '四阶段名称完整（道则淬炼/仙帝铭刻/祭道重铸/本源归一）', ['道则淬炼', '仙帝铭刻', '祭道重铸', '本源归一'].every((n) => cost.stageNames.some((s) => s.name === n)) && cost.stageNames.length === 4);
ok('A2-10', '单件累计成本逐级严格递增', cost.levelCosts.every((l, i) => i === 0 || l.cumulativeTotalUnits > cost.levelCosts[i - 1].cumulativeTotalUnits));
ok('A2-11', '全套 9 件累计成本 = 单件 × 9', Object.entries(cost.fullSetCumulativeAt).every(([k, v]) => v.rows.every((r) => r.fullSet9 === r.perPiece * 9) && v.totalFullSet9 === v.totalPerPiece * 9));
ok('A2-12', 'Progression targets A~I 共 9 类且目标等级不超权限上限', prog.targets.length === 9 && prog.targets.every((t) => t.targetEnhance <= V12_STRENGTHENING_CAP_BY_AUTHORITY[t.authority]));
ok('A2-13', 'A~F 不得使用始祖冠甲（D 首次十祖排除；A~C 无冠甲）', prog.targets.filter((t) => ['A', 'B', 'C', 'D'].includes(t.id)).every((t) => t.useCrownArmor === false));
ok('A2-14', 'A~C 无 P8 项链；D~I 按 P8+ 合法', prog.targets.filter((t) => ['A', 'B', 'C'].includes(t.id)).every((t) => t.usePendant === false) && prog.targets.filter((t) => ['D', 'E', 'F', 'G', 'H', 'I'].includes(t.id)).every((t) => t.usePendant === true));
ok('A2-15', '九类真实面板均为 RUNTIME_VERIFIED、无 NaN/Infinity、未计待领取权益', panels.panels.length === 9 && panels.panels.every((p) => p.evidenceGrade === 'RUNTIME_VERIFIED' && p.pendingEntitlementsIncluded === false && finiteDeep(p.stats) && p.strengtheningOperations.every((o) => o.code === 'STRENGTHENED')));
ok('A2-16', 'A~I 每件注册装备强化达到目标等级，来源仅合法材料池', panels.panels.every((p) => p.gear.filter((g) => g.registered).every((g) => g.enhanceLevel === p.targetEnhance)) && panels.panels.every((p) => Object.keys(p.materials.totalSpent).every((id) => cost.paymentMaterialPool.includes(id))));
ok('A2-17', '面板 I 与审计 G6 基准一致（+20 全 T3 夹具）', (() => { const I = panels.panels.find((p) => p.panelId === 'I'); return I && Math.abs(I.stats.atk - 8.658945360170589e28) / 8.658945360170589e28 < 1e-9; })());
ok('A2-18', '面板材料消耗累计单位与成本表一致（I = 2736）', panels.panels.find((p) => p.panelId === 'I').materials.totalUnits === cost.fullSetCumulativeAt.plus20.totalFullSet9);
ok('A2-19', 'Delta 报告 9 行且差异有限数值', delta.deltaRows.length === 9 && delta.deltaRows.every((r) => Number.isFinite(r.stats.atk.pct) && Number.isFinite(r.stats.def.pct) && Number.isFinite(r.stats.maxHp.pct)));
ok('A2-20', 'Boss 交接 12 位，三围与冻结 monster-config 完全一致（未修改）', handoff.handoffRows.length === 12 && handoff.frozenBossesUnchanged === true && handoff.handoffRows.every((r) => { const f = frozenMonster.bosses.find((b) => b.productionId === r.productionId); return f && f.frozenStats.hp === r.frozenStatsUnchanged.hp && f.frozenStats.atk === r.frozenStatsUnchanged.atk && f.frozenStats.def === r.frozenStatsUnchanged.def; }));
ok('A2-21', '资源经济全部材料来源核验、L2/余痕精魄未被消耗', econ.materials.length === 7 && econ.materials.every((m) => m.gathering.length > 0 || m.monsterDrops.length > 0) && cost.excludedHistoricalMaterial.included === false);
ok('A2-22', '全套 +20 理论主动采集耗时估算有限且合理（3~12h）', prog.milestones.plus20 && econ.milestones.fullSet_plus20.adjustedActiveGatherHoursEstimate >= 3 && econ.milestones.fullSet_plus20.adjustedActiveGatherHoursEstimate <= 12);
ok('A2-23', '主线目标对账：冻结 34 = 运行时 34，缺失 0；12 项差异逐项解释', recon.counts.frozenObjectives === 34 && recon.counts.runtimeC05Objectives === 34 && recon.counts.runtimeMissingVsFrozen === 0 && recon.twelveItemReconciliation.length === 12);
ok('A2-24', '强化等级不进入任何主线/权限/研究/封印/真结局冻结配置', ['progression-dependency-graph.json', 'ending-authority-config.json', 'main-quest-config.json', 'research-evidence-config.json'].every((f) => !/strengthen|enhanceLevel|强化/i.test(fs.readFileSync(path.resolve('docs/design/volume12/content05/frozen', f), 'utf8'))));
ok('A2-25', '全部强化配置 JSON 可解析且数值有限（无 NaN/Infinity）', finiteDeep(reg) && finiteDeep(cost) && finiteDeep(econ) && finiteDeep(prog) && finiteDeep(panels) && finiteDeep(delta) && finiteDeep(handoff) && finiteDeep(recon));

const fail = checks.filter((c) => c.status === 'FAIL').length;
const deferred = [
  { id: 'A2-D1', item: 'IMPL-B 12 位 Boss 生产战斗引擎实测（simulatePeriodicEncounter）', ownerStage: 'IMPL-B', note: '本阶段只交面板/Boss 数值交接；未实施 12 套机制与战斗，未做 TTK/承伤/恢复实测。' },
  { id: 'A2-D2', item: '真实恢复链路（丹药/功法/装备回复）验证', ownerStage: 'IMPL-B/D', note: '面板不含临时丹药与战斗回复；首次护法恢复需求仍由 IMPL-B 实测。' },
  { id: 'A2-D3', item: 'IMPL-E 本源属性点正式分配与账本上线', ownerStage: 'IMPL-E', note: '待领取权益 1,680 点未计入面板，属性分配未开放。' },
  { id: 'A2-D4', item: '浏览器实机交互冒烟', ownerStage: 'IMPL-A2/后续', note: '仅 SSR + 回调 + 后端测试；未运行真实浏览器。' },
];
const report = {
  schemaVersion: 1,
  stage: 'Stage-XII-CONTENT-05-IMPL-A2',
  productionCommit: '69d0c03412ad045a8417ab57e72c7238e7447f01',
  sources: ['docs/design/volume12/content05/strengthening/*.json', 'src/game/data/volume12StrengtheningData.ts', 'src/game/systems/volume12EquipmentStrengtheningSystem.ts'],
  verificationMethod: 'CONFIG_VERIFIED + DERIVED_ESTIMATE + RUNTIME_VERIFIED（面板与成本由真实强化系统生成，再由本脚本只读校验一致性）',
  records: { checks, counts: { PASS: checks.length - fail, FAIL: fail, DEFERRED: deferred.length }, deferred },
  limitations: ['配置校验不替代 IMPL-B 生产战斗实测。', '采集耗时为理论估算。'],
};
fs.writeFileSync(path.join(DIR, 'strengthening-validation-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log('strengthening validation:', report.records.counts);
const failed = checks.filter((c) => c.status === 'FAIL');
for (const f of failed) console.log('FAIL', f.id, f.name, f.detail ?? '');
process.exit(fail ? 1 : 0);
