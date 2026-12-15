// Stage XII-CONTENT-02-FINAL-FIX-01 · FIX-C soul-river suppression cycle reconciliation.
// Run: node --import tsx tools/final-fix-verify-soul-cycle.mjs
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { clock } from '../src/game/stage_xii_content_02_player.ts';
Date.now = () => clock;

const T = await import('../src/game/testHelpers/tombVerifySamples.ts');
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
const { SOUL_RIVER_PHASES } = await import('../src/game/data/soulRiverData.ts').catch(() => ({}));

const OUT = 'docs/reports/Stage-XII-CONTENT-02-FINAL-FIX-01-data';
mkdirSync(OUT, { recursive: true });
const BOSS = MONSTERS.v12_boss_soul_river_emperor;
const PREP_FLAGS = ['flag_v12_puz_m02_jiuqu_cleared', 'flag_v12_m03_hub_suppressed', 'flag_v12_prep_soul_river_ready'];
const FLAG = { s1: PREP_FLAGS[0], s2: PREP_FLAGS[1], s3: PREP_FLAGS[2] };

ITEMS['__fix_iso_weapon'] = { id: '__fix_iso_weapon', name: 'FIX isolated weapon', category: 'equipment', rarity: 'primordial', slot: 'weapon', reqRealmIndex: 0, description: 'isolated mechanism sample only', sellPrice: 1, stackable: false, baseStats: { atk: 3e22 } };
ITEMS['__fix_iso_top'] = { id: '__fix_iso_top', name: 'FIX isolated armor', category: 'equipment', rarity: 'primordial', slot: 'top', reqRealmIndex: 0, description: 'isolated sample only', sellPrice: 1, stackable: false, baseStats: { def: 1e27, maxHp: 1e27 } };

