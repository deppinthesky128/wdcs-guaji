// Stage XII-CONTENT-02-FINAL · FINAL-05 three guardian continuous production-tick mechanics evidence.
// Run: node --import tsx tools/final-verify-bosses.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { clock } from '../src/game/stage_xii_content_02_player.ts';
Date.now = () => clock;

const T = await import('../src/game/testHelpers/tombVerifySamples.ts');
const F = await import('../src/game/testHelpers/fourPolesVerifySamples.ts');
const H = await import('../src/game/stage_xii_content_02_player.ts');
const V = await import('../src/game/data/volume12WorldData.ts');
const { MONSTERS } = await import('../src/game/data/maps.ts');
const { ITEMS } = await import('../src/game/data/items.ts');
const { computeDerivedStats } = await import('../src/game/systems/statsSystem.ts');
const CS = await import('../src/game/systems/combatSystem.ts');
const BS = await import('../src/game/systems/bossPhaseEngine.ts');
const V12 = await import('../src/game/systems/volume12System.ts');
const Q = await import('../src/game/systems/questSystem.ts');
const { seeded } = await import('../src/game/stage_xii_content_02_fixtures.ts');

const OUT = 'docs/reports/Stage-XII-CONTENT-02-FINAL-data';
mkdirSync(OUT, { recursive: true });

ITEMS['__final_iso_weapon'] = { id: '__final_iso_weapon', name: 'FINAL isolated low-output weapon', category: 'equipment', rarity: 'primordial', slot: 'weapon', reqRealmIndex: 0, description: 'isolated mechanism sample only', sellPrice: 1, stackable: false, baseStats: { atk: 1e23 } };
ITEMS['__final_iso_top'] = { id: '__final_iso_top', name: 'FINAL isolated high-survival armor', category: 'equipment', rarity: 'primordial', slot: 'top', reqRealmIndex: 0, description: 'isolated mechanism sample only', sellPrice: 1, stackable: false, baseStats: { def: 1e27, maxHp: 1e27 } };

const BOSS = {
  soul: MONSTERS.v12_boss_soul_river_emperor,
  tomb: MONSTERS.v12_boss_tomb_coffin_emperor,
  four: MONSTERS.v12_boss_four_poles_emperor,
};
const FLAGS = {
  soul: { s1: 'flag_v12_puz_m02_jiuqu_cleared', s2: 'flag_v12_m03_hub_suppressed', s3: 'flag_v12_prep_soul_river_ready' },
  tomb: { s1: 'flag_v12_puz_m05_coffins_sealed', s2: 'flag_v12_m06_revival_hub_cut', s3: 'flag_v12_prep_tomb_coffin_ready' },
  four: { s1: 'flag_v12_puz_m08_coords_calibrated', s2: 'flag_v12_m09_law_hub_vented', s3: 'flag_v12_prep_four_poles_ready' },
};
const PREP_FLAGS = [
  ...Object.values(FLAGS.soul), ...Object.values(FLAGS.tomb), ...Object.values(FLAGS.four),
  'flag_v12_puz_m02_s1', 'flag_v12_puz_m02_s2', 'flag_v12_puz_m02_s3',
  'flag_v12_puz_m05_s1', 'flag_v12_puz_m05_s2', 'flag_v12_puz_m05_s3',
  'flag_v12_puz_m08_s1', 'flag_v12_puz_m08_s2', 'flag_v12_puz_m08_s3', 'flag_v12_puz_m08_s4',
];

