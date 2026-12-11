import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  VOLUME12_CORE_MAP_IDS,
  VOLUME12_DARK_ALTAR_MAP_IDS,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_MONSTERS,
  VOLUME12_NETHERWORLD_MAP_IDS,
  VOLUME12_RESONANCE_INSCRIPTIONS,
  VOLUME12_RESONANCE_INSCRIPTION_MAP,
  VOLUME12_RESONANCE_SLOTS,
  VOLUME12_RESONANCE_SLOT_IDS,
  VOLUME12_RESONANCE_SLOT_MAP,
} from './data/volume12WorldData';
import { GameState, V12ResonanceInscriptionId, V12ResonanceSlotId } from './types';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity } from './systems/combatSystem';
import { advanceGame, startCraftingActivity } from './systems/engine';
import { startTimedExploration } from './systems/explorationSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  parseSaveJson,
  serializeGameStateToJson,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { evaluateV12PanelMultipliers } from './systems/v12ScalingSystem';
import {
  checkV12ResonanceSwitchAllowed,
  cloneVolume12State,
  createDefaultVolume12ResonanceState,
  enterVolume12,
  equipV12ResonanceInscription,
  evaluateV12CombatMechFactor,
  getV12ResonanceInscriptionUnlockStatus,
  getV12ResonanceOverview,
  getV12ResonanceSlotUnlockStatus,
  isV12OfflineSettlementInProgress,
  reconcileV12AuthorityProgress,
  recordV12DaoTraceSource,
  resolveV12ResonanceVerifiedContext,
  runWithV12OfflineSettlementContext,
  sanitizeV12ResonanceState,
  settleV12CorruptionExposure,
  syncVolume12Progress,
  unequipV12ResonanceInscription,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testSetV12DaoTraceInsight,
} from './testHelpers/v12TestHelpers';

const TEST_NOW = 1_700_400_000_000;
const originalLocalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

function installMockLocalStorage(): Map<string, string> {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      get length() {
        return store.size;
      },
    },
  });
  return store;
}

