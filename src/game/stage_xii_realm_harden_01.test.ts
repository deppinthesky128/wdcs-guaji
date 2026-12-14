import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PauseModal } from '../components/Modals';
import { TitleScreen } from '../components/TitleScreen';
import { MONSTERS } from './data/maps';
import { REALMS } from './data/realms';
import {
  resolveVerifiedV12AnlanState,
  sanitizeValidV12SageMarks,
  sanitizeValidV12TenFiendIds,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_R29_MULTIPLIER_CEILINGS,
  VOLUME12_SAGE_MARK_LABELS,
  VOLUME12_TEN_FIEND_IDS,
  VOLUME12_XIANDI_INTERNAL_SUBSTAGES,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  investigateExplorationNode,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  listSaveSlots,
  loadSaveSlot,
  trySaveGameToSlot,
} from './systems/saveSystem';
import {
  computeDerivedStats,
  computeV11UnamplifiedStatsForExplore,
} from './systems/statsSystem';
import {
  countValidEquipmentAffixes,
  isV12GearSlotCompatible,
  VALID_EQUIPMENT_AFFIX_STAT_SET,
} from './systems/v12ScalingSystem';
import {
  attemptV12R29InternalBreakthrough,
  checkV12R29InternalBreakthrough,
  cloneVolume12State,
  enterVolume12,
  evaluateV12CombatMechFactor,
  evaluateV12GearMultiplier,
  evaluateV12PanelMultipliers,
  evaluateV12SysMultiplier,
  getEffectiveRealmDisplay,
  syncVolume12Progress,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testSetV12DaoTraceInsight as setV12DaoTraceInsight,
  testSetV12ResearchTrackProgress as setV12ResearchTrackProgress,
} from './testHelpers/v12TestHelpers';
import { EquipmentAffix, EquipmentSlot, GameState, InventoryItem, ItemRarity } from './types';

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

function installMockStorage(): Map<string, string> {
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
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  return store;
}

afterEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: originalLocalStorage,
    configurable: true,
    writable: true,
  });
});

function createR29ModReadyState(name = '稳固测试者'): GameState {
  const s = createInitialGameState(name, { now: Date.now() });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 29;
  s.stage = 'immortal';
  s.level = 300;
  s.spiritRoot.awakened = true;
  s.baseAttributes.strength = 600;
  s.baseAttributes.boneRoot = 550;
  s.baseAttributes.agility = 500;
  s.baseAttributes.comprehension = 480;
  s.copper = 1e14;
  s.cultivationXp = 1e22;
  grantPlotFlag(s, 'flag_v11_volume_completed');
  grantPlotFlag(s, 'flag_v11_local_seal_verified');
  grantPlotFlag(s, 'flag_v11_above_heavens_coords');
  grantPlotFlag(s, 'flag_v11_purified_mirror_rift');
  syncUnlockedMaps(s);
  return s;
}

function makeInventoryEquip(
  itemId: string,
  slotHint: EquipmentSlot,
  rarity: ItemRarity,
  affixCount: number,
  customAffixes?: EquipmentAffix[]
): InventoryItem {
  const affixes: EquipmentAffix[] =
    customAffixes ??
    Array.from({ length: affixCount }, (_, i) => ({
      id: `af_${slotHint}_${itemId}_${i}`,
      stat: i % 2 === 0 ? ('atk' as const) : ('def' as const),
      value: 1000 + i * 100,
      label: `词条${i + 1}`,
    }));
  return {
    uid: `uid_${slotHint}_${itemId}_${Math.random().toString(36).slice(2, 8)}`,
    itemId,
    quantity: 1,
    rarity,
    enhanceLevel: 0,
    locked: false,
    affixes,
  };
}

function grantV12AllMapAndResearchPrereqs(s: GameState): void {
  addItemToInventory(s, 'mat_v12_primordial_l1_fragment', 500);
  addItemToInventory(s, 'mat_v12_primordial_l2_sample', 500);
  s.unlockedMaps.push(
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
  grantPlotFlag(s, 'flag_v12_ch1_channel_complete');
  grantPlotFlag(s, 'flag_v12_ch2_channel_complete');
  grantPlotFlag(s, 'flag_v12_ch3_channel_complete');
  s.volume12!.completedChannels = {
    soulRiver: true,
    emperorTomb: true,
    fourPoles: true,
  };
  for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
    s.volume12!.ancestorsTracker[aid] = {
      suppressedCount: 1,
      revivalObservedCount: 0,
      permanentlyTerminated: false,
    };
  }
  setV12DaoTraceInsight(s, 150);
  setV12ResearchTrackProgress(s, 'consciousness', 100);
  setV12ResearchTrackProgress(s, 'primordial', 100);
  setV12ResearchTrackProgress(s, 'revival', 100);
  testPrepareV12AuthorityEvidenceUpTo(s, 'P3', { preserveExistingResearchAndDao: true });
}

