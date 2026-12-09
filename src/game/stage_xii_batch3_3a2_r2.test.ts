import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_RESEARCH_MATERIAL_ACTIONS,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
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
  advanceV12AuthorityLevel,
  advanceV12ResearchTrack,
  attemptV12R29InternalBreakthrough,
  checkV12AltarAuthority,
  checkV12NextAuthorityUnlock,
  checkV12OperationAuthority,
  cloneVolume12State,
  enterVolume12,
  extractV12AuthorityEvidenceFromState,
  getV12ResearchActionStatus,
  reconcileV12AuthorityProgress,
  recordV12ResearchSource,
  resolveVerifiedV12AuthorityEvidence,
  syncVolume12Progress,
} from './systems/volume12System';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';
import { GameState, Volume12ResearchActionTransaction } from './types';

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

function installMockStorage(): void {
  const store = new Map<string, string>();
  const mock = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  } as Storage;
  (globalThis as { localStorage?: Storage }).localStorage = mock;
}

afterEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
});

function createV12ReadyActor(name = '研究实证测试者'): GameState {
  const state = createInitialGameState(name, { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.level = 300;
  state.spiritRoot.awakened = true;
  state.cultivationXp = 1e24;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  assert.equal(enterVolume12(state, 1000).ok, true);
  return state;
}

function grantActionMaterials(state: GameState, actionId: string, runs = 1): void {
  const action = VOLUME12_RESEARCH_MATERIAL_ACTIONS.find((a) => a.id === actionId);
  if (!action) throw new Error(`Unknown action ${actionId}`);
  for (let i = 0; i < runs; i += 1) {
    for (const cost of action.costItems) {
      addItemToInventory(state, cost.itemId, cost.count);
    }
  }
}

function setupP8WithP9NaturalSourcesOnly(state: GameState): void {
  testPrepareV12AuthorityEvidenceUpTo(state, 'P8');
  state.exploration.completedNodes.push(
    'node_v12_h01_gate_survey',
    'node_v12_h02_legion_roster',
    'node_v12_h03_transport_pipeline',
    'node_v12_h04_decode_revival_proof'
  );
  state.exploration.puzzles['puz_v12_netherworld_archive_decode'] = {
    puzzleId: 'puz_v12_netherworld_archive_decode',
    currentStage: 1,
    hintsUnlocked: 0,
    solved: true,
    attempts: 1,
    perfectClear: false,
  };
  state.quests['q_v12_h04_samsara_source'] = {
    questId: 'q_v12_h04_samsara_source',
    status: 'claimed',
    progress: [1],
  };
  state.defeatedBosses.push('v12_boss_netherworld_sovereign', 'v12_boss_ancestor_01_gaoyang');
  if (!state.codex) state.codex = { monsters: {}, items: [], techniques: [], pets: [] };
  state.codex.monsters['v12_boss_netherworld_sovereign'] = 1;
  state.codex.monsters['v12_boss_ancestor_01_gaoyang'] = 1;
  state.volume12!.ancestorsTracker['v12_boss_ancestor_01_gaoyang'] = {
    suppressedCount: 1,
    revivalObservedCount: 0,
    permanentlyTerminated: false,
  };
  for (const dsid of [
    'dao_node_h01',
    'dao_node_h02',
    'dao_node_h03',
    'dao_node_h04',
    'dao_puz_h04',
    'dao_boss_netherworld',
    'dao_quest_h04',
    'dao_boss_anc_01',
  ]) {
    if (!state.volume12!.daoTraceSourcesRecorded!.includes(dsid)) {
      state.volume12!.daoTraceSourcesRecorded!.push(dsid);
    }
  }
  state.volume12!.daoTraceInsight = 130;

  for (const rsid of [
    'res_pri_m05_illusion',
    'res_pri_m14_sampling',
    'res_pri_anlan_jidao',
    'res_rev_m06_duande',
    'res_rev_m11_cycle_audit',
    'res_rev_h01_gate',
    'res_rev_h03_pipeline',
    'res_rev_h04_decode',
    'res_rev_puz_netherworld',
    'res_rev_m20_circuit',
    'res_rev_q_ch6_03',
  ]) {
    recordV12ResearchSource(state, rsid);
  }
}

describe('Stage XII-BATCH3-3A2-R2: Active Research Transaction Proof & Anti-Forgery', () => {
  it('3A2-R2-01: Rejects standalone researchActionCounts without transaction receipts for verified progress & P9 unlock', () => {
    const state = createV12ReadyActor('无凭证研究计数拒绝');
    setupP8WithP9NaturalSourcesOnly(state);

    // Forge active research counts & raw researchProgress directly without running advanceV12ResearchTrack
    state.volume12!.researchActionCounts = {
      act_res_pri_l1_analysis: 6,
      act_res_pri_l2_analysis: 5,
      act_res_rev_seal_analysis: 1,
    };
    state.volume12!.researchProgress = {
      consciousnessPct: 100,
      primordialPct: 90,
      revivalPct: 85,
    };
    state.v12ResearchTransactions = [];

    const verified = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
    assert.equal(verified.verifiedActionCounts['act_res_pri_l1_analysis'] ?? 0, 0);
    assert.equal(verified.verifiedActionCounts['act_res_pri_l2_analysis'] ?? 0, 0);
    assert.equal(verified.verifiedActionCounts['act_res_rev_seal_analysis'] ?? 0, 0);
    assert.equal(verified.verifiedResearchTransactions.length, 0);
    // Primordial natural cap is 20%; Revival natural cap is 75%; Consciousness natural cap is 85%
    assert.equal(verified.verifiedResearchProgress.primordialPct, 20);
    assert.equal(verified.verifiedResearchProgress.revivalPct, 75);
    assert.equal(verified.verifiedResearchProgress.consciousnessPct, 85);

    const statusL1 = getV12ResearchActionStatus(state, 'act_res_pri_l1_analysis');
    assert.ok(statusL1);
    assert.equal(statusL1.usedRuns, 0);
    assert.equal(statusL1.remainingRuns, 6);

    const p9Check = checkV12NextAuthorityUnlock(state);
    assert.equal(p9Check.canAdvance, false);
    assert.equal(advanceV12AuthorityLevel(state).advanced, false);
    assert.equal(state.volume12!.authorityLevel, 'P8');
  });

  it('3A2-R2-02: Real advanceV12ResearchTrack deducts materials, mints unique tx receipt & raises verified counts/progress', () => {
    const state = createV12ReadyActor('合法耗材交易生成');
    setupP8WithP9NaturalSourcesOnly(state);

    grantActionMaterials(state, 'act_res_pri_l1_analysis', 2);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l1_fragment'), 6);

    const r1 = advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis');
    assert.equal(r1.ok, true);
    assert.equal(r1.delta, 5);
    assert.equal(r1.value, 25);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l1_fragment'), 3);
    assert.equal(state.codex?.items.includes('mat_v12_primordial_l1_fragment'), true);

    const r2 = advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis');
    assert.equal(r2.ok, true);
    assert.equal(r2.delta, 5);
    assert.equal(r2.value, 30);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l1_fragment'), 0);

    const txs = state.v12ResearchTransactions ?? [];
    assert.equal(txs.length, 2);
    assert.notEqual(txs[0].txId, txs[1].txId);
    assert.equal(txs[0].runIndex, 1);
    assert.equal(txs[0].beforePct, 20);
    assert.equal(txs[0].afterPct, 25);
    assert.equal(txs[0].pctDelta, 5);
    assert.equal(txs[0].deductedItems[0].itemId, 'mat_v12_primordial_l1_fragment');
    assert.equal(txs[0].deductedItems[0].beforeQty, 6);
    assert.equal(txs[0].deductedItems[0].afterQty, 3);
    assert.equal(txs[0].deductedItems[0].count, 3);
    assert.equal(txs[1].runIndex, 2);
    assert.equal(txs[1].beforePct, 25);
    assert.equal(txs[1].afterPct, 30);
    assert.equal(txs[1].executionSource, 'advanceV12ResearchTrack');

    const verified = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
    assert.equal(verified.verifiedActionCounts['act_res_pri_l1_analysis'], 2);
    assert.equal(verified.verifiedResearchProgress.primordialPct, 30);
    assert.equal(state.volume12!.researchActionCounts?.['act_res_pri_l1_analysis'], 2);
  });

  it('3A2-R2-03: Insufficient materials fail cleanly without inventory loss or phantom transaction receipt', () => {
    const state = createV12ReadyActor('材料不足拒绝与保底');
    setupP8WithP9NaturalSourcesOnly(state);

    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 2); // Needs 3
    const beforeCount = getItemCount(state, 'mat_v12_primordial_l1_fragment');
    const beforePct = state.volume12!.researchProgress!.primordialPct;
    const beforeTxs = (state.v12ResearchTransactions ?? []).length;

    const failRes = advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis');
    assert.equal(failRes.ok, false);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l1_fragment'), beforeCount);
    assert.equal(state.volume12!.researchProgress!.primordialPct, beforePct);
    assert.equal((state.v12ResearchTransactions ?? []).length, beforeTxs);
    assert.equal(state.volume12!.researchActionCounts?.['act_res_pri_l1_analysis'] ?? 0, 0);
  });

  it('3A2-R2-04: Enforces prerequisite/cap/post-deduction atomicity & full rollback without material leakage', () => {
    const state = createV12ReadyActor('原子回滚与前置门禁');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P0');
    grantActionMaterials(state, 'act_res_pri_l1_analysis', 2);

    // 1. Fails authority gate cleanly (needs P1) without deducting items
    const authFail = advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis');
    assert.equal(authFail.ok, false);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l1_fragment'), 6);
    assert.equal((state.v12ResearchTransactions ?? []).length, 0);

    // 2. Promote to P8 and prepare P9 natural sources, but test L2 deep synthesis minTrackPct gate (needs 85%)
    setupP8WithP9NaturalSourcesOnly(state);
    grantActionMaterials(state, 'act_res_pri_l2_deep_synthesis', 1); // Needs 4 L2 samples
    const trackGateFail = advanceV12ResearchTrack(state, 'act_res_pri_l2_deep_synthesis');
    assert.equal(trackGateFail.ok, false);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l2_sample'), 4);
    assert.equal((state.v12ResearchTransactions ?? []).length, 0);

    // 3. Test rollback when pre-existing forged/corrupted researchActionCounts mismatches real runIndex, or post-check fails:
    // Corrupt state so inventory has fractional/negative stack edge that still reads >=3 via malformed extra entry
    state.inventory.push({
      uid: 'corrupt_neg_stack',
      itemId: 'mat_v12_primordial_l1_fragment',
      quantity: -10,
      rarity: 'common',
      enhanceLevel: 0,
      locked: false,
      affixes: [],
    });
    const invBefore = state.inventory.map((i) => ({ itemId: i.itemId, quantity: i.quantity }));
    // removeItemFromInventory will observe exact beforeQty vs afterQty; if deduction discrepancy occurs, rollback restores exact inventory
    const resCorrupt = advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis');
    assert.equal(resCorrupt.ok, false);
    assert.deepEqual(
      state.inventory.map((i) => ({ itemId: i.itemId, quantity: i.quantity })),
      invBefore
    );
    assert.equal((state.v12ResearchTransactions ?? []).length, 0);
  });

  it('3A2-R2-05: Rejects forged transactions without material/codex/authority/pct provenance & prunes them on reconcile', () => {
    const state = createV12ReadyActor('伪造交易凭证全面拦截');
    setupP8WithP9NaturalSourcesOnly(state);

    const forgedList: Volume12ResearchActionTransaction[] = [
      // Forged: codex does NOT have mat_v12_primordial_l1_fragment
      {
        txId: 'forged_no_codex',
        actionId: 'act_res_pri_l1_analysis',
        runIndex: 1,
        track: 'primordial',
        beforePct: 20,
        afterPct: 25,
        pctDelta: 5,
        deductedItems: [{ itemId: 'mat_v12_primordial_l1_fragment', count: 3, beforeQty: 3, afterQty: 0 }],
        timestamp: 2000,
        authorityLevelAtExecution: 'P8',
        executionSource: 'advanceV12ResearchTrack',
      },
      // Forged: wrong executionSource even after codex populated
      {
        txId: 'forged_wrong_source',
        actionId: 'act_res_rev_seal_analysis',
        runIndex: 1,
        track: 'revival',
        beforePct: 75,
        afterPct: 85,
        pctDelta: 10,
        deductedItems: [{ itemId: 'item_v12_netherworld_broken_seal', count: 1, beforeQty: 1, afterQty: 0 }],
        timestamp: 2100,
        authorityLevelAtExecution: 'P8',
        executionSource: 'external_spoof' as unknown as 'advanceV12ResearchTrack',
      },
      // Forged: authority at execution too low (P0 < P5)
      {
        txId: 'forged_low_auth',
        actionId: 'act_res_rev_seal_analysis',
        runIndex: 1,
        track: 'revival',
        beforePct: 75,
        afterPct: 85,
        pctDelta: 10,
        deductedItems: [{ itemId: 'item_v12_netherworld_broken_seal', count: 1, beforeQty: 1, afterQty: 0 }],
        timestamp: 2200,
        authorityLevelAtExecution: 'P0',
        executionSource: 'advanceV12ResearchTrack',
      },
      // Forged: qty mismatch (beforeQty 5 - afterQty 4 != 3)
      {
        txId: 'forged_qty_mismatch',
        actionId: 'act_res_pri_l1_analysis',
        runIndex: 1,
        track: 'primordial',
        beforePct: 20,
        afterPct: 25,
        pctDelta: 5,
        deductedItems: [{ itemId: 'mat_v12_primordial_l1_fragment', count: 3, beforeQty: 5, afterQty: 4 }],
        timestamp: 2300,
        authorityLevelAtExecution: 'P8',
        executionSource: 'advanceV12ResearchTrack',
      },
    ];
    state.v12ResearchTransactions = forgedList;
    state.codex!.items.push('item_v12_netherworld_broken_seal');

    const verifiedBefore = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
    assert.equal(verifiedBefore.verifiedResearchTransactions.length, 0);
    assert.equal(verifiedBefore.verifiedActionCounts['act_res_pri_l1_analysis'] ?? 0, 0);
    assert.equal(verifiedBefore.verifiedActionCounts['act_res_rev_seal_analysis'] ?? 0, 0);

    // No external completion claims accepted by advanceV12ResearchTrack (takes only (state, actionId))
    assert.equal(advanceV12ResearchTrack.length, 2);

    reconcileV12AuthorityProgress(state);
    assert.equal((state.v12ResearchTransactions ?? []).length, 0);
    assert.equal(state.volume12!.researchActionCounts?.['act_res_pri_l1_analysis'] ?? 0, 0);
  });

  it('3A2-R2-06: Deduplicates duplicate txId and duplicate (actionId, runIndex) without double-counting', () => {
    const state = createV12ReadyActor('重复凭证去重检验');
    setupP8WithP9NaturalSourcesOnly(state);

    grantActionMaterials(state, 'act_res_pri_l1_analysis', 1);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
    const legitTx = { ...state.v12ResearchTransactions![0] };

    // Clone exact duplicate txId AND a second txId sharing (actionId, runIndex: 1)
    state.v12ResearchTransactions!.push(
      { ...legitTx },
      { ...legitTx, txId: `${legitTx.txId}_dup_run1`, timestamp: legitTx.timestamp + 10 }
    );

    const verified = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
    assert.equal(verified.verifiedResearchTransactions.length, 1);
    assert.equal(verified.verifiedActionCounts['act_res_pri_l1_analysis'], 1);
    assert.equal(verified.verifiedResearchProgress.primordialPct, 25);

    reconcileV12AuthorityProgress(state);
    assert.equal(state.v12ResearchTransactions!.length, 1);
    assert.equal(state.volume12!.researchActionCounts?.['act_res_pri_l1_analysis'], 1);
  });

  it('3A2-R2-07: Deleting v12ResearchTransactions zeros verified counts & calibrates researchActionCounts on reconcile/clone', () => {
    const state = createV12ReadyActor('删凭证留计数防绕过');
    setupP8WithP9NaturalSourcesOnly(state);
    grantActionMaterials(state, 'act_res_rev_seal_analysis', 1);
    grantActionMaterials(state, 'act_res_pri_l1_analysis', 6);
    grantActionMaterials(state, 'act_res_pri_l2_analysis', 3);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_seal_analysis').ok, true);
    for (let i = 0; i < 6; i += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
    for (let i = 0; i < 3; i += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis').ok, true);

    assert.equal(state.volume12!.authorityLevel, 'P8');
    assert.equal(resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state)).verifiedActionCounts['act_res_pri_l2_analysis'], 3);

    // Tamper: wipe transactions while retaining researchActionCounts & high pct
    state.v12ResearchTransactions = [];

    const verifiedAfterDelete = resolveVerifiedV12AuthorityEvidence(
      extractV12AuthorityEvidenceFromState(state)
    );
    assert.equal(verifiedAfterDelete.verifiedActionCounts['act_res_pri_l1_analysis'] ?? 0, 0);
    assert.equal(verifiedAfterDelete.verifiedActionCounts['act_res_pri_l2_analysis'] ?? 0, 0);
    assert.equal(verifiedAfterDelete.verifiedActionCounts['act_res_rev_seal_analysis'] ?? 0, 0);
    assert.equal(verifiedAfterDelete.verifiedResearchProgress.primordialPct, 20);
    assert.equal(checkV12NextAuthorityUnlock(state).canAdvance, false);

    // Clone & reconcile must both strip unverified researchActionCounts to 0
    const cloned = cloneVolume12State(state.volume12!, extractV12AuthorityEvidenceFromState(state));
    assert.equal(cloned.researchActionCounts?.['act_res_pri_l1_analysis'] ?? 0, 0);

    reconcileV12AuthorityProgress(state);
    assert.equal(state.volume12!.researchActionCounts?.['act_res_pri_l1_analysis'] ?? 0, 0);
    assert.equal(
      resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state))
        .verifiedResearchProgress.primordialPct,
      20
    );
    assert.equal(state.volume12!.authorityLevel, 'P8');
  });

  it('3A2-R2-08: Tampering researchActionCounts upward or downward cannot inflate limit or allow extra runs beyond maxRuns', () => {
    const state = createV12ReadyActor('计数调高调低双防绕过');
    setupP8WithP9NaturalSourcesOnly(state);

    grantActionMaterials(state, 'act_res_pri_l1_analysis', 6);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);

    // 1. Inflate count from 2 -> 6 while leaving only 2 tx receipts
    state.volume12!.researchActionCounts!['act_res_pri_l1_analysis'] = 6;
    const inflatedVerified = resolveVerifiedV12AuthorityEvidence(
      extractV12AuthorityEvidenceFromState(state)
    );
    assert.equal(inflatedVerified.verifiedActionCounts['act_res_pri_l1_analysis'], 2);
    assert.equal(inflatedVerified.verifiedResearchProgress.primordialPct, 30);

    reconcileV12AuthorityProgress(state);
    assert.equal(state.volume12!.researchActionCounts!['act_res_pri_l1_analysis'], 2);

    // 2. Deflate count from 2 -> 0 while keeping 2 tx receipts; then try to run remaining 4 + 1 extra
    state.volume12!.researchActionCounts!['act_res_pri_l1_analysis'] = 0;
    const deflatedVerified = resolveVerifiedV12AuthorityEvidence(
      extractV12AuthorityEvidenceFromState(state)
    );
    assert.equal(deflatedVerified.verifiedActionCounts['act_res_pri_l1_analysis'], 2);

    // Running remaining 4 valid times advances runIndex 3..6 cleanly; 7th attempt MUST fail (maxRuns=6)
    for (let i = 0; i < 4; i += 1) {
      assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
    }
    grantActionMaterials(state, 'act_res_pri_l1_analysis', 1);
    const overCap = advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis');
    assert.equal(overCap.ok, false);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l1_fragment'), 3);
    assert.equal(
      state.v12ResearchTransactions!.filter((tx) => tx.actionId === 'act_res_pri_l1_analysis').length,
      6
    );
  });

  it('3A2-R2-09: Preserves verified active transactions & rejects count-only tampering across JSON, WDCS1, 6-slot & Mod OFF->ON', () => {
    installMockStorage();
    const state = createV12ReadyActor('多介质全链路持久化');
    setupP8WithP9NaturalSourcesOnly(state);

    grantActionMaterials(state, 'act_res_rev_seal_analysis', 1);
    grantActionMaterials(state, 'act_res_pri_l1_analysis', 6);
    grantActionMaterials(state, 'act_res_pri_l2_analysis', 5);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_seal_analysis').ok, true);
    for (let i = 0; i < 6; i += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
    for (let i = 0; i < 5; i += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis').ok, true);
    assert.equal(state.volume12!.authorityLevel, 'P9');
    const originalTxIds = (state.v12ResearchTransactions ?? []).map((tx) => tx.txId);
    assert.equal(originalTxIds.length, 12);

    // 1. JSON save -> parse roundtrip
    const parsedJson = parseSaveJson(serializeGameStateToJson(state), Date.now());
    if (!parsedJson) throw new Error('Expected parsedJson not null');
    assert.equal(parsedJson.v12ResearchTransactions?.length, 12);
    assert.equal(parsedJson.volume12?.authorityLevel, 'P9');
    assert.equal(
      resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(parsedJson))
        .verifiedActionCounts['act_res_pri_l2_analysis'],
      5
    );

    // 2. WDCS1 encrypted roundtrip
    const token = exportEncryptedSave(parsedJson, Date.now());
    const imp = importEncryptedSave(token, Date.now());
    assert.equal(imp.ok, true);
    if (!imp.ok) throw new Error('Expected WDCS1 import ok');
    assert.equal(imp.state.v12ResearchTransactions?.length, 12);
    assert.equal(imp.state.volume12?.authorityLevel, 'P9');

    // 3. 6-slot roundtrip
    assert.equal(trySaveGameToSlot('slot_2', imp.state, { now: Date.now() }).ok, true);
    const loaded = loadSaveSlot('slot_2', Date.now());
    assert.equal(loaded.ok, true);
    if (!loaded.ok) throw new Error('Expected slot_2 load ok');
    const slotState = loaded.state as GameState;
    assert.equal(slotState.v12ResearchTransactions?.length, 12);
    assert.equal(slotState.volume12?.authorityLevel, 'P9');

    // 4. Mod OFF -> archive & remove live ledger -> Mod ON -> restore ledger faithfully
    assert.equal(toggleModPack(slotState, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(slotState.v12ResearchTransactions, undefined);
    assert.equal(slotState.modSaves['perfect_zhetian']?.v12ResearchTransactions?.length, 12);

    assert.equal(toggleModPack(slotState, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    const restoredTxs: Volume12ResearchActionTransaction[] =
      (slotState as GameState).v12ResearchTransactions ?? [];
    assert.equal(restoredTxs.length, 12);
    assert.deepEqual(
      restoredTxs.map((tx) => tx.txId),
      originalTxIds
    );
    assert.equal(slotState.volume12?.authorityLevel, 'P9');

    // 5. Reject count-only JSON tamper (P8 save claiming P9 counts without transactions)
    const p8State = createV12ReadyActor('篡改JSON拒绝');
    setupP8WithP9NaturalSourcesOnly(p8State);
    const rawTampered = JSON.parse(serializeGameStateToJson(p8State));
    rawTampered.volume12.researchActionCounts = {
      act_res_pri_l1_analysis: 6,
      act_res_pri_l2_analysis: 5,
      act_res_rev_seal_analysis: 1,
    };
    rawTampered.volume12.researchProgress = {
      consciousnessPct: 85,
      primordialPct: 90,
      revivalPct: 85,
    };
    rawTampered.v12ResearchTransactions = [];
    const parsedTampered = parseSaveJson(JSON.stringify(rawTampered), Date.now());
    if (!parsedTampered) throw new Error('Expected parsedTampered not null');
    assert.equal(parsedTampered.volume12?.researchActionCounts?.['act_res_pri_l1_analysis'] ?? 0, 0);
    assert.equal(checkV12NextAuthorityUnlock(parsedTampered).canAdvance, false);
    assert.equal(parsedTampered.volume12?.authorityLevel, 'P8');
  });

  it('3A2-R2-10: Legacy saves (Schema 9 & pre-3A2-R2 unverified researchActionCounts) reject raw count inflation without 100% auto-fill', () => {
    const schema9State = createV12ReadyActor('Schema9兼容性检查');
    setupP8WithP9NaturalSourcesOnly(schema9State);
    // Simulate Schema 9 legacy save (only natural corroborated research, no v12ResearchTransactions field)
    schema9State.modSaves['perfect_zhetian']!.schemaVersion = 9;
    delete schema9State.v12ResearchTransactions;
    schema9State.volume12!.researchActionCounts = {
      act_res_pri_l1_analysis: 6,
      act_res_pri_l2_analysis: 5,
      act_res_rev_seal_analysis: 1,
    };
    const rawSchema9 = JSON.parse(serializeGameStateToJson(schema9State));
    rawSchema9.modSaves['perfect_zhetian'].schemaVersion = 9;
    delete rawSchema9.v12ResearchTransactions;

    const migratedSchema9 = parseSaveJson(JSON.stringify(rawSchema9), Date.now());
    if (!migratedSchema9) throw new Error('Expected migratedSchema9 not null');
    assert.equal(
      migratedSchema9.modSaves['perfect_zhetian']?.schemaVersion,
      CURRENT_MOD_SCHEMA_VERSION
    );
    assert.equal(migratedSchema9.volume12?.authorityLevel, 'P8');
    // Unverified raw counts do NOT convert into fake transactions or unlock P9
    assert.equal(migratedSchema9.v12ResearchTransactions?.length ?? 0, 0);
    assert.equal(migratedSchema9.volume12?.researchActionCounts?.['act_res_pri_l1_analysis'] ?? 0, 0);
    assert.equal(checkV12NextAuthorityUnlock(migratedSchema9).canAdvance, false);
    // Corroborated natural research remains intact & never auto-fills 100%
    assert.equal(migratedSchema9.volume12?.researchProgress?.consciousnessPct, 85);
    assert.equal(migratedSchema9.volume12?.researchProgress?.primordialPct, 20);
    assert.equal(migratedSchema9.volume12?.researchProgress?.revivalPct, 75);
    assert.ok((migratedSchema9.volume12?.researchProgress?.primordialPct ?? 0) < 100);
  });

  it('3A2-R2-11: Executes full P0 -> P10 progression & R29 deep breakthroughs with all 6 active research actions backed by real tx', () => {
    const state = createV12ReadyActor('全6类主动研究P0到P10通关');
    setupP8WithP9NaturalSourcesOnly(state);

    // Run all 3 P9 active research actions legitimately (automatically promotes P8 -> P9 on completion)
    grantActionMaterials(state, 'act_res_rev_seal_analysis', 1);
    grantActionMaterials(state, 'act_res_pri_l1_analysis', 6);
    grantActionMaterials(state, 'act_res_pri_l2_analysis', 5);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_seal_analysis').ok, true);
    for (let i = 0; i < 6; i += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
    for (let i = 0; i < 5; i += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis').ok, true);

    assert.equal(state.volume12!.authorityLevel, 'P9');

    // Add P10 world & ancestor evidence cleanly, then run all 3 P10 active research actions
    testPrepareV12AuthorityEvidenceUpTo(state, 'P10');
    assert.equal(state.volume12!.authorityLevel, 'P10');

    const verified = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
    assert.equal(verified.verifiedActionCounts['act_res_pri_l1_analysis'], 6);
    assert.equal(verified.verifiedActionCounts['act_res_pri_l2_analysis'], 5);
    assert.equal(verified.verifiedActionCounts['act_res_rev_seal_analysis'], 1);
    assert.equal(verified.verifiedActionCounts['act_res_pri_l2_deep_synthesis'], 2);
    assert.equal(verified.verifiedActionCounts['act_res_rev_final_cut'], 1);
    assert.equal(verified.verifiedActionCounts['act_res_con_final_synthesis'], 1);
    assert.equal(verified.verifiedResearchTransactions.length, 16);
    assert.equal(verified.verifiedResearchProgress.consciousnessPct, 100);
    assert.equal(verified.verifiedResearchProgress.primordialPct, 100);
    assert.equal(verified.verifiedResearchProgress.revivalPct, 100);

    // Check UI status & authority operations
    const conFinalStatus = getV12ResearchActionStatus(state, 'act_res_con_final_synthesis');
    assert.ok(conFinalStatus);
    assert.equal(conFinalStatus.usedRuns, 1);
    assert.equal(checkV12AltarAuthority(state).ok, true);
    assert.equal(checkV12OperationAuthority(state, 'altar_final').ok, true);

    state.unlockedMaps.push(...VOLUME12_ALL_MAP_IDS);
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 500);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 500);
    for (let step = 0; step < 14; step += 1) {
      assert.equal(attemptV12R29InternalBreakthrough(state, 5000 + step).ok, true);
    }
    assert.equal(state.volume12?.r29StageId, 'r29_jidao_deep');
  });

  it('3A2-R2-12: Truncates non-contiguous or corrupted transaction tail while preserving valid prefix & cross-volume isolation', () => {
    const state = createV12ReadyActor('断链截断与跨卷隔离');
    setupP8WithP9NaturalSourcesOnly(state);

    grantActionMaterials(state, 'act_res_pri_l1_analysis', 2);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true); // run 1
    assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true); // run 2

    const run2 = state.v12ResearchTransactions![1];
    // Inject a gap / corrupted run 4 without run 3
    state.v12ResearchTransactions!.push({
      ...run2,
      txId: 'forged_gap_run4',
      runIndex: 4,
      beforePct: 35,
      afterPct: 40,
      timestamp: run2.timestamp + 100,
    });

    const verified = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
    assert.equal(verified.verifiedResearchTransactions.length, 2);
    assert.equal(verified.verifiedActionCounts['act_res_pri_l1_analysis'], 2);
    assert.equal(verified.verifiedResearchProgress.primordialPct, 30);

    syncVolume12Progress(state);
    assert.equal(state.v12ResearchTransactions!.length, 2);
    assert.equal(state.realmIndex, 29);

    // Non-V12 character clean check
    const r28 = createInitialGameState('非十二卷角色', { now: Date.now() });
    r28.realmIndex = 28;
    syncVolume12Progress(r28);
    assert.equal(r28.v12ResearchTransactions?.length ?? 0, 0);
    assert.equal(r28.realmIndex, 28);
  });
});
