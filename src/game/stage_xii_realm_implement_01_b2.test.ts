import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CultivationView } from '../components/CultivationView';
import { OverviewCharacterView } from '../components/OverviewCharacterView';
import { RightSidebar } from '../components/RightSidebar';
import { Volume12View } from '../components/Volume12View';
import { MAPS, MONSTERS } from './data/maps';
import { REALMS } from './data/realms';
import {
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_R29_CANONICAL_STAGES,
  VOLUME12_R29_MULTIPLIER_CEILINGS,
  VOLUME12_SAGE_MARK_LABELS,
  VOLUME12_TEN_FIEND_IDS,
  VOLUME12_XIANDI_INTERNAL_SUBSTAGES,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import { attemptRealmBreakthrough } from './systems/realmSystem';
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
  attemptV12R29InternalBreakthrough,
  checkV12R29InternalBreakthrough,
  enterVolume12,
  evaluateV12CombatMechFactor,
  evaluateV12GearMultiplier,
  evaluateV12PanelMultipliers,
  evaluateV12RealmMultiplier,
  evaluateV12SysMultiplier,
  getEffectiveRealmDisplay,
  recordV12DaoTraceSource,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
  testSetV12DaoTraceInsight as setV12DaoTraceInsight,
  testSetV12ResearchTrackProgress as setV12ResearchTrackProgress,
} from './testHelpers/v12TestHelpers';
import { CombatStyleId, ItemRarity } from './types';

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

function installMockStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
  (globalThis as { localStorage?: Storage }).localStorage = mockStorage;
  return mockStorage;
}

afterEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
});

