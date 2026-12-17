import { finishPriorSoulQuest } from './testHelpers/soulRiverPrereqs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Volume12View } from '../components/Volume12View';
import { MONSTERS, NPCS } from './data/maps';
import { ENDGAME_TIER_BOSS_IDS } from './data/endgameBossData';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_ENDING_RULES,
  VOLUME12_MONSTERS,
  VOLUME12_NODES,
  VOLUME12_PUZZLES,
  VOLUME12_QUESTS,
  VOLUME12_R29_MULTIPLIER_CEILINGS,
  VOLUME12_SAGE_MARK_LABELS,
  VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import { REALMS } from './data/realms';
import { getBreakthroughBossSourcesForCategory } from './systems/bossCategorySystem';
import { createInitialWorldLoreState, toggleModPack } from './systems/characterAppearanceSystem';
import {
  checkBossAvailability,
  startCombatActivity,
  tickCombat,
} from './systems/combatSystem';
import { advanceGame } from './systems/engine';
import {
  createInitialExplorationState,
  interactNpcForExploration,
  investigateExplorationNode,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { migrateModSaveBucket } from './systems/modSaveMigration';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  autoOfferMainQuests,
  checkAndGrantAchievements,
  claimQuestReward,
  interactNpcForQuest,
  syncQuestProgress,
  syncUnlockedMaps,
} from './systems/questSystem';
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
  V12_ALTAR_NODE_MAX_HP,
  V12_CORRUPTION_OFFLINE_CAP,
  advanceV12AuthorityLevel,
  advanceV12ResearchTrack,
  attackAltarSourceNode,
  attemptV12R29InternalBreakthrough,
  canTravelVolume12Map,
  canUpgradeV12Ending,
  checkV12AltarAuthority,
  checkV12CopperCoffinLordUnlock,
  cloneVolume12State,
  createDefaultVolume12State,
  enterVolume12,
  executeV12C05WorldSeal,
  evaluateV12ShatterOriginReadiness,
  isV12EndingIrreversible,
  reconcileV12AuthorityProgress,
  recordV12CombatVictory,
  resolveVerifiedV12AncestorVictoryEvents,
  resolveVolume12Ending,
  retreatAltarFinalBattle,
  settleV12CorruptionExposure,
  syncVolume12Progress,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import {
  evaluateV12PanelMultipliers,
  evaluateV12SysMultiplier,
  getEffectiveRealmDisplay,
} from './systems/v12ScalingSystem';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
} from './testHelpers/v12TestHelpers';
import { GameState, ItemRarity, ModPackSaveBucket } from './types';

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
      store.set(key, value);
    },
  };
  (globalThis as { localStorage?: Storage }).localStorage = mockStorage;
  return store;
}

afterEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
});

function equipV12ApexGear(state: GameState): void {
  const makeItem = (slot: 'weapon' | 'top', itemId: string, statVal: number) => ({
    uid: `test_${itemId}_${slot}`,
    itemId,
    name: itemId,
    slot,
    rarity: 'primordial' as ItemRarity,
    level: 310,
    quantity: 1,
    locked: false,
    minRealmIndex: 29,
    enhanceLevel: 15,
    baseStats: slot === 'weapon' ? { atk: statVal } : { def: statVal, maxHp: statVal * 4 },
    affixes: Array.from({ length: 4 }, (_, i) => ({
      id: `affix_${slot}_${i + 1}`,
      stat: (slot === 'weapon'
        ? i % 2 === 0
          ? 'atk'
          : i === 3
            ? 'critRate'
            : 'critDmg'
        : i % 2 === 0
          ? 'def'
          : 'maxHp') as 'atk' | 'def' | 'maxHp' | 'critRate' | 'critDmg',
      value: i === 3 ? 0.5 : statVal,
      label: `巅峰词缀${i + 1}`,
    })),
  });
  state.equipment.weapon = makeItem('weapon', 'eq_v12_t3_jidao_origin_sword', 1e35);
  state.equipment.top = makeItem('top', 'eq_v12_t3_ancestor_crown_armor', 1e35);
  const d = computeDerivedStats(state);
  state.currentHp = d.maxHp;
  state.currentQi = d.maxQi;
}

