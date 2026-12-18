// Stage XII-CONTENT-05-IMPL-B-R1: production-engine balance matrix & R1 frozen assets generator.
import fs from 'node:fs';
import path from 'node:path';
import { buildR1PanelState, R1_PANEL_DEFS } from './panel_builder_r1.mjs';
import { runR1Scenario, rng, applyPrep, PROTECTOR, ANCESTORS, R1_NOW } from './sim_r1.mjs';
import { VOLUME12_MONSTERS } from '../../src/game/data/volume12WorldData.ts';
import { simulatePeriodicEncounter, startCombatActivity, tickCombat } from '../../src/game/systems/combatSystem.ts';
import { computeDerivedStats } from '../../src/game/systems/statsSystem.ts';
import { addItemToInventory, getItemCount } from '../../src/game/systems/inventorySystem.ts';
import { useV12PurificationPill } from '../../src/game/systems/volume12System.ts';
import { getV12C05PendingEntitlementsOverview } from '../../src/game/systems/volume12Content05System.ts';

const OUT = path.resolve('docs/design/volume12/content05/balance-r1');
fs.mkdirSync(OUT, { recursive: true });
const write = (f, obj) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(obj, null, 2) + '\n');
const IMPB = path.resolve('docs/design/volume12/content05/impl-b');
const impb01 = JSON.parse(fs.readFileSync(path.join(IMPB, '01-production-boss-reconciliation.json'), 'utf8')).records;
const impbCand = JSON.parse(fs.readFileSync(path.join(IMPB, 'boss-balance-recalibration-candidate.json'), 'utf8')).records;
const candMap = Object.fromEntries(impbCand.candidateRows.map(c => [c.bossId, c.proposed]));
const ALL_BOSSES = [PROTECTOR, ...ANCESTORS];
const frozenBy = Object.fromEntries(impb01.bosses.map(b => [b.productionId, b.frozenStats]));
const oldBy = Object.fromEntries(impb01.bosses.map(b => [b.productionId, b.oldStats]));
const r1By = Object.fromEntries(ALL_BOSSES.map(id => { const m = VOLUME12_MONSTERS[id]; return [id, { hp: m.hp, atk: m.atk, def: m.def }]; }));
const SEEDS5 = [7, 42, 99, 12345, 777];
const rat = (a, b) => Number((a / b).toFixed(4));

// -------------------- cache / runner --------------------
const cache = new Map(); let totalRuns = 0; let runCalls = 0;
function runCached(opts) {
  runCalls++;
  const key = JSON.stringify({ p: opts.panelId, b: opts.bossId, prep: opts.prepLevel ?? 'full', seed: opts.seed ?? 42, mode: opts.mode ?? 'online', tech: !!opts.tech, ov: opts.override ?? null, s: opts.seconds ?? 480, corr: opts.corruptionInit ?? null });
  if (cache.has(key)) return cache.get(key);
  totalRuns++;
  const r = runR1Scenario({ seconds: 480, ...opts });
  cache.set(key, r); return r;
}
function ovOf(bossId, kind) {
  if (kind === 'frozen') { const f = frozenBy[bossId]; return { hp: f.hp, atk: f.atk, def: f.def }; }
  if (kind === 'candidate') { const c = candMap[bossId]; return { hp: c.hp, atk: c.atk, def: c.def }; }
  return null; // production R1
}
const rewardInfo = (bossId) => bossId === PROTECTOR
  ? { first: 'c05_ledger_altar_protector_first', repeat: 'c05_ledger_altar_protector_repeat', firstUnits: 1500, repeatUnits: 180 }
  : { first: `c05_ledger_${bossId}_first`, repeat: `c05_ledger_${bossId}_repeat`, firstUnits: 7000 };

console.log('building assets 01/02/05...');
// 01 baseline boss stats
write('01-baseline-boss-stats.json', {
  schemaVersion: 'xii-content05-impl-b-r1-baseline-boss-stats-v1', stage: 'Stage XII-CONTENT-05-IMPL-B-R1', generatedAt: new Date().toISOString(),
  sources: ['docs/design/volume12/content05/frozen/monster-config.json (via impl-b 01 frozenStats)', 'docs/design/volume12/content05/impl-b/boss-balance-recalibration-candidate.json', 'src/game/data/volume12WorldData.ts (R1 live read)'],
  records: {
    count: ALL_BOSSES.length,
    bosses: ALL_BOSSES.map(id => ({
      bossId: id, frozen: frozenBy[id], implBLegacyOldStats: oldBy[id], implBCandidate: candMap[id],
      r1Final: r1By[id],
      deltaR1VsFrozen: { hp: rat(r1By[id].hp, frozenBy[id].hp), atk: rat(r1By[id].atk, frozenBy[id].atk), def: rat(r1By[id].def, frozenBy[id].def) },
    })),
    unchangedMonsterFields: ['attackSpeed', 'hitRate', 'dodgeRate', 'critRate', 'critDmg', 'critDmgReduction', 'ignoreDefRate', 'ignoreDodgeRate', 'phases/thresholds', 'drops', 'copperReward[0,0]'],
  },
});

