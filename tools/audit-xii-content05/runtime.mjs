// Stage XII-CONTENT-05-AUDIT-01 — read-only runtime audit.
// Computes real production panels for six representative growth tiers (G1..G6)
// and executes legal endgame boss benchmarks through production combat engine.
import fs from 'node:fs';
import path from 'node:path';
import { createInitialGameState } from '../../src/game/systems/saveSystem.ts';
import { toggleModPack } from '../../src/game/systems/characterAppearanceSystem.ts';
import { grantPlotFlag } from '../../src/game/systems/plotProgressSystem.ts';
import { syncUnlockedMaps } from '../../src/game/systems/questSystem.ts';
import {
  enterVolume12,
  checkV12OperationAuthority,
  canTravelVolume12Map,
  evaluateV12CombatMechFactor,
  evaluateV12AncestorCounterAttenuation,
  evaluateV12ShatterOriginReadiness,
  triggerAltarFinalBattle,
  attackAltarSourceNode,
  getRequiredV12AuthorityForOperation,
  getV12AuthorityOverview,
  getV12EndgameOverview,
} from '../../src/game/systems/volume12System.ts';
import { computeDerivedStats } from '../../src/game/systems/statsSystem.ts';
import { evaluateV12PanelMultipliers } from '../../src/game/systems/v12ScalingMath.ts';
import {
  startCombatActivity,
  simulatePeriodicEncounter,
  checkBossAvailability,
  getEffectiveRespawnSec,
} from '../../src/game/systems/combatSystem.ts';
import { testPrepareV12AuthorityEvidenceUpTo } from '../../src/game/testHelpers/v12TestHelpers.ts';
import {
  VOLUME12_MONSTERS,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_CORE_MAP_IDS,
  VOLUME12_R29_CANONICAL_STAGES,
} from '../../src/game/data/volume12WorldData.ts';
import { ITEMS } from '../../src/game/data/items.ts';

const OUT = path.resolve('docs/design/volume12/content05/baseline/_raw');
fs.mkdirSync(OUT, { recursive: true });

const NOW = Date.UTC(2026, 11, 17, 12, 0, 0);
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GEAR = [
  ['weapon', 'eq_v12_t3_jidao_origin_sword'],
  ['top', 'eq_v12_t3_ancestor_crown_armor'],
  ['cloak', 'eq_v12_t2_fiends_guard_cloak'],
  ['helmet', 'eq_v12_t2_abyss_gaze_crown'],
  ['shoes', 'eq_v12_t3_void_step_greaves'],
  ['belt', 'eq_v12_t2_samsara_purify_belt'],
  ['gloves', 'eq_v12_t3_primal_shatter_gauntlets'],
  ['necklace', 'eq_v12_t3_celestial_origin_pendant'],
  ['ring2', 'eq_v12_t2_nether_account_ring'],
];

const TIERS = [
  { id: 'G1', label: '合法进入XII-22的低成长代表', stageId: 'r29_half_jidao_5', r29InternalTier: 5, jidaoSubStage: 'none', level: 344, skillLv: 180, enh: 12, dao: 103, authority: 'P7' },
  { id: 'G2', label: '正常完成核心五图', stageId: 'r29_half_jidao_8', r29InternalTier: 8, jidaoSubStage: 'none', level: 347, skillLv: 220, enh: 14, dao: 110, authority: 'P7' },
  { id: 'G3', label: '半步祭道后期', stageId: 'r29_half_jidao_9', r29InternalTier: 9, jidaoSubStage: 'none', level: 348, skillLv: 240, enh: 15, dao: 125, authority: 'P8' },
  { id: 'G4', label: '祭道初期', stageId: 'r29_jidao_initial', r29InternalTier: 10, jidaoSubStage: 'initial', level: 350, skillLv: 260, enh: 16, dao: 135, authority: 'P9' },
  { id: 'G5', label: '祭道稳固', stageId: 'r29_jidao_steady', r29InternalTier: 10, jidaoSubStage: 'steady', level: 356, skillLv: 340, enh: 20, dao: 150, authority: 'P10' },
  { id: 'G6', label: '祭道最终高成长', stageId: 'r29_jidao_deep', r29InternalTier: 10, jidaoSubStage: 'deep', level: 360, skillLv: 380, enh: 20, dao: 150, authority: 'P10' },
];

