import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { REALMS } from './data/realms';
import { MAPS, MONSTERS } from './data/maps';
import { ITEMS } from './data/items';
import { applyModGlobalMonsterCalibration } from './data/globalBalanceData';
import { VOLUME12_ALTAR_FINAL_MAP_ID } from './data/volume12WorldData';
import {
  V12_C06_INTEGER_SETTLEMENT_AUTHORITY,
  V12_C06_PURIFICATION_IDLE_TIERS,
  V12_C06_REGION_BOSS_IDS,
  V12_C06_REGION_BOSS_MECH_MAP,
  V12_C06_REGION_BOSS_ZONE_MAP,
  V12_C06_RESIDUAL_ENEMY_IDS,
  V12_C06_RESIDUAL_REWARD_MAP,
  VOLUME12_C06_MONSTERS,
  isV12C06EntityId,
} from './data/volume12Content06FrozenData';
import {
  V12_C06_MODULE_WIRING,
  hasVerifiedV12C06TrueEndingEligibility,
  reconcileV12C06SaveNormalization,
  resolveV12C06ModuleAccess,
} from './systems/volume12Content06State';
import {
  V12_C06_UNIFIED_REWARD_REGISTRY,
  acceptV12C06Quest,
  checkV12C06CombatAccess,
  completeV12C06Quest,
  evaluateV12C06MapAccess,
  evaluateV12C06QuestStatus,
  getV12C06PurificationOverview,
  getV12C06RewardBudgetPartition,
  settleV12C06CombatVictory,
  settleV12C06PurificationIdleCycles,
  settleV12C06UnifiedRewardSource,
  startV12C06ExplorationNode,
  startV12C06PurificationIdle,
  stopV12C06PurificationIdle,
  travelToV12C06Map,
} from './systems/volume12Content06System';
import {
  applyV12C06BossDamage,
  clearV12C06CombatRuntime,
  getV12C06BossRuntimeModifiers,
  initV12C06BossMechState,
  tickV12C06BossMechanics,
} from './systems/volume12C06CombatMech';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import {
  advanceGame,
  startCultivatingActivity,
  stopActivity,
} from './systems/engine';
import { calculateAndApplyOfflineProgress, MAX_OFFLINE_SECONDS } from './systems/offlineSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { getItemCount } from './systems/inventorySystem';
function isV12C05AttributeLedgerConserved(g: NonNullable<NonNullable<GameState['volume12']>['c05AttributeGrowth']>): boolean {
  const allocatedPts =
    (g.allocated?.attack ?? 0) +
    (g.allocated?.defense ?? 0) +
    (g.allocated?.health ?? 0) +
    (g.allocated?.qi ?? 0);
  const spentUnits = allocatedPts * 10;
  return (
    g.totalEarnedUnits >= 0 &&
    g.unallocatedUnits >= 0 &&
    g.unallocatedUnits === g.totalEarnedUnits - spentUnits
  );
}
import {
  attackAltarSourceNode,
  resolveVolume12Ending,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import {
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  setActiveSlotSession,
  trySaveGameToSlot,
  type SaveSlotId,
} from './systems/saveSystem';
import { buildDPanelState, PANEL_NOW } from './testHelpers/volume12TerminalPanelFixture';
import { Volume12C06StoryPanel } from '../components/Volume12C06StoryPanel';
import type { GameState, Volume12C06PurificationZoneId, Volume12C06RegionBossId } from './types';

import frozen12Idle from '../../docs/design/volume12/content06/frozen/12-purification-idle-config.json';
import frozen15Enemies from '../../docs/design/volume12/content06/frozen/15-residual-enemy-registry.json';
import frozen16Bosses from '../../docs/design/volume12/content06/frozen/16-region-boss-stat-config.json';

const TEST_BASE_NOW = PANEL_NOW + 60_000;

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeVerifiedTrueEndingState(now = TEST_BASE_NOW): GameState {
  const state = buildDPanelState('D3').state as GameState;
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const trig = triggerAltarFinalBattle(state, 'sages', PANEL_NOW + 1_000);
  assert.equal(trig.ok, true);
  for (const idx of [0, 1, 2, 3] as const) {
    const atkRes = attackAltarSourceNode(state, idx, 5e30, PANEL_NOW + 2_000 + idx * 100);
    assert.equal(atkRes.ok, true);
  }
  const bossId = 'v12_boss_plateau_consciousness';
  if (!state.defeatedBosses.includes(bossId)) state.defeatedBosses.push(bossId);
  state.codex = state.codex ?? { monsters: {}, items: [], techniques: [], pets: [] };
  state.codex.monsters[bossId] = Math.max(1, state.codex.monsters[bossId] ?? 0);
  state.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
  state.volume12!.altarFinalBattle.playerDeliveredFinalShatter = true;
  const endRes = resolveVolume12Ending(state, 'shatter_origin', PANEL_NOW + 8_000);
  assert.equal(endRes.ok, true);
  state.lastSavedAt = now;
  reconcileV12C06SaveNormalization(state, now);
  return state;
}

function grantVerifiedBossClear(
  state: GameState,
  bossId: Volume12C06RegionBossId,
  now = TEST_BASE_NOW + 10_000
) {
  if (!state.defeatedBosses.includes(bossId)) state.defeatedBosses.push(bossId);
  state.codex.monsters[bossId] = (state.codex.monsters[bossId] ?? 0) + 1;
  return settleV12C06CombatVictory(state, { monsterId: bossId, now });
}

function grantPrimordialGrowthPoints(state: GameState, pts: number, equipEnhance?: number) {
  if (typeof equipEnhance === 'number' && state.equipment) {
    for (const item of Object.values(state.equipment)) {
      if (item && typeof item === 'object') {
        (item as { enhanceLevel?: number }).enhanceLevel = Math.max(
          (item as { enhanceLevel?: number }).enhanceLevel ?? 0,
          equipEnhance
        );
      }
    }
  }
  const growth = state.volume12!.c05AttributeGrowth!;
  const units = pts * 10;
  growth.totalEarnedUnits += units;
  growth.unallocatedUnits += units;
  // Allocate evenly across attack/defense/health (40% atk / 30% def / 30% hp)
  const atkPts = Math.floor(pts * 0.4);
  const defPts = Math.floor(pts * 0.3);
  const hpPts = pts - atkPts - defPts;
  growth.allocated.attack += atkPts;
  growth.allocated.defense += defPts;
  growth.allocated.health += hpPts;
  growth.unallocatedUnits -= pts * 10;
}

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  (globalThis as Record<string, unknown>).localStorage = mockStorage;
  return mockStorage;
}

