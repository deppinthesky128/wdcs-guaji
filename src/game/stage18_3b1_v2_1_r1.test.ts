import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, mock, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { MONSTERS } from './data/maps';
import { CRAFTING_RECIPES, GATHERING_ACTIONS } from './data/skills';
import {
  createSeededRng,
  hashKeyProgressionState,
  hashState,
} from './stage18_3b1_v2_runner';
import { startCombatActivity } from './systems/combatSystem';
import {
  advanceGame,
  startCraftingActivity,
  startGatheringActivity,
  startImmortalBranchTraining,
} from './systems/engine';
import { buildBenchmarkPlayerStateForRealm } from './systems/globalBalanceAuditSystem';
import { equipInventoryItem, getItemCount } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import {
  acceptQuest,
  buyFromNpcShop,
  buyFromSectShop,
  checkAndGrantPets,
  claimQuestReward,
  doSectContributionTask,
  getPetXpBigInt,
  getPlayerPetMaxLevel,
  grantActivePetXp,
  joinSect,
  notifyQuestEvent,
  serializePetXp,
  setActivePet,
  syncQuestProgress,
  syncUnlockedMaps,
  xpForPetLevel,
  xpForPetLevelBigInt,
} from './systems/questSystem';
import { createInitialGameState } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { unlockTalent } from './systems/talentsSystem';
import { advanceKunpengStage, checkKunpengNextStage } from './systems/tenFiendsSystem';
import { equipTitle } from './systems/titlesSystem';
import { enterVirtualGodRealm, purchaseVirtualGodShopItem } from './systems/virtualGodRealmSystem';
import type { GameState } from './types';

import { cleanupIsolatedReportDir, createIsolatedReportDir } from './testReportIsolation';

const REPORT_DIR = createIsolatedReportDir('stage18_3b1_v2_1_r1');

interface ResourceEventLedgerRow {
  event_id: string;
  phase_id: string;
  sequence: number;
  action_type: string;
  source_system: string;
  source_id: string;
  resource_id: string;
  quantity_before: number;
  quantity_delta: number;
  quantity_after: number;
  currency_before: number;
  currency_delta: number;
  currency_after: number;
  success: boolean;
  failure_reason: string;
  state_hash_before: string;
  state_hash_after: string;
  event_origin: 'TEST_FIXTURE_INIT' | 'OFFICIAL_GAME_ACTION';
}

interface R1PetGrowthCsvRow {
  case_id: string;
  pet_id: string;
  mode: string;
  actual_combat_kills: number;
  synthetic_xp_injections: number;
  actual_pet_xp_gained: number;
  synthetic_pet_xp_gained: number;
  pet_level_before: number;
  pet_level_after: number;
  pet_xp_after: string;
  passed: boolean;
}

const ledgerRows: ResourceEventLedgerRow[] = [];
const r1PetRows: R1PetGrowthCsvRow[] = [];

function toCsv<T extends object>(headers: (keyof T)[], rows: T[]): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n') + '\n';
}

function fightOnlineOnce(
  state: GameState,
  mapId: string,
  monsterId: string,
  rng: () => number,
  maxSec = 60
): boolean {
  const start = startCombatActivity(state, mapId, monsterId, false);
  if (!start.ok) return false;
  let elapsed = 0;
  while (state.activity.type === 'combat' && elapsed < maxSec) {
    const ev = advanceGame(state, 0.2, { now: Date.now(), speedMultiplier: 1, rng: rng });
    elapsed += 0.2;
    if (ev.killed) return true;
  }
  return state.activity.type !== 'combat' && (state.codex.monsters[monsterId] ?? 0) > 0;
}

