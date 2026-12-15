import assert from 'node:assert/strict';
import { it } from 'node:test';
import { clock } from './stage_xii_content_02_player';
import { previousVolume, bindTravel } from './stage_xii_content_02_player';
import * as T from './testHelpers/tombVerifySamples';
import { VOLUME12_QUESTS } from './data/volume12WorldData';
import { MONSTERS } from './data/maps';
import { ITEMS } from './data/items';
import { enterVolume12, evaluateV12ChannelBossAttenuation } from './systems/volume12System';
import { acceptQuest, autoOfferMainQuests, claimQuestReward, syncQuestProgress, syncUnlockedMaps } from './systems/questSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { applyDamageWithPhaseLocks, initBossPhaseRuntimeState } from './systems/bossPhaseEngine';
import { seeded } from './stage_xii_content_02_fixtures';

const BOSS = MONSTERS.v12_boss_soul_river_emperor;
const FLAGS = ['flag_v12_puz_m02_jiuqu_cleared', 'flag_v12_m03_hub_suppressed', 'flag_v12_prep_soul_river_ready'];

function buildSoulPreBoss() {
  const s = previousVolume();
  assert(enterVolume12(s, clock).ok);
  T.applyGrowth(s, 'C');
  const travel = bindTravel(s);
  for (const [i, q] of VOLUME12_QUESTS.slice(0, 3).entries()) {
    syncUnlockedMaps(s);
    travel(q.requiredMapId);
    autoOfferMainQuests(s);
    if (!s.quests[q.id]) assert(acceptQuest(s, q.id));
    for (const o of q.objectives) {
      if (o.type === 'explore') {
        if (i === 2 && o.targetId === 'node_v12_m03_array_control_hub') continue;
        T.complete(s, o.targetId);
      } else if (o.type === 'kill') {
        for (let k = 0; k < o.required; k++) assert(T.fightOnce(s, o.targetId));
      }
    }
    if (i < 2) T.claim(s, q.id);
  }
  syncUnlockedMaps(s);
  travel('xii_m03_counterflow_abyss');
  return s;
}

function isolate(state: any, flags: string[]) {
  const s = structuredClone(state);
  for (const k of Object.keys(s.talents?.entries ?? {})) delete s.talents.entries[k];
  if (s.combatBuild) { delete s.combatBuild.unlockedTitles; delete s.combatBuild.activeTitle; }
  if (s.daoTree) { s.daoTree.unlockedNodeIds = []; s.daoTree.spentPoints = 0; }
  for (const t of Object.values(s.techniques ?? {}) as any[]) t.equipped = false;
  s.settings.autoCastSkills = false;
  for (const k of Object.keys(s.equipment)) s.equipment[k] = null;
  ITEMS['__soul_test_w'] = { id: '__soul_test_w', name: 'soul isolated w', category: 'equipment', rarity: 'primordial', slot: 'weapon', reqRealmIndex: 0, description: '', sellPrice: 1, stackable: false, baseStats: { atk: 3e22 } } as any;
  ITEMS['__soul_test_t'] = { id: '__soul_test_t', name: 'soul isolated t', category: 'equipment', rarity: 'primordial', slot: 'top', reqRealmIndex: 0, description: '', sellPrice: 1, stackable: false, baseStats: { def: 1e27, maxHp: 1e27 } } as any;
  s.equipment.weapon = { uid: 'sw', itemId: '__soul_test_w', quantity: 1, rarity: 'primordial', locked: false, affixes: [], enhanceLevel: 0 };
  s.equipment.top = { uid: 'st', itemId: '__soul_test_t', quantity: 1, rarity: 'primordial', locked: false, affixes: [], enhanceLevel: 0 };
  s.lore.plotFlags = s.lore.plotFlags.filter((f: string) => !FLAGS.includes(f) && !f.startsWith('flag_v12_puz_m02'));
  s.lore.plotFlags.push(...flags);
  return s;
}

it('FIX01-S1 · Soul-river frozen config is 10s cycle / 5s duration / 24% drop (not four-poles 12s/6s); S0–S3 attenuation verified', () => {
  const p1 = BOSS.phases!.find(p => p.phaseIndex === 1)!;
  const p2 = BOSS.phases!.find(p => p.phaseIndex === 2)!;
  const p3 = BOSS.phases!.find(p => p.phaseIndex === 3)!;
  assert.equal(p1.playerOutputDebuff!.cycleSec, 10);
  assert.equal(p1.playerOutputDebuff!.durationSec, 5);
  assert.equal(p1.playerOutputDebuff!.baseDropRatio, 0.24);
  assert.equal(p2.playerOutputDebuff!.cycleSec, 10);
  assert.equal(p2.playerOutputDebuff!.durationSec, 5);
  assert.equal(p2.playerOutputDebuff!.activeWhileShieldOnly, true);
  assert.equal(p3.playerOutputDebuff, undefined);
  assert.equal((MONSTERS.v12_boss_four_poles_emperor.phases![0].playerOutputDebuff as any).cycleSec, 12);
  assert.equal((MONSTERS.v12_boss_four_poles_emperor.phases![0].playerOutputDebuff as any).durationSec, 6);
  const base = buildSoulPreBoss();
  const expected = [['S0', [], 24, 5, 0.40], ['S1', [FLAGS[0]], 13.2, 5, 0.28], ['S2', [FLAGS[0], FLAGS[1]], 13.2, 5, 0.238], ['S3', FLAGS, 9.24, 5, 0.238]] as const;
  for (const [label, flags, dropPct, dur, shieldRatio] of expected) {
    const s = isolate(base, flags as unknown as string[]);
    const att = evaluateV12ChannelBossAttenuation(s, BOSS);
    assert.equal(Number((24 * att.debuffMult).toFixed(2)), dropPct, label + ' drop');
    assert.equal(Number((5 * att.debuffDurationMult).toFixed(1)), dur, label + ' duration stays 5s');
    assert.equal(Number((0.40 * att.shieldMult).toFixed(3)), shieldRatio, label + ' shield ratio');
  }
});