function makeGear(slot, itemId, now, enhanceLevel) {
  return {
    uid: `audit_eq_${slot}_${itemId}`,
    itemId,
    quantity: 1,
    rarity: 'primordial',
    locked: false,
    enhanceLevel,
    affixes: [
      { id: 'af_atk', stat: 'atk', label: '攻击', value: 100 },
      { id: 'af_hp', stat: 'maxHp', label: '气血', value: 100 },
      { id: 'af_def', stat: 'def', label: '防御', value: 100 },
      { id: 'af_cd', stat: 'critDmg', label: '暴伤', value: 0.2 },
    ],
  };
}

function buildTierState(tier) {
  const state = createInitialGameState(`Audit-${tier.id}`, { now: NOW });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.level = tier.level;
  for (const sk of Object.values(state.skills)) sk.level = tier.skillLv;
  state.lastSavedAt = NOW;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  const entered = enterVolume12(state, NOW);
  if (!entered.ok) throw new Error(`enterVolume12 failed for ${tier.id}: ${entered.message ?? ''}`);
  testPrepareV12AuthorityEvidenceUpTo(state, tier.authority);
  state.volume12.daoTraceInsight = tier.dao;
  state.volume12.r29InternalTier = tier.r29InternalTier;
  state.volume12.r29StageId = tier.stageId;
  state.volume12.xiandiInternalSubStage = 'peak';
  state.volume12.jidaoSubStage = tier.jidaoSubStage;
  for (const [slot, itemId] of GEAR) {
    state.equipment[slot] = makeGear(slot, itemId, NOW, tier.enh);
  }
  syncUnlockedMaps(state);
  const extraMaps = ['xii_m17_ancestor_slumber_gate', ...VOLUME12_CORE_MAP_IDS, 'xii_m22_myriad_ancestor_altar_periphery', 'xii_m23_ten_ancestor_oblivion_hall', 'xii_m24_primordial_ultimate_altar'];
  for (const id of extraMaps) if (!state.unlockedMaps.includes(id)) state.unlockedMaps.push(id);
  state.volume12.v12CorruptionLastSettledAt = NOW;
  state.bossRespawns = {};
  const derived = computeDerivedStats(state);
  state.currentHp = derived.maxHp;
  state.currentQi = derived.maxQi;
  return state;
}

function summarizeStats(stats) {
  const out = {};
  for (const k of ['maxHp', 'maxQi', 'atk', 'def', 'attackSpeed', 'hitRate', 'dodgeRate', 'critRate', 'critDmg', 'critDmgReduction', 'ignoreDefRate', 'ignoreDodgeRate', 'counterDmg', 'atkMult', 'hpMult', 'defMult']) {
    if (stats[k] !== undefined) out[k] = stats[k];
  }
  return out;
}

const panelRows = [];
const tierStates = {};
for (const tier of TIERS) {
  const s = buildTierState(tier);
  tierStates[tier.id] = s;
  const stats = computeDerivedStats(s);
  const panel = evaluateV12PanelMultipliers(s);
  const stageDef = VOLUME12_R29_CANONICAL_STAGES.find((x) => x.id === tier.stageId);
  const gearList = GEAR.map(([slot, itemId]) => {
    const item = ITEMS[itemId];
    return {
      slot,
      itemId,
      name: item?.name ?? itemId,
      rarity: item?.rarity ?? null,
      enhanceLevel: tier.enh,
      affixes: s.equipment[slot]?.affixes ?? [],
      itemKeys: item ? Object.keys(item).filter((k) => /source|obtain|drop|desc|price|tier|quality/i.test(k)) : [],
      sourceText: item?.description ? String(item.description).slice(0, 200) : null,
      itemSource: item?.source ?? null,
    };
  });
  const mechAnc = evaluateV12CombatMechFactor(s, VOLUME12_MONSTERS[VOLUME12_ANCESTOR_BOSS_IDS[0]]);
  const mechPlat = evaluateV12CombatMechFactor(s, VOLUME12_MONSTERS.v12_boss_plateau_consciousness);
  const atten = evaluateV12AncestorCounterAttenuation(s, VOLUME12_MONSTERS[VOLUME12_ANCESTOR_BOSS_IDS[0]]);
  panelRows.push({
    tierId: tier.id,
    label: tier.label,
    stageId: tier.stageId,
    stageLabel: stageDef?.label ?? null,
    stageOrder: stageDef?.order ?? null,
    realmMultiplier: stageDef?.realmMultiplier ?? null,
    passiveCorruptionResist: stageDef?.passiveCorruptionResist ?? null,
    authorityLevel: s.volume12.authorityLevel,
    daoTracedInsight: s.volume12.daoTraceInsight,
    research: s.volume12.researchProgress,
    enhanceLevel: tier.enh,
    corruptionResistance: s.volume12 ? Math.min(0.85, (stageDef?.passiveCorruptionResist ?? 0)) : null,
    gear: gearList,
    statsSummary: summarizeStats(stats),
    fullStats: stats,
    panelMultipliers: panel,
    mechFactorAncestor: mechAnc,
    mechFactorPlateau: mechPlat,
    ancestorCounterAttenuation: atten,
    authorityOverview: getV12AuthorityOverview(s),
  });
}