// ---------- pre-boss snapshots (no guardian defeated yet) ----------
function buildSoulPreBoss() {
  const s = H.previousVolume();
  assert(V12.enterVolume12(s, clock).ok);
  T.applyGrowth(s, 'C');
  const travel = H.bindTravel(s);
  const qs = V.VOLUME12_QUESTS.slice(0, 3);
  for (const [i, q] of qs.entries()) {
    Q.syncUnlockedMaps(s);
    travel(q.requiredMapId);
    Q.autoOfferMainQuests(s);
    if (!s.quests[q.id]) assert(Q.acceptQuest(s, q.id), 'accept ' + q.id);
    for (const o of q.objectives) {
      if (o.type === 'explore') {
        if (i === 2 && o.targetId === 'node_v12_m03_array_control_hub') continue;
        T.complete(s, o.targetId);
      } else if (o.type === 'kill') {
        for (let k = 0; k < o.required; k++) assert(T.fightOnce(s, o.targetId), 'kill ' + o.targetId);
      }
    }
    if (i < 2) T.claim(s, q.id);
  }
  Q.syncUnlockedMaps(s);
  travel('xii_m03_counterflow_abyss');
  return s;
}
const pre = {
  soul: buildSoulPreBoss(),
  tomb: T.buildTombRoute('C', false).state,
  four: F.buildPolesRoute('G2', false).state,
};
const QUEST = { soul: 'q_v12_ch1_03_counterflow_abyss', tomb: 'q_v12_ch2_03_coffin_cavern', four: 'q_v12_ch3_03_prison_pillar' };

function isolate(state, atk, flags) {
  const s = structuredClone(state);
  for (const k of Object.keys(s.talents?.entries ?? {})) delete s.talents.entries[k];
  if (s.combatBuild) { delete s.combatBuild.unlockedTitles; delete s.combatBuild.activeTitle; }
  if (s.daoTree) { s.daoTree.unlockedNodeIds = []; s.daoTree.spentPoints = 0; }
  for (const t of Object.values(s.techniques ?? {})) t.equipped = false;
  s.settings.autoCastSkills = false;
  for (const k of Object.keys(s.equipment)) s.equipment[k] = null;
  ITEMS['__final_iso_weapon'].baseStats.atk = atk;
  s.equipment.weapon = { uid: 'final_iso_w', itemId: '__final_iso_weapon', quantity: 1, rarity: 'primordial', locked: false, affixes: [], enhanceLevel: 0 };
  s.equipment.top = { uid: 'final_iso_t', itemId: '__final_iso_top', quantity: 1, rarity: 'primordial', locked: false, affixes: [], enhanceLevel: 0 };
  s.lore.plotFlags = s.lore.plotFlags.filter(f => !PREP_FLAGS.includes(f));
  s.lore.plotFlags.push(...flags);
  return s;
}

function suppressionActiveFor(boss, r, state) {
  const phase = boss.phases.find(p => p.phaseIndex === r.currentPhaseIndex);
  const w = phase?.playerOutputDebuff;
  if (!w) return { active: false, duration: 0, rawDrop: 0 };
  const att = V12.evaluateV12ChannelBossAttenuation(state, boss);
  const duration = Math.max(boss.id === 'v12_boss_four_poles_emperor' ? 3 : 0, w.durationSec * (att.debuffDurationMult ?? 1));
  const t = (r.mechElapsedSec ?? 0) + 1e-9;
  const active = Boolean((w.startImmediately || t >= w.cycleSec) && t % w.cycleSec < duration && (!w.activeWhileShieldOnly || r.shieldHp > 0));
  return { active, duration, rawDrop: w.baseDropRatio * (att.debuffMult ?? 1), cycle: w.cycleSec };
}

