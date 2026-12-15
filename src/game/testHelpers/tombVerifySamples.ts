import assert from 'node:assert/strict';
import type { GameState } from '../types';
import { EXPLORATION_NODE_MAP } from '../data/explorationData';
import { DAO_TREE_NODES } from '../data/daoTreeData';
import { VOLUME12_PUZZLES, VOLUME12_QUESTS } from '../data/volume12WorldData';
import { MONSTERS } from '../data/maps';
import { acceptQuest, autoOfferMainQuests, claimQuestReward, joinSect, syncQuestProgress,
  syncUnlockedMaps } from '../systems/questSystem';
import { advanceGame, startCraftingActivity, startGatheringActivity, stopActivity } from '../systems/engine';
import { startTimedExploration, submitPuzzleAttempt, interactNpcForExploration,
  investigateExplorationNode } from '../systems/explorationSystem';
import { startCombatActivity, tickCombat } from '../systems/combatSystem';
import { enterVolume12, advanceV12AuthorityLevel, syncVolume12Progress,
  attemptV12R29InternalBreakthrough } from '../systems/volume12System';
import { addItemToInventory, equipInventoryItem, getItemCount } from '../systems/inventorySystem';
import { syncDaoTreePointsForRealm, unlockDaoNode } from '../systems/daoTreeSystem';
import { grantTalentFromDrop } from '../systems/talentsSystem';
import { computeDerivedStats } from '../systems/statsSystem';
import { ITEMS } from '../data/items';
import { previousVolume, bindTravel, clock, stepClock } from '../stage_xii_content_02_player';
import { seeded } from '../stage_xii_content_02_fixtures';

export type GrowthClass = 'A' | 'B' | 'C' | 'D';

export const BOSS = MONSTERS.v12_boss_tomb_coffin_emperor;
export const EXTRA_GEAR = [
  'eq_v11_beginningless_ring', 'eq_mod_bone_seal_ring', 'eq_mod_bone_ruler_ring',
  'eq_v11_jade_source_crown', 'eq_v11_weird_bane_belt', 'eq_sky_tread_immortal_pants',
  'eq_immortal_king_gauntlets', 'eq_eternal_mirror_eyewear',
];
export const LEGAL_TALENTS = ['tal_td_02_daojing_lunhai', 'tal_td_03_wanwu_muqi', 'tal_td_04_jiumi_zhezi',
  'tal_hr_02_tuntian_chushi', 'tal_hr_03_huadao_moshou', 'tal_hr_04_feixian_jue'];

export function go(s: GameState, mapId: string) {
  assert(s.unlockedMaps.includes(mapId), 'locked map ' + mapId);
  bindTravel(s)(mapId);
  assert.equal(s.currentMapId, mapId);
}
export function tick(s: GameState, seconds: number) {
  for (let i = 0; i < seconds * 2; i++) advanceGame(s, 0.5, { now: stepClock(500), rng: () => 0.5 });
}
export function complete(s: GameState, id: string) {
  const n = EXPLORATION_NODE_MAP[id];
  assert(n, 'missing node ' + id);
  go(s, n.mapId);
  if (n.observationDurationSec) {
    const st = startTimedExploration(s, id, clock);
    assert(st.ok, id + ' ' + st.message);
    tick(s, n.observationDurationSec);
    assert.equal(s.activity.type, 'idle');
  } else if (n.puzzleId) {
    for (const stage of VOLUME12_PUZZLES[n.puzzleId].stages) assert(submitPuzzleAttempt(s, n.puzzleId, stage.solution).ok);
  } else if (n.actionType === 'npc_dialogue' && n.targetNpcId) {
    const r = interactNpcForExploration(s, n.targetNpcId, id, 'complete_dialogue');
    assert(r.ok, id + ' ' + r.message);
  } else {
    const r = investigateExplorationNode(s, id, clock, () => 0.5, Object.keys(n.encounterReplies ?? {})[0]);
    assert(r.ok, id + ' ' + r.message);
  }
  assert(s.exploration!.completedNodes.includes(id), id);
}
export function claim(s: GameState, id: string) {
  syncQuestProgress(s);
  assert.equal(s.quests[id].status, 'completed', id);
  assert(claimQuestReward(s, id).ok, id);
}
export function fightOnce(s: GameState, monsterId: string, maxTicks = 1400, dt = 0.5) {
  let t = clock;
  stopActivity(s);
  const def = MONSTERS[monsterId];
  const st = startCombatActivity(s, def.mapId, monsterId, false, t);
  assert(st.ok, monsterId + ' ' + st.reason);
  const rng = seeded(20261214);
  for (let i = 0; i < maxTicks; i++) {
    if (tickCombat(s, dt, rng, (t += dt * 1000)).killed) return true;
    if (s.activity.type !== 'combat') return false;
  }
  return false;
}

