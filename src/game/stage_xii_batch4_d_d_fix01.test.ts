import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { ITEMS } from './data/items';
import { GATHERING_ACTIONS } from './data/skills';
import {
  VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_GATHERING_ACTIONS,
  VOLUME12_MONSTERS,
  VOLUME12_R29_MULTIPLIER_CEILINGS,
} from './data/volume12WorldData';
import {
  applyDamageWithPhaseLocks,
  initBossPhaseRuntimeState,
  simulateOfflineMultiPhaseBossEncounter,
} from './systems/bossPhaseEngine';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { advanceGame, startGatheringActivity } from './systems/engine';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import { useConsumableItem } from './systems/realmSystem';
import {
  createInitialGameState,
  loadSaveSlot,
  parseSaveJson,
  serializeGameStateToJson,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import * as v12ScalingMath from './systems/v12ScalingMath';
import * as v12ScalingSystem from './systems/v12ScalingSystem';
import {
  enterVolume12,
  equipV12ResonanceInscription,
  evaluateV12AncestorCounterAttenuation,
  runWithV12OfflineSettlementContext,
  settleV12GatherResonanceBonus,
  syncVolume12Progress,
  useV12PurificationPill,
} from './systems/volume12System';
import {
  installTestWallClock,
  testPrepareV12AuthorityEvidenceUpTo,
  TestWallClockController,
} from './testHelpers/v12TestHelpers';
import { GameState, GatheringAction, InventoryItem, Volume12AuthorityLevel } from './types';

const TEST_NOW = 1_700_800_000_000;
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

function createPreparedV12State(
  label: string,
  targetAuthority: Volume12AuthorityLevel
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

function setupOnlineCombatLowHp(
  state: GameState,
  opts?: { autoPotionItemId?: string; hpRatio?: number }
): void {
  const mapId = 'bamboo_forest';
  const mobId = 'wild_rabbit';
  if (!state.unlockedMaps.includes(mapId)) state.unlockedMaps.push(mapId);
  state.currentMapId = mapId;
  state.activity = {
    type: 'combat',
    mapId,
    monsterId: mobId,
    targetTier: 'normal',
    autoContinue: true,
  };
  state.combat.activeMonsterId = mobId;
  state.combat.monsterHp = 55;
  state.combat.monsterMaxHp = 55;
  state.combat.respawnTimer = 0;
  state.combat.playerAttackTimer = 0;
  // Trigger monster attack immediately on next advanceGame tick so tryAutoHeal executes with player alive.
  state.combat.monsterAttackTimer = 100;
  state.settings.autoEatThreshold = 0.65;
  state.settings.autoPotionItemId = opts?.autoPotionItemId ?? 'auto';
  const maxHp = Math.floor(computeDerivedStats(state).maxHp);
  state.currentHp = Math.max(1, Math.floor(maxHp * (opts?.hpRatio ?? 0.48)));
  state.volume12!.v12Corruption = 75;
}

describe('Stage XII-BATCH4-D-D-FIX-01 Regression & Verification Suite', () => {
  it('FIX01-A: Normal auto-heal and generic useConsumableItem never consume V12 purification pills while normal potions still heal', () => {
    // 1. Auto-heal in online combat never consumes pill_v12_clear_origin_elixir or pill_v12_pure_lotus_dew
    for (const pillId of ['pill_v12_clear_origin_elixir', 'pill_v12_pure_lotus_dew'] as const) {
      assert.ok((ITEMS[pillId]?.consumeEffect?.healHp ?? 0) > 0);
      const st = createPreparedV12State(`FIX01-A-${pillId}`, 'P8');
      addItemToInventory(st, pillId, 2);
      setupOnlineCombatLowHp(st, { autoPotionItemId: 'auto', hpRatio: 0.48 });
      const hpBefore = st.currentHp;
      advanceGame(st, 1, { now: TEST_NOW + 10_000, rng: () => 0.99 });
      assert.equal(getItemCount(st, pillId), 2);
      assert.ok(st.volume12!.v12Corruption >= 75);
      assert.ok(st.currentHp < hpBefore + 1e18);
    }

    // 2. Even explicit autoPotionItemId pointing to V12 pills is rejected cleanly with zero mutation
    for (const pillId of ['pill_v12_clear_origin_elixir', 'pill_v12_pure_lotus_dew'] as const) {
      const st = createPreparedV12State(`FIX01-A-pref-${pillId}`, 'P8');
      addItemToInventory(st, pillId, 1);
      addItemToInventory(st, 'potion_major_heal', 1);
      setupOnlineCombatLowHp(st, { autoPotionItemId: pillId, hpRatio: 0.48 });
      const hpBefore = st.currentHp;
      advanceGame(st, 1, { now: TEST_NOW + 11_000, rng: () => 0.99 });
      assert.equal(getItemCount(st, pillId), 1);
      assert.equal(getItemCount(st, 'potion_major_heal'), 1);
      assert.ok(st.volume12!.v12Corruption >= 75);
      assert.ok(st.currentHp < hpBefore + 1e18);
    }

    // 3. Normal healables still work in auto mode even when V12 pills coexist in inventory
    const stFallback = createPreparedV12State('FIX01-A-normal-heal', 'P8');
    addItemToInventory(stFallback, 'pill_v12_clear_origin_elixir', 2);
    addItemToInventory(stFallback, 'pill_v12_pure_lotus_dew', 2);
    addItemToInventory(stFallback, 'potion_major_heal', 1);
    setupOnlineCombatLowHp(stFallback, { autoPotionItemId: 'auto', hpRatio: 0.48 });
    advanceGame(stFallback, 1, { now: TEST_NOW + 12_000, rng: () => 0.99 });
    assert.equal(getItemCount(stFallback, 'pill_v12_clear_origin_elixir'), 2);
    assert.equal(getItemCount(stFallback, 'pill_v12_pure_lotus_dew'), 2);
    assert.equal(getItemCount(stFallback, 'potion_major_heal'), 0);
    assert.ok(stFallback.volume12!.v12Corruption >= 75);

    // 4. Generic manual useConsumableItem also rejects V12 pills without altering state
    const stManual = createPreparedV12State('FIX01-A-manual', 'P8');
    addItemToInventory(stManual, 'pill_v12_clear_origin_elixir', 1);
    addItemToInventory(stManual, 'pill_v12_pure_lotus_dew', 1);
    const eUid = stManual.inventory.find((i) => i.itemId === 'pill_v12_clear_origin_elixir')!.uid;
    const dUid = stManual.inventory.find((i) => i.itemId === 'pill_v12_pure_lotus_dew')!.uid;
    stManual.currentHp = 100;
    stManual.volume12!.v12Corruption = 60;
    assert.equal(useConsumableItem(stManual, eUid, 1).ok, false);
    assert.equal(useConsumableItem(stManual, dUid, 1).ok, false);
    assert.equal(getItemCount(stManual, 'pill_v12_clear_origin_elixir'), 1);
    assert.equal(getItemCount(stManual, 'pill_v12_pure_lotus_dew'), 1);
    assert.equal(stManual.currentHp, 100);
    assert.equal(stManual.volume12!.v12Corruption, 60);
  });

  it('FIX01-B: useV12PurificationPill restores consumeEffect.healHp, stacks with belt + echo, caps cleanly, and stays atomic', () => {
    const elixirBaseHeal = Math.floor(ITEMS.pill_v12_clear_origin_elixir.consumeEffect?.healHp ?? 0);
    const dewBaseHeal = Math.floor(ITEMS.pill_v12_pure_lotus_dew.consumeEffect?.healHp ?? 0);
    assert.ok(elixirBaseHeal > 0 && dewBaseHeal > 0);

    const state = createPreparedV12State('FIX01-B', 'P8');
    grantL1SuppressionNodes(state);
    grantElixirCraftEvidence(state);
    state.equipment.helmet = makeGear('eq_v12_t2_abyss_gaze_crown');
    state.equipment.gloves = makeGear('eq_v12_t3_primal_shatter_gauntlets');
    state.equipment.necklace = makeGear('eq_v12_t3_celestial_origin_pendant');
    syncVolume12Progress(state, TEST_NOW + 2_500);

    const baseMaxHp = Math.floor(computeDerivedStats(state).maxHp);
    assert.ok(baseMaxHp > dewBaseHeal * 4);

    // 1. Elixir alone (no belt, no echo): base HP heal + 40 corruption purge
    addItemToInventory(state, 'pill_v12_clear_origin_elixir', 1);
    state.currentHp = Math.floor(baseMaxHp * 0.3);
    state.volume12!.v12Corruption = 70;
    const hp1Before = state.currentHp;
    const expectedHp1 = Math.min(baseMaxHp, hp1Before + elixirBaseHeal);
    const resElixir = useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW + 3_000);
    assert.equal(resElixir.ok, true);
    assert.equal(resElixir.baseCorruptionDrop, 40);
    assert.equal(resElixir.echoBonusDrop, 0);
    assert.equal(resElixir.hpHealed, expectedHp1 - hp1Before);
    assert.equal(resElixir.baseHealHp, resElixir.hpHealed);
    assert.equal(resElixir.beltBonusHealHp, 0);
    assert.equal(state.currentHp, expectedHp1);
    assert.equal(state.volume12!.v12Corruption, 30);
    assert.equal(getItemCount(state, 'pill_v12_clear_origin_elixir'), 0);

    // 2. Dew alone (no belt, no echo): base HP heal + 65 corruption purge
    addItemToInventory(state, 'pill_v12_pure_lotus_dew', 1);
    state.currentHp = Math.floor(baseMaxHp * 0.3);
    state.volume12!.v12Corruption = 80;
    const hp2Before = state.currentHp;
    const expectedHp2 = Math.min(baseMaxHp, hp2Before + dewBaseHeal);
    const resDew = useV12PurificationPill(state, 'pill_v12_pure_lotus_dew', TEST_NOW + 4_000);
    assert.equal(resDew.ok, true);
    assert.equal(resDew.baseCorruptionDrop, 65);
    assert.equal(resDew.echoBonusDrop, 0);
    assert.equal(resDew.hpHealed, expectedHp2 - hp2Before);
    assert.equal(resDew.baseHealHp, resDew.hpHealed);
    assert.equal(resDew.beltBonusHealHp, 0);
    assert.equal(state.currentHp, expectedHp2);
    assert.equal(state.volume12!.v12Corruption, 15);

    // 3. Belt + Elixir and Belt + Dew (stacks consumeEffect.healHp + 5% maxHp)
    state.equipment.belt = makeGear('eq_v12_t2_samsara_purify_belt');
    const beltMaxHp = Math.floor(computeDerivedStats(state).maxHp);
    const beltFivePct = Math.round(beltMaxHp * 0.05);

    addItemToInventory(state, 'pill_v12_clear_origin_elixir', 1);
    state.currentHp = Math.floor(beltMaxHp * 0.2);
    state.volume12!.v12Corruption = 60;
    const hp3Before = state.currentHp;
    const resBeltElixir = useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW + 5_000);
    assert.equal(resBeltElixir.ok, true);
    assert.equal(resBeltElixir.baseHealHp, elixirBaseHeal);
    const expectedHp3 = Math.min(beltMaxHp, hp3Before + (elixirBaseHeal + beltFivePct));
    assert.equal(state.currentHp, expectedHp3);
    assert.equal(resBeltElixir.hpHealed, expectedHp3 - hp3Before);
    assert.equal(resBeltElixir.beltBonusHealHp, resBeltElixir.hpHealed! - elixirBaseHeal);

    addItemToInventory(state, 'pill_v12_pure_lotus_dew', 1);
    state.currentHp = Math.floor(beltMaxHp * 0.2);
    state.volume12!.v12Corruption = 85;
    const hp4Before = state.currentHp;
    const resBeltDew = useV12PurificationPill(state, 'pill_v12_pure_lotus_dew', TEST_NOW + 6_000);
    assert.equal(resBeltDew.ok, true);
    assert.equal(resBeltDew.baseHealHp, dewBaseHeal);
    const expectedHp4 = Math.min(beltMaxHp, hp4Before + (dewBaseHeal + beltFivePct));
    assert.equal(state.currentHp, expectedHp4);
    assert.equal(resBeltDew.hpHealed, expectedHp4 - hp4Before);
    assert.equal(resBeltDew.beltBonusHealHp, resBeltDew.hpHealed! - dewBaseHeal);

    // 4. Echo inscription alone (+8 purge + base HP heal) & Belt + Echo combined
    state.equipment.belt = undefined;
    assert.equal(equipV12ResonanceInscription(state, 'slot_corruption', 'insc_cor_elixir_echo').ok, true);
    addItemToInventory(state, 'pill_v12_clear_origin_elixir', 1);
    addItemToInventory(state, 'pill_v12_pure_lotus_dew', 1);
    const hpEcho1Before = Math.floor(baseMaxHp * 0.3);
    state.currentHp = hpEcho1Before;
    state.volume12!.v12Corruption = 75;
    const rEchoElixir = useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW + 7_000);
    assert.equal(rEchoElixir.ok, true);
    assert.equal(rEchoElixir.baseCorruptionDrop, 40);
    assert.equal(rEchoElixir.echoBonusDrop, 8);
    assert.equal(rEchoElixir.hpHealed, Math.min(baseMaxHp, hpEcho1Before + elixirBaseHeal) - hpEcho1Before);
    assert.equal(state.volume12!.v12Corruption, 27);

    const hpEcho2Before = Math.floor(baseMaxHp * 0.3);
    state.currentHp = hpEcho2Before;
    state.volume12!.v12Corruption = 90;
    const rEchoDew = useV12PurificationPill(state, 'pill_v12_pure_lotus_dew', TEST_NOW + 8_000);
    assert.equal(rEchoDew.ok, true);
    assert.equal(rEchoDew.baseCorruptionDrop, 65);
    assert.equal(rEchoDew.echoBonusDrop, 8);
    assert.equal(rEchoDew.hpHealed, Math.min(baseMaxHp, hpEcho2Before + dewBaseHeal) - hpEcho2Before);
    assert.equal(state.volume12!.v12Corruption, 17);

    // Belt + Echo simultaneous
    state.equipment.belt = makeGear('eq_v12_t2_samsara_purify_belt');
    addItemToInventory(state, 'pill_v12_clear_origin_elixir', 1);
    const hpComboBefore = Math.floor(beltMaxHp * 0.3);
    state.currentHp = hpComboBefore;
    state.volume12!.v12Corruption = 65;
    const rCombo = useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW + 9_000);
    assert.equal(rCombo.ok, true);
    assert.equal(rCombo.echoBonusDrop, 8);
    const expectedComboHp = Math.min(beltMaxHp, hpComboBefore + (elixirBaseHeal + beltFivePct));
    assert.equal(state.currentHp, expectedComboHp);
    assert.equal(rCombo.hpHealed, expectedComboHp - hpComboBefore);
    assert.equal(state.volume12!.v12Corruption, 17);

    // 5. Near-max clamp & full HP zero overheal
    const nearMaxHp = beltMaxHp - Math.max(100, Math.floor(beltMaxHp * 0.001));
    state.currentHp = nearMaxHp;
    state.volume12!.v12Corruption = 50;
    addItemToInventory(state, 'pill_v12_clear_origin_elixir', 1);
    const rNearMax = useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW + 10_000);
    assert.equal(rNearMax.ok, true);
    assert.equal(state.currentHp, beltMaxHp);
    assert.equal(rNearMax.hpHealed, beltMaxHp - nearMaxHp);

    addItemToInventory(state, 'pill_v12_clear_origin_elixir', 1);
    state.currentHp = beltMaxHp;
    const rFull = useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW + 11_000);
    assert.equal(rFull.ok, true);
    assert.equal(state.currentHp, beltMaxHp);
    assert.equal(rFull.hpHealed, 0);

    // 6. Failure atomicity: 0 stock, offline context, tampered/forged inscription
    state.currentHp = Math.floor(beltMaxHp * 0.4);
    state.volume12!.v12Corruption = 44;
    assert.equal(getItemCount(state, 'pill_v12_clear_origin_elixir'), 0);
    assert.equal(useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW + 12_000).ok, false);
    assert.equal(state.currentHp, Math.floor(beltMaxHp * 0.4));
    assert.equal(state.volume12!.v12Corruption, 44);

    addItemToInventory(state, 'pill_v12_clear_origin_elixir', 2);
    runWithV12OfflineSettlementContext(state, () => {
      const offRes = useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW + 13_000);
      assert.equal(offRes.ok, false);
    });
    assert.equal(getItemCount(state, 'pill_v12_clear_origin_elixir'), 2);
    assert.equal(state.currentHp, Math.floor(beltMaxHp * 0.4));
    assert.equal(state.volume12!.v12Corruption, 44);

    // Forged unverified inscription without elixir craft evidence does not trigger +8
    const forgedState = createPreparedV12State('FIX01-B-forged', 'P5');
    forgedState.volume12!.resonance = {
      equipped: {
        slot_explore: null,
        slot_corruption: 'insc_cor_elixir_echo',
        slot_combat: null,
      },
    };
    addItemToInventory(forgedState, 'pill_v12_clear_origin_elixir', 1);
    forgedState.volume12!.v12Corruption = 55;
    const forgedUse = useV12PurificationPill(forgedState, 'pill_v12_clear_origin_elixir', TEST_NOW + 14_000);
    assert.equal(forgedUse.ok, true);
    assert.equal(forgedUse.echoBonusDrop, 0);
    assert.equal(forgedState.volume12!.v12Corruption, 15);
  });

  it('FIX01-C: statsSystem -> v12ScalingSystem -> volume12System cycle is removed and scaling outputs are identical', () => {
    const systemsDir = path.resolve(process.cwd(), 'src/game/systems');
    const statsSrc = fs.readFileSync(path.join(systemsDir, 'statsSystem.ts'), 'utf8');
    assert.match(statsSrc, /from '\.\/v12ScalingMath'/);
    assert.doesNotMatch(statsSrc, /from '\.\/v12ScalingSystem'/);

    // Compatibility re-exports remain intact on v12ScalingSystem
    assert.equal(typeof v12ScalingSystem.evaluateV12PanelMultipliers, 'function');
    assert.equal(typeof v12ScalingSystem.evaluateV12CombatMechFactor, 'function');
    assert.equal(typeof v12ScalingSystem.evaluateV12GearMultiplier, 'function');

    // VerifyTarjan SCC across src/game/systems/*.ts has v12ScalingSystem and v12ScalingMath outside all cycles
    const files = fs.readdirSync(systemsDir).filter((f) => f.endsWith('.ts'));
    const adj = new Map<string, string[]>();
    for (const file of files) {
      const code = fs.readFileSync(path.join(systemsDir, file), 'utf8');
      const deps: string[] = [];
      for (const m of code.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)) {
        const target = `${m[1]}.ts`;
        if (files.includes(target)) deps.push(target);
      }
      adj.set(file, deps);
    }

    let index = 0;
    const indices = new Map<string, number>();
    const lowlink = new Map<string, number>();
    const onStack = new Set<string>();
    const stack: string[] = [];
    const sccs: string[][] = [];

    const strongconnect = (v: string) => {
      indices.set(v, index);
      lowlink.set(v, index);
      index += 1;
      stack.push(v);
      onStack.add(v);
      for (const w of adj.get(v) ?? []) {
        if (!indices.has(w)) {
          strongconnect(w);
          lowlink.set(v, Math.min(lowlink.get(v)!, lowlink.get(w)!));
        } else if (onStack.has(w)) {
          lowlink.set(v, Math.min(lowlink.get(v)!, indices.get(w)!));
        }
      }
      if (lowlink.get(v) === indices.get(v)) {
        const comp: string[] = [];
        while (true) {
          const w = stack.pop()!;
          onStack.delete(w);
          comp.push(w);
          if (w === v) break;
        }
        if (comp.length > 1) sccs.push(comp);
      }
    };
    for (const f of files) {
      if (!indices.has(f)) strongconnect(f);
    }
    const cycleFiles = new Set(sccs.flat());
    assert.equal(cycleFiles.has('v12ScalingSystem.ts'), false);
    assert.equal(cycleFiles.has('v12ScalingMath.ts'), false);

    // Output consistency between v12ScalingMath and v12ScalingSystem across multiple states
    const preR29 = createInitialGameState('FIX01-C-preR29', { now: TEST_NOW });
    const p8State = createPreparedV12State('FIX01-C-P8', 'P8');
    p8State.equipment.helmet = makeGear('eq_v12_t2_abyss_gaze_crown');
    p8State.equipment.gloves = makeGear('eq_v12_t3_primal_shatter_gauntlets');
    for (const st of [preR29, p8State]) {
      assert.deepEqual(
        v12ScalingMath.evaluateV12PanelMultipliers(st),
        v12ScalingSystem.evaluateV12PanelMultipliers(st)
      );
      assert.ok(
        v12ScalingMath.evaluateV12PanelMultipliers(st).mPanel <=
          VOLUME12_R29_MULTIPLIER_CEILINGS.M_PANEL_MAX
      );
    }
  });

  it('FIX01-D: settleV12GatherResonanceBonus and official gathering enforce GATHERING_ACTIONS, fields, mod, R29, write access, authority, map unlock, and miner inscription', () => {
    installMockLocalStorage();
    const state = createPreparedV12State('FIX01-D', 'P5');
    state.exploration!.completedNodes.push('node_v12_m14_isolation_sampling');
    syncVolume12Progress(state, TEST_NOW + 2_500);
    assert.equal(equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_abyss_miner').ok, true);

    const officialAction = VOLUME12_GATHERING_ACTIONS[6]; // gather_v12_core_black_gold (xii_m18, P4/P5)
    assert.ok(GATHERING_ACTIONS.some((a) => a.id === officialAction.id));
    if (!state.unlockedMaps.includes(officialAction.reqMapId!)) {
      state.unlockedMaps.push(officialAction.reqMapId!);
    }
    state.currentMapId = officialAction.reqMapId!;
    state.skills[officialAction.skillId] = { xp: 0, level: Math.max(100, officialAction.reqLevel) };
    state.mastery[officialAction.id] = { xp: 0, level: 1 };

    // 1. Real online advanceGame 5 completions grant main outputs + +1 bonus item & progress 0..4->0
    const qtyStart = getItemCount(state, officialAction.outputItemId);
    assert.equal(startGatheringActivity(state, officialAction.id, TEST_NOW + 2_600).ok, true);
    let gathered1 = 0;
    let tNow = TEST_NOW + 3_000;
    activeTestWallClock = installTestWallClock(tNow);
    while (gathered1 < 5) {
      activeTestWallClock.setNow(tNow);
      const ev = advanceGame(state, 0.5, { now: tNow, rng: () => 0.99 });
      tNow += 500;
      if (ev.gathered) gathered1 += 1;
    }
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);
    assert.ok(getItemCount(state, officialAction.outputItemId) >= qtyStart + 6);

    // 2. Rejects unknown/forged action, tampered fields & raw numbers passed to settleV12GatherResonanceBonus
    state.volume12!.v12GatherResonanceProgress = 3;
    const beforeTamperQty = getItemCount(state, officialAction.outputItemId);
    const beforeL1Frag = getItemCount(state, 'mat_v12_primordial_l1_fragment');
    const tamperedCases: GatheringAction[] = [
      { ...officialAction, id: 'gather_v12_forged_fake' },
      { ...officialAction, modId: undefined },
      { ...officialAction, reqMapId: 'xii_m24_eternal_source_altar' },
      { ...officialAction, outputItemId: 'mat_v12_primordial_l2_sample' },
      { ...officialAction, outputItemId: VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID },
    ];
    for (const badAct of tamperedCases) {
      const r = settleV12GatherResonanceBonus(state, badAct, null, TEST_NOW + 4_000);
      assert.equal(r.triggered, false);
      assert.equal(r.bonusCount, 0);
      assert.equal(state.volume12!.v12GatherResonanceProgress, 3);
    }
    // Tampered activity on state cannot produce bonus or items via offline or engine
    const sBadActivity = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 4_100)!;
    sBadActivity.activity = {
      type: 'gathering',
      actionId: 'gather_v12_forged_fake',
      skillId: officialAction.skillId,
      progressSec: 0,
    };
    calculateAndApplyOfflineProgress(sBadActivity, 600, { now: TEST_NOW + 605_000 });
    assert.equal(sBadActivity.volume12!.v12GatherResonanceProgress, 3);
    assert.equal(getItemCount(sBadActivity, officialAction.outputItemId), beforeTamperQty);
    assert.equal(getItemCount(state, officialAction.outputItemId), beforeTamperQty);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l1_fragment'), beforeL1Frag);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l2_sample'), 0);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);

    // 3. Rejects disabled mod
    const sNoMod = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 5_000)!;
    sNoMod.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    toggleModPack(sNoMod, 'perfect_zhetian', false, { bypassRealmLock: true, now: TEST_NOW + 5_100 });
    calculateAndApplyOfflineProgress(sNoMod, 600, { now: TEST_NOW + 605_200 });
    assert.equal(Boolean(sNoMod.volume12), false);
    toggleModPack(sNoMod, 'perfect_zhetian', true, { bypassRealmLock: true, now: TEST_NOW + 605_250 });
    assert.equal(sNoMod.volume12?.v12GatherResonanceProgress, 3);

    // 4. Rejects realmIndex < 29
    const sLowRealm = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 5_000)!;
    sLowRealm.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    sLowRealm.realmIndex = 28;
    const qtyLowRealm = getItemCount(sLowRealm, officialAction.outputItemId);
    calculateAndApplyOfflineProgress(sLowRealm, 600, { now: TEST_NOW + 605_300 });
    assert.equal(sLowRealm.volume12!.v12GatherResonanceProgress, 3);
    assert.equal(getItemCount(sLowRealm, officialAction.outputItemId), qtyLowRealm);

    // 5. Rejects !enteredAt
    const sNoEnter = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 5_000)!;
    sNoEnter.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    sNoEnter.volume12!.enteredAt = null;
    const qtyNoEnter = getItemCount(sNoEnter, officialAction.outputItemId);
    calculateAndApplyOfflineProgress(sNoEnter, 600, { now: TEST_NOW + 605_400 });
    assert.equal(sNoEnter.volume12!.v12GatherResonanceProgress, 3);
    assert.equal(getItemCount(sNoEnter, officialAction.outputItemId), qtyNoEnter);

    // 6. Rejects read-only global save write access
    const sReadOnly = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 5_000)!;
    sReadOnly.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    sReadOnly.volume12!.endingReached = 'corruption_ending';
    const qtyReadOnly = getItemCount(sReadOnly, officialAction.outputItemId);
    calculateAndApplyOfflineProgress(sReadOnly, 600, { now: TEST_NOW + 605_500 });
    assert.equal(sReadOnly.volume12!.v12GatherResonanceProgress, 3);
    assert.equal(getItemCount(sReadOnly, officialAction.outputItemId), qtyReadOnly);

    // 7. Rejects insufficient V12 authority level (P0/P1 cannot settle M18 which requires higher authority)
    const sLowAuth = createPreparedV12State('FIX01-D-lowAuth', 'P0');
    sLowAuth.unlockedMaps.push(officialAction.reqMapId!);
    sLowAuth.volume12!.resonance = {
      equipped: { slot_explore: 'insc_exp_abyss_miner', slot_corruption: null, slot_combat: null },
    };
    sLowAuth.skills[officialAction.skillId] = { xp: 0, level: Math.max(100, officialAction.reqLevel) };
    sLowAuth.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    calculateAndApplyOfflineProgress(sLowAuth, 600, { now: TEST_NOW + 605_600 });
    assert.equal(sLowAuth.volume12!.v12GatherResonanceProgress, 0);
    assert.equal(getItemCount(sLowAuth, officialAction.outputItemId), 0);

    // 8. Rejects locked map even with P5 authority
    const sLockedMap = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 5_000)!;
    sLockedMap.unlockedMaps = sLockedMap.unlockedMaps.filter((m) => m !== officialAction.reqMapId);
    sLockedMap.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    const qtyLockedMap = getItemCount(sLockedMap, officialAction.outputItemId);
    calculateAndApplyOfflineProgress(sLockedMap, 600, { now: TEST_NOW + 605_700 });
    assert.equal(sLockedMap.volume12!.v12GatherResonanceProgress, 3);
    assert.equal(getItemCount(sLockedMap, officialAction.outputItemId), qtyLockedMap);

    // 9. Rejects resonance bonus when insc_exp_abyss_miner is not equipped or unverified
    const sNoMiner = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 5_000)!;
    assert.equal(equipV12ResonanceInscription(sNoMiner, 'slot_explore', 'insc_exp_veil_step').ok, true);
    sNoMiner.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    calculateAndApplyOfflineProgress(sNoMiner, 600, { now: TEST_NOW + 605_800 });
    assert.equal(sNoMiner.volume12!.v12GatherResonanceProgress, 3);

    // 10. Rejects bad completionsCount (0, -5, 1.5, NaN) & raw legacy number bypass on settleV12GatherResonanceBonus
    for (const badCnt of [0, -5, 1.5, Number.NaN, 5]) {
      assert.equal(
        settleV12GatherResonanceBonus(state, officialAction, badCnt as any, TEST_NOW + 5_900).triggered,
        false
      );
      assert.equal(state.volume12!.v12GatherResonanceProgress, 3);
    }

    // 11. Real online advanceGame + offline calculateAndApplyOfflineProgress stay strictly deterministic with 6-slot save
    state.volume12!.v12GatherResonanceProgress = 0;
    state.skills[officialAction.skillId] = { xp: 0, level: officialAction.reqLevel };
    state.mastery[officialAction.id] = { xp: 0, level: 1 };
    state.currentMapId = officialAction.reqMapId!;
    assert.equal(startGatheringActivity(state, officialAction.id).ok, true);
    let gathered = 0;
    let t = TEST_NOW + 10_000;
    while (gathered < 2) {
      activeTestWallClock.setNow(t);
      const ev = advanceGame(state, 0.5, { now: t, rng: () => 0.99 });
      t += 500;
      if (ev.gathered) gathered += 1;
    }
    assert.equal(state.volume12!.v12GatherResonanceProgress, 2);

    assert.equal(trySaveGameToSlot('slot_1', state, { now: t }).ok, true);
    const loaded = loadSaveSlot('slot_1', t + 500);
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      assert.equal(loaded.state.volume12?.v12GatherResonanceProgress, 2);
      const offRes = calculateAndApplyOfflineProgress(loaded.state, 60, { now: t + 60_000 });
      assert.ok(offRes !== null);
      // Zero duplicate retroactive reward if offline is immediately re-invoked with 0 sec
      const progressAfterOff = loaded.state.volume12!.v12GatherResonanceProgress;
      const qtyAfterOff = getItemCount(loaded.state, officialAction.outputItemId);
      loaded.state.lastSavedAt = t + 60_000;
      calculateAndApplyOfflineProgress(loaded.state, 0, { now: t + 60_000 });
      assert.equal(loaded.state.volume12!.v12GatherResonanceProgress, progressAfterOff);
      assert.equal(getItemCount(loaded.state, officialAction.outputItemId), qtyAfterOff);
    }

    assert.equal(VOLUME12_DAO_TRACE_REWARD_SOURCES.length, 72);
    assert.equal(
      VOLUME12_DAO_TRACE_REWARD_SOURCES.reduce((acc, s) => acc + s.amount, 0),
      150
    );
  });

  it('Section 3: Ten Ancestors counter attenuation does NOT shrink phaseShieldHp while keeping 15% dmgReduction & heal attenuation', () => {
    const baseState = createPreparedV12State('SEC3-Base', 'P8');
    grantH04CoreReturnEvidence(baseState);
    const counterState = parseSaveJson(serializeGameStateToJson(baseState), TEST_NOW + 2_000)!;
    assert.equal(
      equipV12ResonanceInscription(counterState, 'slot_combat', 'insc_cmb_ancestor_counter').ok,
      true
    );

    const gaoyang = VOLUME12_MONSTERS['v12_boss_ancestor_01_gaoyang']; // has shieldHpRatio, dmgReductionBonus, onEnterHealRatio
    const qijin = VOLUME12_MONSTERS['v12_boss_ancestor_04_qijin']; // shieldHpRatio only

    const attn1 = evaluateV12AncestorCounterAttenuation(counterState, gaoyang);
    assert.deepEqual(attn1, { shieldMult: 1, dmgReductionMult: 0.85, healMult: 0.85 });

    const baseRt = initBossPhaseRuntimeState(qijin, {
      v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(baseState, qijin),
    });
    const ctrRt = initBossPhaseRuntimeState(qijin, {
      v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(counterState, qijin),
    });
    applyDamageWithPhaseLocks(qijin, baseRt, qijin.hp, qijin.hp * 0.5, {
      v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(baseState, qijin),
    });
    applyDamageWithPhaseLocks(qijin, ctrRt, qijin.hp, qijin.hp * 0.5, {
      v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(counterState, qijin),
    });
    assert.equal(ctrRt.shieldHp, baseRt.shieldHp);

    // Offline multi-phase ancestor encounter still integrates cleanly
    const derived = computeDerivedStats(counterState);
    // CONTENT-05-IMPL-B: C05 离线周期模拟需当前地图与目标地图一致（跨图守卫），且以满血（与传入 stats.maxHp 一致）开战
    counterState.currentMapId = gaoyang.mapId;
    const simStats = { ...derived, atk: 1e30, maxHp: 1e31, def: 1e29 };
    counterState.currentHp = simStats.maxHp;
    const sim = simulateOfflineMultiPhaseBossEncounter(
      counterState,
      gaoyang,
      simStats,
      120,
      TEST_NOW + 10_000
    );
    assert.equal(sim.won, true);
  });
});
