import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { REALMS } from './data/realms';
import { MAPS } from './data/maps';
import { ITEMS } from './data/items';
import { VOLUME12_ALTAR_FINAL_MAP_ID, VOLUME12_MAPS } from './data/volume12WorldData';
import {
  V12_C06_MAIN_QUEST_MAP,
  V12_C06_MAP_IDS,
  V12_C06_NODE_MAP,
  V12_C06_PURIFICATION_ZONE_IDS,
  V12_C06_SIDE_QUEST_MAP,
  VOLUME12_C06_MAPS,
  VOLUME12_C06_MATERIALS,
  VOLUME12_C06_RUNTIME_NODES,
  VOLUME12_C06_RUNTIME_PUZZLES,
  getV12C06ExplorationNodes,
  getV12C06MainQuests,
  getV12C06Puzzles,
  getV12C06SideQuests,
  getV12C06UnifiedRewardRegistry,
} from './data/volume12Content06FrozenData';
import {
  V12_C06_MODULE_WIRING,
  hasVerifiedV12C06TrueEndingEligibility,
  reconcileV12C06SaveNormalization,
  resolveV12C06ModuleAccess,
  sanitizeV12C06State,
} from './systems/volume12Content06State';
import {
  V12_C06_INVENTORY_SLOT_CAP,
  V12_C06_UNIFIED_REWARD_REGISTRY,
  acceptV12C06Quest,
  completeV12C06ExplorationNode,
  completeV12C06Quest,
  discoverV12C06HiddenNode,
  evaluateV12C06MapAccess,
  evaluateV12C06QuestStatus,
  getV12C06MapsOverview,
  getV12C06RepeatNodeCooldownRemainingSec,
  getV12C06RewardBudgetPartition,
  getV12C06StoryOverview,
  settleV12C06UnifiedRewardSource,
  startV12C06ExplorationNode,
  submitV12C06PuzzleStageAnswer,
  travelToV12C06Map,
} from './systems/volume12Content06System';
import {
  getEffectiveMapExplorationNodes,
  getEffectiveMapPuzzles,
  resolveExplorationNode,
  resolveExplorationPuzzle,
} from './systems/explorationSystem';
import {
  attackAltarSourceNode,
  canTravelVolume12Map,
  ensureVolume12State,
  resolveVolume12Ending,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import { buildDPanelState, PANEL_NOW } from './testHelpers/volume12TerminalPanelFixture';
import { getItemCount } from './systems/inventorySystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  setActiveSlotSession,
  trySaveGameToSlot,
  type SaveSlotId,
} from './systems/saveSystem';
import { Volume12C06StoryPanel } from '../components/Volume12C06StoryPanel';
import type { GameState } from './types';

function enablePerfectZhetianMod(state: GameState) {
  state.modConfig = state.modConfig ?? { installedMods: {} };
  state.modConfig.installedMods = state.modConfig.installedMods ?? {};
  state.modConfig.installedMods.perfect_zhetian = {
    ...(state.modConfig.installedMods.perfect_zhetian ?? { id: 'perfect_zhetian', version: '1.0.0' }),
    enabled: true,
  };
}

const TEST_BASE_NOW = PANEL_NOW + 60_000;

function makeVerifiedTrueEndingState(now = TEST_BASE_NOW): GameState {
  const state = buildDPanelState('D3').state as GameState;
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const trig = triggerAltarFinalBattle(state, 'sages', PANEL_NOW + 1_000);
  assert.equal(trig.ok, true, `triggerAltarFinalBattle failed: ${trig.message}`);
  for (const idx of [0, 1, 2, 3] as const) {
    const atkRes = attackAltarSourceNode(state, idx, 5e30, PANEL_NOW + 2_000 + idx * 100);
    assert.equal(atkRes.ok, true, `attackAltarSourceNode(${idx}) failed: ${atkRes.message}`);
  }
  const bossId = 'v12_boss_plateau_consciousness';
  if (!state.defeatedBosses.includes(bossId)) state.defeatedBosses.push(bossId);
  state.codex = state.codex ?? { monsters: {}, items: {}, recipes: {} };
  state.codex.monsters[bossId] = Math.max(1, state.codex.monsters[bossId] ?? 0);
  state.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
  state.volume12!.altarFinalBattle.playerDeliveredFinalShatter = true;
  const endRes = resolveVolume12Ending(state, 'shatter_origin', PANEL_NOW + 8_000);
  assert.equal(endRes.ok, true, `resolveVolume12Ending failed: ${endRes.message}`);
  state.lastSavedAt = now;
  reconcileV12C06SaveNormalization(state);
  return state;
}

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: (idx: number) => Array.from(store.keys())[idx] ?? null,
    get length() {
      return store.size;
    },
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = mockStorage as unknown as Storage;
  return store;
}

