import test from 'node:test';
import assert from 'node:assert/strict';

import {
  applyModGlobalMonsterCalibration,
  getIntraRealmMapGradient,
  REALM_BALANCE_BENCHMARKS,
  SPECIAL_BOSS_CALIBRATION_TABLE,
} from './data/globalBalanceData';
import { MAPS, MONSTERS } from './data/maps';
import { GATHERING_ACTIONS } from './data/skills';
import { getTitleDefinition, TITLE_PASSIVE_RATIO } from './data/titlesData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  checkBossAvailability,
  getEffectiveRespawnSec,
  startCombatActivity,
  tickCombat,
} from './systems/combatSystem';
import { advanceGame } from './systems/engine';
import {
  auditAll30RealmPlayerPanels,
  auditAllMonstersInMode,
  auditBenchmarkRatiosAndSpecialBosses,
  buildBenchmarkPlayerStateForRealm,
} from './systems/globalBalanceAuditSystem';
import { getDisplayMonster } from './systems/modSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { createInitialGameState, parseSaveJson } from './systems/saveSystem';
import {
  addSkillXp,
  getEffectiveGatheringXpMult,
  getGatheringSkillBonuses,
  getMasteryBonuses,
  getTotalGatheringXpToMax,
  xpForSkillLevel,
} from './systems/skillSystem';
import { computeDerivedStats } from './systems/statsSystem';
import {
  computeTitleStatBonuses,
  equipTitle,
  getTitleLibraryEntries,
  syncUnlockedTitles,
} from './systems/titlesSystem';
import {
  enterVirtualGodRealm,
  getVirtualGodRestCooldownRemainingSec,
  restVirtualGodSpirit,
  VIRTUAL_GOD_REST_COOLDOWN_SEC,
} from './systems/virtualGodRealmSystem';
import {
  GATED_MOD_VOLUME_TABS,
  GatedModVolumeTabId,
  isMapVisibleInWorldMap,
  isModVolumeMenuUnlocked,
} from './systems/volumeVisibilitySystem';

const FIXED_RNG = () => 0.5;

test('Group A Test 1: Gathering XP Curve (Lv.1->999) strictly steep post-Lv.99 & ~24h at 10x speed on top material', () => {
  // Strictly monotonic increasing from Lv.1 to Lv.998
  let prev = 0;
  for (let lvl = 1; lvl < 999; lvl++) {
    const req = xpForSkillLevel(lvl, 'herbalism');
    assert.ok(Number.isFinite(req) && req > prev, `XP at Lv.${lvl} (${req}) must exceed Lv.${lvl - 1} (${prev})`);
    prev = req;
  }

  // Post-Lv.99 must be much steeper than pre-Lv.99
  const xp99 = xpForSkillLevel(99, 'mining');
  const xp500 = xpForSkillLevel(500, 'mining');
  const xp998 = xpForSkillLevel(998, 'mining');
  assert.ok(xp500 > xp99 * 10, `Lv.500 XP (${xp500}) should dwarf Lv.99 XP (${xp99})`);
  assert.ok(xp998 > xp500 * 5, `Lv.998 XP (${xp998}) should dwarf Lv.500 XP (${xp500})`);

  // Extreme late-game skillXpMult is damped for gathering so it cannot cheese Lv.999 in minutes
  assert.ok(getEffectiveGatheringXpMult(500, 50) <= 3.01, 'Pre-99 gathering XP mult capped <= 3x');
  assert.ok(getEffectiveGatheringXpMult(500, 120) <= 1.51, 'Post-99 gathering XP mult capped <= 1.5x');

  // Verify realistic time to Lv.999 at 10x speed on highest-tier gathering action
  const topAction = [...GATHERING_ACTIONS].sort((a, b) => b.xpGain / b.durationSec - a.xpGain / a.durationSec)[0];
  assert.ok(topAction, 'Top gathering action must exist');
  const totalXpNeeded = getTotalGatheringXpToMax(topAction.skillId);
  const maxMasterySpeed = getMasteryBonuses(99).speedMult;
  const maxGatherSpeed = 1 + getGatheringSkillBonuses(999).speedBonusPct;
  const effDur = Math.max(0.6, topAction.durationSec / (maxMasterySpeed * maxGatherSpeed));
  const effXpPerSimSec = (topAction.xpGain * getEffectiveGatheringXpMult(100, 200)) / effDur;
  const simSeconds = totalXpNeeded / effXpPerSimSec;
  const realHoursAt10x = simSeconds / (10 * 3600);
  assert.ok(
    realHoursAt10x >= 18 && realHoursAt10x <= 30,
    `Expected ~24h at 10x speed on top material (${topAction.id}), got ${realHoursAt10x.toFixed(2)}h`
  );

  // One single late-game gathering completion at Lv.99 must NOT jump dozens of levels
  const lv99Start = { id: topAction.skillId, level: 99, xp: 0 };
  const afterOne = addSkillXp(lv99Start, Math.round(topAction.xpGain * 1.5), topAction.skillId);
  assert.ok(afterOne.levelsGained <= 1, `Single completion at Lv.99 gained ${afterOne.levelsGained} levels`);
});