function grantCanonicalAnlanCleared(s: GameState): void {
  grantPlotFlag(s, 'flag_v12_anlan_p1_defeated');
  grantPlotFlag(s, 'flag_v12_anlan_entered_mist');
  grantPlotFlag(s, 'flag_v12_jidao_anlan_defeated');
  grantPlotFlag(s, 'flag_v12_anlan_dark_mark');
  grantPlotFlag(s, 'flag_v12_altar_anlan_cleared');
  s.volume12!.anlanState.xiandiDefeated = true;
  s.volume12!.anlanState.enteredMist = true;
  s.volume12!.anlanState.jidaoDefeated = true;
  s.volume12!.anlanState.darkMarkObtained = true;
  s.volume12!.anlanState.altarProtectorCleared = true;
}

function advanceV12ToDeepJidao(s: GameState, nowBase = 5000): void {
  grantV12AllMapAndResearchPrereqs(s);
  s.volume12!.tenFiendsDefeated = [...VOLUME12_TEN_FIEND_IDS];
  grantCanonicalAnlanCleared(s);
  s.volume12!.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];
  testPrepareV12AuthorityEvidenceUpTo(s, 'P10', { preserveExistingResearchAndDao: true });
  for (let i = 0; i < 14; i += 1) {
    const res = attemptV12R29InternalBreakthrough(s, nowBase + i);
    assert.equal(res.ok, true, `Breakthrough step ${i} failed: ${res.message}`);
  }
  assert.equal(s.volume12?.r29StageId, 'r29_jidao_deep');
}

