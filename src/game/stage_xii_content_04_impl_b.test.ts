import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CombatView } from '../components/CombatView';
import { ITEMS } from './data/items';
import { MAPS, MONSTERS } from './data/maps';
import { REALMS } from './data/realms';
import { GATHERING_ACTIONS } from './data/skills';
import {
  VOLUME12_C04_CHAPTER_CHALLENGES,
  VOLUME12_C04_CORE_BOSS_MECHANICS,
  VOLUME12_C04_MAIN_QUESTS,
  VOLUME12_C04_NEW_BOSS_IDS,
  VOLUME12_C04_NODES,
  VOLUME12_C04_PUZZLES,
  VOLUME12_C04_SIDE_QUESTS,
  VOLUME12_C04_TEN_PALACE_MECHANICS,
} from './data/volume12Content04Data';
import {
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_CORE_MAP_IDS,
  VOLUME12_MONSTERS,
} from './data/volume12WorldData';
import {
  isMultiPhaseMonster,
  simulateOfflineMultiPhaseBossEncounter,
} from './systems/bossPhaseEngine';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  applyCombatPlayerHpRecovery,
  checkBossAvailability,
  getEffectiveRespawnSec,
  simulatePeriodicEncounter,
  startCombatActivity,
  tickCombat,
} from './systems/combatSystem';
import { startGatheringActivity, stopActivity, tickGame } from './systems/engine';
import {
  isNodePrereqMet,
  resolveExplorationNode,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { getItemCount } from './systems/inventorySystem';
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
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  serializeGameStateToJson,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import {
  applyV12C04BossDamage,
  clearV12C04CombatRuntime,
  consumeV12C04SpecialAttackOnSwing,
  getV12C04BossRuntimeModifiers,
  getV12C04CombatHudSnapshot,
  isV12C04CombatMechMonster,
  recordV12C04EffectiveBossAttack,
  resolveVerifiedV12C04PrepSnapshot,
  tickV12C04CombatMechanics,
  V12_C04_BOSS_MECH_IDS,
  V12_C04_TEN_PALACE_IDS,
} from './systems/volume12C04CombatMech';
import {
  getV12C04AllChapterChallengeStatuses,
  getV12C04CollectionOverview,
  getV12C04PrepStatusForBoss,
  isV12C04BossActivatedInBuild,
  isV12C04StageActivatedInBuild,
  tryTriggerV12C04RewardSettlement,
} from './systems/volume12Content04System';
import {
  applyV12Corruption,
  cloneVolume12State,
  enterVolume12,
  evaluateV12CombatMechFactor,
  evaluateV12ShatterOriginReadiness,
  getV12CorruptionResistance,
  settleV12CorruptionExposure,
  V12_CORRUPTION_OFFLINE_CAP,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
} from './testHelpers/v12TestHelpers';
import type { DerivedStats, GameState, Volume12AuthorityLevel } from './types';

const FROZEN_DIR = path.resolve(
  process.cwd(),
  'docs/design/volume12/content04/frozen'
);

function readFrozenJson<T>(filename: string): T {
  return JSON.parse(fs.readFileSync(path.join(FROZEN_DIR, filename), 'utf8')) as T;
}

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

afterEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
});

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

let cachedBaseDerivedStats: DerivedStats | null = null;
function makeStats(overrides: Partial<DerivedStats> = {}): DerivedStats {
  if (!cachedBaseDerivedStats) {
    cachedBaseDerivedStats = computeDerivedStats(
      createInitialGameState('基线面板', { now: 1_772_500_000_000 })
    );
  }
  return {
    ...cachedBaseDerivedStats,
    maxHp: 8.5e28,
    maxQi: 5e27,
    atk: 3.2e26,
    def: 8.0e25,
    qiRegen: 0,
    critRate: 0,
    critDmg: 2.0,
    dodgeRate: 0,
    hitRate: 1.0,
    comboRate: 0,
    dmgReduction: 0.5,
    armorPen: 1.0,
    attackSpeed: 2.38,
    ...overrides,
  };
}

function createCoreCombatState(
  name = 'IMPL-B测试',
  authority: Volume12AuthorityLevel = 'P7',
  now = 1_772_500_000_000
): GameState {
  const state = createInitialGameState(name, { now });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.level = 345;
  state.lastSavedAt = now;
  enterVolume12(state);
  testPrepareV12AuthorityEvidenceUpTo(state, authority);
  syncUnlockedMaps(state);
  for (const mapId of [
    'xii_m10_grey_fog_border',
    'xii_m16_jidao_severed_mountain',
    ...VOLUME12_CORE_MAP_IDS,
  ]) {
    if (!state.unlockedMaps.includes(mapId)) {
      state.unlockedMaps.push(mapId);
    }
  }
  state.currentHp = 1e30;
  state.codex.monsters.v12_mob_core_legion_xianwang = 2;
  state.volume12!.v12CorruptionLastSettledAt = now;
  state.currentMapId = 'xii_m19_dark_stone_palaces';
  state.bossRespawns = {};
  return state;
}

function solveC04PuzzleStages(state: GameState, puzzleId: string, maxStages?: number) {
  const spec = VOLUME12_C04_PUZZLES.find((p) => p.puzzleId === puzzleId);
  assert.ok(spec, `Missing puzzle ${puzzleId}`);
  const prevMap = state.currentMapId;
  state.currentMapId = spec.mapId;
  const limit = maxStages !== undefined ? Math.min(maxStages, spec.stages.length) : spec.stages.length;
  const startStage = state.exploration.puzzles[puzzleId]?.currentStage ?? 0;
  for (let i = startStage; i < limit; i += 1) {
    const res = submitPuzzleAttempt(state, puzzleId, [spec.stages[i].answerOptionId]);
    assert.equal(res.ok, true, `Failed ${puzzleId} stage ${i + 1}: ${res.message}`);
  }
  state.currentMapId = prevMap;
}

function completeNodeDirect(state: GameState, nodeId: string, now = 1_772_500_000_000) {
  const def = resolveExplorationNode(nodeId);
  assert.ok(def, `Missing node ${nodeId}`);
  if (!def.repeatable && state.exploration.completedNodes.includes(nodeId)) return;
  state.currentMapId = def.mapId;
  if (def.puzzleId && VOLUME12_C04_PUZZLES.some((p) => p.puzzleId === def.puzzleId)) {
    if (!state.exploration.puzzles[def.puzzleId]?.solved) {
      solveC04PuzzleStages(state, def.puzzleId);
    }
  }
  const origDateNow = Date.now;
  let clock = now;
  Date.now = () => clock;
  try {
    const st = startTimedExploration(state, nodeId, clock);
    assert.equal(st.ok, true, `Failed start node ${nodeId}: ${st.message}`);
    const dur = def.observationDurationSec ?? 3;
    clock += dur * 1000;
    tickExplorationTimers(state, dur, { now: clock });
  } finally {
    Date.now = origDateNow;
  }
}

function setupWardenFullPrep(state: GameState, now = 1_772_500_000_000) {
  completeNodeDirect(state, 'node_v12_m18_legion_orders_audit', now);
  completeNodeDirect(state, 'node_v12_m18_perimeter_seal_telemetry', now + 10_000);
  completeNodeDirect(state, 'node_v12_c04_m18_04', now + 20_000);
  completeNodeDirect(state, 'node_v12_c04_m18_02', now + 30_000);
  solveC04PuzzleStages(state, 'puz_v12_c04_k03_bastion_array');
  completeNodeDirect(state, 'node_v12_c04_m18_07', now + 40_000);
  completeNodeDirect(state, 'node_v12_c04_m18_09', now + 50_000);
  completeNodeDirect(state, 'node_v12_c04_m18_11', now + 60_000);
  state.currentMapId = 'xii_m18_myriad_emperor_bastion';
  acceptQuest(state, 'q_v12_c04_side_03', { bypassPrereqs: true });
  syncQuestProgress(state);
  assert.equal(claimQuestReward(state, 'q_v12_c04_side_03').ok, true);
}

function setupK05Prep(state: GameState, stages: 2 | 5, now = 1_772_500_000_000) {
  completeNodeDirect(state, 'node_v12_m18_legion_orders_audit', now);
  completeNodeDirect(state, 'node_v12_m18_perimeter_seal_telemetry', now + 10_000);
  completeNodeDirect(state, 'node_v12_m19_palaces_survey', now + 20_000);
  completeNodeDirect(state, 'node_v12_m19_palace_anomaly_array', now + 30_000);
  solveC04PuzzleStages(state, 'puz_v12_c04_k05_ten_palaces_dao', stages);
}

function setupK06Prep(state: GameState, stages: 2 | 4, now = 1_772_500_000_000) {
  completeNodeDirect(state, 'node_v12_m18_legion_orders_audit', now);
  completeNodeDirect(state, 'node_v12_m18_perimeter_seal_telemetry', now + 10_000);
  completeNodeDirect(state, 'node_v12_m19_palaces_survey', now + 20_000);
  completeNodeDirect(state, 'node_v12_m19_palace_anomaly_array', now + 30_000);
  solveC04PuzzleStages(state, 'puz_v12_c04_k06_consciousness_array', stages);
}

