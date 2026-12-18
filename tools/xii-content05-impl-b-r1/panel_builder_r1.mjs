// Stage XII-CONTENT-05-IMPL-B-R1: source-accounted legal combat panels (real equip / strengthen / generateEquipmentAffixes / computeDerivedStats).
import { createInitialGameState } from '../../src/game/systems/saveSystem.ts';
import { toggleModPack } from '../../src/game/systems/characterAppearanceSystem.ts';
import { grantPlotFlag } from '../../src/game/systems/plotProgressSystem.ts';
import { syncUnlockedMaps } from '../../src/game/systems/questSystem.ts';
import {
  enterVolume12,
  ensureVolume12State,
  extractV12AuthorityEvidenceFromState,
  resolveVerifiedV12AuthorityEvidence,
} from '../../src/game/systems/volume12System.ts';
import { computeDerivedStats } from '../../src/game/systems/statsSystem.ts';
import { evaluateV12PanelMultipliers, evaluateV12GearMultiplier } from '../../src/game/systems/v12ScalingMath.ts';
import { equipInventoryItem, generateEquipmentAffixes } from '../../src/game/systems/inventorySystem.ts';
import {
  executeV12EquipmentStrengthening,
  getV12EquipmentStrengtheningCost,
  isV12StrengtheningRegisteredItem,
} from '../../src/game/systems/volume12EquipmentStrengtheningSystem.ts';
import { testPrepareV12AuthorityEvidenceUpTo } from '../../src/game/testHelpers/v12TestHelpers.ts';
import {
  VOLUME12_R29_CANONICAL_STAGES,
  VOLUME12_CORE_MAP_IDS,
  VOLUME12_DAO_TRACE_SOURCE_MAP,
  VOLUME12_DAO_TRACE_MAX,
} from '../../src/game/data/volume12WorldData.ts';
import { ITEMS } from '../../src/game/data/items.ts';

export const PANEL_NOW = Date.UTC(2026, 11, 18, 6, 0, 0);

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BASE_GEAR = {
  weapon: 'eq_v12_t3_jidao_origin_sword',
  cloak: 'eq_v12_t2_fiends_guard_cloak',
  helmet: 'eq_v12_t2_abyss_gaze_crown',
  shoes: 'eq_v12_t3_void_step_greaves',
  belt: 'eq_v12_t2_samsara_purify_belt',
  gloves: 'eq_v12_t3_primal_shatter_gauntlets',
  necklace: 'eq_v12_t3_celestial_origin_pendant',
  ring2: 'eq_v12_t2_nether_account_ring',
};

function gearFor(def) {
  const slots = [];
  slots.push(['weapon', BASE_GEAR.weapon]);
  slots.push(['top', def.useCrownArmor ? 'eq_v12_t3_ancestor_crown_armor' : 'eq_v12_t1_grey_mist_armor']);
  slots.push(['cloak', BASE_GEAR.cloak]);
  slots.push(['helmet', BASE_GEAR.helmet]);
  slots.push(['shoes', BASE_GEAR.shoes]);
  slots.push(['belt', BASE_GEAR.belt]);
  slots.push(['gloves', BASE_GEAR.gloves]);
  slots.push(['necklace', def.usePendant ? BASE_GEAR.necklace : 'eq_asc_t7_necklace']);
  slots.push(def.useNetherRing ? ['ring2', BASE_GEAR.ring2] : ['ring1', 'eq_asc_t8_ring1']);
  return slots;
}

/**
 * R1 面板矩阵（均不含 pendingC05AttrEntitlements / v12ExploreStatBonuses / 高原意识掉落 / 真结局属性 / 未开放配方）。
 * 所有词缀均由生产 generateEquipmentAffixes('primordial', 29, rng) 固定种子生成；装备/强化走真实生产 API。
 */
