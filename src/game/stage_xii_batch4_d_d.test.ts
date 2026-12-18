import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { EXPLORATION_NODE_MAP } from './data/explorationData';
import { ITEMS } from './data/items';
import { MONSTERS } from './data/maps';
import { GATHERING_ACTIONS } from './data/skills';
import {
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_GATHERING_ACTIONS,
  VOLUME12_MAPS,
  VOLUME12_MONSTERS,
  VOLUME12_R29_MULTIPLIER_CEILINGS,
  VOLUME12_SAGE_MARK_LABELS,
  VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import {
  applyDamageWithPhaseLocks,
  initBossPhaseRuntimeState,
  simulateOfflineMultiPhaseBossEncounter,
} from './systems/bossPhaseEngine';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { advanceGame, startGatheringActivity } from './systems/engine';
import { startTimedExploration, tickExplorationTimers } from './systems/explorationSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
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
import { getGatheringSkillBonuses, getMasteryBonuses } from './systems/skillSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { evaluateV12PanelMultipliers } from './systems/v12ScalingSystem';
import {
  advanceAltarBreakWindow,
  attackAltarSourceNode,
  cloneVolume12State,
  enterVolume12,
  equipV12ResonanceInscription,
  evaluateV12AncestorCounterAttenuation,
  evaluateV12CombatMechFactor,
  evaluateV12CorruptionEnvMultiplier,
  getV12CorruptionResistance,
  getV12ExplorationSpeedMultiplier,
  reconcileV12AuthorityProgress,
  reopenAltarBreakWindowWithSageResonance,
  runWithV12OfflineSettlementContext,
  sanitizeV12GatherResonanceProgress,
  settleV12CorruptionExposure,
  syncVolume12Progress,
  triggerAltarFinalBattle,
  useV12PurificationPill,
  V12_ALTAR_FORCE_WINDOW_SEC,
  V12_ALTAR_NODE_MAX_HP,
  V12_ALTAR_SAGES_WINDOW_SEC,
  V12_CORRUPTION_BAD_ENDING_THRESHOLD,
  V12_CORRUPTION_OFFLINE_CAP,
  V12_CORRUPTION_RESIST_CAP,
} from './systems/volume12System';
import {
  installTestWallClock,
  testPrepareV12AuthorityEvidenceUpTo,
  TestWallClockController,
} from './testHelpers/v12TestHelpers';
import { EquipmentSlot, GameState, InventoryItem, Volume12AuthorityLevel } from './types';

const TEST_NOW = 1_700_700_000_000;
const originalLocalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
let activeTestWallClock: TestWallClockController | null = null;

function installMockLocalStorage(): void {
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
}

afterEach(() => {
  activeTestWallClock?.restore();
  activeTestWallClock = null;
  if (originalLocalStorageDescriptor) {
    Object.defineProperty(globalThis, 'localStorage', originalLocalStorageDescriptor);
  } else {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

function createPreparedV12State(label: string, targetAuthority: Volume12AuthorityLevel): GameState {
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

function makeGear(itemId: string): InventoryItem {
  return {
    uid: `eq_${itemId}_${Math.random().toString(36).slice(2, 7)}`,
    itemId,
    quantity: 1,
    rarity: 'primordial',
    locked: false,
    enhanceLevel: 0,
    affixes: [],
  };
}

function grantH04CoreReturnEvidence(state: GameState): void {
  const exp = state.exploration!;
  for (const id of [
    'node_v12_h01_gate_survey',
    'node_v12_h02_legion_roster',
    'node_v12_h03_transport_pipeline',
    'node_v12_h04_decode_revival_proof',
    'node_v12_h04_netherworld_core_conduit',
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
  syncVolume12Progress(state, TEST_NOW + 2_500);
}

function grantL1SuppressionNodes(state: GameState): void {
  const exp = state.exploration!;
  for (const id of [
    'node_v12_m18_legion_orders_audit',
    'node_v12_m18_perimeter_seal_telemetry',
    'node_v12_m19_palaces_survey',
    'node_v12_m19_palace_anomaly_array',
  ]) {
    if (!exp.completedNodes.includes(id)) exp.completedNodes.push(id);
  }
  syncVolume12Progress(state, TEST_NOW + 2_600);
}

function grantElixirCraftEvidence(state: GameState): void {
  state.codex.items.push('pill_v12_clear_origin_elixir');
  state.mastery['craft_v12_clear_origin_elixir'] = { xp: 100, level: 2 };
  state.skills.pillRefining.level = Math.max(state.skills.pillRefining.level, 90);
  state.statsTracker.totalCrafted = Math.max(1, state.statsTracker.totalCrafted);
}

function prepareFullAltarBattleState(label: string): GameState {
  const state = createPreparedV12State(label, 'P10');
  grantH04CoreReturnEvidence(state);
  grantL1SuppressionNodes(state);
  const v12 = state.volume12!;
  v12.r29InternalTier = 10;
  v12.r29StageId = 'r29_jidao_deep';
  v12.jidaoSubStage = 'deep';
  v12.completedChannels = { soulRiver: true, emperorTomb: true, fourPoles: true };
  v12.tenFiendsDefeated = [...VOLUME12_TEN_FIEND_IDS];
  v12.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];
  v12.primordialResearch.l1Fragments = 12;
  v12.primordialResearch.l2HighDensitySamples = 6;
  v12.primordialResearch.plateauConsciousnessStudied = true;
  v12.primordialResearch.revivalMechanismCracked = true;
  v12.primordialResearch.altarNodesLocated = true;
  v12.primordialResearch.consciousnessInterferenceBlocked = true;
  v12.primordialResearch.netherworldEvidenceFound = true;
  v12.anlanState = {
    xiandiDefeated: true,
    enteredMist: true,
    jidaoDefeated: true,
    darkMarkObtained: true,
    altarProtectorCleared: true,
  };
  for (const bid of VOLUME12_ANCESTOR_BOSS_IDS) {
    if (!state.defeatedBosses.includes(bid)) state.defeatedBosses.push(bid);
    v12.ancestorsTracker[bid] = {
      suppressedCount: 1,
      revivalObservedCount: 0,
      permanentlyTerminated: false,
    };
  }
  for (const fl of [
    'flag_v12_plateau_consciousness_studied',
    'flag_v12_revival_mechanism_cracked',
    'flag_v12_revival_research_done',
    'flag_v12_altar_nodes_located',
    'flag_v12_consciousness_interference_blocked',
    'flag_v12_netherworld_evidence_found',
    'flag_v12_anlan_xiandi_defeated',
    'flag_v12_anlan_jidao_defeated',
    'flag_v12_anlan_altar_protector_cleared',
    'flag_v12_core_l3_severed_vein_mapped',
  ]) {
    grantPlotFlag(state, fl);
  }
  if (!state.unlockedMaps.includes(VOLUME12_ALTAR_FINAL_MAP_ID)) {
    state.unlockedMaps.push(VOLUME12_ALTAR_FINAL_MAP_ID);
  }
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  syncVolume12Progress(state, TEST_NOW + 3_000);
  const derived = computeDerivedStats(state);
  state.currentHp = derived.maxHp;
  state.currentQi = derived.maxQi;
  return state;
}

describe('Stage XII-BATCH4-D-D｜探索加速、统一环境乘区、战斗机制与采集确定性联动', () => {
  it('DD-01: Exploration timer speed multiplier (1.00 / 1.15 / 1.08 / 1.23, <=1.25) with online/offline parity & legacy immunity', () => {
    const nodeId = 'node_v12_m18_perimeter_seal_telemetry';
    const node = EXPLORATION_NODE_MAP[nodeId];
    assert.ok(node && node.mapId.startsWith('xii_'));
    const origDuration = node.observationDurationSec ?? 15;

    // 1. Bare P5 state: 1.00
    const bare = createPreparedV12State('DD-01-Bare', 'P5');
    bare.currentMapId = 'xii_m18_myriad_emperor_bastion';
    assert.equal(getV12ExplorationSpeedMultiplier(bare, node), 1.0);

    // 2. Crown worn WITHOUT active slot_explore -> 1.00
    const crownNoSlot = createPreparedV12State('DD-01-CrownOnly', 'P5');
    crownNoSlot.currentMapId = 'xii_m18_myriad_emperor_bastion';
    crownNoSlot.equipment.helmet = makeGear('eq_v12_t2_abyss_gaze_crown');
    assert.equal(getV12ExplorationSpeedMultiplier(crownNoSlot, node), 1.0);

    // 3. Only insc_exp_veil_step -> 1.15
    const veilOnly = createPreparedV12State('DD-01-Veil', 'P5');
    veilOnly.currentMapId = 'xii_m18_myriad_emperor_bastion';
    assert.equal(equipV12ResonanceInscription(veilOnly, 'slot_explore', 'insc_exp_veil_step').ok, true);
    assert.equal(getV12ExplorationSpeedMultiplier(veilOnly, node), 1.15);

    // 4. Only crown + active slot_explore (insc_exp_abyss_miner) -> 1.08
    const crownActive = createPreparedV12State('DD-01-CrownActive', 'P5');
    crownActive.currentMapId = 'xii_m18_myriad_emperor_bastion';
    crownActive.equipment.helmet = makeGear('eq_v12_t2_abyss_gaze_crown');
    assert.equal(equipV12ResonanceInscription(crownActive, 'slot_explore', 'insc_exp_abyss_miner').ok, true);
    assert.equal(getV12ExplorationSpeedMultiplier(crownActive, node), 1.08);

    // 5. Both insc_exp_veil_step + crown -> 1.23 (<= 1.25 hard cap)
    const bothOn = createPreparedV12State('DD-01-BothOn', 'P5');
    bothOn.currentMapId = 'xii_m18_myriad_emperor_bastion';
    if (!bothOn.exploration!.completedNodes.includes('node_v12_m18_legion_orders_audit')) {
      bothOn.exploration!.completedNodes.push('node_v12_m18_legion_orders_audit');
    }
    bothOn.equipment.helmet = makeGear('eq_v12_t2_abyss_gaze_crown');
    assert.equal(equipV12ResonanceInscription(bothOn, 'slot_explore', 'insc_exp_veil_step').ok, true);
    assert.equal(getV12ExplorationSpeedMultiplier(bothOn, node), 1.23);

    // 6. Forged/unmet inscription in raw resonance state -> 1.00
    const forged = createPreparedV12State('DD-01-Forged', 'P1');
    forged.currentMapId = 'xii_m18_myriad_emperor_bastion';
    forged.volume12!.daoTraceInsight = 10;
    forged.volume12!.resonance = { equipped: { slot_explore: 'insc_exp_veil_step' } };
    forged.equipment.helmet = makeGear('eq_v12_t2_abyss_gaze_crown');
    assert.equal(getV12ExplorationSpeedMultiplier(forged, node), 1.0);

    // 7. Online advanceGame vs Offline calculateAndApplyOfflineProgress parity & durationSec immutable
    const bothOff = parseSaveJson(serializeGameStateToJson(bothOn), TEST_NOW + 2_000)!;
    assert.equal(startTimedExploration(bothOn, nodeId, TEST_NOW + 5_000).ok, true);
    assert.equal(startTimedExploration(bothOff, nodeId, TEST_NOW + 5_000).ok, true);
    assert.equal(bothOn.exploration!.activeTimers![nodeId].durationSec, origDuration);

    for (let s = 0; s < 20; s += 1) {
      advanceGame(bothOn, 0.5, { now: TEST_NOW + 5_000 + (s + 1) * 500 });
    }
    bothOff.lastSavedAt = TEST_NOW + 5_000;
    calculateAndApplyOfflineProgress(bothOff, 10, { now: TEST_NOW + 15_000 });
    assert.equal(Number((bothOn.exploration!.activeTimers![nodeId]?.elapsedSec ?? 0).toFixed(4)), 12.3);
    assert.equal(Number((bothOff.exploration!.activeTimers![nodeId]?.elapsedSec ?? 0).toFixed(4)), 12.3);
    assert.equal(bothOn.exploration!.activeTimers![nodeId]?.durationSec, origDuration);

    // Complete cleanly once and check re-tick/offline doesn't duplicate
    let tDone = TEST_NOW + 15_000;
    while (bothOn.exploration!.activeTimers![nodeId]) {
      tDone += 500;
      advanceGame(bothOn, 0.5, { now: tDone });
    }
    assert.equal(bothOn.exploration!.completedNodes.includes(nodeId), true);
    assert.equal(bothOn.exploration!.activeTimers![nodeId], undefined);
    const countBeforeRepeat = bothOn.exploration!.completedNodes.filter((x) => x === nodeId).length;
    tickExplorationTimers(bothOn, 100, { settledVia: 'online', now: tDone + 5_000 });
    assert.equal(bothOn.exploration!.completedNodes.filter((x) => x === nodeId).length, countBeforeRepeat);

    // 8. Legacy non-V12 timed node unaffected (1.00x)
    const legacyNode = Object.values(EXPLORATION_NODE_MAP).find(
      (n) => !n.mapId.startsWith('xii_') && typeof n.observationDurationSec === 'number' && n.observationDurationSec > 0
    );
    assert.ok(legacyNode, 'Expected at least one legacy timed_observe node');
    assert.equal(getV12ExplorationSpeedMultiplier(bothOn, legacyNode), 1.0);
    if (!bothOn.unlockedMaps.includes(legacyNode.mapId)) bothOn.unlockedMaps.push(legacyNode.mapId);
    bothOn.exploration!.activeTimers = {
      [legacyNode.id]: {
        nodeId: legacyNode.id,
        startedAt: TEST_NOW + 300_000,
        durationSec: 100,
        elapsedSec: 0,
      },
    };
    for (const dep of legacyNode.requiredNodes ?? []) {
      if (!bothOn.exploration!.completedNodes.includes(dep)) bothOn.exploration!.completedNodes.push(dep);
    }
    for (const fl of legacyNode.requiredFlags ?? []) grantPlotFlag(bothOn, fl);
    tickExplorationTimers(bothOn, 10, { settledVia: 'online', now: TEST_NOW + 310_000 });
    assert.equal(bothOn.exploration!.activeTimers![legacyNode.id]?.elapsedSec, 10);

    // 9. Prereq / FIX-01 Boss gate still fail-closed even when accelerated
    const p6State = createPreparedV12State('DD-01-PrereqGate', 'P6');
    for (const id of [
      'node_v12_h01_gate_survey',
      'node_v12_h02_legion_roster',
      'node_v12_h03_transport_pipeline',
      'node_v12_h04_decode_revival_proof',
    ]) {
      if (!p6State.exploration!.completedNodes.includes(id)) p6State.exploration!.completedNodes.push(id);
    }
    p6State.exploration!.puzzles['puz_v12_netherworld_archive_decode'] = {
      puzzleId: 'puz_v12_netherworld_archive_decode',
      currentStage: 1,
      hintsUnlocked: 0,
      solved: true,
      attempts: 1,
      perfectClear: false,
    };
    grantPlotFlag(p6State, 'flag_v12_netherworld_evidence_verified');
    equipV12ResonanceInscription(p6State, 'slot_explore', 'insc_exp_veil_step');
    p6State.equipment.helmet = makeGear('eq_v12_t2_abyss_gaze_crown');
    // Inject conduit timer WITHOUT defeating v12_boss_netherworld_sovereign
    p6State.exploration!.activeTimers!['node_v12_h04_netherworld_core_conduit'] = {
      nodeId: 'node_v12_h04_netherworld_core_conduit',
      startedAt: TEST_NOW + 320_000,
      durationSec: 60,
      elapsedSec: 59,
    };
    tickExplorationTimers(p6State, 10, { settledVia: 'online', now: TEST_NOW + 330_000 });
    assert.equal(
      p6State.exploration!.completedNodes.includes('node_v12_h04_netherworld_core_conduit'),
      false
    );
  });

  it('DD-02: Unified corruption envMult product order, 0.55 floor, online/offline parity, and 0.85 resist cap invariant', () => {
    const state = createPreparedV12State('DD-02', 'P8');
    grantH04CoreReturnEvidence(state);
    grantL1SuppressionNodes(state);

    // Crown must NEVER affect envMult
    state.equipment.helmet = makeGear('eq_v12_t2_abyss_gaze_crown');
    assert.equal(
      evaluateV12CorruptionEnvMultiplier(state, 'xii_m20_ancestor_slumber_court').finalEnvMult,
      1.0
    );

    // Belt in bag (not equipped) does NOT activate
    addItemToInventory(state, 'eq_v12_t2_samsara_purify_belt', 1);
    assert.equal(
      evaluateV12CorruptionEnvMultiplier(state, 'xii_m20_ancestor_slumber_court').beltEnvFactor,
      1.0
    );

    // Equip Belt (0.90) + Ring (0.92 in H01-H04/M20/M21) + insc_cor_amber_seal (0.82 in M18-M24/H04)
    state.equipment.belt = makeGear('eq_v12_t2_samsara_purify_belt');
    state.equipment.ring2 = makeGear('eq_v12_t2_nether_account_ring');
    assert.equal(equipV12ResonanceInscription(state, 'slot_corruption', 'insc_cor_amber_seal').ok, true);

    // M18 (L1 0.75 * amber 0.82 * belt 0.90 * ring 1.0 = 0.5535)
    const m18Env = evaluateV12CorruptionEnvMultiplier(state, 'xii_m18_myriad_emperor_bastion');
    assert.equal(m18Env.l1Factor, 0.75);
    assert.equal(m18Env.inscEnvFactor, 0.82);
    assert.equal(m18Env.beltEnvFactor, 0.9);
    assert.equal(m18Env.ringEnvFactor, 1.0); // ring does NOT apply in M18
    assert.equal(m18Env.finalEnvMult, 0.5535);

    // M20 (l1 1.0 * amber 0.82 * belt 0.90 * ring 0.92 = 0.67896 -> 0.679)
    const m20Env = evaluateV12CorruptionEnvMultiplier(state, 'xii_m20_ancestor_slumber_court');
    assert.equal(m20Env.l1Factor, 1.0); // L1 does NOT apply in M20
    assert.equal(m20Env.inscEnvFactor, 0.82);
    assert.equal(m20Env.beltEnvFactor, 0.9);
    assert.equal(m20Env.ringEnvFactor, 0.92);
    assert.equal(m20Env.finalEnvMult, 0.679);

    // H01 (l1 1.0 * amber 1.0 * belt 0.90 * ring 0.92 = 0.828)
    const h01Env = evaluateV12CorruptionEnvMultiplier(state, 'xii_h01_netherworld_ancient_gate');
    assert.equal(h01Env.finalEnvMult, 0.828);

    // Hard floor 0.55 check (when baseEnvMult < 1.0 causes product < 0.55)
    const origBase = VOLUME12_MAPS['xii_m18_myriad_emperor_bastion'].v12CorruptionEnvMult;
    try {
      VOLUME12_MAPS['xii_m18_myriad_emperor_bastion'].v12CorruptionEnvMult = 0.8;
      const floored = evaluateV12CorruptionEnvMultiplier(state, 'xii_m18_myriad_emperor_bastion');
      // 0.8 * 0.75 * 0.82 * 0.90 * 1.0 = 0.4428 -> floored to 0.55
      assert.equal(floored.finalEnvMult, 0.55);
    } finally {
      VOLUME12_MAPS['xii_m18_myriad_emperor_bastion'].v12CorruptionEnvMult = origBase;
    }

    // Resist cap 0.85 stays unchanged (envMult does NOT inflate passive/active resistance)
    const resistBefore = getV12CorruptionResistance(state);
    assert.ok(resistBefore <= V12_CORRUPTION_RESIST_CAP);
    const noGearState = createPreparedV12State('DD-02-NoGear', 'P8');
    assert.equal(getV12CorruptionResistance(noGearState), resistBefore);

    // Online vs Offline identical exposure settlement delta on same input
    const onlineState = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 3_000)!;
    const offlineState = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 3_000)!;
    onlineState.currentMapId = 'xii_m20_ancestor_slumber_court';
    offlineState.currentMapId = 'xii_m20_ancestor_slumber_court';
    onlineState.volume12!.v12Corruption = 10;
    offlineState.volume12!.v12Corruption = 10;
    const onExp = settleV12CorruptionExposure(onlineState, 60, 'xii_m20_ancestor_slumber_court', {
      isOffline: false,
      now: TEST_NOW + 63_000,
    });
    const offExp = settleV12CorruptionExposure(offlineState, 60, 'xii_m20_ancestor_slumber_court', {
      isOffline: true,
      now: TEST_NOW + 63_000,
    });
    assert.equal(onExp.delta, offExp.delta);
    assert.ok(onExp.delta > 0);

    // Offline 60 cap & Online 100 bad ending untouched
    const offCapState = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 3_000)!;
    offCapState.volume12!.v12Corruption = 50;
    const offCap = settleV12CorruptionExposure(offCapState, 6000, 'xii_m24_primordial_ultimate_altar', {
      isOffline: true,
      now: TEST_NOW + 600_000,
    });
    assert.equal(offCap.endCorruption, V12_CORRUPTION_OFFLINE_CAP);

    const onBadState = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 3_000)!;
    onBadState.currentMapId = 'xii_m24_primordial_ultimate_altar';
    onBadState.volume12!.v12Corruption = 95;
    const onBad = settleV12CorruptionExposure(onBadState, 6000, 'xii_m24_primordial_ultimate_altar', {
      isOffline: false,
      now: TEST_NOW + 600_000,
    });
    assert.equal(onBad.endCorruption, V12_CORRUPTION_BAD_ENDING_THRESHOLD);
    assert.equal(onBadState.volume12!.endingReached, 'corruption_ending');
  });

  it('DD-03: Online purification pill linkage (insc_cor_elixir_echo -8 & belt +5% maxHp), stock/offline/cap guards', () => {
    const state = createPreparedV12State('DD-03', 'P8');
    grantL1SuppressionNodes(state);
    grantElixirCraftEvidence(state);
    syncVolume12Progress(state, TEST_NOW + 2_500);

    const stats = computeDerivedStats(state);
    const maxHp = Math.floor(stats.maxHp);

    // 1. Both pills with insc_cor_elixir_echo only (40->48, 65->73), no belt -> base consumeEffect.healHp restored
    assert.equal(equipV12ResonanceInscription(state, 'slot_corruption', 'insc_cor_elixir_echo').ok, true);
    addItemToInventory(state, 'pill_v12_clear_origin_elixir', 1);
    addItemToInventory(state, 'pill_v12_pure_lotus_dew', 1);
    const elixirBaseHeal = Math.floor(ITEMS.pill_v12_clear_origin_elixir.consumeEffect?.healHp ?? 0);
    const dewBaseHeal = Math.floor(ITEMS.pill_v12_pure_lotus_dew.consumeEffect?.healHp ?? 0);
    assert.ok(elixirBaseHeal > 0 && dewBaseHeal > 0);
    state.volume12!.v12Corruption = 80;
    const r1StartHp = Math.floor(maxHp * 0.5);
    state.currentHp = r1StartHp;
    const r1 = useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW + 3_000);
    assert.equal(r1.ok, true);
    assert.equal(r1.echoBonusDrop, 8);
    assert.equal(r1.baseHealHp, Math.min(elixirBaseHeal, maxHp - r1StartHp));
    assert.equal(r1.beltBonusHealHp, 0);
    assert.equal(r1.hpHealed, Math.min(elixirBaseHeal, maxHp - r1StartHp));
    assert.equal(state.currentHp, Math.min(maxHp, r1StartHp + elixirBaseHeal));
    assert.equal(state.volume12!.v12Corruption, 32);
    assert.equal(getItemCount(state, 'pill_v12_clear_origin_elixir'), 0);

    state.volume12!.v12Corruption = 90;
    const r2StartHp = Math.floor(maxHp * 0.5);
    state.currentHp = r2StartHp;
    const r2 = useV12PurificationPill(state, 'pill_v12_pure_lotus_dew', TEST_NOW + 4_000);
    assert.equal(r2.ok, true);
    assert.equal(r2.baseHealHp, Math.min(dewBaseHeal, maxHp - r2StartHp));
    assert.equal(r2.hpHealed, Math.min(dewBaseHeal, maxHp - r2StartHp));
    assert.equal(state.volume12!.v12Corruption, 17);

    // 2. Belt only (base heal + 5% maxHp heal clamped <= maxHp), no echo -> base 40 drop
    assert.equal(equipV12ResonanceInscription(state, 'slot_corruption', 'insc_cor_amber_seal').ok, true);
    state.equipment.belt = makeGear('eq_v12_t2_samsara_purify_belt');
    const maxHpWithBelt = Math.floor(computeDerivedStats(state).maxHp);
    state.currentHp = Math.floor(maxHpWithBelt * 0.4);
    const hpBefore = state.currentHp;
    state.volume12!.v12Corruption = 50;
    addItemToInventory(state, 'pill_v12_clear_origin_elixir', 1);
    const r3 = useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW + 5_000);
    assert.equal(r3.ok, true);
    assert.equal(r3.echoBonusDrop, 0);
    assert.equal(state.volume12!.v12Corruption, 10);
    const expectedNextHp = Math.min(
      maxHpWithBelt,
      hpBefore + (elixirBaseHeal + Math.round(maxHpWithBelt * 0.05))
    );
    assert.equal(state.currentHp, expectedNextHp);
    assert.equal(r3.hpHealed, expectedNextHp - hpBefore);

    // 3. Both echo + belt simultaneous & maxHp clamp at 98% HP
    assert.equal(equipV12ResonanceInscription(state, 'slot_corruption', 'insc_cor_elixir_echo').ok, true);
    const hp98 = Math.floor(maxHpWithBelt * 0.98);
    state.currentHp = hp98;
    state.volume12!.v12Corruption = 60;
    addItemToInventory(state, 'pill_v12_clear_origin_elixir', 1);
    const r4 = useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW + 6_000);
    assert.equal(r4.ok, true);
    assert.equal(r4.echoBonusDrop, 8);
    assert.equal(r4.hpHealed, maxHpWithBelt - hp98);
    assert.equal(state.currentHp, maxHpWithBelt);
    assert.equal(state.volume12!.v12Corruption, 12);

    // 4. Reject insufficient stock, invalid item ID, and offline context with ZERO changes
    const hpSnap = state.currentHp;
    const corrSnap = state.volume12!.v12Corruption;
    assert.equal(useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW + 7_000).ok, false);
    assert.equal(useV12PurificationPill(state, 'bogus_pill' as any, TEST_NOW + 7_000).ok, false);
    addItemToInventory(state, 'pill_v12_clear_origin_elixir', 2);
    state.currentHp = Math.floor(maxHpWithBelt * 0.2);
    state.volume12!.v12Corruption = 45;
    runWithV12OfflineSettlementContext(state, () => {
      const offPill = useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW + 8_000);
      assert.equal(offPill.ok, false);
    });
    assert.equal(getItemCount(state, 'pill_v12_clear_origin_elixir'), 2);
    assert.equal(state.volume12!.v12Corruption, 45);
    assert.equal(state.currentHp, Math.floor(maxHpWithBelt * 0.2));

    // 5. Real calculateAndApplyOfflineProgress NEVER auto-consumes V12 purification pills even during offline combat at low HP
    if (!state.unlockedMaps.includes('xii_m18_myriad_emperor_bastion')) {
      state.unlockedMaps.push('xii_m18_myriad_emperor_bastion');
    }
    state.currentMapId = 'xii_m18_myriad_emperor_bastion';
    state.activity = {
      type: 'combat',
      mapId: 'xii_m18_myriad_emperor_bastion',
      monsterId: 'v12_mob_bastion_legion_king',
      targetTier: 'normal',
      autoContinue: true,
    };
    state.lastSavedAt = TEST_NOW + 10_000;
    calculateAndApplyOfflineProgress(state, 60, { now: TEST_NOW + 70_000 });
    assert.equal(getItemCount(state, 'pill_v12_clear_origin_elixir'), 2);
    assert.ok(hpSnap > 0 && corrSnap >= 0);
  });

  it('DD-04: Combat η_mech (nether_compass, adversity_ward, jidao_pierce, nether_ring, gauntlets shield, pendant) & strict bounds', () => {
    const state = createPreparedV12State('DD-04', 'P8');
    grantH04CoreReturnEvidence(state);
    grantL1SuppressionNodes(state);
    state.volume12!.r29InternalTier = 3;
    state.volume12!.r29StageId = 'r29_half_jidao_3';
    syncVolume12Progress(state, TEST_NOW + 2_800);

    const mobCoreNormal = Object.values(VOLUME12_MONSTERS).find(
      (m) => m.mapId === 'xii_m18_myriad_emperor_bastion' && (m.tier === 'normal' || m.tier === 'elite')
    )!;
    const mobOutNormal = Object.values(VOLUME12_MONSTERS).find(
      (m) => m.mapId === 'xii_m01_wan_hun_ferry' && m.tier === 'normal'
    )!;
    const bossCore = VOLUME12_MONSTERS['v12_boss_core_palace_emperor'];
    const bossAltar = VOLUME12_MONSTERS['v12_boss_plateau_consciousness'];
    assert.ok(mobCoreNormal && mobOutNormal && bossCore && bossAltar);

    // 1. insc_exp_nether_compass (+0.10 offense ONLY normal/elite in H01-H04/M18-M21)
    const baseNormal = evaluateV12CombatMechFactor(state, mobCoreNormal);
    const baseOut = evaluateV12CombatMechFactor(state, mobOutNormal);
    const baseBoss = evaluateV12CombatMechFactor(state, bossCore);
    assert.equal(equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_nether_compass').ok, true);
    assert.equal(
      evaluateV12CombatMechFactor(state, mobCoreNormal).offenseMult,
      Number((baseNormal.offenseMult + 0.1).toFixed(4))
    );
    assert.equal(evaluateV12CombatMechFactor(state, mobOutNormal).offenseMult, baseOut.offenseMult);
    assert.equal(evaluateV12CombatMechFactor(state, bossCore).offenseMult, baseBoss.offenseMult);

    // 2. insc_cor_adversity_ward (-0.06 defenseTaken ONLY in [35, 75])
    assert.equal(equipV12ResonanceInscription(state, 'slot_corruption', 'insc_cor_adversity_ward').ok, true);
    state.volume12!.v12Corruption = 34;
    const wardLow = evaluateV12CombatMechFactor(state, bossCore).defenseTakenMult;
    state.volume12!.v12Corruption = 35;
    assert.equal(
      evaluateV12CombatMechFactor(state, bossCore).defenseTakenMult,
      Number((wardLow - 0.06).toFixed(4))
    );
    state.volume12!.v12Corruption = 75;
    assert.equal(
      evaluateV12CombatMechFactor(state, bossCore).defenseTakenMult,
      Number((wardLow - 0.06).toFixed(4))
    );
    state.volume12!.v12Corruption = 76;
    assert.equal(evaluateV12CombatMechFactor(state, bossCore).defenseTakenMult, wardLow);
    state.volume12!.v12Corruption = 0;

    // 3. insc_cmb_jidao_pierce (+0.08 offense ONLY non-XII-24 boss, zero static armorPen write)
    const statsBeforePierce = computeDerivedStats(state);
    grantPlotFlag(state, 'flag_v12_core_l3_severed_vein_mapped');
    assert.equal(equipV12ResonanceInscription(state, 'slot_combat', 'insc_cmb_jidao_pierce').ok, true);
    const statsAfterPierce = computeDerivedStats(state);
    assert.equal(statsAfterPierce.armorPen, statsBeforePierce.armorPen);
    assert.equal(
      evaluateV12CombatMechFactor(state, bossCore).offenseMult,
      Number((baseBoss.offenseMult + 0.08).toFixed(4))
    );
    assert.equal(
      evaluateV12CombatMechFactor(state, bossAltar).offenseMult,
      evaluateV12CombatMechFactor({ ...state, volume12: { ...state.volume12!, resonance: { equipped: {} } } }, bossAltar).offenseMult
    );

    // 4. eq_v12_t2_nether_account_ring (-0.05 defenseTaken in H01-H04/M20/M21, works in ring5 too!)
    const mobH01 = VOLUME12_MONSTERS['v12_mob_netherworld_trooper'];
    const bossH04 = VOLUME12_MONSTERS['v12_boss_netherworld_sovereign'];
    assert.ok(mobH01 && bossH04);
    const h01BaseDef = evaluateV12CombatMechFactor(state, mobH01).defenseTakenMult;
    const h04BaseDef = evaluateV12CombatMechFactor(state, bossH04).defenseTakenMult;
    const m18BaseDef = evaluateV12CombatMechFactor(state, mobCoreNormal).defenseTakenMult;
    state.equipment.ring5 = makeGear('eq_v12_t2_nether_account_ring');
    assert.equal(
      evaluateV12CombatMechFactor(state, mobH01).defenseTakenMult,
      Number((h01BaseDef - 0.05).toFixed(4))
    );
    assert.equal(
      evaluateV12CombatMechFactor(state, bossH04).defenseTakenMult,
      Number((h04BaseDef - 0.05).toFixed(4))
    );
    assert.equal(evaluateV12CombatMechFactor(state, mobCoreNormal).defenseTakenMult, m18BaseDef);

    // 5. eq_v12_t3_primal_shatter_gauntlets (+0.06 offense ONLY when shieldHp > 0 and slot_combat active)
    state.equipment.gloves = makeGear('eq_v12_t3_primal_shatter_gauntlets');
    const anc01 = VOLUME12_MONSTERS['v12_boss_ancestor_01_gaoyang'];
    const ancNoShield = evaluateV12CombatMechFactor(state, anc01, {
      bossPhaseRuntime: { ...initBossPhaseRuntimeState(anc01), shieldHp: 0, shieldMaxHp: 0 },
    });
    const ancWithShield = evaluateV12CombatMechFactor(state, anc01, {
      bossPhaseRuntime: { ...initBossPhaseRuntimeState(anc01), shieldHp: 1e27, shieldMaxHp: 1e27 },
    });
    assert.equal(ancWithShield.offenseMult, Number((ancNoShield.offenseMult + 0.06).toFixed(4)));

    // 6. eq_v12_t3_celestial_origin_pendant (-0.04 defenseTaken ONLY when 3 slots unlocked & >=2 equipped, zero M_sys effect)
    const mSysBeforePendant = evaluateV12PanelMultipliers(state).mSys;
    const defBeforePendant = evaluateV12CombatMechFactor(state, mobCoreNormal).defenseTakenMult;
    state.equipment.necklace = makeGear('eq_v12_t3_celestial_origin_pendant');
    assert.equal(evaluateV12PanelMultipliers(state).mSys, mSysBeforePendant);
    assert.equal(
      evaluateV12CombatMechFactor(state, mobCoreNormal).defenseTakenMult,
      Number((defBeforePendant - 0.04).toFixed(4))
    );

    // 7. Extreme stacked effects strictly stay clamped within [0.55, 1.20] & [0.80, 1.15]
    state.volume12!.r29InternalTier = 10;
    state.volume12!.r29StageId = 'r29_jidao_deep';
    state.volume12!.v12Corruption = 50;
    state.volume12!.primordialResearch.revivalMechanismCracked = true;
    state.volume12!.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];
    const maxed = evaluateV12CombatMechFactor(state, anc01, {
      bossPhaseRuntime: { ...initBossPhaseRuntimeState(anc01), shieldHp: 1e27, shieldMaxHp: 1e27 },
    });
    assert.ok(maxed.offenseMult >= 0.55 && maxed.offenseMult <= 1.2);
    assert.ok(maxed.defenseTakenMult >= 0.8 && maxed.defenseTakenMult <= 1.15);
  });

  it('DD-05: insc_cmb_ancestor_counter weakens ancestor phase dmgReduction & heal by 15% (without shrinking phaseShieldHp) online & offline while preserving metadata', () => {
    const baseState = createPreparedV12State('DD-05-Base', 'P8');
    grantH04CoreReturnEvidence(baseState);
    const counterState = parseSaveJson(serializeGameStateToJson(baseState), TEST_NOW + 2_000)!;
    assert.equal(
      equipV12ResonanceInscription(counterState, 'slot_combat', 'insc_cmb_ancestor_counter').ok,
      true
    );

    const anc = VOLUME12_MONSTERS['v12_boss_ancestor_01_gaoyang'];
    const nonAnc = VOLUME12_MONSTERS['v12_boss_core_palace_emperor'];

    // Only Ten Ancestors get 0.85 dmgReduction & heal attenuation; phaseShieldHp pool stays 1.0x
    assert.deepEqual(evaluateV12AncestorCounterAttenuation(counterState, anc), {
      shieldMult: 1,
      dmgReductionMult: 0.85,
      healMult: 0.85,
    });
    assert.deepEqual(evaluateV12AncestorCounterAttenuation(counterState, nonAnc), {
      shieldMult: 1,
      dmgReductionMult: 1,
      healMult: 1,
    });

    // Online applyDamageWithPhaseLocks phase transitions (Phase 2 shield & Phase 3 shield + heal + dmgReductionBonus)
    const baseRt = initBossPhaseRuntimeState(anc, {
      v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(baseState, anc),
    });
    const ctrRt = initBossPhaseRuntimeState(anc, {
      v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(counterState, anc),
    });
    const basePhase2 = applyDamageWithPhaseLocks(anc, baseRt, anc.hp, anc.hp * 0.5, {
      v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(baseState, anc),
    });
    const ctrPhase2 = applyDamageWithPhaseLocks(anc, ctrRt, anc.hp, anc.hp * 0.5, {
      v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(counterState, anc),
    });
    assert.equal(basePhase2.enteredPhase?.phaseIndex, 2);
    assert.equal(ctrPhase2.enteredPhase?.phaseIndex, 2);
    assert.equal(ctrRt.shieldHp, Math.round(anc.hp * 0.14));
    assert.equal(baseRt.shieldHp, Math.round(anc.hp * 0.14));

    // Break shield to enter Phase 3 (healRatio=0.06, dmgReductionBonus=0.08, shield=0.16)
    baseRt.invulnerableRemainingSec = 0;
    ctrRt.invulnerableRemainingSec = 0;
    baseRt.shieldHp = 0;
    ctrRt.shieldHp = 0;
    const baseP3 = applyDamageWithPhaseLocks(anc, baseRt, basePhase2.nextMonsterHp, anc.hp * 0.5, {
      v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(baseState, anc),
    });
    const ctrP3 = applyDamageWithPhaseLocks(anc, ctrRt, ctrPhase2.nextMonsterHp, anc.hp * 0.5, {
      v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(counterState, anc),
    });
    // CONTENT-05-IMPL-B: 高阳相 3 冻结阈值同步为 0.36（原旧阶段配置 0.28）；onEnterHealRatio 0.06 不变
    const p3Threshold = Math.max(1, Math.floor(anc.hp * 0.36));
    assert.equal(baseP3.nextMonsterHp, p3Threshold + Math.round(anc.hp * 0.06));
    assert.equal(ctrP3.nextMonsterHp, p3Threshold + Math.round(anc.hp * 0.06 * 0.85));
    assert.equal(ctrRt.shieldHp, Math.round(anc.hp * 0.16));

    // In Phase 3, dmgReductionBonus (0.08) is weakened by 15% (0.08 * 0.85 = 0.068)
    ctrRt.invulnerableRemainingSec = 0;
    baseRt.invulnerableRemainingSec = 0;
    const sampleHit = 1e27;
    const baseHitShield = applyDamageWithPhaseLocks(anc, baseRt, baseP3.nextMonsterHp, sampleHit, {
      v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(baseState, anc),
    });
    const ctrHitShield = applyDamageWithPhaseLocks(anc, ctrRt, ctrP3.nextMonsterHp, sampleHit, {
      v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(counterState, anc),
    });
    assert.equal(baseHitShield.shieldDamageDealt, Math.round(sampleHit * (1 - 0.08)));
    assert.equal(ctrHitShield.shieldDamageDealt, Math.round(sampleHit * (1 - 0.08 * 0.85)));

    // Metadata preserved & offline simulateOfflineMultiPhaseBossEncounter uses same attenuation
    assert.equal(anc.v12BossCategory, 'v12_ancestor');
    assert.equal(anc.phases?.length, 3);
    const derived = computeDerivedStats(counterState);
    // CONTENT-05-IMPL-B: C05 离线周期模拟需当前地图与目标地图一致（跨图守卫），且以满血（与传入 stats.maxHp 一致）开战
    counterState.currentMapId = anc.mapId;
    const simStats = { ...derived, atk: 1e30, maxHp: 1e31, def: 1e29 };
    counterState.currentHp = simStats.maxHp;
    const simRes = simulateOfflineMultiPhaseBossEncounter(
      counterState,
      anc,
      simStats,
      120,
      TEST_NOW + 10_000
    );
    assert.equal(simRes.won, true);
  });

  it('DD-06: insc_cmb_window_anchor amplifies open-window ash damage x1.18 & softens close recoil 8%->6% without altering timers/rules', () => {
    const baseAltar = prepareFullAltarBattleState('DD-06-Base');
    const anchorAltar = prepareFullAltarBattleState('DD-06-Anchor');
    assert.equal(
      equipV12ResonanceInscription(anchorAltar, 'slot_combat', 'insc_cmb_window_anchor').ok,
      true
    );

    assert.equal(triggerAltarFinalBattle(baseAltar, 'sages', TEST_NOW + 4_000).ok, true);
    assert.equal(triggerAltarFinalBattle(anchorAltar, 'sages', TEST_NOW + 4_000).ok, true);
    // Preserves 35s window duration untouched
    assert.equal(baseAltar.volume12!.altarFinalBattle.sourceBreakWindowSec, V12_ALTAR_SAGES_WINDOW_SEC);
    assert.equal(anchorAltar.volume12!.altarFinalBattle.sourceBreakWindowSec, V12_ALTAR_SAGES_WINDOW_SEC);

    // Open window: ash damage x1.18
    const rawDmg = 1e27;
    const baseHit = attackAltarSourceNode(baseAltar, 0, rawDmg, TEST_NOW + 5_000);
    const anchorHit = attackAltarSourceNode(anchorAltar, 0, rawDmg, TEST_NOW + 5_000);
    assert.equal(baseHit.ok, true);
    assert.equal(anchorHit.ok, true);
    assert.equal(baseHit.effectiveDamage, rawDmg);
    assert.equal(anchorHit.effectiveDamage, Math.round(rawDmg * 1.18));

    // Close window recoil: 8% -> 6% online ONLY
    const baseHpBefore = baseAltar.currentHp;
    const anchorHpBefore = anchorAltar.currentHp;
    const baseMaxHp = computeDerivedStats(baseAltar).maxHp;
    const anchorMaxHp = computeDerivedStats(anchorAltar).maxHp;
    const baseClose = advanceAltarBreakWindow(baseAltar, V12_ALTAR_SAGES_WINDOW_SEC + 1, {
      isOffline: false,
      now: TEST_NOW + 45_000,
    });
    const anchorClose = advanceAltarBreakWindow(anchorAltar, V12_ALTAR_SAGES_WINDOW_SEC + 1, {
      isOffline: false,
      now: TEST_NOW + 45_000,
    });
    assert.equal(baseClose.windowClosedThisTick, true);
    assert.equal(anchorClose.windowClosedThisTick, true);
    assert.equal(baseClose.counterDamage, Math.round(baseMaxHp * 0.08));
    assert.equal(anchorClose.counterDamage, Math.round(anchorMaxHp * 0.06));
    assert.equal(baseAltar.currentHp, baseHpBefore - baseClose.counterDamage);
    assert.equal(anchorAltar.currentHp, anchorHpBefore - anchorClose.counterDamage);

    // Closed window: NO 1.18x multiplier (remains 0.001x)
    const closedBaseHit = attackAltarSourceNode(baseAltar, 1, rawDmg, TEST_NOW + 46_000);
    const closedAnchorHit = attackAltarSourceNode(anchorAltar, 1, rawDmg, TEST_NOW + 46_000);
    assert.equal(closedAnchorHit.effectiveDamage, closedBaseHit.effectiveDamage);
    assert.equal(closedAnchorHit.effectiveDamage, Math.round(rawDmg * 0.001));
    assert.ok(V12_ALTAR_NODE_MAX_HP > 0 && V12_ALTAR_FORCE_WINDOW_SEC === 20);

    // Reopen rules/limits untouched
    advanceAltarBreakWindow(anchorAltar, 20, { isOffline: false, now: TEST_NOW + 70_000 });
    const reopenRes = reopenAltarBreakWindowWithSageResonance(anchorAltar, TEST_NOW + 71_000);
    assert.equal(reopenRes.ok, true);
    assert.equal(reopenRes.remainingUses, 1);

    // Offline window close does NOT apply online-only anchor recoil reduction
    const offCloseAltar = prepareFullAltarBattleState('DD-06-OffClose');
    equipV12ResonanceInscription(offCloseAltar, 'slot_combat', 'insc_cmb_window_anchor');
    triggerAltarFinalBattle(offCloseAltar, 'force', TEST_NOW + 4_000);
    const offMaxHp = computeDerivedStats(offCloseAltar).maxHp;
    const offClose = advanceAltarBreakWindow(offCloseAltar, V12_ALTAR_FORCE_WINDOW_SEC + 1, {
      isOffline: true,
      now: TEST_NOW + 30_000,
    });
    assert.equal(offClose.counterDamage, Math.round(offMaxHp * 0.08));
  });

  it('DD-07: insc_exp_abyss_miner persistent 0..4 gather counter, online/short-offline/long-offline parity, save/clone/mod safety', () => {
    installMockLocalStorage();
    const state = createPreparedV12State('DD-07', 'P5');
    if (!state.exploration!.completedNodes.includes('node_v12_m14_isolation_sampling')) {
      state.exploration!.completedNodes.push('node_v12_m14_isolation_sampling');
    }
    syncVolume12Progress(state, TEST_NOW + 2_500);
    assert.equal(equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_abyss_miner').ok, true);

    const action = VOLUME12_GATHERING_ACTIONS[6]; // gather_v12_core_black_gold -> mat_v12_core_black_gold, 7.5s
    state.skills[action.skillId].level = Math.max(state.skills[action.skillId].level, action.reqLevel);
    if (!state.unlockedMaps.includes(action.reqMapId!)) state.unlockedMaps.push(action.reqMapId!);
    state.currentMapId = action.reqMapId!;
    const startRes = startGatheringActivity(state, action.id);
    assert.equal(startRes.ok, true, startRes.reason);

    // Online: run 3 completions using 0.5s advanceGame ticks
    const beforeBonusTest = getItemCount(state, action.outputItemId);
    state.mastery[action.id] = { xp: 0, level: 1 };
    state.skills[action.skillId] = { xp: 0, level: action.reqLevel };
    let onlineCompletions = 0;
    let tickTs = TEST_NOW + 5_000;
    activeTestWallClock = installTestWallClock(tickTs);
    while (onlineCompletions < 3) {
      activeTestWallClock.setNow(tickTs);
      const ev = advanceGame(state, 0.5, { now: tickTs, rng: () => 0.99 });
      tickTs += 500;
      if (ev.gathered) onlineCompletions += 1;
    }
    assert.equal(state.volume12!.v12GatherResonanceProgress, 3);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l2_sample'), 0);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);

    // Now execute 2 completions via REAL calculateAndApplyOfflineProgress -> 3 + 2 = 5 -> +1 bonus & progress resets to 0
    const beforeOfflineQty = getItemCount(state, action.outputItemId);
    const mBonusNow = getMasteryBonuses(state.mastery[action.id]?.level ?? 1);
    const gBonusNow = getGatheringSkillBonuses(state.skills[action.skillId]?.level ?? 1);
    const effDur2 = Math.max(0.6, action.durationSec / (mBonusNow.speedMult * (1 + gBonusNow.speedBonusPct)));
    const secFor2 = Math.max(10, Math.floor(effDur2 * 2) + 1);
    assert.equal(Math.floor(secFor2 / effDur2), 2);
    state.lastSavedAt = tickTs;
    const off2 = calculateAndApplyOfflineProgress(state, secFor2, { now: tickTs + secFor2 * 1000 });
    assert.ok(off2 !== null);
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);
    assert.ok(off2.itemsGained.some((x) => x.itemId === action.outputItemId));
    assert.ok(getItemCount(state, action.outputItemId) > beforeOfflineQty + 2);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l2_sample'), 0);
    assert.ok(beforeBonusTest >= 0);

    // 5 separate short offline windows (10s = 1 completion each) vs 1 long offline window (5 completions) === exact same bonus (+1)
    const shortOff = createPreparedV12State('DD-07-ShortOff', 'P5');
    shortOff.exploration!.completedNodes.push('node_v12_m14_isolation_sampling');
    syncVolume12Progress(shortOff, TEST_NOW + 2_500);
    equipV12ResonanceInscription(shortOff, 'slot_explore', 'insc_exp_abyss_miner');
    shortOff.skills[action.skillId].level = action.reqLevel;
    shortOff.unlockedMaps.push(action.reqMapId!);
    shortOff.currentMapId = action.reqMapId!;
    startGatheringActivity(shortOff, action.id);
    const longOff = parseSaveJson(serializeGameStateToJson(shortOff), TEST_NOW + 3_000)!;

    const shortEffDur = Math.max(
      0.6,
      action.durationSec /
        (getMasteryBonuses(1).speedMult * (1 + getGatheringSkillBonuses(action.reqLevel).speedBonusPct))
    );
    const secFor5 = Math.max(10, Math.floor(shortEffDur * 5) + 1);
    assert.equal(Math.floor(10 / shortEffDur), 1);
    assert.equal(Math.floor(secFor5 / shortEffDur), 5);
    let t = TEST_NOW + 10_000;
    for (let i = 0; i < 5; i += 1) {
      shortOff.lastSavedAt = t;
      calculateAndApplyOfflineProgress(shortOff, 10, { now: t + 10_000 });
      t += 11_000;
    }
    longOff.lastSavedAt = TEST_NOW + 10_000;
    calculateAndApplyOfflineProgress(longOff, secFor5, { now: TEST_NOW + 10_000 + secFor5 * 1000 });
    assert.equal(shortOff.volume12!.v12GatherResonanceProgress, 0);
    assert.equal(longOff.volume12!.v12GatherResonanceProgress, 0);

    // Genuine incremental online counter check (0->1->2->3->4->0 +1 bonus) & non-V12 offline gather isolation
    const ctrState = parseSaveJson(serializeGameStateToJson(shortOff), TEST_NOW + 50_000)!;
    ctrState.volume12!.v12GatherResonanceProgress = 0;
    const itemBefore = getItemCount(ctrState, action.outputItemId);
    assert.equal(startGatheringActivity(ctrState, action.id).ok, true);
    let stepTs = TEST_NOW + 51_000;
    let cyc = 0;
    while (cyc < 4) {
      activeTestWallClock.setNow(stepTs);
      const ev = advanceGame(ctrState, 0.5, { now: stepTs, rng: () => 0.99 });
      stepTs += 500;
      if (ev.gathered) {
        cyc += 1;
        assert.equal(ctrState.volume12!.v12GatherResonanceProgress, cyc);
      }
    }
    const expectedSingleOut = Math.floor(
      action.outputQty[0] + 0.99 * (action.outputQty[1] - action.outputQty[0] + 1)
    );
    assert.equal(getItemCount(ctrState, action.outputItemId), itemBefore + 4 * expectedSingleOut);
    while (cyc < 5) {
      activeTestWallClock.setNow(stepTs);
      const ev = advanceGame(ctrState, 0.5, { now: stepTs, rng: () => 0.99 });
      stepTs += 500;
      if (ev.gathered) cyc += 1;
    }
    assert.equal(ctrState.volume12!.v12GatherResonanceProgress, 0);
    assert.equal(getItemCount(ctrState, action.outputItemId), itemBefore + 5 * expectedSingleOut + 1);

    // Non-V12 gather must NOT advance counter via offline or online settlement
    const nonV12Gather = GATHERING_ACTIONS.find((a) => !a.modId && a.id !== action.id)!;
    assert.ok(nonV12Gather);
    ctrState.volume12!.v12GatherResonanceProgress = 3;
    if (nonV12Gather.reqMapId && !ctrState.unlockedMaps.includes(nonV12Gather.reqMapId)) {
      ctrState.unlockedMaps.push(nonV12Gather.reqMapId);
    }
    ctrState.currentMapId = nonV12Gather.reqMapId ?? ctrState.currentMapId;
    ctrState.skills[nonV12Gather.skillId] = { xp: 0, level: Math.max(100, nonV12Gather.reqLevel) };
    assert.equal(startGatheringActivity(ctrState, nonV12Gather.id).ok, true);
    calculateAndApplyOfflineProgress(ctrState, 60, { now: TEST_NOW + 120_000 });
    assert.equal(ctrState.volume12!.v12GatherResonanceProgress, 3);

    // Sanitizer / clone / reconcile / 6-slot save / WDCS1 / Mod OFF-ON preserve progress safely 0..4 with zero side-effect items
    assert.equal(sanitizeV12GatherResonanceProgress(999), 4);
    assert.equal(sanitizeV12GatherResonanceProgress(-5), 0);
    assert.equal(sanitizeV12GatherResonanceProgress(NaN), 0);
    ctrState.volume12!.v12GatherResonanceProgress = 99 as any;
    const clonedV12 = cloneVolume12State(ctrState.volume12, {
      completedNodes: ctrState.exploration?.completedNodes,
      plotFlags: ctrState.lore?.plotFlags,
      defeatedBosses: ctrState.defeatedBosses,
    });
    assert.equal(clonedV12?.v12GatherResonanceProgress, 4);
    reconcileV12AuthorityProgress(ctrState, TEST_NOW + 54_000);
    assert.equal(ctrState.volume12!.v12GatherResonanceProgress, 4);

    assert.equal(trySaveGameToSlot('slot_1', ctrState, { now: TEST_NOW + 55_000 }).ok, true);
    const loaded = loadSaveSlot('slot_1', TEST_NOW + 55_500);
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      assert.equal(loaded.state.volume12?.v12GatherResonanceProgress, 4);
    }
    const token = exportEncryptedSave(ctrState, TEST_NOW + 56_000);
    const imported = importEncryptedSave(token, TEST_NOW + 57_000);
    assert.equal(imported.ok, true);
    if (imported.ok) {
      assert.equal(imported.state.volume12?.v12GatherResonanceProgress, 4);
    }

    assert.equal(toggleModPack(ctrState, 'perfect_zhetian', false, { bypassRealmLock: true, now: TEST_NOW + 58_000 }).ok, true);
    assert.equal(toggleModPack(ctrState, 'perfect_zhetian', true, { bypassRealmLock: true, now: TEST_NOW + 59_000 }).ok, true);
    assert.equal(ctrState.volume12?.v12GatherResonanceProgress, 4);

    // Invariant check on D-A 72 sources & M_panel ceilings
    assert.equal(VOLUME12_DAO_TRACE_REWARD_SOURCES.length, 72);
    assert.equal(
      VOLUME12_DAO_TRACE_REWARD_SOURCES.reduce((acc, x) => acc + x.amount, 0),
      150
    );
    assert.ok(
      evaluateV12PanelMultipliers(ctrState).mPanel <= VOLUME12_R29_MULTIPLIER_CEILINGS.M_PANEL_MAX
    );
    assert.ok(ITEMS[VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID] && MONSTERS !== undefined);
  });
});
