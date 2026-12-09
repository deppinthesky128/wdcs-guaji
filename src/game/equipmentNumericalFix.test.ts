import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  EquipmentInventoryView,
  formatBaseStatsSummary,
} from '../components/EquipmentInventoryView';
import { ITEMS } from './data/items';
import { REALMS } from './data/realms';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { equipInventoryItem } from './systems/inventorySystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  parseSaveJson,
  serializeGameStateToJson,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';

test('Phase 2 Batch 1-2: Exact 18 calibrated equipment definitions match target stats, rarity & realm gate', () => {
  const expectedSpecs: Record<
    string,
    {
      rarity: 'primordial';
      reqRealmIndex: number;
      baseStats: Record<string, number>;
    }
  > = {
    eq_beyond_origin_warcloak: {
      rarity: 'primordial',
      reqRealmIndex: 29,
      baseStats: { atk: 6.0e20, def: 5.8e21, maxHp: 5.8e22, dmgReduction: 0.26, dodgeRate: 0.18 },
    },
    eq_beyond_origin_greaves: {
      rarity: 'primordial',
      reqRealmIndex: 29,
      baseStats: {
        atk: 5.5e20,
        def: 4.2e21,
        maxHp: 4.2e22,
        attackSpeed: 0.28,
        armorPen: 0.2,
        moveSpeed: 95,
      },
    },
    eq_beyond_origin_talisman: {
      rarity: 'primordial',
      reqRealmIndex: 29,
      baseStats: {
        atk: 8.5e20,
        maxHp: 3.6e22,
        maxQi: 3.2e22,
        critRate: 0.2,
        armorPen: 0.24,
        comboRate: 0.16,
      },
    },
    eq_jidao_ash_spear: {
      rarity: 'primordial',
      reqRealmIndex: 29,
      baseStats: { atk: 3.2e21, def: 8.0e20, maxHp: 1.2e22, critRate: 0.3, armorPen: 0.34 },
    },
    eq_mod_three_era_copper_coffin: {
      rarity: 'primordial',
      reqRealmIndex: 29,
      baseStats: {
        atk: 4.8e21,
        def: 2.2e21,
        maxHp: 3.6e22,
        maxQi: 2.4e22,
        critRate: 0.35,
        armorPen: 0.4,
        dmgReduction: 0.28,
      },
    },
    eq_xiandi_dawn_halberd: {
      rarity: 'primordial',
      reqRealmIndex: 29,
      baseStats: { atk: 2.2e21, def: 5.5e20, maxHp: 8.5e21, critRate: 0.26, armorPen: 0.3 },
    },
    eq_jidao_origin_armor: {
      rarity: 'primordial',
      reqRealmIndex: 29,
      baseStats: { atk: 4.5e20, def: 3.8e21, maxHp: 3.8e22, dmgReduction: 0.22 },
    },
    eq_xiandi_warden_pauldrons: {
      rarity: 'primordial',
      reqRealmIndex: 29,
      baseStats: { atk: 3.2e20, def: 2.8e21, maxHp: 2.8e22, dmgReduction: 0.18 },
    },
    eq_mod_daluo_sword_embryo: {
      rarity: 'primordial',
      reqRealmIndex: 29,
      baseStats: {
        atk: 2.6e21,
        def: 9.0e20,
        maxHp: 1.4e22,
        critRate: 0.28,
        swordQiDmg: 8.0e20,
        comboRate: 0.22,
      },
    },
    eq_quasidi_abyss_halberd: {
      rarity: 'primordial',
      reqRealmIndex: 28,
      baseStats: { atk: 6.5e16, def: 1.2e16, maxHp: 1.8e17, critRate: 0.22, armorPen: 0.26 },
    },
    eq_quasidi_void_greaves: {
      rarity: 'primordial',
      reqRealmIndex: 28,
      baseStats: {
        atk: 1.2e16,
        def: 9.5e16,
        maxHp: 9.5e17,
        dodgeRate: 0.15,
        attackSpeed: 0.22,
        moveSpeed: 78,
      },
    },
    eq_quasidi_domain_cloak: {
      rarity: 'primordial',
      reqRealmIndex: 28,
      baseStats: { def: 1.5e17, maxHp: 1.5e18, dodgeRate: 0.16, dmgReduction: 0.2 },
    },
    eq_quasidi_astral_armor: {
      rarity: 'primordial',
      reqRealmIndex: 28,
      baseStats: { def: 1.4e17, maxHp: 1.4e18, dmgReduction: 0.18 },
    },
    eq_mod_bone_seal_ring: {
      rarity: 'primordial',
      reqRealmIndex: 28,
      baseStats: { atk: 1.2e16, def: 6.5e16, maxHp: 8.5e17, critRate: 0.14 },
    },
    eq_mod_bone_ruler_ring: {
      rarity: 'primordial',
      reqRealmIndex: 28,
      baseStats: { atk: 1.5e16, maxQi: 9.0e17, armorPen: 0.22, elementPen: 0.24 },
    },
    eq_mod_emperor_slayer_spear: {
      rarity: 'primordial',
      reqRealmIndex: 28,
      baseStats: { atk: 7.5e16, critRate: 0.22, armorPen: 0.3, executeDmg: 0.3 },
    },
    eq_mod_violet_thunder_hammer: {
      rarity: 'primordial',
      reqRealmIndex: 28,
      baseStats: { atk: 9.5e16, def: 3.5e16, maxHp: 4.5e17, critRate: 0.25 },
    },
    eq_xianwang_void_halberd: {
      rarity: 'primordial',
      reqRealmIndex: 27,
      baseStats: { atk: 7.2e13, critRate: 0.2, armorPen: 0.26 },
    },
  };

  assert.equal(Object.keys(expectedSpecs).length, 18);
  for (const [itemId, spec] of Object.entries(expectedSpecs)) {
    const def = ITEMS[itemId];
    assert.ok(def, `Missing item ${itemId}`);
    assert.equal(def.rarity, spec.rarity, `Unexpected rarity on ${itemId}`);
    assert.equal(def.reqRealmIndex, spec.reqRealmIndex, `Unexpected reqRealmIndex on ${itemId}`);
    assert.deepEqual(def.baseStats, spec.baseStats, `Unexpected baseStats on ${itemId}`);
  }
});

