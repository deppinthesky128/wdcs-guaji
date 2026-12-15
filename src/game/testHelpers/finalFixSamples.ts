import assert from 'node:assert/strict';
import type { GameState } from '../types';
import { VOLUME12_QUESTS } from '../data/volume12WorldData';
import { DAO_TREE_NODES } from '../data/daoTreeData';
import { MONSTERS } from '../data/maps';
import {
  acceptQuest,
  autoOfferMainQuests,
  claimQuestReward,
  joinSect,
  syncQuestProgress,
  syncUnlockedMaps,
} from '../systems/questSystem';
import { addItemToInventory, equipInventoryItem } from '../systems/inventorySystem';
import { syncDaoTreePointsForRealm, unlockDaoNode } from '../systems/daoTreeSystem';
import { enterVolume12, syncVolume12Progress } from '../systems/volume12System';
import { stopActivity } from '../systems/engine';
import { startCombatActivity, tickCombat } from '../systems/combatSystem';
import { computeDerivedStats } from '../systems/statsSystem';
import { previousVolume, bindTravel, clock } from '../stage_xii_content_02_player';
import { seeded } from '../stage_xii_content_02_fixtures';
import { completeSoulChannel, complete, fightOnce, go, EXTRA_GEAR } from './tombVerifySamples';
import { BOSS_P } from './fourPolesVerifySamples';

/**
 * FINAL-FIX-01 gate-clean G2 sample.
 * Disclosed pre-XI test inputs only: XI-17 fixture equipment (6 pieces, +0), 8 registered pre-XI accessories (+0),
 * sect, already-available dao-tree points, and pre-XI crafting skill levels. NO talents (no grantTalentFromDrop),
 * NO titles injected, NO +10 enhancement, NO post-XII-10 equipment/technique, NO peak/beyondDaoBonuses, NO netherworld.
 * All new Volume-12 growth is acquired through production APIs: soul mainline, P1 refined, 3 first-map gathers,
 * blade forge + equip at +0, tomb mainline, four-poles mainline/array/hub.
 */
export const DISCLOSED_PRE_XI_GEAR = [...EXTRA_GEAR];
const TOMB_MAIN = ['q_v12_ch2_01_burial_waste', 'q_v12_ch2_02_emperor_mausoleum', 'q_v12_ch2_03_coffin_cavern'];
const FOUR_MAIN = ['q_v12_ch3_01_east_pole', 'q_v12_ch3_02_four_poles_plain', 'q_v12_ch3_03_prison_pillar'];
const questById = new Map(VOLUME12_QUESTS.map(q => [q.id, q]));

export function applyDisclosedPreXiInputs(s: GameState) {
  const sources: Array<Record<string, unknown>> = [];
  // XI-17 fixture already equipped 6 registered pre-XII items (+0) and set forging/mining/fishing Lv95.
  for (const slot of ['weapon', 'top', 'shoulder', 'cloak', 'shoes', 'necklace'] as const) {
    const eq = (s.equipment as Record<string, { itemId: string; enhanceLevel: number } | null>)[slot];
    if (eq) sources.push({ id: eq.itemId, kind: 'equipment_disclosed_fixture_input', slot, enhanceLevel: eq.enhanceLevel, via: 'XI-17 previousVolume fixture (+0)' });
  }
  assert(joinSect(s, 'sect_taixu_immortal').ok, 'join sect');
  sources.push({ id: 'sect_taixu_immortal', kind: 'sect', via: 'joinSect (reqRealmIndex 13 + immortal)' });
  syncDaoTreePointsForRealm(s);
  let unlocked = 0;
  for (const node of DAO_TREE_NODES.filter(x => (x.trunk === 'body' || x.trunk === 'sword') && x.tier <= 4)) {
    if (unlockDaoNode(s, node.id).ok) unlocked++;
  }
  const tree = syncDaoTreePointsForRealm(s);
  sources.push({ id: 'dao_tree:body+sword:tier<=4', kind: 'dao_tree', nodes: unlocked, spentPoints: tree.spentPoints, totalPoints: tree.totalPoints, via: 'syncDaoTreePointsForRealm + unlockDaoNode' });
  const rng = seeded(7);
  for (const id of DISCLOSED_PRE_XI_GEAR) {
    const item = addItemToInventory(s, id, 1, { rng });
    assert(item, 'missing pre-XI gear ' + id);
    assert.equal(item.enhanceLevel, 0);
    const eq = equipInventoryItem(s, item.uid);
    assert(eq.ok, id + ' ' + eq.reason);
    sources.push({ id, kind: 'equipment_disclosed_pre_xi_input', enhanceLevel: 0, via: 'addItemToInventory + equipInventoryItem (test input, +0)' });
  }
  assert.equal(Object.keys(s.talents?.entries ?? {}).filter(k => s.talents.entries[k]?.unlocked).length, 0, 'gate-clean sample must not own granted talents');
  assert.equal((s.combatBuild?.unlockedTitles ?? []).length, 0, 'gate-clean sample must not own injected titles');
  return sources;
}

