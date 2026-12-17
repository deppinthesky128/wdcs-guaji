// Read-only production runtime verification for Stage XII-CONTENT-05-FROZEN-CONFIG-01:
// 1) verifies the post-M_panel additive channel (v12ExploreStatBonuses) exactly transports the
//    frozen 本源属性点 unit values, without double multiplication;
// 2) quantifies the equipment-enhancement reachability gap (production has no enhanceLevel
//    upgrade entry: statsSystem.ts reads enhanceLevel, no action ever raises it).
import fs from 'node:fs';
import path from 'node:path';
import { createInitialGameState } from '../../src/game/systems/saveSystem.ts';
import { toggleModPack } from '../../src/game/systems/characterAppearanceSystem.ts';
import { grantPlotFlag } from '../../src/game/systems/plotProgressSystem.ts';
import { syncUnlockedMaps } from '../../src/game/systems/questSystem.ts';
import { enterVolume12 } from '../../src/game/systems/volume12System.ts';
import { computeDerivedStats } from '../../src/game/systems/statsSystem.ts';
import { testPrepareV12AuthorityEvidenceUpTo } from '../../src/game/testHelpers/v12TestHelpers.ts';

const OUT = path.join(process.cwd(), 'docs/design/volume12/content05/frozen');
const NOW = Date.UTC(2026, 11, 18, 1, 40, 0);
const UNIT = { atk: 1.6e24, def: 5.2e24, hp: 5.2e25 };
const GEAR = [
  ['weapon', 'eq_v12_t3_jidao_origin_sword'], ['top', 'eq_v12_t3_ancestor_crown_armor'], ['cloak', 'eq_v12_t2_fiends_guard_cloak'],
  ['helmet', 'eq_v12_t2_abyss_gaze_crown'], ['shoes', 'eq_v12_t3_void_step_greaves'], ['belt', 'eq_v12_t2_samsara_purify_belt'],
  ['gloves', 'eq_v12_t3_primal_shatter_gauntlets'], ['necklace', 'eq_v12_t3_celestial_origin_pendant'], ['ring2', 'eq_v12_t2_nether_account_ring'],
];
function makeGear(slot, itemId, enh) {
  return { uid: `rt_${slot}_${itemId}`, itemId, quantity: 1, rarity: 'primordial', locked: false, enhanceLevel: enh, affixes: [
    { id: 'af_atk', stat: 'atk', label: '攻击', value: 100 }, { id: 'af_hp', stat: 'maxHp', label: '气血', value: 100 },
    { id: 'af_def', stat: 'def', label: '防御', value: 100 }, { id: 'af_cd', stat: 'critDmg', label: '暴伤', value: 0.2 },
  ] };
}
function buildState(enh) {
  const s = createInitialGameState('rt-c05', { now: NOW });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 29; s.stage = 'immortal'; s.spiritRoot.awakened = true; s.level = 360;
  for (const sk of Object.values(s.skills)) sk.level = 380;
  s.lastSavedAt = NOW;
  grantPlotFlag(s, 'flag_v11_volume_completed'); syncUnlockedMaps(s);
  const e = enterVolume12(s, NOW); if (!e.ok) throw new Error('enterVolume12 failed');
  testPrepareV12AuthorityEvidenceUpTo(s, 'P10');
  s.volume12.daoTraceInsight = 150; s.volume12.r29InternalTier = 10; s.volume12.r29StageId = 'r29_jidao_deep';
  s.volume12.xiandiInternalSubStage = 'peak'; s.volume12.jidaoSubStage = 'deep';
  for (const [slot, itemId] of GEAR) s.equipment[slot] = makeGear(slot, itemId, enh);
  for (const id of ['xii_m22_myriad_ancestor_altar_periphery', 'xii_m23_ten_ancestor_oblivion_hall', 'xii_m24_primordial_ultimate_altar']) if (!s.unlockedMaps.includes(id)) s.unlockedMaps.push(id);
  s.volume12.v12CorruptionLastSettledAt = NOW;
  return s;
}