test('Group A Test 2: Elite & Boss Respawn Cooldowns extended via getEffectiveRespawnSec & accelerated by gameSpeed', () => {
  const elite = Object.values(MONSTERS).find((m) => m.tier === 'elite');
  const regBoss = MONSTERS['bandit_chief'];
  const endgameBoss = MONSTERS['special_boss_copper_coffin_lord'];
  assert.ok(elite && regBoss && endgameBoss);

  // Raw MONSTERS respawnSec untouched for compatibility
  assert.equal(regBoss.respawnSec, 600);
  assert.equal(endgameBoss.respawnSec, 21600);

  // Effective idle combat cooldowns strictly increased
  assert.ok(getEffectiveRespawnSec(elite) >= 300, 'Elite effective respawn >= 300s');
  assert.ok(getEffectiveRespawnSec(regBoss) >= 1200, 'Regular boss effective respawn >= 1200s');
  assert.ok(getEffectiveRespawnSec(endgameBoss) > endgameBoss.respawnSec!, 'Endgame boss effective respawn extended');

  // Game speed acceleration: 10x speed drains bossRespawns 10x faster than 1x
  const state1x = createInitialGameState('速测1X', { now: 1000 });
  const state10x = createInitialGameState('速测10X', { now: 1000 });
  state1x.settings.gameSpeed = 1;
  state10x.settings.gameSpeed = 10;
  const baseNow = Date.now();
  const targetRespawnAt = baseNow + 300_000;
  state1x.bossRespawns = { [elite.id]: targetRespawnAt };
  state10x.bossRespawns = { [elite.id]: targetRespawnAt };

  advanceGame(state1x, 0.5, { now: Date.now(), speedMultiplier: 1, rng: FIXED_RNG });
  advanceGame(state10x, 0.5, { now: Date.now(), speedMultiplier: 10, rng: FIXED_RNG });

  const delta1x = targetRespawnAt - state1x.bossRespawns[elite.id];
  const delta10x = targetRespawnAt - state10x.bossRespawns[elite.id];
  assert.equal(delta1x, 0, 'At 1x speed, timestamp relies purely on wall-clock');
  assert.equal(delta10x, 4500, 'At 10x speed, 0.5 real second subtracts 4.5s extra (+0.5s wall-clock = 10x)');

  // After 34 real seconds (68 * 0.5s) of advanceGame at 10x, a 300s respawn finishes (> 300s drained)
  const sFast = createInitialGameState('十倍重生', { now: 1000 });
  sFast.settings.gameSpeed = 10;
  const now0 = Date.now();
  sFast.bossRespawns = { [elite.id]: now0 + 300_000 };
  for (let i = 0; i < 68; i++) {
    advanceGame(sFast, 0.5, { now: Date.now(), speedMultiplier: 10, rng: FIXED_RNG });
  }
  assert.equal(
    checkBossAvailability(sFast, elite, now0 + 34_000).available,
    true,
    '300s cooldown must finish in <=34s at 10x speed'
  );
});

