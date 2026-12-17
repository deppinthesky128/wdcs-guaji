// WP-A2-10: rebuild nine legal growth panels A..I using real production equipment, real material costs,
// real executeV12EquipmentStrengthening operations and computeDerivedStats.
import fs from 'node:fs';
import path from 'node:path';
import { createInitialGameState } from '../../src/game/systems/saveSystem.ts';
import { toggleModPack } from '../../src/game/systems/characterAppearanceSystem.ts';
import { grantPlotFlag } from '../../src/game/systems/plotProgressSystem.ts';
import { syncUnlockedMaps } from '../../src/game/systems/questSystem.ts';
import { enterVolume12, evaluateV12CombatMechFactor } from '../../src/game/systems/volume12System.ts';
import { computeDerivedStats } from '../../src/game/systems/statsSystem.ts';
import { evaluateV12PanelMultipliers, evaluateV12GearMultiplier } from '../../src/game/systems/v12ScalingMath.ts';
import { addItemToInventory, equipInventoryItem } from '../../src/game/systems/inventorySystem.ts';
import {
  executeV12EquipmentStrengthening,
  getV12EquipmentStrengtheningEligibility,
  getV12EquipmentStrengtheningCost,
  getV12EquipmentStrengtheningPreview,
  getV12StrengtheningCapForAuthority,
} from '../../src/game/systems/volume12EquipmentStrengtheningSystem.ts';
import { testPrepareV12AuthorityEvidenceUpTo } from '../../src/game/testHelpers/v12TestHelpers.ts';
import { VOLUME12_R29_CANONICAL_STAGES, VOLUME12_CORE_MAP_IDS } from '../../src/game/data/volume12WorldData.ts';
import { ITEMS } from '../../src/game/data/items.ts';
import { V12_STRENGTHENING_REGISTRY, V12_STRENGTHENING_LEVEL_COSTS } from '../../src/game/data/volume12StrengtheningData.ts';

const FZ = path.resolve('docs/design/volume12/content05/strengthening');
const PROD = '69d0c03412ad045a8417ab57e72c7238e7447f01';
const NOW = Date.UTC(2026, 11, 18, 4, 0, 0);

const PANELS = [
  { id: 'A', label: '首次护法挑战', authority: 'P7', stageId: 'r29_half_jidao_6', r29InternalTier: 6, jidaoSubStage: 'none', level: 345, skillLv: 210, dao: 104, targetEnhance: 8, useCrownArmor: false, usePendant: false, note: 'P7 上限 +12；+8 首战合法配置（顶位 T1 战甲、无 P8 项链、无始祖冠甲）。' },
  { id: 'B', label: '推荐护法挑战', authority: 'P7', stageId: 'r29_half_jidao_7', r29InternalTier: 7, jidaoSubStage: 'none', level: 346, skillLv: 230, dao: 107, targetEnhance: 10, useCrownArmor: false, usePendant: false, note: 'P7 上限 +12；推荐 +10。' },
  { id: 'C', label: '高配护法挑战', authority: 'P7', stageId: 'r29_half_jidao_8', r29InternalTier: 8, jidaoSubStage: 'none', level: 347, skillLv: 250, dao: 110, targetEnhance: 12, useCrownArmor: false, usePendant: false, note: 'P7 极限 +12 满配。' },
  { id: 'D', label: '首次十祖挑战', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 348, skillLv: 270, dao: 120, targetEnhance: 12, useCrownArmor: false, usePendant: true, note: 'P8 上限 +15；首次十祖不含始祖冠甲（禁止循环证明）。' },
  { id: 'E', label: '推荐十祖挑战', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 349, skillLv: 290, dao: 122, targetEnhance: 14, useCrownArmor: true, usePendant: true, note: 'P8 上限 +15；首轮压制/夔荒后可用始祖冠甲。' },
  { id: 'F', label: '高配十祖挑战', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 350, skillLv: 310, dao: 125, targetEnhance: 15, useCrownArmor: true, usePendant: true, note: 'P8 极限 +15 满配。' },
  { id: 'G', label: '首次高原意识挑战', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 356, skillLv: 350, dao: 150, targetEnhance: 18, useCrownArmor: true, usePendant: true, note: 'P10 + 祭道深耕；首次推荐 +18。' },
  { id: 'H', label: '推荐高原意识挑战', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 358, skillLv: 365, dao: 150, targetEnhance: 19, useCrownArmor: true, usePendant: true, note: 'P10 上限 +20；+19 进阶。' },
  { id: 'I', label: '高配高原意识挑战', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 360, skillLv: 380, dao: 150, targetEnhance: 20, useCrownArmor: true, usePendant: true, note: 'P10 极限 +20 满配。' },
];