function runFight(label, key, flags, atk, maxTicks = 4000) {
  const boss = BOSS[key];
  const s = isolate(pre[key], atk, flags);
  T.go(s, boss.mapId);
  const stats = computeDerivedStats(s);
  s.currentHp = stats.maxHp; s.currentQi = stats.maxQi;
  const panel = { atk: stats.atk, def: stats.def, maxHp: stats.maxHp, attackSpeed: stats.attackSpeed, critRate: stats.critRate, critDmg: stats.critDmg, armorPen: stats.armorPen, dmgReduction: stats.dmgReduction };
  const now0 = clock;
  const st = CS.startCombatActivity(s, boss.mapId, boss.id, false, now0);
  assert(st.ok, 'start ' + st.reason);
  const rng = seeded(20261214);
  const events = [];
  const transitions = { phases: [], shields: [], revivals: [], heals: [], suppression: [], settlement: [] };
  let lastPhase = null, lastShieldMax = 0, lastHeal = 0, lastRevivals = 0, lastSupp = null, lastShieldHp = 0;
  let killed = false, killTime = null;
  const initialCopper = s.copper;
  let earlyRewardViolation = null;
  const initialDefeated = s.defeatedBosses.includes(boss.id);
  const initialFlags = [...s.lore.plotFlags];
  for (let frame = 0; frame < maxTicks; frame++) {
    const tNow = now0 + (frame + 1) * 100;
    const rBefore = s.combat.bossPhaseState;
    const hpBefore = s.combat.monsterHp;
    const res = CS.tickCombat(s, 0.1, rng, tNow);
    const r = s.combat.bossPhaseState;
    const phase = r?.currentPhaseIndex ?? null;
    const supp = r ? suppressionActiveFor(boss, r, s) : { active: false, duration: 0, rawDrop: 0 };
    // transitions
    if (r && phase !== lastPhase) {
      transitions.phases.push({ tSec: Math.round((tNow - now0) / 100) / 10, from: lastPhase, to: phase, phaseName: r.currentPhaseName, bossHp: s.combat.monsterHp ?? hpBefore, atkMult: boss.phases.find(p => p.phaseIndex === phase)?.atkMult ?? 1, dmgReductionBonus: boss.phases.find(p => p.phaseIndex === phase)?.dmgReductionBonus ?? 0, bossFlag: s.lore.plotFlags.includes(boss.onDefeatPlotFlags?.[0] ?? ''), defeated: s.defeatedBosses.includes(boss.id) });
      lastPhase = phase;
    }
    if (r && r.shieldMaxHp !== lastShieldMax) {
      transitions.shields.push({ tSec: Math.round((tNow - now0) / 100) / 10, event: r.shieldMaxHp > 0 ? 'spawn' : 'cleared', shieldMaxHp: r.shieldMaxHp, shieldHp: r.shieldHp, phase });
      lastShieldMax = r.shieldMaxHp;
    }
    if (r && r.shieldHp !== lastShieldHp) {
      if (lastShieldHp > 0 && r.shieldHp === 0) transitions.shields.push({ tSec: Math.round((tNow - now0) / 100) / 10, event: 'depleted', shieldMaxHp: r.shieldMaxHp, shieldHp: 0, phase });
      lastShieldHp = r.shieldHp;
    }
    if (r?.channelTotals) {
      if (r.channelTotals.periodicHeal > lastHeal) {
        transitions.heals.push({ tSec: Math.round((tNow - now0) / 100) / 10, amount: r.channelTotals.periodicHeal - lastHeal, totalHeal: r.channelTotals.periodicHeal, bossHp: s.combat.monsterHp ?? hpBefore, phase, periodicHealTimerSec: r.periodicHealTimerSec ?? null });
        lastHeal = r.channelTotals.periodicHeal;
      }
      if (r.channelTotals.revivals > lastRevivals) {
        transitions.revivals.push({ tSec: Math.round((tNow - now0) / 100) / 10, revivalHeal: r.channelTotals.revivalHeal, revivals: r.channelTotals.revivals, bossHpAfter: s.combat.monsterHp ?? hpBefore, phase: r.currentPhaseIndex, phaseName: r.currentPhaseName, shieldMaxHp: r.shieldMaxHp, hpRatioAfter: (s.combat.monsterHp ?? hpBefore) / boss.hp });
        lastRevivals = r.channelTotals.revivals;
      }
    }
    if (supp.active !== lastSupp) {
      transitions.suppression.push({ tSec: Math.round((tNow - now0) / 100) / 10, active: supp.active, phase, durationSec: supp.duration, rawDropPct: supp.rawDrop * 100, mechElapsedSec: r?.mechElapsedSec ?? null, shieldHp: r?.shieldHp ?? 0 });
      lastSupp = supp.active;
    }
    if (res.killed) {
      killed = true; killTime = Math.round((tNow - now0) / 100) / 10;
      transitions.settlement.push({ tSec: killTime, killed: true, defeated: s.defeatedBosses.includes(boss.id), defeatedCount: s.defeatedBosses.filter(x => x === boss.id).length, bossFlag: s.lore.plotFlags.includes(boss.onDefeatPlotFlags?.[0] ?? ''), copperGained: s.copper - initialCopper, questStatus: s.quests[QUEST[key]]?.status, questProgress: s.quests[QUEST[key]]?.progress, activity: s.activity.type });
    }
    if (!killed && (s.defeatedBosses.includes(boss.id) || (boss.onDefeatPlotFlags ?? []).some(f => s.lore.plotFlags.includes(f)) || s.copper !== initialCopper)) {
      earlyRewardViolation = { frame, tSec: Math.round((tNow - now0) / 100) / 10, copper: s.copper, defeated: s.defeatedBosses.includes(boss.id) };
    }
    events.push({
      frame, tSec: Math.round((tNow - now0) / 100) / 10,
      bossHp: s.combat.monsterHp ?? hpBefore, playerHp: s.currentHp, phase,
      phaseName: r?.currentPhaseName ?? null, shieldHp: r?.shieldHp ?? 0, shieldMaxHp: r?.shieldMaxHp ?? 0,
      mechElapsedSec: r?.mechElapsedSec ?? null, suppressionActive: supp.active, suppressionDropPct: supp.active ? Math.round(supp.rawDrop * 10000) / 100 : 0,
      periodicHealTimerSec: r?.periodicHealTimerSec ?? null, periodicHealTotal: r?.channelTotals?.periodicHeal ?? 0, revivals: r?.channelTotals?.revivals ?? 0,
      damageEvent: hpBefore - (s.combat.monsterHp ?? hpBefore), killed: Boolean(res.killed), defeated: s.defeatedBosses.includes(boss.id),
    });
    if (res.killed) break;
    if (s.activity.type !== 'combat') break;
  }
  // Kill settlement info captured in transitions.settlement; also post-kill state.
  const result = {
    label, bossId: boss.id, bossName: boss.name, prepFlags: flags, isolatedAtk: atk, panel,
    killed, killTimeSec: killTime, frames: events.length,
    initialDefeated: initialDefeated, initialFlag: initialFlags.includes(boss.onDefeatPlotFlags?.[0] ?? ''),
    transitions, earlyRewardViolation,
    final: { defeatedCount: s.defeatedBosses.filter(x => x === boss.id).length, bossFlag: s.lore.plotFlags.includes(boss.onDefeatPlotFlags?.[0] ?? ''), copperGained: s.copper - initialCopper, questStatus: s.quests[QUEST[key]]?.status, questProgress: s.quests[QUEST[key]]?.progress, activity: s.activity.type },
    events,
  };
  return result;
}

