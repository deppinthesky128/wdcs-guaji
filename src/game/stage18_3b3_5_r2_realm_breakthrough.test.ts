import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, mock, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ENDGAME_TIER_BOSS_IDS, SPECIAL_PET_XP_REWARDS } from './data/endgameBossData';
import { VOLUME11_MONSTERS } from './data/aboveHeavensWorldData';
import { ITEMS } from './data/items';
import { MAPS, MONSTERS } from './data/maps';
import { REALMS } from './data/realms';
import { CRAFTING_RECIPES, GATHERING_ACTIONS } from './data/skills';
import { TALENTS, TALENT_LIST } from './data/talentsData';
import { TECHNIQUES } from './data/techniques';
import { HISTORICAL_CLUES, LEGEND_CHARACTERS } from './data/worldLore';
import {
  createSeededRng,
  getAllocatedBaseAttrPoints,
  getLegalCumulativeAttrBudget,
  runStage18_3b1_V2RealProgression,
} from './stage18_3b1_v2_runner';
import {
  claimCharacterInheritance,
  completeCharacterProjection,
  interactWithCharacter,
  syncAllWorldLore,
  toggleModPack,
} from './systems/characterAppearanceSystem';
import {
  checkBossAvailability,
  getEffectiveRespawnSec,
  startCombatActivity,
  tickCombat,
} from './systems/combatSystem';
import {
  advanceGame,
  startCraftingActivity,
  startCultivatingActivity,
  startGatheringActivity,
  startImmortalBranchTraining,
} from './systems/engine';
import { advanceImmortalKingReveal, getVolume6CompletionChecklist } from './systems/exoticRealmSystem';
import { discoverHistoricalClue } from './systems/historicalClueSystem';
import { runVolume8Diagnostics } from './systems/immortalDomainSystem';
import { addItemToInventory, equipInventoryItem, getItemCount } from './systems/inventorySystem';
import {
  getDisplayMonster,
  getModToggleLockStatus,
  isModEnabled,
  MOD_TOGGLE_REALM_LOCK_CONFIG,
} from './systems/modSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import {
  getPetCumulativeXpBigInt,
  getPetXpBigInt,
  resolvePetXpReward,
  xpBetweenPetLevelsBigInt,
} from './systems/petXpSystem';
import {
  buyFromNpcShop,
  getPlayerPetMaxLevel,
  setActivePet,
  syncUnlockedMaps,
} from './systems/questSystem';
import {
  allocateAttributePoint,
  attemptRealmBreakthrough,
  checkBreakthroughRequirements,
  toggleTechniqueEquip,
  upgradeTechniqueLevel,
} from './systems/realmSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  loadGameFromStorage,
  parseSaveJson,
  saveGameToStorage,
  serializeGameStateToJson,
} from './systems/saveSystem';
import { decryptSavePayload, encryptSavePayload } from './systems/saveCrypto';
import { runVolume9Diagnostics } from './systems/seaVoyageSystem';
import { computeDerivedStats, computePetBonuses, getUnlockedTechniqueSlots } from './systems/statsSystem';
import { comprehendTalent, countOwnedTalentsByTier, unlockTalent } from './systems/talentsSystem';
import { checkKunpengNextStage } from './systems/tenFiendsSystem';
import { PETS } from './data/techniques';
import { runVolume10Diagnostics } from './systems/ultimateAncientLandSystem';
import { ALL_BOSS_CATEGORIES } from './systems/bossCategorySystem';
import { BaseAttributes, BossCategory, GameState, SkillId } from './types';

import { HISTORICAL_STAGE18_3_RULE_VERSION } from './stage18_3_historical_rule_adapter';
import { cleanupIsolatedReportDir, createIsolatedReportDir } from './testReportIsolation';

const REPORT_DIR = createIsolatedReportDir('stage18_3b3_5_r2');

interface R2KillLedgerRow {
  event_id: string;
  realm_before: number;
  boss_id: string;
  boss_category: BossCategory;
  kill_index: number;
  kill_source: 'ONLINE' | 'OFFLINE';
  boss_respawn_state: string;
  category_kills_before: number;
  category_kills_after: number;
  player_state_hash: string;
  legitimate_kill: boolean;
}

const r2KillLedgerRows: R2KillLedgerRow[] = [];

function hashCoreState(state: GameState): string {
  const payload = {
    realmIndex: state.realmIndex,
    level: state.level,
    bossCategoryKills: state.bossCategoryKills,
    petLevel: state.pets.activePetId ? state.pets.owned[state.pets.activePetId]?.level ?? 0 : 0,
    petXp: state.pets.activePetId
      ? getPetXpBigInt(state.pets.owned[state.pets.activePetId]).toString(10)
      : '0',
    totalKills: state.statsTracker.totalKills,
  };
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 16);
}

function buildReadyPreR29State(
  kills: Record<'xianzun' | 'xianwang' | 'quasidi', number>,
  options?: { modEnabled?: boolean }
): GameState {
  const state = createInitialGameState('R2BoundaryTester', { now: 1_700_000_000_000 });
  if (options?.modEnabled) {
    toggleModPack(state, 'perfect_zhetian', true);
  }
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 28;
  state.level = 3_000_000;
  state.cultivationXp = REALMS[29].breakthroughReq.cultivationXp * 2;
  state.baseAttributes = {
    strength: 2e7,
    agility: 2e7,
    constitution: 2e7,
    boneRoot: 2e7,
    comprehension: 2e7,
  };
  for (const skId of Object.keys(state.skills) as SkillId[]) {
    state.skills[skId].level = 99;
  }
  for (const reqItem of REALMS[29].breakthroughReq.requiredItems ?? []) {
    addItemToInventory(state, reqItem.itemId, reqItem.count);
  }
  for (const bId of [
    'anlan_projection',
    'dark_quasi_emperor_echo',
    'corpse_emperor_remnant',
    ...ENDGAME_TIER_BOSS_IDS.xianzun,
    ...ENDGAME_TIER_BOSS_IDS.xianwang,
    ...ENDGAME_TIER_BOSS_IDS.quasidi,
  ]) {
    if (!state.defeatedBosses.includes(bId)) state.defeatedBosses.push(bId);
  }
  for (const tid of Object.keys(TECHNIQUES).slice(0, 5)) {
    state.techniques[tid] = { id: tid, level: 90, proficiency: 0, equipped: false };
  }
  state.bossCategoryKills = {
    zhenxian: 0,
    jinxian: 0,
    taiyi: 0,
    daluo: 0,
    xianzun: kills.xianzun,
    xianwang: kills.xianwang,
    quasidi: kills.quasidi,
    xiandi: 0,
    jidao: 0,
    beyond_jidao: 0,
  };
  // Unlock 10 EX+++ talents directly aligned with existing engine.test.ts R29 harness
  const vanillaEx3 = TALENT_LIST.filter((t) => !t.modId && t.tier === 'EX+++').slice(0, 10);
  for (const t of vanillaEx3) {
    unlockTalent(state, t.id);
    if (state.talents.entries[t.id]) {
      state.talents.entries[t.id].comprehension = 100;
    }
  }
  // Unlock UEX talent (or satisfy gate when quasidi >= 100)
  const uexRes = unlockTalent(state, 'tal_base_uex_primordial_origin');
  if (!uexRes.ok) {
    // Keep other non-kill gates complete in case kills.quasidi < 100 so boundary checks isolate REALMS[29] kill gates
    state.talents.entries.tal_base_uex_primordial_origin = {
      id: 'tal_base_uex_primordial_origin',
      unlocked: true,
      active: true,
      comprehension: 100,
      unlockedAt: 1_700_000_000_000,
    };
  }
  if (options?.modEnabled && state.modConfig?.installedMods.perfect_zhetian) {
    state.modConfig.installedMods.perfect_zhetian.realmFreeze = {
      status: 'frozen_enabled',
      frozenAtRealmIndex: 23,
      frozenAtTimestamp: 1_700_000_000_000,
    };
  }
  return state;
}