function completeMainQuestStandard(s: GameState, qid: string) {
  const q = questById.get(qid)!;
  const travel = bindTravel(s);
  syncUnlockedMaps(s);
  travel(q.requiredMapId);
  autoOfferMainQuests(s);
  if (!s.quests[qid]) assert(acceptQuest(s, qid), 'accept ' + qid);
  for (const o of q.objectives) {
    if (o.type === 'explore') {
      if (!s.exploration.completedNodes.includes(o.targetId)) complete(s, o.targetId);
    } else {
      for (let k = 0; k < (o.required ?? 1); k++) assert(fightOnce(s, o.targetId), 'fight ' + o.targetId);
    }
  }
  syncQuestProgress(s);
  assert.equal(s.quests[qid].status, 'completed', 'quest completed ' + qid + ' got ' + s.quests[qid].status);
  const cr = claimQuestReward(s, qid);
  assert(cr.ok, 'claim ' + qid);
  syncVolume12Progress(s, clock);
}

function routeAuthoritySummary(s: GameState, label: string) {
  return {
    label,
    authority: s.volume12?.authorityLevel ?? null,
    channelFlags: ['flag_v12_ch1_channel_complete', 'flag_v12_ch2_channel_complete', 'flag_v12_ch3_channel_complete'].filter(f => s.lore.plotFlags.includes(f)),
    bossFlags: ['flag_v12_ch1_boss_defeated', 'flag_v12_ch2_boss_defeated', 'flag_v12_ch3_boss_defeated'].filter(f => s.lore.plotFlags.includes(f)),
    s2Flags: ['flag_v12_puz_m08_coords_calibrated', 'flag_v12_m09_law_hub_vented'].filter(f => s.lore.plotFlags.includes(f)),
    fourBossDefeated: s.defeatedBosses.includes(BOSS_P.id),
    ch303Status: s.quests['q_v12_ch3_03_prison_pillar']?.status ?? 'none',
    ch303Progress: [...(s.quests['q_v12_ch3_03_prison_pillar']?.progress ?? [])],
    m10Unlocked: s.unlockedMaps.includes('xii_m10_grey_fog_border'),
    currentMapId: s.currentMapId,
  };
}

/** Gate-clean base at XII entry: disclosed inputs only, no channel started. */
export function buildGateCleanBase() {
  const originalRandom = Math.random;
  Math.random = seeded(20261214);
  let s: GameState;
  try {
    s = previousVolume();
    assert(enterVolume12(s, clock).ok);
  } finally {
    Math.random = originalRandom;
  }
  const sources = applyDisclosedPreXiInputs(s!);
  return { state: s!, sources };
}