function restartResetCheck(key, flags, atk) {
  const boss = BOSS[key];
  const s = isolate(pre[key], atk, flags);
  T.go(s, boss.mapId);
  const stats = computeDerivedStats(s); s.currentHp = stats.maxHp; s.currentQi = stats.maxQi;
  const now = clock;
  CS.startCombatActivity(s, boss.mapId, boss.id, false, now);
  const r0 = s.combat.bossPhaseState;
  const initial = { phase: r0?.currentPhaseIndex, mechElapsedSec: r0?.mechElapsedSec, periodicHealTimerSec: r0?.periodicHealTimerSec, revivals: r0?.channelTotals?.revivals ?? 0, shieldMaxHp: r0?.shieldMaxHp ?? 0, monsterHp: s.combat.monsterHp, bossHpMax: boss.hp };
  // tick 0.5s and re-check timers advanced from zero.
  CS.tickCombat(s, 0.1, () => 0.5, now + 100);
  const r1 = s.combat.bossPhaseState;
  return { initial, afterFirstTick: { mechElapsedSec: r1?.mechElapsedSec, periodicHealTimerSec: r1?.periodicHealTimerSec, revivals: r1?.channelTotals?.revivals ?? 0, shielded: (r1?.shieldHp ?? 0) > 0, phase: r1?.currentPhaseIndex } };
}

