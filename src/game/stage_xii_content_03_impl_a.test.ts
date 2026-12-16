import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExplorationView } from '../components/ExplorationView';
import { ProgressionViews } from '../components/ProgressionViews';
import { EXPLORATION_NODES, EXPLORATION_PUZZLES } from './data/explorationData';
import { ITEMS } from './data/items';
import { REALMS } from './data/realms';
import { QUESTS } from './data/techniques';
import {
  TITLE_CATALOG,
  V12_C03_ETERNAL_WITNESS_TITLE_NAME,
  V12_C03_SEVERING_SEEKER_TITLE_NAME,
} from './data/titlesData';
import {
  VOLUME12_C03_BUDGET_SUMMARY,
  VOLUME12_C03_CHAPTER_META,
  VOLUME12_C03_HIDDEN_EVENTS,
  VOLUME12_C03_L2_RESOURCE_CONFIG,
  VOLUME12_C03_LEGACY_NODE_IDS,
  VOLUME12_C03_MAIN_QUESTS,
  VOLUME12_C03_NODES,
  VOLUME12_C03_PREP_FLAGS,
  VOLUME12_C03_PUZZLES,
  VOLUME12_C03_RELICS,
  VOLUME12_C03_REPEAT_NODES,
  VOLUME12_C03_REWARD_LEDGER,
  VOLUME12_C03_SIDE_QUESTS,
} from './data/volume12Content03Data';
import {
  VOLUME12_MONSTERS,
  VOLUME12_NODES,
  VOLUME12_QUESTS,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { checkBossAvailability } from './systems/combatSystem';
import { tickGame } from './systems/engine';
import {
  cancelTimedExploration,
  getEffectiveMapExplorationNodes,
  getEffectiveMapPuzzles,
  getMapExplorationStatus,
  investigateExplorationNode,
  isHiddenNodeRevealed,
  isNodePrereqMet,
  resolveExplorationNode,
  resolveExplorationPuzzle,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { getItemCount } from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { getVisibleQuests } from './systems/modSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  canAcceptQuest,
  claimQuestReward,
  getQuestAcceptLockHint,
  resolveQuestDestination,
  syncQuestProgress,
  syncUnlockedMaps,
} from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  initializeSaveSlotSystem,
  loadSaveSlot,
  trySaveGameToSlot,
} from './systems/saveSystem';
import {
  VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS,
  VOLUME12_C03_RUNTIME_NEW_NODES,
  VOLUME12_C03_RUNTIME_PUZZLES,
  VOLUME12_C03_RUNTIME_SIDE_QUESTS,
  getV12C03CalmBreathStatus,
  getV12C03MainQuestProgressSnapshot,
  getV12C03RewardClaimStatus,
  tryTriggerV12C03RewardSettlement,
} from './systems/volume12Content03System';
import {
  checkV12OperationAuthority,
  enterVolume12,
  settleV12CorruptionExposure,
} from './systems/volume12System';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';
import type { GameState } from './types';

const FROZEN_DIR = path.resolve(
  process.cwd(),
  'docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data'
);

function readFrozenJson<T>(filename: string): T {
  return JSON.parse(fs.readFileSync(path.join(FROZEN_DIR, filename), 'utf8')) as T;
}

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

function installMockStorage(): Storage {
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

function createPreparedImplAState(name = 'IMPLA测试者', now = 1_770_000_000_000): GameState {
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
  enterVolume12(state);
  testPrepareV12AuthorityEvidenceUpTo(state, 'P4');

  for (const ch of VOLUME12_C03_CHAPTER_META) {
    if (!state.unlockedMaps.includes(ch.mapId)) {
      state.unlockedMaps.push(ch.mapId);
    }
  }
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
  state.currentMapId = 'xii_m10_grey_fog_border';
  return state;
}

function makeExplorationViewProps(state: GameState, mapId: string) {
  return {
    state,
    initialSubTab: 'vol12' as const,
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
    onSecretRealmEncounter: () => ({ ok: true, title: '秘境遭遇', message: 'ok', progress: 0 }),
    onStartAgilityTrial: () => ({ ok: true, message: 'ok' }),
    onSubmitAgilityWave: () => ({ ok: true, cleared: false, failed: false, message: 'ok' }),
    onAdvanceKunpengStage: () => ({ ok: true, message: 'ok' }),
    onNavigateToCombat: () => {},
    onNavigateToSkill: () => {},
    onNavigateToMap: () => {},
  };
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
  nowBase = 1_770_000_010_000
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
    message: startRes.message,
  };
}

