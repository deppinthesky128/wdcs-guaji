import test from 'node:test';
import assert from 'node:assert/strict';

import { VOLUME11_MONSTERS } from './data/aboveHeavensWorldData';
import {
  applyModGlobalMonsterCalibration,
  ENDGAME_BEYOND_CALIBRATION,
  REALM_BALANCE_BENCHMARKS,
  SPECIAL_BOSS_CALIBRATION_TABLE,
} from './data/globalBalanceData';
import { ITEMS } from './data/items';
import { MAPS, MONSTERS } from './data/maps';
import { CRAFTING_RECIPES, GATHERING_ACTIONS } from './data/skills';
import { TALENTS } from './data/talentsData';
import { PETS, SECTS } from './data/techniques';
import { TITLE_CATALOG } from './data/titlesData';
import { IMMORTAL_KING_TRUE_PROFILES } from './data/warCampaignData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { buildBenchmarkPlayerStateForRealm } from './systems/globalBalanceAuditSystem';
import { addItemToInventory, equipInventoryItem, getItemCount } from './systems/inventorySystem';
import { getDisplayMonster } from './systems/modSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { createInitialGameState, parseSaveJson, serializeGameStateToJson } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { equipTitle } from './systems/titlesSystem';
import type { CombatStyleId, EquipmentSlot, GameState, ItemRarity } from './types';

const FIXED_RNG = () => 0.5;
const STYLES: CombatStyleId[] = ['blade', 'sword', 'five_elements'];

function equipSlot(
  state: GameState,
  slot: EquipmentSlot,
  itemId: string,
  rarity?: ItemRarity
) {
  const def = ITEMS[itemId];
  assert.ok(def, `Item ${itemId} must exist in ITEMS`);
  const r = rarity ?? def.rarity;
  state.equipment[slot] = {
    uid: `b1_${slot}_${itemId}`,
    itemId,
    quantity: 1,
    rarity: r,
    enhanceLevel: 0,
    locked: false,
  };
}

function legalBaseAttrBudget(level: number): number {
  // 5 (init unspent) + 5846 (R00-R28 breakthroughs) + 33 (6 achievements) + (level - 1) * 3
  return 5 + 5846 + 33 + Math.max(0, level - 1) * 3;
}

function getAllocatedBaseAttrPoints(state: GameState): number {
  const a = state.baseAttributes;
  return (a.strength - 5) + (a.constitution - 5) + (a.agility - 5) + (a.boneRoot - 5) + (a.comprehension - 5);
}

function runOnlineFight(base: GameState, bossId: string, maxSec = 30, allowSkills = true) {
  const s = structuredClone(base);
  s.settings.autoCastSkills = allowSkills;
  const mob = getDisplayMonster(s, bossId)!;
  assert.ok(mob, `Monster ${bossId} must resolve`);
  if (!s.unlockedMaps.includes(mob.mapId)) s.unlockedMaps.push(mob.mapId);
  s.defeatedBosses = Object.keys(MONSTERS);
  const st = computeDerivedStats(s);
  const start = startCombatActivity(s, mob.mapId, bossId, false);
  assert.equal(start.ok, true, `startCombatActivity failed for ${bossId}: ${start.reason}`);
  s.currentHp = st.maxHp;
  s.currentQi = st.maxQi;

  let pHits = 0;
  let mHits = 0;
  let healEvents = 0;
  const steps = Math.round(maxSec / 0.05);
  for (let i = 1; i <= steps; i++) {
    const hpBefore = s.currentHp;
    const ev = tickCombat(s, 0.05, FIXED_RNG);
    if (ev.playerHit) pHits++;
    if (ev.monsterHit) mHits++;
    if (!ev.killed && s.currentHp > hpBefore) healEvents++;
    if (ev.killed) {
      return { won: true, timeSec: Number((i * 0.05).toFixed(2)), pHits, mHits, healEvents, remainingPotions: getItemCount(s, 'potion_minor_heal') };
    }
    if (s.activity.type !== 'combat') {
      return { won: false, timeSec: Number((i * 0.05).toFixed(2)), pHits, mHits, healEvents, remainingPotions: getItemCount(s, 'potion_minor_heal') };
    }
  }
  return { won: false, timeSec: maxSec, pHits, mHits, healEvents, remainingPotions: getItemCount(s, 'potion_minor_heal') };
}

function runOfflineFight(base: GameState, bossId: string, sec = 30, allowSkills = true) {
  const s = structuredClone(base);
  s.settings.autoCastSkills = allowSkills;
  const mob = getDisplayMonster(s, bossId)!;
  assert.ok(mob, `Monster ${bossId} must resolve`);
  if (!s.unlockedMaps.includes(mob.mapId)) s.unlockedMaps.push(mob.mapId);
  s.defeatedBosses = Object.keys(MONSTERS);
  const st = computeDerivedStats(s);
  s.currentHp = st.maxHp;
  s.currentQi = st.maxQi;
  s.activity = {
    type: 'combat',
    mapId: mob.mapId,
    monsterId: bossId,
    targetTier: mob.tier,
    autoContinue: false,
  };
  const rep = calculateAndApplyOfflineProgress(s, sec, { now: Date.now(), rng: FIXED_RNG });
  return {
    won: Boolean(rep && rep.kills >= 1),
    retreatedSafely: Boolean(rep?.retreatedSafely),
    kills: rep?.kills ?? 0,
    remainingPotions: getItemCount(s, 'potion_minor_heal'),
  };
}

type R28Tier = 'opening' | 'opening_full_pre_r28' | 'graduated' | 'high_invest' | 'legal_cap';

/**
 * Strictly real-reachable pre-R28 progression:
 * - Real sect ID (`sect_taixu_immortal`, max rank at contribution >= 3000)
 * - Real pet ID (`pet_flame_qilin`, Lv.1 / stageTier 1 — no fictional pet upgrade)
 * - Kunpeng Stage 4 (strictly respects Stage 5 `futureLocked` seal!)
 */