// 1. WP-A01 / WP-A20: Global Boundaries, Registrations & Zero Collisions
test('WP-A01/A20: preserves REALMS=30, VOLUME12_MAPS=28, registers 9 C06 maps, 5 materials, 88 nodes, 8 puzzles, and keeps 10 future modules OFF', () => {
  assert.equal(REALMS.length, 30);
  assert.equal(Object.keys(VOLUME12_MAPS).length, 28);
  assert.equal(V12_C06_MAP_IDS.length, 9);
  assert.equal(Object.keys(VOLUME12_C06_MAPS).length, 9);

  for (const mapId of V12_C06_MAP_IDS) {
    assert.ok(MAPS[mapId], `MAPS[${mapId}] should exist`);
    assert.equal(MAPS[mapId].id, mapId);
    assert.equal(VOLUME12_MAPS[mapId], undefined, `VOLUME12_MAPS must not include ${mapId}`);
  }

  const materialIds = Object.keys(VOLUME12_C06_MATERIALS);
  assert.equal(materialIds.length, 5);
  for (const matId of materialIds) {
    assert.ok(ITEMS[matId], `ITEMS[${matId}] should exist`);
    assert.equal(ITEMS[matId].id, matId);
    assert.equal(ITEMS[matId].stackable, true);
  }

  // Module wiring guardrails: ONLY foundationAndSave and mapAndStory are true in IMPL-A
  assert.equal(V12_C06_MODULE_WIRING.foundationAndSave, true);
  assert.equal(V12_C06_MODULE_WIRING.mapAndStory, true);
  assert.equal(V12_C06_MODULE_WIRING.purificationIdle, false);
  assert.equal(V12_C06_MODULE_WIRING.purificationBattle, false);
  assert.equal(V12_C06_MODULE_WIRING.regionBoss, false);
  assert.equal(V12_C06_MODULE_WIRING.materialExchange, false);
  assert.equal(V12_C06_MODULE_WIRING.beyondPillCap, false);
  assert.equal(V12_C06_MODULE_WIRING.terminalEquipment, false);
  assert.equal(V12_C06_MODULE_WIRING.copperCoffinChallenge, false);
  assert.equal(V12_C06_MODULE_WIRING.threeEraInvestigation, false);
  assert.equal(V12_C06_MODULE_WIRING.achievementBackfill, false);
  assert.equal(V12_C06_MODULE_WIRING.ui, false);

  // Runtime explorationSystem adapters
  assert.equal(VOLUME12_C06_RUNTIME_NODES.length, 88);
  assert.equal(VOLUME12_C06_RUNTIME_PUZZLES.length, 8);
  const sampleNode = getV12C06ExplorationNodes()[0];
  assert.equal(resolveExplorationNode(sampleNode.nodeId)?.id, sampleNode.nodeId);
  assert.ok(getEffectiveMapExplorationNodes('map_v12_c06_ex01_ember_plains').length >= 11);
  const samplePuzzle = getV12C06Puzzles()[0];
  assert.equal(resolveExplorationPuzzle(samplePuzzle.puzzleId)?.id, samplePuzzle.puzzleId);
  assert.equal(
    getEffectiveMapPuzzles(samplePuzzle.mapId).some((p) => p.id === samplePuzzle.puzzleId),
    true
  );
});

// 2. WP-A02: C06-I0-A01 Hostile Payload Sanitization & Anti-Forgery
test('WP-A02 (C06-I0-A01): rejects hostile string/number/object truthy payloads and strips forged maps/permissions/rewards', () => {
  const z1 = V12_C06_PURIFICATION_ZONE_IDS[0];
  const z2 = V12_C06_PURIFICATION_ZONE_IDS[1];
  const hostileRaw: Record<string, unknown> = {
    schemaVersion: 999,
    entryUnlocked: 'false',
    unlockedMaps: [...V12_C06_MAP_IDS, 'fake_map_999'],
    visitedMaps: ['map_v12_c06_ex02_ruined_realms_sea', 'fake_map_999'],
    zoneAuth: {
      [z1]: { zoneAccess: 'false', zoneCombat: 'true', purificationIdleCert: 1, bossDefeatedRecord: 'yes' },
      [z2]: { zoneAccess: {}, zoneCombat: [], purificationIdleCert: 'yes', bossDefeatedRecord: 1 },
    },
    threeEraProofs: { past: 'false', present: 1, future: {}, convergence: true },
    threeEraStoryEvidence: { past: 'false', present: 1, future: true, convergence: 'true' },
    claimedC06OnceRewardIds: ['c06_coffin_t1_first', 'c06_boss_ember_aggregate_first', 'fake_reward'],
    copperCoffinProgress: { highestClearedTier: 4, weeklyMarksEarned: 999 },
    beyondPillUsage: { pill_v12_c06_beyond_1: 999 },
  };

  const sanitizedNoEnding = sanitizeV12C06State(hostileRaw, {
    hasVerifiedTrueEnding: false,
    defeatedBosses: [],
    unifiedClaimedEntitlementIds: [],
  });
  assert.deepEqual(sanitizedNoEnding.unlockedMaps, []);
  assert.equal(sanitizedNoEnding.zoneAuth[z1].zoneAccess, false);
  assert.equal(sanitizedNoEnding.zoneAuth[z1].zoneCombat, false);
  assert.equal(sanitizedNoEnding.zoneAuth[z1].purificationIdleCert, false);
  assert.equal(sanitizedNoEnding.zoneAuth[z1].bossDefeatedRecord, false);
  assert.equal(sanitizedNoEnding.zoneAuth[z2].zoneAccess, false);
  assert.equal(sanitizedNoEnding.threeEraProofs.past, false);
  assert.equal(sanitizedNoEnding.threeEraProofs.present, false);
  assert.equal(sanitizedNoEnding.threeEraProofs.future, false);
  assert.equal(sanitizedNoEnding.threeEraProofs.convergence, false);
  assert.equal(sanitizedNoEnding.threeEraStoryEvidence?.past, false);
  assert.equal(sanitizedNoEnding.threeEraStoryEvidence?.present, false);
  assert.equal(sanitizedNoEnding.threeEraStoryEvidence?.future, false);
  assert.deepEqual(sanitizedNoEnding.claimedC06OnceRewardIds, []);

  const sanitizedTrueEnding = sanitizeV12C06State(hostileRaw, {
    hasVerifiedTrueEnding: true,
    defeatedBosses: [],
    unifiedClaimedEntitlementIds: [],
  });
  assert.deepEqual(sanitizedTrueEnding.unlockedMaps, [
    'map_v12_c06_ex01_ember_plains',
    'map_v12_c06_exb01_copper_coffin_arena',
  ]);
  assert.equal(sanitizedTrueEnding.zoneAuth[z1].zoneAccess, true);
  assert.equal(sanitizedTrueEnding.zoneAuth[z2].zoneAccess, false);
  assert.deepEqual(sanitizedTrueEnding.claimedC06OnceRewardIds, []);
});

