import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChronicleView } from '../components/ChronicleView';
import { WorldMapView } from '../components/WorldMapView';
import {
  V11_SAFE_HUB_MAP_ID,
  XI_CH1_ANOMALIES,
  XI_CH1_FACILITIES,
} from './data/aboveHeavensSystemsData';
import { VOLUME11_HISTORICAL_CLUES, VOLUME11_QUESTS } from './data/aboveHeavensWorldData';
import { MAPS } from './data/maps';
import { REALMS } from './data/realms';
import { QUESTS } from './data/techniques';
import { HISTORICAL_CLUE_MAP } from './data/worldLore';
import {
  advanceXiAnomalyObservation,
  compareCh1HistoricalClues,
  enterAboveHeavens,
  reviseCh1HistoricalClue,
} from './systems/aboveHeavensSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity } from './systems/combatSystem';
import { ensureSeaOfRealmsState } from './systems/darkErosionSystem';
import { tickGame } from './systems/engine';
import { investigateExplorationNode } from './systems/explorationSystem';
import { getItemCount } from './systems/inventorySystem';
import { migrateModSaveBucket } from './systems/modSaveMigration';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  canAcceptQuest,
  claimQuestReward,
  getNpcQuestTalkActions,
  interactNpcForQuest,
  resolveQuestDestination,
  syncUnlockedMaps,
} from './systems/questSystem';
import {
  createInitialGameState,
  createNewSaveInSlot,
  exportEncryptedSave,
  guardedSaveGameToSlot,
  importEncryptedSave,
  loadSaveSlot,
  setActiveSlotSession,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { ensureUltimateAncientLandState } from './systems/ultimateAncientLandSystem';
import { GameState } from './types';

function createMockLocalStorage(): Storage {
  const store = new Map<string, string>();
  return {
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
}

function createCh1ReadyState(name = '第一篇余烬测试仙王'): GameState {
  const state = createInitialGameState(name, { now: 1_767_000_000_000 });
  state.stage = 'immortal';
  state.realmIndex = 29;
  state.cultivationXp = 1e20;
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  ensureSeaOfRealmsState(state);
  ensureUltimateAncientLandState(state);
  for (const fl of [
    'flag_v10_ancient_land_entered',
    'flag_v10_realm_sea_cleared',
    'flag_v10_quasi_emperor_slain',
    'flag_v10_finale_cleared',
    'flag_v11_above_heavens_coords',
  ]) {
    grantPlotFlag(state, fl);
  }
  syncUnlockedMaps(state);
  const res = enterAboveHeavens(state, 1_767_000_001_000);
  assert.equal(res.ok, true);
  state.currentMapId = V11_SAFE_HUB_MAP_ID;
  state.codex.monsters['v11_mob_mist_puppet'] = 10;
  return state;
}

describe('Stage XI-17-P2-A: Chapter 1《余烬之境》Complete 6-Stage Mainline, Four Systems, M04 Alt-Route & Save Isolation', () => {
  const originalStorage = (globalThis as { localStorage?: Storage }).localStorage;

  afterEach(() => {
    (globalThis as { localStorage?: Storage }).localStorage = originalStorage;
  });

  it('1. Enforces exact P1 quest ID reuse, Ch1-03 NPC fix, completeQuestId claimed gates & anti-auto-talk guards', () => {
    const ch1Quests = VOLUME11_QUESTS.filter((q) => q.chapter === 1 && q.type === 'main');
    assert.deepEqual(
      ch1Quests.map((q) => q.id),
      [
        'q_v11_ch1_01_enter_ember',
        'q_v11_ch1_02_remnant_traces',
        'q_v11_ch1_03_two_anomalies',
        'q_v11_ch1_04_ancient_palace',
        'q_v11_ch1_05_beneath_embers',
        'q_v11_ch1_06_road_to_lost_city',
      ]
    );
    // Unique IDs across global QUESTS
    assert.equal(new Set(QUESTS.map((q) => q.id)).size, QUESTS.length);

    // Ch1-03 fixed giverNpcId to Shen Yan (Gongshu Shuo only formally enters at Ch1-04)
    const ch103 = ch1Quests.find((q) => q.id === 'q_v11_ch1_03_two_anomalies')!;
    assert.equal(ch103.giverNpcId, 'npc_v11_shen_yan');
    assert.equal(
      ch103.objectives.some((o) => o.targetId === 'npc_v11_gongshu_shuo'),
      false,
      'Gongshu Shuo must not enter mainline in Ch1-03'
    );

    const state = createCh1ReadyState('防串推与门控');
    const shenTalkIdx = ch1Quests[0].objectives.findIndex(
      (o) => o.type === 'talk' && o.targetId === 'npc_v11_shen_yan'
    );
    assert.ok(shenTalkIdx >= 0);

    // Inspecting NPC actions or resolving destination NEVER auto-advances talk
    const actionsBefore = getNpcQuestTalkActions(state, 'npc_v11_shen_yan');
    assert.equal(actionsBefore.length, 1);
    assert.equal(state.quests.q_v11_ch1_01_enter_ember?.progress[shenTalkIdx], 0);
    const dest = resolveQuestDestination(state, 'q_v11_ch1_01_enter_ember');
    assert.ok(dest);
    assert.equal(state.quests.q_v11_ch1_01_enter_ember?.progress[shenTalkIdx], 0);

    // Offline tick NEVER auto-completes talk objectives
    calculateAndApplyOfflineProgress(state, 1800, { now: Date.now(), rng: () => 0.5 });
    assert.equal(state.quests.q_v11_ch1_01_enter_ember?.progress[shenTalkIdx], 0);

    // Explicit talk succeeds once with stage-specific dialogue; repeated talk does not overflow or duplicate
    const talkRes = interactNpcForQuest(state, 'npc_v11_shen_yan', 'q_v11_ch1_01_enter_ember');
    assert.equal(talkRes.ok, true);
    assert.ok(talkRes.dialogueText?.includes('拾烬盟'));
    assert.equal(state.quests.q_v11_ch1_01_enter_ember?.progress[shenTalkIdx], 1);
    assert.equal(interactNpcForQuest(state, 'npc_v11_shen_yan', 'q_v11_ch1_01_enter_ember').ok, false);

    // WorldMapView renders Shen Yan NPC talk button cleanly without advancing state
    const stats = computeDerivedStats(state);
    const noop = () => {};
    renderToStaticMarkup(
      React.createElement(WorldMapView, {
        state,
        stats,
        preferredNpcId: 'npc_v11_ning_wei',
        onTravelMap: noop,
        onStartCombat: noop,
        onBuyShopItem: noop,
        onRestSafeZone: noop,
        onAcceptQuest: noop,
        onClaimQuest: noop,
        onGoToQuest: noop,
        onStartGather: noop,
        onExploreClue: noop,
        onInteractCharacter: noop,
      })
    );
    const ningIdx = ch1Quests[0].objectives.findIndex(
      (o) => o.type === 'talk' && o.targetId === 'npc_v11_ning_wei'
    );
    assert.equal(state.quests.q_v11_ch1_01_enter_ember?.progress[ningIdx], 0);
  });

  it('2. Completes entire Ch1-01..Ch1-06 mainline WITHOUT ever entering XI-M04, unlocks XI-M05 only on claimed, and preserves M04 optional branch + relics', () => {
    const state = createCh1ReadyState('零进M04通关者');
    assert.equal(MAPS.xi_m03_ancient_palace_ruins.sourceOrigin, 'game_original');

    // === Ch1-01: 踏入余烬 ===
    assert.equal(investigateExplorationNode(state, 'node_xi_m01_arrival_survey').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m01_ember_relic').ok, true);
    assert.ok(getItemCount(state, 'item_xi_ch1_ember_rubbing') >= 1);
    assert.equal(interactNpcForQuest(state, 'npc_v11_shen_yan', 'q_v11_ch1_01_enter_ember').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_ch1_01_enter_ember').ok, true);
    assert.ok(state.lore.discoveredClues.includes('clue_xi_m01_ember_cataclysm'));
    assert.equal(investigateExplorationNode(state, 'node_xi_m01_outer_pit').ok, true);

    // Completed Ch1-01 but not yet claimed -> M02 & M04 stay LOCKED (P0-R1 completeQuestId rule)
    assert.equal(state.quests.q_v11_ch1_01_enter_ember?.status, 'completed');
    assert.equal(state.unlockedMaps.includes('xi_m02_crimson_coast'), false);
    assert.equal(canAcceptQuest(state, 'q_v11_ch1_02_remnant_traces'), false);

    // Claim Ch1-01 -> unlocks M02, M04, and offers Ch1-02; duplicate claim fails
    assert.equal(claimQuestReward(state, 'q_v11_ch1_01_enter_ember').ok, true);
    assert.equal(claimQuestReward(state, 'q_v11_ch1_01_enter_ember').ok, false);
    assert.ok(state.unlockedMaps.includes('xi_m02_crimson_coast'));
    assert.ok(state.unlockedMaps.includes('xi_m04_fractured_stone_plain'));
    assert.ok(state.aboveHeavens?.xiKeyEvents?.includes('XI-E01'));

    const ensureActive = (qId: string) => {
      if (!state.quests[qId]) {
        assert.equal(canAcceptQuest(state, qId), true, `Should be able to accept ${qId}`);
        assert.equal(acceptQuest(state, qId), true, `Failed accepting ${qId}`);
      }
      assert.equal(state.quests[qId]?.status, 'active', `Quest ${qId} must be active`);
    };

    // === Ch1-02: 残存的痕迹 ===
    ensureActive('q_v11_ch1_02_remnant_traces');
    assert.equal(investigateExplorationNode(state, 'node_xi_m01_layered_ash').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m02_shore_arrival').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m02_crimson_stele').ok, true);
    assert.ok(state.lore.discoveredClues.includes('clue_xi_m02_crimson_env'));
    assert.equal(compareCh1HistoricalClues(state, 'compare_clues_m01_m02').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_ch1_02_remnant_traces').ok, true);
    assert.equal(claimQuestReward(state, 'q_v11_ch1_02_remnant_traces').ok, true);
    // P1 OR topology: M03 unlocks via flag_xi_m02_clue_done even with ZERO M04 visit!
    assert.ok(state.unlockedMaps.includes('xi_m03_ancient_palace_ruins'));
    assert.equal(state.lore.plotFlags.includes('flag_xi_m04_alt_route'), false);

    // === Ch1-03: 两种异常 (Path B in M02 — NEVER step into M04!) ===
    const corruptionBeforeCh103 = state.aboveHeavens!.v11Corruption;
    ensureActive('q_v11_ch1_03_two_anomalies');
    assert.equal(investigateExplorationNode(state, 'node_xi_m01_env_anomaly').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m02_env_echo').ok, true);
    // Alternate Path B on M02 remote platform grants spatial evidence deterministically
    assert.equal(investigateExplorationNode(state, 'node_xi_m02_spatial_glimpse').ok, true);
    assert.ok(state.lore.plotFlags.includes('flag_xi_ch1_spatial_evid'));
    assert.ok(state.lore.discoveredClues.includes('clue_xi_m04_spatial_anomaly'));
    // Anomaly 3-tier observation & zero-cost strategy handling does NOT mutate v11Corruption
    assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m01_ash_stagnation', 'identify').ok, true);
    assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m01_ash_stagnation', 'investigate').ok, true);
    assert.equal(
      advanceXiAnomalyObservation(state, 'anom_xi_m02_remote_refraction', { strategy: 'study' }).ok,
      true
    );
    assert.equal(state.aboveHeavens!.v11Corruption, corruptionBeforeCh103);
    assert.equal(interactNpcForQuest(state, 'npc_v11_shen_yan', 'q_v11_ch1_03_two_anomalies').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_ch1_03_two_anomalies').ok, true);
    assert.equal(claimQuestReward(state, 'q_v11_ch1_03_two_anomalies').ok, true);

    // === Ch1-04: 古殿遗迹 (Deterministic materials + facility restoration + non-blocking relics) ===
    ensureActive('q_v11_ch1_04_ancient_palace');
    assert.equal(investigateExplorationNode(state, 'node_xi_m03_palace_gate').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m03_remnant_ward').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m03_broken_rig').ok, true);
    assert.ok(getItemCount(state, 'item_xi_ch1_copper_pivot') >= 3);
    assert.ok(getItemCount(state, 'mat_v11_sky_gold_grain') >= 12);
    assert.ok(getItemCount(state, 'mat_v11_origin_rune_plate') >= 8);
    assert.equal(interactNpcForQuest(state, 'npc_v11_gongshu_shuo', 'q_v11_ch1_04_ancient_palace').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m03_nameless_record').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m03_dilu_trace').ok, true);
    assert.ok(state.lore.discoveredClues.includes('clue_xi_m03_palace_dilu'));
    assert.equal(investigateExplorationNode(state, 'node_xi_m03_initial_restore').ok, true);
    assert.equal(state.aboveHeavens?.xiFacilityRestorations?.xi_fac_m03_pulse_astrolabe?.stage, 1);
    assert.equal(claimQuestReward(state, 'q_v11_ch1_04_ancient_palace').ok, true);
    assert.ok(state.aboveHeavens?.xiKeyEvents?.includes('XI-E03'));

    // XI-DV03 milestone & XI-AC02 optional relic acquisition (do NOT claim before advancing Ch1-05 to prove optionality)
    assert.ok(state.lore.plotFlags.includes('flag_xi_relic_dv03_acquired'));
    assert.ok(state.codex.items.includes('relic_xi_dv03_rune_shard'));

    // === Ch1-05: 余烬之下 ===
    ensureActive('q_v11_ch1_05_beneath_embers');
    assert.equal(compareCh1HistoricalClues(state, 'xi_ch1_beneath_embers_synthesis').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_gongshu_shuo', 'q_v11_ch1_05_beneath_embers').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_ch1_05_beneath_embers').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_shen_yan', 'q_v11_ch1_05_beneath_embers').ok, true);
    assert.equal(claimQuestReward(state, 'q_v11_ch1_05_beneath_embers').ok, true);
    assert.ok(state.aboveHeavens?.xiKeyEvents?.includes('XI-E02'));
    // Original discovery text preserved + revisions appended non-destructively
    assert.ok(
      (state.aboveHeavens?.xiClueRevisions?.clue_xi_m01_ember_cataclysm?.length ?? 0) >= 2
    );
    assert.ok(HISTORICAL_CLUE_MAP.clue_xi_m01_ember_cataclysm.originalEvidence);

    // === Ch1-06: 通往失落之城 (even without collecting XI-AC02!) ===
    ensureActive('q_v11_ch1_06_road_to_lost_city');
    assert.equal(investigateExplorationNode(state, 'node_xi_m03_stable_reading').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_gongshu_shuo', 'q_v11_ch1_06_road_to_lost_city').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_ch1_06_road_to_lost_city').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_shen_yan', 'q_v11_ch1_06_road_to_lost_city').ok, true);
    assert.equal(state.quests.q_v11_ch1_06_road_to_lost_city?.status, 'completed');
    // M05 MUST stay locked until Ch1-06 reward is CLAIMED
    assert.equal(state.unlockedMaps.includes('xi_m05_lost_sky_city'), false);

    assert.equal(claimQuestReward(state, 'q_v11_ch1_06_road_to_lost_city').ok, true);
    assert.ok(state.unlockedMaps.includes('xi_m05_lost_sky_city'));
    assert.ok(state.aboveHeavens?.completedChapters.includes(1));
    assert.ok(state.lore.plotFlags.includes('flag_xi_ch1_complete'));
    // Can now also collect optional XI-AC02 & M04 depth node without conflict
    assert.equal(investigateExplorationNode(state, 'node_xi_m03_nameless_bell').ok, true);
    assert.ok(state.codex.items.includes('relic_xi_ac02_nameless_bell'));
    assert.equal(investigateExplorationNode(state, 'node_xi_m04_spatial_rift').ok, true);
    assert.ok(state.lore.plotFlags.includes('flag_xi_m04_alt_route'));
  });

  it('3. Separates four systems, resists combat defeat rollback, renders Chronicle revisions & protects canon invariants', () => {
    const state = createCh1ReadyState('四系统与防回滚');
    assert.equal(investigateExplorationNode(state, 'node_xi_m01_arrival_survey').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m01_ember_relic').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_ch1_01_enter_ember').ok, true);
    assert.equal(
      reviseCh1HistoricalClue(state, 'clue_xi_m01_ember_cataclysm', {
        stageCode: 'Ch1-01·自注',
        note: '保留不确定性注记：不可删除原始证据',
        confidence: '待证',
      }).ok,
      true
    );

    // Defeat in combat on XI-M01 retreats to safe hub but NEVER rolls back historical clues or revisions
    state.currentMapId = 'xi_m01_ember_wasteland';
    state.inventory = [];
    state.currentHp = 1;
    assert.equal(startCombatActivity(state, 'xi_m01_ember_wasteland', 'v11_mob_mist_puppet', true).ok, true);
    for (let i = 0; i < 60; i += 1) {
      if (state.activity.type !== 'combat') break;
      tickGame(state, 0.5, { now: Date.now(), rng: () => 0.99 });
    }
    assert.equal(state.currentMapId, V11_SAFE_HUB_MAP_ID);
    assert.ok(state.lore.discoveredClues.includes('clue_xi_m01_ember_cataclysm'));
    assert.equal(
      state.aboveHeavens?.xiClueRevisions?.clue_xi_m01_ember_cataclysm?.length,
      1
    );

    // Anomaly disposal 'bypass' does NOT alter historical clue interpretation or v11Corruption
    state.aboveHeavens!.v11Corruption = 0;
    const revCountBefore = state.aboveHeavens!.xiClueRevisions!.clue_xi_m01_ember_cataclysm.length;
    assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m01_ash_stagnation', { strategy: 'bypass' }).ok, true);
    assert.equal(state.aboveHeavens!.v11Corruption, 0);
    assert.equal(state.aboveHeavens!.xiClueRevisions!.clue_xi_m01_ember_cataclysm.length, revCountBefore);

    // ChronicleView SSR renders revision block cleanly
    const chrHtml = renderToStaticMarkup(
      React.createElement(ChronicleView, {
        state,
        onAcceptClue: () => {},
        onExploreClue: () => {},
        onNavigateToMap: () => {},
        onInteractCharacter: () => {},
        onCompleteProjection: () => {},
        onClaimInheritance: () => {},
        onCompareCh1Clues: () => {},
      })
    );
    assert.ok(chrHtml.includes('已探伏笔'));

    // Canon & 30-realm protection
    assert.equal(REALMS.length, 30);
    assert.equal(state.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.ultimateCoreDeepSealed, true);
    assert.equal(state.ultimateAncientLand?.playerReplacesShiHaoFinalBattle, false);
    assert.equal(state.aboveHeavens?.canonUltimateTrueBodiesUntouched, true);
  });

  it('4. Isolates six save slots, preserves Mod OFF/ON & legacy migration, and round-trips WDCS1 losslessly', () => {
    (globalThis as { localStorage?: Storage }).localStorage = createMockLocalStorage();
    const now = 1_767_000_000_000;

    // Slot 1 runs Ch1 progress + acquires XI-AC02 relic
    const c1 = createNewSaveInSlot('slot_1', { playerName: '一槽余烬行者', now });
    const c2 = createNewSaveInSlot('slot_2', { playerName: '二槽纯净原版', now: now + 100 });
    assert.ok(c1.ok && c2.ok);
    if (!c1.ok || !c2.ok) return;

    const s1 = structuredClone(c1.state);
    s1.stage = 'immortal';
    s1.realmIndex = 29;
    toggleModPack(s1, 'perfect_zhetian', true, { bypassRealmLock: true });
    for (const fl of ['flag_v10_ancient_land_entered', 'flag_v11_above_heavens_coords']) {
      grantPlotFlag(s1, fl);
    }
    syncUnlockedMaps(s1);
    assert.equal(enterAboveHeavens(s1, now + 500).ok, true);
    s1.currentMapId = V11_SAFE_HUB_MAP_ID;
    s1.unlockedMaps.push('xi_m03_ancient_palace_ruins');
    assert.equal(investigateExplorationNode(s1, 'node_xi_m01_arrival_survey').ok, true);
    assert.equal(investigateExplorationNode(s1, 'node_xi_m01_ember_relic').ok, true);
    assert.equal(interactNpcForQuest(s1, 'npc_v11_ning_wei', 'q_v11_ch1_01_enter_ember').ok, true);
    assert.equal(advanceXiAnomalyObservation(s1, 'anom_xi_m01_ash_stagnation', { strategy: 'study' }).ok, true);
    s1.codex.items.push('relic_xi_ac02_nameless_bell');
    const saveRes1 = trySaveGameToSlot('slot_1', s1, { now: now + 1000 });
    assert.equal(saveRes1.ok, true);

    // Slot 2 stays completely isolated with different saveId & zero Ch1 state
    const s2 = structuredClone(c2.state);
    assert.notEqual(s2.saveId, s1.saveId);
    assert.equal(s2.aboveHeavens, undefined);
    assert.equal(trySaveGameToSlot('slot_2', s2, { now: now + 1200 }).ok, true);

    // Verify slotId / saveId / sessionEpoch guard
    const activeCtx = {
      slotId: 'slot_1' as const,
      expectedSaveId: s1.saveId,
      sessionEpoch: 1,
    };
    setActiveSlotSession(activeCtx);
    const wrongSaveIdGuard = guardedSaveGameToSlot('slot_1', s2, {
      loadStatus: 'VALID',
      gameStateInitialized: true,
      isSandboxMode: false,
      expectedSaveId: s1.saveId,
      allowSaveIdChange: false,
      slotId: 'slot_1',
      enforceActiveSession: true,
      now: Date.now(),
    });
    assert.equal(wrongSaveIdGuard.ok, false);
    setActiveSlotSession({ ...activeCtx, sessionEpoch: 2 });
    const staleEpochGuard = guardedSaveGameToSlot('slot_1', s1, {
      loadStatus: 'VALID',
      gameStateInitialized: true,
      isSandboxMode: false,
      expectedSaveId: s1.saveId,
      allowSaveIdChange: false,
      slotId: 'slot_1',
      capturedSession: activeCtx,
      enforceActiveSession: true,
      now: Date.now(),
    });
    assert.equal(staleEpochGuard.ok, false);
    setActiveSlotSession(null);

    const loadRes1 = loadSaveSlot('slot_1', now + 1500);
    const loadRes2 = loadSaveSlot('slot_2', now + 1500);
    assert.ok(loadRes1.ok && loadRes2.ok);
    if (!loadRes1.ok || !loadRes2.ok) return;
    const loaded1 = loadRes1.state;
    const loaded2 = loadRes2.state;
    assert.ok(loaded1.lore.discoveredClues.includes('clue_xi_m01_ember_cataclysm'));
    assert.equal(loaded2.lore.discoveredClues.includes('clue_xi_m01_ember_cataclysm'), false);
    assert.equal(loaded2.aboveHeavens, undefined);

    // Mod OFF/ON isolation isolates codex relic & all new AboveHeavensState Ch1 fields
    toggleModPack(loaded1, 'perfect_zhetian', false, { bypassRealmLock: true });
    assert.equal(loaded1.aboveHeavens === undefined, true);
    assert.equal(loaded1.codex.items.includes('relic_xi_ac02_nameless_bell'), false);
    const bucket = loaded1.modSaves?.perfect_zhetian;
    assert.ok(bucket?.modCodexItems?.includes('relic_xi_ac02_nameless_bell'));
    assert.equal(bucket?.aboveHeavens?.xiAnomalyRecords?.anom_xi_m01_ash_stagnation?.handlingStrategy, 'study');

    // Legacy bucket missing new P2-A fields migrates safely without losing pre-existing data
    const legacyBucket = JSON.parse(JSON.stringify(bucket));
    delete legacyBucket.aboveHeavens.xiClueRevisions;
    delete legacyBucket.aboveHeavens.xiVerifiedClueCompares;
    delete legacyBucket.aboveHeavens.xiAnomalyRecords;
    delete legacyBucket.aboveHeavens.xiFacilityRestorations;
    const migratedBucket = migrateModSaveBucket(legacyBucket);
    assert.deepEqual(migratedBucket.aboveHeavens?.xiClueRevisions, {});
    assert.deepEqual(migratedBucket.aboveHeavens?.xiAnomalyRecords, {});
    assert.deepEqual(migratedBucket.aboveHeavens?.xiFacilityRestorations, {});

    // Mod ON restores + WDCS1 round-trip preserves everything identically
    toggleModPack(loaded1, 'perfect_zhetian', true, { bypassRealmLock: true });
    assert.ok(loaded1.codex.items.includes('relic_xi_ac02_nameless_bell'));
    assert.equal(
      loaded1.aboveHeavens?.xiAnomalyRecords?.anom_xi_m01_ash_stagnation?.handlingStrategy,
      'study'
    );

    const token = exportEncryptedSave(loaded1, Date.now());
    const imported = importEncryptedSave(token, Date.now());
    if (!imported.ok) throw new Error(imported.reason);
    assert.ok(imported.state.lore.discoveredClues.includes('clue_xi_m01_ember_cataclysm'));
    assert.ok(imported.state.codex.items.includes('relic_xi_ac02_nameless_bell'));
    assert.equal(
      imported.state.aboveHeavens?.xiAnomalyRecords?.anom_xi_m01_ash_stagnation?.handlingStrategy,
      'study'
    );
    assert.equal(XI_CH1_ANOMALIES.length, 4);
    assert.equal(XI_CH1_FACILITIES.length, 1);
    assert.equal(
      VOLUME11_HISTORICAL_CLUES.filter(
        (c) =>
          c.id === 'clue_xi_m01_ember_cataclysm' ||
          c.id === 'clue_xi_m02_crimson_env' ||
          c.id === 'clue_xi_m04_spatial_anomaly' ||
          c.id === 'clue_xi_m03_palace_dilu'
      ).length,
      4
    );
  });
});