function allocateAllOfficially(state: GameState): void {
  const toSpend = Math.max(0, Math.floor(state.unspentAttrPoints));
  if (toSpend <= 0) return;
  const keys: (keyof BaseAttributes)[] = ['strength', 'constitution', 'agility', 'boneRoot', 'comprehension'];
  const perKey = Math.floor(toSpend / 5);
  let rem = toSpend - perKey * 5;
  for (const k of keys) {
    const amt = perKey + (rem > 0 ? 1 : 0);
    if (rem > 0) rem -= 1;
    if (amt > 0) allocateAttributePoint(state, k, amt);
  }
}

function equipBestGear(state: GameState): void {
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of [...state.inventory]) {
      const def = ITEMS[item.itemId];
      if (!def || def.category !== 'equipment' || !def.slot || (def.reqRealmIndex ?? 0) > state.realmIndex) continue;
      const slots = def.slot.startsWith('ring')
        ? (['ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6'] as const)
        : [def.slot];
      const score = (id: string) => {
        const b = ITEMS[id]?.baseStats;
        return (b?.atk ?? 0) * 3.5 + (b?.def ?? 0) * 2.2 + (b?.maxHp ?? 0) * 0.25;
      };
      for (const sl of slots) {
        if (sl.startsWith('ring')) {
          const idx = Number(sl.slice(4));
          if (idx === 3 && state.realmIndex < 14) continue;
          if (idx === 4 && state.realmIndex < 16) continue;
          if (idx === 5 && state.realmIndex < 21) continue;
          if (idx === 6 && state.realmIndex < 25) continue;
        }
        const eq = state.equipment[sl];
        if (!eq || score(item.itemId) > score(eq.itemId)) {
          if (equipInventoryItem(state, item.uid).ok) {
            changed = true;
            break;
          }
        }
      }
    }
  }
}

function writeLedgerCsv(): void {
  if (r2KillLedgerRows.length === 0) return;
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const headers: (keyof R2KillLedgerRow)[] = [
    'event_id',
    'realm_before',
    'boss_id',
    'boss_category',
    'kill_index',
    'kill_source',
    'boss_respawn_state',
    'category_kills_before',
    'category_kills_after',
    'player_state_hash',
    'legitimate_kill',
  ];
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  const csv =
    [headers.join(','), ...r2KillLedgerRows.map((r) => headers.map((h) => esc(r[h])).join(','))].join(
      '\n'
    ) + '\n';
  fs.writeFileSync(path.join(REPORT_DIR, 'STAGE18_3B3_5_R2_REAL_KILL_LEDGER.csv'), csv, 'utf8');
}

after(() => {
  writeLedgerCsv();
  cleanupIsolatedReportDir(REPORT_DIR);
});

// ============================================================================
// TEST 1: Scope & Definition Verification (R00..R22 untouched, R23..R28 = 99, R29 = 999x3)
// ============================================================================
test('B35-R2-01: Verify R29 requiredBossCategoryKills updated cleanly to 999, R23..R28 mapped to 99, and R00..R22 & frozen constants remain untouched', () => {
  const r29 = REALMS[29];
  assert.equal(r29.id, 'ascend_immortal_emperor');
  assert.deepEqual(r29.breakthroughReq.requiredBossCategoryKills, {
    xianzun: 999,
    xianwang: 999,
    quasidi: 999,
  });

  // Realms R00..R22 must NOT add Stage 18.7 99-kill category requirement
  for (let i = 0; i <= 22; i++) {
    assert.equal(
      REALMS[i].breakthroughReq.requiredBossCategoryKills,
      undefined,
      `Realm R${i} must not define requiredBossCategoryKills`
    );
  }

  // Realms R23..R28 must require exact 99 kills of their preceding realm's boss category while keeping all existing reqs
  const expectedR23ToR28: Array<[number, BossCategory, string | undefined]> = [
    [23, 'zhenxian', undefined],
    [24, 'jinxian', 'anlan_projection'],
    [25, 'taiyi', undefined],
    [26, 'daluo', 'forbidden_zone_shadow'],
    [27, 'xianzun', 'sea_king_remnant'],
    [28, 'xianwang', 'dark_quasi_emperor_echo'],
  ];
  for (const [realmIdx, cat, expectedTrialBossId] of expectedR23ToR28) {
    const req = REALMS[realmIdx].breakthroughReq;
    assert.deepEqual(
      req.requiredBossCategoryKills,
      { [cat]: 99 },
      `Realm R${realmIdx} must require ${cat}: 99`
    );
    assert.ok(req.cultivationXp > 0, `Realm R${realmIdx} keeps cultivationXp requirement`);
    assert.ok((req.requiredItems?.length ?? 0) >= 1, `Realm R${realmIdx} keeps pill requirement`);
    assert.equal(req.trialBossId, expectedTrialBossId, `Realm R${realmIdx} keeps trialBossId`);
  }
  assert.deepEqual(REALMS[24].breakthroughReq.requiredSkills, { woodcutting: 75, hunting: 75, mining: 75 });
  assert.deepEqual(REALMS[26].breakthroughReq.requiredSkills, { mining: 85, woodcutting: 85, herbalism: 85, hunting: 85, fishing: 85 });
  assert.deepEqual(REALMS[27].breakthroughReq.requiredSkills, { mining: 90, woodcutting: 90, herbalism: 90, hunting: 90, fishing: 90 });
  assert.deepEqual(REALMS[28].breakthroughReq.requiredSkills, { mining: 95, woodcutting: 95, herbalism: 95, hunting: 95, fishing: 95 });

  // R29 other breakthrough fields remain strictly frozen
  assert.equal(r29.breakthroughReq.cultivationXp, 1_000_000_000_000_000_000);
  assert.deepEqual(r29.breakthroughReq.requiredItems, [{ itemId: 'pill_immortal_emperor', count: 1 }]);
  assert.equal(r29.breakthroughReq.requireAllGatheringMax, true);
  assert.equal(r29.breakthroughReq.requireAllCombatAndImmortalSkillsMax, true);
  assert.equal(r29.breakthroughReq.minEx3Talents, 10);
  assert.equal(r29.breakthroughReq.minUexTalents, 1);
  assert.equal(r29.breakthroughReq.trialBossId, 'corpse_emperor_remnant');

  // Crafting recipe for pill_immortal_emperor still keeps its 99,999 material requirement
  const emperorPillRecipe = CRAFTING_RECIPES.find((r) => r.outputItemId === 'pill_immortal_emperor');
  assert.ok(emperorPillRecipe);
  assert.equal(
    emperorPillRecipe.ingredients.filter((it) => it.count === 99999).length,
    3,
    'Crafting recipe material counts remain 99,999 untouched'
  );

  // Pet XP rewards & V11 HP constants untouched
  assert.equal(SPECIAL_PET_XP_REWARDS.special_boss_copper_coffin_lord, '125000000000000000000');
  assert.equal(VOLUME11_MONSTERS.v11_boss_source_reflection.hp, 1e15);
  assert.equal(VOLUME11_MONSTERS.v11_boss_beginningless_shadow.hp, 5e15);
});

