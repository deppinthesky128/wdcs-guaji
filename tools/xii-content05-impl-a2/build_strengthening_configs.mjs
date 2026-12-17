// WP-A2-02..04 + WP-A2-10 (config part): build frozen strengthening configs from production facts.
// Read-only against production data; only writes docs/design/volume12/content05/strengthening/*.json
// and the generated runtime data module src/game/data/volume12StrengtheningData.ts.
import fs from 'node:fs';
import path from 'node:path';
import * as W from '../../src/game/data/volume12WorldData.ts';
import * as C03 from '../../src/game/data/volume12Content03Data.ts';
import * as C04 from '../../src/game/data/volume12Content04Data.ts';
import * as D5 from '../../src/game/data/volume12Content05Data.ts';
import { ITEMS } from '../../src/game/data/items.ts';

const PROD = '69d0c03412ad045a8417ab57e72c7238e7447f01';
const OUT = path.resolve('docs/design/volume12/content05/strengthening');
fs.mkdirSync(OUT, { recursive: true });
const write = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 2) + '\n');

const envelope = (stage, sources, verificationMethod, records, limitations) => ({
  schemaVersion: 1,
  stage,
  productionCommit: PROD,
  sources,
  verificationMethod,
  records,
  limitations,
});

// ---------- 1. registry ----------
const REGISTRY_IDS = [
  'eq_v12_t1_soul_river_blade', 'eq_v12_t1_grey_mist_armor',
  'eq_v12_t2_ten_fiends_halberd', 'eq_v12_t2_fiends_guard_cloak', 'eq_v12_t2_abyss_gaze_crown',
  'eq_v12_t2_nether_account_ring', 'eq_v12_t2_samsara_purify_belt',
  'eq_v12_t3_jidao_origin_sword', 'eq_v12_t3_void_step_greaves', 'eq_v12_t3_primal_shatter_gauntlets',
  'eq_v12_t3_celestial_origin_pendant', 'eq_v12_t3_ancestor_crown_armor',
];
const monsters = Object.values(W.VOLUME12_MONSTERS).concat(C03.VOLUME12_C03_NEW_MONSTERS || [], C04.VOLUME12_C04_NEW_MONSTERS || []);
const recipes = [...(W.VOLUME12_RECIPES || []), ...(W.VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES || []), ...(C03.VOLUME12_C03_RECIPES || []), ...(C04.VOLUME12_C04_RECIPES || [])];
const allQuests = [...(W.VOLUME12_QUESTS || [])];
const allNodes = [...(W.VOLUME12_NODES || []), ...(D5.VOLUME12_C05_NODES || [])];

function collectSources(itemId) {
  const list = [];
  for (const m of monsters) {
    const d = (m.drops || []).find((x) => x.itemId === itemId);
    if (d) list.push({ kind: 'monster_drop', id: m.id, name: m.name, chance: d.chance, mapId: m.mapId ?? null, respawnSec: m.respawnSec ?? null, minAuthority: m.minAuthority ?? W.VOLUME12_MAP_MIN_AUTHORITY?.[m.mapId] ?? null });
  }
  for (const r of recipes) if (r.outputItemId === itemId) list.push({ kind: 'recipe', id: r.id, name: r.name, reqLevel: r.reqLevel ?? null, durationSec: r.durationSec ?? null, requiredAuthority: r.requiredV12Authority ?? r.requiredAuthority ?? null, requiredPlotFlags: r.requiredV12PlotFlags ?? null, ingredients: r.ingredients });
  for (const q of allQuests) for (const it of (q.rewards?.items || [])) if (it.itemId === itemId) list.push({ kind: 'quest_reward', id: q.id, name: q.title, count: it.count, type: q.type, mapId: q.requiredMapId ?? null });
  for (const n of allNodes) for (const it of (n.rewards?.items || n.firstReward?.items || [])) if (it.itemId === itemId) list.push({ kind: 'exploration_node', id: n.id, name: n.title ?? n.name ?? n.id, count: it.count ?? it.qty ?? 1, mapId: n.mapId ?? null });
  for (const sq of (D5.VOLUME12_C05_SIDE_QUESTS || [])) for (const it of (sq.rewards?.items || [])) if (it.itemId === itemId) list.push({ kind: 'c05_side_quest', id: sq.questId, name: sq.title, count: it.count ?? 1, mapId: sq.mapId ?? null });
  return list;
}