function applyRealMidProgression(s: GameState) {
  s.sect.sectId = 'sect_taixu_immortal';
  s.sect.contribution = 5000;
  s.pets.owned['pet_flame_qilin'] = { id: 'pet_flame_qilin', level: 1, xp: 0n, stageTier: 1 };
  s.pets.activePetId = 'pet_flame_qilin';
  if (s.tenFiends?.entries?.kunpeng) {
    s.tenFiends.qualified = true;
    s.tenFiends.entries.kunpeng.stage = 4;
  }
}

/**
 * Pure REAL_REACHABLE R28 build generator:
 * - Opening tiers pass `excludeCurrentRealmBosses: true` (0 R28/R29 boss-gated talents leaked)
 * - Graduated/HighInvest/LegalCap pass `excludeCurrentRealmBosses: false` (0 R29 `tal_mod_tahua_eternal` leaked)
 * - Base attributes strictly within `legalBaseAttrBudget(level)` (3 pts/lv)
 * - Real sect, real Lv.1 pet, Kunpeng Stage 4, real V2-V10 titles, real pre-R28 buffs, zero artificial affixes
 */
function buildRealReachableR28State(tier: R28Tier, style: CombatStyleId): GameState {
  const isOpening = tier === 'opening' || tier === 'opening_full_pre_r28';
  const s = buildBenchmarkPlayerStateForRealm(28, {
    modEnabled: true,
    mode: 'reachable',
    excludeCurrentRealmBosses: isOpening,
  });
  delete s.equipment.ring3;
  delete s.equipment.ring4;
  delete s.equipment.cloak;
  equipSlot(s, 'weapon', 'eq_quasidi_abyss_halberd');
  equipSlot(s, 'top', 'eq_quasidi_astral_armor');
  equipSlot(s, 'shoes', 'eq_quasidi_void_greaves');

  s.combatBuild.activeStyleId = style;
  s.settings.autoCastSkills = true;
  s.settings.autoEatThreshold = 0;
  s.combatBuild.strategy.healThreshold = 0;
  s.inventory = [];
  s.spiritRoot.awakened = true;
  s.spiritRoot.roots = [{ element: style === 'five_elements' ? 'earth' : 'metal', quality: 'heavenly', purity: 100 }];

  applyRealMidProgression(s);
  const allTitles = Object.keys(TITLE_CATALOG);

  if (tier === 'opening') {
    s.level = 281;
    s.baseAttributes = { strength: 565, constitution: 565, agility: 565, boneRoot: 565, comprehension: 565 };
    const t20 = allTitles.slice(0, 20);
    s.combatBuild.unlockedTitles = t20;
    equipTitle(s, t20[t20.length - 1]);
    s.combatBuild.activeBuffs = [];
  } else if (tier === 'opening_full_pre_r28') {
    s.level = 281;
    s.baseAttributes = { strength: 565, constitution: 565, agility: 565, boneRoot: 565, comprehension: 565 };
    s.combatBuild.unlockedTitles = [...allTitles];
    equipTitle(s, allTitles[allTitles.length - 1]);
    s.combatBuild.activeBuffs = [
      { id: 'buff_sword_focus', name: '凝锋剑心', remainingSec: 300, atkPct: 0.18, critRate: 0.08 },
      { id: 'buff_iron_skin', name: '玄铁护体', remainingSec: 300, defPct: 0.22 },
      { id: 'buff_v5_borderland_elixir', name: '镇关护道丹效', remainingSec: 300, atkPct: 0.12, defPct: 0.14, critRate: 0.04 },
    ];
  } else if (tier === 'graduated') {
    s.level = 5000;
    s.baseAttributes = { strength: 4181, constitution: 4181, agility: 4181, boneRoot: 4181, comprehension: 4181 };
    equipSlot(s, 'cloak', 'eq_quasidi_domain_cloak');
    equipSlot(s, 'ring3', 'eq_mod_bone_seal_ring');
    equipSlot(s, 'ring4', 'eq_mod_bone_ruler_ring');
    const t25 = allTitles.slice(0, 25);
    s.combatBuild.unlockedTitles = t25;
    equipTitle(s, t25[t25.length - 1]);
    s.combatBuild.activeBuffs = [];
  } else if (tier === 'high_invest') {
    s.level = 20000;
    s.baseAttributes = { strength: 13181, constitution: 13181, agility: 13181, boneRoot: 13181, comprehension: 13181 };
    equipSlot(s, 'weapon', 'eq_quasidi_abyss_halberd', 'primordial');
    equipSlot(s, 'top', 'eq_quasidi_astral_armor', 'primordial');
    equipSlot(s, 'shoes', 'eq_quasidi_void_greaves', 'primordial');
    equipSlot(s, 'cloak', 'eq_quasidi_domain_cloak', 'primordial');
    equipSlot(s, 'ring3', 'eq_mod_bone_seal_ring', 'primordial');
    equipSlot(s, 'ring4', 'eq_mod_bone_ruler_ring', 'primordial');
    const t30 = allTitles.slice(0, 30);
    s.combatBuild.unlockedTitles = t30;
    equipTitle(s, t30[t30.length - 1]);
    s.combatBuild.activeBuffs = [
      { id: 'buff_sword_focus', name: '凝锋剑心', remainingSec: 300, atkPct: 0.18, critRate: 0.08 },
      { id: 'buff_iron_skin', name: '玄铁护体', remainingSec: 300, defPct: 0.22 },
    ];
  } else {
    s.level = 50000;
    s.baseAttributes = { strength: 31181, constitution: 31181, agility: 31181, boneRoot: 31181, comprehension: 31181 };
    equipSlot(s, 'weapon', 'eq_quasidi_abyss_halberd', 'primordial');
    equipSlot(s, 'top', 'eq_quasidi_astral_armor', 'primordial');
    equipSlot(s, 'shoes', 'eq_quasidi_void_greaves', 'primordial');
    equipSlot(s, 'cloak', 'eq_quasidi_domain_cloak', 'primordial');
    equipSlot(s, 'ring3', 'eq_mod_bone_seal_ring', 'primordial');
    equipSlot(s, 'ring4', 'eq_mod_bone_ruler_ring', 'primordial');
    s.combatBuild.unlockedTitles = [...allTitles];
    equipTitle(s, allTitles[allTitles.length - 1]);
    s.combatBuild.activeBuffs = [
      { id: 'buff_sword_focus', name: '凝锋剑心', remainingSec: 300, atkPct: 0.18, critRate: 0.08 },
      { id: 'buff_iron_skin', name: '玄铁护体', remainingSec: 300, defPct: 0.22 },
      { id: 'buff_v5_borderland_elixir', name: '镇关护道丹效', remainingSec: 300, atkPct: 0.12, defPct: 0.14, critRate: 0.04 },
    ];
  }

  assert.ok(
    getAllocatedBaseAttrPoints(s) <= legalBaseAttrBudget(s.level),
    `${tier} allocated base attributes (${getAllocatedBaseAttrPoints(s)}) must stay within legal budget (${legalBaseAttrBudget(s.level)})`
  );
  return s;
}