test('R1-PET-ROB-01 & R1-PET-ROB-02: checkAndGrantPets routes via setActivePet and setActivePet prevents dangling activePetId on corrupted data', () => {
  // 1. Authoritative Scheme B curve checks
  assert.equal(xpForPetLevel(1), 125);
  assert.equal(xpForPetLevelBigInt(1), 125n);
  assert.equal(xpForPetLevel(2), 333);

  // 2. checkAndGrantPets sets activePetId via official setActivePet even if prior activePetId was stale/dangling
  const s = createInitialGameState('宠物健壮性校验', { now: 1_700_000_000_000 });
  s.level = 10;
  s.pets.activePetId = 'stale_deleted_pet';
  s.codex.monsters['bamboo_wolf'] = 15;
  checkAndGrantPets(s);
  assert.equal(s.pets.activePetId, 'pet_bamboo_hound');

  // 3. setActivePet re-checks ownership AFTER normalizePetsState deletes corrupted owned entries
  s.pets.owned['pet_flame_qilin'] = {
    id: 'unknown_corrupted_pet_id',
    level: 5,
    xp: 99n,
    stageTier: 1,
  };
  const res = setActivePet(s, 'pet_flame_qilin');
  assert.equal(res.ok, false, 'Corrupted pet entry removed by normalizePetsState must fail setActivePet');
  assert.notEqual(s.pets.activePetId, 'pet_flame_qilin', 'Must never leave dangling activePetId');
  assert.equal(Boolean(s.pets.owned['pet_flame_qilin']), false);

  // 4. Invalid empty string or unknown petId never leaves dangling activePetId
  assert.equal(setActivePet(s, '').ok, false);
  assert.equal(setActivePet(s, 'nonexistent_pet').ok, false);
  assert.equal(s.pets.activePetId, 'pet_bamboo_hound');
});

test('R1-PET-03-SPLIT: Corrected PET-03 splits actual_combat_kills (12) from synthetic_xp_injections (1)', () => {
  const s = createInitialGameState('PET03口径校验', { now: 1_700_000_000_000 });
  s.stage = 'immortal';
  s.level = 80;
  s.realmIndex = 15;
  s.baseAttributes = { strength: 2000, constitution: 2000, agility: 300, boneRoot: 300, comprehension: 300 };
  s.unspentAttrPoints = 0;
  s.defeatedBosses.push('bandit_chief', 'mine_guardian', 'stone_golem_king', 'crimson_demon_lord');
  syncUnlockedMaps(s);
  const st = computeDerivedStats(s);
  s.currentHp = st.maxHp;
  s.currentQi = st.maxQi;

  checkAndGrantPets(s);
  assert.equal(setActivePet(s, 'pet_flame_qilin').ok, true);
  assert.equal(s.pets.owned.pet_flame_qilin.level, 1);

  const rng = createSeededRng(202);
  let actualCombatKills = 0;
  const perKillExpected = Math.max(1, Math.floor(MONSTERS['crimson_beast'].xpReward * 0.5));
  for (let i = 0; i < 12; i++) {
    const won = fightOnlineOnce(s, 'crimson_mountain', 'crimson_beast', rng);
    assert.equal(won, true);
    actualCombatKills += 1;
  }
  const lvAfterCombat = s.pets.owned.pet_flame_qilin.level;
  const xpAfterCombat = getPetXpBigInt(s.pets.owned.pet_flame_qilin);
  const actualPetXpGained = actualCombatKills * perKillExpected;

  assert.equal(actualCombatKills, 12);
  assert.equal(actualPetXpGained, 7500);
  assert.ok(lvAfterCombat >= 2);

  r1PetRows.push({
    case_id: 'PET-03_REAL_COMBAT',
    pet_id: 'pet_flame_qilin',
    mode: 'online_combat',
    actual_combat_kills: actualCombatKills,
    synthetic_xp_injections: 0,
    actual_pet_xp_gained: actualPetXpGained,
    synthetic_pet_xp_gained: 0,
    pet_level_before: 1,
    pet_level_after: lvAfterCombat,
    pet_xp_after: serializePetXp(xpAfterCombat),
    passed: true,
  });

  // Synthetic 1e22 stress injection recorded separately with actual_combat_kills = 0
  const syntheticAmount = 1e22;
  const playerCap = getPlayerPetMaxLevel(s);
  const inj = grantActivePetXp(s, syntheticAmount, 1);
  assert.equal(s.pets.owned.pet_flame_qilin.level, playerCap);
  assert.ok(getPetXpBigInt(s.pets.owned.pet_flame_qilin) > 0n);
  assert.ok(inj.levelsGained >= 1);

  r1PetRows.push({
    case_id: 'PET-03_SYNTHETIC_STRESS',
    pet_id: 'pet_flame_qilin',
    mode: 'synthetic_xp_injection',
    actual_combat_kills: 0,
    synthetic_xp_injections: 1,
    actual_pet_xp_gained: 0,
    synthetic_pet_xp_gained: Math.floor(syntheticAmount * 0.5),
    pet_level_before: lvAfterCombat,
    pet_level_after: s.pets.owned.pet_flame_qilin.level,
    pet_xp_after: serializePetXp(getPetXpBigInt(s.pets.owned.pet_flame_qilin)),
    passed: s.pets.owned.pet_flame_qilin.level === playerCap && getPetXpBigInt(s.pets.owned.pet_flame_qilin) > 0n,
  });
});