test('Group A Test 3: Virtual God Realm restVirtualGodSpirit enforces 30-minute (1800s) cooldown', () => {
  assert.equal(VIRTUAL_GOD_REST_COOLDOWN_SEC, 1800);
  const state = createInitialGameState('虚神试炼者', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 5;
  enterVirtualGodRealm(state, 10_000);

  // Fatigue 0 -> does not burn cooldown
  const noFatigueRes = restVirtualGodSpirit(state, 20_000);
  assert.equal(noFatigueRes.ok, true);
  assert.equal(getVirtualGodRestCooldownRemainingSec(state, 20_000), 0);

  // Add fatigue -> first rest succeeds
  state.virtualGodRealm!.fatigue = 65;
  const t0 = 100_000;
  const firstRes = restVirtualGodSpirit(state, t0);
  assert.equal(firstRes.ok, true);
  assert.ok(state.virtualGodRealm!.fatigue < 65);
  assert.equal(state.virtualGodRealm!.lastRestAt, t0);

  // 1 minute later -> blocked with 1740s remaining
  state.virtualGodRealm!.fatigue = 50;
  const tooSoon = restVirtualGodSpirit(state, t0 + 60_000);
  assert.equal(tooSoon.ok, false);
  assert.equal(getVirtualGodRestCooldownRemainingSec(state, t0 + 60_000), 1740);

  // 29m59s later -> still blocked (1s left)
  assert.equal(restVirtualGodSpirit(state, t0 + 1799_000).ok, false);

  // Exactly 30 minutes (1800s) later -> succeeds again when fatigued
  state.virtualGodRealm!.fatigue = 80;
  state.virtualGodRealm!.lastFatigueUpdateAt = t0 + 1800_000;
  const afterCooldown = restVirtualGodSpirit(state, t0 + 1800_000);
  assert.equal(afterCooldown.ok, true);
  assert.equal(getVirtualGodRestCooldownRemainingSec(state, t0 + 1800_000), 1800);
});

test('Group A Test 4: Left Sidebar 8 Later Mod Volumes & World Map Visibility Gating', () => {
  const gatedTabs: GatedModVolumeTabId[] = [...GATED_MOD_VOLUME_TABS];

  // 1. Mod OFF -> all 8 locked
  const baseState = createInitialGameState('门禁测试', { now: 1000 });
  for (const tab of gatedTabs) {
    assert.equal(isModVolumeMenuUnlocked(baseState, tab), false, `Mod OFF must hide ${tab}`);
  }

  // 2. Mod ON on fresh R00 save -> STILL all 8 locked!
  toggleModPack(baseState, 'perfect_zhetian', true);
  for (const tab of gatedTabs) {
    assert.equal(
      isModVolumeMenuUnlocked(baseState, tab),
      false,
      `Mod ON alone without any volume prerequisite must hide ${tab}`
    );
  }

  // 3. Each volume unlocks when ANY ONE of its specific non-Mod prerequisites is met
  // upperRealm (4 OR conditions)
  {
    const s = createInitialGameState('v4', { now: 1000 });
    toggleModPack(s, 'perfect_zhetian', true);
    s.virtualGodRealm!.clearedTrials = ['vgr_trial_arena_1', 'vgr_trial_beast_gauntlet'];
    assert.equal(isModVolumeMenuUnlocked(s, 'upperRealm'), true, 'upperRealm unlocks via >=2 VGR trials');
  }
  // nineHeavens (realm >= 20 OR xiangu/academy)
  {
    const s = createInitialGameState('v5', { now: 1000 });
    toggleModPack(s, 'perfect_zhetian', true);
    s.realmIndex = 20;
    assert.equal(isModVolumeMenuUnlocked(s, 'nineHeavens'), true, 'nineHeavens unlocks via realm >= 20');
  }
  // exoticRealm (realm >= 21 OR V5 imperial pass/clue)
  {
    const s = createInitialGameState('v6', { now: 1000 });
    toggleModPack(s, 'perfect_zhetian', true);
    s.lore.plotFlags.push('flag_v5_exotic_history_clue');
    assert.equal(isModVolumeMenuUnlocked(s, 'exoticRealm'), true, 'exoticRealm unlocks via V5 clue');
  }
  // borderWar (realm >= 22 OR V6 crossing OR flag_v7_exotic_war_prelude)
  {
    const s = createInitialGameState('v7', { now: 1000 });
    toggleModPack(s, 'perfect_zhetian', true);
    s.lore.plotFlags.push('flag_v7_exotic_war_prelude');
    assert.equal(isModVolumeMenuUnlocked(s, 'borderWar'), true, 'borderWar unlocks via V7 prelude flag');
  }
  // immortalDomain (realm >= 22 OR flag_v8_sea_of_realms_prelude)
  {
    const s = createInitialGameState('v8', { now: 1000 });
    toggleModPack(s, 'perfect_zhetian', true);
    s.lore.plotFlags.push('flag_v8_sea_of_realms_prelude');
    assert.equal(isModVolumeMenuUnlocked(s, 'immortalDomain'), true, 'immortalDomain unlocks via V8 prelude flag');
  }
  // seaOfRealms (flag_v9_sea_of_realms_coords)
  {
    const s = createInitialGameState('v9', { now: 1000 });
    toggleModPack(s, 'perfect_zhetian', true);
    s.realmIndex = 27; // Realm alone does NOT unlock seaOfRealms without coords!
    assert.equal(isModVolumeMenuUnlocked(s, 'seaOfRealms'), false, 'seaOfRealms requires coords flag');
    s.lore.plotFlags.push('flag_v9_sea_of_realms_coords');
    assert.equal(isModVolumeMenuUnlocked(s, 'seaOfRealms'), true, 'seaOfRealms unlocks via coords flag');
  }
  // ultimateAncientLand (ANY 1 of 7 dam-crossing prerequisites)
  {
    const s = createInitialGameState('v10', { now: 1000 });
    toggleModPack(s, 'perfect_zhetian', true);
    s.lore.plotFlags.push('flag_v10_dam_far_side_coords');
    assert.equal(isModVolumeMenuUnlocked(s, 'ultimateAncientLand'), true, 'ultimateAncientLand unlocks via 1/7 dam prereq');
  }
  // aboveHeavens (realm >= 27 OR flag_v11_above_heavens_coords)
  {
    const s = createInitialGameState('v11', { now: 1000 });
    toggleModPack(s, 'perfect_zhetian', true);
    s.lore.plotFlags.push('flag_v11_above_heavens_coords');
    assert.equal(isModVolumeMenuUnlocked(s, 'aboveHeavens'), true, 'aboveHeavens unlocks via V10 coords');
  }

  // 4. World Map visibility hides all un-unlocked maps and maps in locked Mod volumes
  const mapTestState = createInitialGameState('地图可见', { now: 1000 });
  toggleModPack(mapTestState, 'perfect_zhetian', true);
  assert.equal(isMapVisibleInWorldMap(mapTestState, MAPS.novice_village), true, 'Unlocked starter map visible');
  const lockedVanillaMap = Object.values(MAPS).find((m) => !mapTestState.unlockedMaps.includes(m.id) && !m.modId);
  assert.ok(lockedVanillaMap);
  assert.equal(isMapVisibleInWorldMap(mapTestState, lockedVanillaMap), false, 'Un-unlocked map must be hidden');
  const lockedV11Map = Object.values(MAPS).find((m) => m.regionGroup === 'above_heavens');
  assert.ok(lockedV11Map);
  mapTestState.unlockedMaps.push(lockedV11Map.id);
  assert.equal(
    isMapVisibleInWorldMap(mapTestState, lockedV11Map),
    false,
    'Map of locked Mod volume remains hidden even if map ID is in unlockedMaps'
  );
  mapTestState.lore.plotFlags.push('flag_v11_above_heavens_coords');
  assert.equal(
    isMapVisibleInWorldMap(mapTestState, lockedV11Map),
    true,
    'Map becomes visible once both map unlocked AND its Mod volume unlocked'
  );
});

test('Group A Test 5: Title Library System grants 100% equipped bonus + 1/4 (25%) passive bonus per owned title', () => {
  assert.equal(TITLE_PASSIVE_RATIO, 0.25);
  const state = createInitialGameState('称号宗师', { now: 1000 });
  const baseStats = computeDerivedStats(state);

  // Empty title library -> strictly zero bonus
  const emptyBonus = computeTitleStatBonuses(state);
  assert.equal(emptyBonus.ownedTitles.length, 0);
  assert.equal(emptyBonus.total.atkPct, 0);
  assert.equal(emptyBonus.total.maxHpPct, 0);

  // Equipping an unowned title fails
  assert.equal(equipTitle(state, '下界年轻至尊').ok, false);

  // Unlock two existing titles
  const t1 = '下界年轻至尊';
  const t2 = '边荒铁血守望者';
  const def1 = getTitleDefinition(t1);
  const def2 = getTitleDefinition(t2);
  state.combatBuild.unlockedTitles.push(t1, t2, t1);
  syncUnlockedTitles(state);
  assert.deepEqual(state.combatBuild.unlockedTitles, [t1, t2]);

  // Without equipping either title, passive bonuses equal exact 1/4 of both titles
  const passiveOnly = computeTitleStatBonuses(state);
  const expectedPassiveAtkPct = ((def1.equippedBonuses.atkPct ?? 0) + (def2.equippedBonuses.atkPct ?? 0)) * 0.25;
  const expectedPassiveDefPct = ((def1.equippedBonuses.defPct ?? 0) + (def2.equippedBonuses.defPct ?? 0)) * 0.25;
  assert.ok(Math.abs(passiveOnly.passive.atkPct - expectedPassiveAtkPct) < 1e-9);
  assert.ok(Math.abs(passiveOnly.passive.defPct - expectedPassiveDefPct) < 1e-9);
  assert.equal(passiveOnly.equipped.atkPct, 0);
  const passiveStats = computeDerivedStats(state);
  assert.ok(passiveStats.atk > baseStats.atk, 'Owned titles passive 1/4 stats directly boost character panel');

  // Equipping t1 adds 100% of t1 ON TOP of 1/4 passive of all owned titles
  const eqRes = equipTitle(state, t1);
  assert.equal(eqRes.ok, true);
  assert.equal(state.combatBuild.activeTitle, t1);
  const equippedBonus = computeTitleStatBonuses(state);
  assert.ok(
    Math.abs(equippedBonus.total.atkPct - ((def1.equippedBonuses.atkPct ?? 0) + expectedPassiveAtkPct)) < 1e-9
  );
  const equippedStats = computeDerivedStats(state);
  assert.ok(equippedStats.atk > passiveStats.atk, 'Equipped title boosts ATK above passive-only');
  assert.ok(equippedStats.maxHp > passiveStats.maxHp, 'Equipped title boosts MaxHP above passive-only');

  // Unequipping reverts back to passive-only stats cleanly
  assert.equal(equipTitle(state, null).ok, true);
  assert.equal(state.combatBuild.activeTitle, null);
  assert.equal(computeDerivedStats(state).atk, passiveStats.atk);

  // Library entries include owned titles first and mark ownership accurately
  const entries = getTitleLibraryEntries(state);
  assert.ok(entries.length >= 30);
  assert.equal(entries[0].owned, true);
});

test('Group B Test 6: Stage B Read-Only R00–R29 Player Panel Audit (Vanilla & Mod)', () => {
  const vanillaPanels = auditAll30RealmPlayerPanels({ modEnabled: false });
  const modPanels = auditAll30RealmPlayerPanels({ modEnabled: true });

  assert.equal(vanillaPanels.length, 30);
  assert.equal(modPanels.length, 30);

  for (let r = 0; r < 30; r++) {
    const pv = vanillaPanels[r];
    const pm = modPanels[r];
    assert.equal(pv.realmIndex, r);
    assert.equal(pm.realmIndex, r);
    assert.equal(pv.level, 1 + 10 * r);
    assert.ok(Number.isFinite(pv.atk) && pv.atk > 0, `Vanilla R${r} atk finite > 0`);
    assert.ok(Number.isFinite(pv.def) && pv.def > 0, `Vanilla R${r} def finite > 0`);
    assert.ok(Number.isFinite(pv.maxHp) && pv.maxHp > 0, `Vanilla R${r} maxHp finite > 0`);
    assert.ok(Number.isFinite(pm.atk) && pm.atk > 0, `Mod R${r} atk finite > 0`);
    assert.ok(Number.isFinite(pm.def) && pm.def > 0, `Mod R${r} def finite > 0`);
    assert.ok(Number.isFinite(pm.maxHp) && pm.maxHp > 0, `Mod R${r} maxHp finite > 0`);
    assert.ok(pm.atk >= pv.atk, `Mod R${r} atk >= Vanilla R${r} atk`);
    assert.ok(pm.maxHp >= pv.maxHp, `Mod R${r} maxHp >= Vanilla R${r} maxHp`);
  }
});

test('Group B Test 7: Stage C & D R00–R29 Monster Calibration, 2X:5X:50X Ratios & Intra-Realm 40%/70%/100% Gradients', () => {
  const ratioAudit = auditBenchmarkRatiosAndSpecialBosses();
  assert.equal(ratioAudit.realmCount, 30);
  assert.ok(ratioAudit.maxNormalToEliteRatioErr < 0.02, `2X:5X ratio error ${ratioAudit.maxNormalToEliteRatioErr}`);
  assert.ok(ratioAudit.maxNormalToBossRatioErr < 0.02, `2X:50X ratio error ${ratioAudit.maxNormalToBossRatioErr}`);
  assert.equal(ratioAudit.specialBossesApplied, 12);
  assert.equal(ratioAudit.specialBossesPreservedV11, 2);
  assert.equal(REALM_BALANCE_BENCHMARKS.length, 30);

  // All monsters in Mod OFF and Mod ON must have finite positive stats
  const vanillaMonsters = auditAllMonstersInMode(false);
  const modMonsters = auditAllMonstersInMode(true);
  assert.equal(
    vanillaMonsters.filter((m) => !Number.isFinite(m.hp) || m.hp <= 0 || !Number.isFinite(m.atk) || m.atk <= 0).length,
    0,
    'Zero invalid monsters in Vanilla'
  );
  assert.equal(
    modMonsters.filter((m) => !Number.isFinite(m.hp) || m.hp <= 0 || !Number.isFinite(m.atk) || m.atk <= 0).length,
    0,
    'Zero invalid monsters in Mod ON'
  );
  assert.ok(modMonsters.length >= 380);

  // Verify starter & sparring monsters protected in Mod ON
  const modState = createInitialGameState('梯度测试', { now: 1000 });
  toggleModPack(modState, 'perfect_zhetian', true);
  assert.equal(getDisplayMonster(modState, 'wild_rabbit')?.hp, 55, 'wild_rabbit must stay gentle');

  // Verify intra-realm 40%/70%/100% gradients on R19 maps
  const gEarly = getIntraRealmMapGradient('three_thousand_provinces', MAPS);
  const gMid = getIntraRealmMapGradient('upper_ascension_gate', MAPS);
  const gLate = getIntraRealmMapGradient('prov_stone_state', MAPS);
  assert.equal(gEarly.factor, 0.4);
  assert.equal(gMid.factor, 0.7);
  assert.equal(gLate.factor, 1.0);

  // Verify boss on upper_ascension_gate (0.7) vs prov_stone_state (1.0) matches exact R19 benchmark * gradient * (1 + level%)
  const r19Bench = REALM_BALANCE_BENCHMARKS[19].boss;
  const gateBoss = getDisplayMonster(modState, 'boss_v4_gate_warden')!;
  const stoneBoss = getDisplayMonster(modState, 'boss_v4_stone_furnace_lord')!;
  assert.equal(gateBoss.hp, Math.round(r19Bench.hp * 0.7 * (1 + gateBoss.level / 100)));
  assert.equal(stoneBoss.hp, Math.round(r19Bench.hp * 1.0 * (1 + stoneBoss.level / 100)));
  assert.equal(stoneBoss.attackSpeed, REALM_BALANCE_BENCHMARKS[19].subStats.attackSpeed);
  assert.equal(stoneBoss.ignoreDefRate, REALM_BALANCE_BENCHMARKS[19].subStats.ignoreDefRate);
  assert.equal(stoneBoss.ignoreDodgeRate, REALM_BALANCE_BENCHMARKS[19].subStats.ignoreDodgeRate);
  assert.equal(stoneBoss.critDmgReduction, REALM_BALANCE_BENCHMARKS[19].subStats.critDmgReduction);

  // Verify same-map regional bosses scale strictly by (1 + level%) so their stats reflect boss levels
  const seaKing = getDisplayMonster(modState, 'sea_king_remnant')!;
  const quasiEcho = getDisplayMonster(modState, 'dark_quasi_emperor_echo')!;
  const corpseEcho = getDisplayMonster(modState, 'corpse_emperor_remnant')!;
  const seaGrad = getIntraRealmMapGradient('sea_of_realms', MAPS).factor;
  const r24BaseHp = REALM_BALANCE_BENCHMARKS[24].boss.hp * seaGrad;
  assert.equal(seaKing.hp, Math.round(r24BaseHp * (1 + 340 / 100)));
  assert.equal(quasiEcho.hp, Math.round(r24BaseHp * (1 + 380 / 100)));
  assert.equal(corpseEcho.hp, Math.round(r24BaseHp * (1 + 450 / 100)));
  assert.ok(corpseEcho.hp > quasiEcho.hp && quasiEcho.hp > seaKing.hp);
  assert.ok(corpseEcho.atk > quasiEcho.atk && quasiEcho.atk > seaKing.atk);
  assert.ok(corpseEcho.def > quasiEcho.def && quasiEcho.def > seaKing.def);

  const ape = getDisplayMonster(modState, 'baiduan_stone_ape')!;
  const kunpengBoss = getDisplayMonster(modState, 'kunpeng_remnant')!;
  assert.ok(kunpengBoss.hp > ape.hp, 'kunpeng_remnant Lv.125 must exceed baiduan_stone_ape Lv.118');

  // Verify regional normal & elite monsters also scale by (1 + level%) while treasure monsters stay excluded
  const gwRealm = MAPS['great_wilderness'].unlockCondition?.minRealmIndex ?? 0;
  const gwGrad = getIntraRealmMapGradient('great_wilderness', MAPS).factor;
  const gwNormalBase = REALM_BALANCE_BENCHMARKS[gwRealm].normal;
  const gwEliteBase = REALM_BALANCE_BENCHMARKS[gwRealm].elite;
  const gwBoar = getDisplayMonster(modState, 'wilderness_scaled_boar')!; // Lv.80 normal
  const gwRoc = getDisplayMonster(modState, 'wilderness_azure_roc')!; // Lv.85 normal
  const gwLion = getDisplayMonster(modState, 'wilderness_golden_lion')!; // Lv.89 elite
  const gwDragon = getDisplayMonster(modState, 'wilderness_flood_dragon')!; // Lv.91 elite
  assert.equal(gwBoar.hp, Math.round(gwNormalBase.hp * gwGrad * (1 + gwBoar.level / 100)));
  assert.equal(gwRoc.hp, Math.round(gwNormalBase.hp * gwGrad * (1 + gwRoc.level / 100)));
  assert.ok(gwRoc.hp > gwBoar.hp && gwRoc.atk > gwBoar.atk && gwRoc.def > gwBoar.def);
  assert.equal(gwLion.hp, Math.round(gwEliteBase.hp * gwGrad * (1 + gwLion.level / 100)));
  assert.equal(gwDragon.hp, Math.round(gwEliteBase.hp * gwGrad * (1 + gwDragon.level / 100)));
  assert.ok(gwDragon.hp > gwLion.hp && gwDragon.atk > gwLion.atk && gwDragon.def > gwLion.def);

  const bambooGrad = getIntraRealmMapGradient('bamboo_forest', MAPS).factor;
  const fox = getDisplayMonster(modState, 'jade_spirit_fox')!; // Lv.5 treasure (excluded from level mult)
  assert.equal(fox.hp, Math.round(Math.round(REALM_BALANCE_BENCHMARKS[0].normal.hp * 0.85) * bambooGrad));
});

test('Group B Test 8: Stage E 14 Special Bosses Individual Verification & V11-R2 Preservation', () => {
  assert.equal(SPECIAL_BOSS_CALIBRATION_TABLE.length, 14);
  const modState = createInitialGameState('特殊首领测试', { now: 1000 });
  toggleModPack(modState, 'perfect_zhetian', true);

  let appliedCount = 0;
  let preservedCount = 0;

  for (const spec of SPECIAL_BOSS_CALIBRATION_TABLE) {
    const raw = MONSTERS[spec.id];
    const display = getDisplayMonster(modState, spec.id);
    assert.ok(raw && display, `Special boss ${spec.id} must exist`);

    if (spec.status === 'applied') {
      appliedCount++;
      assert.equal(raw.hp, spec.targetHp, `${spec.id} raw HP mismatch`);
      assert.equal(raw.atk, spec.targetAtk, `${spec.id} raw ATK mismatch`);
      assert.equal(raw.def, spec.targetDef, `${spec.id} raw DEF mismatch`);
      assert.equal(display.hp, spec.targetHp, `${spec.id} display HP mismatch`);
      assert.equal(display.atk, spec.targetAtk, `${spec.id} display ATK mismatch`);
      assert.equal(display.def, spec.targetDef, `${spec.id} display DEF mismatch`);
    } else {
      preservedCount++;
      // V11-R2 conflict preserved: 1000T (1e15) and 5000T (5e15), NOT 10^26
      assert.equal(raw.isV11WeirdEntity, true);
      assert.equal(display.hp, raw.hp, `${spec.id} V11-R2 HP must not be mutated`);
      assert.ok(display.hp <= 1e16, `${spec.id} must stay in V11-R2 1000T/5000T scale`);
    }
  }

  assert.equal(appliedCount, 12, 'Exactly 12 Mod special bosses calibrated to midpoint benchmark');
  assert.equal(preservedCount, 2, 'Exactly 2 V11-R2 bosses preserved per conflict guard');
  assert.equal(MONSTERS['v11_boss_source_reflection'].hp, 1_000_000_000_000_000);
  assert.equal(MONSTERS['v11_boss_beginningless_shadow'].hp, 5_000_000_000_000_000);
});

test('Group B Test 9: Stage F Online vs Offline Combat Parity <= 5% Across Non-V11 Realms', () => {
  // Compare deterministic online DPS vs offline expected DPS on multi-hit regional bosses across R00-R27
  const cases: { realmIndex: number; mapId: string; monsterId: string; styleId?: 'blade' }[] = [
    { realmIndex: 0, mapId: 'bamboo_forest', monsterId: 'venom_snake_boss' },
    { realmIndex: 17, mapId: 'great_wilderness', monsterId: 'void_spirit_sovereign' },
    { realmIndex: 19, mapId: 'upper_ascension_gate', monsterId: 'boss_v4_gate_warden', styleId: 'blade' },
    { realmIndex: 22, mapId: 'imperial_pass', monsterId: 'exotic_supreme_projection' },
    { realmIndex: 27, mapId: 'sea_of_realms', monsterId: 'sea_king_remnant' },
  ];

  for (const c of cases) {
    const sOnline = buildBenchmarkPlayerStateForRealm(c.realmIndex, { modEnabled: true });
    if (c.styleId) sOnline.combatBuild.activeStyleId = c.styleId;
    sOnline.settings.autoCastSkills = false;
    sOnline.settings.autoEatThreshold = 0;
    sOnline.unlockedMaps.push(c.mapId);
    const st = computeDerivedStats(sOnline);
    sOnline.currentHp = st.maxHp;
    sOnline.currentQi = st.maxQi;
    const monster = getDisplayMonster(sOnline, c.monsterId)!;
    assert.ok(monster && monster.hp > 0);

    // Measure exact online per-hit damage over 40 hits (deterministic rng=0.5 -> variance=1.0)
    const startRes = startCombatActivity(sOnline, c.mapId, c.monsterId, false);
    assert.equal(startRes.ok, true, `Online start failed for ${c.monsterId}: ${startRes.reason}`);
    const playerInterval = Math.max(0.35, 1 / Math.max(0.3, st.attackSpeed));
    const hitsToMeasure = 20;
    let totalOnlineDmg = 0;
    let measuredHits = 0;
    let guardIter = 0;
    const bigHp = Math.max(monster.hp, st.atk) * 1e6;
    sOnline.combat.monsterHp = bigHp;
    sOnline.combat.monsterMaxHp = bigHp;
    sOnline.currentHp = st.maxHp * 1e6;
    while (measuredHits < hitsToMeasure && guardIter < 5000) {
      guardIter++;
      const hpBefore = sOnline.combat.monsterHp;
      const ev = tickCombat(sOnline, 0.05, FIXED_RNG);
      if (ev.playerHit) {
        totalOnlineDmg += hpBefore - sOnline.combat.monsterHp;
        measuredHits++;
        sOnline.combat.monsterHp = bigHp;
      }
      sOnline.currentHp = st.maxHp * 1e6;
      sOnline.combat.monsterAttackTimer = 0; // Isolate pure player attack DPS without counterDmg noise
    }
    assert.equal(measuredHits, hitsToMeasure, `Must measure ${hitsToMeasure} hits for ${c.monsterId}`);
    const onlineRawDps = (totalOnlineDmg / measuredHits) / playerInterval;

    // Normalize fixed rng=0.5 crit/combo/hit into expected value matching offline formula
    const critRed = Math.max(0, Math.min(0.95, monster.critDmgReduction ?? 0));
    const expCritMult = 1 + st.critRate * Math.max(0, st.critDmg - 1) * (1 - critRed);
    const fixedCritMult = 0.5 < st.critRate ? 1 + Math.max(0, st.critDmg - 1) * (1 - critRed) : 1;
    const comboCoeff = st.activeStyleId === 'sword' || st.kunpengStage >= 4 ? 0.48 : 0.35;
    const expComboMult = 1 + st.comboRate * comboCoeff;
    const fixedComboMult = 0.5 < st.comboRate ? 1 + comboCoeff : 1;
    const expHit = Math.max(0.55, Math.min(0.98, st.hitRate - monster.dodgeRate * 0.6));
    const expExecMult = 1 + st.executeDmg * 0.35;
    const onlineExpectedDps =
      onlineRawDps * (expCritMult / fixedCritMult) * (expComboMult / fixedComboMult) * expHit * expExecMult;

    // Verify offline formula computes matching DPS/TTK via single-clear kill threshold
    const testOfflineKillAtSec = (sec: number): boolean => {
      const sOff = buildBenchmarkPlayerStateForRealm(c.realmIndex, { modEnabled: true });
      if (c.styleId) sOff.combatBuild.activeStyleId = c.styleId;
      sOff.settings.autoCastSkills = false;
      sOff.unlockedMaps.push(c.mapId);
      sOff.currentMapId = c.mapId;
      sOff.currentHp = st.maxHp * 1e6; // Guarantee survival to isolate pure offensive TTK parity
      sOff.currentQi = st.maxQi;
      sOff.activity = {
        type: 'combat',
        mapId: c.mapId,
        monsterId: c.monsterId,
        targetTier: monster.tier,
        autoContinue: false,
      };
      const rep = calculateAndApplyOfflineProgress(sOff, sec, { now: Date.now(), rng: FIXED_RNG });
      return Boolean(rep && rep.kills >= 1);
    };

    const onlineTtk = monster.hp / Math.max(1, onlineExpectedDps);
    // Offline must NOT kill at 0.94 * onlineTtk (when >= 15s) and MUST kill at 1.06 * onlineTtk (<= 5% parity band)
    if (onlineTtk >= 15) {
      assert.equal(
        testOfflineKillAtSec(Math.floor(onlineTtk * 0.94)),
        false,
        `R${c.realmIndex} ${c.monsterId} offline killed too fast (<94% of online TTK ${onlineTtk.toFixed(1)}s)`
      );
      assert.equal(
        testOfflineKillAtSec(Math.ceil(onlineTtk * 1.06)),
        true,
        `R${c.realmIndex} ${c.monsterId} offline killed too slowly (>106% of online TTK ${onlineTtk.toFixed(1)}s)`
      );
    } else {
      assert.equal(
        testOfflineKillAtSec(Math.max(15, Math.ceil(onlineTtk * 1.1))),
        true,
        `R${c.realmIndex} ${c.monsterId} offline must clear cleanly`
      );
    }
  }
});

test('Group B Test 10: Vanilla / Mod / V11 Isolation, Canon Locks & Legacy Save Compatibility', () => {
  // 1. Mod OFF returns raw vanilla MONSTERS untouched
  const state = createInitialGameState('隔离检验', { now: 1000 });
  const vanillaSampleIds = ['wild_rabbit', 'bamboo_wolf', 'bandit_chief', 'exotic_warlord', 'sea_king_remnant'];
  for (const id of vanillaSampleIds) {
    assert.deepEqual(getDisplayMonster(state, id), MONSTERS[id], `Mod OFF ${id} must match vanilla exactly`);
  }

  // 2. Toggle Mod ON -> OFF restores exact vanilla display & derived stats
  const statsBefore = computeDerivedStats(state);
  toggleModPack(state, 'perfect_zhetian', true);
  assert.notEqual(
    getDisplayMonster(state, 'bamboo_wolf')?.hp,
    MONSTERS['bamboo_wolf'].hp,
    'Mod ON applies R00 calibration to bamboo_wolf'
  );
  toggleModPack(state, 'perfect_zhetian', false);
  assert.deepEqual(getDisplayMonster(state, 'bamboo_wolf'), MONSTERS['bamboo_wolf']);
  assert.equal(computeDerivedStats(state).combatPower, statsBefore.combatPower);

  // 3. V11 weird entities are 100% untouched by Mod global calibration
  for (const m of Object.values(MONSTERS)) {
    if (m.isV11WeirdEntity) {
      const cal = applyModGlobalMonsterCalibration(m, MAPS);
      assert.equal(cal.hp, m.hp, `V11 ${m.id} HP untouched`);
      assert.equal(cal.atk, m.atk, `V11 ${m.id} ATK untouched`);
      assert.equal(cal.def, m.def, `V11 ${m.id} DEF untouched`);
    }
  }

  // 4. Legacy raw JSON save missing lastRestAt / unlockedTitles parses cleanly
  const legacyObj = structuredClone(state) as Record<string, any>;
  if (legacyObj.virtualGodRealm) delete legacyObj.virtualGodRealm.lastRestAt;
  if (legacyObj.combatBuild) delete legacyObj.combatBuild.unlockedTitles;
  const loaded = parseSaveJson(JSON.stringify(legacyObj), Date.now());
  assert.ok(loaded, 'Legacy save without new optional fields must load cleanly');
  assert.equal(getVirtualGodRestCooldownRemainingSec(loaded, Date.now()), 0);
  assert.equal(computeTitleStatBonuses(loaded).ownedTitles.length, 0);
});