function simulateLiveCombatToOutcome(
  state: GameState,
  mapId: string,
  monsterId: string,
  seed: number,
  maxSimSec = 240,
  startNow = TEST_BASE_NOW + 20_000
): {
  won: boolean;
  retreated: boolean;
  timeout: boolean;
  elapsedSec: number;
  maxShieldGenerated: number;
  healTriggers: number;
  pulseTriggers: number;
  counterTriggers: number;
  phaseTriggers: number;
  bossSuppressSec: number;
  playerSuppressSec: number;
  corruptionDelta: number;
} {
  const rng = makeSeededRng(seed);
  const derived = computeDerivedStats(state);
  state.currentHp = derived.maxHp;
  state.currentQi = derived.maxQi;
  const beforeCorr = state.volume12?.corruption ?? 0;

  const startRes = startCombatActivity(state, mapId, monsterId, false, startNow);
  assert.equal(startRes.ok, true, `startCombatActivity(${monsterId}) failed: ${startRes.reason}`);

  let elapsed = 0;
  const dt = 0.2;
  let maxShieldGenerated = 0;
  let healTriggers = 0;
  let pulseTriggers = 0;
  let counterTriggers = 0;
  let phaseTriggers = 0;
  let bossSuppressSec = 0;
  let playerSuppressSec = 0;

  while (elapsed < maxSimSec) {
    elapsed += dt;
    const now = startNow + Math.round(elapsed * 1000);
    const m = state.combat.c06Mech;
    if (m) {
      maxShieldGenerated = Math.max(maxShieldGenerated, m.totalShieldGenerated);
      healTriggers = Math.max(healTriggers, m.healTriggers);
      pulseTriggers = Math.max(pulseTriggers, m.pulseTriggers);
      counterTriggers = Math.max(counterTriggers, m.counterTriggers);
      phaseTriggers = Math.max(phaseTriggers, m.phaseTriggers);
      bossSuppressSec = Math.max(bossSuppressSec, m.totalBossSuppressSec);
      playerSuppressSec = Math.max(playerSuppressSec, m.totalPlayerSuppressSec);
    }
    const tick = tickCombat(state, dt, rng, undefined, now);
    if (tick.killed) {
      return {
        won: true,
        retreated: false,
        timeout: false,
        elapsedSec: Number(elapsed.toFixed(1)),
        maxShieldGenerated,
        healTriggers,
        pulseTriggers,
        counterTriggers,
        phaseTriggers,
        bossSuppressSec: Number(bossSuppressSec.toFixed(1)),
        playerSuppressSec: Number(playerSuppressSec.toFixed(1)),
        corruptionDelta: (state.volume12?.corruption ?? 0) - beforeCorr,
      };
    }
    if (state.activity.type !== 'combat') {
      return {
        won: false,
        retreated: true,
        timeout: false,
        elapsedSec: Number(elapsed.toFixed(1)),
        maxShieldGenerated,
        healTriggers,
        pulseTriggers,
        counterTriggers,
        phaseTriggers,
        bossSuppressSec: Number(bossSuppressSec.toFixed(1)),
        playerSuppressSec: Number(playerSuppressSec.toFixed(1)),
        corruptionDelta: (state.volume12?.corruption ?? 0) - beforeCorr,
      };
    }
  }

  return {
    won: false,
    retreated: false,
    timeout: true,
    elapsedSec: maxSimSec,
    maxShieldGenerated,
    healTriggers,
    pulseTriggers,
    counterTriggers,
    phaseTriggers,
    bossSuppressSec: Number(bossSuppressSec.toFixed(1)),
    playerSuppressSec: Number(playerSuppressSec.toFixed(1)),
    corruptionDelta: (state.volume12?.corruption ?? 0) - beforeCorr,
  };
}