// ============================================================================
// TEST 2: Boundary, Independent Category Conditions & Official attemptRealmBreakthrough (Section 5)
// ============================================================================
test('B35-R2-02: Boundary thresholds (0,1,998,999,1000), independent 3-tier checks & official attemptRealmBreakthrough gates', () => {
  const boundaries = [
    { count: 0, expectMet: false },
    { count: 1, expectMet: false },
    { count: 998, expectMet: false },
    { count: 999, expectMet: true },
    { count: 1000, expectMet: true },
  ];
  const labelMap: Record<'xianzun' | 'xianwang' | 'quasidi', string> = {
    xianzun: '诛灭仙尊级首领',
    xianwang: '诛灭仙王级首领',
    quasidi: '诛灭准仙帝级首领',
  };

  for (const cat of ['xianzun', 'xianwang', 'quasidi'] as const) {
    for (const { count, expectMet } of boundaries) {
      const kills = { xianzun: 999, xianwang: 999, quasidi: 999, [cat]: count };
      const st = buildReadyPreR29State(kills);
      const chk = checkBreakthroughRequirements(st);
      const item = chk.checks.find((c) => c.label === labelMap[cat]);
      assert.ok(item, `Missing check item for ${cat}`);
      assert.equal(item.met, expectMet, `${cat}=${count} expected met=${expectMet}, got ${item.met}`);
      assert.equal(chk.canBreakthrough, expectMet);
    }
  }

  // Independent matrix: cannot pool total >= 999 across categories
  const indieCases: Array<{
    kills: Record<'xianzun' | 'xianwang' | 'quasidi', number>;
    expectPass: boolean;
  }> = [
    { kills: { xianzun: 999, xianwang: 998, quasidi: 999 }, expectPass: false },
    { kills: { xianzun: 999, xianwang: 999, quasidi: 998 }, expectPass: false },
    { kills: { xianzun: 998, xianwang: 999, quasidi: 999 }, expectPass: false },
    { kills: { xianzun: 3000, xianwang: 0, quasidi: 0 }, expectPass: false },
    { kills: { xianzun: 999, xianwang: 999, quasidi: 999 }, expectPass: true },
    { kills: { xianzun: 1000, xianwang: 1000, quasidi: 1000 }, expectPass: true },
  ];
  for (const tc of indieCases) {
    const st = buildReadyPreR29State(tc.kills);
    const chk = checkBreakthroughRequirements(st);
    assert.equal(
      chk.canBreakthrough,
      tc.expectPass,
      `Independent case ${JSON.stringify(tc.kills)} failed`
    );
  }

  // 5.3 Official entry: unmet other requirement still rejects & consumes zero resources
  const missingCult = buildReadyPreR29State({ xianzun: 999, xianwang: 999, quasidi: 999 });
  missingCult.cultivationXp = 100;
  const pillBefore = getItemCount(missingCult, 'pill_immortal_emperor');
  const failBr = attemptRealmBreakthrough(missingCult);
  assert.equal(failBr.ok, false);
  assert.equal(missingCult.realmIndex, 28);
  assert.equal(missingCult.cultivationXp, 100);
  assert.equal(getItemCount(missingCult, 'pill_immortal_emperor'), pillBefore);

  // 5.3 Official entry: all requirements + 999x3 passes cleanly & Mod freeze remains intact
  const passState = buildReadyPreR29State({ xianzun: 999, xianwang: 999, quasidi: 999 }, { modEnabled: true });
  const xpBefore = passState.cultivationXp;
  const unspentBefore = passState.unspentAttrPoints;
  const brRes = attemptRealmBreakthrough(passState);
  assert.equal(brRes.ok, true, brRes.reason);
  assert.equal(passState.realmIndex, 29);
  assert.equal(passState.cultivationXp, xpBefore - REALMS[29].breakthroughReq.cultivationXp);
  assert.equal(getItemCount(passState, 'pill_immortal_emperor'), 0);
  assert.ok(passState.unspentAttrPoints >= unspentBefore + REALMS[29].bonuses.attrPoints);
  assert.equal(getModToggleLockStatus(passState, 'perfect_zhetian', false).locked, true);
  assert.equal(MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex, 22);

  // 5.3 Calling attemptRealmBreakthrough repeatedly at R29 fails without double reward or corruption
  const xpAfterFirst = passState.cultivationXp;
  const ptsAfterFirst = passState.unspentAttrPoints;
  const dupBr = attemptRealmBreakthrough(passState);
  assert.equal(dupBr.ok, false);
  assert.equal(passState.realmIndex, 29);
  assert.equal(passState.cultivationXp, xpAfterFirst);
  assert.equal(passState.unspentAttrPoints, ptsAfterFirst);
});