function createPreparedV12Actor(name = '祭道求索者') {
  const state = createInitialGameState(name, { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.level = 300;
  state.spiritRoot.awakened = true;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  return state;
}

function equipV12Item(
  state: ReturnType<typeof createInitialGameState>,
  slot: keyof typeof state.equipment,
  itemId: string,
  rarity: ItemRarity,
  enhanceLevel: number,
  affixCount = 0
) {
  const affixes = Array.from({ length: affixCount }, (_, i) => ({
    id: `af_${slot}_${i}`,
    stat: 'atk' as const,
    value: 1e18,
    label: `测试词缀${i + 1}`,
  }));
  state.equipment[slot] = {
    uid: `uid_${slot}_${itemId}`,
    itemId,
    quantity: 1,
    rarity,
    enhanceLevel,
    locked: false,
    affixes,
  };
}

describe('Stage XII-REALM-IMPLEMENT-01-B2: R29 Breakthrough, M_panel, V11 Anti-Compounding & η_mech', () => {
  it('B2-TEST-01: Executes complete 13-stage + 3 Xiandi substage progression keeping realmIndex === 29 and retaining research', () => {
    const state = createPreparedV12Actor('全阶突破者');
    assert.equal(REALMS.length, 30);
    assert.equal(VOLUME12_XIANDI_INTERNAL_SUBSTAGES.length, 3);
    assert.equal(VOLUME12_R29_CANONICAL_STAGES.length, 13);

    // Base attemptRealmBreakthrough remains sealed at R29 (never R30)
    const baseFail = attemptRealmBreakthrough(state);
    assert.equal(baseFail.ok, false);
    assert.equal(state.realmIndex, 29);

    assert.equal(enterVolume12(state).ok, true);

    // Failed breakthrough must NOT deduct cultivationXp or items
    state.cultivationXp = 1e15;
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 1);
    const failBeforeXp = state.cultivationXp;
    const failRes = attemptV12R29InternalBreakthrough(state);
    assert.equal(failRes.ok, false);
    assert.equal(state.cultivationXp, failBeforeXp);

    // Supply progression milestones cleanly step by step across all 14 transitions (2 substages + 12 stages)
    state.cultivationXp = 1e22;
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 500);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 500);
    state.unlockedMaps.push(
      'xii_m01_wan_hun_ferry',
      'xii_m02_jiu_qu_soul_river',
      'xii_m03_counterflow_abyss',
      'xii_m04_emperor_burial_waste',
      'xii_m05_ten_thousand_emperor_mausoleum',
      'xii_m06_black_coffin_sacrifice_cavern',
      'xii_m07_east_pole_sunken_star',
      'xii_m08_four_poles_fractured_plain',
      'xii_m09_prison_pillar_abyss',
      'xii_m10_grey_fog_border',
      'xii_m14_ominous_infection_plain',
      'xii_m18_myriad_emperor_bastion',
      'xii_m20_ancestor_slumber_court',
      'xii_m22_myriad_ancestor_altar_periphery',
      'xii_m23_ten_ancestor_oblivion_hall'
    );
    grantPlotFlag(state, 'flag_v12_ch1_channel_complete');
    grantPlotFlag(state, 'flag_v12_ch2_channel_complete');
    grantPlotFlag(state, 'flag_v12_ch3_channel_complete');
    state.volume12!.completedChannels = { soulRiver: true, emperorTomb: true, fourPoles: true };
    state.volume12!.tenFiendsDefeated = [...VOLUME12_TEN_FIEND_IDS];
    grantPlotFlag(state, 'flag_v12_anlan_p1_defeated');
    grantPlotFlag(state, 'flag_v12_jidao_anlan_defeated');
    grantPlotFlag(state, 'flag_v12_altar_anlan_cleared');
    state.volume12!.anlanState.xiandiDefeated = true;
    state.volume12!.anlanState.jidaoDefeated = true;
    state.volume12!.anlanState.altarProtectorCleared = true;
    state.volume12!.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      state.volume12!.ancestorsTracker[aid] = {
        suppressedCount: 1,
        revivalObservedCount: 0,
        permanentlyTerminated: false,
      };
    }
    setV12DaoTraceInsight(state, 150);
    // Research starts at 78% before entering Jidao Initial (must retain >=75% and NEVER auto-fill 100%)
    setV12ResearchTrackProgress(state, 'consciousness', 78);
    setV12ResearchTrackProgress(state, 'primordial', 80);
    setV12ResearchTrackProgress(state, 'revival', 79);
    testPrepareV12AuthorityEvidenceUpTo(state, 'P9', { preserveExistingResearchAndDao: true });

    const visitedTargets: string[] = [];
    for (let step = 0; step < 12; step += 1) {
      const check = checkV12R29InternalBreakthrough(state);
      assert.equal(check.canBreakthrough, true, `Step ${step} failed: ${check.unmetReasons.join('; ')}`);
      const res = attemptV12R29InternalBreakthrough(state);
      assert.equal(res.ok, true, `Breakthrough step ${step} failed: ${res.message}`);
      assert.equal(state.realmIndex, 29, 'realmIndex must stay 29 throughout all V12 R29 stages');
      visitedTargets.push(res.targetKey!);
      const derived = computeDerivedStats(state);
      assert.equal(state.currentHp, derived.maxHp);
      assert.equal(state.currentQi, derived.maxQi);
    }

    assert.equal(state.volume12?.r29StageId, 'r29_jidao_initial');
    // Verify Research Retention Rule (78% preserved, NOT auto-filled to 100%)
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 78);
    assert.equal(state.volume12?.researchProgress?.lockedBeforeJidaoPctFloor, 78);

    // Try steady without raising research >=85 -> blocked cleanly!
    const blockedSteady = attemptV12R29InternalBreakthrough(state);
    assert.equal(blockedSteady.ok, false);

    // Suppress Ancestors 2..5 and complete m01/m23 trace verify (+6 Dao -> 140) and raise research to 92 -> steady -> deep!
    for (let i = 1; i < 5; i += 1) {
      testRecordV12CombatVictory(state, VOLUME12_ANCESTOR_BOSS_IDS[i]);
    }
    if (!state.exploration.completedNodes.includes('node_v12_m01_ferry_anomaly')) {
      state.exploration.completedNodes.push('node_v12_m01_ferry_anomaly');
    }
    if (!state.exploration.completedNodes.includes('node_v12_m23_revival_trace_verify')) {
      state.exploration.completedNodes.push('node_v12_m23_revival_trace_verify');
    }
    recordV12DaoTraceSource(state, 'dao_node_m01');
    recordV12DaoTraceSource(state, 'dao_node_m23');
    setV12ResearchTrackProgress(state, 'consciousness', 92);
    setV12ResearchTrackProgress(state, 'primordial', 92);
    setV12ResearchTrackProgress(state, 'revival', 92);

    const steadyRes = attemptV12R29InternalBreakthrough(state);
    assert.equal(steadyRes.ok, true);
    assert.equal(steadyRes.targetKey, 'r29_jidao_steady');

    testPrepareV12AuthorityEvidenceUpTo(state, 'P10', { preserveExistingResearchAndDao: true });
    const deepRes = attemptV12R29InternalBreakthrough(state);
    assert.equal(deepRes.ok, true);
    assert.equal(deepRes.targetKey, 'r29_jidao_deep');
    assert.equal(state.realmIndex, 29);
    assert.equal(visitedTargets.length, 12);

    // Past deep -> capped cleanly as max internal stage
    const atCapCheck = checkV12R29InternalBreakthrough(state);
    assert.equal(atCapCheck.isMaxInternalStage, true);
    assert.equal(atCapCheck.canBreakthrough, false);
  });

  it('B2-TEST-02: Enforces M_realm(300), M_gear(12.5), M_sys(1.62) -> M_panel(6075.0x) calibration, ceilings, and style support', () => {
    const state = createPreparedV12Actor('倍率矩阵');
    enterVolume12(state);

    // Empty player starts at 1.00 / 1.00 / 1.00 = 1.00x (zero inflated free 6075x)
    const startMult = evaluateV12PanelMultipliers(state);
    assert.equal(startMult.mRealm, 1.0);
    assert.equal(startMult.mGear, 1.0);
    assert.equal(startMult.mSys, 1.0);
    assert.equal(startMult.mPanel, 1.0);

    // Every canonical stage increases M_realm strictly and reaches 300 at r29_jidao_deep
    let prevRealmMult = 0;
    for (const s of VOLUME12_R29_CANONICAL_STAGES) {
      state.volume12!.r29InternalTier = s.tier;
      state.volume12!.jidaoSubStage = s.jidaoSubStage;
      state.volume12!.r29StageId = s.id;
      const mr = evaluateV12RealmMultiplier(state);
      assert.ok(mr > prevRealmMult && mr <= 300 && Number.isFinite(mr));
      prevRealmMult = mr;
    }
    assert.equal(prevRealmMult, VOLUME12_R29_MULTIPLIER_CEILINGS.M_REALM_MAX);

    // Gear scaling across styles: Naked=1.0, T1 Spear partial < T3 Sword + Armor + Boots
    equipV12Item(state, 'weapon', 'eq_v12_t2_ten_fiends_halberd', 'primordial', 5, 2);
    const spearMidGear = evaluateV12GearMultiplier(state).mGear;
    assert.ok(spearMidGear > 1.0 && spearMidGear < 12.5);

    equipV12Item(state, 'weapon', 'eq_v12_t3_jidao_origin_sword', 'primordial', 15, 4);
    equipV12Item(state, 'top', 'eq_v12_t3_ancestor_crown_armor', 'primordial', 15, 4);
    equipV12Item(state, 'shoes', 'eq_v12_t3_void_step_greaves', 'primordial', 15, 4);
    equipV12Item(state, 'cloak', 'eq_v12_t2_fiends_guard_cloak', 'primordial', 15, 4);
    const fullGear = evaluateV12GearMultiplier(state).mGear;
    assert.equal(fullGear, VOLUME12_R29_MULTIPLIER_CEILINGS.M_GEAR_MAX);

    // System scaling strictly V12 internal sources (zero V11 overlap), maxes exactly at 1.62
    state.volume12!.completedChannels = { soulRiver: true, emperorTomb: true, fourPoles: true };
    state.volume12!.tenFiendsDefeated = [...VOLUME12_TEN_FIEND_IDS];
    grantPlotFlag(state, 'flag_v12_anlan_p1_defeated');
    grantPlotFlag(state, 'flag_v12_jidao_anlan_defeated');
    grantPlotFlag(state, 'flag_v12_altar_anlan_cleared');
    state.volume12!.anlanState.xiandiDefeated = true;
    state.volume12!.anlanState.jidaoDefeated = true;
    state.volume12!.anlanState.altarProtectorCleared = true;
    state.volume12!.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];
    setV12DaoTraceInsight(state, 150);
    const sysRes = evaluateV12SysMultiplier(state);
    assert.equal(sysRes.mSys, VOLUME12_R29_MULTIPLIER_CEILINGS.M_SYS_MAX);

    const peak = evaluateV12PanelMultipliers(state);
    assert.equal(peak.mPanel, VOLUME12_R29_MULTIPLIER_CEILINGS.M_PANEL_MAX);
    assert.equal(peak.mPanel, 6075.0);
  });

  it('B2-TEST-03: Captures V11 fixed baseline at R29.0 once without compounding across stages/reloads & rejects corrupt snapshots', () => {
    installMockStorage();
    const state = createPreparedV12Actor('V11不复利');
    // Grant real V11 Step 10i bonuses + Step 13b explore bonuses
    state.aboveHeavens!.enteredAt = 1000;
    state.aboveHeavens!.v11SourceRefinement.dao_heart_tempering = 10;
    state.aboveHeavens!.v11CompletedSealStages = [1, 2, 3, 4, 5];
    state.aboveHeavens!.xiExploreStatBonuses = { atk: 500000, def: 200000, maxHp: 1000000 };

    const statsBeforeEnter = computeDerivedStats(state);
    assert.equal(statsBeforeEnter.v12Breakdown, undefined);

    // Enter V12 at R29.0 -> snapshot captures Step 10i V11 delta cleanly with seamless continuity (M_panel = 1.0)
    enterVolume12(state);
    const statsAtEntry = computeDerivedStats(state);
    assert.equal(statsAtEntry.v12Breakdown?.snapshotStatus, 'captured');
    assert.equal(statsAtEntry.atk, statsBeforeEnter.atk);
    assert.equal(statsAtEntry.def, statsBeforeEnter.def);
    assert.equal(statsAtEntry.maxHp, statsBeforeEnter.maxHp);

    const fixedDeltaAtk = statsAtEntry.v12Breakdown!.v11FixedDelta.atk;
    const baseAtk = statsAtEntry.v12Breakdown!.basePanel.atk;
    assert.ok(fixedDeltaAtk > 500000, 'Should include both Step 10i V11 delta and xiExploreStatBonuses');

    // Advance to Jidao Deep (300x M_realm) -> V11 Fixed Delta MUST NOT compound with M_realm!
    state.volume12!.r29InternalTier = 10;
    state.volume12!.jidaoSubStage = 'deep';
    state.volume12!.r29StageId = 'r29_jidao_deep';
    const statsAtDeep = computeDerivedStats(state);
    assert.equal(statsAtDeep.v12Breakdown?.v11FixedDelta.atk, fixedDeltaAtk);
    assert.equal(
      statsAtDeep.atk,
      Math.round(baseAtk * statsAtDeep.v12Breakdown!.v12Multiplier) + fixedDeltaAtk
    );

    // Repeated computeDerivedStats, WDCS1 save/load & slot save/load never re-add or amplify V11 delta
    const statsAgain = computeDerivedStats(state);
    assert.equal(statsAgain.atk, statsAtDeep.atk);

    const token = exportEncryptedSave(state, Date.now());
    const imported = importEncryptedSave(token, Date.now());
    assert.equal(imported.ok, true);
    if (imported.ok) {
      const reloadedStats = computeDerivedStats(imported.state);
      assert.equal(reloadedStats.atk, statsAtDeep.atk);
      assert.equal(reloadedStats.v12Breakdown?.v11FixedDelta.atk, fixedDeltaAtk);
    }

    assert.equal(trySaveGameToSlot('slot_3', state, { now: Date.now() }).ok, true);
    const slotRes = loadSaveSlot('slot_3', Date.now());
    assert.equal(slotRes.ok, true);
    if (slotRes.ok) {
      assert.equal(computeDerivedStats(slotRes.state).atk, statsAtDeep.atk);
    }

    // Legacy Schema 9 save without v11BaselineSnapshot safely resolves to missing_safe_zero (never forged bonus)
    const rawOld = JSON.parse(serializeGameStateToJson(state));
    delete rawOld.volume12.v11BaselineSnapshot;
    rawOld.aboveHeavens.xiExploreStatBonuses = { atk: 0, def: 0, maxHp: 0 };
    const parsedOld = parseSaveJson(JSON.stringify(rawOld), Date.now())!;
    const oldStats = computeDerivedStats(parsedOld);
    assert.equal(oldStats.v12Breakdown?.snapshotStatus, 'missing_safe_zero');
    assert.equal(oldStats.v12Breakdown?.v11FixedDelta.atk, 0);

    // Corrupted / forged snapshot (capturedAtR29Tier0: false or NaN) fails closed cleanly
    state.volume12!.v11BaselineSnapshot = {
      capturedAtR29Tier0: false,
      fixedAtkDelta: 9e30,
      fixedDefDelta: 9e30,
      fixedMaxHpDelta: 9e30,
      source: 'r29_bare_panel_anchor',
    };
    const corruptStats = computeDerivedStats(state);
    assert.equal(corruptStats.v12Breakdown?.snapshotStatus, 'missing_safe_zero');
    assert.equal(corruptStats.v12Breakdown?.v11FixedDelta.atk, 500000); // Only real xiExploreStatBonuses
  });

  it('B2-TEST-04: Enforces η_mech combat isolation, bounded output, R28/R29 boundary, and Online/Offline parity', () => {
    // 1. R28 unaffected
    const r28State = createInitialGameState('二十八境', { now: Date.now() });
    toggleModPack(r28State, 'perfect_zhetian', true);
    r28State.realmIndex = 28;
    const mechR28 = evaluateV12CombatMechFactor(r28State, MONSTERS.v12_mob_grey_fog_trooper);
    assert.equal(mechR28.active, false);
    assert.equal(mechR28.offenseMult, 1.0);
    assert.equal(mechR28.defenseTakenMult, 1.0);

    // 2. η_mech does NOT alter computeDerivedStats static panel
    const state = createPreparedV12Actor('机制战士');
    enterVolume12(state);
    equipV12Item(state, 'weapon', 'eq_v12_t3_jidao_origin_sword', 'primordial', 12, 4);
    equipV12Item(state, 'top', 'eq_v12_t3_ancestor_crown_armor', 'primordial', 12, 4);
    const panelBeforeMech = computeDerivedStats(state);
    state.volume12!.primordialResearch.revivalMechanismCracked = true; // Changes η_mech vs Ancestors
    const panelAfterMech = computeDerivedStats(state);
    assert.equal(panelAfterMech.atk, panelBeforeMech.atk);
    assert.equal(panelAfterMech.def, panelBeforeMech.def);
    assert.equal(panelAfterMech.maxHp, panelBeforeMech.maxHp);

    // 3. η_mech is strictly bounded [0.55..1.20] offense / [0.80..1.15] defenseTaken
    const mechSuppression = evaluateV12CombatMechFactor(state, MONSTERS[VOLUME12_ANCESTOR_BOSS_IDS[0]]);
    assert.equal(mechSuppression.active, true);
    assert.ok(mechSuppression.offenseMult >= 0.55 && mechSuppression.offenseMult <= 1.2);
    assert.ok(mechSuppression.defenseTakenMult >= 0.8 && mechSuppression.defenseTakenMult <= 1.15);

    // 4. Online vs Offline fight execution (regular V12 mob + Boss) across styles
    for (const styleId of ['sword', 'blade', 'body', 'five_elements'] as CombatStyleId[]) {
      const sOn = createPreparedV12Actor(`在线_${styleId}`);
      enterVolume12(sOn);
      sOn.combatBuild.activeStyleId = styleId;
      sOn.volume12!.r29InternalTier = 6;
      sOn.volume12!.r29StageId = 'r29_half_jidao_6';
      equipV12Item(sOn, 'weapon', 'eq_v12_t2_ten_fiends_halberd', 'primordial', 10, 3);
      equipV12Item(sOn, 'top', 'eq_v12_t2_fiends_guard_cloak', 'primordial', 10, 3);
      sOn.unlockedMaps.push('xii_m10_grey_fog_border');
      testPrepareV12AuthorityEvidenceUpTo(sOn, 'P3');
      const dStats = computeDerivedStats(sOn);
      sOn.currentHp = dStats.maxHp;
      sOn.currentQi = dStats.maxQi;

      const sOff = parseSaveJson(serializeGameStateToJson(sOn), Date.now())!;

      // Online victory on XII-10 mob
      assert.equal(startCombatActivity(sOn, 'xii_m10_grey_fog_border', 'v12_mob_grey_fog_trooper', false).ok, true);
      let killed = false;
      for (let t = 0; t < 200 && !killed; t += 1) {
        if (tickCombat(sOn, 0.5, () => 0.5).killed) killed = true;
      }
      assert.equal(killed, true, `Online combat failed for style ${styleId}`);

      // Offline parity on XII-10 mob
      assert.equal(startCombatActivity(sOff, 'xii_m10_grey_fog_border', 'v12_mob_grey_fog_trooper', true).ok, true);
      const offReport = calculateAndApplyOfflineProgress(sOff, 120, { now: Date.now(), rng: () => 0.5 });
      assert.ok((offReport?.kills ?? 0) > 0, `Offline combat failed for style ${styleId}`);
    }

    // 5. Boss combat (Anlan Xiandi) online & offline at Tier 4
    const bossOn = createPreparedV12Actor('首领验证');
    enterVolume12(bossOn);
    bossOn.volume12!.r29InternalTier = 6;
    bossOn.volume12!.r29StageId = 'r29_half_jidao_6';
    bossOn.unlockedMaps.push('xii_m16_jidao_severed_mountain');
    testPrepareV12AuthorityEvidenceUpTo(bossOn, 'P3');
    equipV12Item(bossOn, 'weapon', 'eq_v12_t3_jidao_origin_sword', 'primordial', 12, 4);
    equipV12Item(bossOn, 'top', 'eq_v12_t3_ancestor_crown_armor', 'primordial', 12, 4);
    bossOn.currentHp = computeDerivedStats(bossOn).maxHp;
    const bossOff = parseSaveJson(serializeGameStateToJson(bossOn), Date.now())!;

    assert.equal(startCombatActivity(bossOn, 'xii_m16_jidao_severed_mountain', 'v12_boss_anlan_xiandi', false).ok, true);
    let bossKilled = false;
    for (let t = 0; t < 300 && !bossKilled; t += 1) {
      if (tickCombat(bossOn, 0.5, () => 0.5).killed) bossKilled = true;
    }
    assert.equal(bossKilled, true, 'Online Anlan Boss kill should succeed at Tier 6 with V12 T3 gear');

    assert.equal(startCombatActivity(bossOff, 'xii_m16_jidao_severed_mountain', 'v12_boss_anlan_xiandi', false).ok, true);
    const offBossReport = calculateAndApplyOfflineProgress(bossOff, 120, { now: Date.now(), rng: () => 0.5 });
    assert.equal(offBossReport?.kills, 1, 'Offline Anlan Boss single-clear parity should win');
  });

  it('B2-TEST-05: Runs 8-stage long-cycle numerical simulation across weapon styles verifying continuous growth without overflow', () => {
    const milestones: {
      name: string;
      tier: 0 | 3 | 6 | 9 | 10;
      xiandiSub: 'entry' | 'peak';
      jidaoSub: 'none' | 'initial' | 'steady' | 'deep';
      stageId: (typeof VOLUME12_R29_CANONICAL_STAGES)[number]['id'];
      gearLevel: number;
      gearTier: 1 | 2 | 3;
      channelsDone: boolean;
      fiendCount: number;
      daoTrace: number;
    }[] = [
      { name: '仙帝初始', tier: 0, xiandiSub: 'entry', jidaoSub: 'none', stageId: 'r29_xiandi_internal', gearLevel: 2, gearTier: 1, channelsDone: false, fiendCount: 0, daoTrace: 0 },
      { name: '仙帝极巅', tier: 0, xiandiSub: 'peak', jidaoSub: 'none', stageId: 'r29_xiandi_internal', gearLevel: 5, gearTier: 1, channelsDone: true, fiendCount: 1, daoTrace: 15 },
      { name: '半步祭道三重', tier: 3, xiandiSub: 'peak', jidaoSub: 'none', stageId: 'r29_half_jidao_3', gearLevel: 7, gearTier: 1, channelsDone: true, fiendCount: 4, daoTrace: 45 },
      { name: '半步祭道六重', tier: 6, xiandiSub: 'peak', jidaoSub: 'none', stageId: 'r29_half_jidao_6', gearLevel: 10, gearTier: 2, channelsDone: true, fiendCount: 10, daoTrace: 85 },
      { name: '半步祭道九重', tier: 9, xiandiSub: 'peak', jidaoSub: 'none', stageId: 'r29_half_jidao_9', gearLevel: 12, gearTier: 3, channelsDone: true, fiendCount: 10, daoTrace: 120 },
      { name: '祭道初成', tier: 10, xiandiSub: 'peak', jidaoSub: 'initial', stageId: 'r29_jidao_initial', gearLevel: 13, gearTier: 3, channelsDone: true, fiendCount: 10, daoTrace: 135 },
      { name: '祭道稳固', tier: 10, xiandiSub: 'peak', jidaoSub: 'steady', stageId: 'r29_jidao_steady', gearLevel: 14, gearTier: 3, channelsDone: true, fiendCount: 10, daoTrace: 142 },
      { name: '祭道深耕', tier: 10, xiandiSub: 'peak', jidaoSub: 'deep', stageId: 'r29_jidao_deep', gearLevel: 15, gearTier: 3, channelsDone: true, fiendCount: 10, daoTrace: 150 },
    ];

    for (const style of ['sword', 'blade', 'body'] as const) {
      let prevAtk = 0;
      let prevGear = 0;
      for (const m of milestones) {
        const s = createPreparedV12Actor(`模拟_${style}_${m.name}`);
        enterVolume12(s);
        s.combatBuild.activeStyleId = style;
        s.volume12!.r29InternalTier = m.tier;
        s.volume12!.xiandiInternalSubStage = m.xiandiSub;
        s.volume12!.jidaoSubStage = m.jidaoSub;
        s.volume12!.r29StageId = m.stageId;
        s.volume12!.completedChannels = {
          soulRiver: m.channelsDone,
          emperorTomb: m.channelsDone,
          fourPoles: m.channelsDone,
        };
        s.volume12!.tenFiendsDefeated = VOLUME12_TEN_FIEND_IDS.slice(0, m.fiendCount);
        setV12DaoTraceInsight(s, m.daoTrace);

        if (m.gearTier === 1) {
          equipV12Item(s, 'weapon', 'eq_v12_t1_soul_river_blade', 'primordial', m.gearLevel, 2);
          equipV12Item(s, 'top', 'eq_v12_t1_grey_mist_armor', 'primordial', m.gearLevel, 2);
        } else if (m.gearTier === 2) {
          equipV12Item(s, 'weapon', 'eq_v12_t2_ten_fiends_halberd', 'primordial', m.gearLevel, 3);
          equipV12Item(s, 'top', 'eq_v12_t1_grey_mist_armor', 'primordial', m.gearLevel, 3);
          equipV12Item(s, 'cloak', 'eq_v12_t2_fiends_guard_cloak', 'primordial', m.gearLevel, 3);
        } else {
          equipV12Item(s, 'weapon', 'eq_v12_t3_jidao_origin_sword', 'primordial', m.gearLevel, 4);
          equipV12Item(s, 'top', 'eq_v12_t3_ancestor_crown_armor', 'primordial', m.gearLevel, 4);
          equipV12Item(s, 'cloak', 'eq_v12_t2_fiends_guard_cloak', 'primordial', m.gearLevel, 4);
          equipV12Item(s, 'shoes', 'eq_v12_t3_void_step_greaves', 'primordial', m.gearLevel, 4);
        }

        const st = computeDerivedStats(s);
        assert.ok(Number.isFinite(st.atk) && st.atk > prevAtk, `ATK must grow strictly at ${m.name}`);
        assert.ok(st.v12Breakdown!.mGear >= prevGear && st.v12Breakdown!.mGear <= 12.5);
        assert.ok(st.v12Breakdown!.mRealm <= 300);
        assert.ok(st.v12Breakdown!.mSys <= 1.62);
        assert.ok(st.v12Breakdown!.v12Multiplier <= 6075.0);
        prevAtk = st.atk;
        prevGear = st.v12Breakdown!.mGear;
      }
    }
  });

  it('B2-TEST-06: Renders unified R29 internal realm and locked/current/achieved statuses consistently across UI components', () => {
    const state = createPreparedV12Actor('界面同步');
    enterVolume12(state);
    state.volume12!.r29InternalTier = 10;
    state.volume12!.jidaoSubStage = 'steady';
    state.volume12!.r29StageId = 'r29_jidao_steady';
    const stats = computeDerivedStats(state);

    assert.equal(getEffectiveRealmDisplay(state).fullName, '祭道稳固');

    const sidebarHtml = renderToStaticMarkup(
      React.createElement(RightSidebar, {
        state,
        stats,
        onStopActivity: () => {},
        onQuickRest: () => {},
        onNavigate: () => {},
        onChangeSpeed: () => {},
      })
    );
    assert.ok(sidebarHtml.includes('祭道稳固'));

    const overviewHtml = renderToStaticMarkup(
      React.createElement(OverviewCharacterView, {
        state,
        stats,
        onAllocateAttr: () => {},
        onNavigate: () => {},
        onStartCultivate: () => {},
        onClaimQuest: () => {},
        onGoToQuest: () => {},
        onEquipTitle: () => {},
      })
    );
    assert.ok(overviewHtml.includes('祭道稳固'));
    assert.ok(overviewHtml.includes('overview-v12-mpanel-badge'));

    const cultHtml = renderToStaticMarkup(
      React.createElement(CultivationView, {
        state,
        stats,
        onStartCultivate: () => {},
        onStartImmortalBranchTrain: () => {},
        onStopCultivate: () => {},
        onAttemptBreakthrough: () => {},
        onAttemptV12R29Breakthrough: () => {},
        onRefineRoot: () => {},
        onGoToItemSource: () => {},
        onGoToTrialBoss: () => {},
      })
    );
    assert.ok(cultHtml.includes('祭道稳固'));
    assert.ok(cultHtml.includes('cultivation-v12-r29-breakthrough-btn'));

    const v12Html = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onAttemptR29Breakthrough: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
      })
    );
    assert.ok(v12Html.includes('祭道稳固'));
    assert.ok(v12Html.includes('v12-multiplier-strip'));
    assert.ok(v12Html.includes('v12-r29-breakthrough-btn'));
    // Deep is unachieved -> must carry data-stage-status="locked", NOT achieved
    assert.ok(v12Html.includes('data-stage-status="locked"'));

    // R00-R28 display untouched
    const mortalState = createInitialGameState('凡胎测试', { now: Date.now() });
    mortalState.realmIndex = 5;
    assert.equal(getEffectiveRealmDisplay(mortalState).fullName, REALMS[5].fullName);
    assert.equal(getEffectiveRealmDisplay(mortalState).isR29V12Active, false);
  });
});
