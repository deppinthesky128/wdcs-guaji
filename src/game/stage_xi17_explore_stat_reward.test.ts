import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExplorationView } from '../components/ExplorationView';
import {
  VOLUME11_HISTORICAL_CLUES,
  VOLUME11_NODES,
  VOLUME11_PUZZLES,
  VOLUME11_QUESTS,
} from './data/aboveHeavensWorldData';
import {
  EXPLORATION_NODE_MAP,
  EXPLORATION_NODES,
  VOLUME11_MAIN_MAP_CHAIN,
} from './data/explorationData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  investigateExplorationNode,
  startRepeatablePatrol,
  submitPuzzleAttempt,
} from './systems/explorationSystem';
import { equipInventoryItem, addItemToInventory } from './systems/inventorySystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  parseSaveJson,
  serializeGameStateToJson,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { GameState } from './types';

function createV11StatRewardState(): GameState {
  const state = createInitialGameState('上苍探索属性测试', { now: Date.now() });
  state.realmIndex = 29;
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  for (const flag of ['flag_v11_above_heavens_coords', 'flag_v11_entered_above_heavens']) {
    if (!state.lore.plotFlags.includes(flag)) {
      state.lore.plotFlags.push(flag);
    }
  }
  for (const mapId of VOLUME11_MAIN_MAP_CHAIN) {
    if (!state.unlockedMaps.includes(mapId)) {
      state.unlockedMaps.push(mapId);
    }
  }
  if (state.aboveHeavens) {
    state.aboveHeavens.enteredAt = 1_780_000_000_000;
  }
  state.currentMapId = 'xi_m01_ember_wasteland';
  state.codex.monsters.v11_mob_mist_puppet = 10;
  return state;
}

test('V11 Explore Stat Reward Scope: 234 non-repeatable nodes + 1 puzzle have randomStatBonusPct=0.01 & incidental XP; 16 repeatables, V1-10, quests & clues untouched', () => {
  const nonRep = VOLUME11_NODES.filter((n) => !n.repeatable && n.category !== 'repeatable');
  const rep = VOLUME11_NODES.filter((n) => n.repeatable || n.category === 'repeatable');

  assert.equal(nonRep.length, 234);
  assert.equal(rep.length, 16);

  for (const n of nonRep) {
    assert.equal(n.rewards.randomStatBonusPct, 0.01, `${n.id} should grant 1% random stat bonus`);
    assert.ok(
      typeof n.rewards.cultivationXp === 'number' && n.rewards.cultivationXp > 0,
      `${n.id} should retain incidental cultivationXp`
    );
  }
  assert.equal(EXPLORATION_NODE_MAP.node_v11_outer_mist_patrol.rewards.cultivationXp, 8e13);

  for (const n of rep) {
    assert.equal(
      n.rewards.randomStatBonusPct,
      undefined,
      `Repeatable patrol ${n.id} must NOT grant infinite permanent stat snapshots`
    );
  }

  assert.equal(VOLUME11_PUZZLES.puz_v11_seal_array_calibrate.rewards.randomStatBonusPct, 0.01);
  assert.equal(VOLUME11_PUZZLES.puz_v11_seal_array_calibrate.rewards.cultivationXp, 1.5e14);

  const v11Ids = new Set(VOLUME11_NODES.map((n) => n.id));
  for (const n of EXPLORATION_NODES) {
    if (!v11Ids.has(n.id) && !n.id.startsWith('node_v12_')) {
      assert.equal(
        n.rewards.randomStatBonusPct,
        undefined,
        `Pre-V11 node ${n.id} must not have randomStatBonusPct`
      );
    } else if (n.id.startsWith('node_v12_') && n.skipV12StatSnapshotBonus && /^node_v12_m0[123]_/.test(n.id)) {
      assert.equal(n.rewards.randomStatBonusPct, undefined, n.id + ' must not create a new stat source');
    } else if (n.id.startsWith('node_v12_')) {
      assert.equal(n.rewards.randomStatBonusPct, 0.01, `V12 node ${n.id} should grant 0.01`);
    }
  }
  assert.equal(VOLUME11_QUESTS.length, 67);
  assert.equal(VOLUME11_HISTORICAL_CLUES.length, 118);
});