// ============================================================================
// TEST 3: Save Compatibility & Round-Trip (Section 6)
// ============================================================================
test('B35-R2-03: Old/new save compatibility (<999, 998/999/1000/99998/99999/100000, already-R29, JSON/WDCS1/localStorage)', () => {
  // Mock localStorage cleanly for Node test runtime
  const backingStore = new Map<string, string>();
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
  (globalThis as { localStorage: Storage }).localStorage = {
    get length() {
      return backingStore.size;
    },
    clear() {
      backingStore.clear();
    },
    getItem(k: string) {
      return backingStore.get(k) ?? null;
    },
    key(i: number) {
      return Array.from(backingStore.keys())[i] ?? null;
    },
    removeItem(k: string) {
      backingStore.delete(k);
    },
    setItem(k: string, v: string) {
      backingStore.set(k, v);
    },
  };

  try {
    // 6.1 Below 999 counts preserved across full 10 categories, safe integer constraints, codex backfill & idempotent reload
    const lowSave = buildReadyPreR29State({ xianzun: 10, xianwang: 100, quasidi: 500 });
    const parsedLow = parseSaveJson(serializeGameStateToJson(lowSave), Date.now())!;
    assert.ok(parsedLow);
    assert.deepEqual(parsedLow.bossCategoryKills, {
      zhenxian: 0,
      jinxian: 0,
      taiyi: 0,
      daluo: 0,
      xianzun: 10,
      xianwang: 100,
      quasidi: 500,
      xiandi: 0,
      jidao: 0,
      beyond_jidao: 0,
    });
    assert.deepEqual(Object.keys(parsedLow.bossCategoryKills).sort(), [...ALL_BOSS_CATEGORIES].sort());
    for (const val of Object.values(parsedLow.bossCategoryKills)) {
      assert.equal(typeof val, 'number');
      assert.equal(Number.isSafeInteger(val) && val >= 0, true);
    }
    const lowWithCodexObj = JSON.parse(serializeGameStateToJson(parsedLow));
    lowWithCodexObj.codex.monsters = {
      exotic_supreme_projection: 12,
      end_xianzun_1: 25,
    };
    const parsedLowBackfilled = parseSaveJson(JSON.stringify(lowWithCodexObj), Date.now())!;
    assert.equal(parsedLowBackfilled.bossCategoryKills.zhenxian, 12);
    assert.equal(parsedLowBackfilled.bossCategoryKills.xianzun, 25); // Math.max(10, 25)
    assert.equal(parsedLowBackfilled.bossCategoryKills.xianwang, 100); // preserves > codex
    const parsedLowIdem = parseSaveJson(serializeGameStateToJson(parsedLowBackfilled), Date.now())!;
    assert.deepEqual(parsedLowIdem.bossCategoryKills, parsedLowBackfilled.bossCategoryKills);
    assert.equal(checkBreakthroughRequirements(parsedLow).canBreakthrough, false);

    // 6.2 Boundary values preserved without clamping >= 999 down to 999
    for (const val of [998, 999, 1000, 99998, 99999, 100000]) {
      const s = buildReadyPreR29State({ xianzun: val, xianwang: val, quasidi: val });
      const jsonParsed = parseSaveJson(serializeGameStateToJson(s), Date.now())!;
      assert.equal(jsonParsed.bossCategoryKills.xianzun, val);
      assert.equal(jsonParsed.bossCategoryKills.xianwang, val);
      assert.equal(jsonParsed.bossCategoryKills.quasidi, val);

      const enc = exportEncryptedSave(s, Date.now());
      const decParsed = importEncryptedSave(enc, Date.now());
      assert.equal(decParsed.ok, true);
      if (decParsed.ok) {
        assert.equal(decParsed.state.bossCategoryKills.xianzun, val);
        assert.equal(decParsed.state.bossCategoryKills.xianwang, val);
        assert.equal(decParsed.state.bossCategoryKills.quasidi, val);
      }
    }

    // 6.3 Already-R29 legacy save loads intact at realm 29 with no re-trigger
    const r29Save = buildReadyPreR29State({ xianzun: 99999, xianwang: 99999, quasidi: 99999 });
    attemptRealmBreakthrough(r29Save);
    assert.equal(r29Save.realmIndex, 29);
    const r29Imp = importEncryptedSave(exportEncryptedSave(r29Save, Date.now()), Date.now());
    assert.equal(r29Imp.ok, true);
    if (r29Imp.ok) {
      assert.equal(r29Imp.state.realmIndex, 29);
      assert.equal(r29Imp.state.bossCategoryKills.xianzun, 99999);
      assert.equal(attemptRealmBreakthrough(r29Imp.state).ok, false);
    }

    // 6.4 localStorage + raw crypto payload + missing bossCategoryKills legacy migration
    const storageSample = buildReadyPreR29State({ xianzun: 999, xianwang: 1234, quasidi: 99999 });
    assert.equal(saveGameToStorage(storageSample, Date.now()), true);
    const loadedStorage = loadGameFromStorage(Date.now());
    assert.ok(loadedStorage);
    assert.deepEqual(loadedStorage.state.bossCategoryKills, storageSample.bossCategoryKills);

    const rawCipher = encryptSavePayload(serializeGameStateToJson(storageSample));
    const rawPlain = decryptSavePayload(rawCipher);
    assert.equal(rawPlain.ok, true);
    assert.equal(parseSaveJson(rawPlain.plainJson!, Date.now())?.bossCategoryKills.xianwang, 1234);

    const legacyObj = JSON.parse(serializeGameStateToJson(createInitialGameState('VeryOld', { now: 1000 })));
    delete legacyObj.bossCategoryKills;
    const migrated = parseSaveJson(JSON.stringify(legacyObj), Date.now())!;
    assert.deepEqual(migrated.bossCategoryKills, {
      zhenxian: 0,
      jinxian: 0,
      taiyi: 0,
      daluo: 0,
      xianzun: 0,
      xianwang: 0,
      quasidi: 0,
      xiandi: 0,
      jidao: 0,
      beyond_jidao: 0,
    });

    // Partial/corrupted legacy migration: fills missing keys, preserves higher valid values,
    // backfills from recognized codex bosses only, ignores normal mobs & unclassified bosses,
    // sanitizes invalid counts without passing breakthrough, stays idempotent, & keeps Pet BigInt intact
    const partialLegacy = JSON.parse(serializeGameStateToJson(createInitialGameState('LegacyR22', { now: 1000 })));
    partialLegacy.stage = 'immortal';
    partialLegacy.spiritRoot.awakened = true;
    partialLegacy.realmIndex = 22;
    partialLegacy.cultivationXp = REALMS[23].breakthroughReq.cultivationXp;
    partialLegacy.bossCategoryKills = {
      zhenxian: -99,
      jinxian: 'bad_val',
      taiyi: Number.NaN,
      daluo: 12.9,
      xianzun: 105,
      unknown_obsolete_key: 999,
    };
    partialLegacy.codex.monsters = {
      bamboo_rabbit: 500,        // normal mob -> ignored
      xiangu_war_remnant: 77,    // unclassified vanilla boss -> not guessed
      anlan_projection: 30,      // zhenxian -> 30 (< 99)
      end_xianzun_1: 12,         // < 105 -> keep existing 105
      end_xianwang_1: 45,        // backfill xianwang -> 45
    };
    partialLegacy.pets = {
      activePetId: 'pet_iron_ape',
      owned: {
        pet_iron_ape: { id: 'pet_iron_ape', level: 5, xp: '90071992547409931234', stageTier: 1 },
      },
    };
    const migRich1 = parseSaveJson(JSON.stringify(partialLegacy), Date.now())!;
    addItemToInventory(migRich1, 'pill_golden_immortal', 1);
    assert.deepEqual(migRich1.bossCategoryKills, {
      zhenxian: 30,
      jinxian: 0,
      taiyi: 0,
      daluo: 12,
      xianzun: 105,
      xianwang: 45,
      quasidi: 0,
      xiandi: 0,
      jidao: 0,
      beyond_jidao: 0,
    });
    assert.equal((migRich1.bossCategoryKills as Record<string, unknown>).unknown_obsolete_key, undefined);
    assert.equal(checkBreakthroughRequirements(migRich1).canBreakthrough, false);
    assert.equal(typeof migRich1.pets.owned.pet_iron_ape.xp, 'bigint');
    assert.ok(migRich1.pets.owned.pet_iron_ape.xp > BigInt(Number.MAX_SAFE_INTEGER));
    const migRichEnc = importEncryptedSave(exportEncryptedSave(migRich1, Date.now()), Date.now());
    assert.equal(migRichEnc.ok, true);
    if (migRichEnc.ok) {
      assert.equal(migRichEnc.state.pets.owned.pet_iron_ape.xp, migRich1.pets.owned.pet_iron_ape.xp);
      assert.deepEqual(migRichEnc.state.bossCategoryKills, migRich1.bossCategoryKills);
    }

    // Invalid value without codex kills cannot accidentally satisfy breakthrough
    const corruptNoCodex = JSON.parse(serializeGameStateToJson(createInitialGameState('CorruptNoCodex', { now: 1000 })));
    corruptNoCodex.stage = 'immortal';
    corruptNoCodex.spiritRoot.awakened = true;
    corruptNoCodex.realmIndex = 22;
    corruptNoCodex.cultivationXp = REALMS[23].breakthroughReq.cultivationXp;
    corruptNoCodex.bossCategoryKills = { zhenxian: -999 };
    const migCorrupt = parseSaveJson(JSON.stringify(corruptNoCodex), Date.now())!;
    addItemToInventory(migCorrupt, 'pill_golden_immortal', 1);
    assert.equal(migCorrupt.bossCategoryKills.zhenxian, 0);
    assert.equal(checkBreakthroughRequirements(migCorrupt).canBreakthrough, false);

    // Migration round-trip is strictly idempotent
    const migRich2 = parseSaveJson(serializeGameStateToJson(migRich1), Date.now())!;
    assert.deepEqual(migRich2.bossCategoryKills, migRich1.bossCategoryKills);
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage: Storage }).localStorage = prevStorage;
    }
  }
});