const BOSSES = [
  { id: 'v12_boss_anlan_altar_protector', mapId: 'xii_m22_myriad_ancestor_altar_periphery', kind: 'altar_protector' },
  ...VOLUME12_ANCESTOR_BOSS_IDS.map((id) => ({ id, mapId: 'xii_m23_ten_ancestor_oblivion_hall', kind: 'ancestor' })),
  { id: 'v12_boss_plateau_consciousness', mapId: 'xii_m24_primordial_ultimate_altar', kind: 'plateau_consciousness' },
];

function tryFinalBattleSetup(s) {
  // Uses real production entry functions only. Returns {ok, log, readiness}
  const log = [];
  s.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const travel = canTravelVolume12Map(s, VOLUME12_ALTAR_FINAL_MAP_ID, NOW);
  log.push({ step: 'canTravelVolume12Map(M24)', ok: travel.ok, reason: travel.reason ?? null });
  if (!travel.ok) return { ok: false, log, readiness: evaluateV12ShatterOriginReadiness(s) };
  const trig = triggerAltarFinalBattle(s, 'force', NOW);
  log.push({ step: 'triggerAltarFinalBattle(force)', ok: trig.ok, message: trig.message });
  if (!trig.ok) return { ok: false, log, readiness: evaluateV12ShatterOriginReadiness(s) };
  const stats = computeDerivedStats(s);
  for (let i = 0; i < 4; i += 1) {
    if (!s.volume12.altarFinalBattle.nodesRemaining[i]) continue;
    const r = attackAltarSourceNode(s, i, Math.max(1, Math.round(stats.atk * 10)), NOW + i * 1000);
    log.push({ step: `attackAltarSourceNode(${i})`, ok: r.ok, destroyed: r.nodeDestroyed, dmg: r.effectiveDamage, message: r.message.slice(0, 80) });
    if (!r.ok) break;
  }
  const readiness = evaluateV12ShatterOriginReadiness(s);
  return { ok: readiness.readyForFinalBoss, log, readiness };
}