export const R1_PANEL_DEFS = [
  { id: 'A1', label: '首次护法合法面板', group: 'protector', authority: 'P7', stageId: 'r29_half_jidao_6', r29InternalTier: 6, level: 345, skillLv: 210, targetEnhance: 8, useCrownArmor: false, usePendant: false, useNetherRing: true, note: 'P7 +8；无冠甲、无 P8 项链' },
  { id: 'B1', label: '推荐护法合法面板', group: 'protector', authority: 'P7', stageId: 'r29_half_jidao_7', r29InternalTier: 7, level: 346, skillLv: 230, targetEnhance: 10, useCrownArmor: false, usePendant: false, useNetherRing: true, note: 'P7 +10；无冠甲、无 P8 项链' },
  { id: 'C1', label: '高配护法合法面板', group: 'protector', authority: 'P7', stageId: 'r29_half_jidao_8', r29InternalTier: 8, level: 347, skillLv: 250, targetEnhance: 12, useCrownArmor: false, usePendant: false, useNetherRing: true, note: 'P7 上限 +12；无冠甲、无 P8 项链' },
  { id: 'D1', label: '首次十祖合法面板', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, level: 346, skillLv: 250, targetEnhance: 8, useCrownArmor: false, usePendant: false, useNetherRing: true, note: 'P8 初入 +8；无冠甲、无 P8 项链（禁止以冠甲建立首次闭环）' },
  { id: 'E1', label: '推荐十祖合法面板（无冠甲）', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, level: 349, skillLv: 290, targetEnhance: 14, useCrownArmor: false, usePendant: true, useNetherRing: true, note: 'P8 +14；无冠甲' },
  { id: 'F1', label: '高配十祖合法面板（无冠甲）', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, level: 350, skillLv: 310, targetEnhance: 15, useCrownArmor: false, usePendant: true, useNetherRing: true, note: 'P8 上限 +15；无冠甲' },
  { id: 'E1C', label: '冠甲成长面板 E（合法取得冠甲后）', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, level: 349, skillLv: 290, targetEnhance: 14, useCrownArmor: true, usePendant: true, useNetherRing: true, note: 'P8 +14；冠甲仅限首轮压制（夔荒掉落）后' },
  { id: 'F1C', label: '冠甲成长面板 F（合法取得冠甲后）', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, level: 350, skillLv: 310, targetEnhance: 15, useCrownArmor: true, usePendant: true, useNetherRing: true, note: 'P8 +15；冠甲仅限首轮压制后' },
  { id: 'L2', label: '无古地府依赖·推荐主线路线面板', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, level: 347, skillLv: 270, targetEnhance: 8, useCrownArmor: false, usePendant: true, useNetherRing: false, note: 'P8 +8；无冠甲、无古地府归流 flag/幽冥归流戒（eq_asc_t8_ring1 顶位）' },
  { id: 'L3', label: '无古地府依赖·较低成长面板', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, level: 348, skillLv: 270, targetEnhance: 6, useCrownArmor: false, usePendant: true, useNetherRing: false, note: 'P8 +6；无冠甲、无古地府依赖；词缀由生产生成器固定种子生成' },
];

export function getR1PanelDef(id) {
  const def = R1_PANEL_DEFS.find((p) => p.id === id);
  if (!def) throw new Error('unknown R1 panel ' + id);
  return def;
}

function panelSeed(id) {
  let h = 0xC05B2026;
  for (let i = 0; i < id.length; i++) h = (Math.imul(h, 31) + id.charCodeAt(i)) >>> 0;
  return h;
}

