import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { CRAFTING_RECIPES } from './data/skills';
import { ITEMS } from './data/items';
import {
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_DAO_TRACE_OVERFLOW_ITEMS,
  VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_DAO_TRACE_SOURCE_MAP,
  VOLUME12_ITEMS,
  VOLUME12_RECIPES,
  VOLUME12_RESEARCH_MATERIAL_ACTIONS,
  Volume12DaoTraceRewardSource,
} from './data/volume12WorldData';
import { GameState } from './types';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { advanceGame } from './systems/engine';
import { investigateExplorationNode, startTimedExploration } from './systems/explorationSystem';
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
import {
  cloneVolume12State,
  enterVolume12,
  extractV12AuthorityEvidenceFromState,
  reconcileV12AuthorityProgress,
  recordV12CombatVictory,
  recordV12DaoTraceSource,
  resolveVerifiedV12AuthorityEvidence,
  sanitizeV12DaoTraceOverflowRecords,
  setV12DaoTraceInsight,
  syncVolume12Progress,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testSetV12DaoTraceInsight,
} from './testHelpers/v12TestHelpers';

const TEST_NOW = 1_700_200_000_000;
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

function createBaseV12EnteredState(name: string): GameState {
  const state = createInitialGameState(name, { now: TEST_NOW });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  const res = enterVolume12(state, TEST_NOW + 1_000);
  assert.equal(res.ok, true, res.message);
  return state;
}

function grantTriggerForSource(state: GameState, spec: Volume12DaoTraceRewardSource): void {
  if (!state.exploration) {
    state.exploration = {
      discoveredMaps: [],
      completedNodes: [],
      puzzles: {},
      collectedClueNotes: [],
      secretRealmProgress: {},
      secretRealmEncounters: {},
      activeTimers: {},
      activeRepeatableRuns: {},
      repeatableCooldowns: {},
      npcDialogueTokens: [],
    };
  }
  if (spec.triggerType === 'node') {
    if (!state.exploration.completedNodes.includes(spec.triggerTargetId)) {
      state.exploration.completedNodes.push(spec.triggerTargetId);
    }
  } else if (spec.triggerType === 'puzzle') {
    state.exploration.puzzles[spec.triggerTargetId] = {
      puzzleId: spec.triggerTargetId,
      currentStage: 1,
      hintsUnlocked: 0,
      solved: true,
      attempts: 1,
      perfectClear: false,
    };
  } else if (spec.triggerType === 'quest') {
    state.quests[spec.triggerTargetId] = {
      questId: spec.triggerTargetId,
      status: 'claimed',
      progress: [1],
    };
  } else if (spec.triggerType === 'plot_flag') {
    grantPlotFlag(state, spec.triggerTargetId);
  } else if (spec.triggerType === 'boss') {
    if (!state.defeatedBosses.includes(spec.triggerTargetId)) {
      state.defeatedBosses.push(spec.triggerTargetId);
    }
    if (!state.codex) {
      state.codex = { monsters: {}, items: [], techniques: [], pets: [] };
    }
    state.codex.monsters[spec.triggerTargetId] = Math.max(
      1,
      state.codex.monsters[spec.triggerTargetId] ?? 0
    );
  }
}