// ============================================================================
// 1. WP-B01 & WP-B02: Module Wiring Boundary, Realm Ceiling, Frozen Integrity
// ============================================================================
test('WP-B01/B02: module wiring opens ONLY IMPL-0/A/B modules, keeps 7 future modules closed & REALMS.length === 30', () => {
  assert.equal(REALMS.length, 30);

  // Wired in IMPL-B
  assert.equal(V12_C06_MODULE_WIRING.foundationAndSave, true);
  assert.equal(V12_C06_MODULE_WIRING.mapAndStory, true);
  assert.equal(V12_C06_MODULE_WIRING.purificationIdle, true);
  assert.equal(V12_C06_MODULE_WIRING.purificationBattle, true);
  assert.equal(V12_C06_MODULE_WIRING.regionBoss, true);

  // Strictly closed (IMPL-C/D/E)
  assert.equal(V12_C06_MODULE_WIRING.materialExchange, false);
  assert.equal(V12_C06_MODULE_WIRING.beyondPillCap, false);
  assert.equal(V12_C06_MODULE_WIRING.threeEraInvestigation, false);
  assert.equal(V12_C06_MODULE_WIRING.copperCoffinChallenge, false);
  assert.equal(V12_C06_MODULE_WIRING.terminalEquipment, false);
  assert.equal(V12_C06_MODULE_WIRING.achievementBackfill, false);
  assert.equal(V12_C06_MODULE_WIRING.ui, false);

  const state = makeVerifiedTrueEndingState();
  assert.equal(hasVerifiedV12C06TrueEndingEligibility(state).eligible, true);
  assert.equal(resolveV12C06ModuleAccess(state, 'purificationIdle').operationAllowed, true);
  assert.equal(resolveV12C06ModuleAccess(state, 'purificationBattle').operationAllowed, true);
  assert.equal(resolveV12C06ModuleAccess(state, 'regionBoss').operationAllowed, true);
  assert.equal(resolveV12C06ModuleAccess(state, 'materialExchange').operationAllowed, false);
  assert.equal(resolveV12C06ModuleAccess(state, 'copperCoffinChallenge').operationAllowed, false);
  assert.equal(resolveV12C06ModuleAccess(state, 'terminalEquipment').operationAllowed, false);
  assert.equal(resolveV12C06ModuleAccess(state, 'achievementBackfill').operationAllowed, false);
});

// ============================================================================
// 2. WP-B03 & ANC-01: 16 Residual Enemies + 4 Region Bosses Exact Registry & Calibration Bypass
// ============================================================================
test('WP-B03/ANC-01: all 20 C06 combat entities registered with exact frozen stats and 100% bypass global calibration', () => {
  assert.equal(V12_C06_RESIDUAL_ENEMY_IDS.length, 16);
  assert.equal(V12_C06_REGION_BOSS_IDS.length, 4);
  assert.equal(Object.keys(VOLUME12_C06_MONSTERS).length, 20);

  for (const e of frozen15Enemies.enemies) {
    const reg = MONSTERS[e.monsterId];
    assert.ok(reg, `Residual enemy ${e.monsterId} missing in MONSTERS`);
    assert.equal(reg.isV12C06Entity, true);
    assert.equal(isV12C06EntityId(e.monsterId), true);
    assert.equal(reg.mapId, e.mapId);
    assert.equal(reg.hp, e.stats.hp);
    assert.equal(reg.atk, e.stats.atk);
    assert.equal(reg.def, e.stats.def);
    assert.equal(reg.attackSpeed, e.stats.attackSpeed);
    assert.equal(reg.hitRate, e.stats.hitRate);
    assert.equal(reg.dodgeRate, e.stats.dodgeRate);
    assert.equal(reg.ignoreDefRate, e.stats.ignoreDefRate);
    assert.equal(reg.critDmgReduction, e.stats.critDmgReduction);

    // ANC-01: global calibration must return exact untouched object/stats
    const calibrated = applyModGlobalMonsterCalibration(reg);
    assert.equal(calibrated.hp, e.stats.hp);
    assert.equal(calibrated.atk, e.stats.atk);
    assert.equal(calibrated.def, e.stats.def);
  }

  for (const b of frozen16Bosses.bosses) {
    const reg = MONSTERS[b.bossId];
    assert.ok(reg, `Region boss ${b.bossId} missing in MONSTERS`);
    assert.equal(reg.isV12C06Entity, true);
    assert.equal(isV12C06EntityId(b.bossId), true);
    assert.equal(reg.tier, 'boss');
    assert.equal(reg.mapId, V12_C06_PURIFICATION_IDLE_TIERS[b.mapCode as Volume12C06PurificationZoneId].mapId);
    assert.equal(reg.hp, b.frozenStats.hp);
    assert.equal(reg.atk, b.frozenStats.atk);
    assert.equal(reg.def, b.frozenStats.def);
    assert.equal(reg.respawnSec, b.frozenStats.respawnSec);

    const calibrated = applyModGlobalMonsterCalibration(reg);
    assert.equal(calibrated.hp, b.frozenStats.hp);
    assert.equal(calibrated.atk, b.frozenStats.atk);
    assert.equal(calibrated.def, b.frozenStats.def);
  }
});