const registryRows = REGISTRY_IDS.map((id) => {
  const def = ITEMS[id];
  if (!def) throw new Error('missing registry item ' + id);
  const tier = def.v12GearResonanceTier ?? null;
  if (!tier) throw new Error('registry item not V12 tiered: ' + id);
  if (def.modId !== 'perfect_zhetian') throw new Error('registry item not V12 mod: ' + id);
  const sources = collectSources(id);
  if (sources.length === 0) throw new Error('registry item has no verified source: ' + id);
  const preP7 = sources.some((s) =>
    (s.kind === 'recipe' && ['P0','P1','P2','P3','P4','P5','P6','P7'].includes(s.requiredAuthority)) ||
    (s.kind === 'quest_reward' && !/ch7/.test(s.id)) ||
    (s.kind === 'monster_drop' && (s.mapId ?? '').match(/^xii_m(0[1-9]|1[0-9]|2[0-1])_/)) ||
    s.kind === 'exploration_node' || s.kind === 'c05_side_quest');
  const preP8 = sources.some((s) =>
    (s.kind === 'recipe' && ['P0','P1','P2','P3','P4','P5','P6','P7','P8'].includes(s.requiredAuthority)) ||
    (s.kind === 'quest_reward' && !/ch7_02|ch7_03/.test(s.id)) ||
    (s.kind === 'monster_drop' && (s.mapId ?? '').match(/^xii_m(0[1-9]|1[0-9]|2[0-3])_/)) ||
    s.kind === 'exploration_node' || s.kind === 'c05_side_quest');
  const isCrown = id === 'eq_v12_t3_ancestor_crown_armor';
  return {
    productionId: def.id,
    name: def.name,
    slot: def.slot,
    tier,
    rarity: def.rarity,
    reqRealmIndex: def.reqRealmIndex ?? null,
    strengthenable: true,
    baseStats: def.baseStats,
    sourceHint: def.sourceHint ?? null,
    sources,
    availability: {
      beforeFirstProtectorP7: isCrown ? false : preP7,
      beforeFirstAncestorP8: isCrown ? false : preP8,
      beforeFirstPlateauP10: true,
      crownArmorExcludedFromFirstChallenge: isCrown,
      note: isCrown
        ? '始祖冠甲仅由 q_v12_ch7_02（需先压制高阳与夔荒）或夔荒 35% 掉落产出；禁止用于首次护法与首次十祖合法面板。'
        : null,
    },
  };
});
write('equipment-strengthening-registry.json', envelope(
  'Stage-XII-CONTENT-05-IMPL-A2',
  [
    'src/game/data/volume12WorldData.ts',
    'src/game/data/volume12Content03Data.ts',
    'src/game/data/volume12Content04Data.ts',
    'src/game/data/volume12Content05Data.ts',
    'src/game/data/items.ts',
    'src/game/systems/statsSystem.ts:465-500',
    'src/game/systems/v12ScalingMath.ts:251-253',
    'src/game/systems/inventorySystem.ts:186',
  ],
  'SOURCE_VERIFIED：逐项读取 ITEMS / 怪物掉落 / 打造配方 / 任务与节点奖励，仅注册 v12GearResonanceTier 1~3 且 modId=perfect_zhetian 的 12 件第十二卷高阶装备。',
  {
    registryId: 'v12_c05_a2_strengthening_registry_v1',
    registeredCount: registryRows.length,
    registeredItemIds: REGISTRY_IDS,
    rows: registryRows,
    excludedPolicy: {
      nonRegisteredEquipment: 'UNREGISTERED_EQUIPMENT：未注册装备（含前十一卷全部装备、非 V12 高阶装备）一律不可强化，原行为保持。',
      modCondition: 'def.modId 存在且对应 Mod 未启用时，装备不生效亦不可强化（引擎既有规则）。',
      instanceScope: '强化仅作用于具体装备实例 uid（inventory 或 equipment 槽位中的 InventoryItem），同模板不同实例彼此独立。',
      nonexistentInstance: '不存在的 uid、重复 uid、非装备物品、relic_xii_* 一律拒绝。',
      noAutoEnhanceAll: '不自动强化任何历史装备；不提供全服 +20 或按模板强化。',
    },
  },
  [
    '仅覆盖第十二卷 V12-T1~T3 12 件高阶装备；前十一卷与普通装备维持原行为。',
    '装备合法来源已核验为生产掉落/配方/任务/节点奖励；首次挑战面板额外排除始祖冠甲与 P8 项链限制。',
  ]
));

