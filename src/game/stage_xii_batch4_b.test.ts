import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Volume12View } from '../components/Volume12View';
import { REALMS } from './data/realms';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_CATEGORY,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_MONSTERS,
  VOLUME12_R29_MULTIPLIER_CEILINGS,
} from './data/volume12WorldData';
import { GameState, ItemRarity, Volume12AncestorVictoryEvent } from './types';
import {
  ALL_BOSS_CATEGORIES,
  getBreakthroughBossSourcesForCategory,
  recordBossCategoryKill,
  resolveBossCategory,
} from './systems/bossCategorySystem';
import { simulateOfflineMultiPhaseBossEncounter } from './systems/bossPhaseEngine';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { advanceGame } from './systems/engine';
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
import { ensureSeaOfRealmsState } from './systems/seaVoyageSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { ensureUltimateAncientLandState } from './systems/ultimateAncientLandSystem';
import { evaluateV12PanelMultipliers } from './systems/v12ScalingSystem';
import {
  advanceAltarBreakWindow,
  attackAltarSourceNode,
  attemptV12R29InternalBreakthrough,
  enterVolume12,
  getV12CorruptionResistance,
  reopenAltarBreakWindowWithSageResonance,
  resolveVolume12BossCategory,
  resolveVolume12Ending,
  retreatAltarFinalBattle,
  sanitizeV12WindowLastTickAt,
  settleV12CorruptionExposure,
  syncVolume12Progress,
  triggerAltarFinalBattle,
  V12_ALTAR_FORCE_WINDOW_SEC,
  V12_ALTAR_NODE_EXTEND_SEC,
  V12_ALTAR_NODE_MAX_HP,
  V12_ALTAR_SAGE_REOPEN_MAX_USES,
  V12_ALTAR_SAGE_REOPEN_WINDOW_SEC,
  V12_ALTAR_SAGES_WINDOW_SEC,
  V12_ALTAR_WINDOW_MAX_SEC,
  V12_CORRUPTION_OFFLINE_CAP,
  V12_CORRUPTION_RESIST_CAP,
} from './systems/volume12System';
import { V12_C05_ALTAR_SOURCE_MAX_HP } from './systems/volume12Content05TerminalSystem';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

function installMockLocalStorage(): Map<string, string> {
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

function equipV12ApexGear(state: GameState, statVal = 1e35): void {
  const makeItem = (slot: 'weapon' | 'top', itemId: string) => ({
    uid: `b4b_${itemId}_${slot}`,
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
      label: `B4B测试词缀${i + 1}`,
    })),
  });
  state.equipment.weapon = makeItem('weapon', 'eq_v12_t3_jidao_origin_sword');
  state.equipment.top = makeItem('top', 'eq_v12_t3_ancestor_crown_armor');
  const d = computeDerivedStats(state);
  state.currentHp = d.maxHp;
  state.currentQi = d.maxQi;
}

function createV12ReadyActor(name = 'Batch4B测试角色', now = 1_700_000_000_000): GameState {
  const state = createInitialGameState(name, { now });
  toggleModPack(state, 'perfect_zhetian', true);
  ensureSeaOfRealmsState(state).aboveHeavensSealed = true;
  const ual = ensureUltimateAncientLandState(state);
  ual.aboveHeavensSealed = true;
  ual.ultimateCoreDeepSealed = true;
  ual.playerReplacesShiHaoFinalBattle = false;
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.level = 360;
  state.spiritRoot.awakened = true;
  state.cultivationXp = 1e26;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  assert.equal(enterVolume12(state, 1000).ok, true);
  addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 200);
  addItemToInventory(state, 'mat_v12_primordial_l2_sample', 400);
  addItemToInventory(state, 'item_v12_netherworld_broken_seal', 5);
  testPrepareV12AuthorityEvidenceUpTo(state, 'P10');
  state.unlockedMaps.push(...VOLUME12_ALL_MAP_IDS);
  state.unlockedMaps = Array.from(new Set(state.unlockedMaps));
  syncUnlockedMaps(state);
  while (state.volume12!.r29StageId !== 'r29_jidao_deep') {
    const res = attemptV12R29InternalBreakthrough(state, now);
    assert.equal(res.ok, true, res.message);
  }
  equipV12ApexGear(state);
  grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
  grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
  grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
  syncVolume12Progress(state);
  return state;
}