// ============================================================================
// 3. WP-B04 & C06-I0-A01: 4 Separated Zone Authorities & Fail-Closed Forgery Guard
// ============================================================================
test('WP-B04/C06-I0-A01: 4 separated zoneAuth flags derive strictly from verified kills & reject forged saves', () => {
  const state = makeVerifiedTrueEndingState();
  const z = state.volume12!.c06!.zoneAuth;

  // Fresh true-ending state per frozen 11-purification-zone-certification-config.json:
  // EX-01 unlocks idleCert on map_access:EX-01, while bossDefeatedRecord is FALSE; EX-02..04 all FALSE
  assert.deepEqual(z['EX-01'], {
    zoneAccess: true,
    zoneCombat: true,
    purificationIdleCert: true,
    bossDefeatedRecord: false,
  });
  for (const code of ['EX-02', 'EX-03', 'EX-04'] as const) {
    assert.deepEqual(z[code], {
      zoneAccess: false,
      zoneCombat: false,
      purificationIdleCert: false,
      bossDefeatedRecord: false,
    });
  }

  // Attempting to start EX-02 purification idle before defeating Boss 1 MUST fail closed
  const noCertIdle = startV12C06PurificationIdle(state, 'EX-02', TEST_BASE_NOW + 1000);
  assert.equal(noCertIdle.ok, false);
  assert.equal(noCertIdle.reasonCode, 'PURIFICATION_IDLE_CERT_REQUIRED');

  // Attempting to fight EX-02 mob before defeating Boss 1 MUST fail closed
  const noEx02Combat = checkV12C06CombatAccess(state, 'c06_mob_era_wreckage', TEST_BASE_NOW + 1000);
  assert.equal(noEx02Combat.allowed, false);
  assert.equal(noEx02Combat.reasonCode, 'ZONE_COMBAT_NOT_AUTHORIZED');

  // Forgery attack: inject all zoneAuth=true and purificationIdle.activeMapId='EX-04' without real boss kills
  state.volume12!.c06!.zoneAuth['EX-04'] = {
    zoneAccess: true,
    zoneCombat: true,
    purificationIdleCert: true,
    bossDefeatedRecord: true,
  };
  state.volume12!.c06!.purificationIdle.activeMapId = 'EX-04';
  state.volume12!.c06!.purificationIdle.startedAt = TEST_BASE_NOW;
  state.volume12!.c06!.purificationIdle.lastWatermarkAt = TEST_BASE_NOW;
  reconcileV12C06SaveNormalization(state, TEST_BASE_NOW + 2000);

  // Normalization MUST wipe forged zoneAuth and forged activeMapId
  assert.equal(state.volume12!.c06!.zoneAuth['EX-04'].purificationIdleCert, false);
  assert.equal(state.volume12!.c06!.zoneAuth['EX-04'].zoneCombat, false);
  assert.equal(state.volume12!.c06!.purificationIdle.activeMapId, null);

  // Legitimately defeat Boss 1 -> unlocks EX-01 idleCert & bossDefeatedRecord AND EX-02 access & combat
  const b1Res = grantVerifiedBossClear(state, 'c06_boss_ember_aggregate', TEST_BASE_NOW + 5000);
  assert.equal(b1Res.ok, true);
  assert.equal(b1Res.isFirstBossClear, true);
  assert.equal(b1Res.creditedPoints, 1000);
  assert.equal(b1Res.unlockedIdleCert, true);
  assert.equal(getItemCount(state, 'mat_v12_c06_purification_essence'), 150);

  assert.deepEqual(state.volume12!.c06!.zoneAuth['EX-01'], {
    zoneAccess: true,
    zoneCombat: true,
    purificationIdleCert: true,
    bossDefeatedRecord: true,
  });
  assert.deepEqual(state.volume12!.c06!.zoneAuth['EX-02'], {
    zoneAccess: true,
    zoneCombat: true,
    purificationIdleCert: true,
    bossDefeatedRecord: false,
  });
  assert.equal(state.volume12!.c06!.zoneAuth['EX-03'].zoneAccess, false);
  assert.equal(state.volume12!.c06!.zoneAuth['EX-03'].purificationIdleCert, false);
});

// ============================================================================
// 4. WP-B05~WP-B08: 4-Tier Purification Idle Integer Conservation, Parity, 24h Cap, Rollback, Atomicity
// ============================================================================
test('WP-B05~B08: 4-tier Purification Idle 60-cycle exact conservation, random splits, online=offline parity & 24h cap', () => {
  assert.equal(V12_C06_INTEGER_SETTLEMENT_AUTHORITY.cycleSec, 60);
  assert.equal(V12_C06_INTEGER_SETTLEMENT_AUTHORITY.denominator, 60);
  assert.equal(V12_C06_INTEGER_SETTLEMENT_AUTHORITY.singleOfflineMaxHours, 24);
  assert.equal(V12_C06_INTEGER_SETTLEMENT_AUTHORITY.onlineEqualsOfflineRate, true);

  const zones: Volume12C06PurificationZoneId[] = ['EX-01', 'EX-02', 'EX-03', 'EX-04'];
  const expected60CycleUnits = { 'EX-01': 3250, 'EX-02': 5000, 'EX-03': 8000, 'EX-04': 12000 };
  const expected60CycleMat = { 'EX-01': 20, 'EX-02': 15, 'EX-03': 12, 'EX-04': 10 };
  const expected24hUnits = { 'EX-01': 78000, 'EX-02': 120000, 'EX-03': 192000, 'EX-04': 288000 };

  for (const zoneId of zones) {
    const tier = V12_C06_PURIFICATION_IDLE_TIERS[zoneId];
    const frozenTier = frozen12Idle.tiers.find((t) => t.mapCode === zoneId)!;
    assert.equal(tier.attrPointsPerHour, frozenTier.attrPointsPerHour);
    assert.equal(tier.wholeUnitsPerCycle, frozenTier.wholeUnitsPerCycle);
    assert.equal(tier.remainderNum, frozenTier.remainderNum);

    // Prepare verified state with all 4 bosses defeated
    const state = makeVerifiedTrueEndingState();
    for (const bossId of V12_C06_REGION_BOSS_IDS) {
      grantVerifiedBossClear(state, bossId, TEST_BASE_NOW + 1000);
    }

    // (a) Random-split online 60 cycles: [1, 2, 3, 7, 11, 13, 23] = 60 cycles
    const t0 = TEST_BASE_NOW + 10_000;
    const startRes = startV12C06PurificationIdle(state, zoneId, t0);
    assert.equal(startRes.ok, true);

    const beforeUnits = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
    const beforeMat = getItemCount(state, tier.materialId);
    const splits = [1, 2, 3, 7, 11, 13, 23];
    let curMs = t0;
    let sumUnits = 0;
    let sumMat = 0;
    for (const c of splits) {
      curMs += c * 60_000;
      const r = settleV12C06PurificationIdleCycles(state, { now: curMs, source: 'online' });
      assert.equal(r.ok, true);
      assert.equal(r.settled, true);
      assert.equal(r.settledCycles, c);
      sumUnits += r.creditedUnits;
      sumMat += r.materialsGranted;
    }
    assert.equal(sumUnits, expected60CycleUnits[zoneId]);
    assert.equal(sumMat, expected60CycleMat[zoneId]);
    assert.equal(state.volume12!.c06!.purificationIdle.remainderNum, 0);
    assert.equal(state.volume12!.c06!.purificationIdle.materialRemainderNum, 0);
    assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits - beforeUnits, expected60CycleUnits[zoneId]);
    assert.equal(getItemCount(state, tier.materialId) - beforeMat, expected60CycleMat[zoneId]);

    // (b) Clock rollback protection: settling at curMs - 120_000 yields 0
    const rollbackRes = settleV12C06PurificationIdleCycles(state, { now: curMs - 120_000, source: 'online' });
    assert.equal(rollbackRes.settled, false);
    assert.equal(rollbackRes.creditedUnits, 0);

    // (c) Single offline 36h MUST cap at exactly 24h (1440 cycles) and match online 24h rate!
    const before24hUnits = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
    const offNow = curMs + 36 * 3600 * 1000;
    const offRes = settleV12C06PurificationIdleCycles(state, {
      now: offNow,
      source: 'offline',
      maxSeconds: MAX_OFFLINE_SECONDS,
    });
    assert.equal(offRes.ok, true);
    assert.equal(offRes.settled, true);
    assert.equal(offRes.cappedBy24h, true);
    assert.equal(offRes.settledCycles, 1440);
    assert.equal(offRes.creditedUnits, expected24hUnits[zoneId]);
    assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits - before24hUnits, expected24hUnits[zoneId]);

    // Calling offline again at the same timestamp MUST NOT re-settle excess 12h!
    const offDup = settleV12C06PurificationIdleCycles(state, {
      now: offNow,
      source: 'offline',
      maxSeconds: MAX_OFFLINE_SECONDS,
    });
    assert.equal(offDup.settled, false);
    assert.equal(offDup.creditedUnits, 0);
  }
});

