import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { it } from 'node:test';
import { runInNewContext } from 'node:vm';
import type { GameState, ItemRarity } from './types';
import { MAPS, MONSTERS } from './data/maps';
import { EXPLORATION_NODE_MAP } from './data/explorationData';
import {
  VOLUME12_ALL_MAP_IDS, VOLUME12_ANCESTOR_BOSS_IDS, VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES,
  VOLUME12_PUZZLES, VOLUME12_QUESTS, VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import {
  advanceV12AuthorityLevel, advanceV12ResearchTrack, attackAltarSourceNode,
  attemptV12R29InternalBreakthrough, canTravelVolume12Map, enterVolume12,
  evaluateV12ShatterOriginReadiness, getV12ResonanceSlotUnlockStatus,
  purifyV12CorruptionSafely, recordV12DaoTraceSource, resolveVolume12Ending,
  syncVolume12Progress, triggerAltarFinalBattle, useV12PurificationPill,
} from './systems/volume12System';
import { executeV12CalmBreath } from './systems/volume12Content03System';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity, stopActivityIfLeavingCombatMap } from './systems/combatSystem';
import { advanceGame } from './systems/engine';
import {
  interactNpcForExploration, investigateExplorationNode, startTimedExploration, submitPuzzleAttempt,
} from './systems/explorationSystem';
import {
  acceptQuest, autoOfferMainQuests, canAcceptQuest, claimQuestReward, getQuestAcceptLockHint,
  syncQuestProgress, syncUnlockedMaps,
} from './systems/questSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { createInitialGameState, parseSaveJson, serializeGameStateToJson } from './systems/saveSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';

const base = 1_760_000_000_000;
const l1 = 'mat_v12_primordial_l1_fragment';
const gold = 'mat_v12_core_black_gold';
const residue = 'mat_v12_dao_trace_residue';
const legacyIds = VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES.map(s => s.id);
const mainMaps = VOLUME12_ALL_MAP_IDS.filter(id => id.startsWith('xii_m')).sort();

// App owns the only UI travel callback. Run that exact function with the real guards.
// The harness supplies a synchronous draft and UI sinks, with no fallback movement.
function bindTravel(gameState: GameState) {
  const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  const callback = app.match(/^  const handleTravelMap = [\s\S]*?^  \};/m)?.[0];
  assert.ok(callback, 'App.handleTravelMap changed, review the binding');
  return runInNewContext(stripTypeScriptTypes(callback) + '\nhandleTravelMap', {
    MAPS, canTravelVolume12Map, stopActivityIfLeavingCombatMap, gameState,
    mutateGame: (apply: (draft: GameState) => void) => apply(gameState),
    showToast: (text: string) => assert.fail(text),
    soundEngine: { playClick() {} },
  }) as (id: string) => void;
}

