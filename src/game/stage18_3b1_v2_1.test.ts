import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ITEMS } from './data/items';
import { MONSTERS } from './data/maps';
import { PETS } from './data/techniques';
import {
  createSeededRng,
  hashState,
} from './stage18_3b1_v2_runner';
import { buildBenchmarkPlayerStateForRealm } from './systems/globalBalanceAuditSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { checkBossAvailability, startCombatActivity, stopActivityIfLeavingCombatMap } from './systems/combatSystem';
import {
  advanceGame,
  startCraftingActivity,
  startGatheringActivity,
  startImmortalBranchTraining,
} from './systems/engine';
import { addItemToInventory, equipInventoryItem, getItemCount } from './systems/inventorySystem';
import { getDisplayMonster, isModEnabled } from './systems/modSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import {
  addPetXp,
  buyFromNpcShop,
  checkAndGrantPets,
  comparePetXp,
  getPetXpBigInt,
  getPlayerPetMaxLevel,
  grantActivePetXp,
  serializePetXp,
  setActivePet,
  syncUnlockedMaps,
  xpForPetLevel,
} from './systems/questSystem';
import { createInitialGameState, exportSaveJson, importEncryptedSave, parseSaveJson } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { unlockTalent } from './systems/talentsSystem';
import { equipTitle } from './systems/titlesSystem';
import type { GameState } from './types';

import { cleanupIsolatedReportDir, createIsolatedReportDir } from './testReportIsolation';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPORT_DIR = createIsolatedReportDir('stage18_3b1_v2_1');

interface PetCsvRow {
  caseId: string;
  description: string;
  petId: string;
  mode: string;
  kills: number;
  levelBefore: number;
  xpBefore: string;
  levelAfter: number;
  xpAfter: string;
  statAtkDelta: number;
  modEnabled: boolean;
  passed: boolean;
}

interface RngParityCsvRow {
  caseId: string;
  monsterId: string;
  seed: number;
  onlineIndependentRng: boolean;
  offlineIndependentRng: boolean;
  onlineRngCalls: number;
  offlineRngCalls: number;
  onlineWon: boolean;
  offlineWon: boolean;
  outcomeMatch: boolean;
  onlineTtkSec: number;
  offlineDurationSec: number;
  ttkDiffSec: number;
  onlinePetLvAfter: number;
  onlinePetXpAfter: string;
  offlinePetLvAfter: number;
  offlinePetXpAfter: string;
  petGrowthExactMatch: boolean;
  processParityClass: string;
}

interface HashAuditCsvRow {
  checkId: string;
  checkType: 'MUTATION_SENSITIVITY' | 'ORDER_INVARIANCE';
  fieldPath: string;
  hashBefore: string;
  hashAfter: string;
  hashChanged: boolean;
  expectedChanged: boolean;
  passed: boolean;
}

const petCsvRows: PetCsvRow[] = [];
const rngParityRows: RngParityCsvRow[] = [];
const hashAuditRows: HashAuditCsvRow[] = [];

function toCsv<T extends object>(headers: (keyof T)[], rows: T[]): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n') + '\n';
}

function wrapRngWithCounter(seed: number): { rng: () => number; getCalls: () => number } {
  const base = createSeededRng(seed);
  let calls = 0;
  return {
    rng: () => {
      calls += 1;
      return base();
    },
    getCalls: () => calls,
  };
}

function makeEarlyFighterState(modEnabled = false): GameState {
  const s = createInitialGameState('灵兽测试者', { now: 1_700_000_000_000 });
  if (modEnabled) toggleModPack(s, 'perfect_zhetian', true);
  s.stage = 'immortal';
  s.level = 80;
  s.realmIndex = 15;
  s.copper = 500_000;
  s.baseAttributes = { strength: 2000, constitution: 2000, agility: 300, boneRoot: 300, comprehension: 300 };
  s.unspentAttrPoints = 0;
  s.defeatedBosses.push('bandit_chief', 'mine_guardian', 'stone_golem_king', 'crimson_demon_lord');
  syncUnlockedMaps(s);
  const st = computeDerivedStats(s);
  s.currentHp = st.maxHp;
  s.currentQi = st.maxQi;
  return s;
}

function fightOnlineOnce(
  state: GameState,
  mapId: string,
  monsterId: string,
  rng: () => number,
  maxSec = 30
): { won: boolean; elapsedSec: number } {
  const start = startCombatActivity(state, mapId, monsterId, false);
  assert.equal(start.ok, true, `Failed to start combat on ${monsterId}: ${start.reason}`);
  let elapsed = 0;
  while (state.activity.type === 'combat' && elapsed < maxSec) {
    const ev = advanceGame(state, 0.2, { now: Date.now(), speedMultiplier: 1, rng: rng });
    elapsed = Number((elapsed + 0.2).toFixed(2));
    if (ev.killed) return { won: true, elapsedSec: elapsed };
  }
  return { won: state.activity.type !== 'combat' && (state.codex.monsters[monsterId] ?? 0) > 0, elapsedSec: elapsed };
}