// 3. WP-A03: C06-I0-A02 True-Ending Eligibility Gate
test('WP-A03 (C06-I0-A02): enforces real shatter_origin true-ending evidence and blocks copperCoffinLordPrereqUnlocked bypass', () => {
  const valid = makeVerifiedTrueEndingState();
  assert.equal(hasVerifiedV12C06TrueEndingEligibility(valid).eligible, true);
  assert.equal(resolveV12C06ModuleAccess(valid, 'mapAndStory').operationAllowed, true);

  const bypassState = createInitialGameState('测试修士', { now: 1_780_000_000_000 });
  enablePerfectZhetianMod(bypassState);
  bypassState.realmIndex = 29;
  const v12Bypass = ensureVolume12State(bypassState);
  v12Bypass.copperCoffinLordPrereqUnlocked = true;
  assert.equal(hasVerifiedV12C06TrueEndingEligibility(bypassState).eligible, false);
  assert.equal(resolveV12C06ModuleAccess(bypassState, 'mapAndStory').operationAllowed, false);

  const sealState = makeVerifiedTrueEndingState();
  sealState.volume12!.endingReached = 'seal_darkness';
  assert.equal(hasVerifiedV12C06TrueEndingEligibility(sealState).eligible, false);

  const badState = makeVerifiedTrueEndingState();
  badState.volume12!.endingReached = 'corruption_ending';
  assert.equal(hasVerifiedV12C06TrueEndingEligibility(badState).eligible, false);

  const modOff = makeVerifiedTrueEndingState();
  modOff.modConfig!.installedMods.perfect_zhetian!.enabled = false;
  assert.equal(hasVerifiedV12C06TrueEndingEligibility(modOff).eligible, false);

  const flagOnly = createInitialGameState('测试修士', { now: 1_780_000_000_000 });
  enablePerfectZhetianMod(flagOnly);
  flagOnly.lore.plotFlags = ['flag_v12_ending_shatter_origin'];
  assert.equal(hasVerifiedV12C06TrueEndingEligibility(flagOnly).eligible, false);

  const noBoss = makeVerifiedTrueEndingState();
  noBoss.defeatedBosses = [];
  assert.equal(hasVerifiedV12C06TrueEndingEligibility(noBoss).eligible, false);

  const noAncestors = makeVerifiedTrueEndingState();
  noAncestors.volume12!.altarFinalBattle.ancestorsTerminated = false;
  assert.equal(hasVerifiedV12C06TrueEndingEligibility(noAncestors).eligible, false);
});

// 4. WP-A04: 9 Maps DAG, Natural Reachability & Travel
test('WP-A04: unlocks EX-01 & EX-B01 naturally, blocks EX-02..EX-08 on unwired IMPL-B prereqs, and wires canTravelVolume12Map', () => {
  const now = 1_780_000_000_000;
  const state = makeVerifiedTrueEndingState(now);
  const maps = getV12C06MapsOverview(state);
  assert.equal(maps.length, 9);

  const ex01 = evaluateV12C06MapAccess(state, 'map_v12_c06_ex01_ember_plains');
  const exb01 = evaluateV12C06MapAccess(state, 'map_v12_c06_exb01_copper_coffin_arena');
  const ex02 = evaluateV12C06MapAccess(state, 'map_v12_c06_ex02_ruined_realms_sea');
  const ex05 = evaluateV12C06MapAccess(state, 'map_v12_c06_ex05_wan_dao_origin_hall');
  const ex06 = evaluateV12C06MapAccess(state, 'map_v12_c06_ex06_past_burial_river');

  assert.equal(ex01.unlocked, true);
  assert.equal(exb01.unlocked, true);
  assert.equal(ex02.unlocked, false);
  assert.equal(ex02.blockedByUnwiredModule, true);
  assert.equal(ex05.unlocked, false);
  assert.equal(ex05.blockedByUnwiredModule, true);
  assert.equal(ex06.unlocked, false);
  assert.equal(ex06.blockedByUnwiredModule, true);

  assert.equal(canTravelVolume12Map(state, 'map_v12_c06_ex01_ember_plains', now).ok, true);
  assert.equal(canTravelVolume12Map(state, 'map_v12_c06_ex02_ruined_realms_sea', now).ok, false);

  const tr1 = travelToV12C06Map(state, 'map_v12_c06_ex01_ember_plains', now);
  assert.equal(tr1.ok, true);
  assert.equal(state.currentMapId, 'map_v12_c06_ex01_ember_plains');
  assert.ok(state.volume12?.c06?.visitedMaps?.includes('map_v12_c06_ex01_ember_plains'));

  const tr2 = travelToV12C06Map(state, 'map_v12_c06_ex02_ruined_realms_sea', now);
  assert.equal(tr2.ok, false);
  assert.equal(state.currentMapId, 'map_v12_c06_ex01_ember_plains');
});