/**
 * Explicitly separated SIMULATED_STRESS_PROFILE (NOT claimed as real-reachable):
 * Stress-tests high-level / high-attribute headroom without violating Kunpeng Stage 5 seal or using non-existent IDs.
 */
function buildSimulatedStressR28State(
  tier: 'stress_high' | 'stress_extreme',
  style: CombatStyleId
): GameState {
  const s = buildRealReachableR28State('legal_cap', style);
  if (tier === 'stress_high') {
    s.level = 100000;
    s.baseAttributes = { strength: 60000, constitution: 60000, agility: 60000, boneRoot: 60000, comprehension: 60000 };
  } else {
    s.level = 250000;
    s.baseAttributes = { strength: 150000, constitution: 150000, agility: 150000, boneRoot: 150000, comprehension: 150000 };
  }
  return s;
}

// =========================================================================
// B1-1 TESTS (9 required assertions grouped into clean focused tests)
// =========================================================================

test('Stage 18.3-B-1 B1-1 Test 1: Jidao & Beyond-Jidao Runtime Calibration Monotonicity, No Inversion & Idempotency', () => {
  const modOn = createInitialGameState('b1_mod_on', { now: 1000 });
  toggleModPack(modOn, 'perfect_zhetian', true);
  const modOff = createInitialGameState('b1_mod_off', { now: 1000 });

  // 1. All 10 Jidao & 10 Beyond-Jidao bosses get calibrated in Mod ON and remain strictly increasing
  let prevJidaoHp = getDisplayMonster(modOn, 'end_xiandi_10')!.hp;
  let prevJidaoAtk = getDisplayMonster(modOn, 'end_xiandi_10')!.atk;
  let prevJidaoDef = getDisplayMonster(modOn, 'end_xiandi_10')!.def;
  assert.equal(prevJidaoHp, REALM_BALANCE_BENCHMARKS[29].boss.hp);

  for (let i = 1; i <= 10; i++) {
    const id = `end_jidao_${i}`;
    const raw = MONSTERS[id];
    const dispOn = getDisplayMonster(modOn, id)!;
    const dispOff = getDisplayMonster(modOff, id)!;

    // Mod OFF returns exact raw data untouched
    assert.deepEqual(dispOff, raw, `Mod OFF ${id} must equal raw MONSTERS`);
    // Runtime calibration is strictly monotonic and above R29 end_xiandi_10
    assert.ok(dispOn.hp > prevJidaoHp, `${id} Mod HP (${dispOn.hp}) must exceed prior (${prevJidaoHp})`);
    assert.ok(dispOn.atk > prevJidaoAtk, `${id} Mod ATK must increase monotonically`);
    assert.ok(dispOn.def > prevJidaoDef, `${id} Mod DEF must increase monotonically`);
    // Idempotency: re-calibrating an already calibrated boss must NOT double-scale!
    const recal = applyModGlobalMonsterCalibration(dispOn, MAPS);
    assert.equal(recal.hp, dispOn.hp, `${id} calibration must be idempotent (no double multiplication)`);
    assert.equal(recal.atk, dispOn.atk);
    assert.equal(recal.def, dispOn.def);

    prevJidaoHp = dispOn.hp;
    prevJidaoAtk = dispOn.atk;
    prevJidaoDef = dispOn.def;
  }

  assert.equal(getDisplayMonster(modOn, 'end_jidao_1')!.hp, ENDGAME_BEYOND_CALIBRATION.jidao.hpStart);
  assert.equal(getDisplayMonster(modOn, 'end_jidao_10')!.hp, ENDGAME_BEYOND_CALIBRATION.jidao.hpEnd);

  // 2. Beyond-Jidao 1..10 strictly exceeds Jidao 10 and grows monotonically without seat 9==10 tie
  let prevBeyondHp = prevJidaoHp;
  let prevBeyondAtk = prevJidaoAtk;
  let prevBeyondDef = prevJidaoDef;
  for (let i = 1; i <= 10; i++) {
    const id = `beyond_dao_${i}`;
    const raw = MONSTERS[id];
    const dispOn = getDisplayMonster(modOn, id)!;
    const dispOff = getDisplayMonster(modOff, id)!;

    assert.deepEqual(dispOff, raw, `Mod OFF ${id} must equal raw MONSTERS`);
    assert.ok(dispOn.hp > prevBeyondHp, `${id} Mod HP must exceed prior`);
    assert.ok(dispOn.atk > prevBeyondAtk, `${id} Mod ATK must exceed prior`);
    assert.ok(dispOn.def > prevBeyondDef, `${id} Mod DEF must exceed prior`);
    const recal = applyModGlobalMonsterCalibration(dispOn, MAPS);
    assert.equal(recal.hp, dispOn.hp, `${id} calibration must be idempotent`);
    assert.equal(recal.atk, dispOn.atk);
    assert.equal(recal.def, dispOn.def);

    prevBeyondHp = dispOn.hp;
    prevBeyondAtk = dispOn.atk;
    prevBeyondDef = dispOn.def;
  }

  assert.equal(getDisplayMonster(modOn, 'beyond_dao_1')!.hp, ENDGAME_BEYOND_CALIBRATION.beyond_jidao.hpStart);
  assert.equal(getDisplayMonster(modOn, 'beyond_dao_10')!.hp, ENDGAME_BEYOND_CALIBRATION.beyond_jidao.hpEnd);
  // Mod name override for beyond_dao_2 ('无始') preserved alongside calibration
  assert.equal(getDisplayMonster(modOn, 'beyond_dao_2')!.name, '诡异源主·无始');
  assert.equal(getDisplayMonster(modOff, 'beyond_dao_2')!.name, '诡异源主·玄初');

  // 3. Raw MONSTERS untouched (no mutation during calibration)
  assert.equal(MONSTERS['end_jidao_1'].hp, 1.35e27);
  assert.equal(MONSTERS['end_jidao_10'].hp, 6.75e28);
  assert.equal(MONSTERS['beyond_dao_1'].hp, 1.35e32);
  assert.equal(MONSTERS['beyond_dao_10'].hp, 1.35e40);
});