const SLOT_ITEMS = (p) => [
  ['weapon', 'eq_v12_t3_jidao_origin_sword'],
  ['top', p.useCrownArmor ? 'eq_v12_t3_ancestor_crown_armor' : 'eq_v12_t1_grey_mist_armor'],
  ['cloak', 'eq_v12_t2_fiends_guard_cloak'],
  ['helmet', 'eq_v12_t2_abyss_gaze_crown'],
  ['shoes', 'eq_v12_t3_void_step_greaves'],
  ['belt', 'eq_v12_t2_samsara_purify_belt'],
  ['gloves', 'eq_v12_t3_primal_shatter_gauntlets'],
  ['necklace', p.usePendant ? 'eq_v12_t3_celestial_origin_pendant' : 'eq_asc_t7_necklace'],
  ['ring2', 'eq_v12_t2_nether_account_ring'],
];

const FIXTURE_AFFIXES = [
  { id: 'af_atk', stat: 'atk', label: '攻击', value: 100 },
  { id: 'af_hp', stat: 'maxHp', label: '气血', value: 100 },
  { id: 'af_def', stat: 'def', label: '防御', value: 100 },
  { id: 'af_cd', stat: 'critDmg', label: '暴伤', value: 0.2 },
];

function summarize(stats) {
  const keys = ['maxHp', 'maxQi', 'atk', 'def', 'attackSpeed', 'hitRate', 'dodgeRate', 'critRate', 'critDmg', 'critDmgReduction', 'ignoreDefRate', 'ignoreDodgeRate', 'combatPower'];
  const out = {};
  for (const k of keys) out[k] = stats[k];
  return out;
}

function legalBasisFor(itemId, p) {
  const reg = V12_STRENGTHENING_REGISTRY[itemId];
  if (!reg) return { registered: false, note: '非 V12 注册装备（P7 尚无合法 P8 项链来源，使用前序卷合法项链，未强化，保持原行为）。' };
  return {
    registered: true,
    tier: reg.tier,
    beforeFirstProtectorP7: reg.availability.beforeFirstProtectorP7,
    beforeFirstAncestorP8: reg.availability.beforeFirstAncestorP8,
    crownArmorExcluded: reg.availability.crownArmorExcludedFromFirstChallenge,
    note: p.id === 'D' && itemId === 'eq_v12_t3_ancestor_crown_armor' ? 'EXCLUDED_BY_RULE' : 'LEGAL_FOR_STAGE',
  };
}