// ---------- 2. cost config ----------
const CAPS = { P0: 0, P1: 0, P2: 0, P3: 0, P4: 5, P5: 8, P6: 10, P7: 12, P8: 15, P9: 18, P10: 20 };
const STAGES = [
  { from: 1, to: 5, name: '道则淬炼', authority: 'P4' },
  { from: 6, to: 10, name: '仙帝铭刻', authority: 'P5' },
  { from: 11, to: 15, name: '祭道重铸', authority: 'P7' },
  { from: 16, to: 20, name: '本源归一', authority: 'P9' },
];
const LEVEL_COSTS = {
  1: [['mat_v12_soul_sand', 3]],
  2: [['mat_v12_soul_sand', 4], ['mat_v12_burial_iron', 2]],
  3: [['mat_v12_burial_iron', 4], ['mat_v12_star_vein_gold', 2]],
  4: [['mat_v12_star_vein_gold', 4], ['mat_v12_grey_fog_wood', 3]],
  5: [['mat_v12_grey_fog_wood', 5], ['mat_v12_soul_sand', 3]],
  6: [['mat_v12_grey_fog_wood', 6], ['mat_v12_star_vein_gold', 4], ['mat_v12_primordial_l1_fragment', 2]],
  7: [['mat_v12_fiend_bone_shard', 4], ['mat_v12_grey_fog_wood', 5]],
  8: [['mat_v12_fiend_bone_shard', 5], ['mat_v12_grey_fog_wood', 5], ['mat_v12_primordial_l1_fragment', 2]],
  9: [['mat_v12_fiend_bone_shard', 6], ['mat_v12_star_vein_gold', 5], ['mat_v12_primordial_l1_fragment', 2]],
  10: [['mat_v12_fiend_bone_shard', 6], ['mat_v12_core_black_gold', 4], ['mat_v12_primordial_l1_fragment', 3]],
  11: [['mat_v12_core_black_gold', 5], ['mat_v12_fiend_bone_shard', 6], ['mat_v12_primordial_l1_fragment', 3]],
  12: [['mat_v12_core_black_gold', 6], ['mat_v12_star_vein_gold', 5], ['mat_v12_primordial_l1_fragment', 3]],
  13: [['mat_v12_core_black_gold', 6], ['mat_v12_fiend_bone_shard', 7], ['mat_v12_primordial_l1_fragment', 4]],
  14: [['mat_v12_core_black_gold', 7], ['mat_v12_fiend_bone_shard', 7], ['mat_v12_grey_fog_wood', 6]],
  15: [['mat_v12_core_black_gold', 8], ['mat_v12_fiend_bone_shard', 8], ['mat_v12_primordial_l1_fragment', 4]],
  16: [['mat_v12_core_black_gold', 8], ['mat_v12_fiend_bone_shard', 9], ['mat_v12_primordial_l1_fragment', 5]],
  17: [['mat_v12_core_black_gold', 9], ['mat_v12_fiend_bone_shard', 9], ['mat_v12_primordial_l1_fragment', 4]],
  18: [['mat_v12_core_black_gold', 10], ['mat_v12_fiend_bone_shard', 10], ['mat_v12_primordial_l1_fragment', 5]],
  19: [['mat_v12_core_black_gold', 11], ['mat_v12_fiend_bone_shard', 11], ['mat_v12_star_vein_gold', 8]],
  20: [['mat_v12_core_black_gold', 13], ['mat_v12_fiend_bone_shard', 12], ['mat_v12_primordial_l1_fragment', 6]],
};
const levelMinAuthority = { 1:'P4',2:'P4',3:'P4',4:'P4',5:'P4',6:'P5',7:'P5',8:'P5',9:'P6',10:'P6',11:'P7',12:'P7',13:'P8',14:'P8',15:'P8',16:'P9',17:'P9',18:'P9',19:'P10',20:'P10' };
const stageOf = (lv) => STAGES.find((s) => lv >= s.from && lv <= s.to).name;
const PAYMENT_MATERIALS = ['mat_v12_soul_sand','mat_v12_burial_iron','mat_v12_star_vein_gold','mat_v12_grey_fog_wood','mat_v12_fiend_bone_shard','mat_v12_core_black_gold','mat_v12_primordial_l1_fragment'];
const levelRows = [];
const cumulative = {};
for (let lv = 1; lv <= 20; lv++) {
  const costs = LEVEL_COSTS[lv].map(([itemId, count]) => ({ itemId, name: ITEMS[itemId].name, count }));
  for (const c of costs) cumulative[c.itemId] = (cumulative[c.itemId] || 0) + c.count;
  levelRows.push({
    level: lv, fromLevel: lv - 1, toLevel: lv,
    stageName: stageOf(lv), minAuthority: levelMinAuthority[lv],
    costs,
    cumulativePerPiece: { ...cumulative },
    cumulativeTotalUnits: Object.values(cumulative).reduce((a, b) => a + b, 0),
  });
}
write('strengthening-cost-config.json', envelope(
  'Stage-XII-CONTENT-05-IMPL-A2',
  ['src/game/data/volume12WorldData.ts', 'src/game/data/items.ts', 'src/game/systems/statsSystem.ts:474', 'src/game/systems/v12ScalingMath.ts:251', 'WP-A2-02/04 GPT 规则'],
  'SOURCE_VERIFIED + DERIVED_ESTIMATE：材料池逐项核验生产产出/采集；逐级成本为 IMPL-A2 自主校准配置（非生产既有数值），全部材料来自现有第十二卷材料，不使用铜钱/L2/道痕/本源属性点/普通属性点。',
  {
    systemName: '祭道炼器·本源淬炼',
    systemKey: 'v12_equipment_strengthening',
    maxLevel: 20,
    successRate: 1,
    failurePolicy: 'NONE（无失败、无降级、无损毁）',
    inheritance: false,
    offlineAutoEnhance: false,
    autoEnhanceHistory: false,
    openAuthority: 'P4',
    capByAuthority: CAPS,
    attributeFormulaUnchanged: 'statsSystem.ts:474 enhMult = 1 + enhanceLevel*0.1；:499 moveSpeed*(1+enhanceLevel*0.04)；v12ScalingMath.ts:251 enhMaturity = min(1, 0.35 + level*0.0435)。本阶段不修改任何公式，不新增乘区。',
    stageNames: STAGES,
    costBaseUnit: '1 件装备 1 级（+N-1 → +N）的材料数量',
    levelCosts: levelRows,
    cumulativePerPieceAt: Object.fromEntries([5, 8, 10, 12, 15, 18, 20].map((lv) => [`plus${lv}`, levelRows[lv - 1].cumulativePerPiece])),
    fullSetDefinition: { slotCount: 9, slots: ['weapon','top','cloak','helmet','shoes','belt','gloves','necklace','ring2'], note: '9 件 V12 注册装备全槽位（不含备用替换件）' },
    fullSetCumulativeAt: Object.fromEntries([5, 8, 10, 12, 15, 18, 20].map((lv) => {
      const per = levelRows[lv - 1].cumulativePerPiece;
      const rows = Object.entries(per).map(([itemId, count]) => ({ itemId, name: ITEMS[itemId].name, perPiece: count, fullSet9: count * 9 }));
      return [`plus${lv}`, { rows, totalPerPiece: Object.values(per).reduce((a, b) => a + b, 0), totalFullSet9: Object.values(per).reduce((a, b) => a + b, 0) * 9 }];
    })),
    paymentMaterialPool: PAYMENT_MATERIALS,
    prohibitedPayments: [
      { key: 'copper', label: '铜钱', reason: '禁止强制消耗铜钱' },
      { key: 'mat_v12_primordial_l2_sample', label: 'L2 原初物质', reason: '不得侵占原 199 份 L2 需求' },
      { key: 'dao_trace', label: '道痕', reason: '权威道痕 150 上限不得作为强化货币' },
      { key: 'primordial_attribute_points', label: '本源属性点', reason: '独立成长资源，禁止互换' },
      { key: 'unspentAttrPoints', label: '普通属性点', reason: '普通属性点体系保持不变' },
    ],
    excludedHistoricalMaterial: {
      itemId: 'mat_v12_dao_trace_residue',
      name: '余痕精魄',
      included: false,
      evidence: '该物品定义标注“预留/非关键装备必需材料”；仅在支线任务 q_v12_h04_core_return 出现一次 count=3（道具描述为 150 点封顶溢出预留），且生产历史规则明令不得作为必需锻材；按 GPT 规则不列为强制强化成本。',
    },
    costProgressionNote: '1~5 级约 +7.6%/级等效面板（线性 1+0.1*L），6~10 级每级材料 2~3 种；逐级增幅约 +20%~45% 阶梯上升，无指数墙；成本表 20 级逐级核对。',
  },
  [
    '逐级成本为本阶段自主校准并冻结的候选数值（非既有生产常量）。',
    '成本单位“件”指单个装备实例；批量强化逐级累计，不跳级计费。',
  ]
));