// ============================================================================
// TEST 4: Genuine Chronological R28 -> R29 999x3 Progression, Cooldown & Endgame Regression (Sections 7-9)
// ============================================================================
test('B35-R2-04: Genuine Lv.1->P7(R28)->999x3 real boss kills (respecting 5400s cooldown)->official R29 breakthrough->Endgame/Mod/Canon/V11', () => {
  let simNow = 1_700_000_000_000;
  const advanceClockMs = (ms: number) => {
    simNow += ms;
  };
  const restoredNow = mock.method(Date, 'now', () => simNow);
  const rng = createSeededRng(20261201);
  const restoredRand = mock.method(Math, 'random', rng);

  try {
    // 1. Bootstrap genuine Lv.1 -> P7(R28) starting snapshot via historical-stage18.3 timeline adapter
    //    before running real production R28 -> R29 999x3 boss kills & official attemptRealmBreakthrough
    const v2Run = runStage18_3b1_V2RealProgression(advanceClockMs, {
      vanillaPreP0: true,
      breakthroughRuleMode: HISTORICAL_STAGE18_3_RULE_VERSION,
    });
    assert.equal(v2Run.blockedOrNotes.length, 0);
    const p7 = v2Run.stages.P7;
    assert.equal(p7.realmIndex, 28);
    assert.ok(p7.unlockedMaps.includes('endgame_xianzun_domain'));
    assert.ok(p7.unlockedMaps.includes('endgame_xianwang_domain'));
    assert.ok(p7.unlockedMaps.includes('endgame_quasidi_domain'));

    // 2. Verify Offline Cooldown + Kill Count on isolated P7 clone across all 3 categories (Section 7.3 & 7.4)
    const offClone = structuredClone(p7);
    // Wait out any residual P7 cooldown cleanly via virtual clock (without deleting bossRespawns)
    advanceClockMs(5500 * 1000);
    for (const [bossId, cat] of [
      ['end_xianzun_1', 'xianzun'],
      ['end_xianwang_1', 'xianwang'],
      ['end_quasidi_1', 'quasidi'],
    ] as const) {
      const mob = MONSTERS[bossId];
      const beforeK = offClone.bossCategoryKills[cat];
      assert.equal(startCombatActivity(offClone, mob.mapId, bossId, true).ok, true);
      const offRep1 = calculateAndApplyOfflineProgress(offClone, 3600, { now: Date.now(), rng: rng });
      assert.equal(offRep1?.kills, 1, `Offline settlement on ${bossId} must respect single-clear cooldown`);
      assert.equal(offClone.bossCategoryKills[cat], beforeK + 1);

      // Attempting re-entry immediately BEFORE 5400s expires MUST be blocked cleanly
      const cdCheck = checkBossAvailability(offClone, mob, Date.now());
      assert.equal(cdCheck.available, false);
      assert.ok((cdCheck.respawnRemainingSec ?? 0) >= 5399);
      assert.equal(startCombatActivity(offClone, mob.mapId, bossId, true).ok, false);
      const offBlocked = calculateAndApplyOfflineProgress(offClone, 3600, { now: Date.now(), rng: rng });
      assert.equal(offBlocked?.kills ?? 0, 0);

      r2KillLedgerRows.push({
        event_id: `OFFLINE_PARITY_${cat}`,
        realm_before: offClone.realmIndex,
        boss_id: bossId,
        boss_category: cat,
        kill_index: offClone.bossCategoryKills[cat],
        kill_source: 'OFFLINE',
        boss_respawn_state: `eff=${getEffectiveRespawnSec(mob)}s;cooldown_enforced=true`,
        category_kills_before: beforeK,
        category_kills_after: offClone.bossCategoryKills[cat],
        player_state_hash: hashCoreState(offClone),
        legitimate_kill: true,
      });
    }

    // 3. Main genuine R28 -> R29 chronological progression (NO HP/Qi reset fixture, NO bossCategoryKills injection)
    const r2Real = structuredClone(p7);
    assert.equal(r2Real.pets.activePetId, 'pet_flame_qilin');
    // Wait out any P7 leftover quasidi respawn timers naturally before wave 1
    advanceClockMs(5500 * 1000);

    const tierPools: Record<'xianzun' | 'xianwang' | 'quasidi', string[]> = {
      xianzun: Array.from({ length: 10 }, (_, i) => `end_xianzun_${i + 1}`),
      xianwang: Array.from({ length: 10 }, (_, i) => `end_xianwang_${i + 1}`),
      quasidi: Array.from({ length: 10 }, (_, i) => `end_quasidi_${i + 1}`),
    };

    const runOnlineKillGenuine = (
      bossId: string,
      ledgerCat?: 'xianzun' | 'xianwang' | 'quasidi',
      options?: { allowRetreat?: boolean }
    ): boolean => {
      const mob = getDisplayMonster(r2Real, bossId) ?? MONSTERS[bossId];
      assert.ok(mob);
      const stCheck = computeDerivedStats(r2Real);
      if (r2Real.currentHp < stCheck.maxHp || r2Real.currentQi < stCheck.maxQi) {
        startCultivatingActivity(r2Real);
        calculateAndApplyOfflineProgress(r2Real, 60, { now: Date.now(), rng: rng });
        advanceClockMs(60 * 1000);
      }
      const avail = checkBossAvailability(r2Real, mob, Date.now());
      assert.equal(avail.available, true, `Boss ${bossId} unexpectedly blocked: ${avail.reason}`);
      const realmBefore = r2Real.realmIndex;
      const beforeK = ledgerCat ? r2Real.bossCategoryKills[ledgerCat] : 0;
      const startRes = startCombatActivity(r2Real, mob.mapId, bossId, false);
      assert.equal(startRes.ok, true, `startCombatActivity failed for ${bossId}: ${startRes.reason}`);
      let won = false;
      for (let step = 1; step <= 2400; step++) {
        const ev = tickCombat(r2Real, 0.05, rng);
        if (ev.killed) {
          won = true;
          break;
        }
        if (r2Real.activity.type !== 'combat') {
          if (options?.allowRetreat) return false;
          assert.equal(r2Real.activity.type, 'combat', `Player defeated/retreated on ${bossId}`);
        }
      }
      if (!won && options?.allowRetreat) return false;
      assert.equal(won, true, `Failed to defeat ${bossId} via genuine tickCombat`);
      // Verify cooldown timestamp genuinely populated in bossRespawns (never cleared/zeroed)
      const respawnAt = r2Real.bossRespawns?.[bossId] ?? 0;
      assert.ok(respawnAt > Date.now(), `bossRespawns[${bossId}] must be active post-kill`);
      allocateAllOfficially(r2Real);

      if (ledgerCat) {
        const afterK = r2Real.bossCategoryKills[ledgerCat];
        assert.equal(afterK, beforeK + 1);
        r2KillLedgerRows.push({
          event_id: `R2_CHRONO_${ledgerCat.toUpperCase()}_${afterK}`,
          realm_before: realmBefore,
          boss_id: bossId,
          boss_category: ledgerCat,
          kill_index: afterK,
          kill_source: 'ONLINE',
          boss_respawn_state: `eff=${getEffectiveRespawnSec(mob)}s;nextReadyAt=${respawnAt}`,
          category_kills_before: beforeK,
          category_kills_after: afterK,
          player_state_hash: hashCoreState(r2Real),
          legitimate_kill: true,
        });
      }
      return true;
    };

    // Wave-rotate all 30 bosses across unlocked domains until each category reaches exact 999
    let waves = 0;
    let totalCooldownSimulatedSec = 0;
    let verifiedEarlyBlock = false;
    while (
      r2Real.bossCategoryKills.xianzun < 999 ||
      r2Real.bossCategoryKills.xianwang < 999 ||
      r2Real.bossCategoryKills.quasidi < 999
    ) {
      waves += 1;
      for (const cat of ['xianzun', 'xianwang', 'quasidi'] as const) {
        for (const bossId of tierPools[cat]) {
          if (r2Real.bossCategoryKills[cat] >= 999) break;
          runOnlineKillGenuine(bossId, cat);
          if (!verifiedEarlyBlock) {
            // Confirm attempting immediately before 5400s cooldown fails cleanly
            const blocked = checkBossAvailability(r2Real, MONSTERS[bossId], Date.now());
            assert.equal(blocked.available, false);
            assert.equal(startCombatActivity(r2Real, MONSTERS[bossId].mapId, bossId, false).ok, false);
            verifiedEarlyBlock = true;
          }
        }
      }
      if (
        r2Real.bossCategoryKills.xianzun < 999 ||
        r2Real.bossCategoryKills.xianwang < 999 ||
        r2Real.bossCategoryKills.quasidi < 999
      ) {
        // Wait out the genuine 5400s respawn timer via monotonic virtual clock without editing bossRespawns
        const waitSec = 5402;
        advanceClockMs(waitSec * 1000);
        totalCooldownSimulatedSec += waitSec;
      }
    }
    assert.equal(verifiedEarlyBlock, true);
    assert.equal(r2Real.bossCategoryKills.xianzun, 999);
    assert.equal(r2Real.bossCategoryKills.xianwang, 999);
    assert.equal(r2Real.bossCategoryKills.quasidi, 999);
    assert.ok(waves === 99 && totalCooldownSimulatedSec >= 525_000);

    // 4. Complete remaining R29 breakthrough gates purely via official entries
    for (const [actId, reqLv] of [
      ['mine_immortal_gold', 99],
      ['chop_taiyi_ancient_timber', 99],
      ['gather_daluo_immortal_herb', 99],
      ['hunt_tribulation_beasts', 99],
      ['fish_xianzun_soul_pearl', 99],
    ] as const) {
      const act = GATHERING_ACTIONS.find((g) => g.id === actId)!;
      let gl = 0;
      while ((r2Real.skills[act.skillId]?.level ?? 1) < reqLv && gl < 40) {
        gl += 1;
        startGatheringActivity(r2Real, actId);
        calculateAndApplyOfflineProgress(r2Real, 86400, { now: Date.now(), rng: rng });
        advanceClockMs(86400 * 1000);
      }
    }
    for (const mode of ['qiBreathingTrain', 'fiveElementsTrain'] as const) {
      let il = 0;
      while (
        ((r2Real.skills.qiBreathing?.level ?? 1) < 99 ||
          (r2Real.skills.fiveElements?.level ?? 1) < 99) &&
        il < 35
      ) {
        il += 1;
        startImmortalBranchTraining(r2Real, mode);
        calculateAndApplyOfflineProgress(r2Real, 86400, { now: Date.now(), rng: rng });
        advanceClockMs(86400 * 1000);
      }
    }
    for (const [sk, recId] of [
      ['pillRefining', 'refine_daluo_pill'],
      ['artifactForging', 'forge_five_element_sword'],
    ] as const) {
      let cl = 0;
      while ((r2Real.skills[sk as SkillId]?.level ?? 1) < 99 && cl < 45) {
        cl += 1;
        startCraftingActivity(r2Real, recId);
        calculateAndApplyOfflineProgress(r2Real, 86400, { now: Date.now(), rng: rng });
        advanceClockMs(86400 * 1000);
      }
    }
    let tg = 0;
    while (
      (['swordsmanship', 'fistcraft', 'bladecraft', 'footwork', 'defense', 'internalQi'] as const).some(
        (sk) => (r2Real.skills[sk]?.level ?? 1) < 99
      ) &&
      tg < 30
    ) {
      tg += 1;
      for (const wpType of ['sword', 'blade'] as const) {
        const wItem = r2Real.inventory.find((i) => ITEMS[i.itemId]?.weaponType === wpType);
        if (wItem) equipInventoryItem(r2Real, wItem.uid);
        startCombatActivity(r2Real, 'sea_of_realms', 'sea_dark_creature', true);
        calculateAndApplyOfflineProgress(r2Real, 86400, { now: Date.now(), rng: rng });
        advanceClockMs(86400 * 1000);
      }
    }
    equipBestGear(r2Real);

    // Defeat corpse_emperor_remnant genuinely until pill_immortal_emperor drops (respecting cooldown via virtual clock)
    if (getItemCount(r2Real, 'potion_major_heal') < 50) {
      buyFromNpcShop(r2Real, 'npc_qingfeng_alchemist', 'potion_major_heal', 100);
    }
    for (
      let attempt = 0;
      attempt < 15 &&
      (!r2Real.defeatedBosses.includes('corpse_emperor_remnant') ||
        getItemCount(r2Real, 'pill_immortal_emperor') < 1);
      attempt++
    ) {
      const av = checkBossAvailability(r2Real, MONSTERS.corpse_emperor_remnant, Date.now());
      if (!av.available && av.respawnRemainingSec) {
        advanceClockMs((av.respawnRemainingSec + 2) * 1000);
      }
      runOnlineKillGenuine('corpse_emperor_remnant');
    }

    while (r2Real.cultivationXp < REALMS[29].breakthroughReq.cultivationXp) {
      startCultivatingActivity(r2Real);
      calculateAndApplyOfflineProgress(r2Real, 86400, { now: Date.now(), rng: rng });
      advanceClockMs(86400 * 1000);
    }

    const syncLegalTalentsAndTechs = (st: GameState) => {
      let progressed = true;
      while (progressed) {
        progressed = false;
        for (const t of TALENT_LIST) {
          if (!st.talents.entries[t.id]?.unlocked && unlockTalent(st, t.id).ok) progressed = true;
          if (st.talents.entries[t.id]?.unlocked && (st.talents.entries[t.id].comprehension ?? 0) < 100) {
            comprehendTalent(st, t.id, 100);
          }
        }
      }
      const maxSlots = getUnlockedTechniqueSlots(st.realmIndex);
      const sortedTechs = Object.values(st.techniques).sort((a, b) => {
        const ta = TECHNIQUES[a.id];
        const tb = TECHNIQUES[b.id];
        const sa =
          (ta?.passivePerLevel?.atk ?? 0) * (ta?.maxLevel ?? 100) +
          (ta?.activeSkill?.dmgMultiplier ?? 0) * 10;
        const sb =
          (tb?.passivePerLevel?.atk ?? 0) * (tb?.maxLevel ?? 100) +
          (tb?.activeSkill?.dmgMultiplier ?? 0) * 10;
        return sb - sa;
      });
      for (const tp of sortedTechs) {
        if (tp.equipped) toggleTechniqueEquip(st, tp.id);
      }
      let eqN = 0;
      for (const tp of sortedTechs) {
        if (eqN < maxSlots && toggleTechniqueEquip(st, tp.id).ok) eqN++;
        const maxL = TECHNIQUES[tp.id]?.maxLevel ?? 100;
        for (let u = tp.level; u < maxL; u++) {
          if (!upgradeTechniqueLevel(st, tp.id).ok) break;
        }
      }
    };
    syncLegalTalentsAndTechs(r2Real);

    // 5. Audit ALL R29 gates before breakthrough -> Call attemptRealmBreakthrough(r2Real)
    const preBreakCheck = checkBreakthroughRequirements(r2Real);
    assert.equal(
      preBreakCheck.canBreakthrough,
      true,
      `Genuine R29 breakthrough should be ready, unmet: ${preBreakCheck.checks
        .filter((c) => !c.met)
        .map((c) => `${c.label}:${c.detail}`)
        .join(', ')}`
    );
    const hashBeforeBreak = hashCoreState(r2Real);
    const pointsBeforeBreak = r2Real.unspentAttrPoints;
    const cultBeforeBreak = r2Real.cultivationXp;
    const brRes = attemptRealmBreakthrough(r2Real, rng);
    assert.equal(brRes.ok, true, brRes.reason);
    assert.equal(r2Real.realmIndex, 29);
    assert.ok(r2Real.unspentAttrPoints >= pointsBeforeBreak + REALMS[29].bonuses.attrPoints);
    assert.equal(r2Real.cultivationXp, cultBeforeBreak - REALMS[29].breakthroughReq.cultivationXp);
    assert.notEqual(hashCoreState(r2Real), hashBeforeBreak);
    assert.equal(attemptRealmBreakthrough(r2Real, rng).ok, false, 'Repeated breakthrough call blocked');
    assert.equal(getModToggleLockStatus(r2Real, 'perfect_zhetian', false).locked, true);

    allocateAllOfficially(r2Real);
    syncUnlockedMaps(r2Real);
    syncLegalTalentsAndTechs(r2Real);

    // 6. R29 Post-Breakthrough Endgame Regression (Section 8)
    const r29IngBoss: Record<string, string> = {
      mat_xiandi_eternal_seed: 'end_quasidi_1',
      mat_jidao_ash: 'end_xiandi_1',
      mat_beyond_jidao_spark: 'end_jidao_1',
    };
    const legalCraftAndEquipR29 = (recipeId: string, fallbackFarmBossId: string) => {
      const rec = CRAFTING_RECIPES.find((r) => r.id === recipeId);
      if (!rec) return;
      if (
        getItemCount(r2Real, rec.outputItemId) > 0 ||
        Object.values(r2Real.equipment).some((e) => e?.itemId === rec.outputItemId)
      ) {
        equipBestGear(r2Real);
        return;
      }
      for (const ing of rec.ingredients) {
        const ga = GATHERING_ACTIONS.find((g) => g.outputItemId === ing.itemId);
        const dropBoss = r29IngBoss[ing.itemId] ?? fallbackFarmBossId;
        let tries = 0;
        while (getItemCount(r2Real, ing.itemId) < ing.count && tries < 40) {
          tries += 1;
          if (ga) {
            startGatheringActivity(r2Real, ga.id);
            calculateAndApplyOfflineProgress(r2Real, 28800, { now: Date.now(), rng: rng });
            advanceClockMs(28800 * 1000);
          } else {
            const av = checkBossAvailability(r2Real, MONSTERS[dropBoss], Date.now());
            if (!av.available && av.respawnRemainingSec) {
              advanceClockMs((av.respawnRemainingSec + 2) * 1000);
            }
            runOnlineKillGenuine(dropBoss);
          }
        }
      }
      assert.equal(startCraftingActivity(r2Real, rec.id).ok, true);
      for (let cs = 0; cs < 240; cs++) {
        const ev = advanceGame(r2Real, 0.25, { now: Date.now(), speedMultiplier: 1, rng: rng });
        advanceClockMs(250);
        if (ev.crafted || r2Real.activity.type !== 'crafting') break;
      }
      equipBestGear(r2Real);
    };

    legalCraftAndEquipR29('forge_xiandi_warden_pauldrons', 'end_quasidi_1');
    legalCraftAndEquipR29('forge_xiandi_dawn_halberd', 'end_quasidi_1');
    assert.equal(r2Real.equipment.weapon?.itemId, 'eq_xiandi_dawn_halberd');

    // Clear end_xiandi_1..5, then craft forge_jidao_ash_spear from dropped mat_jidao_ash before end_xiandi_6..10
    for (let i = 1; i <= 5; i++) {
      runOnlineKillGenuine(`end_xiandi_${i}`);
      equipBestGear(r2Real);
    }
    syncLegalTalentsAndTechs(r2Real);
    for (let xFarm = 0; xFarm < 20 && getItemCount(r2Real, 'mat_jidao_ash') < 10; xFarm++) {
      const av = checkBossAvailability(r2Real, MONSTERS.end_xiandi_1, Date.now());
      if (!av.available && av.respawnRemainingSec) advanceClockMs((av.respawnRemainingSec + 2) * 1000);
      runOnlineKillGenuine('end_xiandi_1', undefined, { allowRetreat: true });
      equipBestGear(r2Real);
    }
    legalCraftAndEquipR29('forge_jidao_ash_spear', 'end_xiandi_1');
    assert.equal(r2Real.equipment.weapon?.itemId, 'eq_jidao_ash_spear');

    for (let i = 6; i <= 10; i++) {
      runOnlineKillGenuine(`end_xiandi_${i}`);
      equipBestGear(r2Real);
    }
    for (let xFarm = 0; xFarm < 20 && getItemCount(r2Real, 'mat_jidao_ash') < 30; xFarm++) {
      const av = checkBossAvailability(r2Real, MONSTERS.end_xiandi_1, Date.now());
      if (!av.available && av.respawnRemainingSec) advanceClockMs((av.respawnRemainingSec + 2) * 1000);
      runOnlineKillGenuine('end_xiandi_1', undefined, { allowRetreat: true });
      equipBestGear(r2Real);
    }

    for (const spId of [
      'special_boss_cangdi',
      'special_boss_hongdi',
      'special_boss_yudi',
      'special_boss_mieshi',
      'special_boss_corpse_emperor',
      'special_boss_butcher',
      'special_boss_burial_lord',
      'special_boss_ruthless_empress',
      'special_boss_wushi_emperor',
      'special_boss_cao_yusheng',
      'special_boss_pollen_empress',
    ] as const) {
      const av = checkBossAvailability(r2Real, MONSTERS[spId], Date.now());
      if (!av.available && av.respawnRemainingSec) advanceClockMs((av.respawnRemainingSec + 2) * 1000);
      runOnlineKillGenuine(spId, undefined, { allowRetreat: true });
      equipBestGear(r2Real);
    }
    syncAllWorldLore(r2Real);
    for (const c of HISTORICAL_CLUES) {
      discoverHistoricalClue(r2Real, c.id, rng, true);
    }
    syncAllWorldLore(r2Real);
    for (const ch of LEGEND_CHARACTERS) {
      interactWithCharacter(r2Real, ch.id);
      completeCharacterProjection(r2Real, ch.id);
      claimCharacterInheritance(r2Real, ch.id);
    }
    syncLegalTalentsAndTechs(r2Real);
    syncUnlockedMaps(r2Real);

    // Verify end_jidao_1..10
    for (let i = 1; i <= 10; i++) {
      const av = checkBossAvailability(r2Real, MONSTERS[`end_jidao_${i}`], Date.now());
      if (!av.available && av.respawnRemainingSec) advanceClockMs((av.respawnRemainingSec + 2) * 1000);
      runOnlineKillGenuine(`end_jidao_${i}`);
      equipBestGear(r2Real);
    }
    syncLegalTalentsAndTechs(r2Real);
    for (let jFarm = 0; jFarm < 20 && getItemCount(r2Real, 'mat_beyond_jidao_spark') < 30; jFarm++) {
      const av = checkBossAvailability(r2Real, MONSTERS.end_jidao_1, Date.now());
      if (!av.available && av.respawnRemainingSec) advanceClockMs((av.respawnRemainingSec + 2) * 1000);
      runOnlineKillGenuine('end_jidao_1', undefined, { allowRetreat: true });
      equipBestGear(r2Real);
    }
    legalCraftAndEquipR29('forge_beyond_origin_warcloak', 'end_jidao_1');
    legalCraftAndEquipR29('forge_beyond_origin_greaves', 'end_jidao_1');
    legalCraftAndEquipR29('forge_beyond_origin_talisman', 'end_jidao_1');
    syncUnlockedMaps(r2Real);
    syncLegalTalentsAndTechs(r2Real);
    assert.ok(r2Real.unlockedMaps.includes('endgame_beyond_jidao_domain'));

    // Verify beyond_dao_1..10 + online/offline parity on beyond_dao_10 & copper_coffin_lord
    for (let i = 1; i <= 10; i++) {
      const bId = `beyond_dao_${i}`;
      const av = checkBossAvailability(r2Real, MONSTERS[bId], Date.now());
      if (!av.available && av.respawnRemainingSec) advanceClockMs((av.respawnRemainingSec + 2) * 1000);
      if (i === 10) {
        const offPar = structuredClone(r2Real);
        assert.equal(startCombatActivity(offPar, 'endgame_beyond_jidao_domain', bId, false).ok, true);
        const oRep = calculateAndApplyOfflineProgress(offPar, 120, { now: Date.now(), rng: createSeededRng(20261201) });
        assert.equal(oRep?.kills, 1);

        const rngOnline = createSeededRng(20261201);
        const startRes = startCombatActivity(r2Real, 'endgame_beyond_jidao_domain', bId, false);
        assert.equal(startRes.ok, true);
        let won = false;
        for (let step = 1; step <= 2400; step++) {
          if (tickCombat(r2Real, 0.05, rngOnline).killed) {
            won = true;
            break;
          }
        }
        assert.equal(won, true);
        allocateAllOfficially(r2Real);
        assert.equal(
          r2Real.pets.owned.pet_flame_qilin.level,
          offPar.pets.owned.pet_flame_qilin.level
        );
        assert.equal(
          getPetXpBigInt(r2Real.pets.owned.pet_flame_qilin),
          getPetXpBigInt(offPar.pets.owned.pet_flame_qilin)
        );
      } else {
        runOnlineKillGenuine(bId);
      }
      equipBestGear(r2Real);
    }

    const ccAv = checkBossAvailability(r2Real, MONSTERS.special_boss_copper_coffin_lord, Date.now());
    if (!ccAv.available && ccAv.respawnRemainingSec) advanceClockMs((ccAv.respawnRemainingSec + 2) * 1000);
    const stCcCheck = computeDerivedStats(r2Real);
    if (r2Real.currentHp < stCcCheck.maxHp || r2Real.currentQi < stCcCheck.maxQi) {
      startCultivatingActivity(r2Real);
      calculateAndApplyOfflineProgress(r2Real, 60, { now: Date.now(), rng: rng });
      advanceClockMs(60 * 1000);
    }
    const petLvBeforeCc = r2Real.pets.owned.pet_flame_qilin.level;
    const petXpBeforeCc = getPetXpBigInt(r2Real.pets.owned.pet_flame_qilin);
    const ccCumBefore = getPetCumulativeXpBigInt(petLvBeforeCc) + petXpBeforeCc;
    const ccOffClone = structuredClone(r2Real);
    runOnlineKillGenuine('special_boss_copper_coffin_lord');
    const petAfterCc = r2Real.pets.owned.pet_flame_qilin;
    const ccCumAfter = getPetCumulativeXpBigInt(petAfterCc.level) + getPetXpBigInt(petAfterCc);
    const expectedCcXp = resolvePetXpReward(
      MONSTERS.special_boss_copper_coffin_lord,
      MONSTERS.special_boss_copper_coffin_lord.xpReward
    ).perKillXp;
    assert.equal(expectedCcXp, 125_000_000_000_000_000_000n);
    assert.equal(
      xpBetweenPetLevelsBigInt(petLvBeforeCc, petAfterCc.level) +
        getPetXpBigInt(petAfterCc) -
        petXpBeforeCc,
      expectedCcXp
    );
    assert.equal(ccCumAfter - ccCumBefore, expectedCcXp);
    assert.ok(petAfterCc.level <= getPlayerPetMaxLevel(r2Real));
    assert.equal(
      startCombatActivity(ccOffClone, 'endgame_beyond_jidao_domain', 'special_boss_copper_coffin_lord', false).ok,
      true
    );
    const ccOffRep = calculateAndApplyOfflineProgress(ccOffClone, 120, { now: Date.now(), rng: rng });
    assert.equal(ccOffRep?.kills, 1);
    assert.equal(petAfterCc.level, ccOffClone.pets.owned.pet_flame_qilin.level);
    assert.equal(getPetXpBigInt(petAfterCc), getPetXpBigInt(ccOffClone.pets.owned.pet_flame_qilin));

    // Pet Model B finite/positive bonuses verified
    const petB = computePetBonuses(PETS.pet_flame_qilin, petAfterCc.level, petAfterCc.stageTier);
    assert.ok(Number.isFinite(petB.atk) && petB.atk > 0);
    assert.ok(getAllocatedBaseAttrPoints(r2Real) <= getLegalCumulativeAttrBudget(r2Real));

    // 7. Mod Freeze & Canon / V11 Protections Regression (Section 9)
    assert.equal(checkKunpengNextStage(r2Real).canAdvance, false, 'Kunpeng stage 5 sealed');
    assert.equal(getModToggleLockStatus(r2Real, 'perfect_zhetian', false).locked, true);

    // Toggle rules verified on fresh realm <= 21 vs >= 22 (frozen on transition to 22)
    const freshMod = createInitialGameState('ModLockVerify', { now: simNow });
    assert.equal(toggleModPack(freshMod, 'perfect_zhetian', true).ok, true);
    assert.equal(toggleModPack(freshMod, 'perfect_zhetian', false).ok, true);
    assert.equal(toggleModPack(freshMod, 'perfect_zhetian', true).ok, true);
    assert.equal(freshMod.modConfig?.installedMods.perfect_zhetian.realmFreeze?.status, 'unfrozen');

    // Canon protections on V6 Anlan/Yutuo & V9/V10/V11 flags
    if (r2Real.seaOfRealms) assert.equal(r2Real.seaOfRealms.aboveHeavensSealed, true);
    if (r2Real.ultimateAncientLand) {
      assert.equal(r2Real.ultimateAncientLand.aboveHeavensSealed, true);
      assert.equal(r2Real.ultimateAncientLand.ultimateCoreDeepSealed, true);
      assert.equal(r2Real.ultimateAncientLand.playerReplacesShiHaoFinalBattle, false);
    }
    if (r2Real.aboveHeavens) {
      assert.equal(r2Real.aboveHeavens.canonUltimateTrueBodiesUntouched, true);
    }
    assert.equal(
      r2Real.ultimateAncientLand?.corpseEmperorTrueFormChallengeable ?? false,
      false,
      'V10 canonical corpse emperor true body stays non-challengeable'
    );
    const v6Chk = getVolume6CompletionChecklist(r2Real);
    assert.ok(v6Chk.items.every((it) => !it.label.includes('挑战安澜') && !it.label.includes('挑战俞陀')));
    assert.equal(
      Object.values(MONSTERS).some(
        (m) => m.name.includes('俞陀') || (m.name.includes('安澜') && !m.id.includes('projection'))
      ),
      false,
      'Anlan true body and Yutuo remain non-challengeable'
    );
    const v8Diag = runVolume8Diagnostics(r2Real);
    assert.ok(v8Diag.every((d) => d.status === 'pass'));
    const v9Diag = runVolume9Diagnostics(r2Real);
    assert.ok(v9Diag.every((d) => d.status === 'pass'));
    const v10Diag = runVolume10Diagnostics(r2Real);
    assert.ok(v10Diag.every((d) => d.status === 'pass'));

    // V11 1000T / 5000T Boss HP intact
    assert.equal(getDisplayMonster(r2Real, 'v11_boss_source_reflection')?.hp, 1e15);
    assert.equal(getDisplayMonster(r2Real, 'v11_boss_beginningless_shadow')?.hp, 5e15);

    console.log(
      '# B35_R2_SUMMARY',
      JSON.stringify({
        waves,
        totalCooldownSimulatedSec,
        bossKillsAtBreakthrough: { xianzun: 999, xianwang: 999, quasidi: 999 },
        hashBeforeBreak,
        hashAfterBreak: hashCoreState(r2Real),
        finalRealmIndex: r2Real.realmIndex,
        finalPlayerLevel: r2Real.level,
        finalQilinLevel: petAfterCc.level,
        finalQilinXp: getPetXpBigInt(petAfterCc).toString(10),
        ledgerRowsWritten: r2KillLedgerRows.length,
        offlineParityVerified: true,
        modFreezeLocked: true,
        v11ProtectionsIntact: true,
      })
    );
  } finally {
    restoredNow.mock.restore();
    restoredRand.mock.restore();
  }
});