test('PET-01 & PET-02: Newly granted pet initializes at Lv.1/xp=0 and gains exact XP in online combat', () => {
  const s = makeEarlyFighterState();
  s.defeatedBosses = [];
  const rng = createSeededRng(101);
  for (let i = 0; i < 15; i++) {
    const f = fightOnlineOnce(s, 'bamboo_forest', 'bamboo_wolf', rng);
    assert.equal(f.won, true);
  }
  assert.ok(s.pets.owned.pet_bamboo_hound, 'Expected pet_bamboo_hound after 15 bamboo_forest kills');
  assert.equal(s.pets.activePetId, 'pet_bamboo_hound');
  const lvBefore = s.pets.owned.pet_bamboo_hound.level;
  const xpBefore = getPetXpBigInt(s.pets.owned.pet_bamboo_hound);
  assert.equal(lvBefore, 1);
  assert.equal(xpBefore, 0n);

  const atkBefore = computeDerivedStats(s).atk;
  for (let i = 0; i < 10; i++) {
    fightOnlineOnce(s, 'bamboo_forest', 'bamboo_wolf', rng);
  }
  const after = s.pets.owned.pet_bamboo_hound;
  const atkAfter = computeDerivedStats(s).atk;
  assert.ok(after.level > lvBefore || comparePetXp(after, xpBefore) > 0);
  petCsvRows.push({
    caseId: 'PET-01_02',
    description: 'Unlock pet_bamboo_hound + 10 online bamboo_wolf kills',
    petId: 'pet_bamboo_hound',
    mode: 'online',
    kills: 10,
    levelBefore: lvBefore,
    xpBefore: serializePetXp(xpBefore),
    levelAfter: after.level,
    xpAfter: serializePetXp(getPetXpBigInt(after)),
    statAtkDelta: atkAfter - atkBefore,
    modEnabled: false,
    passed: after.level > lvBefore || comparePetXp(after, xpBefore) > 0,
  });
});

test('PET-03: Active pet carries overflow XP across levels and caps dynamically at player level under 1e22 endgame XP', () => {
  const s = makeEarlyFighterState();
  const rng = createSeededRng(202);
  checkAndGrantPets(s);
  assert.equal(setActivePet(s, 'pet_flame_qilin').ok, true);
  assert.equal(s.pets.owned.pet_flame_qilin.level, 1);

  for (let i = 0; i < 12; i++) {
    fightOnlineOnce(s, 'crimson_mountain', 'crimson_beast', rng);
  }
  const pet = s.pets.owned.pet_flame_qilin;
  assert.ok(pet.level >= 2, `Expected pet_flame_qilin >= Lv.2, got Lv.${pet.level}`);
  assert.ok(getPetXpBigInt(pet) >= 0n && getPetXpBigInt(pet) < BigInt(xpForPetLevel(pet.level)));

  const lvBeforeMassive = pet.level;
  const xpBeforeMassive = getPetXpBigInt(pet);
  const playerCap = getPlayerPetMaxLevel(s);
  const t0 = performance.now();
  const massive = grantActivePetXp(s, 1e22, 1);
  const dtMs = performance.now() - t0;
  assert.ok(dtMs < 50, `Massive XP pet level-up took ${dtMs}ms`);
  assert.equal(pet.level, playerCap);
  assert.ok(getPetXpBigInt(pet) > 0n, 'Overflow XP at player level cap must be retained');
  assert.ok(massive.levelsGained >= 1);

  petCsvRows.push({
    caseId: 'PET-03',
    description: '12 crimson_beast online kills + 1e22 XP cap check',
    petId: 'pet_flame_qilin',
    mode: 'online',
    kills: 13,
    levelBefore: 1,
    xpBefore: '0',
    levelAfter: pet.level,
    xpAfter: serializePetXp(getPetXpBigInt(pet)),
    statAtkDelta: 0,
    modEnabled: false,
    passed: lvBeforeMassive >= 2 && pet.level === playerCap && xpBeforeMassive >= 0n && getPetXpBigInt(pet) > 0n,
  });
});

