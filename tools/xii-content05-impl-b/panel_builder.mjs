// Shared legal combat panel builder for IMPL-B (real production equipment, strengthening ops & computeDerivedStats).
import { createInitialGameState } from '../../src/game/systems/saveSystem.ts';
import { toggleModPack } from '../../src/game/systems/characterAppearanceSystem.ts';
import { grantPlotFlag } from '../../src/game/systems/plotProgressSystem.ts';
import { syncUnlockedMaps } from '../../src/game/systems/questSystem.ts';
import { enterVolume12 } from '../../src/game/systems/volume12System.ts';
import { computeDerivedStats } from '../../src/game/systems/statsSystem.ts';
import { evaluateV12PanelMultipliers, evaluateV12GearMultiplier } from '../../src/game/systems/v12ScalingMath.ts';
import { addItemToInventory, equipInventoryItem, generateEquipmentAffixes } from '../../src/game/systems/inventorySystem.ts';
import {
  executeV12EquipmentStrengthening,
  getV12EquipmentStrengtheningCost,
  isV12StrengtheningRegisteredItem,
} from '../../src/game/systems/volume12EquipmentStrengtheningSystem.ts';
import { testPrepareV12AuthorityEvidenceUpTo } from '../../src/game/testHelpers/v12TestHelpers.ts';
import { VOLUME12_R29_CANONICAL_STAGES, VOLUME12_CORE_MAP_IDS } from '../../src/game/data/volume12WorldData.ts';
import { ITEMS } from '../../src/game/data/items.ts';

export const PANEL_NOW = Date.UTC(2026, 11, 18, 4, 0, 0);

export const FIXTURE_AFFIXES = [
  { id: 'af_atk', stat: 'atk', label: '攻击', value: 100 },
  { id: 'af_hp', stat: 'maxHp', label: '气血', value: 100 },
  { id: 'af_def', stat: 'def', label: '防御', value: 100 },
  { id: 'af_cd', stat: 'critDmg', label: '暴伤', value: 0.2 },
];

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
  if (def.usePendant) slots.push(['necklace', BASE_GEAR.necklace]);
  else slots.push(['necklace', 'eq_asc_t7_necklace']);
  if (def.useNetherRing) slots.push(['ring2', BASE_GEAR.ring2]);
  else slots.push(['ring1', 'eq_asc_t8_ring1']);
  return slots;
}