afterEach(() => {
  if (originalLocalStorageDescriptor) {
    Object.defineProperty(globalThis, 'localStorage', originalLocalStorageDescriptor);
  } else {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

function createPreparedV12State(
  label: string,
  targetAuthority: 'P0' | 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7' | 'P8' | 'P9' | 'P10'
): GameState {
  const state = createInitialGameState(label, { now: TEST_NOW });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  const entered = enterVolume12(state, TEST_NOW + 1_000);
  assert.equal(entered.ok, true, entered.message);
  if (targetAuthority !== 'P0') {
    testPrepareV12AuthorityEvidenceUpTo(state, targetAuthority);
  }
  syncVolume12Progress(state, TEST_NOW + 2_000);
  return state;
}

function boostP2VerifiedDaoTraceTo30(state: GameState): void {
  const exp = state.exploration!;
  const pairs: Array<[string, string]> = [
    ['node_v12_m01_ferry_anomaly', 'dao_node_m01'],
    ['node_v12_m02_wushi_sword_trace', 'dao_node_m02'],
    ['node_v12_m10_grey_fog_observation', 'dao_node_m10'],
    ['node_v12_m11_sacrifice_cycle_audit', 'dao_node_m11'],
    ['node_v12_m12_yefan_henren_and_diguan', 'dao_node_m12'],
  ];
  for (const [nodeId, srcId] of pairs) {
    if (!exp.completedNodes.includes(nodeId)) exp.completedNodes.push(nodeId);
    recordV12DaoTraceSource(state, srcId, { settledVia: 'online', now: TEST_NOW + 2_100 });
  }
}

function completeL1Evidence(state: GameState): void {
  const exp = state.exploration!;
  for (const id of [
    'node_v12_m18_legion_orders_audit',
    'node_v12_m18_perimeter_seal_telemetry',
    'node_v12_m19_palaces_survey',
    'node_v12_m19_palace_anomaly_array',
  ]) {
    if (!exp.completedNodes.includes(id)) exp.completedNodes.push(id);
  }
  syncVolume12Progress(state, TEST_NOW + 3_000);
}

function completeL2AndCoreReturnEvidence(state: GameState): void {
  completeL1Evidence(state);
  const exp = state.exploration!;
  for (const id of [
    'node_v12_h01_gate_survey',
    'node_v12_h02_legion_roster',
    'node_v12_h03_transport_pipeline',
    'node_v12_h04_decode_revival_proof',
    'node_v12_h04_netherworld_core_conduit',
    'node_v12_m20_revival_circuit_study',
    'node_v12_m21_consciousness_spectrum',
    'node_v12_m21_deep_vein_cross_verify',
  ]) {
    if (!exp.completedNodes.includes(id)) exp.completedNodes.push(id);
  }
  exp.puzzles['puz_v12_netherworld_archive_decode'] = {
    puzzleId: 'puz_v12_netherworld_archive_decode',
    currentStage: 1,
    hintsUnlocked: 0,
    solved: true,
    attempts: 1,
    perfectClear: false,
  };
  if (!state.defeatedBosses.includes('v12_boss_netherworld_sovereign')) {
    state.defeatedBosses.push('v12_boss_netherworld_sovereign');
  }
  grantPlotFlag(state, 'flag_v12_netherworld_evidence_verified');
  grantPlotFlag(state, 'flag_v12_netherworld_returned_to_core');
  grantPlotFlag(state, 'flag_v12_netherworld_chain_complete');
  grantPlotFlag(state, 'flag_v12_core_l3_severed_vein_mapped');
  syncVolume12Progress(state, TEST_NOW + 3_500);
}

function craftClearOriginElixirNaturally(state: GameState): void {
  state.skills.pillRefining.level = Math.max(90, state.skills.pillRefining.level);
  addItemToInventory(state, 'herb_v12_soul_calming_grass', 4);
  addItemToInventory(state, 'mat_v12_soul_sand', 4);
  const start = startCraftingActivity(state, 'craft_v12_clear_origin_elixir');
  assert.equal(start.ok, true, start.reason);
  for (let i = 0; i < 20; i += 1) {
    advanceGame(state, 0.5, { now: TEST_NOW + 4_000 + i * 500, rng: () => 0.5 });
  }
  state.activity = { type: 'idle' };
}

describe('Stage XII-BATCH4-D-B: 3-Slot 9-Inscription Resonance & Safe Switching', () => {
  it('D-B-A-01: Static registry contains exact 3 unique slots & exact 9 unique inscriptions with specs', () => {
    assert.deepEqual(VOLUME12_RESONANCE_SLOT_IDS, ['slot_explore', 'slot_corruption', 'slot_combat']);
    assert.equal(VOLUME12_RESONANCE_SLOTS.length, 3);
    assert.equal(Object.keys(VOLUME12_RESONANCE_SLOT_MAP).length, 3);
    assert.equal(VOLUME12_RESONANCE_SLOTS[0].name, '行道巡域槽');
    assert.equal(VOLUME12_RESONANCE_SLOTS[1].name, '澄源抗蚀槽');
    assert.equal(VOLUME12_RESONANCE_SLOTS[2].name, '破源祭道槽');

    assert.equal(VOLUME12_RESONANCE_INSCRIPTIONS.length, 9);
    assert.equal(Object.keys(VOLUME12_RESONANCE_INSCRIPTION_MAP).length, 9);
    const seenIds = new Set<string>();
    const perSlotCount: Record<V12ResonanceSlotId, number> = {
      slot_explore: 0,
      slot_corruption: 0,
      slot_combat: 0,
    };
    for (const insc of VOLUME12_RESONANCE_INSCRIPTIONS) {
      assert.equal(seenIds.has(insc.id), false);
      seenIds.add(insc.id);
      assert.equal(/test|ctrl|mock/i.test(insc.id), false);
      perSlotCount[insc.slot] += 1;
      assert.ok(insc.mechanismSummary.length > 0);
      assert.ok(Object.keys(insc.mechanismParams).length >= 2);
    }
    assert.deepEqual(perSlotCount, {
      slot_explore: 3,
      slot_corruption: 3,
      slot_combat: 3,
    });

    // Spot check key static scopes & specs preserved for later mechanism batches
    assert.deepEqual(VOLUME12_RESONANCE_INSCRIPTION_MAP['insc_exp_nether_compass'].scopeMaps, [
      ...VOLUME12_NETHERWORLD_MAP_IDS,
      ...VOLUME12_CORE_MAP_IDS,
    ]);
    assert.deepEqual(VOLUME12_RESONANCE_INSCRIPTION_MAP['insc_cor_amber_seal'].scopeMaps, [
      ...VOLUME12_CORE_MAP_IDS,
      ...VOLUME12_DARK_ALTAR_MAP_IDS,
      'xii_h04_samsara_source_chamber',
    ]);
    assert.equal(
      VOLUME12_RESONANCE_INSCRIPTION_MAP['insc_exp_veil_step'].mechanismParams.timedObserveSpeedBonus,
      0.15
    );
    assert.equal(
      VOLUME12_RESONANCE_INSCRIPTION_MAP['insc_exp_veil_step'].mechanismParams
        .sharedExploreSpeedCapBonus,
      0.25
    );
    assert.equal(
      VOLUME12_RESONANCE_INSCRIPTION_MAP['insc_cmb_window_anchor'].mechanismParams
        .altarWindowAshNodeDmgMult,
      1.18
    );
  });

  it('D-B-B-01: Enforces dual-threshold unlock on all 3 slots including L1/L2 & coreReturnVerified', () => {
    // 1. High Dao without P2 blocks slot_explore
    const p1HighDao = createPreparedV12State('DB-B1-P1HighDao', 'P1');
    testSetV12DaoTraceInsight(p1HighDao, 150);
    assert.equal(getV12ResonanceSlotUnlockStatus(p1HighDao, 'slot_explore').unlocked, false);

    // Real P2 with Dao < 30 blocks slot_explore; raising verified Dao >= 30 unlocks slot_explore
    const p2State = createPreparedV12State('DB-B1-P2', 'P2');
    assert.equal(getV12ResonanceSlotUnlockStatus(p2State, 'slot_explore').unlocked, false);
    boostP2VerifiedDaoTraceTo30(p2State);
    assert.equal(getV12ResonanceSlotUnlockStatus(p2State, 'slot_explore').unlocked, true);

    // 2. P5 + Dao >= 70 WITHOUT L1 blocks slot_corruption; completing L1 unlocks it
    const p5NoL1 = createPreparedV12State('DB-B1-P5NoL1', 'P5');
    // Reset L1 nodes to isolate L1 check
    p5NoL1.exploration!.completedNodes = p5NoL1.exploration!.completedNodes.filter(
      (id) => !id.startsWith('node_v12_m18_') && !id.startsWith('node_v12_m19_')
    );
    syncVolume12Progress(p5NoL1, TEST_NOW + 2_500);
    assert.equal(getV12ResonanceSlotUnlockStatus(p5NoL1, 'slot_corruption').unlocked, false);
    completeL1Evidence(p5NoL1);
    assert.equal(getV12ResonanceSlotUnlockStatus(p5NoL1, 'slot_corruption').unlocked, true);

    // 3. P7 slot_combat requires Dao>=103 AND P7 AND L2 AND coreReturnVerified (cannot bypass with P7 alone)
    const p7MissingL2AndH04 = createPreparedV12State('DB-B1-P7Incomplete', 'P7');
    p7MissingL2AndH04.exploration!.completedNodes = p7MissingL2AndH04.exploration!.completedNodes.filter(
      (id) => id !== 'node_v12_m21_deep_vein_cross_verify' && id !== 'node_v12_h04_netherworld_core_conduit'
    );
    syncVolume12Progress(p7MissingL2AndH04, TEST_NOW + 2_600);
    // Authority reconciles down or L2/coreReturn are false -> slot_combat MUST stay locked
    assert.equal(getV12ResonanceSlotUnlockStatus(p7MissingL2AndH04, 'slot_combat').unlocked, false);

    const p8State = createPreparedV12State('DB-B1-P8', 'P8');
    completeL2AndCoreReturnEvidence(p8State);
    assert.equal(getV12ResonanceSlotUnlockStatus(p8State, 'slot_combat').unlocked, true);
  });

  it('D-B-B-02: Enforces independent per-inscription thresholds & rejects forged flags/authority/pills', () => {
    const p2 = createPreparedV12State('DB-B2-P2', 'P2');
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p2, 'insc_exp_veil_step').unlocked, false);
    boostP2VerifiedDaoTraceTo30(p2);
    // Slot explore is unlocked, insc_exp_veil_step unlocked, but insc_exp_abyss_miner & insc_exp_nether_compass locked
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p2, 'insc_exp_veil_step').unlocked, true);
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p2, 'insc_exp_abyss_miner').unlocked, false);
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p2, 'insc_exp_nether_compass').unlocked, false);

    // Forged raw authority & forged raw daoTraceInsight cannot unlock anything
    p2.volume12!.authorityLevel = 'P8';
    testSetV12DaoTraceInsight(p2, 150);
    grantPlotFlag(p2, 'flag_v12_crafted_clear_origin_elixir');
    addItemToInventory(p2, 'pill_v12_clear_origin_elixir', 10);
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p2, 'insc_cmb_window_anchor').unlocked, false);
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p2, 'insc_cor_elixir_echo').unlocked, false);

    // Genuine P5 with L1 & Dao >= 82: holding pill or spoofed mastery with pillRefining<90/totalCrafted=0 still fails
    const p5 = createPreparedV12State('DB-B2-P5', 'P5');
    completeL1Evidence(p5);
    addItemToInventory(p5, 'pill_v12_clear_origin_elixir', 5);
    p5.mastery['craft_v12_clear_origin_elixir'] = { level: 2, xp: 10 };
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p5, 'insc_cor_elixir_echo').unlocked, false);
    delete p5.mastery['craft_v12_clear_origin_elixir'];

    // Legitimately crafting unlocks it
    craftClearOriginElixirNaturally(p5);
    const overviewBeforeDao = getV12ResonanceOverview(p5);
    assert.ok(overviewBeforeDao.verifiedContext.verifiedDaoTrace >= 82);
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p5, 'insc_cor_elixir_echo').unlocked, true);

    // Verify P6 insc_cor_adversity_ward vs P7 insc_cmb_jidao_pierce vs P8 insc_cmb_window_anchor
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p5, 'insc_cor_adversity_ward').unlocked, false);
    const p7 = createPreparedV12State('DB-B2-P7', 'P7');
    completeL2AndCoreReturnEvidence(p7);
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p7, 'insc_cor_adversity_ward').unlocked, true);
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p7, 'insc_cmb_ancestor_counter').unlocked, true);
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p7, 'insc_cmb_window_anchor').unlocked, false);

    // P7 without flag_v12_core_l3_severed_vein_mapped blocks insc_cmb_jidao_pierce; granting flag unlocks it
    p7.lore.plotFlags = p7.lore.plotFlags.filter((f) => f !== 'flag_v12_core_l3_severed_vein_mapped');
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p7, 'insc_cmb_jidao_pierce').unlocked, false);
    grantPlotFlag(p7, 'flag_v12_core_l3_severed_vein_mapped');
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p7, 'insc_cmb_jidao_pierce').unlocked, true);

    const p8 = createPreparedV12State('DB-B2-P8', 'P8');
    completeL2AndCoreReturnEvidence(p8);
    assert.equal(getV12ResonanceInscriptionUnlockStatus(p8, 'insc_cmb_window_anchor').unlocked, true);
  });

  it('D-B-C-01: Supports legal equip, swap, unequip without consuming Dao Trace or altering stats/research', () => {
    const state = createPreparedV12State('DB-C1', 'P8');
    completeL2AndCoreReturnEvidence(state);
    craftClearOriginElixirNaturally(state);

    const daoBefore = state.volume12!.daoTraceInsight;
    const authBefore = state.volume12!.authorityLevel;
    const researchBefore = { ...state.volume12!.researchProgress! };
    const statsBefore = computeDerivedStats(state);

    // 1. Equip across all 3 slots
    const e1 = equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_veil_step', TEST_NOW + 5_000);
    const e2 = equipV12ResonanceInscription(state, 'slot_corruption', 'insc_cor_elixir_echo', TEST_NOW + 5_100);
    const e3 = equipV12ResonanceInscription(state, 'slot_combat', 'insc_cmb_window_anchor', TEST_NOW + 5_200);
    assert.equal(e1.ok, true, e1.message);
    assert.equal(e2.ok, true, e2.message);
    assert.equal(e3.ok, true, e3.message);
    assert.equal(getV12ResonanceOverview(state).equippedCount, 3);
    assert.deepEqual(state.volume12?.resonance?.equipped, {
      slot_explore: 'insc_exp_veil_step',
      slot_corruption: 'insc_cor_elixir_echo',
      slot_combat: 'insc_cmb_window_anchor',
    });

    // 2. Swap slot_explore & unequip slot_combat
    const swapRes = equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_abyss_miner', TEST_NOW + 5_300);
    assert.equal(swapRes.ok, true, swapRes.message);
    const unequipRes = unequipV12ResonanceInscription(state, 'slot_combat', TEST_NOW + 5_400);
    assert.equal(unequipRes.ok, true, unequipRes.message);
    assert.deepEqual(state.volume12?.resonance?.equipped, {
      slot_explore: 'insc_exp_abyss_miner',
      slot_corruption: 'insc_cor_elixir_echo',
      slot_combat: null,
    });

    // Zero side-effects on Dao Trace, authority, research, static stats
    assert.equal(state.volume12?.daoTraceInsight, daoBefore);
    assert.equal(state.volume12?.authorityLevel, authBefore);
    assert.deepEqual(state.volume12?.researchProgress, researchBefore);
    const statsAfter = computeDerivedStats(state);
    assert.equal(statsAfter.atk, statsBefore.atk);
    assert.equal(statsAfter.def, statsBefore.def);
    assert.equal(statsAfter.maxHp, statsBefore.maxHp);
  });

  it('D-B-C-02: Rejects wrong-slot, locked, unregistered, invalid-slot & cross-slot duplicate attempts preserving prior state', () => {
    const state = createPreparedV12State('DB-C2', 'P5');
    completeL1Evidence(state);
    assert.equal(equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_veil_step').ok, true);
    const before = { ...state.volume12!.resonance!.equipped };

    // Wrong slot
    assert.equal(
      equipV12ResonanceInscription(state, 'slot_corruption', 'insc_exp_veil_step').ok,
      false
    );
    // Locked inscription (requires P6/P8)
    assert.equal(
      equipV12ResonanceInscription(state, 'slot_corruption', 'insc_cor_adversity_ward').ok,
      false
    );
    assert.equal(
      equipV12ResonanceInscription(state, 'slot_combat', 'insc_cmb_ancestor_counter').ok,
      false
    );
    // Unknown inscription / unknown slot
    assert.equal(
      equipV12ResonanceInscription(
        state,
        'slot_explore',
        'insc_fake_unknown' as V12ResonanceInscriptionId
      ).ok,
      false
    );
    assert.equal(
      equipV12ResonanceInscription(
        state,
        'slot_bogus' as V12ResonanceSlotId,
        'insc_exp_veil_step'
      ).ok,
      false
    );
    assert.equal(
      unequipV12ResonanceInscription(state, 'slot_bogus' as V12ResonanceSlotId).ok,
      false
    );

    // State untouched after failed attempts
    assert.deepEqual(state.volume12?.resonance?.equipped, before);

    // If stale tampered cross-slot duplicate exists in memory, equip globally deduplicates
    (state.volume12!.resonance!.equipped as Record<string, string | null>).slot_corruption =
      'insc_exp_veil_step';
    const cleanSwap = equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_veil_step');
    assert.equal(cleanSwap.ok, true);
    assert.equal(cleanSwap.equipped.slot_explore, 'insc_exp_veil_step');
    assert.equal(cleanSwap.equipped.slot_corruption, null);
  });

  it('D-B-D-01: Blocks equip & unequip across all 6 hard-lock states including live offline settlement execution context', () => {
    const setupValidP8 = (label: string) => {
      const st = createPreparedV12State(label, 'P8');
      completeL2AndCoreReturnEvidence(st);
      assert.equal(equipV12ResonanceInscription(st, 'slot_explore', 'insc_exp_veil_step').ok, true);
      return st;
    };

    // 1. Active combat (activity.type === 'combat' & combat.activeMonsterId)
    const combatSt = setupValidP8('DB-D1-Combat');
    combatSt.activity = {
      type: 'combat',
      mapId: 'xii_m18_myriad_emperor_bastion',
      monsterId: 'v12_mob_bastion_guard',
      targetTier: 'normal',
      autoContinue: true,
    };
    assert.equal(checkV12ResonanceSwitchAllowed(combatSt).allowed, false);
    assert.equal(equipV12ResonanceInscription(combatSt, 'slot_combat', 'insc_cmb_ancestor_counter').ok, false);
    assert.equal(unequipV12ResonanceInscription(combatSt, 'slot_explore').ok, false);
    assert.equal(combatSt.volume12?.resonance?.equipped.slot_explore, 'insc_exp_veil_step');

    // Also block if combat.activeMonsterId is populated even while activity is idle
    combatSt.activity = { type: 'idle' };
    combatSt.combat.activeMonsterId = 'v12_mob_bastion_guard';
    assert.equal(equipV12ResonanceInscription(combatSt, 'slot_combat', 'insc_cmb_ancestor_counter').ok, false);
    assert.equal(unequipV12ResonanceInscription(combatSt, 'slot_explore').ok, false);

    // 2. Exploration activeTimers non-empty
    const timerSt = setupValidP8('DB-D1-Timers');
    timerSt.currentMapId = 'xii_m01_wan_hun_ferry';
    if (!timerSt.unlockedMaps.includes('xii_m01_wan_hun_ferry')) {
      timerSt.unlockedMaps.push('xii_m01_wan_hun_ferry');
    }
    const timerStart = startTimedExploration(timerSt, 'node_v12_m01_ferry_anomaly', TEST_NOW + 6_000);
    assert.equal(timerStart.ok, true, timerStart.message);
    assert.equal(equipV12ResonanceInscription(timerSt, 'slot_combat', 'insc_cmb_ancestor_counter').ok, false);
    assert.equal(unequipV12ResonanceInscription(timerSt, 'slot_explore').ok, false);

    // 3. XII-24 altarFinalBattle.active === true
    const altarSt = setupValidP8('DB-D1-Altar');
    altarSt.volume12!.altarFinalBattle.active = true;
    assert.equal(equipV12ResonanceInscription(altarSt, 'slot_combat', 'insc_cmb_ancestor_counter').ok, false);
    assert.equal(unequipV12ResonanceInscription(altarSt, 'slot_explore').ok, false);

    // 4. Inside real calculateAndApplyOfflineProgress execution chain & isolated offline context
    const offlineSt = setupValidP8('DB-D1-Offline');
    if (!offlineSt.unlockedMaps.includes('bamboo_forest')) {
      offlineSt.unlockedMaps.push('bamboo_forest');
    }
    offlineSt.currentMapId = 'bamboo_forest';
    const cStart = startCombatActivity(offlineSt, 'bamboo_forest', 'wild_rabbit', true);
    assert.equal(cStart.ok, true, cStart.reason);
    let rngCalled = false;
    let offlineInProgressFlag = false;
    let offlineSwitchAllowedResult = true;
    let offlineSwitchReason = '';
    let offlineEquipReason = '';
    let offlineUnequipReason = '';
    let offlineEquipBlocked = false;
    let offlineUnequipBlocked = false;
    calculateAndApplyOfflineProgress(offlineSt, 600, {
      now: TEST_NOW + 60_000,
      rng: () => {
        if (!rngCalled) {
          rngCalled = true;
          offlineInProgressFlag = isV12OfflineSettlementInProgress(offlineSt);
          const chk = checkV12ResonanceSwitchAllowed(offlineSt, TEST_NOW + 60_000);
          offlineSwitchAllowedResult = chk.allowed;
          offlineSwitchReason = chk.reason ?? '';
          const eqRes = equipV12ResonanceInscription(
            offlineSt,
            'slot_combat',
            'insc_cmb_ancestor_counter',
            TEST_NOW + 60_000
          );
          offlineEquipBlocked = !eqRes.ok;
          offlineEquipReason = eqRes.message;
          const uqRes = unequipV12ResonanceInscription(
            offlineSt,
            'slot_explore',
            TEST_NOW + 60_000
          );
          offlineUnequipBlocked = !uqRes.ok;
          offlineUnequipReason = uqRes.message;
        }
        return 0.5;
      },
    });
    assert.equal(rngCalled, true);
    assert.equal(offlineInProgressFlag, true);
    assert.equal(offlineSwitchAllowedResult, false);
    assert.match(offlineSwitchReason, /离线结算/);
    assert.equal(offlineEquipBlocked, true);
    assert.match(offlineEquipReason, /离线结算/);
    assert.equal(offlineUnequipBlocked, true);
    assert.match(offlineUnequipReason, /离线结算/);
    assert.equal(offlineSt.volume12?.resonance?.equipped.slot_explore, 'insc_exp_veil_step');

    // Clear combat so only idle state remains; verify isolated offline settlement lock & post-settlement release
    offlineSt.activity = { type: 'idle' };
    offlineSt.combat.activeMonsterId = null;
    assert.equal(isV12OfflineSettlementInProgress(offlineSt), false);
    runWithV12OfflineSettlementContext(offlineSt, () => {
      assert.equal(
        equipV12ResonanceInscription(offlineSt, 'slot_combat', 'insc_cmb_ancestor_counter', TEST_NOW + 60_500).ok,
        false
      );
      assert.equal(
        unequipV12ResonanceInscription(offlineSt, 'slot_explore', TEST_NOW + 60_500).ok,
        false
      );
    });
    assert.equal(checkV12ResonanceSwitchAllowed(offlineSt, TEST_NOW + 61_000).allowed, true);
    assert.equal(
      equipV12ResonanceInscription(offlineSt, 'slot_combat', 'insc_cmb_ancestor_counter', TEST_NOW + 61_000).ok,
      true
    );

    // 5. Global read-only endgame lock
    const lockedSt = setupValidP8('DB-D1-GlobalReadOnly');
    lockedSt.volume12!.endingLocked = true;
    lockedSt.volume12!.endingReached = 'corruption_ending';
    assert.equal(equipV12ResonanceInscription(lockedSt, 'slot_combat', 'insc_cmb_ancestor_counter').ok, false);
    assert.equal(unequipV12ResonanceInscription(lockedSt, 'slot_explore').ok, false);

    // 6. Mod disabled & V12 not entered
    const unenteredSt = createInitialGameState('DB-D1-Unentered', { now: TEST_NOW });
    toggleModPack(unenteredSt, 'perfect_zhetian', true);
    unenteredSt.realmIndex = 29;
    assert.equal(equipV12ResonanceInscription(unenteredSt, 'slot_explore', 'insc_exp_veil_step').ok, false);
    assert.equal(unequipV12ResonanceInscription(unenteredSt, 'slot_explore').ok, false);

    const modOffSt = setupValidP8('DB-D1-ModOff');
    toggleModPack(modOffSt, 'perfect_zhetian', false, { bypassRealmLock: true, now: TEST_NOW + 7_000 });
    assert.equal(equipV12ResonanceInscription(modOffSt, 'slot_combat', 'insc_cmb_ancestor_counter').ok, false);
    assert.equal(unequipV12ResonanceInscription(modOffSt, 'slot_explore').ok, false);
  });

  it('D-B-E-01: Legacy load, illegal/duplicate sanitization, WDCS1/6-slot roundtrip & Mod off/on preservation', () => {
    installMockLocalStorage();

    // 1. Legacy save missing resonance field migrates cleanly to 3 empty slots without auto-equip
    const legacy = createPreparedV12State('DB-E1-Legacy', 'P8');
    completeL2AndCoreReturnEvidence(legacy);
    delete legacy.volume12!.resonance;
    const parsedLegacy = parseSaveJson(serializeGameStateToJson(legacy), TEST_NOW + 10_000);
    assert.ok(parsedLegacy);
    assert.deepEqual(parsedLegacy.volume12?.resonance, createDefaultVolume12ResonanceState());

    // 2. Illegal slot keys, unknown IDs, wrong-slot IDs, duplicate IDs, and un-unlocked IDs sanitize to null
    const p2 = createPreparedV12State('DB-E1-Corrupt', 'P2');
    boostP2VerifiedDaoTraceTo30(p2);
    const corruptedPayload = {
      equipped: {
        slot_explore: 'insc_exp_veil_step',
        slot_corruption: 'insc_exp_veil_step', // duplicate + wrong slot
        slot_combat: 'insc_cmb_window_anchor', // structurally combat slot, but locked at P2
        extra_slot: 'insc_cor_amber_seal', // unknown slot key
      },
    };
    // Structural check (null ctx) drops invalid keys, wrong-slot, and duplicate
    assert.deepEqual(sanitizeV12ResonanceState(corruptedPayload, null), {
      equipped: {
        slot_explore: 'insc_exp_veil_step',
        slot_corruption: null,
        slot_combat: 'insc_cmb_window_anchor',
      },
    });
    // Authority-aware check with P2 context also clears un-unlocked slot_combat to null
    assert.deepEqual(
      sanitizeV12ResonanceState(corruptedPayload, resolveV12ResonanceVerifiedContext(p2)),
      {
        equipped: {
          slot_explore: 'insc_exp_veil_step',
          slot_corruption: null,
          slot_combat: null,
        },
      }
    );

    (p2.volume12 as unknown as Record<string, unknown>).resonance = {
      equipped: {
        slot_explore: 'insc_bogus_99',
        slot_corruption: 'insc_cor_amber_seal', // un-unlocked at P2
        slot_combat: 'insc_cmb_window_anchor', // un-unlocked at P2
      },
    };
    const parsedCorrupt = parseSaveJson(serializeGameStateToJson(p2), TEST_NOW + 11_000);
    assert.ok(parsedCorrupt);
    assert.deepEqual(parsedCorrupt.volume12?.resonance, createDefaultVolume12ResonanceState());
    reconcileV12AuthorityProgress(parsedCorrupt, TEST_NOW + 12_000);
    assert.deepEqual(parsedCorrupt.volume12?.resonance, createDefaultVolume12ResonanceState());

    // 3. Full P8 state with crafted-elixir inscription survives WDCS1 + 6-slot + Mod off/on toggle intact
    const live = createPreparedV12State('DB-E1-Roundtrip', 'P8');
    completeL2AndCoreReturnEvidence(live);
    craftClearOriginElixirNaturally(live);
    assert.equal(equipV12ResonanceInscription(live, 'slot_explore', 'insc_exp_nether_compass').ok, true);
    assert.equal(equipV12ResonanceInscription(live, 'slot_corruption', 'insc_cor_elixir_echo').ok, true);
    assert.equal(equipV12ResonanceInscription(live, 'slot_combat', 'insc_cmb_window_anchor').ok, true);

    assert.equal(trySaveGameToSlot('slot_1', live, { now: live.lastSavedAt }).ok, true);
    const loaded = loadSaveSlot('slot_1', live.lastSavedAt + 1_000);
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      assert.deepEqual(loaded.state.volume12?.resonance?.equipped, live.volume12?.resonance?.equipped);
    }

    const wdcs = exportEncryptedSave(live, live.lastSavedAt);
    const imp = importEncryptedSave(wdcs, live.lastSavedAt + 1_500);
    assert.equal(imp.ok, true);
    if (imp.ok) {
      assert.deepEqual(imp.state.volume12?.resonance?.equipped, live.volume12?.resonance?.equipped);
    }

    // Mod OFF preserves resonance in modSaves & disables unlock/switch; Mod ON restores identically
    const offRes = toggleModPack(live, 'perfect_zhetian', false, {
      bypassRealmLock: true,
      now: TEST_NOW + 20_000,
    });
    assert.equal(offRes.ok, true);
    assert.equal(getV12ResonanceSlotUnlockStatus(live, 'slot_explore').unlocked, false);
    assert.deepEqual(live.modSaves?.perfect_zhetian?.volume12?.resonance?.equipped, {
      slot_explore: 'insc_exp_nether_compass',
      slot_corruption: 'insc_cor_elixir_echo',
      slot_combat: 'insc_cmb_window_anchor',
    });

    const onRes = toggleModPack(live, 'perfect_zhetian', true, {
      bypassRealmLock: true,
      now: TEST_NOW + 21_000,
    });
    assert.equal(onRes.ok, true);
    assert.deepEqual(live.volume12?.resonance?.equipped, {
      slot_explore: 'insc_exp_nether_compass',
      slot_corruption: 'insc_cor_elixir_echo',
      slot_combat: 'insc_cmb_window_anchor',
    });
  });

  it('D-B-F-01: Confirms zero premature runtime effects on stats, M_sys, corruption exposure, exploration speed, or η_mech', () => {
    const emptyRes = createPreparedV12State('DB-F1-Empty', 'P8');
    completeL2AndCoreReturnEvidence(emptyRes);
    const fullRes = createPreparedV12State('DB-F1-Full', 'P8');
    completeL2AndCoreReturnEvidence(fullRes);
    assert.equal(equipV12ResonanceInscription(fullRes, 'slot_explore', 'insc_exp_nether_compass').ok, true);
    assert.equal(equipV12ResonanceInscription(fullRes, 'slot_corruption', 'insc_cor_amber_seal').ok, true);
    assert.equal(equipV12ResonanceInscription(fullRes, 'slot_combat', 'insc_cmb_jidao_pierce').ok, true);

    const statsEmpty = computeDerivedStats(emptyRes);
    const statsFull = computeDerivedStats(fullRes);
    assert.equal(statsFull.atk, statsEmpty.atk);
    assert.equal(statsFull.def, statsEmpty.def);
    assert.equal(statsFull.maxHp, statsEmpty.maxHp);
    assert.equal(statsFull.armorPen, statsEmpty.armorPen);

    const multEmpty = evaluateV12PanelMultipliers(emptyRes);
    const multFull = evaluateV12PanelMultipliers(fullRes);
    assert.equal(multFull.mSys, multEmpty.mSys);
    assert.equal(multFull.mGear, multEmpty.mGear);
    assert.equal(multFull.mPanel, multEmpty.mPanel);

    const corrEmpty = settleV12CorruptionExposure(emptyRes, 20, 'xii_m20_ancestor_slumber_court', {
      isOffline: false,
      now: TEST_NOW + 30_000,
    });
    const corrFull = settleV12CorruptionExposure(fullRes, 20, 'xii_m20_ancestor_slumber_court', {
      isOffline: false,
      now: TEST_NOW + 30_000,
    });
    assert.equal(corrFull.delta, corrEmpty.delta);

    const mechEmpty = evaluateV12CombatMechFactor(
      emptyRes,
      VOLUME12_MONSTERS['v12_boss_core_palace_emperor']
    );
    const mechFull = evaluateV12CombatMechFactor(
      fullRes,
      VOLUME12_MONSTERS['v12_boss_core_palace_emperor']
    );
    // Batch4-D-D activates insc_cmb_jidao_pierce (+0.08 offenseMult vs non-XII-24 boss) while defenseTakenMult stays unchanged
    assert.equal(mechFull.offenseMult, Number((mechEmpty.offenseMult + 0.08).toFixed(4)));
    assert.equal(mechFull.defenseTakenMult, mechEmpty.defenseTakenMult);

    // Also verify insc_exp_veil_step does NOT accelerate timed exploration timers in Batch4-D-B
    assert.equal(equipV12ResonanceInscription(fullRes, 'slot_explore', 'insc_exp_veil_step').ok, true);
    emptyRes.currentMapId = 'xii_m01_wan_hun_ferry';
    fullRes.currentMapId = 'xii_m01_wan_hun_ferry';
    if (!emptyRes.unlockedMaps.includes('xii_m01_wan_hun_ferry')) {
      emptyRes.unlockedMaps.push('xii_m01_wan_hun_ferry');
    }
    if (!fullRes.unlockedMaps.includes('xii_m01_wan_hun_ferry')) {
      fullRes.unlockedMaps.push('xii_m01_wan_hun_ferry');
    }
    assert.equal(startTimedExploration(emptyRes, 'node_v12_m01_ferry_anomaly', TEST_NOW + 40_000).ok, true);
    assert.equal(startTimedExploration(fullRes, 'node_v12_m01_ferry_anomaly', TEST_NOW + 40_000).ok, true);
    assert.ok(emptyRes.exploration!.activeTimers?.['node_v12_m01_ferry_anomaly']);
    assert.deepEqual(fullRes.exploration!.activeTimers, emptyRes.exploration!.activeTimers);

    // Confirm Dao Trace reward table untouched (72 sources / 150 total)
    assert.equal(VOLUME12_DAO_TRACE_REWARD_SOURCES.length, 72);
    assert.equal(
      VOLUME12_DAO_TRACE_REWARD_SOURCES.reduce((acc, s) => acc + s.amount, 0),
      150
    );
  });
});