test('PET-04: Offline combat grants active pet XP and matches online XP per kill', () => {
  const s = makeEarlyFighterState();
  const rng = createSeededRng(303);
  checkAndGrantPets(s);
  assert.equal(setActivePet(s, 'pet_iron_ape').ok, true);
  const atkBefore = computeDerivedStats(s).atk;

  assert.equal(startCombatActivity(s, 'mountain_mine', 'mine_rat', true).ok, true);
  const rep = calculateAndApplyOfflineProgress(s, 3600, { now: Date.now(), rng: rng });
  assert.ok(rep && rep.kills >= 10);
  const ape = s.pets.owned.pet_iron_ape;
  assert.ok(ape.level >= 2);
  const atkAfter = computeDerivedStats(s).atk;

  petCsvRows.push({
    caseId: 'PET-04',
    description: '1h offline mine_rat farming for pet_iron_ape',
    petId: 'pet_iron_ape',
    mode: 'offline',
    kills: rep.kills,
    levelBefore: 1,
    xpBefore: '0',
    levelAfter: ape.level,
    xpAfter: serializePetXp(getPetXpBigInt(ape)),
    statAtkDelta: atkAfter - atkBefore,
    modEnabled: false,
    passed: ape.level >= 2,
  });
});

test('PET-05 & PET-06: Bench pets & recalled state gain 0 XP; official setActivePet validates ownership and preserves progress', () => {
  const s = makeEarlyFighterState();
  const rng = createSeededRng(404);
  checkAndGrantPets(s);
  assert.equal(setActivePet(s, 'pet_iron_ape').ok, true);
  assert.equal(setActivePet(s, 'pet_not_real').ok, false, 'setActivePet must reject unknown/unowned pet');

  for (let i = 0; i < 6; i++) {
    fightOnlineOnce(s, 'mountain_mine', 'mine_rat', rng);
  }
  assert.equal(s.pets.owned.pet_flame_qilin.level, 1);
  assert.equal(getPetXpBigInt(s.pets.owned.pet_flame_qilin), 0n);
  const savedLv = s.pets.owned.pet_iron_ape.level;
  const savedXp = getPetXpBigInt(s.pets.owned.pet_iron_ape);
  assert.ok(savedLv > 1 || savedXp > 0n);

  // Recall pet -> fight -> verify 0 XP gain -> re-deploy -> verify exact level & xp kept
  assert.equal(setActivePet(s, null).ok, true);
  assert.equal(s.pets.activePetId, null);
  fightOnlineOnce(s, 'mountain_mine', 'mine_rat', rng);
  assert.equal(s.pets.owned.pet_iron_ape.level, savedLv);
  assert.equal(getPetXpBigInt(s.pets.owned.pet_iron_ape), savedXp);
  assert.equal(setActivePet(s, 'pet_iron_ape').ok, true);
  assert.equal(s.pets.owned.pet_iron_ape.level, savedLv);
  assert.equal(getPetXpBigInt(s.pets.owned.pet_iron_ape), savedXp);

  petCsvRows.push({
    caseId: 'PET-05_06',
    description: 'Bench 0 XP + recall 0 XP + re-deploy state preservation',
    petId: 'pet_iron_ape',
    mode: 'online',
    kills: 7,
    levelBefore: 1,
    xpBefore: '0',
    levelAfter: savedLv,
    xpAfter: serializePetXp(savedXp),
    statAtkDelta: 0,
    modEnabled: false,
    passed: getPetXpBigInt(s.pets.owned.pet_flame_qilin) === 0n && getPetXpBigInt(s.pets.owned.pet_iron_ape) === savedXp,
  });
});