export function buildR1PanelState(id) {
  const def = getR1PanelDef(id);
  const state = createInitialGameState(`R1Panel-${def.id}`, { now: PANEL_NOW });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.level = def.level;
  for (const sk of Object.values(state.skills)) sk.level = def.skillLv;
  state.lastSavedAt = PANEL_NOW;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  if (def.useNetherRing) {
    // 仅用于合法装备幽冥归流戒的面板（A1~F1C）；L2/L3 明确不授予该 flag
    grantPlotFlag(state, 'flag_v12_netherworld_returned_to_core');
  }
  syncUnlockedMaps(state);
  enterVolume12(state, PANEL_NOW);
  // 权威证据链：生产夹具（节点/谜题/首领/任务/研究操作证据 + 权威升级）
  testPrepareV12AuthorityEvidenceUpTo(state, def.authority);
  const v12 = ensureVolume12State(state);
  v12.r29InternalTier = def.r29InternalTier;
  v12.r29StageId = def.stageId;
  v12.xiandiInternalSubStage = 'peak';
  v12.jidaoSubStage = 'none';
  for (const mid of [
    'xii_m17_ancestor_slumber_gate',
    ...VOLUME12_CORE_MAP_IDS,
    'xii_m22_myriad_ancestor_altar_periphery',
    'xii_m23_ten_ancestor_oblivion_hall',
    'xii_m24_primordial_ultimate_altar',
  ]) {
    if (!state.unlockedMaps.includes(mid)) state.unlockedMaps.push(mid);
  }
  // 道痕洞察：由该面板已完成证据中经生产校验通过的合法道痕来源求和（不使用 test helper 的 setMinDao 直写）
  const evidence = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
  const verifiedDaoIds = Array.isArray(evidence.verifiedDaoSourcesRecorded) ? evidence.verifiedDaoSourcesRecorded : [];
  const verifiedDaoSum = verifiedDaoIds.reduce((a, sid) => a + (VOLUME12_DAO_TRACE_SOURCE_MAP[sid]?.amount ?? 0), 0);
  const daoFromSources = Math.min(VOLUME12_DAO_TRACE_MAX, verifiedDaoSum);
  v12.daoTraceInsight = daoFromSources;
  v12.v12CorruptionLastSettledAt = PANEL_NOW;
  state.bossRespawns = {};

  // L2/L3：剥离古地府归流 flag（权威证据夹具可能附带），证明面板属性/装备/准入不依赖该 flag
  if (!def.useNetherRing && Array.isArray(state.lore?.plotFlags)) {
    state.lore.plotFlags = state.lore.plotFlags.filter((f) => f !== 'flag_v12_netherworld_returned_to_core');
  }
  // 明确审计：无 v12ExploreStatBonuses / xiExploreStatBonuses / pending 权益
  v12.v12ExploreStatBonuses = undefined;
  if (state.aboveHeavens) state.aboveHeavens.xiExploreStatBonuses = undefined;

  const rng = mulberry32(panelSeed(def.id));
  const slots = gearFor(def);
  const gearRows = [];
  const operations = [];
  for (const [slot, itemId] of slots) {
    const d = ITEMS[itemId];
    if (!d) throw new Error('missing item ' + itemId);
    const uid = `r1panel_${def.id}_${slot}_${itemId}`;
    const affixes = generateEquipmentAffixes('primordial', 29, rng);
    state.inventory.push({ uid, itemId, quantity: 1, rarity: 'primordial', locked: true, enhanceLevel: 0, affixes });
    const eqRes = equipInventoryItem(state, uid, { targetSlot: slot });
    if (!eqRes.ok) throw new Error(`equip ${def.id}/${slot}: ${eqRes.reason}`);
    const registered = isV12StrengtheningRegisteredItem(itemId);
    if (registered) {
      const plan = getV12EquipmentStrengtheningCost(state, uid, def.targetEnhance);
      if (!plan.ok) throw new Error(`cost ${def.id}/${itemId}: ${plan.code} ${plan.reason}`);
      if (!plan.eligibility.ok) throw new Error(`elig ${def.id}/${itemId}: ${plan.eligibility.code} ${plan.eligibility.reason}`);
      // R1 仅评估面板数值，不追踪材料库存来源；记录累计成本用于 08 经济影响与来源说明
      const costs = [];
      for (const c of plan.cumulativeCosts) {
        state.inventory.push({ uid: `r1mat_${def.id}_${slot}_${c.itemId}`, itemId: c.itemId, quantity: c.count, rarity: 'primordial', locked: false, enhanceLevel: 0, affixes: [] });
        costs.push({ itemId: c.itemId, count: c.count });
      }
      const res = executeV12EquipmentStrengthening(state, {
        uid, mode: 'target', targetLevel: def.targetEnhance, opId: `r1panel_${def.id}_${slot}_t${def.targetEnhance}`,
      }, PANEL_NOW + 1000);
      if (!res.ok) throw new Error(`strengthen ${def.id}/${itemId}: ${res.code} ${res.message}`);
      operations.push({ uid, itemId, fromLevel: res.fromLevel, toLevel: res.toLevel, spent: res.spent, totalMaterialUnits: res.totalMaterialUnits, costs });
    }
    const eqAfter = state.equipment[slot];
    gearRows.push({
      slot, itemId, name: d.name, tier: d.v12GearResonanceTier ?? null, rarity: eqAfter.rarity,
      enhanceLevel: eqAfter.enhanceLevel ?? 0, registered, affixes: eqAfter.affixes,
      baseStats: d.baseStats, sourceHint: d.sourceHint ?? null,
      mountRule: d.v12MountRule ?? d.source ?? null,
    });
  }
  const finalEvidence = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
  const stats = computeDerivedStats(state);
  const panel = evaluateV12PanelMultipliers(state);
  const gearMult = evaluateV12GearMultiplier(state);
  const stageDef = VOLUME12_R29_CANONICAL_STAGES.find((x) => x.id === def.stageId);
  const netherworldFlag = state.lore.plotFlags.includes('flag_v12_netherworld_returned_to_core');
  return {
    def, state, stats,
    record: {
      panelId: def.id, label: def.label, group: def.group, note: def.note,
      evidenceClass: 'SOURCE_ACCOUNTED_PANEL',
      evidenceClassDefinition: '逐项列出来源映射的合法配置面板：装备/强化/词缀均经生产API与固定种子生成，道痕洞察取自已校验来源之和，不注入 v12ExploreStatBonuses/pending权益/高原/真结局/未来装备',
      naturalProgressionReplayVerified: false,
      authorityLevel: def.authority, stageId: def.stageId, stageLabel: stageDef?.name ?? def.stageId,
      r29InternalTier: def.r29InternalTier, jidaoSubStage: 'none',
      level: def.level, skillLv: def.skillLv,
      daoTracedInsight: daoFromSources,
      daoSourceCount: verifiedDaoIds.length,
      daoSourceSum: verifiedDaoSum,
      targetEnhance: def.targetEnhance, useCrownArmor: def.useCrownArmor, usePendant: def.usePendant, useNetherRing: def.useNetherRing,
      usesNetherworldFlag: netherworldFlag,
      equipmentDependsOnNetherworldFlag: def.useNetherRing,
      netherworldFlagStrippedForNoNetherPanel: !def.useNetherRing,
      affixMode: 'production_generateEquipmentAffixes_primordial_r29_fixed_seed',
      affixSeed: panelSeed(def.id),
      v12ExploreStatBonuses: null,
      xiExploreStatBonuses: null,
      pendingEntitlementsIncluded: false,
      gear: gearRows,
      strengtheningOperations: operations,
      materialsTotalUnits: operations.reduce((a, o) => a + o.totalMaterialUnits, 0),
      authorityEvidence: {
        authorityLevel: finalEvidence?.authorityLevel ?? null,
        verifiedDaoSourceCount: verifiedDaoIds.length,
        evidenceSource: 'testPrepareV12AuthorityEvidenceUpTo（P0→Px 权威证据链生产夹具）',
      },
      stats: {
        maxHp: stats.maxHp, maxQi: stats.maxQi, atk: stats.atk, def: stats.def,
        attackSpeed: stats.attackSpeed, hitRate: stats.hitRate, dodgeRate: stats.dodgeRate,
        critRate: stats.critRate, critDmg: stats.critDmg, critDmgReduction: stats.critDmgReduction,
        ignoreDefRate: stats.ignoreDefRate, ignoreDodgeRate: stats.ignoreDodgeRate, combatPower: stats.combatPower,
      },
      panelMultipliers: { mRealm: panel.mRealm, mGear: panel.mGear, mSys: panel.mSys, mPanel: panel.mPanel ?? null, gearMult: gearMult.mGear, mSysComponents: panel.components ?? null },
    },
  };
}