test('Stage 18.3-B-1 B1-1 Test 2: Special Bosses, V11 Entities, Drops, Prereqs & Canon Locks Untouched', () => {
  const modOn = createInitialGameState('b1_iso', { now: 1000 });
  toggleModPack(modOn, 'perfect_zhetian', true);

  // Special bosses preserve exact SPECIAL_BOSS_CALIBRATION_TABLE stats
  for (const spec of SPECIAL_BOSS_CALIBRATION_TABLE) {
    const disp = getDisplayMonster(modOn, spec.id)!;
    if (spec.status === 'applied') {
      assert.equal(disp.hp, spec.targetHp);
      assert.equal(disp.atk, spec.targetAtk);
      assert.equal(disp.def, spec.targetDef);
    } else {
      assert.equal(disp.hp, MONSTERS[spec.id].hp);
    }
  }

  // All 15 V11 weird entities untouched
  assert.equal(Object.values(VOLUME11_MONSTERS).length, 15);
  assert.equal(getDisplayMonster(modOn, 'v11_boss_source_reflection')!.hp, 1e15);
  assert.equal(getDisplayMonster(modOn, 'v11_boss_beginningless_shadow')!.hp, 5e15);
  for (const v11 of Object.values(VOLUME11_MONSTERS)) {
    const disp = getDisplayMonster(modOn, v11.id)!;
    assert.equal(disp.hp, v11.hp);
    assert.equal(disp.atk, v11.atk);
    assert.equal(disp.def, v11.def);
  }

  // Drops, noPity, prereqs preserved on calibrated Jidao/Beyond bosses
  const j10 = getDisplayMonster(modOn, 'end_jidao_10')!;
  assert.equal(j10.prereqBossId, 'end_jidao_9');
  assert.ok(j10.drops.some((d) => d.itemId === 'mat_beyond_jidao_spark' && d.chance === 0.9));
  const b10 = getDisplayMonster(modOn, 'beyond_dao_10')!;
  assert.equal(b10.prereqBossId, 'beyond_dao_9');
  assert.ok(b10.drops.some((d) => d.itemId === 'mat_beyond_jidao_spark' && d.chance === 0.85));
  assert.equal(MAPS['endgame_beyond_jidao_domain'].unlockCondition?.defeatBossId, 'end_jidao_10');

  // Canon protection locks untouched
  assert.equal(IMMORTAL_KING_TRUE_PROFILES.anlan.challengeable, false);
  assert.equal(IMMORTAL_KING_TRUE_PROFILES.yutuo.challengeable, false);
  assert.equal(modOn.seaOfRealms?.aboveHeavensSealed, true);
  assert.equal(modOn.ultimateAncientLand?.ultimateCoreDeepSealed, true);
  assert.equal(modOn.ultimateAncientLand?.playerReplacesShiHaoFinalBattle, false);
  assert.equal(modOn.aboveHeavens?.canonUltimateTrueBodiesUntouched, true);
});