test('WP-B08/B09: Purification Idle inventory-full atomic rollback, single-slot mutual exclusion & offlineSystem integration', () => {
  const state = makeVerifiedTrueEndingState();
  grantVerifiedBossClear(state, 'c06_boss_ember_aggregate', TEST_BASE_NOW + 1000);

  // Single-slot mutual exclusion: start exploration first -> purification idle MUST be rejected
  const expStart = startV12C06ExplorationNode(state, 'node_v12_c06_ex01_m01', TEST_BASE_NOW + 2000);
  assert.equal(expStart.ok, true);
  const blockedIdle = startV12C06PurificationIdle(state, 'EX-01', TEST_BASE_NOW + 3000);
  assert.equal(blockedIdle.ok, false);
  assert.equal(blockedIdle.reasonCode, 'ACTIVITY_SLOT_OCCUPIED');

  stopActivity(state, TEST_BASE_NOW + 4000);
  assert.equal(state.activity.type, 'idle');

  // Start EX-01 purification idle
  const t0 = TEST_BASE_NOW + 5000;
  assert.equal(startV12C06PurificationIdle(state, 'EX-01', t0).ok, true);

  // Inventory-full atomic rollback: remove existing stack so new stack needs 1 slot, set cap = inventory.length
  state.inventory = state.inventory.filter((i) => i.itemId !== 'mat_v12_c06_purification_essence');
  const beforeUnits = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  const beforeWm = state.volume12!.c06!.purificationIdle.lastWatermarkAt;
  const fullRes = settleV12C06PurificationIdleCycles(state, {
    now: t0 + 3600_000,
    source: 'online',
    inventorySlotCap: state.inventory.length,
  });
  assert.equal(fullRes.ok, false);
  assert.equal(fullRes.reasonCode, 'INVENTORY_FULL_OR_INVALID');
  assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits, beforeUnits);
  assert.equal(state.volume12!.c06!.purificationIdle.lastWatermarkAt, beforeWm);

  // Online advanceGame ticks purification idle cleanly
  advanceGame(state, 0.2, { now: t0 + 60_000, speedMultiplier: 1 });
  assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits - beforeUnits, 54);

  // Offline progress via production calculateAndApplyOfflineProgress settles 10h = 32500 units
  state.lastSavedAt = t0 + 60_000;
  const beforeOffUnits = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  const offReport = calculateAndApplyOfflineProgress(state, 10 * 3600, {
    now: t0 + 60_000 + 10 * 3600_000,
    windowStartAt: t0 + 60_000,
    rng: makeSeededRng(42),
  });
  assert.ok(offReport);
  assert.equal(
    state.volume12!.c05AttributeGrowth!.totalEarnedUnits - beforeOffUnits,
    32_500,
    `offline purification idle failed: summary=${offReport!.activitySummary} act=${state.activity.type} wm=${state.volume12!.c06!.purificationIdle.lastWatermarkAt}`
  );

  // Switching to cultivating stops & settles purification idle cleanly (single slot)
  startCultivatingActivity(state, t0 + 60_000 + 10 * 3600_000 + 5_000);
  assert.equal(state.activity.type, 'cultivating');
  assert.equal(state.volume12!.c06!.purificationIdle.activeMapId, null);
});