// 5. WP-A05, A06, A07: 88 Exploration Nodes, Hidden Discovery, Repeat + _first + Cooldown + Clock Rollback + Single Activity Slot
test('WP-A05/A06/A07: validates 88 nodes (32/24/16/16), single activity slot, hidden discovery, repeat _first + cooldown + clock rollback', () => {
  const allNodes = getV12C06ExplorationNodes();
  assert.equal(allNodes.length, 88);
  assert.equal(allNodes.filter((n) => n.nodeCategory === 'main').length, 32);
  assert.equal(allNodes.filter((n) => n.nodeCategory === 'side').length, 24);
  assert.equal(allNodes.filter((n) => n.nodeCategory === 'hidden').length, 16);
  assert.equal(allNodes.filter((n) => n.nodeCategory === 'repeat').length, 16);

  const t0 = TEST_BASE_NOW;
  const state = makeVerifiedTrueEndingState(t0);
  travelToV12C06Map(state, 'map_v12_c06_ex01_ember_plains', t0);

  const ex01Nodes = allNodes.filter((n) => n.mapCode === 'EX-01');
  const mainNodes = ex01Nodes.filter((n) => n.nodeCategory === 'main');
  const mainNode = mainNodes[0];
  const sideNode = ex01Nodes.find((n) => n.nodeCategory === 'side')!;
  const hiddenNode = ex01Nodes.find((n) => n.nodeCategory === 'hidden')!;
  const repeatNode = ex01Nodes.find((n) => n.nodeCategory === 'repeat')!;

  // Hidden node cannot start before discovery (and cannot be discovered before its prereq main node is done)
  assert.equal(startV12C06ExplorationNode(state, hiddenNode.nodeId, t0).ok, false);

  // Single activity slot occupancy
  const startMain = startV12C06ExplorationNode(state, mainNode.nodeId, t0);
  assert.equal(startMain.ok, true);
  assert.equal(state.activity.type, 'exploration');
  assert.equal(startV12C06ExplorationNode(state, sideNode.nodeId, t0 + 1_000).ok, false);

  // Complete first main node
  const unitsBefore = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  let ts = t0 + mainNode.durationSec * 1000 + 1_000;
  const compMain = completeV12C06ExplorationNode(state, mainNode.nodeId, ts);
  assert.equal(compMain.ok, true);
  assert.equal(compMain.isFirstCompletion, true);
  assert.equal(state.activity.type, 'idle');
  assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits - unitsBefore, 3_000);

  // Re-running once-only main node MUST FAIL
  assert.equal(startV12C06ExplorationNode(state, mainNode.nodeId, ts + 1_000).ok, false);

  // Complete any prerequisite nodes required by hiddenNode
  let expectedDelta = 3_000;
  for (const pre of hiddenNode.legalPrerequisites) {
    if (pre.startsWith('node_complete:')) {
      const reqId = pre.slice('node_complete:'.length);
      if (!state.volume12!.c06!.completedExploreNodes?.includes(reqId)) {
        const reqDef = V12_C06_NODE_MAP[reqId];
        ts += 1_000;
        assert.equal(startV12C06ExplorationNode(state, reqId, ts).ok, true);
        ts += reqDef.durationSec * 1000 + 1_000;
        assert.equal(completeV12C06ExplorationNode(state, reqId, ts).ok, true);
        expectedDelta += reqDef.nodeCategory === 'main' ? 3_000 : 2_000;
      }
    }
  }

  // Discover hidden node (first discovery succeeds, second is idempotent)
  ts += 1_000;
  const disc1 = discoverV12C06HiddenNode(state, hiddenNode.nodeId, ts);
  assert.equal(disc1.ok, true, `discover hidden failed: ${disc1.reason}`);
  assert.equal(disc1.alreadyDiscovered, false);
  const disc2 = discoverV12C06HiddenNode(state, hiddenNode.nodeId, ts);
  assert.equal(disc2.ok, true);
  assert.equal(disc2.alreadyDiscovered, true);

  assert.equal(startV12C06ExplorationNode(state, hiddenNode.nodeId, ts + 1_000).ok, true);
  ts += hiddenNode.durationSec * 1000 + 2_000;
  const compHidden = completeV12C06ExplorationNode(state, hiddenNode.nodeId, ts);
  assert.equal(compHidden.ok, true);
  expectedDelta += 4_000;
  assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits - unitsBefore, expectedDelta);

  // Complete any prereqs for repeatNode if needed
  for (const pre of repeatNode.legalPrerequisites) {
    if (pre.startsWith('node_complete:')) {
      const reqId = pre.slice('node_complete:'.length);
      if (!state.volume12!.c06!.completedExploreNodes?.includes(reqId)) {
        const reqDef = V12_C06_NODE_MAP[reqId];
        ts += 1_000;
        assert.equal(startV12C06ExplorationNode(state, reqId, ts).ok, true);
        ts += reqDef.durationSec * 1000 + 1_000;
        assert.equal(completeV12C06ExplorationNode(state, reqId, ts).ok, true);
        expectedDelta += reqDef.nodeCategory === 'main' ? 3_000 : 2_000;
      }
    }
  }

  const tRep1 = ts + 10_000;
  assert.equal(startV12C06ExplorationNode(state, repeatNode.nodeId, tRep1).ok, true);
  const tRep1End = tRep1 + repeatNode.durationSec * 1000 + 1_000;
  const compRep1 = completeV12C06ExplorationNode(state, repeatNode.nodeId, tRep1End);
  assert.equal(compRep1.ok, true);
  assert.equal(compRep1.isFirstCompletion, true);
  expectedDelta += 2_000;
  const unitsAfterRep1 = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  assert.equal(unitsAfterRep1 - unitsBefore, expectedDelta);
  assert.ok(
    state.volume12!.c05AttributeGrowth!.claimedEntitlementIds.includes(
      `c06_once:${repeatNode.rewardSourceId}_first`
    )
  );

  assert.equal(getV12C06RepeatNodeCooldownRemainingSec(state, repeatNode.nodeId, tRep1End), 300);
  assert.equal(startV12C06ExplorationNode(state, repeatNode.nodeId, tRep1End + 100_000).ok, false);

  // Clock rollback MUST NOT bypass cooldown
  assert.equal(getV12C06RepeatNodeCooldownRemainingSec(state, repeatNode.nodeId, tRep1), 300);
  assert.equal(startV12C06ExplorationNode(state, repeatNode.nodeId, tRep1 - 500_000).ok, false);

  // After 300s cooldown expires
  const tRep2 = tRep1End + 301_000;
  assert.equal(getV12C06RepeatNodeCooldownRemainingSec(state, repeatNode.nodeId, tRep2), 0);
  assert.equal(startV12C06ExplorationNode(state, repeatNode.nodeId, tRep2).ok, true);
  const compRep2 = completeV12C06ExplorationNode(
    state,
    repeatNode.nodeId,
    tRep2 + repeatNode.durationSec * 1000 + 1_000
  );
  assert.equal(compRep2.ok, true);
  assert.equal(compRep2.isFirstCompletion, false);
  // Repeat run credits ONLY repeat reward (never re-credits 2,000-unit _first bonus!)
  const repeatDelta = state.volume12!.c05AttributeGrowth!.totalEarnedUnits - unitsAfterRep1;
  assert.ok(repeatDelta >= 0 && repeatDelta < 2_000);
  assert.equal(repeatDelta, compRep2.rewardResult?.creditedUnits ?? 0);
});