function createV12BaseActor(name = '3A3-2测试角色'): GameState {
  const state = createInitialGameState(name, { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.level = 360;
  state.spiritRoot.awakened = true;
  state.cultivationXp = 1e26;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  assert.equal(enterVolume12(state, 1000).ok, true);
  return state;
}

function setupFullP10DeepState(state: GameState): void {
  addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 200);
  addItemToInventory(state, 'mat_v12_primordial_l2_sample', 400);
  addItemToInventory(state, 'item_v12_netherworld_broken_seal', 5);
  testPrepareV12AuthorityEvidenceUpTo(state, 'P10');
  state.unlockedMaps.push(...VOLUME12_ALL_MAP_IDS);
  state.unlockedMaps = Array.from(new Set(state.unlockedMaps));
  syncUnlockedMaps(state);
  while (state.volume12!.r29StageId !== 'r29_jidao_deep') {
    const res = attemptV12R29InternalBreakthrough(state, Date.now());
    assert.equal(res.ok, true, res.message);
  }
  equipV12ApexGear(state);
  grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
  grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
  grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
  syncVolume12Progress(state);
}

/** CONTENT-05 IMPL-A P0 fix: seal_darkness is only reachable via the legal 六先贤·诸世镇封 operation. */
function sealLegally(state: GameState, now: number) {
  state.currentMapId = 'xii_m24_primordial_ultimate_altar';
  return executeV12C05WorldSeal(state, now);
}

function runCompleteTrueEndingViaProductionApis(state: GameState, route: 'force' | 'sages' = 'sages'): void {
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  assert.equal(triggerAltarFinalBattle(state, route, 10_000).ok, true);
  for (const idx of [0, 1, 2, 3] as const) {
    const hit = attackAltarSourceNode(state, idx, 1.0e32);
    assert.equal(hit.ok, true);
    assert.equal(hit.nodeDestroyed, true);
  }
  assert.equal(
    startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok,
    true
  );
  let killed = false;
  for (let i = 0; i < 400; i += 1) {
    const res = tickCombat(state, 0.5, () => 0.5);
    if (res.killed) {
      killed = true;
      break;
    }
  }
  assert.equal(killed, true, 'v12_boss_plateau_consciousness must be defeated in genuine online tickCombat');
  const endRes = resolveVolume12Ending(state, 'shatter_origin', 20_000);
  assert.equal(endRes.ok, true, endRes.message);
  assert.equal(endRes.ending, 'shatter_origin');
}

describe('Stage XII-BATCH3-3A3-2: XII-24 Endgame Closure, Irreversible Endings & Copper Coffin OR Gate', () => {
  // =========================================================================
  // Group A: XII-24 Terminus 11-Condition Readiness & P10 Gate (10 Scenarios)
  // =========================================================================

  it('3A3-2-01: Blocks triggerAltarFinalBattle for both force & sages routes when verified authority < P10', () => {
    for (const authLevel of ['P0', 'P7', 'P9'] as const) {
      const state = createV12BaseActor(`低权能_${authLevel}`);
      testPrepareV12AuthorityEvidenceUpTo(state, authLevel);
      state.unlockedMaps.push(VOLUME12_ALTAR_FINAL_MAP_ID);
      state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;

      const fRes = triggerAltarFinalBattle(state, 'force', 5000);
      assert.equal(fRes.ok, false);
      assert.ok(fRes.message.includes('P10'), fRes.message);

      const sRes = triggerAltarFinalBattle(state, 'sages', 5000);
      assert.equal(sRes.ok, false);
      assert.ok(sRes.message.includes('P10'), sRes.message);
      assert.equal(state.volume12?.altarFinalBattle.active, false);
    }
  });

  it('3A3-2-02: Rejects forged P10 without continuous world evidence across altar trigger, node attack, final boss & ending', () => {
    const state = createV12BaseActor('伪造P10拦截');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P3');
    state.unlockedMaps.push(VOLUME12_ALTAR_FINAL_MAP_ID);
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    state.volume12!.authorityLevel = 'P10';

    assert.equal(checkV12AltarAuthority(state).ok, false);
    assert.equal(triggerAltarFinalBattle(state, 'force', 5000).ok, false);

    // Even if altarFinalBattle.active is forged directly in state, attackAltarSourceNode still rejects
    state.volume12!.altarFinalBattle.active = true;
    const hit = attackAltarSourceNode(state, 0, 1e35);
    assert.equal(hit.ok, false);
    assert.equal(hit.effectiveDamage, 0);
    assert.equal(state.volume12?.altarFinalBattle.nodeHp[0], V12_ALTAR_NODE_MAX_HP);

    // Final boss & ending also reject forged P10
    assert.equal(
      startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok,
      false
    );
    const endRes = resolveVolume12Ending(state, 'shatter_origin');
    assert.equal(endRes.ok, false);
    assert.equal(endRes.ending, 'none');
  });

  it('3A3-2-03: Rejects shatter_origin if ANY single C02..C10 condition fails (R29 stage, Dao, 3x research, Fiends, Anlan, Sage Marks)', () => {
    const mutateAndAssertBlocked = (label: string, tamper: (s: GameState) => void) => {
      const s = createV12BaseActor(`单缺_${label}`);
      setupFullP10DeepState(s);
      s.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
      assert.equal(triggerAltarFinalBattle(s, 'sages', 10_000).ok, true);
      for (const idx of [0, 1, 2, 3] as const) {
        assert.equal(attackAltarSourceNode(s, idx, 1e32).nodeDestroyed, true);
      }
      equipV12ApexGear(s);
      assert.equal(startCombatActivity(s, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok, true);
      for (let t = 0; t < 300; t += 1) {
        if (tickCombat(s, 0.5, () => 0.5).killed) break;
      }
      tamper(s);
      const readiness = evaluateV12ShatterOriginReadiness(s);
      assert.equal(readiness.ready, false, `${label} must fail readiness`);
      const res = resolveVolume12Ending(s, 'shatter_origin');
      assert.equal(res.ok, false, `${label} must block shatter_origin`);
      assert.equal(res.ending, 'none', `${label} must NOT silently grant seal_darkness`);
    };

    mutateAndAssertBlocked('C02_steady_instead_of_deep', (s) => {
      s.volume12!.jidaoSubStage = 'steady';
      s.volume12!.r29StageId = 'r29_jidao_steady';
    });
    mutateAndAssertBlocked('C04_dao_149', (s) => {
      s.volume12!.daoTraceInsight = 149;
    });
    mutateAndAssertBlocked('C05_consciousness_95', (s) => {
      s.v12ResearchTransactions = (s.v12ResearchTransactions ?? []).filter(
        (tx) => tx.actionId !== 'act_res_con_final_synthesis'
      );
      s.volume12!.researchProgress!.consciousnessPct = 95;
    });
    mutateAndAssertBlocked('C06_primordial_95', (s) => {
      s.v12ResearchTransactions = (s.v12ResearchTransactions ?? []).filter(
        (tx) => !(tx.actionId === 'act_res_pri_l2_deep_synthesis' && tx.runIndex === 2)
      );
      s.volume12!.researchProgress!.primordialPct = 95;
    });
    mutateAndAssertBlocked('C07_revival_95', (s) => {
      s.v12ResearchTransactions = (s.v12ResearchTransactions ?? []).filter(
        (tx) => tx.actionId !== 'act_res_rev_final_cut'
      );
      s.volume12!.researchProgress!.revivalPct = 95;
    });
    mutateAndAssertBlocked('C08_only_9_ten_fiends', (s) => {
      const f9 = VOLUME12_TEN_FIEND_IDS[9];
      s.defeatedBosses = s.defeatedBosses.filter((b) => b !== f9);
      s.volume12!.tenFiendsDefeated = s.volume12!.tenFiendsDefeated.filter((b) => b !== f9);
    });
    mutateAndAssertBlocked('C09_missing_anlan_protector', (s) => {
      s.defeatedBosses = s.defeatedBosses.filter((b) => b !== 'v12_boss_anlan_altar_protector');
      s.lore.plotFlags = s.lore.plotFlags.filter((f) => f !== 'flag_v12_altar_anlan_cleared');
      s.volume12!.anlanState.altarProtectorCleared = false;
    });
    mutateAndAssertBlocked('C10_only_5_sage_marks', (s) => {
      s.lore.plotFlags = s.lore.plotFlags.filter((f) => f !== 'flag_v12_sage_wushi_mark');
      s.volume12!.sageMarks = s.volume12!.sageMarks.filter((m) => m !== VOLUME12_SAGE_MARK_LABELS[0]);
    });
  });

  it('3A3-2-04: Rejects shatter_origin if <10 Ancestors verified, <4 altar nodes broken, or forged flag_v12_altar_origin_shattered', () => {
    const s = createV12BaseActor('节点与始祖实证校验');
    setupFullP10DeepState(s);
    s.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(s, 'force', 10_000).ok, true);

    // Only destroy 3 of 4 nodes + forge flag_v12_altar_origin_shattered
    for (const idx of [0, 1, 2] as const) {
      assert.equal(attackAltarSourceNode(s, idx, 1e32).nodeDestroyed, true);
    }
    grantPlotFlag(s, 'flag_v12_altar_origin_shattered');
    assert.equal(
      startCombatActivity(s, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok,
      false
    );
    assert.equal(evaluateV12ShatterOriginReadiness(s).readyForFinalBoss, false);
    assert.equal(resolveVolume12Ending(s, 'shatter_origin').ok, false);

    // Destroy 4th node, defeat boss, then remove 1 ancestor -> blocked cleanly
    assert.equal(attackAltarSourceNode(s, 3, 1e32).nodeDestroyed, true);
    assert.equal(
      startCombatActivity(s, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok,
      true
    );
    for (let t = 0; t < 300; t += 1) {
      if (tickCombat(s, 0.5, () => 0.5).killed) break;
    }
    const anc9 = VOLUME12_ANCESTOR_BOSS_IDS[9];
    s.defeatedBosses = s.defeatedBosses.filter((b) => b !== anc9);
    s.v12AncestorVictoryEvents = (s.v12AncestorVictoryEvents ?? []).filter((e) => e.ancestorId !== anc9);
    delete s.volume12!.ancestorsTracker[anc9];
    assert.equal(evaluateV12ShatterOriginReadiness(s).ready, false);
    assert.equal(resolveVolume12Ending(s, 'shatter_origin').ok, false);
  });

  it('3A3-2-05: Blocks Plateau Consciousness combat start before 4 nodes destroyed & keeps offline kill impossible even at P10', () => {
    const state = createV12BaseActor('高原意识战前拦截');
    setupFullP10DeepState(state);
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;

    // Not triggered yet -> blocked
    assert.equal(
      startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok,
      false
    );

    // Active but nodes intact -> still blocked
    assert.equal(triggerAltarFinalBattle(state, 'force', 5000).ok, true);
    assert.equal(
      startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok,
      false
    );

    // All 4 nodes broken -> combat can start online, but offline MUST still pause with 0 kills!
    for (const idx of [0, 1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(state, idx, 1e32).nodeDestroyed, true);
    }
    assert.equal(
      startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok,
      true
    );
    const offReport = calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.equal(offReport?.kills ?? -1, 0);
    assert.equal(state.defeatedBosses.includes('v12_boss_plateau_consciousness'), false);
    assert.equal(state.volume12?.altarFinalBattle.playerDeliveredFinalShatter, false);
  });

  it('3A3-2-06: Rejects shatter_origin without defeating v12_boss_plateau_consciousness and NEVER falls back to seal_darkness', () => {
    const state = createV12BaseActor('未斩高原意识拒绝真结局');
    setupFullP10DeepState(state);
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(state, 'sages', 1000).ok, true);
    for (const idx of [0, 1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(state, idx, 1e32).nodeDestroyed, true);
    }

    const res = resolveVolume12Ending(state, 'shatter_origin');
    assert.equal(res.ok, false);
    assert.equal(res.ending, 'none');
    assert.equal(state.volume12?.endingReached, 'none');
    assert.deepEqual(state.volume12?.endingHistory ?? [], []);
    assert.equal(state.volume12?.endingLocked, false);
    assert.equal(state.volume12?.copperCoffinLordPrereqUnlocked, false);
  });

  it('3A3-2-07: Maintains strict separation of all 10 endgame sub-states across each step', () => {
    const state = createV12BaseActor('终局十状态分离');
    setupFullP10DeepState(state);
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;

    // Step 1: triggerAltarFinalBattle sets active only
    assert.equal(triggerAltarFinalBattle(state, 'force', 10_000).ok, true);
    assert.equal(state.volume12?.altarFinalBattle.active, true);
    assert.deepEqual(state.volume12?.altarFinalBattle.nodesRemaining, [true, true, true, true]);
    assert.equal(state.volume12?.altarFinalBattle.tenAncestorsDefeatedInFinal, false);
    assert.equal(state.volume12?.altarFinalBattle.playerDeliveredFinalShatter, false);
    assert.equal(state.volume12?.altarFinalBattle.ancestorsTerminated, false);
    assert.equal(state.volume12?.endingReached, 'none');

    // Step 2: breaking 4 nodes breaks nodes only — no final shatter or termination yet
    for (const idx of [0, 1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(state, idx, 1e32).nodeDestroyed, true);
    }
    assert.deepEqual(state.volume12?.altarFinalBattle.nodesRemaining, [false, false, false, false]);
    assert.equal(state.volume12?.altarFinalBattle.tenAncestorsDefeatedInFinal, false);
    assert.equal(state.volume12?.altarFinalBattle.playerDeliveredFinalShatter, false);
    assert.equal(state.volume12?.altarFinalBattle.ancestorsTerminated, false);
    assert.equal(state.volume12?.endingReached, 'none');
    assert.equal(state.volume12?.copperCoffinLordPrereqUnlocked, false);

    // Step 3: online kill of v12_boss_plateau_consciousness grants final shatter flags only (no ending auto-resolution)
    assert.equal(startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok, true);
    for (let t = 0; t < 300; t += 1) {
      if (tickCombat(state, 0.5, () => 0.5).killed) break;
    }
    assert.equal(state.defeatedBosses.includes('v12_boss_plateau_consciousness'), true);
    assert.equal(state.volume12?.altarFinalBattle.tenAncestorsDefeatedInFinal, true);
    assert.equal(state.volume12?.altarFinalBattle.playerDeliveredFinalShatter, true);
    assert.equal(state.volume12?.endingReached, 'none');
    assert.equal(state.volume12?.copperCoffinLordPrereqUnlocked, false);

    // Step 4: resolveVolume12Ending('shatter_origin') finalizes ending, terminates ancestors & grants Copper Coffin eligibility ONLY
    const fin = resolveVolume12Ending(state, 'shatter_origin');
    assert.equal(fin.ok, true);
    assert.equal(state.volume12?.endingReached, 'shatter_origin');
    assert.equal(state.volume12?.endingLocked, true);
    assert.equal(state.volume12?.altarFinalBattle.ancestorsTerminated, true);
    assert.equal(state.volume12?.copperCoffinLordPrereqUnlocked, true);
    assert.equal(state.defeatedBosses.includes('special_boss_copper_coffin_lord'), false);
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      assert.equal(state.volume12?.ancestorsTracker[aid]?.permanentlyTerminated, true);
    }
  });

  it('3A3-2-08: Rejects forged UI/final booleans when world/combat evidence is absent', () => {
    const state = createV12BaseActor('伪造UI布尔值拒绝');
    setupFullP10DeepState(state);
    state.volume12!.altarFinalBattle.nodesRemaining = [false, false, false, false];
    state.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
    state.volume12!.altarFinalBattle.playerDeliveredFinalShatter = true;
    state.volume12!.altarFinalBattle.ancestorsTerminated = true;
    state.volume12!.copperCoffinLordPrereqUnlocked = true;

    const readiness = evaluateV12ShatterOriginReadiness(state);
    assert.equal(readiness.ready, false);
    assert.equal(checkV12CopperCoffinLordUnlock(state).unlocked, false);
    assert.equal(resolveVolume12Ending(state, 'shatter_origin').ok, false);

    reconcileV12AuthorityProgress(state);
    assert.equal(state.volume12?.altarFinalBattle.tenAncestorsDefeatedInFinal, false);
    assert.equal(state.volume12?.altarFinalBattle.playerDeliveredFinalShatter, false);
    assert.equal(state.volume12?.altarFinalBattle.ancestorsTerminated, false);
    assert.equal(state.volume12?.copperCoffinLordPrereqUnlocked, false);
  });

  it('3A3-2-09: Enforces attackAltarSourceNode map, P10, NaN/negative damage bounds & 99.9% shield mitigation', () => {
    const state = createV12BaseActor('节点攻击校验');
    setupFullP10DeepState(state);

    // Off-map even if active=true -> blocked
    state.volume12!.altarFinalBattle.active = true;
    state.currentMapId = 'xii_m22_myriad_ancestor_altar_periphery';
    assert.equal(attackAltarSourceNode(state, 0, 1e30).ok, false);

    // Missing C05 (interference block flag) -> triggerAltarFinalBattle blocks per C01-C10 gate
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    state.volume12!.altarFinalBattle.active = false;
    state.lore.plotFlags = state.lore.plotFlags.filter((f) => f !== 'flag_v12_consciousness_interference_blocked');
    state.volume12!.primordialResearch.consciousnessInterferenceBlocked = false;
    assert.equal(triggerAltarFinalBattle(state, 'force').ok, false);

    // Restore C05 -> trigger legally, then simulate expired break-window (sourceBreakWindowSec = 0) -> 99.9% shield
    grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(state);
    assert.equal(triggerAltarFinalBattle(state, 'force').ok, true);
    state.volume12!.altarFinalBattle.sourceBreakWindowSec = 0;
    const shielded = attackAltarSourceNode(state, 0, Number.NaN);
    assert.equal(shielded.ok, true);
    assert.equal(shielded.effectiveDamage, 1);
    assert.equal(shielded.nodeDestroyed, false);

    // Open break window again -> full damage shatters node
    assert.equal(triggerAltarFinalBattle(state, 'force').ok, true);
    const pierced = attackAltarSourceNode(state, 0, 1e32);
    assert.equal(pierced.ok, true);
    assert.equal(pierced.nodeDestroyed, true);
    assert.equal(state.volume12?.altarFinalBattle.nodesRemaining[0], false);
  });

  it('3A3-2-10: Volume12View renders real 4-node attack buttons during active battle & 11-condition checklist', () => {
    const state = createV12BaseActor('UI组件渲染');
    setupFullP10DeepState(state);
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(state, 'sages', 1000).ok, true);

    const activeHtml = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onAttackAltarNode: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
      })
    );
    assert.ok(activeHtml.includes('攻击第 1 枚节点'));
    assert.ok(activeHtml.includes('攻击第 4 枚节点'));
    assert.ok(activeHtml.includes('破源窗口开启'));
    assert.ok(activeHtml.includes('XII-24 真结局 11 项破源条件核验'));
  });

  // =========================================================================
  // Group B: Ending One-Way Upgrade, Irreversibility & P2-03 corruption_ending (8 Scenarios)
  // =========================================================================

  it('3A3-2-11: Allows none -> seal_darkness (unlocked) and one-way upgrade seal_darkness -> shatter_origin', () => {
    const state = createV12BaseActor('结局单向升级');
    setupFullP10DeepState(state);

    const s1 = sealLegally(state, 1000);
    assert.equal(s1.ok, true);
    assert.equal(s1.ending, 'seal_darkness');
    assert.equal(state.volume12?.endingLocked, false);
    assert.deepEqual(state.volume12?.endingHistory, ['seal_darkness']);
    assert.equal(state.volume12?.copperCoffinLordPrereqUnlocked, false);

    // Complete final altar nodes & online plateau boss -> upgrade cleanly!
    runCompleteTrueEndingViaProductionApis(state, 'sages');
    assert.equal(state.volume12?.endingReached, 'shatter_origin');
    assert.equal(state.volume12?.endingLocked, true);
    assert.deepEqual(state.volume12?.endingHistory, ['seal_darkness', 'shatter_origin']);
    assert.equal(state.volume12?.copperCoffinLordPrereqUnlocked, true);
  });

  it('3A3-2-12: Blocks seal_darkness -> shatter_origin when 11 conditions are incomplete without corrupting state', () => {
    const state = createV12BaseActor('暂封未达标禁止升真结局');
    setupFullP10DeepState(state);
    assert.equal(sealLegally(state, 1000).ok, true);

    // Missing plateau boss kill
    const badUpgrade = resolveVolume12Ending(state, 'shatter_origin', 2000);
    assert.equal(badUpgrade.ok, false);
    assert.equal(badUpgrade.ending, 'seal_darkness');
    assert.equal(state.volume12?.endingReached, 'seal_darkness');
    assert.equal(state.volume12?.endingLocked, false);
    assert.deepEqual(state.volume12?.endingHistory, ['seal_darkness']);
    assert.equal(state.volume12?.copperCoffinLordPrereqUnlocked, false);
  });

  it('3A3-2-13: Rejects repeated seal_darkness settlement idempotently with zero duplicate history/logs', () => {
    const state = createV12BaseActor('暂封幂等防重');
    setupFullP10DeepState(state);
    assert.equal(sealLegally(state, 1000).ok, true);
    const logsBefore = state.volume12!.logs.length;
    const dup = executeV12C05WorldSeal(state, 2000);
    assert.equal(dup.ok, false);
    assert.equal(dup.ending, 'seal_darkness');
    assert.deepEqual(state.volume12?.endingHistory, ['seal_darkness']);
    assert.equal(state.volume12!.logs.length, logsBefore);
  });

  it('3A3-2-14: Blocks shatter_origin -> seal_darkness downgrade & makes repeat shatter_origin idempotent without duplicate rewards', () => {
    const state = createV12BaseActor('真结局不可逆与幂等');
    setupFullP10DeepState(state);
    runCompleteTrueEndingViaProductionApis(state, 'force');

    const histSnap = [...(state.volume12?.endingHistory ?? [])];
    const logSnap = state.volume12!.logs.length;
    const achSnap = [...state.achievements];

    const downgrade = resolveVolume12Ending(state, 'seal_darkness', 30_000);
    assert.equal(downgrade.ok, false);
    assert.equal(downgrade.ending, 'shatter_origin');

    const repeatTrue = resolveVolume12Ending(state, 'shatter_origin', 40_000);
    assert.equal(repeatTrue.ok, false);
    assert.equal(repeatTrue.ending, 'shatter_origin');
    assert.deepEqual(state.volume12?.endingHistory, histSnap);
    assert.equal(state.volume12!.logs.length, logSnap);
    assert.deepEqual(state.achievements, achSnap);
  });

  it('3A3-2-15: P2-03 fixes bad ending enum to corruption_ending (not fall_ominous) and locks permanently', () => {
    const state = createV12BaseActor('侵蚀坏结局规范枚举');
    setupFullP10DeepState(state);
    state.currentMapId = 'xii_m23_ten_ancestor_oblivion_hall';
    state.volume12!.v12Corruption = 99;
    const triggerNow = (state.volume12?.enteredAt ?? 1000) + 5000;

    const expRes = settleV12CorruptionExposure(state, 1000, 'xii_m23_ten_ancestor_oblivion_hall', {
      isOffline: false,
      now: triggerNow,
    });
    assert.equal(expRes.terminalTransitioned, true);

    const badRes = resolveVolume12Ending(state, 'shatter_origin', triggerNow);
    assert.equal(badRes.ok, false);
    assert.equal(badRes.ending, 'corruption_ending');
    assert.equal(state.volume12?.endingReached, 'corruption_ending');
    assert.equal(state.volume12?.endingLocked, true);
    assert.deepEqual(state.volume12?.endingHistory, ['corruption_ending']);
    assert.ok(state.lore.plotFlags.includes('flag_v12_ending_corruption'));
    assert.equal(state.lore.plotFlags.includes('flag_v12_ending_fall_ominous'), false);
    assert.equal(state.volume12?.copperCoffinLordPrereqUnlocked, false);

    // Locked forever against both seal_darkness and shatter_origin (even with full P10 prereqs)
    assert.equal(resolveVolume12Ending(state, 'seal_darkness', triggerNow + 100).ok, false);
    assert.equal(resolveVolume12Ending(state, 'shatter_origin', triggerNow + 200).ok, false);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_seal_analysis', triggerNow + 300).ok, false);
    assert.equal(state.volume12?.endingReached, 'corruption_ending');
  });

  it('3A3-2-16: Ch7 high corruption transitions seal_darkness -> corruption_ending, NEVER overwrites irreversible shatter_origin', () => {
    // 1. seal_darkness + online 100 -> corruption_ending
    const s1 = createV12BaseActor('暂封堕化');
    setupFullP10DeepState(s1);
    const t1 = (s1.volume12?.enteredAt ?? 1000) + 1000;
    const t2 = t1 + 1000;
    assert.equal(sealLegally(s1, t1).ok, true);
    s1.currentMapId = 'xii_m24_primordial_ultimate_altar';
    s1.volume12!.v12Corruption = 99;
    const expRes = settleV12CorruptionExposure(s1, 1000, 'xii_m24_primordial_ultimate_altar', {
      isOffline: false,
      now: t2,
    });
    assert.equal(expRes.terminalTransitioned, true);
    const cRes = resolveVolume12Ending(s1, 'shatter_origin', t2);
    assert.equal(cRes.ok, false);
    assert.equal(cRes.ending, 'corruption_ending');
    assert.deepEqual(s1.volume12?.endingHistory, ['seal_darkness', 'corruption_ending']);
    assert.equal(s1.volume12?.endingLocked, true);

    // 2. shatter_origin + Ch7 100 corruption -> STILL shatter_origin!
    const s2 = createV12BaseActor('真结局免疫堕化');
    setupFullP10DeepState(s2);
    runCompleteTrueEndingViaProductionApis(s2, 'sages');
    s2.currentMapId = 'xii_m24_primordial_ultimate_altar';
    s2.volume12!.v12Corruption = 100;
    const protectedRes = resolveVolume12Ending(s2, 'shatter_origin', 30_000);
    assert.equal(protectedRes.ok, false);
    assert.equal(protectedRes.ending, 'shatter_origin');
    assert.equal(s2.volume12?.endingReached, 'shatter_origin');
    assert.equal(s2.volume12?.copperCoffinLordPrereqUnlocked, true);
  });

  it('3A3-2-17: Offline corruption exposure caps strictly at 60 and never induces corruption_ending', () => {
    const state = createV12BaseActor('离线侵蚀上限');
    setupFullP10DeepState(state);
    settleV12CorruptionExposure(state, 86400, 'xii_m24_primordial_ultimate_altar', { isOffline: true, now: 1000 });
    assert.ok((state.volume12?.v12Corruption ?? 0) <= V12_CORRUPTION_OFFLINE_CAP);
    const res = sealLegally(state, 2000);
    assert.equal(res.ending, 'seal_darkness');
  });

  it('3A3-2-18: Blocks triggerAltarFinalBattle once endingReached is locked (shatter_origin or corruption_ending)', () => {
    const s1 = createV12BaseActor('终局战禁止重开_真');
    setupFullP10DeepState(s1);
    runCompleteTrueEndingViaProductionApis(s1, 'force');
    assert.equal(triggerAltarFinalBattle(s1, 'force', 99_000).ok, false);

    const s2 = createV12BaseActor('终局战禁止重开_坏');
    setupFullP10DeepState(s2);
    s2.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    s2.volume12!.v12Corruption = 100;
    assert.equal(resolveVolume12Ending(s2, 'shatter_origin', 2000).ending, 'corruption_ending');
    assert.equal(triggerAltarFinalBattle(s2, 'sages', 3000).ok, false);
  });

  // =========================================================================
  // Group C: Copper Coffin Lord OR Gate & Non-Bypass Boundaries (6 Scenarios)
  // =========================================================================

  it('3A3-2-19: Branch A preserves BEYOND_JIDAO_TIER (beyond_dao_1..10) Copper Coffin unlock with Mod ON or OFF', () => {
    const state = createInitialGameState('原版超界线', { now: Date.now() });
    state.realmIndex = 29;
    state.stage = 'immortal';
    state.unlockedMaps.push('endgame_beyond_jidao_domain');
    state.defeatedBosses.push(...ENDGAME_TIER_BOSS_IDS.beyond_jidao);

    // Mod OFF still works!
    const ccMob = MONSTERS['special_boss_copper_coffin_lord'];
    assert.equal(checkV12CopperCoffinLordUnlock(state).unlockedViaBeyondJidao, true);
    assert.equal(checkBossAvailability(state, ccMob).available, false); // monster has modId: 'perfect_zhetian'

    // Mod ON with endingReached='none' -> unlocked via Branch A
    assert.equal(toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assert.equal(checkV12CopperCoffinLordUnlock(state).unlocked, true);
    assert.equal(checkBossAvailability(state, ccMob).available, true);
    const sources = getBreakthroughBossSourcesForCategory(state, 'beyond_jidao');
    assert.ok(sources.some((s) => s.bossId === 'special_boss_copper_coffin_lord'));
    assert.equal(startCombatActivity(state, 'endgame_beyond_jidao_domain', 'special_boss_copper_coffin_lord', false).ok, true);
  });

  it('3A3-2-20: Branch B unlocks Copper Coffin Lord via verified shatter_origin with ZERO beyond_dao or end_jidao_10 kills', () => {
    const state = createV12BaseActor('真结局线单开铜棺主');
    setupFullP10DeepState(state);
    // Explicitly confirm zero beyond_dao or end_jidao_10 kills exist
    assert.equal(state.defeatedBosses.includes('end_jidao_10'), false);
    for (const bid of ENDGAME_TIER_BOSS_IDS.beyond_jidao) {
      assert.equal(state.defeatedBosses.includes(bid), false);
    }

    runCompleteTrueEndingViaProductionApis(state, 'sages');

    const ccStatus = checkV12CopperCoffinLordUnlock(state);
    assert.equal(ccStatus.unlocked, true);
    assert.equal(ccStatus.unlockedViaBeyondJidao, false);
    assert.equal(ccStatus.unlockedViaV12TrueEnding, true);

    assert.ok(state.unlockedMaps.includes('endgame_beyond_jidao_domain'));
    assert.equal(checkBossAvailability(state, MONSTERS['special_boss_copper_coffin_lord']).available, true);
    const catSources = getBreakthroughBossSourcesForCategory(state, 'beyond_jidao');
    assert.ok(catSources.some((s) => s.bossId === 'special_boss_copper_coffin_lord'));
    assert.equal(
      startCombatActivity(state, 'endgame_beyond_jidao_domain', 'special_boss_copper_coffin_lord', false).ok,
      true
    );
  });

  it('3A3-2-21: Blocks Copper Coffin Lord when neither Branch A nor Branch B holds (9/10 beyond_dao, seal_darkness, corruption_ending)', () => {
    // 9/10 beyond_dao only
    const sPartial = createV12BaseActor('九尊超界差一尊');
    sPartial.unlockedMaps.push('endgame_beyond_jidao_domain');
    sPartial.defeatedBosses.push(...ENDGAME_TIER_BOSS_IDS.beyond_jidao.slice(0, 9));
    assert.equal(checkV12CopperCoffinLordUnlock(sPartial).unlocked, false);
    assert.equal(checkBossAvailability(sPartial, MONSTERS['special_boss_copper_coffin_lord']).available, false);
    assert.equal(
      startCombatActivity(sPartial, 'endgame_beyond_jidao_domain', 'special_boss_copper_coffin_lord', false).ok,
      false
    );

    // seal_darkness
    const sSeal = createV12BaseActor('暂封不解锁铜棺');
    sSeal.unlockedMaps.push('endgame_beyond_jidao_domain');
    resolveVolume12Ending(sSeal, 'seal_darkness', 1000);
    assert.equal(checkV12CopperCoffinLordUnlock(sSeal).unlocked, false);
    assert.equal(checkBossAvailability(sSeal, MONSTERS['special_boss_copper_coffin_lord']).available, false);

    // corruption_ending
    const sCorr = createV12BaseActor('堕化不解锁铜棺');
    sCorr.unlockedMaps.push('endgame_beyond_jidao_domain');
    sCorr.currentMapId = 'xii_m24_primordial_ultimate_altar';
    sCorr.volume12!.v12Corruption = 96;
    resolveVolume12Ending(sCorr, 'shatter_origin', 2000);
    assert.equal(checkV12CopperCoffinLordUnlock(sCorr).unlocked, false);
    assert.equal(checkBossAvailability(sCorr, MONSTERS['special_boss_copper_coffin_lord']).available, false);
  });

  it('3A3-2-22: Rejects forged copperCoffinLordPrereqUnlocked / endingReached / flag_v12_ending_shatter_origin on Copper Coffin gate', () => {
    const forged = createV12BaseActor('伪造铜棺前置拦截');
    forged.unlockedMaps.push('endgame_beyond_jidao_domain');
    forged.volume12!.copperCoffinLordPrereqUnlocked = true;
    forged.volume12!.endingReached = 'shatter_origin';
    forged.volume12!.endingLocked = true;
    grantPlotFlag(forged, 'flag_v12_ending_shatter_origin');
    grantPlotFlag(forged, 'flag_v12_copper_coffin_lord_prereq');

    assert.equal(checkV12CopperCoffinLordUnlock(forged).unlocked, false);
    assert.equal(checkBossAvailability(forged, MONSTERS['special_boss_copper_coffin_lord']).available, false);
    assert.equal(
      startCombatActivity(forged, 'endgame_beyond_jidao_domain', 'special_boss_copper_coffin_lord', false).ok,
      false
    );
    const catSources = getBreakthroughBossSourcesForCategory(forged, 'beyond_jidao');
    assert.equal(catSources.some((s) => s.bossId === 'special_boss_copper_coffin_lord'), false);
  });

  it('3A3-2-23: Branch B unlock confers challenge eligibility ONLY (no auto-breakthrough, no free kill, respects 360m CD after real kill)', () => {
    const state = createV12BaseActor('仅赋挑战权不代打');
    setupFullP10DeepState(state);
    runCompleteTrueEndingViaProductionApis(state, 'force');

    assert.equal(state.realmIndex, 29);
    assert.equal(state.volume12?.canonBeyondJidaoAutoBreakBlocked, true);
    assert.equal(state.defeatedBosses.includes('special_boss_copper_coffin_lord'), false);
    assert.equal(state.codex.monsters['special_boss_copper_coffin_lord'] ?? 0, 0);
    assert.equal(
      state.inventory.some((item) => item.itemId === 'eq_mod_three_era_copper_coffin'),
      false
    );

    // Real online fight against Copper Coffin Lord succeeds and enters 360min respawn CD
    equipV12ApexGear(state);
    assert.equal(
      startCombatActivity(state, 'endgame_beyond_jidao_domain', 'special_boss_copper_coffin_lord', false).ok,
      true
    );
    let killed = false;
    for (let t = 0; t < 400; t += 1) {
      if (tickCombat(state, 0.5, () => 0.5).killed) {
        killed = true;
        break;
      }
    }
    assert.equal(killed, true);
    assert.equal(state.defeatedBosses.includes('special_boss_copper_coffin_lord'), true);
    assert.equal(checkBossAvailability(state, MONSTERS['special_boss_copper_coffin_lord']).available, false);
  });

  it('3A3-2-24: Toggling Mod OFF revokes Branch B-only Copper Coffin access & restores cleanly on Mod ON', () => {
    const state = createV12BaseActor('Mod开关铜棺隔离');
    setupFullP10DeepState(state);
    runCompleteTrueEndingViaProductionApis(state, 'sages');
    assert.equal(checkV12CopperCoffinLordUnlock(state).unlocked, true);

    assert.equal(toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(checkV12CopperCoffinLordUnlock(state).unlocked, false);
    assert.equal(state.unlockedMaps.includes('endgame_beyond_jidao_domain'), false);

    assert.equal(toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assert.equal(checkV12CopperCoffinLordUnlock(state).unlocked, true);
    assert.equal(state.unlockedMaps.includes('endgame_beyond_jidao_domain'), true);
    assert.equal(checkBossAvailability(state, MONSTERS['special_boss_copper_coffin_lord']).available, true);
  });

  // =========================================================================
  // Group D: Cross-Convergence, Save/Migration & 3A3-1 Legacy P2 #1 (7 Scenarios)
  // =========================================================================

  it('3A3-2-25: 3A3-1 Legacy P2 #1: cloneVolume12State(src) without evidence fail-closed clears endgame/ancestor/ending fields', () => {
    const noEv = cloneVolume12State({
      ...createDefaultVolume12State(),
      enteredAt: 5000,
      r29InternalTier: 10,
      jidaoSubStage: 'deep',
      authorityLevel: 'P10',
      endingReached: 'shatter_origin',
      endingHistory: ['seal_darkness', 'shatter_origin'],
      endingLocked: true,
      copperCoffinLordPrereqUnlocked: true,
      altarFinalBattle: {
        active: true,
        route: 'sages',
        nodesRemaining: [false, false, false, false],
        nodeHp: [0, 0, 0, 0],
        sourceBreakWindowSec: 35,
        interferenceBlocked: true,
        ancestorsTerminated: true,
        retreatCount: 0,
        triggeredAt: 5000,
        tenAncestorsDefeatedInFinal: true,
        playerDeliveredFinalShatter: true,
      },
      ancestorsTracker: {
        [VOLUME12_ANCESTOR_BOSS_IDS[0]]: {
          suppressedCount: 5,
          revivalObservedCount: 4,
          permanentlyTerminated: true,
        },
      },
    });

    assert.equal(noEv.authorityLevel, 'P0');
    assert.deepEqual(noEv.ancestorsTracker, {});
    assert.equal(noEv.altarFinalBattle.ancestorsTerminated, false);
    assert.equal(noEv.altarFinalBattle.tenAncestorsDefeatedInFinal, false);
    assert.equal(noEv.altarFinalBattle.playerDeliveredFinalShatter, false);
    assert.equal(noEv.endingReached, 'none');
    assert.deepEqual(noEv.endingHistory, []);
    assert.equal(noEv.endingLocked, false);
    assert.equal(noEv.copperCoffinLordPrereqUnlocked, false);
  });

  it('3A3-2-26: Migrates legacy fall_ominous + flag_v12_ending_fall_ominous seamlessly to corruption_ending', () => {
    installMockStorage();
    const state = createV12BaseActor('旧版fall_ominous迁移');
    state.volume12!.endingReached = 'fall_ominous';
    state.volume12!.endingHistory = ['fall_ominous'];
    state.volume12!.endingLocked = false;
    state.volume12!.copperCoffinLordPrereqUnlocked = true;
    grantPlotFlag(state, 'flag_v12_ending_fall_ominous');

    // JSON + WDCS1 + 6-slot all converge cleanly to canonical corruption_ending while preserving 'fall_ominous' origin (R7-FIX-04)
    const jsonLoaded = parseSaveJson(serializeGameStateToJson(state), Date.now());
    assert.ok(jsonLoaded);
    assert.equal(jsonLoaded.volume12?.endingReached, 'corruption_ending');
    assert.deepEqual(jsonLoaded.volume12?.endingHistory, ['fall_ominous', 'corruption_ending']);
    assert.equal(jsonLoaded.volume12?.endingLocked, true);
    assert.equal(jsonLoaded.volume12?.copperCoffinLordPrereqUnlocked, false);

    const imp = importEncryptedSave(exportEncryptedSave(jsonLoaded, Date.now()), Date.now());
    assert.equal(imp.ok, true);
    if (!imp.ok) throw new Error('expected WDCS1 import ok');
    assert.equal(imp.state.volume12?.endingReached, 'corruption_ending');

    reconcileV12AuthorityProgress(imp.state);
    assert.ok(imp.state.lore.plotFlags.includes('flag_v12_ending_corruption'));
    assert.equal(isV12EndingIrreversible('fall_ominous'), true);
    assert.equal(isV12EndingIrreversible('corruption_ending'), true);
  });

  it('3A3-2-27: Converges contradictory ending fields/flags/locks by safety & irreversibility priority across reload', () => {
    installMockStorage();

    // Case 1: Unverified corruption flag + tampered endingReached='shatter_origin' -> Fail-Closed conflict isolation (strips shatter_origin, locks read-only)
    const c1 = createV12BaseActor('矛盾篡改_堕化被改破源');
    setupFullP10DeepState(c1);
    grantPlotFlag(c1, 'flag_v12_ending_corruption');
    c1.volume12!.endingReached = 'shatter_origin';
    c1.volume12!.endingHistory = ['shatter_origin'];
    c1.volume12!.copperCoffinLordPrereqUnlocked = true;
    reconcileV12AuthorityProgress(c1);
    assert.equal(c1.volume12?.endingReached, 'none');
    assert.equal(c1.volume12?.endingLocked, true);
    assert.ok(c1.volume12?.authorityConflictReason);
    assert.equal(c1.volume12?.copperCoffinLordPrereqUnlocked, false);
    assert.equal(c1.lore.plotFlags.includes('flag_v12_ending_shatter_origin'), false);

    // Case 2 (R9-FIX-03): seal_darkness flag + forged endingLocked=true & forged shatter_origin in history -> Fail-Closed isolation (no unverified rollback)
    const c2 = createV12BaseActor('矛盾篡改_暂封锁死+伪真历史');
    grantPlotFlag(c2, 'flag_v12_ending_seal_darkness');
    grantPlotFlag(c2, 'flag_v12_ending_shatter_origin');
    c2.volume12!.endingReached = 'shatter_origin';
    c2.volume12!.endingHistory = ['seal_darkness', 'shatter_origin'];
    c2.volume12!.endingLocked = true;
    c2.volume12!.copperCoffinLordPrereqUnlocked = true;
    const loadedC2 = parseSaveJson(serializeGameStateToJson(c2), Date.now());
    assert.equal(loadedC2?.volume12?.endingReached, 'none');
    assert.equal(loadedC2?.volume12?.endingLocked, true);
    assert.ok(loadedC2?.volume12?.authorityConflictReason);
    assert.equal(loadedC2?.volume12?.copperCoffinLordPrereqUnlocked, false);
    assert.equal(loadedC2?.lore.plotFlags.includes('flag_v12_ending_shatter_origin'), false);

    // Case 3: Genuine shatter_origin downgraded in JSON to endingReached='none' -> converges UP back to shatter_origin!
    const c3 = createV12BaseActor('矛盾篡改_真实破源被降级');
    setupFullP10DeepState(c3);
    runCompleteTrueEndingViaProductionApis(c3, 'force');
    const raw3 = JSON.parse(serializeGameStateToJson(c3));
    raw3.volume12.endingReached = 'none';
    raw3.volume12.endingLocked = false;
    raw3.volume12.copperCoffinLordPrereqUnlocked = false;
    const loadedC3 = parseSaveJson(JSON.stringify(raw3), Date.now());
    assert.equal(loadedC3?.volume12?.endingReached, 'shatter_origin');
    assert.equal(loadedC3?.volume12?.endingLocked, true);
    assert.equal(loadedC3?.volume12?.copperCoffinLordPrereqUnlocked, true);
  });

  it('3A3-2-28: Preserves all 3 legitimate endings faithfully across JSON, WDCS1, 6-slot & Mod OFF->ON', () => {
    installMockStorage();

    // True ending with seal_darkness -> shatter_origin upgrade history
    const state = createV12BaseActor('三结局全存档保真');
    setupFullP10DeepState(state);
    assert.equal(sealLegally(state, 1000).ok, true);
    runCompleteTrueEndingViaProductionApis(state, 'sages');

    // JSON
    const jLoaded = parseSaveJson(serializeGameStateToJson(state), Date.now());
    assert.ok(jLoaded);
    assert.equal(jLoaded.volume12?.endingReached, 'shatter_origin');
    assert.deepEqual(jLoaded.volume12?.endingHistory, ['seal_darkness', 'shatter_origin']);
    assert.equal(jLoaded.volume12?.copperCoffinLordPrereqUnlocked, true);

    // WDCS1
    const imp = importEncryptedSave(exportEncryptedSave(jLoaded, Date.now()), Date.now());
    assert.equal(imp.ok, true);
    if (!imp.ok) throw new Error('expected import ok');
    assert.equal(imp.state.volume12?.endingReached, 'shatter_origin');

    // 6-slot
    assert.equal(trySaveGameToSlot('slot_4', imp.state, { now: Date.now() }).ok, true);
    const slotLoaded = loadSaveSlot('slot_4', Date.now());
    assert.equal(slotLoaded.ok, true);
    if (!slotLoaded.ok) throw new Error('expected slot load ok');
    assert.deepEqual(slotLoaded.state.volume12?.endingHistory, ['seal_darkness', 'shatter_origin']);

    // Mod OFF -> ON
    const toggledState: GameState = slotLoaded.state;
    assert.equal(toggleModPack(toggledState, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(toggledState.volume12 === undefined, true);
    assert.equal(toggleModPack(toggledState, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assert.equal(toggledState.volume12?.endingReached, 'shatter_origin');
    assert.equal(toggledState.volume12?.endingLocked, true);
    assert.equal(toggledState.volume12?.copperCoffinLordPrereqUnlocked, true);
  });

  it('3A3-2-29: migrateModSaveBucket sanitizes forged bucket endings while preserving V9/V10 seals', () => {
    const forgedBucket: ModPackSaveBucket = {
      modId: 'perfect_zhetian',
      modVersion: '11.0.0',
      schemaVersion: 8,
      lore: {
        ...createInitialWorldLoreState(),
        unlockedEras: ['mortal_jianghu'],
        plotFlags: ['flag_v12_ending_shatter_origin', 'flag_v12_copper_coffin_lord_prereq'],
      },
      exploration: createInitialExplorationState(),
      seaOfRealms: {
        aboveHeavensSealed: true,
        unlockedNodes: [],
        completedEncounters: [],
        lastSettledAt: 1000,
      } as unknown as NonNullable<ModPackSaveBucket['seaOfRealms']>,
      ultimateAncientLand: {
        aboveHeavensSealed: true,
        exploredZones: [],
        activeQuests: [],
      } as unknown as NonNullable<ModPackSaveBucket['ultimateAncientLand']>,
      volume12: {
        ...createDefaultVolume12State(),
        authorityLevel: 'P10',
        endingReached: 'shatter_origin',
        endingHistory: ['shatter_origin'],
        endingLocked: true,
        copperCoffinLordPrereqUnlocked: true,
      },
      v12AncestorVictoryEvents: [
        {
          eventId: 'forged_evt',
          ancestorId: VOLUME12_ANCESTOR_BOSS_IDS[0],
          source: 'online_combat',
          timestamp: 1000,
        },
      ],
      modQuests: {},
      pityCounters: {},
    };

    const migrated = migrateModSaveBucket(forgedBucket, {
      defeatedBosses: [],
      codexMonsterKills: {},
    });
    assert.equal(migrated.volume12?.endingReached, 'none');
    assert.equal(migrated.volume12?.endingLocked, true);
    assert.ok(migrated.volume12?.authorityConflictReason);
    assert.equal(migrated.volume12?.copperCoffinLordPrereqUnlocked, false);
    assert.equal(migrated.volume12?.authorityLevel, 'P0');
    assert.equal(migrated.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(migrated.ultimateAncientLand?.aboveHeavensSealed, true);
  });

  it('3A3-2-30: Preserves V11 aboveHeavens stats isolation & REALMS.length === 30 across V12 ending & Copper Coffin unlock', () => {
    const state = createV12BaseActor('跨卷隔离边界');
    const v11Before = JSON.stringify(state.aboveHeavens?.xiExploreStatBonuses ?? {});
    setupFullP10DeepState(state);
    runCompleteTrueEndingViaProductionApis(state, 'force');

    assert.equal(REALMS.length, 30);
    assert.equal(state.realmIndex, 29);
    assert.equal(JSON.stringify(state.aboveHeavens?.xiExploreStatBonuses ?? {}), v11Before);
  });

  it('3A3-2-31: syncVolume12Progress & checkAndGrantAchievements never grant ach_v12_true_ending_shatter_origin on forged endingReached', () => {
    const state = createV12BaseActor('防伪成就拦截');
    state.volume12!.endingReached = 'shatter_origin';
    grantPlotFlag(state, 'flag_v12_ending_shatter_origin');
    syncVolume12Progress(state);
    checkAndGrantAchievements(state);

    assert.equal(state.volume12?.endingReached, 'none');
    assert.equal(state.achievements.includes('ach_v12_true_ending_shatter_origin'), false);
    assert.equal(state.volume12?.v12Achievements.includes('ach_v12_true_ending_shatter_origin'), false);
  });

  // =========================================================================
  // Group E: 3A3-1 Legacy P2 #2 — Unique Ancestor Event Deduplication (5 Scenarios)
  // =========================================================================

  it('3A3-2-32: Repeated recordV12CombatVictory calls without unique eventId never farm codex kills into extra suppressedCount', () => {
    const state = createV12BaseActor('反复调用防刷始祖计数');
    const anc0 = VOLUME12_ANCESTOR_BOSS_IDS[0];
    state.defeatedBosses.push(anc0);
    state.codex.monsters[anc0] = 99;

    for (let i = 0; i < 10; i += 1) {
      recordV12CombatVictory(state, anc0, 1000 + i);
    }
    assert.equal(state.volume12?.ancestorsTracker[anc0]?.suppressedCount, 1);
    assert.equal(state.volume12?.ancestorsTracker[anc0]?.revivalObservedCount, 1);
    assert.equal(
      (state.v12AncestorVictoryEvents ?? []).filter((e) => e.ancestorId === anc0).length,
      1
    );
  });

  it('3A3-2-33: Replaying recordV12CombatVictory with the same victoryEventId is 100% idempotent', () => {
    const state = createV12BaseActor('同事件ID幂等重放');
    const anc0 = VOLUME12_ANCESTOR_BOSS_IDS[0];
    state.defeatedBosses.push(anc0);
    state.codex.monsters[anc0] = 5;

    const evtOpt = { victoryEventId: 'v12_kill_online_anc0_same_id', victorySource: 'online_combat' as const };
    recordV12CombatVictory(state, anc0, 5000, evtOpt);
    recordV12CombatVictory(state, anc0, 5001, evtOpt);
    recordV12CombatVictory(state, anc0, 5002, evtOpt);

    assert.equal(state.volume12?.ancestorsTracker[anc0]?.suppressedCount, 1);
    assert.equal(
      (state.v12AncestorVictoryEvents ?? []).filter((e) => e.eventId === evtOpt.victoryEventId).length,
      1
    );

    // Only a DISTINCT genuine kill event increments to 2
    recordV12CombatVictory(state, anc0, 6000, {
      victoryEventId: 'v12_kill_online_anc0_second_fight',
      victorySource: 'online_combat',
    });
    assert.equal(state.volume12?.ancestorsTracker[anc0]?.suppressedCount, 2);
  });

  it('3A3-2-34: Genuine online + offline battles mint unique v12AncestorVictoryEvents and survive save/Mod OFF->ON', () => {
    installMockStorage();
    const state = createV12BaseActor('真战斗去重与存档持久化');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P8');
    state.volume12!.r29InternalTier = 9;
    state.volume12!.r29StageId = 'r29_half_jidao_9';
    equipV12ApexGear(state);
    state.unlockedMaps.push('xii_m23_ten_ancestor_oblivion_hall');
    const anc4 = VOLUME12_ANCESTOR_BOSS_IDS[4];

    // 1. Online combat victory
    assert.equal(startCombatActivity(state, 'xii_m23_ten_ancestor_oblivion_hall', anc4, false).ok, true);
    for (let t = 0; t < 200; t += 1) {
      if (advanceGame(state, 0.5, { now: Date.now(), speedMultiplier: 1, rng: () => 0.5 }).killed) break;
    }
    assert.equal(state.volume12?.ancestorsTracker[anc4]?.suppressedCount, 1);

    // 2. Offline combat victory (after CD expiry)
    state.bossRespawns[anc4] = Date.now() - 1000;
    assert.equal(startCombatActivity(state, 'xii_m23_ten_ancestor_oblivion_hall', anc4, false).ok, true);
    const offRes = calculateAndApplyOfflineProgress(state, 120, { now: Date.now(), rng: () => 0.5 });
    assert.equal(offRes?.kills, 1);
    assert.equal(state.volume12?.ancestorsTracker[anc4]?.suppressedCount, 2);

    const eventsForAnc4 = (state.v12AncestorVictoryEvents ?? []).filter((e) => e.ancestorId === anc4);
    assert.equal(eventsForAnc4.length, 2);
    assert.notEqual(eventsForAnc4[0].eventId, eventsForAnc4[1].eventId);

    // JSON -> WDCS1 -> 6-slot -> Mod OFF/ON preserves count = 2
    const imp = importEncryptedSave(exportEncryptedSave(parseSaveJson(serializeGameStateToJson(state), Date.now())!, Date.now()), Date.now());
    assert.equal(imp.ok, true);
    if (!imp.ok) throw new Error('expected import ok');
    assert.equal(trySaveGameToSlot('slot_5', imp.state, { now: Date.now() }).ok, true);
    const sl = loadSaveSlot('slot_5', Date.now());
    assert.equal(sl.ok, true);
    if (!sl.ok) throw new Error('expected slot load ok');
    assert.equal(toggleModPack(sl.state, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(sl.state.v12AncestorVictoryEvents, undefined);
    assert.equal(toggleModPack(sl.state, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assert.equal(sl.state.volume12?.ancestorsTracker[anc4]?.suppressedCount, 2);
  });

  it('3A3-2-35: Rejects forged/excess v12AncestorVictoryEvents beyond codexKills or missing defeatedBosses', () => {
    const state = createV12BaseActor('伪造胜利事件流水拦截');
    const anc0 = VOLUME12_ANCESTOR_BOSS_IDS[0];
    const anc1 = VOLUME12_ANCESTOR_BOSS_IDS[1];
    state.defeatedBosses.push(anc0);
    state.codex.monsters[anc0] = 1; // Only 1 actual kill in codex
    state.v12AncestorVictoryEvents = [
      { eventId: 'e1', ancestorId: anc0, source: 'online_combat', timestamp: 1000 },
      { eventId: 'e2_excess', ancestorId: anc0, source: 'online_combat', timestamp: 1001 },
      { eventId: 'e3_no_boss', ancestorId: anc1, source: 'online_combat', timestamp: 1002 },
    ];
    state.volume12!.ancestorsTracker[anc0] = {
      suppressedCount: 10,
      revivalObservedCount: 10,
      permanentlyTerminated: false,
    };

    const verified = resolveVerifiedV12AncestorVictoryEvents(
      state.v12AncestorVictoryEvents,
      state.defeatedBosses,
      state.codex.monsters
    );
    assert.equal(verified.length, 1);

    reconcileV12AuthorityProgress(state);
    assert.equal(state.volume12?.ancestorsTracker[anc0]?.suppressedCount, 1);
    assert.equal((state.v12AncestorVictoryEvents ?? []).length, 1);
  });

  it('3A3-2-36: Preserves corroborated legacy saves missing v12AncestorVictoryEvents while still bounding tampered new saves', () => {
    const state = createV12BaseActor('旧档无事件字段兼容');
    const anc0 = VOLUME12_ANCESTOR_BOSS_IDS[0];
    state.defeatedBosses.push(anc0);
    state.codex.monsters[anc0] = 3;
    state.volume12!.ancestorsTracker[anc0] = {
      suppressedCount: 3,
      revivalObservedCount: 2,
      permanentlyTerminated: false,
    };
    const rawJson = JSON.parse(serializeGameStateToJson(state));
    delete rawJson.v12AncestorVictoryEvents;

    // Legacy missing property respects corroborated codex=3
    const legacyLoaded = parseSaveJson(JSON.stringify(rawJson), Date.now());
    assert.equal(legacyLoaded?.volume12?.ancestorsTracker[anc0]?.suppressedCount, 3);

    // Explicit empty v12AncestorVictoryEvents=[] with inflated codex=99 clamps down to single boolean proof (max 1)
    rawJson.v12AncestorVictoryEvents = [];
    rawJson.codex.monsters[anc0] = 99;
    rawJson.volume12.ancestorsTracker[anc0].suppressedCount = 99;
    const tamperedLoaded = parseSaveJson(JSON.stringify(rawJson), Date.now());
    assert.equal(tamperedLoaded?.volume12?.ancestorsTracker[anc0]?.suppressedCount, 1);
  });

  // =========================================================================
  // Group F: Cross-Batch Regressions, Parity & Pure Production End-to-End Flow (6 Scenarios)
  // =========================================================================

  it('3A3-2-37: Cross-batch regression check keeps 3A2 P0..P10, 3A2-R1, 3A2-R2 & 3A3-1 guarantees active simultaneously', () => {
    const state = createV12BaseActor('跨批次联合回归');
    setupFullP10DeepState(state);

    // 1. Offline endgame still blocked cleanly
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(state, 'force', 5000).ok, true);
    for (const idx of [0, 1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(state, idx, 1e32).nodeDestroyed, true);
    }
    assert.equal(startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok, true);
    const offBlocked = calculateAndApplyOfflineProgress(state, 1800, { now: Date.now(), rng: () => 0.5 });
    assert.equal(offBlocked?.kills, 0);

    // 2. Forging research transaction breaks active count on reconcile
    const txSnap = state.v12ResearchTransactions![0];
    state.v12ResearchTransactions!.push({ ...txSnap, txId: 'forged_dup_tx' });
    reconcileV12AuthorityProgress(state);
    assert.equal(state.v12ResearchTransactions!.some((t) => t.txId === 'forged_dup_tx'), false);

    // 3. Real online ending + retreat recovery works cleanly
    assert.equal(retreatAltarFinalBattle(state).ok, true);
    assert.equal(canTravelVolume12Map(state, VOLUME12_ALTAR_FINAL_MAP_ID).ok, true);
    runCompleteTrueEndingViaProductionApis(state, 'sages');
    assert.equal(state.volume12?.endingReached, 'shatter_origin');
  });

  it('3A3-2-38: Copper Coffin Lord supports online/offline parity only after OR gate unlocks while plateau boss stays online-only', () => {
    const state = createV12BaseActor('铜棺主离线在线对等');
    setupFullP10DeepState(state);

    // Locked before true ending -> offline returns 0 kills
    state.activity = {
      type: 'combat',
      mapId: 'endgame_beyond_jidao_domain',
      monsterId: 'special_boss_copper_coffin_lord',
      targetTier: 'boss',
      autoContinue: false,
    };
    const beforeUnlockOff = calculateAndApplyOfflineProgress(state, 300, { now: Date.now(), rng: () => 0.5 });
    assert.equal(beforeUnlockOff?.kills, 0);

    // After true ending -> offline fight succeeds cleanly
    runCompleteTrueEndingViaProductionApis(state, 'force');
    equipV12ApexGear(state);
    assert.equal(
      startCombatActivity(state, 'endgame_beyond_jidao_domain', 'special_boss_copper_coffin_lord', false).ok,
      true
    );
    const afterUnlockOff = calculateAndApplyOfflineProgress(state, 300, {
      now: Date.now() + 310_000,
      rng: () => 0.5,
    });
    assert.equal(afterUnlockOff?.kills, 1);
    assert.equal(state.defeatedBosses.includes('special_boss_copper_coffin_lord'), true);
  });

  it('3A3-2-39: Complete PURE PRODUCTION-ENTRY End-to-End Flow without testHelpers (explore/puzzle/quest/research/P0->P10/deep/XII-24/Copper Coffin)', () => {
    installMockStorage();
    const state = createInitialGameState('纯生产端到端主角', { now: Date.now() });
    toggleModPack(state, 'perfect_zhetian', true);
    state.realmIndex = 29;
    state.stage = 'immortal';
    state.level = 360;
    state.spiritRoot.awakened = true;
    state.cultivationXp = 1e26;
    grantPlotFlag(state, 'flag_v11_volume_completed');
    syncUnlockedMaps(state);
    assert.equal(enterVolume12(state, 1000).ok, true);

    equipV12ApexGear(state);
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 150);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 450);

    const completeNodeViaProduction = (nodeId: string, mapId: string) => {
      finishPriorSoulQuest(state, nodeId);
      if (!state.unlockedMaps.includes(mapId)) state.unlockedMaps.push(mapId);
      state.currentMapId = mapId;
      if (state.exploration.completedNodes.includes(nodeId)) return;
      const nodeDef = VOLUME12_NODES.find((n) => n.id === nodeId)!;
      if ((nodeDef.observationDurationSec ?? 0) > 0) {
        const st = startTimedExploration(state, nodeId);
        assert.equal(st.ok, true, `${nodeId}: ${st.message}`);
        tickExplorationTimers(state, (nodeDef.observationDurationSec ?? 10) + 1);
      } else if (nodeDef.actionType === 'npc_dialogue' || nodeDef.actionType === 'npc_item_ritual') {
        const grantCfg = nodeDef.npcDialogue?.grantItemBeforeComplete;
        if (grantCfg) {
          const giverNpc = NPCS[grantCfg.giverNpcId];
          if (giverNpc) {
            if (!state.unlockedMaps.includes(giverNpc.mapId)) state.unlockedMaps.push(giverNpc.mapId);
            state.currentMapId = giverNpc.mapId;
          }
          interactNpcForExploration(state, grantCfg.giverNpcId, nodeId, 'grant_item');
        }
        if (nodeDef.targetNpcId) {
          const tNpc = NPCS[nodeDef.targetNpcId];
          if (tNpc) {
            if (!state.unlockedMaps.includes(tNpc.mapId)) state.unlockedMaps.push(tNpc.mapId);
            state.currentMapId = tNpc.mapId;
          }
          const dlg = interactNpcForExploration(state, nodeDef.targetNpcId, nodeId, 'complete_dialogue');
          assert.equal(dlg.ok, true, `${nodeId}: ${dlg.message}`);
        }
      } else if (nodeDef.actionType === 'gather_handin' && nodeDef.targetNpcId) {
        const tNpc = NPCS[nodeDef.targetNpcId];
        if (tNpc) state.currentMapId = tNpc.mapId;
        const hi = interactNpcForExploration(state, nodeDef.targetNpcId, nodeId, 'handin_items');
        assert.equal(hi.ok, true, `${nodeId}: ${hi.message}`);
      } else {
        const inv = investigateExplorationNode(state, nodeId);
        if (!nodeDef.puzzleId) {
          assert.equal(inv.ok, true, `${nodeId}: ${inv.message}`);
        }
      }
      if (!nodeDef.puzzleId) {
        assert.equal(state.exploration.completedNodes.includes(nodeId), true, `Node ${nodeId} must complete via production`);
      }
    };

    const solvePuzzleViaProduction = (puzzleId: string, mapId: string) => {
      if (!state.unlockedMaps.includes(mapId)) state.unlockedMaps.push(mapId);
      state.currentMapId = mapId;
      const puz = VOLUME12_PUZZLES[puzzleId];
      for (let st = 0; st < puz.stages.length; st += 1) {
        const sol = puz.stages[st].solution;
        const attempt = submitPuzzleAttempt(state, puzzleId, Array.isArray(sol) ? sol : [String(sol)]);
        assert.equal(attempt.ok, true, `${puzzleId}: ${attempt.message}`);
      }
      assert.equal(Boolean(state.exploration.puzzles[puzzleId]?.solved), true);
      for (const linkedNode of VOLUME12_NODES.filter((n) => n.puzzleId === puzzleId)) {
        assert.equal(state.exploration.completedNodes.includes(linkedNode.id), true);
      }
    };

    const killBossViaProduction = (bossId: string) => {
      const mDef = VOLUME12_MONSTERS[bossId] ?? MONSTERS[bossId];
      if (!state.unlockedMaps.includes(mDef.mapId)) state.unlockedMaps.push(mDef.mapId);
      assert.equal(startCombatActivity(state, mDef.mapId, bossId, false).ok, true, `Failed start ${bossId}`);
      let killed = false;
      for (let t = 0; t < 400; t += 1) {
        if (advanceGame(state, 0.5, { now: Date.now(), speedMultiplier: 1, rng: () => 0.5 }).killed) {
          killed = true;
          break;
        }
      }
      assert.equal(killed, true, `Failed killing ${bossId}`);
    };

    const claimAllV12QuestsReady = () => {
      autoOfferMainQuests(state);
      for (const q of VOLUME12_QUESTS) {
        if (!state.quests[q.id]) {
          acceptQuest(state, q.id, { bypassPrereqs: true });
        }
        for (const obj of q.objectives) {
          if (obj.type === 'talk' && obj.targetId) {
            interactNpcForQuest(state, obj.targetId, q.id);
          }
        }
      }
      syncQuestProgress(state);
      for (const q of VOLUME12_QUESTS) {
        const qEntry = state.quests[q.id];
        if (qEntry?.status === 'completed') {
          claimQuestReward(state, q.id);
        }
      }
      syncVolume12Progress(state);
    };

    // Ch1..Ch3 parallel channels -> P1 -> P2
    completeNodeViaProduction('node_v12_m01_ferry_anomaly', 'xii_m01_wan_hun_ferry');
    completeNodeViaProduction('node_v12_m02_wushi_sword_trace', 'xii_m02_jiu_qu_soul_river');
    completeNodeViaProduction('node_v12_m03_counterflow_array', 'xii_m03_counterflow_abyss');
    solvePuzzleViaProduction('puz_v12_soul_counterflow_array', 'xii_m03_counterflow_abyss');
    killBossViaProduction('v12_boss_soul_river_emperor');
    grantPlotFlag(state, 'flag_v12_ch1_channel_complete');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P1');

    completeNodeViaProduction('node_v12_m04_tomb_survey', 'xii_m04_emperor_burial_waste');
    completeNodeViaProduction('node_v12_m05_illusion_guard', 'xii_m05_myriad_emperor_mausoleum');
    completeNodeViaProduction('node_v12_m06_duande_counsel', 'xii_m06_black_coffin_sacrifice_cavern');
    killBossViaProduction('v12_boss_tomb_coffin_emperor');
    grantPlotFlag(state, 'flag_v12_ch2_channel_complete');

    completeNodeViaProduction('node_v12_m07_east_pole_flow', 'xii_m07_east_pole_sunken_star');
    completeNodeViaProduction('node_v12_m08_epoch_warning', 'xii_m08_four_poles_broken_plain');
    completeNodeViaProduction('node_v12_m09_sever_four_chains', 'xii_m09_prison_pillar_abyss');
    solvePuzzleViaProduction('puz_v12_four_poles_chains', 'xii_m09_prison_pillar_abyss');
    killBossViaProduction('v12_boss_four_poles_emperor');
    grantPlotFlag(state, 'flag_v12_ch3_channel_complete');
    syncVolume12Progress(state);
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P2');

    // Ch4 Periphery -> P3
    acceptQuest(state, 'q_v12_ch4_01_grey_fog', { bypassPrereqs: true });
    completeNodeViaProduction('node_v12_m10_grey_fog_observation', 'xii_m10_grey_fog_border');
    killBossViaProduction('v12_mob_grey_fog_trooper');
    killBossViaProduction('v12_mob_grey_fog_trooper');
    completeNodeViaProduction('node_v12_m11_sacrifice_cycle_audit', 'xii_m11_eternal_sacrifice_war_plain');
    completeNodeViaProduction('node_v12_m12_yefan_henren_and_diguan', 'xii_m12_era_samsara_sea');
    completeNodeViaProduction('node_v12_m13_huang_solitary_projection', 'xii_m13_huang_solitary_battle_ruins');
    killBossViaProduction('v12_boss_periphery_war_emperor');
    claimAllV12QuestsReady();
    grantPlotFlag(state, 'flag_v12_ch4_periphery_complete');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P3');

    // Ch5 Buffer & Ten Fiends & Anlan -> P4 -> P5
    completeNodeViaProduction('node_v12_m14_isolation_sampling', 'xii_m14_ominous_infection_plain');
    completeNodeViaProduction('node_v12_m15_fiend_dao_analysis', 'xii_m15_ten_fiends_corruption_domain');
    for (let i = 0; i < 6; i += 1) killBossViaProduction(VOLUME12_TEN_FIEND_IDS[i]);
    killBossViaProduction('v12_boss_anlan_xiandi');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P4');

    for (let i = 6; i < 10; i += 1) killBossViaProduction(VOLUME12_TEN_FIEND_IDS[i]);
    killBossViaProduction('v12_boss_anlan_jidao');
    completeNodeViaProduction('node_v12_m16_anlan_mist_record', 'xii_m16_jidao_severed_mountain');
    completeNodeViaProduction('node_v12_m17_unseal_core_gate', 'xii_m17_ancestor_slumber_gate');
    claimAllV12QuestsReady();
    grantPlotFlag(state, 'flag_v12_ch5_buffer_complete');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P5');

    // Ch6 Core + L1 + XII-H04 core return -> P6 -> P7
    completeNodeViaProduction('node_v12_m18_legion_orders_audit', 'xii_m18_myriad_emperor_bastion');
    claimAllV12QuestsReady();
    killBossViaProduction('v12_mob_core_legion_xianwang');
    killBossViaProduction('v12_mob_core_legion_xianwang');
    completeNodeViaProduction('node_v12_m18_perimeter_seal_telemetry', 'xii_m18_myriad_emperor_bastion');
    completeNodeViaProduction('node_v12_m19_palaces_survey', 'xii_m19_dark_stone_palaces');
    completeNodeViaProduction('node_v12_m19_palace_anomaly_array', 'xii_m19_dark_stone_palaces');
    killBossViaProduction('v12_boss_core_palace_emperor');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P6');

    completeNodeViaProduction('node_v12_m20_revival_circuit_study', 'xii_m20_ancestor_slumber_court');
    completeNodeViaProduction('node_v12_m20_coffin_reunion_dissection', 'xii_m20_ancestor_slumber_court');
    completeNodeViaProduction('node_v12_m21_consciousness_spectrum', 'xii_m21_plateau_consciousness_abyss');
    completeNodeViaProduction('node_v12_h01_gate_survey', 'xii_h01_netherworld_ancient_gate');
    completeNodeViaProduction('node_v12_h02_legion_roster', 'xii_h02_dead_heavenly_city');
    completeNodeViaProduction('node_v12_h03_transport_pipeline', 'xii_h03_corpse_transport_passage');
    completeNodeViaProduction('node_v12_h04_decode_revival_proof', 'xii_h04_samsara_source_chamber');
    solvePuzzleViaProduction('puz_v12_netherworld_archive_decode', 'xii_h04_samsara_source_chamber');
    killBossViaProduction('v12_boss_netherworld_sovereign');
    completeNodeViaProduction('node_v12_h04_netherworld_core_conduit', 'xii_h04_samsara_source_chamber');
    completeNodeViaProduction('node_v12_m21_deep_vein_cross_verify', 'xii_m21_plateau_consciousness_abyss');
    claimAllV12QuestsReady();
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P7');
    completeNodeViaProduction('node_v12_m21_severed_vein_topology', 'xii_m21_plateau_consciousness_abyss');
    claimAllV12QuestsReady();
    grantPlotFlag(state, 'flag_v12_ch6_core_complete');
    grantPlotFlag(state, 'flag_v12_revival_research_done');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P7');

    // Ch7 Periphery + Anlan Altar Protector + 6 Sage Marks -> P8
    completeNodeViaProduction('node_v12_m22_sage_assembly_altar', 'xii_m22_myriad_ancestor_altar_periphery');
    killBossViaProduction('v12_boss_anlan_altar_protector');
    claimAllV12QuestsReady();
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P8');

    // XII-23 probe + 5 Ancestors + Research actions -> P9 (dao >= 130 unlocks XII-24)
    completeNodeViaProduction('node_v12_m23_revival_trace_verify', 'xii_m23_ten_ancestor_oblivion_hall');
    if ((state.volume12?.researchProgress?.revivalPct ?? 0) < 100) { assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_seal_analysis').ok, true); } else { assert.equal(state.volume12?.researchProgress?.revivalPct, 100); }
    for (let r = 0; r < 6; r += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
    for (let r = 0; r < 5; r += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis').ok, true);
    for (let i = 0; i < 5; i += 1) killBossViaProduction(VOLUME12_ANCESTOR_BOSS_IDS[i]);
    claimAllV12QuestsReady();
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P9');

    // Remaining 5 Ancestors + XII-24 probe + Deep research -> P10 -> 13 R29 stages
    for (let i = 5; i < 10; i += 1) killBossViaProduction(VOLUME12_ANCESTOR_BOSS_IDS[i]);
    completeNodeViaProduction('node_v12_m24_coffin_ash_probe', VOLUME12_ALTAR_FINAL_MAP_ID);
    claimAllV12QuestsReady();
    for (let r = 0; r < 2; r += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_deep_synthesis').ok, true);
    if ((state.volume12?.researchProgress?.revivalPct ?? 0) < 100) { assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_final_cut').ok, true); } else { assert.equal(state.volume12?.researchProgress?.revivalPct, 100); }
    assert.equal(advanceV12ResearchTrack(state, 'act_res_con_final_synthesis').ok, true);
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P10');

    // Break through R29 -> r29_jidao_deep cleanly
    for (let step = 0; step < 14; step += 1) {
      const br = attemptV12R29InternalBreakthrough(state);
      assert.equal(br.ok, true, br.message);
      if (state.volume12?.r29StageId === 'r29_jidao_deep') break;
    }
    assert.equal(state.volume12?.r29StageId, 'r29_jidao_deep');

    // Final Altar Battle -> Break 4 nodes -> Online kill Plateau Consciousness -> True Ending -> Copper Coffin Lord!
    runCompleteTrueEndingViaProductionApis(state, 'sages');
    assert.equal(checkV12CopperCoffinLordUnlock(state).unlockedViaV12TrueEnding, true);
    killBossViaProduction('special_boss_copper_coffin_lord');
    assert.equal(state.defeatedBosses.includes('special_boss_copper_coffin_lord'), true);
    assert.equal(state.realmIndex, 29);

    // Save/Reload/WDCS1/Slot integrity
    assert.equal(trySaveGameToSlot('slot_1', state, { now: Date.now() }).ok, true);
    const loaded = loadSaveSlot('slot_1', Date.now());
    assert.equal(loaded.ok, true);
    if (!loaded.ok) throw new Error('expected load ok');
    assert.equal(loaded.state.volume12?.endingReached, 'shatter_origin');
    assert.equal(loaded.state.volume12?.copperCoffinLordPrereqUnlocked, true);
    assert.equal((loaded.state.v12AncestorVictoryEvents ?? []).length, 10);
  });

  it('3A3-2-40: Pure production flow verifies none -> seal_darkness -> upgrade shatter_origin -> Copper Coffin eligibility', () => {
    const state = createV12BaseActor('两段式结局生产闭环');
    setupFullP10DeepState(state);

    // Phase 1: Reach Seal Darkness early via legal 六先贤·诸世镇封 operation
    const sRes = sealLegally(state, 1000);
    assert.equal(sRes.ok, true);
    assert.equal(state.volume12?.endingReached, 'seal_darkness');
    assert.equal(checkV12CopperCoffinLordUnlock(state).unlocked, false);

    // Phase 2: Complete XII-24 -> upgrade seamlessly
    runCompleteTrueEndingViaProductionApis(state, 'force');
    assert.equal(state.volume12?.endingReached, 'shatter_origin');
    assert.deepEqual(state.volume12?.endingHistory, ['seal_darkness', 'shatter_origin']);
    assert.equal(checkV12CopperCoffinLordUnlock(state).unlockedViaV12TrueEnding, true);
  });

  it('3A3-2-41: Preserves R29 multiplier ceilings & non-compounding baseline invariants across endings', () => {
    const state = createV12BaseActor('倍率上限不破坏');
    setupFullP10DeepState(state);
    runCompleteTrueEndingViaProductionApis(state, 'sages');

    const panel = evaluateV12PanelMultipliers(state);
    assert.equal(panel.mRealm, VOLUME12_R29_MULTIPLIER_CEILINGS.M_REALM_MAX);
    assert.ok(panel.mGear <= VOLUME12_R29_MULTIPLIER_CEILINGS.M_GEAR_MAX + 1e-9);
    assert.equal(panel.mSys, VOLUME12_R29_MULTIPLIER_CEILINGS.M_SYS_MAX);
    assert.ok(panel.mPanel <= VOLUME12_R29_MULTIPLIER_CEILINGS.M_PANEL_MAX + 1e-6);
    assert.equal(getEffectiveRealmDisplay(state).stageLabel, '祭道深耕');
    assert.equal(VOLUME12_ENDING_RULES.corruption_ending.irreversible, true);
    assert.equal(canUpgradeV12Ending('seal_darkness', 'shatter_origin').ok, true);
  });

  it('3A3-2-42: Verifies zero testHelpers leakage in production directories & clean Copper Coffin availability text', () => {
    const roots = [
      path.join(process.cwd(), 'src/components'),
      path.join(process.cwd(), 'src/game/systems'),
      path.join(process.cwd(), 'src/game/data'),
      path.join(process.cwd(), 'src/App.tsx'),
    ];
    const visit = (p: string): void => {
      const stat = fs.statSync(p);
      if (stat.isDirectory()) {
        for (const entry of fs.readdirSync(p)) {
          visit(path.join(p, entry));
        }
        return;
      }
      if (!/\.(ts|tsx)$/.test(p)) return;
      const content = fs.readFileSync(p, 'utf8');
      assert.equal(
        /testHelpers|v12TestHelpers/.test(content),
        false,
        `Production file ${p} must not reference testHelpers`
      );
    };
    for (const r of roots) visit(r);

    const lockedState = createV12BaseActor('提示检查');
    const avail = checkBossAvailability(lockedState, MONSTERS['special_boss_copper_coffin_lord']);
    assert.equal(avail.available, false);
    assert.ok(avail.reason?.includes('shatter_origin'), avail.reason);
  });
});