const combatRows = [];
for (const tier of TIERS) {
  for (const boss of BOSSES) {
    const s = structuredClone(tierStates[tier.id]);
    const mDef = VOLUME12_MONSTERS[boss.id];
    const row = {
      tierId: tier.id,
      bossId: boss.id,
      bossName: mDef.name,
      kind: boss.kind,
      mapId: boss.mapId,
      requiredAuthorityMap: getRequiredV12AuthorityForOperation('map_travel', boss.mapId),
      requiredAuthorityBoss: getRequiredV12AuthorityForOperation('boss_combat', boss.id),
      effectiveRespawnSec: getEffectiveRespawnSec(mDef),
      status: null,
      blocker: null,
      run: null,
    };
    const stats = computeDerivedStats(s);
    const panelSnap = summarizeStats(stats);
    row.initialStats = panelSnap;

    // Authority checks (read-only production checks)
    const mapAuth = checkV12OperationAuthority(s, 'map_travel', boss.mapId, NOW);
    const bossAuth = checkV12OperationAuthority(s, 'boss_combat', boss.id, NOW);
    row.authorityChecks = { map: { ok: mapAuth.ok, required: mapAuth.requiredLevel ?? null, current: mapAuth.currentLevel ?? null, reason: mapAuth.reason ?? null }, boss: { ok: bossAuth.ok, required: bossAuth.requiredLevel ?? null, current: bossAuth.currentLevel ?? null, reason: bossAuth.reason ?? null } };

    let finalSetup = null;
    if (boss.kind === 'plateau_consciousness') {
      finalSetup = tryFinalBattleSetup(s);
      row.finalBattleSetup = { ok: finalSetup.ok, steps: finalSetup.log };
    }

    if (!mapAuth.ok || !bossAuth.ok) {
      row.status = 'BLOCKED_BY_AUTHORITY';
      row.blocker = bossAuth.reason ?? mapAuth.reason ?? '权能不足';
      combatRows.push(row);
      continue;
    }

    // Legitimate combat entry (includes map unlock / boss availability / terminal-state checks)
    const started = startCombatActivity(s, boss.mapId, boss.id, false, NOW);
    if (!started.ok) {
      const avail = checkBossAvailability(s, mDef, NOW);
      const reason = started.reason ?? avail.reason ?? '';
      if (/终局|最终决战|祭坛|本源节点|高原意识/.test(reason) && boss.kind === 'plateau_consciousness') row.status = 'BLOCKED_BY_TERMINAL_STATE';
      else if (/尚未解锁/.test(reason)) row.status = 'BLOCKED_BY_MAP';
      else if (/境界/.test(reason)) row.status = 'BLOCKED_BY_REALM';
      else row.status = 'OTHER_VERIFIED_BLOCKER';
      row.blocker = reason;
      combatRows.push(row);
      continue;
    }

    // Real engine simulation (300s cap)
    const combatStats = computeDerivedStats(s);
    s.currentHp = combatStats.maxHp;
    s.currentQi = combatStats.maxQi;
    s.volume12.v12Corruption = 0;
    const seed = 20261217;
    const t0 = performance.now();
    const res = simulatePeriodicEncounter(s, mDef, combatStats, 300, NOW + 1000, mulberry32(seed), 'online');
    const wallMs = Number((performance.now() - t0).toFixed(2));
    row.status = 'LEGAL_RUNTIME_TESTED';
    row.run = {
      seed,
      simTimeCapSec: 300,
      wallMs,
      won: res.won,
      elapsedSec: Number(res.elapsedSec.toFixed(2)),
      phasesTriggered: res.phasesTriggered,
      playerHpAfter: res.hp,
      playerHpMin: res.minHp,
      hpRemainingRatio: Number((Math.min(combatStats.maxHp, res.minHp) / combatStats.maxHp).toFixed(4)),
      bossHpRemaining: res.remaining,
      bossHpRatioRemaining: Number((res.remaining / mDef.hp).toFixed(4)),
      killDelta: res.killDelta,
      corruptionAfter: res.v12CorruptionAfter,
      totals: res.totals ?? null,
      c03Mech: res.c03Mech ?? null,
      c03Revival: res.c03Revival ?? null,
      c04Mech: res.c04Mech ?? null,
      healingItemsConsumed: res.healingItemsConsumed,
      finiteCheck: {
        elapsedFinite: Number.isFinite(res.elapsedSec),
        hpFinite: Number.isFinite(res.hp),
        remainingFinite: Number.isFinite(res.remaining),
        statsFinite: Object.values(combatStats).every((v) => typeof v !== 'number' || Number.isFinite(v)),
      },
      nanDetected: !Number.isFinite(res.hp) || !Number.isFinite(res.remaining) || Object.values(combatStats).some((v) => typeof v === 'number' && !Number.isFinite(v)),
      stateAfterEnding: s.volume12.endingReached,
    };
    combatRows.push(row);
  }
}

fs.writeFileSync(path.join(OUT, 'player_growth_panels_raw.json'), JSON.stringify({ generatedAt: NOW, tiers: panelRows }, null, 1));
fs.writeFileSync(path.join(OUT, 'combat_baseline_raw.json'), JSON.stringify({ generatedAt: NOW, seeds: 20261217, simTimeCapSec: 300, rows: combatRows }, null, 1));

const statusCounts = combatRows.reduce((a, r) => { a[r.status] = (a[r.status] || 0) + 1; return a; }, {});
console.log('PANELS', panelRows.map((p) => `${p.tierId}:${p.stageLabel} atk=${p.statsSummary.atk} def=${p.statsSummary.def} hp=${p.statsSummary.maxHp}`).join(' | '));
console.log('STATUS', statusCounts);
for (const r of combatRows) {
  console.log(r.tierId, r.bossId, r.status, r.run ? `won=${r.run.won} t=${r.run.elapsedSec}s phases=${r.run.phasesTriggered} hp%=${r.run.hpRemainingRatio}` : `blocker=${String(r.blocker).slice(0, 60)}`);
}