// 6. WP-A08, A09, A11: 8 Main Quests, All 6 Permutations of EX-Q04/05/06 -> EX-Q07, 12 Optional Side Quests, Three-Era Separation
test('WP-A08/A09/A11: completes EX-Q01 naturally, validates all 6 permutations of EX-Q04/05/06 -> EX-Q07 (test-injected prereqs), keeps EX-Q08 blocked & 12 side quests optional', () => {
  assert.equal(getV12C06MainQuests().length, 8);
  assert.equal(getV12C06SideQuests().length, 12);

  const t0 = 1_780_000_000_000;
  const state = makeVerifiedTrueEndingState(t0);
  travelToV12C06Map(state, 'map_v12_c06_ex01_ember_plains', t0);

  assert.equal(acceptV12C06Quest(state, 'EX-Q01', t0).ok, true);
  // Complete all EX-01 main nodes sequentially to satisfy EX-Q01 objectives
  const ex01MainNodes = getV12C06ExplorationNodes().filter(
    (n) => n.mapCode === 'EX-01' && n.nodeCategory === 'main'
  );
  let cursor = t0 + 10_000;
  for (const node of ex01MainNodes) {
    assert.equal(startV12C06ExplorationNode(state, node.nodeId, cursor).ok, true);
    cursor += node.durationSec * 1000 + 1_000;
    assert.equal(completeV12C06ExplorationNode(state, node.nodeId, cursor).ok, true);
    cursor += 1_000;
  }
  const unitsBeforeQ01 = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  const compQ01 = completeV12C06Quest(state, 'EX-Q01', cursor);
  assert.equal(compQ01.ok, true);
  assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits - unitsBeforeQ01, 10_000);
  assert.ok(state.volume12!.c06!.completedQuests?.includes('EX-Q01'));

  assert.equal(evaluateV12C06QuestStatus(state, 'EX-Q02').blockedByUnwiredModule, true);

  // Test-injected unit verification (explicitly non-natural): all 6 permutations of EX-Q04/05/06 unlock EX-Q07
  const permutations: [string, string, string][] = [
    ['EX-Q04', 'EX-Q05', 'EX-Q06'],
    ['EX-Q04', 'EX-Q06', 'EX-Q05'],
    ['EX-Q05', 'EX-Q04', 'EX-Q06'],
    ['EX-Q05', 'EX-Q06', 'EX-Q04'],
    ['EX-Q06', 'EX-Q04', 'EX-Q05'],
    ['EX-Q06', 'EX-Q05', 'EX-Q04'],
  ];

  for (const perm of permutations) {
    const s = makeVerifiedTrueEndingState(t0);
    // Test-injected prior milestones for EX-Q01/Q02/Q03 (explicitly non-natural; EX-Q02/Q03 require IMPL-B bosses)
    const injectedNodes: string[] = [];
    for (const preQId of ['EX-Q01', 'EX-Q02', 'EX-Q03']) {
      for (const obj of V12_C06_MAIN_QUEST_MAP[preQId].objectives) {
        if (obj.type === 'explore_node') injectedNodes.push(obj.targetId);
        if (obj.type === 'boss_defeat' && !s.defeatedBosses.includes(obj.targetId)) {
          s.defeatedBosses.push(obj.targetId);
        }
      }
    }
    s.volume12!.c06!.completedExploreNodes = [...new Set(injectedNodes)];
    s.volume12!.c06!.completedQuests = ['EX-Q01', 'EX-Q02', 'EX-Q03'];
    const c06 = s.volume12!.c06!;
    c06.unlockedMaps = [
      ...new Set([
        ...c06.unlockedMaps,
        'map_v12_c06_ex06_past_burial_river',
        'map_v12_c06_ex07_present_heavens_silence',
        'map_v12_c06_ex08_future_originless_shore',
      ]),
    ] as typeof c06.unlockedMaps;
    s.volume12!.c06!.visitedMaps = [
      'map_v12_c06_ex06_past_burial_river',
      'map_v12_c06_ex07_present_heavens_silence',
      'map_v12_c06_ex08_future_originless_shore',
    ];

    assert.equal(evaluateV12C06QuestStatus(s, 'EX-Q07').prereqsMet, false);
    let ts = t0 + 1_000;
    for (const qId of perm) {
      const accRes = acceptV12C06Quest(s, qId, ts);
      assert.equal(accRes.ok, true, `accept ${qId} failed: ${accRes.reason}`);
      const mapCodeForQuest = qId === 'EX-Q04' ? 'EX-06' : qId === 'EX-Q05' ? 'EX-07' : 'EX-08';
      const eraMainNodes = getV12C06ExplorationNodes().filter(
        (n) => n.mapCode === mapCodeForQuest && n.nodeCategory === 'main'
      );
      for (const node of eraMainNodes) {
        assert.equal(startV12C06ExplorationNode(s, node.nodeId, ts).ok, true);
        ts += node.durationSec * 1000 + 1_000;
        assert.equal(completeV12C06ExplorationNode(s, node.nodeId, ts).ok, true);
        ts += 1_000;
      }
      assert.equal(completeV12C06Quest(s, qId, ts).ok, true);
      ts += 1_000;
    }

    assert.equal(evaluateV12C06QuestStatus(s, 'EX-Q07').prereqsMet, true);
    assert.equal(s.volume12!.c06!.threeEraStoryEvidence?.past, true);
    assert.equal(s.volume12!.c06!.threeEraStoryEvidence?.present, true);
    assert.equal(s.volume12!.c06!.threeEraStoryEvidence?.future, true);
    assert.equal(s.volume12!.c06!.threeEraProofs.past, false);
    assert.equal(s.volume12!.c06!.threeEraProofs.present, false);
    assert.equal(s.volume12!.c06!.threeEraProofs.future, false);
    assert.equal(evaluateV12C06QuestStatus(s, 'EX-Q08').canComplete, false);
  }

  assert.ok(V12_C06_SIDE_QUEST_MAP['EX-SQ01']);
  assert.equal(acceptV12C06Quest(state, 'EX-SQ01', cursor + 1_000).ok, true);
});