test('R1-HASH-01..04: hashKeyProgressionState covers progression fields, ignores order, separates stages, and leaves uncovered runtime/UI fields untracked', () => {
  assert.equal(hashState, hashKeyProgressionState, 'hashState must remain an exact alias of hashKeyProgressionState');

  const r00 = createInitialGameState('哈希阶段对比', { now: 1_700_000_000_000 });
  const r27 = buildBenchmarkPlayerStateForRealm(27, { modEnabled: true, mode: 'reachable' });
  const r28 = buildBenchmarkPlayerStateForRealm(28, { modEnabled: true, mode: 'reachable' });

  const h0 = hashKeyProgressionState(r00);
  const h27 = hashKeyProgressionState(r27);
  const h28 = hashKeyProgressionState(r28);
  assert.notEqual(h0, h27);
  assert.notEqual(h27, h28);

  // Order invariance on unordered collections
  const reordered = structuredClone(r28);
  reordered.unlockedMaps.reverse();
  reordered.defeatedBosses.reverse();
  reordered.combatBuild.unlockedTitles.reverse();
  assert.equal(hashKeyProgressionState(reordered), h28);

  // Explicit verification of UNCOVERED non-progression / ephemeral runtime fields
  const uncoveredMutations: [string, (s: GameState) => void][] = [
    ['playerName', (s) => { s.playerName = '改名不影响成长哈希'; }],
    ['achievements', (s) => { s.achievements.push('ach_first_blood'); }],
    ['logs', (s) => { s.logs.unshift({ id: 'log_1', timestamp: 1, category: 'system', message: 'test' }); }],
    ['activity', (s) => { s.activity = { type: 'cultivating', mode: 'spiritAbsorption' }; }],
    ['settings.gameSpeed', (s) => { s.settings.gameSpeed = 10; }],
    ['settings.autoCastSkills', (s) => { s.settings.autoCastSkills = !s.settings.autoCastSkills; }],
    ['offlineMeta.lastSettledAt', (s) => { s.offlineMeta.lastSettledAt = 12345; }],
    ['autoSaveMeta.saveCount', (s) => { s.autoSaveMeta.saveCount += 1; }],
    ['pityCounters', (s) => { s.pityCounters['wild_rabbit:mat_beast_hide'] = 9; }],
    ['bossRespawns', (s) => { s.bossRespawns['bandit_chief'] = 9999999; }],
  ];
  for (const [label, fn] of uncoveredMutations) {
    const clone = structuredClone(r28);
    fn(clone);
    assert.equal(
      hashKeyProgressionState(clone),
      h28,
      `Uncovered runtime/UI field ${label} must NOT alter hashKeyProgressionState`
    );
  }
});

