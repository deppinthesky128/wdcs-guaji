import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { ITEMS } from './data/items';
import { MAPS, MONSTERS } from './data/maps';
import { QUESTS } from './data/techniques';
import {
  migrateBossCategoryKillsFromCodex,
  recordBossCategoryKill,
  resolveBossCategory,
} from './systems/bossCategorySystem';
import { simulateOfflineMultiPhaseBossEncounter } from './systems/bossPhaseEngine';
import {
  checkBossAvailability,
  startCombatActivity,
  tickCombat,
} from './systems/combatSystem';
import {
  auditMapCompleteQuestReferences,
  syncUnlockedMaps,
} from './systems/questSystem';
import { createInitialGameState } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import {
  applyV11HardMaxHitCap,
  clampMonsterCritDmgReduction,
} from './systems/v11CombatBalance';
import { evaluateV11PowerReadiness } from './systems/v11PowerAuditSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { ItemDefinition, MapDefinition, MonsterDefinition, QuestDefinition } from './types';

function makeMonster(overrides: Partial<MonsterDefinition>): MonsterDefinition {
  return {
    id: overrides.id ?? 'test_xi17_mon',
    name: overrides.name ?? '测试怪',
    mapId: overrides.mapId ?? 'novice_village',
    tier: overrides.tier ?? 'boss',
    level: overrides.level ?? 100,
    hp: overrides.hp ?? 1_000_000,
    atk: overrides.atk ?? 10,
    def: overrides.def ?? 0,
    attackSpeed: overrides.attackSpeed ?? 1,
    hitRate: overrides.hitRate ?? 0.95,
    dodgeRate: overrides.dodgeRate ?? 0,
    xpReward: overrides.xpReward ?? 0,
    cultivationReward: overrides.cultivationReward ?? 0,
    copperReward: overrides.copperReward ?? [0, 0],
    drops: overrides.drops ?? [],
    description: overrides.description ?? '测试怪',
    ...overrides,
  };
}