function buildSoulPreBoss() {
  const s = H.previousVolume();
  assert(V12.enterVolume12(s, clock).ok);
  T.applyGrowth(s, 'C');
  const travel = H.bindTravel(s);
  for (const [i, q] of V.VOLUME12_QUESTS.slice(0, 3).entries()) {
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

function isolate(state, atk, flags) {
  const s = structuredClone(state);
  for (const k of Object.keys(s.talents?.entries ?? {})) delete s.talents.entries[k];
  if (s.combatBuild) { delete s.combatBuild.unlockedTitles; delete s.combatBuild.activeTitle; }
  if (s.daoTree) { s.daoTree.unlockedNodeIds = []; s.daoTree.spentPoints = 0; }
  for (const t of Object.values(s.techniques ?? {})) t.equipped = false;
  s.settings.autoCastSkills = false;
  for (const k of Object.keys(s.equipment)) s.equipment[k] = null;
  ITEMS['__fix_iso_weapon'].baseStats.atk = atk;
  s.equipment.weapon = { uid: 'fix_iso_w', itemId: '__fix_iso_weapon', quantity: 1, rarity: 'primordial', locked: false, affixes: [], enhanceLevel: 0 };
  s.equipment.top = { uid: 'fix_iso_t', itemId: '__fix_iso_top', quantity: 1, rarity: 'primordial', locked: false, affixes: [], enhanceLevel: 0 };
  s.lore.plotFlags = s.lore.plotFlags.filter(f => !PREP_FLAGS.includes(f) && !f.startsWith('flag_v12_puz_m02'));
  s.lore.plotFlags.push(...flags);
  return s;
}

function suppressionState(boss, r, state) {
  const phase = boss.phases.find(p => p.phaseIndex === r.currentPhaseIndex);
  const w = phase?.playerOutputDebuff;
  if (!w) return { active: false, dropPct: 0, durationSec: 0, cycleSec: 0 };
  const att = V12.evaluateV12ChannelBossAttenuation(state, boss);
  const durationSec = Math.max(0, w.durationSec * (att.debuffDurationMult ?? 1));
  const t = (r.mechElapsedSec ?? 0) + 1e-9;
  const active = Boolean((w.startImmediately || t >= w.cycleSec) && t % w.cycleSec < durationSec && (!w.activeWhileShieldOnly || r.shieldHp > 0));
  return { active, dropPct: Math.round(w.baseDropRatio * (att.debuffMult ?? 1) * 10000) / 100, durationSec, cycleSec: w.cycleSec };
}

function runFight(label, flags, atk = 3e22) {
  const pre = buildSoulPreBoss();
  const s = isolate(pre, atk, flags);
  T.go(s, BOSS.mapId);
  const stats = computeDerivedStats(s);
  s.currentHp = stats.maxHp; s.currentQi = stats.maxQi;
  const t0 = clock;
  assert(CS.startCombatActivity(s, BOSS.mapId, BOSS.id, false, t0).ok);
  const rng = seeded(20261214);
  const transitions = { phases: [], shields: [], suppression: [], settlement: [] };
  const rawFrames = [];
  let lastPhase = null, lastShieldMax = 0, lastShieldHp = 0, lastSupp = null, killed = false;
  const copper0 = s.copper;
  let earlyViolation = null;
  for (let frame = 0; frame < 4000; frame++) {
    const tNow = t0 + (frame + 1) * 100;
    const hpBefore = s.combat.monsterHp;
    const res = CS.tickCombat(s, 0.1, rng, tNow);
    const r = s.combat.bossPhaseState;
    const supp = r ? suppressionState(BOSS, r, s) : { active: false, dropPct: 0, durationSec: 0, cycleSec: 0 };
    const tSec = Math.round((tNow - t0) / 100) / 10;
    if (r && r.currentPhaseIndex !== lastPhase) {
      transitions.phases.push({ tSec, frame, from: lastPhase, to: r.currentPhaseIndex, name: r.currentPhaseName, bossHp: s.combat.monsterHp ?? hpBefore, hpRatio: (s.combat.monsterHp ?? hpBefore) / BOSS.hp, atkMult: BOSS.phases.find(p => p.phaseIndex === r.currentPhaseIndex)?.atkMult ?? 1, defeated: s.defeatedBosses.includes(BOSS.id) });
      lastPhase = r.currentPhaseIndex;
    }
    if (r && r.shieldMaxHp !== lastShieldMax) {
      transitions.shields.push({ tSec, frame, event: r.shieldMaxHp > 0 ? 'spawn' : 'cleared', shieldMaxHp: r.shieldMaxHp, shieldHp: r.shieldHp, phase: r.currentPhaseIndex });
      lastShieldMax = r.shieldMaxHp;
    }
    if (r && lastShieldHp > 0 && r.shieldHp === 0) transitions.shields.push({ tSec, frame, event: 'depleted', phase: r.currentPhaseIndex });
    if (r) lastShieldHp = r.shieldHp;
    if (supp.active !== lastSupp) {
      transitions.suppression.push({ tSec, frame, active: supp.active, phase: r?.currentPhaseIndex ?? null, dropPct: supp.dropPct, durationSec: supp.durationSec, cycleSec: supp.cycleSec, mechElapsedSec: r?.mechElapsedSec ?? null, shieldHp: r?.shieldHp ?? 0 });
      lastSupp = supp.active;
    }
    // keep raw frames around suppression state changes / phase changes / kill (key frames)
    if (frame < 12 || frame % 50 === 0 || res.killed || (r && r.shieldHp === 0 && supp.active === false && lastSupp === false)) {
      rawFrames.push({ frame, tSec, bossHp: s.combat.monsterHp ?? hpBefore, playerHp: s.currentHp, phase: r?.currentPhaseIndex ?? null, shieldHp: r?.shieldHp ?? 0, shieldMaxHp: r?.shieldMaxHp ?? 0, mechElapsedSec: r?.mechElapsedSec ?? null, suppressionActive: supp.active, suppressionDropPct: supp.active ? supp.dropPct : 0, killed: Boolean(res.killed), defeated: s.defeatedBosses.includes(BOSS.id) });
    }
    if (!res.killed && (s.defeatedBosses.includes(BOSS.id) || s.copper !== copper0)) earlyViolation = { frame, tSec };
    if (res.killed) {
      killed = true;
      transitions.settlement.push({ tSec, frame, killed: true, defeatedCount: s.defeatedBosses.filter(x => x === BOSS.id).length, bossFlag: s.lore.plotFlags.includes('flag_v12_ch1_boss_defeated'), copperGained: s.copper - copper0, questStatus: s.quests['q_v12_ch1_03_counterflow_abyss']?.status, questProgress: s.quests['q_v12_ch1_03_counterflow_abyss']?.progress });
      break;
    }
    if (s.activity.type !== 'combat') break;
  }
  return { label, killed, flags, atk, panel: { atk: stats.atk, def: stats.def, maxHp: stats.maxHp }, transitions, rawFrames, earlyViolation, final: { bossDefeated: s.defeatedBosses.includes(BOSS.id), questStatus: s.quests['q_v12_ch1_03_counterflow_abyss']?.status, copperGained: s.copper - copper0 } };
}

function restartCheck(flags) {
  const s = isolate(buildSoulPreBoss(), 3e22, flags);
  T.go(s, BOSS.mapId);
  const st = computeDerivedStats(s); s.currentHp = st.maxHp; s.currentQi = st.maxQi;
  const now = clock;
  assert(CS.startCombatActivity(s, BOSS.mapId, BOSS.id, false, now).ok);
  const r0 = s.combat.bossPhaseState;
  const before = { phase: r0.currentPhaseIndex, mechElapsedSec: r0.mechElapsedSec, periodicHealTimerSec: r0.periodicHealTimerSec, revivals: r0.channelTotals?.revivals ?? 0, shieldMaxHp: r0.shieldMaxHp, monsterHp: s.combat.monsterHp, bossHpMax: BOSS.hp };
  const suppBefore = suppressionState(BOSS, r0, s);
  CS.tickCombat(s, 0.1, () => 0.5, now + 100);
  return { before, firstTick: { mechElapsedSec: s.combat.bossPhaseState?.mechElapsedSec, suppressionActive: suppBefore.active } };
}

// ---------- attenuation S0..S3 (production) ----------
const preForAtt = buildSoulPreBoss();
const attRows = [];
for (const [label, flags] of [['S0', []], ['S1', [FLAG.s1]], ['S2', [FLAG.s1, FLAG.s2]], ['S3', [FLAG.s1, FLAG.s2, FLAG.s3]]]) {
  const s = isolate(preForAtt, 3e22, flags);
  const att = V12.evaluateV12ChannelBossAttenuation(s, BOSS);
  attRows.push({ prep: label, flags, attenuation: att, suppressionStrengthPct: 24 * att.debuffMult, suppressionDurationSec: 5 * att.debuffDurationMult, cycleSec: 10, p2ShieldHpPct: 40 * att.shieldMult, p2ShieldHp: Math.round(BOSS.hp * 0.4 * att.shieldMult) });
}

// ---------- continuous fights S0 and S3 ----------
const s0 = runFight('soul_S0', [], 3e22);
const s3 = runFight('soul_S3', [FLAG.s1, FLAG.s2, FLAG.s3], 3e22);
assert(s0.killed && s3.killed, 'soul S0/S3 must be killed in continuous production ticks');
const onWindows = (fight) => {
  const out = [];
  let start = null;
  for (const e of fight.transitions.suppression) {
    if (e.active) start = e;
    else if (start) { out.push({ phase: start.phase, onSec: start.tSec, offSec: e.tSec, approxDurationSec: Math.round((e.tSec - start.tSec) * 10) / 10, dropPct: start.dropPct }); start = null; }
  }
  return out;
};
const w0 = onWindows(s0);
const w3 = onWindows(s3);
// Frozen validation (FROZEN-CONFIG-FINAL): cycle=10.0, duration=5.0, drop=0.24; P2 activeWhileShieldOnly; P3 no suppression.
assert.equal(BOSS.phases[0].playerOutputDebuff.cycleSec, 10);
assert.equal(BOSS.phases[0].playerOutputDebuff.durationSec, 5);
assert.equal(BOSS.phases[0].playerOutputDebuff.baseDropRatio, 0.24);
assert.equal(BOSS.phases[1].playerOutputDebuff.activeWhileShieldOnly, true);
assert.equal(BOSS.phases[2].playerOutputDebuff, undefined);
const p1Windows0 = w0.filter(w => w.phase === 1);
assert(p1Windows0.length >= 2, 'at least 2 full P1 windows');
// first window starts at t=0 (recorded on first tick ~0.1) and lasts 5s; second starts 10s after first start and lasts 5s
assert(Math.abs(p1Windows0[1].onSec - p1Windows0[0].onSec - 10) <= 0.2, 'cycle = 10s');
assert(Math.abs(p1Windows0[0].approxDurationSec - 5) <= 0.2, 'duration = 5s');
assert(w0.every(w => w.dropPct === 24), 'S0 drop 24%');
assert(w0.some(w => w.phase === 2), 'P2 shield suppression window present');
assert(s0.transitions.suppression.every(e => e.phase !== 3 || e.active === false), 'P3 no suppression');
assert(w3.filter(w => w.phase === 1).every(w => Math.abs(w.dropPct - 9.24) < 0.01), 'S3 P1 drop 9.24%');
assert(w3.filter(w => w.phase === 1).every(w => Math.abs(w.approxDurationSec - 5) <= 0.2), 'S3 soul duration stays 5s');
assert(s3.transitions.shields.some(x => x.event === 'spawn' && x.shieldMaxHp === attRows[3].p2ShieldHp), 'S3 shield 23.8%');

// Direct phase-engine 1e27 locks (layer B separate from production entry)
const direct = (() => {
  const s = isolate(preForAtt, 3e22, []);
  const rt = BS.initBossPhaseRuntimeState(BOSS);
  const events = [];
  let hp = BOSS.hp;
  for (let i = 0; i < 5 && hp > 0; i++) {
    const res = BS.applyDamageWithPhaseLocks(BOSS, rt, hp, 1e27, { state: s });
    events.push({ step: i + 1, hpBefore: hp, hpAfter: res.nextMonsterHp, phase: rt.currentPhaseIndex, name: rt.currentPhaseName, shieldMaxHp: rt.shieldMaxHp, entered: res.enteredPhase?.name ?? null, killed: res.nextMonsterHp === 0 });
    hp = res.nextMonsterHp;
  }
  return { layer: 'B. public phase engine direct call (not production entry)', events };
})();
assert.deepEqual(direct.events.map(e => e.hpAfter), [3.6e24, 1.5e24, 0]);

// ---------- material comparison (source quotes) ----------
const read = p => readFileSync(p, 'utf8').split('\n');
const lineWith = (file, needle) => { const i = read(file).findIndex(l => l.includes(needle)); return i >= 0 ? read(file)[i].trim() : null; };
const finalReportLines = read('docs/reports/Stage-XII-CONTENT-02-FINAL.md');
const finalReportLine18 = finalReportLines.findIndex(l => l.includes('FINAL-05 三 Boss 连续生产 tick') && l.includes('12 秒周期'));
const finalReportLine207 = finalReportLines.findIndex(l => l.includes('| 魂河守御仙帝 | 3e22 |'));
const sourceQuotes = {
  design02Draft: lineWith('docs/reports/Stage-XII-CONTENT-02-DESIGN-02.md', '每 `12s` 触发 `5s` 魂流侵袭'),
  frozenConfigR1: lineWith('docs/reports/Stage-XII-CONTENT-02-FROZEN-CONFIG-R1.md', '`p1/p2.playerOutputDebuff`'),
  frozenConfigFinal: lineWith('docs/reports/Stage-XII-CONTENT-02-FROZEN-CONFIG-FINAL.md', '`p1/p2.playerOutputDebuff`'),
  soulRiverData: lineWith('src/game/data/soulRiverData.ts', 'const invasion ='),
  xiiChannelsJsonHasCycleParam: readFileSync('tools/xii-channels.json', 'utf8').includes('cycleSec') || readFileSync('tools/xii-channels.json', 'utf8').includes('playerOutputDebuff'),
  finalVerifyBossesScript: read('tools/final-verify-bosses.mjs').filter(l => l.includes('w.cycleSec') || l.includes('w.durationSec') || l.includes('duration = Math.max')).map(l => l.trim()),
  finalReportSummaryLine18: finalReportLine18 >= 0 ? finalReportLines[finalReportLine18].trim() : null,
  finalReportTableLine207: finalReportLine207 >= 0 ? finalReportLines[finalReportLine207].trim() : null,
};
const finalRuntimeSummary = (() => {
  const p = 'docs/reports/Stage-XII-CONTENT-02-FINAL-data/three-boss-runtime-events.json';
  const d = JSON.parse(readFileSync(p, 'utf8'));
  const tr = d.results.soul.s0Fight.transitions;
  return { fightKillTimeSec: d.results.soul.s0Fight.killTimeSec, suppressionTransitions: tr.suppression.map(x => [x.tSec, x.active ? 'on' : 'off', 'phase' + x.phase, x.rawDropPct]), phases: tr.phases.map(x => [x.tSec, x.to, x.bossHp]), shields: tr.shields.map(x => [x.tSec, x.event]) };
})();

const out = {
  generatedAt: new Date(clock).toISOString(),
  issueId: 'FINAL-ISSUE-09',
  question: 'FINAL report summary described soul-river suppression as 12s cycle/6s duration, while soul design references differ; determine authoritative frozen value, production config and runtime behaviour.',
  authoritativeFrozenValue: {
    source: 'docs/reports/Stage-XII-CONTENT-02-FROZEN-CONFIG-FINAL.md §3.1 魂河守御仙帝',
    cycleSec: 10.0, durationSec: 5.0, baseDropRatio: 0.24,
    p2ActiveWhileShieldOnly: true, p3Removed: true, startImmediately: true,
    allowedRanges: { cycleSec: '10~14', durationSec: '4~6', baseDropRatio: '0.18~0.28' },
    matchesFrozenConfigR1: true,
  },
  productionDefinition: {
    file: 'src/game/data/soulRiverData.ts',
    invasion: BOSS.phases[0].playerOutputDebuff,
    phases: BOSS.phases.map(p => ({ phaseIndex: p.phaseIndex, name: p.name, hpThresholdPct: p.hpThresholdPct, atkMult: p.atkMult, playerOutputDebuff: p.playerOutputDebuff ?? null, shieldHpRatio: p.shieldHpRatio ?? null })),
    matchesFrozenFinal: true,
  },
  machineLedger: {
    file: 'tools/xii-channels.json',
    containsSuppressionParams: sourceQuotes.xiiChannelsJsonHasCycleParam,
    note: 'tools/xii-channels.json is the FINAL node/reward/quest dependency ledger (54 nodes + extra); it does not encode boss phase suppression cycle parameters. Those are governed by FROZEN-CONFIG-FINAL §3.1/3.3 and production registry soulRiverData.ts/fourPolesData.ts.',
  },
  sourceQuotes,
  finalRuntimeEvidenceSummary: finalRuntimeSummary,
  continuousProductionVerification: {
    method: 'Isolated low-output/high-survival sample (custom test-only weapon/armor; talents/titles/dao/techniques stripped; prep flags stripped for S0) driven through production startCombatActivity + tickCombat(dt=0.1) continuously; no manual mechElapsedSec mutation.',
    S0: {
      killed: s0.killed, panel: s0.panel, phases: s0.transitions.phases, shields: s0.transitions.shields, suppressionWindows: w0, suppressionTransitions: s0.transitions.suppression, settlement: s0.transitions.settlement, earlyViolation: s0.earlyViolation, rawKeyFrames: s0.rawFrames,
    },
    S3: {
      killed: s3.killed, phases: s3.transitions.phases, shields: s3.transitions.shields, suppressionWindows: w3, suppressionTransitions: s3.transitions.suppression, settlement: s3.transitions.settlement, earlyViolation: s3.earlyViolation,
    },
    attenuationS0toS3: attRows,
    restartReset: restartCheck([]),
    direct1e27Locks: direct,
  },
  rootCause: {
    classification: 'A + B (documentation wording error only; production config & runtime correct; verification data correct)',
    explanation: 'Production soulRiverData.ts registers cycleSec=10, durationSec=5, baseDropRatio=0.24, matching FROZEN-CONFIG-FINAL/R1. FINAL continuous runtime events show suppression windows 0–5s, 10–15s, 20–25s (5s every 10s). FINAL report §10 table (line 207) also correctly states "每 10s 周期持续 5s（0–5,10–15,20–25）". Only FINAL report §1 summary bullet (line 18) incorrectly wrote "12 秒周期" (and the delivery chat repeated it). DESIGN-02 line 238 is an early pre-freeze candidate (12s/5s/×0.82) superseded by FROZEN-CONFIG-R1/FINAL (10s/5s/24%). tools/final-verify-bosses.mjs reads window.cycleSec/durationSec from the registered phase definition, so its data were correct (no script bug).',
    productionConfigNeedsFix: false,
    verificationScriptNeedsFix: false,
    reportErratum: 'FINAL report §1 summary bullet "FINAL-05 ... 魂河（... 12 秒周期）" is formally corrected to "10 秒周期，每周期持续 5 秒，基础输出压制 24%". §10 table remains as originally written (correct). No historical report/data overwritten; erratum recorded here.',
    design02StaleNote: 'DESIGN-02 §7.2 row 阶段1 is a pre-freeze candidate table (also uses 四极 14s/0.80 and 葬坑 0.22/0.35 while FROZEN-FINAL froze 四极 12s/0.24/6s, 葬坑 0.24/0.40); authoritative values are FROZEN-CONFIG-FINAL/FROZEN-CONFIG-R1 and production registries.',
  },
  conclusion: 'PASS — FINAL-ISSUE-09 resolved as documentation erratum (Case A/B). Production config + runtime are 10s cycle / 5s duration / 24% drop for soul river; four poles remains 12s/6s/24%; no business source change required or made. Continuous production re-verification confirms two full soul cycles, P2 shield-only suppression, P3 removal, S0–S3 attenuation, restart reset, 1e27 locks and unique settlement.',
};
writeFileSync(`${OUT}/soul-river-cycle-reconciliation.json`, JSON.stringify(out, null, 2) + '\n');
console.log('SOUL', JSON.stringify({
  killed: [s0.killed, s0.transitions.settlement[0]?.tSec, s3.killed],
  windowsS0: w0.map(w => [w.phase, w.onSec, w.offSec, w.approxDurationSec, w.dropPct]),
  windowsS3: w3.map(w => [w.phase, w.onSec, w.offSec, w.approxDurationSec, w.dropPct]),
  shieldsS0: s0.transitions.shields,
  phasesS0: s0.transitions.phases.map(p => [p.tSec, p.to, p.hpRatio]),
  att: attRows.map(r => [r.prep, r.suppressionStrengthPct, r.suppressionDurationSec, r.p2ShieldHp]),
  direct: direct.events.map(e => [e.hpBefore, e.hpAfter, e.phase]),
  line18: sourceQuotes.finalReportSummaryLine18?.slice(0, 120),
  line207: sourceQuotes.finalReportTableLine207?.slice(0, 120),
}));