/** Replay the soul channel with production APIs: XI-17 -> 3 maps -> guardian -> P1 -> refined -> blade. */
export function completeSoulChannel(s: GameState) {
  const travel = bindTravel(s);
  const tickSoul = () => advanceGame(s, 0.5, { now: stepClock(500), rng: () => 0.5 });
  for (const q of VOLUME12_QUESTS.slice(0, 3)) {
    syncUnlockedMaps(s);
    travel(q.requiredMapId!);
    autoOfferMainQuests(s);
    if (!s.quests[q.id]) assert(acceptQuest(s, q.id));
    for (const o of q.objectives) {
      if (o.type === 'explore') {
        const n = EXPLORATION_NODE_MAP[o.targetId];
        if (n.puzzleId) {
          for (const stage of VOLUME12_PUZZLES[n.puzzleId].stages) assert(submitPuzzleAttempt(s, n.puzzleId, stage.solution).ok);
        } else {
          assert(startTimedExploration(s, n.id, clock).ok);
          for (let i = 0; i < 2 * n.observationDurationSec! + 2; i++) tickSoul();
        }
        assert(s.exploration!.completedNodes.includes(n.id));
      } else {
        for (let i = 0; i < o.required; i++) assert(fightOnce(s, o.targetId), 'soul kill ' + o.targetId);
      }
    }
    syncQuestProgress(s);
    assert(claimQuestReward(s, q.id).ok, q.id);
    syncVolume12Progress(s, clock);
  }
  if (s.volume12!.authorityLevel === 'P0') advanceV12AuthorityLevel(s, { now: clock });
  assert.equal(s.volume12!.authorityLevel, 'P1');
  const result = attemptV12R29InternalBreakthrough(s, clock);
  assert(result.ok, result.message);
  assert.equal(s.volume12!.xiandiInternalSubStage, 'refined');
  for (const [i, mat] of ['soul_sand', 'burial_iron', 'star_vein_gold'].entries()) {
    travel(VOLUME12_QUESTS[i * 3].requiredMapId);
    const start = startGatheringActivity(s, 'gather_v12_' + mat, clock);
    assert(start.ok, start.reason);
    const id = 'mat_v12_' + mat;
    const before = getItemCount(s, id);
    for (let j = 0; j < 240 && getItemCount(s, id) < before + 6; j++) tickSoul();
    stopActivity(s);
    assert(getItemCount(s, id) >= before + 6, mat);
  }
  const forge = startCraftingActivity(s, 'craft_v12_t1_soul_river_blade', clock);
  assert(forge.ok, forge.reason);
  for (let j = 0; j < 300; j++) if (tickSoul().crafted) break;
  stopActivity(s);
  const sword = s.inventory.find(i => i.itemId === 'eq_v12_t1_soul_river_blade')!;
  assert(sword && sword.enhanceLevel === 0);
  assert(equipInventoryItem(s, sword.uid).ok);
}