// 7. WP-A10: 8 Puzzles / 32 Stages / 128 Options
test('WP-A10: validates 8 puzzles (32 stages / 128 options), rejects out-of-order & wrong answers, settles once on completion', () => {
  const puzzles = getV12C06Puzzles();
  assert.equal(puzzles.length, 8);
  const totalStages = puzzles.reduce((acc, p) => acc + p.stages.length, 0);
  const totalOptions = puzzles.reduce(
    (acc, p) => acc + p.stages.reduce((sAcc, st) => sAcc + st.options.length, 0),
    0
  );
  assert.equal(totalStages, 32);
  assert.equal(totalOptions, 128);

  const t0 = 1_780_000_000_000;
  const state = makeVerifiedTrueEndingState(t0);
  const ex01Puzzle = puzzles.find((p) => p.mapCode === 'EX-01')!;
  assert.ok(ex01Puzzle);

  assert.equal(submitV12C06PuzzleStageAnswer(state, ex01Puzzle.puzzleId, 1, 0, t0).ok, false);

  const unitsBeforePuzzle = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  const wrongIdx = (ex01Puzzle.stages[0].correctOptionIndex + 1) % ex01Puzzle.stages[0].options.length;
  const wrongRes = submitV12C06PuzzleStageAnswer(state, ex01Puzzle.puzzleId, 0, wrongIdx, t0);
  assert.equal(wrongRes.ok, false);
  assert.equal(wrongRes.correct, false);
  assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits, unitsBeforePuzzle);

  for (let sIdx = 0; sIdx < ex01Puzzle.stageCount; sIdx++) {
    const correctIdx = ex01Puzzle.stages[sIdx].correctOptionIndex;
    const res = submitV12C06PuzzleStageAnswer(state, ex01Puzzle.puzzleId, sIdx, correctIdx, t0 + sIdx * 1000);
    assert.equal(res.ok, true);
    assert.equal(res.correct, true);
    assert.equal(res.puzzleCompleted, sIdx === ex01Puzzle.stageCount - 1);
  }

  assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits - unitsBeforePuzzle, 10_000);

  const dupRes = submitV12C06PuzzleStageAnswer(
    state,
    ex01Puzzle.puzzleId,
    ex01Puzzle.stageCount - 1,
    ex01Puzzle.stages[ex01Puzzle.stageCount - 1].correctOptionIndex,
    t0 + 99_000
  );
  assert.equal(dupRes.ok, true);
  assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits - unitsBeforePuzzle, 10_000);
});