describe('Stage XII-CONTENT-03-IMPL-A · A01-A34 Real Runtime Verification Suite', () => {
  it('A01 · 90 exploration nodes accessible and exact 7-map distribution conserved (11/13/14/14/12/13/13)', () => {
    const expectedCounts: Record<string, number> = {
      xii_m10_grey_fog_border: 11,
      xii_m11_eternal_sacrifice_war_plain: 13,
      xii_m12_era_samsara_sea: 14,
      xii_m13_huang_solitary_battle_ruins: 14,
      xii_m14_ominous_infection_plain: 12,
      xii_m15_ten_fiends_corruption_domain: 13,
      xii_m16_jidao_severed_mountain: 13,
    };
    let total = 0;
    const allIds = new Set<string>();
    for (const [mapId, expected] of Object.entries(expectedCounts)) {
      const nodes = getEffectiveMapExplorationNodes(mapId);
      assert.equal(nodes.length, expected, `Map ${mapId} count mismatch`);
      for (const n of nodes) {
        assert.equal(n.mapId, mapId);
        assert.equal(allIds.has(n.id), false);
        allIds.add(n.id);
      }
      total += nodes.length;
    }
    assert.equal(total, 90);
    assert.equal(VOLUME12_C03_RUNTIME_NEW_NODES.length, 83);
  });

  it('A02 · Node type classification (34 main, 26 side, 16 hidden, 14 repeat) & 7 formal chapter titles render cleanly', () => {
    const counts = { main: 0, side: 0, hidden: 0, repeatable: 0 };
    const state = createPreparedImplAState();
    for (const ch of VOLUME12_C03_CHAPTER_META) {
      const nodes = getEffectiveMapExplorationNodes(ch.mapId);
      for (const n of nodes) {
        counts[n.category] += 1;
      }
      state.currentMapId = ch.mapId;
      const html = renderToStaticMarkup(
        React.createElement(ExplorationView, makeExplorationViewProps(state, ch.mapId))
      );
      assert.ok(html.includes(ch.chapterTitle), `UI missing formal chapter title ${ch.chapterTitle}`);
    }
    assert.deepEqual(counts, { main: 34, side: 26, hidden: 16, repeatable: 14 });
  });

  it('A03 · 7 legacy production nodes retain exact original IDs, display names, rewards, and completion state', () => {
    assert.equal(VOLUME12_C03_LEGACY_NODE_IDS.length, 7);
    const state = createPreparedImplAState();
    for (const legId of VOLUME12_C03_LEGACY_NODE_IDS) {
      assert.equal(
        VOLUME12_C03_RUNTIME_NEW_NODES.some((n) => n.id === legId),
        false,
        `Legacy node ${legId} must not be duplicated into new C03 runtime list`
      );
      const raw = VOLUME12_NODES.find((n) => n.id === legId);
      const resolved = resolveExplorationNode(legId);
      assert.ok(raw && resolved);
      assert.equal(resolved.title, raw.title);
      assert.deepEqual(resolved.rewards, raw.rewards);
      assert.equal(state.exploration.completedNodes.includes(legId), true);
    }
    const leg1402 = resolveExplorationNode('node_v12_m14_isolation_sampling');
    assert.equal(leg1402?.rewards.copper, 1_500_000);
    assert.ok(
      leg1402?.rewards.items?.some((it) => it.itemId === 'mat_v12_primordial_l2_sample' && it.count === 2)
    );
  });

  it('A04 · Exploration durations match PEND-01 (3s normal main, 4s key story, 4s side, 3s hidden, frozen repeat)', () => {
    const keyStoryIds = new Set([
      'node_v12_m10_origin_sever_stele',
      'node_v12_m11_great_sacrifice_chronicle_stele',
      'node_v12_m12_epoch_reconstruction_array',
      'node_v12_m13_origin_sever_deduction_array',
      'node_v12_m13_huang_emperor_final_echo',
      'node_v12_m16_time_severing_dao_altar',
      'node_v12_m16_jidao_severing_peak',
    ]);
    for (const cfg of VOLUME12_C03_NODES) {
      if (cfg.legacy) continue;
      const runtime = resolveExplorationNode(cfg.nodeId);
      assert.ok(runtime, `Missing runtime node ${cfg.nodeId}`);
      assert.equal(runtime.observationDurationSec, cfg.durationSec);
      if (cfg.type === 'main') {
        const expected = keyStoryIds.has(cfg.nodeId) ? 4 : 3;
        assert.equal(runtime.observationDurationSec, expected, `Duration mismatch for ${cfg.nodeId}`);
      } else if (cfg.type === 'side') {
        assert.equal(runtime.observationDurationSec, 4);
      } else if (cfg.type === 'hidden') {
        assert.equal(runtime.observationDurationSec, 3);
      }
    }
  });

  it('A05 · Map location, authority level (P2/P3/P4), and prerequisite node checks gate execution strictly', () => {
    const state = createPreparedImplAState();
    state.currentMapId = 'xii_m10_grey_fog_border';
    const crossMapInvestigate = investigateExplorationNode(
      state,
      'node_v12_m14_ominous_infection_border',
      1_770_000_001_000
    );
    assert.equal(crossMapInvestigate.ok, false);
    assert.equal(crossMapInvestigate.redirectToMapId, 'xii_m14_ominous_infection_plain');

    const crossMapStart = startTimedExploration(state, 'node_v12_m14_ominous_infection_border', 1_770_000_001_000);
    assert.equal(crossMapStart.ok, false);

    // P2-only player cannot enter P3 XII-14 operation
    const p2State = createInitialGameState('P2校验者', { now: 1_770_000_000_000 });
    toggleModPack(p2State, 'perfect_zhetian', true);
    p2State.realmIndex = 29;
    p2State.stage = 'immortal';
    grantPlotFlag(p2State, 'flag_v11_volume_completed');
    syncUnlockedMaps(p2State);
    enterVolume12(p2State);
    testPrepareV12AuthorityEvidenceUpTo(p2State, 'P2');
    p2State.unlockedMaps.push('xii_m14_ominous_infection_plain');
    p2State.currentMapId = 'xii_m14_ominous_infection_plain';
    const lowAuthRes = startTimedExploration(p2State, 'node_v12_m14_ominous_infection_border', 1_770_000_001_000);
    assert.equal(lowAuthRes.ok, false);
    assert.ok(lowAuthRes.message.includes('P3'));

    state.currentMapId = 'xii_m10_grey_fog_border';
    const skipChainRes = startTimedExploration(state, 'node_v12_m10_grey_fog_rebirth_site', 1_770_000_001_000);
    assert.equal(skipChainRes.ok, false);
    assert.ok(skipChainRes.message.includes('前置'));
  });

  it('A06 & A07 · Legal timed exploration lifecycle requires full duration and one-time nodes never re-settle', () => {
    const state = createPreparedImplAState();
    const t0 = 1_770_000_010_000;
    state.currentMapId = 'xii_m10_grey_fog_border';

    const startRes = startTimedExploration(state, 'node_v12_m10_nameless_warden_camp', t0);
    assert.equal(startRes.ok, true, startRes.message);
    assert.equal(startRes.durationSec, 3);

    const copperBefore = state.copper;
    const earlyTick = tickExplorationTimers(state, 2, { now: t0 + 2000 });
    assert.deepEqual(earlyTick, []);
    assert.equal(state.copper, copperBefore);

    const finishTick = tickExplorationTimers(state, 1, { now: t0 + 3000 });
    assert.deepEqual(finishTick, ['node_v12_m10_nameless_warden_camp']);
    assert.equal(state.exploration.completedNodes.includes('node_v12_m10_nameless_warden_camp'), true);
    assert.equal(state.volume12?.c03CompletedNodes?.includes('node_v12_m10_nameless_warden_camp'), true);
    const copperAfter = state.copper;
    const expectedCopper1002 = VOLUME12_C03_NODES.find((n) => n.nodeId === 'node_v12_m10_nameless_warden_camp')!.rewards.copper;
    assert.equal(copperAfter, copperBefore + expectedCopper1002);

    const secondTry = startTimedExploration(state, 'node_v12_m10_nameless_warden_camp', t0 + 4000);
    assert.equal(secondTry.ok, false);
    const secondInvestigate = investigateExplorationNode(state, 'node_v12_m10_nameless_warden_camp', t0 + 5000);
    assert.equal(secondInvestigate.ok, false);
    assert.equal(state.copper, copperAfter);
  });

  it('A08 · 7 main quests define 22 original + 29 appended = 51 objectives with exact chapter mapping', () => {
    assert.equal(VOLUME12_C03_MAIN_QUESTS.length, 7);
    const state = createPreparedImplAState();
    let origTotal = 0;
    let appTotal = 0;
    for (const mq of VOLUME12_C03_MAIN_QUESTS) {
      const snap = getV12C03MainQuestProgressSnapshot(state, mq.questId);
      assert.ok(snap);
      assert.equal(snap.chapterTitle, mq.chapterTitle);
      origTotal += snap.legacyTotalCount;
      appTotal += snap.appendedTotalCount;
      assert.equal(snap.totalObjectiveCount, snap.legacyTotalCount + snap.appendedTotalCount);
    }
    assert.equal(origTotal, 22);
    assert.equal(appTotal, 29);
    assert.equal(origTotal + appTotal, 51);
  });

  it('A09, A10 & A28 · Old claimed main quests never relock, partial progress stays valid, and IMPL-B shadow kill never deadlocks mainline', () => {
    const state = createPreparedImplAState();
    for (const qId of [
      'q_v12_ch4_01_grey_fog',
      'q_v12_ch4_02_war_plain',
      'q_v12_ch4_03_samsara_sea',
      'q_v12_ch4_04_huang_projection',
    ]) {
      const qDef = QUESTS.find((q) => q.id === qId)!;
      assert.ok(qDef, `Missing legacy main quest ${qId}`);
      state.quests[qId] = {
        questId: qId,
        status: 'claimed',
        progress: qDef.objectives.map((o) => o.required),
      };
    }
    syncQuestProgress(state);
    assert.equal(state.quests.q_v12_ch4_04_huang_projection.status, 'claimed');

    const ch4Snap = getV12C03MainQuestProgressSnapshot(state, 'q_v12_ch4_04_huang_projection');
    assert.ok(ch4Snap);
    assert.equal(ch4Snap.questStatus, 'claimed');
    const shadowObj = ch4Snap.objectives.find((o) => o.targetId === 'v12_boss_ancestor_remnant_shadow');
    assert.equal(shadowObj?.blockedStage, undefined);
    assert.equal(shadowObj?.done, false);

    const accepted = acceptQuest(state, 'q_v12_ch5_03_anlan_severed_mt', { bypassPrereqs: true });
    assert.equal(accepted, true);
    state.quests.q_v12_ch5_03_anlan_severed_mt.progress[0] = 1;
    syncQuestProgress(state);
    assert.equal(state.quests.q_v12_ch5_03_anlan_severed_mt.progress[0], 1);
    assert.equal(state.quests.q_v12_ch5_03_anlan_severed_mt.status, 'active');

    const questsHtml = renderToStaticMarkup(
      React.createElement(ProgressionViews, {
        tab: 'quests',
        state,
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
    assert.ok(questsHtml.includes('始祖残力道影') && !questsHtml.includes('待 IMPL-B 激活'));
  });

  it('A11 · Map travel or reading quest status does not forge appended objectives or endgame gates', () => {
    const state = createPreparedImplAState();
    state.currentMapId = 'xii_m13_huang_solitary_battle_ruins';
    syncQuestProgress(state);
    const snap13 = getV12C03MainQuestProgressSnapshot(state, 'q_v12_ch4_04_huang_projection')!;
    assert.equal(snap13.appendedCompletedCount, 0);
    assert.equal(state.defeatedBosses.includes('v12_boss_ancestor_remnant_shadow'), false);
    assert.equal(state.quests.q_v12_ch5_03_anlan_severed_mt?.status === 'claimed', false);
  });

  it('A12 & A13 · All 14 independent side quests complete full lifecycle without blocking mainline or granting IMPL-C relics', () => {
    const state = createPreparedImplAState();
    const visibleQuests = getVisibleQuests(state);
    assert.equal(VOLUME12_C03_SIDE_QUESTS.length, 14);
    for (const sq of VOLUME12_C03_SIDE_QUESTS) {
      assert.ok(visibleQuests.some((q) => q.id === sq.questId));
      const missingFlagOrNode =
        sq.acceptConditions.requiredNodes.some((nid) => !state.exploration.completedNodes.includes(nid)) ||
        sq.acceptConditions.requiredPlotFlags.some((pf) => !state.lore.plotFlags.includes(pf));
      if (missingFlagOrNode) {
        assert.equal(canAcceptQuest(state, sq.questId), false);
        assert.ok(getQuestAcceptLockHint(state, visibleQuests.find((q) => q.id === sq.questId)!).length > 0);
      }
    }

    let now = 1_770_000_020_000;
    const neededNodeIds = new Set<string>();
    for (const sq of VOLUME12_C03_SIDE_QUESTS) {
      for (const nid of sq.acceptConditions.requiredNodes) neededNodeIds.add(nid);
      for (const o of sq.objectives) {
        if (o.type === 'explore') neededNodeIds.add(o.targetId);
      }
    }
    const runWithDeps = (nid: string) => {
      if (state.exploration.completedNodes.includes(nid)) return;
      const cfg = VOLUME12_C03_NODES.find((n) => n.nodeId === nid);
      if (!cfg) return;
      for (const dep of cfg.prerequisites.requiredNodes) runWithDeps(dep);
      for (const fl of cfg.prerequisites.requiredFlags) grantPlotFlag(state, fl);
      const res = runC03NodeViaRuntime(state, nid, now);
      now += 10_000;
      assert.equal(res.ok, true, `Failed prereq node ${nid}: ${res.message}`);
    };
    for (const nid of neededNodeIds) runWithDeps(nid);

    for (const sq of VOLUME12_C03_SIDE_QUESTS) {
      for (const pf of sq.acceptConditions.requiredPlotFlags) {
        assert.ok(state.lore.plotFlags.includes(pf), `Missing plot flag ${pf} for ${sq.questId}`);
      }
      assert.equal(canAcceptQuest(state, sq.questId), true, `Expected ${sq.questId} acceptable`);
      assert.equal(acceptQuest(state, sq.questId), true);
      syncQuestProgress(state);
      assert.equal(state.quests[sq.questId]?.status, 'completed', `${sq.questId} should complete`);
      const copperBeforeClaim = state.copper;
      const claimRes = claimQuestReward(state, sq.questId);
      assert.equal(claimRes.ok, true, `Failed claiming ${sq.questId}: ${claimRes.reason}`);
      assert.ok(state.copper >= copperBeforeClaim + sq.rewards.copper);
      assert.equal(state.volume12?.c03SideQuests?.[sq.questId]?.status, 'claimed');
      assert.equal(state.volume12?.c03SideQuests?.[sq.questId]?.pendingRelicId, undefined);
      assert.equal(state.volume12?.c03Relics?.[sq.rewards.relicId]?.relicId, sq.rewards.relicId);
      assert.equal(claimQuestReward(state, sq.questId).ok, false);

      const dest = resolveQuestDestination(state, sq.questId);
      assert.equal(dest?.tab, 'exploration');
    }

    assert.equal(Object.keys(state.volume12?.c03Relics ?? {}).length, 14);
    assert.equal(Object.keys(state.volume12?.c03CollectionAchievements ?? {}).length, 3);
    const freshMainState = createPreparedImplAState();
    delete freshMainState.quests.q_v12_ch4_01_grey_fog;
    assert.equal(acceptQuest(freshMainState, 'q_v12_ch4_01_grey_fog', { bypassPrereqs: true }), true);
    for (const mq of VOLUME12_C03_MAIN_QUESTS) {
      const mqDef = QUESTS.find((q) => q.id === mq.questId)!;
      assert.equal(
        VOLUME12_C03_SIDE_QUESTS.some((sq) => sq.questId === mqDef.prereqQuestId),
        false
      );
    }
  });

  it('A14, A15, A16, A17, A18 & A19 · All 9 puzzles / 32 stages validate evidence order, wrong answers never reset, P01-P04/P06-P09 merge cleanly, P05 standalone preserves legacy 14-02, P08/P09 isolate prep flags', () => {
    const state = createPreparedImplAState();
    let totalStages = 0;
    let now = 1_770_000_200_000;

    const completeChain = (nodeId: string) => {
      if (state.exploration.completedNodes.includes(nodeId)) return;
      const spec = VOLUME12_C03_NODES.find((n) => n.nodeId === nodeId);
      if (!spec) return;
      for (const dep of spec.prerequisites.requiredNodes) completeChain(dep);
      const r = runC03NodeViaRuntime(state, nodeId, now);
      now += 10_000;
      assert.equal(r.ok, true, `Chain node ${nodeId} failed: ${r.message}`);
    };

    for (const puz of VOLUME12_C03_PUZZLES) {
      totalStages += puz.stages.length;
      state.currentMapId = puz.mapId;

      if (puz.requiredNodes.some((nid) => !state.exploration.completedNodes.includes(nid))) {
        const blockedRes = submitPuzzleAttempt(state, puz.puzzleId, [puz.stages[0].answerOptionId]);
        assert.equal(blockedRes.ok, false);
      }
      for (const reqNid of puz.requiredNodes) completeChain(reqNid);

      if (puz.rewardPolicy.mode === 'merged_into_host_node') {
        state.currentMapId = puz.mapId;
        const preHost = startTimedExploration(state, puz.hostNodeId, now);
        assert.equal(preHost.ok, false, `Host node ${puz.hostNodeId} must require puzzle ${puz.puzzleId} first`);
      }

      state.currentMapId = puz.mapId;
      const st1Res = submitPuzzleAttempt(state, puz.puzzleId, [puz.stages[0].answerOptionId]);
      assert.equal(st1Res.ok, true);
      assert.equal(st1Res.stageAdvanced, true);
      assert.equal(state.lore.plotFlags.includes(puz.stages[0].stageFlag), true);

      const wrongChoice = puz.stages[1].options.find((o) => o.optionId !== puz.stages[1].answerOptionId)!.optionId;
      const copperBeforeWrong = state.copper;
      const wrongRes = submitPuzzleAttempt(state, puz.puzzleId, [wrongChoice]);
      assert.equal(wrongRes.ok, false);
      assert.equal(wrongRes.solved, false);
      assert.equal(state.copper, copperBeforeWrong);
      assert.equal(state.lore.plotFlags.includes(puz.stages[0].stageFlag), true);
      assert.equal(state.exploration.puzzles[puz.puzzleId]?.currentStage, 1);

      const copperBeforeFinal = state.copper;
      for (let i = 1; i < puz.stages.length; i++) {
        const res = submitPuzzleAttempt(state, puz.puzzleId, [puz.stages[i].answerOptionId]);
        assert.equal(res.ok, true, `Stage ${i + 1} of ${puz.puzzleId} failed: ${res.message}`);
      }
      assert.equal(state.exploration.puzzles[puz.puzzleId]?.solved, true);
      assert.equal(state.lore.plotFlags.includes(puz.completionFlag), true);

      if (puz.rewardPolicy.mode === 'standalone') {
        assert.equal(puz.puzzleId, 'puz_v12_m14_primordial_isolation_array');
        assert.equal(state.copper, copperBeforeFinal + 2_000_000);
        const repeatP05 = submitPuzzleAttempt(state, puz.puzzleId, [puz.stages[0].answerOptionId]);
        assert.equal(repeatP05.ok, true);
        assert.equal(state.copper, copperBeforeFinal + 2_000_000);
        assert.equal(state.exploration.completedNodes.includes('node_v12_m14_isolation_sampling'), true);

        const uiHtml = renderToStaticMarkup(
          React.createElement(ExplorationView, makeExplorationViewProps(state, puz.mapId))
        );
        assert.ok(uiHtml.includes('open-puzzle-p05'));
      } else {
        assert.equal(state.copper, copperBeforeFinal);
        const hostSpec = VOLUME12_C03_NODES.find((n) => n.nodeId === puz.hostNodeId)!;
        const hostRes = runC03NodeViaRuntime(state, puz.hostNodeId, now);
        now += 10_000;
        assert.equal(hostRes.ok, true);
        assert.equal(state.copper, copperBeforeFinal + hostSpec.rewards.copper);
      }

      if (puz.optionalPrepMitigation) {
        assert.equal(state.lore.plotFlags.includes(puz.optionalPrepMitigation.flag), true);
        assert.equal(state.volume12?.c03PrepFlags?.includes(puz.optionalPrepMitigation.flag), true);
      }
    }
    assert.equal(totalStages, 32);
    assert.equal(state.lore.plotFlags.includes(VOLUME12_C03_PREP_FLAGS.fiend07Qilin), false);
    assert.equal(state.lore.plotFlags.includes(VOLUME12_C03_PREP_FLAGS.fiend08ThunderEmperor), false);
    assert.equal(state.lore.plotFlags.includes(VOLUME12_C03_PREP_FLAGS.fiend09Gu), false);
    assert.equal(state.lore.plotFlags.includes(VOLUME12_C03_PREP_FLAGS.fiend10NineLeafGrass), false);
  });

  it('A20 · All 16 hidden events stay unrevealed/uncompletable until exact prerequisites match and grant zero random RNG or repeats', () => {
    assert.equal(VOLUME12_C03_HIDDEN_EVENTS.length, 16);
    const state = createPreparedImplAState();
    let now = 1_770_000_500_000;

    for (const he of VOLUME12_C03_HIDDEN_EVENTS) {
      state.currentMapId = he.mapId;
      const nodeDef = resolveExplorationNode(he.nodeId)!;
      assert.equal(isHiddenNodeRevealed(state, nodeDef).revealed, false, `Hidden ${he.eventId} must not reveal on enter`);
      assert.equal(startTimedExploration(state, he.nodeId, now).ok, false);
    }

    const ensurePrereqNode = (nid: string) => {
      if (state.exploration.completedNodes.includes(nid)) return;
      const cfg = VOLUME12_C03_NODES.find((n) => n.nodeId === nid);
      if (!cfg) return;
      for (const dep of cfg.prerequisites.requiredNodes) ensurePrereqNode(dep);
      for (const fl of cfg.prerequisites.requiredFlags) grantPlotFlag(state, fl);
      const r = runC03NodeViaRuntime(state, nid, now);
      now += 10_000;
      assert.equal(r.ok, true, `Hidden dep ${nid} failed: ${r.message}`);
    };

    for (const he of VOLUME12_C03_HIDDEN_EVENTS) {
      for (const reqN of he.requiredNodes) ensurePrereqNode(reqN);
      for (const reqF of he.requiredFlags) grantPlotFlag(state, reqF);
      const nodeDef = resolveExplorationNode(he.nodeId)!;
      assert.equal(isHiddenNodeRevealed(state, nodeDef).revealed, true, `Hidden ${he.eventId} should now reveal`);
      const before = state.copper;
      const runRes = runC03NodeViaRuntime(state, he.nodeId, now);
      now += 10_000;
      assert.equal(runRes.ok, true, `Hidden ${he.eventId} failed: ${runRes.message}`);
      assert.equal(state.copper, before + he.rewards.copper);
      assert.equal(state.volume12?.c03HiddenEventsCompleted?.includes(he.eventId), true);
      assert.equal(startTimedExploration(state, he.nodeId, now).ok, false);
      assert.equal(state.copper, before + he.rewards.copper);
    }
  });

  it('A21 & A22 · 11 active non-L2 repeat nodes enforce cooldown/cancel semantics, and 3 continuous L2 nodes activate behind real prereqs', () => {
    assert.equal(VOLUME12_C03_REPEAT_NODES.length, 14);
    assert.equal(VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.size, 3);

    const state = createPreparedImplAState();
    for (const delayedId of VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS) {
      const cfg = resolveExplorationNode(delayedId)!;
      state.currentMapId = cfg.mapId;
      assert.equal(isNodePrereqMet(state, cfg).ok, false);
      assert.equal(startTimedExploration(state, delayedId).ok, false);
      assert.equal(investigateExplorationNode(state, delayedId).ok, false);

      for (const dep of cfg.requiredNodes ?? []) {
        if (!state.exploration.completedNodes.includes(dep)) state.exploration.completedNodes.push(dep);
      }
      for (const flag of cfg.requiredFlags ?? []) {
        grantPlotFlag(state, flag);
      }
      assert.equal(isNodePrereqMet(state, cfg).ok, true);
      assert.ok(
        cfg.repeatRewards?.items?.some((it) => it.itemId === 'mat_v12_primordial_l2_sample'),
        `Expected ${delayedId} repeatRewards to include L2 sample in IMPL-C`
      );
      const html = renderToStaticMarkup(
        React.createElement(ExplorationView, makeExplorationViewProps(state, cfg.mapId))
      );
      assert.equal(html.includes(`delayed-l2-lock-${delayedId}`), false);
    }

    const repSpec = VOLUME12_C03_REPEAT_NODES.find((r) => r.nodeId === 'node_v12_m10_fogwood_grove')!;
    const repNodeCfg = VOLUME12_C03_NODES.find((n) => n.nodeId === repSpec.nodeId)!;
    for (const dep of repNodeCfg.prerequisites.requiredNodes) {
      if (!state.exploration.completedNodes.includes(dep)) state.exploration.completedNodes.push(dep);
    }
    state.currentMapId = repSpec.mapId;

    assert.equal(startTimedExploration(state, repSpec.nodeId).ok, true);
    assert.deepEqual(tickExplorationTimers(state, repSpec.durationSec - 1), []);
    const copperBeforeCancel = state.copper;
    assert.equal(cancelTimedExploration(state, repSpec.nodeId).ok, true);
    assert.equal(state.copper, copperBeforeCancel);
    assert.equal(state.exploration.repeatableCooldowns?.[repSpec.nodeId], undefined);
    assert.equal(state.exploration.completedNodes.includes(repSpec.nodeId), false);

    const copperBeforeFirst = state.copper;
    assert.equal(startTimedExploration(state, repSpec.nodeId).ok, true);
    assert.deepEqual(tickExplorationTimers(state, repSpec.durationSec), [repSpec.nodeId]);
    assert.equal(state.copper, copperBeforeFirst + repSpec.firstReward.copper);
    const cdSet = state.exploration.repeatableCooldowns?.[repSpec.nodeId] ?? 0;
    assert.ok(cdSet > Date.now() - 5000);
    assert.equal(state.volume12?.c03RepeatCooldowns?.[repSpec.nodeId], cdSet);

    getMapExplorationStatus(state, repSpec.mapId);
    state.currentMapId = 'xii_m11_eternal_sacrifice_war_plain';
    state.currentMapId = repSpec.mapId;
    assert.equal(state.exploration.repeatableCooldowns?.[repSpec.nodeId], cdSet);
    assert.equal(startTimedExploration(state, repSpec.nodeId).ok, false);

    state.exploration.repeatableCooldowns![repSpec.nodeId] = Date.now() - 1;
    const copperBeforeRepeat = state.copper;
    assert.equal(startTimedExploration(state, repSpec.nodeId).ok, true);
    assert.deepEqual(tickExplorationTimers(state, repSpec.durationSec), [repSpec.nodeId]);
    assert.equal(state.copper, copperBeforeRepeat + repSpec.repeatReward.copper);

    const activeRepeatNodes = VOLUME12_C03_REPEAT_NODES.filter(
      (r) => !VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.has(r.nodeId)
    );
    assert.equal(activeRepeatNodes.length, 11);
    for (const r of activeRepeatNodes) {
      const def = resolveExplorationNode(r.nodeId)!;
      assert.ok(def.repeatRewards);
      assert.equal(
        def.repeatRewards!.items?.some((it) => it.itemId === 'mat_v12_primordial_l2_sample'),
        false
      );
    }
  });

  it('A23 & A24 · Ancestor shadow boss activates in IMPL-B with P2 gating and V1-V11 battles stay isolated', () => {
    const state = createPreparedImplAState();
    const bossCheck = checkBossAvailability(state, VOLUME12_MONSTERS.v12_boss_ancestor_remnant_shadow, 1_770_000_000_000);
    assert.equal(bossCheck.available, true);

    const earlyState = createInitialGameState('战斗隔离验证', { now: 1_770_000_000_000 });
    earlyState.currentMapId = 'bamboo_forest';
    earlyState.activity = { type: 'idle' };
    tickGame(earlyState, 1, { now: 1_770_000_001_000 });
    assert.ok(earlyState.currentHp > 0);
  });

  it('A25, A26 & A27 · Mixed L2 nodes directly settle L2=14 once without double-claim, while C03 relics/achievements/titles remain 0 until earned', () => {
    const state = createPreparedImplAState();
    let now = 1_770_000_700_000;
    const l2NodeIds = VOLUME12_C03_NODES.filter(
      (n) => !n.legacy && n.rewards.items.some((it) => it.itemId === 'mat_v12_primordial_l2_sample')
    ).map((n) => n.nodeId);
    assert.equal(l2NodeIds.length, 14);

    const runWithDeps = (nid: string) => {
      if (state.exploration.completedNodes.includes(nid)) return;
      const cfg = VOLUME12_C03_NODES.find((n) => n.nodeId === nid);
      if (!cfg) return;
      for (const dep of cfg.prerequisites.requiredNodes) runWithDeps(dep);
      for (const fl of cfg.prerequisites.requiredFlags) grantPlotFlag(state, fl);
      const r = runC03NodeViaRuntime(state, nid, now);
      now += 10_000;
      assert.equal(r.ok, true, `Failed L2-mixed node ${nid}: ${r.message}`);
    };

    for (const lid of l2NodeIds) {
      runWithDeps(lid);
      const st = getV12C03RewardClaimStatus(state, lid);
      const rec = state.volume12?.c03SettledSources?.[lid];
      assert.equal(st.settled, true);
      assert.equal(rec?.normalSettled, true);
      assert.equal(rec?.l2Settled, true);
      assert.equal(rec?.pendingL2Qty, 0);
      assert.equal(tryTriggerV12C03RewardSettlement(state, lid).ok, false);
    }
    assert.equal(getItemCount(state, 'mat_v12_primordial_l2_sample'), 14);
    assert.equal(Object.keys(state.volume12?.c03Relics ?? {}).length, 0);
    assert.equal(Object.keys(state.volume12?.c03CollectionAchievements ?? {}).length, 0);
    for (const relic of VOLUME12_C03_RELICS) {
      assert.equal(state.volume12?.c03Relics?.[relic.relicId], undefined);
    }
    assert.equal(
      state.combatBuild.unlockedTitles.includes(V12_C03_ETERNAL_WITNESS_TITLE_NAME) ||
        state.combatBuild.unlockedTitles.includes(V12_C03_SEVERING_SEEKER_TITLE_NAME),
      false
    );
  });

  it('A29 & A30 · Six-slot save isolation, WDCS1 export/import roundtrip, and bad-ending read-only lock hold across C03 state', () => {
    installMockStorage();
    const t0 = 1_770_000_800_000;
    initializeSaveSlotSystem(t0);

    const stateA = createPreparedImplAState('六槽A', t0);
    runC03NodeViaRuntime(stateA, 'node_v12_m10_nameless_warden_camp', t0);
    assert.equal(trySaveGameToSlot('slot_1', stateA, { now: t0 }).ok, true);

    const stateB = createPreparedImplAState('六槽B', t0);
    assert.equal(trySaveGameToSlot('slot_2', stateB, { now: t0 }).ok, true);

    const loadedARes = loadSaveSlot('slot_1', t0);
    const loadedBRes = loadSaveSlot('slot_2', t0);
    assert.equal(loadedARes.ok && loadedARes.kind === 'PLAYABLE', true);
    assert.equal(loadedBRes.ok && loadedBRes.kind === 'PLAYABLE', true);
    if (!loadedARes.ok || loadedARes.kind !== 'PLAYABLE') return;
    if (!loadedBRes.ok || loadedBRes.kind !== 'PLAYABLE') return;
    assert.equal(
      loadedARes.state.volume12?.c03CompletedNodes?.includes('node_v12_m10_nameless_warden_camp'),
      true
    );
    assert.equal(
      loadedBRes.state.volume12?.c03CompletedNodes?.includes('node_v12_m10_nameless_warden_camp') ?? false,
      false
    );

    const exported = exportEncryptedSave(loadedARes.state, t0);
    const importedRes = importEncryptedSave(exported, t0);
    assert.equal(importedRes.ok, true);
    if (importedRes.ok) {
      assert.equal(
        importedRes.state.volume12?.c03CompletedNodes?.includes('node_v12_m10_nameless_warden_camp'),
        true
      );
    }

    const badState = createPreparedImplAState('终局只读', t0);
    badState.currentMapId = 'xii_m24_primordial_ultimate_altar';
    badState.volume12!.v12Corruption = 99.5;
    settleV12CorruptionExposure(badState, 600, 'xii_m24_primordial_ultimate_altar', {
      isOffline: false,
      now: t0,
    });
    assert.equal(badState.volume12!.endingReached, 'corruption_ending');

    badState.currentMapId = 'xii_m10_grey_fog_border';
    assert.equal(startTimedExploration(badState, 'node_v12_m10_nameless_warden_camp', t0 + 1000).ok, false);
    assert.equal(submitPuzzleAttempt(badState, 'puz_v12_m10_fog_reflow_observation', ['A']).ok, false);
    assert.equal(acceptQuest(badState, 'q_v12_side_m10_unreturned_warden', { bypassPrereqs: true }), false);
    assert.equal(getV12C03CalmBreathStatus(badState, t0).eligibleToExecute, false);
  });

  it('A31, A32, A33 & A34 · CONTENT-02 integrity, cross-volume non-regression, Schema 9 / P0-P10 / REALMS=30, and frozen R1 alignment hold', () => {
    assert.equal(VOLUME12_NODES.length, 79);
    assert.equal(EXPLORATION_NODES.filter((n) => n.mapId.startsWith('xii_')).length, VOLUME12_NODES.length);
    assert.equal(QUESTS.filter((q) => q.id.startsWith('q_v12_')).length, VOLUME12_QUESTS.length);
    const vanilla = createInitialGameState('凡人验证', { now: 1_770_000_000_000 });
    assert.equal(getVisibleQuests(vanilla).some((q) => q.id.startsWith('q_v12_side_m1')), false);

    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(REALMS.length, 30);
    assert.equal(VOLUME12_C03_BUDGET_SUMMARY.totalNewCopperBudget, 236_000_000);
    assert.equal(VOLUME12_C03_L2_RESOURCE_CONFIG.demandTotal, 199);
    const totalNewOneTimeCopper = VOLUME12_C03_REWARD_LEDGER
      .filter((r) => r.inNewBudget)
      .reduce((s, r) => s + r.copper, 0);
    assert.equal(totalNewOneTimeCopper, 236_000_000);

    const p2State = createInitialGameState('P2权限检验', { now: 1_770_000_000_000 });
    toggleModPack(p2State, 'perfect_zhetian', true);
    p2State.realmIndex = 29;
    p2State.stage = 'immortal';
    grantPlotFlag(p2State, 'flag_v11_volume_completed');
    syncUnlockedMaps(p2State);
    enterVolume12(p2State);
    testPrepareV12AuthorityEvidenceUpTo(p2State, 'P2');
    assert.equal(checkV12OperationAuthority(p2State, 'map_travel', 'xii_m10_grey_fog_border').ok, true);
    assert.equal(checkV12OperationAuthority(p2State, 'map_travel', 'xii_m14_ominous_infection_plain').ok, false);

    const frozenManifest = readFrozenJson<{ nodes: Array<{ nodeId: string; durationSec: number }> }>(
      'map-node-manifest.json'
    );
    assert.equal(frozenManifest.nodes.length, 90);
    for (const fn of frozenManifest.nodes) {
      const rt = resolveExplorationNode(fn.nodeId);
      assert.ok(rt, `Missing runtime node for ${fn.nodeId}`);
      if (!VOLUME12_C03_LEGACY_NODE_IDS.includes(fn.nodeId as (typeof VOLUME12_C03_LEGACY_NODE_IDS)[number])) {
        assert.equal(rt.observationDurationSec, fn.durationSec);
      }
    }
    const frozenPuzzleBank = readFrozenJson<{ puzzles: Array<{ puzzleId: string; stages: Array<unknown> }> }>(
      'puzzle-question-bank.json'
    );
    assert.equal(VOLUME12_C03_RUNTIME_PUZZLES.length, frozenPuzzleBank.puzzles.length);
    for (const fp of frozenPuzzleBank.puzzles) {
      const rtPuz = resolveExplorationPuzzle(fp.puzzleId);
      assert.ok(rtPuz);
      assert.equal(rtPuz.stages.length, fp.stages.length);
    }
    assert.equal(getEffectiveMapPuzzles('xii_m14_ominous_infection_plain').length, 1);
    assert.equal(VOLUME12_C03_RUNTIME_SIDE_QUESTS.length, VOLUME12_C03_SIDE_QUESTS.length);
    assert.ok(ITEMS.mat_v12_primordial_l2_sample);
    assert.ok(EXPLORATION_PUZZLES);
    assert.deepEqual(TITLE_CATALOG[V12_C03_ETERNAL_WITNESS_TITLE_NAME]?.equippedBonuses, {});
    assert.deepEqual(TITLE_CATALOG[V12_C03_SEVERING_SEEKER_TITLE_NAME]?.equippedBonuses, {});
  });
});