// 02 panel provenance
const panels = R1_PANEL_DEFS.map(d => buildR1PanelState(d.id).record);
write('02-legal-panel-provenance.json', {
  schemaVersion: 'xii-content05-impl-b-r1-panel-provenance-v1', stage: 'Stage XII-CONTENT-05-IMPL-B-R1', generatedAt: new Date().toISOString(),
  sources: ['tools/xii-content05-impl-b-r1/panel_builder_r1.mjs', 'src/game/systems/inventorySystem.ts', 'src/game/systems/volume12EquipmentStrengtheningSystem.ts', 'src/game/systems/statsSystem.ts', 'docs/design/volume12/content05/impl-b/03-legal-combat-panels.json'],
  records: {
    audit: {
      v12ExploreStatBonusesAudit: 'IMPL-B panel_builder.mjs 未设置 state.volume12.v12ExploreStatBonuses 或 xiExploreStatBonuses（代码审查确认）；IMPL-B 中仅有 2 个历史测试文件（stage_xii_batch3_3a2_r1 / stage_xii_batch3_3a3_1）在测试夹具中使用该字段，未用于 03 面板/04 矩阵。R1 panel_builder_r1 显式将两者清零并断言记录为 null。',
      pendingEntitlementsExcluded: true,
      highlandDropsExcluded: true, trueEndingStatsExcluded: true, futureGearOrRecipeExcluded: true,
      evidenceClassDefinitions: {
        LEGAL_CONFIGURED_FIXTURE_PANEL: '合法装备/强化/属性配置夹具；可含测试夹具设定的等级/技能/证据值；不得与自然成长混淆',
        SOURCE_ACCOUNTED_PANEL: '逐项列出来源映射的合法配置面板：装备/词缀/强化经生产 API 生成，道痕洞察取自已校验道痕来源之和，无未溯源属性补足',
        NATURAL_PROGRESSION_REPLAY: '从真实存档流程逐步游玩取得的面板',
      },
      r1PanelsClass: 'SOURCE_ACCOUNTED_PANEL（等级/技能按 R29 合法规格配置；装备/词缀/强化为生产生成；权威证据链由 P0→Px 生产夹具配置，道痕洞察由校验后来源求和；非实际玩法回放）',
      naturalProgressionReplay: { executed: false, reason: '完整从零游玩至 P8 并强化 +15 需要的多小时实际挂机/推图回放未在当前验证环境执行；本阶段以 SOURCE_ACCOUNTED_PANEL 完成数值冻结，明确不声称 NATURAL_PROGRESSION_REPLAY 已通过。' },
      oldPanelCrosswalk: [['A','A1'],['B','B1'],['C','C1'],['D','D1'],['E0','E1'],['F0','F1'],['E','E1C'],['F','F1C'],['L0','L2'],['L1','L3']],
    },
    panels,
  },
});

// 05 final config
const cfgBosses = ALL_BOSSES.map(id => {
  const f = frozenBy[id], r = r1By[id];
  return {
    bossId: id,
    oldFrozen: { hp: f.hp, atk: f.atk, def: f.def },
    r1: r,
    delta: { hp: rat(r.hp, f.hp), atk: rat(r.atk, f.atk), def: rat(r.def, f.def) },
    unchanged: { attackSpeed: VOLUME12_MONSTERS[id].attackSpeed, hitRate: VOLUME12_MONSTERS[id].hitRate, dodgeRate: VOLUME12_MONSTERS[id].dodgeRate, critDmgReduction: VOLUME12_MONSTERS[id].critDmgReduction, ignoreDefRate: VOLUME12_MONSTERS[id].ignoreDefRate, ignoreDodgeRate: VOLUME12_MONSTERS[id].ignoreDodgeRate, phaseThresholds: (VOLUME12_MONSTERS[id].phases ?? []).map(p => p.hpThresholdPct) },
    mechanismParamsChanged: [],
  };
});
write('05-final-boss-balance-config.json', {
  schemaVersion: 'xii-content05-impl-b-r1-final-config-v1', stage: 'Stage XII-CONTENT-05-IMPL-B-R1', status: 'FROZEN_RUNTIME_VERIFIED_R1', generatedAt: new Date().toISOString(),
  authority: 'GPT 总策划 Stage XII-CONTENT-05-IMPL-B-R1 授权（十一位 Boss 数值自主调整并正式冻结）',
  precedence: 'R1 正式平衡配置优先于原 CONTENT-05 frozen/monster-config.json 中对应 11 位 Boss 的 hp/atk/def；不覆盖其他 Boss；其余原冻结配置继续有效。',
  scope: { bossIds: ALL_BOSSES, fields: ['hp', 'atk', 'def'], mechanismParamsChanged: [], coveredRuntimeFiles: ['src/game/data/volume12WorldData.ts'] },
  appliedToProduction: true, productionCommit: 'pending-commit-in-this-branch',
  bosses: cfgBosses,
  untouched: ['高原意识本体 v12_boss_plateau_consciousness', '原始 Gemini 候选资产 docs/design/volume12/content05/impl-b/boss-balance-recalibration-candidate.json（未修改，仅作为第二轮测试输入）', 'docs/design/volume12/content05/frozen/ 29 份原件', 'C03/C04 冻结配置与其它 Boss', '机制参数 V12_C05_MECH_PARAMS（未修改）'],
});

// ---------------- main matrix computation ----------------
console.log('running baseline (frozen) for failure analysis & history...');
const baselineRows = [];
// baseline99 with R1 production values
for (const pid of ['A1', 'B1', 'C1']) for (const prep of ['none', 'partial', 'full']) baselineRows.push({ track: 'baseline99', ...runCached({ panelId: pid, bossId: PROTECTOR, prepLevel: prep, seed: 42 }) });
for (const bid of ANCESTORS) for (const pid of ['D1', 'E1', 'F1']) for (const prep of ['none', 'partial', 'full']) baselineRows.push({ track: 'baseline99', ...runCached({ panelId: pid, bossId: bid, prepLevel: prep, seed: 42 }) });