// ============================================================================
// 5. WP-B09/B10: Offline C06 Combat Strictly Blocked (Zero Yield)
// ============================================================================
test('WP-B09/B10: offline C06 combat (residual enemy & region boss) yields 0 kills, 0 units, 0 materials', () => {
  for (const targetId of ['c06_mob_ember_wisp', 'c06_boss_ember_aggregate'] as const) {
    const state = makeVerifiedTrueEndingState();
    const t0 = TEST_BASE_NOW + 5000;
    const startRes = startCombatActivity(state, 'map_v12_c06_ex01_ember_plains', targetId, true, t0);
    assert.equal(startRes.ok, true);
    state.lastSavedAt = t0;

    const beforeUnits = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
    const beforeKills = state.codex.monsters[targetId] ?? 0;
    const beforeMat = getItemCount(state, 'mat_v12_c06_purification_essence');

    const report = calculateAndApplyOfflineProgress(state, 4 * 3600, {
      now: t0 + 4 * 3600_000,
      windowStartAt: t0,
      rng: makeSeededRng(7),
    });
    assert.ok(report);
    assert.equal(report!.kills, 0);
    assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits, beforeUnits);
    assert.equal(state.codex.monsters[targetId] ?? 0, beforeKills);
    assert.equal(getItemCount(state, 'mat_v12_c06_purification_essence'), beforeMat);
    assert.equal(state.activity.type, 'idle');
    assert.equal(state.combat.c06Mech, undefined);
  }
});

// ============================================================================
// 6. WP-B11~WP-B13: 4 Region Bosses Independent Mechanisms & 5-Seed Real Combat Matrix
// ============================================================================
test('WP-B13: unit verification of all 4 Region Boss independent mechanisms (finite triggers, zero corruption write)', () => {
  const state = makeVerifiedTrueEndingState();
  const derived = computeDerivedStats(state);
  const beforeCorr = state.volume12!.corruption;

  // Boss 1: 60% HP 1x 12% shield + 15s dark pulse mitigated by 0.85 resist, zero corruption write
  const b1 = MONSTERS['c06_boss_ember_aggregate'];
  const m1 = initV12C06BossMechState(state, b1)!;
  assert.ok(m1);
  state.combat.c06Mech = m1;
  const d1 = applyV12C06BossDamage(b1, b1.hp, Math.round(b1.hp * 0.45), m1);
  assert.equal(m1.shieldTriggers, 1);
  assert.ok(m1.shieldHp > 0);
  // Triggering below 60% again must NOT re-trigger shield
  applyV12C06BossDamage(b1, d1.nextMonsterHp, Math.round(b1.hp * 0.2), m1);
  assert.equal(m1.shieldTriggers, 1);
  const t1 = tickV12C06BossMechanics(state, b1, 15.1, derived.maxHp);
  assert.equal(m1.pulseTriggers, 1);
  assert.ok(t1.directPlayerDamage > 0);
  assert.equal(state.volume12!.corruption, beforeCorr);
  assert.equal(state.volume12!.endingReached, 'shatter_origin');

  // Boss 2: 50% HP 1x 8% heal + 18s -15% player output suppress for 5s
  const b2 = MONSTERS['c06_boss_myriad_burial_spirit'];
  const m2 = initV12C06BossMechState(state, b2)!;
  state.combat.c06Mech = m2;
  applyV12C06BossDamage(b2, b2.hp, Math.round(b2.hp * 0.55), m2);
  assert.equal(m2.healTriggers, 1);
  assert.ok(m2.totalHealAmount > 0);
  tickV12C06BossMechanics(state, b2, 18.1, derived.maxHp);
  assert.equal(getV12C06BossRuntimeModifiers(b2, m2).playerOutputSuppressRatio, 0.15);

  // Boss 3: 70%/35% 20% dmg reduction for 8s + max 3 finite non-recursive counters every 20s
  const b3 = MONSTERS['c06_boss_primordial_guixu_beast'];
  const m3 = initV12C06BossMechState(state, b3)!;
  state.combat.c06Mech = m3;
  const d3a = applyV12C06BossDamage(b3, b3.hp, Math.round(b3.hp * 0.35), m3);
  assert.equal(getV12C06BossRuntimeModifiers(b3, m3).bossDamageReductionRatio, 0.2);
  applyV12C06BossDamage(b3, d3a.nextMonsterHp, Math.round(b3.hp * 0.4), m3);
  assert.equal(m3.phase, 3);
  for (let i = 0; i < 5; i++) {
    tickV12C06BossMechanics(state, b3, 20.1, derived.maxHp);
  }
  assert.equal(m3.counterTriggers, 3); // Strictly capped at 3 finite counters!

  // Boss 4: 3 phases (70%/35%, 18% dmg reduction 8s) + 40% HP 1x 12% heal
  const b4 = MONSTERS['c06_boss_myriad_annihilation_avatar'];
  const m4 = initV12C06BossMechState(state, b4)!;
  state.combat.c06Mech = m4;
  const d4a = applyV12C06BossDamage(b4, b4.hp, Math.round(b4.hp * 0.35), m4);
  assert.equal(m4.phase, 2);
  assert.equal(getV12C06BossRuntimeModifiers(b4, m4).bossDamageReductionRatio, 0.18);
  applyV12C06BossDamage(b4, d4a.nextMonsterHp, Math.round(b4.hp * 0.45), m4);
  assert.equal(m4.healTriggers, 1);
  assert.equal(m4.phase, 3);

  clearV12C06CombatRuntime(state);
  assert.equal(state.combat.c06Mech, undefined);
});