export const PANEL_DEFS = [
  { id: 'A', label: '首次护法挑战', group: 'protector', authority: 'P7', stageId: 'r29_half_jidao_6', r29InternalTier: 6, jidaoSubStage: 'none', level: 345, skillLv: 210, dao: 104, targetEnhance: 8, useCrownArmor: false, usePendant: false, useNetherRing: true, affixMode: 'fixture', note: 'P7 +8；T1 顶位、无 P8 项链、无冠甲、无古地府依赖问题（有归流戒）' },
  { id: 'B', label: '推荐护法挑战', group: 'protector', authority: 'P7', stageId: 'r29_half_jidao_7', r29InternalTier: 7, jidaoSubStage: 'none', level: 346, skillLv: 230, dao: 107, targetEnhance: 10, useCrownArmor: false, usePendant: false, useNetherRing: true, affixMode: 'fixture', note: 'P7 +10；无冠甲/无 P8 项链' },
  { id: 'C', label: '高配护法挑战', group: 'protector', authority: 'P7', stageId: 'r29_half_jidao_8', r29InternalTier: 8, jidaoSubStage: 'none', level: 347, skillLv: 250, dao: 110, targetEnhance: 12, useCrownArmor: false, usePendant: false, useNetherRing: true, affixMode: 'fixture', note: 'P7 上限 +12；无冠甲/无 P8 项链' },
  { id: 'D', label: '首次十祖挑战', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 348, skillLv: 270, dao: 120, targetEnhance: 12, useCrownArmor: false, usePendant: true, useNetherRing: true, affixMode: 'fixture', note: 'P8 +12；排除始祖冠甲（禁止循环证明）' },
  { id: 'E0', label: '推荐十祖挑战（无始祖冠甲）', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 349, skillLv: 290, dao: 122, targetEnhance: 14, useCrownArmor: false, usePendant: true, useNetherRing: true, affixMode: 'fixture', note: 'P8 +14；无冠甲（用于全部十祖首次挑战验证）' },
  { id: 'F0', label: '高配十祖挑战（无始祖冠甲）', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 350, skillLv: 310, dao: 125, targetEnhance: 15, useCrownArmor: false, usePendant: true, useNetherRing: true, affixMode: 'fixture', note: 'P8 上限 +15；无冠甲' },
  { id: 'E', label: '推荐十祖挑战（合法取得冠甲后）', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 349, skillLv: 290, dao: 122, targetEnhance: 14, useCrownArmor: true, usePendant: true, useNetherRing: true, affixMode: 'fixture', note: 'P8 +14；冠甲仅限合法取得后（首轮压制/夔荒掉落）' },
  { id: 'F', label: '高配十祖挑战（合法取得冠甲后）', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 350, skillLv: 310, dao: 125, targetEnhance: 15, useCrownArmor: true, usePendant: true, useNetherRing: true, affixMode: 'fixture', note: 'P8 +15；冠甲仅限合法取得后' },
  { id: 'G', label: '首次高原意识挑战（IMPL-D 交接）', group: 'plateau', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 356, skillLv: 350, dao: 150, targetEnhance: 18, useCrownArmor: true, usePendant: true, useNetherRing: true, affixMode: 'fixture', note: '保留给 IMPL-D；本阶段不用于 Boss 实测' },
  { id: 'H', label: '推荐高原意识挑战（IMPL-D 交接）', group: 'plateau', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 358, skillLv: 365, dao: 150, targetEnhance: 19, useCrownArmor: true, usePendant: true, useNetherRing: true, affixMode: 'fixture', note: '保留给 IMPL-D' },
  { id: 'I', label: '高配高原意识挑战（IMPL-D 交接）', group: 'plateau', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 360, skillLv: 380, dao: 150, targetEnhance: 20, useCrownArmor: true, usePendant: true, useNetherRing: true, affixMode: 'fixture', note: '保留给 IMPL-D' },
  { id: 'L0', label: '不依赖古地府的主线装备面板', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 349, skillLv: 290, dao: 122, targetEnhance: 12, useCrownArmor: false, usePendant: true, useNetherRing: false, affixMode: 'fixture', note: '无古地府归流 flag/无幽冥归流戒（以 eq_asc_t8_ring1 顶位，未注册不可强化）；不含冠甲' },
  { id: 'L1', label: '较低强化·普通合法词缀主线面板', group: 'ancestor', authority: 'P8', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 348, skillLv: 270, dao: 120, targetEnhance: 6, useCrownArmor: false, usePendant: true, useNetherRing: false, affixMode: 'generated', note: '全注册装备 +6，词缀为生产 generateEquipmentAffixes 固定种子生成（普通合法词缀）；无古地府依赖、无冠甲' },
];

export function getPanelDef(id) {
  const def = PANEL_DEFS.find((p) => p.id === id);
  if (!def) throw new Error('unknown panel ' + id);
  return def;
}