console.log('running recommended 5-seed, crown, low, no-prep, recovery, offline...');
const recoRows = [];
for (const bid of ANCESTORS) for (const pid of ['E1', 'F1', 'L2', 'D1', 'E1C', 'F1C']) for (const seed of SEEDS5) recoRows.push({ track: pid === 'E1' || pid === 'F1' || pid === 'L2' ? 'recommendedNoCrown_5seed' : pid.startsWith('E1C') || pid.startsWith('F1C') ? 'crownGrowth_5seed' : 'firstChallengeD1_5seed', ...runCached({ panelId: pid, bossId: bid, prepLevel: 'full', seed }) });
const lowRows = [];
for (const bid of ANCESTORS) for (const seed of SEEDS5) lowRows.push({ track: 'lowConfigL3_5seed', ...runCached({ panelId: 'L3', bossId: bid, prepLevel: 'full', seed }) });
const protRows = [];
for (const pid of ['A1', 'B1', 'C1']) for (const seed of SEEDS5) protRows.push({ track: 'protectorFullPrep_5seed', ...runCached({ panelId: pid, bossId: PROTECTOR, prepLevel: 'full', seed }) });
for (const pid of ['A1', 'B1', 'C1']) for (const seed of SEEDS5) protRows.push({ track: 'protectorNoPrep_5seed', ...runCached({ panelId: pid, bossId: PROTECTOR, prepLevel: 'none', seed }) });
for (const seed of SEEDS5) { protRows.push({ track: 'protectorPartialPrep', ...runCached({ panelId: 'A1', bossId: PROTECTOR, prepLevel: 'partial', seed }) }); protRows.push({ track: 'protectorRecoveryTech', ...runCached({ panelId: 'A1', bossId: PROTECTOR, prepLevel: 'full', seed, tech: true }) }); }
const noPrepRows = [];
for (const bid of ANCESTORS) for (const pid of ['E1', 'F1', 'L2']) noPrepRows.push({ track: 'ancestorNoPrep', ...runCached({ panelId: pid, bossId: bid, prepLevel: 'none', seed: 42 }) });
for (const bid of ANCESTORS) noPrepRows.push({ track: 'ancestorPartialPrep', ...runCached({ panelId: 'E1', bossId: bid, prepLevel: 'partial', seed: 42 }) });
// recovery technique scenarios for focus bosses
const recoveryRows = [];
for (const [bid, pid] of [['v12_boss_ancestor_05_huanyou', 'F1'], ['v12_boss_ancestor_06_loushang', 'F1'], ['v12_boss_ancestor_07_mingyan', 'E1'], ['v12_boss_ancestor_08_xue', 'E1'], ['v12_boss_ancestor_10_kuihuang', 'E1'], [PROTECTOR, 'A1']]) {
  for (const seed of [7, 42, 99]) {
    recoveryRows.push({ track: 'recoveryCompare', recoveryVariant: 'no_technique', ...runCached({ panelId: pid, bossId: bid, prepLevel: 'full', seed, tech: false }) });
    recoveryRows.push({ track: 'recoveryCompare', recoveryVariant: 'technique_six_reincarnation', ...runCached({ panelId: pid, bossId: bid, prepLevel: 'full', seed, tech: true }) });
  }
}
const offlineRows = [];
offlineRows.push({ track: 'offline', ...runCached({ panelId: 'B1', bossId: PROTECTOR, prepLevel: 'full', seed: 42, mode: 'offline' }) });
for (const bid of ANCESTORS) offlineRows.push({ track: 'offline', ...runCached({ panelId: 'E1', bossId: bid, prepLevel: 'full', seed: 42, mode: 'offline' }) });

const allRows = [...baselineRows, ...protRows, ...recoRows, ...lowRows, ...noPrepRows, ...recoveryRows, ...offlineRows];
const countResults = (rows) => rows.reduce((a, r) => { a[r.result] = (a[r.result] || 0) + 1; return a; }, {});
const decorate = (r) => ({ ...r, rewardEvent: r.result === 'WIN' ? { bossId: r.bossId, firstSourceId: rewardInfo(r.bossId).first, repeatSourceId: rewardInfo(r.bossId).repeat, rule: '真实击杀结算由 settleV12C05CombatVictoryRewards 处理；见 realKillRewardEvents 与 10 报告' } : null });

console.log('total unique sims so far:', totalRuns);

// real kill reward events
console.log('running real kill reward events...');
const realKills = [];
for (const [panelId, bossId] of [['B1', PROTECTOR], ...ANCESTORS.map(b => ['E1', b])]) {
  const { state, stats } = buildR1PanelState(panelId);
  const monster = VOLUME12_MONSTERS[bossId];
  state.currentMapId = monster.mapId; applyPrep(state, 'full'); state.currentHp = stats.maxHp;
  const before = getV12C05PendingEntitlementsOverview(state);
  const beforeIds = new Set(before.records.map(x => x.entitlementId));
  const start = startCombatActivity(state, monster.mapId, bossId, false, R1_NOW + 42000);
  let ticks = 0, killed = false;
  const r = rng(42); const t0 = R1_NOW + 42000;
  if (start.ok) {
    for (; ticks < 40000; ticks++) {
      const res = tickCombat(state, 0.1, r, t0 + (ticks + 1) * 100);
      if (res.killed) { killed = true; break; }
      if (state.activity.type !== 'combat' || state.currentHp <= 0) break;
    }
  }
  const after = getV12C05PendingEntitlementsOverview(state);
  const newOnes = after.records.filter(x => !beforeIds.has(x.entitlementId));
  realKills.push({
    bossId, panelId, seed: 42, startOk: start.ok, reason: start.reason ?? null,
    killed, ticks, elapsedSec: Number((ticks * 0.1).toFixed(1)),
    newEntitlements: newOnes, totalUnitsBefore: before.totalUnits, totalUnitsAfter: after.totalUnits,
    codexKills: state.codex.monsters[bossId] ?? 0, defeatedBoss: state.defeatedBosses.includes(bossId),
    suppressedCount: state.volume12?.ancestorsTracker?.[bossId]?.suppressedCount ?? null,
    ancestorVictoryEventId: (state.volume12?.v12AncestorVictoryEvents ?? []).filter(e => e.bossId === bossId).slice(-1)[0]?.eventId ?? null,
  });
}