/** Gate-clean G2 pre-four-poles-boss snapshot (soul complete P1+refined+blade, tomb complete, four-poles S2 main done except boss/claim). */
export function buildGateCleanG2PreBoss() {
  const base = buildGateCleanBase();
  const s = base.state;
  const sources = [...base.sources];
  const steps: Array<Record<string, unknown>> = [];
  syncUnlockedMaps(s);
  steps.push({ ...routeAuthoritySummary(s, 'after_base_disclosed_inputs'), entryMapsUnlocked: ['xii_m01_wan_hun_ferry', 'xii_m04_emperor_burial_waste', 'xii_m07_east_pole_sunken_star'].map(id => [id, s.unlockedMaps.includes(id)]) });
  // 1) Soul channel through production: 3 main quests -> soul guardian -> P1 -> refined -> 3-map gathering -> forge +0 blade -> equip.
  const originalRandom = Math.random;
  Math.random = seeded(20261214);
  try { completeSoulChannel(s); } finally { Math.random = originalRandom; }
  steps.push(routeAuthoritySummary(s, 'after_soul_channel_refined_blade'));
  sources.push(
    { id: 'soul_channel_mainline', kind: 'channel', detail: 'q_v12_ch1_01..03 claimed via production, soul guardian defeated via production combat, authority P1' },
    { id: 'r29_internal_refined', kind: 'realm_internal', detail: 'attemptV12R29InternalBreakthrough → xiandiInternalSubStage=refined (legal)' },
    { id: 'gather_v12_soul_sand', kind: 'material', detail: 'gather_v12_soul_sand on xii_m01 (production)' },
    { id: 'gather_v12_burial_iron', kind: 'material', detail: 'gather_v12_burial_iron on xii_m04 (production)' },
    { id: 'gather_v12_star_vein_gold', kind: 'material', detail: 'gather_v12_star_vein_gold on xii_m07 (production)' },
    { id: 'craft_v12_t1_soul_river_blade', kind: 'equipment', detail: 'startCraftingActivity + equipInventoryItem, enhanceLevel 0' },
    { id: 'tech_immortal_sutra', kind: 'technique', detail: 'granted/equipped via q_v12_ch1_03 claim (production)' },
  );
  // 2) Tomb mainline through production
  for (const qid of TOMB_MAIN) completeMainQuestStandard(s, qid);
  steps.push(routeAuthoritySummary(s, 'after_tomb_channel'));
  sources.push({ id: 'tomb_channel_mainline', kind: 'channel', detail: 'q_v12_ch2_01..03 claimed via production incl. tomb guardian' });
  // 3) Four-poles mainline up to law hub (S2 pre-boss), no boss kill and no claim of ch3_03 yet
  for (const qid of FOUR_MAIN.slice(0, 2)) completeMainQuestStandard(s, qid);
  const q8 = questById.get(FOUR_MAIN[2])!;
  const travel = bindTravel(s);
  syncUnlockedMaps(s);
  travel(q8.requiredMapId);
  autoOfferMainQuests(s);
  if (!s.quests[q8.id]) assert(acceptQuest(s, q8.id), 'accept ' + q8.id);
  for (const o of q8.objectives) {
    if (o.type === 'explore') {
      if (!s.exploration.completedNodes.includes(o.targetId)) complete(s, o.targetId);
    }
  }
  syncQuestProgress(s);
  steps.push(routeAuthoritySummary(s, 'before_four_poles_guardian_S2'));
  sources.push(
    { id: 'four_poles_mainline_q1_q2', kind: 'channel', detail: 'q_v12_ch3_01..02 claimed; puz_v12_m08_four_poles_coord_array solved at production node' },
    { id: 'flag_v12_puz_m08_coords_calibrated', kind: 'flag', detail: 'S1 attenuation: debuffMult×0.60, dmgReductionMult×0.70' },
    { id: 'flag_v12_m09_law_hub_vented', kind: 'flag', detail: 'S2 attenuation: dmgReductionMult×0.80' },
  );
  // Legality invariants on the produced snapshot
  assert.equal(s.lore.plotFlags.includes('flag_v12_puz_m08_coords_calibrated'), true);
  assert.equal(s.lore.plotFlags.includes('flag_v12_m09_law_hub_vented'), true);
  assert.equal(s.lore.plotFlags.includes('flag_v12_prep_four_poles_ready'), false, 'no side content prerequisite');
  assert.equal(Boolean(s.defeatedBosses.includes(BOSS_P.id)), false, 'four-poles guardian must not be defeated before measured fight');
  assert.equal(Object.keys(s.volume12!.xiiRelics ?? {}).length, 0, 'no relics/side quests used');
  assert.equal(Object.keys(s.quests).filter(id => id.startsWith('q_v12_side_m')).length, 0, 'no side quests accepted');
  assert.equal(Object.keys(s.talents?.entries ?? {}).filter(k => s.talents.entries[k]?.unlocked).length, 0, 'no gate-bypassed talents');
  assert.equal((s.combatBuild?.unlockedTitles ?? []).length, 0, 'no injected titles');
  assert.equal((Object.values(s.techniques) as Array<{ equipped?: boolean; id?: string }>).some(t => t.equipped && t.id === 'tech_eternal_immortality'), false);
  assert.equal((Object.values(s.techniques) as Array<{ id?: string }>).some(t => t.id === 'tech_eternal_immortality'), false);
  const sword = s.equipment.weapon as { itemId: string; enhanceLevel: number } | null;
  assert(sword && sword.itemId === 'eq_v12_t1_soul_river_blade' && sword.enhanceLevel === 0, 'blade forged at +0 and equipped');
  for (const eq of Object.values(s.equipment)) if (eq) assert.equal((eq as { enhanceLevel: number }).enhanceLevel, 0, 'no artificial enhancement');
  assert.equal(s.volume12!.authorityLevel, 'P1');
  syncUnlockedMaps(s);
  return { state: s, sources, steps };
}