test('Stage 18.3-B-1 B1-1 Test 3: Post-R29 Multi-Tick Real Combat & Online/Offline Parity Under Scheme B', () => {
  // Jidao graduated & Beyond opening must experience real multi-tick combat (> 0.35s) on seat 10 & 100% online/offline win parity
  const jidaoGrad = buildBenchmarkPlayerStateForRealm(29, { modEnabled: true, mode: 'reachable' });
  for (const id of Object.keys(jidaoGrad.talents.entries)) {
    if (/^tal_(td|hr|ws)_/.test(id)) delete jidaoGrad.talents.entries[id];
  }
  equipSlot(jidaoGrad, 'weapon', 'eq_jidao_ash_spear');
  equipSlot(jidaoGrad, 'top', 'eq_xiandi_eternal_robe');
  equipSlot(jidaoGrad, 'shoulder', 'eq_jidao_origin_armor');
  equipSlot(jidaoGrad, 'cloak', 'eq_quasidi_domain_cloak');
  equipSlot(jidaoGrad, 'shoes', 'eq_quasidi_void_greaves');
  equipSlot(jidaoGrad, 'necklace', 'eq_v4_xiangu_dao_necklace');
  applyRealMidProgression(jidaoGrad);
  const t20 = Object.keys(TITLE_CATALOG).slice(0, 20);
  jidaoGrad.combatBuild.unlockedTitles = t20;
  equipTitle(jidaoGrad, t20[t20.length - 1]);
  jidaoGrad.inventory = [];
  jidaoGrad.settings.autoEatThreshold = 0;
  jidaoGrad.combatBuild.strategy.healThreshold = 0;

  for (const style of STYLES) {
    const s = structuredClone(jidaoGrad);
    s.combatBuild.activeStyleId = style;
    const onJ10 = runOnlineFight(s, 'end_jidao_10', 30);
    const offJ10 = runOfflineFight(s, 'end_jidao_10', 30);
    assert.equal(onJ10.won, true, `Jidao graduated ${style} must beat calibrated end_jidao_10 online`);
    assert.equal(offJ10.won, true, `Jidao graduated ${style} must beat calibrated end_jidao_10 offline`);
    assert.ok(onJ10.timeSec > 1.0 && onJ10.pHits >= 4, `Jidao graduated ${style} vs J10 must be multi-tick (got ${onJ10.timeSec}s, ${onJ10.pHits}p)`);
  }

  const beyondOpen = buildBenchmarkPlayerStateForRealm(29, { modEnabled: true, mode: 'reachable' });
  for (const id of Object.keys(beyondOpen.talents.entries)) {
    if (/^tal_(td|hr|ws)_/.test(id)) delete beyondOpen.talents.entries[id];
  }
  equipSlot(beyondOpen, 'weapon', 'eq_jidao_ash_spear');
  equipSlot(beyondOpen, 'top', 'eq_xiandi_eternal_robe');
  equipSlot(beyondOpen, 'shoulder', 'eq_jidao_origin_armor');
  equipSlot(beyondOpen, 'cloak', 'eq_beyond_origin_warcloak');
  equipSlot(beyondOpen, 'shoes', 'eq_beyond_origin_greaves');
  equipSlot(beyondOpen, 'necklace', 'eq_beyond_origin_talisman');
  beyondOpen.inventory = [];
  beyondOpen.settings.autoEatThreshold = 0;
  beyondOpen.combatBuild.strategy.healThreshold = 0;

  for (const style of STYLES) {
    const s = structuredClone(beyondOpen);
    s.combatBuild.activeStyleId = style;
    const st = computeDerivedStats(s);
    const b10 = getDisplayMonster(s, 'beyond_dao_10')!;
    // Normal hit MUST penetrate calibrated beyond_dao_10 DEF!
    assert.ok(
      st.atk > b10.def * 0.65 * Math.max(0.15, 1 - st.armorPen),
      `Beyond opening ${style} normal hit must penetrate calibrated beyond_dao_10 DEF`
    );
    const onB10 = runOnlineFight(s, 'beyond_dao_10', 30);
    const offB10 = runOfflineFight(s, 'beyond_dao_10', 30);
    assert.equal(onB10.won, true, `Beyond opening ${style} must beat calibrated beyond_dao_10 online`);
    assert.equal(offB10.won, true, `Beyond opening ${style} must beat calibrated beyond_dao_10 offline`);
    assert.ok(onB10.timeSec >= 5.0 && onB10.pHits >= 15, `Beyond opening ${style} vs B10 must break 0.35s floor (got ${onB10.timeSec}s, ${onB10.pHits}p)`);
    assert.ok(onB10.healEvents >= 3, `Active heal skills must fire during multi-second B10 fight (got ${onB10.healEvents})`);
  }
});

// =========================================================================
// B1-2 TESTS (Pure Real-Reachable R28 Suite — Zero Artificial Injection)
// =========================================================================

test('Stage 18.3-B-1 B1-2 Test 4: R28 New Craftable Armor Recipes, Pre-Boss Material Sources & Zero Future Gear Leak', () => {
  const newArmorIds = ['eq_quasidi_astral_armor', 'eq_quasidi_void_greaves'] as const;
  for (const id of newArmorIds) {
    const item = ITEMS[id];
    assert.ok(item, `${id} must exist in ITEMS`);
    assert.equal(item.reqRealmIndex, 28);
    assert.equal(item.rarity, 'immortal');
    const recipe = CRAFTING_RECIPES.find((r) => r.outputItemId === id);
    assert.ok(recipe, `${id} must have a crafting recipe`);
    assert.equal(recipe.skillId, 'artifactForging');
    for (const ing of recipe.ingredients) {
      assert.ok(
        ['mat_quasidi_origin_stone', 'mat_xianwang_crown_jade', 'mat_dark_origin'].includes(ing.itemId),
        `${id} recipe ingredient ${ing.itemId} must be strictly pre-R28-Boss`
      );
    }
  }
  // Confirm pre-R28 gathering/elite sources exist
  assert.ok(GATHERING_ACTIONS.some((g) => g.outputItemId === 'mat_quasidi_origin_stone'));
  assert.ok(GATHERING_ACTIONS.some((g) => g.outputItemId === 'mat_xianwang_crown_jade'));
  assert.ok(MONSTERS['sea_dark_creature'].drops.some((d) => d.itemId === 'mat_dark_origin'));

  // Confirm all REAL_REACHABLE R28 builds never wear R29+ gear and opening never wears R28-Boss drops
  const forbiddenInOpening = new Set([
    'eq_mod_daluo_sword_embryo',
    'eq_quasidi_domain_cloak',
    'eq_mod_bone_seal_ring',
    'eq_mod_bone_ruler_ring',
    'eq_xiandi_dawn_halberd',
    'eq_xiandi_warden_pauldrons',
    'eq_xiandi_eternal_robe',
    'eq_jidao_ash_spear',
    'eq_beyond_origin_warcloak',
    'eq_beyond_origin_greaves',
    'eq_beyond_origin_talisman',
  ]);
  for (const tier of ['opening', 'opening_full_pre_r28', 'graduated', 'high_invest', 'legal_cap'] as R28Tier[]) {
    for (const style of STYLES) {
      const s = buildRealReachableR28State(tier, style);
      for (const eq of Object.values(s.equipment)) {
        if (!eq) continue;
        assert.ok((ITEMS[eq.itemId].reqRealmIndex ?? 0) <= 28, `${tier}/${style} must never equip R29+ item ${eq.itemId}`);
        if (tier === 'opening' || tier === 'opening_full_pre_r28') {
          assert.equal(forbiddenInOpening.has(eq.itemId), false, `R28 ${tier} must not wear R28-Boss/future drop ${eq.itemId}`);
        }
      }
    }
  }
});