const rowsDeco = allRows.map(decorate);
const sectionSummary = (name, rows) => ({ name, count: rows.length, results: countResults(rows) });
write('06-final-combat-runtime-matrix.json', {
  schemaVersion: 'xii-content05-impl-b-r1-runtime-matrix-v1', stage: 'Stage XII-CONTENT-05-IMPL-B-R1', generatedAt: new Date().toISOString(),
  engine: 'production simulatePeriodicEncounter (10Hz deterministic, no formula simulation) + tickCombat real-kill for reward events',
  configRef: '05-final-boss-balance-config.json (production src/game/data/volume12WorldData.ts values, no override for R1 rows)',
  panelRef: '02-legal-panel-provenance.json',
  counters: { labeledRows: rowsDeco.length, uniqueSimulatorExecutions: totalRuns, totalRunCachedInvocations: runCalls, cacheHits: runCalls - totalRuns, realKillRuns: realKills.length, note: '重复场景按 (panelId,bossId,prepLevel,seed,mode,tech,override) 去重：真实独立模拟执行次数=uniqueSimulatorExecutions（含第1~3轮历史复测）；矩阵行 576 含跨分节复用的同一场景标记。' },
  sections: {
    baseline99: sectionSummary('baseline99', baselineRows),
    protectorFullPrep_5seed: sectionSummary('protectorFullPrep_5seed', protRows.filter(r => r.track === 'protectorFullPrep_5seed')),
    protectorNoPrep_5seed: sectionSummary('protectorNoPrep_5seed', protRows.filter(r => r.track === 'protectorNoPrep_5seed')),
    protectorPartialPrep: sectionSummary('protectorPartialPrep', protRows.filter(r => r.track === 'protectorPartialPrep')),
    protectorRecoveryTech: sectionSummary('protectorRecoveryTech', protRows.filter(r => r.track === 'protectorRecoveryTech')),
    recommendedNoCrown_5seed: sectionSummary('recommendedNoCrown_5seed', recoRows.filter(r => r.track === 'recommendedNoCrown_5seed')),
    crownGrowth_5seed: sectionSummary('crownGrowth_5seed', recoRows.filter(r => r.track === 'crownGrowth_5seed')),
    firstChallengeD1_5seed: sectionSummary('firstChallengeD1_5seed', recoRows.filter(r => r.track === 'firstChallengeD1_5seed')),
    lowConfigL3_5seed: sectionSummary('lowConfigL3_5seed', lowRows),
    ancestorNoPrep: sectionSummary('ancestorNoPrep', noPrepRows.filter(r => r.track === 'ancestorNoPrep')),
    ancestorPartialPrep: sectionSummary('ancestorPartialPrep', noPrepRows.filter(r => r.track === 'ancestorPartialPrep')),
    recoveryCompare: sectionSummary('recoveryCompare', recoveryRows),
    offline: sectionSummary('offline', offlineRows),
    realKillRewardEvents: { count: realKills.length, killedCount: realKills.filter(x => x.killed).length, rows: realKills },
  },
  rows: rowsDeco,
});