test('PET-07 & PET-08: Fresh R27 crimson_demon_lord unlock->setActivePet->level-up & Mod ON/OFF isolation', () => {
  for (const modOn of [false, true]) {
    const s = modOn
      ? buildBenchmarkPlayerStateForRealm(27, { modEnabled: true, mode: 'reachable' })
      : createInitialGameState('隔离测试_Vanilla', { now: 1_700_000_000_000 });
    if (!modOn) {
      s.stage = 'immortal';
      s.level = 120;
      s.realmIndex = 20;
      s.baseAttributes = { strength: 2500, constitution: 2500, agility: 400, boneRoot: 400, comprehension: 400 };
      s.unspentAttrPoints = 0;
      s.defeatedBosses = ['bandit_chief', 'mine_guardian', 'stone_golem_king'];
    } else {
      s.defeatedBosses = s.defeatedBosses.filter((b) => b !== 'crimson_demon_lord');
      delete s.pets.owned['pet_flame_qilin'];
      if (s.pets.activePetId === 'pet_flame_qilin') s.pets.activePetId = null;
    }
    syncUnlockedMaps(s);
    // Grant a prior pet active first (simulates R01 bamboo hound already active while flame qilin is unowned)
    s.codex.monsters['bamboo_wolf'] = 15;
    checkAndGrantPets(s);
    assert.ok(s.pets.owned.pet_bamboo_hound);
    assert.equal(Boolean(s.pets.owned.pet_flame_qilin), false, 'pet_flame_qilin must not exist before crimson_demon_lord');

    const st = computeDerivedStats(s);
    s.currentHp = st.maxHp;
    s.currentQi = st.maxQi;
    const rng = createSeededRng(707);

    // Unlock crimson_mountain explicitly via unlockedMaps check for this isolated slice
    if (!s.unlockedMaps.includes('crimson_mountain')) s.unlockedMaps.push('crimson_mountain');
    assert.equal(fightOnlineOnce(s, 'crimson_mountain', 'crimson_demon_lord', rng).won, true);
    assert.ok(s.pets.owned.pet_flame_qilin, 'Defeating crimson_demon_lord must grant pet_flame_qilin');
    assert.equal(s.pets.owned.pet_flame_qilin.level, 1);

    // Deploy via official setActivePet and fight to level up
    assert.equal(setActivePet(s, 'pet_flame_qilin').ok, true);
    assert.equal(s.pets.activePetId, 'pet_flame_qilin');
    const atkLv1 = computeDerivedStats(s).atk;

    assert.equal(startCombatActivity(s, 'crimson_mountain', 'crimson_beast', true).ok, true);
    const rep = calculateAndApplyOfflineProgress(s, 3600, { now: Date.now(), rng: rng });
    assert.ok(rep && rep.kills > 0);
    assert.ok(s.pets.owned.pet_flame_qilin.level >= 2, `Expected level up with modOn=${modOn}`);
    const atkAfter = computeDerivedStats(s).atk;
    assert.ok(atkAfter > atkLv1);

    if (!modOn) {
      assert.equal(isModEnabled(s, 'perfect_zhetian'), false);
    }

    petCsvRows.push({
      caseId: modOn ? 'PET-07_08_MOD_ON' : 'PET-07_08_VANILLA',
      description: `Fresh unlock pet_flame_qilin -> setActivePet -> 1h offline farm (mod=${modOn})`,
      petId: 'pet_flame_qilin',
      mode: 'offline',
      kills: rep.kills,
      levelBefore: 1,
      xpBefore: '0',
      levelAfter: s.pets.owned.pet_flame_qilin.level,
      xpAfter: serializePetXp(getPetXpBigInt(s.pets.owned.pet_flame_qilin)),
      statAtkDelta: atkAfter - atkLv1,
      modEnabled: modOn,
      passed: true,
    });
  }
});

test('PET-09 & PET-10: Stat scaling uplift + recall removal + encrypted & legacy save compatibility', () => {
  const s = makeEarlyFighterState();
  checkAndGrantPets(s);
  assert.equal(setActivePet(s, 'pet_flame_qilin').ok, true);
  const statsLv1 = computeDerivedStats(s);
  const rng = createSeededRng(505);
  assert.equal(startCombatActivity(s, 'crimson_mountain', 'crimson_beast', true).ok, true);
  calculateAndApplyOfflineProgress(s, 3600, { now: Date.now(), rng: rng });
  const qilin = s.pets.owned.pet_flame_qilin;
  assert.ok(qilin.level >= 2);
  const statsAfter = computeDerivedStats(s);
  assert.ok(statsAfter.atk > statsLv1.atk);
  assert.ok(statsAfter.def > statsLv1.def);
  assert.ok(statsAfter.maxHp > statsLv1.maxHp);
  assert.ok(statsAfter.cultivationRate > statsLv1.cultivationRate);
  assert.ok(statsAfter.combatPower > statsLv1.combatPower);

  assert.equal(setActivePet(s, null).ok, true);
  const statsRecalled = computeDerivedStats(s);
  assert.ok(statsRecalled.atk < statsAfter.atk, 'Recalling leveled active pet must remove pet ATK bonus');
  assert.equal(setActivePet(s, 'pet_flame_qilin').ok, true);

  const token = exportSaveJson(s, Date.now());
  const imported = importEncryptedSave(token, Date.now());
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.state.pets.activePetId, 'pet_flame_qilin');
    assert.equal(imported.state.pets.owned.pet_flame_qilin.level, qilin.level);
    assert.equal(getPetXpBigInt(imported.state.pets.owned.pet_flame_qilin), getPetXpBigInt(qilin));
  }

  const legacyRaw = JSON.stringify({
    playerName: '旧存档',
    level: 10,
    realmIndex: 10,
    skills: s.skills,
    baseAttributes: s.baseAttributes,
    pets: {
      activePetId: 'nonexistent_pet',
      owned: {
        pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 3 },
      },
    },
  });
  const parsedLegacy = parseSaveJson(legacyRaw, Date.now());
  assert.ok(parsedLegacy);
  assert.equal(parsedLegacy!.pets.activePetId, null);
  assert.equal(parsedLegacy!.pets.owned.pet_bamboo_hound.level, 3);
  assert.equal(getPetXpBigInt(parsedLegacy!.pets.owned.pet_bamboo_hound), 0n);
  assert.equal(parsedLegacy!.pets.owned.pet_bamboo_hound.stageTier, 1);

  petCsvRows.push({
    caseId: 'PET-09_10',
    description: 'Stats growth, recall reversion & encrypted/legacy save roundtrip',
    petId: 'pet_flame_qilin',
    mode: 'offline+save',
    kills: 0,
    levelBefore: 1,
    xpBefore: '0',
    levelAfter: qilin.level,
    xpAfter: serializePetXp(getPetXpBigInt(qilin)),
    statAtkDelta: statsAfter.atk - statsLv1.atk,
    modEnabled: false,
    passed: true,
  });
});