/** Legal growth applied through production APIs; returns an itemised source list. */
export function applyGrowth(s: GameState, cls: GrowthClass) {
  const sources: Array<Record<string, unknown>> = [];
  if (cls === 'A') return sources;
  if (cls === 'D') {
    completeSoulChannel(s);
    sources.push({ id: 'soul_channel:P1+refined', kind: 'realm_internal', detail: 'xiandiInternalSubStage=refined' });
    sources.push({ id: 'craft_v12_t1_soul_river_blade', kind: 'equipment', detail: 'forged +0 and equipped' });
  }
  assert(joinSect(s, 'sect_taixu_immortal').ok);
  sources.push({ id: 'sect_taixu_immortal', kind: 'sect' });
  const rng = seeded(7);
  if (cls === 'B' || cls === 'C' || cls === 'D') {
    syncDaoTreePointsForRealm(s);
    const limit = cls === 'B' ? 3 : 4;
    let n = 0;
    for (const node of DAO_TREE_NODES.filter(x => (x.trunk === 'body' || x.trunk === 'sword') && x.tier <= limit)) {
      if (unlockDaoNode(s, node.id).ok) n++;
    }
    const tree = syncDaoTreePointsForRealm(s);
    sources.push({ id: 'dao_tree:body+sword:tier<=' + limit, kind: 'dao_tree', nodes: n, spent: tree.spentPoints, total: tree.totalPoints });
  }
  if (cls === 'C' || cls === 'D') {
    for (const id of EXTRA_GEAR) {
      const item = addItemToInventory(s, id, 1, { rng });
      assert(item, 'missing item ' + id);
      const eq = equipInventoryItem(s, item.uid);
      assert(eq.ok, id + ' ' + eq.reason);
      assert.equal(item.enhanceLevel, 0);
      sources.push({ id, kind: 'equipment', enhanceLevel: item.enhanceLevel });
    }
    for (const id of LEGAL_TALENTS) {
      const g = grantTalentFromDrop(s, id);
      assert(g.granted, 'talent not visible ' + id + ' ' + g.message);
      sources.push({ id, kind: 'talent', via: 'grantTalentFromDrop' });
    }
  }
  return sources;
}

/** XI-17 legal fixture -> optional growth -> XII-04..06 route stopping before the guardian. */
export function buildTombRoute(cls: GrowthClass, withSides = false) {
  let s = structuredClone(previousVolume());
  assert(enterVolume12(s, clock).ok);
  const sources = applyGrowth(s, cls);
  autoOfferMainQuests(s);
  assert.equal(s.quests['q_v12_ch2_01_burial_waste'].status, 'active');
  complete(s, 'node_v12_m04_tomb_survey');
  fightOnce(s, 'v12_mob_tomb_corpse_puppet');
  fightOnce(s, 'v12_mob_tomb_corpse_puppet');
  claim(s, 'q_v12_ch2_01_burial_waste');
  if (withSides) {
    complete(s, 'node_v12_m04_nameless_tomb_stele');
    assert(acceptQuest(s, 'q_v12_side_m04_nameless_emperor'));
    complete(s, 'node_v12_m04_emperor_bone_deposit');
    complete(s, 'node_v12_m04_ancient_war_scars');
    claim(s, 'q_v12_side_m04_nameless_emperor');
  }
  autoOfferMainQuests(s);
  assert.equal(s.quests['q_v12_ch2_02_emperor_mausoleum'].status, 'active');
  complete(s, 'node_v12_m05_illusion_guard');
  fightOnce(s, 'v12_elite_tomb_corpse_king');
  complete(s, 'node_v12_m05_three_coffin_seal');
  claim(s, 'q_v12_ch2_02_emperor_mausoleum');
  if (withSides) {
    complete(s, 'node_v12_m05_coffin_eulogy');
    assert(acceptQuest(s, 'q_v12_side_m05_last_voice_in_coffin'));
    complete(s, 'node_v12_m05_mausoleum_seal_log');
    claim(s, 'q_v12_side_m05_last_voice_in_coffin');
  }
  autoOfferMainQuests(s);
  assert.equal(s.quests['q_v12_ch2_03_coffin_cavern'].status, 'active');
  complete(s, 'node_v12_m06_duande_counsel');
  complete(s, 'node_v12_m06_revival_altar_hub');
  if (withSides) {
    complete(s, 'node_v12_m06_emperor_seal_ruins');
    assert(acceptQuest(s, 'q_v12_side_m06_beyond_black_coffin'));
    complete(s, 'node_v12_m06_altar_power_outflow');
    claim(s, 'q_v12_side_m06_beyond_black_coffin');
  }
  return { state: s, sources };
}

export function panelOf(s: GameState) {
  const d = computeDerivedStats(s);
  return {
    atk: d.atk, def: d.def, maxHp: d.maxHp, attackSpeed: d.attackSpeed,
    critRate: d.critRate, critDmg: d.critDmg, armorPen: d.armorPen, dmgReduction: d.dmgReduction,
    corruptionResist: s.volume12 ? (s.volume12 as any).v12CorruptionResistance ?? null : null,
  };
}