test('WP-B13/B22: 5-seed (7,42,99,12345,777) real production combat matrix across 4 Region Bosses & residual TTK', () => {
  const seeds = [7, 42, 99, 12345, 777];
  const bossBuildProfile: Record<Volume12C06RegionBossId, { pts: number; enh: number }> = {
    c06_boss_ember_aggregate: { pts: 25_900, enh: 12 },
    c06_boss_myriad_burial_spirit: { pts: 47_900, enh: 15 },
    c06_boss_primordial_guixu_beast: { pts: 120_900, enh: 18 },
    c06_boss_myriad_annihilation_avatar: { pts: 305_900, enh: 20 },
  };

  for (const bossId of V12_C06_REGION_BOSS_IDS) {
    const zoneId = V12_C06_REGION_BOSS_ZONE_MAP[bossId];
    const mapId = V12_C06_PURIFICATION_IDLE_TIERS[zoneId].mapId;
    const { pts, enh } = bossBuildProfile[bossId];

    let wins = 0;
    for (const seed of seeds) {
      const state = makeVerifiedTrueEndingState();
      // Unlock prerequisite bosses for EX-02..04
      for (const prevBoss of V12_C06_REGION_BOSS_IDS) {
        if (prevBoss === bossId) break;
        grantVerifiedBossClear(state, prevBoss, TEST_BASE_NOW + 1000);
      }
      grantPrimordialGrowthPoints(state, pts, enh);
      const res = simulateLiveCombatToOutcome(state, mapId, bossId, seed, 240);
      assert.equal(res.corruptionDelta, 0, `${bossId} seed=${seed} must NOT write v12Corruption`);
      if (res.won) wins += 1;
    }
    assert.equal(wins, 5, `${bossId} recommended build (D3+${enh} +${pts} pts) expected 5/5 wins, got ${wins}/5`);
  }

  // Real production residual enemy combat & reward settlement check (1 enemy per zone)
  const sampleMobs = [
    { id: 'c06_mob_ember_wisp', mapId: 'map_v12_c06_ex01_ember_plains', expectedUnits: 18 },
    { id: 'c06_mob_era_wreckage', mapId: 'map_v12_c06_ex02_ruined_realms_sea', expectedUnits: 25 },
    { id: 'c06_mob_primordial_remnant_mass', mapId: 'map_v12_c06_ex03_primordial_abyss', expectedUnits: 34 },
    { id: 'c06_mob_myriad_dao_echo', mapId: 'map_v12_c06_ex04_myriad_annihilation_sky', expectedUnits: 50 },
  ];
  for (const mob of sampleMobs) {
    const state = makeVerifiedTrueEndingState();
    for (const b of V12_C06_REGION_BOSS_IDS) grantVerifiedBossClear(state, b, TEST_BASE_NOW + 1000);
    grantPrimordialGrowthPoints(state, 100_000);
    const beforeUnits = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
    const res = simulateLiveCombatToOutcome(state, mob.mapId, mob.id, 42, 120);
    assert.equal(res.won, true, `Residual ${mob.id} must be defeatable`);
    assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits - beforeUnits, mob.expectedUnits);
    assert.equal(isV12C05AttributeLedgerConserved(state.volume12!.c05AttributeGrowth!), true);
  }
});

// ============================================================================
// 7. WP-B14 & WP-B15: Unified Reward Budget Partition (66,000 wired / 34,000 closed) & IMPL-A Blocker Lift
// ============================================================================
test('WP-B14/B15: 176-row budget partition (156 wired / 66,000 once pts; 20 closed / 34,000 once pts) & IMPL-A blocker lift', () => {
  const part = getV12C06RewardBudgetPartition();
  assert.equal(part.totalRows, 176);
  assert.equal(part.wiredTotalRows, 156);
  assert.equal(part.wiredOnceRows, 120);
  assert.equal(part.wiredRepeatRows, 36);
  assert.equal(part.wiredOncePoints, 66_000);
  assert.equal(part.futureReservedTotalRows, 20);
  assert.equal(part.futureReservedOnceRows, 16);
  assert.equal(part.futureReservedRepeatRows, 4);
  assert.equal(part.futureReservedOncePoints, 34_000);
  assert.equal(part.totalOneTimeBudgetPoints, 100_000);

  // Future Copper Coffin & Achievement rewards MUST still be rejected!
  const state = makeVerifiedTrueEndingState();
  const futureCoffin = V12_C06_UNIFIED_REWARD_REGISTRY.find((r) => r.category === 'c06_copper_coffin_first')!;
  const futureAch = V12_C06_UNIFIED_REWARD_REGISTRY.find((r) => r.category === 'c06_achievement')!;
  const rCoffin = settleV12C06UnifiedRewardSource(state, {
    sourceId: futureCoffin.sourceId,
    txKey: `c06_once:${futureCoffin.sourceId}`,
    proofVerified: true,
    now: TEST_BASE_NOW + 1000,
  });
  const rAch = settleV12C06UnifiedRewardSource(state, {
    sourceId: futureAch.sourceId,
    txKey: `c06_once:${futureAch.sourceId}`,
    proofVerified: true,
    now: TEST_BASE_NOW + 1000,
  });
  assert.equal(rCoffin.ok, false);
  assert.equal(rCoffin.reasonCode, 'MODULE_NOT_WIRED');
  assert.equal(rAch.ok, false);
  assert.equal(rAch.reasonCode, 'MODULE_NOT_WIRED');

  // Repeat boss clear is strictly idempotent (no duplicate first-clear reward)
  const b1First = grantVerifiedBossClear(state, 'c06_boss_ember_aggregate', TEST_BASE_NOW + 2000);
  const b1Second = grantVerifiedBossClear(state, 'c06_boss_ember_aggregate', TEST_BASE_NOW + 3000);
  assert.equal(b1First.creditedPoints, 1000);
  assert.equal(b1Second.creditedPoints, 0);
  assert.equal(b1Second.reasonCode, 'REPEAT_CLEAR_NO_DUPLICATE_FIRST_REWARD');
  assert.equal(getItemCount(state, 'mat_v12_c06_purification_essence'), 150);

  // IMPL-A region-boss blocker lift: defeating all 4 bosses lifts map access & EX-Q02..EX-Q07 blockers
  grantVerifiedBossClear(state, 'c06_boss_myriad_burial_spirit', TEST_BASE_NOW + 4000);
  grantVerifiedBossClear(state, 'c06_boss_primordial_guixu_beast', TEST_BASE_NOW + 5000);
  grantVerifiedBossClear(state, 'c06_boss_myriad_annihilation_avatar', TEST_BASE_NOW + 6000);

  assert.equal(evaluateV12C06MapAccess(state, 'map_v12_c06_ex02_ruined_realms_sea').unlocked, true);
  assert.equal(evaluateV12C06MapAccess(state, 'map_v12_c06_ex03_primordial_abyss').unlocked, true);
  assert.equal(evaluateV12C06MapAccess(state, 'map_v12_c06_ex04_myriad_annihilation_sky').unlocked, true);
  assert.equal(travelToV12C06Map(state, 'map_v12_c06_ex04_myriad_annihilation_sky', TEST_BASE_NOW + 7000).ok, true);

  // EX-Q08 remains gated by unwired copperCoffinChallenge (IMPL-D)
  const q8 = evaluateV12C06QuestStatus(state, 'EX-Q08');
  assert.equal(q8.blockedByUnwiredModule, true);
  assert.equal(q8.canComplete, false);
});