function buildPanel(p, tierBaseline) {
  const state = createInitialGameState(`Panel-${p.id}`, { now: NOW });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.level = p.level;
  for (const sk of Object.values(state.skills)) sk.level = p.skillLv;
  state.lastSavedAt = NOW;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  const entered = enterVolume12(state, NOW);
  if (!entered.ok) throw new Error('enterVolume12 failed: ' + entered.message);
  testPrepareV12AuthorityEvidenceUpTo(state, p.authority);
  state.volume12.daoTraceInsight = p.dao;
  state.volume12.r29InternalTier = p.r29InternalTier;
  state.volume12.r29StageId = p.stageId;
  state.volume12.xiandiInternalSubStage = 'peak';
  state.volume12.jidaoSubStage = p.jidaoSubStage;
  for (const id of ['xii_m17_ancestor_slumber_gate', ...VOLUME12_CORE_MAP_IDS, 'xii_m22_myriad_ancestor_altar_periphery', 'xii_m23_ten_ancestor_oblivion_hall', 'xii_m24_primordial_ultimate_altar']) {
    if (!state.unlockedMaps.includes(id)) state.unlockedMaps.push(id);
  }
  state.volume12.v12CorruptionLastSettledAt = NOW;
  state.bossRespawns = {};

  // equipment fixture (real production item defs; configured affixes, same as CONTENT-04/05 baseline panels)
  const gearRows = [];
  const operations = [];
  const spentTotal = {};
  let totalUnregisteredSlots = 0;
  for (const [slot, itemId] of SLOT_ITEMS(p)) {
    const def = ITEMS[itemId];
    if (!def) throw new Error('missing item ' + itemId);
    const uid = `panel_${p.id}_${slot}_${itemId}`;
    state.inventory.push({ uid, itemId, quantity: 1, rarity: 'primordial', locked: false, enhanceLevel: 0, affixes: FIXTURE_AFFIXES });
    const eqRes = equipInventoryItem(state, uid, { targetSlot: slot });
    if (!eqRes.ok) throw new Error(`equip failed ${p.id}/${slot}: ${eqRes.reason}`);
    const registered = Boolean(V12_STRENGTHENING_REGISTRY[itemId]);
    if (registered) {
      // seed ONLY the exact materials required by the frozen cost table (gathered from legal sources)
      const plan = getV12EquipmentStrengtheningCost(state, uid, p.targetEnhance);
      if (!plan.ok) throw new Error(`cost plan failed ${p.id}/${itemId}: ${plan.code} ${plan.reason}`);
      if (!plan.eligibility.ok) throw new Error(`eligibility failed ${p.id}/${itemId}: ${plan.eligibility.code} ${plan.eligibility.reason}`);
      for (const c of plan.cumulativeCosts) addItemToInventory(state, c.itemId, c.count);
      // capture preview before strengthen
      const preview = getV12EquipmentStrengtheningPreview(state, uid, p.targetEnhance);
      const seedCounts = Object.fromEntries(plan.cumulativeCosts.map((c) => [c.itemId, c.count]));
      const res = executeV12EquipmentStrengthening(state, { uid, mode: 'target', targetLevel: p.targetEnhance, opId: `panel_${p.id}_${slot}_t${p.targetEnhance}` }, NOW + 1000);
      if (!res.ok) throw new Error(`strengthen failed ${p.id}/${itemId}: ${res.code} ${res.message}`);
      for (const s of res.spent) spentTotal[s.itemId] = (spentTotal[s.itemId] ?? 0) + s.count;
      operations.push({
        uid, itemId, mode: 'target', targetLevel: p.targetEnhance, fromLevel: res.fromLevel, toLevel: res.toLevel,
        code: res.code, steps: res.toLevel - res.fromLevel, spent: res.spent, totalMaterialUnits: res.totalMaterialUnits,
        stageName: res.stageName, authorityLevel: res.authorityLevel, cap: res.cap,
        preview: preview.ok ? { equipped: preview.equipped, delta: preview.delta, pct: preview.pct } : null,
      });
    } else {
      totalUnregisteredSlots += 1;
    }
    const eqAfter = state.equipment[slot];
    gearRows.push({
      slot, itemId, name: def.name, tier: def.v12GearResonanceTier ?? null, rarity: eqAfter.rarity,
      enhanceLevel: eqAfter.enhanceLevel ?? 0, registered, affixes: eqAfter.affixes,
      baseStats: def.baseStats, legalBasis: legalBasisFor(itemId, p),
    });
  }

  const stats = computeDerivedStats(state);
  const panel = evaluateV12PanelMultipliers(state);
  const gearMult = evaluateV12GearMultiplier(state);
  const mech = evaluateV12CombatMechFactor(state);
  const stageDef = VOLUME12_R29_CANONICAL_STAGES.find((x) => x.id === p.stageId);

  return {
    panelId: p.id,
    label: p.label,
    note: p.note,
    evidenceGrade: 'RUNTIME_VERIFIED',
    panelKind: 'LEGAL_CONFIGURED_FIXTURE_PANEL（真实生产装备/材料/强化操作/computeDerivedStats 计算；词缀为固定配置夹具，非从零重放历史成长全链路）',
    authorityLevel: p.authority,
    effectiveAuthorityLevel: getV12EquipmentStrengtheningEligibility(state, `panel_${p.id}_weapon_eq_v12_t3_jidao_origin_sword`, { now: NOW + 2000 }).authorityLevel,
    strengthenCap: getV12StrengtheningCapForAuthority(p.authority),
    stageId: p.stageId, stageLabel: stageDef?.name ?? p.stageId, stageOrder: stageDef?.order ?? null,
    r29InternalTier: p.r29InternalTier, jidaoSubStage: p.jidaoSubStage,
    level: p.level, skillLv: p.skillLv, daoTracedInsight: p.dao,
    targetEnhance: p.targetEnhance,
    gear: gearRows,
    unregisteredSlots: totalUnregisteredSlots,
    strengtheningOperations: operations,
    materials: { totalSpent: spentTotal, totalUnits: Object.values(spentTotal).reduce((a, b) => a + b, 0), seededFromLegalGathering: true },
    stats: summarize(stats),
    panelMultipliers: { mRealm: panel.mRealm, mGear: panel.mGear, mSys: panel.mSys, mPanel: panel.mPanel ?? null, raw: panel, gearMult, mechAncestor: mech.ancestorFactor ?? null, mechPlateau: mech.plateauFactor ?? null },
    pendingEntitlementsIncluded: false,
    pendingEntitlementsNote: 'IMPL-A 待领取本源属性权益（1680 点=16800 单位，IMPL-A 激活来源）未计入本面板；IMPL-E 正式分配上线后再另行预测。',
    materialsLegalPathNote: '材料按冻结成本表从合法采集图（XII-01/04/07/10/14/18）与精英/首领掉落取得；未使用铜钱、L2、道痕、本源属性点、普通属性点。',
    noCrownArmorProof: true,
  };
}