export interface GateCleanBattleResult {
  seed: number; won: boolean; reason: string; seconds: number; minHp: number;
  phasesSeen: number[]; phaseSequence: number[]; phaseSkipped: boolean;
  shieldSpawns: number; shieldDepletions: number; killSettlements: number;
  bossDefeatedCount: number; copperGained: number; itemsGainedCount: number;
  daoTraceBefore: number; daoTraceAfter: number; questStatusBefore: string; questStatusAfter: string;
  questProgressBefore: number[]; questProgressAfter: number[];
  earlySettlement: boolean; bossHpEnd: number;
}

/** Deterministic production combat from a fresh clone of the gate-clean G2 snapshot. */
export function runGateCleanBattle(snapshot: GameState, seed: number, dt = 0.1, maxSec = 300, inPlace = false): GateCleanBattleResult {
  const s = inPlace ? snapshot : structuredClone(snapshot);
  let t = clock;
  stopActivity(s);
  const stats = computeDerivedStats(s);
  s.currentHp = stats.maxHp; s.currentQi = stats.maxQi;
  go(s, BOSS_P.mapId);
  const copperBefore = s.copper;
  const daoBefore = s.volume12?.daoTraceInsight ?? 0;
  const questBefore = s.quests['q_v12_ch3_03_prison_pillar'];
  const questStatusBefore = questBefore?.status ?? 'none';
  const questProgressBefore = [...(questBefore?.progress ?? [])];
  const defeatedBefore = s.defeatedBosses.includes(BOSS_P.id);
  assert.equal(defeatedBefore, false);
  const start = startCombatActivity(s, BOSS_P.mapId, BOSS_P.id, false, t);
  assert(start.ok, 'start four poles combat: ' + start.reason);
  const rng = seeded(seed);
  const phases = new Set<number>();
  const sequence: number[] = [];
  let minHp = s.currentHp;
  let shieldSpawns = 0, shieldDepletions = 0, lastPhase = 1;
  let lastShieldMax = 0, lastShieldHp = 0;
  let phaseSkipped = false;
  let won = false, reason = 'timeout', bossHpEnd = BOSS_P.hp;
  let earlySettlement = false;
  let settlementCount = 0;
  const steps = Math.floor(maxSec / dt);
  for (let i = 0; i < steps; i++) {
    const r = s.combat.bossPhaseState;
    if (r) {
      if (!phases.has(r.currentPhaseIndex)) {
        if (sequence.length && r.currentPhaseIndex > sequence[sequence.length - 1] + 1) phaseSkipped = true;
        sequence.push(r.currentPhaseIndex);
        phases.add(r.currentPhaseIndex);
      }
      lastPhase = r.currentPhaseIndex;
      if (r.shieldMaxHp > 0 && r.shieldMaxHp !== lastShieldMax) { shieldSpawns++; lastShieldMax = r.shieldMaxHp; }
      if (lastShieldHp > 0 && r.shieldHp === 0) shieldDepletions++;
      lastShieldHp = r.shieldHp;
      bossHpEnd = s.combat.monsterHp ?? bossHpEnd;
    }
    const res = tickCombat(s, dt, rng, (t += dt * 1000));
    minHp = Math.min(minHp, s.currentHp);
    if (!res.killed && (s.defeatedBosses.includes(BOSS_P.id) || s.copper !== copperBefore)) earlySettlement = true;
    if (res.killed) { won = true; reason = 'killed'; settlementCount++; break; }
    if (s.activity.type !== 'combat') { reason = s.currentHp > 0 ? 'safe_retreat_or_end' : 'player_dead'; break; }
  }
  const defeatedCount = s.defeatedBosses.filter(id => id === BOSS_P.id).length;
  // Read quest progress after kill event (may already be synced by production notifyQuestEvent).
  const questAfter = s.quests['q_v12_ch3_03_prison_pillar'];
  const invQty = s.inventory.reduce((n, it) => n + it.quantity, 0);
  return {
    seed, won, reason, seconds: Math.round((t - clock) / 100) / 10, minHp,
    phasesSeen: [...phases], phaseSequence: sequence, phaseSkipped,
    shieldSpawns, shieldDepletions, killSettlements: settlementCount,
    bossDefeatedCount: defeatedCount,
    copperGained: s.copper - copperBefore, itemsGainedCount: invQty,
    daoTraceBefore: daoBefore, daoTraceAfter: s.volume12?.daoTraceInsight ?? 0,
    questStatusBefore, questStatusAfter: questAfter?.status ?? 'none',
    questProgressBefore, questProgressAfter: [...(questAfter?.progress ?? [])],
    earlySettlement, bossHpEnd,
  };
}