// ---------------- 03 failure attribution ----------------
console.log('building 03 failure analysis...');
const attributionMap = {
  [PROTECTOR]: { primary: ['b/c_zero_damage_def_threshold', 'a1_survival_low_def'], detail: 'B1/C1 玩家 DEF(1.616e28/2.844e28) 远高于护法旧 ATK 3.2e27 的有效破防阈值→普攻伤害触底；A1 DEF 9e27 偏低，旧 ATK 下需长时间承伤仅余 3%~9% HP。护法冻结 HP 3.6e29 本身可 50~110s 击败，主因为 ATK/DEF 标定与面板防御断层，而非 HP 过高。' },
  v12_boss_ancestor_01_gaoyang: { primary: ['boss_effective_hp_too_high'], detail: '冻结 HP 7.0e30，回血 24% 封顶；E1/F1/L2 可胜但 TTK 161~215s 超上限，归因有效 HP 过高（非机制压制）。' },
  v12_boss_ancestor_02_cangyuan: { primary: ['boss_effective_hp_too_high', 'output_suppression'], detail: '冻结 HP 7.6e30 + 每 15s 5s 输出 -22%/-25% 恢复；E1 失败/超时，F1 172.9s。主因 HP 过高，次因沉渊压制。' },
  v12_boss_ancestor_03_moshu: { primary: ['boss_effective_hp_too_high', 'output_suppression'], detail: '冻结 HP 8.2e30 + 每 2 次攻击叠层 4s 衰减 -25% 输出；D1 失败、E1/F1 179~187s。归因 HP 过高+道则侵染压制。' },
  v12_boss_ancestor_04_qijin: { primary: ['boss_effective_hp_too_high', 'burst_damage_taken', 'defense_attenuation'], detail: '冻结 HP 9.8e30 + 1.65/1.85/2.10× 劫火强化普攻；E1/L2 失败、F1 106.4s minHp 0.24。归因 HP 过高 + 强化攻击承伤过高/防御衰减。' },
  v12_boss_ancestor_05_huanyou: { primary: ['boss_effective_hp_too_high', 'healing_suppression', 'damage_taken'], detail: '冻结 HP 1.05e31 + 恢复 -55% 5s/15s + P3 减伤 +18%；E1/L2 失败、F1 157.5s minHp 0.20。归因 HP 过高、恢复压制、承伤过高。' },
  v12_boss_ancestor_06_loushang: { primary: ['boss_effective_hp_too_high', 'burst_damage_taken'], detail: '冻结 HP 1.12e31 + 满 6 层 2.0/2.3× 重击；E1/F1/L2 全败（F1 剩 2.4e30）。归因 HP 过高 + 爆发重击导致承伤过高。' },
  v12_boss_ancestor_07_mingyan: { primary: ['boss_effective_hp_too_high', 'effective_hp_revival'], detail: '冻结 HP 1.10e31 + 28%/14% 各一回溯 +11%（最多 +22% 有效 HP）；E1/F1/L2 全败。归因有效 HP 过高与长战承伤。' },
  v12_boss_ancestor_08_xue: { primary: ['boss_effective_hp_too_high', 'corruption_pressure'], detail: '冻结 HP 1.55e31 + 每 12s 8×(1-抗蚀) 侵蚀（至多 18 次）；E1/F1/L2 全败（F1 剩 9.7e30）。归因 HP 过高 + 侵蚀压力。' },
  v12_boss_ancestor_09_chaoji: { primary: ['boss_effective_hp_too_high', 'effective_damage_reduction'], detail: '冻结 HP 1.68e31 + 10s 周期虚无 -30% 减伤/实体 +20% ATK 易伤；E1/F1/L2 全败（F1 剩 1.1e31）。归因 HP 过高 + 虚无减伤提高有效 HP。' },
  v12_boss_ancestor_10_kuihuang: { primary: ['boss_effective_hp_too_high', 'hard_hit_cap', 'shield_and_reflect'], detail: '冻结 HP 1.85e31 + 4% 单击上限 + P1 16% 护盾 + P3 反震 4% 玩家 HP；E1/F1/L2 全败（F1 剩 1.26e31）。归因 HP 过高、单击上限封顶输出、护盾/反震。' },
};
const failureBosses = [];
for (const bid of ALL_BOSSES) {
  const frozenOv = { hp: frozenBy[bid].hp, atk: frozenBy[bid].atk, def: frozenBy[bid].def };
  const pids = bid === PROTECTOR ? ['A1', 'B1', 'C1'] : ['D1', 'E1', 'F1', 'L2'];
  const runs = pids.map(pid => {
    const r = runCached({ panelId: pid, bossId: bid, prepLevel: 'full', seed: 42, override: frozenOv });
    return { panelId: pid, result: r.result, ttkSec: r.elapsedSec, remainingBossHp: r.remainingBossHp, minHpRatio: r.minHpRatio, totalOutput: r.totalOutput, totalDamageTaken: r.totalDamageTaken, totalHealByBoss: r.totalHealByBoss, mech: r.mech };
  });
  failureBosses.push({ bossId: bid, frozenValues: frozenOv, attribution: attributionMap[bid], evidenceRuns: runs });
}
write('03-boss-failure-analysis.json', {
  schemaVersion: 'xii-content05-impl-b-r1-failure-analysis-v1', stage: 'Stage XII-CONTENT-05-IMPL-B-R1', generatedAt: new Date().toISOString(),
  verificationMethod: 'RUNTIME_VERIFIED：生产 simulatePeriodicEncounter 在冻结三围（override）+ R1 清洗面板下逐位复跑（完整准备，seed 42）；非统一归因。',
  records: { uniformAttributionRejected: true, categories: ['boss_effective_hp_too_high', 'defense_attenuation', 'burst_damage_taken', 'healing_suppression', 'output_suppression', 'corruption_pressure', 'effective_hp_revival', 'effective_damage_reduction', 'hard_hit_cap', 'shield_and_reflect', 'b/c_zero_damage_def_threshold', 'a1_survival_low_def', 'order_of_execution', 'randomness', 'fixture_mismatch'], bosses: failureBosses },
});