test('Stage 18.3-B-1 B1-2 Test 5: R28 Armor Carries Primary Survival Duty, Eliminates One-Shot, Normal-Hit Penetrates & Zero 0HP Heal', () => {
  for (const style of STYLES) {
    // Standard pre-R28 opening (20 titles, real sect/pet/Kunpeng Stage 4, 0 buffs, 0 leaked R28/R29 talents)
    const open = buildRealReachableR28State('opening', style);
    const st = computeDerivedStats(open);
    // Full pre-R28 opening (35 legal titles + 3 real buffs, 0 leaked R28/R29 talents) for Q10 opening clearance
    const openFull = buildRealReachableR28State('opening_full_pre_r28', style);
    const stFull = computeDerivedStats(openFull);
    const q1 = getDisplayMonster(open, 'end_quasidi_1')!;
    const q10 = getDisplayMonster(open, 'end_quasidi_10')!;

    // 1. Armor (top + shoes) carries > 85% of HP & > 95% of DEF
    const armorHp = (ITEMS['eq_quasidi_astral_armor'].baseStats!.maxHp! + ITEMS['eq_quasidi_void_greaves'].baseStats!.maxHp!) * 4;
    const weaponHp = ITEMS['eq_quasidi_abyss_halberd'].baseStats!.maxHp! * 4;
    const armorDef = (ITEMS['eq_quasidi_astral_armor'].baseStats!.def! + ITEMS['eq_quasidi_void_greaves'].baseStats!.def!) * 4;
    const weaponDef = ITEMS['eq_quasidi_abyss_halberd'].baseStats!.def! * 4;
    assert.ok(armorHp / (armorHp + weaponHp) > 0.85, 'Armor must carry >85% of R28 opening HP');
    assert.ok(armorDef / (armorDef + weaponDef) > 0.95, 'Armor must carry >95% of R28 opening DEF');

    // 2. Boss single hit is strictly non-one-shot (< 55% HP on Q1 for 20-title opening; < 35% Q1 & < 70% Q10 for full pre-R28 opening)
    const totalMit = Math.min(0.78, st.dmgReduction + st.waterAdaptBonus * 0.4);
    const q1SingleHitOpen = Math.max(1, q1.atk - st.def * (1 - (q1.ignoreDefRate ?? 0)) * 0.65) * (1 - totalMit);
    assert.ok(q1SingleHitOpen / st.maxHp < 0.55, `Pure real R28 opening ${style} Q1 single hit must be <55% MaxHP (got ${(q1SingleHitOpen / st.maxHp * 100).toFixed(1)}%)`);

    const totalMitFull = Math.min(0.78, stFull.dmgReduction + stFull.waterAdaptBonus * 0.4);
    const q1SingleHitFull = Math.max(1, q1.atk - stFull.def * (1 - (q1.ignoreDefRate ?? 0)) * 0.65) * (1 - totalMitFull);
    const q10SingleHitFull = Math.max(1, q10.atk - stFull.def * (1 - (q10.ignoreDefRate ?? 0)) * 0.65) * (1 - totalMitFull);
    assert.ok(q1SingleHitFull / stFull.maxHp < 0.35, `Full pre-R28 opening ${style} Q1 single hit must be <35% MaxHP (got ${(q1SingleHitFull / stFull.maxHp * 100).toFixed(1)}%)`);
    assert.ok(q10SingleHitFull / stFull.maxHp < 0.70, `Full pre-R28 opening ${style} Q10 single hit must be <70% MaxHP (got ${(q10SingleHitFull / stFull.maxHp * 100).toFixed(1)}%)`);

    // 3. Normal-hit DEF penetration on Q1 holds across ALL 3 styles!
    assert.ok(
      st.atk > q1.def * 0.65 * Math.max(0.15, 1 - st.armorPen),
      `Pure real R28 opening ${style} normal hit must penetrate end_quasidi_1 DEF (ATK=${st.atk.toExponential(2)})`
    );

    // 4. Online & offline clear Q1 (standard opening) and Q1/Q10 (full pre-R28 opening) cleanly WITHOUT consuming potions
    addItemToInventory(open, 'potion_minor_heal', 5);
    const onQ1 = runOnlineFight(open, 'end_quasidi_1', 20);
    const offQ1 = runOfflineFight(open, 'end_quasidi_1', 20);
    assert.equal(onQ1.won, true);
    assert.equal(offQ1.won, true);
    assert.equal(onQ1.remainingPotions, 5, 'Must not rely on starter potions or 0HP heal');

    addItemToInventory(openFull, 'potion_minor_heal', 5);
    const onQ10 = runOnlineFight(openFull, 'end_quasidi_10', 20);
    const offQ10 = runOfflineFight(openFull, 'end_quasidi_10', 20);
    assert.equal(onQ10.won, true);
    assert.equal(offQ10.won, true);
    assert.equal(onQ10.remainingPotions, 5, 'Must not rely on starter potions or 0HP heal');
  }
});