test('V11 Explore Stat Reward Mechanics: deterministic 1-of-3 roll snapshots 1% of current ATK/DEF/MaxHP as fixed bonus + keeps incidental XP', () => {
  // Roll 1: ATK (rng = 0.1)
  const sAtk = createV11StatRewardState();
  addItemToInventory(sAtk, 'eq_xiandi_dawn_halberd', 1);
  equipInventoryItem(sAtk, sAtk.inventory[sAtk.inventory.length - 1].uid);

  const statsBeforeAtk = computeDerivedStats(sAtk);
  const xpBeforeAtk = sAtk.cultivationXp;
  const expectedAtkGain = Math.max(1, Math.round(statsBeforeAtk.atk * 0.01));

  const resAtk = investigateExplorationNode(
    sAtk,
    'node_v11_outer_mist_patrol',
    1_780_000_001_000,
    () => 0.1
  );
  assert.equal(resAtk.ok, true);
  assert.equal(sAtk.cultivationXp - xpBeforeAtk, 8e13);
  assert.equal(sAtk.aboveHeavens?.xiExploreStatBonuses?.atk, expectedAtkGain);
  assert.equal(sAtk.aboveHeavens?.xiExploreStatBonuses?.def, 0);
  assert.equal(sAtk.aboveHeavens?.xiExploreStatBonuses?.maxHp, 0);

  const statsAfterAtk = computeDerivedStats(sAtk);
  assert.equal(statsAfterAtk.atk, statsBeforeAtk.atk + expectedAtkGain);
  assert.equal(statsAfterAtk.def, statsBeforeAtk.def);
  assert.equal(statsAfterAtk.maxHp, statsBeforeAtk.maxHp);
  assert.ok(resAtk.message.includes('永久攻击力(ATK)'));

  // Re-claiming same non-repeatable node fails cleanly without double grant
  const repeatTry = investigateExplorationNode(
    sAtk,
    'node_v11_outer_mist_patrol',
    1_780_000_002_000,
    () => 0.1
  );
  assert.equal(repeatTry.ok, false);
  assert.equal(sAtk.aboveHeavens?.xiExploreStatBonuses?.atk, expectedAtkGain);

  // Verify fixed snapshot invariance: changing equipment later keeps exact snapshotted delta, not dynamic %
  addItemToInventory(sAtk, 'eq_mod_three_era_copper_coffin', 1);
  equipInventoryItem(sAtk, sAtk.inventory[sAtk.inventory.length - 1].uid);
  const statsWithCoffin = computeDerivedStats(sAtk);
  sAtk.aboveHeavens!.xiExploreStatBonuses!.atk = 0;
  const statsCoffinNoExplore = computeDerivedStats(sAtk);
  const atkDeltaWithCoffin = statsWithCoffin.atk - statsCoffinNoExplore.atk;
  assert.ok(
    Math.abs(atkDeltaWithCoffin - expectedAtkGain) <= Math.max(1, expectedAtkGain * 1e-12),
    `Expected fixed snapshot delta ${expectedAtkGain}, got ${atkDeltaWithCoffin}`
  );

  // Roll 2: DEF (rng = 0.5)
  const sDef = createV11StatRewardState();
  addItemToInventory(sDef, 'eq_jidao_origin_armor', 1);
  equipInventoryItem(sDef, sDef.inventory[sDef.inventory.length - 1].uid);
  const statsBeforeDef = computeDerivedStats(sDef);
  const expectedDefGain = Math.max(1, Math.round(statsBeforeDef.def * 0.01));
  const resDef = investigateExplorationNode(
    sDef,
    'node_v11_outer_mist_patrol',
    1_780_000_001_000,
    () => 0.5
  );
  assert.equal(resDef.ok, true);
  assert.equal(sDef.aboveHeavens?.xiExploreStatBonuses?.def, expectedDefGain);
  assert.equal(computeDerivedStats(sDef).def, statsBeforeDef.def + expectedDefGain);
  assert.ok(resDef.message.includes('永久防御力(DEF)'));

  // Roll 3: MaxHP (rng = 0.9)
  const sHp = createV11StatRewardState();
  addItemToInventory(sHp, 'eq_jidao_origin_armor', 1);
  equipInventoryItem(sHp, sHp.inventory[sHp.inventory.length - 1].uid);
  const statsBeforeHp = computeDerivedStats(sHp);
  const expectedHpGain = Math.max(1, Math.round(statsBeforeHp.maxHp * 0.01));
  const resHp = investigateExplorationNode(
    sHp,
    'node_v11_outer_mist_patrol',
    1_780_000_001_000,
    () => 0.9
  );
  assert.equal(resHp.ok, true);
  assert.equal(sHp.aboveHeavens?.xiExploreStatBonuses?.maxHp, expectedHpGain);
  assert.equal(computeDerivedStats(sHp).maxHp, statsBeforeHp.maxHp + expectedHpGain);
  assert.ok(resHp.message.includes('永久气血上限(HP)'));
});