describe('Stage XI-17 Combat & Map Foundation Extensions', () => {
  const tempItemIds: string[] = [];
  const tempMapIds: string[] = [];
  const tempMonsterIds: string[] = [];
  const tempQuestIds: string[] = [];

  function registerTempItem(def: ItemDefinition): ItemDefinition {
    ITEMS[def.id] = def;
    tempItemIds.push(def.id);
    return def;
  }

  function registerTempMap(def: MapDefinition): MapDefinition {
    MAPS[def.id] = def;
    tempMapIds.push(def.id);
    return def;
  }

  function registerTempMonster(def: MonsterDefinition): MonsterDefinition {
    MONSTERS[def.id] = def;
    tempMonsterIds.push(def.id);
    return def;
  }

  function registerTempQuest(def: QuestDefinition): QuestDefinition {
    QUESTS.push(def);
    tempQuestIds.push(def.id);
    return def;
  }

  afterEach(() => {
    for (const id of tempMonsterIds.splice(0)) {
      delete MONSTERS[id];
    }
    for (const id of tempMapIds.splice(0)) {
      delete MAPS[id];
    }
    for (const id of tempItemIds.splice(0)) {
      delete ITEMS[id];
    }
    for (const id of tempQuestIds.splice(0)) {
      const idx = QUESTS.findIndex((q) => q.id === id);
      if (idx >= 0) QUESTS.splice(idx, 1);
    }
  });

  it('1. Allows critDmgReduction up to 0.99 for V11 weird entities while preserving 0.95 cap for V1-V10', () => {
    const v10Monster = makeMonster({
      id: 'test_ext1_v10',
      isV11WeirdEntity: false,
      critDmgReduction: 0.985,
      hp: 1e18,
    });
    const v11Final = makeMonster({
      id: 'test_ext1_v11',
      isV11WeirdEntity: true,
      critDmgReduction: 0.985,
      hp: 1e18,
    });
    const v11Over = makeMonster({
      id: 'test_ext1_v11_over',
      isV11WeirdEntity: true,
      critDmgReduction: 1.0,
    });

    assert.equal(clampMonsterCritDmgReduction(v10Monster), 0.95);
    assert.equal(clampMonsterCritDmgReduction(v11Final), 0.985);
    assert.equal(clampMonsterCritDmgReduction(v11Over), 0.99);

    const testSword = registerTempItem({
      id: 'test_ext1_crit_sword',
      name: '极道测剑',
      category: 'equipment',
      rarity: 'immortal',
      description: '测试暴伤减免',
      sellPrice: 1,
      stackable: false,
      slot: 'weapon',
      weaponType: 'sword',
      sourceHint: 'test',
      baseStats: {
        atk: 5_000,
        critRate: 1.0,
      },
    });

    const state = createInitialGameState('极道测试', { now: 1_765_000_100_000 });
    state.stage = 'immortal';
    state.realmIndex = 29;
    state.baseAttributes.strength = 500;
    state.equipment.weapon = {
      uid: 'u_test_ext1_sword',
      itemId: testSword.id,
      quantity: 1,
      rarity: 'immortal',
      locked: false,
      affixes: [
        { id: 'ax_crit_rate', stat: 'critRate', value: 1.0, label: '暴击率 +100%' },
        { id: 'ax_crit_dmg', stat: 'critDmg', value: 10.0, label: '暴击伤害 +1000%' },
      ],
    };

    registerTempMonster(v11Final);
    registerTempMonster(v10Monster);

    // Online hit against V11 weird entity (critReduction = 0.985)
    const stateV11 = structuredClone(state);
    stateV11.activity = {
      type: 'combat',
      mapId: 'novice_village',
      monsterId: v11Final.id,
      targetTier: 'boss',
      autoContinue: false,
    };
    stateV11.combat.activeMonsterId = v11Final.id;
    stateV11.combat.monsterHp = v11Final.hp;
    stateV11.combat.monsterMaxHp = v11Final.hp;
    stateV11.combat.respawnTimer = 0;
    stateV11.combat.playerAttackTimer = 10;
    tickCombat(stateV11, 0.5, () => 0.01);
    const v11Dealt = v11Final.hp - stateV11.combat.monsterHp;

    // Online hit against non-V11 entity (critReduction capped at 0.95)
    const stateV10 = structuredClone(state);
    stateV10.activity = {
      type: 'combat',
      mapId: 'novice_village',
      monsterId: v10Monster.id,
      targetTier: 'boss',
      autoContinue: false,
    };
    stateV10.combat.activeMonsterId = v10Monster.id;
    stateV10.combat.monsterHp = v10Monster.hp;
    stateV10.combat.monsterMaxHp = v10Monster.hp;
    stateV10.combat.respawnTimer = 0;
    stateV10.combat.playerAttackTimer = 10;
    tickCombat(stateV10, 0.5, () => 0.01);
    const v10Dealt = v10Monster.hp - stateV10.combat.monsterHp;

    assert.ok(v11Dealt > 0 && v11Dealt < v10Dealt, `Expected 0 < v11Dealt (${v11Dealt}) < v10Dealt (${v10Dealt})`);

    const auditV11 = evaluateV11PowerReadiness(state, { monsterId: v11Final.id });
    const auditV10 = evaluateV11PowerReadiness(state, { monsterId: v10Monster.id });
    assert.ok(
      auditV11.effectiveDps < auditV10.effectiveDps,
      `Expected auditV11 DPS (${auditV11.effectiveDps}) < auditV10 DPS (${auditV10.effectiveDps})`
    );
  });

  it('2. Enforces MonsterDefinition.v11HardMaxHitPct (e.g. 3.5% MaxHP) across online single-phase, online multi-phase, offline, and power audit', () => {
    assert.equal(
      applyV11HardMaxHitCap(500_000, { hp: 1_000_000, v11HardMaxHitPct: 0.035 }),
      35_000
    );
    assert.equal(applyV11HardMaxHitCap(500_000, { hp: 1_000_000 }), 500_000);

    const heavySword = registerTempItem({
      id: 'test_ext2_heavy_sword',
      name: '破限巨剑',
      category: 'equipment',
      rarity: 'immortal',
      description: '测试单击封顶',
      sellPrice: 1,
      stackable: false,
      slot: 'weapon',
      weaponType: 'sword',
      sourceHint: 'test',
      baseStats: {
        atk: 50_000_000,
        maxHp: 10_000_000_000,
      },
    });

    const state = createInitialGameState('单hit封顶测试', { now: 1_765_000_200_000 });
    state.stage = 'immortal';
    state.realmIndex = 29;
    state.equipment.weapon = {
      uid: 'u_test_ext2_sword',
      itemId: heavySword.id,
      quantity: 1,
      rarity: 'immortal',
      locked: false,
    };
    const stats = computeDerivedStats(state);
    state.currentHp = stats.maxHp;

    // (A) Online single-phase hard cap (3.5% of 1,000,000 = 35,000)
    const singleBoss = registerTempMonster(
      makeMonster({
        id: 'test_ext2_single_boss',
        hp: 1_000_000,
        v11HardMaxHitPct: 0.035,
      })
    );
    state.activity = {
      type: 'combat',
      mapId: 'novice_village',
      monsterId: singleBoss.id,
      targetTier: 'boss',
      autoContinue: false,
    };
    state.combat.activeMonsterId = singleBoss.id;
    state.combat.monsterHp = singleBoss.hp;
    state.combat.monsterMaxHp = singleBoss.hp;
    state.combat.playerAttackTimer = 10;

    tickCombat(state, 0.5, () => 0.5);
    assert.equal(singleBoss.hp - state.combat.monsterHp, 35_000);

    // (B) Online multi-phase hard cap
    const multiBoss = registerTempMonster(
      makeMonster({
        id: 'test_ext2_multi_boss',
        hp: 1_000_000,
        isV11WeirdEntity: true,
        v11HardMaxHitPct: 0.035,
        v11PhaseDamageCapPct: 0.25,
        phases: [
          {
            phaseIndex: 1,
            hpThresholdPct: 0.5,
            name: 'Phase 2',
            onEnterNarrative: 'enter phase 2',
          },
        ],
      })
    );
    const startMulti = startCombatActivity(state, 'novice_village', multiBoss.id, false);
    assert.equal(startMulti.ok, true);
    state.combat.playerAttackTimer = 10;
    tickCombat(state, 0.5, () => 0.5);
    assert.equal(multiBoss.hp - state.combat.monsterHp, 35_000);

    // (C) Offline simulator respects 3.5% hard hit cap
    const offShort = simulateOfflineMultiPhaseBossEncounter(
      state,
      multiBoss,
      stats,
      10,
      1_765_000_300_000
    );
    assert.equal(offShort.won, false);
    const offLong = simulateOfflineMultiPhaseBossEncounter(
      state,
      multiBoss,
      stats,
      120,
      1_765_000_300_000
    );
    assert.equal(offLong.won, true);

    // (D) Power audit effectiveDps reflects capped hit
    const audit = evaluateV11PowerReadiness(state, { monsterId: multiBoss.id });
    assert.ok(
      audit.effectiveDps <= 110_000,
      `Expected capped effectiveDps <= 110000, got ${audit.effectiveDps}`
    );
  });

  it('3. excludeFromBossCategory prevents map bosses from counting toward bossCategoryKills or legacy backfill', () => {
    const mapBoss = registerTempMonster(
      makeMonster({
        id: 'test_ext3_v11_map_boss',
        mapId: 'xi_m01_ember_wasteland',
        tier: 'boss',
        modId: 'perfect_zhetian',
        excludeFromBossCategory: true,
      })
    );
    const nonExcludedBoss = registerTempMonster(
      makeMonster({
        id: 'test_ext3_included_boss',
        mapId: 'xi_m01_ember_wasteland',
        tier: 'boss',
        modId: 'perfect_zhetian',
        bossCategory: 'xianwang',
        excludeFromBossCategory: false,
      })
    );

    assert.equal(resolveBossCategory(mapBoss), undefined);
    assert.equal(resolveBossCategory(nonExcludedBoss), 'xianwang');

    const state = createInitialGameState('归类隔离测试', { now: 1_765_000_400_000 });
    const recordedExcluded = recordBossCategoryKill(state, mapBoss, 5);
    assert.equal(recordedExcluded, undefined);
    assert.equal(state.bossCategoryKills?.xianwang ?? 0, 0);

    const recordedIncluded = recordBossCategoryKill(state, nonExcludedBoss, 2);
    assert.equal(recordedIncluded, 'xianwang');
    assert.equal(state.bossCategoryKills?.xianwang, 2);

    const backfilled = migrateBossCategoryKillsFromCodex(undefined, {
      [mapBoss.id]: 10,
      [nonExcludedBoss.id]: 3,
    });
    assert.equal(backfilled.xianwang, 3);
  });

  it('4. MonsterDefinition.requiredPlotFlags gates checkBossAvailability and startCombatActivity', () => {
    const gatedBoss = registerTempMonster(
      makeMonster({
        id: 'test_ext4_flag_boss',
        mapId: 'novice_village',
        tier: 'boss',
        requiredPlotFlags: ['flag_xi17_test_clue_a', 'flag_xi17_test_clue_b'],
        requiredPlotFlagLabels: {
          flag_xi17_test_clue_a: '古碑残拓',
          flag_xi17_test_clue_b: '断界血契',
        },
      })
    );

    const state = createInitialGameState('剧情门控测试', { now: 1_765_000_500_000 });
    state.lore.plotFlags = ['flag_xi17_test_clue_a'];

    const availMissing = checkBossAvailability(state, gatedBoss);
    assert.equal(availMissing.available, false);
    assert.ok(availMissing.reason?.includes('断界血契'));

    const startFail = startCombatActivity(state, 'novice_village', gatedBoss.id, false);
    assert.equal(startFail.ok, false);
    assert.ok(startFail.reason?.includes('断界血契'));

    state.lore.plotFlags.push('flag_xi17_test_clue_b');
    const availOk = checkBossAvailability(state, gatedBoss);
    assert.equal(availOk.available, true);

    const startOk = startCombatActivity(state, 'novice_village', gatedBoss.id, false);
    assert.equal(startOk.ok, true);
  });

  it('5. Supports MapUnlockBranchCondition anyOfConditions OR unlock with strict top-level AND, strict claimed-only quests, fail-closed missing quests, and static audit', () => {
    registerTempQuest({
      id: 'q_xi17_ext5_branch_quest',
      title: '测试分支前置任务',
      description: '分支前置',
      type: 'side',
      giverNpcId: 'npc_village_elder',
      objectives: [
        {
          type: 'talk',
          targetId: 'npc_village_elder',
          targetName: '村长',
          required: 1,
        },
      ],
      rewards: { xp: 10 },
    });
    registerTempQuest({
      id: 'q_xi17_ext5_top_quest',
      title: '测试顶层前置任务',
      description: '顶层前置',
      type: 'main',
      giverNpcId: 'npc_village_elder',
      objectives: [
        {
          type: 'talk',
          targetId: 'npc_village_elder',
          targetName: '村长',
          required: 1,
        },
      ],
      rewards: { xp: 10 },
    });

    const orBossId = 'test_ext5_branch_boss';
    const mapOr = registerTempMap({
      id: 'test_ext5_or_map',
      name: '分支解锁试炼区',
      type: 'adventure',
      stage: 'mortal',
      dangerLevel: 1,
      recommendedRealmIndex: 1,
      recommendedPower: 10,
      description: '测试 OR 解锁',
      flavorText: '测试',
      specialResources: [],
      unlockCondition: {
        minRealmIndex: 1,
        completeQuestId: 'q_xi17_ext5_top_quest',
        anyOfConditions: [
          { defeatBossId: orBossId },
          { completeQuestId: 'q_xi17_ext5_branch_quest' },
          { requiredPlotFlags: ['flag_ext5_secret_pass'] },
          { completeQuestId: 'q_xi17_does_not_exist' },
        ],
      },
    });

    const auditIssues = auditMapCompleteQuestReferences();
    assert.ok(
      auditIssues.some(
        (i) =>
          i.mapId === mapOr.id &&
          i.completeQuestId === 'q_xi17_does_not_exist' &&
          i.reason === 'missing_quest_definition'
      )
    );

    const state = createInitialGameState('分支地图测试', { now: 1_765_000_600_000 });
    toggleModPack(state, 'perfect_zhetian', true);
    state.realmIndex = 1;
    state.quests['q_xi17_ext5_top_quest'] = {
      questId: 'q_xi17_ext5_top_quest',
      status: 'claimed',
      progress: [1],
    };
    state.quests['q_xi17_ext5_branch_quest'] = {
      questId: 'q_xi17_ext5_branch_quest',
      status: 'completed',
      progress: [1],
    };
    syncUnlockedMaps(state);
    assert.equal(state.unlockedMaps.includes(mapOr.id), false);

    state.quests['q_xi17_ext5_top_quest'].status = 'completed';
    state.lore.plotFlags = ['flag_ext5_secret_pass'];
    syncUnlockedMaps(state);
    assert.equal(state.unlockedMaps.includes(mapOr.id), false);

    state.quests['q_xi17_ext5_top_quest'].status = 'claimed';
    syncUnlockedMaps(state);
    assert.equal(state.unlockedMaps.includes(mapOr.id), true);

    const state2 = createInitialGameState('分支任务测试', { now: 1_765_000_700_000 });
    state2.realmIndex = 1;
    state2.quests['q_xi17_ext5_top_quest'] = {
      questId: 'q_xi17_ext5_top_quest',
      status: 'claimed',
      progress: [1],
    };
    state2.quests['q_xi17_ext5_branch_quest'] = {
      questId: 'q_xi17_ext5_branch_quest',
      status: 'claimed',
      progress: [1],
    };
    syncUnlockedMaps(state2);
    assert.equal(state2.unlockedMaps.includes(mapOr.id), true);
  });
});
