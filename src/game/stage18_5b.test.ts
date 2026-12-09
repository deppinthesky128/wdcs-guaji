import test from 'node:test';
import assert from 'node:assert/strict';

import {
  applyModGlobalMonsterCalibration,
  getIntraRealmMapGradient,
  getKunpengNestTransitionBenchmark,
  getMapCalibrationRealmIndex,
  REALM_BALANCE_BENCHMARKS,
} from './data/globalBalanceData';
import { ITEMS } from './data/items';
import { MAPS, MONSTERS } from './data/maps';
import { REALMS } from './data/realms';
import { TALENTS } from './data/talentsData';
import { TECHNIQUES } from './data/techniques';
import { CORPSE_EMPEROR_REVEAL_STAGES } from './data/ultimateAncientLandSystemsData';
import { IMMORTAL_KING_TRUE_PROFILES } from './data/warCampaignData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { syncDaoTreePointsForRealm, unlockDaoNode } from './systems/daoTreeSystem';
import { DAO_TREE_NODES } from './data/daoTreeData';
import { EXPLORATION_NODES } from './data/explorationData';
import { auditAllMonstersInMode, buildBenchmarkPlayerStateForRealm } from './systems/globalBalanceAuditSystem';
import { getDisplayMonster, getModToggleLockStatus } from './systems/modSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import {
  attemptRealmBreakthrough,
  checkBreakthroughRequirements,
  MOD_REALM_EXPLORATION_GATES,
} from './systems/realmSystem';
import { syncQuestProgress, syncUnlockedMaps } from './systems/questSystem';
import { createInitialGameState } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { auditTalentsIntegrity } from './systems/talentsSystem';

