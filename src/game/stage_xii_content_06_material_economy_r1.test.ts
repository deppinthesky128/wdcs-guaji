import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { buildDPanelState, PANEL_NOW } from './testHelpers/volume12TerminalPanelFixture';
import { VOLUME12_ALTAR_FINAL_MAP_ID } from './data/volume12WorldData';
import {
  attackAltarSourceNode,
  resolveVolume12Ending,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import {
  V12_C06_MODULE_WIRING,
  reconcileV12C06SaveNormalization,
} from './systems/volume12Content06State';
import { settleV12C06CombatVictory } from './systems/volume12Content06System';
import {
  V12_C06_EFFECTIVE_CONFIG_VERSION,
  V12_C06_FROZEN_CONFIG_VERSION,
  V12_C06_MATERIAL_ECONOMY_AMENDMENT_ID,
  V12_C06_MATERIAL_ECONOMY_R1_INTEGRITY,
  V12_C06_PURIFICATION_IDLE_TIERS,
  V12_C06_RESIDUAL_ENEMY_IDS,
  V12_C06_RESIDUAL_REWARD_MAP,
  VOLUME12_C06_MONSTERS,
  getV12C06MaterialEconomyAmendmentR1,
  validateV12C06MaterialEconomyAmendmentR1,
} from './data/volume12Content06FrozenData';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { exportEncryptedSave, importEncryptedSave } from './systems/saveSystem';
import type { GameState, Volume12C06RegionBossId } from './types';

import amendment01 from '../../docs/design/volume12/content06/amendments/01-material-economy-correction-r1.json';
import amendment02 from '../../docs/design/volume12/content06/amendments/02-material-drop-authority-r1.json';
import amendment03 from '../../docs/design/volume12/content06/amendments/03-material-economy-validation-r1.json';

const EXPECTED_FROZEN_15_SHA256 =
  'bcee7dbae4c6fecdd3f89d7e5ee01a1bec1e9ac62b14479953adfa14d436a0e4';

const EXPECTED_R1_DROPS: Record<string, { orig: number; r1: number; zone: 'EX-01' | 'EX-02' | 'EX-03' | 'EX-04'; respawn: number }> = {
  c06_mob_ember_wisp: { orig: 1, r1: 0.1133, zone: 'EX-01', respawn: 1.5 },
  c06_mob_dark_remnant_spirit: { orig: 1.45, r1: 0.1818, zone: 'EX-01', respawn: 1.5 },
  c06_mob_shattered_acolyte: { orig: 2.8, r1: 0.3582, zone: 'EX-01', respawn: 3.0 },
  c06_elite_origin_devourer_shade: { orig: 4.5, r1: 0.5117, zone: 'EX-01', respawn: 3.0 },
  c06_mob_era_wreckage: { orig: 1, r1: 0.0933, zone: 'EX-02', respawn: 1.5 },
  c06_mob_myriad_corroder: { orig: 1.45, r1: 0.1433, zone: 'EX-02', respawn: 1.5 },
  c06_mob_severed_realm_general: { orig: 2.8, r1: 0.2878, zone: 'EX-02', respawn: 3.0 },
  c06_elite_sunken_dao_shadow: { orig: 4.5, r1: 0.4103, zone: 'EX-02', respawn: 3.0 },
  c06_mob_primordial_remnant_mass: { orig: 1, r1: 0.0762, zone: 'EX-03', respawn: 1.5 },
  c06_mob_guixu_devourer: { orig: 1.45, r1: 0.1228, zone: 'EX-03', respawn: 1.5 },
  c06_mob_ownerless_law: { orig: 2.8, r1: 0.2488, zone: 'EX-03', respawn: 3.0 },
  c06_elite_chaos_dao_husk: { orig: 4.5, r1: 0.3555, zone: 'EX-03', respawn: 3.0 },
  c06_mob_myriad_dao_echo: { orig: 1, r1: 0.0635, zone: 'EX-04', respawn: 1.5 },
  c06_mob_annihilation_law_spirit: { orig: 1.45, r1: 0.1024, zone: 'EX-04', respawn: 1.5 },
  c06_mob_disordered_origin: { orig: 2.8, r1: 0.2074, zone: 'EX-04', respawn: 3.0 },
  c06_elite_terminus_dao_shadow: { orig: 4.5, r1: 0.2944, zone: 'EX-04', respawn: 3.0 },
};

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeAllZonesUnlockedState(now = PANEL_NOW + 60_000): GameState {
  const state = buildDPanelState('D3').state as GameState;
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  triggerAltarFinalBattle(state, 'sages', PANEL_NOW + 1_000);
  for (const idx of [0, 1, 2, 3] as const) {
    attackAltarSourceNode(state, idx, 5e30, PANEL_NOW + 2_000 + idx * 100);
  }
  const finalBoss = 'v12_boss_plateau_consciousness';
  if (!state.defeatedBosses.includes(finalBoss)) state.defeatedBosses.push(finalBoss);
  state.codex = state.codex ?? { monsters: {}, items: [], techniques: [], pets: [] };
  state.codex.monsters[finalBoss] = Math.max(1, state.codex.monsters[finalBoss] ?? 0);
  state.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
  state.volume12!.altarFinalBattle.playerDeliveredFinalShatter = true;
  resolveVolume12Ending(state, 'shatter_origin', PANEL_NOW + 8_000);
  state.lastSavedAt = now;
  reconcileV12C06SaveNormalization(state, now);

  const bosses: Volume12C06RegionBossId[] = [
    'c06_boss_ember_aggregate',
    'c06_boss_myriad_burial_spirit',
    'c06_boss_primordial_guixu_beast',
    'c06_boss_myriad_annihilation_avatar',
  ];
  for (let i = 0; i < bosses.length; i++) {
    const b = bosses[i];
    if (!state.defeatedBosses.includes(b)) state.defeatedBosses.push(b);
    state.codex.monsters[b] = (state.codex.monsters[b] ?? 0) + 1;
    settleV12C06CombatVictory(state, { monsterId: b, now: now + 1000 * (i + 1) });
  }
  return state;
}

test('R1-01: original frozen 15-residual-enemy-registry.json is byte-identical & R1 metadata is valid', () => {
  const raw = fs.readFileSync('docs/design/volume12/content06/frozen/15-residual-enemy-registry.json');
  const sha = createHash('sha256').update(raw).digest('hex');
  assert.equal(sha, EXPECTED_FROZEN_15_SHA256);

  assert.equal(V12_C06_FROZEN_CONFIG_VERSION, 'v12.c06.frozen.1.0.0');
  assert.equal(V12_C06_EFFECTIVE_CONFIG_VERSION, 'v12.c06.frozen.1.0.1');
  assert.equal(V12_C06_MATERIAL_ECONOMY_AMENDMENT_ID, 'v12.c06.frozen.amendment.r1');
  assert.equal(V12_C06_MATERIAL_ECONOMY_R1_INTEGRITY.ok, true);
  assert.equal(V12_C06_MATERIAL_ECONOMY_R1_INTEGRITY.expectedBaseSourceSha256, EXPECTED_FROZEN_15_SHA256);
  assert.equal(V12_C06_MATERIAL_ECONOMY_R1_INTEGRITY.actualBaseSourceSha256, EXPECTED_FROZEN_15_SHA256);

  assert.equal(amendment01.anchorId, 'C06-IB-A05');
  assert.equal(amendment01.anchorResolution, 'CLOSED_BY_FROZEN_AMENDMENT_R1');
  assert.equal(amendment02.entries.length, 16);
  assert.equal(amendment03.totalProductionSettlementSamples, 160_000);
  assert.equal(amendment03.allSamplesStrictly0Or1, true);
  assert.ok(amendment03.maxTheoreticalHourlyErrorPct <= 1.0);
});

test('R1-02: all 16 residual enemies expose exact R1 drop probability, original traceability, and exact respawnSec', () => {
  assert.equal(V12_C06_RESIDUAL_ENEMY_IDS.length, 16);
  const r1Meta = getV12C06MaterialEconomyAmendmentR1();
  assert.equal(r1Meta.integrity.ok, true);

  for (const [monsterId, exp] of Object.entries(EXPECTED_R1_DROPS)) {
    const cfg = V12_C06_RESIDUAL_REWARD_MAP[monsterId];
    assert.ok(cfg, `Missing reward config for ${monsterId}`);
    assert.equal(cfg.zoneId, exp.zone);
    assert.equal(cfg.originalMaterialDropExpectedPerKill, exp.orig);
    assert.equal(cfg.amendedMaterialDropExpectedPerKill, exp.r1);
    assert.equal(cfg.materialDropExpectedPerKill, exp.r1);
    assert.equal(cfg.effectiveConfigVersion, 'v12.c06.frozen.1.0.1');
    assert.equal(cfg.amendmentId, 'v12.c06.frozen.amendment.r1');
    assert.equal(cfg.dropModel, 'bernoulli_0_or_1');

    const monster = VOLUME12_C06_MONSTERS[monsterId];
    assert.ok(monster, `Missing monster def for ${monsterId}`);
    assert.equal(monster.respawnSec, exp.respawn);
  }
});

test('R1-03: fail-closed integrity guard blocks settlement on corrupted/missing R1 without falling back to old drops', () => {
  const state = makeAllZonesUnlockedState();
  const mId = 'c06_elite_origin_devourer_shade';
  const cfg = V12_C06_RESIDUAL_REWARD_MAP[mId];
  const beforeMat = getItemCount(state, cfg.primaryMaterialId);

  const badPayloads: unknown[] = [
    null,
    {},
    { ...amendment02, baseFrozenSourceSha256: 'deadbeef' },
    { ...amendment02, entries: amendment02.entries.slice(0, 15) },
    {
      ...amendment02,
      entries: amendment02.entries.map((e, i) =>
        i === 0 ? { ...e, amendedMaterialDropExpectedPerKill: 1.5 } : e
      ),
    },
  ];

  for (let i = 0; i < badPayloads.length; i++) {
    const check = validateV12C06MaterialEconomyAmendmentR1(badPayloads[i]);
    assert.equal(check.ok, false);
    assert.equal(check.reasonCode, 'AMENDMENT_R1_INTEGRITY_FAILED');

    const res = settleV12C06CombatVictory(state, {
      monsterId: mId,
      now: PANEL_NOW + 200_000 + i,
      rng: () => 0,
      amendmentOverrideForIntegrityTest: badPayloads[i],
    });
    assert.equal(res.ok, false);
    assert.equal(res.reasonCode, 'AMENDMENT_R1_INTEGRITY_FAILED');
    assert.equal(res.materialsGranted.length, 0);
  }
  assert.equal(getItemCount(state, cfg.primaryMaterialId), beforeMat);
});

test('R1-04: pure Bernoulli 0/1 drop boundary & empirical check across all 16 enemies', () => {
  const state = makeAllZonesUnlockedState();
  for (let idx = 0; idx < V12_C06_RESIDUAL_ENEMY_IDS.length; idx++) {
    const mId = V12_C06_RESIDUAL_ENEMY_IDS[idx];
    const cfg = V12_C06_RESIDUAL_REWARD_MAP[mId];
    const p = cfg.materialDropExpectedPerKill;

    // Boundary 1: rng() < p -> exactly 1
    state.codex.monsters[mId] = (state.codex.monsters[mId] ?? 0) + 1;
    const hit = settleV12C06CombatVictory(state, {
      monsterId: mId,
      now: PANEL_NOW + 300_000 + idx * 10 + 1,
      rng: () => Math.max(0, p - 1e-6),
    });
    assert.equal(hit.ok, true);
    assert.equal(hit.materialsGranted.length, 1);
    assert.equal(hit.materialsGranted[0].quantity, 1);

    // Boundary 2: rng() === p -> exactly 0 (no floor-1)
    state.codex.monsters[mId] = (state.codex.monsters[mId] ?? 0) + 1;
    const miss = settleV12C06CombatVictory(state, {
      monsterId: mId,
      now: PANEL_NOW + 300_000 + idx * 10 + 2,
      rng: () => p,
    });
    assert.equal(miss.ok, true);
    assert.equal(miss.materialsGranted.length, 0);

    // Empirical check (200 kills per enemy = 3,200 real production settlements inside unit test)
    const rng = makeSeededRng(7000 + idx * 97);
    let dropped = 0;
    for (let k = 0; k < 200; k++) {
      state.codex.monsters[mId] = (state.codex.monsters[mId] ?? 0) + 1;
      const res = settleV12C06CombatVictory(state, {
        monsterId: mId,
        now: PANEL_NOW + 400_000 + idx * 1000 + k,
        rng,
      });
      assert.equal(res.ok, true);
      const q = res.materialsGranted.reduce((a, g) => a + g.quantity, 0);
      assert.ok(q === 0 || q === 1, `Expected 0 or 1 drop, got ${q}`);
      dropped += q;
    }
    const rate = dropped / 200;
    const se = Math.sqrt((p * (1 - p)) / 200);
    assert.ok(Math.abs(rate - p) <= 4.0 * se, `Empirical rate ${rate} too far from ${p}`);
  }
});

test('R1-05: non-modified authorities preserved (idle 20/15/12/10, battle targets 85/70/60/50, legacy inventory no clawback, WDCS1)', () => {
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-01'].idleMatPerHour, 20);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-02'].idleMatPerHour, 15);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-03'].idleMatPerHour, 12);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-04'].idleMatPerHour, 10);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-01'].battleMatPerHourTarget, 85);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-02'].battleMatPerHourTarget, 70);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-03'].battleMatPerHourTarget, 60);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-04'].battleMatPerHourTarget, 50);

  // Module wiring boundaries: IMPL-D/E remain strictly false
  assert.equal(V12_C06_MODULE_WIRING.copperCoffinChallenge, false);
  assert.equal(V12_C06_MODULE_WIRING.terminalEquipment, false);
  assert.equal(V12_C06_MODULE_WIRING.beyondPillCap, false);
  assert.equal(V12_C06_MODULE_WIRING.achievementBackfill, false);
  assert.equal(V12_C06_MODULE_WIRING.ui, false);

  // Legacy player inventory preservation (no clawback) & WDCS1 roundtrip
  const state = makeAllZonesUnlockedState();
  addItemToInventory(state, 'mat_v12_c06_purification_essence', 9876);
  addItemToInventory(state, 'mat_v12_c06_wan_dao_crystal', 432);
  reconcileV12C06SaveNormalization(state, PANEL_NOW + 500_000);
  assert.ok(getItemCount(state, 'mat_v12_c06_purification_essence') >= 9876);
  assert.ok(getItemCount(state, 'mat_v12_c06_wan_dao_crystal') >= 432);

  const exported = exportEncryptedSave(state, PANEL_NOW + 500_000);
  assert.ok(exported.startsWith('WDCS1'));
  const imported = importEncryptedSave(exported, PANEL_NOW + 500_001);
  assert.equal(imported.ok, true);
  assert.ok(imported.state);
  assert.equal(
    getItemCount(imported.state!, 'mat_v12_c06_purification_essence'),
    getItemCount(state, 'mat_v12_c06_purification_essence')
  );
  assert.equal(
    getItemCount(imported.state!, 'mat_v12_c06_wan_dao_crystal'),
    getItemCount(state, 'mat_v12_c06_wan_dao_crystal')
  );
});