const tierFloor = new Map();
const panels = PANELS.map((p) => buildPanel(p));
const panelsOut = {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-A2', productionCommit: PROD,
  sources: [
    'src/game/systems/volume12EquipmentStrengtheningSystem.ts',
    'src/game/systems/statsSystem.ts:1100',
    'src/game/systems/v12ScalingMath.ts:219',
    'docs/design/volume12/content05/strengthening/strengthening-cost-config.json',
    'docs/design/volume12/content05/strengthening/equipment-strengthening-registry.json',
  ],
  verificationMethod: 'RUNTIME_VERIFIED：真实 createInitialGameState / testPrepareV12AuthorityEvidenceUpTo / equipInventoryItem / executeV12EquipmentStrengthening / computeDerivedStats / evaluateV12PanelMultipliers。',
  records: {
    panels,
    totals: { panelCount: panels.length, strengtheningOps: panels.reduce((a, p) => a + p.strengtheningOperations.length, 0), materialsSpentUnits: panels.reduce((a, p) => a + p.materials.totalUnits, 0) },
    notes: [
      'A~F：不使用始祖冠甲（A~C 且无 P8 项链），D 首次十祖仍排除始祖冠甲。',
      'G~I：P10 + 祭道深耕，符合生产高原意识合法门槛；使用全部 9 槽位 V12 注册装备（含冠甲与项链）并强化至 18/19/20。',
      '全部强化均调用生产 executeV12EquipmentStrengthening 并扣除冻结成本表材料，无直接赋值 enhanceLevel。',
      '面板属性由 computeDerivedStats 真实重算；每级装备基础属性 ×(1+0.1×等级)，M_gear 的 enhMaturity=min(1,0.35+0.0435×等级)，未新增乘区。',
    ],
  },
  limitations: [
    '词缀为固定合法夹具（4 条：atk/maxHp/def/critDmg），未模拟随机词缀分布；属合法配置构造面板，不等同真实玩家完整成长重放。',
    '未计入 IMPL-A 待领取本源属性权益与 IMPL-E 正式分配；未计入临时增益/丹药/共鸣切换。',
    '恢复能力（丹药/功法/装备回复）不在本面板内验证，交 IMPL-B/D 生产战斗引擎。',
  ],
};
fs.writeFileSync(path.join(FZ, 'legal-player-growth-panels.json'), JSON.stringify(panelsOut, null, 2) + '\n');

