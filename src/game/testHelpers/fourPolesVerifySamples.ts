import assert from 'node:assert/strict';
import type { GameState } from '../types';
import { MONSTERS } from '../data/maps';
import { acceptQuest, autoOfferMainQuests, claimQuestReward, syncQuestProgress } from '../systems/questSystem';
import { stopActivity } from '../systems/engine';
import { startCombatActivity, tickCombat } from '../systems/combatSystem';
import { syncVolume12Progress } from '../systems/volume12System';
import { computeDerivedStats } from '../systems/statsSystem';
import { grantTalentFromDrop } from '../systems/talentsSystem';
import { TITLE_CATALOG } from '../data/titlesData';
import { previousVolume, clock } from '../stage_xii_content_02_player';
import { seeded } from '../stage_xii_content_02_fixtures';
import { buildTombRoute, applyGrowth, complete, claim, fightOnce, go } from './tombVerifySamples';
import { enterVolume12 } from '../systems/volume12System';

export const BOSS_P = MONSTERS.v12_boss_four_poles_emperor;
export type GClass = 'G0' | 'G1' | 'G2' | 'G3';

export function completeSoulSides(s: GameState) {
  const sides: Array<[string, string[], string | null]> = [
    ['q_v12_side_m01_unreturned_ferry', ['node_v12_m01_abandoned_ferry', 'node_v12_m01_lost_soul_lantern', 'node_v12_m01_ferryman_soul_imprint'], null],
    ['q_v12_side_m02_forgotten_epoch', ['node_v12_m02_epoch_echo_stone', 'node_v12_m02_three_epoch_flow_compare'], 'node_v12_m02_epoch_echo_stone'],
    ['q_v12_side_m03_upstream_walker', ['node_v12_m03_soul_stele_shard', 'node_v12_m03_walker_final_record'], 'node_v12_m03_soul_stele_shard'],
  ];
  const safe = (id: string) => { if (!s.exploration!.completedNodes.includes(id)) complete(s, id); };
  for (const [sid, nodes, pre] of sides) {
    if (pre) safe(pre);
    if (!s.quests[sid]) assert(acceptQuest(s, sid), sid);
    for (const n of nodes) safe(n);
    claim(s, sid);
  }
}

function finishTombChannel(s: GameState) {
  const map = 'xii_m06_black_coffin_sacrifice_cavern';
  go(s, map);
  assert(fightOnce(s, 'v12_boss_tomb_coffin_emperor', 1400, 0.5), 'tomb guardian not defeated');
  go(s, map);
  syncQuestProgress(s);
  assert.equal(s.quests['q_v12_ch2_03_coffin_cavern'].status, 'completed');
  assert(claimQuestReward(s, 'q_v12_ch2_03_coffin_cavern').ok);
  syncVolume12Progress(s, clock);
}

function completePolesMain(s: GameState): string | null {
  autoOfferMainQuests(s);
  assert.equal(s.quests['q_v12_ch3_01_east_pole']?.status, 'active');
  complete(s, 'node_v12_m07_east_pole_flow');
  if (!fightOnce(s, 'v12_mob_pole_vein_puppet')) return 'v12_mob_pole_vein_puppet';
  if (!fightOnce(s, 'v12_mob_pole_vein_puppet')) return 'v12_mob_pole_vein_puppet';
  claim(s, 'q_v12_ch3_01_east_pole');
  assert(s.unlockedMaps.includes('xii_m08_four_poles_broken_plain'));
  autoOfferMainQuests(s);
  assert.equal(s.quests['q_v12_ch3_02_four_poles_plain']?.status, 'active');
  complete(s, 'node_v12_m08_epoch_warning');
  if (!fightOnce(s, 'v12_elite_pole_ominous_dao')) return 'v12_elite_pole_ominous_dao';
  complete(s, 'node_v12_m08_four_poles_coord_array');
  claim(s, 'q_v12_ch3_02_four_poles_plain');
  assert(s.unlockedMaps.includes('xii_m09_prison_pillar_abyss'));
  autoOfferMainQuests(s);
  assert.equal(s.quests['q_v12_ch3_03_prison_pillar']?.status, 'active');
  complete(s, 'node_v12_m09_sever_four_chains');
  complete(s, 'node_v12_m09_four_poles_law_hub');
  return null;
}

export function completePolesSides(s: GameState) {
  complete(s, 'node_v12_m07_sunken_star_ruins');
  assert(acceptQuest(s, 'q_v12_side_m07_unfalling_star'));
  complete(s, 'node_v12_m07_ancient_boundary_stele');
  complete(s, 'node_v12_m07_star_rune_restore');
  claim(s, 'q_v12_side_m07_unfalling_star');
  complete(s, 'node_v12_m08_shattered_boundary_stele');
  assert(acceptQuest(s, 'q_v12_side_m08_beyond_broken_plain'));
  complete(s, 'node_v12_m08_lost_realm_coords');
  claim(s, 'q_v12_side_m08_beyond_broken_plain');
  complete(s, 'node_v12_m09_pillar_rune_carving');
  assert(acceptQuest(s, 'q_v12_side_m09_pillar_end_coords'));
  complete(s, 'node_v12_m09_pillar_seal_history');
  claim(s, 'q_v12_side_m09_pillar_end_coords');
}