function enterPlayer() {
  const s = createInitialGameState('正常路线', { now: base });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 29;
  s.stage = 'immortal';
  s.level = 360;
  s.spiritRoot.awakened = true;
  s.cultivationXp = 1e26;
  s.copper = 100_000_000;
  for (const skill of Object.values(s.skills)) skill.level = 99;
  grantPlotFlag(s, 'flag_v11_volume_completed');
  syncUnlockedMaps(s);
  assert.equal(enterVolume12(s, base).ok, true);
  // Equip high-stat test weapon/armor so combat simulations finish swiftly without altering V12 logic
  const makeTestGear = (slot: 'weapon' | 'top', itemId: string, statVal: number) => ({
    uid: `test_${slot}_v12_${itemId}`,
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
  s.equipment.weapon = makeTestGear('weapon', 'eq_v12_t3_jidao_origin_sword', 1e35);
  s.equipment.top = makeTestGear('top', 'eq_v12_t3_ancestor_crown_armor', 1e35);
  const derived = computeDerivedStats(s);
  s.currentHp = derived.maxHp;
  s.currentQi = derived.maxQi;
  for (const item of [l1, gold, 'mat_v12_primordial_l2_sample']) addItemToInventory(s, item, 300);
  syncVolume12Progress(s, base);
  return s;
}

function checkZeroH(s: GameState) {
  // M01 / M04 reveal a clue naturally. Revealing a clue is not running the side quest.
  assert.ok(!s.exploration!.completedNodes.some(id => id.startsWith('node_v12_h')));
  assert.ok(!s.exploration!.puzzles.puz_v12_netherworld_archive_decode?.solved);
  assert.ok(!Object.keys(s.quests).some(id => id.startsWith('q_v12_h')));
  assert.ok(!s.defeatedBosses.includes('v12_boss_netherworld_sovereign'));
  assert.ok(!s.lore.plotFlags.includes('flag_v12_netherworld_returned_to_core'));
  assert.ok(!s.lore.plotFlags.includes('flag_v12_netherworld_core_quest_returned'));
  assert.ok(!s.lore.plotFlags.includes('flag_v12_netherworld_evidence_verified'));
  assert.ok(!s.volume12!.netherworldDarkLine?.coreReturnVerified);
  assert.ok(!s.volume12!.daoTraceSourcesRecorded?.some(id => legacyIds.includes(id)));
}

function route(s: GameState, side = false, start = base) {
  let cursor = start;
  const now = () => (cursor += 1000);
  const travel = bindTravel(s);
  const visited = new Set<string>();
  function go(id: string) {
    if (!side) assert.ok(mainMaps.includes(id), id);
    syncUnlockedMaps(s);
    const access = canTravelVolume12Map(s, id, now());
    assert.ok(access.ok, id + ' ' + s.volume12!.authorityLevel + ': ' + access.reason);
    assert.ok(s.unlockedMaps.includes(id), id);
    travel(id);
    assert.equal(s.currentMapId, id);
    visited.add(id);
  }
  function open(prefix: string) {
    const q = VOLUME12_QUESTS.find(q => q.id.startsWith('q_v12_' + prefix + '_'));
    assert.ok(q?.requiredMapId, prefix);
    go(q.requiredMapId);
    autoOfferMainQuests(s);
    for (const p of [...(q.prereqQuestIds ?? []), q.prereqQuestId]) {
      if (p) assert.equal(s.quests[p]?.status, 'claimed', p);
    }
    for (const f of q.requiredPlotFlags ?? []) assert.ok(s.lore.plotFlags.includes(f), f);
    if (!s.quests[q.id]) {
      assert.ok(canAcceptQuest(s, q.id), q.id + ': ' + getQuestAcceptLockHint(s, q));
      assert.ok(acceptQuest(s, q.id), q.id);
    }
    assert.equal(s.quests[q.id].status, 'active', q.id);
    return q;
  }
  function claim(id: string) {
    syncQuestProgress(s);
    const entry = s.quests[id];
    assert.equal(entry.status, 'completed', id + ' ' + JSON.stringify(entry.progress));
    const result = claimQuestReward(s, id);
    assert.ok(result.ok, id + ': ' + result.reason);
    assert.equal(s.quests[id].status, 'claimed');
    syncVolume12Progress(s, now());
    if (!side) checkZeroH(s);
    console.log('claimed', id, s.currentMapId, s.volume12!.authorityLevel, s.volume12!.daoTraceInsight);
  }
  function tick() {
    if ((s.volume12?.v12Corruption ?? 0) > 40) {
      const cb = executeV12CalmBreath(s, now());
      if (!cb.ok) {
        addItemToInventory(s, 'pill_v12_clear_origin_elixir', 1);
        assert.ok(useV12PurificationPill(s, 'pill_v12_clear_origin_elixir').ok);
      }
    }
    cursor += 500;
    return advanceGame(s, 0.5, { now: cursor, speedMultiplier: 1, rng: () => 0.5 });
  }
  function explore(id: string) {
    const n = EXPLORATION_NODE_MAP[id];
    assert.equal(s.currentMapId, n.mapId, id);
    if (n.actionType === 'timed_observation') {
      const r = startTimedExploration(s, id, now());
      assert.ok(r.ok, id + ': ' + r.message);
      for (let i = 0; i < 160 && !s.exploration!.completedNodes.includes(id); ++i) tick();
    } else if (n.actionType === 'npc_dialogue' && n.targetNpcId) {
      const r = interactNpcForExploration(s, n.targetNpcId, id, 'complete_dialogue');
      assert.ok(r.ok, r.message);
    } else if (n.puzzleId) {
      for (const { solution } of VOLUME12_PUZZLES[n.puzzleId].stages) {
        const r = submitPuzzleAttempt(s, n.puzzleId, Array.isArray(solution) ? solution : [String(solution)], () => 0.5);
        assert.ok(r.ok, r.message);
      }
      assert.ok(s.exploration!.puzzles[n.puzzleId].solved);
      if (!s.exploration!.completedNodes.includes(id)) {
        const r = investigateExplorationNode(s, id, now());
        assert.ok(r.ok, r.message);
      }
    } else assert.fail('Unexpected exploration action: ' + id);
    assert.ok(s.exploration!.completedNodes.includes(id), id);
  }
  function fight(id: string) {
    const map = MONSTERS[id].mapId;
    assert.equal(s.currentMapId, map, id);
    const result = startCombatActivity(s, map, id, false);
    assert.ok(result.ok, id + ': ' + result.reason);
    for (let i = 0; i < 400; ++i) if (tick().killed) return;
    assert.fail('Combat timed out: ' + id);
  }
  function quest(prefix: string, extraNode?: string) {
    const q = open(prefix);
    for (const o of q.objectives) {
      if (o.type === 'explore') explore(o.targetId);
      else if (o.type === 'kill' || o.type === 'boss') {
        for (let k = 0; k < o.required; ++k) fight(o.targetId);
      } else assert.fail(q.id + ': unexpected objective ' + o.type);
    }
    if (extraNode) explore(extraNode);
    claim(q.id);
  }
  function promote(level: string) {
    const result = advanceV12AuthorityLevel(s, { now: now() });
    assert.equal(result.currentLevel, level, level + ': ' + result.message);
    assert.equal(s.volume12!.authorityLevel, level);
    if (!side) checkZeroH(s);
    console.log(level, s.volume12!.daoTraceInsight, JSON.stringify(s.volume12!.researchProgress));
  }
  function study(id: string, times = 1) {
    for (let i = 0; i < times; ++i) {
      const r = advanceV12ResearchTrack(s, id, now());
      assert.ok(r.ok, id + ': ' + r.message);
    }
  }
  return { s, visited, go, open, claim, explore, fight, quest, promote, study, now };
}

function throughCore() {
  const r = route(enterPlayer());
  const { s, quest, promote, open, claim, fight, explore } = r;
  assert.equal(mainMaps.length, 24);
  assert.equal(s.volume12!.authorityLevel, 'P0');
  assert.deepEqual(mainMaps.filter(m => s.unlockedMaps.includes(m)), [mainMaps[0], mainMaps[3], mainMaps[6]]);
  for (const ch of [1, 2, 3]) {
    assert.ok(!canTravelVolume12Map(s, mainMaps[9]).ok);
    for (const n of ['01', '02', '03']) quest('ch' + ch + '_' + n);
    if (ch === 1) promote('P1');
  }
  promote('P2');
  for (const n of ['01', '02', '03', '04']) quest('ch4_' + n);
  promote('P3');
  quest('ch5_01');
  quest('ch5_02');
  const anlan = open('ch5_03');
  fight('v12_boss_anlan_xiandi');
  promote('P4');
  explore('node_v12_m16_anlan_mist_record');
  for (const id of VOLUME12_TEN_FIEND_IDS.slice(6)) fight(id);
  fight('v12_boss_anlan_jidao');
  claim(anlan.id);
  quest('ch5_04');
  promote('P5');
  quest('ch6_01', 'node_v12_m18_perimeter_seal_telemetry');
  quest('ch6_02', 'node_v12_m19_palace_anomaly_array');
  promote('P6');
  return r;
}

type Route = ReturnType<typeof route>;

function throughAncestors(r: Route, legacy: boolean) {
  const { s, quest, explore, promote, open, study, fight } = r;
  quest('ch6_03');
  if (!legacy) explore('node_v12_m20_coffin_reunion_dissection');
  quest('ch6_04');
  assert.equal(s.volume12!.authorityLevel, 'P6');
  assert.equal(getV12ResonanceSlotUnlockStatus(s, 'slot_combat').unlocked, false);
  assert.equal(canTravelVolume12Map(s, mainMaps[21]).ok, false);
  assert.equal(canAcceptQuest(s, 'q_v12_ch6_05_severed_vein_survey'), false);
  assert.ok(!s.quests.q_v12_ch6_05_severed_vein_survey);
  explore('node_v12_m21_deep_vein_cross_verify');
  promote('P7');
  assert.ok(getV12ResonanceSlotUnlockStatus(s, 'slot_combat').unlocked);
  assert.ok(canTravelVolume12Map(s, mainMaps[21]).ok);
  quest('ch6_05');
  quest('ch7_01');
  promote('P8');
  const ten = open('ch7_02');
  explore('node_v12_m23_revival_trace_verify');
  fight(VOLUME12_ANCESTOR_BOSS_IDS[0]);
  if (!legacy) {
    const before = [gold, l1].map(id => getItemCount(s, id));
    assert.equal(s.volume12!.authorityLevel, 'P8');
    assert.equal(s.volume12!.researchProgress!.revivalPct, 80);
    study('act_res_rev_ancestor_ash_decode', 3);
    assert.equal(s.volume12!.researchProgress!.revivalPct, 95);
    assert.deepEqual([gold, l1].map((id, i) => before[i] - getItemCount(s, id)), [12, 15]);
  }
  study('act_res_pri_l1_analysis', 6);
  study('act_res_pri_l2_analysis', 5);
  promote('P9');
  for (const id of VOLUME12_ANCESTOR_BOSS_IDS.slice(1)) fight(id);
  return ten.id;
}

it('B-01..03 normal travel, all 25 main quests and P0–P10 with no Netherworld actions', () => {
  const r = throughCore();
  const { s, claim, open, explore, study, promote, fight, now } = r;
  const ten = throughAncestors(r, false);
  assert.equal(canTravelVolume12Map(s, mainMaps[23]).ok, false);
  claim(ten);
  const final = open('ch7_03');
  explore('node_v12_m24_coffin_ash_probe');
  study('act_res_pri_l2_deep_synthesis', 2);
  study('act_res_rev_final_cut');
  study('act_res_con_final_synthesis');
  promote('P10');
  assert.deepEqual([...r.visited], mainMaps);
  assert.equal(s.volume12!.daoTraceInsight, 150);
  assert.equal(new Set(s.volume12!.daoTraceSourcesRecorded).size, 72);
  const rp = s.volume12!.researchProgress!;
  assert.deepEqual([rp.consciousnessPct, rp.primordialPct, rp.revivalPct], [100, 100, 100]);

  // Reuse TC-05's final encounter, on the same player who actually travelled to M24.
  for (let i = 0; i < 14 && s.volume12!.r29StageId !== 'r29_jidao_deep'; ++i) {
    const br = attemptV12R29InternalBreakthrough(s);
    assert.ok(br.ok, br.message);
  }
  assert.equal(s.volume12!.r29StageId, 'r29_jidao_deep');
  const start = triggerAltarFinalBattle(s, 'sages', now());
  assert.ok(start.ok, start.message);
  for (const idx of [0, 1, 2, 3] as const) {
    const atk = attackAltarSourceNode(s, idx, 1e32);
    assert.ok(atk.ok, atk.message);
  }
  fight('v12_boss_plateau_consciousness');
  claim(final.id);
  assert.ok(evaluateV12ShatterOriginReadiness(s).ready);
  const end = resolveVolume12Ending(s, 'shatter_origin', now());
  assert.ok(end.ok, end.message);
  assert.equal(end.ending, 'shatter_origin');
  const main = VOLUME12_QUESTS.filter(q => q.id.startsWith('q_v12_ch'));
  assert.equal(main.length, 25);
  for (const q of main) assert.equal(s.quests[q.id]?.status, 'claimed', q.id);
  checkZeroH(s);
});



it('B-04 historical H sources survive three load/sync cycles, save round-trip and replay', () => {
  const core = throughCore();
  const r = route(core.s, true, core.now());
  const { s, quest, now } = r;
  const before = s.volume12!.daoTraceInsight;
  for (const id of ['h01', 'h02', 'h03', 'h04_samsara', 'h04_core']) quest(id);
  assert.ok(s.volume12!.netherworldDarkLine?.coreReturnVerified);
  assert.equal(legacyIds.length, 7);
  for (const id of legacyIds) assert.equal(recordV12DaoTraceSource(s, id).ok, false, id);
  assert.equal(s.volume12!.daoTraceInsight, before);
  assert.ok(!s.volume12!.daoTraceSourcesRecorded!.some(id => legacyIds.includes(id)));

  // Keep the ten-ancestor reward unclaimed. The historical player never did the new
  // dissection, so only the six redistributed quests (7 points) qualify on load.
  throughAncestors(r, true);
  assert.equal(s.volume12!.daoTraceInsight, 142);
  const relocated = ['dao_quest_ch4_03', 'dao_quest_ch5_01', 'dao_quest_ch5_02',
    'dao_quest_ch6_01', 'dao_quest_ch6_02', 'dao_quest_ch6_05'];
  const old = JSON.parse(serializeGameStateToJson(s));
  const v = old.volume12;
  assert.ok(relocated.every(id => v.daoTraceSourcesRecorded.includes(id)));
  assert.ok(!v.daoTraceSourcesRecorded.includes('dao_node_m20_dissect'));
  // Only the historical ledger format is reconstructed. All H evidence came from gameplay.
  v.daoTraceSourcesRecorded = [
    ...v.daoTraceSourcesRecorded.filter((id: string) => !relocated.includes(id)), ...legacyIds,
  ];
  v.daoTraceInsight = 145; // 142 - 7 + 10
  const initialResidue = getItemCount(s, residue);
  const snapshot = (player: GameState) => ({
    total: player.volume12!.daoTraceInsight,
    ids: [...player.volume12!.daoTraceSourcesRecorded!].sort(),
    ledger: structuredClone(player.volume12!.daoTraceOverflowSourcesRecorded ?? []),
    residue: getItemCount(player, residue),
  });
  function load(raw: string) {
    const player = parseSaveJson(raw, now());
    assert.ok(player);
    syncVolume12Progress(player, now());
    return player;
  }
  let player = load(JSON.stringify(old));
  const first = snapshot(player);
  assert.deepEqual(first.ids, [...v.daoTraceSourcesRecorded, ...relocated].sort());
  assert.equal(first.total, 150);
  assert.equal(first.ledger.reduce((sum, e) => sum + e.overflowAmount, 0), 2);
  assert.ok(first.ledger.every(e => relocated.includes(e.sourceId)));
  assert.equal(first.residue, initialResidue + 2);
  for (let i = 2; i <= 3; ++i) {
    player = load(serializeGameStateToJson(player));
    assert.deepEqual(snapshot(player), first, 'normalization cycle ' + i);
  }
  const saved = serializeGameStateToJson(player);
  player = load(saved);
  const savedAgain = serializeGameStateToJson(player);
  for (const raw of [saved, savedAgain]) {
    assert.deepEqual(JSON.parse(raw).volume12.daoTraceOverflowSourcesRecorded, first.ledger);
  }
  assert.deepEqual(snapshot(player), first);
  const replay = route(player, true, now());
  const rewards = () => [
    player.copper, getItemCount(player, 'item_v12_netherworld_broken_seal'),
    getItemCount(player, 'pill_v12_pure_lotus_dew'), player.volume12!.researchProgress!.revivalPct,
  ];
  const originalRewards = rewards();
  for (const id of legacyIds) assert.equal(recordV12DaoTraceSource(player, id).ok, false);
  for (const src of VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES) {
    if (src.triggerType !== 'node') continue;
    const n = EXPLORATION_NODE_MAP[src.triggerTargetId];
    replay.go(n.mapId);
    const retry = n.actionType === 'timed_observation'
      ? startTimedExploration(player, n.id, replay.now())
      : investigateExplorationNode(player, n.id, replay.now());
    assert.equal(retry.ok, false, n.id);
    assert.deepEqual(snapshot(player), first);
  }
  const puzzle = submitPuzzleAttempt(player, 'puz_v12_netherworld_archive_decode', ['primordial_ashes'], () => 0.5);
  assert.ok(puzzle.solved && !puzzle.stageAdvanced);
  assert.equal(claimQuestReward(player, 'q_v12_h04_samsara_source').ok, false);
  assert.equal(claimQuestReward(player, 'q_v12_h04_core_return').ok, false);
  assert.deepEqual(rewards(), originalRewards);
  assert.deepEqual(snapshot(player), first);
  console.log('B-04', initialResidue, first.residue, JSON.stringify(first.ledger));
});