describe('Stage XII-BATCH4-B: Ten Ancestors Multi-Phase, Plateau Consciousness & XII-24 Source-Break Window', () => {
  it('B4B-01: All Ten Ancestors carry explicit v12_ancestor category, exclude old Jidao/spark leaks, and define 3 phases', () => {
    const phaseNameSets: string[] = [];
    const skillIds = new Set<string>();

    for (const ancestorId of VOLUME12_ANCESTOR_BOSS_IDS) {
      const mob = VOLUME12_MONSTERS[ancestorId];
      assert.ok(mob, `${ancestorId} missing from VOLUME12_MONSTERS`);
      assert.equal(mob.bossCategory, undefined, `${ancestorId} must NOT define old bossCategory`);
      assert.equal(mob.excludeFromBossCategory, true, `${ancestorId} must exclude legacy boss category`);
      assert.equal(resolveBossCategory(mob), undefined, `${ancestorId} must resolve undefined in old bossCategorySystem`);
      assert.equal(mob.v12BossCategory, VOLUME12_ANCESTOR_BOSS_CATEGORY);
      assert.equal(resolveVolume12BossCategory(mob), 'v12_ancestor');
      assert.equal(
        (mob.drops ?? []).some((d) => d.itemId === 'mat_beyond_jidao_spark'),
        false,
        `${ancestorId} must NOT drop mat_beyond_jidao_spark`
      );
      assert.ok(Array.isArray(mob.phases) && mob.phases.length === 3, `${ancestorId} needs 3 phases`);

      const [p1, p2, p3] = mob.phases!;
      assert.equal(p1.phaseIndex, 1);
      assert.equal(p1.hpThresholdPct, 1.0);
      assert.equal(p2.phaseIndex, 2);
      assert.equal(p3.phaseIndex, 3);
      assert.ok(p2.hpThresholdPct < 1.0 && p2.hpThresholdPct > p3.hpThresholdPct);
      assert.equal(p2.lockHpAtThreshold, true);
      assert.equal(p3.lockHpAtThreshold, true);
      assert.ok((p2.shieldHpRatio ?? 0) > 0 || (p3.shieldHpRatio ?? 0) > 0);
      assert.ok((p2.skills?.length ?? 0) >= 1 && (p3.skills?.length ?? 0) >= 1);
      for (const sk of [...(p2.skills ?? []), ...(p3.skills ?? [])]) {
        assert.equal(skillIds.has(sk.id), false, `Duplicate boss skill id ${sk.id}`);
        skillIds.add(sk.id);
      }
      phaseNameSets.push(mob.phases!.map((p) => p.name).join('|'));
    }

    assert.equal(new Set(phaseNameSets).size, VOLUME12_ANCESTOR_BOSS_IDS.length);
  });

  it('B4B-02: Ten Ancestors multi-phase locks, phase heals & skills execute in combat without phantom victory events', () => {
    for (const ancestorId of [
      'v12_boss_ancestor_01_gaoyang',
      'v12_boss_ancestor_06_loushang',
      'v12_boss_ancestor_08_xue',
      'v12_boss_ancestor_10_kuihuang',
    ] as const) {
      const state = createV12ReadyActor(`始祖阶段_${ancestorId}`);
      state.defeatedBosses = state.defeatedBosses.filter((id) => id !== ancestorId);
      delete state.bossRespawns[ancestorId];
      if (state.v12AncestorVictoryEvents) {
        state.v12AncestorVictoryEvents = state.v12AncestorVictoryEvents.filter(
          (ev: Volume12AncestorVictoryEvent) => ev.ancestorId !== ancestorId
        );
      }
      state.currentMapId = 'xii_m23_ten_ancestor_oblivion_hall';
      const startRes = startCombatActivity(
        state,
        'xii_m23_ten_ancestor_oblivion_hall',
        ancestorId,
        false,
        1_700_000_005_000
      );
      assert.equal(startRes.ok, true, startRes.reason);
      assert.ok(state.combat.bossPhaseState);
      assert.equal(state.combat.bossPhaseState!.currentPhaseIndex, 1);

      let sawPhase2 = false;
      let sawPhase3 = false;
      let killed = false;
      for (let i = 0; i < 400; i += 1) {
        const t = tickCombat(state, 0.5, () => 0.5, 1_700_000_005_000 + (i + 1) * 500);
        const rt = state.combat.bossPhaseState;
        if (rt && rt.triggeredPhaseIndices.includes(2)) {
          sawPhase2 = true;
          assert.equal(
            (state.v12AncestorVictoryEvents ?? []).some(
              (ev: Volume12AncestorVictoryEvent) => ev.ancestorId === ancestorId
            ),
            false,
            'Phase transition must never mint premature victory event'
          );
        }
        if (rt && rt.triggeredPhaseIndices.includes(3)) {
          sawPhase3 = true;
        }
        if (t.killed) {
          killed = true;
          break;
        }
      }
      assert.equal(sawPhase2, true, `${ancestorId} must transition through phase 2`);
      assert.equal(sawPhase3, true, `${ancestorId} must transition through phase 3`);
      assert.equal(killed, true, `${ancestorId} must be killable cleanly after phase mechanics`);
      assert.equal(state.defeatedBosses.includes(ancestorId), true);
      assert.equal(
        (state.v12AncestorVictoryEvents ?? []).some(
          (ev: Volume12AncestorVictoryEvent) => ev.ancestorId === ancestorId
        ),
        true
      );
      assert.equal(
        state.volume12?.ancestorsTracker[ancestorId]?.permanentlyTerminated ?? false,
        false,
        'Winning ancestor fight outside shatter_origin ending never sets permanentlyTerminated'
      );
    }
  });

  it('B4B-03: Ten Ancestors offline multi-phase encounter matches online phase completeness and idempotent credentials', () => {
    const state = createV12ReadyActor('始祖离线一致性');
    const targetId = 'v12_boss_ancestor_02_cangyuan';
    state.defeatedBosses = state.defeatedBosses.filter((id) => id !== targetId);
    delete state.bossRespawns[targetId];
    if (state.v12AncestorVictoryEvents) {
      state.v12AncestorVictoryEvents = state.v12AncestorVictoryEvents.filter(
        (ev: Volume12AncestorVictoryEvent) => ev.ancestorId !== targetId
      );
    }
    const mob = VOLUME12_MONSTERS[targetId];
    const stats = computeDerivedStats(state);
    const offlineSim = simulateOfflineMultiPhaseBossEncounter(
      state,
      mob,
      stats,
      120,
      1_700_000_050_000
    );
    assert.equal(offlineSim.won, true, offlineSim.retreatMessage ?? 'Expected offline win');
    assert.equal(offlineSim.phasesTriggered, 3, 'Offline simulation must pass all 3 ancestor phases');

    state.currentMapId = 'xii_m23_ten_ancestor_oblivion_hall';
    assert.equal(
      startCombatActivity(state, 'xii_m23_ten_ancestor_oblivion_hall', targetId, false, 1_700_000_100_000).ok,
      true
    );
    calculateAndApplyOfflineProgress(state, 180, { now: 1_700_000_280_000 });
    const countAfterFirst = (state.v12AncestorVictoryEvents ?? []).filter(
      (ev: Volume12AncestorVictoryEvent) => ev.ancestorId === targetId
    ).length;
    assert.ok(countAfterFirst >= 1);
    calculateAndApplyOfflineProgress(state, 180, { now: 1_700_000_280_000 });
    const countAfterReplay = (state.v12AncestorVictoryEvents ?? []).filter(
      (ev: Volume12AncestorVictoryEvent) => ev.ancestorId === targetId
    ).length;
    assert.equal(countAfterReplay, countAfterFirst, 'Same offline window replay must stay strictly idempotent');
  });

  it('B4B-04: Plateau Consciousness enforces 4 independent phases without leaking Ten Ancestors or seals', () => {
    const plateau = VOLUME12_MONSTERS.v12_boss_plateau_consciousness;
    assert.ok(Array.isArray(plateau.phases) && plateau.phases.length === 4);
    const ancestorPhaseNames = new Set(
      VOLUME12_ANCESTOR_BOSS_IDS.flatMap((id) => (VOLUME12_MONSTERS[id].phases ?? []).map((p) => p.name))
    );
    for (const ph of plateau.phases!) {
      assert.equal(
        ancestorPhaseNames.has(ph.name),
        false,
        `Plateau phase ${ph.name} must remain independent from Ten Ancestors`
      );
    }

    const state = createV12ReadyActor('高原意识四阶段');
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(state, 'sages', 1_700_000_010_000).ok, true);
    for (const idx of [0, 1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(state, idx, 1.0e32, 1_700_000_011_000).nodeDestroyed, true);
    }
    const startRes = startCombatActivity(
      state,
      VOLUME12_ALTAR_FINAL_MAP_ID,
      'v12_boss_plateau_consciousness',
      false,
      1_700_000_012_000
    );
    assert.equal(startRes.ok, true, startRes.reason);

    const seenPhases = new Set<number>([1]);
    let killed = false;
    for (let i = 0; i < 400; i += 1) {
      const t = tickCombat(state, 0.5, () => 0.5, 1_700_000_012_000 + (i + 1) * 500);
      for (const p of state.combat.bossPhaseState?.triggeredPhaseIndices ?? []) {
        seenPhases.add(p);
      }
      if (t.killed) {
        killed = true;
        break;
      }
    }
    assert.equal(killed, true);
    assert.deepEqual(Array.from(seenPhases).sort((a, b) => a - b), [1, 2, 3, 4]);
    assert.equal(state.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.ultimateCoreDeepSealed, true);
    assert.equal(state.ultimateAncientLand?.playerReplacesShiHaoFinalBattle, false);
  });

  it('B4B-05: XII-24 opening windows are 35s (sages) and 20s (force), decrement smoothly without double-counting, and ignore NaN/negative/outside-map ticks', () => {
    const stateSages = createV12ReadyActor('先贤35秒窗口');
    stateSages.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(stateSages, 'sages', 1_700_000_010_000).ok, true);
    assert.equal(stateSages.volume12!.altarFinalBattle.sourceBreakWindowSec, V12_ALTAR_SAGES_WINDOW_SEC);

    const stateForce = createV12ReadyActor('强攻20秒窗口');
    stateForce.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(stateForce, 'force', 1_700_000_010_000).ok, true);
    assert.equal(stateForce.volume12!.altarFinalBattle.sourceBreakWindowSec, V12_ALTAR_FORCE_WINDOW_SEC);

    assert.equal(advanceAltarBreakWindow(stateForce, Number.NaN).ticked, false);
    assert.equal(advanceAltarBreakWindow(stateForce, Number.POSITIVE_INFINITY).ticked, false);
    assert.equal(advanceAltarBreakWindow(stateForce, -5).ticked, false);
    assert.equal(stateForce.volume12!.altarFinalBattle.sourceBreakWindowSec, 20);

    stateForce.currentMapId = 'xii_m22_myriad_ancestor_altar_periphery';
    assert.equal(advanceAltarBreakWindow(stateForce, 3).ticked, false);
    assert.equal(stateForce.volume12!.altarFinalBattle.sourceBreakWindowSec, 20);

    stateForce.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    stateForce.lastSavedAt = 1_700_000_010_000;
    stateForce.activity = { type: 'idle' };
    advanceGame(stateForce, 0.5, {
      now: 1_700_000_010_500,
      timeMode: 'simulated',
      rng: () => 0.5,
    });
    assert.equal(stateForce.volume12!.altarFinalBattle.sourceBreakWindowSec, 19.5);

    assert.equal(attackAltarSourceNode(stateForce, 0, 1.0e32, 1_700_000_011_500).nodeDestroyed, true);
    assert.equal(attackAltarSourceNode(stateForce, 1, 1.0e32, 1_700_000_011_500).nodeDestroyed, true);
    assert.equal(attackAltarSourceNode(stateForce, 2, 1.0e32, 1_700_000_011_500).nodeDestroyed, true);
    assert.equal(attackAltarSourceNode(stateForce, 3, 1.0e32, 1_700_000_011_500).nodeDestroyed, true);
    const beforeCombatWin = stateForce.volume12!.altarFinalBattle.sourceBreakWindowSec;
    assert.equal(
      startCombatActivity(
        stateForce,
        VOLUME12_ALTAR_FINAL_MAP_ID,
        'v12_boss_plateau_consciousness',
        false,
        1_700_000_012_000
      ).ok,
      true
    );
    advanceGame(stateForce, 0.5, {
      now: 1_700_000_012_500,
      timeMode: 'simulated',
      rng: () => 0.5,
    });
    assert.equal(
      Number((beforeCombatWin - stateForce.volume12!.altarFinalBattle.sourceBreakWindowSec).toFixed(4)),
      0.5
    );
  });

  it('B4B-06: Destroying an intact node while window is open grants +6s once (capped at 55s), resists duplicates, and never wins boss fights', () => {
    const state = createV12ReadyActor('节点续窗与防重');
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    const baseEventsCount = (state.v12AncestorVictoryEvents ?? []).length;
    assert.equal(triggerAltarFinalBattle(state, 'force', 1_700_000_010_000).ok, true);
    assert.equal(state.volume12!.altarFinalBattle.sourceBreakWindowSec, 20);

    const chipRes = attackAltarSourceNode(state, 0, 1.0e28, 1_700_000_011_000);
    assert.equal(chipRes.nodeDestroyed, false);
    assert.equal(chipRes.windowExtendedSec, 0);
    assert.equal(state.volume12!.altarFinalBattle.sourceBreakWindowSec, 20);

    const killNode0 = attackAltarSourceNode(state, 0, 1.0e32, 1_700_000_011_500);
    assert.equal(killNode0.nodeDestroyed, true);
    assert.equal(killNode0.windowExtendedSec, V12_ALTAR_NODE_EXTEND_SEC);
    assert.equal(state.volume12!.altarFinalBattle.sourceBreakWindowSec, 26);
    assert.equal(state.volume12!.altarFinalBattle.nodeWindowExtended![0], true);

    const dupNode0 = attackAltarSourceNode(state, 0, 1.0e32, 1_700_000_012_000);
    assert.equal(dupNode0.effectiveDamage, 0);
    assert.equal(dupNode0.windowExtendedSec, 0);
    assert.equal(state.volume12!.altarFinalBattle.sourceBreakWindowSec, 26);

    state.volume12!.altarFinalBattle.sourceBreakWindowSec = 52;
    const killNode1 = attackAltarSourceNode(state, 1, 1.0e32, 1_700_000_012_500);
    assert.equal(killNode1.nodeDestroyed, true);
    assert.equal(killNode1.windowExtendedSec, 3);
    assert.equal(state.volume12!.altarFinalBattle.sourceBreakWindowSec, V12_ALTAR_WINDOW_MAX_SEC);

    state.volume12!.altarFinalBattle.sourceBreakWindowSec = 0;
    const killNode2Closed = attackAltarSourceNode(state, 2, 1.0e34, 1_700_000_013_000);
    assert.equal(killNode2Closed.nodeDestroyed, true);
    assert.equal(killNode2Closed.windowExtendedSec, 0);
    assert.equal(state.volume12!.altarFinalBattle.sourceBreakWindowSec, 0);

    assert.equal(attackAltarSourceNode(state, 3, 1.0e34, 1_700_000_013_500).allNodesDestroyed, true);
    assert.equal(state.volume12!.altarFinalBattle.playerDeliveredFinalShatter, false);
    assert.equal(state.volume12!.altarFinalBattle.ancestorsTerminated, false);
    assert.equal(state.defeatedBosses.includes('v12_boss_plateau_consciousness'), false);
    assert.equal((state.v12AncestorVictoryEvents ?? []).length, baseEventsCount);
  });

  it('B4B-07: Window close triggers countermeasures while preserving broken nodes/reopens and locks Plateau Consciousness non-lethally behind 99.9% shield', () => {
    const state = createV12ReadyActor('窗口归零反制');
    equipV12ApexGear(state, 1e27);
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(state, 'force', 1_700_000_010_000).ok, true);

    assert.equal(attackAltarSourceNode(state, 0, 1.0e32, 1_700_000_011_000).nodeDestroyed, true);
    assert.equal(
      attackAltarSourceNode(state, 1, Math.round(V12_ALTAR_NODE_MAX_HP * 0.5), 1_700_000_011_500).nodeDestroyed,
      false
    );
    const node1AfterChip = state.volume12!.altarFinalBattle.nodeHp[1];
    state.volume12!.altarFinalBattle.sageReopenUsedCount = 1;
    state.volume12!.altarFinalBattle.sageReopenEventIds = ['ev_used_before_close'];

    const hpBeforeClose = state.currentHp;
    const advRes = advanceAltarBreakWindow(state, 30, { now: 1_700_000_045_000 });
    assert.equal(advRes.ticked, true);
    assert.equal(advRes.windowClosedThisTick, true);
    assert.equal(advRes.nextWindowSec, 0);
    assert.ok(advRes.counterDamage > 0);
    assert.ok(state.currentHp < hpBeforeClose && state.currentHp >= 1);
    assert.equal(state.volume12!.altarFinalBattle.interferenceBlocked, false);
    assert.equal(state.volume12!.altarFinalBattle.windowCloseCounterCount, 1);
    assert.equal(state.volume12!.altarFinalBattle.windowReopenCooldownSec, 1);
    assert.equal(state.volume12!.altarFinalBattle.nodesRemaining[0], false);
    assert.equal(state.volume12!.altarFinalBattle.nodeHp[0], 0);
    assert.equal(
      state.volume12!.altarFinalBattle.nodeHp[1],
      node1AfterChip + Math.round(V12_C05_ALTAR_SOURCE_MAX_HP[1] * 0.1)
    );
    assert.equal(state.volume12!.altarFinalBattle.sageReopenUsedCount, 1);

    advanceAltarBreakWindow(state, 6, { now: 1_700_000_051_000 });
    assert.equal(state.volume12!.altarFinalBattle.windowReopenCooldownSec, 0);
    const reopen = reopenAltarBreakWindowWithSageResonance(state, 1_700_000_052_000, { eventId: 'ev_reopen_for_nodes' });
    assert.equal(reopen.ok, true);
    for (const idx of [1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(state, idx, 1.0e32, 1_700_000_053_000).nodeDestroyed, true);
    }
    equipV12ApexGear(state, 1e35);
    assert.equal(
      startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false, 1_700_000_054_000).ok,
      true
    );
    state.volume12!.altarFinalBattle.sourceBreakWindowSec = 0;
    state.volume12!.altarFinalBattle.interferenceBlocked = false;
    state.combat.monsterHp = 1000;
    for (let i = 0; i < 6; i += 1) {
      const t = tickCombat(state, 0.5, () => 0.5, 1_700_000_055_000 + i * 500);
      assert.equal(t.killed, false, 'Plateau Consciousness cannot be killed while break window is closed');
    }
    assert.ok(state.combat.monsterHp >= 1);
    assert.equal(state.volume12!.altarFinalBattle.playerDeliveredFinalShatter, false);
  });

  it('B4B-08: Sage Resonance reopen enforces cooldown, max 2 uses (18s window), eventId dedup, and retreat anti-bypass', () => {
    const state = createV12ReadyActor('先贤共鸣限次');
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(state, 'sages', 1_700_000_010_000).ok, true);

    const openFail = reopenAltarBreakWindowWithSageResonance(state, 1_700_000_011_000);
    assert.equal(openFail.ok, false);

    advanceAltarBreakWindow(state, 37, { now: 1_700_000_047_000 });
    const cdFail = reopenAltarBreakWindowWithSageResonance(state, 1_700_000_048_000);
    assert.equal(cdFail.ok, false);
    assert.ok(cdFail.message.includes('冷却'));

    advanceAltarBreakWindow(state, 4, { now: 1_700_000_052_000 });
    const r1 = reopenAltarBreakWindowWithSageResonance(state, 1_700_000_058_000, { eventId: 'sage_reopen_1' });
    assert.equal(r1.ok, true);
    assert.equal(r1.windowSec, V12_ALTAR_SAGE_REOPEN_WINDOW_SEC);
    assert.equal(r1.remainingUses, 1);
    assert.equal(state.volume12!.altarFinalBattle.sourceBreakWindowSec, 18);
    assert.notEqual(state.volume12!.altarFinalBattle.sourceBreakWindowSec, 35);

    advanceAltarBreakWindow(state, 20, { now: 1_700_000_078_000 });
    const replayFail = reopenAltarBreakWindowWithSageResonance(state, 1_700_000_079_000, { eventId: 'sage_reopen_1' });
    assert.equal(replayFail.ok, false);

    // Wait out the 5s close countermeasure cooldown floor before 2nd reopen
    advanceAltarBreakWindow(state, 6, { now: 1_700_000_085_000 });
    const r2 = reopenAltarBreakWindowWithSageResonance(state, 1_700_000_086_000, { eventId: 'sage_reopen_2' });
    assert.equal(r2.ok, true, r2.message);
    assert.equal(r2.remainingUses, 0);
    assert.equal(state.volume12!.altarFinalBattle.sageReopenUsedCount, V12_ALTAR_SAGE_REOPEN_MAX_USES);

    advanceAltarBreakWindow(state, 20, { now: 1_700_000_106_000 });
    advanceAltarBreakWindow(state, 6, { now: 1_700_000_112_000 });
    const r3 = reopenAltarBreakWindowWithSageResonance(state, 1_700_000_113_000, { eventId: 'sage_reopen_3' });
    assert.equal(r3.ok, false);
    assert.ok(r3.message.includes('耗尽'));

    assert.equal(retreatAltarFinalBattle(state, 1_700_000_114_000).ok, true);
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(state, 'force', 1_700_000_115_000).ok, true);
    advanceAltarBreakWindow(state, 30, { now: 1_700_000_145_000 });
    advanceAltarBreakWindow(state, 6, { now: 1_700_000_151_000 });
    const rAfterRetreat = reopenAltarBreakWindowWithSageResonance(state, 1_700_000_152_000, { eventId: 'sage_reopen_bypass' });
    assert.equal(rAfterRetreat.ok, false);
    assert.equal(state.volume12!.altarFinalBattle.sageReopenUsedCount, V12_ALTAR_SAGE_REOPEN_MAX_USES);
  });

  it('B4B-09: Online vs Offline boundary parity holds, offline never completes final shatter, and online player strike unlocks shatter_origin', () => {
    const startNow = 1_700_000_010_000;
    const stateOnline = createV12ReadyActor('在线对照', startNow);
    const stateOffline = createV12ReadyActor('离线对照', startNow);

    for (const s of [stateOnline, stateOffline]) {
      s.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
      s.lastSavedAt = startNow;
      assert.equal(triggerAltarFinalBattle(s, 'force', startNow).ok, true);
      assert.equal(attackAltarSourceNode(s, 0, 1.0e32, startNow + 1000).nodeDestroyed, true);
      assert.equal(attackAltarSourceNode(s, 1, Math.round(V12_ALTAR_NODE_MAX_HP * 0.4), startNow + 1500).nodeDestroyed, false);
      advanceAltarBreakWindow(s, 21, { now: startNow + 2000 });
      assert.equal(s.volume12!.altarFinalBattle.sourceBreakWindowSec, 5);
      s.lastSavedAt = startNow + 2000;
    }

    // Wait 12s (5s -> 0s plus 7s elapsed -> close cooldown 5s -> 0s identically online & offline)
    advanceAltarBreakWindow(stateOnline, 12, { now: startNow + 14_000 });
    calculateAndApplyOfflineProgress(stateOffline, 12, {
      now: startNow + 14_000,
      windowStartAt: startNow + 2000,
    });

    assert.equal(stateOffline.volume12!.altarFinalBattle.sourceBreakWindowSec, 0);
    assert.equal(
      stateOffline.volume12!.altarFinalBattle.sourceBreakWindowSec,
      stateOnline.volume12!.altarFinalBattle.sourceBreakWindowSec
    );
    assert.equal(
      stateOffline.volume12!.altarFinalBattle.interferenceBlocked,
      stateOnline.volume12!.altarFinalBattle.interferenceBlocked
    );
    assert.equal(
      stateOffline.volume12!.altarFinalBattle.windowCloseCounterCount,
      stateOnline.volume12!.altarFinalBattle.windowCloseCounterCount
    );
    assert.deepEqual(
      stateOffline.volume12!.altarFinalBattle.nodeHp,
      stateOnline.volume12!.altarFinalBattle.nodeHp
    );

    calculateAndApplyOfflineProgress(stateOffline, 12, {
      now: startNow + 14_000,
      windowStartAt: startNow + 2000,
    });
    assert.equal(stateOffline.volume12!.altarFinalBattle.windowCloseCounterCount, 1);

    advanceAltarBreakWindow(stateOnline, 6, { now: startNow + 16_000 });
    assert.equal(reopenAltarBreakWindowWithSageResonance(stateOnline, startNow + 17_000, { eventId: 'ev_final' }).ok, true);
    for (const idx of [1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(stateOnline, idx, 1.0e32, startNow + 18_000).nodeDestroyed, true);
    }
    assert.equal(
      startCombatActivity(stateOnline, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false, startNow + 19_000).ok,
      true
    );
    stateOnline.lastSavedAt = startNow + 19_000;
    calculateAndApplyOfflineProgress(stateOnline, 12, {
      now: startNow + 31_000,
      windowStartAt: startNow + 19_000,
    });
    assert.equal(stateOnline.activity.type, 'idle');
    assert.equal(stateOnline.defeatedBosses.includes('v12_boss_plateau_consciousness'), false);
    assert.equal(stateOnline.volume12!.altarFinalBattle.playerDeliveredFinalShatter, false);

    assert.equal(
      startCombatActivity(stateOnline, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false, startNow + 32_000).ok,
      true
    );
    let killed = false;
    for (let i = 0; i < 400; i += 1) {
      if (tickCombat(stateOnline, 0.5, () => 0.5, startNow + 32_000 + (i + 1) * 500).killed) {
        killed = true;
        break;
      }
    }
    assert.equal(killed, true);
    assert.equal(stateOnline.volume12!.altarFinalBattle.playerDeliveredFinalShatter, true);
    const endRes = resolveVolume12Ending(stateOnline, 'shatter_origin', startNow + 45_000);
    assert.equal(endRes.ok, true, endRes.message);
    assert.equal(endRes.ending, 'shatter_origin');
  });

  it('B4B-10: JSON/WDCS1/6-slot roundtrips preserve Batch4-B window state and sanitize tampered/legacy payloads fail-closed', () => {
    installMockLocalStorage();
    const now = 1_700_000_069_000;
    const state = createV12ReadyActor('存档闭环验证');
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(state, 'sages', 1_700_000_010_000).ok, true);
    assert.equal(attackAltarSourceNode(state, 0, 1.0e32, 1_700_000_011_000).nodeDestroyed, true);
    advanceAltarBreakWindow(state, 45, { now: 1_700_000_056_000 });
    advanceAltarBreakWindow(state, 6, { now: 1_700_000_062_000 });
    assert.equal(reopenAltarBreakWindowWithSageResonance(state, 1_700_000_063_000, { eventId: 'ev_persist_1' }).ok, true);
    advanceAltarBreakWindow(state, 3.5, { now: 1_700_000_066_500 });

    const parsedJson = parseSaveJson(serializeGameStateToJson(state), now);
    assert.ok(parsedJson);
    assert.equal(parsedJson!.volume12!.altarFinalBattle.sourceBreakWindowSec, 14.5);
    assert.equal(parsedJson!.volume12!.altarFinalBattle.sageReopenUsedCount, 1);
    assert.deepEqual(parsedJson!.volume12!.altarFinalBattle.sageReopenEventIds, ['ev_persist_1']);
    assert.deepEqual(parsedJson!.volume12!.altarFinalBattle.nodeWindowExtended, [true, false, false, false]);

    const enc = exportEncryptedSave(state, now);
    const dec = importEncryptedSave(enc, now);
    assert.equal(dec.ok, true);
    if (dec.ok) {
      assert.equal(dec.state.volume12!.altarFinalBattle.sourceBreakWindowSec, 14.5);
    }

    const slotRes = trySaveGameToSlot('slot_3', state, { now: 1_700_000_067_000 });
    assert.equal(slotRes.ok, true);
    const loadedSlot = loadSaveSlot('slot_3', now);
    assert.equal(loadedSlot.ok, true);
    assert.ok(loadedSlot.state);
    assert.equal(loadedSlot.state!.volume12!.altarFinalBattle.sageReopenUsedCount, 1);
    const postReload = advanceAltarBreakWindow(loadedSlot.state!, 2.0, { now: 1_700_000_071_000 });
    assert.equal(postReload.ticked, true);
    assert.equal(postReload.nextWindowSec, 12.5);

    const tampered = parseSaveJson(serializeGameStateToJson(state), now)!;
    tampered.volume12!.altarFinalBattle.sourceBreakWindowSec = Number.POSITIVE_INFINITY as unknown as number;
    tampered.volume12!.altarFinalBattle.sageReopenUsedCount = -5;
    tampered.volume12!.altarFinalBattle.nodeWindowExtended = [true, true, true, true];
    tampered.volume12!.altarFinalBattle.windowReopenCooldownSec = 9999;
    const sanitized = parseSaveJson(serializeGameStateToJson(tampered), now);
    assert.ok(sanitized);
    assert.equal(sanitized!.volume12!.altarFinalBattle.sourceBreakWindowSec, 0);
    assert.equal(sanitized!.volume12!.altarFinalBattle.sageReopenUsedCount, 1);
    assert.deepEqual(sanitized!.volume12!.altarFinalBattle.nodeWindowExtended, [true, false, false, false]);
    assert.equal(sanitized!.volume12!.altarFinalBattle.windowReopenCooldownSec, 12);
  });

  it('B4B-11: Volume12View renders break-window timer & Sage Resonance reopen button and disables them cleanly under R16 lock', () => {
    const unlocked = createV12ReadyActor('UI窗口与只读检验');
    unlocked.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(unlocked, 'sages', 1_700_000_010_000).ok, true);
    advanceAltarBreakWindow(unlocked, 40, { now: 1_700_000_050_000 });
    advanceAltarBreakWindow(unlocked, 6, { now: 1_700_000_056_000 });

    const htmlClosedReady = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state: unlocked,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onAttackAltarNode: () => {},
        onReopenAltarWindow: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
      })
    );
    assert.ok(htmlClosedReady.includes('先贤共鸣重开窗口（2/2）'));
    assert.equal(
      /<button[^>]*disabled=""[^>]*>先贤共鸣重开窗口/.test(htmlClosedReady),
      false,
      'Unlocked ready reopen button should be enabled when window=0 and cooldown=0'
    );

    assert.equal(reopenAltarBreakWindowWithSageResonance(unlocked, 1_700_000_057_000).ok, true);
    const htmlOpen = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state: unlocked,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onAttackAltarNode: () => {},
        onReopenAltarWindow: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
      })
    );
    assert.ok(htmlOpen.includes('18.0s'));

    unlocked.volume12!.v12Corruption = 99.95;
    unlocked.volume12!.v12CorruptionLastSettledAt = 1_700_000_058_000;
    const exp = settleV12CorruptionExposure(unlocked, 30, VOLUME12_ALTAR_FINAL_MAP_ID, {
      isOffline: false,
      now: 1_700_000_088_000,
    });
    assert.equal(exp.terminalTriggered, true);
    Object.defineProperty(unlocked.volume12!.altarFinalBattle, 'active', {
      configurable: true,
      enumerable: true,
      get: () => true,
      set: () => {},
    });
    const htmlLocked = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state: unlocked,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onAttackAltarNode: () => {},
        onReopenAltarWindow: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
      })
    );
    assert.match(htmlLocked, /<button[^>]*disabled=""[^>]*>先贤共鸣重开窗口/);
    assert.match(htmlLocked, /cursor-not-allowed/);
  });

  it('B4B-12: Preserves all frozen Volume 12 architecture, numerical ceilings and corruption invariants', () => {
    const state = createV12ReadyActor('冻结红线复验');
    assert.equal(REALMS.length, 30);
    assert.equal(state.realmIndex, 29);
    const mults = evaluateV12PanelMultipliers(state);
    assert.ok(mults.mRealm <= VOLUME12_R29_MULTIPLIER_CEILINGS.M_REALM_MAX);
    assert.ok(mults.mGear <= VOLUME12_R29_MULTIPLIER_CEILINGS.M_GEAR_MAX);
    assert.ok(mults.mSys <= VOLUME12_R29_MULTIPLIER_CEILINGS.M_SYS_MAX);
    assert.ok(mults.mPanel <= VOLUME12_R29_MULTIPLIER_CEILINGS.M_PANEL_MAX);
    assert.ok(getV12CorruptionResistance(state) <= V12_CORRUPTION_RESIST_CAP);
    assert.equal(V12_CORRUPTION_OFFLINE_CAP, 60);
    assert.equal(state.seaOfRealms!.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand!.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand!.ultimateCoreDeepSealed, true);
    assert.equal(state.ultimateAncientLand!.playerReplacesShiHaoFinalBattle, false);
  });

  it('B4B-FIX01: Ten Ancestors online/offline kills produce V12 credentials without old Jidao kills, breakthrough counts, marrow, or sparks', () => {
    const state = createV12ReadyActor('FIX01十祖隔离');
    state.inventory = [];
    state.bossCategoryKills = {
      zhenxian: 0,
      jinxian: 0,
      taiyi: 0,
      daluo: 0,
      xianzun: 0,
      xianwang: 0,
      quasidi: 0,
      xiandi: 0,
      jidao: 0,
      beyond_jidao: 0,
    };

    const jidaoSources = getBreakthroughBossSourcesForCategory(state, 'jidao');
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      assert.equal(
        jidaoSources.some((src) => src.bossId === aid),
        false,
        `${aid} must not appear in Jidao breakthrough sources`
      );
      assert.equal(recordBossCategoryKill(state, VOLUME12_MONSTERS[aid]), undefined);
    }
    for (const cat of ALL_BOSS_CATEGORIES) {
      assert.equal(state.bossCategoryKills![cat], 0);
    }

    // Online kill of ancestor #01 and #10 through real combatSystem reward pipeline
    for (const aid of ['v12_boss_ancestor_01_gaoyang', 'v12_boss_ancestor_10_kuihuang'] as const) {
      state.defeatedBosses = state.defeatedBosses.filter((id) => id !== aid);
      delete state.bossRespawns[aid];
      state.v12AncestorVictoryEvents = (state.v12AncestorVictoryEvents ?? []).filter(
        (ev) => ev.ancestorId !== aid
      );
      state.currentMapId = 'xii_m23_ten_ancestor_oblivion_hall';
      assert.equal(
        startCombatActivity(state, 'xii_m23_ten_ancestor_oblivion_hall', aid, false, 1_700_000_020_000).ok,
        true
      );
      let killed = false;
      for (let i = 0; i < 400; i += 1) {
        if (tickCombat(state, 0.5, () => 0.1, 1_700_000_020_000 + (i + 1) * 500).killed) {
          killed = true;
          break;
        }
      }
      assert.equal(killed, true);
      assert.equal(
        state.v12AncestorVictoryEvents!.some((ev) => ev.ancestorId === aid),
        true
      );
    }

    // Offline kill of ancestor #02
    const offAid = 'v12_boss_ancestor_02_cangyuan';
    state.defeatedBosses = state.defeatedBosses.filter((id) => id !== offAid);
    delete state.bossRespawns[offAid];
    state.v12AncestorVictoryEvents = (state.v12AncestorVictoryEvents ?? []).filter(
      (ev) => ev.ancestorId !== offAid
    );
    assert.equal(
      startCombatActivity(state, 'xii_m23_ten_ancestor_oblivion_hall', offAid, false, 1_700_000_100_000).ok,
      true
    );
    calculateAndApplyOfflineProgress(state, 180, { now: 1_700_000_280_000 });
    assert.equal(
      state.v12AncestorVictoryEvents!.some((ev) => ev.ancestorId === offAid),
      true
    );

    assert.equal(state.bossCategoryKills!.jidao, 0, 'Ten Ancestors never increment Jidao kills');
    assert.equal(state.bossCategoryKills!.xiandi, 0, 'Ten Ancestors never fallback to Xiandi kills');
    assert.equal(getItemCount(state, 'mat_beyond_jidao_spark'), 0, 'No old spark dropped');
    assert.equal(getItemCount(state, 'mat_boss_jidao_marrow'), 0, 'No old Jidao marrow dropped');
  });

  it('B4B-FIX02: Window close accurately consumes post-close cooldown and matches continuous advanceGame/tickCombat online vs offline', () => {
    const setupScenario = (winSec: number, cdSec: number, nowBase = 1_700_000_010_000): GameState => {
      const s = createV12ReadyActor('FIX02冷却时空', nowBase);
      s.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
      s.lastSavedAt = nowBase;
      assert.equal(triggerAltarFinalBattle(s, 'force', nowBase).ok, true);
      assert.equal(attackAltarSourceNode(s, 0, 1.0e32, nowBase + 500).nodeDestroyed, true);
      s.volume12!.altarFinalBattle.sourceBreakWindowSec = winSec;
      s.volume12!.altarFinalBattle.windowReopenCooldownSec = cdSec;
      s.volume12!.altarFinalBattle.windowLastTickAt = nowBase + 1000;
      s.lastSavedAt = nowBase + 1000;
      return s;
    };

    // Case A: window 5s, cooldown 0s, offline +12s -> 5s close (cd->5s) + 7s remaining (cd->0s)
    const caseA = setupScenario(5, 0);
    calculateAndApplyOfflineProgress(caseA, 12, {
      now: 1_700_000_023_000,
      windowStartAt: 1_700_000_011_000,
    });
    assert.equal(caseA.volume12!.altarFinalBattle.sourceBreakWindowSec, 0);
    assert.equal(caseA.volume12!.altarFinalBattle.windowReopenCooldownSec, 0);
    assert.equal(caseA.volume12!.altarFinalBattle.windowCloseCounterCount, 1);

    // Case B: window 5s, cooldown 0s, offline +7s? (<10s skipped if elapsed<10 unless simulated/explicit check — use offline 10s? Wait test 7s via windowStartAt! Oh offlineSystem line 149 rejects unconsumedMs < 10_000! Wait let's check!)
    // Verify exact 7s post-close cooldown = 3s via advanceAltarBreakWindow AND advanceGame continuous frames AND test 10s offline case too:
    const caseBWin = setupScenario(5, 0);
    const resB = advanceAltarBreakWindow(caseBWin, 7, { now: 1_700_000_018_000 });
    assert.equal(resB.windowClosedThisTick, true);
    assert.equal(caseBWin.volume12!.altarFinalBattle.sourceBreakWindowSec, 0);
    assert.equal(caseBWin.volume12!.altarFinalBattle.windowReopenCooldownSec, 3);

    // Also test offline >= 10s where post-close cooldown is partially consumed (window 8s, cd 0s, offline 10s -> 8s close -> 2s post-close -> cd=3s!)
    const caseBOffline = setupScenario(8, 0);
    calculateAndApplyOfflineProgress(caseBOffline, 10, {
      now: 1_700_000_021_000,
      windowStartAt: 1_700_000_011_000,
    });
    assert.equal(caseBOffline.volume12!.altarFinalBattle.sourceBreakWindowSec, 0);
    assert.equal(caseBOffline.volume12!.altarFinalBattle.windowReopenCooldownSec, 3);
    assert.equal(caseBOffline.volume12!.altarFinalBattle.windowCloseCounterCount, 1);

    // Case C: window 5s, advance 3s -> window 2s, cooldown 0s, no close countermeasure
    const caseC = setupScenario(5, 0);
    const resC = advanceAltarBreakWindow(caseC, 3, { now: 1_700_000_014_000 });
    assert.equal(resC.windowClosedThisTick, false);
    assert.equal(caseC.volume12!.altarFinalBattle.sourceBreakWindowSec, 2);
    assert.equal(caseC.volume12!.altarFinalBattle.windowReopenCooldownSec, 0);
    assert.equal(caseC.volume12!.altarFinalBattle.windowCloseCounterCount, 0);

    // Case D: window already 0, cooldown 4s -> advance 2s -> cooldown 2s
    const caseD = setupScenario(0, 4);
    const resD = advanceAltarBreakWindow(caseD, 2, { now: 1_700_000_013_000 });
    assert.equal(resD.windowClosedThisTick, false);
    assert.equal(caseD.volume12!.altarFinalBattle.sourceBreakWindowSec, 0);
    assert.equal(caseD.volume12!.altarFinalBattle.windowReopenCooldownSec, 2);

    // Case E: TRUE continuous advanceGame (via tickCombat respawn-wait in XII-24) vs single-shot offline progress over 11s (window 8s -> close at 8s, cd 5->2s)
    const nowBase = 1_700_000_010_000;
    const onlineState = setupScenario(8, 0, nowBase);
    const offlineState = setupScenario(8, 0, nowBase);
    for (const s of [onlineState, offlineState]) {
      s.activity = {
        type: 'combat',
        mapId: VOLUME12_ALTAR_FINAL_MAP_ID,
        monsterId: 'v12_boss_plateau_consciousness',
        targetTier: 'boss',
        autoContinue: false,
      };
      s.combat.activeMonsterId = 'v12_boss_plateau_consciousness';
      s.combat.respawnTimer = 60; // In active XII-24 combat state awaiting respawn (routes advanceGame -> tickCombat cleanly)
    }

    // Online: 22 x 0.5s continuous engine ticks = 11.0s
    for (let i = 0; i < 22; i += 1) {
      advanceGame(onlineState, 0.5, {
        now: nowBase + 1000 + (i + 1) * 500,
        timeMode: 'simulated',
        rng: () => 0.5,
      });
    }
    // Offline: single 11.0s settlement
    calculateAndApplyOfflineProgress(offlineState, 11, {
      now: nowBase + 12_000,
      windowStartAt: nowBase + 1000,
    });

    assert.equal(
      offlineState.volume12!.altarFinalBattle.sourceBreakWindowSec,
      onlineState.volume12!.altarFinalBattle.sourceBreakWindowSec
    );
    assert.equal(
      onlineState.volume12!.altarFinalBattle.windowReopenCooldownSec,
      2,
      `ON=${JSON.stringify(onlineState.volume12!.altarFinalBattle)} act=${onlineState.activity.type}`
    );
    assert.equal(
      offlineState.volume12!.altarFinalBattle.windowReopenCooldownSec,
      onlineState.volume12!.altarFinalBattle.windowReopenCooldownSec
    );
    assert.equal(
      offlineState.volume12!.altarFinalBattle.windowCloseCounterCount,
      onlineState.volume12!.altarFinalBattle.windowCloseCounterCount
    );
    assert.equal(
      offlineState.volume12!.altarFinalBattle.interferenceBlocked,
      onlineState.volume12!.altarFinalBattle.interferenceBlocked
    );
    assert.deepEqual(
      offlineState.volume12!.altarFinalBattle.nodesRemaining,
      onlineState.volume12!.altarFinalBattle.nodesRemaining
    );
    assert.deepEqual(
      offlineState.volume12!.altarFinalBattle.nodeHp,
      onlineState.volume12!.altarFinalBattle.nodeHp
    );
    assert.equal(offlineState.currentHp, onlineState.currentHp);
  });

  it('B4B-FIX03: Future or corrupted windowLastTickAt cannot freeze offline countdown or trigger duplicate closes', () => {
    const startNow = 1_700_000_000_000;
    const settlementNow = startNow + 15_000;

    // Static sanitizer checks for NaN, Infinity, <=0, non-number, huge finite & future bounds
    assert.equal(sanitizeV12WindowLastTickAt(Number.NaN, { now: settlementNow }), null);
    assert.equal(sanitizeV12WindowLastTickAt(Number.POSITIVE_INFINITY, { now: settlementNow }), null);
    assert.equal(sanitizeV12WindowLastTickAt(-100, { now: settlementNow }), null);
    assert.equal(sanitizeV12WindowLastTickAt('1700000000000', { now: settlementNow }), null);
    assert.equal(sanitizeV12WindowLastTickAt(9e15, { now: settlementNow }), null);
    assert.equal(sanitizeV12WindowLastTickAt(settlementNow + 3_600_000, { now: settlementNow }), null);
    assert.equal(sanitizeV12WindowLastTickAt(settlementNow + 86_400_000, { now: settlementNow }), null);
    assert.equal(
      sanitizeV12WindowLastTickAt(settlementNow + 1000, { now: settlementNow, strictNowCeiling: true }),
      null
    );
    assert.equal(sanitizeV12WindowLastTickAt(startNow, { now: settlementNow, strictNowCeiling: true }), startNow);

    // Offline settlement with tampered future windowLastTickAt (+1h, +24h, huge finite) MUST NOT freeze window
    for (const tamperedTs of [
      settlementNow + 3_600_000,
      settlementNow + 86_400_000,
      9e15,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      -500,
    ]) {
      const s = createV12ReadyActor('FIX03未来水位线', startNow);
      s.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
      s.lastSavedAt = startNow;
      assert.equal(triggerAltarFinalBattle(s, 'force', startNow).ok, true);
      s.volume12!.altarFinalBattle.sourceBreakWindowSec = 5;
      s.volume12!.altarFinalBattle.windowLastTickAt = tamperedTs as unknown as number;

      // Also test save roundtrip heals tampered future timestamp to null without masking elapsed duration
      if (Number.isFinite(tamperedTs) && (tamperedTs as number) > 0) {
        const parsed = parseSaveJson(serializeGameStateToJson(s), startNow)!;
        assert.equal(parsed.volume12!.altarFinalBattle.windowLastTickAt, null);
      }

      calculateAndApplyOfflineProgress(s, 15, {
        now: settlementNow,
        windowStartAt: startNow,
      });
      assert.equal(
        s.volume12!.altarFinalBattle.sourceBreakWindowSec,
        0,
        `Future/corrupt watermark ${String(tamperedTs)} must not freeze window`
      );
      assert.equal(s.volume12!.altarFinalBattle.windowCloseCounterCount, 1);
      assert.equal(s.volume12!.altarFinalBattle.windowReopenCooldownSec, 0);
      assert.equal(s.volume12!.altarFinalBattle.windowLastTickAt, settlementNow);

      // Replay with exact same settlementNow remains strictly idempotent
      calculateAndApplyOfflineProgress(s, 15, {
        now: settlementNow,
        windowStartAt: startNow,
      });
      assert.equal(s.volume12!.altarFinalBattle.windowCloseCounterCount, 1);
    }

    // Valid historical timestamp survives save roundtrip cleanly
    const validState = createV12ReadyActor('FIX03合法历史水位线', startNow);
    validState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(validState, 'force', startNow).ok, true);
    advanceAltarBreakWindow(validState, 2, { now: startNow + 2000 });
    const reloaded = parseSaveJson(serializeGameStateToJson(validState), settlementNow)!;
    assert.equal(reloaded.volume12!.altarFinalBattle.windowLastTickAt, startNow + 2000);
  });
});