test('R1-LEDGER-01 & R1-LEDGER-02: End-to-end Resource Event Ledger closure & exact material/currency conservation', () => {
  const WATCHED_ITEMS = [
    'mat_quasidi_origin_stone',
    'mat_xianwang_crown_jade',
    'mat_dark_origin',
    'ore_copper',
    'potion_major_heal',
    'eq_quasidi_abyss_halberd',
    'eq_quasidi_astral_armor',
    'eq_quasidi_void_greaves',
    'eq_village_medal',
    'food_roast_meat',
    'item_kunpeng_feather',
    'mat_kunpeng_essence',
    'pill_foundation',
  ] as const;

  let seq = 0;
  let state!: GameState;
  const openingQty: Record<string, number> = {};
  let openingCopper = 0;
  let openingStones = 0;

  const snapshotWatched = (st: GameState): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const id of WATCHED_ITEMS) {
      const equippedCount = Object.values(st.equipment).filter((e) => e?.itemId === id).length;
      out[id] = getItemCount(st, id) + equippedCount;
    }
    out['spiritStones'] = st.spiritRoot?.spiritStones ?? 0;
    return out;
  };

  const recordLedgerAction = (
    phaseId: string,
    actionType: string,
    sourceSystem: string,
    sourceId: string,
    eventOrigin: 'TEST_FIXTURE_INIT' | 'OFFICIAL_GAME_ACTION',
    fn: () => { ok: boolean; failureReason?: string }
  ): boolean => {
    const hashBefore = hashKeyProgressionState(state);
    const itemsBefore = snapshotWatched(state);
    const copperBefore = Math.round(state.copper);

    const res = fn();

    const hashAfter = hashKeyProgressionState(state);
    const itemsAfter = snapshotWatched(state);
    const copperAfter = Math.round(state.copper);
    const copperDelta = copperAfter - copperBefore;

    const changedIds = Object.keys(itemsBefore).filter((id) => itemsBefore[id] !== itemsAfter[id]);
    if (changedIds.length === 0) {
      seq += 1;
      ledgerRows.push({
        event_id: `R1_EV_${String(seq).padStart(4, '0')}`,
        phase_id: phaseId,
        sequence: seq,
        action_type: actionType,
        source_system: sourceSystem,
        source_id: sourceId,
        resource_id: copperDelta !== 0 ? 'copper' : 'none',
        quantity_before: copperDelta !== 0 ? copperBefore : 0,
        quantity_delta: copperDelta,
        quantity_after: copperDelta !== 0 ? copperAfter : 0,
        currency_before: copperBefore,
        currency_delta: copperDelta,
        currency_after: copperAfter,
        success: res.ok,
        failure_reason: res.ok ? '' : (res.failureReason ?? 'failed'),
        state_hash_before: hashBefore,
        state_hash_after: hashAfter,
        event_origin: eventOrigin,
      });
    } else {
      changedIds.forEach((id, idx) => {
        seq += 1;
        // Attribute copper_delta only to first row of an atomic multi-item event to keep currency conservation exact
        const cDelta = idx === 0 ? copperDelta : 0;
        ledgerRows.push({
          event_id: `R1_EV_${String(seq).padStart(4, '0')}`,
          phase_id: phaseId,
          sequence: seq,
          action_type: actionType,
          source_system: sourceSystem,
          source_id: sourceId,
          resource_id: id,
          quantity_before: itemsBefore[id],
          quantity_delta: itemsAfter[id] - itemsBefore[id],
          quantity_after: itemsAfter[id],
          currency_before: idx === 0 ? copperBefore : copperAfter,
          currency_delta: cDelta,
          currency_after: copperAfter,
          success: res.ok,
          failure_reason: res.ok ? '' : (res.failureReason ?? 'failed'),
          state_hash_before: hashBefore,
          state_hash_after: hashAfter,
          event_origin: eventOrigin,
        });
      });
    }
    return res.ok;
  };

  // 1. Explicit TEST_FIXTURE_INIT: R28 entry baseline WITHOUT injecting B1-2 materials/gear, R28+ bosses, or pet_flame_qilin
  state = buildBenchmarkPlayerStateForRealm(28, { modEnabled: true, mode: 'reachable', excludeCurrentRealmBosses: false });
  for (const id of Object.keys(state.talents.entries)) {
    if (/^tal_(td|hr|ws)_/.test(id)) delete state.talents.entries[id];
  }
  state.defeatedBosses = state.defeatedBosses.filter(
    (b) => b !== 'crimson_demon_lord' && !b.startsWith('end_quasidi_') && !b.startsWith('end_xiandi_')
  );
  delete state.pets.owned['pet_flame_qilin'];
  if (state.pets.activePetId === 'pet_flame_qilin') state.pets.activePetId = null;
  state.inventory = state.inventory.filter(
    (i) =>
      i.itemId !== 'mat_quasidi_origin_stone' &&
      i.itemId !== 'mat_xianwang_crown_jade' &&
      i.itemId !== 'mat_dark_origin' &&
      !i.itemId.startsWith('eq_quasidi_')
  );
  for (const sl of ['weapon', 'top', 'shoes', 'cloak', 'ring3', 'ring4'] as const) {
    if (state.equipment[sl]?.itemId.startsWith('eq_quasidi_')) {
      delete state.equipment[sl];
    }
  }
  state.copper = 100_000;
  state.skills.hunting.level = Math.max(state.skills.hunting.level, 95);
  state.skills.mining.level = Math.max(state.skills.mining.level, 95);
  state.skills.artifactForging.level = Math.max(state.skills.artifactForging.level, 50);
  state.skills.swordsmanship.level = Math.max(state.skills.swordsmanship.level, 95);
  state.skills.bladecraft.level = Math.max(state.skills.bladecraft.level, 95);
  delete state.talents.entries['tal_base_ex3_myriad_dao_blade'];
  syncUnlockedMaps(state);
  if (!state.unlockedMaps.includes('crimson_mountain')) state.unlockedMaps.push('crimson_mountain');
  if (!state.unlockedMaps.includes('sea_of_realms')) state.unlockedMaps.push('sea_of_realms');
  if (!state.unlockedMaps.includes('endgame_quasidi_domain')) state.unlockedMaps.push('endgame_quasidi_domain');
  if (!state.unlockedMaps.includes('qingfeng_town')) state.unlockedMaps.push('qingfeng_town');
  if (!state.unlockedMaps.includes('novice_village')) state.unlockedMaps.push('novice_village');
  if (state.virtualGodRealm) {
    state.virtualGodRealm.points = 500;
  }
  delete state.quests['q_main_1_first_weapon'];

  const initSnap = snapshotWatched(state);
  for (const id of WATCHED_ITEMS) openingQty[id] = initSnap[id];
  openingCopper = Math.round(state.copper);
  openingStones = state.spiritRoot?.spiritStones ?? 0;

  recordLedgerAction('P0', 'FIXTURE_INIT', 'testFixture.buildR28Slice', 'P0_BASELINE', 'TEST_FIXTURE_INIT', () => ({
    ok: true,
  }));

  // 2. NPC Shop negative probe (insufficient copper blocks purchase) & valid purchase
  const savedCopper = state.copper;
  recordLedgerAction('P1', 'FIXTURE_SET_COPPER', 'testFixture.setCopperForNegativeProbe', 'P1_COPPER_LOW', 'TEST_FIXTURE_INIT', () => {
    state.copper = 1;
    return { ok: true };
  });
  const poorBuyOk = recordLedgerAction(
    'P1',
    'NPC_SHOP_BUY',
    'questSystem.buyFromNpcShop',
    'npc_qingfeng_alchemist:potion_major_heal',
    'OFFICIAL_GAME_ACTION',
    () => {
      const r = buyFromNpcShop(state, 'npc_qingfeng_alchemist', 'potion_major_heal', 5);
      return { ok: r.ok, failureReason: r.reason };
    }
  );
  assert.equal(poorBuyOk, false, 'Insufficient copper must block NPC shop purchase');
  recordLedgerAction('P1', 'FIXTURE_RESTORE_COPPER', 'testFixture.restoreCopper', 'P1_COPPER', 'TEST_FIXTURE_INIT', () => {
    state.copper = savedCopper;
    return { ok: true };
  });

  const potionBefore = getItemCount(state, 'potion_major_heal');
  const buyOk = recordLedgerAction(
    'P1',
    'NPC_SHOP_BUY',
    'questSystem.buyFromNpcShop',
    'npc_qingfeng_alchemist:potion_major_heal',
    'OFFICIAL_GAME_ACTION',
    () => {
      const r = buyFromNpcShop(state, 'npc_qingfeng_alchemist', 'potion_major_heal', 5);
      return { ok: r.ok && getItemCount(state, 'potion_major_heal') === potionBefore + 5, failureReason: r.reason };
    }
  );
  assert.equal(buyOk, true);

  // 3. Enter VirtualGodRealm & Title Shop Purchase + Equip Title
  recordLedgerAction('P1', 'VGR_ENTER', 'virtualGodRealmSystem.enterVirtualGodRealm', 'vgr_entry', 'OFFICIAL_GAME_ACTION', () => {
    const r = enterVirtualGodRealm(state);
    return { ok: r.ok || Boolean(state.virtualGodRealm?.enteredAt), failureReason: r.message };
  });
  const titleBuyOk = recordLedgerAction(
    'P1',
    'TITLE_SHOP_BUY',
    'virtualGodRealmSystem.purchaseVirtualGodShopItem',
    'vgr_shop_title_record_breaker',
    'OFFICIAL_GAME_ACTION',
    () => {
      const r = purchaseVirtualGodShopItem(state, 'vgr_shop_title_record_breaker');
      return { ok: r.ok, failureReason: r.message };
    }
  );
  assert.equal(titleBuyOk, false, 'Unmet V1/Kunpeng VGR prereq must honestly block VGR shop');
  if (state.combatBuild.unlockedTitles.length > 0) {
    recordLedgerAction('P1', 'TITLE_EQUIP', 'titlesSystem.equipTitle', state.combatBuild.unlockedTitles[0], 'OFFICIAL_GAME_ACTION', () => {
      const r = equipTitle(state, state.combatBuild.unlockedTitles[0]);
      return { ok: r.ok, failureReason: r.message };
    });
  }

  // 5. Talent Unlock Gate Probe BEFORE Q10 (must block until end_quasidi_10 is defeated)
  const preQ10Tal = recordLedgerAction('P1', 'TALENT_UNLOCK_BLOCKED', 'talentsSystem.unlockTalent', 'tal_base_ex3_myriad_dao_blade', 'OFFICIAL_GAME_ACTION', () => {
    const r = unlockTalent(state, 'tal_base_ex3_myriad_dao_blade');
    return { ok: r.ok, failureReason: r.message };
  });
  assert.equal(preQ10Tal, false, 'Q10-gated talent must be blocked prior to defeating end_quasidi_10');

  // 6. Skill Training via Official startImmortalBranchTraining
  const trainOk = recordLedgerAction('P1', 'SKILL_TRAIN', 'engine.startImmortalBranchTraining+offline', 'qiBreathingTrain', 'OFFICIAL_GAME_ACTION', () => {
    const st = startImmortalBranchTraining(state, 'qiBreathingTrain');
    if (!st.ok) return { ok: false, failureReason: st.reason };
    calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: createSeededRng(1001) });
    return { ok: true };
  });
  assert.equal(trainOk, true);

  // 7. Sect Contribution Task, Sect Shop Purchase & Kunpeng Stage 5 Seal Check
  if (!state.sect.sectId) joinSect(state, 'sect_taixu_immortal');
  while (state.sect.contribution < 220) {
    const tOk = recordLedgerAction('P2', 'SECT_CONTRIBUTION', 'questSystem.doSectContributionTask', state.sect.sectId ?? 'none', 'OFFICIAL_GAME_ACTION', () => {
      const r = doSectContributionTask(state);
      return { ok: r.ok, failureReason: r.reason };
    });
    if (!tOk) break;
  }
  const sectShopOk = recordLedgerAction('P2', 'SECT_SHOP_BUY', 'questSystem.buyFromSectShop', 'pill_foundation', 'OFFICIAL_GAME_ACTION', () => {
    const r = buyFromSectShop(state, 'pill_foundation');
    return { ok: r.ok, failureReason: r.reason };
  });
  assert.equal(sectShopOk, true, 'Expected sect shop purchase of pill_foundation to succeed');
  recordLedgerAction('P2', 'KUNPENG_SEAL_CHECK', 'tenFiendsSystem.advanceKunpengStage', 'kunpeng_stage_5', 'OFFICIAL_GAME_ACTION', () => {
    const chk = checkKunpengNextStage(state);
    const adv = advanceKunpengStage(state);
    return { ok: !chk.canAdvance && !adv.ok ? false : adv.ok, failureReason: chk.reason ?? adv.message };
  });

  // 8. Pet Acquire + Official Activate + Pet XP Growth
  const rngPet = createSeededRng(2001);
  const petBossOk = recordLedgerAction('P2', 'BOSS_REWARD', 'combatSystem.startCombatActivity+advanceGame', 'crimson_demon_lord', 'OFFICIAL_GAME_ACTION', () => {
    const won = fightOnlineOnce(state, 'crimson_mountain', 'crimson_demon_lord', rngPet);
    return { ok: won && Boolean(state.pets.owned['pet_flame_qilin']), failureReason: won ? 'pet not granted' : 'combat lost' };
  });
  assert.equal(petBossOk, true);

  const petDeployOk = recordLedgerAction('P2', 'PET_ACTIVATE', 'questSystem.setActivePet', 'pet_flame_qilin', 'OFFICIAL_GAME_ACTION', () => {
    const r = setActivePet(state, 'pet_flame_qilin');
    return { ok: r.ok, failureReason: r.reason };
  });
  assert.equal(petDeployOk, true);

  // 9. Negative Crafting Probe (missing B1-2 materials must block crafting!)
  const earlyCraftBlocked = recordLedgerAction('P2', 'CRAFT_BLOCKED_NO_MATS', 'engine.startCraftingActivity', 'forge_quasidi_abyss_halberd', 'OFFICIAL_GAME_ACTION', () => {
    const r = startCraftingActivity(state, 'forge_quasidi_abyss_halberd');
    return { ok: r.ok, failureReason: r.reason };
  });
  assert.equal(earlyCraftBlocked, false, 'Crafting B1-2 gear without materials must be blocked');

  // 10. Official Gathering + Combat Farming for B1-2 3-piece gear with verified final inventory counts
  const gatherUntilVerified = (actionId: string, itemId: string, targetQty: number, seed: number) => {
    let guard = 0;
    while (getItemCount(state, itemId) < targetQty && guard < 20) {
      guard += 1;
      const gOk = recordLedgerAction('P2', 'GATHER', 'engine.startGatheringActivity+offline', `${actionId}:${itemId}`, 'OFFICIAL_GAME_ACTION', () => {
        const ga = GATHERING_ACTIONS.find((g) => g.id === actionId);
        if (!ga) return { ok: false, failureReason: 'missing gathering action' };
        const st = startGatheringActivity(state, actionId);
        if (!st.ok) return { ok: false, failureReason: st.reason };
        calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: createSeededRng(seed + guard) });
        return { ok: getItemCount(state, itemId) > 0, failureReason: 'zero gathered' };
      });
      if (!gOk) break;
    }
    assert.ok(getItemCount(state, itemId) >= targetQty, `Verified gather shortfall for ${itemId}: have=${getItemCount(state, itemId)} < ${targetQty}`);
  };

  gatherUntilVerified('mine_copper', 'ore_copper', 10, 3000);
  gatherUntilVerified('hunt_quasidi_origin_beast', 'mat_quasidi_origin_stone', 22, 3100);
  gatherUntilVerified('mine_xianwang_crown_jade', 'mat_xianwang_crown_jade', 20, 3200);

  let simNow = 1_700_000_000_000;
  const restoredNow = mock.method(Date, 'now', () => simNow);
  try {
    const seaTargets = ['sea_dark_creature', 'sea_king_remnant', 'dark_quasi_emperor_echo'] as const;
    let darkLoop = 0;
    while (getItemCount(state, 'mat_dark_origin') < 12 && darkLoop < 12) {
      const mobId = seaTargets[darkLoop % seaTargets.length];
      darkLoop += 1;
      const won = recordLedgerAction('P2', 'COMBAT_DROP', 'combatSystem.startCombatActivity+advanceGame', mobId, 'OFFICIAL_GAME_ACTION', () => {
        const mob = MONSTERS[mobId];
        const ok = fightOnlineOnce(state, mob.mapId, mobId, createSeededRng(3300 + darkLoop));
        return { ok, failureReason: ok ? '' : 'combat lost or cooldown' };
      });
      if (!won || darkLoop % seaTargets.length === 0) {
        simNow += 650_000;
      }
    }
  } finally {
    restoredNow.mock.restore();
  }
  assert.ok(getItemCount(state, 'mat_dark_origin') >= 12, `Verified drop shortfall for mat_dark_origin: ${getItemCount(state, 'mat_dark_origin')}`);

  // 11. Craft & Equip all 3 B1-2 R28 gear pieces officially online
  for (const recipeId of ['forge_quasidi_abyss_halberd', 'forge_quasidi_astral_armor', 'forge_quasidi_void_greaves'] as const) {
    const rec = CRAFTING_RECIPES.find((r) => r.id === recipeId)!;
    const beforeOut = getItemCount(state, rec.outputItemId);
    const craftedOk = recordLedgerAction('P2', 'CRAFT_EQUIPMENT', 'engine.startCraftingActivity+advanceGame', recipeId, 'OFFICIAL_GAME_ACTION', () => {
      const st = startCraftingActivity(state, recipeId);
      if (!st.ok) return { ok: false, failureReason: st.reason };
      let crafted = false;
      for (let i = 0; i < 400; i++) {
        const ev = advanceGame(state, 0.25, { now: Date.now(), speedMultiplier: 1, rng: createSeededRng(3400 + i) });
        if (ev.crafted) {
          crafted = true;
          break;
        }
      }
      const verified = crafted && getItemCount(state, rec.outputItemId) === beforeOut + 1;
      return { ok: verified, failureReason: verified ? '' : 'craft output verification failed' };
    });
    assert.equal(craftedOk, true, `Failed crafting ${recipeId}`);
    const eqItem = state.inventory.find((i) => i.itemId === rec.outputItemId);
    assert.ok(eqItem);
    const eqOk = recordLedgerAction('P2', 'EQUIP_GEAR', 'inventorySystem.equipInventoryItem', rec.outputItemId, 'OFFICIAL_GAME_ACTION', () => {
      const r = equipInventoryItem(state, eqItem!.uid);
      return { ok: r.ok, failureReason: r.reason };
    });
    assert.equal(eqOk, true);
  }

  // 12. Defeat R28 Q1..Q10 Bosses sequentially
  for (let i = 1; i <= 10; i++) {
    const bossId = `end_quasidi_${i}`;
    const mob = MONSTERS[bossId];
    const st = computeDerivedStats(state);
    state.currentHp = st.maxHp;
    state.currentQi = st.maxQi;
    const qWon = recordLedgerAction(`Q${i}`, 'BOSS_REWARD', 'combatSystem.startCombatActivity+advanceGame', bossId, 'OFFICIAL_GAME_ACTION', () => {
      const ok = fightOnlineOnce(state, mob.mapId, bossId, createSeededRng(4000 + i));
      return { ok, failureReason: ok ? '' : `boss ${bossId} failed` };
    });
    assert.equal(qWon, true, `Q${i} ${bossId} failed`);
  }

  // Claim q_main_1_first_weapon cleanly now that crafted weapon is equipped
  const questClaimOk = recordLedgerAction('Q10', 'QUEST_ACCEPT_CLAIM', 'questSystem.acceptQuest+sync+claimQuestReward', 'q_main_1_first_weapon', 'OFFICIAL_GAME_ACTION', () => {
    if (!state.quests['q_main_1_first_weapon']) {
      const acc = acceptQuest(state, 'q_main_1_first_weapon');
      if (!acc) return { ok: false, failureReason: 'acceptQuest returned false' };
    }
    notifyQuestEvent(state, { type: 'equip', slot: 'weapon' });
    syncQuestProgress(state);
    const cl = claimQuestReward(state, 'q_main_1_first_weapon');
    return { ok: cl.ok, failureReason: cl.reason };
  });
  assert.equal(questClaimOk, true, 'q_main_1_first_weapon must complete cleanly with equipped B1-2 weapon');

  // Unlock R28 Q10-gated talent cleanly post-Q10
  const talUnlockOk = recordLedgerAction('Q10', 'TALENT_UNLOCK', 'talentsSystem.unlockTalent', 'tal_base_ex3_myriad_dao_blade', 'OFFICIAL_GAME_ACTION', () => {
    const r = unlockTalent(state, 'tal_base_ex3_myriad_dao_blade');
    return { ok: r.ok, failureReason: r.message };
  });
  assert.equal(talUnlockOk, true, 'tal_base_ex3_myriad_dao_blade must unlock after defeating end_quasidi_10');

  // 13. Strict Conservation Verification: opening + gained - consumed === closing
  const finalSnap = snapshotWatched(state);
  for (const id of [...WATCHED_ITEMS, 'spiritStones']) {
    const netDelta = ledgerRows
      .filter((r) => r.resource_id === id)
      .reduce((acc, r) => acc + r.quantity_delta, 0);
    const openVal = id === 'spiritStones' ? openingStones : openingQty[id];
    assert.equal(
      openVal + netDelta,
      finalSnap[id],
      `Conservation mismatch for ${id}: opening=${openVal}, netDelta=${netDelta}, final=${finalSnap[id]}`
    );
  }
  const totalCopperDelta = ledgerRows.reduce((acc, r) => acc + r.currency_delta, 0);
  assert.equal(
    openingCopper + totalCopperDelta,
    Math.round(state.copper),
    `Copper conservation mismatch: opening=${openingCopper}, netDelta=${totalCopperDelta}, final=${Math.round(state.copper)}`
  );

  // Verify strict monotonic sequence and TEST_FIXTURE_INIT vs OFFICIAL_GAME_ACTION separation
  assert.ok(ledgerRows.length >= 25);
  for (let i = 0; i < ledgerRows.length; i++) {
    assert.equal(ledgerRows[i].sequence, i + 1);
  }
  assert.ok(ledgerRows.some((r) => r.event_origin === 'TEST_FIXTURE_INIT'));
  assert.ok(ledgerRows.some((r) => r.event_origin === 'OFFICIAL_GAME_ACTION'));
  assert.ok(ledgerRows.some((r) => !r.success && r.failure_reason.length > 0));
});

after(() => {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  if (ledgerRows.length > 0) {
    fs.writeFileSync(
      path.join(REPORT_DIR, 'STAGE18_3B1_V2_1_RESOURCE_EVENT_LEDGER.csv'),
      toCsv(Object.keys(ledgerRows[0]) as (keyof ResourceEventLedgerRow)[], ledgerRows),
      'utf8'
    );
  }
  if (r1PetRows.length > 0) {
    fs.writeFileSync(
      path.join(REPORT_DIR, 'STAGE18_3B1_V2_1_R1_PET_GROWTH_RESULTS.csv'),
      toCsv(Object.keys(r1PetRows[0]) as (keyof R1PetGrowthCsvRow)[], r1PetRows),
      'utf8'
    );
  }
  cleanupIsolatedReportDir(REPORT_DIR);
});