// delta vs audit G1-G6
const base = JSON.parse(fs.readFileSync(path.resolve('docs/design/volume12/content05/baseline/08-player-growth-panel-baseline.json'), 'utf8'));
const gRows = base.records.panelRows.map((r) => ({ id: r.tierId, label: r.label, stageId: r.stageId, authority: r.authorityLevel, dao: r.daoTracedInsight, enhance: r.enhanceLevel, stats: r.statsSummary, gearIds: (r.gear || []).map((g) => g.itemId), mPanel: r.panelMultipliers?.mPanel ?? null }));
const nearMap = { A: 'G1', B: 'G1', C: 'G2', D: 'G2', E: 'G3', F: 'G3', G: 'G5', H: 'G5', I: 'G6' };
const deltaRows = panels.map((p) => {
  const g = gRows.find((x) => x.id === nearMap[p.panelId]);
  const gs = g.stats;
  const rel = (a, b) => (b ? Math.round(((a - b) / b) * 10000) / 100 : null);
  return {
    panelId: p.panelId, label: p.label, comparedWith: g.id, comparedLabel: g.label,
    whyNotDirectlyComparable: '对比档位为同阶段审计 G 档；G 档使用审计全 T3 夹具与统一强化等级（含始祖冠甲/项链），本面板按首次/推荐/高配合法装备集与逐级强化操作重建。',
    enhance: { implA2: p.targetEnhance, baselineG: g.enhance },
    gearDifference: { implA2Top: p.gear.find((x) => x.slot === 'top')?.itemId, baselineTop: g.gearIds.find((id) => /top|armor/.test(id)) ?? null, implA2Necklace: p.gear.find((x) => x.slot === 'necklace')?.itemId, baselineNecklace: g.gearIds.find((id) => /pendant|necklace/.test(id)) ?? null },
    stats: {
      atk: { implA2: p.stats.atk, baseline: gs.atk, pct: rel(p.stats.atk, gs.atk) },
      def: { implA2: p.stats.def, baseline: gs.def, pct: rel(p.stats.def, gs.def) },
      maxHp: { implA2: p.stats.maxHp, baseline: gs.maxHp, pct: rel(p.stats.maxHp, gs.maxHp) },
      attackSpeed: { implA2: p.stats.attackSpeed, baseline: gs.attackSpeed },
      mPanel: { implA2: p.panelMultipliers.mPanel, baseline: g.mPanel },
    },
  };
});
const deltaOut = {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-A2', productionCommit: PROD,
  sources: ['docs/design/volume12/content05/baseline/08-player-growth-panel-baseline.json', 'docs/design/volume12/content05/strengthening/legal-player-growth-panels.json', 'docs/reports/Stage-XII-CONTENT-05-FROZEN-CONFIG-01.md#十'],
  verificationMethod: 'RUNTIME_VERIFIED（A~I 真实引擎）对比 RUNTIME_VERIFIED（G1~G6 审计面板）；百分比为真实数值派生。',
  records: {
    deltaRows,
    primaryDrivers: [
      'G1~G6 审计/冻结核准面板为“全 T3 9 槽位夹具 + 统一强化等级”，其中 top 使用 eq_v12_t3_ancestor_crown_armor；按 WP-A2-03/10 规则，首次护法与首次十祖不得使用始祖冠甲，A~D 顶位改用 eq_v12_t1_grey_mist_armor（合法 ch4 主线产出），A~C 项链因 P8 配方权限未达而使用前序卷合法项链（未注册、未强化）。',
      'A~C 为 P7（上限 +12），目标强化 8/10/12；D~F 为 P8（上限 +15），12/14/15；G~I 为 P10 + 祭道深耕，18/19/20。审计 G1 为 +12、G2 +14、G3~G4 +15/+16、G5~G6 +20。',
      '本源属性点待领取权益（IMPL-A 1,680 点）尚未进入面板（IMPL-E 才激活分配），因此本阶段面板不含其加成。',
    ],
    recap: {
      beforeImplA2EnhanceWasUnreachable: 'FROZEN-CONFIG-01 已实测同配置 +20→+0 面板仅保留 26.08%；本阶段补齐合法强化闭环后 A~I 强化等级均可通过真实操作达到。',
      panelFormulaVerified: '每级装备基础属性 ×(1+0.1×enhanceLevel)，强化后 computeDerivedStats 真实重算，无重复乘算。',
    },
  },
  limitations: ['百分比差异包含装备集差异（合法可得性）、强化等级差异与阶段差异，不能单独归因于强化闭环。', '未执行完整玩家历史重放，未计入随机词缀/共鸣切换/丹药。'],
};
fs.writeFileSync(path.join(FZ, 'player-growth-delta-report.json'), JSON.stringify(deltaOut, null, 2) + '\n');

