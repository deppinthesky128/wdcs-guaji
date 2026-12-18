import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_AUTHORITY_LEVELS,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_SAGE_MARK_EVIDENCE_SPECS,
  VOLUME12_SAGE_MARK_LABELS,
  VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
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
import {
  advanceV12AuthorityLevel,
  advanceV12ResearchTrack,
  attemptV12R29InternalBreakthrough,
  checkV12AltarAuthority,
  checkV12NextAuthorityUnlock,
  checkV12OperationAuthority,
  checkV12R29InternalBreakthrough,
  cloneVolume12State,
  enterVolume12,
  evaluateV12PanelMultipliers,
  extractV12AuthorityEvidenceFromState,
  getV12ResearchActionStatus,
  reconcileV12AuthorityProgress,
  recordV12CombatVictory,
  recordV12DaoTraceSource,
  recordV12ResearchSource,
  resolveVerifiedV12AuthorityEvidence,
  setV12AuthorityLevel,
  syncVolume12Progress,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
  testSetV12DaoTraceInsight,
  testSetV12ResearchTrackProgress,
} from './testHelpers/v12TestHelpers';
import { GameState, ItemRarity } from './types';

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

function createV12ReadyActor(name = '反伪造测试者'): GameState {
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

function equipV12HighTierGear(state: GameState): void {
  const makeItem = (slot: string, itemId: string) => ({
    uid: `uid_${slot}_${itemId}`,
    itemId,
    quantity: 1,
    rarity: 'primordial' as ItemRarity,
    enhanceLevel: 12,
    locked: false,
    affixes: Array.from({ length: 4 }, (_, i) => ({
      id: `af_${slot}_${i}`,
      stat: 'atk' as const,
      value: 1e18,
      label: `测试词缀${i + 1}`,
    })),
  });
  state.equipment.weapon = makeItem('weapon', 'eq_v12_t3_jidao_origin_sword');
  state.equipment.top = makeItem('top', 'eq_v12_t3_ancestor_crown_armor');
  const d = computeDerivedStats(state);
  state.currentHp = d.maxHp;
  state.currentQi = d.maxQi;
}

function verifyFromState(state: GameState) {
  return resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
}

describe('Stage XII-BATCH3-3A2-R1: P0-P10 Authority Evidence Authenticity & Anti-Forgery Hardening', () => {
  it('3A2-R1-01: Blocks forged tenFiendsDefeated & uncorroborated recordV12CombatVictory; accepts real online & offline combat kills', () => {
    const state = createV12ReadyActor('十凶证据校验');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P3');
    // Pre-complete Ch5 buffer node & Anlan P1 in world so ONLY Ten Fiends remain missing for P4
    state.exploration.completedNodes.push(
      'node_v12_m14_isolation_sampling',
      'node_v12_m15_fiend_dao_analysis'
    );
    state.defeatedBosses.push('v12_boss_anlan_xiandi');
    grantPlotFlag(state, 'flag_v12_anlan_p1_defeated');
    state.volume12!.anlanState.xiandiDefeated = true;
    for (const sid of ['dao_node_m14', 'dao_node_m15', 'dao_boss_anlan_p1']) {
      recordV12DaoTraceSource(state, sid);
    }

    // 1. Forging all 10 Ten Fiend IDs in Volume12State without defeatedBosses yields ZERO verified kills
    state.volume12!.tenFiendsDefeated = [...VOLUME12_TEN_FIEND_IDS];
    assert.equal(verifyFromState(state).verifiedTenFiends.length, 0);
    assert.equal(checkV12NextAuthorityUnlock(state).canAdvance, false);
    assert.equal(advanceV12AuthorityLevel(state).advanced, false);
    assert.equal(state.volume12?.authorityLevel, 'P3');

    // 2. Standalone spoofed recordV12CombatVictory without state.defeatedBosses is rejected
    recordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[0]);
    assert.equal(
      state.volume12!.daoTraceSourcesRecorded?.includes('dao_boss_fiend_01') ?? false,
      false
    );
    assert.equal(verifyFromState(state).verifiedTenFiends.length, 0);

    // 3. Real online combatSystem victory on Fiend 01 writes defeatedBosses AND verifies Fiend 01
    state.volume12!.r29InternalTier = 6;
    state.volume12!.r29StageId = 'r29_half_jidao_6';
    equipV12HighTierGear(state);
    state.unlockedMaps.push(
      'xii_m14_ominous_infection_plain',
      'xii_m15_ten_fiends_corruption_domain'
    );
    assert.equal(
      startCombatActivity(state, 'xii_m14_ominous_infection_plain', VOLUME12_TEN_FIEND_IDS[0], false)
        .ok,
      true
    );
    let onlineKilled = false;
    for (let t = 0; t < 300 && !onlineKilled; t += 1) {
      if (tickCombat(state, 0.5, () => 0.5).killed) onlineKilled = true;
    }
    assert.equal(onlineKilled, true);
    assert.ok(state.defeatedBosses.includes(VOLUME12_TEN_FIEND_IDS[0]));

    // 4. Real offline offlineSystem victory on Fiend 02 writes defeatedBosses AND verifies Fiend 02
    assert.equal(
      startCombatActivity(state, 'xii_m14_ominous_infection_plain', VOLUME12_TEN_FIEND_IDS[1], false)
        .ok,
      true
    );
    const offReport = calculateAndApplyOfflineProgress(state, 120, { now: Date.now(), rng: () => 0.5 });
    assert.equal(offReport?.kills, 1);
    assert.ok(state.defeatedBosses.includes(VOLUME12_TEN_FIEND_IDS[1]));

    // Only Fiend 01 & Fiend 02 count toward verified tenFiendsDefeated (forged Fiends 03..10 do not!)
    assert.deepEqual(verifyFromState(state).verifiedTenFiends, [
      VOLUME12_TEN_FIEND_IDS[0],
      VOLUME12_TEN_FIEND_IDS[1],
    ]);
    assert.equal(checkV12NextAuthorityUnlock(state).canAdvance, false);

    // Real combat for Fiends 03..06 -> P4 unlocks cleanly
    for (let i = 2; i < 6; i += 1) {
      testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[i]);
    }
    assert.equal(state.volume12?.authorityLevel, 'P4');
  });

  it('3A2-R1-02: Blocks forged ancestorsTracker.suppressedCount & invalid ancestor IDs without defeatedBosses', () => {
    const state = createV12ReadyActor('十祖证据校验');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P8');
    // Prepare Netherworld & research prereqs for P9 without any Ancestor kill in defeatedBosses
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
    state.defeatedBosses.push('v12_boss_netherworld_sovereign');
    state.quests['q_v12_h04_samsara_source'] = {
      questId: 'q_v12_h04_samsara_source',
      status: 'claimed',
      progress: [1],
    };
    state.quests['q_v12_ch6_05_severed_vein_survey'] = {
      questId: 'q_v12_ch6_05_severed_vein_survey',
      status: 'claimed',
      progress: [1],
    };
    for (const sid of [
      'dao_node_m20_dissect',
      'dao_quest_ch6_05',
    ]) {
      recordV12DaoTraceSource(state, sid);
    }
    for (const rSid of [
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
      recordV12ResearchSource(state, rSid);
    }
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 18);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 10);
    addItemToInventory(state, 'item_v12_netherworld_broken_seal', 1);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_seal_analysis').ok, true);
    for (let i = 0; i < 6; i += 1) {
      assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
    }
    for (let i = 0; i < 5; i += 1) {
      assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis').ok, true);
    }

    // Forge all 10 ancestors in ancestorsTracker + bogus key WITHOUT defeatedBosses
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      state.volume12!.ancestorsTracker[aid] = {
        suppressedCount: 3,
        revivalObservedCount: 2,
        permanentlyTerminated: false,
      };
    }
    state.volume12!.ancestorsTracker['v12_boss_fake_ancestor_99'] = {
      suppressedCount: 5,
      revivalObservedCount: 0,
      permanentlyTerminated: true,
    };

    assert.equal(verifyFromState(state).verifiedSuppressedAncestors.length, 0);
    assert.equal(advanceV12AuthorityLevel(state).advanced, false);
    assert.equal(state.volume12?.authorityLevel, 'P8');

    reconcileV12AuthorityProgress(state);
    assert.equal(state.volume12?.ancestorsTracker['v12_boss_fake_ancestor_99'], undefined);

    // Real defeat of Ancestor 01 now yields verified suppression 1 -> P9 unlocks
    testRecordV12CombatVictory(state, VOLUME12_ANCESTOR_BOSS_IDS[0]);
    assert.equal(state.volume12?.authorityLevel, 'P9');
  });

  it('3A2-R1-03: Enforces strict 3-state separation on Ancestors (suppressed vs revivalObserved vs permanentlyTerminated)', () => {
    const state = createV12ReadyActor('十祖三态隔离');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P8');
    const anc0 = VOLUME12_ANCESTOR_BOSS_IDS[0];
    const anc1 = VOLUME12_ANCESTOR_BOSS_IDS[1];

    // Forging revivalObservedCount > suppressedCount & permanentlyTerminated=true without altar origin shatter
    state.defeatedBosses.push(anc0);
    state.volume12!.ancestorsTracker[anc0] = {
      suppressedCount: 1,
      revivalObservedCount: 99,
      permanentlyTerminated: true,
    };
    // Un-defeated anc1 with forged revival + termination
    state.volume12!.ancestorsTracker[anc1] = {
      suppressedCount: 0,
      revivalObservedCount: 5,
      permanentlyTerminated: true,
    };

    const evCtx = {
      plotFlags: state.lore.plotFlags,
      defeatedBosses: state.defeatedBosses,
      completedNodes: state.exploration.completedNodes,
      solvedPuzzleIds: Object.keys(state.exploration.puzzles),
      claimedQuestIds: Object.keys(state.quests),
    };
    const sanitized = cloneVolume12State(state.volume12, evCtx);
    assert.equal(sanitized?.ancestorsTracker[anc0]?.suppressedCount, 1);
    // IMPL-C: 旧版 revivalObservedCount 仅迁移为 legacy 统计，真实复生观察次数为 0
    assert.equal(sanitized?.ancestorsTracker[anc0]?.revivalObservedCount, 0);
    assert.equal(sanitized?.ancestorsTracker[anc0]?.legacyRevivalObservedCount, 1);
    assert.equal(sanitized?.ancestorsTracker[anc0]?.permanentlyTerminated, false);
    assert.equal(sanitized?.ancestorsTracker[anc1]?.suppressedCount, 0);
    assert.equal(sanitized?.ancestorsTracker[anc1]?.revivalObservedCount, 0);
    assert.equal(sanitized?.ancestorsTracker[anc1]?.permanentlyTerminated, false);

    // IMPL-C: 清理测试内伪造的 tracker（生产由 reconcile 清洗）；否则 permanentlyTerminated 伪造记录会正确阻断真实挑战
    state.volume12!.ancestorsTracker = {};
    // Offline real kill on Ancestor 02 before altar origin shatter records suppression, NEVER permanentlyTerminated
    state.volume12!.r29InternalTier = 9;
    state.volume12!.r29StageId = 'r29_half_jidao_9';
    equipV12HighTierGear(state);
    state.unlockedMaps.push('xii_m23_ten_ancestor_oblivion_hall');
    // CONTENT-05-IMPL-B: 离线 C05 结算需处于目标地图（跨图守卫）；冻结三围下旧夹具无法破防/承伤，
    // 以 XII 探索永久属性奖励（v12ExploreStatBonuses，合法成长字段）补足面板并满血开战；延长离线时长使真实击杀发生（断言不变）
    state.volume12!.v12ExploreStatBonuses = { atk: 3e29, def: 1e29, maxHp: 3e30 };
    state.currentHp = computeDerivedStats(state).maxHp;
    state.currentMapId = 'xii_m23_ten_ancestor_oblivion_hall';
    assert.equal(
      startCombatActivity(state, 'xii_m23_ten_ancestor_oblivion_hall', anc1, false).ok,
      true
    );
    const offRes = calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.equal(offRes?.kills, 1);
    assert.ok(state.defeatedBosses.includes(anc1));
    assert.equal(state.volume12?.ancestorsTracker[anc1]?.suppressedCount, 1);
    // IMPL-C: 首次压制不增加复生观察计数（仅合法复生到期协调后 +1）
    assert.equal(state.volume12?.ancestorsTracker[anc1]?.revivalObservedCount, 0);
    assert.equal(state.volume12?.ancestorsTracker[anc1]?.permanentlyTerminated, false);

    // Only once altar origin shattered (flag + all 4 altar nodes broken & ancestorsTerminated) is permanentlyTerminated preserved
    grantPlotFlag(state, 'flag_v12_altar_origin_shattered');
    state.volume12!.altarFinalBattle.ancestorsTerminated = true;
    state.volume12!.altarFinalBattle.nodesRemaining = [false, false, false, false];
    state.volume12!.ancestorsTracker[anc0] = {
      suppressedCount: 1,
      revivalObservedCount: 1,
      permanentlyTerminated: true,
    };
    const postShatter = cloneVolume12State(state.volume12, {
      ...evCtx,
      plotFlags: state.lore.plotFlags,
      defeatedBosses: state.defeatedBosses,
    });
    // IMPL-C: 仅祭坛节点/旗标不足；永久寂灭必须绑定完整 shatter_origin 真结局权威与十祖真实压制证据
    assert.equal(postShatter?.ancestorsTracker[anc0]?.permanentlyTerminated, false);
    assert.equal(postShatter?.ancestorsTracker[anc1]?.suppressedCount, 1);
  });

  it('3A2-R1-04: Requires BOTH flag_v12_sage_*_mark AND originating node for every Sage Mark', () => {
    const state = createV12ReadyActor('六位先贤印记校验');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P7');
    state.exploration.completedNodes.push('node_v12_m22_sage_assembly_altar');
    state.defeatedBosses.push('v12_boss_anlan_altar_protector');
    grantPlotFlag(state, 'flag_v12_altar_anlan_cleared');
    state.volume12!.anlanState.altarProtectorCleared = true;
    state.quests['q_v12_ch7_01_altar_periphery'] = {
      questId: 'q_v12_ch7_01_altar_periphery',
      status: 'claimed',
      progress: [1],
    };
    for (const sid of ['dao_node_m22', 'dao_boss_anlan_altar', 'dao_quest_ch7_01']) {
      recordV12DaoTraceSource(state, sid);
    }

    // 1. Forged sageMarks without flags -> 0 verified
    state.volume12!.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];
    assert.equal(verifyFromState(state).verifiedSageMarks.length, 0);
    assert.equal(advanceV12AuthorityLevel(state).advanced, false);

    // 2. Grant all 6 sage mark flags EXCEPT omit node_v12_m02_wushi_sword_trace -> 5/6 verified (Wushi mark rejected by syncVolume12Progress too), P8 blocked at P7
    state.exploration.completedNodes = state.exploration.completedNodes.filter(
      (n) => n !== 'node_v12_m02_wushi_sword_trace'
    );
    state.volume12!.sageMarks = [];
    for (const spec of VOLUME12_SAGE_MARK_EVIDENCE_SPECS) {
      grantPlotFlag(state, spec.flagId);
    }
    syncVolume12Progress(state);
    assert.equal(verifyFromState(state).verifiedSageMarks.length, 5);
    assert.equal(verifyFromState(state).verifiedSageMarks.includes('无始大帝印记'), false);
    assert.equal(state.volume12?.authorityLevel, 'P7');
    assert.equal(advanceV12AuthorityLevel(state).advanced, false);

    // 3. Remove flags while keeping all originating nodes -> 0 verified
    state.lore.plotFlags = state.lore.plotFlags.filter(
      (fl) => !VOLUME12_SAGE_MARK_EVIDENCE_SPECS.some((s) => s.flagId === fl)
    );
    state.exploration.completedNodes.push('node_v12_m02_wushi_sword_trace');
    recordV12DaoTraceSource(state, 'dao_node_m02');
    state.volume12!.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];
    assert.equal(verifyFromState(state).verifiedSageMarks.length, 0);

    // 4. Grant flags WITH all originating nodes -> all 6 Sage Marks verify cleanly and P7->P8 unlocks!
    for (const spec of VOLUME12_SAGE_MARK_EVIDENCE_SPECS) {
      grantPlotFlag(state, spec.flagId);
    }
    syncVolume12Progress(state);
    assert.equal(verifyFromState(state).verifiedSageMarks.length, 6);
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P8');
  });

  it('3A2-R1-05: Blocks forged daoTraceInsight & uncorroborated daoTraceSourcesRecorded across P1-P10 & R29 breakthroughs', () => {
    const state = createV12ReadyActor('道痕证据防伪');
    // Prepare P0->P1 structural Ch1 prereqs WITHOUT completing Ch1 Dao sources
    state.exploration.completedNodes.push('node_v12_m03_counterflow_array');
    state.defeatedBosses.push('v12_boss_soul_river_emperor');
    grantPlotFlag(state, 'flag_v12_ch1_channel_complete');

    // Forged raw daoTraceInsight + forged daoTraceSourcesRecorded lacking real Ch2/Ch3 nodes/puzzles
    testSetV12DaoTraceInsight(state, 150);
    state.volume12!.daoTraceSourcesRecorded = [
      'dao_fake_source',
      'dao_node_m04',
      'dao_node_m07',
      'dao_node_m10',
      'dao_boss_anlan_jidao',
    ];

    // Even for P1 (minDaoTraceInsight: 5), uncorroborated sources yield 0 verified Dao Trace -> P1 blocked!
    const verifiedBefore = verifyFromState(state);
    assert.equal(verifiedBefore.verifiedDaoTraceInsight, 0);
    assert.equal(verifiedBefore.verifiedDaoSourcesRecorded.length, 0);
    assert.equal(checkV12NextAuthorityUnlock(state).canAdvance, false);
    assert.equal(advanceV12AuthorityLevel(state).advanced, false);

    // R29 breakthrough also uses verified Dao Trace (so r29_xiandi_refined is blocked at 0 < 5)
    state.unlockedMaps.push(
      'xii_m01_wan_hun_ferry',
      'xii_m02_jiu_qu_soul_river',
      'xii_m03_counterflow_abyss'
    );
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 20);
    const btBlocked = checkV12R29InternalBreakthrough(state);
    assert.equal(btBlocked.canBreakthrough, false);

    // Reconciliation strips forged daoTraceSourcesRecorded entries
    reconcileV12AuthorityProgress(state);
    assert.equal(state.volume12?.daoTraceSourcesRecorded?.includes('dao_fake_source'), false);
    assert.equal(
      state.volume12?.daoTraceSourcesRecorded?.includes('dao_boss_anlan_jidao'),
      false
    );
  });

  it('3A2-R1-06: Blocks inflated researchProgress, uncorroborated researchSourcesRecorded & premature researchActionCounts', () => {
    const state = createV12ReadyActor('研究证据防伪');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P5');

    // Inflate pct + uncorroborated source IDs + forged high-tier action counts at P5
    testSetV12ResearchTrackProgress(state, 'consciousness', 100);
    testSetV12ResearchTrackProgress(state, 'primordial', 100);
    testSetV12ResearchTrackProgress(state, 'revival', 100);
    state.volume12!.researchSourcesRecorded = [
      'res_con_m18_legion_audit',
      'res_rev_h04_decode',
      'res_forged_track',
    ];
    state.volume12!.researchActionCounts = {
      act_res_pri_l1_analysis: 6,
      act_res_pri_l2_analysis: 5,
      act_res_pri_l2_deep_synthesis: 2, // requires P7 (currently P5 -> INVALID)
      act_res_rev_seal_analysis: 1,
      act_res_rev_final_cut: 1, // requires P9 (currently P5 -> INVALID)
      act_res_con_final_synthesis: 1, // requires P9 (currently P5 -> INVALID)
    };

    const verified = verifyFromState(state);
    assert.equal(verified.verifiedResearchProgress.consciousnessPct < 90, true);
    assert.equal(verified.verifiedResearchProgress.primordialPct <= 85, true);
    assert.equal(verified.verifiedResearchProgress.revivalPct < 75, true);

    // At P5, deep synthesis / final cut / final synthesis must remain locked in getV12ResearchActionStatus
    assert.equal(
      getV12ResearchActionStatus(state, 'act_res_pri_l2_deep_synthesis')?.canExecute,
      false
    );
    assert.equal(getV12ResearchActionStatus(state, 'act_res_rev_final_cut')?.canExecute, false);
    assert.equal(
      getV12ResearchActionStatus(state, 'act_res_con_final_synthesis')?.canExecute,
      false
    );

    // Reconciliation strips forged source IDs and uncorroborated research sources
    reconcileV12AuthorityProgress(state);
    assert.equal(state.volume12?.researchSourcesRecorded?.includes('res_forged_track'), false);
    assert.equal(state.volume12?.researchSourcesRecorded?.includes('res_rev_h04_decode'), false);
  });

  it('3A2-R1-07: Rejects forged legacy_migration:schema9_v1 tokens while conservatively migrating genuine pre-3A1 saves', () => {
    // Part A: Forged legacy_migration:schema9_v1 with empty world evidence grants ZERO authority/research/dao
    const forgedState = createV12ReadyActor('伪造旧档迁移标签');
    testSetV12DaoTraceInsight(forgedState, 150);
    testSetV12ResearchTrackProgress(forgedState, 'consciousness', 100);
    testSetV12ResearchTrackProgress(forgedState, 'primordial', 100);
    testSetV12ResearchTrackProgress(forgedState, 'revival', 100);
    forgedState.volume12!.daoTraceSourcesRecorded = ['legacy_migration:schema9_v1'];
    forgedState.volume12!.researchSourcesRecorded = ['legacy_migration:schema9_v1'];
    forgedState.volume12!.tenFiendsDefeated = [...VOLUME12_TEN_FIEND_IDS];
    forgedState.volume12!.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];

    const verifiedForged = verifyFromState(forgedState);
    assert.equal(verifiedForged.verifiedDaoTraceInsight, 0);
    assert.equal(verifiedForged.verifiedResearchProgress.consciousnessPct, 0);
    assert.equal(verifiedForged.verifiedResearchProgress.primordialPct, 0);
    assert.equal(verifiedForged.verifiedResearchProgress.revivalPct, 0);
    assert.equal(checkV12NextAuthorityUnlock(forgedState).canAdvance, false);

    // Part B: Genuine pre-3A1 P2 save with real Ch1+Ch2+Ch3 world events + legacy scalar daoTraceInsight=20 & research (no ledgers)
    const legitLegacy = createV12ReadyActor('真实旧档迁移');
    legitLegacy.volume12!.authorityLevel = 'P2';
    legitLegacy.exploration.completedNodes.push(
      'node_v12_m01_ferry_anomaly',
      'node_v12_m02_wushi_sword_trace',
      'node_v12_m03_counterflow_array',
      'node_v12_m04_tomb_survey',
      'node_v12_m05_illusion_guard',
      'node_v12_m06_duande_counsel',
      'node_v12_m07_east_pole_flow',
      'node_v12_m08_epoch_warning',
      'node_v12_m09_sever_four_chains'
    );
    legitLegacy.exploration.puzzles['puz_v12_soul_counterflow_array'] = {
      puzzleId: 'puz_v12_soul_counterflow_array',
      currentStage: 1,
      hintsUnlocked: 0,
      solved: true,
      attempts: 1,
      perfectClear: false,
    };
    legitLegacy.exploration.puzzles['puz_v12_four_poles_chains'] = {
      puzzleId: 'puz_v12_four_poles_chains',
      currentStage: 1,
      hintsUnlocked: 0,
      solved: true,
      attempts: 1,
      perfectClear: false,
    };
    legitLegacy.defeatedBosses.push(
      'v12_boss_soul_river_emperor',
      'v12_boss_tomb_coffin_emperor',
      'v12_boss_four_poles_emperor'
    );
    grantPlotFlag(legitLegacy, 'flag_v12_ch1_channel_complete');
    grantPlotFlag(legitLegacy, 'flag_v12_ch2_channel_complete');
    grantPlotFlag(legitLegacy, 'flag_v12_ch3_channel_complete');
    // Strip source ledgers to simulate pre-3A1 legacy scalar save
    const legacyRaw = JSON.parse(serializeGameStateToJson(legitLegacy));
    delete legacyRaw.volume12.daoTraceSourcesRecorded;
    delete legacyRaw.volume12.researchSourcesRecorded;
    legacyRaw.volume12.daoTraceInsight = 20;
    legacyRaw.volume12.researchProgress = { consciousnessPct: 0, primordialPct: 5, revivalPct: 5 };

    const parsed = parseSaveJson(JSON.stringify(legacyRaw), Date.now());
    assert.ok(parsed);
    assert.equal(parsed.volume12?.authorityLevel, 'P2');
    assert.equal((parsed.volume12?.daoTraceInsight ?? 0) >= 15, true);
  });

  it('3A2-R1-08: Strips simultaneous multi-field Volume12State spoofing across reconcile, JSON, WDCS1 & 6-slot storage', () => {
    installMockStorage();
    const state = createV12ReadyActor('全域篡改拦截');
    // Spoof EVERY Volume12State field simultaneously with zero world/combat evidence
    state.volume12 = {
      ...state.volume12!,
      authorityLevel: 'P10',
      authorityHistory: VOLUME12_AUTHORITY_LEVELS.slice(1).map((lvl, idx) => ({
        from: VOLUME12_AUTHORITY_LEVELS[idx],
        to: lvl,
        timestamp: 1000 + idx,
        kind: 'advance' as const,
        reason: 'forged_full_history',
      })),
      tenFiendsDefeated: [...VOLUME12_TEN_FIEND_IDS],
      sageMarks: [...VOLUME12_SAGE_MARK_LABELS],
      anlanState: {
        xiandiDefeated: true,
        enteredMist: true,
        jidaoDefeated: true,
        darkMarkObtained: true,
        altarProtectorCleared: true,
      },
      ancestorsTracker: Object.fromEntries(
        VOLUME12_ANCESTOR_BOSS_IDS.map((id) => [
          id,
          { suppressedCount: 5, revivalObservedCount: 3, permanentlyTerminated: true },
        ])
      ),
      daoTraceInsight: 150,
      daoTraceSourcesRecorded: VOLUME12_DAO_TRACE_REWARD_SOURCES.map((s) => s.id),
      researchProgress: { consciousnessPct: 100, primordialPct: 100, revivalPct: 100 },
      researchSourcesRecorded: ['legacy_migration:schema9_v1', 'res_con_m24_coffin_probe'],
      researchActionCounts: {
        act_res_pri_l1_analysis: 6,
        act_res_pri_l2_analysis: 5,
        act_res_pri_l2_deep_synthesis: 2,
        act_res_rev_seal_analysis: 1,
        act_res_rev_final_cut: 1,
        act_res_con_final_synthesis: 1,
      },
    };

    // 1. JSON roundtrip
    const parsedJson = parseSaveJson(serializeGameStateToJson(state), Date.now());
    assert.ok(parsedJson);
    assert.equal(parsedJson.volume12?.authorityLevel, 'P0');
    assert.equal(parsedJson.volume12?.daoTraceSourcesRecorded?.length, 0);
    assert.equal(parsedJson.volume12?.researchSourcesRecorded?.length, 0);

    // 2. WDCS1 encrypted roundtrip
    const token = exportEncryptedSave(state, Date.now());
    const imp = importEncryptedSave(token, Date.now());
    assert.equal(imp.ok, true);
    if (!imp.ok) throw new Error('Expected encrypted import ok');
    assert.equal(imp.state.volume12?.authorityLevel, 'P0');

    // 3. 6-slot storage roundtrip
    assert.equal(trySaveGameToSlot('slot_1', state, { now: Date.now() }).ok, true);
    const loaded = loadSaveSlot('slot_1', Date.now());
    assert.equal(loaded.ok, true);
    if (!loaded.ok) throw new Error('Expected slot load ok');
    assert.equal(loaded.state.volume12?.authorityLevel, 'P0');
    assert.equal(checkV12OperationAuthority(loaded.state, 'altar_final').ok, false);
  });

  it('3A2-R1-09: Preserves Schema 9 legacy save compatibility without altering pre-V12 realm/stats or auto-granting authority', () => {
    const legacy = createInitialGameState('schema9角色', { now: Date.now() });
    legacy.realmIndex = 18;
    toggleModPack(legacy, 'perfect_zhetian', true);
    legacy.modConfig.installedMods.perfect_zhetian!.schemaVersion = 9;
    delete (legacy as Partial<GameState>).volume12;
    const baseAtk = computeDerivedStats(legacy).atk;

    const parsed = parseSaveJson(JSON.stringify(legacy), Date.now());
    assert.ok(parsed);
    assert.equal(parsed.realmIndex, 18);
    assert.equal(
      parsed.modConfig.installedMods.perfect_zhetian?.schemaVersion,
      CURRENT_MOD_SCHEMA_VERSION
    );
    assert.equal(computeDerivedStats(parsed).atk, baseAtk);
    assert.equal(parsed.volume12?.authorityLevel ?? 'P0', 'P0');
    assert.equal(parsed.volume12?.endingReached ?? 'none', 'none');
  });

  it('3A2-R1-10: Strips forged evidence while preserving legitimate evidence across Mod OFF->ON migration', () => {
    const state = createV12ReadyActor('Mod开关防伪迁移');
    // Build real P1 evidence + Anlan P1 real defeatedBosses
    testPrepareV12AuthorityEvidenceUpTo(state, 'P1');
    state.defeatedBosses.push('v12_boss_anlan_xiandi');
    state.volume12!.anlanState.xiandiDefeated = true;
    // Also inject forged P10 authority, forged Ancestor kills & forged Ten Fiends
    setV12AuthorityLevel(state, 'P10'); // blocked by production lock
    state.volume12!.authorityLevel = 'P10';
    state.volume12!.tenFiendsDefeated = [...VOLUME12_TEN_FIEND_IDS];
    state.volume12!.ancestorsTracker[VOLUME12_ANCESTOR_BOSS_IDS[0]] = {
      suppressedCount: 2,
      revivalObservedCount: 1,
      permanentlyTerminated: true,
    };

    // Mod OFF -> Mod ON (with bypassRealmLock at R29) triggers modSaveMigration + cloneVolume12State reconciliation
    assert.equal(
      toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true }).ok,
      true
    );
    assert.equal(
      toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true }).ok,
      true
    );

    assert.equal(state.volume12?.authorityLevel, 'P1');
    assert.equal(state.volume12?.anlanState.xiandiDefeated, true);
    assert.equal(verifyFromState(state).verifiedTenFiends.length, 0);
    assert.equal(verifyFromState(state).verifiedSuppressedAncestors.length, 0);
    assert.equal(
      state.volume12?.ancestorsTracker[VOLUME12_ANCESTOR_BOSS_IDS[0]]?.permanentlyTerminated ?? false,
      false
    );
  });

  it('3A2-R1-11: Keeps forged authorityHistory and direct execution-layer gates fail-closed after tampering', () => {
    const state = createV12ReadyActor('运行时防越权');
    // Tamper high authority + full authorityHistory directly in memory without evidence
    state.volume12!.authorityLevel = 'P10';
    state.volume12!.authorityHistory = [
      { from: 'P0', to: 'P1', timestamp: 1000, kind: 'advance', reason: 'init' },
      { from: 'P9', to: 'P10', timestamp: 1001, kind: 'advance', reason: 'tampered_skip' },
    ];
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 50);

    // Every execution-layer check reconciles evidence before permitting execution
    const r29Res = attemptV12R29InternalBreakthrough(state);
    assert.equal(r29Res.ok, false);
    assert.equal(state.volume12?.authorityLevel, 'P0');

    const mapGate = checkV12OperationAuthority(
      state,
      'map_travel',
      'xii_m24_primordial_ultimate_altar'
    );
    assert.equal(mapGate.ok, false);
    assert.equal(checkV12AltarAuthority(state).ok, false);
    assert.equal(triggerAltarFinalBattle(state, 'force').ok, false);

    const actionRes = advanceV12ResearchTrack(state, 'act_res_con_final_synthesis');
    assert.equal(actionRes.ok, false);
    // Zero inventory mutation on rejected calls
    const l1Item = state.inventory.find((i) => i.itemId === 'mat_v12_primordial_l1_fragment');
    assert.equal(l1Item?.quantity, 50);
  });

  it('3A2-R1-12: Confirms legitimate P0->P10 progression with verified evidence & preserves V12 multiplier ceilings (H02-01)', () => {
    const state = createV12ReadyActor('正统满阶与数值基线');
    equipV12HighTierGear(state);
    state.unlockedMaps.push(...VOLUME12_ALL_MAP_IDS);
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 500);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 500);
    testPrepareV12AuthorityEvidenceUpTo(state, 'P10');

    assert.equal(state.volume12?.authorityLevel, 'P10');
    const verified = verifyFromState(state);
    assert.equal(verified.verifiedTenFiends.length, 10);
    assert.equal(verified.verifiedSageMarks.length, 6);
    assert.equal(verified.verifiedSuppressedAncestors.length, 10);
    assert.equal(verified.verifiedDaoTraceInsight, 150);
    assert.ok(verified.verifiedResearchProgress.consciousnessPct >= 90);
    assert.ok(verified.verifiedResearchProgress.primordialPct >= 90);
    assert.ok(verified.verifiedResearchProgress.revivalPct >= 90);

    // Verify all 14 internal breakthrough transitions succeed legitimately under P10
    for (let step = 0; step < 14; step += 1) {
      assert.equal(attemptV12R29InternalBreakthrough(state, 5000 + step).ok, true);
    }
    assert.equal(state.volume12?.r29StageId, 'r29_jidao_deep');

    // Verify Panel Multipliers & Ceilings remain bounded & intact (<= 300 * 12.5 * 1.62 = 6075.0x)
    state.volume12!.anlanState.jidaoDefeated = true;
    state.volume12!.ancestorsTracker[VOLUME12_ANCESTOR_BOSS_IDS[0]].permanentlyTerminated = false;
    const panel = evaluateV12PanelMultipliers(state);
    assert.equal(panel.mRealm, 300);
    assert.ok(panel.mGear > 1 && panel.mGear <= 12.5);
    assert.ok(panel.mSys <= 1.62);
    assert.ok(panel.mPanel <= 6075);
  });
});