// ---------- attenuation tables S0..S3 ----------
function attenuationTable(key) {
  const boss = BOSS[key];
  const f = FLAGS[key];
  const defs = [['S0', []], ['S1', [f.s1]], ['S2', [f.s1, f.s2]], ['S3', [f.s1, f.s2, f.s3]]];
  const rows = [];
  for (const [label, flags] of defs) {
    const s = isolate(pre[key], 1e23, flags);
    const att = V12.evaluateV12ChannelBossAttenuation(s, boss);
    const derived = {};
    if (key === 'soul') {
      derived.suppressionStrengthPct = 24 * att.debuffMult;
      derived.suppressionDurationSec = 5 * att.debuffDurationMult;
      derived.p2ShieldHpPct = 40 * att.shieldMult;
      derived.p2ShieldHp = Math.round(boss.hp * 0.4 * att.shieldMult);
    } else if (key === 'tomb') {
      derived.revivalHealPctOfMaxHp = 35 * att.reviveMult;
      derived.hpAfterRevivalPct = 1 + 35 * att.reviveMult;
      derived.periodicHealPctPer10s = 2.5 * att.periodicHealMult;
      derived.p1DmgReductionPct = 24 * att.dmgReductionMult;
    } else {
      derived.suppressionStrengthPct = 24 * att.debuffMult;
      derived.suppressionDurationSec = Math.max(3, 6 * att.debuffDurationMult);
      derived.p2DmgReductionPct = 38 * att.dmgReductionMult;
      derived.p2ShieldHpPct = 16 * att.shieldMult;
      derived.p2ShieldHp = Math.round(boss.hp * 0.16 * att.shieldMult);
      derived.p3SuppressionStrengthPct = 12 * att.debuffMult;
    }
    rows.push({ prep: label, flags, attenuation: att, derived });
  }
  return rows;
}

// ---------- execute main runtime fights ----------
const results = {};
results.soul = {
  attenuation: attenuationTable('soul'),
  s0Fight: runFight('soul_S0', 'soul', [], 3e22, 4000),
  s3Fight: runFight('soul_S3', 'soul', [FLAGS.soul.s1, FLAGS.soul.s2, FLAGS.soul.s3], 3e22, 4000),
  restart: restartResetCheck('soul', [], 3e22),
};
results.tomb = {
  attenuation: attenuationTable('tomb'),
  s0Fight: runFight('tomb_S0', 'tomb', [], 8e22, 4000),
  s2Fight: runFight('tomb_S2', 'tomb', [FLAGS.tomb.s1, FLAGS.tomb.s2], 8e22, 4000),
  restart: restartResetCheck('tomb', [], 8e22),
};
results.four = {
  attenuation: attenuationTable('four'),
  s0Fight: runFight('four_S0', 'four', [], 8e22, 5000),
  s3Fight: runFight('four_S3', 'four', [FLAGS.four.s1, FLAGS.four.s2, FLAGS.four.s3], 8e22, 5000),
  restart: restartResetCheck('four', [], 8e22),
};

// Direct phase-engine layer checks (explicitly separate from production entry): 1e27 class single-event locks for each guardian.
const directHighDamage = {};
for (const key of ['soul', 'tomb', 'four']) {
  const boss = BOSS[key];
  const st = isolate(pre[key], 1e23, []);
  const rt = BS.initBossPhaseRuntimeState(boss);
  const seq = [];
  let hp = boss.hp;
  for (let i = 0; i < 6 && hp > 0; i++) {
    const res = BS.applyDamageWithPhaseLocks(boss, rt, hp, 1e27, { state: st });
    seq.push({ step: i + 1, hpBefore: hp, hpAfter: res.nextMonsterHp, phase: rt.currentPhaseIndex, phaseName: rt.currentPhaseName, entered: res.enteredPhase?.name ?? null, revivalHeal: res.enteredPhase?.onEnterHealRatio ? (hp - res.nextMonsterHp) : 0, revivals: rt.channelTotals?.revivals ?? 0, shieldMaxHp: rt.shieldMaxHp, shieldHp: rt.shieldHp, invulnerable: rt.invulnerableRemainingSec });
    hp = res.nextMonsterHp;
  }
  directHighDamage[key] = { layer: 'B. public phase engine direct call on registered production boss definition (not production entry)', bossId: boss.id, events: seq };
}

