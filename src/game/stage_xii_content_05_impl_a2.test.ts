import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Volume12View } from '../components/Volume12View';
import { REALMS } from './data/realms';
import { ITEMS } from './data/items';
import {
  V12_STRENGTHENING_CAP_BY_AUTHORITY,
  V12_STRENGTHENING_LEVEL_COSTS,
  V12_STRENGTHENING_PANEL_TARGETS,
  V12_STRENGTHENING_REGISTERED_IDS,
  V12_STRENGTHENING_REGISTRY,
} from './data/volume12StrengtheningData';
import {
  executeV12EquipmentStrengthening,
  getV12EquipmentStrengtheningCost,
  getV12EquipmentStrengtheningEligibility,
  getV12EquipmentStrengtheningOverview,
  getV12EquipmentStrengtheningPreview,
  getV12StrengtheningCapForAuthority,
  getV12StrengtheningCostForRange,
  getV12StrengtheningStageName,
  isV12StrengtheningRegisteredItem,
  sanitizeV12EquipmentEnhanceLevels,
} from './systems/volume12EquipmentStrengtheningSystem';
import {
  createDefaultV12StrengtheningState,
  parseStoredEnhanceLevel,
  sanitizeV12StrengtheningState,
} from './systems/volume12StrengtheningState';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  addItemToInventory,
  dismantleEquipmentItem,
  equipInventoryItem,
  getItemCount,
  sellInventoryItem,
  unequipSlot,
} from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import {
  SAVE_SLOT_IDS,
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { evaluateV12GearMultiplier, evaluateV12PanelMultipliers } from './systems/v12ScalingMath';
import {
  checkGlobalSaveWriteAccess,
  checkV12OperationAuthority,
  cloneVolume12State,
  enterVolume12,
  evaluateV12ShatterOriginReadiness,
  executeV12C05WorldSeal,
  getV12C05WorldSealReadiness,
  runWithV12OfflineSettlementContext,
} from './systems/volume12System';
import { getV12C05PendingEntitlementsOverview } from './systems/volume12Content05System';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';
import type { EquipmentSlot, GameState, Volume12AuthorityLevel } from './types';

const T0 = Date.UTC(2026, 11, 18, 4, 0, 0);
const M22 = 'xii_m22_myriad_ancestor_altar_periphery';
const M23 = 'xii_m23_ten_ancestor_oblivion_hall';
const M24 = 'xii_m24_primordial_ultimate_altar';
const ST_DIR = path.resolve(process.cwd(), 'docs/design/volume12/content05/strengthening');
const WEAPON = 'eq_v12_t3_jidao_origin_sword';
const T1_WEAPON = 'eq_v12_t1_soul_river_blade';
const ARMOR = 'eq_v12_t3_ancestor_crown_armor';
const ALL_SLOTS: [EquipmentSlot, string][] = [
  ['weapon', WEAPON],
  ['top', ARMOR],
  ['cloak', 'eq_v12_t2_fiends_guard_cloak'],
  ['helmet', 'eq_v12_t2_abyss_gaze_crown'],
  ['shoes', 'eq_v12_t3_void_step_greaves'],
  ['belt', 'eq_v12_t2_samsara_purify_belt'],
  ['gloves', 'eq_v12_t3_primal_shatter_gauntlets'],
  ['necklace', 'eq_v12_t3_celestial_origin_pendant'],
  ['ring2', 'eq_v12_t2_nether_account_ring'],
];
const FIXTURE_AFFIXES = [
  { id: 'af_atk', stat: 'atk' as const, label: '攻击', value: 100 },
  { id: 'af_hp', stat: 'maxHp' as const, label: '气血', value: 100 },
  { id: 'af_def', stat: 'def' as const, label: '防御', value: 100 },
  { id: 'af_cd', stat: 'critDmg' as const, label: '暴伤', value: 0.2 },
];

function readJson(dir: string, name: string): any {
  return JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
}

let seq = 0;
function clock(): number {
  seq += 1;
  return T0 + seq * 1_000_000;
}

function mkState(authority: Volume12AuthorityLevel = 'P10'): GameState {
  const state = createInitialGameState('C05-IMPL-A2', { now: T0 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.level = 360;
  for (const sk of Object.values(state.skills)) sk.level = 380;
  state.lastSavedAt = T0;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  enterVolume12(state, T0);
  testPrepareV12AuthorityEvidenceUpTo(state, authority);
  for (const id of [M22, M23, M24, 'xii_m17_ancestor_slumber_gate', 'xii_m18_myriad_emperor_bastion']) {
    if (!state.unlockedMaps.includes(id)) state.unlockedMaps.push(id);
  }
  state.currentMapId = M22;
  state.volume12!.v12CorruptionLastSettledAt = T0;
  return state;
}

function pushEquipment(state: GameState, itemId: string, uid: string, enh = 0): void {
  state.inventory.push({
    uid, itemId, quantity: 1, rarity: 'primordial', locked: false, enhanceLevel: enh, affixes: FIXTURE_AFFIXES,
  });
}

function equipNew(state: GameState, itemId: string, slot: EquipmentSlot, uid = `eq_${itemId}_${slot}`, enh = 0): string {
  pushEquipment(state, itemId, uid, enh);
  const res = equipInventoryItem(state, uid, { targetSlot: slot });
  assert.equal(res.ok, true, `equip ${itemId} → ${slot}: ${res.reason}`);
  return uid;
}

function seedCost(state: GameState, uid: string, targetLevel: number): ReturnType<typeof getV12EquipmentStrengtheningCost> {
  const plan = getV12EquipmentStrengtheningCost(state, uid, targetLevel);
  assert.equal(plan.ok, true, `cost plan: ${plan.code} ${plan.reason ?? ''}`);
  for (const c of plan.cumulativeCosts) addItemToInventory(state, c.itemId, c.count);
  return plan;
}

function invSnapshot(state: GameState): string {
  return JSON.stringify(
    state.inventory
      .map((i) => ({ uid: i.uid, itemId: i.itemId, qty: i.quantity, enh: i.enhanceLevel ?? 0 }))
      .sort((a, b) => a.uid.localeCompare(b.uid))
  );
}

function seed(state: GameState, itemId: string, count: number): void {
  addItemToInventory(state, itemId, count);
}

function buildFixturePanel(targetId: 'A' | 'I'): { state: GameState; stats: ReturnType<typeof computeDerivedStats> } {
  const def = V12_STRENGTHENING_PANEL_TARGETS.find((p) => p.id === targetId)!;
  const state = createInitialGameState(`Panel-${def.id}`, { now: T0 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.level = def.level;
  for (const sk of Object.values(state.skills)) sk.level = def.skillLv;
  state.lastSavedAt = T0;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  enterVolume12(state, T0);
  testPrepareV12AuthorityEvidenceUpTo(state, def.authority as Volume12AuthorityLevel);
  state.volume12!.daoTraceInsight = def.dao;
  state.volume12!.r29InternalTier = def.stageId === 'r29_half_jidao_6' ? 6 : 10;
  state.volume12!.r29StageId = def.stageId as any;
  state.volume12!.xiandiInternalSubStage = 'peak';
  state.volume12!.jidaoSubStage = (def.stageId === 'r29_jidao_deep' ? 'deep' : 'none') as any;
  for (const id of ['xii_m17_ancestor_slumber_gate', 'xii_m18_myriad_emperor_bastion', M22, M23, M24]) {
    if (!state.unlockedMaps.includes(id)) state.unlockedMaps.push(id);
  }
  state.volume12!.v12CorruptionLastSettledAt = T0;
  state.bossRespawns = {};

  const slotItems: [EquipmentSlot, string][] = targetId === 'I'
    ? ALL_SLOTS
    : [
        ['weapon', WEAPON],
        ['top', 'eq_v12_t1_grey_mist_armor'],
        ['cloak', 'eq_v12_t2_fiends_guard_cloak'],
        ['helmet', 'eq_v12_t2_abyss_gaze_crown'],
        ['shoes', 'eq_v12_t3_void_step_greaves'],
        ['belt', 'eq_v12_t2_samsara_purify_belt'],
        ['gloves', 'eq_v12_t3_primal_shatter_gauntlets'],
        ['necklace', 'eq_asc_t7_necklace'],
        ['ring2', 'eq_v12_t2_nether_account_ring'],
      ];
  for (const [slot, itemId] of slotItems) {
    const uid = `panel_${def.id}_${slot}_${itemId}`;
    state.inventory.push({ uid, itemId, quantity: 1, rarity: 'primordial', locked: false, enhanceLevel: 0, affixes: FIXTURE_AFFIXES });
    const eqRes = equipInventoryItem(state, uid, { targetSlot: slot });
    assert.equal(eqRes.ok, true, `fixture equip ${slot}: ${eqRes.reason}`);
    if (isV12StrengtheningRegisteredItem(itemId)) {
      const plan = getV12EquipmentStrengtheningCost(state, uid, def.targetEnhance);
      assert.equal(plan.ok, true, `${def.id} ${uid}: ${plan.code} ${plan.reason ?? ''}`);
      for (const c of plan.cumulativeCosts) addItemToInventory(state, c.itemId, c.count);
      const res = executeV12EquipmentStrengthening(state, { uid, mode: 'target', targetLevel: def.targetEnhance, opId: `panel_${def.id}_${slot}_t${def.targetEnhance}` }, T0 + 1000);
      assert.equal(res.ok, true, `strengthen ${def.id} ${uid}: ${res.code} ${res.message}`);
    }
  }
  return { state, stats: computeDerivedStats(state) };
}

describe('Stage XII-CONTENT-05-IMPL-A2 祭道炼器·本源淬炼', () => {
  it('A01-A04: 注册表仅含 12 件 V12 高阶装备，来源完整，非注册/不存在/非装备目标拒绝', () => {
    assert.equal(V12_STRENGTHENING_REGISTERED_IDS.length, 12);
    const reg = readJson(ST_DIR, 'equipment-strengthening-registry.json').records;
    assert.equal(reg.registeredCount, 12);
    assert.equal(reg.rows.length, 12);
    for (const id of V12_STRENGTHENING_REGISTERED_IDS) {
      const def = ITEMS[id];
      assert.ok(def && def.category === 'equipment');
      assert.ok([1, 2, 3].includes(def.v12GearResonanceTier as number));
      assert.equal(def.modId, 'perfect_zhetian');
      assert.ok(isV12StrengtheningRegisteredItem(id));
      const row = reg.rows.find((r: any) => r.productionId === id);
      assert.ok(row && row.sources.length > 0, `${id} has verified sources`);
    }
    const crown = reg.rows.find((r: any) => r.productionId === ARMOR);
    assert.equal(crown.availability.beforeFirstProtectorP7, false);
    assert.equal(crown.availability.beforeFirstAncestorP8, false);
    assert.equal(crown.availability.crownArmorExcludedFromFirstChallenge, true);
    const pendant = reg.rows.find((r: any) => r.productionId === 'eq_v12_t3_celestial_origin_pendant');
    assert.equal(pendant.availability.beforeFirstProtectorP7, false);
    assert.equal(pendant.availability.beforeFirstAncestorP8, true);

    const state = mkState('P10');
    const oldUid = equipNew(state, 'eq_asc_t9_weapon', 'weapon', 'old_weapon', 0);
    assert.equal(getV12EquipmentStrengtheningEligibility(state, oldUid).code, 'UNREGISTERED_EQUIPMENT');
    assert.equal(getV12EquipmentStrengtheningEligibility(state, 'no_such_uid').code, 'INSTANCE_NOT_FOUND');
    assert.equal(getV12EquipmentStrengtheningEligibility(state, '').code, 'INSTANCE_NOT_FOUND');
    assert.equal(getV12EquipmentStrengtheningEligibility(state, 'x'.repeat(300)).code, 'INSTANCE_NOT_FOUND');
    state.inventory.push({ uid: 'mat_uid', itemId: 'mat_v12_soul_sand', quantity: 5, rarity: 'immortal', locked: false });
    assert.equal(getV12EquipmentStrengtheningEligibility(state, 'mat_uid').code, 'NOT_EQUIPMENT');
  });

  it('B01-B09: P0~P3 不开放；P4~P10 权限上限 +5/+8/+10/+12/+15/+18/+20', () => {
    assert.deepEqual({ ...V12_STRENGTHENING_CAP_BY_AUTHORITY }, {
      P0: 0, P1: 0, P2: 0, P3: 0, P4: 5, P5: 8, P6: 10, P7: 12, P8: 15, P9: 18, P10: 20,
    });
    for (const lv of ['P0', 'P1', 'P2', 'P3'] as Volume12AuthorityLevel[]) {
      assert.equal(getV12StrengtheningCapForAuthority(lv), 0);
      const s = mkState(lv);
      const uid = equipNew(s, T1_WEAPON, 'weapon', `low_${lv}`);
      seed(s, 'mat_v12_soul_sand', 100);
      const e = getV12EquipmentStrengtheningEligibility(s, uid);
      assert.equal(e.ok, false);
      assert.equal(e.code, 'AUTHORITY_DENIED', `${lv} 不开放强化`);
      const r = executeV12EquipmentStrengthening(s, { uid, mode: 'next' });
      assert.equal(r.ok, false);
      assert.equal(s.equipment.weapon!.enhanceLevel, 0);
      assert.equal(getItemCount(s, 'mat_v12_soul_sand'), 100);
    }
    const caps: [Volume12AuthorityLevel, number][] = [['P4', 5], ['P5', 8], ['P6', 10], ['P7', 12], ['P8', 15], ['P9', 18], ['P10', 20]];
    for (const [lv, cap] of caps) {
      assert.equal(getV12StrengtheningCapForAuthority(lv), cap);
      const s = mkState(lv);
      const uid = equipNew(s, ARMOR, 'top', `cap_${lv}`);
      const e = getV12EquipmentStrengtheningEligibility(s, uid);
      assert.equal(e.ok, true, `${lv} eligible: ${e.reason ?? ''}`);
      assert.equal(e.cap, cap);
      assert.equal(e.authorityLevel, lv);
      seedCost(s, uid, cap);
      const r = executeV12EquipmentStrengthening(s, { uid, mode: 'target', targetLevel: cap });
      assert.equal(r.ok, true, `${lv} → +${cap}: ${r.message}`);
      assert.equal(s.equipment.top!.enhanceLevel, cap);
      const over = executeV12EquipmentStrengthening(s, { uid, mode: 'target', targetLevel: cap + 1 });
      assert.equal(over.ok, false);
      assert.ok(['ALREADY_AT_AUTHORITY_CAP', 'EXCEEDS_AUTHORITY_CAP', 'EXCEEDS_SYSTEM_MAX'].includes(over.code), over.code);
    }
  });

  it('C01-C03: 20 级逐级成本与冻结配置一致、阶梯递进、不消耗铜钱/L2/道痕/属性点', () => {
    const cfg = readJson(ST_DIR, 'strengthening-cost-config.json').records;
    assert.equal(cfg.maxLevel, 20);
    assert.equal(cfg.successRate, 1);
    assert.equal(cfg.openAuthority, 'P4');
    assert.equal(cfg.levelCosts.length, 20);
    assert.equal(V12_STRENGTHENING_LEVEL_COSTS.length, 20);
    let prevTotal = 0;
    for (let i = 0; i < 20; i++) {
      const f = cfg.levelCosts[i];
      const r = V12_STRENGTHENING_LEVEL_COSTS[i];
      assert.equal(f.level, i + 1);
      assert.equal(r.level, i + 1);
      assert.equal(r.stageName, f.stageName);
      assert.equal(r.minAuthority, f.minAuthority);
      assert.deepEqual(r.costs.map((c) => [c.itemId, c.count]), f.costs.map((c: any) => [c.itemId, c.count]));
      assert.ok(f.costs.length >= 1 && f.costs.length <= 3);
      for (const c of f.costs) {
        assert.ok(cfg.paymentMaterialPool.includes(c.itemId), `allowed pool: ${c.itemId}`);
        assert.ok(Number.isInteger(c.count) && c.count > 0);
        assert.ok(ITEMS[c.itemId]);
      }
      assert.ok(f.cumulativeTotalUnits > prevTotal, `cumulative increases at +${i + 1}`);
      prevTotal = f.cumulativeTotalUnits;
      const expectedStage = i + 1 <= 5 ? '道则淬炼' : i + 1 <= 10 ? '仙帝铭刻' : i + 1 <= 15 ? '祭道重铸' : '本源归一';
      assert.equal(getV12StrengtheningStageName(i + 1), expectedStage);
      const capNeeded = getV12StrengtheningCapForAuthority(f.minAuthority);
      assert.equal(f.level <= capNeeded, true, `+${f.level} minAuthority ${f.minAuthority} cap ${capNeeded}`);
    }
    assert.equal(getV12StrengtheningStageName(0), null);
    assert.equal(getV12StrengtheningStageName(21), null);
    const banned = ['mat_v12_primordial_l2_sample', 'mat_v12_dao_trace_residue'];
    const tableText = JSON.stringify(cfg.levelCosts);
    for (const b of banned) assert.equal(tableText.includes(b), false, `banned payment material absent: ${b}`);
    for (const p of cfg.prohibitedPayments) assert.ok(p.key && p.label);
    assert.ok(cfg.excludedHistoricalMaterial && cfg.excludedHistoricalMaterial.included === false);
    // 成本范围函数：合法/非法
    const r1 = getV12StrengtheningCostForRange(0, 5);
    assert.equal(r1.ok, true);
    assert.equal(r1.steps.length, 5);
    assert.equal(r1.totals['mat_v12_soul_sand'], cfg.levelCosts[0].costs.find((c: any) => c.itemId === 'mat_v12_soul_sand')!.count + 4 + 3 + 0);
    const rBad = getV12StrengtheningCostForRange(5, 5);
    assert.equal(rBad.ok, false);
    assert.equal(getV12StrengtheningCostForRange(-1, 2).ok, false);
    assert.equal(getV12StrengtheningCostForRange(0, 21).ok, false);
  });

  it('D01-D02: 单次强化 +1 真实扣材、写入实例等级、派生属性与预览一致', () => {
    const s = mkState('P10');
    const uid = equipNew(s, WEAPON, 'weapon', 'single_w');
    const before = computeDerivedStats(s);
    const attrsBefore = JSON.stringify(s.baseAttributes);
    const copperBefore = s.copper;
    const plan = seedCost(s, uid, 1);
    const pv = getV12EquipmentStrengtheningPreview(s, uid, 1);
    assert.equal(pv.ok, true);
    assert.equal(pv.equipped, true);
    assert.ok(pv.delta.atk > 0 && pv.delta.def > 0 && pv.delta.maxHp > 0);
    const res = executeV12EquipmentStrengthening(s, { uid, mode: 'next', opId: 'single-1' }, clock());
    assert.equal(res.ok, true, res.message);
    assert.equal(res.fromLevel, 0);
    assert.equal(res.toLevel, 1);
    assert.equal(res.stageName, '道则淬炼');
    assert.equal(s.equipment.weapon!.enhanceLevel, 1);
    assert.deepEqual(res.spent.map((x) => [x.itemId, x.count]), plan.cumulativeCosts.map((c) => [c.itemId, c.count]));
    for (const c of plan.cumulativeCosts) assert.equal(getItemCount(s, c.itemId), 0);
    const after = computeDerivedStats(s);
    assert.equal(after.atk, pv.after.atk);
    assert.equal(after.def, pv.after.def);
    assert.equal(after.maxHp, pv.after.maxHp);
    assert.equal(after.combatPower, pv.after.combatPower);
    assert.ok(after.atk > before.atk && after.def > before.def && after.maxHp > before.maxHp);
    assert.equal(JSON.stringify(s.baseAttributes), attrsBefore);
    assert.equal(s.copper, copperBefore);
    assert.equal(s.volume12!.strengthening!.totalOperations, 1);
    assert.deepEqual(s.volume12!.strengthening!.processedOpIds, ['single-1']);
  });

  it('E01-E03: 批量 +5 / 指定等级逐级累计计费 / 可负担上限', () => {
    const s = mkState('P10');
    const uid = equipNew(s, ARMOR, 'top', 'batch_top');
    const plan5 = seedCost(s, uid, 5);
    const res5 = executeV12EquipmentStrengthening(s, { uid, mode: 'count', count: 5 }, clock());
    assert.equal(res5.ok, true, res5.message);
    assert.equal(s.equipment.top!.enhanceLevel, 5);
    assert.deepEqual(res5.spent.map((x) => [x.itemId, x.count]), plan5.cumulativeCosts.map((c) => [c.itemId, c.count]));
    const range6to10 = getV12StrengtheningCostForRange(5, 10);
    assert.equal(range6to10.ok, true);
    for (const [itemId, count] of Object.entries(range6to10.totals)) addItemToInventory(s, itemId, Number(count));
    const res10 = executeV12EquipmentStrengthening(s, { uid, mode: 'target', targetLevel: 10 }, clock());
    assert.equal(res10.ok, true, res10.message);
    assert.equal(s.equipment.top!.enhanceLevel, 10);
    for (const [itemId, count] of Object.entries(range6to10.totals)) assert.equal(getItemCount(s, itemId), 0);
    // affordable：仅备 +11 成本 → 停在 +11；再无可负担材料 → 拒绝
    const range11 = getV12StrengtheningCostForRange(10, 11);
    for (const [itemId, count] of Object.entries(range11.totals)) addItemToInventory(s, itemId, Number(count));
    const resAff = executeV12EquipmentStrengthening(s, { uid, mode: 'affordable' }, clock());
    assert.equal(resAff.ok, true, resAff.message);
    assert.equal(s.equipment.top!.enhanceLevel, 11);
    const resAff2 = executeV12EquipmentStrengthening(s, { uid, mode: 'affordable' }, clock());
    assert.equal(resAff2.ok, false);
    assert.equal(resAff2.code, 'INSUFFICIENT_MATERIALS');
    assert.equal(s.equipment.top!.enhanceLevel, 11);
  });

  it('F01-F02: 材料不足或仅部分充足时拒绝且不产生任何扣费', () => {
    const s = mkState('P10');
    const uid = equipNew(s, WEAPON, 'weapon', 'ins_w');
    seed(s, 'mat_v12_soul_sand', 1);
    const snap = invSnapshot(s);
    const r = executeV12EquipmentStrengthening(s, { uid, mode: 'next' }, clock());
    assert.equal(r.ok, false);
    assert.equal(r.code, 'INSUFFICIENT_MATERIALS');
    assert.equal(invSnapshot(s), snap);
    assert.equal(s.equipment.weapon!.enhanceLevel, 0);
    assert.equal(s.volume12!.strengthening!.totalOperations, 0);
    // 部分材料：+1 需 soul_sand 3；给 3 个但再指定 +4 时缺其他材料 → 不部分扣除
    const snap2 = invSnapshot(s);
    const r4 = executeV12EquipmentStrengthening(s, { uid, mode: 'target', targetLevel: 4 }, clock());
    assert.equal(r4.ok, false);
    assert.equal(r4.code, 'INSUFFICIENT_MATERIALS');
    assert.equal(invSnapshot(s), snap2);
    assert.equal(s.equipment.weapon!.enhanceLevel, 0);
  });

  it('G01-G02: 重复操作凭证明确拒绝且不重复扣费；新凭证可继续提升', () => {
    const s = mkState('P10');
    const uid = equipNew(s, WEAPON, 'weapon', 'dup_w');
    seedCost(s, uid, 3);
    const r1 = executeV12EquipmentStrengthening(s, { uid, mode: 'target', targetLevel: 3, opId: 'op-dup-1' }, clock());
    assert.equal(r1.ok, true, r1.message);
    assert.equal(s.equipment.weapon!.enhanceLevel, 3);
    const snap = invSnapshot(s);
    const dup = executeV12EquipmentStrengthening(s, { uid, mode: 'next', opId: 'op-dup-1' }, clock());
    assert.equal(dup.ok, false);
    assert.equal(dup.code, 'DUPLICATE_OPERATION');
    assert.equal(dup.duplicate, true);
    assert.equal(invSnapshot(s), snap);
    assert.equal(s.equipment.weapon!.enhanceLevel, 3);
    assert.equal(s.volume12!.strengthening!.totalOperations, 1);
    // 新凭证允许继续（无材料 → 材料不足；补材后成功）
    seedCost(s, uid, 4);
    const r2 = executeV12EquipmentStrengthening(s, { uid, mode: 'next', opId: 'op-dup-2' }, clock());
    assert.equal(r2.ok, true, r2.message);
    assert.equal(s.equipment.weapon!.enhanceLevel, 4);
    assert.deepEqual(s.volume12!.strengthening!.processedOpIds, ['op-dup-1', 'op-dup-2']);
    // 非法 opId
    const badOp = executeV12EquipmentStrengthening(s, { uid, mode: 'next', opId: 'bad op id!' }, clock());
    assert.equal(badOp.ok, false);
    assert.equal(badOp.code, 'INVALID_OP_ID');
  });

  it('H01-H02: 强化操作状态归一化：非法凭证/超量/NaN/Infinity 被清理', () => {
    const clean = sanitizeV12StrengtheningState({ processedOpIds: ['ok_1', 'bad id!', 123, 'ok_1', null], totalOperations: NaN, lastOpAt: Infinity });
    assert.deepEqual(clean.processedOpIds, ['ok_1']);
    assert.equal(clean.totalOperations, 0);
    assert.equal(clean.lastOpAt, null);
    const many = sanitizeV12StrengtheningState({ processedOpIds: Array.from({ length: 80 }, (_, i) => `op_${i}`), totalOperations: 5e12, lastOpAt: 123.9 });
    assert.equal(many.processedOpIds.length, 50);
    assert.equal(many.totalOperations, 1_000_000_000);
    assert.equal(many.lastOpAt, 123);
    assert.deepEqual(createDefaultV12StrengtheningState(), { processedOpIds: [], totalOperations: 0, lastOpAt: null });
    assert.deepEqual(sanitizeV12StrengtheningState(null), createDefaultV12StrengtheningState());
    assert.deepEqual(sanitizeV12StrengtheningState('broken'), createDefaultV12StrengtheningState());
  });

  it('I01-I05: 非法等级/模式/次数/降级/超系统上限一律拒绝且无副作用', () => {
    const s = mkState('P10');
    const uid = equipNew(s, WEAPON, 'weapon', 'inv_w');
    seedCost(s, uid, 2);
    const snap = invSnapshot(s);
    const cases: [any, string][] = [
      [{ uid, mode: 'target', targetLevel: 0 }, 'TARGET_NOT_HIGHER'],
      [{ uid, mode: 'target', targetLevel: -1 }, 'TARGET_NOT_HIGHER'],
      [{ uid, mode: 'target', targetLevel: 1.5 }, 'INVALID_TARGET'],
      [{ uid, mode: 'target', targetLevel: '2' }, 'INVALID_TARGET'],
      [{ uid, mode: 'target', targetLevel: 21 }, 'EXCEEDS_SYSTEM_MAX'],
      [{ uid, mode: 'count', count: 0 }, 'INVALID_COUNT'],
      [{ uid, mode: 'count', count: 21 }, 'INVALID_COUNT'],
      [{ uid, mode: 'count', count: 1.5 }, 'INVALID_COUNT'],
      [{ uid, mode: 'bogus' }, 'INVALID_MODE'],
      [null, 'INVALID_REQUEST'],
    ];
    for (const [req, code] of cases) {
      const r = executeV12EquipmentStrengthening(s, req as any, clock());
      assert.equal(r.ok, false, `${JSON.stringify(req)} should fail`);
      assert.equal(r.code, code, `${JSON.stringify(req)} → ${r.code}`);
    }
    assert.equal(invSnapshot(s), snap);
    assert.equal(s.equipment.weapon!.enhanceLevel, 0);
    // 先合法 +2，再降级拒绝
    const ok2 = executeV12EquipmentStrengthening(s, { uid, mode: 'target', targetLevel: 2 }, clock());
    assert.equal(ok2.ok, true, ok2.message);
    const down = executeV12EquipmentStrengthening(s, { uid, mode: 'target', targetLevel: 1 }, clock());
    assert.equal(down.ok, false);
    assert.equal(down.code, 'TARGET_NOT_HIGHER');
    assert.equal(s.equipment.weapon!.enhanceLevel, 2);
  });

  it('J01-J03: 同模板不同实例强化等级相互独立；重复 uid 歧义拒绝', () => {
    const s = mkState('P10');
    const uidA = equipNew(s, WEAPON, 'weapon', 'inst_a');
    pushEquipment(s, WEAPON, 'inst_b', 0); // 同模板，行囊中另一实例
    seedCost(s, uidA, 2);
    const r = executeV12EquipmentStrengthening(s, { uid: uidA, mode: 'target', targetLevel: 2 }, clock());
    assert.equal(r.ok, true, r.message);
    assert.equal(s.equipment.weapon!.enhanceLevel, 2);
    const b = s.inventory.find((i) => i.uid === 'inst_b')!;
    assert.equal(b.enhanceLevel, 0);
    assert.equal(getV12EquipmentStrengtheningEligibility(s, 'inst_b').currentLevel, 0);
    // 歧义：同 uid 同时出现在行囊与装备槽
    pushEquipment(s, WEAPON, 'dup_uid');
    s.equipment.top = { uid: 'dup_uid', itemId: WEAPON, quantity: 1, rarity: 'primordial', locked: false, enhanceLevel: 0 };
    const e = getV12EquipmentStrengtheningEligibility(s, 'dup_uid');
    assert.equal(e.ok, false);
    assert.equal(e.code, 'AMBIGUOUS_INSTANCE');
  });

  it('K01-K03: 穿戴/卸下保持强化等级；行囊强化不进入面板且预览为零', () => {
    const s = mkState('P10');
    const uid = equipNew(s, WEAPON, 'weapon', 'move_w');
    seedCost(s, uid, 2);
    assert.equal(executeV12EquipmentStrengthening(s, { uid, mode: 'count', count: 2 }, clock()).ok, true);
    const equippedStats = computeDerivedStats(s);
    assert.equal(unequipSlot(s, 'weapon'), true);
    const inBag = s.inventory.find((i) => i.uid === uid)!;
    assert.equal(inBag.enhanceLevel, 2);
    const bagStats = computeDerivedStats(s);
    assert.ok(bagStats.atk < equippedStats.atk);
    const pvBag = getV12EquipmentStrengtheningPreview(s, uid, 3);
    assert.equal(pvBag.ok, true);
    assert.equal(pvBag.equipped, false);
    assert.equal(pvBag.delta.atk, 0);
    seedCost(s, uid, 3);
    const rBag = executeV12EquipmentStrengthening(s, { uid, mode: 'next' }, clock());
    assert.equal(rBag.ok, true, rBag.message);
    assert.equal(inBag.enhanceLevel, 3);
    const eqRes = equipInventoryItem(s, uid, { targetSlot: 'weapon' });
    assert.equal(eqRes.ok, true);
    assert.equal(s.equipment.weapon!.enhanceLevel, 3);
    const reEquipped = computeDerivedStats(s);
    assert.ok(reEquipped.atk > equippedStats.atk);
  });

  it('L01-L04: 出售/分解/替换与强化实例隔离，不产生残留或丢失', () => {
    const s = mkState('P10');
    const sellUid = equipNew(s, T1_WEAPON, 'weapon', 'sell_w');
    seedCost(s, sellUid, 2);
    assert.equal(executeV12EquipmentStrengthening(s, { uid: sellUid, mode: 'count', count: 2 }, clock()).ok, true);
    assert.equal(unequipSlot(s, 'weapon'), true);
    const sellRes = sellInventoryItem(s, sellUid);
    assert.equal(sellRes.ok, true);
    assert.equal(getV12EquipmentStrengtheningEligibility(s, sellUid).code, 'INSTANCE_NOT_FOUND');
    assert.equal(executeV12EquipmentStrengthening(s, { uid: sellUid, mode: 'next' }, clock()).code, 'INSTANCE_NOT_FOUND');

    const disUid = equipNew(s, T1_WEAPON, 'weapon', 'dis_w');
    seedCost(s, disUid, 1);
    assert.equal(executeV12EquipmentStrengthening(s, { uid: disUid, mode: 'next' }, clock()).ok, true);
    assert.equal(unequipSlot(s, 'weapon'), true);
    const disRes = dismantleEquipmentItem(s, disUid);
    assert.equal(disRes.ok, true);
    assert.equal(s.inventory.some((i) => i.uid === disUid), false);

    // 替换：旧强化装备回到行囊并保留等级
    const oldUid = equipNew(s, T1_WEAPON, 'weapon', 'old_w');
    seedCost(s, oldUid, 2);
    assert.equal(executeV12EquipmentStrengthening(s, { uid: oldUid, mode: 'count', count: 2 }, clock()).ok, true);
    const newUid = equipNew(s, WEAPON, 'weapon', 'new_w');
    // equipNew 会用新装备替换同级槽位的旧装备，旧装备回行囊
    assert.equal(s.equipment.weapon!.uid, newUid);
    const oldBack = s.inventory.find((i) => i.uid === oldUid);
    assert.ok(oldBack);
    assert.equal(oldBack!.enhanceLevel, 2);
    assert.equal(s.equipment.weapon!.enhanceLevel, 0);
  });

  it('M01-M03: 前十一卷/普通装备不可强化且既有只读行为保持', () => {
    const s = mkState('P10');
    for (const itemId of ['eq_asc_t9_weapon', 'eq_xiandi_dawn_halberd', 'eq_beyond_origin_talisman']) {
      const def = ITEMS[itemId];
      assert.ok(def && def.category === 'equipment');
      assert.equal(isV12StrengtheningRegisteredItem(itemId), false);
    }
    const uid = equipNew(s, 'eq_asc_t9_weapon', 'weapon', 'non_v12_w', 5);
    const before = computeDerivedStats(s);
    const e = getV12EquipmentStrengtheningEligibility(s, uid);
    assert.equal(e.ok, false);
    assert.equal(e.code, 'UNREGISTERED_EQUIPMENT');
    assert.equal(executeV12EquipmentStrengthening(s, { uid, mode: 'next' }, clock()).ok, false);
    assert.equal(s.equipment.weapon!.enhanceLevel, 5, 'legacy enhanceLevel stays untouched');
    const after = computeDerivedStats(s);
    assert.equal(after.atk, before.atk, 'unregistered equipment stats unchanged by blocked strengthen');
    sanitizeV12EquipmentEnhanceLevels(s);
    assert.equal(s.equipment.weapon!.enhanceLevel, 5, 'legal legacy value kept by sanitizer');
  });

  it('N01-O03: 强化属性由生产公式重算，无重复乘算、NaN 或 Infinity', () => {
    const s = mkState('P10');
    const uid = equipNew(s, WEAPON, 'weapon', 'calc_w');
    const s0 = computeDerivedStats(s);
    const pv1 = getV12EquipmentStrengtheningPreview(s, uid, 1);
    seedCost(s, uid, 1);
    assert.equal(executeV12EquipmentStrengthening(s, { uid, mode: 'next' }, clock()).ok, true);
    const s1 = computeDerivedStats(s);
    assert.equal(s1.atk, pv1.after.atk);
    assert.equal(s1.def, pv1.after.def);
    assert.equal(s1.maxHp, pv1.after.maxHp);
    assert.equal(s1.combatPower, pv1.after.combatPower);
    const pv2 = getV12EquipmentStrengtheningPreview(s, uid, 2);
    seedCost(s, uid, 2);
    assert.equal(executeV12EquipmentStrengthening(s, { uid, mode: 'next' }, clock()).ok, true);
    const s2 = computeDerivedStats(s);
    assert.equal(s2.atk, pv2.after.atk, 'second level matches single preview at +2（无重复乘算）');
    assert.equal(s2.def, pv2.after.def);
    assert.equal(s2.maxHp, pv2.after.maxHp);
    assert.ok(Math.abs(s2.atk - s0.atk - (pv1.delta.atk + pv2.delta.atk)) / s1.atk < 1e-9);
    for (const k of ['maxHp', 'maxQi', 'atk', 'def', 'attackSpeed', 'critRate', 'critDmg', 'combatPower'] as const) {
      assert.ok(Number.isFinite(s2[k]), `${k} finite`);
    }
    const panel = evaluateV12PanelMultipliers(s);
    assert.ok(Number.isFinite(panel.mPanel) && panel.mGear <= 12.5);
    assert.ok(Number.isFinite(evaluateV12GearMultiplier(s).mGear));
    // 达到 +20 后 enhMaturity 封顶为 1，不产生额外乘区或 NaN
    const s20 = mkState('P10');
    const uid20 = equipNew(s20, WEAPON, 'weapon', 'calc20_w');
    seedCost(s20, uid20, 20);
    assert.equal(executeV12EquipmentStrengthening(s20, { uid: uid20, mode: 'target', targetLevel: 20 }, clock()).ok, true);
    const st20 = computeDerivedStats(s20);
    for (const k of ['atk', 'def', 'maxHp', 'combatPower'] as const) assert.ok(Number.isFinite(st20[k]));
    assert.ok(evaluateV12GearMultiplier(s20).mGear >= 1 && evaluateV12GearMultiplier(s20).mGear <= 12.5);
    assert.equal(getV12EquipmentStrengtheningEligibility(s20, uid20).atCap, true);
  });

  it('P01-P04: 旧档与导入导出归一化——合法历史强化保留、非法值归零、不自动强化/删除', () => {
    const legacy = mkState('P10');
    delete (legacy.volume12 as any).c05;
    delete (legacy.volume12 as any).strengthening;
    const legUid = equipNew(legacy, WEAPON, 'weapon', 'legacy_15', 15);
    const cloned = cloneVolume12State(legacy.volume12!);
    assert.deepEqual(cloned.strengthening, createDefaultV12StrengtheningState());
    assert.ok(cloned.c05);
    assert.equal(legacy.equipment.weapon!.enhanceLevel, 15, 'clone does not upgrade legacy equipment');
    assert.equal(legUid, 'legacy_15');

    assert.equal(parseStoredEnhanceLevel(undefined), 0);
    assert.equal(parseStoredEnhanceLevel(null), 0);
    assert.equal(parseStoredEnhanceLevel(20), 20);
    assert.equal(parseStoredEnhanceLevel(0), 0);
    for (const bad of [-1, 21, 1.5, NaN, Infinity, -Infinity, '12', '5', {}, []]) {
      assert.equal(parseStoredEnhanceLevel(bad as any), null, `bad enhance value ${String(bad)}`);
    }

    const dirty = mkState('P10');
    const dirt = (uid: string, enhanceLevel: any) => {
      dirty.inventory.push({ uid, itemId: WEAPON, quantity: 1, rarity: 'primordial', locked: false, enhanceLevel: enhanceLevel as any });
    };
    dirt('d_neg', -3);
    dirt('d_float', 1.5);
    dirt('d_nan', NaN);
    dirt('d_inf', Infinity);
    dirt('d_str', '12');
    dirt('d_over', 21);
    dirt('d_valid', 20);
    dirt('d_absent', undefined);
    sanitizeV12EquipmentEnhanceLevels(dirty);
    for (const uid of ['d_neg', 'd_float', 'd_nan', 'd_inf', 'd_str', 'd_over']) {
      assert.equal(dirty.inventory.find((i) => i.uid === uid)!.enhanceLevel, 0, `${uid} → 0`);
    }
    assert.equal(dirty.inventory.find((i) => i.uid === 'd_valid')!.enhanceLevel, 20);
    assert.equal(dirty.inventory.find((i) => i.uid === 'd_absent')!.enhanceLevel, 0);
    // 合法历史装备未被删除
    assert.ok(dirty.inventory.find((i) => i.uid === 'd_valid'));

    // 导入导出：合法保留、非法归零、不双发/不自动强化
    const rt = mkState('P10');
    const uidOk = equipNew(rt, WEAPON, 'weapon', 'rt_ok', 7);
    rt.inventory.push({ uid: 'rt_bad', itemId: WEAPON, quantity: 1, rarity: 'primordial', locked: false, enhanceLevel: -2 });
    const raw = exportEncryptedSave(rt, T0 + 9_000_000);
    const imported = importEncryptedSave(raw, T0 + 9_000_000);
    assert.equal(imported.ok, true, imported.ok ? '' : imported.reason);
    if (imported.ok) {
      assert.equal(imported.state.equipment.weapon!.enhanceLevel, 7);
      assert.equal(imported.state.inventory.find((i) => i.uid === 'rt_bad')!.enhanceLevel, 0);
      assert.equal(imported.state.volume12!.strengthening!.totalOperations, 0);
      assert.equal(uidOk, 'rt_ok');
    }
  });

  it('Q01-Q03: Schema 9 / 六槽位 / WDCS1 往返保留强化实例与凭证（含跨槽位隔离）', () => {
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(SAVE_SLOT_IDS.length, 6);
    assert.equal(REALMS.length, 30);
    const s = mkState('P10');
    const uid = equipNew(s, WEAPON, 'weapon', 'wd_w');
    seedCost(s, uid, 2);
    const r = executeV12EquipmentStrengthening(s, { uid, mode: 'count', count: 2, opId: 'op-wdcs-1' }, clock());
    assert.equal(r.ok, true, r.message);
    const raw = exportEncryptedSave(s, T0 + 9_500_000);
    assert.ok(typeof raw === 'string' && raw.length > 20);
    const imported = importEncryptedSave(raw, T0 + 9_500_000);
    assert.equal(imported.ok, true, imported.ok ? '' : imported.reason);
    if (!imported.ok) return;
    const imp = imported.state;
    assert.equal(imp.equipment.weapon!.uid, uid);
    assert.equal(imp.equipment.weapon!.enhanceLevel, 2);
    assert.ok(imp.volume12!.strengthening!.processedOpIds.includes('op-wdcs-1'));
    assert.equal(imp.volume12!.strengthening!.totalOperations, 1);
    // 重放同一凭证被拒
    seedCost(imp, uid, 3);
    const dup = executeV12EquipmentStrengthening(imp, { uid, mode: 'next', opId: 'op-wdcs-1' }, clock());
    assert.equal(dup.ok, false);
    assert.equal(dup.code, 'DUPLICATE_OPERATION');
    assert.equal(imp.equipment.weapon!.enhanceLevel, 2);
  });

  it('R01-R03: Mod 关闭拒绝强化；伪造/格式异常状态归一化', () => {
    const s = mkState('P10');
    const uid = equipNew(s, T1_WEAPON, 'weapon', 'mod_w');
    seedCost(s, uid, 1);
    const toggled = toggleModPack(s, 'perfect_zhetian', false, { bypassRealmLock: true });
    assert.equal(toggled.ok, true, toggled.message);
    const e = getV12EquipmentStrengtheningEligibility(s, uid);
    assert.equal(e.ok, false);
    const r = executeV12EquipmentStrengthening(s, { uid, mode: 'next' }, clock());
    assert.equal(r.ok, false);
    assert.equal(s.equipment.weapon!.enhanceLevel, 0);
    assert.equal(getItemCount(s, 'mat_v12_soul_sand'), 3, 'materials untouched when Mod disabled');

    const forged = sanitizeV12StrengtheningState({
      processedOpIds: ['good_op', 'bad op', 42, '../etc', 'good_op'],
      totalOperations: -5,
      lastOpAt: -100,
    });
    assert.deepEqual(forged.processedOpIds, ['good_op']);
    assert.equal(forged.totalOperations, 0);
    assert.equal(forged.lastOpAt, null);
    // 全量伪造装备实例 ID：不存在的 uid / 非注册物品不可强化
    const s2 = mkState('P10');
    assert.equal(executeV12EquipmentStrengthening(s2, { uid: 'forged_uid', mode: 'next' }, clock()).code, 'INSTANCE_NOT_FOUND');
    // 重复 uid 在不同槽位
    s2.equipment.weapon = { uid: 'same_uid', itemId: WEAPON, quantity: 1, rarity: 'primordial', locked: false, enhanceLevel: 0 };
    s2.equipment.top = { uid: 'same_uid', itemId: ARMOR, quantity: 1, rarity: 'primordial', locked: false, enhanceLevel: 0 };
    assert.equal(getV12EquipmentStrengtheningEligibility(s2, 'same_uid').code, 'AMBIGUOUS_INSTANCE');
  });

  it('S01-S03: 战斗中 / 终局祭坛战斗 / 离线结算严格拦截', () => {
    const s = mkState('P10');
    const uid = equipNew(s, WEAPON, 'weapon', 'block_w');
    seedCost(s, uid, 1);
    const snap = invSnapshot(s);
    s.combat.activeMonsterId = 'v12_mob_altar_zealot_emperor';
    assert.equal(getV12EquipmentStrengtheningEligibility(s, uid).code, 'BLOCKED_IN_COMBAT');
    assert.equal(executeV12EquipmentStrengthening(s, { uid, mode: 'next' }, clock()).ok, false);
    assert.equal(invSnapshot(s), snap);
    assert.equal(s.equipment.weapon!.enhanceLevel, 0);
    s.combat.activeMonsterId = null;
    s.activity = { type: 'combat', mapId: M22, monsterId: 'v12_mob_altar_zealot_emperor', targetTier: 'normal', autoContinue: false } as any;
    assert.equal(getV12EquipmentStrengtheningEligibility(s, uid).code, 'BLOCKED_IN_COMBAT');
    s.activity = { type: 'idle' };
    s.volume12!.altarFinalBattle = { ...s.volume12!.altarFinalBattle, active: true };
    assert.equal(getV12EquipmentStrengtheningEligibility(s, uid).code, 'BLOCKED_IN_ALTAR_FINAL_BATTLE');
    assert.equal(executeV12EquipmentStrengthening(s, { uid, mode: 'next' }, clock()).ok, false);
    s.volume12!.altarFinalBattle = { ...s.volume12!.altarFinalBattle, active: false };
    const off = runWithV12OfflineSettlementContext(s, () => executeV12EquipmentStrengthening(s, { uid, mode: 'next' }, clock()));
    assert.equal(off.ok, false);
    assert.equal(off.code, 'BLOCKED_IN_OFFLINE_SETTLEMENT');
    assert.equal(invSnapshot(s), snap);
    assert.equal(s.equipment.weapon!.enhanceLevel, 0);
  });

  it('T01-T03: 坏结局只读/真结局与暂封结局隔离——强化不绕过全局写闸门', () => {
    const corr = mkState('P10');
    const uC = equipNew(corr, WEAPON, 'weapon', 'corr_w');
    seedCost(corr, uC, 1);
    corr.volume12!.endingReached = 'corruption_ending';
    corr.volume12!.endingLocked = true;
    const snapC = invSnapshot(corr);
    const rC = executeV12EquipmentStrengthening(corr, { uid: uC, mode: 'next' }, clock());
    assert.equal(rC.ok, false);
    assert.equal(corr.equipment.weapon!.enhanceLevel, 0);
    assert.notEqual(corr.volume12!.endingReached, 'seal_darkness');
    assert.notEqual(corr.volume12!.endingReached, 'shatter_origin');
    assert.equal(corr.volume12!.copperCoffinLordPrereqUnlocked, false);
    assert.equal(invSnapshot(corr), snapC);

    for (const ending of ['shatter_origin', 'seal_darkness'] as const) {
      const s = mkState('P10');
      const u = equipNew(s, WEAPON, 'weapon', `end_${ending}_w`);
      seedCost(s, u, 1);
      s.volume12!.endingReached = ending;
      s.volume12!.endingLocked = ending === 'shatter_origin';
      if (ending === 'seal_darkness') grantPlotFlag(s, 'flag_v12_ending_seal_darkness');
      const gate = checkGlobalSaveWriteAccess(s, clock(), '终局写闸门');
      const beforeEnding = { reached: s.volume12!.endingReached, locked: s.volume12!.endingLocked, history: JSON.stringify(s.volume12!.endingHistory) };
      const r = executeV12EquipmentStrengthening(s, { uid: u, mode: 'next' }, clock());
      assert.equal(r.ok, gate.allowed, `${ending}: strengthen follows global write gate (allowed=${gate.allowed})`);
      assert.equal(s.volume12!.endingReached, beforeEnding.reached, `${ending} endingReached untouched`);
      assert.equal(s.volume12!.endingLocked, beforeEnding.locked, `${ending} endingLocked untouched`);
      assert.equal(JSON.stringify(s.volume12!.endingHistory), beforeEnding.history, `${ending} endingHistory untouched`);
      assert.equal(s.volume12!.copperCoffinLordPrereqUnlocked, false, `${ending} no copper coffin unlock by strengthen`);
    }
  });

  it('U01-U02: 强化只消耗冻结材料池，不消耗铜钱/L2/道痕/开发属性点/待领取权益', () => {
    const s = mkState('P10');
    const uid = equipNew(s, WEAPON, 'weapon', 'u_w');
    s.copper = 987_654_321;
    seed(s, 'mat_v12_primordial_l2_sample', 5);
    s.unspentAttrPoints = 77;
    {
      const attrsBefore = JSON.stringify(s.baseAttributes);
      const daoBefore = s.volume12!.daoTraceInsight;
      const entBefore = JSON.stringify(getV12C05PendingEntitlementsOverview(s));
      seedCost(s, uid, 3);
      const r = executeV12EquipmentStrengthening(s, { uid, mode: 'count', count: 3 }, clock());
      assert.equal(r.ok, true, r.message);
      assert.equal(s.copper, 987_654_321);
      assert.equal(getItemCount(s, 'mat_v12_primordial_l2_sample'), 5);
      assert.equal(s.unspentAttrPoints, 77);
      assert.equal(JSON.stringify(s.baseAttributes), attrsBefore);
      assert.equal(s.volume12!.daoTraceInsight, daoBefore);
      assert.equal(JSON.stringify(getV12C05PendingEntitlementsOverview(s)), entBefore);
      const pool = new Set(readJson(ST_DIR, 'strengthening-cost-config.json').records.paymentMaterialPool);
      for (const sp of r.spent) assert.ok(pool.has(sp.itemId), `${sp.itemId} in payment pool`);
      assert.equal(r.spent.some((sp) => sp.itemId === 'mat_v12_primordial_l2_sample'), false);
    }
  });

  it('V01-V03: A/I 合法成长面板可由真实操作重建并与冻结产物一致', () => {
    const frozenPanels = readJson(ST_DIR, 'legal-player-growth-panels.json').records.panels;
    for (const id of ['A', 'I'] as const) {
      const fp = frozenPanels.find((p: any) => p.panelId === id);
      const { state, stats } = buildFixturePanel(id);
      for (const k of ['atk', 'def', 'maxHp', 'maxQi', 'attackSpeed', 'critRate', 'critDmg', 'combatPower'] as const) {
        const rel = Math.abs(stats[k] - fp.stats[k]) / Math.max(1, Math.abs(fp.stats[k]));
        assert.ok(rel < 1e-9, `${id}.${k} rebuilt=${stats[k]} frozen=${fp.stats[k]}`);
      }
      const ov = getV12EquipmentStrengtheningOverview(state);
      assert.ok(ov.rows.length >= 8);
      assert.ok(ov.rows.every((r) => r.currentLevel === fp.targetEnhance));
      assert.ok(ov.rows.every((r) => r.atCap === false || r.currentLevel === r.cap));
    }
    // 面板元数据与配置一致
    assert.equal(V12_STRENGTHENING_PANEL_TARGETS.length, 9);
    assert.deepEqual(V12_STRENGTHENING_PANEL_TARGETS.map((p) => p.id), ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']);
    assert.equal(V12_STRENGTHENING_PANEL_TARGETS.find((p) => p.id === 'D')!.useCrownArmor, false);
    assert.equal(V12_STRENGTHENING_PANEL_TARGETS.find((p) => p.id === 'A')!.usePendant, false);
  });

  it('W01-W03: 强化不是主线/权限/研究/封印/真结局硬性条件', () => {
    for (const file of ['progression-dependency-graph.json', 'ending-authority-config.json', 'main-quest-config.json', 'research-evidence-config.json', 'puzzle-question-bank.json']) {
      const txt = fs.readFileSync(path.join(ST_DIR, '..', 'frozen', file), 'utf8');
      assert.equal(/strengthen|enhanceLevel|强化/i.test(txt), false, `${file} 不依赖强化`);
    }
    const s0 = mkState('P10');
    const s20 = mkState('P10');
    const u = equipNew(s20, WEAPON, 'weapon', 'gate_w');
    seedCost(s20, u, 20);
    assert.equal(executeV12EquipmentStrengthening(s20, { uid: u, mode: 'target', targetLevel: 20 }, clock()).ok, true);
    const r0 = evaluateV12ShatterOriginReadiness(s0);
    const r20 = evaluateV12ShatterOriginReadiness(s20);
    assert.equal(r0.ready, r20.ready);
    assert.deepEqual(r0.conditions.map((c) => [c.id, c.met]), r20.conditions.map((c) => [c.id, c.met]));
    const a0 = checkV12OperationAuthority(s0, 'map_travel', M24);
    const a20 = checkV12OperationAuthority(s20, 'map_travel', M24);
    assert.equal(a0.ok, a20.ok);
    assert.equal(a0.requiredLevel, a20.requiredLevel);
    const c05Src = fs.readFileSync(path.resolve('src/game/systems/volume12Content05System.ts'), 'utf8');
    assert.equal(/enhanceLevel/.test(c05Src), false, 'IMPL-A C05 主系统不读取强化等级作为门槛');
  });

  it('X01-X02: IMPL-A 权益与封印权限零回归；强化状态与 c05 状态互不干扰', () => {
    const s = mkState('P10');
    assert.equal(getV12C05PendingEntitlementsOverview(s).totalUnits, 0);
    const uid = equipNew(s, WEAPON, 'weapon', 'x_w');
    seedCost(s, uid, 2);
    assert.equal(executeV12EquipmentStrengthening(s, { uid, mode: 'count', count: 2 }, clock()).ok, true);
    assert.equal(getV12C05PendingEntitlementsOverview(s).totalUnits, 0, '强化不产生/消耗待领取权益');
    const sealReady = getV12C05WorldSealReadiness(s);
    assert.equal(sealReady.ready, false);
    assert.equal(executeV12C05WorldSeal(s, clock()).ok, false);
    const cloned = cloneVolume12State(s.volume12!);
    assert.equal(cloned.c05!.activationStage, 'IMPL-A');
    assert.equal(cloned.strengthening!.totalOperations, 1);
    assert.equal(cloned.c05!.entitlements && Object.keys(cloned.c05!.entitlements).length, 0);
  });

  it('Y01-Y04: UI 面板展示与后端成本/可负担状态一致；App 回调接线', () => {
    const s = mkState('P10');
    const uid = equipNew(s, WEAPON, 'weapon', 'ui_w');
    const noop = () => {};
    const baseProps = {
      state: s,
      onEnterVolume12: noop, onTravelMap: noop, onPurifyCorruption: noop, onUsePurifyPill: noop,
      onTriggerAltarBattle: noop, onRetreatAltarBattle: noop, onResolveEnding: noop,
      onExecuteWorldSeal: noop, onAcceptC05SideQuest: noop, onClaimC05SideQuest: noop,
      onAnswerC05Puzzle: noop, onStrengthenV12Equipment: noop,
    };
    const htmlNo = renderToStaticMarkup(React.createElement(Volume12View, baseProps));
    assert.ok(htmlNo.includes('c05-strengthening-panel'));
    assert.ok(htmlNo.includes('祭道炼器·本源淬炼'));
    assert.ok(htmlNo.includes('材料不足'));
    const tagNo = htmlNo.match(new RegExp(`<button[^>]*data-testid="c05-strengthen-next-${uid}"[^>]*>`))?.[0] ?? '';
    assert.ok(tagNo.includes('disabled'), '材料不足时强化 +1 按钮禁用');
    assert.ok(htmlNo.includes('c05-strengthen-five-' + uid));

    const plan1 = getV12EquipmentStrengtheningCost(s, uid, 1);
    for (const c of plan1.cumulativeCosts) addItemToInventory(s, c.itemId, c.count);
    const htmlYes = renderToStaticMarkup(React.createElement(Volume12View, baseProps));
    const tagYes = htmlYes.match(new RegExp(`<button[^>]*data-testid="c05-strengthen-next-${uid}"[^>]*>`))?.[0] ?? '';
    assert.ok(tagYes.length > 0 && !tagYes.includes('disabled'), '材料充足时强化 +1 按钮可用');
    for (const c of plan1.cumulativeCosts) {
      assert.ok(htmlYes.includes(`${c.name} ${c.count}/${c.count}`), `UI 成本与后端一致: ${c.name} ${c.count}/${c.count}`);
    }
    assert.ok(htmlYes.includes('道则淬炼'));
    // 后端执行后 UI 等级随状态更新
    assert.equal(executeV12EquipmentStrengthening(s, { uid, mode: 'next' }, clock()).ok, true);
    const htmlAfter = renderToStaticMarkup(React.createElement(Volume12View, baseProps));
    assert.ok(htmlAfter.includes(`+1 / +20`));

    const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
    for (const token of ['onStrengthenV12Equipment', 'executeV12EquipmentStrengthening']) {
      assert.ok(appSrc.includes(token), `App wiring: ${token}`);
    }
    assert.equal(V12_STRENGTHENING_REGISTRY[WEAPON].productionId, WEAPON);
  });
});