function makeSeededRng(initial = 20261202): () => number {
  let seed = initial;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function buildRealisticR17Player(options: {
  name: string;
  level: number;
  skillLevel: number;
  enhanceLevel: number;
  techLevel: number;
  talentCount: number;
  withDaoTree?: 'body' | 'blade' | 'sword' | null;
  withHealPills?: boolean;
}) {
  const s = createInitialGameState(options.name, { now: 1_700_000_000_000 });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 17;
  s.level = options.level;
  s.stage = 'immortal';
  s.spiritRoot.awakened = true;
  s.spiritRoot.roots = [{ element: 'metal', quality: 'heavenly', purity: 100 }];
  const perAttr = 5 + Math.floor(((options.level - 1) * 3) / 5);
  s.baseAttributes = {
    strength: perAttr,
    constitution: perAttr,
    agility: perAttr,
    boneRoot: perAttr,
    comprehension: perAttr,
  };
  for (const sk of Object.values(s.skills)) {
    sk.level = options.skillLevel;
  }
  const availEq = Object.values(ITEMS).filter(
    (it) => it.category === 'equipment' && it.slot && (it.reqRealmIndex ?? 0) <= 17
  );
  for (const eq of availEq) {
    const sl = eq.slot!;
    const score = (b?: typeof eq.baseStats) =>
      (b?.atk ?? 0) * 3.5 + (b?.def ?? 0) * 2.2 + (b?.maxHp ?? 0) * 0.25;
    const cur = s.equipment[sl];
    if (!cur || score(eq.baseStats) > score(ITEMS[cur.itemId]?.baseStats)) {
      s.equipment[sl] = {
        uid: `u_${eq.id}`,
        itemId: eq.id,
        quantity: 1,
        rarity: eq.rarity,
        enhanceLevel: options.enhanceLevel,
        locked: false,
      };
    }
  }
  for (const tid of [
    'tech_basic_qi',
    'tech_basic_fist',
    'tech_qingfeng_sword',
    'tech_iron_palm',
    'tech_cloud_step',
    'tech_crimson_qi',
    'tech_five_elements',
  ]) {
    if (TECHNIQUES[tid]) {
      s.techniques[tid] = {
        id: tid,
        level: Math.min(TECHNIQUES[tid].maxLevel, options.techLevel),
        proficiency: 0,
        equipped: true,
      };
    }
  }
  let tc = 0;
  for (const t of Object.values(TALENTS).filter(
    (x) => (x.minRealmIndex ?? 0) <= 17 && !x.prereqTalentId && x.obtainMode !== 'boss_drop'
  )) {
    if (tc >= options.talentCount) break;
    s.talents.entries[t.id] = {
      id: t.id,
      unlocked: true,
      active: true,
      comprehension: 80,
      unlockedAt: 1_700_000_000_000,
    };
    tc++;
  }
  if (options.withDaoTree) {
    syncDaoTreePointsForRealm(s);
    let progressed = true;
    while (progressed) {
      progressed = false;
      for (const node of Object.values(DAO_TREE_NODES)) {
        if (s.daoTree?.unlockedNodeIds.includes(node.id)) continue;
        if (node.trunk === options.withDaoTree && node.kind !== 'keystone') {
          if (unlockDaoNode(s, node.id).ok) progressed = true;
        }
      }
    }
  }
  s.combatBuild.activeStyleId = options.withDaoTree ?? 'sword';
  s.settings.autoCastSkills = true;
  if (options.withHealPills) {
    s.settings.autoEatThreshold = 0.6;
    addItemToInventory(s, 'pill_heal_large', 200);
  }
  return s;
}

test('Stage 18.5-B Test 1 (ISSUE-02): R13 spirit_mist_peaks metadata, R12/R13 unlock gating, R13 calibration & isolation', () => {
  const sm = MAPS.spirit_mist_peaks;
  assert.equal(sm.unlockCondition.minRealmIndex, 13, 'spirit_mist_peaks must explicitly set minRealmIndex: 13');
  assert.equal(sm.unlockCondition.requireImmortal, true, 'spirit_mist_peaks must preserve requireImmortal: true');
  assert.equal(getMapCalibrationRealmIndex(sm), 13, 'getMapCalibrationRealmIndex must return 13');

  // Verify R12 stays locked and R13 unlocks in BOTH Vanilla and Mod ON
  for (const modOn of [false, true]) {
    const s = createInitialGameState(`r13_unlock_${modOn}`, { now: 1_700_000_000_000 });
    toggleModPack(s, 'perfect_zhetian', modOn);
    s.realmIndex = 12;
    s.stage = 'mortal';
    syncUnlockedMaps(s);
    assert.equal(
      s.unlockedMaps.includes('spirit_mist_peaks'),
      false,
      `[mod=${modOn}] spirit_mist_peaks must stay locked at R12`
    );

    // Even if stage check tried alone without realm 13, minRealmIndex=13 keeps R12 locked
    s.stage = 'immortal';
    syncUnlockedMaps(s);
    assert.equal(
      s.unlockedMaps.includes('spirit_mist_peaks'),
      false,
      `[mod=${modOn}] spirit_mist_peaks must stay locked when realmIndex === 12`
    );

    s.realmIndex = 13;
    syncUnlockedMaps(s);
    assert.equal(
      s.unlockedMaps.includes('spirit_mist_peaks'),
      true,
      `[mod=${modOn}] spirit_mist_peaks must unlock at R13 immortal`
    );
  }

  // Verify calibration under Mod ON uses R13 (no R00 fallback) and exceeds R12 boss
  const sOn = createInitialGameState('r13_cal_on', { now: 1_700_000_000_000 });
  toggleModPack(sOn, 'perfect_zhetian', true);
  const sOff = createInitialGameState('r13_cal_off', { now: 1_700_000_000_000 });

  const treantOn = getDisplayMonster(sOn, 'spirit_wood_treant')!;
  const dragonOn = getDisplayMonster(sOn, 'mist_jade_dragon')!;
  const r12BossOn = getDisplayMonster(sOn, 'crimson_demon_lord')!;
  const r13Bench = REALM_BALANCE_BENCHMARKS[13];

  assert.equal(dragonOn.hp, Math.round(r13Bench.boss.hp * (1 + dragonOn.level / 100)));
  assert.equal(dragonOn.atk, Math.round(r13Bench.boss.atk * (1 + dragonOn.level / 100)));
  assert.equal(dragonOn.def, Math.round(r13Bench.boss.def * (1 + dragonOn.level / 100)));
  assert.equal(treantOn.hp, Math.round(r13Bench.normal.hp * (1 + treantOn.level / 100)));
  assert.ok(dragonOn.hp > r12BossOn.hp, 'R13 mist_jade_dragon HP must exceed R12 crimson_demon_lord HP');

  // Vanilla Mod OFF returns raw MONSTERS untouched
  assert.deepEqual(getDisplayMonster(sOff, 'mist_jade_dragon'), MONSTERS.mist_jade_dragon);
  assert.deepEqual(getDisplayMonster(sOff, 'spirit_wood_treant'), MONSTERS.spirit_wood_treant);

  // Verify auditAllMonstersInMode maps spirit_mist_peaks mobs to realmIndex 13
  const audited = auditAllMonstersInMode(true).filter((r) => r.mapId === 'spirit_mist_peaks');
  assert.equal(audited.length, 2);
  for (const row of audited) {
    assert.equal(row.realmIndex, 13);
  }

  // Verify ZERO unintended side effects on R00 bamboo_forest (stays mid=0.7) & R00-R12 mobs
  assert.equal(getIntraRealmMapGradient('bamboo_forest', MAPS).factor, 0.7);
  assert.equal(getDisplayMonster(sOn, 'wild_rabbit')?.hp, 55);
  assert.equal(getDisplayMonster(sOn, 'jade_spirit_fox')?.hp, Math.round(Math.round(REALM_BALANCE_BENCHMARKS[0].normal.hp * 0.85) * 0.7));
});

test('Stage 18.5-B Test 2 (ISSUE-03): kunpeng_nest R17 entry preserved, smooth transition calibration, R18 Volume 2 & Eight Regions invariants', () => {
  // 1. Metadata & gate invariants
  assert.equal(MAPS.kunpeng_nest.unlockCondition.minRealmIndex, 17, 'kunpeng_nest must stay R17 to prevent R18 deadlock');
  assert.equal(MAPS.kunpeng_nest.recommendedRealmIndex, 18);
  assert.equal(MOD_REALM_EXPLORATION_GATES[18], 'kunpeng_nest');

  assert.equal(MAPS.baiduan_mountain.unlockCondition.minRealmIndex, 16);
  assert.equal(getMapCalibrationRealmIndex(MAPS.baiduan_mountain), 17);
  assert.equal(getIntraRealmMapGradient('baiduan_mountain', MAPS).factor, 1.0);

  for (const r18Id of [
    'beihai_outer',
    'kunpeng_outer_nest',
    'kunpeng_outer_hall',
    'kunpeng_core_zone',
    'kunpeng_trial_sanctum',
    'region_huang',
    'region_huo',
    'region_shi',
    'region_cang',
  ]) {
    assert.equal(MAPS[r18Id].unlockCondition.minRealmIndex, 18, `${r18Id} must preserve minRealmIndex 18`);
  }
  for (const r19Id of ['region_qing', 'region_lei', 'region_mo', 'region_xuan']) {
    assert.equal(MAPS[r19Id].unlockCondition.minRealmIndex, 19, `${r19Id} must preserve minRealmIndex 19`);
  }

  // 2. Smooth monotonic bridge calibration: Baiduan(R17) < kunpeng_nest(R17->R18) < BeihaiOuter(R18)
  const sOn = createInitialGameState('kp_cal', { now: 1_700_000_000_000 });
  toggleModPack(sOn, 'perfect_zhetian', true);
  const sOff = createInitialGameState('kp_off', { now: 1_700_000_000_000 });

  const kpBench = getKunpengNestTransitionBenchmark();
  const baiduanBoss = getDisplayMonster(sOn, 'kunpeng_remnant')!;
  const kpNormal = getDisplayMonster(sOn, 'kunpeng_sea_serpent')!;
  const kpElite = getDisplayMonster(sOn, 'kunpeng_rune_warden')!;
  const kpBoss = getDisplayMonster(sOn, 'kunpeng_trial_avatar')!;
  const bhNormal = getDisplayMonster(sOn, 'bh_frost_shark')!;
  const bhBoss = getDisplayMonster(sOn, 'bh_sea_sovereign')!;
  const kpcBoss = getDisplayMonster(sOn, 'kpc_kunpeng_echo')!;

  assert.equal(kpNormal.hp, Math.round(kpBench.normal.hp * 0.4 * (1 + kpNormal.level / 100)));
  assert.equal(kpBoss.hp, Math.round(kpBench.boss.hp * 0.4 * (1 + kpBoss.level / 100)));
  assert.ok(kpBoss.hp > baiduanBoss.hp && kpBoss.hp < bhBoss.hp, 'kunpeng_nest Boss must smoothly bridge R17 Baiduan and R18 Beihai');
  assert.ok(kpNormal.hp < bhNormal.hp && kpNormal.atk < bhNormal.atk);
  // Confirm R18 core zone stayed unchanged at R18 mid gradient (0.7)
  assert.equal(getIntraRealmMapGradient('kunpeng_core_zone', MAPS).factor, 0.7);
  assert.equal(
    kpcBoss.hp,
    Math.round(REALM_BALANCE_BENCHMARKS[18].boss.hp * 0.7 * (1 + kpcBoss.level / 100))
  );

  // Vanilla unaffected
  assert.deepEqual(getDisplayMonster(sOff, 'kunpeng_trial_avatar'), MONSTERS.kunpeng_trial_avatar);

  // 3. Real online & offline combat validation for R17 legitimate players across kunpeng_nest
  const rng = makeSeededRng(99);
  // 3a) Benchmark R17 build with legal R17 Blade Dao Tree (+0 enhance, 0 heal pills) handles all 3 mobs smoothly
  const d17Blade = buildBenchmarkPlayerStateForRealm(17, { modEnabled: true, mode: 'reachable' });
  syncDaoTreePointsForRealm(d17Blade);
  let daoProg = true;
  while (daoProg) {
    daoProg = false;
    for (const node of Object.values(DAO_TREE_NODES)) {
      if (d17Blade.daoTree?.unlockedNodeIds.includes(node.id)) continue;
      if (node.trunk === 'blade' && node.kind !== 'keystone') {
        if (unlockDaoNode(d17Blade, node.id).ok) daoProg = true;
      }
    }
  }
  d17Blade.combatBuild.activeStyleId = 'blade';
  d17Blade.settings.autoCastSkills = true;

  // 3b) Realistic mid-progress R17 idle build (Lv.200, skills 65, +8 gear, 45 talents, R17 Blade Dao Tree)
  const b17Mid = buildRealisticR17Player({
    name: 'R17合理挂机中配',
    level: 200,
    skillLevel: 65,
    enhanceLevel: 8,
    techLevel: 75,
    talentCount: 45,
    withDaoTree: 'blade',
    withHealPills: false,
  });

  // 3c) Basic newly-arrived R17 build (0 Dao Tree) clears entry mobs safely without 0.8s death cliff
  const b17Entry = buildRealisticR17Player({
    name: 'R17零道树初入',
    level: 171,
    skillLevel: 45,
    enhanceLevel: 5,
    techLevel: 50,
    talentCount: 20,
    withDaoTree: null,
    withHealPills: false,
  });
  for (const entryMob of ['kunpeng_sea_serpent', 'kunpeng_rune_warden']) {
    const f = structuredClone(b17Entry);
    f.unlockedMaps.push('kunpeng_nest');
    const ds = computeDerivedStats(f);
    f.currentHp = ds.maxHp;
    f.currentQi = ds.maxQi;
    assert.equal(startCombatActivity(f, 'kunpeng_nest', entryMob, false).ok, true);
    let won = false;
    for (let step = 1; step <= 1800; step++) {
      const ev = tickCombat(f, 0.1, rng);
      if (ev.killed) {
        won = true;
        break;
      }
      if (f.activity.type !== 'combat') break;
    }
    assert.equal(won, true, `Newly entered R17 build must clear entry mob ${entryMob}`);
  }

  for (const [bLabel, buildState] of [
    ['D17_BladeDao(+0gear)', d17Blade],
    ['B17_Mid(+8gear,BladeDao)', b17Mid],
  ] as const) {
    // Online clear all 3 kunpeng_nest monsters without 0.8s instant-kill deadlock
    for (const mobId of ['kunpeng_sea_serpent', 'kunpeng_rune_warden', 'kunpeng_trial_avatar']) {
      const f = structuredClone(buildState);
      f.unlockedMaps.push('kunpeng_nest');
      const ds = computeDerivedStats(f);
      f.currentHp = ds.maxHp;
      f.currentQi = ds.maxQi;
      assert.equal(startCombatActivity(f, 'kunpeng_nest', mobId, false).ok, true);
      let won = false;
      let ttk = -1;
      for (let step = 1; step <= 1800; step++) {
        const ev = tickCombat(f, 0.1, rng);
        if (ev.killed) {
          won = true;
          ttk = step * 0.1;
          break;
        }
        if (f.activity.type !== 'combat') break;
      }
      assert.equal(won, true, `Online ${bLabel} must clear required ${mobId}`);
      if (bLabel.startsWith('D17') && mobId === 'kunpeng_trial_avatar') {
        assert.ok(ttk >= 3, `Trial boss should still pose real challenge (got ${ttk.toFixed(1)}s)`);
      }
    }

    // Offline combat uses exact same transition calibration & clears required monsters cleanly
    for (const mobId of ['kunpeng_sea_serpent', 'kunpeng_rune_warden', 'kunpeng_trial_avatar']) {
      const fOffLine = structuredClone(buildState);
      fOffLine.unlockedMaps.push('kunpeng_nest');
      const ds = computeDerivedStats(fOffLine);
      fOffLine.currentHp = ds.maxHp;
      fOffLine.currentQi = ds.maxQi;
      assert.equal(startCombatActivity(fOffLine, 'kunpeng_nest', mobId, true).ok, true);
      const report = calculateAndApplyOfflineProgress(fOffLine, 600, { now: Date.now(), rng: makeSeededRng(77) });
      assert.ok(report && report.kills >= 1, `Offline ${bLabel} must defeat ${mobId}`);
      assert.equal(report.retreatedSafely, false);
    }
  }
});

test('Stage 18.5-B Test 3: End-to-end R16 Baiduan -> R17 Kunpeng -> R18 Breakthrough & Global Invariants Guard', () => {
  // 1. Verify R17 -> R18 breakthrough completes without deadlock under Mod ON
  const s = buildRealisticR17Player({
    name: 'R17破虚测试',
    level: 200,
    skillLevel: 65,
    enhanceLevel: 8,
    techLevel: 75,
    talentCount: 45,
    withDaoTree: 'body',
    withHealPills: false,
  });
  s.unlockedMaps.push(
    'crimson_mountain',
    'spirit_mist_peaks',
    'stone_village',
    'great_wilderness',
    'baiduan_mountain'
  );
  s.lore.plotFlags.push('flag_v1_northsea_chart');
  // Pre-clear exact R14-R16 main exploration nodes so kunpeng_nest unlocks cleanly at realmIndex=17
  for (const mId of ['great_wilderness', 'baiduan_mountain']) {
    for (const n of EXPLORATION_NODES.filter((x) => x.mapId === mId && x.category === 'main')) {
      s.exploration.completedNodes.push(n.id);
    }
  }
  syncUnlockedMaps(s);
  assert.equal(s.unlockedMaps.includes('kunpeng_nest'), true, 'R17 must unlock kunpeng_nest');
  assert.equal(s.unlockedMaps.includes('beihai_outer'), false, 'R17 must keep R18 beihai_outer locked');

  // Complete kunpeng_nest main nodes & verify R18 breakthrough requirement passes
  for (const n of EXPLORATION_NODES.filter((x) => x.mapId === 'kunpeng_nest' && x.category === 'main')) {
    s.exploration.completedNodes.push(n.id);
  }
  s.lore.plotFlags.push('flag_v1_kunpeng_qualified');
  s.cultivationXp = REALMS[18].breakthroughReq.cultivationXp;
  addItemToInventory(s, 'pill_void_refine', 1);
  const chk = checkBreakthroughRequirements(s);
  assert.equal(chk.canBreakthrough, true, `R17->R18 breakthrough failed: ${chk.reasons.join('; ')}`);
  const brk = attemptRealmBreakthrough(s);
  assert.equal(brk.ok, true);
  assert.equal(s.realmIndex, 18);
  syncUnlockedMaps(s);
  syncQuestProgress(s);
  assert.equal(s.unlockedMaps.includes('beihai_outer'), true, 'R18 must unlock beihai_outer immediately after Kunpeng qualify');

  // 2. Global protection boundaries check
  // R29 triple-999 intact
  assert.deepEqual(REALMS[29].breakthroughReq.requiredBossCategoryKills, {
    xianzun: 999,
    xianwang: 999,
    quasidi: 999,
  });
  // Talents 100% passive integrity
  assert.equal(auditTalentsIntegrity().ok, true);
  // Canon guards intact
  assert.equal(IMMORTAL_KING_TRUE_PROFILES.anlan.challengeable, false);
  assert.equal(IMMORTAL_KING_TRUE_PROFILES.yutuo.challengeable, false);
  assert.equal(CORPSE_EMPEROR_REVEAL_STAGES.every((st) => st.challengeable === false), true);
  assert.equal(s.seaOfRealms?.aboveHeavensSealed, true);
  assert.equal(s.ultimateAncientLand?.aboveHeavensSealed, true);
  assert.equal(s.ultimateAncientLand?.ultimateCoreDeepSealed, true);
  assert.equal(s.aboveHeavens?.canonUltimateTrueBodiesUntouched, true);
  // V11 1000T & 5000T untouched
  assert.equal(getDisplayMonster(s, 'v11_boss_source_reflection')?.hp, 1e15);
  assert.equal(getDisplayMonster(s, 'v11_boss_beginningless_shadow')?.hp, 5e15);
  // Mod freeze R22 vs R23 intact
  s.realmIndex = 22;
  assert.equal(getModToggleLockStatus(s, 'perfect_zhetian', false).locked, false);
});