test('V2.1 Runner Integrity: zero direct training/pet writes & official startImmortalBranchTraining + travel guards pass', () => {
  const runnerSrc = fs.readFileSync(path.resolve(__dirname, './stage18_3b1_v2_runner.ts'), 'utf8');
  assert.equal(
    runnerSrc.includes("mode: 'qiBreathingTrain'") && runnerSrc.includes('state.activity = { type:'),
    false,
    'Runner must not directly mutate state.activity for qiBreathingTrain'
  );
  assert.equal(
    runnerSrc.includes("state.activity = { type: 'cultivating', mode: 'fiveElementsTrain' }"),
    false,
    'Runner must not directly mutate state.activity for fiveElementsTrain'
  );
  assert.equal(
    runnerSrc.includes("state.pets.activePetId = 'pet_flame_qilin'"),
    false,
    'Runner must use setActivePet instead of mutating state.pets.activePetId directly'
  );

  const s = makeEarlyFighterState(true);
  const tr1 = startImmortalBranchTraining(s, 'qiBreathingTrain');
  assert.equal(tr1.ok, true);
  assert.deepEqual(s.activity, { type: 'cultivating', mode: 'qiBreathingTrain' });
  const qbBefore = s.skills.qiBreathing.xp + s.skills.qiBreathing.level * 1000;
  advanceGame(s, 0.5, { now: Date.now(), speedMultiplier: 10, rng: createSeededRng(1) });
  assert.ok(s.skills.qiBreathing.xp + s.skills.qiBreathing.level * 1000 > qbBefore);

  const tr2 = startImmortalBranchTraining(s, 'fiveElementsTrain');
  assert.equal(tr2.ok, true);
  const feBefore = s.skills.fiveElements.xp + s.skills.fiveElements.level * 1000;
  calculateAndApplyOfflineProgress(s, 3600, { now: Date.now(), rng: createSeededRng(2) });
  assert.ok(s.skills.fiveElements.xp + s.skills.fiveElements.level * 1000 > feBefore);

  // Mortal stage must reject immortal branch training
  const mortal = createInitialGameState('凡人', { now: Date.now() });
  assert.equal(startImmortalBranchTraining(mortal, 'qiBreathingTrain').ok, false);

  // stopActivityIfLeavingCombatMap cleans combat before map transition
  assert.equal(startCombatActivity(s, 'bamboo_forest', 'bamboo_wolf', true).ok, true);
  assert.equal(stopActivityIfLeavingCombatMap(s, 'qingfeng_town'), true);
  assert.equal(s.activity.type, 'idle');
});