/** G0 base; G1 legal complete growth; G2 soul+tomb+refined+blade+growth; G3 G2 + prior titles/talents. */
export function buildPolesRoute(cls: GClass, withSides = false) {
  const sources: Array<Record<string, unknown>> = [];
  let s: GameState;
  if (cls === 'G0' || cls === 'G1') {
    s = previousVolume();
    assert(enterVolume12(s, clock).ok);
    sources.push(...applyGrowth(s, cls === 'G1' ? 'C' : 'A'));
    const stopped = completePolesMain(s);
    if (stopped) return { state: s, sources, stoppedAt: stopped };
    if (withSides) completePolesSides(s);
  } else {
    const tomb = buildTombRoute('D', withSides);
    s = tomb.state;
    sources.push(...tomb.sources);
    completeSoulSides(s);
    finishTombChannel(s);
    sources.push({ id: 'channel:tomb_complete', kind: 'channel', via: 'q_v12_ch2_03 claim' });
    if (cls === 'G3') {
      const names = Object.keys(TITLE_CATALOG).slice(0, 12);
      s.combatBuild ??= {} as any;
      s.combatBuild!.unlockedTitles = [...new Set([...(s.combatBuild!.unlockedTitles ?? []), ...names])];
      s.combatBuild!.activeTitle = names[0];
      const extraTalents = ['tal_ws_02_xihuang_xinjing', 'tal_ws_03_shengti_daotai', 'tal_ws_04_wushi_zhongyin', 'tal_ws_06_shijian_ningzhi'];
      for (const t of extraTalents) {
        const g = grantTalentFromDrop(s, t);
        if (g.granted) sources.push({ id: t, kind: 'talent', via: 'grantTalentFromDrop' });
      }
      sources.push({ id: 'titles:prior_volume', kind: 'title', count: s.combatBuild!.unlockedTitles.length });
    }
    const stopped = completePolesMain(s);
    if (stopped) return { state: s, sources, stoppedAt: stopped };
    if (withSides) completePolesSides(s);
  }
  return { state: s, sources, stoppedAt: null };
}

export interface PolesBattleResult {
  seed: number; won: boolean; reason: string; seconds: number; minHp: number;
  healingItemsConsumed: number; periodicHealTotal: number; revivals: number; phaseSwitches: number;
  phasesSeen: number[]; shieldSpawns: number; killSettlements: number; bossHpEnd: number;
}
export function battlePoles(snapshot: GameState, seed: number, dt = 0.1, maxSec = 600): PolesBattleResult {
  const s = structuredClone(snapshot);
  let t = clock;
  stopActivity(s);
  const stats = computeDerivedStats(s);
  s.currentHp = stats.maxHp; s.currentQi = stats.maxQi;
  const start = startCombatActivity(s, BOSS_P.mapId, BOSS_P.id, false, t);
  assert(start.ok, start.reason);
  const rng = seeded(seed);
  const phases = new Set<number>();
  let minHp = s.currentHp, phaseSwitches = 0, lastPhase = 1, killSettlements = 0, shieldSpawns = 0;
  let won = false, reason = 'timeout', bossHpEnd = BOSS_P.hp, lastShield = -1;
  const steps = Math.floor(maxSec / dt);
  for (let i = 0; i < steps; i++) {
    const r = s.combat.bossPhaseState;
    if (r) {
      phases.add(r.currentPhaseIndex);
      if (r.currentPhaseIndex !== lastPhase) { phaseSwitches++; lastPhase = r.currentPhaseIndex; }
      if (r.shieldMaxHp > 0 && r.shieldMaxHp !== lastShield) { shieldSpawns++; lastShield = r.shieldMaxHp; }
    }
    const res = tickCombat(s, dt, rng, (t += dt * 1000));
    bossHpEnd = s.combat.monsterHp ?? bossHpEnd;
    minHp = Math.min(minHp, s.currentHp);
    if (res.killed) { won = true; reason = 'killed'; killSettlements++; break; }
    if (s.activity.type !== 'combat') { reason = 'retreat_or_dead'; break; }
  }
  const totals = s.combat.bossPhaseState?.channelTotals;
  return {
    seed, won, reason, seconds: Math.round((t - clock) / 100) / 10, minHp, healingItemsConsumed: 0,
    periodicHealTotal: totals?.periodicHeal ?? 0, revivals: totals?.revivals ?? 0, phaseSwitches,
    phasesSeen: [...phases], shieldSpawns, killSettlements, bossHpEnd,
  };
}