export interface BattleResult {
  seed: number; won: boolean; reason: string; seconds: number; minHp: number;
  healingItemsConsumed: number; periodicHealCount: number; periodicHealTotal: number;
  revivals: number; phaseSwitches: number; killSettlements: number;
  phasesSeen: number[]; bossHpEnd: number;
}

export function battleSeed(snapshot: GameState, seed: number, dt = 0.1, maxSec = 600): BattleResult {
  const s = structuredClone(snapshot);
  let t = clock;
  stopActivity(s);
  const stats = computeDerivedStats(s);
  s.currentHp = stats.maxHp;
  s.currentQi = stats.maxQi;
  const before = { hp: s.currentHp, copper: s.copper, bag: s.inventory.length, defeated: s.defeatedBosses.length };
  const start = startCombatActivity(s, BOSS.mapId, BOSS.id, false, t);
  assert(start.ok, start.reason);
  const rng = seeded(seed);
  const phases = new Set<number>();
  let minHp = s.currentHp;
  let phaseSwitches = 0;
  let lastPhase = s.combat.bossPhaseState?.currentPhaseIndex ?? 1;
  let periodicHealTotal = 0;
  let maxRevivals = 0;
  let maxPhase = 0;
  let killSettlements = 0;
  const healItems = () => s.inventory.reduce((n, it) => n + (ITEMS[it.itemId]?.consumeEffect?.healHp ? it.quantity : 0), 0);
  const healBefore = healItems();
  let won = false;
  let reason = 'timeout';
  let bossHpEnd = BOSS.hp;
  const steps = Math.floor(maxSec / dt);
  for (let i = 0; i < steps; i++) {
    const r = s.combat.bossPhaseState;
    if (r) {
      phases.add(r.currentPhaseIndex);
      maxPhase = Math.max(maxPhase, r.currentPhaseIndex);
      maxRevivals = Math.max(maxRevivals, r.channelTotals?.revivals ?? 0);
      if (r.currentPhaseIndex !== lastPhase) { phaseSwitches++; lastPhase = r.currentPhaseIndex; }
    }
    const res = tickCombat(s, dt, rng, (t += dt * 1000));
    if (s.combat.monsterHp !== undefined) bossHpEnd = s.combat.monsterHp;
    minHp = Math.min(minHp, s.currentHp);
    const totals = s.combat.bossPhaseState?.channelTotals;
    if (totals) periodicHealTotal = totals.periodicHeal;
    if (res.killed) { won = true; reason = 'killed'; killSettlements++; break; }
    if (s.activity.type !== 'combat') { reason = s.currentHp > 0 ? 'safe_retreat_or_end' : 'player_dead'; break; }
  }
  const totals = s.combat.bossPhaseState?.channelTotals;
  return {
    seed, won, reason, seconds: Math.round((t - clock) / 100) / 10,
    minHp, healingItemsConsumed: Math.max(0, healBefore - healItems()),
    periodicHealCount: 0, periodicHealTotal: Math.max(totals?.periodicHeal ?? 0, periodicHealTotal),
    revivals: Math.max(maxRevivals, totals?.revivals ?? 0), phaseSwitches, killSettlements,
    phasesSeen: [...phases], bossHpEnd,
  };
}

export function makeIsolatedGear(s: GameState, atk = 1e32) {
  const gear = (slot: 'weapon' | 'top', a: number, d: number) => ({
    uid: 'verify_iso_' + slot, itemId: slot === 'weapon' ? 'eq_v12_t3_jidao_origin_sword' : 'eq_v12_t3_ancestor_crown_armor',
    name: 'VERIFY-01 isolated sample ' + slot, slot, rarity: 'primordial' as const, level: 320, quantity: 1,
    locked: false, minRealmIndex: 29, enhanceLevel: 15,
    baseStats: slot === 'weapon' ? { atk: a } : { def: d, maxHp: d * 4 }, affixes: [],
  });
  s.equipment.weapon = gear('weapon', atk, 0) as any;
  s.equipment.top = gear('top', 0, atk / 10) as any;
  const st = computeDerivedStats(s);
  s.currentHp = st.maxHp;
  s.currentQi = st.maxQi;
  return st;
}
