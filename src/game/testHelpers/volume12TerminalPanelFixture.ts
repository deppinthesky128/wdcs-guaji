// @ts-nocheck
// Stage XII-CONTENT-05-IMPL-D: source-accounted terminal panels D0-D6.
import { createInitialGameState } from '../systems/saveSystem';
import { toggleModPack } from '../systems/characterAppearanceSystem';
import { grantPlotFlag } from '../systems/plotProgressSystem';
import { syncUnlockedMaps } from '../systems/questSystem';
import {
  enterVolume12,
  ensureVolume12State,
  extractV12AuthorityEvidenceFromState,
  resolveVerifiedV12AuthorityEvidence,
} from '../systems/volume12System';
import { computeDerivedStats } from '../systems/statsSystem';
import { evaluateV12PanelMultipliers, evaluateV12GearMultiplier } from '../systems/v12ScalingMath';
import { equipInventoryItem, generateEquipmentAffixes } from '../systems/inventorySystem';
import {
  executeV12EquipmentStrengthening,
  getV12EquipmentStrengtheningCost,
  isV12StrengtheningRegisteredItem,
} from '../systems/volume12EquipmentStrengtheningSystem';
import { testPrepareV12AuthorityEvidenceUpTo } from '../testHelpers/v12TestHelpers';
import {
  VOLUME12_R29_CANONICAL_STAGES,
  VOLUME12_CORE_MAP_IDS,
  VOLUME12_DAO_TRACE_SOURCE_MAP,
  VOLUME12_DAO_TRACE_MAX,
} from '../data/volume12WorldData';
import { ITEMS } from '../data/items';

export const PANEL_NOW = Date.UTC(2026, 11, 19, 6, 0, 0);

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

export const D_PANEL_DEFS = [
  { id: 'D0', label: 'P9未达祭道深层阻断对照', authority: 'P9', stageId: 'r29_jidao_steady', r29InternalTier: 10, jidaoSubStage: 'steady', level: 350, skillLv: 300, targetEnhance: 10, useCrownArmor: false, usePendant: true, useNetherRing: true, note: 'P9 + order11(祭道稳固)；C02/C03 阻断' },
  { id: 'D1', label: 'P10但order11的C02阻断对照', authority: 'P10', stageId: 'r29_jidao_steady', r29InternalTier: 10, jidaoSubStage: 'steady', level: 351, skillLv: 310, targetEnhance: 10, useCrownArmor: false, usePendant: true, useNetherRing: true, note: 'P10 + order11；仅 C02 阻断' },
  { id: 'D2', label: 'P10 order12首次终局低配', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 352, skillLv: 320, targetEnhance: 9, useCrownArmor: false, usePendant: true, useNetherRing: true, note: 'P10 + order12 祭道深耕 +9；无冠甲' },
  { id: 'D3', label: 'P10 order12推荐终局', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 354, skillLv: 330, targetEnhance: 12, useCrownArmor: false, usePendant: true, useNetherRing: true, note: 'P10 + order12 +12；无冠甲（推荐）' },
  { id: 'D4', label: 'P10 order12高配终局', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 355, skillLv: 340, targetEnhance: 15, useCrownArmor: true, usePendant: true, useNetherRing: true, note: 'P10 + order12 +15；冠甲（合法取得后）' },
  { id: 'D5', label: '无古地府推荐终局', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 354, skillLv: 330, targetEnhance: 12, useCrownArmor: false, usePendant: true, useNetherRing: false, note: 'P10 + order12 +12；无冠甲、无古地府归流 flag/幽冥戒' },
  { id: 'D6', label: '无始祖冠甲高配替代路线', authority: 'P10', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 355, skillLv: 340, targetEnhance: 15, useCrownArmor: false, usePendant: true, useNetherRing: true, note: 'P10 + order12 +15；无冠甲替代路线' },
];
export function getDPanelDef(id) {
  const d = D_PANEL_DEFS.find((p) => p.id === id);
  if (!d) throw new Error('unknown D panel ' + id);
  return d;
}
function panelSeed(id) { let h = 0xD05B2026; for (let i = 0; i < id.length; i++) h = (Math.imul(h, 31) + id.charCodeAt(i)) >>> 0; return h; }