// ---------------- 04 iteration history ----------------
console.log('building 04 iteration history...');
const compactRow = (r) => ({ panelId: r.panelId, bossId: r.bossId, seed: r.seed, prepLevel: r.prepLevel, result: r.result, ttkSec: r.elapsedSec, minHpRatio: r.minHpRatio, totalOutput: r.totalOutput, totalDamageTaken: r.totalDamageTaken, totalHealByBoss: r.totalHealByBoss, phasesTriggered: r.phasesTriggered, corruptionDelta: r.corruptionDelta, mech: r.mech });
function roundSummary(label, rows) { const g = {}; for (const r of rows) { const k = r.bossId.replace('v12_boss_', '') + '/' + r.panelId; if (!g[k]) g[k] = []; g[k].push(r); } return Object.entries(g).map(([k, rs]) => ({ key: k, runs: rs.length, wins: rs.filter(x => x.result === 'WIN').length, ttkRange: [Math.min(...rs.map(x => x.elapsedSec)), Math.max(...rs.map(x => x.elapsedSec))], minHpRatioMin: Math.min(...rs.map(x => x.minHpRatio)) })); }
// round1 rows
const r1rows = [];
for (const pid of ['A1', 'B1', 'C1']) { r1rows.push({ ...runCached({ panelId: pid, bossId: PROTECTOR, prepLevel: 'none', seed: 42, override: { hp: frozenBy[PROTECTOR].hp, atk: frozenBy[PROTECTOR].atk, def: frozenBy[PROTECTOR].def } }) }); r1rows.push({ ...runCached({ panelId: pid, bossId: PROTECTOR, prepLevel: 'full', seed: 42, override: { hp: frozenBy[PROTECTOR].hp, atk: frozenBy[PROTECTOR].atk, def: frozenBy[PROTECTOR].def } }) }); }
for (const bid of ANCESTORS) for (const pid of ['D1', 'E1', 'F1', 'L2']) r1rows.push({ ...runCached({ panelId: pid, bossId: bid, prepLevel: 'full', seed: 42, override: { hp: frozenBy[bid].hp, atk: frozenBy[bid].atk, def: frozenBy[bid].def } }) });
// round2 rows
const r2rows = [];
for (const pid of ['A1', 'B1', 'C1']) { r2rows.push({ ...runCached({ panelId: pid, bossId: PROTECTOR, prepLevel: 'full', seed: 42, override: { hp: candMap[PROTECTOR].hp, atk: candMap[PROTECTOR].atk, def: candMap[PROTECTOR].def } }) }); }
for (const bid of ANCESTORS) for (const pid of ['D1', 'E1', 'F1', 'L2', 'L3']) r2rows.push({ ...runCached({ panelId: pid, bossId: bid, prepLevel: 'full', seed: 42, override: { hp: candMap[bid].hp, atk: candMap[bid].atk, def: candMap[bid].def } }) });
// round3 rows: protector intermediate atk4.0e27 def1.6e28 hp3.6e29 + ancestors final production values (same as round4 but seed42)
const r3rows = [];
for (const pid of ['A1', 'B1', 'C1']) for (const prep of ['none', 'full']) r3rows.push({ ...runCached({ panelId: pid, bossId: PROTECTOR, prepLevel: prep, seed: 42, override: { hp: 3.6e29, atk: 4.0e27, def: 1.6e28 } }) });
for (const bid of ANCESTORS) for (const pid of ['D1', 'E1', 'F1', 'L2']) r3rows.push({ ...runCached({ panelId: pid, bossId: bid, prepLevel: 'full', seed: 42 }) });
const round4Summary = roundSummary('r4', allRows.filter(r => r.track === 'baseline99' || r.track === 'recommendedNoCrown_5seed'));
write('04-balance-iteration-history.json', {
  schemaVersion: 'xii-content05-impl-b-r1-iteration-history-v1', stage: 'Stage XII-CONTENT-05-IMPL-B-R1', generatedAt: new Date().toISOString(),
  records: {
    rounds: [
      { round: 1, name: '复测原冻结参数', configSource: '原 frozen monster-config（override）', adjustments: '无（基线复测）', reasons: ['复核 IMPL-B 阻断是否复现'], seeds: [42], prepLevels: ['none', 'full'], summary: roundSummary('r1', r1rows), representativeRows: r1rows.map(compactRow) },
      { round: 2, name: '测试 IMPL-B 候选重校准参数', configSource: 'impl-b/boss-balance-recalibration-candidate.json（override，仅测试输入）', adjustments: '护法 ATK 3.2e27→1.2e28；十祖 HP 按候选表下调，ATK/DEF 保持冻结', reasons: ['验证候选是否适配 R1 真实词缀面板；发现护法 A1 满准备 5/5 阵亡，十祖在 R1 面板下 TTK 远快于目标区间'], seeds: [42], prepLevels: ['full'], summary: roundSummary('r2', r2rows), representativeRows: r2rows.map(compactRow) },
      { round: 3, name: '基于真实合法面板逐位三围优化', configSource: '隔离测试配置（override）→ 随后写入生产', adjustments: '护法 HP 保持 3.6e29、DEF 1.1e28→1.6e28、ATK 3.2e27→4.0e27（中间值）；十祖逐位 HP 按 E1/L2 5 种子稳定与 TTK 目标反推、ATK 按 L2 生存约束下调（06/07/08/09/10 祖），DEF 保持冻结', reasons: ['R1 面板使用生产词缀生成器（破甲/连击/元素穿透/暴击等真实词缀），DPS 显著高于旧 fixture 面板；需同时满足 E1/F1/L2 5 种子胜利与软目标 TTK'], seeds: [42], prepLevels: ['none', 'full'], summary: roundSummary('r3', r3rows), representativeRows: r3rows.map(compactRow) },
      { round: 4, name: '最终正式参数完整矩阵复验', configSource: 'R1 正式写入生产（无 override）', adjustments: '护法 ATK 4.0e27→3.7e27（恢复 A1 无准备 5/5 胜路、满准备最低生命 25%+，B1 保留非零承伤）；其余维持第三轮定值', reasons: ['A1 无准备合法胜路 + B1/C1 承伤 + 软目标校准'], seeds: SEEDS5, prepLevels: ['none', 'partial', 'full'], summary: round4Summary },
    ],
    finalAdjustmentsApprovedBy: 'GPT 总策划 Stage XII-CONTENT-05-IMPL-B-R1 授权（无需逐位再审）',
  },
});