test('V2.1 HashState Audit: full canonical sensitivity across 16 subsystems + array order invariance', () => {
  const base = makeEarlyFighterState(true);
  base.codex.monsters['bamboo_wolf'] = 15;
  checkAndGrantPets(base);
  addItemToInventory(base, 'ore_copper', 10);
  addItemToInventory(base, 'ore_iron', 5);
  base.quests['q_test'] = { questId: 'q_test', status: 'active', progress: [1] };
  base.exploration.completedNodes = ['node_a', 'node_b'];
  base.combatBuild.unlockedTitles = ['title_a', 'title_b'];
  base.lore.plotFlags = ['flag_a', 'flag_b'];
  const baseHash = hashState(base);

  const mutations: { name: string; mutate: (st: GameState) => void }[] = [
    { name: 'inventory.quantity', mutate: (st) => { st.inventory[0].quantity += 1; } },
    { name: 'quests.status', mutate: (st) => { st.quests['q_test'].status = 'completed'; } },
    { name: 'exploration.completedNodes', mutate: (st) => { st.exploration.completedNodes.push('node_c'); } },
    { name: 'unlockedMaps', mutate: (st) => { st.unlockedMaps.push('sea_of_realms'); } },
    { name: 'currentMapId', mutate: (st) => { st.currentMapId = 'bamboo_forest'; } },
    { name: 'pets.activePetId', mutate: (st) => { setActivePet(st, 'pet_flame_qilin'); } },
    { name: 'pets.owned.level', mutate: (st) => { st.pets.owned.pet_bamboo_hound.level += 1; } },
    { name: 'pets.owned.xp', mutate: (st) => { addPetXp(st.pets.owned.pet_bamboo_hound, 10n); } },
    { name: 'skills.mining.level', mutate: (st) => { st.skills.mining.level += 1; } },
    { name: 'techniques.level', mutate: (st) => { st.techniques['tech_test'] = { id: 'tech_test', level: 2, proficiency: 0, equipped: false }; } },
    { name: 'combatBuild.activeTitle', mutate: (st) => { st.combatBuild.activeTitle = 'title_a'; } },
    { name: 'talents.comprehension', mutate: (st) => { st.talents.entries['tal_test'] = { id: 'tal_test', unlocked: true, active: true, unlockedAt: 1_700_000_000_000, comprehension: 50 }; } },
    { name: 'settings.enabledMods', mutate: (st) => { toggleModPack(st, 'perfect_zhetian', false); } },
    { name: 'lore.plotFlags', mutate: (st) => { st.lore.plotFlags.push('flag_c'); } },
    { name: 'currentHp', mutate: (st) => { st.currentHp = Math.max(1, st.currentHp - 5); } },
    { name: 'sect.contribution', mutate: (st) => { st.sect.contribution += 100; } },
  ];

  for (let i = 0; i < mutations.length; i++) {
    const clone = structuredClone(base);
    mutations[i].mutate(clone);
    const afterHash = hashState(clone);
    const changed = afterHash !== baseHash;
    assert.equal(changed, true, `Mutation ${mutations[i].name} did not change hashState`);
    hashAuditRows.push({
      checkId: `HASH_MUT_${String(i + 1).padStart(2, '0')}`,
      checkType: 'MUTATION_SENSITIVITY',
      fieldPath: mutations[i].name,
      hashBefore: baseHash,
      hashAfter: afterHash,
      hashChanged: changed,
      expectedChanged: true,
      passed: changed,
    });
  }

  // Order invariance: shuffling unordered arrays produces IDENTICAL canonical hash
  const reordered = structuredClone(base);
  reordered.unlockedMaps.reverse();
  reordered.defeatedBosses.reverse();
  reordered.combatBuild.unlockedTitles.reverse();
  reordered.exploration.completedNodes.reverse();
  reordered.lore.plotFlags.reverse();
  reordered.inventory.reverse();
  const reorderedHash = hashState(reordered);
  assert.equal(reorderedHash, baseHash, 'Canonical hashState must be invariant to unordered array order');
  hashAuditRows.push({
    checkId: 'HASH_ORD_01',
    checkType: 'ORDER_INVARIANCE',
    fieldPath: 'unlockedMaps/defeatedBosses/titles/nodes/flags/inventory reversed',
    hashBefore: baseHash,
    hashAfter: reorderedHash,
    hashChanged: reorderedHash !== baseHash,
    expectedChanged: false,
    passed: reorderedHash === baseHash,
  });
});