export function buildDPanelState(id) {
  const def = getDPanelDef(id);
  const state = createInitialGameState(`DPanel-${def.id}`, { now: PANEL_NOW });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29; state.stage = 'immortal'; state.spiritRoot.awakened = true;
  state.level = def.level;
  for (const sk of Object.values(state.skills)) sk.level = def.skillLv;
  state.lastSavedAt = PANEL_NOW;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  if (def.useNetherRing) grantPlotFlag(state, 'flag_v12_netherworld_returned_to_core');
  syncUnlockedMaps(state);
  enterVolume12(state, PANEL_NOW);
  testPrepareV12AuthorityEvidenceUpTo(state, def.authority);
  const v12 = ensureVolume12State(state);
  v12.r29InternalTier = def.r29InternalTier;
  v12.r29StageId = def.stageId;
  v12.xiandiInternalSubStage = 'peak';
  v12.jidaoSubStage = def.jidaoSubStage;
  for (const mid of ['xii_m17_ancestor_slumber_gate', ...VOLUME12_CORE_MAP_IDS, 'xii_m22_myriad_ancestor_altar_periphery', 'xii_m23_ten_ancestor_oblivion_hall', 'xii_m24_primordial_ultimate_altar']) {
    if (!state.unlockedMaps.includes(mid)) state.unlockedMaps.push(mid);
  }
  const evidence = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
  const verifiedDaoIds = Array.isArray(evidence.verifiedDaoSourcesRecorded) ? evidence.verifiedDaoSourcesRecorded : [];
  const verifiedDaoSum = verifiedDaoIds.reduce((a, sid) => a + (VOLUME12_DAO_TRACE_SOURCE_MAP[sid]?.amount ?? 0), 0);
  v12.daoTraceInsight = Math.min(VOLUME12_DAO_TRACE_MAX, verifiedDaoSum);
  v12.v12CorruptionLastSettledAt = PANEL_NOW;
  state.bossRespawns = {};
  if (!def.useNetherRing && Array.isArray(state.lore?.plotFlags)) {
    state.lore.plotFlags = state.lore.plotFlags.filter((f) => f !== 'flag_v12_netherworld_returned_to_core');
  }
  v12.v12ExploreStatBonuses = undefined;
  if (state.aboveHeavens) state.aboveHeavens.xiExploreStatBonuses = undefined;

  const rng = mulberry32(panelSeed(def.id));
  const gearRows = []; const operations = [];
  for (const [slot, itemId] of gearFor(def)) {
    const d = ITEMS[itemId]; if (!d) throw new Error('missing item ' + itemId);
    const uid = `dpanel_${def.id}_${slot}_${itemId}`;
    const affixes = generateEquipmentAffixes('primordial', 29, rng);
    state.inventory.push({ uid, itemId, quantity: 1, rarity: 'primordial', locked: true, enhanceLevel: 0, affixes });
    const eqRes = equipInventoryItem(state, uid, { targetSlot: slot });
    if (!eqRes.ok) throw new Error(`equip ${def.id}/${slot}: ${eqRes.reason}`);
    const registered = isV12StrengtheningRegisteredItem(itemId);
    if (registered) {
      const plan = getV12EquipmentStrengtheningCost(state, uid, def.targetEnhance);
      if (!plan.ok) throw new Error(`cost ${def.id}/${itemId}: ${plan.code} ${plan.reason}`);
      if (!plan.eligibility.ok) throw new Error(`elig ${def.id}/${itemId}: ${plan.eligibility.code} ${plan.eligibility.reason}`);
      const costs = [];
      for (const c of plan.cumulativeCosts) {
        state.inventory.push({ uid: `dmat_${def.id}_${slot}_${c.itemId}`, itemId: c.itemId, quantity: c.count, rarity: 'primordial', locked: false, enhanceLevel: 0, affixes: [] });
        costs.push({ itemId: c.itemId, count: c.count });
      }
      const res = executeV12EquipmentStrengthening(state, { uid, mode: 'target', targetLevel: def.targetEnhance, opId: `dpanel_${def.id}_${slot}_t${def.targetEnhance}` }, PANEL_NOW + 1000);
      if (!res.ok) throw new Error(`strengthen ${def.id}/${itemId}: ${res.code} ${res.message}`);
      operations.push({ uid, itemId, fromLevel: res.fromLevel, toLevel: res.toLevel, spent: res.spent, totalMaterialUnits: res.totalMaterialUnits, costs });
    }
    const eqAfter = state.equipment[slot];
    gearRows.push({ slot, itemId, name: d.name, tier: d.v12GearResonanceTier ?? null, rarity: eqAfter.rarity, enhanceLevel: eqAfter.enhanceLevel ?? 0, registered, affixes: eqAfter.affixes, baseStats: d.baseStats, sourceHint: d.sourceHint ?? null });
  }
  const finalEvidence = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
  const stats = computeDerivedStats(state);
  const panel = evaluateV12PanelMultipliers(state);
  const gearMult = evaluateV12GearMultiplier(state);
  const stageDef = VOLUME12_R29_CANONICAL_STAGES.find((x) => x.id === def.stageId);
  return {
    def, state, stats,
    record: {
      panelId: def.id, label: def.label, note: def.note,
      evidenceClass: 'SOURCE_ACCOUNTED_PANEL',
      evidenceClassDefinition: '逐项列出来源映射的合法配置面板：装备/强化/词缀均经生产API与固定种子生成，道痕由已校验来源求和，不注入 v12ExploreStatBonuses/pending权益/高原/真结局/未来属性',
      naturalProgressionReplayVerified: false,
      authorityLevel: def.authority, stageId: def.stageId, stageLabel: stageDef?.label ?? def.stageId, r29InternalTier: def.r29InternalTier, jidaoSubStage: def.jidaoSubStage,
      level: def.level, skillLv: def.skillLv, daoTracedInsight: v12.daoTraceInsight, daoSourceCount: verifiedDaoIds.length, daoSourceSum: verifiedDaoSum,
      targetEnhance: def.targetEnhance, useCrownArmor: def.useCrownArmor, usePendant: def.usePendant, useNetherRing: def.useNetherRing,
      usesNetherworldFlag: state.lore.plotFlags.includes('flag_v12_netherworld_returned_to_core'),
      equipmentDependsOnNetherworldFlag: def.useNetherRing,
      affixMode: 'production_generateEquipmentAffixes_primordial_r29_fixed_seed', affixSeed: panelSeed(def.id),
      v12ExploreStatBonuses: null, xiExploreStatBonuses: null, pendingEntitlementsIncluded: false,
      futureAttrAllocated: 0, fourPillarAttrIncluded: false, plateauAttrIncluded: false, trueEndingAttrIncluded: false,
      gear: gearRows, strengtheningOperations: operations,
      authorityEvidence: { authorityLevel: finalEvidence?.authorityLevel ?? null, verifiedDaoSourceCount: verifiedDaoIds.length, evidenceSource: 'testPrepareV12AuthorityEvidenceUpTo（P0→Px 权威证据链生产夹具）' },
      stats: { maxHp: stats.maxHp, maxQi: stats.maxQi, atk: stats.atk, def: stats.def, attackSpeed: stats.attackSpeed, hitRate: stats.hitRate, dodgeRate: stats.dodgeRate, critRate: stats.critRate, critDmg: stats.critDmg, critDmgReduction: stats.critDmgReduction, ignoreDefRate: stats.ignoreDefRate, ignoreDodgeRate: stats.ignoreDodgeRate, combatPower: stats.combatPower },
      panelMultipliers: { mRealm: panel.mRealm, mGear: panel.mGear, mSys: panel.mSys, mPanel: panel.mPanel ?? null, gearMult: gearMult.mGear },
    },
  };
}