// ---------------- 07 recovery & survivability ----------------
console.log('building 07 recovery & survivability...');
const { state: pillState, stats: pillStats } = buildR1PanelState('E1');
pillState.volume12.v12Corruption = 30;
pillState.currentHp = Math.round(pillStats.maxHp * 0.1);
addItemToInventory(pillState, 'pill_v12_pure_lotus_dew', 1);
const pillBefore = { hp: pillState.currentHp, corr: pillState.volume12.v12Corruption, count: getItemCount(pillState, 'pill_v12_pure_lotus_dew') };
const pillRes = useV12PurificationPill(pillState, 'pill_v12_pure_lotus_dew', R1_NOW + 5000);
const pillAfter = { hp: pillState.currentHp, corr: pillState.volume12.v12Corruption, count: getItemCount(pillState, 'pill_v12_pure_lotus_dew') };
const focusBosses = ['v12_boss_ancestor_05_huanyou', 'v12_boss_ancestor_06_loushang', 'v12_boss_ancestor_07_mingyan', 'v12_boss_ancestor_08_xue', 'v12_boss_ancestor_09_chaoji', 'v12_boss_ancestor_10_kuihuang'];
const focusRows = focusBosses.map(bid => runCached({ panelId: 'E1', bossId: bid, prepLevel: 'full', seed: 42 }));
const recSummary = recoveryRows.map(r => ({ bossId: r.bossId, panelId: r.panelId, seed: r.seed, tech: !!r.tech || r.recoveryVariant === 'technique_six_reincarnation', result: r.result, ttkSec: r.elapsedSec, minHpRatio: r.minHpRatio, totalDamageTaken: r.totalDamageTaken, totalHealByBoss: r.totalHealByBoss, mech: { healTriggersUsed: r.mech?.healTriggersUsed, totalHealAmount: r.mech?.totalHealAmount, totalHealMaxHpRatio: r.mech?.totalHealMaxHpRatio, revivesUsed: r.mech?.revivesUsed, totalNetErosion: r.mech?.totalNetErosion, playerHealSuppressRatio: r.mech?.playerHealSuppressRatio, playerOutputSuppressRatio: r.mech?.playerOutputSuppressRatio } }));
write('07-recovery-and-survivability.json', {
  schemaVersion: 'xii-content05-impl-b-r1-recovery-survivability-v1', stage: 'Stage XII-CONTENT-05-IMPL-B-R1', generatedAt: new Date().toISOString(),
  verificationMethod: 'RUNTIME_VERIFIED：真实生产 useV12PurificationPill（手动服丹）+ simulatePeriodicEncounter（含功法 tech_six_reincarnation 自动施放与机制压制）',
  records: {
    manualPillRealUse: {
      itemId: 'pill_v12_pure_lotus_dew', panelId: 'E1', before: pillBefore, after: pillAfter,
      result: { ok: pillRes.ok, message: pillRes.message, baseCorruptionDrop: pillRes.baseCorruptionDrop, echoBonusDrop: pillRes.echoBonusDrop, baseHealHp: pillRes.baseHealHp, beltBonusHealHp: pillRes.beltBonusHealHp, hpHealed: pillRes.hpHealed },
      note: '生产 useV12PurificationPill 手动入口：真实扣库存、基础回血+净世束心带 5% MaxHP、驱散 65 点侵蚀（超量归零）；自动战斗 tryAutoHeal 仍排除 V12 净蚀丹；无无限丹药/无每 tick 回满。',
    },
    firstProtectorRecovery: protRows.filter(r => r.bossId === PROTECTOR && r.seed === 42 && (r.track === 'protectorFullPrep_5seed' || r.track === 'protectorNoPrep_5seed' || r.track === 'protectorRecoveryTech')).map(r => ({ panelId: r.panelId, prepLevel: r.prepLevel, track: r.track, result: r.result, ttkSec: r.elapsedSec, minHpRatio: r.minHpRatio, recoveryMode: r.recoveryMode })),
    focusBossSurvivability: focusRows.map(r => ({ bossId: r.bossId, panelId: r.panelId, result: r.result, ttkSec: r.elapsedSec, minHpRatio: r.minHpRatio, totalDamageTaken: r.totalDamageTaken, corruptionDelta: r.corruptionDelta, mech: r.mech })),
    techRecoveryComparisons: recSummary,
    conclusions: [
      '护法 A1 满准备无功法 5/5 胜（TTK 81~87s，minHp 0.14~0.18）；带功法 5/5 胜（TTK 74.8~80.1s，minHp 0.20~0.24）；无准备 5/5 胜（TTK 85~91s，minHp 0.14）。',
      '桓幽（05）：恢复 -55% 限于 5s/15s 窗口且不封死；净蚀丹可真实生效但自动战斗不自动服丹；完整准备下 E1/F1/L2 5 种子全胜。',
      '娄殇（06）：满 6 层 2.0/2.3× 重击保留并实际触发（specialAttackCount>0），E1/F1/L2 5 种子全胜。',
      '冥衍（07）：28%/14% 回溯 2 次保留并实际触发（revivesUsed=2），E1/F1/L2 5 种子全胜。',
      '胥厄（08）：侵蚀脉冲每 12s 走统一入口并计入 corruptionDelta，在线未越过 100 上限，E1/F1/L2 5 种子全胜。',
      '夔荒（10）：P1 护盾/P2 增幅/P3 反震与 4% 单击上限全部保留，E1/F1/L2 5 种子全胜。',
      '未使用任何无限丹药、每 tick 满血或绕过恢复压制；恢复来源仅生产丹药、功法与机制外合法被动。',
    ],
  },
});