// ============================================================================
// 8. WP-B16~WP-B22: Save/Load Roundtrip (6-Slot & WDCS1), Forged Future Tx Stripping & SSR UI
// ============================================================================
test('WP-B16~B22: 6-slot & WDCS1 save/load roundtrip preserves IMPL-B progress, strips forged future tx & renders SSR UI', () => {
  installMemoryLocalStorage();
  const state = makeVerifiedTrueEndingState();
  const t0 = TEST_BASE_NOW + 10_000;

  // Earn Boss 1 (1000 pts) + 60 cycles EX-01 idle (325 pts) = 1325 pts (13,250 units)
  const baseUnits = state.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  grantVerifiedBossClear(state, 'c06_boss_ember_aggregate', t0);
  startV12C06PurificationIdle(state, 'EX-01', t0 + 1000);
  settleV12C06PurificationIdleCycles(state, { now: t0 + 1000 + 3600_000, source: 'online' });
  assert.equal(state.volume12!.c05AttributeGrowth!.totalEarnedUnits - baseUnits, 13_250);

  // Inject forged future copper coffin txKey into raw claimedEntitlementIds -> must be stripped on import!
  state.volume12!.c05AttributeGrowth!.claimedEntitlementIds.push('c06_once:c06_rew_coffin_t1');
  state.volume12!.c05AttributeGrowth!.totalEarnedUnits += 30_000;
  state.volume12!.c05AttributeGrowth!.unallocatedUnits += 30_000;

  // WDCS1 export / import roundtrip
  const exportNow = t0 + 1000 + 3600_000;
  const exported = exportEncryptedSave(state, exportNow);
  const imp = importEncryptedSave(exported, exportNow);
  assert.equal(imp.ok, true);
  assert.ok(imp.state);
  const restored = imp.state!;
  assert.equal(restored.volume12!.c05AttributeGrowth!.totalEarnedUnits - baseUnits, 13_250);
  assert.equal(
    restored.volume12!.c05AttributeGrowth!.claimedEntitlementIds.includes('c06_once:c06_rew_coffin_t1'),
    false
  );
  assert.equal(isV12C05AttributeLedgerConserved(restored.volume12!.c05AttributeGrowth!), true);
  assert.equal(restored.volume12!.c06!.zoneAuth['EX-01'].purificationIdleCert, true);
  assert.equal(restored.volume12!.c06!.purificationIdle.activeMapId, 'EX-01');

  // 6-slot save / load roundtrip
  const slot: SaveSlotId = 'slot_4';
  setActiveSlotSession(slot);
  const saved = trySaveGameToSlot(slot, restored, { now: exportNow });
  assert.equal(saved.ok, true);
  const loadedRes = loadSaveSlot(slot, exportNow + 1000);
  assert.equal(loadedRes.ok, true);
  assert.ok(loadedRes.state);
  const loaded = loadedRes.state!;
  assert.equal(loaded.volume12!.c05AttributeGrowth!.totalEarnedUnits - baseUnits, 13_250);
  assert.equal(loaded.volume12!.c06!.zoneAuth['EX-01'].bossDefeatedRecord, true);

  // SSR render verification (clearly labeled SSR static markup, NOT real browser verification)
  const overview = getV12C06PurificationOverview(loaded!, t0 + 1000 + 3600_000);
  assert.equal(overview.zones.length, 4);
  assert.equal(overview.totalRegionBossIds, 4);
  assert.equal(overview.totalResidualEnemyIds, 16);

  const html = renderToStaticMarkup(
    React.createElement(Volume12C06StoryPanel, {
      state: loaded!,
      isTerminalReadOnly: false,
      initialSubTab: 'purification',
    })
  );
  assert.ok(html.includes('v12-c06-story-panel'));
  assert.ok(html.includes('v12-c06-purification-panel'));
  assert.ok(html.includes('v12-c06-live-hud'));
  assert.ok(html.includes('v12-c06-zone-EX-01'));
  assert.ok(html.includes('v12-c06-zone-EX-04'));
  assert.ok(html.includes('余烬聚合体'));
  assert.ok(html.includes('万道寂灭化身'));
  assert.ok(html.includes('后续阶段开放模块'));
});
