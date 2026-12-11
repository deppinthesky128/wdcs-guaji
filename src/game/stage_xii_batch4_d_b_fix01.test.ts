import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  VOLUME12_CORE_EVIDENCE_SPECS,
  VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_RESONANCE_INSCRIPTIONS,
} from './data/volume12WorldData';
import { GameState } from './types';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { advanceGame, startCraftingActivity } from './systems/engine';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { migrateGameStateModSchema, migrateModSaveBucket } from './systems/modSaveMigration';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import {
  createInitialGameState,
  loadSaveSlot,
  parseSaveJson,
  serializeGameStateToJson,
  trySaveGameToSlot,
} from './systems/saveSystem';
import {
  cloneVolume12State,
  createDefaultVolume12ResonanceState,
  enterVolume12,
  equipV12ResonanceInscription,
  getV12ResonanceOverview,
  getV12ResonanceSlotUnlockStatus,
  reconcileV12AuthorityProgress,
  recordV12DaoTraceSource,
  syncVolume12Progress,
} from './systems/volume12System';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';

const TEST_NOW = 1_700_500_000_000;
const originalLocalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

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
  if (originalLocalStorageDescriptor) {
    Object.defineProperty(globalThis, 'localStorage', originalLocalStorageDescriptor);
  } else {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

function createPreparedV12State(
  label: string,
  targetAuthority: 'P0' | 'P1' | 'P2' | 'P5' | 'P8'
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

function completeL2AndCoreReturnEvidence(state: GameState): void {
  const exp = state.exploration!;
  for (const id of [
    'node_v12_m18_legion_orders_audit',
    'node_v12_m18_perimeter_seal_telemetry',
    'node_v12_m19_palaces_survey',
    'node_v12_m19_palace_anomaly_array',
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
  syncVolume12Progress(state, TEST_NOW + 3_000);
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

function buildFullExternalEvidence(state: GameState) {
  return {
    saveId: state.saveId,
    now: TEST_NOW + 5_000,
    plotFlags: state.lore?.plotFlags,
    defeatedBosses: state.defeatedBosses,
    completedNodes: state.exploration?.completedNodes,
    solvedPuzzleIds: Object.entries(state.exploration?.puzzles ?? {})
      .filter(([, rec]) => Boolean(rec?.solved))
      .map(([pId]) => pId),
    claimedQuestIds: Object.entries(state.quests ?? {})
      .filter(([, q]) => q?.status === 'claimed' || q?.status === 'completed')
      .map(([qId]) => qId),
    codexMonsterKills: state.codex?.monsters,
    codexItems: state.codex?.items,
    researchTransactions: state.v12ResearchTransactions,
    hasExplicitResearchTransactions: Array.isArray(state.v12ResearchTransactions),
    ancestorVictoryEvents: state.v12AncestorVictoryEvents,
    hasExplicitAncestorVictoryEvents: Array.isArray(state.v12AncestorVictoryEvents),
    clearOriginElixirCraftedVerified: true,
    realmIndex: state.realmIndex,
  };
}

describe('Stage XII-BATCH4-D-B-FIX-01: Fail-Closed Resonance Cloning & Migration Boundary', () => {
  it('FIX-DB-01: Uncorroborated cloneVolume12State(src) without evidence clears structurally valid un-unlocked resonance entries', () => {
    const p0 = createPreparedV12State('FIX-DB-01', 'P0');
    const srcWithStructurallyValidIds = {
      ...p0.volume12!,
      resonance: {
        equipped: {
          slot_explore: 'insc_exp_veil_step',
          slot_corruption: 'insc_cor_amber_seal',
          slot_combat: 'insc_cmb_window_anchor',
        } as const,
      },
    };

    const cloned = cloneVolume12State(srcWithStructurallyValidIds);
    assert.deepEqual(cloned.resonance, createDefaultVolume12ResonanceState());
    assert.equal(cloned.authorityLevel, 'P0');
  });

  it('FIX-DB-02: Uncorroborated cloneVolume12State(src) rejects forged Dao/P8/L1/L2/coreReturn/netherworld fields', () => {
    const p0 = createPreparedV12State('FIX-DB-02', 'P0');
    const forgedSrc = {
      ...p0.volume12!,
      authorityLevel: 'P8' as const,
      daoTraceInsight: 150,
      coreProgression: {
        layer1Completed: true,
        layer2Completed: true,
        layer3Completed: true,
        envSuppressionActive: true,
        evidenceIds: VOLUME12_CORE_EVIDENCE_SPECS.map((s) => s.id),
        evidenceRecords: [],
      },
      netherworldDarkLine: {
        entered: true,
        stage: 'returned_to_core' as const,
        completedStages: [
          'h01_gate_breached' as const,
          'h02_roster_audited' as const,
          'h03_pipeline_traced' as const,
          'h04_archive_decoded' as const,
          'returned_to_core' as const,
        ],
        archiveDecoded: true,
        sovereignDefeated: true,
        coreReturnVerified: true,
        evidenceSummary: 'forged',
      },
      resonance: {
        equipped: {
          slot_explore: 'insc_exp_nether_compass',
          slot_corruption: 'insc_cor_adversity_ward',
          slot_combat: 'insc_cmb_ancestor_counter',
        } as const,
      },
    };

    const cloned = cloneVolume12State(forgedSrc);
    assert.deepEqual(cloned.resonance, createDefaultVolume12ResonanceState());
    assert.equal(cloned.authorityLevel, 'P0');
    // Other allowed lightweight research fields remain untouched with zero side effects
    assert.equal(cloned.enteredAt, p0.volume12!.enteredAt);
  });

  it('FIX-DB-03: cloneVolume12State with real external evidence preserves all 3 legitimately unlocked inscriptions', () => {
    const state = createPreparedV12State('FIX-DB-03', 'P8');
    completeL2AndCoreReturnEvidence(state);
    craftClearOriginElixirNaturally(state);

    assert.equal(equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_nether_compass').ok, true);
    assert.equal(equipV12ResonanceInscription(state, 'slot_corruption', 'insc_cor_elixir_echo').ok, true);
    assert.equal(equipV12ResonanceInscription(state, 'slot_combat', 'insc_cmb_window_anchor').ok, true);

    const cloned = cloneVolume12State(state.volume12!, buildFullExternalEvidence(state));
    assert.deepEqual(cloned.resonance, {
      equipped: {
        slot_explore: 'insc_exp_nether_compass',
        slot_corruption: 'insc_cor_elixir_echo',
        slot_combat: 'insc_cmb_window_anchor',
      },
    });
  });

  it('FIX-DB-04: cloneVolume12State & migrateModSaveBucket with real evidence scrub illegal/un-unlocked/pre-R29/missing-realm entries', () => {
    const p2 = createPreparedV12State('FIX-DB-04', 'P2');
    p2.volume12!.resonance = {
      equipped: {
        slot_explore: 'insc_exp_nether_compass', // requires P5 + flag
        slot_corruption: 'insc_cor_elixir_echo', // requires P5 + Dao 82 + real craft
        slot_combat: 'insc_cmb_window_anchor', // requires P8 + Dao 120
      },
    };
    const evP2 = {
      ...buildFullExternalEvidence(p2),
      clearOriginElixirCraftedVerified: false,
    };
    const cleanedP2 = cloneVolume12State(p2.volume12!, evP2);
    assert.deepEqual(cleanedP2.resonance, createDefaultVolume12ResonanceState());

    // Partial evidence omitting realmIndex must also Fail-Closed instead of assuming realmIndex 29
    const p8 = createPreparedV12State('FIX-DB-04-Partial', 'P8');
    completeL2AndCoreReturnEvidence(p8);
    assert.equal(equipV12ResonanceInscription(p8, 'slot_explore', 'insc_exp_nether_compass').ok, true);
    const { realmIndex: _omitted, ...partialEvNoRealm } = buildFullExternalEvidence(p8);
    const partialClone = cloneVolume12State(p8.volume12!, partialEvNoRealm);
    assert.deepEqual(partialClone.resonance, createDefaultVolume12ResonanceState());

    // Standalone migrateModSaveBucket(bucket) without external evidence must also Fail-Closed clean resonance
    const modSnapRes = toggleModPack(p8, 'perfect_zhetian', false, {
      bypassRealmLock: true,
      now: TEST_NOW + 6_000,
    });
    assert.equal(modSnapRes.ok, true);
    const isolatedBucketClone = migrateModSaveBucket(structuredClone(p8.modSaves!.perfect_zhetian!));
    assert.deepEqual(isolatedBucketClone.volume12?.resonance, createDefaultVolume12ResonanceState());
  });

  it('FIX-DB-05: Mod OFF preserves legitimately equipped resonance through save/parse/migrateGameStateModSchema while locking usage', () => {
    installMockLocalStorage();
    const state = createPreparedV12State('FIX-DB-05', 'P8');
    completeL2AndCoreReturnEvidence(state);
    craftClearOriginElixirNaturally(state);

    assert.equal(equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_nether_compass').ok, true);
    assert.equal(equipV12ResonanceInscription(state, 'slot_corruption', 'insc_cor_elixir_echo').ok, true);
    assert.equal(equipV12ResonanceInscription(state, 'slot_combat', 'insc_cmb_window_anchor').ok, true);

    const offRes = toggleModPack(state, 'perfect_zhetian', false, {
      bypassRealmLock: true,
      now: TEST_NOW + 7_000,
    });
    assert.equal(offRes.ok, true);
    assert.equal(getV12ResonanceSlotUnlockStatus(state, 'slot_explore').unlocked, false);
    assert.equal(getV12ResonanceOverview(state).switchAllowed, false);

    // Save while Mod is OFF, load back from storage & parse JSON (which invokes migrateGameStateModSchema)
    assert.equal(trySaveGameToSlot('slot_1', state, { now: TEST_NOW + 8_000 }).ok, true);
    const loaded = loadSaveSlot('slot_1', TEST_NOW + 9_000);
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      assert.deepEqual(loaded.state.modSaves?.perfect_zhetian?.volume12?.resonance?.equipped, {
        slot_explore: 'insc_exp_nether_compass',
        slot_corruption: 'insc_cor_elixir_echo',
        slot_combat: 'insc_cmb_window_anchor',
      });
      // Still locked & inactive while Mod remains OFF
      assert.equal(equipV12ResonanceInscription(loaded.state, 'slot_explore', 'insc_exp_veil_step').ok, false);
      assert.equal(getV12ResonanceSlotUnlockStatus(loaded.state, 'slot_explore').unlocked, false);
    }
  });

  it('FIX-DB-06: Mod re-enable restores verified resonance and cleans forged resonance injected into Mod-OFF bucket', () => {
    // Part A: Legitimate restore after parse + Mod ON
    const legit = createPreparedV12State('FIX-DB-06-Legit', 'P8');
    completeL2AndCoreReturnEvidence(legit);
    craftClearOriginElixirNaturally(legit);
    assert.equal(equipV12ResonanceInscription(legit, 'slot_explore', 'insc_exp_nether_compass').ok, true);
    assert.equal(equipV12ResonanceInscription(legit, 'slot_corruption', 'insc_cor_elixir_echo').ok, true);
    assert.equal(equipV12ResonanceInscription(legit, 'slot_combat', 'insc_cmb_window_anchor').ok, true);

    assert.equal(toggleModPack(legit, 'perfect_zhetian', false, { bypassRealmLock: true, now: TEST_NOW + 10_000 }).ok, true);
    const parsedWhileOff = parseSaveJson(serializeGameStateToJson(legit), TEST_NOW + 11_000);
    assert.ok(parsedWhileOff);
    assert.equal(
      toggleModPack(parsedWhileOff, 'perfect_zhetian', true, {
        bypassRealmLock: true,
        now: TEST_NOW + 12_000,
      }).ok,
      true
    );
    assert.deepEqual(parsedWhileOff.volume12?.resonance?.equipped, {
      slot_explore: 'insc_exp_nether_compass',
      slot_corruption: 'insc_cor_elixir_echo',
      slot_combat: 'insc_cmb_window_anchor',
    });

    // Part B: Tampering modSaves.perfect_zhetian.volume12 while Mod is OFF with forged authority & forged resonance
    const tamper = createPreparedV12State('FIX-DB-06-Tamper', 'P2');
    assert.equal(toggleModPack(tamper, 'perfect_zhetian', false, { bypassRealmLock: true, now: TEST_NOW + 13_000 }).ok, true);
    const bucket = tamper.modSaves!.perfect_zhetian!;
    bucket.volume12!.authorityLevel = 'P8';
    bucket.volume12!.daoTraceInsight = 150;
    bucket.volume12!.coreProgression = {
      layer1Completed: true,
      layer2Completed: true,
      layer3Completed: true,
      envSuppressionActive: true,
      evidenceIds: VOLUME12_CORE_EVIDENCE_SPECS.map((s) => s.id),
      evidenceRecords: [],
    };
    bucket.volume12!.resonance = {
      equipped: {
        slot_explore: 'insc_exp_nether_compass',
        slot_corruption: 'insc_cor_elixir_echo',
        slot_combat: 'insc_cmb_window_anchor',
      },
    };

    // Even before Mod ON, parseSaveJson + migrateGameStateModSchema strips forged bucket entries fail-closed
    const parsedTamper = parseSaveJson(serializeGameStateToJson(tamper), TEST_NOW + 14_000);
    assert.ok(parsedTamper);
    assert.deepEqual(
      parsedTamper.modSaves?.perfect_zhetian?.volume12?.resonance,
      createDefaultVolume12ResonanceState()
    );

    // And turning Mod ON via direct in-memory state (bypassing parseSaveJson) ALSO scrubs forged bucket entries!
    assert.equal(
      toggleModPack(tamper, 'perfect_zhetian', true, { bypassRealmLock: true, now: TEST_NOW + 15_000 }).ok,
      true
    );
    assert.deepEqual(tamper.volume12?.resonance, createDefaultVolume12ResonanceState());
  });

  it('FIX-DB-07: Full clone (no-evidence) -> serialize -> parse -> reconcile pipeline propagates zero unverified resonance', () => {
    const state = createPreparedV12State('FIX-DB-07', 'P2');
    const unverifiedClone = cloneVolume12State({
      ...state.volume12!,
      authorityLevel: 'P8',
      daoTraceInsight: 150,
      resonance: {
        equipped: {
          slot_explore: 'insc_exp_nether_compass',
          slot_corruption: 'insc_cor_amber_seal',
          slot_combat: 'insc_cmb_window_anchor',
        },
      },
    });
    assert.deepEqual(unverifiedClone.resonance, createDefaultVolume12ResonanceState());

    state.volume12 = unverifiedClone;
    const parsed = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 16_000);
    assert.ok(parsed);
    assert.deepEqual(parsed.volume12?.resonance, createDefaultVolume12ResonanceState());
    reconcileV12AuthorityProgress(parsed, TEST_NOW + 17_000);
    assert.deepEqual(parsed.volume12?.resonance, createDefaultVolume12ResonanceState());
  });

  it('FIX-DB-08: Consecutive clones (with and without evidence) and repeated reconciliations are strictly idempotent', () => {
    const base = createPreparedV12State('FIX-DB-08', 'P8');
    completeL2AndCoreReturnEvidence(base);
    craftClearOriginElixirNaturally(base);
    assert.equal(equipV12ResonanceInscription(base, 'slot_explore', 'insc_exp_nether_compass').ok, true);
    assert.equal(equipV12ResonanceInscription(base, 'slot_corruption', 'insc_cor_elixir_echo').ok, true);
    assert.equal(equipV12ResonanceInscription(base, 'slot_combat', 'insc_cmb_jidao_pierce').ok, true);

    const ev = buildFullExternalEvidence(base);
    const c1 = cloneVolume12State(base.volume12!, ev);
    const c2 = cloneVolume12State(c1, ev);
    assert.deepEqual(c2.resonance, c1.resonance);

    // Consecutive no-evidence clones remain identically clean
    const n1 = cloneVolume12State(base.volume12!);
    const n2 = cloneVolume12State(n1);
    assert.deepEqual(n1.resonance, createDefaultVolume12ResonanceState());
    assert.deepEqual(n2.resonance, createDefaultVolume12ResonanceState());

    // Repeated reconcile & migrateGameStateModSchema preserve state idempotently
    const snapBefore = structuredClone(base.volume12!.resonance);
    reconcileV12AuthorityProgress(base, TEST_NOW + 18_000);
    reconcileV12AuthorityProgress(base, TEST_NOW + 19_000);
    migrateGameStateModSchema(base, TEST_NOW + 20_000);
    assert.deepEqual(base.volume12!.resonance, snapBefore);
    assert.equal(VOLUME12_RESONANCE_INSCRIPTIONS.length, 9);
  });

  it('FIX-DB-09: D-A Dao Trace sources (72/150), overflow ledger, and residue inventory stay completely untouched', () => {
    assert.equal(VOLUME12_DAO_TRACE_REWARD_SOURCES.length, 72);
    assert.equal(
      VOLUME12_DAO_TRACE_REWARD_SOURCES.reduce((acc, s) => acc + s.amount, 0),
      150
    );

    const state = createPreparedV12State('FIX-DB-09', 'P8');
    completeL2AndCoreReturnEvidence(state);
    craftClearOriginElixirNaturally(state);
    // Record genuine pre-150 sources cleanly so Dao hits 150
    recordV12DaoTraceSource(state, 'dao_node_m01', { settledVia: 'online', now: TEST_NOW + 21_000 });
    recordV12DaoTraceSource(state, 'dao_node_m02', { settledVia: 'online', now: TEST_NOW + 21_100 });
    addItemToInventory(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID, 2);

    const daoBefore = state.volume12!.daoTraceInsight;
    const sourcesBefore = [...(state.volume12!.daoTraceSourcesRecorded ?? [])];
    const overflowBefore = structuredClone(state.volume12!.daoTraceOverflowSourcesRecorded ?? []);
    const residueBefore = getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID);

    assert.equal(equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_nether_compass').ok, true);
    const clonedNoEv = cloneVolume12State(state.volume12!);
    assert.equal(clonedNoEv.daoTraceInsight, daoBefore);
    assert.deepEqual(clonedNoEv.daoTraceSourcesRecorded, sourcesBefore);

    const parsed = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 22_000);
    assert.ok(parsed);
    assert.equal(parsed.volume12?.daoTraceInsight, daoBefore);
    assert.deepEqual(parsed.volume12?.daoTraceSourcesRecorded, sourcesBefore);
    assert.deepEqual(parsed.volume12?.daoTraceOverflowSourcesRecorded, overflowBefore);
    assert.equal(getItemCount(parsed, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), residueBefore);

    assert.equal(toggleModPack(parsed, 'perfect_zhetian', false, { bypassRealmLock: true, now: TEST_NOW + 23_000 }).ok, true);
    assert.equal(toggleModPack(parsed, 'perfect_zhetian', true, { bypassRealmLock: true, now: TEST_NOW + 24_000 }).ok, true);
    assert.equal(parsed.volume12?.daoTraceInsight, daoBefore);
    assert.deepEqual(parsed.volume12?.daoTraceSourcesRecorded, sourcesBefore);
    assert.deepEqual(parsed.volume12?.daoTraceOverflowSourcesRecorded, overflowBefore);
    assert.equal(getItemCount(parsed, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), residueBefore);
  });
});