function setupEchoPrep(state: GameState, opts: { k09?: boolean; k10?: boolean }, now = 1_772_500_000_000) {
  completeNodeDirect(state, 'node_v12_c04_m21_01', now);
  completeNodeDirect(state, 'node_v12_c04_m21_02', now + 5_000);
  completeNodeDirect(state, 'node_v12_m21_consciousness_spectrum', now + 10_000);
  completeNodeDirect(state, 'node_v12_m21_deep_vein_cross_verify', now + 15_000);
  if (opts.k09) {
    solveC04PuzzleStages(state, 'puz_v12_c04_k09_consciousness_spectrum');
  }
  if (opts.k10) {
    // Advance XII-21 non-repeat nodes in topological prerequisite order to unlock K10 (node_v12_c04_m21_10)
    const m21Nodes = VOLUME12_C04_NODES.filter(
      (n) => n.mapId === 'xii_m21_plateau_consciousness_abyss' && n.nodeType !== 'repeat'
    ).map((n) => n.nodeId);
    let t = now + 20_000;
    for (let pass = 0; pass < 10 && !state.exploration.completedNodes.includes('node_v12_c04_m21_10'); pass += 1) {
      for (const nId of m21Nodes) {
        if (!state.exploration.completedNodes.includes(nId)) {
          const def = resolveExplorationNode(nId);
          if (def && isNodePrereqMet(state, def, { ignoreOnMap: true }).ok) {
            completeNodeDirect(state, nId, t);
            t += 5_000;
          }
        }
      }
    }
    solveC04PuzzleStages(state, 'puz_v12_c04_k10_cross_verify');
  }
}

function buildAuthenticR29State(tier: 'Low' | 'Normal' | 'High', now = 1_772_500_000_000): GameState {
  const s = createCoreCombatState(`R29_${tier}`, 'P7', now);
  s.level = tier === 'Low' ? 335 : tier === 'Normal' ? 345 : 355;
  for (const skId of Object.keys(s.skills) as Array<keyof typeof s.skills>) {
    s.skills[skId].level = tier === 'Low' ? 180 : tier === 'Normal' ? 260 : 340;
  }
  s.volume12!.daoTraceInsight = tier === 'Low' ? 75 : tier === 'Normal' ? 115 : 150;
  return s;
}

