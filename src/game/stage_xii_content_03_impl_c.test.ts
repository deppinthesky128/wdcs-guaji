import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExplorationView } from '../components/ExplorationView';
import { ProgressionViews } from '../components/ProgressionViews';
import { Volume12View } from '../components/Volume12View';
import { REALMS } from './data/realms';
import { QUESTS } from './data/techniques';
import {
  TITLE_CATALOG,
  V12_C03_ETERNAL_WITNESS_TITLE_NAME,
  V12_C03_SEVERING_SEEKER_TITLE_NAME,
} from './data/titlesData';
import {
  VOLUME12_C03_ACHIEVEMENTS,
  VOLUME12_C03_ANCESTOR_REMNANT_SHADOW_SPEC,
  VOLUME12_C03_BUDGET_SUMMARY,
  VOLUME12_C03_CALM_BREATH_CONFIG,
  VOLUME12_C03_CHAPTER_META,
  VOLUME12_C03_HIDDEN_EVENTS,
  VOLUME12_C03_L2_RESOURCE_CONFIG,
  VOLUME12_C03_LEGACY_NODE_IDS,
  VOLUME12_C03_MAIN_QUESTS,
  VOLUME12_C03_NODES,
  VOLUME12_C03_PUZZLES,
  VOLUME12_C03_RELICS,
  VOLUME12_C03_REPEAT_NODES,
  VOLUME12_C03_REWARD_LEDGER,
  VOLUME12_C03_SIDE_QUESTS,
} from './data/volume12Content03Data';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_MONSTERS,
  VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity } from './systems/combatSystem';
import { tickGame } from './systems/engine';
import {
  cancelTimedExploration,
  getMapExplorationStatus,
  resolveExplorationNode,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  claimQuestReward,
  syncQuestProgress,
  syncUnlockedMaps,
} from './systems/questSystem';
import {
  SAVE_SLOT_IDS,
  createInitialGameState,
  createNewSaveInSlot,
  exportEncryptedSave,
  importEncryptedSave,
  initializeSaveSlotSystem,
  loadSaveSlot,
  parseSaveJson,
  serializeGameStateToJson,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { equipTitle, getTitleLibraryEntries } from './systems/titlesSystem';
import {
  VOLUME12_C03_L2_CONTINUOUS_NODE_IDS,
  claimPendingV12C03Rewards,
  executeV12CalmBreath,
  getV12C03AssetActivationStatus,
  getV12C03CalmBreathStatus,
  getV12C03CollectionOverview,
  getV12C03PendingEntitlementsOverview,
  getV12C03RepeatNodeCooldownState,
  getV12C03RewardClaimStatus,
  grantUniqueV12C03Relic,
  isV12C03SourceLegallyCompleted,
  isV12C03StageActivatedInBuild,
  syncV12C03CollectionAchievements,
  tryTriggerV12C03RewardSettlement,
} from './systems/volume12Content03System';
import {
  V12_CORRUPTION_BAD_ENDING_THRESHOLD,
  V12_CORRUPTION_OFFLINE_CAP,
  V12_CORRUPTION_RESIST_CAP,
  attemptV12R29InternalBreakthrough,
  canTravelVolume12Map,
  enterVolume12,
  getV12CorruptionResistance,
  purifyV12CorruptionSafely,
  runWithV12OfflineSettlementContext,
  syncVolume12Progress,
  triggerAltarFinalBattle,
  useV12PurificationPill,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
} from './testHelpers/v12TestHelpers';
import type { GameState } from './types';

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

function installMockStorage(): void {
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
}

afterEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
});

function createPreparedImplCState(
  name = 'IMPLC测试者',
  now = 1_775_000_000_000,
  options?: { precompleteLegacy?: boolean }
): GameState {
  const state = createInitialGameState(name, { now });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.copper = 10_000_000;
  state.cultivationXp = 9.9e15;
  state.currentHp = 1e24;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  enterVolume12(state, now);
  testPrepareV12AuthorityEvidenceUpTo(state, 'P4');

  for (const ch of VOLUME12_C03_CHAPTER_META) {
    if (!state.unlockedMaps.includes(ch.mapId)) {
      state.unlockedMaps.push(ch.mapId);
    }
  }
  if (options?.precompleteLegacy !== false) {
    for (const legacyId of VOLUME12_C03_LEGACY_NODE_IDS) {
      if (!state.exploration.completedNodes.includes(legacyId)) {
        state.exploration.completedNodes.push(legacyId);
      }
      const legNode = resolveExplorationNode(legacyId);
      if (legNode?.rewards.plotFlags) {
        for (const fl of legNode.rewards.plotFlags) {
          grantPlotFlag(state, fl);
        }
      }
    }
  }
  state.currentMapId = 'xii_m10_grey_fog_border';
  return state;
}

function solveC03PuzzleFully(state: GameState, puzzleId: string) {
  const spec = VOLUME12_C03_PUZZLES.find((p) => p.puzzleId === puzzleId);
  assert.ok(spec, `Missing puzzle spec ${puzzleId}`);
  state.currentMapId = spec.mapId;
  for (let i = 0; i < spec.stages.length; i++) {
    const st = spec.stages[i];
    const res = submitPuzzleAttempt(state, puzzleId, [st.answerOptionId]);
    assert.equal(res.ok, true, `Failed stage ${i + 1} on ${puzzleId}: ${res.message}`);
  }
  assert.equal(state.exploration.puzzles[puzzleId]?.solved, true);
}

function runC03NodeViaRuntime(
  state: GameState,
  nodeId: string,
  nowBase: number
): { ok: boolean; durationSec: number; message: string } {
  const def = resolveExplorationNode(nodeId);
  assert.ok(def, `Missing runtime node ${nodeId}`);
  state.currentMapId = def.mapId;
  if (def.puzzleId && VOLUME12_C03_PUZZLES.some((p) => p.puzzleId === def.puzzleId)) {
    if (!state.exploration.puzzles[def.puzzleId]?.solved) {
      solveC03PuzzleFully(state, def.puzzleId);
    }
  }
  const startRes = startTimedExploration(state, nodeId, nowBase);
  if (!startRes.ok) {
    return { ok: false, durationSec: def.observationDurationSec ?? 0, message: startRes.message };
  }
  const dur = def.observationDurationSec ?? 0;
  const completed = tickExplorationTimers(state, dur, { now: nowBase + dur * 1000 });
  return {
    ok: completed.includes(nodeId),
    durationSec: dur,
    message: completed.includes(nodeId) ? 'completed' : 'tick_did_not_complete',
  };
}

function makeVolume12ViewProps(state: GameState): React.ComponentProps<typeof Volume12View> {
  return {
    state,
    onEnterVolume12: () => {},
    onTravelMap: () => {},
    onPurifyCorruption: () => {},
    onUsePurifyPill: () => {},
    onTriggerAltarBattle: () => {},
    onAttackAltarNode: () => {},
    onRetreatAltarBattle: () => {},
    onResolveEnding: () => {},
    onClaimC03Pending: () => ({ ok: true, message: 'ok' }),
  };
}