describe('Stage XII-REALM-HARDEN-01: Cross-Volume Isolation & Growth Integrity Hardening', () => {
  it('H01-01 (AUD-01): node_v11_outer_mist_patrol post-V12 reward matches pre-V12 base & ignores M_panel (zero reverse amplification)', () => {
    // Baseline: claim node_v11_outer_mist_patrol BEFORE entering V12
    const preV12 = createR29ModReadyState('前卷探秘者');
    preV12.codex.monsters['v11_mob_mist_puppet'] = 3;
    const preUnamplified = computeV11UnamplifiedStatsForExplore(preV12);
    const expectedDeltaAtk = Math.max(1, Math.round(preUnamplified.atk * 0.01));

    const preRes = investigateExplorationNode(preV12, 'node_v11_outer_mist_patrol', 1000, () => 0.1);
    assert.equal(preRes.ok, true, preRes.message);
    const preGain = preV12.aboveHeavens?.xiExploreStatBonuses?.atk ?? 0;
    assert.equal(preGain, expectedDeltaAtk);
    assert.equal(preV12.volume12?.v12ExploreStatBonuses?.atk ?? 0, 0);

    // Attack Scenario A: enter V12 at low M_panel (仙帝初踏高原, M_realm = 1.0, gear+sys active) then claim node_v11_outer_mist_patrol
    const lowV12 = createR29ModReadyState('初入V12');
    lowV12.codex.monsters['v11_mob_mist_puppet'] = 3;
    assert.equal(enterVolume12(lowV12, 2000).ok, true);
    lowV12.equipment.weapon = makeInventoryEquip('eq_v12_t3_jidao_origin_sword', 'weapon', 'primordial', 4);
    const lowUnamplifiedBefore = computeV11UnamplifiedStatsForExplore(lowV12);
    const lowFullPanelBefore = computeDerivedStats(lowV12);
    const lowMults = evaluateV12PanelMultipliers(lowV12);
    assert.ok(lowMults.mPanel > 1.5, 'Low V12 with gear must have active M_panel > 1');
    assert.ok(lowFullPanelBefore.atk > lowUnamplifiedBefore.atk * 1.4);

    const lowRes = investigateExplorationNode(lowV12, 'node_v11_outer_mist_patrol', 3000, () => 0.1);
    assert.equal(lowRes.ok, true, lowRes.message);
    const lowGain = lowV12.aboveHeavens?.xiExploreStatBonuses?.atk ?? 0;
    assert.equal(lowGain, Math.max(1, Math.round(lowUnamplifiedBefore.atk * 0.01)));
    assert.ok(
      lowGain < Math.round(lowFullPanelBefore.atk * 0.01) * 0.6,
      `V11 reward (${lowGain}) must NOT use M_panel-inflated atk (${lowFullPanelBefore.atk})`
    );

    // Attack Scenario B: reach 祭道深耕 (M_realm = 300x), then backfill V11 node_v11_outer_mist_patrol
    const maxV12 = createR29ModReadyState('满阶回刷');
    maxV12.codex.monsters['v11_mob_mist_puppet'] = 3;
    assert.equal(enterVolume12(maxV12, 4000).ok, true);
    advanceV12ToDeepJidao(maxV12, 5000);

    const multsAtDeep = evaluateV12PanelMultipliers(maxV12);
    assert.equal(multsAtDeep.mRealm, 300);
    const snapCopyBefore = { ...maxV12.volume12!.v11BaselineSnapshot! };
    const unamplifiedAtDeep = computeV11UnamplifiedStatsForExplore(maxV12);
    const fullPanelAtDeep = computeDerivedStats(maxV12);
    assert.ok(fullPanelAtDeep.atk >= unamplifiedAtDeep.atk * 200);

    const deepRes = investigateExplorationNode(maxV12, 'node_v11_outer_mist_patrol', 6000, () => 0.1);
    assert.equal(deepRes.ok, true, deepRes.message);
    const deepGain = maxV12.aboveHeavens?.xiExploreStatBonuses?.atk ?? 0;
    assert.equal(deepGain, Math.max(1, Math.round(unamplifiedAtDeep.atk * 0.01)));
    assert.equal(deepGain, expectedDeltaAtk, 'With identical non-V12 stats, M_realm=300 gain equals pre-V12 gain');
    assert.ok(deepGain < fullPanelAtDeep.atk * 0.0001, 'M_realm=300 must zero-amplify V11 explore gain');
    assert.deepEqual(maxV12.volume12?.v11BaselineSnapshot, snapCopyBefore, 'V11 snapshot untouched after V11 claim');
  });

  it('H01-02 (AUD-01): V11 puzzle uses unamplified stats, survives reload idempotently without compounding, and preserves V12 xii_ rewards', () => {
    installMockStorage();
    const state = createR29ModReadyState('谜题与重载隔离');
    assert.equal(enterVolume12(state, 1000).ok, true);
    advanceV12ToDeepJidao(state, 2000);

    // Solve V11 puzzle puz_v11_seal_array_calibrate post-V12
    const unamplifiedBefore = computeV11UnamplifiedStatsForExplore(state);
    const puzDefStep1 = Math.max(1, Math.round(unamplifiedBefore.def * 0.01));
    const nodeDefStep2 = Math.max(1, Math.round((unamplifiedBefore.def + puzDefStep1) * 0.01));
    const expectedPuzDef = puzDefStep1 + nodeDefStep2;
    const puzRes = submitPuzzleAttempt(
      state,
      'puz_v11_seal_array_calibrate',
      ['step_purify', 'step_break_shield', 'step_local_seal'],
      () => 0.5 // picks 'def'
    );
    assert.equal(puzRes.ok, true, puzRes.message);
    assert.equal(puzRes.solved, true);
    assert.equal(state.aboveHeavens?.xiExploreStatBonuses?.def, expectedPuzDef);
    assert.ok((state.lore?.plotFlags ?? []).includes('flag_v11_puzzle_seal_calibrated'));

    // Also verify non-stat V11 node rewards still grant normally alongside unamplified stat gain
    state.codex.monsters['v11_mob_mist_puppet'] = 3;
    const copperBefore = state.copper;
    const nodeRes = investigateExplorationNode(state, 'node_v11_outer_mist_patrol', 4000, () => 0.1);
    assert.equal(nodeRes.ok, true, nodeRes.message);
    assert.ok((state.lore?.plotFlags ?? []).includes('flag_v11_outer_patrol_done'));
    assert.ok(state.copper >= copperBefore);
    assert.equal(
      state.inventory.find((x) => x.itemId === 'mat_v11_pure_jade_ash')?.quantity,
      4
    );

    // Save + encrypted export/import + reload idempotence check (flat add, zero M_panel multiplication or compounding)
    const statsAfterV11Claim = computeDerivedStats(state);
    assert.equal(trySaveGameToSlot('slot_1', state, { now: Date.now() }).ok, true);
    const loaded1 = loadSaveSlot('slot_1', Date.now());
    assert.equal(loaded1.ok, true);
    if (!loaded1.ok) throw new Error('Expected slot_1 load to succeed');
    assert.equal(computeDerivedStats(loaded1.state).atk, statsAfterV11Claim.atk);
    assert.equal(computeDerivedStats(loaded1.state).def, statsAfterV11Claim.def);
    assert.equal(
      loaded1.state.aboveHeavens?.xiExploreStatBonuses?.def,
      expectedPuzDef
    );

    const encToken = exportEncryptedSave(loaded1.state, Date.now());
    assert.equal(typeof encToken, 'string');
    const imp = importEncryptedSave(encToken, Date.now());
    assert.equal(imp.ok, true);
    if (!imp.ok) throw new Error('Expected encrypted import to succeed');
    assert.equal(computeDerivedStats(imp.state).atk, statsAfterV11Claim.atk);
    assert.equal(computeDerivedStats(imp.state).def, statsAfterV11Claim.def);

    // V12 xii_ exploration still computes 1% from V12 computeDerivedStats and stores in v12ExploreStatBonuses
    const v12State = imp.state;
    v12State.currentMapId = 'xii_m01_wan_hun_ferry';
    const v12DerivedBefore = computeDerivedStats(v12State);
    v12State.exploration.completedNodes = v12State.exploration.completedNodes.filter(
      (id) => id !== 'node_v12_m01_ferry_anomaly'
    );
    const startObs = startTimedExploration(v12State, 'node_v12_m01_ferry_anomaly', 5000);
    assert.equal(startObs.ok, true, startObs.message);
    const completed = tickExplorationTimers(v12State, 3);
    assert.ok(completed.includes('node_v12_m01_ferry_anomaly'));
    const v12Bonuses = v12State.volume12?.v12ExploreStatBonuses ?? { atk: 0, def: 0, maxHp: 0 };
    const rolledKey = (['atk', 'def', 'maxHp'] as const).find((k) => (v12Bonuses[k] ?? 0) > 0);
    assert.ok(rolledKey, 'V12 xii_ node must grant a positive bonus into v12ExploreStatBonuses');
    assert.equal(
      v12State.aboveHeavens?.xiExploreStatBonuses?.atk,
      loaded1.state.aboveHeavens?.xiExploreStatBonuses?.atk,
      'V12 exploration must never mutate V11 xiExploreStatBonuses'
    );
    assert.equal(
      v12State.aboveHeavens?.xiExploreStatBonuses?.def,
      loaded1.state.aboveHeavens?.xiExploreStatBonuses?.def,
      'V12 exploration must never mutate V11 xiExploreStatBonuses.def'
    );
    assert.ok(
      v12DerivedBefore[rolledKey!] > unamplifiedBefore[rolledKey!] * 100 &&
        (v12Bonuses[rolledKey!] ?? 0) >= Math.round(v12DerivedBefore[rolledKey!] * 0.01) * 0.9,
      'V12 xii_ node retains legitimate V12 scaling'
    );
  });

  it('H02-01 (AUD-02): enforces strict whitelists & deduplication on tenFiendsDefeated and sageMarks across M_sys, η_mech, breakthroughs, altar & save load', () => {
    installMockStorage();
    const state = createR29ModReadyState('伪造白名单拦截');
    assert.equal(enterVolume12(state, 1000).ok, true);
    grantV12AllMapAndResearchPrereqs(state);
    grantCanonicalAnlanCleared(state);

    // 1. Forge 10 arbitrary tenFiend IDs & 6 arbitrary sageMarks
    state.volume12!.tenFiendsDefeated = Array.from({ length: 10 }, (_, i) => `fake_fiend_${i}`);
    state.volume12!.sageMarks = ['印记1', '印记2', '印记3', '印记4', '印记5', '印记6'];

    const forgedSys = evaluateV12SysMultiplier(state);
    assert.equal(forgedSys.mSys, 1.35, 'Forged fiends & sageMarks yield only channels(0.12)+anlan(0.11)+daoTrace(0.12)=0.35 -> 1.35');

    // Forged 3 sageMarks give ZERO η_mech boost
    const forgedMech = evaluateV12CombatMechFactor(state, MONSTERS.v12_mob_grey_fog_trooper);
    assert.equal(forgedMech.offenseMult, 1, 'Forged sageMarks must not activate η_mech sage bonus');

    // Forged sageMarks block altar 'sages' route even when on XII-24 altar map
    state.unlockedMaps.push(VOLUME12_ALTAR_FINAL_MAP_ID);
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    const altarForged = triggerAltarFinalBattle(state, 'sages', 2000);
    assert.equal(altarForged.ok, false);
    assert.ok(
      altarForged.message.includes('先贤印记') || altarForged.message.includes('P10'),
      altarForged.message
    );

    // Advance R29 Xiandi substages + Half-step Jidao 1 (3 transitions) -> verify r29_half_jidao_2 blocks forged tenFiends
    for (let i = 0; i < 3; i += 1) {
      const r = attemptV12R29InternalBreakthrough(state, 3000 + i);
      assert.equal(r.ok, true, r.message);
    }
    assert.equal(state.volume12?.r29StageId, 'r29_half_jidao_1');
    assert.equal(state.volume12?.r29InternalTier, 1);
    const half2Blocked = checkV12R29InternalBreakthrough(state);
    assert.equal(half2Blocked.canBreakthrough, false);
    assert.equal(attemptV12R29InternalBreakthrough(state, 4000).ok, false);

    // 2. Duplicate legal IDs must deduplicate to 1 each
    state.volume12!.tenFiendsDefeated = Array.from({ length: 10 }, () => VOLUME12_TEN_FIEND_IDS[0]);
    state.volume12!.sageMarks = Array.from({ length: 6 }, () => VOLUME12_SAGE_MARK_LABELS[0]);
    assert.deepEqual(sanitizeValidV12TenFiendIds(state.volume12!.tenFiendsDefeated), [VOLUME12_TEN_FIEND_IDS[0]]);
    assert.deepEqual(sanitizeValidV12SageMarks(state.volume12!.sageMarks), [VOLUME12_SAGE_MARK_LABELS[0]]);

    // 3. Mixed valid + forged counts only valid unique entries
    state.volume12!.tenFiendsDefeated = [
      VOLUME12_TEN_FIEND_IDS[0],
      'bogus_a',
      VOLUME12_TEN_FIEND_IDS[1],
      VOLUME12_TEN_FIEND_IDS[0],
    ];
    state.volume12!.sageMarks = [
      VOLUME12_SAGE_MARK_LABELS[0],
      '假印记',
      VOLUME12_SAGE_MARK_LABELS[1],
      VOLUME12_SAGE_MARK_LABELS[2],
      VOLUME12_SAGE_MARK_LABELS[0],
    ];
    const mixedSys = evaluateV12SysMultiplier(state);
    // channels(0.12) + fiends(2*0.015=0.03) + anlan(0.11) + sages(3*0.02=0.06) + daoTrace(0.12) = 1.44
    assert.ok(Math.abs(mixedSys.mSys - 1.44) < 1e-9);
    // 3 genuine valid sageMarks DO activate η_mech sage bonus
    const validThreeMech = evaluateV12CombatMechFactor(state, MONSTERS.v12_mob_grey_fog_trooper);
    assert.ok(validThreeMech.offenseMult > 1.0);

    // 4. cloneVolume12State, syncVolume12Progress, encrypted import clean out forged entries while preserving genuine flags/IDs
    const cloned = cloneVolume12State(state.volume12, {
      plotFlags: state.lore?.plotFlags,
      defeatedBosses: state.defeatedBosses,
    });
    assert.deepEqual(cloned?.tenFiendsDefeated, [VOLUME12_TEN_FIEND_IDS[0], VOLUME12_TEN_FIEND_IDS[1]]);
    assert.deepEqual(cloned?.sageMarks, [
      VOLUME12_SAGE_MARK_LABELS[0],
      VOLUME12_SAGE_MARK_LABELS[1],
      VOLUME12_SAGE_MARK_LABELS[2],
    ]);

    syncVolume12Progress(state);
    assert.deepEqual(state.volume12!.tenFiendsDefeated, [VOLUME12_TEN_FIEND_IDS[0], VOLUME12_TEN_FIEND_IDS[1]]);

    const encToken = exportEncryptedSave(state, Date.now());
    const imp = importEncryptedSave(encToken, Date.now());
    assert.equal(imp.ok, true);
    if (!imp.ok) throw new Error('Expected encrypted import to succeed');
    assert.deepEqual(imp.state.volume12!.tenFiendsDefeated, [VOLUME12_TEN_FIEND_IDS[0], VOLUME12_TEN_FIEND_IDS[1]]);
    assert.deepEqual(imp.state.volume12!.sageMarks, [
      VOLUME12_SAGE_MARK_LABELS[0],
      VOLUME12_SAGE_MARK_LABELS[1],
      VOLUME12_SAGE_MARK_LABELS[2],
    ]);

    // 5. Genuine tenFiends advance to half_jidao_6, while remaining forged sageMarks STILL block half_jidao_7; genuine 6 canonical marks complete r29_jidao_initial & altar 'sages'
    state.volume12!.tenFiendsDefeated = [...VOLUME12_TEN_FIEND_IDS];
    state.volume12!.sageMarks = ['假印记1', '假印记2', '假印记3'];
    testPrepareV12AuthorityEvidenceUpTo(state, 'P6', { preserveExistingResearchAndDao: true });
    for (let i = 0; i < 5; i += 1) {
      assert.equal(attemptV12R29InternalBreakthrough(state, 5000 + i).ok, true); // -> half_2..half_6
    }
    assert.equal(state.volume12?.r29StageId, 'r29_half_jidao_6');
    assert.equal(checkV12R29InternalBreakthrough(state).canBreakthrough, false); // half_7 requires 2 real sageMarks
    state.volume12!.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];
    testPrepareV12AuthorityEvidenceUpTo(state, 'P9', { preserveExistingResearchAndDao: true });
    assert.equal(evaluateV12SysMultiplier(state).mSys, VOLUME12_R29_MULTIPLIER_CEILINGS.M_SYS_MAX);
    for (let i = 0; i < 4; i += 1) {
      assert.equal(attemptV12R29InternalBreakthrough(state, 5010 + i).ok, true); // -> half_7, 8, 9, jidao_initial
    }
    assert.equal(state.volume12?.r29StageId, 'r29_jidao_initial');
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 120);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 240);
    testPrepareV12AuthorityEvidenceUpTo(state, 'P10');
    grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(state);
    for (let i = 0; i < 2; i += 1) {
      assert.equal(attemptV12R29InternalBreakthrough(state, 5020 + i).ok, true); // -> jidao_stable, jidao_deep
    }
    assert.equal(state.volume12?.r29StageId, 'r29_jidao_deep');
    assert.equal(triggerAltarFinalBattle(state, 'sages', 6000).ok, true);
  });

  it('H03-01 (AUD-03): corroborates anlanState against plotFlags or defeatedBosses across clone, sync, M_sys, breakthrough & save/reload', () => {
    installMockStorage();
    // 1. Bare forged anlanState booleans without plotFlags or defeatedBosses
    const forged = createR29ModReadyState('伪造安澜');
    assert.equal(enterVolume12(forged, 1000).ok, true);
    grantV12AllMapAndResearchPrereqs(forged);
    for (const fid of VOLUME12_TEN_FIEND_IDS) {
      if (!forged.defeatedBosses.includes(fid)) forged.defeatedBosses.push(fid);
    }
    forged.volume12!.tenFiendsDefeated = [...VOLUME12_TEN_FIEND_IDS];
    forged.volume12!.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];

    // Advance Xiandi substages + Half-step Jidao 1..3 (only needs channels + insight) -> right before r29_half_jidao_4
    for (let i = 0; i < 5; i += 1) {
      assert.equal(attemptV12R29InternalBreakthrough(forged, 2000 + i).ok, true);
    }
    assert.equal(forged.volume12?.r29StageId, 'r29_half_jidao_3');

    // Forge bare Anlan booleans without any flag or defeatedBosses
    forged.volume12!.anlanState = {
      enteredMist: true,
      xiandiDefeated: true,
      jidaoDefeated: true,
      darkMarkObtained: true,
      altarProtectorCleared: true,
    };

    const sysForged = evaluateV12SysMultiplier(forged);
    // Expected: max(1.62) minus anlan(0.11) = 1.51
    assert.ok(Math.abs(sysForged.mSys - 1.51) < 1e-9, `Uncorroborated Anlan must give 0 bonus, got mSys=${sysForged.mSys}`);

    // r29_half_jidao_4 gate MUST block because xiandiDefeated is uncorroborated
    const chk = checkV12R29InternalBreakthrough(forged);
    assert.equal(chk.canBreakthrough, false);
    assert.equal(attemptV12R29InternalBreakthrough(forged, 3000).ok, false);

    // cloneVolume12State & syncVolume12Progress fail-closed to false
    const sanitized = cloneVolume12State(forged.volume12, {
      plotFlags: forged.lore?.plotFlags,
      defeatedBosses: forged.defeatedBosses,
    });
    assert.equal(sanitized?.anlanState.xiandiDefeated, false);
    assert.equal(sanitized?.anlanState.jidaoDefeated, false);
    assert.equal(sanitized?.anlanState.altarProtectorCleared, false);
    assert.equal(sanitized?.anlanState.enteredMist, false);
    assert.equal(sanitized?.anlanState.darkMarkObtained, false);

    syncVolume12Progress(forged);
    assert.equal(forged.volume12!.anlanState.xiandiDefeated, false);

    // 2. Real evidence via defeatedBosses (with zero Anlan plotFlags) corroborates Anlan booleans & survives sync + save/reload
    const byBoss = createR29ModReadyState('战败实证安澜');
    assert.equal(enterVolume12(byBoss, 1000).ok, true);
    byBoss.defeatedBosses = [
      'v12_boss_anlan_xiandi',
      'v12_boss_anlan_jidao',
      'v12_boss_anlan_altar_protector',
    ];
    // Conservative check: if anlanState booleans are still false, sync keeps them false
    syncVolume12Progress(byBoss);
    assert.equal(byBoss.volume12!.anlanState.xiandiDefeated, false);
    // Once genuine combat defeat flags on anlanState are set alongside defeatedBosses, sync & save/reload retain them
    byBoss.volume12!.anlanState.xiandiDefeated = true;
    byBoss.volume12!.anlanState.jidaoDefeated = true;
    byBoss.volume12!.anlanState.altarProtectorCleared = true;
    syncVolume12Progress(byBoss);
    assert.equal(byBoss.volume12!.anlanState.xiandiDefeated, true);
    assert.equal(byBoss.volume12!.anlanState.jidaoDefeated, true);
    assert.equal(byBoss.volume12!.anlanState.altarProtectorCleared, true);

    assert.equal(trySaveGameToSlot('slot_2', byBoss, { now: Date.now() }).ok, true);
    const loadedBoss = loadSaveSlot('slot_2', Date.now());
    assert.equal(loadedBoss.ok, true);
    if (!loadedBoss.ok) throw new Error('Expected slot_2 load to succeed');
    assert.equal(loadedBoss.state.volume12!.anlanState.xiandiDefeated, true);
    assert.equal(loadedBoss.state.volume12!.anlanState.jidaoDefeated, true);
    assert.equal(loadedBoss.state.volume12!.anlanState.altarProtectorCleared, true);

    // 3. Inconsistent save: boolean false even though plotFlag exists -> conservative false until synced/resolved consistently
    const inconsistentResolved = resolveVerifiedV12AnlanState(
      {
        enteredMist: false,
        xiandiDefeated: false,
        jidaoDefeated: true,
        darkMarkObtained: false,
        altarProtectorCleared: false,
      },
      { plotFlags: ['flag_v12_anlan_p1_defeated'], defeatedBosses: [] }
    );
    assert.equal(inconsistentResolved.xiandiDefeated, false, 'boolean false stays false even with flag');
    assert.equal(inconsistentResolved.jidaoDefeated, false, 'jidaoDefeated=true without evidence clears to false');
  });

  it('H04-01 (AUD-04): rejects slot-mismatched gear and invalid/NaN/non-positive affixes while preserving genuine gear scaling and 12.5x cap', () => {
    const state = createR29ModReadyState('装备词条校验');
    assert.equal(enterVolume12(state, 1000).ok, true);

    // 1. Place V12 weapon (slot: 'weapon') inside ring1 slot -> rejected
    const fakeRingWeapon = makeInventoryEquip('eq_v12_t3_jidao_origin_sword', 'ring1', 'primordial', 4);
    state.equipment.ring1 = fakeRingWeapon;
    assert.equal(isV12GearSlotCompatible('weapon', 'ring1'), false);
    assert.equal(isV12GearSlotCompatible('ring1', 'ring2'), true);
    assert.equal(isV12GearSlotCompatible('ring', 'ring3'), true);

    const mismatchedGearRes = evaluateV12GearMultiplier(state);
    assert.equal(mismatchedGearRes.mGear, 1, 'Weapon inside ring1 must be ignored by evaluateV12GearMultiplier');

    // 2. Equip armor in weapon slot & shoes in top slot -> both ignored
    delete state.equipment.ring1;
    state.equipment.weapon = makeInventoryEquip('eq_v12_t3_ancestor_crown_armor', 'weapon', 'primordial', 4);
    state.equipment.top = makeInventoryEquip('eq_v12_t3_void_step_greaves', 'top', 'primordial', 4);
    assert.equal(evaluateV12GearMultiplier(state).mGear, 1, 'Armor in weapon slot & shoes in top slot must be ignored');

    // 3. Invalid affixes: bogus stat key, NaN, Infinity, <= 0, non-number string
    const badAffixes: EquipmentAffix[] = [
      { id: 'b1', stat: 'not_a_real_stat' as EquipmentAffix['stat'], value: 9999, label: '伪造1' },
      { id: 'b2', stat: 'atk', value: Number.NaN, label: '伪造NaN' },
      { id: 'b3', stat: 'def', value: Number.POSITIVE_INFINITY, label: '伪造Inf' },
      { id: 'b4', stat: 'maxHp', value: -50, label: '伪造负值' },
      { id: 'b5', stat: 'critRate', value: 0, label: '伪造零值' },
      { id: 'b6', stat: 'atk', value: '500' as unknown as number, label: '伪造字符串' },
    ];
    const genuineWeaponBadAffix = makeInventoryEquip('eq_v12_t3_jidao_origin_sword', 'weapon', 'primordial', 0, badAffixes);
    assert.equal(VALID_EQUIPMENT_AFFIX_STAT_SET.has('atk'), true);
    assert.equal(VALID_EQUIPMENT_AFFIX_STAT_SET.has('not_a_real_stat'), false);
    assert.equal(countValidEquipmentAffixes(genuineWeaponBadAffix.affixes), 0);

    state.equipment = {};
    state.equipment.weapon = genuineWeaponBadAffix;
    // Weapon matches 'weapon' slot (T3 2.8 * enh(0.35) * rarity(1.0) * affix(0.65) = 0.637) => mGear = 1.637
    assert.ok(Math.abs(evaluateV12GearMultiplier(state).mGear - 1.637) < 1e-9);
    state.equipment.weapon = makeInventoryEquip('eq_v12_t3_jidao_origin_sword', 'weapon', 'primordial', 4);
    assert.ok(Math.abs(evaluateV12GearMultiplier(state).mGear - 1.98) < 1e-9);

    // 4. Genuine rings in ring1..ring4 with 4 valid affixes + genuine V12 armor/shoes/cloak count properly & respect 12.5x cap
    state.equipment.weapon = makeInventoryEquip('eq_v12_t3_jidao_origin_sword', 'weapon', 'primordial', 4);
    state.equipment.top = makeInventoryEquip('eq_v12_t3_ancestor_crown_armor', 'top', 'primordial', 4);
    state.equipment.shoes = makeInventoryEquip('eq_v12_t3_void_step_greaves', 'shoes', 'primordial', 4);
    state.equipment.cloak = makeInventoryEquip('eq_v12_t2_fiends_guard_cloak', 'cloak', 'immortal', 4);
    state.equipment.ring1 = makeInventoryEquip('eq_v11_beginningless_ring', 'ring1', 'primordial', 4);
    state.equipment.ring2 = makeInventoryEquip('eq_jade_ring', 'ring2', 'primordial', 4);
    state.equipment.ring3 = makeInventoryEquip('eq_mod_bone_seal_ring', 'ring3', 'primordial', 4);
    state.equipment.ring4 = makeInventoryEquip('eq_mod_bone_ruler_ring', 'ring4', 'primordial', 4);
    const ringBonusCheck = evaluateV12GearMultiplier(state);
    assert.ok(ringBonusCheck.mGear > 6.0 && ringBonusCheck.mGear <= VOLUME12_R29_MULTIPLIER_CEILINGS.M_GEAR_MAX);
  });

  it('H05-01 (AUD-06): unifies realm display across TitleScreen (slot card, details, backup preview), PauseModal, and R00..R29', () => {
    installMockStorage();
    // 1. Verify getEffectiveRealmDisplay parity for R00..R28 and pre-V12 R29
    for (let idx = 0; idx <= 28; idx += 1) {
      const s = createInitialGameState(`R${idx}`, { now: Date.now() });
      s.realmIndex = idx;
      const disp = getEffectiveRealmDisplay(s);
      assert.equal(disp.isR29V12Active, false);
      assert.equal(disp.fullName, REALMS[idx].fullName);
    }

    // 2. Build states for R00 (slot_1), R29 entry (slot_2), and R29 祭道深耕 (slot_3 + RECOVERY_REQUIRED backup)
    const slot1State = createInitialGameState('凡人甲', { now: Date.now() });
    assert.equal(trySaveGameToSlot('slot_1', slot1State, { now: Date.now() }).ok, true);

    const slot2State = createR29ModReadyState('仙帝乙');
    assert.equal(enterVolume12(slot2State, 1000).ok, true);
    assert.equal(getEffectiveRealmDisplay(slot2State).fullName, `仙帝境 · ${VOLUME12_XIANDI_INTERNAL_SUBSTAGES[0].label}`);
    assert.equal(trySaveGameToSlot('slot_2', slot2State, { now: Date.now() }).ok, true);

    const slot3State = createR29ModReadyState('祭道丙');
    assert.equal(enterVolume12(slot3State, 1000).ok, true);
    advanceV12ToDeepJidao(slot3State, 3000);
    assert.equal(getEffectiveRealmDisplay(slot3State).fullName, '祭道深耕');
    assert.equal(trySaveGameToSlot('slot_3', slot3State, { now: Date.now() }).ok, true);

    const entries = listSaveSlots(Date.now());
    const titleHtml = renderToStaticMarkup(
      React.createElement(TitleScreen, {
        slots: entries,
        selectedSlotId: 'slot_3',
      })
    );
    assert.ok(titleHtml.includes(REALMS[0].fullName), 'TitleScreen shows R00 fullName for slot_1');
    assert.ok(
      titleHtml.includes(`仙帝境 · ${VOLUME12_XIANDI_INTERNAL_SUBSTAGES[0].label}`),
      'TitleScreen shows R29 entry V12 realm for slot_2'
    );
    assert.ok(titleHtml.includes('祭道深耕'), 'TitleScreen shows 祭道深耕 for slot_3');

    // Simulate RECOVERY_REQUIRED with backup state at 祭道深耕
    const store = installMockStorage();
    assert.equal(trySaveGameToSlot('slot_4', slot3State, { now: Date.now() }).ok, true);
    slot3State.copper += 1;
    assert.equal(trySaveGameToSlot('slot_4', slot3State, { now: Date.now() }).ok, true);
    const mainKey = Array.from(store.keys()).find((k) => k.includes('slot_4') && !k.includes('backup'));
    assert.ok(mainKey, 'Must locate slot_4 main storage key');
    store.delete(mainKey!);

    const recoveryEntries = listSaveSlots(Date.now());
    const recoveryHtml = renderToStaticMarkup(
      React.createElement(TitleScreen, {
        slots: recoveryEntries,
        selectedSlotId: 'slot_4',
        onRecoverSlotBackup: () => ({ ok: true, message: 'recovered' }),
      })
    );
    assert.ok(recoveryHtml.includes('祭道深耕'), 'Backup recovery preview must display 祭道深耕 instead of bare 仙帝境');

    // PauseModal SSR consistency check
    const pauseHtml = renderToStaticMarkup(
      React.createElement(PauseModal, {
        onResume: () => {},
        onReturnTitle: () => {},
        combatPower: 1234567,
        realmName: getEffectiveRealmDisplay(slot3State).fullName,
        totalKills: 99,
        activeSlotLabel: '存档槽位 3',
      })
    );
    assert.ok(pauseHtml.includes('祭道深耕'));
  });
});