describe('Stage XII-CONTENT-04-IMPL-B: Core 13 Boss Formal Mechanisms, Prep, HUD & Real Engine Verification', () => {
  it('B01-B07: Activates 12 new Bosses + Palace Emperor, enforces map/authority/respawn=3600s, targetOrder=6/6/7, & non-ancestor isolation', () => {
    const now = 1_772_500_000_000;
    const state = createCoreCombatState('激活与阶位', 'P7', now);

    assert.equal(isV12C04StageActivatedInBuild('IMPL-B'), true);
    assert.equal(isV12C04StageActivatedInBuild('IMPL-C'), true);
    assert.equal(V12_C04_TEN_PALACE_IDS.size, 10);
    assert.equal(V12_C04_BOSS_MECH_IDS.size, 13);
    assert.equal(VOLUME12_C04_NEW_BOSS_IDS.length, 12);

    const frozenMonsters = readFrozenJson<{
      monsters: Array<{
        id: string;
        status: string;
        hp: number;
        atk: number;
        def: number;
        atkSpeed: number;
        respawnSec: number;
        effectiveRespawnSec: number;
        targetOrder: number;
        mapId: string;
        v12BossCategory: string | null;
      }>;
    }>('monster-config.json').monsters;

    assert.equal(frozenMonsters.length, 14);
    for (const fm of frozenMonsters) {
      const mDef = MONSTERS[fm.id];
      assert.ok(mDef, `Missing MONSTERS[${fm.id}]`);
      assert.equal(mDef.hp, fm.hp);
      assert.equal(mDef.atk, fm.atk);
      assert.equal(mDef.def, fm.def);
      assert.equal(mDef.isV12PlateauEntity, true);
      assert.equal(mDef.v12BossCategory ?? null, null);
      assert.notEqual(mDef.v12BossCategory, 'v12_ancestor');

      if (fm.status === 'new_formal') {
        assert.equal(isV12C04CombatMechMonster(fm.id), true);
        assert.equal(isV12C04BossActivatedInBuild(fm.id), true);
        assert.notEqual(mDef.excludeFromRandomMapPool, true);
        assert.equal(getEffectiveRespawnSec(mDef), 3600);
        assert.ok(MAPS[mDef.mapId]);

        // Cross-map challenge rejected
        assert.equal(
          startCombatActivity(state, 'xii_m17_ancestor_slumber_gate', fm.id, false, now).ok,
          false
        );

        // Correct map challenge succeeds under P7
        state.currentMapId = fm.mapId;
        assert.equal(checkBossAvailability(state, mDef, now).available, true);
        assert.equal(startCombatActivity(state, fm.mapId, fm.id, false, now).ok, true);
        assert.ok(state.combat.c04Mech, `c04Mech should initialize for ${fm.id}`);
        assert.equal(state.combat.c04Mech!.monsterId, fm.id);
        stopActivity(state, now);
      }
    }

    // TargetOrder verification via observable evaluateV12CombatMechFactor progression:
    // city_warden & Ten-Palaces have targetOrder=6 (same factor), consciousness_echo=7 (strictly lower offenseMult than 6),
    // palace_emperor & altar_protector=8 (strictly lower than 7), Ancestors=10, Plateau Consciousness=11
    const orderState = createCoreCombatState('阶位差验证', 'P7', now);
    orderState.volume12!.r29InternalTier = 7;
    orderState.volume12!.r29StageId = 'r29_half_jidao_7';
    orderState.volume12!.jidaoSubStage = 'none';
    const fWarden = evaluateV12CombatMechFactor(orderState, MONSTERS.v12_boss_core_city_warden);
    const fBlood = evaluateV12CombatMechFactor(orderState, MONSTERS.v12_boss_core_attendant_blood);
    const fEcho = evaluateV12CombatMechFactor(orderState, MONSTERS.v12_boss_core_consciousness_echo);
    const fEmperor = evaluateV12CombatMechFactor(orderState, MONSTERS.v12_boss_core_palace_emperor);
    const fAltar = evaluateV12CombatMechFactor(orderState, MONSTERS.v12_boss_anlan_altar_protector);
    const fAnc = evaluateV12CombatMechFactor(orderState, MONSTERS[VOLUME12_ANCESTOR_BOSS_IDS[0]]);
    const fConsc = evaluateV12CombatMechFactor(orderState, MONSTERS.v12_boss_plateau_consciousness);
    assert.equal(fWarden.offenseMult, fBlood.offenseMult);
    assert.equal(fWarden.defenseTakenMult, fBlood.defenseTakenMult);
    assert.ok(fWarden.offenseMult > fEcho.offenseMult, 'targetOrder 6 > 7 offense');
    assert.ok(fEcho.offenseMult > fEmperor.offenseMult, 'targetOrder 7 > 8 offense');
    assert.equal(fEmperor.offenseMult, fAltar.offenseMult);
    assert.ok(fEmperor.offenseMult > fAnc.offenseMult, 'targetOrder 8 > 10 offense');
    assert.ok(fAnc.offenseMult >= fConsc.offenseMult);

    // Palace Emperor preserves phases: [] and no forced phase locks
    const emp = VOLUME12_MONSTERS.v12_boss_core_palace_emperor;
    assert.deepEqual(emp.phases ?? [], []);
    assert.equal(isMultiPhaseMonster(emp), false);

    // Cross-volume non-V12 monster unaffected
    const wildBoarFactor = evaluateV12CombatMechFactor(state, MONSTERS.wild_boar);
    assert.equal(wildBoarFactor.active, false);
    assert.equal(wildBoarFactor.offenseMult, 1);
    assert.equal(wildBoarFactor.defenseTakenMult, 1);
    assert.equal(isV12C04CombatMechMonster('wild_boar'), false);
    assert.equal(isV12C04CombatMechMonster('v12_boss_anlan_altar_protector'), false);

    // Insufficient authority P4 cannot start XII-19/XII-21 Bosses
    const lowAuth = createCoreCombatState('权限不足', 'P4', now);
    lowAuth.currentMapId = 'xii_m19_dark_stone_palaces';
    assert.equal(
      startCombatActivity(lowAuth, 'xii_m19_dark_stone_palaces', 'v12_boss_core_attendant_blood', false, now).ok,
      false
    );
    lowAuth.currentMapId = 'xii_m21_plateau_consciousness_abyss';
    assert.equal(
      startCombatActivity(lowAuth, 'xii_m21_plateau_consciousness_abyss', 'v12_boss_core_consciousness_echo', false, now).ok,
      false
    );

    // Bad-ending read-only blocks all new Boss challenges
    const badEnd = createCoreCombatState('坏结局拦截', 'P7', now);
    badEnd.currentMapId = 'xii_m18_myriad_emperor_bastion';
    badEnd.volume12!.endingReached = 'corruption_ending';
    assert.equal(
      startCombatActivity(badEnd, 'xii_m18_myriad_emperor_bastion', 'v12_boss_core_city_warden', false, now).ok,
      false
    );

    // Killing all 12 new Bosses never touches Ten Ancestors tracker or grants endgame readiness
    for (const bid of VOLUME12_C04_NEW_BOSS_IDS) {
      testRecordV12CombatVictory(state, bid, now + 5000);
    }
    assert.equal(Object.keys(state.volume12?.ancestorsTracker ?? {}).length, 0);
    assert.notEqual(state.volume12?.endingReached, 'shatter_origin');
    assert.equal(evaluateV12ShatterOriginReadiness(state).readyForFinalBoss, false);
  });

  it('B08-B14: Enforces authoritative-only prep snapshots (ignores forged flags & K04, staged K05/K06, mid-fight lock)', () => {
    const now = 1_772_500_000_000;

    // B08: Forged plotFlags, c04PrepFlags, or orphan c04PuzzleProgress without exploration.puzzles yields ZERO prep
    const forged = createCoreCombatState('伪造筹备', 'P7', now);
    for (const f of VOLUME12_C04_PUZZLES) {
      forged.volume12!.c04PuzzleProgress![f.puzzleId] = {
        completedStages: f.stages.map((_s, idx) => idx),
        cleared: true,
        clearedAt: now,
      };
    }
    forged.volume12!.c04PrepFlags = [
      'flag_v12_c04_puz_k03_cleared',
      'flag_v12_c04_side_03_cleared',
      'flag_v12_c04_prep_attendant_blood',
      'flag_v12_c04_palace_study_partial',
      'flag_v12_c04_puz_k06_cleared',
      'flag_v12_c04_puz_k09_cleared',
      'flag_v12_c04_puz_k10_cleared',
    ];
    grantPlotFlag(forged, 'flag_v12_c04_puz_k03_cleared');
    grantPlotFlag(forged, 'flag_v12_c04_puz_k06_cleared');
    const forgedSnap = resolveVerifiedV12C04PrepSnapshot(forged);
    assert.equal(forgedSnap.k03Cleared, false);
    assert.equal(forgedSnap.side03Cleared, false);
    assert.equal(forgedSnap.k05Partial2Cleared, false);
    assert.equal(forgedSnap.k05FullCleared, false);
    assert.equal(forgedSnap.k06Partial2Cleared, false);
    assert.equal(forgedSnap.k06FullCleared, false);
    assert.equal(forgedSnap.k09Cleared, false);
    assert.equal(forgedSnap.k10Cleared, false);

    // K04 completed yields zero prep
    const k04Only = createCoreCombatState('K04无筹备', 'P7', now);
    completeNodeDirect(k04Only, 'node_v12_m18_legion_orders_audit', now);
    completeNodeDirect(k04Only, 'node_v12_m18_perimeter_seal_telemetry', now + 5000);
    completeNodeDirect(k04Only, 'node_v12_c04_m18_04', now + 10000);
    completeNodeDirect(k04Only, 'node_v12_c04_m18_07', now + 15000);
    completeNodeDirect(k04Only, 'node_v12_c04_m18_08', now + 20000);
    const snapBeforeK04 = resolveVerifiedV12C04PrepSnapshot(k04Only);
    solveC04PuzzleStages(k04Only, 'puz_v12_c04_k04_era_roster');
    const k04Snap = resolveVerifiedV12C04PrepSnapshot(k04Only);
    assert.deepEqual(k04Snap, snapBeforeK04);
    assert.equal(k04Snap.k05Partial2Cleared, false);
    assert.equal(k04Snap.k05FullCleared, false);

    // B09: side_03 without K03 does NOT unlock partial Warden prep
    const s03NoK03 = createCoreCombatState('无K03仅S03', 'P7', now);
    completeNodeDirect(s03NoK03, 'node_v12_m18_legion_orders_audit', now);
    completeNodeDirect(s03NoK03, 'node_v12_m18_perimeter_seal_telemetry', now + 5000);
    completeNodeDirect(s03NoK03, 'node_v12_c04_m18_02', now + 8000);
    completeNodeDirect(s03NoK03, 'node_v12_c04_m18_07', now + 10000);
    completeNodeDirect(s03NoK03, 'node_v12_c04_m18_09', now + 15000);
    completeNodeDirect(s03NoK03, 'node_v12_c04_m18_11', now + 20000);
    acceptQuest(s03NoK03, 'q_v12_c04_side_03', { bypassPrereqs: true });
    syncQuestProgress(s03NoK03);
    claimQuestReward(s03NoK03, 'q_v12_c04_side_03');
    s03NoK03.currentMapId = 'xii_m18_myriad_emperor_bastion';
    startCombatActivity(s03NoK03, 'xii_m18_myriad_emperor_bastion', 'v12_boss_core_city_warden', false, now + 30000);
    assert.equal(s03NoK03.combat.c04Mech!.wardenResonanceStacks, 3);
    assert.equal(s03NoK03.combat.c04Mech!.wardenAtkMult, 1.36);

    // B10: K05 2-stage partial unlocks ONLY Attendants 1-3, NOT 4-7
    const k05P = createCoreCombatState('K05前二', 'P7', now);
    setupK05Prep(k05P, 2, now);
    const snapP2 = resolveVerifiedV12C04PrepSnapshot(k05P);
    assert.equal(snapP2.k05Partial2Cleared, true);
    assert.equal(snapP2.k05FullCleared, false);
    assert.equal(getV12C04PrepStatusForBoss(k05P, 'v12_boss_core_attendant_blood').combatEffectsActivated, true);
    assert.equal(getV12C04PrepStatusForBoss(k05P, 'v12_boss_core_attendant_cycle').unlockedCount, 0);

    // B11: K06 2-stage partial unlocks ONLY Palace Emperor partial, NOT Attendants 8-10
    const k06P = createCoreCombatState('K06前二', 'P7', now);
    setupK06Prep(k06P, 2, now);
    assert.equal(resolveVerifiedV12C04PrepSnapshot(k06P).k06Partial2Cleared, true);
    assert.equal(resolveVerifiedV12C04PrepSnapshot(k06P).k06FullCleared, false);
    startCombatActivity(k06P, 'xii_m19_dark_stone_palaces', 'v12_boss_core_palace_emperor', false, now + 40_000);
    assert.equal(k06P.combat.c04Mech!.palaceEmperorAtkMult, 1.1);
    assert.ok(Math.abs(k06P.combat.c04Mech!.palaceEmperorDmgTakenMult - 1 / 1.1) < 1e-12);
    stopActivity(k06P, now + 41_000);

    // B14: Mid-fight puzzle completion never mutates active fight prepSnapshot until re-enter
    const mid = createCoreCombatState('战中快照锁定', 'P7', now);
    completeNodeDirect(mid, 'node_v12_m18_legion_orders_audit', now);
    completeNodeDirect(mid, 'node_v12_m18_perimeter_seal_telemetry', now + 5000);
    completeNodeDirect(mid, 'node_v12_m19_palaces_survey', now + 10000);
    completeNodeDirect(mid, 'node_v12_m19_palace_anomaly_array', now + 15000);
    mid.currentMapId = 'xii_m19_dark_stone_palaces';
    startCombatActivity(mid, 'xii_m19_dark_stone_palaces', 'v12_boss_core_palace_emperor', false, now + 20_000);
    assert.equal(mid.combat.c04Mech!.prepSnapshot.k06FullCleared, false);
    assert.equal(mid.combat.c04Mech!.palaceEmperorAtkMult, 1.2);
    solveC04PuzzleStages(mid, 'puz_v12_c04_k06_consciousness_array');
    assert.equal(mid.combat.c04Mech!.prepSnapshot.k06FullCleared, false);
    assert.equal(mid.combat.c04Mech!.palaceEmperorAtkMult, 1.2);
    stopActivity(mid, now + 25_000);
    startCombatActivity(mid, 'xii_m19_dark_stone_palaces', 'v12_boss_core_palace_emperor', false, now + 26_000);
    assert.equal(mid.combat.c04Mech!.prepSnapshot.k06FullCleared, true);
    assert.equal(mid.combat.c04Mech!.palaceEmperorAtkMult, 1.0);
  });

  it('B15-B22: City Warden (3->1->1 resonance), Palace Emperor (phases=[], K06 tiers), Blood (0.8%/20% actual heal cap), Wither (6s/12s heal suppress)', () => {
    const now = 1_772_500_000_000;

    // 1. City Warden 3 prep tiers & zero 50% pulse / zero stack regen
    const wMob = MONSTERS.v12_boss_core_city_warden;
    const wNone = createCoreCombatState('镇守无', 'P7', now);
    wNone.currentMapId = wMob.mapId;
    startCombatActivity(wNone, wMob.mapId, wMob.id, false, now);
    assert.equal(wNone.combat.c04Mech!.wardenResonanceStacks, 3);
    assert.equal(getV12C04BossRuntimeModifiers(wMob, wNone.combat.c04Mech).atkMult, 1.36);
    assert.equal(getV12C04BossRuntimeModifiers(wMob, wNone.combat.c04Mech).bossDmgTakenMult, 0.76);
    wNone.combat.monsterHp = Math.round(wMob.hp * 0.45);
    tickV12C04CombatMechanics(wNone, wMob, 30, { now: now + 30_000, isOffline: false });
    assert.equal(wNone.combat.c04Mech!.wardenResonanceStacks, 3);

    const wPart = createCoreCombatState('镇守K03', 'P7', now);
    completeNodeDirect(wPart, 'node_v12_m18_legion_orders_audit', now);
    completeNodeDirect(wPart, 'node_v12_m18_perimeter_seal_telemetry', now + 5000);
    completeNodeDirect(wPart, 'node_v12_c04_m18_04', now + 10000);
    completeNodeDirect(wPart, 'node_v12_c04_m18_02', now + 15000);
    solveC04PuzzleStages(wPart, 'puz_v12_c04_k03_bastion_array');
    wPart.currentMapId = wMob.mapId;
    startCombatActivity(wPart, wMob.mapId, wMob.id, false, now + 20_000);
    assert.equal(wPart.combat.c04Mech!.wardenResonanceStacks, 1);
    assert.equal(wPart.combat.c04Mech!.wardenAtkMult, 1.12);
    assert.equal(wPart.combat.c04Mech!.wardenDmgTakenMult, 0.92);

    const wFull = createCoreCombatState('镇守全', 'P7', now);
    setupWardenFullPrep(wFull, now);
    startCombatActivity(wFull, wMob.mapId, wMob.id, false, now + 80_000);
    assert.equal(wFull.combat.c04Mech!.wardenResonanceStacks, 1);
    assert.equal(wFull.combat.c04Mech!.wardenAtkMult, 1.12);
    assert.equal(wFull.combat.c04Mech!.wardenDmgTakenMult, 0.96);

    // 2. Palace Emperor exact damage scaling vs no forged 60%/30% shields
    const empMob = MONSTERS.v12_boss_core_palace_emperor;
    const empState = createCoreCombatState('仙帝机制', 'P7', now);
    startCombatActivity(empState, empMob.mapId, empMob.id, false, now);
    const hit65 = applyV12C04BossDamage(empMob, empMob.hp, Math.round(empMob.hp * 0.45), empState.combat.c04Mech);
    assert.equal(hit65.shieldDamageDealt, 0);
    assert.equal(empState.combat.c04Mech!.shieldHp, 0);
    const hit25 = applyV12C04BossDamage(empMob, hit65.nextMonsterHp, Math.round(empMob.hp * 0.45), empState.combat.c04Mech);
    assert.equal(hit25.shieldDamageDealt, 0);

    // 3. Attendant Blood: 0.8%/20% cap (0.56%/14% prepped), zero-damage/dodge ignored, actual-heal accounting
    const bloodMob = MONSTERS.v12_boss_core_attendant_blood;
    const bState = createCoreCombatState('血源实测', 'P7', now);
    startCombatActivity(bState, bloodMob.mapId, bloodMob.id, false, now);
    bState.combat.monsterHp = Math.round(bloodMob.hp * 0.5);
    recordV12C04EffectiveBossAttack(bState, bloodMob, bState.combat.monsterHp, bState.combat.c04Mech, {
      actualPlayerHpDamage: 0,
      wasSpecialAttack: false,
    });
    assert.equal(bState.combat.c04Mech!.totalHealAmount, 0);
    for (let i = 0; i < 30; i += 1) {
      bState.combat.monsterHp = Math.min(bloodMob.hp, Math.round(bloodMob.hp * 0.7));
      recordV12C04EffectiveBossAttack(bState, bloodMob, bState.combat.monsterHp, bState.combat.c04Mech, {
        actualPlayerHpDamage: 1000,
        wasSpecialAttack: false,
      });
    }
    assert.equal(bState.combat.c04Mech!.totalHealAmount, Math.round(bloodMob.hp * 0.2));
    assert.equal(bState.combat.c04Mech!.healTriggerCount, 26);
    const bPartialCap = createCoreCombatState('血源溢出实计', 'P7', now);
    setupK05Prep(bPartialCap, 2, now);
    startCombatActivity(bPartialCap, bloodMob.mapId, bloodMob.id, false, now + 50_000);
    const tinyGap = Math.round(bloodMob.hp * 0.002);
    bPartialCap.combat.monsterHp = bloodMob.hp - tinyGap;
    const actualRoom = bloodMob.hp - bPartialCap.combat.monsterHp;
    recordV12C04EffectiveBossAttack(bPartialCap, bloodMob, bPartialCap.combat.monsterHp, bPartialCap.combat.c04Mech, {
      actualPlayerHpDamage: 500,
      wasSpecialAttack: false,
    });
    assert.equal(bPartialCap.combat.monsterHp, bloodMob.hp);
    assert.equal(bPartialCap.combat.c04Mech!.totalHealAmount, actualRoom);
    recordV12C04EffectiveBossAttack(bPartialCap, bloodMob, 0, bPartialCap.combat.c04Mech, {
      actualPlayerHpDamage: 500,
      wasSpecialAttack: false,
    });
    assert.equal(bPartialCap.combat.c04Mech!.totalHealAmount, actualRoom);

    // 4. Attendant Wither: 6s initial then every 12s (6s, 18s, 30s) for 6s (-35% / -25%), single pass on combat HP heal
    const witherMob = MONSTERS.v12_boss_core_attendant_wither;
    const wState = createCoreCombatState('枯寂实测', 'P7', now);
    startCombatActivity(wState, witherMob.mapId, witherMob.id, false, now);
    wState.currentHp = 1e28;
    tickV12C04CombatMechanics(wState, witherMob, 5, { now: now + 5000, isOffline: false });
    assert.equal(wState.combat.c04Mech!.playerHealSuppressRemainingSec, 0);
    const rUnpreppedBefore = applyCombatPlayerHpRecovery(wState, 2e28, 1e26);
    assert.ok(Math.abs(rUnpreppedBefore - 1e26) / 1e26 < 1e-12);
    tickV12C04CombatMechanics(wState, witherMob, 1, { now: now + 6000, isOffline: false });
    assert.equal(wState.combat.c04Mech!.playerHealSuppressRemainingSec, 6);
    assert.equal(wState.combat.c04Mech!.playerHealSuppressRatio, 0.35);
    const rUnpreppedSup = applyCombatPlayerHpRecovery(wState, 2e28, 1e26);
    assert.ok(Math.abs(rUnpreppedSup - 6.5e25) / 6.5e25 < 1e-12);
    const wPrep = createCoreCombatState('枯寂筹备', 'P7', now);
    setupK05Prep(wPrep, 2, now);
    startCombatActivity(wPrep, witherMob.mapId, witherMob.id, false, now + 50_000);
    tickV12C04CombatMechanics(wPrep, witherMob, 6, { now: now + 56_000, isOffline: false });
    assert.equal(wPrep.combat.c04Mech!.playerHealSuppressRatio, 0.25);
  });

  it('B23-B39: Erosion (6 stacks 5s pause/reset), Cycle (1x revival 2s recondense, no shield, pause + erosion, kill-only credit), Void (8s mutually exclusive), Burial (8 stacks 1.6x/1.35x single hit)', () => {
    const now = 1_772_500_000_000;

    // 5. Attendant Erosion: 6 stacks -> 5s suppress (-25% / -18%), paused during suppress, resets to 0 on end
    const erMob = MONSTERS.v12_boss_core_attendant_erosion;
    const erState = createCoreCombatState('蚀道实测', 'P7', now);
    startCombatActivity(erState, erMob.mapId, erMob.id, false, now);
    for (let i = 0; i < 6; i += 1) {
      recordV12C04EffectiveBossAttack(erState, erMob, erMob.hp, erState.combat.c04Mech, {
        actualPlayerHpDamage: 100,
        wasSpecialAttack: false,
      });
    }
    assert.equal(erState.combat.c04Mech!.stacks, 6);
    assert.equal(erState.combat.c04Mech!.playerOutputSuppressRemainingSec, 5);
    assert.equal(getV12C04BossRuntimeModifiers(erMob, erState.combat.c04Mech).playerOutputSuppressRatio, 0.25);
    recordV12C04EffectiveBossAttack(erState, erMob, erMob.hp, erState.combat.c04Mech, {
      actualPlayerHpDamage: 100,
      wasSpecialAttack: false,
    });
    assert.equal(erState.combat.c04Mech!.stacks, 6);
    tickV12C04CombatMechanics(erState, erMob, 5, { now: now + 5000, isOffline: false });
    assert.equal(erState.combat.c04Mech!.playerOutputSuppressRemainingSec, 0);
    assert.equal(erState.combat.c04Mech!.stacks, 0);

    // 6. Attendant Cycle: 1x finite revival (18%/10% maxHP, NO shield), 2s recondense pauses BOTH attacks while V12 erosion continues, rewards ONLY on final kill
    const cycMob = MONSTERS.v12_boss_core_attendant_cycle;
    const cycState = createCoreCombatState('轮灭实测', 'P7', now);
    startCombatActivity(cycState, cycMob.mapId, cycMob.id, false, now);
    const revHit = applyV12C04BossDamage(cycMob, cycMob.hp, cycMob.hp * 3, cycState.combat.c04Mech);
    assert.equal(revHit.revivalTriggered, true);
    assert.equal(revHit.nextMonsterHp, Math.round(cycMob.hp * 0.18));
    assert.equal(cycState.combat.c04Mech!.shieldHp, 0);
    assert.equal(cycState.combat.c04Mech!.revivesUsed, 1);
    assert.equal(cycState.combat.c04Mech!.recondensingRemainingSec, 2);
    assert.equal(cycState.defeatedBosses.includes(cycMob.id), false);
    assert.equal(
      Boolean(cycState.volume12?.c04ChapterChallenges?.chg_v12_c04_ten_palaces?.defeatedMonsters?.[cycMob.id]),
      false
    );

    // Real tickGame during 2s recondensing: BOTH player & boss pause attacks, while ambient V12 erosion continues!
    cycState.combat.monsterHp = revHit.nextMonsterHp;
    const hpBeforeRecondense = cycState.combat.monsterHp;
    const playerHpBefore = cycState.currentHp;
    const corrBefore = cycState.volume12!.v12Corruption;
    cycState.combat.playerAttackTimer = 5;
    cycState.combat.monsterAttackTimer = 5;
    const pauseTick = tickGame(cycState, 1.0, {
      now: now + 1000,
      rng: () => 0.1,
      timeMode: 'simulated',
    });
    assert.equal(pauseTick.killed, false);
    assert.equal(pauseTick.playerHit, false);
    assert.equal(pauseTick.monsterHit, false);
    assert.equal(cycState.combat.monsterHp, hpBeforeRecondense);
    assert.equal(cycState.currentHp, playerHpBefore);
    assert.ok(cycState.volume12!.v12Corruption > corrBefore, 'V12 ambient erosion must continue during recondense');
    assert.ok(Math.abs(cycState.combat.c04Mech!.recondensingRemainingSec - 1) < 1e-6);

    tickCombat(cycState, 1.0, () => 0.1, now + 2000);
    assert.equal(cycState.combat.c04Mech!.recondensingRemainingSec, 0);
    cycState.combat.monsterHp = 1;
    cycState.combat.playerAttackTimer = 10;
    const killTick = tickCombat(cycState, 0.1, () => 0.1, now + 2100);
    assert.equal(killTick.killed, true);
    assert.equal(cycState.combat.c04Mech, undefined);
    assert.equal(cycState.defeatedBosses.includes(cycMob.id), true);
    assert.ok((cycState.volume12?.c04ChapterChallenges?.chg_v12_c04_ten_palaces?.defeatedMonsters?.[cycMob.id] ?? 0) >= 1);

    // K05 full prep cuts Cycle revival to 10%
    const cycPrep = createCoreCombatState('轮灭筹备', 'P7', now);
    setupK05Prep(cycPrep, 5, now);
    startCombatActivity(cycPrep, cycMob.mapId, cycMob.id, false, now + 50_000);
    const revPrepHit = applyV12C04BossDamage(cycMob, cycMob.hp, cycMob.hp * 2, cycPrep.combat.c04Mech);
    assert.equal(revPrepHit.nextMonsterHp, Math.round(cycMob.hp * 0.1));

    // 7. Attendant Void: starts void (-30% / K05 -20% dmg taken) 0-8s, entity (+20% atk) 8-16s, mutually exclusive
    const voidMob = MONSTERS.v12_boss_core_attendant_void;
    const vState = createCoreCombatState('虚无实测', 'P7', now);
    startCombatActivity(vState, voidMob.mapId, voidMob.id, false, now);
    assert.equal(vState.combat.c04Mech!.voidForm, 'void');
    assert.equal(getV12C04BossRuntimeModifiers(voidMob, vState.combat.c04Mech).bossDmgTakenMult, 0.7);
    assert.equal(getV12C04BossRuntimeModifiers(voidMob, vState.combat.c04Mech).atkMult, 1);
    tickV12C04CombatMechanics(vState, voidMob, 8, { now: now + 8000, isOffline: false });
    assert.equal(vState.combat.c04Mech!.voidForm, 'solid');
    assert.equal(getV12C04BossRuntimeModifiers(voidMob, vState.combat.c04Mech).bossDmgTakenMult, 1);
    assert.equal(getV12C04BossRuntimeModifiers(voidMob, vState.combat.c04Mech).atkMult, 1.2);

    // 8. Attendant Burial: 8 stacks -> next swing replaced with 1.6x (1.35x prepped), no bonus swing, no self-stack
    const burMob = MONSTERS.v12_boss_core_attendant_burial;
    const burState = createCoreCombatState('葬世实测', 'P7', now);
    startCombatActivity(burState, burMob.mapId, burMob.id, false, now);
    for (let i = 0; i < 8; i += 1) {
      recordV12C04EffectiveBossAttack(burState, burMob, burMob.hp, burState.combat.c04Mech, {
        actualPlayerHpDamage: 100,
        wasSpecialAttack: false,
      });
    }
    assert.equal(burState.combat.c04Mech!.stacks, 8);
    assert.equal(burState.combat.c04Mech!.specialAttackPending, true);
    assert.equal(getV12C04BossRuntimeModifiers(burMob, burState.combat.c04Mech).atkMult, 1.6);
    const swing = consumeV12C04SpecialAttackOnSwing(burMob, burState.combat.c04Mech);
    assert.equal(swing.wasSpecialAttack, true);
    assert.equal(burState.combat.c04Mech!.stacks, 0);
    assert.equal(burState.combat.c04Mech!.specialAttackPending, false);
    recordV12C04EffectiveBossAttack(burState, burMob, burMob.hp, burState.combat.c04Mech, {
      actualPlayerHpDamage: 500,
      wasSpecialAttack: true,
    });
    assert.equal(burState.combat.c04Mech!.stacks, 0, 'Heavy strike itself must NOT stack');
  });

  it('B40-B54: Soul (7s/14s 6s/4s -30%), Reversal (35% once if alive, lethal no-lock), Defilement (0.85 resist, online 100 lock, offline 60 cap), Origin (2 shields max, skip active shield), Echo (20s 3-phase step determinism & independent K09/K10)', () => {
    const now = 1_772_500_000_000;

    // 9. Attendant Soul: t=7s then 21s, -30% output for 6s (4s with K05 full)
    const soulMob = MONSTERS.v12_boss_core_attendant_soul;
    const sState = createCoreCombatState('魂寂实测', 'P7', now);
    startCombatActivity(sState, soulMob.mapId, soulMob.id, false, now);
    tickV12C04CombatMechanics(sState, soulMob, 7, { now: now + 7000, isOffline: false });
    assert.equal(sState.combat.c04Mech!.playerOutputSuppressRemainingSec, 6);
    assert.equal(sState.combat.c04Mech!.playerOutputSuppressRatio, 0.3);

    const sPrep = createCoreCombatState('魂寂筹备', 'P7', now);
    setupK05Prep(sPrep, 5, now);
    startCombatActivity(sPrep, soulMob.mapId, soulMob.id, false, now + 50_000);
    tickV12C04CombatMechanics(sPrep, soulMob, 7, { now: now + 57_000, isOffline: false });
    assert.equal(sPrep.combat.c04Mech!.playerOutputSuppressRemainingSec, 4);

    // 10. Attendant Reversal: 35% HP heal ONCE if nextHp > 0; lethal overkill kills cleanly without HP lock!
    const revMob = MONSTERS.v12_boss_core_attendant_reversal;
    const rAlive = createCoreCombatState('逆命存活回溯', 'P7', now);
    startCombatActivity(rAlive, revMob.mapId, revMob.id, false, now);
    const dmgTo25 = Math.round(revMob.hp * 0.75);
    const rRes1 = applyV12C04BossDamage(revMob, revMob.hp, dmgTo25, rAlive.combat.c04Mech);
    assert.equal(rAlive.combat.c04Mech!.reversalTriggered, true);
    assert.equal(rRes1.nextMonsterHp, revMob.hp - dmgTo25 + Math.round(revMob.hp * 0.15));
    const dmgTo20Again = Math.round(revMob.hp * 0.2);
    const rRes2 = applyV12C04BossDamage(revMob, rRes1.nextMonsterHp, dmgTo20Again, rAlive.combat.c04Mech);
    assert.equal(rRes2.nextMonsterHp, rRes1.nextMonsterHp - dmgTo20Again);
    const rLethal = createCoreCombatState('逆命致死不锁', 'P7', now);
    startCombatActivity(rLethal, revMob.mapId, revMob.id, false, now);
    const lethalRes = applyV12C04BossDamage(revMob, revMob.hp, revMob.hp * 5, rLethal.combat.c04Mech);
    assert.equal(lethalRes.nextMonsterHp, 0);

    // 11. Attendant Defilement: t=5s then 15s, 1.8 / 0.9 raw erosion through applyV12Corruption (0.85 cap, online 100 lock, offline 60 cap)
    const defMob = MONSTERS.v12_boss_core_attendant_defilement;
    const dState = createCoreCombatState('万秽实测', 'P7', now);
    const resist = getV12CorruptionResistance(dState);
    assert.ok(resist <= 0.85);
    startCombatActivity(dState, defMob.mapId, defMob.id, false, now);
    dState.volume12!.v12Corruption = 10;
    tickV12C04CombatMechanics(dState, defMob, 5, { now: now + 5000, isOffline: false });
    assert.equal(dState.combat.c04Mech!.erosionTriggerCount, 1);
    const expectedNet = 1.8 * (1 - resist);
    assert.ok(Math.abs(dState.volume12!.v12Corruption - (10 + expectedNet)) < 1e-6);

    // Online reaching 100 locks bad ending & clears c04Mech
    dState.volume12!.v12Corruption = 99.9;
    const lockTick = tickV12C04CombatMechanics(dState, defMob, 10, { now: now + 15000, isOffline: false });
    assert.equal(lockTick.terminalTransitioned, true);
    assert.equal(dState.volume12?.endingReached, 'corruption_ending');
    assert.equal(dState.combat.c04Mech, undefined);

    // Offline caps strictly at V12_CORRUPTION_OFFLINE_CAP (60)
    const dOff = createCoreCombatState('万秽离线60封顶', 'P7', now);
    dOff.volume12!.v12Corruption = 59.5;
    applyV12Corruption(dOff, 1.8, defMob.mapId, { isOffline: true, now });
    assert.equal(dOff.volume12!.v12Corruption, V12_CORRUPTION_OFFLINE_CAP);

    // 12. Attendant Origin: checks at 6s, 18s, 30s... max 2 shields; skips if shield active WITHOUT consuming count
    const orgMob = MONSTERS.v12_boss_core_attendant_origin;
    const oState = createCoreCombatState('归源实测', 'P7', now);
    startCombatActivity(oState, orgMob.mapId, orgMob.id, false, now);
    tickV12C04CombatMechanics(oState, orgMob, 6, { now: now + 6000, isOffline: false });
    assert.equal(oState.combat.c04Mech!.shieldsGeneratedCount, 1);
    assert.equal(oState.combat.c04Mech!.shieldHp, Math.round(orgMob.hp * 0.1));
    applyV12C04BossDamage(orgMob, orgMob.hp, Math.round(orgMob.hp * 0.02), oState.combat.c04Mech);
    const shieldLeft = oState.combat.c04Mech!.shieldHp;
    assert.ok(shieldLeft > 0);
    tickV12C04CombatMechanics(oState, orgMob, 12, { now: now + 18000, isOffline: false });
    assert.equal(oState.combat.c04Mech!.shieldsGeneratedCount, 1);
    assert.equal(oState.combat.c04Mech!.shieldHp, shieldLeft);
    applyV12C04BossDamage(orgMob, orgMob.hp, Math.round(orgMob.hp * 0.2), oState.combat.c04Mech);
    assert.equal(oState.combat.c04Mech!.shieldHp, 0);
    tickV12C04CombatMechanics(oState, orgMob, 12, { now: now + 30000, isOffline: false });
    assert.equal(oState.combat.c04Mech!.shieldsGeneratedCount, 2);
    applyV12C04BossDamage(orgMob, orgMob.hp, Math.round(orgMob.hp * 0.2), oState.combat.c04Mech);
    tickV12C04CombatMechanics(oState, orgMob, 12, { now: now + 42000, isOffline: false });
    assert.equal(oState.combat.c04Mech!.shieldsGeneratedCount, 2);

    // 13. Consciousness Echo: 20s 3-phase cycle, K09 & K10 independent, large-dt determinism vs 0.1s stepping, zero XII-24/P8 pollution
    const echoMob = MONSTERS.v12_boss_core_consciousness_echo;
    const eFine = createCoreCombatState('回响精细步进', 'P7', now);
    setupEchoPrep(eFine, { k09: true, k10: true }, now);
    eFine.volume12!.v12Corruption = 0;
    startCombatActivity(eFine, echoMob.mapId, echoMob.id, false, now + 40_000);
    assert.equal(eFine.combat.c04Mech!.echoPhase, 'condense');
    assert.equal(getV12C04BossRuntimeModifiers(echoMob, eFine.combat.c04Mech).bossDmgTakenMult, 0.8);
    for (let i = 0; i < 300; i += 1) {
      tickV12C04CombatMechanics(eFine, echoMob, 0.1, {
        now: now + 40_000 + (i + 1) * 100,
        isOffline: false,
      });
    }
    const eBigDt = createCoreCombatState('回响大步长', 'P7', now);
    setupEchoPrep(eBigDt, { k09: true, k10: true }, now);
    eBigDt.volume12!.v12Corruption = 0;
    startCombatActivity(eBigDt, echoMob.mapId, echoMob.id, false, now + 40_000);
    tickV12C04CombatMechanics(eBigDt, echoMob, 30, {
      now: now + 70_000,
      isOffline: false,
    });
    assert.equal(eFine.combat.c04Mech!.echoSuppressEntryCount, 2); // 8s and 28s across 30s
    assert.equal(eFine.combat.c04Mech!.echoSuppressEntryCount, eBigDt.combat.c04Mech!.echoSuppressEntryCount);
    assert.equal(eFine.combat.c04Mech!.totalRawErosionApplied, 3.0);
    assert.equal(eBigDt.combat.c04Mech!.totalRawErosionApplied, 3.0);
    const eK09Only = createCoreCombatState('回响仅K09失稳', 'P7', now);
    setupEchoPrep(eK09Only, { k09: true }, now);
    startCombatActivity(eK09Only, echoMob.mapId, echoMob.id, false, now + 40_000);
    tickV12C04CombatMechanics(eK09Only, echoMob, 15, { now: now + 55_000, isOffline: false });
    assert.equal(eK09Only.combat.c04Mech!.echoPhase, 'unstable');
    assert.equal(getV12C04BossRuntimeModifiers(echoMob, eK09Only.combat.c04Mech).bossDmgTakenMult, 1.2);

    const eUnstable = createCoreCombatState('回响K10失稳', 'P7', now);
    setupEchoPrep(eUnstable, { k09: true, k10: true }, now);
    startCombatActivity(eUnstable, echoMob.mapId, echoMob.id, false, now + 40_000);
    tickV12C04CombatMechanics(eUnstable, echoMob, 15, { now: now + 55_000, isOffline: false });
    assert.equal(eUnstable.combat.c04Mech!.echoPhase, 'unstable');
    assert.equal(getV12C04BossRuntimeModifiers(echoMob, eUnstable.combat.c04Mech).bossDmgTakenMult, 1.3);
    assert.equal(eUnstable.volume12?.authorityLevel, 'P7');
  });

  it('B55-B66: Offline parity, cleanup on quit/gather/death/migration, c04ChapterChallenges, SSR HUD, and regressions', () => {
    const now = 1_772_500_000_000;

    // 1. Offline multi-phase & calculateAndApplyOfflineProgress parity
    const offEcho = createCoreCombatState('离线投影', 'P7', now);
    offEcho.skills.swordsmanship.level = 300;
    const stats = makeStats({ maxHp: 2.0e29, atk: 5.0e26, def: 1.0e26, dmgReduction: 0.7 });
    const echoMob = MONSTERS.v12_boss_core_consciousness_echo;
    offEcho.currentMapId = echoMob.mapId;
    offEcho.volume12!.v12Corruption = 59.0;
    const simOff = simulateOfflineMultiPhaseBossEncounter(offEcho, echoMob, stats, 120, now + 120_000, mulberry32(7));
    assert.equal(simOff.won, true);
    assert.ok(offEcho.volume12!.v12Corruption <= V12_CORRUPTION_OFFLINE_CAP);

    const offDef = createCoreCombatState('离线结算万秽', 'P7', now);
    offDef.volume12!.v12Corruption = 59.0;
    const defMob = MONSTERS.v12_boss_core_attendant_defilement;
    offDef.currentMapId = defMob.mapId;
    startCombatActivity(offDef, defMob.mapId, defMob.id, false, now);
    const rep = calculateAndApplyOfflineProgress(offDef, 120, { now: now + 120_000 });
    assert.ok(rep);
    assert.ok(offDef.volume12!.v12Corruption <= V12_CORRUPTION_OFFLINE_CAP);
    assert.equal(offDef.combat.c04Mech, undefined);

    // 2. Combat cleanup via startGatheringActivity, stopActivity, and player death
    const cleanGather = createCoreCombatState('切采集清状态', 'P7', now);
    startCombatActivity(cleanGather, 'xii_m18_myriad_emperor_bastion', 'v12_boss_core_city_warden', false, now);
    assert.ok(cleanGather.combat.c04Mech);
    const gStart = startGatheringActivity(cleanGather, GATHERING_ACTIONS[0].id, now + 1000);
    assert.equal(gStart.ok, true, gStart.reason);
    assert.equal(cleanGather.combat.c04Mech, undefined);

    const dieState = createCoreCombatState('死亡清状态', 'P7', now);
    startCombatActivity(dieState, 'xii_m21_plateau_consciousness_abyss', 'v12_boss_core_consciousness_echo', false, now);
    assert.ok(dieState.combat.c04Mech);
    dieState.currentHp = 1;
    dieState.combat.monsterAttackTimer = 10;
    tickCombat(dieState, 0.1, () => 0.1, now + 100);
    assert.equal(dieState.combat.c04Mech, undefined);

    // 3. Challenge persistence across WDCS1 export/import & cloneVolume12State
    const chgState = createCoreCombatState('挑战持久化', 'P7', now);
    for (const id of [
      'v12_boss_core_city_warden',
      ...Array.from(V12_C04_TEN_PALACE_IDS),
      'v12_boss_core_consciousness_echo',
    ]) {
      testRecordV12CombatVictory(chgState, id, now + 5000);
    }
    const chgs = getV12C04AllChapterChallengeStatuses(chgState);
    assert.equal(chgs.length, 3);
    assert.equal(chgs.every((c) => c.cleared), true);
    const enc = exportEncryptedSave(chgState, now + 6000);
    const imp = importEncryptedSave(enc, now + 6000);
    assert.equal(imp.ok, true);
    if (imp.ok) {
      assert.equal(getV12C04AllChapterChallengeStatuses(imp.state).every((c) => c.cleared), true);
      assert.equal(
        Object.keys(cloneVolume12State(imp.state.volume12).c04ChapterChallenges?.chg_v12_c04_ten_palaces?.defeatedMonsters ?? {}).length,
        10
      );
    }

    // 4. SSR Render check on CombatView for all 13 C04 Bosses (data-testid="combat-v12-c04-hud") AND C03 Boss untouched
    for (const bid of V12_C04_BOSS_MECH_IDS) {
      const mDef = MONSTERS[bid];
      const hudState = createCoreCombatState(`HUD_${bid}`, 'P7', now);
      hudState.currentMapId = mDef.mapId;
      startCombatActivity(hudState, mDef.mapId, bid, false, now);
      const html = renderToStaticMarkup(
        React.createElement(CombatView, {
          state: hudState,
          stats: makeStats(),
          onStartCombat: () => {},
          onStopCombat: () => {},
          onUpdateSettings: () => {},
          onSelectCombatStyle: () => {},
          onUpdateCombatStrategy: () => {},
          onReorderSkillRule: () => {},
          onUpdateSkillRule: () => {},
          onSaveCombatPreset: () => {},
          onApplyCombatPreset: () => {},
          onDeleteCombatPreset: () => {},
        })
      );
      assert.ok(html.includes('combat-v12-c04-hud'), `Missing combat-v12-c04-hud for ${bid}`);
      assert.equal(html.includes('combat-v12-c03-hud'), false, `C03 HUD must not leak onto ${bid}`);
    }

    const c03HudState = createCoreCombatState('C03_HUD', 'P7', now);
    c03HudState.currentMapId = 'xii_m16_jidao_severed_mountain';
    startCombatActivity(c03HudState, 'xii_m16_jidao_severed_mountain', 'v12_boss_anlan_jidao', false, now);
    const c03Html = renderToStaticMarkup(
      React.createElement(CombatView, {
        state: c03HudState,
        stats: makeStats(),
        onStartCombat: () => {},
        onStopCombat: () => {},
        onUpdateSettings: () => {},
        onSelectCombatStyle: () => {},
        onUpdateCombatStrategy: () => {},
        onReorderSkillRule: () => {},
        onUpdateSkillRule: () => {},
        onSaveCombatPreset: () => {},
        onApplyCombatPreset: () => {},
        onDeleteCombatPreset: () => {},
      })
    );
    assert.ok(c03Html.includes('combat-v12-c03-hud'));
    assert.equal(c03Html.includes('combat-v12-c04-hud'), false);

    // 5. Boundary invariants: Schema 9, REALMS=30, IMPL-C active & anti-forgery maintained
    const json = JSON.parse(serializeGameStateToJson(chgState));
    assert.equal(json.modConfig?.installedMods?.perfect_zhetian?.schemaVersion, 9);
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(REALMS.length, 30);
    assert.equal(getV12C04CollectionOverview(chgState).activatedInBuild, true);
    assert.equal(getItemCount(chgState, ITEMS.mat_v12_primordial_l2_sample.id), 0);
    assert.equal(tryTriggerV12C04RewardSettlement(chgState, 'rew_ach_v12_c04_core_explorer', { commit: true }).ok, false);
  });

  it('B67-B72: Real-engine 13x3x3 = 117 matrix + 5 extreme stress checks + R29 computeDerivedStats sanity + Ten-Palace rotation economy', () => {
    const now = 1_772_500_000_000;

    // 1. Authentic R29 computeDerivedStats check across Low / Normal / High builds
    const rLowStats = computeDerivedStats(buildAuthenticR29State('Low', now));
    const rNormStats = computeDerivedStats(buildAuthenticR29State('Normal', now));
    const rHighStats = computeDerivedStats(buildAuthenticR29State('High', now));
    assert.ok(rNormStats.atk > rLowStats.atk && rHighStats.atk > rNormStats.atk);
    assert.ok(rNormStats.maxHp > rLowStats.maxHp && rHighStats.maxHp > rNormStats.maxHp);

    // 2. Real-engine 13 x 3 x 3 = 117 matrix using simulatePeriodicEncounter
    const bossOrder = [
      'v12_boss_core_city_warden',
      'v12_boss_core_attendant_blood',
      'v12_boss_core_attendant_wither',
      'v12_boss_core_attendant_erosion',
      'v12_boss_core_attendant_cycle',
      'v12_boss_core_attendant_void',
      'v12_boss_core_attendant_burial',
      'v12_boss_core_attendant_soul',
      'v12_boss_core_attendant_reversal',
      'v12_boss_core_attendant_defilement',
      'v12_boss_core_attendant_origin',
      'v12_boss_core_palace_emperor',
      'v12_boss_core_consciousness_echo',
    ] as const;

    const buildTierStats = (tier: 'Low' | 'Normal' | 'High' | 'ExtHigh' | 'ExtLow'): DerivedStats => {
      if (tier === 'Low') {
        return makeStats({ maxHp: 2.8e28, atk: 1.5e26, def: 8.5e25, armorPen: 1.0, dmgReduction: 0.5, attackSpeed: 1 / 0.52 });
      }
      if (tier === 'Normal') {
        return makeStats({ maxHp: 8.5e28, atk: 4.0e26, def: 1.0e26, armorPen: 1.0, dmgReduction: 0.65, attackSpeed: 1 / 0.42 });
      }
      if (tier === 'High') {
        return makeStats({ maxHp: 2.4e29, atk: 1.05e27, def: 1.5e26, armorPen: 1.0, dmgReduction: 0.78, attackSpeed: 1 / 0.35 });
      }
      if (tier === 'ExtHigh') {
        return makeStats({ maxHp: 7.2e29, atk: 3.6e27, def: 2.0e26, armorPen: 1.0, dmgReduction: 0.85, attackSpeed: 1 / 0.35 });
      }
      return makeStats({ maxHp: 1.4e28, atk: 9.5e25, def: 6.5e25, armorPen: 1.0, dmgReduction: 0.35, attackSpeed: 1 / 0.6 });
    };

    const prepareForMode = (bossId: string, mode: 'none' | 'partial' | 'full'): GameState => {
      const s = createCoreCombatState(`SIM_${bossId}_${mode}`, 'P7', now);
      if (mode !== 'none') {
        if (bossId === 'v12_boss_core_city_warden') {
          if (mode === 'partial') {
            completeNodeDirect(s, 'node_v12_m18_legion_orders_audit', now);
            completeNodeDirect(s, 'node_v12_m18_perimeter_seal_telemetry', now + 5000);
            completeNodeDirect(s, 'node_v12_c04_m18_04', now + 10000);
            completeNodeDirect(s, 'node_v12_c04_m18_02', now + 15000);
            solveC04PuzzleStages(s, 'puz_v12_c04_k03_bastion_array');
          } else {
            setupWardenFullPrep(s, now);
          }
        } else if (bossId === 'v12_boss_core_palace_emperor') {
          setupK06Prep(s, mode === 'partial' ? 2 : 4, now);
        } else if (bossId === 'v12_boss_core_consciousness_echo') {
          setupEchoPrep(s, { k09: true, k10: mode === 'full' }, now);
        } else if (
          bossId === 'v12_boss_core_attendant_blood' ||
          bossId === 'v12_boss_core_attendant_wither' ||
          bossId === 'v12_boss_core_attendant_erosion'
        ) {
          setupK05Prep(s, 2, now);
        } else if (
          bossId === 'v12_boss_core_attendant_cycle' ||
          bossId === 'v12_boss_core_attendant_void' ||
          bossId === 'v12_boss_core_attendant_burial' ||
          bossId === 'v12_boss_core_attendant_soul'
        ) {
          setupK05Prep(s, 5, now);
        } else {
          setupK06Prep(s, 4, now);
        }
      }
      s.currentMapId = MONSTERS[bossId].mapId;
      return s;
    };

    const simRows: Array<{
      monsterId: string;
      tier: string;
      prepMode: string;
      won: boolean;
      elapsedSec: number;
      hpRemainingRatio: number;
      revivesUsed: number;
      shieldsGenerated: number;
      netErosion: number;
      totalHealMaxHpRatio: number;
    }> = [];

    for (const bossId of bossOrder) {
      const mDef = MONSTERS[bossId];
      for (const tier of ['Low', 'Normal', 'High'] as const) {
        const stats = buildTierStats(tier);
        let ttkNone = 0;
        let ttkFull = 0;
        for (const mode of ['none', 'partial', 'full'] as const) {
          const s = prepareForMode(bossId, mode);
          s.volume12!.v12Corruption = 0;
          const res = simulatePeriodicEncounter(s, mDef, stats, 240, now + 100_000, () => 0.1, 'online');
          assert.equal(res.won, true, `${bossId} (${tier}/${mode}) failed to win: elapsed=${res.elapsedSec}`);
          assert.equal(Number.isFinite(res.elapsedSec) && res.elapsedSec > 0, true);
          if (mode === 'none') ttkNone = res.elapsedSec;
          if (mode === 'full') ttkFull = res.elapsedSec;
          simRows.push({
            monsterId: bossId,
            tier,
            prepMode: mode,
            won: res.won,
            elapsedSec: Number(res.elapsedSec.toFixed(1)),
            hpRemainingRatio: Number((Math.min(stats.maxHp, res.minHp) / stats.maxHp).toFixed(4)),
            revivesUsed: res.c04Mech?.revivesUsed ?? 0,
            shieldsGenerated: res.c04Mech?.shieldsGeneratedCount ?? 0,
            netErosion: Number((res.c04Mech?.totalNetErosionApplied ?? 0).toFixed(4)),
            totalHealMaxHpRatio: Number((res.c04Mech?.totalHealMaxHpRatio ?? 0).toFixed(4)),
          });
        }
        assert.ok(ttkFull <= ttkNone + 0.5, `${bossId} (${tier}) full prep slower than none: ${ttkFull} > ${ttkNone}`);
      }
    }
    assert.equal(simRows.length, 117);

    // 3. 5 Extreme stress checks via real simulatePeriodicEncounter
    const stressResults = [
      {
        name: '3x_High_OneShot_Threshold_Check',
        sim: simulatePeriodicEncounter(
          prepareForMode('v12_boss_core_attendant_reversal', 'none'),
          MONSTERS.v12_boss_core_attendant_reversal,
          buildTierStats('ExtHigh'),
          60,
          now + 100_000,
          () => 0.1,
          'online'
        ),
      },
      {
        name: '3x_High_Finite_Revive_Check',
        sim: simulatePeriodicEncounter(
          prepareForMode('v12_boss_core_attendant_cycle', 'none'),
          MONSTERS.v12_boss_core_attendant_cycle,
          buildTierStats('ExtHigh'),
          60,
          now + 100_000,
          () => 0.1,
          'online'
        ),
      },
      {
        name: '0.5x_Low_Blood_Heal_Cap_Check',
        sim: simulatePeriodicEncounter(
          prepareForMode('v12_boss_core_attendant_blood', 'none'),
          MONSTERS.v12_boss_core_attendant_blood,
          buildTierStats('ExtLow'),
          240,
          now + 100_000,
          () => 0.1,
          'online'
        ),
      },
      {
        name: '0.5x_Low_Origin_Shield_Cap_Check',
        sim: simulatePeriodicEncounter(
          prepareForMode('v12_boss_core_attendant_origin', 'none'),
          MONSTERS.v12_boss_core_attendant_origin,
          buildTierStats('ExtLow'),
          240,
          now + 100_000,
          () => 0.1,
          'online'
        ),
      },
      {
        name: '0.5x_Low_Defilement_Erosion_Check',
        sim: simulatePeriodicEncounter(
          prepareForMode('v12_boss_core_attendant_defilement', 'none'),
          MONSTERS.v12_boss_core_attendant_defilement,
          buildTierStats('ExtLow'),
          240,
          now + 100_000,
          () => 0.1,
          'online'
        ),
      },
    ];
    for (const sr of stressResults) {
      assert.equal(sr.sim.won, true, `Extreme stress failed: ${sr.name}`);
    }
    assert.equal(stressResults[1].sim.c04Mech?.revivesUsed, 1);
    assert.ok(stressResults[1].sim.elapsedSec >= 2);
    assert.ok((stressResults[2].sim.c04Mech?.totalHealMaxHpRatio ?? 0) <= 0.2 + 1e-6);
    assert.ok((stressResults[3].sim.c04Mech?.shieldsGeneratedCount ?? 0) <= 2);

    // 4. Ten-Palace 3600s cooldown rotation economy anchor check vs Shadow / Jidao Anlan
    let tpCopperTotal = 0;
    let tpXpTotal = 0;
    let tpCultTotal = 0;
    for (const pid of V12_C04_TEN_PALACE_IDS) {
      const m = MONSTERS[pid];
      assert.equal(getEffectiveRespawnSec(m), 3600);
      tpCopperTotal += (m.copperReward[0] + m.copperReward[1]) / 2;
      tpXpTotal += m.xpReward;
      tpCultTotal += m.cultivationReward;
    }
    const shadow = MONSTERS.v12_boss_ancestor_remnant_shadow;
    const jidaoAnlan = MONSTERS.v12_boss_anlan_jidao;
    assert.ok(tpCopperTotal > (shadow.copperReward[0] + shadow.copperReward[1]) / 2);
    assert.ok(tpXpTotal > shadow.xpReward);
    assert.ok(tpXpTotal > jidaoAnlan.xpReward);
    assert.ok(tpCultTotal > jidaoAnlan.cultivationReward);

    assert.equal(VOLUME12_C04_CHAPTER_CHALLENGES.length, 3);
    assert.equal(VOLUME12_C04_MAIN_QUESTS.length, 6);
    assert.equal(VOLUME12_C04_SIDE_QUESTS.length, 12);
    assert.equal(VOLUME12_C04_TEN_PALACE_MECHANICS.length, 10);
    assert.equal(VOLUME12_C04_CORE_BOSS_MECHANICS.length, 3);

    console.log(
      '[C04-IMPL-B-METRICS]',
      JSON.stringify({
        simCount: simRows.length,
        stressCount: stressResults.length,
        r29Atk: { low: rLowStats.atk, normal: rNormStats.atk, high: rHighStats.atk },
        tenPalaceHourlySum: {
          copper: tpCopperTotal,
          xp: tpXpTotal,
          cultivation: tpCultTotal,
        },
        shadowHourly: {
          copper: (shadow.copperReward[0] + shadow.copperReward[1]) / 2,
          xp: shadow.xpReward,
          cultivation: shadow.cultivationReward,
        },
        jidaoAnlanHourly: {
          copper: (jidaoAnlan.copperReward[0] + jidaoAnlan.copperReward[1]) / 2,
          xp: jidaoAnlan.xpReward,
          cultivation: jidaoAnlan.cultivationReward,
        },
        stressSummary: stressResults.map((sr) => ({
          name: sr.name,
          won: sr.sim.won,
          elapsedSec: Number(sr.sim.elapsedSec.toFixed(1)),
          revivesUsed: sr.sim.c04Mech?.revivesUsed ?? 0,
          shieldsGenerated: sr.sim.c04Mech?.shieldsGeneratedCount ?? 0,
          healRatio: Number((sr.sim.c04Mech?.totalHealMaxHpRatio ?? 0).toFixed(4)),
          netErosion: Number((sr.sim.c04Mech?.totalNetErosionApplied ?? 0).toFixed(4)),
        })),
        simRows,
      })
    );

    void clearV12C04CombatRuntime;
    void getV12C04CombatHudSnapshot;
    void settleV12CorruptionExposure;
  });
});