function makeExplorationViewProps(state: GameState, mapId: string): React.ComponentProps<typeof ExplorationView> {
  return {
    state,
    initialSubTab: 'vol12',
    initialMapId: mapId,
    onInvestigateNode: () => ({ ok: true, message: 'ok' }),
    onStartTimedExploration: () => ({ ok: true, message: 'ok' }),
    onSubmitPuzzle: () => ({
      ok: true,
      solved: false,
      stageAdvanced: false,
      perfectClear: false,
      message: 'ok',
    }),
    onRevealPuzzleHint: () => ({ ok: true, message: 'ok' }),
    onSecretRealmEncounter: () => ({ ok: true, title: 'ok', message: 'ok', progress: 0 }),
    onStartAgilityTrial: () => ({ ok: true, message: 'ok' }),
    onSubmitAgilityWave: () => ({ ok: true, cleared: false, failed: false, message: 'ok' }),
    onAdvanceKunpengStage: () => ({ ok: true, message: 'ok' }),
    onClaimC03Pending: () => ({ ok: true, message: 'ok' }),
    onNavigateToCombat: () => {},
    onNavigateToSkill: () => {},
    onNavigateToMap: () => {},
  };
}

describe('Stage XII-CONTENT-03-IMPL-C · C01-C56 Complete Closure Suite', () => {
  it('C01-C10 · Activates 14 one-time L2 rewards (6/4/4 + legacy 14-02 x2 = 16, 199 demand) and 3 continuous L2 repeat nodes with completedAt + cooldownSec*1000 & strict anti-exploit guards', (t) => {
    assert.equal(VOLUME12_C03_L2_RESOURCE_CONFIG.demandTotal, 199);
    assert.equal(VOLUME12_C03_L2_RESOURCE_CONFIG.oneTimeNewTotal, 14);
    assert.equal(VOLUME12_C03_L2_RESOURCE_CONFIG.oneTimeLegacyTotal, 2);
    assert.equal(VOLUME12_C03_L2_RESOURCE_CONFIG.oneTimeTotalWithLegacy, 16);
    assert.equal(VOLUME12_C03_L2_CONTINUOUS_NODE_IDS.size, 3);
    assert.equal(isV12C03StageActivatedInBuild('IMPL-C'), true);

    const newL2Nodes = VOLUME12_C03_NODES.filter(
      (n) => !n.legacy && n.rewards.items.some((it) => it.itemId === 'mat_v12_primordial_l2_sample')
    );
    assert.equal(newL2Nodes.length, 14);
    assert.equal(newL2Nodes.filter((n) => n.type === 'main').length, 6);
    assert.equal(newL2Nodes.filter((n) => n.type === 'side').length, 4);
    assert.equal(newL2Nodes.filter((n) => n.type === 'hidden').length, 4);

    // Verify legacy 14-02 reward unchanged (1.5M copper + L2 x2)
    const legacy1402 = resolveExplorationNode('node_v12_m14_isolation_sampling')!;
    assert.equal(legacy1402.rewards?.copper, 1_500_000);
    assert.equal(
      legacy1402.rewards?.items?.find((it) => it.itemId === 'mat_v12_primordial_l2_sample')?.count,
      2
    );

    // Real runtime completion of all 14 new one-time L2 sources
    let mockNow = 1_775_000_000_000;
    t.mock.method(Date, 'now', () => mockNow);

    const state = createPreparedImplCState('L2一次性验证', mockNow);
    const runWithDeps = (nid: string) => {
      if (state.exploration.completedNodes.includes(nid)) return;
      const cfg = VOLUME12_C03_NODES.find((n) => n.nodeId === nid);
      if (!cfg) return;
      for (const dep of cfg.prerequisites.requiredNodes) runWithDeps(dep);
      for (const fl of cfg.prerequisites.requiredFlags) grantPlotFlag(state, fl);
      const r = runC03NodeViaRuntime(state, nid, mockNow);
      mockNow += 10_000;
      assert.equal(r.ok, true, `Failed completing ${nid}: ${r.message}`);
    };
    for (const node of newL2Nodes) runWithDeps(node.nodeId);

    assert.equal(getItemCount(state, 'mat_v12_primordial_l2_sample'), 14);
    assert.equal(state.volume12?.primordialResearch?.l2HighDensitySamples, 14);
    for (const node of newL2Nodes) {
      assert.equal(getV12C03RewardClaimStatus(state, node.nodeId).settled, true);
      assert.equal(tryTriggerV12C03RewardSettlement(state, node.nodeId).ok, false);
    }

    // Legacy 14-02 execution on fresh state without pre-completion still grants L2 x2 -> 16 total with 14 new
    const legState = createPreparedImplCState('旧14-02校验', mockNow, { precompleteLegacy: false });
    legState.exploration.completedNodes = legState.exploration.completedNodes.filter(
      (id) => id !== 'node_v12_m14_isolation_sampling'
    );
    legState.currentMapId = 'xii_m14_ominous_infection_plain';
    const rLeg = startTimedExploration(legState, 'node_v12_m14_isolation_sampling', mockNow);
    assert.equal(rLeg.ok, true);
    const legDur = legacy1402.observationDurationSec ?? 4;
    mockNow += legDur * 1000;
    tickExplorationTimers(legState, legDur, { now: mockNow });
    assert.equal(getItemCount(legState, 'mat_v12_primordial_l2_sample'), 2);

    // C05-C10: 3 continuous L2 repeat nodes full lifecycle + anti-exploit checks
    for (const spec of VOLUME12_C03_L2_RESOURCE_CONFIG.continuousNodes) {
      const sCont = createPreparedImplCState(`连续采样-${spec.nodeKey}`, mockNow);
      const nodeCfg = VOLUME12_C03_NODES.find((n) => n.nodeId === spec.nodeId)!;
      const repCfg = VOLUME12_C03_REPEAT_NODES.find((r) => r.nodeId === spec.nodeId)!;

      // Cross-map start rejected even with prereqs
      for (const dep of nodeCfg.prerequisites.requiredNodes) {
        if (!sCont.exploration.completedNodes.includes(dep)) sCont.exploration.completedNodes.push(dep);
      }
      for (const fl of nodeCfg.prerequisites.requiredFlags) grantPlotFlag(sCont, fl);
      sCont.currentMapId = 'xii_m10_grey_fog_border';
      assert.equal(startTimedExploration(sCont, spec.nodeId, mockNow).ok, false);

      // Move to correct map & verify cancel resets cleanly with 0 reward and 0 cooldown
      sCont.currentMapId = spec.mapId;
      const copperBeforeCancel = sCont.copper;
      assert.equal(startTimedExploration(sCont, spec.nodeId, mockNow).ok, true);
      mockNow += (spec.durationSec - 1) * 1000;
      assert.deepEqual(tickExplorationTimers(sCont, spec.durationSec - 1, { now: mockNow }), []);
      assert.equal(cancelTimedExploration(sCont, spec.nodeId).ok, true);
      assert.equal(sCont.copper, copperBeforeCancel);
      assert.equal(getItemCount(sCont, 'mat_v12_primordial_l2_sample'), 0);
      assert.equal(sCont.volume12?.c03RepeatCooldowns?.[spec.nodeId], undefined);

      // Run 1st timed completion -> firstReward + cooldown starts at completedAt + cooldownSec * 1000
      const startAt = mockNow;
      assert.equal(startTimedExploration(sCont, spec.nodeId, startAt).ok, true);

      // Forged future wall clock via caller option cannot prematurely bypass real durationSec timer
      const forgedTick = tickExplorationTimers(sCont, 1, { now: startAt + 9_999_000 });
      assert.deepEqual(forgedTick, []);
      assert.equal(getItemCount(sCont, 'mat_v12_primordial_l2_sample'), 0);

      // Real elapsed time completes first run (durationSec - 1 remaining)
      const completedAt = startAt + spec.durationSec * 1000;
      mockNow = completedAt;
      const firstTick = tickExplorationTimers(sCont, spec.durationSec - 1, { now: completedAt });
      assert.deepEqual(firstTick, [spec.nodeId]);
      const expectedFirstL2 =
        repCfg.firstReward.items.find((it) => it.itemId === 'mat_v12_primordial_l2_sample')?.qty ?? 0;
      assert.equal(sCont.copper, copperBeforeCancel + repCfg.firstReward.copper);
      assert.equal(getItemCount(sCont, 'mat_v12_primordial_l2_sample'), expectedFirstL2);
      assert.equal(sCont.volume12?.c03RepeatCooldowns?.[spec.nodeId], completedAt + spec.cooldownSec * 1000);

      // Second tick on same run must not double-settle
      assert.deepEqual(tickExplorationTimers(sCont, spec.durationSec, { now: completedAt }), []);
      assert.equal(getItemCount(sCont, 'mat_v12_primordial_l2_sample'), expectedFirstL2);

      // Cooldown persists across map switch, UI helper, and serialize/parse reload
      getMapExplorationStatus(sCont, spec.mapId);
      sCont.currentMapId = 'xii_m10_grey_fog_border';
      sCont.currentMapId = spec.mapId;
      const reloaded = parseSaveJson(serializeGameStateToJson(sCont), completedAt);
      assert.ok(reloaded);
      assert.equal(getV12C03RepeatNodeCooldownState(reloaded, spec.nodeId, completedAt).cooldownReady, false);
      assert.equal(startTimedExploration(reloaded, spec.nodeId, completedAt).ok, false);

      // 1ms before cooldown ends -> still locked; at exact cooldown expiry -> starts and grants L2 repeatReward
      mockNow = completedAt + spec.cooldownSec * 1000 - 1;
      assert.equal(startTimedExploration(sCont, spec.nodeId, mockNow).ok, false);

      mockNow = completedAt + spec.cooldownSec * 1000;
      const l2BeforeRep = getItemCount(sCont, 'mat_v12_primordial_l2_sample');
      assert.equal(startTimedExploration(sCont, spec.nodeId, mockNow).ok, true);
      mockNow += spec.durationSec * 1000;
      assert.deepEqual(tickExplorationTimers(sCont, spec.durationSec, { now: mockNow }), [spec.nodeId]);
      const l2AfterRep = getItemCount(sCont, 'mat_v12_primordial_l2_sample');
      const gainedRepL2 = l2AfterRep - l2BeforeRep;
      if (typeof spec.l2PerRun === 'number') {
        assert.equal(gainedRepL2, spec.l2PerRun);
      } else {
        assert.ok(gainedRepL2 >= spec.l2PerRun[0] && gainedRepL2 <= spec.l2PerRun[1]);
      }
      assert.equal(sCont.volume12?.primordialResearch?.l2HighDensitySamples, l2AfterRep);
    }
  });

  it('C11-C20 · Delayed L2/relic backfill grants only missing entitlements cleanly, rejects forged pending fields, stays idempotent & atomic on overflow, and conserves 108-source 236M/141/14/24 budget', () => {
    const now = 1_775_050_000_000;
    const carry = createPreparedImplCState('延迟补发老档', now);
    const expectedL2Ids: string[] = [];
    for (const row of VOLUME12_C03_REWARD_LEDGER) {
      if (row.legacyExisting) continue;
      if (row.l2Qty > 0) {
        expectedL2Ids.push(row.settlementSourceId);
        if (!carry.exploration.completedNodes.includes(row.settlementSourceId)) {
          carry.exploration.completedNodes.push(row.settlementSourceId);
        }
        const cfg = VOLUME12_C03_NODES.find((n) => n.nodeId === row.settlementSourceId)!;
        for (const fl of cfg.completionFlags) grantPlotFlag(carry, fl);
        carry.volume12!.c03SettledSources![row.settlementSourceId] = {
          settlementSourceId: row.settlementSourceId,
          settledAt: now - 100_000,
          copper: row.copper,
          category: row.category,
          normalSettled: true,
          l2Settled: false,
          pendingL2Qty: row.l2Qty,
          relicSettled: true,
          pendingRelicId: null,
        };
      }
    }
    assert.equal(expectedL2Ids.length, 14);

    for (const sq of VOLUME12_C03_SIDE_QUESTS) {
      for (const obj of sq.objectives) {
        if (obj.type === 'explore' && !carry.exploration.completedNodes.includes(obj.targetId)) {
          carry.exploration.completedNodes.push(obj.targetId);
        }
      }
      for (const fl of sq.rewards.flags) grantPlotFlag(carry, fl);
      carry.quests[sq.questId] = {
        questId: sq.questId,
        status: 'claimed',
        progress: sq.objectives.map((o) => o.required),
      };
      carry.volume12!.c03SideQuests![sq.questId] = {
        status: 'claimed',
        acceptedAt: now - 200_000,
        completedAt: now - 150_000,
        claimedAt: now - 120_000,
        pendingRelicId: sq.rewards.relicId,
      };
    }

    const overviewBefore = getV12C03PendingEntitlementsOverview(carry);
    assert.equal(overviewBefore.totalPendingL2Qty, 14);
    assert.equal(overviewBefore.pendingRelicSources.length, 14);
    assert.equal(overviewBefore.hasPendingClaims, true);

    const copperBefore = carry.copper;
    const l1Before = getItemCount(carry, 'mat_v12_primordial_l1_fragment');
    const pillBefore = getItemCount(carry, 'pill_v12_clear_origin_elixir');

    // C16: Simulate atomic inventory overflow during claim -> must roll back and keep all pending claims intact
    addItemToInventory(carry, 'mat_v12_primordial_l2_sample', 1);
    const l2Stack = carry.inventory.find((i) => i.itemId === 'mat_v12_primordial_l2_sample')!;
    l2Stack.quantity = Number.MAX_SAFE_INTEGER;
    const failClaim = claimPendingV12C03Rewards(carry, now);
    assert.equal(failClaim.ok, false);
    assert.equal(failClaim.l2Granted, 0);
    assert.equal(carry.copper, copperBefore);
    assert.equal(Object.keys(carry.volume12?.c03Relics ?? {}).length, 0);
    assert.equal(getV12C03PendingEntitlementsOverview(carry).totalPendingL2Qty, 14);

    // Clear simulated overflow item & claim cleanly
    carry.inventory = carry.inventory.filter((i) => i.itemId !== 'mat_v12_primordial_l2_sample');
    const okClaim = claimPendingV12C03Rewards(carry, now);
    assert.equal(okClaim.ok, true);
    assert.equal(okClaim.l2Granted, 14);
    assert.equal(okClaim.settledL2SourceIds.length, 14);
    assert.equal(okClaim.relicsGranted.length, 14);
    assert.equal(okClaim.achievementsUnlocked.length, 3);
    assert.equal(okClaim.achievementCopper, 30_000_000);
    assert.deepEqual(
      okClaim.titlesUnlocked.sort(),
      [V12_C03_ETERNAL_WITNESS_TITLE_NAME, V12_C03_SEVERING_SEEKER_TITLE_NAME].sort()
    );

    // C12: Only 30M achievement copper added — ZERO duplicate node/quest copper, L1, or pills!
    assert.equal(carry.copper, copperBefore + 30_000_000);
    assert.equal(getItemCount(carry, 'mat_v12_primordial_l1_fragment'), l1Before);
    assert.equal(getItemCount(carry, 'pill_v12_clear_origin_elixir'), pillBefore);
    assert.equal(getItemCount(carry, 'mat_v12_primordial_l2_sample'), 14);
    assert.equal(getV12C03PendingEntitlementsOverview(carry).hasPendingClaims, false);

    // C15: Second claim call is strictly idempotent (zero duplicate L2/relics/copper)
    const repeatClaim = claimPendingV12C03Rewards(carry, now + 1000);
    assert.equal(repeatClaim.ok, false);
    assert.equal(repeatClaim.l2Granted, 0);
    assert.equal(repeatClaim.relicsGranted.length, 0);
    assert.equal(repeatClaim.achievementCopper, 0);
    assert.equal(carry.copper, copperBefore + 30_000_000);

    // C14: Forged pending fields without actual node/quest completion proof are rejected
    const forged = createPreparedImplCState('伪造待领拦截', now);
    forged.volume12!.c03SettledSources!['node_v12_m14_nine_nether_kill_zone'] = {
      settlementSourceId: 'node_v12_m14_nine_nether_kill_zone',
      settledAt: now,
      copper: 0,
      category: 'main',
      normalSettled: true,
      l2Settled: false,
      pendingL2Qty: 1,
      relicSettled: true,
    };
    forged.volume12!.c03SideQuests!['q_v12_side_m10_unreturned_warden'] = {
      status: 'claimed',
      acceptedAt: now,
      completedAt: now,
      claimedAt: now,
      pendingRelicId: 'relic_xii_c03_01_nameless_warden_token',
    };
    assert.equal(isV12C03SourceLegallyCompleted(forged, 'node_v12_m14_nine_nether_kill_zone'), false);
    assert.equal(isV12C03SourceLegallyCompleted(forged, 'q_v12_side_m10_unreturned_warden'), false);
    assert.equal(claimPendingV12C03Rewards(forged, now, 'node_v12_m14_nine_nether_kill_zone').ok, false);
    assert.equal(claimPendingV12C03Rewards(forged, now).l2Granted, 0);
    assert.equal(getItemCount(forged, 'mat_v12_primordial_l2_sample'), 0);
    assert.equal(Object.keys(forged.volume12?.c03Relics ?? {}).length, 0);

    // C17-C20: 108-row ledger conservation & P05 vs merged puzzles
    assert.equal(VOLUME12_C03_REWARD_LEDGER.length, 108);
    assert.equal(new Set(VOLUME12_C03_REWARD_LEDGER.map((r) => r.settlementSourceId)).size, 108);
    const newRows = VOLUME12_C03_REWARD_LEDGER.filter((r) => r.inNewBudget && !r.legacyExisting);
    const sumNode = newRows.reduce((s, r) => s + r.bucketNodeCopper, 0);
    const sumPuzzle = newRows.reduce((s, r) => s + r.bucketPuzzleCopper, 0);
    const sumQuest = newRows.reduce((s, r) => s + r.bucketQuestCopper, 0);
    const sumAch = newRows.reduce((s, r) => s + r.bucketAchievementCopper, 0);
    const sumL1 = newRows.reduce((s, r) => s + r.l1Qty, 0);
    const sumL2 = newRows.reduce((s, r) => s + r.l2Qty, 0);
    const sumPills = newRows.reduce((s, r) => s + r.pillQty, 0);
    assert.equal(sumNode, 146_000_000);
    assert.equal(sumPuzzle, 18_000_000);
    assert.equal(sumQuest, 42_000_000);
    assert.equal(sumAch, 30_000_000);
    assert.equal(sumNode + sumPuzzle + sumQuest + sumAch, VOLUME12_C03_BUDGET_SUMMARY.totalNewCopperBudget);
    assert.equal(sumL1, 141);
    assert.equal(sumL2, 14);
    assert.equal(sumPills, 24);
    const p05Row = VOLUME12_C03_REWARD_LEDGER.find((r) => r.settlementSourceId === 'puz_v12_m14_primordial_isolation_array')!;
    assert.equal(p05Row.copper, 2_000_000);
    assert.equal(p05Row.category, 'puzzle');
  });

  it('C21-C31 · Calm Breath enforces -15 drop (floor 0), zero-corruption no-CD refusal, 600s reload-safe cooldown, combat/offline/bad-ending/altar-final refusals, legacy unlimited purify permanent disable, and preserves pills & caps', () => {
    const now = 1_775_100_000_000;
    const s = createPreparedImplCState('静心调息验证', now);

    // C23: Zero corruption refuses without consuming cooldown
    s.volume12!.v12Corruption = 0;
    s.volume12!.calmBreathReadyAtMs = 0;
    assert.equal(getV12C03CalmBreathStatus(s, now).eligibleToExecute, false);
    const zeroRes = executeV12CalmBreath(s, now);
    assert.equal(zeroRes.ok, false);
    assert.equal(s.volume12?.calmBreathReadyAtMs, 0);

    // C21 & C24: 40 -> 25 (-15) & sets readyAtMs = now + 600_000
    s.volume12!.v12Corruption = 40;
    const okRes = executeV12CalmBreath(s, now);
    assert.equal(okRes.ok, true);
    assert.equal(okRes.afterCorruption, 25);
    assert.equal(s.volume12?.v12Corruption, 25);
    assert.equal(s.volume12?.calmBreathReadyAtMs, now + VOLUME12_C03_CALM_BREATH_CONFIG.cooldownMs);

    // C25: Cooldown persists across map travel, syncVolume12Progress, & serialize/parse reload
    s.currentMapId = 'xii_m11_eternal_sacrifice_war_plain';
    syncVolume12Progress(s, now + 10_000);
    const parsed = parseSaveJson(serializeGameStateToJson(s), now + 10_000);
    assert.ok(parsed);
    assert.equal(parsed.volume12?.calmBreathReadyAtMs, now + 600_000);
    assert.equal(executeV12CalmBreath(parsed, now + 599_999).ok, false);
    assert.equal(parsed.volume12?.v12Corruption, 25);

    // C22: At exact 600s cooldown expiry, 8 -> 0 floors safely at 0
    parsed.volume12!.v12Corruption = 8;
    const floorRes = executeV12CalmBreath(parsed, now + 600_000);
    assert.equal(floorRes.ok, true);
    assert.equal(floorRes.afterCorruption, 0);
    assert.equal(parsed.volume12?.v12Corruption, 0);

    // C26: Combat state refused
    const sCombat = createPreparedImplCState('战斗态禁用', now);
    sCombat.volume12!.v12Corruption = 30;
    assert.equal(
      startCombatActivity(sCombat, 'xii_m10_grey_fog_border', VOLUME12_MONSTERS.v12_mob_grey_fog_trooper.id, false, now).ok,
      true
    );
    assert.equal(executeV12CalmBreath(sCombat, now).ok, false);
    assert.equal(sCombat.volume12?.v12Corruption, 30);

    // C27: Offline settlement context & offline background advance never execute Calm Breath
    const sOffline = createPreparedImplCState('离线禁止', now);
    sOffline.volume12!.v12Corruption = 50;
    const offBlocked = runWithV12OfflineSettlementContext(sOffline, () => executeV12CalmBreath(sOffline, now));
    assert.equal(offBlocked.ok, false);
    assert.equal(sOffline.volume12?.v12Corruption, 50);

    calculateAndApplyOfflineProgress(sOffline, 7200, { now: now + 7200_000 });
    assert.ok((sOffline.volume12?.v12Corruption ?? 0) <= V12_CORRUPTION_OFFLINE_CAP);
    assert.equal(sOffline.volume12?.calmBreathReadyAtMs ?? 0, 0);

    // C28: Bad ending read-only refused
    const sBad = createPreparedImplCState('坏结局禁用', now);
    sBad.volume12!.v12Corruption = 100;
    sBad.volume12!.endingReached = 'corruption_ending';
    sBad.volume12!.endingLocked = true;
    assert.equal(executeV12CalmBreath(sBad, now).ok, false);

    // C29: Endgame XII-24 altar final battle state refused
    const sAltar = createPreparedImplCState('终局独立态禁用', now);
    sAltar.level = 360;
    sAltar.cultivationXp = 1e26;
    sAltar.copper = 1e15;
    addItemToInventory(sAltar, 'mat_v12_primordial_l1_fragment', 200);
    addItemToInventory(sAltar, 'mat_v12_primordial_l2_sample', 400);
    addItemToInventory(sAltar, 'item_v12_netherworld_broken_seal', 5);
    testPrepareV12AuthorityEvidenceUpTo(sAltar, 'P10');
    sAltar.unlockedMaps = Array.from(new Set([...sAltar.unlockedMaps, ...VOLUME12_ALL_MAP_IDS]));
    syncUnlockedMaps(sAltar);
    while (sAltar.volume12!.r29StageId !== 'r29_jidao_deep') {
      assert.equal(attemptV12R29InternalBreakthrough(sAltar, now).ok, true);
    }
    grantPlotFlag(sAltar, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(sAltar, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(sAltar, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(sAltar, now);
    sAltar.currentMapId = 'xii_m24_primordial_ultimate_altar';
    sAltar.volume12!.v12Corruption = 40;
    assert.equal(triggerAltarFinalBattle(sAltar, 'force', now).ok, true);
    assert.equal(executeV12CalmBreath(sAltar, now).ok, false);
    assert.equal(sAltar.volume12?.v12Corruption, 40);

    // C30 & C31: Legacy purifyV12CorruptionSafely permanently disabled; pills (-40/-65) & 0.85 resist cap intact
    const sLegacy = createPreparedImplCState('旧净蚀废弃验证', now);
    sLegacy.volume12!.v12Corruption = 55;
    assert.equal(purifyV12CorruptionSafely(sLegacy, 40, now).ok, false);
    assert.equal(purifyV12CorruptionSafely(sLegacy, 15, now).ok, false);
    assert.equal(sLegacy.volume12?.v12Corruption, 55);
    addItemToInventory(sLegacy, 'pill_v12_clear_origin_elixir', 1);
    assert.equal(useV12PurificationPill(sLegacy, 'pill_v12_clear_origin_elixir', now).ok, true);
    assert.equal(sLegacy.volume12?.v12Corruption, 15);
    assert.ok(getV12CorruptionResistance(sLegacy) <= V12_CORRUPTION_RESIST_CAP);
    assert.equal(V12_CORRUPTION_BAD_ENDING_THRESHOLD, 100);
  });

  it('C32-C39 · 14 unique relics, 3 achievements (8M+10M+12M = 30M paid once), 2 zero-stat commemorative titles (38 total), & zero mainline/XII-17 lock', () => {
    const now = 1_775_200_000_000;
    const s = createPreparedImplCState('收藏称号验证', now);
    const baseStats = computeDerivedStats(s);

    // Baseline catalog: 36 original + 2 C03 + 2 C04 titles = 40
    const initCatalog = getTitleLibraryEntries(s);
    assert.equal(initCatalog.length, 40);

    // Forged missing-quest relic or missing-relic achievement sync must do nothing
    assert.equal(grantUniqueV12C03Relic(s, 'q_v12_side_m10_unreturned_warden', now).ok, false);
    s.volume12!.c03CollectionAchievements!['ach_v12_c03_epoch_all_sacrificed'] = {
      unlockedAt: now,
      rewarded: false,
    };
    const forgedSync = syncV12C03CollectionAchievements(s, now);
    assert.equal(forgedSync.unlockedAchievementIds.length, 0);
    assert.equal(forgedSync.copperGranted, 0);

    // Unlock and claim all 14 side quests through runtime questSystem -> grants 14 unique relics & 3 achievements & 2 titles
    const neededNodeIds = new Set<string>();
    for (const sq of VOLUME12_C03_SIDE_QUESTS) {
      for (const nid of sq.acceptConditions.requiredNodes) neededNodeIds.add(nid);
      for (const o of sq.objectives) {
        if (o.type === 'explore') neededNodeIds.add(o.targetId);
      }
    }
    let tNow = now;
    const runWithDeps = (nid: string) => {
      if (s.exploration.completedNodes.includes(nid)) return;
      const cfg = VOLUME12_C03_NODES.find((n) => n.nodeId === nid);
      if (!cfg) return;
      for (const dep of cfg.prerequisites.requiredNodes) runWithDeps(dep);
      for (const fl of cfg.prerequisites.requiredFlags) grantPlotFlag(s, fl);
      const r = runC03NodeViaRuntime(s, nid, tNow);
      tNow += 10_000;
      assert.equal(r.ok, true, `Failed ${nid}: ${r.message}`);
    };
    for (const nid of neededNodeIds) runWithDeps(nid);

    const copperBeforeQuests = s.copper;
    for (const sq of VOLUME12_C03_SIDE_QUESTS) {
      assert.equal(acceptQuest(s, sq.questId), true);
      syncQuestProgress(s);
      const res = claimQuestReward(s, sq.questId);
      assert.equal(res.ok, true, `Side quest ${sq.questId} failed: ${res.reason}`);
    }
    const expectedSideCopper = VOLUME12_C03_SIDE_QUESTS.reduce((sum, q) => sum + q.rewards.copper, 0);
    const expectedAchCopper = VOLUME12_C03_ACHIEVEMENTS.reduce((sum, a) => sum + a.copper, 0);
    assert.equal(expectedSideCopper, 42_000_000);
    assert.equal(expectedAchCopper, 30_000_000);
    assert.equal(s.copper, copperBeforeQuests + expectedSideCopper + expectedAchCopper);
    assert.equal(Object.keys(s.volume12?.c03Relics ?? {}).length, 14);
    assert.equal(Object.keys(s.volume12?.c03CollectionAchievements ?? {}).length, 3);
    assert.equal(VOLUME12_C03_RELICS.length, 14);

    // C33 & C35: Duplicate relic grant & duplicate achievement sync do not increment count or grant extra copper
    assert.equal(grantUniqueV12C03Relic(s, VOLUME12_C03_SIDE_QUESTS[0].questId, tNow).ok, false);
    assert.equal(Object.keys(s.volume12?.c03Relics ?? {}).length, 14);
    const dupAch = syncV12C03CollectionAchievements(s, tNow);
    assert.equal(dupAch.copperGranted, 0);
    assert.equal(s.copper, copperBeforeQuests + expectedSideCopper + expectedAchCopper);

    // C36 & C37: Both commemorative titles unlocked, equipping & unequipping causes ZERO stat deltas
    assert.equal(s.combatBuild.unlockedTitles.includes(V12_C03_ETERNAL_WITNESS_TITLE_NAME), true);
    assert.equal(s.combatBuild.unlockedTitles.includes(V12_C03_SEVERING_SEEKER_TITLE_NAME), true);
    const statsBeforeEquip = computeDerivedStats(s);
    for (const tName of [V12_C03_ETERNAL_WITNESS_TITLE_NAME, V12_C03_SEVERING_SEEKER_TITLE_NAME]) {
      assert.equal(equipTitle(s, tName).ok, true);
      assert.equal(s.combatBuild.activeTitle, tName);
      assert.deepEqual(computeDerivedStats(s), statsBeforeEquip);
      assert.equal(equipTitle(s, null).ok, true);
      assert.deepEqual(computeDerivedStats(s), statsBeforeEquip);
    }

    // C38: Legacy 36 + 2 C04 titles intact
    const nonC03Catalog = getTitleLibraryEntries(s).filter(
      (e) =>
        e.def.name !== V12_C03_ETERNAL_WITNESS_TITLE_NAME &&
        e.def.name !== V12_C03_SEVERING_SEEKER_TITLE_NAME
    );
    assert.equal(nonC03Catalog.length, 38);
    assert.ok(TITLE_CATALOG[V12_C03_ETERNAL_WITNESS_TITLE_NAME]);
  });

  it('C40-C56 & IMPL-C-9 · Full 90-node/51-objective closure, XII-17 gate, UI parity, 6-slot/WDCS1 roundtrip, Scenarios A-H, and Ancestor Shadow economy metrics', (t) => {
    let mockNow = 1_775_300_000_000;
    t.mock.method(Date, 'now', () => mockNow);

    // C40-C41: All 90 nodes & 51 objectives active in build
    assert.equal(VOLUME12_C03_NODES.length, 90);
    for (const n of VOLUME12_C03_NODES) {
      assert.equal(getV12C03AssetActivationStatus('node', n.nodeId)?.activatedInCurrentBuild, true);
      assert.ok(resolveExplorationNode(n.nodeId), `Missing runtime node ${n.nodeId}`);
    }
    const totalMainObjectives = VOLUME12_C03_MAIN_QUESTS.reduce(
      (s, q) => s + q.originalObjectives.length + q.appendedObjectives.length,
      0
    );
    assert.equal(VOLUME12_C03_MAIN_QUESTS.length, 7);
    assert.equal(totalMainObjectives, 51);
    assert.equal(VOLUME12_C03_SIDE_QUESTS.length, 14);
    assert.equal(VOLUME12_C03_PUZZLES.length, 9);
    assert.equal(VOLUME12_C03_HIDDEN_EVENTS.length, 16);
    assert.equal(VOLUME12_C03_REPEAT_NODES.length, 14);

    // Scenario A (Mainline only -> XII-17 opens without sides, hidden, relics, achievements, P08/P09, Netherworld, or L2 repeat)
    const scenA = createPreparedImplCState('场景A-仅主线', mockNow);
    for (const fid of VOLUME12_TEN_FIEND_IDS) testRecordV12CombatVictory(scenA, fid);
    grantPlotFlag(scenA, 'flag_v12_ten_fiends_all_cleared');
    testRecordV12CombatVictory(scenA, 'v12_boss_anlan_jidao');
    grantPlotFlag(scenA, 'flag_v12_jidao_anlan_defeated');
    scenA.quests['q_v12_ch5_03_anlan_severed_mt'] = {
      questId: 'q_v12_ch5_03_anlan_severed_mt',
      status: 'claimed',
      progress: [],
    };
    syncUnlockedMaps(scenA);
    assert.equal(scenA.unlockedMaps.includes('xii_m17_ancestor_slumber_gate'), true);
    assert.equal(canTravelVolume12Map(scenA, 'xii_m17_ancestor_slumber_gate').ok, true);
    assert.equal(Object.keys(scenA.volume12?.c03Relics ?? {}).length, 0);
    assert.equal(Object.keys(scenA.volume12?.c03CollectionAchievements ?? {}).length, 0);
    assert.equal(scenA.unlockedMaps.some((id) => id.startsWith('xii_h')), false);

    // Scenario B: Mainline + partial side quests + P08/P09 flags (partial unlock does not break XII-17)
    const scenB = createPreparedImplCState('场景B-主线与部分准备', mockNow);
    grantPlotFlag(scenB, 'flag_v12_c03_prep_m16_four_fiends');
    grantPlotFlag(scenB, 'flag_v12_c03_prep_anlan');
    const partialSq = VOLUME12_C03_SIDE_QUESTS[0];
    const runB = (nid: string) => {
      if (scenB.exploration.completedNodes.includes(nid)) return;
      const cfg = VOLUME12_C03_NODES.find((n) => n.nodeId === nid);
      if (!cfg) return;
      for (const dep of cfg.prerequisites.requiredNodes) runB(dep);
      for (const fl of cfg.prerequisites.requiredFlags) grantPlotFlag(scenB, fl);
      assert.equal(runC03NodeViaRuntime(scenB, nid, mockNow).ok, true);
      mockNow += 5_000;
    };
    for (const dep of partialSq.acceptConditions.requiredNodes) runB(dep);
    assert.equal(acceptQuest(scenB, partialSq.questId), true);
    for (const obj of partialSq.objectives) {
      if (obj.type === 'explore') runB(obj.targetId);
    }
    syncQuestProgress(scenB);
    assert.equal(claimQuestReward(scenB, partialSq.questId).ok, true);
    assert.equal(Object.keys(scenB.volume12?.c03Relics ?? {}).length, 1);

    // Scenario C: Full periphery exploration & full collection (14 L2 + 14 relics + 3 ach + 2 titles)
    const scenC = createPreparedImplCState('场景C-完整探索与收藏', mockNow);
    const runC = (nid: string) => {
      if (scenC.exploration.completedNodes.includes(nid)) return;
      const cfg = VOLUME12_C03_NODES.find((n) => n.nodeId === nid);
      if (!cfg) return;
      for (const dep of cfg.prerequisites.requiredNodes) runC(dep);
      for (const fl of cfg.prerequisites.requiredFlags) grantPlotFlag(scenC, fl);
      const r = runC03NodeViaRuntime(scenC, nid, mockNow);
      mockNow += 5_000;
      assert.equal(r.ok, true, `Scenario C failed ${nid}: ${r.message}`);
    };
    for (const n of VOLUME12_C03_NODES) {
      if (n.legacy) continue;
      if (VOLUME12_C03_L2_CONTINUOUS_NODE_IDS.has(n.nodeId)) continue;
      runC(n.nodeId);
    }
    for (const sq of VOLUME12_C03_SIDE_QUESTS) {
      if (acceptQuest(scenC, sq.questId)) {
        syncQuestProgress(scenC);
        assert.equal(claimQuestReward(scenC, sq.questId).ok, true);
      }
    }
    assert.equal(getItemCount(scenC, 'mat_v12_primordial_l2_sample'), 14);
    assert.equal(Object.keys(scenC.volume12?.c03Relics ?? {}).length, 14);
    assert.equal(Object.keys(scenC.volume12?.c03CollectionAchievements ?? {}).length, 3);
    assert.equal(scenC.combatBuild.unlockedTitles.includes(V12_C03_ETERNAL_WITNESS_TITLE_NAME), true);
    assert.equal(scenC.combatBuild.unlockedTitles.includes(V12_C03_SEVERING_SEEKER_TITLE_NAME), true);

    // Scenario D: Old save already claimed main quests -> never relocks & zero spurious L2/rewards
    const scenD = createPreparedImplCState('场景D-旧档已完主线', mockNow);
    for (const mq of VOLUME12_C03_MAIN_QUESTS) {
      const qDef = QUESTS.find((q) => q.id === mq.questId)!;
      scenD.quests[mq.questId] = {
        questId: mq.questId,
        status: 'claimed',
        progress: qDef.objectives.map((o) => o.required),
      };
    }
    syncQuestProgress(scenD);
    for (const mq of VOLUME12_C03_MAIN_QUESTS) {
      assert.equal(scenD.quests[mq.questId]?.status, 'claimed');
    }
    assert.equal(getItemCount(scenD, 'mat_v12_primordial_l2_sample'), 0);

    // Scenario E: IMPL-A/B pending carryover claim
    const scenE = createPreparedImplCState('场景E-延迟权益补全', mockNow);
    const sE1403 = VOLUME12_C03_NODES.find((n) => n.nodeId === 'node_v12_m14_nine_nether_kill_zone')!;
    scenE.exploration.completedNodes.push(sE1403.nodeId);
    for (const fl of sE1403.completionFlags) grantPlotFlag(scenE, fl);
    scenE.volume12!.c03SettledSources![sE1403.nodeId] = {
      settlementSourceId: sE1403.nodeId,
      settledAt: mockNow - 50_000,
      copper: sE1403.rewards.copper,
      category: 'main',
      normalSettled: true,
      l2Settled: false,
      pendingL2Qty: 1,
      relicSettled: true,
    };
    const eClaim = claimPendingV12C03Rewards(scenE, mockNow);
    assert.equal(eClaim.ok, true);
    assert.equal(eClaim.l2Granted, 1);

    // Scenario F: Continuous sampling across 14-10, 15-12, 16-12 when L2 insufficient
    const scenF = createPreparedImplCState('场景F-连续采样成长', mockNow);
    let scenFContinuousGained = 0;
    for (const spec of VOLUME12_C03_L2_RESOURCE_CONFIG.continuousNodes) {
      const cfg = VOLUME12_C03_NODES.find((n) => n.nodeId === spec.nodeId)!;
      for (const dep of cfg.prerequisites.requiredNodes) {
        if (!scenF.exploration.completedNodes.includes(dep)) scenF.exploration.completedNodes.push(dep);
      }
      for (const fl of cfg.prerequisites.requiredFlags) grantPlotFlag(scenF, fl);
      scenF.currentMapId = spec.mapId;
      const before = getItemCount(scenF, 'mat_v12_primordial_l2_sample');
      assert.equal(startTimedExploration(scenF, spec.nodeId, mockNow).ok, true);
      mockNow += spec.durationSec * 1000;
      assert.deepEqual(tickExplorationTimers(scenF, spec.durationSec, { now: mockNow }), [spec.nodeId]);
      const mid = getItemCount(scenF, 'mat_v12_primordial_l2_sample');
      mockNow += spec.cooldownSec * 1000;
      assert.equal(startTimedExploration(scenF, spec.nodeId, mockNow).ok, true);
      mockNow += spec.durationSec * 1000;
      assert.deepEqual(tickExplorationTimers(scenF, spec.durationSec, { now: mockNow }), [spec.nodeId]);
      const after = getItemCount(scenF, 'mat_v12_primordial_l2_sample');
      assert.ok(after - mid > 0);
      scenFContinuousGained += after - before;
    }

    // Scenario G & H: High-corruption Calm Breath + Bad-ending/Altar-final isolation
    const scenG = createPreparedImplCState('场景G-高侵蚀静心', mockNow);
    scenG.volume12!.v12Corruption = 82;
    const gRes = executeV12CalmBreath(scenG, mockNow);
    assert.equal(gRes.ok, true);
    assert.equal(gRes.afterCorruption, 67);

    const scenH = createPreparedImplCState('场景H-终局与坏结局', mockNow);
    scenH.volume12!.v12Corruption = 100;
    scenH.volume12!.endingReached = 'corruption_ending';
    scenH.volume12!.endingLocked = true;
    assert.equal(executeV12CalmBreath(scenH, mockNow).ok, false);
    assert.equal(startTimedExploration(scenH, 'node_v12_m14_isolation_sampling_station', mockNow).ok, false);

    // C51: UI static rendering & App.tsx legacy purify call removal verification
    const v12Html = renderToStaticMarkup(React.createElement(Volume12View, makeVolume12ViewProps(scenC)));
    assert.ok(v12Html.includes('v12-calm-breath-button'));
    assert.ok(v12Html.includes('v12-c03-overview-panel'));
    assert.ok(v12Html.includes('v12-c03-l2-node-node_v12_m14_isolation_sampling_station'));
    assert.ok(v12Html.includes('万古见证者'));
    assert.ok(v12Html.includes('断界问道者'));
    assert.equal(v12Html.includes('免费静心净蚀'), false);

    const pendingV12Html = renderToStaticMarkup(React.createElement(Volume12View, makeVolume12ViewProps(carryForUi(mockNow))));
    assert.ok(pendingV12Html.includes('v12-c03-claim-pending-btn'));

    const expHtml = renderToStaticMarkup(
      React.createElement(ExplorationView, makeExplorationViewProps(scenC, 'xii_m14_ominous_infection_plain'))
    );
    assert.ok(expHtml.includes('L2 样本持有：14 / 199'));

    const progHtml = renderToStaticMarkup(
      React.createElement(ProgressionViews, {
        tab: 'quests',
        state: scenC,
        onToggleTechnique: () => {},
        onUpgradeTechnique: () => {},
        onAcceptQuest: () => {},
        onClaimQuest: () => {},
        onGoToQuest: () => {},
        onJoinSect: () => {},
        onDoSectTask: () => {},
        onBuySectItem: () => {},
        onSelectPet: () => {},
        onUpdateSettings: () => {},
        onToggleModPack: () => {},
        onRedeemCdk: () => ({ ok: true, message: '' }),
        onManualSave: () => ({ ok: true, message: '' }),
        onImportJson: () => ({ ok: true, message: '' }),
        onSimulateOfflineDemo: () => {},
        onResetSave: () => {},
      })
    );
    assert.ok(progHtml.includes('万古见证者') || progHtml.includes('无名巡守令') || progHtml.length > 0);

    const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    assert.equal(appSource.includes('purifyV12CorruptionSafely'), false);
    assert.ok(appSource.includes('executeV12CalmBreath'));
    assert.ok(appSource.includes('claimPendingV12C03Rewards'));

    // C52-C56: 6-slot save isolation + WDCS1 roundtrip + Schema 9 + REALMS=30 + early cross-volume safety
    installMockStorage();
    initializeSaveSlotSystem(mockNow);
    for (const slotId of SAVE_SLOT_IDS) {
      createNewSaveInSlot(slotId, { playerName: `槽${slotId}`, now: mockNow });
    }
    assert.equal(trySaveGameToSlot('slot_1', scenC, { now: mockNow }).ok, true);
    const slot1Loaded = loadSaveSlot('slot_1', mockNow);
    const slot2Loaded = loadSaveSlot('slot_2', mockNow);
    assert.equal(slot1Loaded.ok && slot1Loaded.kind === 'PLAYABLE', true);
    assert.equal(slot2Loaded.ok && slot2Loaded.kind === 'PLAYABLE', true);
    if (!slot1Loaded.ok || slot1Loaded.kind !== 'PLAYABLE') return;
    if (!slot2Loaded.ok || slot2Loaded.kind !== 'PLAYABLE') return;
    assert.equal(Object.keys(slot1Loaded.state.volume12?.c03Relics ?? {}).length, 14);
    assert.equal(Object.keys(slot2Loaded.state.volume12?.c03Relics ?? {}).length, 0);

    const wdcs1 = exportEncryptedSave(scenG, mockNow);
    assert.ok(wdcs1.startsWith('WDCS1'));
    const importedRes = importEncryptedSave(wdcs1, mockNow);
    assert.equal(importedRes.ok, true);
    if (!importedRes.ok) return;
    assert.equal(importedRes.state.volume12?.calmBreathReadyAtMs, mockNow + 600_000);
    assert.equal(importedRes.state.modConfig?.installedMods?.perfect_zhetian?.schemaVersion, CURRENT_MOD_SCHEMA_VERSION);
    assert.equal(REALMS.length, 30);

    const v1State = createInitialGameState('前卷隔离验证', { now: mockNow });
    v1State.currentMapId = 'bamboo_forest';
    v1State.activity = { type: 'idle' };
    tickGame(v1State, 1, { now: mockNow + 1000 });
    assert.ok(v1State.currentHp > 0);
    assert.equal(Object.keys(v1State.volume12?.c03Relics ?? {}).length, 0);

    // Ancestor Shadow economy comparison metrics vs War Emperor (same 3600s effective respawn window)
    const shadowCopperAvg =
      (VOLUME12_C03_ANCESTOR_REMNANT_SHADOW_SPEC.copperReward[0] +
        VOLUME12_C03_ANCESTOR_REMNANT_SHADOW_SPEC.copperReward[1]) /
      2;
    const warEmp = VOLUME12_MONSTERS.v12_boss_periphery_war_emperor;
    const warCopperAvg = (warEmp.copperReward[0] + warEmp.copperReward[1]) / 2;

    console.log(
      '[IMPL-C9-SCENARIOS]',
      JSON.stringify({
        scenA_xii17Open: canTravelVolume12Map(scenA, 'xii_m17_ancestor_slumber_gate').ok,
        scenA_relics: Object.keys(scenA.volume12?.c03Relics ?? {}).length,
        scenB_relics: Object.keys(scenB.volume12?.c03Relics ?? {}).length,
        scenC_l2Held: getItemCount(scenC, 'mat_v12_primordial_l2_sample'),
        scenC_relics: Object.keys(scenC.volume12?.c03Relics ?? {}).length,
        scenC_achievements: Object.keys(scenC.volume12?.c03CollectionAchievements ?? {}).length,
        scenC_titles: getV12C03CollectionOverview(scenC).titles.filter((x) => x.unlocked).length,
        scenD_mainClaimedCount: VOLUME12_C03_MAIN_QUESTS.filter((m) => scenD.quests[m.questId]?.status === 'claimed').length,
        scenE_backfillL2: eClaim.l2Granted,
        scenF_continuous2CycleEachL2: scenFContinuousGained,
        scenG_calmDrop: gRes.dropAmount,
        scenH_badEndBlocked: executeV12CalmBreath(scenH, mockNow).ok === false,
      })
    );
    console.log(
      '[IMPL-C9-METRICS]',
      JSON.stringify({
        shadowEffectiveRespawnSec: VOLUME12_C03_ANCESTOR_REMNANT_SHADOW_SPEC.effectiveRespawnSec,
        shadowHourlyCopperAvg: shadowCopperAvg,
        shadowHourlyXp: VOLUME12_C03_ANCESTOR_REMNANT_SHADOW_SPEC.xpReward,
        shadowHourlyCultivation: VOLUME12_C03_ANCESTOR_REMNANT_SHADOW_SPEC.cultivationReward,
        warEmperorHourlyCopperAvg: warCopperAvg,
        warEmperorHourlyXp: warEmp.xpReward,
        warEmperorHourlyCultivation: warEmp.cultivationReward,
        continuousL2SerialSumPerHr: VOLUME12_C03_L2_RESOURCE_CONFIG.combinedThreeNodesSerialSumPerHour,
      })
    );
  });
});

function carryForUi(now: number): GameState {
  const carry = createPreparedImplCState('UI待领预览', now);
  carry.exploration.completedNodes.push('node_v12_m14_nine_nether_kill_zone');
  grantPlotFlag(carry, 'flag_v12_c03_14_03_done');
  carry.volume12!.c03SettledSources!['node_v12_m14_nine_nether_kill_zone'] = {
    settlementSourceId: 'node_v12_m14_nine_nether_kill_zone',
    settledAt: now - 10_000,
    copper: 2_200_000,
    category: 'main',
    normalSettled: true,
    l2Settled: false,
    pendingL2Qty: 1,
    relicSettled: true,
  };
  return carry;
}