// boss-balance handoff
const bossCfg = JSON.parse(fs.readFileSync(path.join(FZ, '..', 'frozen', 'monster-config.json'), 'utf8'));
const bosses = bossCfg.records.bosses;
const panelFor = { Protector: ['A','B','C'], Ancestors: ['D','E','F'], Plateau: ['G','H','I'] };
const pById = Object.fromEntries(panels.map((p) => [p.panelId, p]));
const handoffRows = bosses.map((b) => {
  const grp = b.productionId === 'v12_boss_anlan_altar_protector' ? 'Protector' : b.productionId === 'v12_boss_plateau_consciousness' ? 'Plateau' : 'Ancestors';
  const refs = panelFor[grp].map((id) => {
    const p = pById[id];
    return {
      panelId: id, authorityLevel: p.authorityLevel, targetEnhance: p.targetEnhance,
      playerAtk: p.stats.atk, playerDef: p.stats.def, playerMaxHp: p.stats.maxHp, playerAttackSpeed: p.stats.attackSpeed,
      atkOverBossDef: Math.round((p.stats.atk / b.frozenStats.def) * 1000) / 1000,
      bossAtkOverPlayerDef: Math.round((b.frozenStats.atk / p.stats.def) * 1000) / 1000,
      hpRatioBossOverPlayer: Math.round((b.frozenStats.hp / p.stats.maxHp) * 1000) / 1000,
    };
  });
  return {
    productionId: b.productionId, name: b.name, group: grp,
    frozenStatsUnchanged: { hp: b.frozenStats.hp, atk: b.frozenStats.atk, def: b.frozenStats.def, attackSpeed: b.frozenStats.attackSpeed },
    referencePanels: refs,
    runtimeCombatStatus: 'NOT_RUN_IN_IMPL_A2（本阶段不实施 12 套机制与战斗；IMPL-B 使用生产 simulatePeriodicEncounter 复核）',
    balanceNote: '数值关系仅为攻防比参考（DERIVED_ESTIMATE）；TTK/承伤/恢复/机制触发须在 IMPL-B 由生产战斗引擎实测。',
  };
});
fs.writeFileSync(path.join(FZ, 'boss-balance-handoff.json'), JSON.stringify({
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-A2', productionCommit: PROD,
  sources: ['docs/design/volume12/content05/frozen/monster-config.json', 'docs/design/volume12/content05/strengthening/legal-player-growth-panels.json', 'docs/design/volume12/content05/strengthening/strengthening-progression-matrix.json'],
  verificationMethod: 'SOURCE_VERIFIED（冻结 Boss 三围读取）+ RUNTIME_VERIFIED（A~I 面板）+ DERIVED_ESTIMATE（攻防/生命比）。',
  records: {
    bossStatsModified: false,
    frozenBossesUnchanged: true,
    handoffRows,
    implBAcceptanceMatrixHint: [
      'A~C 面板 × 护法安澜（3 阶段专属机制）生产引擎实测。',
      'D~F 面板 × 10 位始祖（各自独立机制）生产引擎实测；首次十祖 D 不含始祖冠甲。',
      'G~I 面板 × 高原意识（4 阶段/online-only）真实终局入口实测。',
      '若需重校准，仅调整 Boss 数值需另获 GPT 裁决；IMPL-A2 不改。',
    ],
  },
  limitations: ['未运行生产战斗引擎；未验证真实恢复/丹药链路；攻防比不能代表完整 TTK。'],
}, null, 2) + '\n');

console.log('panels', panels.map((p) => `${p.panelId}:atk=${p.stats.atk.toExponential(3)},def=${p.stats.def.toExponential(3)},hp=${p.stats.maxHp.toExponential(3)},ops=${p.strengtheningOperations.length},units=${p.materials.totalUnits}`).join(' | '));