it('FIX01-S2 · Continuous production soul-river fight (dt=0.1) covers two 10s/5s cycles, P2 shield-only suppression, P3 removal, restart reset and 1e27 locks', () => {
  const s = isolate(buildSoulPreBoss(), []);
  T.go(s, BOSS.mapId);
  const st = computeDerivedStats(s); s.currentHp = st.maxHp; s.currentQi = st.maxQi;
  const t0 = clock;
  assert(startCombatActivity(s, BOSS.mapId, BOSS.id, false, t0).ok);
  const r0 = s.combat.bossPhaseState!;
  assert.equal(r0.currentPhaseIndex, 1);
  assert.equal(r0.mechElapsedSec, 0);
  assert.equal(r0.shieldMaxHp ?? 0, 0);
  assert.equal(r0.channelTotals?.revivals ?? 0, 0);
  const rng = seeded(20261214);
  const windows: Array<{ phase: number; on: number; off: number | null; drop: number }> = [];
  let cur: { phase: number; on: number; off: number | null; drop: number } | null = null;
  let lastActive = false;
  let lastPhase = 1;
  let p2ShieldSupp = 0, p3Supp = 0, killed = false;
  const phases: number[] = [1];
  let shieldSpawnHp = 0, copperBefore = s.copper;
  for (let frame = 0; frame < 4000; frame++) {
    const tNow = t0 + (frame + 1) * 100;
    const res = tickCombat(s, 0.1, rng, tNow);
    const r = s.combat.bossPhaseState;
    if (r) {
      if (r.currentPhaseIndex !== lastPhase) { phases.push(r.currentPhaseIndex); lastPhase = r.currentPhaseIndex; }
      const phaseDef = BOSS.phases!.find(p => p.phaseIndex === r.currentPhaseIndex);
      const w = phaseDef?.playerOutputDebuff;
      let active = false;
      if (w) {
        const att = evaluateV12ChannelBossAttenuation(s, BOSS);
        const dur = Math.max(0, w.durationSec * (att.debuffDurationMult ?? 1));
        const t = (r.mechElapsedSec ?? 0) + 1e-9;
        active = Boolean((w.startImmediately || t >= w.cycleSec) && t % w.cycleSec < dur && (!w.activeWhileShieldOnly || r.shieldHp > 0));
      }
      if (active) {
        if (r.currentPhaseIndex === 2 && r.shieldHp > 0) p2ShieldSupp++;
        if (r.currentPhaseIndex === 3) p3Supp++;
      }
      if (active !== lastActive) {
        const tSec = Math.round((tNow - t0) / 100) / 10;
        if (active) {
          cur = { phase: r.currentPhaseIndex, on: tSec, off: null, drop: w ? w.baseDropRatio * 100 : 0 };
          windows.push(cur);
        } else if (cur) { cur.off = tSec; cur = null; }
        lastActive = active;
      }
      if (r.currentPhaseIndex === 2 && r.shieldMaxHp > 0 && shieldSpawnHp === 0) shieldSpawnHp = r.shieldMaxHp;
    }
    if (res.killed) { killed = true; break; }
    if (s.activity.type !== 'combat') break;
  }
  assert(killed, 'isolated soul sample should kill the guardian');
  const p1win = windows.filter(w => w.phase === 1);
  assert(p1win.length >= 2, 'at least two P1 windows, got ' + JSON.stringify(windows));
  assert(Math.abs((p1win[1].on - p1win[0].on) - 10) <= 0.2, 'cycle = 10s');
  assert(Math.abs(((p1win[0].off ?? 0) - p1win[0].on) - 5) <= 0.2, 'duration = 5s');
  assert(p1win.every(w => Math.abs(w.drop - 24) < 0.01));
  assert(shieldSpawnHp === Math.round(BOSS.hp * 0.40), 'P2 shield 40% of boss HP');
  assert(p2ShieldSupp > 0, 'P2 suppression active while shield present');
  assert.equal(p3Supp, 0, 'P3 has no suppression');
  assert.deepEqual(phases, [1, 2, 3]);
  assert.equal(s.defeatedBosses.filter((id: string) => id === BOSS.id).length, 1);
  assert(s.copper > copperBefore);
  // Restart from a fresh snapshot resets mech timer & suppression; 1e27 direct phase-engine locks verified as layer B.
  const s2 = isolate(buildSoulPreBoss(), []);
  T.go(s2, BOSS.mapId);
  const st2 = computeDerivedStats(s2); s2.currentHp = st2.maxHp; s2.currentQi = st2.maxQi;
  assert(startCombatActivity(s2, BOSS.mapId, BOSS.id, false, clock).ok);
  assert.equal(s2.combat.bossPhaseState!.mechElapsedSec, 0);
  const rt = initBossPhaseRuntimeState(BOSS);
  let hp = BOSS.hp;
  const seq: number[] = [];
  for (let i = 0; i < 4 && hp > 0; i++) {
    const res = applyDamageWithPhaseLocks(BOSS, rt, hp, 1e27, { state: s2 });
    hp = res.nextMonsterHp;
    seq.push(hp);
  }
  assert.deepEqual(seq, [3.6e24, 1.5e24, 0]);
});