test('Phase 2 Numerical Guard: Monotonic R28/R29 weapon ladders, zero slot ATK inversion, and R29 hard caps', () => {
  const atk = (id: string) => ITEMS[id]?.baseStats?.atk ?? 0;

  // 1. R29 weapon ladder: T8 < T9 < 永劫镇帝戟 < 大罗剑胎 < 祭道焚渊神矛 < 三世铜棺
  const r29Weapons = [
    'eq_asc_t8_weapon',
    'eq_asc_t9_weapon',
    'eq_xiandi_dawn_halberd',
    'eq_mod_daluo_sword_embryo',
    'eq_jidao_ash_spear',
    'eq_mod_three_era_copper_coffin',
  ];
  for (let i = 1; i < r29Weapons.length; i += 1) {
    assert.ok(
      atk(r29Weapons[i - 1]) < atk(r29Weapons[i]),
      `Expected R29 weapon ${r29Weapons[i - 1]} (${atk(r29Weapons[i - 1])}) < ${r29Weapons[i]} (${atk(r29Weapons[i])})`
    );
  }

  // 2. R28 weapon ladder & non-overflow below R29 T8
  const r28AndNextWeapons = [
    'eq_asc_t7_weapon',
    'eq_quasidi_abyss_halberd',
    'eq_mod_emperor_slayer_spear',
    'eq_mod_violet_thunder_hammer',
    'eq_asc_t8_weapon',
  ];
  for (let i = 1; i < r28AndNextWeapons.length; i += 1) {
    assert.ok(
      atk(r28AndNextWeapons[i - 1]) < atk(r28AndNextWeapons[i]),
      `Expected R28 weapon ${r28AndNextWeapons[i - 1]} (${atk(r28AndNextWeapons[i - 1])}) < ${r28AndNextWeapons[i]} (${atk(r28AndNextWeapons[i])})`
    );
  }

  // 3. No slot ATK inversion on R29 & R28
  const r29EndgameWeapons = [
    'eq_xiandi_dawn_halberd',
    'eq_mod_daluo_sword_embryo',
    'eq_jidao_ash_spear',
    'eq_mod_three_era_copper_coffin',
  ];
  const r29ArmorAndAcc = [
    'eq_beyond_origin_warcloak',
    'eq_beyond_origin_greaves',
    'eq_beyond_origin_talisman',
    'eq_xiandi_warden_pauldrons',
    'eq_jidao_origin_armor',
  ];
  for (const armorId of r29ArmorAndAcc) {
    for (const wpnId of r29EndgameWeapons) {
      assert.ok(
        atk(armorId) < atk(wpnId),
        `R29 non-weapon ${armorId} (${atk(armorId)}) must stay < R29 weapon ${wpnId} (${atk(wpnId)})`
      );
    }
  }

  const r28Weapons = [
    'eq_asc_t7_weapon',
    'eq_quasidi_abyss_halberd',
    'eq_mod_emperor_slayer_spear',
    'eq_mod_violet_thunder_hammer',
  ];
  const r28BootsAndRings = ['eq_quasidi_void_greaves', 'eq_mod_bone_seal_ring', 'eq_mod_bone_ruler_ring'];
  for (const itemId of r28BootsAndRings) {
    for (const wpnId of r28Weapons) {
      assert.ok(
        atk(itemId) < atk(wpnId),
        `R28 non-weapon ${itemId} (${atk(itemId)}) must stay < R28 weapon ${wpnId} (${atk(wpnId)})`
      );
    }
  }

  // 4. Hard R29 caps across entire ITEMS registry (preserving pre-V12 <=1e22/1e23 and V12 approved T1-T3 <=5e23/1e25)
  assert.equal(REALMS.length, 30);
  for (const item of Object.values(ITEMS)) {
    if (item.category === 'equipment' && (item.reqRealmIndex ?? 0) === 29) {
      if (item.id.startsWith('eq_v12_')) {
        assert.ok((item.baseStats?.atk ?? 0) <= 5e23, `V12 R29 overflow atk on ${item.id}: ${item.baseStats?.atk}`);
        assert.ok(
          (item.baseStats?.maxHp ?? 0) <= 1e25,
          `V12 R29 overflow maxHp on ${item.id}: ${item.baseStats?.maxHp}`
        );
      } else {
        assert.ok((item.baseStats?.atk ?? 0) <= 1e22, `R29 overflow atk on ${item.id}: ${item.baseStats?.atk}`);
        assert.ok(
          (item.baseStats?.maxHp ?? 0) <= 1e23,
          `R29 overflow maxHp on ${item.id}: ${item.baseStats?.maxHp}`
        );
      }
    }
  }
});