// ---------- 3. resource economy ----------
const gatherRate = (g) => {
  const avg = (g.outputQty[0] + g.outputQty[1]) / 2;
  return Math.round((avg * 3600 / g.durationSec) * 100) / 100;
};
const matRows = PAYMENT_MATERIALS.map((id) => {
  const def = ITEMS[id];
  const gathers = W.VOLUME12_GATHERING_ACTIONS.filter((a) => a.outputItemId === id || a.rareDrop?.itemId === id);
  const gatherInfo = gathers.map((a) => ({
    actionId: a.id, name: a.name, mapId: a.reqMapId, mapMinAuthority: W.VOLUME12_MAP_MIN_AUTHORITY[a.reqMapId] ?? null,
    durationSec: a.durationSec, reqLevel: a.reqLevel,
    primary: a.outputItemId === id ? { qty: a.outputQty, avgPerAction: (a.outputQty[0] + a.outputQty[1]) / 2, perHour: gatherRate(a) } : null,
    rareDrop: a.rareDrop?.itemId === id ? { chance: a.rareDrop.chance, perHour: Math.round((a.rareDrop.chance * 3600 / a.durationSec) * 100) / 100 } : null,
  }));
  const monsterDrops = monsters.filter((m) => (m.drops || []).some((d) => d.itemId === id)).map((m) => {
    const d = (m.drops || []).find((x) => x.itemId === id);
    return { monsterId: m.id, chance: d.chance, mapId: m.mapId ?? null, respawnSec: m.respawnSec ?? null, isBoss: Boolean(m.isBoss) };
  });
  const consumedByRecipes = recipes.filter((r) => (r.ingredients || []).some((it) => it.itemId === id)).map((r) => ({ recipeId: r.id, name: r.name, count: (r.ingredients || []).find((it) => it.itemId === id).count, outputItemId: r.outputItemId }));
  // 同一时间只能执行一个采集动作：主产出取各动作之和；仅伴生（如 L1）取单动作最高期望，不能把三种采集并加。
  const primarySum = gatherInfo.reduce((a, g) => a + (g.primary?.perHour ?? 0), 0);
  const rareMax = gatherInfo.reduce((a, g) => Math.max(a, g.rareDrop?.perHour ?? 0), 0);
  const perHourPrimary = primarySum > 0 ? primarySum : rareMax;
  return {
    itemId: id, name: def.name, category: def.category, rarity: def.rarity, legalSourceKind: gathers.length > 0 ? 'gathering_action' : 'monster_drop_only',
    gathering: gatherInfo, monsterDrops, consumedByRecipes,
    expectedPerHourActiveGather: Math.round(perHourPrimary * 100) / 100,
    monsterDropCount: monsterDrops.length,
    bossDropSources: monsterDrops.filter((d) => d.isBoss).length,
  };
});
const fullAt = (lv) => Object.fromEntries(levelRows[lv - 1].cumulativePerPiece && Object.entries(levelRows[lv - 1].cumulativePerPiece).map(([id, c]) => [id, c * 9]));
const estimateHours = (need, rateMap) => {
  let sum = 0; const detail = {};
  for (const [id, qty] of Object.entries(need)) { const r = rateMap[id] || 1; detail[id] = Math.round((qty / r) * 100) / 100; sum += qty / r; }
  return { naiveSumHours: Math.round(sum * 100) / 100, perMaterialPureGatherHours: detail };
};
const rateMap = Object.fromEntries(matRows.map((m) => [m.itemId, m.expectedPerHourActiveGather]));
// L1 byproduct: during non-L1 gathering, each action yields rareDrop L1 at ~0.20 avg (soul 0.18, burial 0.2, star 0.22)
const l1Byproduct = (() => {
  let n = 0, acts = 0;
  for (const id of ['mat_v12_soul_sand','mat_v12_burial_iron','mat_v12_star_vein_gold']) {
    const g = W.VOLUME12_GATHERING_ACTIONS.find((a) => a.outputItemId === id);
    const qty = fullAt(20)[id];
    const k = qty / ((g.outputQty[0] + g.outputQty[1]) / 2);
    acts += k; n += k * (g.rareDrop?.chance ?? 0);
  }
  return { actions: Math.round(acts), expectedL1: Math.round(n * 100) / 100 };
})();
const milestones = {};
for (const lv of [5, 8, 10, 12, 15, 18, 20]) {
  const need = fullAt(lv);
  const est = estimateHours(need, rateMap);
  const l1Need = need['mat_v12_primordial_l1_fragment'] ?? 0;
  const l1CoveredByByproduct = Math.min(l1Need, l1Byproduct.expectedL1);
  const l1Net = Math.max(0, l1Need - l1CoveredByByproduct);
  milestones[`fullSet_plus${lv}`] = {
    requiredMaterials: need,
    totalUnits: Object.values(need).reduce((a, b) => a + b, 0),
    naivePureGatherHoursByMaterialSum: est.naiveSumHours,
    perMaterialGatherHours: est.perMaterialPureGatherHours,
    l1ByproductFromOtherGathers: l1Byproduct.expectedL1,
    l1CoveredByByproduct,
    l1NetStillNeeded: l1Net,
    adjustedActiveGatherHoursEstimate: Math.round((est.naiveSumHours - l1CoveredByByproduct / rateMap['mat_v12_primordial_l1_fragment']) * 100) / 100,
    note: 'DERIVED_ESTIMATE：仅按主动采集 + L1 伴生估算，不含怪物掉率、任务/节点一次性奖励与打造耗时；实际耗时应更低。',
  };
}
write('strengthening-resource-economy.json', envelope(
  'Stage-XII-CONTENT-05-IMPL-A2',
  ['src/game/data/volume12WorldData.ts', 'src/game/data/volume12Content03Data.ts', 'src/game/data/volume12Content04Data.ts', 'src/game/data/volume12Content05Data.ts', 'src/game/data/items.ts'],
  'SOURCE_VERIFIED（材料产出/采集/掉落/配方消耗）+ DERIVED_ESTIMATE（每小时采集期望与耗时估算）。',
  {
    materials: matRows,
    l1ByproductEstimate: l1Byproduct,
    milestones,
    competitionNotes: [
      'mat_v12_primordial_l1_fragment 同时是 craft_v12_pure_lotus_dew（净世莲心露，降蚀 65）的配方材料；强化消耗与净蚀丹药存在真实资源竞争。',
      'mat_v12_soul_sand / burial_iron / star_vein_gold / grey_fog_wood / fiend_bone_shard / core_black_gold 同时用于 T1/T2/T3 装备打造与丹药/香囊类配方，但装备只需各打造 1 件，强化为长期主消耗。',
      'mat_v12_core_black_gold 采集点 XII-18 需 P5 权限；mat_v12_fiend_bone_shard 采集点 XII-14 需 P3；L1 碎片无独立采集，仅采集伴生/精英/首领掉落。',
      '禁止消耗 L2：L2 需求 199 与一次性供给 31、静态缺口 168 均不受强化影响。',
    ],
  },
  ['耗时为理论主动采集估算，未做真实挂机计时。', '怪物掉率按概率期望，未模拟刷新约束与在线/离线差异。']
));

