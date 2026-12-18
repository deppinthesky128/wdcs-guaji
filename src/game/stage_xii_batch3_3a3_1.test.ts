import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { MONSTERS } from './data/maps';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import { simulateOfflineMultiPhaseBossEncounter } from './systems/bossPhaseEngine';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { advanceGame } from './systems/engine';
import { addItemToInventory } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress, MAX_OFFLINE_SECONDS } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  autoOfferMainQuests,
  checkAndGrantAchievements,
  syncQuestProgress,
  syncUnlockedMaps,
} from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  parseSaveJson,
  serializeGameStateToJson,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import {
  attackAltarSourceNode,
  attemptV12R29InternalBreakthrough,
  cloneVolume12State,
  enterVolume12,
  extractV12AuthorityEvidenceFromState,
  reconcileV12AuthorityProgress,
  recordV12CombatVictory,
  resolveVerifiedV12AuthorityEvidence,
  settleV12CorruptionExposure,
  syncVolume12Progress,
  triggerAltarFinalBattle,
  V12_CORRUPTION_OFFLINE_CAP,
} from './systems/volume12System';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';
import { GameState, ItemRarity } from './types';

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

afterEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
});

function createPreparedV12EndgameActor(name = '3A3-1测试角色'): GameState {
  const state = createInitialGameState(name, { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.level = 320;
  state.spiritRoot.awakened = true;
  state.cultivationXp = 1e26;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  assert.equal(enterVolume12(state, 1000).ok, true);
  return state;
}

function equipV12ApexGear(state: GameState): void {
  const makeItem = (slot: string, itemId: string, statVal: number) => ({
    uid: `uid_3a3_${slot}_${itemId}`,
    itemId,
    quantity: 1,
    rarity: 'primordial' as ItemRarity,
    enhanceLevel: 12,
    locked: false,
    affixes: Array.from({ length: 4 }, (_, i) => ({
      id: `af_${slot}_${i}`,
      stat: (i === 0 ? 'atk' : i === 1 ? 'def' : i === 2 ? 'maxHp' : 'critRate') as
        | 'atk'
        | 'def'
        | 'maxHp'
        | 'critRate',
      value: i === 3 ? 0.5 : statVal,
      label: `巅峰词缀${i + 1}`,
    })),
  });
  state.equipment.weapon = makeItem('weapon', 'eq_v12_t3_jidao_origin_sword', 1e26);
  state.equipment.top = makeItem('top', 'eq_v12_t3_ancestor_crown_armor', 1e26);
  const d = computeDerivedStats(state);
  state.currentHp = d.maxHp;
  state.currentQi = d.maxQi;
}

function setupP9ReadyForM24(state: GameState): void {
  addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 200);
  addItemToInventory(state, 'mat_v12_primordial_l2_sample', 200);
  testPrepareV12AuthorityEvidenceUpTo(state, 'P9');
  equipV12ApexGear(state);
  state.unlockedMaps.push(...VOLUME12_ALL_MAP_IDS);
  syncUnlockedMaps(state);
  syncQuestProgress(state);
  autoOfferMainQuests(state);
  syncQuestProgress(state);
  checkAndGrantAchievements(state);
  // Accept q_v12_ch7_03_ultimate_altar_finale if quest objective probe needed
  state.quests['q_v12_ch7_03_ultimate_altar_finale'] = {
    questId: 'q_v12_ch7_03_ultimate_altar_finale',
    status: 'active',
    progress: [1, 0],
  };
}

function setupP10DeepForAltar(state: GameState): void {
  addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 200);
  addItemToInventory(state, 'mat_v12_primordial_l2_sample', 400);
  addItemToInventory(state, 'item_v12_netherworld_broken_seal', 5);
  testPrepareV12AuthorityEvidenceUpTo(state, 'P10');
  grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
  grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
  grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
  syncVolume12Progress(state);
  for (let step = 0; step < 15 && state.volume12?.r29StageId !== 'r29_jidao_deep'; step += 1) {
    const res = attemptV12R29InternalBreakthrough(state, Date.now());
    assert.equal(res.ok, true, res.message);
  }
  assert.equal(state.volume12?.r29StageId, 'r29_jidao_deep');
  checkAndGrantAchievements(state);
}

