import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

import { MAPS, MONSTERS } from './data/maps';
import { REALMS } from './data/realms';
import {
  V12_C06_BEYOND_PILL_IDS,
  V12_C06_FROZEN_CONFIG_VERSION,
  V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
  V12_C06_LEGACY_COPPER_COFFIN_MAP_ID,
  V12_C06_MAP_IDS,
  V12_C06_PURIFICATION_ZONE_IDS,
  getV12C06AuthorityDependencyGraph,
  getV12C06BeyondPillConfig,
  getV12C06CopperCoffinConfig,
  getV12C06FrozenSourceManifest,
  getV12C06GlobalAuthority,
  getV12C06MapRegistry,
  getV12C06MaterialRegistry,
  getV12C06PurificationZoneCertConfig,
  getV12C06SaveAuthorityConfig,
  getV12C06TerminalEquipmentConfig,
  getV12C06UnifiedRewardRegistry,
} from './data/volume12Content06FrozenData';
import {
  V12_C06_MODULE_WIRING,
  createDefaultV12C06State,
  deriveV12C06BeyondPillMigration,
  hasVerifiedV12C06TrueEndingEligibility,
  isLegacyCopperCoffinTarget,
  reconcileV12C06SaveNormalization,
  resolveV12C06CopperCoffinChallengeAccess,
  resolveV12C06CopperCoffinSharedRespawnUntil,
  resolveV12C06ModuleAccess,
  sanitizeLegacyCopperCoffinActivity,
  sanitizeV12C06State,
} from './systems/volume12Content06State';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  inspectRawSavePayload,
  loadSaveSlot,
  serializeGameStateToJson,
  setActiveSlotSession,
  trySaveGameToSlot,
  type SaveSlotId,
} from './systems/saveSystem';
import { checkBossAvailability, startCombatActivity, tickCombat } from './systems/combatSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { getBreakthroughBossSourcesForCategory } from './systems/bossCategorySystem';
import {
  applyV12Corruption,
  attackAltarSourceNode,
  checkV12CopperCoffinLordUnlock,
  resolveVolume12Ending,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import { VOLUME12_ALTAR_FINAL_MAP_ID } from './data/volume12WorldData';
import { VOLUME12_C05_LEDGER } from './data/volume12Content05Data';
import { buildDPanelState, PANEL_NOW } from './testHelpers/volume12TerminalPanelFixture';
import type { GameState, Volume12C06ModuleKey } from './types';

const ROOT = process.cwd();
const FROZEN_DIR = path.join(ROOT, 'docs', 'design', 'volume12', 'content06', 'frozen');
const BASE_NOW = PANEL_NOW + 60_000;

function installMockLocalStorage() {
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
    key(idx: number) {
      return Array.from(store.keys())[idx] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  const prev = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = mockStorage;
  return {
    store,
    restore() {
      setActiveSlotSession(null);
      if (prev === undefined) {
        delete (globalThis as { localStorage?: unknown }).localStorage;
      } else {
        (globalThis as { localStorage?: unknown }).localStorage = prev;
      }
    },
  };
}

function createV12TrueEndingFixture(name = 'C06TrueEndPlayer', now = BASE_NOW): GameState {
  const st = buildDPanelState('D3').state as GameState;
  st.playerName = name;
  st.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const trig = triggerAltarFinalBattle(st, 'sages', PANEL_NOW + 1000);
  assert.equal(trig.ok, true, `triggerAltarFinalBattle failed: ${trig.message}`);
  for (const idx of [0, 1, 2, 3] as const) {
    const atkRes = attackAltarSourceNode(st, idx, 5e30, PANEL_NOW + 2000 + idx * 100);
    assert.equal(atkRes.ok, true, `attackAltarSourceNode(${idx}) failed: ${atkRes.message}`);
  }
  const bossId = 'v12_boss_plateau_consciousness';
  if (!st.defeatedBosses.includes(bossId)) st.defeatedBosses.push(bossId);
  st.codex = st.codex ?? { monsters: {}, items: {}, recipes: {} };
  st.codex.monsters[bossId] = Math.max(1, st.codex.monsters[bossId] ?? 0);
  st.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
  st.volume12!.altarFinalBattle.playerDeliveredFinalShatter = true;
  const endRes = resolveVolume12Ending(st, 'shatter_origin', PANEL_NOW + 8000);
  assert.equal(endRes.ok, true, `resolveVolume12Ending failed: ${endRes.message}`);
  if (!st.unlockedMaps.includes(V12_C06_LEGACY_COPPER_COFFIN_MAP_ID)) {
    st.unlockedMaps.push(V12_C06_LEGACY_COPPER_COFFIN_MAP_ID);
  }
  st.lastSavedAt = now;
  return st;
}

function createV12BadEndingFixture(name = 'C06BadEndPlayer', now = BASE_NOW): GameState {
  const st = buildDPanelState('D3').state as GameState;
  st.playerName = name;
  st.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  applyV12Corruption(st, 5000, VOLUME12_ALTAR_FINAL_MAP_ID, {
    isOffline: false,
    now: PANEL_NOW + 2000,
    sourceLabel: 'impl0_test',
  });
  assert.equal(st.volume12?.endingReached, 'corruption_ending');
  st.lastSavedAt = now;
  return st;
}

// ---------------------------------------------------------------------------
// 1. WP-02: Browser-safe Frozen Config Read Layer & SHA-256 Source Consistency
// ---------------------------------------------------------------------------
test('WP-02: Frozen config read layer is browser-safe, zero Node-fs/network deps, and matches all 39 SHA-256 hashes', () => {
  const srcText = fs.readFileSync(
    path.join(ROOT, 'src', 'game', 'data', 'volume12Content06FrozenData.ts'),
    'utf8'
  );
  assert.equal(srcText.includes('node:fs'), false);
  assert.equal(srcText.includes("from 'fs'"), false);
  assert.equal(srcText.includes('fetch('), false);
  assert.equal(srcText.includes('http://'), false);
  assert.equal(srcText.includes('https://'), false);

  const globalAuth = getV12C06GlobalAuthority();
  assert.equal(globalAuth.configVersion, V12_C06_FROZEN_CONFIG_VERSION);
  assert.equal(globalAuth.freezeStatus, 'FROZEN_APPROVED');
  assert.equal(globalAuth.globalEntryPrerequisite, 'v12_true_ending_shatter_origin');

  const maps = getV12C06MapRegistry();
  assert.equal(maps.totalC06Maps, 9);
  assert.equal(maps.maps.length, 9);
  assert.equal(maps.legacyCompatMapId, V12_C06_LEGACY_COPPER_COFFIN_MAP_ID);

  const dag = getV12C06AuthorityDependencyGraph();
  assert.equal(dag.dagVerification.acyclic, true);
  assert.equal(dag.dagVerification.purificationIndependentOfCoffin, true);
  assert.equal(dag.dagVerification.exQ08RequiresExQ04ExQ05ExQ06ViaExQ07, true);

  const cert = getV12C06PurificationZoneCertConfig();
  assert.equal(cert.independentOfCopperCoffin, true);
  assert.equal(cert.separatedAuthorityFlags.length, 4);

  const rew = getV12C06UnifiedRewardRegistry();
  assert.equal(rew.finalTotalRows, 176);
  assert.equal(rew.oneTimeRowCount, 136);
  assert.equal(rew.repeatRowCount, 40);
  assert.equal(rew.c06OneTimeTotalPoints, 100000);
  assert.equal(rew.c06OneTimeTotalUnits, 1000000);
  assert.equal(rew.repeatExploreFirstSourceIds.length, 16);
  assert.equal(VOLUME12_C05_LEDGER.length, 157);

  const mats = getV12C06MaterialRegistry();
  assert.equal(mats.newMaterialsCount, 5);
  assert.equal(mats.newMaterialIds.length, 5);

  const coffin = getV12C06CopperCoffinConfig();
  assert.equal(coffin.canonicalBossId, V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID);
  assert.equal(coffin.tiers.length, 4);
  assert.equal(coffin.allFourTiersOnlineOnly, true);
  assert.equal(coffin.forbidFifthTier, true);

  const gear = getV12C06TerminalEquipmentConfig();
  assert.equal(gear.piecesCount, 6);
  assert.equal(gear.pieces.length, 6);

  const pills = getV12C06BeyondPillConfig();
  assert.equal(pills.totalCap, 510);
  assert.equal(pills.preservedProductionPillIds.length, 7);

  const saveAuth = getV12C06SaveAuthorityConfig();
  assert.equal(saveAuth.modSchemaVersion, 9);
  assert.equal(saveAuth.saveSlots, 6);
  assert.equal(saveAuth.exportPrefix, 'WDCS1');

  const manifest = getV12C06FrozenSourceManifest();
  assert.equal(manifest.totalFrozenConfigFiles, 40);
  assert.equal(manifest.sha256Manifest.length, 39);
  for (const entry of manifest.sha256Manifest) {
    const buf = fs.readFileSync(path.join(FROZEN_DIR, entry.file));
    const hash = crypto.createHash('sha256').update(buf).digest('hex');
    assert.equal(buf.length, entry.bytes, `Byte mismatch: ${entry.file}`);
    assert.equal(hash, entry.sha256, `SHA-256 mismatch: ${entry.file}`);
  }
});

// ---------------------------------------------------------------------------
// 2. WP-03 & WP-04: Default State, Schema 9, Legacy Migration & 10x Idempotency
// ---------------------------------------------------------------------------
test('WP-03/04: New save & legacy saves normalize safely with zero rewards and 12x idempotency', () => {
  assert.equal(REALMS.length, 30);

  const fresh = createInitialGameState('FreshPlayer', { now: BASE_NOW });
  assert.equal(fresh.modConfig.installedMods.perfect_zhetian.schemaVersion, 9);
  assert.equal(hasVerifiedV12C06TrueEndingEligibility(fresh).eligible, false);

  const defC06 = createDefaultV12C06State();
  assert.equal(defC06.configVersion, V12_C06_FROZEN_CONFIG_VERSION);
  assert.deepEqual(defC06.unlockedMaps, []);
  for (const z of V12_C06_PURIFICATION_ZONE_IDS) {
    assert.deepEqual(defC06.zoneAuth[z], {
      zoneAccess: false,
      zoneCombat: false,
      purificationIdleCert: false,
      bossDefeatedRecord: false,
    });
  }
  assert.equal(defC06.purificationIdle.activeMapId, null);
  assert.equal(defC06.purificationIdle.remainderNum, 0);
  assert.deepEqual(defC06.threeEraProofs, {
    past: false,
    present: false,
    future: false,
    convergence: false,
  });
  assert.equal(defC06.copperCoffin.highestClearedTier, 0);
  assert.equal(defC06.copperCoffin.lastVictoryTier, null);
  assert.equal(defC06.copperCoffin.sharedRespawnUntil, null);
  assert.deepEqual(defC06.claimedC06OnceRewardIds, []);
  assert.deepEqual(defC06.paidV12BaseAchievementIds, []);

  // Legacy V12 True Ending save MISSING `volume12.c06` entirely
  const legacyTrueEnd = createV12TrueEndingFixture('LegacyShatter');
  delete legacyTrueEnd.volume12!.c06;
  legacyTrueEnd.beyondDaoBonuses.atkPct = 0.12;
  legacyTrueEnd.beyondDaoBonuses.critDmgPct = 0.05;
  legacyTrueEnd.bossRespawns[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] = BASE_NOW + 1800_000;
  const origCopper = legacyTrueEnd.copper;

  const rawJson = serializeGameStateToJson(legacyTrueEnd);
  const firstPass = inspectRawSavePayload(rawJson, BASE_NOW);
  assert.equal(firstPass.ok, true);
  assert.ok(firstPass.state?.volume12?.c06);
  assert.equal(firstPass.state!.volume12!.endingReached, 'shatter_origin');
  assert.equal(firstPass.state!.copper, origCopper);
  assert.equal(firstPass.state!.beyondDaoBonuses.atkPct, 0.12);
  assert.equal(firstPass.state!.volume12!.c06!.beyondPillConsumed.pill_beyond_atk, 12);
  assert.equal(firstPass.state!.volume12!.c06!.beyondPillConsumed.pill_beyond_critdmg, 5);
  assert.equal(firstPass.state!.volume12!.c06!.copperCoffin.sharedRespawnUntil, BASE_NOW + 1800_000);

  // Repeat normalization 12 times => strictly idempotent
  let prevSnap = JSON.stringify(firstPass.state!.volume12!.c06);
  let curState = firstPass.state!;
  for (let i = 0; i < 12; i++) {
    const res = inspectRawSavePayload(serializeGameStateToJson(curState), BASE_NOW);
    assert.equal(res.ok, true);
    curState = res.state!;
    const curSnap = JSON.stringify(curState.volume12!.c06);
    assert.equal(curSnap, prevSnap, `Normalization drifted on pass #${i + 1}`);
    prevSnap = curSnap;
  }
});

// ---------------------------------------------------------------------------
// 3. WP-05 & WP-06: Unified Permission Resolver & Immutable Module Wiring
// ---------------------------------------------------------------------------
test('WP-05/06: Unified permission resolver is fail-closed for all 11 unwired modules and respects endings', () => {
  assert.equal(Object.isFrozen(V12_C06_MODULE_WIRING), true);
  assert.equal(V12_C06_MODULE_WIRING.foundationAndSave, true);
  const allModules = Object.keys(V12_C06_MODULE_WIRING) as Volume12C06ModuleKey[];
  assert.equal(allModules.length, 12);
  for (const mod of allModules) {
    if (mod !== 'foundationAndSave') {
      assert.equal(V12_C06_MODULE_WIRING[mod], false, `Module ${mod} must be unwired in IMPL-0`);
    }
  }

  // Legitimate shatter_origin player
  const trueEnd = createV12TrueEndingFixture('TrueEndAuth');
  const fPerm = resolveV12C06ModuleAccess(trueEnd, 'foundationAndSave');
  assert.equal(fPerm.hasC06StoryEligibility, true);
  assert.equal(fPerm.moduleWired, true);
  assert.equal(fPerm.operationAllowed, true);
  assert.equal(fPerm.settlementAllowed, false);

  for (const mod of allModules.filter((m) => m !== 'foundationAndSave')) {
    const p = resolveV12C06ModuleAccess(trueEnd, mod);
    assert.equal(p.hasC06StoryEligibility, true);
    assert.equal(p.moduleWired, false);
    assert.equal(p.operationAllowed, false);
    assert.equal(p.settlementAllowed, false);
    assert.equal(p.denialCode, 'MODULE_NOT_WIRED');
  }

  // seal_darkness player => NO C06 eligibility
  const sealState = createV12TrueEndingFixture('SealPlayer');
  sealState.volume12!.endingReached = 'seal_darkness';
  sealState.lore.plotFlags = sealState.lore.plotFlags.filter((f) => f !== 'flag_v12_ending_shatter_origin');
  assert.equal(hasVerifiedV12C06TrueEndingEligibility(sealState).eligible, false);
  assert.equal(resolveV12C06ModuleAccess(sealState, 'mapAndStory').hasC06StoryEligibility, false);

  // Bad ending player => read-only & no eligibility
  const badState = createV12BadEndingFixture('BadEndPlayer');
  const badPerm = resolveV12C06ModuleAccess(badState, 'foundationAndSave');
  assert.equal(badPerm.isReadOnly, true);
  assert.equal(badPerm.hasC06StoryEligibility, false);
  assert.equal(badPerm.operationAllowed, false);
  assert.equal(badPerm.denialCode, 'READ_ONLY_BAD_ENDING');

  // Forged isolated map unlock / achievement / highestClearedTier MUST NOT grant eligibility
  const forged = createInitialGameState('ForgedPlayer', { now: BASE_NOW });
  forged.modConfig.installedMods.perfect_zhetian.enabled = true;
  forged.unlockedMaps.push(V12_C06_LEGACY_COPPER_COFFIN_MAP_ID);
  forged.achievements.push('ach_v12_true_ending_shatter_origin');
  assert.equal(hasVerifiedV12C06TrueEndingEligibility(forged).eligible, false);
});

// ---------------------------------------------------------------------------
// 4. WP-07 & WP-08: Legacy Copper Coffin Online/Offline Interception & Migration
// ---------------------------------------------------------------------------
test('WP-07/08: Legacy Copper Coffin is safely blocked online & offline and migrated without side effects', () => {
  const st = createV12TrueEndingFixture('CopperCoffinPlayer');
  const coffinBoss = MONSTERS[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID];
  assert.ok(coffinBoss, 'Canonical Copper Coffin boss entity must remain registered');
  assert.ok(MAPS[V12_C06_LEGACY_COPPER_COFFIN_MAP_ID], 'Legacy Copper Coffin map must remain registered');
  assert.equal(isLegacyCopperCoffinTarget(V12_C06_LEGACY_COPPER_COFFIN_MAP_ID, null, null), true);
  assert.equal(isLegacyCopperCoffinTarget(null, V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID, null), true);

  // Hold a legacy copper coffin weapon & respawn deadline
  st.inventory.push({
    uid: 'legacy_cc_wpn_1',
    itemId: 'eq_mod_three_era_copper_coffin',
    quantity: 1,
    enhanceLevel: 12,
    rarity: 'primordial',
    locked: true,
  });
  const respawnDeadline = BASE_NOW + 3600_000;
  st.bossRespawns[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] = respawnDeadline;

  // 1) checkBossAvailability blocks with clear C06-not-open reason WITHOUT revoking true ending
  const avail = checkBossAvailability(st, coffinBoss, BASE_NOW);
  assert.equal(avail.available, false);
  assert.ok(avail.reason?.includes('C06铜棺系统尚未开放'));
  assert.equal(resolveV12C06CopperCoffinChallengeAccess(st).hasTrueEndingEligibility, true);
  assert.equal(checkV12CopperCoffinLordUnlock(st).unlockedViaV12TrueEnding, true);

  // 2) startCombat blocks both via legacy map and direct boss ID
  const startRes = startCombatActivity(
    st,
    V12_C06_LEGACY_COPPER_COFFIN_MAP_ID,
    V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
    true,
    BASE_NOW
  );
  assert.equal(startRes.ok, false);
  assert.ok(startRes.reason?.includes('C06铜棺系统尚未开放'));

  // 3) getBossSourcesForCategory excludes special_boss_copper_coffin_lord while unwired
  const beyondSources = getBreakthroughBossSourcesForCategory(st, 'beyond_jidao');
  assert.equal(
    beyondSources.some((s) => s.bossId === V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID),
    false
  );

  // 4) Active online combat / auto-continue tickCombat safely stops with zero rewards
  const copperBefore = st.copper;
  const xpBefore = st.xp;
  st.activity = {
    type: 'combat',
    mapId: V12_C06_LEGACY_COPPER_COFFIN_MAP_ID,
    monsterId: V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
    targetTier: 'boss',
    autoContinue: true,
  };
  st.combat.activeMonsterId = V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID;
  st.combat.monsterHp = 1;
  st.combat.monsterMaxHp = 100;
  const tickRes = tickCombat(st, 5, () => 0.5, BASE_NOW);
  assert.equal(tickRes.killed, false);
  assert.equal(st.activity.type, 'idle');
  assert.equal(st.combat.activeMonsterId, null);
  assert.equal(st.copper, copperBefore);
  assert.equal(st.xp, xpBefore);

  // 5) Offline settlement (>24h span!) intercepts BEFORE reward calculation
  st.activity = {
    type: 'combat',
    mapId: V12_C06_LEGACY_COPPER_COFFIN_MAP_ID,
    monsterId: V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
    targetTier: 'boss',
    autoContinue: true,
  };
  st.combat.activeMonsterId = V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID;
  st.lastSavedAt = BASE_NOW - 100_000 * 1000; // >24h offline
  const offRep = calculateAndApplyOfflineProgress(st, 100_000, {
    now: BASE_NOW,
    rng: () => 0.5,
  });
  assert.ok(offRep);
  assert.equal(offRep!.kills, 0);
  assert.equal(offRep!.xpGained, 0);
  assert.equal(offRep!.copperGained, 0);
  assert.equal(offRep!.cultivationGained, 0);
  assert.equal(Object.keys(offRep!.itemsGained ?? {}).length, 0);
  assert.equal(offRep!.retreatedSafely, true);
  assert.ok(offRep!.retreatReason?.includes('C06铜棺系统尚未开放'));
  assert.equal(st.activity.type, 'idle');
  assert.equal(st.combat.activeMonsterId, null);
  // Legacy weapon & respawn deadline strictly preserved!
  assert.equal(
    st.inventory.some((i) => i.uid === 'legacy_cc_wpn_1' && i.enhanceLevel === 12),
    true
  );
  assert.equal(st.bossRespawns[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID], respawnDeadline);

  // 6) Repeat migration is idempotent & does NOT clear unrelated activities
  assert.equal(sanitizeLegacyCopperCoffinActivity(st).stopped, false);
  st.activity = { type: 'cultivating', mode: 'mortalMeditation' };
  assert.equal(sanitizeLegacyCopperCoffinActivity(st).stopped, false);
  assert.equal(st.activity.type, 'cultivating');
});

// ---------------------------------------------------------------------------
// 5. WP-11 & WP-12: Single Shared Respawn Authority & Beyond Pill Legacy Migration
// ---------------------------------------------------------------------------
test('WP-11/12: Beyond pill migration preserves over-cap bonuses without clawback & flags ambiguous decimals', () => {
  // Exact multiples + over-cap (120 > 100) + IEEE-754 float jitter (0.07000000000000001)
  const mig1 = deriveV12C06BeyondPillMigration({
    atkPct: 1.2,
    defPct: 0.07000000000000001,
    maxHpPct: 0.35,
    maxQiPct: 0,
    critDmgPct: 0.5,
    hitRatePct: 0.3,
    dodgeRatePct: 0.31,
  });
  assert.equal(mig1.meta.migratedFromBeyondDaoBonuses, true);
  assert.equal(mig1.meta.evidenceComplete, true);
  assert.equal(mig1.consumed.pill_beyond_atk, 120);
  assert.equal(mig1.consumed.pill_beyond_def, 7);
  assert.equal(mig1.consumed.pill_beyond_hp, 35);
  assert.equal(mig1.consumed.pill_beyond_critdmg, 50);
  assert.equal(mig1.consumed.pill_beyond_dodge, 31);
  assert.deepEqual(mig1.meta.overCapFields, ['pill_beyond_atk', 'pill_beyond_dodge']);

  // Ambiguous non-integer bonus (0.015) => marks incomplete evidence, conservative count
  const mig2 = deriveV12C06BeyondPillMigration({ atkPct: 0.015 });
  assert.equal(mig2.meta.evidenceComplete, false);
  assert.deepEqual(mig2.meta.incompleteFields, ['pill_beyond_atk']);
  assert.equal(mig2.consumed.pill_beyond_atk, 2);

  // Single respawn authority projection
  assert.equal(
    resolveV12C06CopperCoffinSharedRespawnUntil({
      [V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID]: BASE_NOW + 5400_000,
    }),
    BASE_NOW + 5400_000
  );
  assert.equal(
    resolveV12C06CopperCoffinSharedRespawnUntil({
      [V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID]: Number.NaN,
    }),
    null
  );
});

// ---------------------------------------------------------------------------
// 6. WP-14: Real 6-Slot Isolation & WDCS1 Export/Import Round-Trip
// ---------------------------------------------------------------------------
test('WP-14: Six save slots are strictly isolated and WDCS1 round-trip is idempotent', () => {
  const storageEnv = installMockLocalStorage();
  try {
    const slotIds: SaveSlotId[] = ['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5', 'slot_6'];

    // Slot 1: Legitimate True Ending
    const s1 = createV12TrueEndingFixture('Slot1TrueEnd', BASE_NOW);
    // Slot 2: Pre-V12
    const s2 = createInitialGameState('Slot2PreV12', { now: BASE_NOW });
    s2.realmIndex = 12;
    // Slot 3: Bad Ending
    const s3 = createV12BadEndingFixture('Slot3BadEnd', BASE_NOW);
    // Slot 4: Legacy Copper Coffin active combat + weapon + respawn
    const s4 = createV12TrueEndingFixture('Slot4LegacyCoffin', BASE_NOW);
    s4.activity = {
      type: 'combat',
      mapId: V12_C06_LEGACY_COPPER_COFFIN_MAP_ID,
      monsterId: V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
      targetTier: 'boss',
      autoContinue: true,
    };
    s4.combat.activeMonsterId = V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID;
    s4.bossRespawns[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] = BASE_NOW + 7200_000;
    // Slot 5: Legacy Beyond Pill bonuses (over-cap)
    const s5 = createV12TrueEndingFixture('Slot5LegacyPills', BASE_NOW);
    s5.beyondDaoBonuses.atkPct = 1.15;
    s5.beyondDaoBonuses.hitRatePct = 0.35;
    // Slot 6: Missing c06 field entirely
    const s6 = createV12TrueEndingFixture('Slot6MissingC06', BASE_NOW);
    delete s6.volume12!.c06;

    const fixtures = [s1, s2, s3, s4, s5, s6];
    for (let i = 0; i < 6; i++) {
      const slotId = slotIds[i];
      setActiveSlotSession({ slotId, expectedSaveId: fixtures[i].saveId, sessionEpoch: i + 1 });
      const saved = trySaveGameToSlot(slotId, fixtures[i], { now: BASE_NOW });
      assert.equal(saved.ok, true, `Failed saving ${slotId}`);
    }

    const l1 = loadSaveSlot('slot_1', BASE_NOW);
    const l2 = loadSaveSlot('slot_2', BASE_NOW);
    const l3 = loadSaveSlot('slot_3', BASE_NOW);
    const l4 = loadSaveSlot('slot_4', BASE_NOW);
    const l5 = loadSaveSlot('slot_5', BASE_NOW);
    const l6 = loadSaveSlot('slot_6', BASE_NOW);

    assert.equal(l1.ok, true);
    assert.equal(l2.ok, true);
    assert.equal(l3.ok, true);
    assert.equal(l4.ok, true);
    assert.equal(l5.ok, true);
    assert.equal(l6.ok, true);

    // Cross-slot isolation checks
    assert.equal(hasVerifiedV12C06TrueEndingEligibility(l1.state!).eligible, true);
    assert.equal(hasVerifiedV12C06TrueEndingEligibility(l2.state!).eligible, false);
    assert.equal(resolveV12C06ModuleAccess(l3.state!, 'foundationAndSave').isReadOnly, true);
    assert.equal(l4.state!.activity.type, 'idle');
    assert.equal(l4.state!.volume12!.c06!.copperCoffin.sharedRespawnUntil, BASE_NOW + 7200_000);
    assert.equal(l1.state!.volume12!.c06!.copperCoffin.sharedRespawnUntil, null);
    assert.equal(l5.state!.beyondDaoBonuses.atkPct, 1.15);
    assert.equal(l5.state!.volume12!.c06!.beyondPillConsumed.pill_beyond_atk, 115);
    assert.equal(l1.state!.volume12!.c06!.beyondPillConsumed.pill_beyond_atk, 0);
    assert.ok(l6.state!.volume12!.c06);

    // WDCS1 Export/Import round-trip & idempotency
    const wdcsToken = exportEncryptedSave(s4, BASE_NOW);
    assert.ok(wdcsToken.startsWith('WDCS1.'));
    const imp1 = importEncryptedSave(wdcsToken, BASE_NOW);
    assert.equal(imp1.ok, true);
    assert.equal(imp1.state!.activity.type, 'idle');
    assert.equal(imp1.state!.volume12!.c06!.copperCoffin.sharedRespawnUntil, BASE_NOW + 7200_000);
    const imp2 = importEncryptedSave(exportEncryptedSave(imp1.state!, BASE_NOW), BASE_NOW);
    assert.equal(imp2.ok, true);
    assert.deepEqual(imp2.state!.volume12!.c06, imp1.state!.volume12!.c06);
  } finally {
    storageEnv.restore();
  }
});

// ---------------------------------------------------------------------------
// 7. WP-15: Hostile Save Inputs & Boundary Fuzzing
// ---------------------------------------------------------------------------
test('WP-15: Hostile C06 payloads never crash, grant zero permissions/rewards, and preserve C05 state', () => {
  const hostileInputs: unknown[] = [
    undefined,
    null,
    'not-an-object',
    12345,
    [],
    {
      configVersion: 'hacked',
      moduleWiring: { copperCoffinChallenge: true, mapAndStory: true },
      unlockedMaps: ['unknown_map', ...V12_C06_MAP_IDS, V12_C06_MAP_IDS[0]],
      zoneAuth: {
        'EX-01': { zoneAccess: true, zoneCombat: true, purificationIdleCert: true, bossDefeatedRecord: true },
        'EX-99': { zoneAccess: true },
      },
      purificationIdle: {
        activeMapId: 'EX-01',
        startedAt: BASE_NOW + 999_999_999_999,
        lastWatermarkAt: -500,
        remainderNum: 99,
        lastSettlementBatchId: 'forged_batch',
        sessionVersion: Number.NaN,
      },
      threeEraProofs: { past: true, present: true, future: true, convergence: true },
      copperCoffin: {
        highestClearedTier: 5,
        tierFirstCleared: { 1: true, 2: true, 3: true, 4: true },
        lastVictoryTier: 4,
        sharedRespawnUntil: Number.POSITIVE_INFINITY,
      },
      beyondPillConsumed: {
        pill_beyond_atk: Number.NaN,
        pill_beyond_def: -10,
        pill_beyond_hp: Number.MAX_SAFE_INTEGER + 100,
        unknown_pill: 999,
      },
      claimedC06OnceRewardIds: ['fake_reward_1', 'c06_rew_coffin_tier_1_first'],
      paidV12BaseAchievementIds: ['fake_ach', 'ach_v12_three_channels_done', 'ach_v12_three_channels_done'],
    },
  ];

  for (const payload of hostileInputs) {
    const clean = sanitizeV12C06State(payload, { now: BASE_NOW });
    assert.equal(clean.configVersion, V12_C06_FROZEN_CONFIG_VERSION);
    assert.deepEqual(clean.unlockedMaps, []);
    assert.equal(clean.purificationIdle.activeMapId, null);
    assert.equal(clean.purificationIdle.startedAt, null);
    assert.equal(clean.purificationIdle.lastWatermarkAt, null);
    assert.ok(clean.purificationIdle.remainderNum >= 0 && clean.purificationIdle.remainderNum <= 59);
    assert.equal(clean.threeEraProofs.past, false);
    assert.equal(clean.threeEraProofs.convergence, false);
    assert.equal(clean.copperCoffin.highestClearedTier, 0);
    assert.equal(clean.copperCoffin.tierFirstCleared[1], false);
    assert.equal(clean.copperCoffin.sharedRespawnUntil, null);
    assert.deepEqual(clean.claimedC06OnceRewardIds, []);
    for (const pillId of V12_C06_BEYOND_PILL_IDS) {
      assert.ok(Number.isSafeInteger(clean.beyondPillConsumed[pillId]) && clean.beyondPillConsumed[pillId] >= 0);
    }
  }

  // Hostile C06 inside a valid C05 save MUST NOT reset Volume12/C05 state
  const st = createV12TrueEndingFixture('HostileInsideValidC05');
  (st.volume12 as unknown as { c06: unknown }).c06 = hostileInputs[5];
  reconcileV12C06SaveNormalization(st, BASE_NOW);
  assert.equal(st.volume12!.endingReached, 'shatter_origin');
  assert.equal(st.volume12!.daoTraceInsight, 150);
  assert.deepEqual(st.volume12!.c06!.paidV12BaseAchievementIds, ['ach_v12_three_channels_done']);
  assert.equal(V12_C06_MODULE_WIRING.copperCoffinChallenge, false);
});

// ---------------------------------------------------------------------------
// 8. Git Protection Baseline Verification
// ---------------------------------------------------------------------------
test('Git baseline: main untouched & frozen/upstream design assets remain read-only', () => {
  const mainSha = execFileSync('git', ['rev-parse', 'main'], { cwd: ROOT, encoding: 'utf8' }).trim();
  assert.equal(mainSha, 'c795116671eca35e4986c8c38813f89dac7d8079');
  const frozenDiff = execFileSync(
    'git',
    ['diff', '--name-only', '69d2de9ade3744435ea3dcefaf379922008c3139', '--', 'docs/design/volume12/'],
    { cwd: ROOT, encoding: 'utf8' }
  ).trim();
  assert.equal(frozenDiff, '');
});