// 8. WP-A13, A14, A15, A16: 176-Row Registry, 100,000 Budget Partition, Future Reward Refusal, Atomic Inventory Rollback
test('WP-A13/A14/A15/A16: verifies 176-row registry, 100,000-pt budget partition, future reward refusal, and full-inventory atomic rollback', () => {
  const frozenReg = getV12C06UnifiedRewardRegistry();
  assert.equal(V12_C06_UNIFIED_REWARD_REGISTRY.length, 176);
  assert.equal(frozenReg.rows.length, 176);

  const partition = getV12C06RewardBudgetPartition();
  assert.equal(partition.totalRows, 176);
  assert.equal(partition.wiredTotalRows, 132);
  assert.equal(partition.wiredOnceRows, 116);
  assert.equal(partition.wiredRepeatRows, 16);
  assert.equal(partition.wiredOncePoints, 50_000);
  assert.equal(partition.futureReservedTotalRows, 44);
  assert.equal(partition.futureReservedOnceRows, 20);
  assert.equal(partition.futureReservedRepeatRows, 24);
  assert.equal(partition.futureReservedOncePoints, 50_000);
  assert.equal(partition.totalOneTimeBudgetPoints, 100_000);
  assert.equal(partition.wiredOncePoints + partition.futureReservedOncePoints, 100_000);

  const t0 = 1_780_000_000_000;
  const state = makeVerifiedTrueEndingState(t0);
  const futureRows = V12_C06_UNIFIED_REWARD_REGISTRY.filter((r) => !r.wiredInBuild);
  assert.equal(futureRows.length, 44);

  const sampleCoffin = futureRows.find((r) => r.category === 'c06_copper_coffin_first')!;
  const sampleBoss = futureRows.find((r) => r.category === 'c06_purification_boss')!;
  const sampleAch = futureRows.find((r) => r.category === 'c06_achievement')!;

  const unitsBeforeFuture = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  for (const row of [sampleCoffin, sampleBoss, sampleAch]) {
    const res = settleV12C06UnifiedRewardSource(state, {
      sourceId: row.sourceId,
      txKey: `c06_once:${row.sourceId}`,
      proofVerified: true,
      now: t0,
    });
    assert.equal(res.ok, false);
    assert.equal(res.reasonCode, 'MODULE_NOT_WIRED');
  }
  assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits, unitsBeforeFuture);

  // Full-inventory atomic rollback
  const fullState = makeVerifiedTrueEndingState(t0);
  const fullUnitsBefore = fullState.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  const fullClaimedBefore = fullState.volume12!.c05AttributeGrowth!.claimedEntitlementIds.length;
  const nonC06Ids = Object.keys(ITEMS).filter((id) => !id.startsWith('mat_v12_c06_'));
  fullState.inventory = [];
  for (let i = 0; i < V12_C06_INVENTORY_SLOT_CAP; i++) {
    fullState.inventory.push({
      uid: `fill_${i}`,
      itemId: nonC06Ids[i % nonC06Ids.length],
      quantity: 1,
      rarity: 'common',
      locked: false,
    });
  }
  assert.equal(fullState.inventory.length, 200);

  const ex01MatNode = getV12C06ExplorationNodes().find(
    (n) => n.mapCode === 'EX-01' && n.nodeCategory === 'main'
  )!;
  travelToV12C06Map(fullState, 'map_v12_c06_ex01_ember_plains', t0);
  assert.equal(startV12C06ExplorationNode(fullState, ex01MatNode.nodeId, t0).ok, true);
  const blockedComp = completeV12C06ExplorationNode(fullState, ex01MatNode.nodeId, t0 + 60_000);
  assert.equal(blockedComp.ok, false);
  assert.equal(blockedComp.rewardResult?.reasonCode, 'INVENTORY_FULL_OR_INVALID');
  assert.equal(fullState.volume12!.c05AttributeGrowth!.totalEarnedUnits, fullUnitsBefore);
  assert.equal(fullState.volume12!.c05AttributeGrowth!.claimedEntitlementIds.length, fullClaimedBefore);
  assert.equal(fullState.volume12!.c06!.completedExploreNodes?.includes(ex01MatNode.nodeId), false);
});