test('V11 Explore Stat Reward Guards: repeatable patrol gives zero stat snapshot, puzzle works once, Mod OFF isolates, Schema v9/WDCS1 roundtrips cleanly', () => {
  const state = createV11StatRewardState();
  state.lore.plotFlags.push('flag_v11_purified_mirror_rift');
  state.currentMapId = 'xi_m10_broken_heaven_battlefield';

  // Puzzle + linked node grant stat snapshots cleanly once
  const puzRes = submitPuzzleAttempt(
    state,
    'puz_v11_seal_array_calibrate',
    ['step_purify', 'step_break_shield', 'step_local_seal'],
    () => 0.1
  );
  assert.equal(puzRes.ok, true);
  assert.equal(puzRes.solved, true);
  assert.ok((state.aboveHeavens?.xiExploreStatBonuses?.atk ?? 0) > 0);
  const atkAfterPuzzle = state.aboveHeavens?.xiExploreStatBonuses?.atk ?? 0;

  // Repeatable patrol node must NOT increase xiExploreStatBonuses
  state.currentMapId = 'xi_m01_ember_wasteland';
  const startRep = startRepeatablePatrol(state, 'node_xi_m01_repeat_ash_patrol', 1_780_000_010_000);
  assert.equal(startRep.ok, true);
  const run = state.exploration!.activeRepeatableRuns!.node_xi_m01_repeat_ash_patrol;
  state.codex.monsters[run.monsterId] = (state.codex.monsters[run.monsterId] ?? 0) + run.requiredKills;
  const claimRep = investigateExplorationNode(
    state,
    'node_xi_m01_repeat_ash_patrol',
    1_780_000_020_000,
    () => 0.1
  );
  assert.equal(claimRep.ok, true);
  assert.equal(state.aboveHeavens?.xiExploreStatBonuses?.atk, atkAfterPuzzle);

  // Mod OFF strict isolation
  const statsModOn = computeDerivedStats(state);
  toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
  const statsModOff = computeDerivedStats(state);
  assert.ok(statsModOff.atk < statsModOn.atk);
  assert.equal(state.aboveHeavens, undefined);

  // Toggling Mod back ON restores saved xiExploreStatBonuses
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  const restoredAh = (state as GameState).aboveHeavens;
  assert.equal(restoredAh?.xiExploreStatBonuses?.atk, atkAfterPuzzle);
  assert.equal(computeDerivedStats(state).atk, statsModOn.atk);

  // JSON + WDCS1 roundtrip preserves xiExploreStatBonuses
  const jsonParsed = parseSaveJson(serializeGameStateToJson(state), Date.now());
  assert.ok(jsonParsed);
  assert.equal(jsonParsed.aboveHeavens?.xiExploreStatBonuses?.atk, atkAfterPuzzle);

  const wdcs1 = exportEncryptedSave(state, Date.now());
  const imported = importEncryptedSave(wdcs1, Date.now());
  assert.equal(imported.ok, true);
  assert.equal(imported.state?.aboveHeavens?.xiExploreStatBonuses?.atk, atkAfterPuzzle);

  // Legacy save missing xiExploreStatBonuses sanitizes to zeros safely
  const legacyRaw = JSON.parse(serializeGameStateToJson(state)) as GameState;
  delete legacyRaw.aboveHeavens!.xiExploreStatBonuses;
  const legacyParsed = parseSaveJson(JSON.stringify(legacyRaw), Date.now());
  assert.ok(legacyParsed);
  assert.deepEqual(legacyParsed.aboveHeavens?.xiExploreStatBonuses, {
    atk: 0,
    def: 0,
    maxHp: 0,
  });
});

test('ExplorationView UI: displays random 1% ATK/DEF/MaxHP reward and compact incidental cultivationXp instead of raw huge XP', () => {
  const state = createV11StatRewardState();
  state.aboveHeavens!.xiExploreStatBonuses = { atk: 12345, def: 6789, maxHp: 99999 };

  const html = renderToStaticMarkup(
    React.createElement(ExplorationView, {
      state,
      initialMapId: 'xi_m01_ember_wasteland',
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
      onNavigateToCombat: () => {},
      onNavigateToMap: () => {},
      onNavigateToSkill: () => {},
    })
  );

  assert.ok(html.includes('随机属性+1%（当前人物ATK/DEF/HP 3选1）'));
  assert.ok(html.includes('少量修为+'));
  assert.ok(!html.includes('修为+800000000000000'));
  assert.ok(html.includes('探索固化：ATK+'));
});