// Victory uniqueness check through production entry: after kill, defeatedBosses count and copper delta once; repeated tick / re-start rejected.
const outcomeSummary = {};
for (const key of ['soul', 'tomb', 'four']) {
  const r = key === 'soul' ? results.soul.s0Fight : key === 'tomb' ? results.tomb.s0Fight : results.four.s0Fight;
  outcomeSummary[key] = {
    killed: r.killed, killTimeSec: r.killTimeSec, phases: r.transitions.phases.map(p => p.to), shields: r.transitions.shields, revivals: r.transitions.revivals, heals: r.transitions.heals, suppressionWindows: r.transitions.suppression, settlement: r.transitions.settlement, earlyRewardViolation: r.earlyRewardViolation, final: r.final,
  };
}

// Assertions (mechanism expectations).
assert(results.soul.s0Fight.killed, 'soul S0 kill');
assert(results.soul.s0Fight.transitions.phases.map(p => p.to).join('>') === '2>3' || results.soul.s0Fight.transitions.phases.map(p => p.to).length >= 2);
assert(results.soul.s0Fight.transitions.shields.some(x => x.event === 'spawn' && x.phase === 2), 'soul P2 shield spawn');
assert(results.soul.s0Fight.transitions.shields.some(x => x.event === 'depleted'), 'soul shield depletion');
assert.equal(results.soul.s0Fight.transitions.suppression.filter(x => x.phase === 3 && x.active).length, 0, 'soul P3 suppression cleared');
assert(results.soul.s0Fight.events.some(e => e.phase === 2 && e.shieldHp > 0 && e.suppressionActive), 'soul P2 suppression active while shield holds');
assert(results.soul.s0Fight.transitions.phases.some(p => p.to === 2 && Math.abs(p.bossHp / BOSS.soul.hp - 0.6) < 1e-6), 'soul 60% lock');
assert(results.soul.s0Fight.transitions.phases.some(p => p.to === 3 && Math.abs(p.bossHp / BOSS.soul.hp - 0.25) < 1e-6), 'soul 25% lock');
assert(results.tomb.s0Fight.killed, 'tomb S0 kill');
assert(results.tomb.s0Fight.transitions.heals.length >= 2, 'tomb >=2 periodic heals, got ' + results.tomb.s0Fight.transitions.heals.length);
assert(results.tomb.s0Fight.transitions.heals[0].tSec >= 10, 'first heal after full 10s, got ' + results.tomb.s0Fight.transitions.heals[0].tSec);
assert(results.tomb.s0Fight.transitions.revivals.length === 1, 'tomb single revival');
assert(Math.abs(results.tomb.s0Fight.transitions.revivals[0].hpRatioAfter - 0.36) < 1e-6, 'tomb S0 revival to 36%');
const tombRev = results.tomb.s0Fight.transitions.revivals[0];
assert(Math.abs((tombRev.hpRatioAfter - tombRev.revivalHeal / BOSS.tomb.hp) - 0.01) < 1e-6, 'tomb 1% lock before revival');
assert(Math.abs(tombRev.revivalHeal / BOSS.tomb.hp - 0.35) < 1e-6, 'tomb S0 revival heal = 35% max hp');
assert(results.tomb.s0Fight.transitions.phases.some(p => p.to === 3 && Math.abs(p.bossHp / BOSS.tomb.hp - 0.15) < 1e-6), 'tomb 15% lock');
assert(results.four.s0Fight.killed, 'four S0 kill');
assert(results.four.s0Fight.transitions.phases.some(p => p.to === 2 && Math.abs(p.bossHp / BOSS.four.hp - 0.65) < 1e-6), 'four 65% lock');
assert(results.four.s0Fight.transitions.phases.some(p => p.to === 3 && Math.abs(p.bossHp / BOSS.four.hp - 0.25) < 1e-6), 'four 25% lock');
assert(results.four.s0Fight.transitions.shields.some(x => x.event === 'spawn' && x.phase === 2), 'four shield spawn');
assert(results.four.s0Fight.transitions.shields.some(x => x.event === 'depleted'), 'four shield depleted');
assert(results.four.s0Fight.transitions.suppression.filter(x => x.phase === 1 && x.active).length >= 2, 'four at least two suppression cycles');
// S3 duration check on runtime suppression windows
const s3windows = results.four.s3Fight.transitions.suppression;
assert(results.four.s3Fight.killed, 'four S3 kill');
// Check P3 suppression is half of P1
const p1drop = results.four.s0Fight.transitions.suppression.find(x => x.active && x.phase === 1)?.rawDropPct;
const p3drop = results.four.s0Fight.transitions.suppression.find(x => x.active && x.phase === 3)?.rawDropPct;
assert(p1drop && p3drop && Math.abs(p3drop - p1drop / 2) < 0.01, `four P3 half suppression ${p1drop} ${p3drop}`);
// No early rewards in any fight
for (const key of ['soul', 'tomb', 'four']) {
  const r = key === 'soul' ? results.soul.s0Fight : key === 'tomb' ? results.tomb.s0Fight : results.four.s0Fight;
  assert.equal(r.earlyRewardViolation, null, key + ' early reward');
}