function assertEndgameBlockedCleanly(
  state: GameState,
  beforeCopper: number,
  beforeXp: number,
  beforeItemsCount: number,
  beforeDefeatedAncestors: string[]
): void {
  assert.equal(state.activity.type, 'idle');
  assert.equal(state.combat.activeMonsterId, null);
  assert.equal(state.defeatedBosses.includes('v12_boss_plateau_consciousness'), false);
  assert.equal(state.codex.monsters['v12_boss_plateau_consciousness'] ?? 0, 0);
  assert.equal(state.copper, beforeCopper);
  assert.equal(state.xp, beforeXp);
  assert.equal(
    state.inventory.reduce((sum, i) => sum + i.quantity, 0),
    beforeItemsCount
  );
  // No new ancestor kill or quest progress for ch7_03
  const afterDefeatedAncestors = VOLUME12_ANCESTOR_BOSS_IDS.filter((id) =>
    state.defeatedBosses.includes(id)
  );
  assert.deepEqual(afterDefeatedAncestors, beforeDefeatedAncestors);
  const ch7Quest = state.quests['q_v12_ch7_03_ultimate_altar_finale'];
  assert.notEqual(ch7Quest?.status, 'completed');
  assert.notEqual(ch7Quest?.status, 'claimed');
  assert.equal(ch7Quest?.progress?.[1] ?? 0, 0);
  assert.equal(state.volume12?.endingReached, 'none');
  assert.equal(state.lore.plotFlags.includes('flag_v12_ending_shatter_origin'), false);
  assert.equal(state.volume12?.copperCoffinLordPrereqUnlocked, false);
  assert.equal(state.lore.plotFlags.includes('flag_v12_copper_coffin_lord_prereq'), false);
}