function createCorroboratedDaoState(
  name: string,
  targetDao: number,
  excludeSourceIds: readonly string[] = []
): GameState {
  assert.ok(targetDao >= 0 && targetDao <= VOLUME12_DAO_TRACE_MAX);
  const state = createBaseV12EnteredState(name);
  if (targetDao === 0) return state;

  const excluded = new Set(excludeSourceIds);
  const sources = VOLUME12_DAO_TRACE_REWARD_SOURCES.filter((s) => !excluded.has(s.id));
  const n = sources.length;
  const dp: number[] = Array(targetDao + 1).fill(-1);
  dp[0] = -2;
  for (let i = 0; i < n; i += 1) {
    const amt = sources[i].amount;
    for (let s = targetDao; s >= amt; s -= 1) {
      if (dp[s] === -1 && dp[s - amt] !== -1) {
        dp[s] = i;
      }
    }
  }
  assert.notEqual(dp[targetDao], -1, `Could not build subset summing to ${targetDao}`);

  const pickedIndices: number[] = [];
  let rem = targetDao;
  while (rem > 0) {
    const idx = dp[rem];
    assert.ok(idx >= 0);
    pickedIndices.push(idx);
    rem -= sources[idx].amount;
  }

  for (const idx of pickedIndices.reverse()) {
    const spec = sources[idx];
    grantTriggerForSource(state, spec);
    const grant = recordV12DaoTraceSource(state, spec.id, {
      settledVia: 'online',
      now: TEST_NOW + 2_000,
    });
    assert.equal(grant.ok, true, `Failed recording formal source ${spec.id}: ${grant.message}`);
  }
  assert.equal(state.volume12?.daoTraceInsight, targetDao);
  return state;
}