/** Full gate-clean legal route: pre-boss G2 -> defeat guardian -> claim ch3_03 -> P2 -> actual enter XII-10. */
export function runGateCleanFullRoute(seed = 20261214, prebuilt?: ReturnType<typeof buildGateCleanG2PreBoss>) {
  const built = prebuilt ?? buildGateCleanG2PreBoss();
  const s = structuredClone(built.state);
  const prePanel = computeDerivedStats(s);
  const preState = {
    authority: s.volume12!.authorityLevel,
    flags: ['flag_v12_puz_m08_coords_calibrated', 'flag_v12_m09_law_hub_vented', 'flag_v12_prep_four_poles_ready'].filter(f => s.lore.plotFlags.includes(f)),
    channelFlags: ['flag_v12_ch1_channel_complete', 'flag_v12_ch2_channel_complete', 'flag_v12_ch3_channel_complete'].filter(f => s.lore.plotFlags.includes(f)),
    questStatuses: { ch103: s.quests['q_v12_ch1_03_counterflow_abyss']?.status, ch203: s.quests['q_v12_ch2_03_coffin_cavern']?.status, ch303: s.quests['q_v12_ch3_03_prison_pillar']?.status, ch303progress: [...(s.quests['q_v12_ch3_03_prison_pillar']?.progress ?? [])] },
    defeatedBosses: ['v12_boss_soul_river_emperor', 'v12_boss_tomb_coffin_emperor', BOSS_P.id].map(id => [id, s.defeatedBosses.includes(id)]),
    m10Unlocked: s.unlockedMaps.includes('xii_m10_grey_fog_border'),
  };
  const battle = runGateCleanBattle(s, seed, 0.1, 300, true);
  assert(battle.won, 'gate-clean G2 must defeat four-poles guardian, got ' + battle.reason + ' in ' + battle.seconds + 's');
  go(s, BOSS_P.mapId);
  syncQuestProgress(s);
  assert.equal(s.quests['q_v12_ch3_03_prison_pillar'].status, 'completed');
  const claim = claimQuestReward(s, 'q_v12_ch3_03_prison_pillar');
  assert(claim.ok, 'claim ch3_03');
  syncVolume12Progress(s, clock);
  syncUnlockedMaps(s);
  const travel = bindTravel(s);
  travel('xii_m10_grey_fog_border');
  assert.equal(s.currentMapId, 'xii_m10_grey_fog_border');
  return {
    state: s,
    steps: built.steps,
    prePanel: { atk: prePanel.atk, def: prePanel.def, maxHp: prePanel.maxHp, attackSpeed: prePanel.attackSpeed, critRate: prePanel.critRate, critDmg: prePanel.critDmg, armorPen: prePanel.armorPen, dmgReduction: prePanel.dmgReduction },
    preState, battle,
    postState: {
      authority: s.volume12!.authorityLevel,
      currentMapId: s.currentMapId,
      channelFlags: ['flag_v12_ch1_channel_complete', 'flag_v12_ch2_channel_complete', 'flag_v12_ch3_channel_complete'].filter(f => s.lore.plotFlags.includes(f)),
      bossFlags: ['flag_v12_ch1_boss_defeated', 'flag_v12_ch2_boss_defeated', 'flag_v12_ch3_boss_defeated'].filter(f => s.lore.plotFlags.includes(f)),
      questStatuses: { ch103: s.quests['q_v12_ch1_03_counterflow_abyss']?.status, ch203: s.quests['q_v12_ch2_03_coffin_cavern']?.status, ch303: s.quests['q_v12_ch3_03_prison_pillar']?.status },
      m10Unlocked: s.unlockedMaps.includes('xii_m10_grey_fog_border'), actualMapIsM10: s.currentMapId === 'xii_m10_grey_fog_border',
      relics: Object.keys(s.volume12!.xiiRelics ?? {}).length, sideQuests: Object.keys(s.quests).filter(id => id.startsWith('q_v12_side_m')).length,
      netherworldSideQuests: Object.keys(s.quests).filter(id => id.startsWith('q_v12_h')).length, netherworldNodesCompleted: s.exploration.completedNodes.filter((id: string) => id.startsWith('node_v12_h')).length, netherworldEntryFlags: s.lore.plotFlags.filter((f: string) => f.startsWith('flag_v12_netherworld') || f.startsWith('flag_v12_h0')).length,
    },
    sources: built.sources,
  };
}