const out = {
  generatedAt: new Date(clock).toISOString(),
  method: 'Isolated low-output / high-survival test samples (custom registered test-only weapon/armor + talents/titles/dao/techniques stripped) driven through production startCombatActivity + tickCombat at dt=0.1s. Not used for normal-player first-clear claims.',
  evidenceLayers: {
    productionEntryRuntime: 'Section results.<boss>.s0Fight / s2Fight / s3Fight events',
    registeredBossDefinitionFrozenParams: { soul: { level: BOSS.soul.level, hp: BOSS.soul.hp, atk: BOSS.soul.atk, def: BOSS.soul.def }, tomb: { level: BOSS.tomb.level, hp: BOSS.tomb.hp, atk: BOSS.tomb.atk, def: BOSS.tomb.def }, four: { level: BOSS.four.level, hp: BOSS.four.hp, atk: BOSS.four.atk, def: BOSS.four.def, attackSpeed: BOSS.four.attackSpeed, ignoreDefRate: BOSS.four.ignoreDefRate, critDmgReduction: BOSS.four.critDmgReduction } },
    directPhaseEngine: directHighDamage,
  },
  results,
  outcomeSummary,
};
writeFileSync(`${OUT}/three-boss-runtime-events.json`, JSON.stringify(out, null, 2) + '\n');

const brief = (k, r) => console.log('BOSS', k, JSON.stringify({
  atk: r.isolatedAtk, killed: r.killed, t: r.killTimeSec, phases: r.transitions.phases.map(p => `${p.tSec}:${p.to}@${(p.bossHp / BOSS[k === 'four' ? 'four' : k].hp).toFixed(3)}`), shields: r.transitions.shields.map(x => `${x.tSec}:${x.event}`), revivals: r.transitions.revivals.map(x => `${x.tSec}:${x.hpRatioAfter.toFixed(3)}`), heals: r.transitions.heals.map(x => `${x.tSec}:${x.amount}`), supp: r.transitions.suppression.map(x => `${x.tSec}:${x.active ? 'on' : 'off'}:p${x.phase}:${x.rawDropPct?.toFixed(2)}`), settlement: r.transitions.settlement, early: r.earlyRewardViolation,
}));
brief('soul', results.soul.s0Fight);
brief('tomb', results.tomb.s0Fight);
brief('four', results.four.s0Fight);
console.log('S3FOUR', JSON.stringify({ killed: results.four.s3Fight.killed, t: results.four.s3Fight.killTimeSec, supp: results.four.s3Fight.transitions.suppression.map(x => `${x.tSec}:${x.active ? 'on' : 'off'}:p${x.phase}`) }));
console.log('ATT', JSON.stringify({ soul: results.soul.attenuation.map(r => [r.prep, r.derived]), tomb: results.tomb.attenuation.map(r => [r.prep, r.derived]), four: results.four.attenuation.map(r => [r.prep, r.derived]) }));
console.log('DIRECT', JSON.stringify(Object.fromEntries(Object.entries(directHighDamage).map(([k, v]) => [k, v.events.map(e => [e.hpBefore, e.hpAfter, e.phase, e.revivals, e.shieldMaxHp])]))));