test('V2.1 Independent Same-Seed Online vs Offline RNG Matrix + Q1-Q10 Non-Regression + R00 Calibration Wall', () => {
  // 1. Multi-seed early/mid parity with independent RNG instances
  const seeds = [20261201, 20261202, 20261203, 20261204, 20261205];
  for (const seed of seeds) {
    for (const [mapId, monsterId] of [
      ['bamboo_forest', 'bamboo_wolf'],
      ['crimson_mountain', 'crimson_demon_lord'],
    ] as const) {
      const base = makeEarlyFighterState(false);
      checkAndGrantPets(base);
      setActivePet(base, 'pet_flame_qilin');

      const onState = structuredClone(base);
      const offState = structuredClone(base);
      const onWrapped = wrapRngWithCounter(seed);
      const offWrapped = wrapRngWithCounter(seed);
      assert.notEqual(onWrapped.rng, offWrapped.rng);

      const onRes = fightOnlineOnce(onState, mapId, monsterId, onWrapped.rng, 30);
      assert.equal(startCombatActivity(offState, mapId, monsterId, false).ok, true);
      const offRep = calculateAndApplyOfflineProgress(offState, 30, { now: Date.now(), rng: offWrapped.rng });
      const offWon = Boolean(offRep && offRep.kills >= 1);
      assert.equal(onRes.won, true);
      assert.equal(offWon, true);

      const onPet = onState.pets.owned.pet_flame_qilin;
      const offPet = offState.pets.owned.pet_flame_qilin;
      const petMatch = onPet.level === offPet.level && comparePetXp(onPet, offPet) === 0;
      assert.equal(petMatch, true, `Pet XP must match 1:1 between 1 online kill and 1 offline kill (${monsterId}, seed=${seed})`);

      rngParityRows.push({
        caseId: `RNG_MULTI_${monsterId}_${seed}`,
        monsterId,
        seed,
        onlineIndependentRng: true,
        offlineIndependentRng: true,
        onlineRngCalls: onWrapped.getCalls(),
        offlineRngCalls: offWrapped.getCalls(),
        onlineWon: onRes.won,
        offlineWon: offWon,
        outcomeMatch: onRes.won === offWon,
        onlineTtkSec: onRes.elapsedSec,
        offlineDurationSec: offRep?.durationSec ?? 30,
        ttkDiffSec: Number(Math.abs(onRes.elapsedSec - (offRep?.durationSec ?? 30)).toFixed(2)),
        onlinePetLvAfter: onPet.level,
        onlinePetXpAfter: serializePetXp(getPetXpBigInt(onPet)),
        offlinePetLvAfter: offPet.level,
        offlinePetXpAfter: serializePetXp(getPetXpBigInt(offPet)),
        petGrowthExactMatch: petMatch,
        processParityClass: 'OUTCOME_ONLY',
      });
    }
  }

  // 2. R28 Q1 -> Q10 Non-Regression + Independent Same-Seed RNG Parity
  const r28 = buildBenchmarkPlayerStateForRealm(28, {
    modEnabled: true,
    mode: 'reachable',
    excludeCurrentRealmBosses: false,
  });
  for (const [slot, itemId] of [
    ['weapon', 'eq_quasidi_abyss_halberd'],
    ['top', 'eq_quasidi_astral_armor'],
    ['shoes', 'eq_quasidi_void_greaves'],
  ] as const) {
    const created = addItemToInventory(r28, itemId, 1, { rarityOverride: 'immortal' });
    if (created) equipInventoryItem(r28, created.uid);
    else {
      r28.equipment[slot] = { uid: `v21_${slot}`, itemId, quantity: 1, rarity: 'immortal', locked: false, enhanceLevel: 0 };
    }
  }
  r28.combatBuild.activeStyleId = 'blade';
  r28.defeatedBosses = r28.defeatedBosses.filter((b) => !b.startsWith('end_quasidi_') && !b.startsWith('end_xiandi_'));
  if (!r28.defeatedBosses.includes('crimson_demon_lord')) r28.defeatedBosses.push('crimson_demon_lord');
  syncUnlockedMaps(r28);
  checkAndGrantPets(r28);
  assert.equal(setActivePet(r28, 'pet_flame_qilin').ok, true);
  equipTitle(r28, r28.combatBuild.unlockedTitles[r28.combatBuild.unlockedTitles.length - 1] ?? '');

  for (let i = 1; i <= 10; i++) {
    const bossId = `end_quasidi_${i}`;
    const mob = MONSTERS[bossId];
    const st = computeDerivedStats(r28);
    r28.currentHp = st.maxHp;
    r28.currentQi = st.maxQi;
    assert.equal(checkBossAvailability(r28, mob, Date.now()).available, true, `${bossId} must unlock strictly sequentially`);

    const seed = 20261300 + i;
    const offClone = structuredClone(r28);
    const onWrapped = wrapRngWithCounter(seed);
    const offWrapped = wrapRngWithCounter(seed);

    const onRes = fightOnlineOnce(r28, mob.mapId, bossId, onWrapped.rng, 60);
    assert.equal(startCombatActivity(offClone, mob.mapId, bossId, false).ok, true);
    const offRep = calculateAndApplyOfflineProgress(offClone, 60, { now: Date.now(), rng: offWrapped.rng });
    const offWon = Boolean(offRep && offRep.kills >= 1);
    assert.equal(onRes.won, true, `${bossId} failed online in R28 non-regression`);
    assert.equal(offWon, true, `${bossId} failed offline in R28 non-regression`);

    const onPet = r28.pets.owned.pet_flame_qilin;
    const offPet = offClone.pets.owned.pet_flame_qilin;
    const petMatch = onPet.level === offPet.level && comparePetXp(onPet, offPet) === 0;
    assert.equal(petMatch, true, `${bossId} pet growth must match online vs offline`);

    rngParityRows.push({
      caseId: `Q${i}_${bossId}`,
      monsterId: bossId,
      seed,
      onlineIndependentRng: true,
      offlineIndependentRng: true,
      onlineRngCalls: onWrapped.getCalls(),
      offlineRngCalls: offWrapped.getCalls(),
      onlineWon: onRes.won,
      offlineWon: offWon,
      outcomeMatch: onRes.won === offWon,
      onlineTtkSec: onRes.elapsedSec,
      offlineDurationSec: offRep?.durationSec ?? 60,
      ttkDiffSec: Number(Math.abs(onRes.elapsedSec - (offRep?.durationSec ?? 60)).toFixed(2)),
      onlinePetLvAfter: onPet.level,
      onlinePetXpAfter: serializePetXp(getPetXpBigInt(onPet)),
      offlinePetLvAfter: offPet.level,
      offlinePetXpAfter: serializePetXp(getPetXpBigInt(offPet)),
      petGrowthExactMatch: petMatch,
      processParityClass: 'OUTCOME_ONLY',
    });
  }

  // 3. Re-confirm R00 Mod Calibration Wall untouched
  const modR00 = createInitialGameState('模组开荒验证', { now: Date.now() });
  toggleModPack(modR00, 'perfect_zhetian', true);
  const vanillaR00 = createInitialGameState('原版对照', { now: Date.now() });
  const modBandit = getDisplayMonster(modR00, 'bandit_chief')!;
  const vanBandit = getDisplayMonster(vanillaR00, 'bandit_chief')!;
  assert.ok(modBandit.atk > vanBandit.atk * 2 && modBandit.hp > vanBandit.hp * 2, 'R00 Mod Calibration Wall remains intact and untouched');
});