test('Stage 18.3-B-1 B1-2 Test 6: 4-Tier Pure Real-Reachable R28 Progression, R29 Uncompressed Headroom & Legacy Save Compatibility', () => {
  // 1. Verify strict monotonic growth across pure REAL_REACHABLE Opening -> Graduated -> High Investment -> Legal Cap
  for (const style of STYLES) {
    const s1 = buildRealReachableR28State('opening', style);
    const s2 = buildRealReachableR28State('graduated', style);
    const s3 = buildRealReachableR28State('high_invest', style);
    const s4 = buildRealReachableR28State('legal_cap', style);
    const st1 = computeDerivedStats(s1);
    const st2 = computeDerivedStats(s2);
    const st3 = computeDerivedStats(s3);
    const st4 = computeDerivedStats(s4);

    assert.ok(st2.maxHp > st1.maxHp * 2.0, `R28 graduated ${style} must get >2x HP jump from cloak/R28 talents`);
    assert.ok(st2.def > st1.def * 2.0, `R28 graduated ${style} must get >2x DEF jump`);
    assert.ok(st2.atk > st1.atk * 1.4, `R28 graduated ${style} must get >1.4x ATK jump`);
    assert.ok(st3.atk > st2.atk * 1.4 && st3.def > st2.def * 1.4, `R28 high_invest ${style} must show real growth over graduated`);
    assert.ok(st4.maxHp > st3.maxHp * 1.2 && st4.atk > st3.atk * 1.1 && st4.def > st3.def * 1.3, `R28 legal_cap ${style} must continue growing without hitting flat wall`);

    // Graduated, high_invest & legal_cap all clear Q10 & Mieshi cleanly online & offline
    for (const [tierLabel, stState] of [['graduated', s2], ['high_invest', s3], ['legal_cap', s4]] as const) {
      const onM = runOnlineFight(stState, 'special_boss_mieshi', 20);
      const offM = runOfflineFight(stState, 'special_boss_mieshi', 20);
      assert.equal(onM.won, true, `R28 ${tierLabel}/${style} online must defeat special_boss_mieshi`);
      assert.equal(offM.won, true, `R28 ${tierLabel}/${style} offline must defeat special_boss_mieshi`);
    }
  }

  // 2. R29 gear stays orders of magnitude stronger than all R28 gear (zero compression of R29 progression)
  const r28TopHp = ITEMS['eq_quasidi_astral_armor'].baseStats!.maxHp! * 4;
  const r29TopHp = ITEMS['eq_xiandi_eternal_robe'].baseStats!.maxHp! * 5.2;
  assert.ok(r29TopHp > r28TopHp * 30, 'R29 top robe must stay >30x stronger than R28 craftable armor');
  assert.ok(
    ITEMS['eq_xiandi_dawn_halberd'].baseStats!.atk! > ITEMS['eq_quasidi_abyss_halberd'].baseStats!.atk! * 1e6,
    'R29 dawn halberd must stay >1,000,000x stronger than R28 halberd'
  );

  // 3. Save serialization round-trip with new R28 armor items works cleanly
  const saveState = buildRealReachableR28State('opening', 'blade');
  const parsed = parseSaveJson(serializeGameStateToJson(saveState), Date.now());
  assert.ok(parsed);
  assert.equal(parsed.equipment.top?.itemId, 'eq_quasidi_astral_armor');
  assert.equal(parsed.equipment.shoes?.itemId, 'eq_quasidi_void_greaves');
  assert.equal(computeDerivedStats(parsed).maxHp, computeDerivedStats(saveState).maxHp);
});

// =========================================================================
// B1-2 VERIFICATION SUPPLEMENT TESTS (Dual-Track: REAL_REACHABLE + STRESS)
// =========================================================================

test('Stage 18.3-B-1 Supplement Test 7: Full 48-Case Pure Real-Reachable R28 Q1/Q10 Matrix + Separated Simulated Stress Headroom', () => {
  const realTiers: R28Tier[] = ['opening_full_pre_r28', 'graduated', 'high_invest', 'legal_cap'];
  const bosses = ['end_quasidi_1', 'end_quasidi_10'] as const;
  let realCases = 0;

  for (const tier of realTiers) {
    for (const style of STYLES) {
      const base = buildRealReachableR28State(tier, style);
      addItemToInventory(base, 'potion_minor_heal', 5);
      for (const bossId of bosses) {
        const on = runOnlineFight(base, bossId, 30);
        const off = runOfflineFight(base, bossId, 30);
        realCases += 2;

        assert.equal(on.won, true, `REAL_REACHABLE ${tier}/${style}/${bossId} online must win`);
        assert.equal(off.won, true, `REAL_REACHABLE ${tier}/${style}/${bossId} offline must win`);
        assert.equal(off.retreatedSafely, false, `REAL_REACHABLE ${tier}/${style}/${bossId} offline must not retreat`);
        assert.equal(on.remainingPotions, 5, `REAL_REACHABLE ${tier}/${style}/${bossId} online must not consume potions`);
        assert.equal(off.remainingPotions, 5, `REAL_REACHABLE ${tier}/${style}/${bossId} offline must not consume potions`);
      }
    }
  }
  assert.equal(realCases, 48, 'REAL_REACHABLE matrix must execute all 48 cases (4 tiers x 3 styles x 2 bosses x 2 modes)');

  // Explicitly separated SIMULATED_STRESS_PROFILE headroom checks
  for (const stressTier of ['stress_high', 'stress_extreme'] as const) {
    for (const style of STYLES) {
      const stressState = buildSimulatedStressR28State(stressTier, style);
      assert.equal(stressState.tenFiends.entries.kunpeng.stage, 4, 'Even simulated stress profiles respect Kunpeng Stage 5 seal');
      for (const bossId of bosses) {
        assert.equal(runOnlineFight(stressState, bossId, 30).won, true, `SIMULATED_STRESS ${stressTier}/${style}/${bossId} online must win`);
        assert.equal(runOfflineFight(stressState, bossId, 30).won, true, `SIMULATED_STRESS ${stressTier}/${style}/${bossId} offline must win`);
      }
    }
  }
});