// 9. WP-A17: Save Compatibility, WDCS1 Round-Trip, Normalization Idempotency & 6-Slot Isolation
test('WP-A17: supports legacy C05 save upgrade, WDCS1 export/import round-trip, 3x normalization idempotency, and 6-slot isolation', () => {
  installMemoryLocalStorage();
  const t0 = 1_780_000_000_000;
  const state = makeVerifiedTrueEndingState(t0);
  travelToV12C06Map(state, 'map_v12_c06_ex01_ember_plains', t0);

  const ex01Main = getV12C06ExplorationNodes().find(
    (n) => n.mapCode === 'EX-01' && n.nodeCategory === 'main'
  )!;
  const unitsInitial = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  assert.equal(startV12C06ExplorationNode(state, ex01Main.nodeId, t0).ok, true);
  assert.equal(completeV12C06ExplorationNode(state, ex01Main.nodeId, t0 + 60_000).ok, true);
  const matCountBefore = getItemCount(state, 'mat_v12_c06_purification_essence');
  const unitsBefore = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  assert.equal(unitsBefore - unitsInitial, 3_000);

  // WDCS1 export/import round-trip
  const encoded = exportEncryptedSave(state, t0 + 70_000);
  assert.ok(encoded.startsWith('WDCS1.'));
  const importedRes = importEncryptedSave(encoded, t0 + 70_000);
  assert.equal(importedRes.ok, true);
  const imported = importedRes.state!;
  assert.ok(imported.volume12?.c06?.completedExploreNodes?.includes(ex01Main.nodeId));
  assert.equal(imported.volume12?.c05AttributeGrowth?.totalEarnedUnits, unitsBefore);
  assert.equal(getItemCount(imported, 'mat_v12_c06_purification_essence'), matCountBefore);

  // 3x reconcile idempotency
  const snap1 = JSON.stringify(imported.volume12?.c06);
  reconcileV12C06SaveNormalization(imported);
  reconcileV12C06SaveNormalization(imported);
  reconcileV12C06SaveNormalization(imported);
  assert.equal(JSON.stringify(imported.volume12?.c06), snap1);

  // Legacy C05 save without c06 upgrades cleanly
  const legacy = makeVerifiedTrueEndingState(t0);
  delete (legacy.volume12 as unknown as Record<string, unknown>).c06;
  reconcileV12C06SaveNormalization(legacy);
  assert.ok(legacy.volume12?.c06);
  assert.deepEqual(legacy.volume12?.c06?.unlockedMaps, [
    'map_v12_c06_ex01_ember_plains',
    'map_v12_c06_exb01_copper_coffin_arena',
  ]);

  // 6-slot isolation via real saveSystem slot storage
  assert.equal(trySaveGameToSlot('slot_1', state, { now: t0 + 70_000 }).ok, true);
  for (const slotId of ['slot_2', 'slot_3', 'slot_4', 'slot_5', 'slot_6'] as SaveSlotId[]) {
    const fresh = createInitialGameState('测试修士', { now: t0 });
    assert.equal(trySaveGameToSlot(slotId, fresh, { now: t0 + 70_000 }).ok, true);
  }
  const loaded1Res = loadSaveSlot('slot_1', t0 + 80_000);
  assert.equal(loaded1Res.ok, true);
  assert.ok(loaded1Res.state?.volume12?.c06?.completedExploreNodes?.includes(ex01Main.nodeId));
  for (const slotId of ['slot_2', 'slot_3', 'slot_4', 'slot_5', 'slot_6'] as SaveSlotId[]) {
    const loadedOtherRes = loadSaveSlot(slotId, t0 + 80_000);
    assert.equal(loadedOtherRes.ok, true);
    assert.deepEqual(loadedOtherRes.state?.volume12?.c06?.completedExploreNodes ?? [], []);
    assert.equal(loadedOtherRes.state?.volume12?.c05AttributeGrowth?.totalEarnedUnits ?? 0, 0);
  }
});

// 10. WP-A18/A22: React SSR Verification (Explicitly SSR, NOT real browser click-through)
test('WP-A18/A22 (SSR Verification): renders Volume12C06StoryPanel cleanly for both ineligible and verified true-ending states with zero fake/debug buttons', () => {
  const lockedState = createInitialGameState('测试修士', { now: 1_780_000_000_000 });
  enablePerfectZhetianMod(lockedState);
  const htmlLocked = renderToStaticMarkup(
    React.createElement(Volume12C06StoryPanel, {
      state: lockedState,
      isTerminalReadOnly: false,
    })
  );
  assert.ok(htmlLocked.includes('v12-c06-story-panel'));
  assert.ok(htmlLocked.includes('未解锁诸世长生'));
  assert.ok(htmlLocked.includes('后续阶段开放模块'));

  const unlockedState = makeVerifiedTrueEndingState();
  const overview = getV12C06StoryOverview(unlockedState);
  assert.equal(overview.eligibility.eligible, true);
  const htmlUnlocked = renderToStaticMarkup(
    React.createElement(Volume12C06StoryPanel, {
      state: unlockedState,
      isTerminalReadOnly: false,
    })
  );
  assert.ok(htmlUnlocked.includes('真结局资格已验证'));
  assert.ok(htmlUnlocked.includes('EX-01'));
  assert.ok(htmlUnlocked.includes('EX-B01'));
  assert.ok(htmlUnlocked.includes('50000'));
  assert.equal(htmlUnlocked.includes('一键解锁'), false);
  assert.equal(htmlUnlocked.includes('跳过前置'), false);
});