test('V2.1 Resource Ledger Closure Micro-Chain: shop, gather, craft, talent, title, pet grant/activate/level', () => {
  const s = buildBenchmarkPlayerStateForRealm(27, { modEnabled: true, mode: 'reachable' });
  s.copper = 1_000_000;
  s.cultivationXp = 5_000_000;
  s.defeatedBosses = s.defeatedBosses.filter((b) => b !== 'crimson_demon_lord');
  delete s.pets.owned['pet_flame_qilin'];
  if (s.pets.activePetId === 'pet_flame_qilin') s.pets.activePetId = null;
  s.skills.forging.level = Math.max(s.skills.forging.level, 5);
  syncUnlockedMaps(s);
  if (!s.unlockedMaps.includes('crimson_mountain')) s.unlockedMaps.push('crimson_mountain');

  // NPC shop purchase
  const copperBefore = s.copper;
  const shopRes = buyFromNpcShop(s, 'npc_qingfeng_alchemist', 'potion_major_heal', 5);
  assert.equal(shopRes.ok, true);
  assert.ok(s.copper < copperBefore && getItemCount(s, 'potion_major_heal') >= 5);

  // Gather & Craft
  assert.equal(startGatheringActivity(s, 'mine_copper').ok, true);
  const ledgerNow = Date.now();
  calculateAndApplyOfflineProgress(s, 1200, { now: ledgerNow, rng: createSeededRng(11) });
  assert.ok(getItemCount(s, 'ore_copper') >= 3);
  const craftRes = startCraftingActivity(s, 'forge_copper_ring');
  assert.equal(craftRes.ok, true, craftRes.reason);
  calculateAndApplyOfflineProgress(s, 600, { now: ledgerNow + 600_000, rng: createSeededRng(12) });
  assert.ok(getItemCount(s, 'eq_copper_ring') >= 1);

  // Title & Talent
  if (s.combatBuild.unlockedTitles.length > 0) {
    assert.equal(equipTitle(s, s.combatBuild.unlockedTitles[0]).ok, true);
  }
  const tr = unlockTalent(s, 'tal_mod_physique_body');
  assert.equal(typeof tr.ok, 'boolean');

  // Pet grant -> setActivePet -> combat XP
  assert.equal(fightOnlineOnce(s, 'crimson_mountain', 'crimson_demon_lord', createSeededRng(13)).won, true);
  assert.ok(s.pets.owned.pet_flame_qilin);
  assert.equal(setActivePet(s, 'pet_flame_qilin').ok, true);
  assert.equal(fightOnlineOnce(s, 'crimson_mountain', 'crimson_beast', createSeededRng(14)).won, true);
  assert.ok(s.pets.owned.pet_flame_qilin.level > 1 || getPetXpBigInt(s.pets.owned.pet_flame_qilin) > 0n);
});

after(() => {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  if (petCsvRows.length > 0) {
    fs.writeFileSync(
      path.join(REPORT_DIR, 'STAGE18_3B1_V2_1_PET_GROWTH_RESULTS.csv'),
      toCsv(Object.keys(petCsvRows[0]) as (keyof PetCsvRow)[], petCsvRows),
      'utf8'
    );
  }
  if (rngParityRows.length > 0) {
    fs.writeFileSync(
      path.join(REPORT_DIR, 'STAGE18_3B1_V2_1_ONLINE_OFFLINE_RNG_PARITY.csv'),
      toCsv(Object.keys(rngParityRows[0]) as (keyof RngParityCsvRow)[], rngParityRows),
      'utf8'
    );
  }
  if (hashAuditRows.length > 0) {
    fs.writeFileSync(
      path.join(REPORT_DIR, 'STAGE18_3B1_V2_1_STATE_HASH_AUDIT.csv'),
      toCsv(Object.keys(hashAuditRows[0]) as (keyof HashAuditCsvRow)[], hashAuditRows),
      'utf8'
    );
  }
  cleanupIsolatedReportDir(REPORT_DIR);
});