export function buildPanelState(id) {
  const def = getPanelDef(id);
  const state = createInitialGameState(`Panel-${def.id}`, { now: PANEL_NOW });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.level = def.level;
  for (const sk of Object.values(state.skills)) sk.level = def.skillLv;
  state.lastSavedAt = PANEL_NOW;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  if (def.useNetherRing) {
    // only used to legally craft/equip the nether ring in panels that explicitly include it
    grantPlotFlag(state, 'flag_v12_netherworld_returned_to_core');
  }
  syncUnlockedMaps(state);
  enterVolume12(state, PANEL_NOW);
  testPrepareV12AuthorityEvidenceUpTo(state, def.authority);
  state.volume12.daoTraceInsight = def.dao;
  state.volume12.r29InternalTier = def.r29InternalTier;
  state.volume12.r29StageId = def.stageId;
  state.volume12.xiandiInternalSubStage = 'peak';
  state.volume12.jidaoSubStage = def.jidaoSubStage;
  for (const mid of [
    'xii_m17_ancestor_slumber_gate',
    ...VOLUME12_CORE_MAP_IDS,
    'xii_m22_myriad_ancestor_altar_periphery',
    'xii_m23_ten_ancestor_oblivion_hall',
    'xii_m24_primordial_ultimate_altar',
  ]) {
    if (!state.unlockedMaps.includes(mid)) state.unlockedMaps.push(mid);
  }
  state.volume12.v12CorruptionLastSettledAt = PANEL_NOW;
  state.bossRespawns = {};

  const rng = mulberry32(0xC05B2026);
  const slots = gearFor(def);
  const gearRows = [];
  const operations = [];
  for (const [slot, itemId] of slots) {
    const d = ITEMS[itemId];
    if (!d) throw new Error('missing item ' + itemId);
    const uid = `panel_${def.id}_${slot}_${itemId}`;
    const affixes = def.affixMode === 'generated' ? generateEquipmentAffixes('primordial', 29, rng) : FIXTURE_AFFIXES;
    state.inventory.push({ uid, itemId, quantity: 1, rarity: 'primordial', locked: false, enhanceLevel: 0, affixes });
    const eqRes = equipInventoryItem(state, uid, { targetSlot: slot });
    if (!eqRes.ok) throw new Error(`equip ${def.id}/${slot}: ${eqRes.reason}`);
    const registered = isV12StrengtheningRegisteredItem(itemId);
    if (registered) {
      const plan = getV12EquipmentStrengtheningCost(state, uid, def.targetEnhance);
      if (!plan.ok) throw new Error(`cost ${def.id}/${itemId}: ${plan.code} ${plan.reason}`);
      if (!plan.eligibility.ok) throw new Error(`elig ${def.id}/${itemId}: ${plan.eligibility.code} ${plan.eligibility.reason}`);
      for (const c of plan.cumulativeCosts) addItemToInventory(state, c.itemId, c.count);
      const res = executeV12EquipmentStrengthening(state, {
        uid, mode: 'target', targetLevel: def.targetEnhance, opId: `panel_${def.id}_${slot}_t${def.targetEnhance}`,
      }, PANEL_NOW + 1000);
      if (!res.ok) throw new Error(`strengthen ${def.id}/${itemId}: ${res.code} ${res.message}`);
      operations.push({ uid, itemId, fromLevel: res.fromLevel, toLevel: res.toLevel, spent: res.spent, totalMaterialUnits: res.totalMaterialUnits });
    }
    const eqAfter = state.equipment[slot];
    gearRows.push({
      slot, itemId, name: d.name, tier: d.v12GearResonanceTier ?? null, rarity: eqAfter.rarity,
      enhanceLevel: eqAfter.enhanceLevel ?? 0, registered, affixes: eqAfter.affixes,
      baseStats: d.baseStats, sourceHint: d.sourceHint ?? null,
    });
  }
  const stats = computeDerivedStats(state);
  const panel = evaluateV12PanelMultipliers(state);
  const gearMult = evaluateV12GearMultiplier(state);
  const stageDef = VOLUME12_R29_CANONICAL_STAGES.find((x) => x.id === def.stageId);
  return {
    def, state, stats,
    record: {
      panelId: def.id, label: def.label, group: def.group, note: def.note,
      evidenceGrade: 'RUNTIME_VERIFIED',
      panelKind: 'LEGAL_CONFIGURED_FIXTURE_PANEL（真实装备/材料/强化操作/computeDerivedStats；词缀为固定夹具或生产生成器固定种子）',
      authorityLevel: def.authority, stageId: def.stageId, stageLabel: stageDef?.name ?? def.stageId,
      r29InternalTier: def.r29InternalTier, jidaoSubStage: def.jidaoSubStage,
      level: def.level, skillLv: def.skillLv, daoTracedInsight: def.dao,
      targetEnhance: def.targetEnhance, useCrownArmor: def.useCrownArmor, usePendant: def.usePendant, useNetherRing: def.useNetherRing,
      affixMode: def.affixMode,
      gear: gearRows,
      strengtheningOperations: operations,
      materialsTotalUnits: operations.reduce((a, o) => a + o.totalMaterialUnits, 0),
      stats: {
        maxHp: stats.maxHp, maxQi: stats.maxQi, atk: stats.atk, def: stats.def,
        attackSpeed: stats.attackSpeed, hitRate: stats.hitRate, dodgeRate: stats.dodgeRate,
        critRate: stats.critRate, critDmg: stats.critDmg, critDmgReduction: stats.critDmgReduction,
        ignoreDefRate: stats.ignoreDefRate, ignoreDodgeRate: stats.ignoreDodgeRate, combatPower: stats.combatPower,
      },
      panelMultipliers: { mRealm: panel.mRealm, mGear: panel.mGear, mSys: panel.mSys, mPanel: panel.mPanel ?? null, gearMult: gearMult.mGear },
      pendingEntitlementsIncluded: false,
    },
  };
}