test('Phase 2 Protection & Compatibility: eq_v11_* preserved, moveSpeed UI flat points, and legacy daluo_sword_embryo save safe', () => {
  // 1. All 5 eq_v11_* items preserved verbatim
  assert.deepEqual(ITEMS['eq_v11_jade_source_crown'].baseStats, {
    maxHp: 40000000000,
    def: 3300000000,
    atk: 1350000000,
    dmgReduction: 0.05,
  });
  assert.deepEqual(ITEMS['eq_v11_origin_barrier_robe'].baseStats, {
    maxHp: 62000000000,
    def: 4900000000,
    atk: 1750000000,
    dmgReduction: 0.06,
  });
  assert.deepEqual(ITEMS['eq_v11_weird_bane_belt'].baseStats, {
    maxHp: 46000000000,
    def: 3600000000,
    atk: 2150000000,
    armorPen: 0.06,
  });
  assert.deepEqual(ITEMS['eq_v11_seal_origin_sword'].baseStats, {
    atk: 5200000000,
    def: 2500000000,
    maxHp: 33000000000,
    comprehension: 2400,
    critRate: 0.14,
    armorPen: 0.16,
    swordQiDmg: 0.24,
  });
  assert.deepEqual(ITEMS['eq_v11_beginningless_ring'].baseStats, {
    atk: 4400000000,
    def: 2700000000,
    maxHp: 37000000000,
    critRate: 0.08,
    dodgeRate: 0.04,
  });

  // 2. moveSpeed formatting in EquipmentInventoryView (summary helper + real component render)
  const greavesSummary = formatBaseStatsSummary(ITEMS['eq_beyond_origin_greaves'], 'primordial');
  const quasidiBootsSummary = formatBaseStatsSummary(ITEMS['eq_quasidi_void_greaves'], 'primordial');
  assert.ok(greavesSummary.includes('移速 +95'), `Expected 移速 +95 in: ${greavesSummary}`);
  assert.ok(quasidiBootsSummary.includes('移速 +78'), `Expected 移速 +78 in: ${quasidiBootsSummary}`);
  assert.equal(/移速 \+\d+%/.test(greavesSummary), false);
  assert.equal(/移速 \+\d+%/.test(quasidiBootsSummary), false);
  assert.equal(greavesSummary.includes('9500'), false);
  assert.equal(quasidiBootsSummary.includes('7800'), false);

  const renderEquippedBootsHtml = (itemId: 'eq_beyond_origin_greaves' | 'eq_quasidi_void_greaves') => {
    const uiState = createInitialGameState('移速界面校验', { now: 1_780_000_000_000 });
    uiState.equipment.shoes = {
      uid: `ui_${itemId}`,
      itemId,
      quantity: 1,
      rarity: 'primordial',
      locked: false,
      enhanceLevel: 0,
    };
    return renderToStaticMarkup(
      React.createElement(EquipmentInventoryView, {
        mode: 'equipment',
        state: uiState,
        onEquip: () => {},
        onUnequip: () => {},
        onAutoEquipBest: () => {},
        onUseItem: () => {},
        onSellItem: () => {},
        onDismantleItem: () => {},
        onToggleLock: () => {},
        onBatchSellEquipment: () => {},
        onBatchDismantleEquipment: () => {},
      })
    );
  };
  const greavesHtml = renderEquippedBootsHtml('eq_beyond_origin_greaves');
  const qbootsHtml = renderEquippedBootsHtml('eq_quasidi_void_greaves');
  assert.ok(greavesHtml.includes('移速 +95'));
  assert.ok(qbootsHtml.includes('移速 +78'));
  assert.equal(greavesHtml.includes('移速 +9500%'), false);
  assert.equal(qbootsHtml.includes('移速 +7800%'), false);

  // 3. New R28 cannot newly equip eq_mod_daluo_sword_embryo, while legacy R28 equipped save loads smoothly
  const r28New = createInitialGameState('大罗门槛校验', { now: 1_780_000_001_000 });
  toggleModPack(r28New, 'perfect_zhetian', true, { bypassRealmLock: true });
  r28New.stage = 'immortal';
  r28New.realmIndex = 28;
  r28New.inventory.push({
    uid: 'new_daluo',
    itemId: 'eq_mod_daluo_sword_embryo',
    quantity: 1,
    rarity: 'primordial',
    locked: false,
    enhanceLevel: 0,
  });
  assert.equal(equipInventoryItem(r28New, 'new_daluo').ok, false);

  const legacyR28 = createInitialGameState('旧档大罗兼容', { now: 1_780_000_002_000 });
  toggleModPack(legacyR28, 'perfect_zhetian', true, { bypassRealmLock: true });
  legacyR28.stage = 'immortal';
  legacyR28.realmIndex = 28;
  legacyR28.equipment.weapon = {
    uid: 'legacy_daluo',
    itemId: 'eq_mod_daluo_sword_embryo',
    quantity: 1,
    rarity: 'primordial',
    locked: false,
    enhanceLevel: 0,
  };
  const parsedJson = parseSaveJson(serializeGameStateToJson(legacyR28), Date.now());
  assert.ok(parsedJson);
  assert.equal(parsedJson.equipment.weapon?.itemId, 'eq_mod_daluo_sword_embryo');
  const importedWdcs1 = importEncryptedSave(exportEncryptedSave(legacyR28, Date.now()), Date.now());
  assert.equal(importedWdcs1.ok, true);
  assert.ok(importedWdcs1.ok && importedWdcs1.state);
  assert.equal(importedWdcs1.state.equipment.weapon?.itemId, 'eq_mod_daluo_sword_embryo');
  assert.ok(computeDerivedStats(importedWdcs1.state).atk > 0);
});