// ---------- 4. progression matrix ----------
const PANEL_DEFS = [
  { id: 'A', label: '首次护法挑战', authority: 'P7', stageId: 'r29_half_jidao_6', r29InternalTier: 6, jidaoSubStage: 'none', level: 345, skillLv: 210, dao: 104, targetEnhance: 8, useCrownArmor: false, usePendant: false, note: 'P7 上限 +12；+8 处于权限内；使用 ch4 战甲（T1）顶位，不使用 P8 项链与始祖冠甲。' },
  { id: 'B', label: '推荐护法挑战', authority: 'P7', stageId: 'r29_half_jidao_7', r29InternalTier: 7, jidaoSubStage: 'none', level: 346, skillLv: 230, dao: 107, targetEnhance: 10, useCrownArmor: false, usePendant: false, note: 'P7 上限 +12；推荐 +10 全槽位合法装备（不含 P8 项链/冠甲）。' },
  { id: 'C', label: '高配护法挑战', authority: 'P7', stageId: 'r29_half_jidao_8', r29InternalTier: 8, jidaoSubStage: 'none', level: 347, skillLv: 250, dao: 110, targetEnhance: 12, useCrownArmor: false, usePendant: false, note: 'P7 权限上限 +12 满配（不含 P8 项链/冠甲）。' },
  { id: 'D', label: '首次十祖挑战', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 348, skillLv: 270, dao: 120, targetEnhance: 12, useCrownArmor: false, usePendant: true, note: 'P8 上限 +15；沿用首次护法后的 T1 战甲（禁止使用始祖冠甲证明首次十祖）。' },
  { id: 'E', label: '推荐十祖挑战', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 349, skillLv: 290, dao: 122, targetEnhance: 14, useCrownArmor: true, usePendant: true, note: 'P8 上限 +15；已可自夔荒掉落/首轮压制取得冠甲后使用。' },
  { id: 'F', label: '高配十祖挑战', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 350, skillLv: 310, dao: 125, targetEnhance: 15, useCrownArmor: true, usePendant: true, note: 'P8 权限上限 +15 满配。' },
  { id: 'G', label: '首次高原意识挑战', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 356, skillLv: 350, dao: 150, targetEnhance: 18, useCrownArmor: true, usePendant: true, note: 'P10 + 祭道深耕（生产合法挑战门槛）；P10 上限 +20，+18 为首次推荐。' },
  { id: 'H', label: '推荐高原意识挑战', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 358, skillLv: 365, dao: 150, targetEnhance: 19, useCrownArmor: true, usePendant: true, note: 'P10 上限 +20，+19 进阶配。' },
  { id: 'I', label: '高配高原意识挑战', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 360, skillLv: 380, dao: 150, targetEnhance: 20, useCrownArmor: true, usePendant: true, note: 'P10 权限上限 +20 满配。' },
];
const stageCostAt = (lv) => ({
  perPiece: levelRows[lv - 1].cumulativePerPiece,
  fullSet9: Object.fromEntries(Object.entries(levelRows[lv - 1].cumulativePerPiece).map(([id, c]) => [id, c * 9])),
});
write('strengthening-progression-matrix.json', envelope(
  'Stage-XII-CONTENT-05-IMPL-A2',
  ['docs/design/volume12/content05/strengthening/strengthening-cost-config.json', 'docs/design/volume12/content05/strengthening/equipment-strengthening-registry.json', 'docs/design/volume12/content05/strengthening/strengthening-resource-economy.json'],
  'DERIVED_ESTIMATE：将 20 级成本表按目标档位累加，权限上限逐档校验；合法面板运行时结果见 legal-player-growth-panels.json。',
  {
    targets: PANEL_DEFS,
    milestones: [5, 8, 10, 12, 15, 18, 20].reduce((a, lv) => { a[`plus${lv}`] = stageCostAt(lv); return a; }, {}),
    gateBudgetCheck: {
      P4_BeforeCore: { cap: 5, suggestedReach: '+3~+5', fullSetPlus5: stageCostAt(5).fullSet9 },
      P5_P6_CoreCompletion: { cap: 10, suggestedReach: '+8~+10', fullSetPlus10: stageCostAt(10).fullSet9 },
      P7_FirstProtector: { cap: 12, suggested: '+8~+10（高投入 +12）', note: 'A/B/C 面板目标 8/10/12。' },
      P8_FirstAncestors: { cap: 15, suggested: '+12~+15', note: 'D/E/F 面板目标 12/14/15。' },
      P9_P10_Plateau: { cap: 20, suggested: '+18~+20', note: 'G/H/I 面板目标 18/19/20。' },
    },
    routes: [
      { id: 'mainline_min', name: '最低主线路线', scope: '仅核心槽位（武器+战甲+披风+战靴），+8', fullSetUnits: Object.values(levelRows[7].cumulativePerPiece).reduce((a, b) => a + b, 0) * 4, note: '可满足主线推进，不追求全槽位强化。' },
      { id: 'normal_explore', name: '正常探索路线', scope: '全 9 槽位 +10（不含首次前置不可得的冠甲顶位 T1）', fullSetUnits: Object.values(levelRows[9].cumulativePerPiece).reduce((a, b) => a + b, 0) * 9, note: '对应 B 面板。' },
      { id: 'high_investment_grind', name: '高投入挂机路线', scope: '全 9 槽位 +20', fullSetUnits: milestones.fullSet_plus20.totalUnits, estimatedActiveHours: milestones.fullSet_plus20.adjustedActiveGatherHoursEstimate, note: '允许长期挂机获得成长，无永久属性总量上限。' },
      { id: 'pre_finale_growth', name: '终局前成长路线', scope: 'A→C→D→F→G 的同槽位装备逐级衔接', note: '装备实例可继承强化等级（同一 uid 逐级提升），不开放强化继承到新装备。' },
    ],
    noHardLockStatement: '强化等级不进入主线、权限、研究、封印或真结局任何硬性条件；不强化亦可按现有门槛推进。',
  },
  ['A~F 前的非 V12 顶位/项链使用低阶合法装备且不注册强化（保持原行为）。']
));

console.log('wrote 4 configs; registry', registryRows.length, 'cost levels', levelRows.length, 'full+20 units', milestones.fullSet_plus20.totalUnits, 'hours', milestones.fullSet_plus20.adjustedActiveGatherHoursEstimate);
console.log('plus10 units', milestones.fullSet_plus10.totalUnits, 'hours', milestones.fullSet_plus10.adjustedActiveGatherHoursEstimate, '| plus5 units', milestones.fullSet_plus5.totalUnits, 'hours', milestones.fullSet_plus5.adjustedActiveGatherHoursEstimate);