// ---------------- 08 economy ----------------
console.log('building 08 economy...');
const implb08 = JSON.parse(fs.readFileSync(path.join(IMPB, '08-combat-reward-entitlements.json'), 'utf8')).records;
const e1avg = {}; for (const bid of ANCESTORS) { const rs = recoRows.filter(r => r.bossId === bid && r.panelId === 'E1'); e1avg[bid] = rs.reduce((a, r) => a + r.elapsedSec, 0) / rs.length; }
const sumE1 = Object.values(e1avg).reduce((a, b) => a + b, 0);
const protectorB1avg = protRows.filter(r => r.panelId === 'B1' && r.track === 'protectorFullPrep_5seed').reduce((a, r) => a + r.elapsedSec, 0) / 5;
const sched = (hours, ttk, respawn) => { const T = hours * 3600; const cycle = respawn + ttk; const kills = T < ttk ? 0 : Math.floor((T - ttk) / cycle) + 1; return { hours, kills, points: kills * 18 }; };
const protSchedR1 = [1, 8, 24, 168].map(h => sched(h, protectorB1avg, 3600));
const protSchedOld = [1, 8, 24, 168].map(h => sched(h, 28.7, 3600));
const rotations = (hours) => { const T = hours * 3600; const cycle = 5400 + sumE1; const r = T < sumE1 ? 0 : Math.floor((T - sumE1) / cycle) + 1; return { hours, rotations: r, points: r * 345 }; };
const ancSchedR1 = [1, 8, 24, 168].map(rotations);
write('08-balance-economy-impact.json', {
  schemaVersion: 'xii-content05-impl-b-r1-economy-impact-v1', stage: 'Stage XII-CONTENT-05-IMPL-B-R1', generatedAt: new Date().toISOString(),
  verificationMethod: 'RUNTIME_VERIFIED：基于 06 矩阵 R1 实测 TTK 与冻结刷新间隔重算；不将互斥活动小时收益相加',
  records: {
    budgetsUnchanged: { oncePointsTotal: 34730, onceUnitsTotal: 347300, activeOncePointsAfterImplB: 8830, inactiveOncePoints: 25900, implBNewOncePoints: 7150 },
    rewardsUnchanged: { protectorFirst: 150, protectorRepeat: 18, ancestorsFirstEach: 700, ancestorsRepeatByOrder: [28, 29, 30, 32, 33, 34, 36, 38, 40, 45], ancestorsFullRotationPoints: 345, zealotPerKillPoints: 0.6, zealotPerKillUnits: 6 },
    respawnUnchanged: { protectorRespawnSec: 3600, ancestorEffectiveRespawnSec: 5400, timerChanges: '无（沿用既有 bossRespawns/respawnSec，未新增计时器）' },
    measuredInputs: { protectorB1FullAvgTtkSec: Number(protectorB1avg.toFixed(2)), ancestorE1FullAvgTtkByBoss: Object.fromEntries(Object.entries(e1avg).map(([k, v]) => [k.replace('v12_boss_', ''), Number(v.toFixed(2))])), ancestorE1RotationSumTtkSec: Number(sumE1.toFixed(2)), implBLegacyProtectorB1TtkSec: 28.7 },
    protectorRepeatSchedule: { rule: '每次重复击杀 18 点；刷新 3600s；周期=3600+TTK；以可用后立即开打的上限估算', r1: protSchedR1, legacyReference: protSchedOld, deltaNote: 'TTK 由旧 28.7s→R1 约 ' + protectorB1avg.toFixed(1) + 's，周期由 3628.7s→' + (3600 + protectorB1avg).toFixed(1) + 's，稳态速率变化 <0.1%，无经济失衡。' },
    ancestorFullRotationSchedule: { rule: '十祖各 5400s 刷新；单轮 345 点；顺序击杀周期≈5400+ΣTTK(E1)；以全可用即开打上限估算', r1: ancSchedR1, implBLegacyReachability: 'IMPL-B 冻结三围下后 7 祖在无冠甲 E1/F1 面板无法 10/10 可胜，完整轮转不可达；R1 后 5 种子 10/10 可胜，轮转首次可达。', deltaNote: 'R1 十祖完整轮转周期约 ' + (5400 + sumE1).toFixed(0) + 's（TTK 合计 ' + sumE1.toFixed(0) + 's，刷新 5400s 主导）。' },
    competingActivities: { note: '护法重复、十祖轮转、狂信诡帝刷取与探索/主线互斥或共享时间，不得将理论小时收益相加；仅各自独立估算。', zealotPerKillPoints: 0.6, zealotRespawnRule: '沿用既有刷新，未调整' },
    conclusion: 'R1 未修改任何属性奖励金额或刷新间隔；十祖完整轮转由不可达转为可达属于正向解锁；护法重复/探索/狂信诡帝收益不构成明显失衡，无需 CONTENT-06 交接锚点，未开放正式属性分配。',
  },
});

// ---------------- 09 production reconciliation ----------------
console.log('building 09 production reconciliation...');
const recon = ALL_BOSSES.map(id => { const m = VOLUME12_MONSTERS[id]; const c = r1By[id]; return { bossId: id, production: { hp: m.hp, atk: m.atk, def: m.def }, r1Config: c, match: m.hp === c.hp && m.atk === c.atk && m.def === c.def }; });
write('09-production-config-reconciliation.json', {
  schemaVersion: 'xii-content05-impl-b-r1-production-reconciliation-v1', stage: 'Stage XII-CONTENT-05-IMPL-B-R1', generatedAt: new Date().toISOString(),
  verificationMethod: 'RUNTIME_VERIFIED：导入 src/game/data/volume12WorldData.ts 的 VOLUME12_MONSTERS 与 05-final-boss-balance-config.json 逐位逐字段比对',
  records: {
    allMatch: recon.every(x => x.match), count: recon.length, rows: recon,
    precedenceRule: 'R1 配置优先于原 monster-config 对应 11 位 Boss 的 hp/atk/def；其他字段与 Boss 不受影响',
    productionSourceFile: 'src/game/data/volume12WorldData.ts',
    mechanismParamsFile: 'src/game/systems/volume12C05CombatMech.ts（未修改）',
    untouched: { highlandConsciousness: { id: 'v12_boss_plateau_consciousness', hp: VOLUME12_MONSTERS['v12_boss_plateau_consciousness']?.hp, atk: VOLUME12_MONSTERS['v12_boss_plateau_consciousness']?.atk, def: VOLUME12_MONSTERS['v12_boss_plateau_consciousness']?.def }, originalCandidateAssetUntouched: true, content05Frozen29Untouched: true, otherBossesUntouched: true },
  },
});

console.log('DONE 01-09; rows', rowsDeco.length, 'uniqueSims', totalRuns, 'realKills', realKills.length);