describe('Stage XII-BATCH3-3A3-1: Offline Endgame Fail-Closed & Ten Ancestors 3-State Decoupling', () => {
  // =======================================================================
  // Group A: Offline Endgame Bypass Attacks (6 Scenarios)
  // =======================================================================

  it('3A3-1-01: Blocks offline AFK (3600s) on xii_m24 when altarFinalBattle.active === false', () => {
    const state = createPreparedV12EndgameActor('离线攻击01');
    setupP9ReadyForM24(state);
    setupP10DeepForAltar(state);
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(state, 'force', 1500).ok, true);
    for (const idx of [0, 1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(state, idx, 1.0e29).nodeDestroyed, true);
    }
    assert.equal(
      startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', true).ok,
      true
    );
    state.volume12!.altarFinalBattle.active = false;

    const beforeCopper = state.copper;
    const beforeXp = state.xp;
    const beforeItems = state.inventory.reduce((s, i) => s + i.quantity, 0);
    const beforeAncestors = VOLUME12_ANCESTOR_BOSS_IDS.filter((id) => state.defeatedBosses.includes(id));

    const report = calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.ok(report);
    assert.equal(report.kills, 0);
    assert.equal(report.copperGained, 0);
    assert.equal(report.xpGained, 0);
    assert.equal(report.itemsGained.length, 0);
    assertEndgameBlockedCleanly(state, beforeCopper, beforeXp, beforeItems, beforeAncestors);
  });

  it('3A3-1-02: Blocks offline AFK on xii_m24 when altarFinalBattle.active === true', () => {
    const state = createPreparedV12EndgameActor('离线攻击02');
    setupP9ReadyForM24(state);
    setupP10DeepForAltar(state);
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(state, 'force', 2000).ok, true);
    assert.equal(state.volume12?.altarFinalBattle.active, true);
    for (const idx of [0, 1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(state, idx, 1.0e29).nodeDestroyed, true);
    }
    assert.equal(
      startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok,
      true
    );

    const beforeCopper = state.copper;
    const beforeXp = state.xp;
    const beforeItems = state.inventory.reduce((s, i) => s + i.quantity, 0);
    const beforeAncestors = VOLUME12_ANCESTOR_BOSS_IDS.filter((id) => state.defeatedBosses.includes(id));

    const report = calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.ok(report);
    assert.equal(report.kills, 0);
    assertEndgameBlockedCleanly(state, beforeCopper, beforeXp, beforeItems, beforeAncestors);
  });

  it('3A3-1-03: Blocks cross-map spoofed offline activity & direct multi-phase sim targeting v12_boss_plateau_consciousness', () => {
    const state = createPreparedV12EndgameActor('离线攻击03');
    setupP9ReadyForM24(state);
    state.currentMapId = 'xii_m23_ten_ancestor_oblivion_hall';
    (state.volume12!.altarFinalBattle as { active?: boolean }).active = undefined;
    // Production startCombatActivity rejects cross-map targeting cleanly
    const crossStart = startCombatActivity(
      state,
      'xii_m23_ten_ancestor_oblivion_hall',
      'v12_boss_plateau_consciousness',
      true
    );
    assert.equal(crossStart.ok, false);

    // Simulate tampered save with non-XII-24 mapId or activeMonsterId pointing at plateau_consciousness
    state.activity = {
      type: 'combat',
      mapId: 'xii_m23_ten_ancestor_oblivion_hall',
      monsterId: 'v12_boss_plateau_consciousness',
      targetTier: 'boss',
      autoContinue: true,
    };
    state.combat.activeMonsterId = 'v12_boss_plateau_consciousness';

    const beforeCopper = state.copper;
    const beforeXp = state.xp;
    const beforeItems = state.inventory.reduce((s, i) => s + i.quantity, 0);
    const beforeAncestors = VOLUME12_ANCESTOR_BOSS_IDS.filter((id) => state.defeatedBosses.includes(id));

    const report = calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.ok(report);
    assert.equal(report.kills, 0);
    assertEndgameBlockedCleanly(state, beforeCopper, beforeXp, beforeItems, beforeAncestors);

    // Direct multi-phase simulator invocation against plateau_consciousness also fails closed
    const derived = computeDerivedStats(state);
    const sim = simulateOfflineMultiPhaseBossEncounter(
      state,
      MONSTERS['v12_boss_plateau_consciousness'],
      derived,
      1800
    );
    assert.equal(sim.won, false);
    assert.equal(sim.elapsedSec, 0);
  });

  it('3A3-1-04: Blocks P9 + Apex T3 gear character without completed final altar battle from offline endgame kill (active=undefined)', () => {
    const state = createPreparedV12EndgameActor('离线攻击04');
    setupP9ReadyForM24(state);
    // Explicitly test undefined altarFinalBattle.active edge case
    delete (state.volume12!.altarFinalBattle as { active?: boolean }).active;
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    state.activity = {
      type: 'combat',
      mapId: VOLUME12_ALTAR_FINAL_MAP_ID,
      monsterId: 'v12_boss_plateau_consciousness',
      targetTier: 'boss',
      autoContinue: true,
    };
    state.combat.activeMonsterId = 'v12_boss_plateau_consciousness';

    const beforeCopper = state.copper;
    const beforeXp = state.xp;
    const beforeItems = state.inventory.reduce((s, i) => s + i.quantity, 0);
    const beforeAncestors = VOLUME12_ANCESTOR_BOSS_IDS.filter((id) => state.defeatedBosses.includes(id));

    const report = calculateAndApplyOfflineProgress(state, 7200, { now: Date.now(), rng: () => 0.5 });
    assert.ok(report);
    assert.equal(report.kills, 0);
    assertEndgameBlockedCleanly(state, beforeCopper, beforeXp, beforeItems, beforeAncestors);
  });

  it('3A3-1-05: Offline resume -> first online frame advanceGame never leaks residual plateau_consciousness kill even with monsterHp=1', () => {
    const state = createPreparedV12EndgameActor('离线首帧恢复攻击05');
    setupP9ReadyForM24(state);
    setupP10DeepForAltar(state);
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(state, 'force', 2500).ok, true);
    for (const idx of [0, 1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(state, idx, 1.0e29).nodeDestroyed, true);
    }
    assert.equal(
      startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', true).ok,
      true
    );
    // Tamper monsterHp down to 1 before closing offline, simulating near-kill saved state
    state.combat.monsterHp = 1;
    state.volume12!.altarFinalBattle.active = false;

    const beforeCopper = state.copper;
    const beforeXp = state.xp;
    const beforeItems = state.inventory.reduce((s, i) => s + i.quantity, 0);
    const beforeAncestors = VOLUME12_ANCESTOR_BOSS_IDS.filter((id) => state.defeatedBosses.includes(id));

    // Offline settlement followed immediately by first online frame (as App.tsx lifecycle does)
    const report = calculateAndApplyOfflineProgress(state, 1800, { now: Date.now(), rng: () => 0.5 });
    assert.ok(report);
    assert.equal(report.kills, 0);

    const frame1 = advanceGame(state, 0.5, { now: Date.now(), speedMultiplier: 1, rng: () => 0.5 });
    assert.equal(frame1.killed, false);
    assertEndgameBlockedCleanly(state, beforeCopper, beforeXp, beforeItems, beforeAncestors);
  });

  it('3A3-1-06: Blocks 24h max-cap offline settlement (86400s / 172800s) targeting v12_boss_plateau_consciousness', () => {
    const state = createPreparedV12EndgameActor('24h上限攻击06');
    setupP9ReadyForM24(state);
    setupP10DeepForAltar(state);
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    state.volume12!.v12Corruption = 0;
    assert.equal(triggerAltarFinalBattle(state, 'force', 2800).ok, true);
    for (const idx of [0, 1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(state, idx, 1.0e29).nodeDestroyed, true);
    }
    assert.equal(
      startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', true).ok,
      true
    );

    const beforeCopper = state.copper;
    const beforeXp = state.xp;
    const beforeItems = state.inventory.reduce((s, i) => s + i.quantity, 0);
    const beforeAncestors = VOLUME12_ANCESTOR_BOSS_IDS.filter((id) => state.defeatedBosses.includes(id));

    const report = calculateAndApplyOfflineProgress(state, MAX_OFFLINE_SECONDS * 2, { now: Date.now(), rng: () => 0.5 });
    assert.ok(report);
    assert.equal(report.cappedAt24h, true);
    assert.equal(report.durationSec, MAX_OFFLINE_SECONDS);
    assert.equal(report.kills, 0);
    assert.ok((state.volume12?.v12Corruption ?? 0) <= V12_CORRUPTION_OFFLINE_CAP);
    assertEndgameBlockedCleanly(state, beforeCopper, beforeXp, beforeItems, beforeAncestors);
  });

  // =======================================================================
  // Group B: Ten Ancestors 3-State Decoupling & Tracker Anti-Forgery (6 Scenarios)
  // =======================================================================

  it('3A3-1-07: Destroying 4 altar nodes alone never generates ancestor kills or permanentlyTerminated / final booleans', () => {
    const state = createPreparedV12EndgameActor('四节点破防不等于永久终止07');
    setupP9ReadyForM24(state);
    setupP10DeepForAltar(state);
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(state);

    const beforeCounts = Object.fromEntries(
      VOLUME12_ANCESTOR_BOSS_IDS.map((aid) => [aid, state.volume12?.ancestorsTracker[aid]?.suppressedCount ?? 0])
    );

    assert.equal(triggerAltarFinalBattle(state, 'force', 3000).ok, true);
    for (const idx of [0, 1, 2, 3] as const) {
      const hit = attackAltarSourceNode(state, idx, 1.0e29);
      assert.equal(hit.ok, true);
      assert.equal(hit.nodeDestroyed, true);
    }

    assert.deepEqual(state.volume12?.altarFinalBattle.nodesRemaining, [false, false, false, false]);
    assert.equal(state.volume12?.altarFinalBattle.ancestorsTerminated, false);
    assert.equal(state.volume12?.altarFinalBattle.tenAncestorsDefeatedInFinal, false);
    assert.equal(state.volume12?.altarFinalBattle.playerDeliveredFinalShatter, false);
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      assert.equal(state.volume12?.ancestorsTracker[aid]?.suppressedCount ?? 0, beforeCounts[aid]);
      assert.equal(Boolean(state.volume12?.ancestorsTracker[aid]?.permanentlyTerminated), false);
    }
  });

  it('3A3-1-08: Forged suppressedCount=99 without defeatedBosses yields 0 verified ancestors and clears on reconcile/clone', () => {
    const state = createPreparedV12EndgameActor('伪造99压制08');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P8');
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      state.volume12!.ancestorsTracker[aid] = {
        suppressedCount: 99,
        revivalObservedCount: 0,
        permanentlyTerminated: false,
      };
    }

    const verified = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
    assert.equal(verified.verifiedSuppressedAncestors.length, 0);

    reconcileV12AuthorityProgress(state);
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      assert.equal(state.volume12!.ancestorsTracker[aid]?.suppressedCount ?? 0, 0);
      assert.equal(state.volume12!.ancestorsTracker[aid]?.permanentlyTerminated, false);
    }
  });

  it('3A3-1-09: Rejects mixed forged ancestor ID/counts/permanentlyTerminated & converges boolean defeatedBosses conservatively', () => {
    const state = createPreparedV12EndgameActor('混合伪造收敛09');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P8');
    const anc0 = VOLUME12_ANCESTOR_BOSS_IDS[0];
    const anc1 = VOLUME12_ANCESTOR_BOSS_IDS[1];

    // anc0 has single defeatedBosses proof ONLY (codex=1), yet suppressedCount/revival/term forged high
    state.defeatedBosses.push(anc0);
    state.codex.monsters[anc0] = 1;
    state.volume12!.ancestorsTracker[anc0] = {
      suppressedCount: 99,
      revivalObservedCount: 80,
      permanentlyTerminated: true,
    };
    // anc1 has NO defeatedBosses proof, yet forged with valid ancestor ID & all flags
    state.volume12!.ancestorsTracker[anc1] = {
      suppressedCount: 99,
      revivalObservedCount: 50,
      permanentlyTerminated: true,
    };
    // Forged endgame booleans without defeating all 10 ancestors / plateau consciousness / nodes
    state.volume12!.altarFinalBattle.ancestorsTerminated = true;
    state.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
    state.volume12!.altarFinalBattle.playerDeliveredFinalShatter = true;

    reconcileV12AuthorityProgress(state);
    // anc0 clamped strictly down to credible kill count (1), never 99, never terminated
    assert.equal(state.volume12!.ancestorsTracker[anc0]?.suppressedCount, 1);
    // IMPL-C: 伪造的旧版 revivalObservedCount 仅记入 legacy 统计，真实复生观察次数为 0
    assert.equal(state.volume12!.ancestorsTracker[anc0]?.revivalObservedCount, 0);
    assert.equal(state.volume12!.ancestorsTracker[anc0]?.legacyRevivalObservedCount, 1);
    assert.equal(state.volume12!.ancestorsTracker[anc0]?.permanentlyTerminated, false);
    // anc1 zeroed completely
    assert.equal(state.volume12!.ancestorsTracker[anc1]?.suppressedCount, 0);
    assert.equal(state.volume12!.ancestorsTracker[anc1]?.revivalObservedCount, 0);
    assert.equal(state.volume12!.ancestorsTracker[anc1]?.permanentlyTerminated, false);
    // Forged final battle booleans wiped
    assert.equal(state.volume12!.altarFinalBattle.ancestorsTerminated, false);
    assert.equal(state.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal, false);
    assert.equal(state.volume12!.altarFinalBattle.playerDeliveredFinalShatter, false);
  });

  it('3A3-1-10: cloneVolume12State clears forged ancestor tracker & endgame flags idempotently', () => {
    const state = createPreparedV12EndgameActor('克隆清理10');
    const anc2 = VOLUME12_ANCESTOR_BOSS_IDS[2];
    state.volume12!.ancestorsTracker[anc2] = {
      suppressedCount: 77,
      revivalObservedCount: 77,
      permanentlyTerminated: true,
    };
    state.volume12!.altarFinalBattle.ancestorsTerminated = true;
    state.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
    state.volume12!.altarFinalBattle.playerDeliveredFinalShatter = true;

    const cloned1 = cloneVolume12State(state.volume12, {
      plotFlags: state.lore.plotFlags,
      defeatedBosses: state.defeatedBosses,
      codexMonsterKills: state.codex.monsters,
    });
    assert.equal(cloned1.ancestorsTracker[anc2]?.suppressedCount ?? 0, 0);
    assert.equal(cloned1.ancestorsTracker[anc2]?.revivalObservedCount ?? 0, 0);
    assert.equal(cloned1.ancestorsTracker[anc2]?.permanentlyTerminated, false);
    assert.equal(cloned1.altarFinalBattle.ancestorsTerminated, false);
    assert.equal(cloned1.altarFinalBattle.tenAncestorsDefeatedInFinal, false);
    assert.equal(cloned1.altarFinalBattle.playerDeliveredFinalShatter, false);

    // Second clone must never resurrect cleared records
    const cloned2 = cloneVolume12State(cloned1, {
      plotFlags: state.lore.plotFlags,
      defeatedBosses: state.defeatedBosses,
      codexMonsterKills: state.codex.monsters,
    });
    assert.deepEqual(cloned2.ancestorsTracker, cloned1.ancestorsTracker);
    assert.equal(cloned2.altarFinalBattle.ancestorsTerminated, false);
  });

  it('3A3-1-11: reconcileV12AuthorityProgress clears forged ancestors & downgrades uncorroborated P10 authority', () => {
    const state = createPreparedV12EndgameActor('权威重算清理11');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P8');
    // Inject forged P10 & forged remaining ancestors
    state.volume12!.authorityLevel = 'P10';
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      state.volume12!.ancestorsTracker[aid] = {
        suppressedCount: 5,
        revivalObservedCount: 5,
        permanentlyTerminated: true,
      };
    }
    const rec = reconcileV12AuthorityProgress(state, 4000);
    assert.equal(rec.reconciled, true);
    assert.equal(rec.currentLevel, 'P8');
    assert.equal(state.volume12!.authorityLevel, 'P8');
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      assert.equal(state.volume12!.ancestorsTracker[aid]?.suppressedCount ?? 0, 0);
      assert.equal(state.volume12!.ancestorsTracker[aid]?.permanentlyTerminated, false);
    }
  });

  it('3A3-1-12: JSON roundtrip, WDCS1 export/import & Mod OFF->ON migration preserve legitimate kills and keep forged trackers cleared', () => {
    const state = createPreparedV12EndgameActor('存档与Mod迁移清理12');
    setupP9ReadyForM24(state);
    const anc0 = VOLUME12_ANCESTOR_BOSS_IDS[0];
    const anc5 = VOLUME12_ANCESTOR_BOSS_IDS[5];
    // anc0 legitimately killed in testPrepareV12AuthorityEvidenceUpTo(P9)
    assert.equal(state.defeatedBosses.includes(anc0), true);
    // Forge anc5 & final booleans directly into raw JSON before parse
    const rawObj = JSON.parse(serializeGameStateToJson(state));
    rawObj.volume12.ancestorsTracker[anc5] = {
      suppressedCount: 88,
      revivalObservedCount: 44,
      permanentlyTerminated: true,
    };
    rawObj.volume12.altarFinalBattle.ancestorsTerminated = true;
    rawObj.volume12.altarFinalBattle.tenAncestorsDefeatedInFinal = true;

    const jsonLoaded = parseSaveJson(JSON.stringify(rawObj), Date.now());
    assert.ok(jsonLoaded);
    assert.equal(jsonLoaded.volume12?.ancestorsTracker[anc5]?.suppressedCount ?? 0, 0);
    assert.equal(jsonLoaded.volume12?.ancestorsTracker[anc5]?.permanentlyTerminated, false);
    assert.equal(jsonLoaded.volume12?.altarFinalBattle.ancestorsTerminated, false);
    assert.equal(jsonLoaded.volume12?.altarFinalBattle.tenAncestorsDefeatedInFinal, false);
    assert.equal(jsonLoaded.volume12?.ancestorsTracker[anc0]?.suppressedCount, 1);

    // WDCS1 roundtrip + Mod OFF -> ON migration
    const token = exportEncryptedSave(jsonLoaded, Date.now());
    const imp = importEncryptedSave(token, Date.now());
    assert.equal(imp.ok, true);
    if (!imp.ok) throw new Error('Expected WDCS1 import ok');
    assert.equal(toggleModPack(imp.state, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(toggleModPack(imp.state, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assert.equal(imp.state.volume12?.ancestorsTracker[anc5]?.suppressedCount ?? 0, 0);
    assert.equal(imp.state.volume12?.ancestorsTracker[anc0]?.suppressedCount, 1);
    assert.equal(imp.state.volume12?.altarFinalBattle.ancestorsTerminated, false);
  });

  it('3A3-1-13: Real production online combat kill of an Ancestor sets Suppressed + RevivalObserved, NEVER permanentlyTerminated', () => {
    const state = createPreparedV12EndgameActor('真实在线始祖压制13');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P8');
    state.volume12!.r29InternalTier = 9;
    state.volume12!.r29StageId = 'r29_half_jidao_9';
    equipV12ApexGear(state);
    state.unlockedMaps.push('xii_m23_ten_ancestor_oblivion_hall');
    const anc0 = VOLUME12_ANCESTOR_BOSS_IDS[0];

    assert.equal(startCombatActivity(state, 'xii_m23_ten_ancestor_oblivion_hall', anc0, false).ok, true);
    let killed = false;
    for (let tick = 0; tick < 200; tick += 1) {
      const ev = advanceGame(state, 0.5, { now: Date.now(), speedMultiplier: 1, rng: () => 0.5 });
      if (ev.killed) {
        killed = true;
        break;
      }
    }
    assert.equal(killed, true);
    assert.equal(state.defeatedBosses.includes(anc0), true);
    assert.equal(state.codex.monsters[anc0], 1);
    assert.equal(state.volume12?.ancestorsTracker[anc0]?.suppressedCount, 1);
    // IMPL-C: 首次真实击败只记录压制与胜利事件，不把首杀当作已观察复生
    assert.equal(state.volume12?.ancestorsTracker[anc0]?.revivalObservedCount, 0);
    assert.equal(state.volume12?.ancestorsTracker[anc0]?.permanentlyTerminated, false);

    // Persists accurately through JSON + reconcile
    const reloaded = parseSaveJson(serializeGameStateToJson(state), Date.now());
    assert.ok(reloaded);
    reconcileV12AuthorityProgress(reloaded);
    assert.equal(reloaded.volume12?.ancestorsTracker[anc0]?.suppressedCount, 1);
    assert.equal(reloaded.volume12?.ancestorsTracker[anc0]?.revivalObservedCount, 0);
    assert.equal(reloaded.volume12?.ancestorsTracker[anc0]?.permanentlyTerminated, false);
  });

  it('3A3-1-14: Multiple real combat defeats of same Ancestor increment suppressedCount & revivalObservedCount, never permanentlyTerminated', () => {
    const state = createPreparedV12EndgameActor('多次始祖压制不永终14');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P8');
    state.volume12!.r29InternalTier = 9;
    state.volume12!.r29StageId = 'r29_half_jidao_9';
    equipV12ApexGear(state);
    state.unlockedMaps.push('xii_m23_ten_ancestor_oblivion_hall');
    const anc1 = VOLUME12_ANCESTOR_BOSS_IDS[1];

    // Kill the same ancestor 3 separate times via real production online combat loop (clearing cooldown legitimately between duels)
    for (let round = 0; round < 3; round += 1) {
      delete state.bossRespawns?.[anc1];
      assert.equal(startCombatActivity(state, 'xii_m23_ten_ancestor_oblivion_hall', anc1, false).ok, true);
      let killed = false;
      for (let tick = 0; tick < 200; tick += 1) {
        const ev = advanceGame(state, 0.5, { now: Date.now(), speedMultiplier: 1, rng: () => 0.5 });
        if (ev.killed) {
          killed = true;
          break;
        }
      }
      assert.equal(killed, true);
    }

    assert.equal(state.codex.monsters[anc1], 3);
    assert.equal(state.volume12?.ancestorsTracker[anc1]?.suppressedCount, 3);
    // IMPL-C: 3 次合法击败 = 首次压制 + 2 个复生周期（第 1/2 次击杀后的合法复生已观察 2 次）
    assert.equal(state.volume12?.ancestorsTracker[anc1]?.revivalObservedCount, 2);
    assert.equal(state.volume12?.ancestorsTracker[anc1]?.revivalObservedCycle, 2);
    assert.equal(state.volume12?.ancestorsTracker[anc1]?.permanentlyTerminated, false);

    // Extra direct call to recordV12CombatVictory without another combat kill cannot inflate count beyond codexKills
    recordV12CombatVictory(state, anc1, 9000);
    assert.equal(state.volume12?.ancestorsTracker[anc1]?.suppressedCount, 3);
    assert.equal(state.volume12?.ancestorsTracker[anc1]?.permanentlyTerminated, false);
  });

  // =======================================================================
  // Group C: Normal V12 Rewards & Corruption Timestamp Regressions (4 Scenarios)
  // =======================================================================

  it('3A3-1-15: Preserves genuine online combat kill rewards for regular V12 bosses (Ten Fiends & Anlan)', () => {
    const state = createPreparedV12EndgameActor('普通V12在线击杀奖励15');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P3');
    equipV12ApexGear(state);
    state.unlockedMaps.push('xii_m14_ominous_infection_plain');
    const fiendId = VOLUME12_TEN_FIEND_IDS[0];
    const copperBefore = state.copper;
    const cultBefore = state.cultivationXp;

    assert.equal(startCombatActivity(state, 'xii_m14_ominous_infection_plain', fiendId, false).ok, true);
    let killed = false;
    for (let tick = 0; tick < 200; tick += 1) {
      const ev = advanceGame(state, 0.5, { now: Date.now(), speedMultiplier: 1, rng: () => 0.5 });
      if (ev.killed) {
        killed = true;
        break;
      }
    }
    assert.equal(killed, true);
    assert.ok(state.copper > copperBefore);
    assert.ok(state.cultivationXp > cultBefore);
    assert.equal(state.defeatedBosses.includes(fiendId), true);
    assert.equal(state.volume12?.tenFiendsDefeated.includes(fiendId), true);
    assert.ok((state.codex.monsters[fiendId] ?? 0) >= 1);
  });

  it('3A3-1-16: Preserves legitimate offline combat rewards for regular V12 bosses (Ten Fiends & Ancestor)', () => {
    const state = createPreparedV12EndgameActor('普通V12离线击杀奖励16');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P8');
    state.volume12!.r29InternalTier = 9;
    state.volume12!.r29StageId = 'r29_half_jidao_9';
    equipV12ApexGear(state);
    state.unlockedMaps.push('xii_m23_ten_ancestor_oblivion_hall');
    const anc2 = VOLUME12_ANCESTOR_BOSS_IDS[2];
    const copperBefore = state.copper;

    assert.equal(startCombatActivity(state, 'xii_m23_ten_ancestor_oblivion_hall', anc2, false).ok, true);
    const offReport = calculateAndApplyOfflineProgress(state, 300, { now: Date.now(), rng: () => 0.5 });
    assert.ok(offReport);
    assert.equal(offReport.kills, 1);
    assert.ok(state.copper > copperBefore);
    assert.equal(state.defeatedBosses.includes(anc2), true);
    assert.equal(state.codex.monsters[anc2], 1);
    assert.equal(state.volume12?.ancestorsTracker[anc2]?.suppressedCount, 1);
    assert.equal(state.volume12?.ancestorsTracker[anc2]?.permanentlyTerminated, false);
  });

  it('3A3-1-17: Killing ancestors via recordV12CombatVictory & online combat never alters v12CorruptionLastSettledAt', () => {
    const state = createPreparedV12EndgameActor('始祖击杀不改侵蚀时间戳17');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P8');
    equipV12ApexGear(state);
    state.unlockedMaps.push('xii_m23_ten_ancestor_oblivion_hall');

    const fixedCorruptionTs = 123456789;
    state.volume12!.v12CorruptionLastSettledAt = fixedCorruptionTs;

    // 1. Direct recordV12CombatVictory across multiple ancestors at later timestamps
    for (let i = 0; i < 3; i += 1) {
      const aid = VOLUME12_ANCESTOR_BOSS_IDS[i];
      if (!state.defeatedBosses.includes(aid)) state.defeatedBosses.push(aid);
      state.codex.monsters[aid] = Math.max(1, state.codex.monsters[aid] ?? 0);
      recordV12CombatVictory(state, aid, fixedCorruptionTs + 50000 + i * 1000);
      assert.equal(state.volume12!.v12CorruptionLastSettledAt, fixedCorruptionTs);
    }

    // 2. Real online combat defeat via startCombatActivity + tickCombat (isolating combat from engine ambient tick)
    const anc3 = VOLUME12_ANCESTOR_BOSS_IDS[3];
    state.volume12!.r29InternalTier = 9;
    state.volume12!.r29StageId = 'r29_half_jidao_9';
    // CONTENT-05-IMPL-B: 在线 C05 战斗需处于目标地图（跨图守卫）；冻结三围下旧夹具无法承伤，
    // 以 XII 探索永久属性奖励（v12ExploreStatBonuses，合法成长字段）补足面板并满血开战；放宽 tick 上限以完成真实击杀（断言不变）
    state.volume12!.v12ExploreStatBonuses = { atk: 2e30, def: 2e29, maxHp: 2e31 };
    state.currentHp = computeDerivedStats(state).maxHp;
    state.currentMapId = 'xii_m23_ten_ancestor_oblivion_hall';
    assert.equal(startCombatActivity(state, 'xii_m23_ten_ancestor_oblivion_hall', anc3, false).ok, true);
    let killed = false;
    for (let tick = 0; tick < 20000; tick += 1) {
      const res = tickCombat(state, 0.5, () => 0.5);
      if (res.killed) {
        killed = true;
        break;
      }
    }
    assert.equal(killed, true);
    assert.equal(state.volume12!.ancestorsTracker[anc3]?.suppressedCount, 1);
    assert.equal(state.volume12!.v12CorruptionLastSettledAt, fixedCorruptionTs);
  });

  it('3A3-1-18: Genuine online & offline corruption exposure settlement continues updating v12CorruptionLastSettledAt accurately', () => {
    const state = createPreparedV12EndgameActor('侵蚀正式结算更新时间戳18');
    state.volume12!.v12Corruption = 0;
    state.volume12!.v12CorruptionLastSettledAt = null;
    state.currentMapId = 'xii_m23_ten_ancestor_oblivion_hall';

    // Online corruption settlement updates timestamp cleanly
    const tOnline = 555000;
    const onRes = settleV12CorruptionExposure(state, 60, 'xii_m23_ten_ancestor_oblivion_hall', {
      isOffline: false,
      now: tOnline,
    });
    assert.ok(onRes.delta > 0);
    assert.equal(state.volume12!.v12CorruptionLastSettledAt, tOnline);

    // Offline corruption settlement updates timestamp and respects offline cap 60
    const tOffline = 777000;
    const offRes = settleV12CorruptionExposure(state, 7200, 'xii_m24_primordial_ultimate_altar', {
      isOffline: true,
      now: tOffline,
    });
    assert.ok(offRes.endCorruption <= V12_CORRUPTION_OFFLINE_CAP);
    assert.equal(state.volume12!.v12CorruptionLastSettledAt, tOffline);

    // Also confirm advanceGame on V12 map ticks corruption exposure normally
    const beforeAdvance = state.volume12!.v12Corruption;
    advanceGame(state, 1.0, { now: Date.now(), speedMultiplier: 1, rng: () => 0.5 });
    assert.ok(state.volume12!.v12Corruption > beforeAdvance);
    assert.ok((state.volume12!.v12CorruptionLastSettledAt ?? 0) >= tOffline);
  });

  it('3A3-1-19: Pure production end-to-end flow without testHelpers verifies real boss victory, offline parity, blocked endgame & persistence', () => {
    const state = createPreparedV12EndgameActor('纯生产全流程集成19');
    equipV12ApexGear(state);
    state.unlockedMaps.push('xii_m03_counterflow_abyss');
    assert.equal(state.volume12?.authorityLevel, 'P0');

    // 1. Real production online boss fight on Soul River Emperor (P0)
    assert.equal(
      startCombatActivity(state, 'xii_m03_counterflow_abyss', 'v12_boss_soul_river_emperor', false).ok,
      true
    );
    let bossKilled = false;
    for (let t = 0; t < 200; t += 1) {
      if (advanceGame(state, 0.5, { now: Date.now(), speedMultiplier: 1, rng: () => 0.5 }).killed) {
        bossKilled = true;
        break;
      }
    }
    assert.equal(bossKilled, true);
    assert.equal(state.defeatedBosses.includes('v12_boss_soul_river_emperor'), true);
    assert.ok((state.volume12?.daoTraceInsight ?? 0) >= 1);

    // 2. Real production offline AFK on regular XII-01 mob settles normally
    assert.equal(
      startCombatActivity(state, 'xii_m01_wan_hun_ferry', 'v12_mob_soul_river_spirit', true).ok,
      true
    );
    const mobReport = calculateAndApplyOfflineProgress(state, 120, { now: Date.now(), rng: () => 0.5 });
    assert.ok(mobReport);
    assert.ok(mobReport.kills >= 1);

    // 3. Cannot start or trigger XII-24 endgame battle or bypass via offline without real progression
    assert.equal(
      startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', true).ok,
      false
    );
    assert.equal(triggerAltarFinalBattle(state, 'force').ok, false);
    state.activity = {
      type: 'combat',
      mapId: VOLUME12_ALTAR_FINAL_MAP_ID,
      monsterId: 'v12_boss_plateau_consciousness',
      targetTier: 'boss',
      autoContinue: true,
    };
    const offlineEndNow = Date.now() + 3_600_000;
    const blockedEndgameReport = calculateAndApplyOfflineProgress(state, 3600, {
      now: offlineEndNow,
      rng: () => 0.5,
    });
    assert.ok(blockedEndgameReport);
    assert.equal(blockedEndgameReport.kills, 0);
    assert.equal(state.defeatedBosses.includes('v12_boss_plateau_consciousness'), false);
    assert.equal(state.volume12?.altarFinalBattle.ancestorsTerminated, false);

    // 4. Persistence roundtrip preserves legitimate P0 victory & zero endgame leak
    const roundtrip = parseSaveJson(serializeGameStateToJson(state), offlineEndNow + 1000);
    assert.ok(roundtrip);
    assert.equal(roundtrip.defeatedBosses.includes('v12_boss_soul_river_emperor'), true);
    assert.equal(roundtrip.defeatedBosses.includes('v12_boss_plateau_consciousness'), false);
    assert.equal(roundtrip.volume12?.endingReached, 'none');
  });
});