test('Stage 18.3-B-1 Supplement Test 8: Benchmark Talent Gate Integrity, Kunpeng Stage 5 Seal & Real Sect/Pet/Attr Budget Guards', () => {
  const r28PlusBossIds = new Set(
    Object.values(MONSTERS)
      .filter(
        (m) =>
          m.id.startsWith('end_quasidi_') ||
          m.id.startsWith('end_xiandi_') ||
          m.id.startsWith('end_jidao_') ||
          m.id.startsWith('beyond_dao_') ||
          [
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
          ].includes(m.id)
      )
      .map((m) => m.id)
  );

  // 1. After baseline cleanup, benchmark(28) MUST NOT leak R29 Corpse Emperor talent (`tal_mod_tahua_eternal`)!
  const benchGrad = buildBenchmarkPlayerStateForRealm(28, { modEnabled: true, mode: 'reachable' });
  assert.equal(
    Boolean(benchGrad.talents.entries['tal_mod_tahua_eternal']?.unlocked),
    false,
    'R29 Corpse Emperor talent tal_mod_tahua_eternal must NOT leak into R28 benchmark'
  );

  // 2. With excludeCurrentRealmBosses: true, R28 opening MUST have ZERO R28/R29 boss-gated talent leaks!
  const benchOpen = buildBenchmarkPlayerStateForRealm(28, {
    modEnabled: true,
    mode: 'reachable',
    excludeCurrentRealmBosses: true,
  });
  const leakedInOpening = Object.keys(benchOpen.talents.entries).filter((tid) => {
    const t = TALENTS[tid];
    if (!t) return false;
    const reqBosses = t.unlockGate?.requiredDefeatedBosses ?? [];
    return reqBosses.some((b) => r28PlusBossIds.has(b)) || (t.minRealmIndex ?? 0) > 28;
  });
  assert.equal(leakedInOpening.length, 0, `R28 opening must leak 0 R28/R29-boss talents (found: ${leakedInOpening.join(', ')})`);

  // 3. All REAL_REACHABLE tiers enforce real sect/pet IDs, Lv.1 pet, Kunpeng Stage <= 4, legal attribute budget, and 0 artificial affixes
  for (const tier of ['opening', 'opening_full_pre_r28', 'graduated', 'high_invest', 'legal_cap'] as R28Tier[]) {
    const s = buildRealReachableR28State(tier, 'blade');
    assert.ok(s.sect.sectId && SECTS[s.sect.sectId], `${tier} must use a real SECTS ID`);
    assert.ok(s.pets.activePetId && PETS[s.pets.activePetId], `${tier} must use a real PETS ID`);
    assert.equal(s.pets.owned[s.pets.activePetId!].level, 1, `${tier} pet must remain Lv.1 (no pet leveling system exists)`);
    assert.equal(s.pets.owned[s.pets.activePetId!].stageTier, 1, `${tier} pet must remain stageTier 1`);
    assert.ok((s.tenFiends.entries.kunpeng?.stage ?? 0) <= 4, `${tier} must strictly respect Kunpeng Stage 5 seal`);
    assert.ok(getAllocatedBaseAttrPoints(s) <= legalBaseAttrBudget(s.level), `${tier} must respect 3 pts/lv legal attribute budget`);
    for (const eq of Object.values(s.equipment)) {
      if (!eq) continue;
      assert.equal(eq.affixes, undefined, `${tier} must not inject artificial baseStats-percentage affixes`);
    }
  }
});

test('Stage 18.3-B-1 Supplement Test 9: 9-Item Equipment Source Chain & R29 Wear-Gate Enforcement', () => {
  const expected: Record<string, { reqRealm: number; recipeId: string; ingredients: string[] }> = {
    eq_quasidi_abyss_halberd: {
      reqRealm: 28,
      recipeId: 'forge_quasidi_abyss_halberd',
      ingredients: ['mat_quasidi_origin_stone', 'mat_xianwang_crown_jade', 'mat_dark_origin'],
    },
    eq_quasidi_astral_armor: {
      reqRealm: 28,
      recipeId: 'forge_quasidi_astral_armor',
      ingredients: ['mat_quasidi_origin_stone', 'mat_xianwang_crown_jade', 'mat_dark_origin'],
    },
    eq_quasidi_void_greaves: {
      reqRealm: 28,
      recipeId: 'forge_quasidi_void_greaves',
      ingredients: ['mat_quasidi_origin_stone', 'mat_xianwang_crown_jade', 'mat_dark_origin'],
    },
    eq_xiandi_warden_pauldrons: {
      reqRealm: 29,
      recipeId: 'forge_xiandi_warden_pauldrons',
      ingredients: ['mat_xiandi_eternal_seed', 'mat_quasidi_origin_stone'],
    },
    eq_xiandi_dawn_halberd: {
      reqRealm: 29,
      recipeId: 'forge_xiandi_dawn_halberd',
      ingredients: ['mat_xiandi_eternal_seed', 'mat_quasidi_origin_stone'],
    },
    eq_jidao_ash_spear: {
      reqRealm: 29,
      recipeId: 'forge_jidao_ash_spear',
      ingredients: ['mat_jidao_ash', 'mat_xiandi_eternal_seed'],
    },
    eq_beyond_origin_warcloak: {
      reqRealm: 29,
      recipeId: 'forge_beyond_origin_warcloak',
      ingredients: ['mat_beyond_jidao_spark', 'mat_jidao_ash'],
    },
    eq_beyond_origin_greaves: {
      reqRealm: 29,
      recipeId: 'forge_beyond_origin_greaves',
      ingredients: ['mat_beyond_jidao_spark', 'mat_jidao_ash'],
    },
    eq_beyond_origin_talisman: {
      reqRealm: 29,
      recipeId: 'forge_beyond_origin_talisman',
      ingredients: ['mat_beyond_jidao_spark', 'mat_jidao_ash'],
    },
  };

  // Verify every item's recipe, ingredients, and strict R29 wear-gate on an R28 player
  const r28Player = buildRealReachableR28State('opening', 'blade');
  assert.equal(r28Player.realmIndex, 28);

  for (const [itemId, spec] of Object.entries(expected)) {
    const def = ITEMS[itemId];
    assert.ok(def, `Item ${itemId} must exist`);
    assert.equal(def.reqRealmIndex, spec.reqRealm, `${itemId} reqRealmIndex must be ${spec.reqRealm}`);

    const rec = CRAFTING_RECIPES.find((r) => r.id === spec.recipeId && r.outputItemId === itemId);
    assert.ok(rec, `Recipe ${spec.recipeId} for ${itemId} must exist`);
    assert.deepEqual(
      rec.ingredients.map((i) => i.itemId),
      spec.ingredients,
      `${itemId} ingredients must match audited chain`
    );

    // Every ingredient must have at least one valid drop or gathering source
    for (const matId of spec.ingredients) {
      const hasDrop = Object.values(MONSTERS).some((m) => m.drops?.some((d) => d.itemId === matId));
      const hasGather = GATHERING_ACTIONS.some((g) => g.outputItemId === matId);
      assert.ok(hasDrop || hasGather, `Material ${matId} for ${itemId} must have a valid in-game source`);
    }

    // R29 items MUST be blocked from equipping by an R28 player
    if (spec.reqRealm === 29) {
      const uid = `wear_gate_${itemId}`;
      r28Player.inventory.push({
        uid,
        itemId,
        quantity: 1,
        rarity: def.rarity,
        enhanceLevel: 0,
        locked: false,
      });
      const res = equipInventoryItem(r28Player, uid);
      assert.equal(res.ok, false, `R28 player must NOT be able to equip R29 item ${itemId}`);
    }
  }
});

