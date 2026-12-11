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
import { investigateExplorationNode } from './systems/explorationSystem';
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
  testOnlySettleControlledV12DaoTraceSource,
} from './systems/volume12System';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';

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

function createCorroboratedDaoState(name: string, targetDao: number): GameState {
  assert.ok(targetDao >= 0 && targetDao <= VOLUME12_DAO_TRACE_MAX);
  const state = createBaseV12EnteredState(name);
  if (targetDao === 0) return state;

  // Subset sum selection over the real 72 sources so every point is world-corroborated
  const sources = [...VOLUME12_DAO_TRACE_REWARD_SOURCES];
  const n = sources.length;
  const dp: number[] = Array(targetDao + 1).fill(-1);
  dp[0] = -2;
  const choice: number[][] = Array.from({ length: n + 1 }, () => []);
  for (let i = 0; i < n; i += 1) {
    const amt = sources[i].amount;
    for (let s = targetDao; s >= amt; s -= 1) {
      if (dp[s] === -1 && dp[s - amt] !== -1) {
        dp[s] = i;
        choice[i] = [...choice[i], s];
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
    const grant = recordV12DaoTraceSource(state, spec.id, { settledVia: 'online', now: TEST_NOW + 2_000 });
    assert.equal(grant.ok, true, `Failed recording formal source ${spec.id}: ${grant.message}`);
  }
  assert.equal(state.volume12?.daoTraceInsight, targetDao);
  return state;
}

function makeControlledTestSpec(
  id: string,
  amount: number,
  triggerTargetId = 'node_v12_m01_ferry_anomaly'
): Volume12DaoTraceRewardSource {
  return {
    id,
    category: 'exploration_node',
    amount,
    triggerType: 'node',
    triggerTargetId,
    oneTime: true,
    chapterOrStage: 'Batch4-D-A-ControlledTestOnly',
    mapId: 'xii_m01_wan_hun_ferry',
    label: `受控测试道痕来源(${id})`,
  };
}

describe('Stage XII-BATCH4-D-A: Dao Trace Cap (150) & One-Way Overflow Ledger', () => {
  it('D-A-01: Grants Dao Trace normally below 150 with zero overflow and zero ledger write', () => {
    const state = createCorroboratedDaoState('DA-01', 140);
    // Grant world evidence for controlled node trigger without consuming formal source amount
    const ctrlSpec = makeControlledTestSpec('test_ctrl_da01_sub150', 3, 'node_v12_test_da01_ok');
    state.exploration!.completedNodes.push('node_v12_test_da01_ok');

    const res = testOnlySettleControlledV12DaoTraceSource(state, ctrlSpec, {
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

    // Also verify formal source below 150 increases normally with 0 overflow
    const formalState = createBaseV12EnteredState('DA-01-Formal');
    grantTriggerForSource(formalState, VOLUME12_DAO_TRACE_SOURCE_MAP['dao_node_m01']);
    const formalRes = recordV12DaoTraceSource(formalState, 'dao_node_m01');
    assert.equal(formalRes.ok, true);
    assert.equal(formalRes.delta, 1);
    assert.equal(formalRes.overflowAmount, 0);
    assert.equal(formalRes.residueGranted, 0);
    assert.equal(formalState.volume12?.daoTraceOverflowSourcesRecorded?.length ?? 0, 0);
  });

  it('D-A-02: Splits crossing source cleanly at 149 + 3 => +1 Dao (150) & +2 Residue', () => {
    const state = createCorroboratedDaoState('DA-02', 149);
    state.exploration!.completedNodes.push('node_v12_test_da02_ok');
    const ctrlSpec = makeControlledTestSpec('test_ctrl_da02_cross150', 3, 'node_v12_test_da02_ok');

    const res = testOnlySettleControlledV12DaoTraceSource(state, ctrlSpec, {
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
      sourceId: 'test_ctrl_da02_cross150',
      overflowAmount: 2,
      recordedAt: TEST_NOW + 6_000,
      settledVia: 'online',
    });
  });

  it('D-A-03: Converts full 150 + 4 source => +0 Dao & +4 Residue', () => {
    const state = createCorroboratedDaoState('DA-03', 150);
    state.exploration!.completedNodes.push('node_v12_test_da03_ok');
    const ctrlSpec = makeControlledTestSpec('test_ctrl_da03_full150', 4, 'node_v12_test_da03_ok');

    const res = testOnlySettleControlledV12DaoTraceSource(state, ctrlSpec, {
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
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.[0].overflowAmount, 4);
  });

  it('D-A-04: Rejects duplicate call of the same overflowing source without double-issuing residue', () => {
    const state = createCorroboratedDaoState('DA-04', 150);
    state.exploration!.completedNodes.push('node_v12_test_da04_ok');
    const ctrlSpec = makeControlledTestSpec('test_ctrl_da04_dup', 4, 'node_v12_test_da04_ok');

    const first = testOnlySettleControlledV12DaoTraceSource(state, ctrlSpec, {
      settledVia: 'online',
      now: TEST_NOW + 8_000,
    });
    assert.equal(first.ok, true);
    assert.equal(first.residueGranted, 4);

    const second = testOnlySettleControlledV12DaoTraceSource(state, ctrlSpec, {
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

  it('D-A-05: Production API strictly rejects non-whitelist sources and test injector refuses formal IDs', () => {
    const state = createBaseV12EnteredState('DA-05');
    state.exploration!.completedNodes.push('node_v12_m01_ferry_anomaly');

    const bogusProd = recordV12DaoTraceSource(state, 'dao_unregistered_forged_source');
    assert.equal(bogusProd.ok, false);
    assert.equal(bogusProd.granted, false);
    assert.equal(state.volume12?.daoTraceInsight, 0);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);

    // Controlled test source ID cannot sneak through production API
    const ctrlSpec = makeControlledTestSpec('test_ctrl_da05_nonprod', 5, 'node_v12_m01_ferry_anomaly');
    const prodWithTestId = recordV12DaoTraceSource(state, ctrlSpec.id);
    assert.equal(prodWithTestId.ok, false);
    assert.equal(prodWithTestId.granted, false);

    // Test injector cannot hijack any formal registered ID
    const formalTarget = VOLUME12_DAO_TRACE_REWARD_SOURCES[0];
    const spoofFormalViaTest = testOnlySettleControlledV12DaoTraceSource(state, formalTarget);
    assert.equal(spoofFormalViaTest.ok, false);
    assert.equal(spoofFormalViaTest.granted, false);

    // Production registry remains uncontaminated
    assert.equal(VOLUME12_DAO_TRACE_SOURCE_MAP[ctrlSpec.id], undefined);
    assert.equal(
      VOLUME12_DAO_TRACE_REWARD_SOURCES.some((s) => s.id === ctrlSpec.id),
      false
    );
  });

  it('D-A-06: Refuses Dao Trace and overflow when authoritative trigger evidence is missing', () => {
    const state = createCorroboratedDaoState('DA-06', 149);
    // Missing node_v12_test_da06_missing in state.exploration.completedNodes
    const ctrlMissing = makeControlledTestSpec('test_ctrl_da06_no_ev', 3, 'node_v12_test_da06_missing');
    const resCtrl = testOnlySettleControlledV12DaoTraceSource(state, ctrlMissing);
    assert.equal(resCtrl.ok, false);
    assert.equal(resCtrl.granted, false);
    assert.equal(state.volume12?.daoTraceInsight, 149);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
    assert.equal(state.volume12?.daoTraceSourcesRecorded?.includes(ctrlMissing.id), false);
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.length ?? 0, 0);

    // Also test a formal source lacking world evidence
    const unrecordedFormal = VOLUME12_DAO_TRACE_REWARD_SOURCES.find(
      (s) => !state.volume12!.daoTraceSourcesRecorded!.includes(s.id)
    )!;
    assert.ok(unrecordedFormal);
    const resFormal = recordV12DaoTraceSource(state, unrecordedFormal.id);
    assert.equal(resFormal.ok, false);
    assert.equal(resFormal.granted, false);
    assert.equal(state.volume12?.daoTraceInsight, 149);
  });

  it('D-A-07: Rolls back Dao Trace, source voucher, and overflow ledger atomically if inventory add fails', () => {
    const state = createCorroboratedDaoState('DA-07', 149);
    state.exploration!.completedNodes.push('node_v12_test_da07_ok');
    const sourcesBefore = [...state.volume12!.daoTraceSourcesRecorded!];

    // Path A: itemAdder returns null
    const ctrlSpecA = makeControlledTestSpec('test_ctrl_da07_null_add', 3, 'node_v12_test_da07_ok');
    const resNull = testOnlySettleControlledV12DaoTraceSource(state, ctrlSpecA, {
      itemAdder: () => null,
    });
    assert.equal(resNull.ok, false);
    assert.equal(resNull.granted, false);
    assert.equal(state.volume12?.daoTraceInsight, 149);
    assert.deepEqual(state.volume12?.daoTraceSourcesRecorded, sourcesBefore);
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.length ?? 0, 0);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
    assert.equal(state.codex?.items.includes(VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID) ?? false, false);

    // Path B: itemAdder throws
    const ctrlSpecB = makeControlledTestSpec('test_ctrl_da07_throw_add', 3, 'node_v12_test_da07_ok');
    const resThrow = testOnlySettleControlledV12DaoTraceSource(state, ctrlSpecB, {
      itemAdder: () => {
        throw new Error('模拟背包写入崩溃');
      },
    });
    assert.equal(resThrow.ok, false);
    assert.equal(state.volume12?.daoTraceInsight, 149);
    assert.deepEqual(state.volume12?.daoTraceSourcesRecorded, sourcesBefore);
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.length ?? 0, 0);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);

    // Path C: real addItemToInventory fails due to frozen inventory array
    Object.freeze(state.inventory);
    const ctrlSpecC = makeControlledTestSpec('test_ctrl_da07_frozen_inv', 3, 'node_v12_test_da07_ok');
    const resFrozen = testOnlySettleControlledV12DaoTraceSource(state, ctrlSpecC);
    assert.equal(resFrozen.ok, false);
    assert.equal(state.volume12?.daoTraceInsight, 149);
    assert.deepEqual(state.volume12?.daoTraceSourcesRecorded, sourcesBefore);
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.length ?? 0, 0);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
  });

  it('D-A-08: Grants zero residue and rolls back if source ledger or overflow ledger write fails', () => {
    // 1. Frozen daoTraceSourcesRecorded
    const stateA = createCorroboratedDaoState('DA-08-A', 150);
    stateA.exploration!.completedNodes.push('node_v12_test_da08_a');
    Object.freeze(stateA.volume12!.daoTraceSourcesRecorded);
    const ctrlSpecA = makeControlledTestSpec('test_ctrl_da08_frozen_src', 4, 'node_v12_test_da08_a');

    const resA = testOnlySettleControlledV12DaoTraceSource(stateA, ctrlSpecA);
    assert.equal(resA.ok, false);
    assert.equal(resA.granted, false);
    assert.equal(getItemCount(stateA, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
    assert.equal(stateA.volume12?.daoTraceOverflowSourcesRecorded?.length ?? 0, 0);
    assert.equal(stateA.volume12?.daoTraceInsight, 150);

    // 2. Frozen daoTraceOverflowSourcesRecorded
    const stateB = createCorroboratedDaoState('DA-08-B', 150);
    stateB.exploration!.completedNodes.push('node_v12_test_da08_b');
    stateB.volume12!.daoTraceOverflowSourcesRecorded = [];
    Object.freeze(stateB.volume12!.daoTraceOverflowSourcesRecorded);
    const sourcesBeforeB = [...stateB.volume12!.daoTraceSourcesRecorded!];
    const ctrlSpecB = makeControlledTestSpec('test_ctrl_da08_frozen_ov', 4, 'node_v12_test_da08_b');

    const resB = testOnlySettleControlledV12DaoTraceSource(stateB, ctrlSpecB);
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
    const formalRecId = formalSpec.id;
    withOverflow.volume12!.daoTraceOverflowSourcesRecorded = [
      {
        sourceId: formalRecId,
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

  it('D-A-10: Produces identical Dao/Residue amounts across online and offline settlement paths', () => {
    const onlineState = createCorroboratedDaoState('DA-10-Online', 149);
    const offlineState = createCorroboratedDaoState('DA-10-Offline', 149);
    onlineState.exploration!.completedNodes.push('node_v12_test_da10');
    offlineState.exploration!.completedNodes.push('node_v12_test_da10');
    const ctrlSpec = makeControlledTestSpec('test_ctrl_da10_sync', 3, 'node_v12_test_da10');

    const resOn = testOnlySettleControlledV12DaoTraceSource(onlineState, ctrlSpec, {
      settledVia: 'online',
      now: TEST_NOW + 12_000,
    });
    const resOff = testOnlySettleControlledV12DaoTraceSource(offlineState, ctrlSpec, {
      settledVia: 'offline',
      now: TEST_NOW + 12_000,
    });

    assert.equal(resOn.ok, true);
    assert.equal(resOff.ok, true);
    assert.equal(resOn.delta, resOff.delta);
    assert.equal(resOn.total, resOff.total);
    assert.equal(resOn.overflowAmount, resOff.overflowAmount);
    assert.equal(resOn.residueGranted, resOff.residueGranted);
    assert.equal(onlineState.volume12?.daoTraceInsight, offlineState.volume12?.daoTraceInsight);
    assert.equal(
      getItemCount(onlineState, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID),
      getItemCount(offlineState, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID)
    );
    assert.equal(onlineState.volume12?.daoTraceOverflowSourcesRecorded?.[0].settledVia, 'online');
    assert.equal(offlineState.volume12?.daoTraceOverflowSourcesRecorded?.[0].settledVia, 'offline');
  });

  it('D-A-11: Repeated offline settlement & sync remain strictly idempotent with zero double-grant', () => {
    const state = createCorroboratedDaoState('DA-11-OfflineRepeat', 150);
    const formalSpec = VOLUME12_DAO_TRACE_REWARD_SOURCES.find((s) => s.amount >= 2)!;
    assert.ok(formalSpec);
    const formalRecId = formalSpec.id;
    state.volume12!.daoTraceOverflowSourcesRecorded = [
      {
        sourceId: formalRecId,
        overflowAmount: Math.min(2, formalSpec.amount),
        recordedAt: TEST_NOW + 500,
        settledVia: 'offline',
      },
    ];
    addItemToInventory(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID, 2);

    // Run repeated offline ticks & syncs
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

    assert.equal(state.volume12?.daoTraceInsight, 150);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 2);
    assert.equal(state.volume12?.daoTraceOverflowSourcesRecorded?.length, 1);
    assert.deepEqual(state.volume12?.daoTraceOverflowSourcesRecorded?.[0], {
      sourceId: formalRecId,
      overflowAmount: Math.min(2, formalSpec.amount),
      recordedAt: TEST_NOW + 500,
      settledVia: 'offline',
    });

    // Also verify repeated controlled offline call is idempotent
    state.exploration!.completedNodes.push('node_v12_test_da11');
    const ctrlSpec = makeControlledTestSpec('test_ctrl_da11_off', 4, 'node_v12_test_da11');
    const first = testOnlySettleControlledV12DaoTraceSource(state, ctrlSpec, {
      settledVia: 'offline',
      now: TEST_NOW + 300_000,
    });
    const second = testOnlySettleControlledV12DaoTraceSource(state, ctrlSpec, {
      settledVia: 'offline',
      now: TEST_NOW + 360_000,
    });
    assert.equal(first.ok, true);
    assert.equal(first.residueGranted, 4);
    assert.equal(second.ok, false);
    assert.equal(second.residueGranted, 0);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 6);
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
        { sourceId: 'dao_node_m02', overflowAmount: 1, recordedAt: 100, settledVia: 'online' }, // missing from recorded set
        { sourceId: validFormalId, overflowAmount: 0, recordedAt: 100, settledVia: 'online' },
        { sourceId: validFormalId, overflowAmount: -3, recordedAt: 100, settledVia: 'online' },
        { sourceId: validFormalId, overflowAmount: 0.5, recordedAt: 100, settledVia: 'online' },
        { sourceId: validFormalId, overflowAmount: Number.NaN, recordedAt: 100, settledVia: 'online' },
        { sourceId: validFormalId, overflowAmount: 999, recordedAt: 100, settledVia: 'online' }, // exceeds spec.amount (1)
        { sourceId: validFormalId, overflowAmount: 1, recordedAt: -5, settledVia: 'bad' }, // valid sourceId & amount; bad metadata normalized
        { sourceId: validFormalId, overflowAmount: 1, recordedAt: 200, settledVia: 'offline' }, // duplicate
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

    // End-to-end tampered save load & reconcile strips corrupted overflow ledger and keeps Dao Trace <= 150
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

    // Legacy VOLUME12_ITEMS remains exact 19 items; residue item lives in ITEMS via dedicated export
    assert.equal(Object.keys(VOLUME12_ITEMS).length, 19);
    assert.ok(VOLUME12_DAO_TRACE_OVERFLOW_ITEMS[VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID]);
    assert.ok(ITEMS[VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID]);
    assert.equal(ITEMS[VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID].sellPrice, 0);
    assert.equal(ITEMS[VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID].stackable, true);
  });

  it('D-A-14: Exposes zero reverse residue->Dao conversion and preserves real online/offline provenance propagation', () => {
    // 1. Zero crafting or research references converting residue back to Dao Trace or gating gear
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

    // 2. Direct overwrite remains closed and real online/offline combat settlement executes cleanly
    const onlineCheck = createBaseV12EnteredState('DA-14-OnlineReal');
    assert.equal(setV12DaoTraceInsight(onlineCheck, 150).ok, false);
    onlineCheck.currentMapId = 'xii_m01_wan_hun_ferry';
    const invRes = investigateExplorationNode(onlineCheck, 'node_v12_m01_ferry_anomaly', TEST_NOW + 5_000);
    assert.equal(invRes.ok, true, invRes.message);
    for (let i = 0; i < 40; i += 1) {
      advanceGame(onlineCheck, 0.5, { now: TEST_NOW + 5_500 + i * 500, rng: () => 0.5 });
    }
    assert.equal(onlineCheck.volume12?.daoTraceInsight, 1);

    // Offline tick via advanceGame & recordV12CombatVictory provenance sanity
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

    // Authority P0-P10 & endgame untouched sanity check
    assert.notEqual(onlineCheck.volume12?.authorityLevel, 'P10');
    assert.equal(onlineCheck.volume12?.endingReached, 'none');
  });
});