describe('Stage XII-BATCH4-D-A: Dao Trace Cap (150) & One-Way Overflow Ledger', () => {
  it('D-A-01: Grants Dao Trace normally below 150 with zero overflow and zero ledger write', () => {
    // Prepare corroborated 140 excluding dao_quest_ch4_04 (amount=3) and settle via production API
    const formal3 = VOLUME12_DAO_TRACE_SOURCE_MAP['dao_quest_ch4_04'];
    assert.equal(formal3.amount, 3);
    const state = createCorroboratedDaoState('DA-01', 140, [formal3.id]);
    grantTriggerForSource(state, formal3);

    const res = recordV12DaoTraceSource(state, formal3.id, {
      settledVia: 'online',
      now: TEST_NOW + 5_000,
    });
    assert.equal(res.ok, true);
    assert.equal(res.granted, true);
    assert.equal(res.delta, 3);
    assert.equal(res.total, 143);
    assert.equal(res.overflowAmount, 0);
    assert.equal(res.residueGranted, 0);
    assert.equal(state.volume12?.daoTraceInsight, 143);
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.length ?? 0, 0);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
  });

  it('D-A-02: Splits crossing source cleanly at 149 + 3 => +1 Dao (150) & +2 Residue', () => {
    const formal3 = VOLUME12_DAO_TRACE_SOURCE_MAP['dao_quest_ch4_04'];
    assert.equal(formal3.amount, 3);
    const state = createCorroboratedDaoState('DA-02', 140, [formal3.id]);
    testSetV12DaoTraceInsight(state, 149);
    grantTriggerForSource(state, formal3);

    const res = recordV12DaoTraceSource(state, formal3.id, {
      settledVia: 'online',
      now: TEST_NOW + 6_000,
    });
    assert.equal(res.ok, true);
    assert.equal(res.granted, true);
    assert.equal(res.delta, 1);
    assert.equal(res.total, 150);
    assert.equal(res.overflowAmount, 2);
    assert.equal(res.residueGranted, 2);
    assert.equal(state.volume12?.daoTraceInsight, 150);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 2);
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.length, 1);
    assert.deepEqual(state.volume12?.daoTraceOverflowSourcesRecorded?.[0], {
      sourceId: formal3.id,
      overflowAmount: 2,
      recordedAt: TEST_NOW + 6_000,
      settledVia: 'online',
    });
  });

  it('D-A-03: Converts full 150 + 4 source => +0 Dao & +4 Residue', () => {
    const formal4 = VOLUME12_DAO_TRACE_SOURCE_MAP['dao_node_m13'];
    assert.equal(formal4.amount, 4);
    const state = createCorroboratedDaoState('DA-03', 146, [formal4.id]);
    testSetV12DaoTraceInsight(state, 150);
    grantTriggerForSource(state, formal4);

    const res = recordV12DaoTraceSource(state, formal4.id, {
      settledVia: 'online',
      now: TEST_NOW + 7_000,
    });
    assert.equal(res.ok, true);
    assert.equal(res.granted, true);
    assert.equal(res.delta, 0);
    assert.equal(res.total, 150);
    assert.equal(res.overflowAmount, 4);
    assert.equal(res.residueGranted, 4);
    assert.equal(state.volume12?.daoTraceInsight, 150);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 4);
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.length, 1);
    assert.deepEqual(state.volume12?.daoTraceOverflowSourcesRecorded?.[0], {
      sourceId: formal4.id,
      overflowAmount: 4,
      recordedAt: TEST_NOW + 7_000,
      settledVia: 'online',
    });
  });

  it('D-A-04: Rejects duplicate call of the same overflowing source without double-issuing residue', () => {
    const formal4 = VOLUME12_DAO_TRACE_SOURCE_MAP['dao_node_m13'];
    const state = createCorroboratedDaoState('DA-04', 146, [formal4.id]);
    testSetV12DaoTraceInsight(state, 150);
    grantTriggerForSource(state, formal4);

    const first = recordV12DaoTraceSource(state, formal4.id, {
      settledVia: 'online',
      now: TEST_NOW + 8_000,
    });
    assert.equal(first.ok, true);
    assert.equal(first.residueGranted, 4);

    const second = recordV12DaoTraceSource(state, formal4.id, {
      settledVia: 'online',
      now: TEST_NOW + 9_000,
    });
    assert.equal(second.ok, false);
    assert.equal(second.granted, false);
    assert.equal(second.delta, 0);
    assert.equal(second.overflowAmount, 0);
    assert.equal(second.residueGranted, 0);
    assert.equal(state.volume12?.daoTraceInsight, 150);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 4);
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.length, 1);
  });

  it('D-A-05: Production API strictly rejects non-whitelist, empty, or malformed source IDs', () => {
    const state = createBaseV12EnteredState('DA-05');
    state.exploration!.completedNodes.push('node_v12_m01_ferry_anomaly');

    const bogusProd = recordV12DaoTraceSource(state, 'dao_unregistered_forged_source');
    assert.equal(bogusProd.ok, false);
    assert.equal(bogusProd.granted, false);
    assert.equal(state.volume12?.daoTraceInsight, 0);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);

    const testPrefixedId = recordV12DaoTraceSource(state, 'test_ctrl_nonprod');
    assert.equal(testPrefixedId.ok, false);
    assert.equal(testPrefixedId.granted, false);

    const emptyId = recordV12DaoTraceSource(state, '   ');
    assert.equal(emptyId.ok, false);
    assert.equal(emptyId.granted, false);
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.length ?? 0, 0);
  });

  it('D-A-06: Refuses Dao Trace and overflow when authoritative trigger evidence is missing', () => {
    const formal4 = VOLUME12_DAO_TRACE_SOURCE_MAP['dao_node_m13'];
    const state = createCorroboratedDaoState('DA-06', 146, [formal4.id]);
    testSetV12DaoTraceInsight(state, 150);
    // Deliberately omit node_v12_m13_huang_solitary_projection from completedNodes
    assert.equal(
      state.exploration!.completedNodes.includes(formal4.triggerTargetId),
      false
    );

    const resFormal = recordV12DaoTraceSource(state, formal4.id);
    assert.equal(resFormal.ok, false);
    assert.equal(resFormal.granted, false);
    assert.equal(state.volume12?.daoTraceInsight, 150);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
    assert.equal(state.volume12?.daoTraceSourcesRecorded?.includes(formal4.id), false);
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.length ?? 0, 0);
  });

  it('D-A-07: Rolls back Dao Trace, source voucher, and overflow ledger atomically if inventory add fails', () => {
    // Path A: Frozen inventory array breaks real addItemToInventory push -> full rollback
    const formal3 = VOLUME12_DAO_TRACE_SOURCE_MAP['dao_quest_ch4_04'];
    const stateA = createCorroboratedDaoState('DA-07-A', 140, [formal3.id]);
    testSetV12DaoTraceInsight(stateA, 149);
    grantTriggerForSource(stateA, formal3);
    const sourcesBeforeA = [...stateA.volume12!.daoTraceSourcesRecorded!];
    Object.freeze(stateA.inventory);

    const resA = recordV12DaoTraceSource(stateA, formal3.id, { settledVia: 'online', now: TEST_NOW + 10_000 });
    assert.equal(resA.ok, false);
    assert.equal(resA.granted, false);
    assert.equal(stateA.volume12?.daoTraceInsight, 149);
    assert.deepEqual(stateA.volume12?.daoTraceSourcesRecorded, sourcesBeforeA);
    assert.equal(stateA.volume12?.daoTraceOverflowSourcesRecorded?.length ?? 0, 0);
    assert.equal(getItemCount(stateA, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
    assert.equal(stateA.codex?.items.includes(VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID) ?? false, false);

    // Path B: Existing frozen stack item breaks real addItemToInventory increment -> full rollback
    const formal4 = VOLUME12_DAO_TRACE_SOURCE_MAP['dao_node_m13'];
    const stateB = createCorroboratedDaoState('DA-07-B', 146, [formal4.id]);
    testSetV12DaoTraceInsight(stateB, 149);
    grantTriggerForSource(stateB, formal4);
    const existingItem = addItemToInventory(stateB, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID, 1);
    assert.ok(existingItem);
    Object.freeze(existingItem);
    const sourcesBeforeB = [...stateB.volume12!.daoTraceSourcesRecorded!];

    const resB = recordV12DaoTraceSource(stateB, formal4.id, { settledVia: 'online', now: TEST_NOW + 10_500 });
    assert.equal(resB.ok, false);
    assert.equal(resB.granted, false);
    assert.equal(stateB.volume12?.daoTraceInsight, 149);
    assert.deepEqual(stateB.volume12?.daoTraceSourcesRecorded, sourcesBeforeB);
    assert.equal(stateB.volume12?.daoTraceOverflowSourcesRecorded?.length ?? 0, 0);
    assert.equal(getItemCount(stateB, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 1);
  });

  it('D-A-08: Grants zero residue and rolls back if source ledger or overflow ledger write fails', () => {
    const formal4 = VOLUME12_DAO_TRACE_SOURCE_MAP['dao_node_m13'];

    // 1. Frozen daoTraceSourcesRecorded
    const stateA = createCorroboratedDaoState('DA-08-A', 146, [formal4.id]);
    testSetV12DaoTraceInsight(stateA, 150);
    grantTriggerForSource(stateA, formal4);
    Object.freeze(stateA.volume12!.daoTraceSourcesRecorded);

    const resA = recordV12DaoTraceSource(stateA, formal4.id);
    assert.equal(resA.ok, false);
    assert.equal(resA.granted, false);
    assert.equal(getItemCount(stateA, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
    assert.equal(stateA.volume12?.daoTraceOverflowSourcesRecorded?.length ?? 0, 0);
    assert.equal(stateA.volume12?.daoTraceInsight, 150);

    // 2. Frozen daoTraceOverflowSourcesRecorded
    const stateB = createCorroboratedDaoState('DA-08-B', 146, [formal4.id]);
    testSetV12DaoTraceInsight(stateB, 150);
    grantTriggerForSource(stateB, formal4);
    stateB.volume12!.daoTraceOverflowSourcesRecorded = [];
    Object.freeze(stateB.volume12!.daoTraceOverflowSourcesRecorded);
    const sourcesBeforeB = [...stateB.volume12!.daoTraceSourcesRecorded!];

    const resB = recordV12DaoTraceSource(stateB, formal4.id);
    assert.equal(resB.ok, false);
    assert.equal(resB.granted, false);
    assert.equal(getItemCount(stateB, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
    assert.deepEqual(stateB.volume12?.daoTraceSourcesRecorded, sourcesBeforeB);
    assert.equal(stateB.volume12?.daoTraceOverflowSourcesRecorded?.length, 0);
    assert.equal(stateB.volume12?.daoTraceInsight, 150);
  });

  it('D-A-09: Load, clone, WDCS1 export/import, and legacy full-150 saves never retroactively grant residue', () => {
    installMockLocalStorage();

    // 1. Legacy full-150 save (all 72 sources recorded, no daoTraceOverflowSourcesRecorded field)
    const legacy150 = createCorroboratedDaoState('DA-09-Legacy', 150);
    delete legacy150.volume12!.daoTraceOverflowSourcesRecorded;

    const clonedLegacy = cloneVolume12State(legacy150.volume12, {
      plotFlags: legacy150.lore?.plotFlags ?? [],
      defeatedBosses: legacy150.defeatedBosses ?? [],
      completedNodes: legacy150.exploration?.completedNodes ?? [],
      solvedPuzzleIds: Object.entries(legacy150.exploration?.puzzles ?? {})
        .filter(([, p]) => p?.solved)
        .map(([id]) => id),
      claimedQuestIds: Object.entries(legacy150.quests ?? {})
        .filter(([, q]) => q?.status === 'claimed')
        .map(([id]) => id),
    });
    assert.deepEqual(clonedLegacy.daoTraceOverflowSourcesRecorded, []);
    assert.equal(clonedLegacy.daoTraceInsight, 150);

    const parsedLegacy = parseSaveJson(serializeGameStateToJson(legacy150), TEST_NOW + 10_000);
    assert.ok(parsedLegacy);
    assert.deepEqual(parsedLegacy.volume12?.daoTraceOverflowSourcesRecorded, []);
    assert.equal(getItemCount(parsedLegacy, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);

    // 2. Roundtrip with existing valid formal overflow ledger record + pre-granted residue
    const withOverflow = createCorroboratedDaoState('DA-09-WithLedger', 150);
    const formalSpec = VOLUME12_DAO_TRACE_REWARD_SOURCES.find((s) => s.amount >= 2)!;
    assert.ok(formalSpec);
    withOverflow.volume12!.daoTraceOverflowSourcesRecorded = [
      {
        sourceId: formalSpec.id,
        overflowAmount: Math.min(2, formalSpec.amount),
        recordedAt: TEST_NOW + 1_500,
        settledVia: 'offline',
      },
    ];
    addItemToInventory(withOverflow, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID, 2);

    const saveRes = trySaveGameToSlot('slot_1', withOverflow, { now: TEST_NOW + 2_000 });
    assert.equal(saveRes.ok, true);
    const loaded = loadSaveSlot('slot_1', TEST_NOW + 3_000);
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      assert.equal(getItemCount(loaded.state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 2);
      assert.equal(loaded.state.volume12?.daoTraceOverflowSourcesRecorded?.length, 1);
      assert.equal(loaded.state.volume12?.daoTraceOverflowSourcesRecorded?.[0].settledVia, 'offline');
    }

    const wdcs = exportEncryptedSave(withOverflow, TEST_NOW + 2_500);
    const imp = importEncryptedSave(wdcs, TEST_NOW + 4_000);
    assert.equal(imp.ok, true);
    assert.ok(imp.state);
    assert.equal(getItemCount(imp.state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 2);
    assert.deepEqual(
      imp.state.volume12?.daoTraceOverflowSourcesRecorded,
      withOverflow.volume12!.daoTraceOverflowSourcesRecorded
    );
  });

  it('D-A-10: Produces identical Dao/Residue amounts across real online advanceGame and offline timed exploration paths', () => {
    const setupP5BastionState = (label: string): GameState => {
      const st = createBaseV12EnteredState(label);
      testPrepareV12AuthorityEvidenceUpTo(st, 'P5');
      if (!st.unlockedMaps.includes('xii_m18_myriad_emperor_bastion')) {
        st.unlockedMaps.push('xii_m18_myriad_emperor_bastion');
      }
      st.currentMapId = 'xii_m18_myriad_emperor_bastion';
      syncUnlockedMaps(st);
      syncVolume12Progress(st, TEST_NOW + 2_000);
      testSetV12DaoTraceInsight(st, 149);
      const startRes = startTimedExploration(st, 'node_v12_m18_legion_orders_audit', TEST_NOW + 3_000);
      assert.equal(startRes.ok, true, startRes.message);
      return st;
    };

    const onlineState = setupP5BastionState('DA-10-Online');
    const offlineState = setupP5BastionState('DA-10-Offline');

    // Online completion via advanceGame
    for (let i = 0; i < 20; i += 1) {
      advanceGame(onlineState, 0.5, {
        now: TEST_NOW + 3_000 + Math.round((i + 1) * 500),
        rng: () => 0.5,
      });
    }

    // Offline completion via calculateAndApplyOfflineProgress
    calculateAndApplyOfflineProgress(offlineState, 15, {
      now: TEST_NOW + 18_000,
      rng: () => 0.5,
    });

    assert.equal(onlineState.volume12?.daoTraceInsight, 150);
    assert.equal(offlineState.volume12?.daoTraceInsight, 150);
    assert.equal(getItemCount(onlineState, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 2);
    assert.equal(getItemCount(offlineState, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 2);
    assert.equal(onlineState.volume12?.daoTraceOverflowSourcesRecorded?.length, 1);
    assert.equal(offlineState.volume12?.daoTraceOverflowSourcesRecorded?.length, 1);
    assert.equal(onlineState.volume12?.daoTraceOverflowSourcesRecorded?.[0].sourceId, 'dao_node_m18');
    assert.equal(offlineState.volume12?.daoTraceOverflowSourcesRecorded?.[0].sourceId, 'dao_node_m18');
    assert.equal(onlineState.volume12?.daoTraceOverflowSourcesRecorded?.[0].overflowAmount, 2);
    assert.equal(offlineState.volume12?.daoTraceOverflowSourcesRecorded?.[0].overflowAmount, 2);
    assert.equal(onlineState.volume12?.daoTraceOverflowSourcesRecorded?.[0].settledVia, 'online');
    assert.equal(offlineState.volume12?.daoTraceOverflowSourcesRecorded?.[0].settledVia, 'offline');
  });

  it('D-A-11: Repeated offline settlement & sync remain strictly idempotent with zero double-grant', () => {
    const state = createBaseV12EnteredState('DA-11-OfflineRepeat');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P5');
    if (!state.unlockedMaps.includes('xii_m18_myriad_emperor_bastion')) {
      state.unlockedMaps.push('xii_m18_myriad_emperor_bastion');
    }
    state.currentMapId = 'xii_m18_myriad_emperor_bastion';
    syncUnlockedMaps(state);
    syncVolume12Progress(state, TEST_NOW + 2_000);
    testSetV12DaoTraceInsight(state, 149);
    assert.equal(startTimedExploration(state, 'node_v12_m18_legion_orders_audit', TEST_NOW + 3_000).ok, true);

    // First offline settlement completes node_v12_m18_legion_orders_audit (+3 -> +1 dao, +2 residue)
    calculateAndApplyOfflineProgress(state, 20, {
      now: TEST_NOW + 23_000,
      rng: () => 0.5,
    });
    assert.equal(state.volume12?.daoTraceInsight, 150);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 2);
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.length, 1);
    const snapRecord = { ...state.volume12!.daoTraceOverflowSourcesRecorded![0] };
    assert.equal(snapRecord.sourceId, 'dao_node_m18');
    assert.equal(snapRecord.overflowAmount, 2);
    assert.equal(snapRecord.settledVia, 'offline');

    // Run repeated offline ticks & syncs + repeated direct settlement calls
    for (let i = 0; i < 3; i += 1) {
      calculateAndApplyOfflineProgress(state, 60, {
        now: TEST_NOW + 60_000 * (i + 1),
        rng: () => 0.5,
      });
      syncVolume12Progress(state, {
        now: TEST_NOW + 60_000 * (i + 1) + 500,
        settledVia: 'offline',
      });
      syncVolume12Progress(state, {
        now: TEST_NOW + 60_000 * (i + 1) + 1_000,
        settledVia: 'online',
      });
    }
    const repeatCall = recordV12DaoTraceSource(state, 'dao_node_m18', {
      settledVia: 'offline',
      now: TEST_NOW + 300_000,
    });
    assert.equal(repeatCall.ok, false);
    assert.equal(repeatCall.residueGranted, 0);

    assert.equal(state.volume12?.daoTraceInsight, 150);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 2);
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.length, 1);
    assert.deepEqual(state.volume12?.daoTraceOverflowSourcesRecorded?.[0], snapRecord);
  });

  it('D-A-12: Safely sanitizes illegal, duplicate, negative, float, non-existent, and out-of-range ledger data', () => {
    const validFormalId = 'dao_node_m01';
    const validSet = new Set<string>([validFormalId]);
    const sanitized = sanitizeV12DaoTraceOverflowRecords(
      [
        null,
        'not_an_object',
        { sourceId: '', overflowAmount: 1, recordedAt: 100, settledVia: 'online' },
        { sourceId: 'unknown_forged_id', overflowAmount: 2, recordedAt: 100, settledVia: 'offline' },
        { sourceId: 'dao_node_m02', overflowAmount: 1, recordedAt: 100, settledVia: 'online' },
        { sourceId: validFormalId, overflowAmount: 0, recordedAt: 100, settledVia: 'online' },
        { sourceId: validFormalId, overflowAmount: -3, recordedAt: 100, settledVia: 'online' },
        { sourceId: validFormalId, overflowAmount: 0.5, recordedAt: 100, settledVia: 'online' },
        { sourceId: validFormalId, overflowAmount: Number.NaN, recordedAt: 100, settledVia: 'online' },
        { sourceId: validFormalId, overflowAmount: 999, recordedAt: 100, settledVia: 'online' },
        { sourceId: validFormalId, overflowAmount: 1, recordedAt: -5, settledVia: 'bad' },
        { sourceId: validFormalId, overflowAmount: 1, recordedAt: 200, settledVia: 'offline' },
      ],
      validSet
    );
    assert.deepEqual(sanitized, [
      {
        sourceId: validFormalId,
        overflowAmount: 1,
        recordedAt: 1,
        settledVia: 'online',
      },
    ]);

    const state = createCorroboratedDaoState('DA-12-Tampered', 149);
    (state.volume12 as unknown as Record<string, unknown>).daoTraceInsight = 9999;
    (state.volume12 as unknown as Record<string, unknown>).daoTraceOverflowSourcesRecorded = [
      { sourceId: 'bogus_1', overflowAmount: 50, recordedAt: 10, settledVia: 'offline' },
      { sourceId: 'dao_quest_end_saviors_archive', overflowAmount: 99, recordedAt: 10, settledVia: 'online' },
    ];
    const parsed = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 20_000);
    assert.ok(parsed);
    assert.equal(parsed.volume12?.daoTraceInsight, 150);
    assert.deepEqual(parsed.volume12?.daoTraceOverflowSourcesRecorded, []);
    assert.equal(getItemCount(parsed, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);

    reconcileV12AuthorityProgress(parsed, TEST_NOW + 21_000);
    assert.equal(parsed.volume12?.daoTraceInsight, 150);
    assert.equal(
      resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(parsed))
        .verifiedDaoTraceInsight,
      149
    );
    assert.deepEqual(parsed.volume12?.daoTraceOverflowSourcesRecorded, []);
  });

  it('D-A-13: Preserves exact 72 formal Dao Trace sources (sum 150) & 19 legacy VOLUME12_ITEMS unchanged', () => {
    assert.equal(VOLUME12_DAO_TRACE_REWARD_SOURCES.length, 72);
    const totalAmount = VOLUME12_DAO_TRACE_REWARD_SOURCES.reduce((acc, s) => acc + s.amount, 0);
    assert.equal(totalAmount, 150);

    const uniqueIds = new Set(VOLUME12_DAO_TRACE_REWARD_SOURCES.map((s) => s.id));
    assert.equal(uniqueIds.size, 72);
    for (const s of VOLUME12_DAO_TRACE_REWARD_SOURCES) {
      assert.equal(s.oneTime, true);
      assert.ok(Number.isInteger(s.amount) && s.amount > 0);
      assert.equal(VOLUME12_DAO_TRACE_SOURCE_MAP[s.id], s);
    }

    assert.equal(Object.keys(VOLUME12_ITEMS).length, 19);
    assert.ok(VOLUME12_DAO_TRACE_OVERFLOW_ITEMS[VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID]);
    assert.ok(ITEMS[VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID]);
    assert.equal(ITEMS[VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID].sellPrice, 0);
    assert.equal(ITEMS[VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID].stackable, true);
  });

  it('D-A-14: Exposes zero reverse residue->Dao conversion and preserves real online/offline provenance propagation', () => {
    const allRecipes = [...CRAFTING_RECIPES, ...VOLUME12_RECIPES];
    for (const recipe of allRecipes) {
      assert.equal(
        (recipe.ingredients ?? []).some((m) => m.itemId === VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID),
        false,
        `Recipe ${recipe.id} must not consume mat_v12_dao_trace_residue`
      );
      assert.notEqual(
        recipe.outputItemId,
        VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
        `Recipe ${recipe.id} must not forge mat_v12_dao_trace_residue`
      );
    }
    assert.equal(ITEMS[VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID].consumeEffect, undefined);
    for (const act of VOLUME12_RESEARCH_MATERIAL_ACTIONS) {
      assert.equal(
        act.costItems.some((c) => c.itemId === VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID),
        false
      );
    }

    const onlineCheck = createBaseV12EnteredState('DA-14-OnlineReal');
    assert.equal(setV12DaoTraceInsight(onlineCheck, 150).ok, false);
    onlineCheck.currentMapId = 'xii_m01_wan_hun_ferry';
    const invRes = investigateExplorationNode(onlineCheck, 'node_v12_m01_ferry_anomaly', TEST_NOW + 5_000);
    assert.equal(invRes.ok, true, invRes.message);
    for (let i = 0; i < 40; i += 1) {
      advanceGame(onlineCheck, 0.5, { now: TEST_NOW + 5_500 + i * 500, rng: () => 0.5 });
    }
    assert.equal(onlineCheck.volume12?.daoTraceInsight, 1);

    testPrepareV12AuthorityEvidenceUpTo(onlineCheck, 'P1');
    onlineCheck.volume12!.daoTraceSourcesRecorded = onlineCheck.volume12!.daoTraceSourcesRecorded!.filter(
      (id) => id !== 'dao_boss_soul_river'
    );
    onlineCheck.defeatedBosses.push('v12_boss_soul_river_emperor');
    recordV12CombatVictory(onlineCheck, 'v12_boss_soul_river_emperor', TEST_NOW + 30_000, {
      victorySource: 'offline_combat',
      victoryEventId: 'test_da14_boss',
    });
    assert.ok(onlineCheck.volume12?.daoTraceSourcesRecorded?.includes('dao_boss_soul_river'));
    assert.equal(onlineCheck.volume12?.daoTraceOverflowSourcesRecorded?.length ?? 0, 0);
    assert.notEqual(onlineCheck.volume12?.authorityLevel, 'P10');
    assert.equal(onlineCheck.volume12?.endingReached, 'none');
  });
});