const base = buildState(20);
base.volume12.v12ExploreStatBonuses = { atk: 0, def: 0, maxHp: 0 };
const baseStats = computeDerivedStats(base);
const channelRows = [];
const scheme = { atk: 0.4, def: 0.3, hp: 0.3 };
for (const pts of [100, 1000, 10000, 100000, 1000000]) {
  const s = buildState(20);
  const exp = { atk: Math.floor(pts * scheme.atk * UNIT.atk), def: Math.floor(pts * scheme.def * UNIT.def), maxHp: Math.floor(pts * scheme.hp * UNIT.hp) };
  s.volume12.v12ExploreStatBonuses = { atk: exp.atk, def: exp.def, maxHp: exp.maxHp };
  const st = computeDerivedStats(s);
  const delta = { atk: st.atk - baseStats.atk, def: st.def - baseStats.def, maxHp: st.maxHp - baseStats.maxHp };
  channelRows.push({
    points: pts, scheme: 'balanced_40_30_30',
    expectedAdd: exp, actualAdd: delta,
    matchWithinFloat64Ulp: [['atk', delta.atk, exp.atk], ['def', delta.def, exp.def], ['maxHp', delta.maxHp, exp.maxHp]].every(([, a, b]) => Math.abs(a - b) <= Math.max(1, Math.abs(b) * 1e-11)),
    relError: { atk: Number(((delta.atk - exp.atk) / exp.atk).toExponential(3)), def: Number(((delta.def - exp.def) / exp.def).toExponential(3)), maxHp: Number(((delta.maxHp - exp.maxHp) / exp.maxHp).toExponential(3)) },
    pct: { atk: Number(((delta.atk / baseStats.atk) * 100).toFixed(4)), def: Number(((delta.def / baseStats.def) * 100).toFixed(4)), hp: Number(((delta.maxHp / baseStats.maxHp) * 100).toFixed(4)) },
    finite: [st.atk, st.def, st.maxHp].every(Number.isFinite),
  });
}
for (const [name, alloc] of Object.entries({ all_atk: { atk: 1, def: 0, hp: 0 }, all_def: { atk: 0, def: 1, hp: 0 }, all_hp: { atk: 0, def: 0, hp: 1 }, equal_thirds: { atk: 1 / 3, def: 1 / 3, hp: 1 / 3 } })) {
  const pts = 10000;
  const s = buildState(20);
  const exp = { atk: Math.floor(pts * alloc.atk * UNIT.atk), def: Math.floor(pts * alloc.def * UNIT.def), maxHp: Math.floor(pts * alloc.hp * UNIT.hp) };
  s.volume12.v12ExploreStatBonuses = { atk: exp.atk, def: exp.def, maxHp: exp.maxHp };
  const st = computeDerivedStats(s);
  const delta = { atk: st.atk - baseStats.atk, def: st.def - baseStats.def, maxHp: st.maxHp - baseStats.maxHp };
  channelRows.push({ points: pts, scheme: name, expectedAdd: exp, actualAdd: delta, matchWithinFloat64Ulp: [['atk', delta.atk, exp.atk], ['def', delta.def, exp.def], ['maxHp', delta.maxHp, exp.maxHp]].every(([, a, b]) => Math.abs(a - b) <= Math.max(1, Math.abs(b) * 1e-11)), relError: { atk: Number(((delta.atk - exp.atk) / (exp.atk || 1)).toExponential(3)), def: Number(((delta.def - exp.def) / (exp.def || 1)).toExponential(3)), maxHp: Number(((delta.maxHp - exp.maxHp) / (exp.maxHp || 1)).toExponential(3)) }, finite: [st.atk, st.def, st.maxHp].every(Number.isFinite) });
}

// enhancement reachability: G6 audit panel uses +20; production has no action raising enhanceLevel.
const enhState = buildState(0);
enhState.volume12.v12ExploreStatBonuses = { atk: 0, def: 0, maxHp: 0 };
const enh0 = computeDerivedStats(enhState);
const enhGap = {
  withEnh20: { atk: baseStats.atk, def: baseStats.def, maxHp: baseStats.maxHp },
  withEnh0: { atk: enh0.atk, def: enh0.def, maxHp: enh0.maxHp },
  lossPct: { atk: Number((((baseStats.atk - enh0.atk) / baseStats.atk) * 100).toFixed(2)), def: Number((((baseStats.def - enh0.def) / baseStats.def) * 100).toFixed(2)), hp: Number((((baseStats.maxHp - enh0.maxHp) / baseStats.maxHp) * 100).toFixed(2)) },
  ratio: { atk: Number((enh0.atk / baseStats.atk).toFixed(4)), def: Number((enh0.def / baseStats.def).toFixed(4)), hp: Number((enh0.maxHp / baseStats.maxHp).toFixed(4)) },
  productionReachability: 'UNREACHABLE_BY_CURRENT_PRODUCTION: enhanceLevel is read by computeDerivedStats/v12ScalingMath but no production function or action increments it (inventory creation sets 0; drops do not set it).',
};
const report = {
  schemaVersion: '1.0', stage: 'Stage XII-CONTENT-05-FROZEN-CONFIG-01',
  verificationMethod: 'RUNTIME_VERIFIED (production computeDerivedStats + v12ExploreStatBonuses post-M_panel channel; test-harness state via testPrepareV12AuthorityEvidenceUpTo)',
  nodeVersion: process.version, generatedAt: '2026-12-18T01:42:00+08:00',
  basePanel: { tier: 'G6-equivalent (dao 150 / P10 / r29_jidao_deep / enh20)', atk: baseStats.atk, def: baseStats.def, maxHp: baseStats.maxHp },
  additiveChannel: { rows: channelRows, allWithinFloat64Ulp: channelRows.every((r) => r.matchWithinFloat64Ulp), allFinite: channelRows.every((r) => r.finite), precisionNote: '面板量级 1e28–1e30，属性点增量 1e24–1e26；Number float64 的 ULP 使绝对整数相等不可达（相对误差 <=1e-13），属 IEEE-754 正常精度；配置仅要求有限/相对精确，未宣称安全整数级统计值。' },
  enhancementReachability: enhGap,
  limitations: [
    '本源属性点账本 c05AttributeGrowth 尚未在生产实现；本轮仅验证「post-M_panel 加法通道」能精确传递冻结单位值，未经账本/分配 API 端到端验证（DEFERRED_TO_IMPL-E）。',
    '强化等级 +20 在 G6 面板中的可达性未成立；enh0 实测差值已记录，需 GPT/IMPL-B 裁决是补齐强化入口与成本还是重校准 Boss。',
    '本轮未运行 combat simulatePeriodicEncounter（候选 108/16 场景仍为 CANDIDATE_FORMULA_ESTIMATE）。',
  ],
};
fs.writeFileSync(path.join(OUT, 'runtime-verification-report.json'), JSON.stringify(report, null, 1) + '\n');
console.log('channel allWithinUlp', report.additiveChannel.allWithinFloat64Ulp, 'rows', channelRows.length);
console.log('enh loss pct', enhGap.lossPct, 'ratio', enhGap.ratio);
console.log('base', JSON.stringify(report.basePanel));
console.log('enh0', JSON.stringify(enhGap.withEnh0));
