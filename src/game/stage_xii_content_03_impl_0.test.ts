import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REALMS } from './data/realms';
import { EXPLORATION_NODES } from './data/explorationData';
import { MONSTERS } from './data/maps';
import { QUESTS } from './data/techniques';
import {
  TITLE_CATALOG,
  V12_C03_ETERNAL_WITNESS_TITLE_ID,
  V12_C03_ETERNAL_WITNESS_TITLE_NAME,
  V12_C03_SEVERING_SEEKER_TITLE_ID,
  V12_C03_SEVERING_SEEKER_TITLE_NAME,
} from './data/titlesData';
import {
  VOLUME12_BOSS_MIN_AUTHORITY,
  VOLUME12_MONSTERS,
  VOLUME12_NODES,
  VOLUME12_QUESTS,
  VOLUME12_C03_ACHIEVEMENTS,
  VOLUME12_C03_ALTAR_PROTECTOR_ISOLATION,
  VOLUME12_C03_ANCESTOR_REMNANT_SHADOW_SPEC,
  VOLUME12_C03_ANLAN_MECHANISMS,
  VOLUME12_C03_BUDGET_SUMMARY,
  VOLUME12_C03_CALM_BREATH_CONFIG,
  VOLUME12_C03_CHAPTER_META,
  VOLUME12_C03_HIDDEN_EVENTS,
  VOLUME12_C03_L2_RESOURCE_CONFIG,
  VOLUME12_C03_LEGACY_NODE_IDS,
  VOLUME12_C03_MAIN_QUESTS,
  VOLUME12_C03_NODES,
  VOLUME12_C03_PREP_FLAGS,
  VOLUME12_C03_PUZZLES,
  VOLUME12_C03_RELICS,
  VOLUME12_C03_REPEAT_NODES,
  VOLUME12_C03_REVIVAL_CLASSES,
  VOLUME12_C03_REVIVAL_EXCLUDED_IDS,
  VOLUME12_C03_REVIVAL_PREP_TIERS,
  VOLUME12_C03_REWARD_LEDGER,
  VOLUME12_C03_SIDE_QUESTS,
  VOLUME12_C03_TEN_FIENDS_MECHANISMS,
  VOLUME12_C03_TITLES,
} from './data/volume12WorldData';
import {
  checkBossAvailability,
  getEffectiveRespawnSec,
} from './systems/combatSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startTimedExploration } from './systems/explorationSystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { acceptQuest, syncUnlockedMaps } from './systems/questSystem';
import {
  createInitialGameState,
  createNewSaveInSlot,
  exportEncryptedSave,
  guardedSaveGameToSlot,
  importEncryptedSave,
  initializeSaveSlotSystem,
  loadSaveSlot,
  parseSaveJson,
  serializeGameStateToJson,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { getTitleLibraryEntries } from './systems/titlesSystem';
import {
  cloneVolume12State,
  createDefaultVolume12State,
  enterVolume12,
  resolveVolume12BossCategory,
  settleV12CorruptionExposure,
} from './systems/volume12System';
import {
  VOLUME12_C03_SETTLEMENT_SOURCE_IDS,
  areV12C03NodePrereqsMet,
  computeV12C03RepeatCooldownReadyAt,
  evaluateV12C03AnlanEffectiveParams,
  evaluateV12C03RevivalEffectiveParams,
  evaluateV12C03TenFiendEffectiveParams,
  getV12C03AchievementConfig,
  getV12C03AssetActivationStatus,
  getV12C03CalmBreathStatus,
  getV12C03CombatMechanismConfig,
  getV12C03HiddenEventConfig,
  getV12C03MainQuestConfig,
  getV12C03MergedPuzzleHostNodeId,
  getV12C03NodeConfig,
  getV12C03PuzzleConfig,
  getV12C03PuzzleProgressState,
  getV12C03RelicConfig,
  getV12C03RepeatNodeConfig,
  getV12C03RepeatNodeCooldownState,
  getV12C03RevivalConfig,
  getV12C03RewardClaimStatus,
  getV12C03RewardSourceConfig,
  getV12C03SideQuestConfig,
  getV12C03SideQuestStatus,
  getV12C03TenFiendConfig,
  getV12C03TitleConfig,
  isRegisteredV12C03SettlementSource,
  isV12C03NodeCompleted,
  isV12C03SettlementSourceSettled,
  isV12C03StageActivatedInBuild,
  isValidV12C03PrepFlag,
  tryTriggerV12C03RewardSettlement,
} from './systems/volume12Content03System';
import type { Volume12AuthorityLevel } from './types';

const FROZEN_DIR = path.resolve(
  process.cwd(),
  'docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data'
);

function readFrozenJson<T>(filename: string): T {
  return JSON.parse(fs.readFileSync(path.join(FROZEN_DIR, filename), 'utf8')) as T;
}

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

function installMockStorage(): Storage {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
  (globalThis as { localStorage?: Storage }).localStorage = mockStorage;
  return mockStorage;
}

afterEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
});

function createPreparedV12State(name = 'IMPL0审计者', now = 1_765_000_000_000) {
  const state = createInitialGameState(name, { now });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.copper = 5_000_000;
  state.cultivationXp = 9.9e15;
  state.currentHp = 1e24;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  enterVolume12(state);
  if (state.volume12) {
    state.volume12.authorityLevel = 'P4';
  }
  return state;
}

describe('Stage XII-CONTENT-03-IMPL-0 · T01-T20 Verification Suite', () => {
  it('T01 · Formal config registry counts and ID uniqueness', () => {
    assert.equal(VOLUME12_C03_CHAPTER_META.length, 7);
    assert.equal(VOLUME12_C03_NODES.length, 90);
    assert.equal(VOLUME12_C03_NODES.filter((n) => n.legacy).length, 7);
    assert.equal(VOLUME12_C03_NODES.filter((n) => !n.legacy).length, 83);
    assert.equal(VOLUME12_C03_NODES.filter((n) => n.type === 'main').length, 34);
    assert.equal(VOLUME12_C03_NODES.filter((n) => n.type === 'side').length, 26);
    assert.equal(VOLUME12_C03_NODES.filter((n) => n.type === 'hidden').length, 16);
    assert.equal(VOLUME12_C03_NODES.filter((n) => n.type === 'repeat').length, 14);

    assert.equal(VOLUME12_C03_MAIN_QUESTS.length, 7);
    const legacyMainObjs = VOLUME12_C03_MAIN_QUESTS.reduce((acc, q) => acc + q.originalObjectives.length, 0);
    const appendedMainObjs = VOLUME12_C03_MAIN_QUESTS.reduce((acc, q) => acc + q.appendedObjectives.length, 0);
    assert.equal(legacyMainObjs, 22);
    assert.equal(appendedMainObjs, 29);
    assert.equal(legacyMainObjs + appendedMainObjs, 51);
    const ch404 = getV12C03MainQuestConfig('q_v12_ch4_04_huang_projection');
    assert.ok(
      ch404?.appendedObjectives.some(
        (o) => o.type === 'kill' && o.targetId === 'v12_boss_ancestor_remnant_shadow' && o.required === 1
      )
    );

    assert.equal(VOLUME12_C03_SIDE_QUESTS.length, 14);
    assert.equal(VOLUME12_C03_PUZZLES.length, 9);
    assert.equal(
      VOLUME12_C03_PUZZLES.reduce((acc, p) => acc + p.stageCount, 0),
      32
    );
    assert.equal(VOLUME12_C03_HIDDEN_EVENTS.length, 16);
    assert.equal(VOLUME12_C03_REPEAT_NODES.length, 14);
    assert.equal(VOLUME12_C03_REVIVAL_CLASSES.length, 5);
    assert.equal(VOLUME12_C03_REVIVAL_PREP_TIERS.length, 5);
    assert.equal(VOLUME12_C03_TEN_FIENDS_MECHANISMS.length, 10);
    assert.equal(VOLUME12_C03_ANLAN_MECHANISMS.length, 2);
    assert.equal(VOLUME12_C03_RELICS.length, 14);
    assert.equal(VOLUME12_C03_ACHIEVEMENTS.length, 3);
    assert.equal(VOLUME12_C03_TITLES.length, 2);
    assert.equal(VOLUME12_C03_REWARD_LEDGER.length, 108);

    const uniqueCheck = (ids: readonly string[], label: string) => {
      assert.equal(new Set(ids).size, ids.length, `${label} must have unique IDs`);
    };
    uniqueCheck(VOLUME12_C03_NODES.map((x) => x.nodeId), 'nodeId');
    uniqueCheck(VOLUME12_C03_MAIN_QUESTS.map((x) => x.questId), 'mainQuestId');
    uniqueCheck(VOLUME12_C03_SIDE_QUESTS.map((x) => x.questId), 'sideQuestId');
    uniqueCheck(VOLUME12_C03_PUZZLES.map((x) => x.puzzleId), 'puzzleId');
    uniqueCheck(VOLUME12_C03_HIDDEN_EVENTS.map((x) => x.eventId), 'eventId');
    uniqueCheck(VOLUME12_C03_REPEAT_NODES.map((x) => x.nodeId), 'repeatNodeId');
    uniqueCheck(VOLUME12_C03_REVIVAL_CLASSES.map((x) => x.monsterId), 'revivalMonsterId');
    uniqueCheck(VOLUME12_C03_TEN_FIENDS_MECHANISMS.map((x) => x.monsterId), 'tenFiendMonsterId');
    uniqueCheck(VOLUME12_C03_ANLAN_MECHANISMS.map((x) => x.monsterId), 'anlanMonsterId');
    uniqueCheck(VOLUME12_C03_RELICS.map((x) => x.relicId), 'relicId');
    uniqueCheck(VOLUME12_C03_ACHIEVEMENTS.map((x) => x.achievementId), 'achievementId');
    uniqueCheck(VOLUME12_C03_TITLES.map((x) => x.titleId), 'titleId');
    uniqueCheck(VOLUME12_C03_REWARD_LEDGER.map((x) => x.settlementSourceId), 'settlementSourceId');
  });

  it('T02 · Cross-reference integrity & alignment with R1 frozen config files', () => {
    const manifest = readFrozenJson<{
      nodes: Array<{ nodeId: string; mapId: string; type: string; durationSec: number }>;
    }>('map-node-manifest.json');
    const prodReconcile = readFrozenJson<{
      legacyNodes?: Array<{ nodeId: string }>;
    }>('production-id-reconciliation.json');
    const pendingGpt = readFrozenJson<{
      status: string;
      pendingCount: number;
      resolvedCount: number;
      decisions: Array<{ status: string }>;
    }>('pending-gpt-decisions.json');

    assert.equal(pendingGpt.status, 'ALL_CLOSED_FROZEN_R1');
    assert.equal(pendingGpt.pendingCount, 0);
    assert.equal(pendingGpt.resolvedCount, 13);
    assert.equal(pendingGpt.decisions.length, 13);
    for (const d of pendingGpt.decisions) {
      assert.equal(d.status, 'RESOLVED_FROZEN');
    }

    assert.equal(manifest.nodes.length, VOLUME12_C03_NODES.length);
    for (const mNode of manifest.nodes) {
      const reg = getV12C03NodeConfig(mNode.nodeId);
      assert.ok(reg, `Missing node config for ${mNode.nodeId}`);
      assert.equal(reg.mapId, mNode.mapId);
      assert.equal(reg.type, mNode.type);
      assert.equal(reg.durationSec, mNode.durationSec);
    }

    for (const sq of VOLUME12_C03_SIDE_QUESTS) {
      for (const obj of sq.objectives) {
        if (obj.type === 'explore') {
          assert.ok(getV12C03NodeConfig(obj.targetId), `Missing objective explore node ${obj.targetId}`);
        }
      }
      assert.ok(getV12C03RewardSourceConfig(sq.questId), `Missing reward ledger for ${sq.questId}`);
    }
    for (const puz of VOLUME12_C03_PUZZLES) {
      assert.ok(getV12C03NodeConfig(puz.hostNodeId), `Missing puzzle host node ${puz.hostNodeId}`);
      if (puz.rewardPolicy.mode === 'standalone') {
        assert.ok(getV12C03RewardSourceConfig(puz.puzzleId), `Missing puzzle ledger ${puz.puzzleId}`);
      } else {
        assert.equal(puz.rewardPolicy.mode, 'merged_into_host_node');
        assert.equal(getV12C03MergedPuzzleHostNodeId(puz.puzzleId), puz.rewardPolicy.settlementSourceId);
        assert.ok(getV12C03RewardSourceConfig(puz.rewardPolicy.settlementSourceId));
      }
    }
    for (const he of VOLUME12_C03_HIDDEN_EVENTS) {
      assert.ok(getV12C03NodeConfig(he.nodeId), `Missing hidden event node ${he.nodeId}`);
    }
    for (const rep of VOLUME12_C03_REPEAT_NODES) {
      const node = getV12C03NodeConfig(rep.nodeId);
      assert.ok(node && node.repeatable, `Repeat node missing or not repeatable: ${rep.nodeId}`);
    }
    for (const row of VOLUME12_C03_REWARD_LEDGER) {
      assert.ok(isRegisteredV12C03SettlementSource(row.settlementSourceId));
    }

    const prodIds = new Set((prodReconcile.legacyNodes ?? []).map((n) => n.nodeId));
    for (const legacyId of VOLUME12_C03_LEGACY_NODE_IDS) {
      assert.ok(prodIds.has(legacyId), `Legacy node ${legacyId} must match production registry`);
    }
  });

  it('T03 · Existing active nodes, quests, and monsters have no duplicate IDs and keep counts', () => {
    const expIds = EXPLORATION_NODES.map((n) => n.id);
    const questIds = QUESTS.map((q) => q.id);
    const monsterIds = Object.keys(MONSTERS);
    const titleKeys = Object.keys(TITLE_CATALOG);

    assert.equal(new Set(expIds).size, expIds.length);
    assert.equal(new Set(questIds).size, questIds.length);
    assert.equal(new Set(monsterIds).size, monsterIds.length);
    assert.equal(new Set(titleKeys).size, titleKeys.length);

    // Active VOLUME12_NODES (79) and VOLUME12_QUESTS (39) remain untouched in IMPL-0
    assert.equal(VOLUME12_NODES.length, 79);
    assert.equal(VOLUME12_QUESTS.length, 39);

    const legacySet = new Set<string>(VOLUME12_C03_LEGACY_NODE_IDS);
    for (const c03Node of VOLUME12_C03_NODES) {
      if (legacySet.has(c03Node.nodeId)) {
        assert.ok(expIds.includes(c03Node.nodeId));
      } else {
        assert.equal(expIds.includes(c03Node.nodeId), false, `${c03Node.nodeId} leaked into active EXPLORATION_NODES`);
      }
    }
    for (const sq of VOLUME12_C03_SIDE_QUESTS) {
      assert.equal(questIds.includes(sq.questId), false, `${sq.questId} leaked into active QUESTS`);
    }
    assert.ok(monsterIds.includes('v12_boss_ancestor_remnant_shadow'));
    assert.ok(Object.prototype.hasOwnProperty.call(VOLUME12_MONSTERS, 'v12_boss_ancestor_remnant_shadow'));
  });

  it('T04 · New monster v12_boss_ancestor_remnant_shadow stats, drops, and Class-4 revival match R1 exactly', () => {
    const monster = VOLUME12_MONSTERS.v12_boss_ancestor_remnant_shadow;
    const spec = VOLUME12_C03_ANCESTOR_REMNANT_SHADOW_SPEC;
    assert.ok(monster);
    assert.equal(monster.id, spec.id);
    assert.equal(monster.mapId, spec.mapId);
    assert.equal(monster.level, 337);
    assert.equal(monster.hp, 2.1e26);
    assert.equal(monster.atk, 7.4e24);
    assert.equal(monster.def, 4.4e24);
    assert.equal(monster.attackSpeed, 1.25);
    assert.equal(monster.hitRate, 0.99);
    assert.equal(monster.dodgeRate, 0.26);
    assert.equal(monster.ignoreDefRate, 0.56);
    assert.equal(monster.ignoreDodgeRate, 0.52);
    assert.equal(monster.critDmgReduction, 0.58);
    assert.equal(monster.xpReward, 4.5e20);
    assert.equal(monster.cultivationReward, 9e21);
    assert.deepEqual(monster.copperReward, [38_000_000, 58_000_000]);
    assert.equal(monster.respawnSec, 2400);
    assert.equal(getEffectiveRespawnSec(monster), 3600);
    assert.equal(monster.tier, 'boss');
    assert.equal(monster.excludeFromRandomMapPool, true);
    assert.equal(monster.pendingMechanicStage, 'IMPL-B');

    assert.equal(monster.drops.length, 3);
    assert.deepEqual(
      monster.drops.map((d) => ({ itemId: d.itemId, chance: d.chance, minQty: d.minQty, maxQty: d.maxQty })),
      [
        { itemId: 'mat_v12_grey_fog_wood', chance: 1, minQty: 5, maxQty: 9 },
        { itemId: 'mat_v12_primordial_l1_fragment', chance: 1, minQty: 2, maxQty: 4 },
        { itemId: 'pill_v12_clear_origin_elixir', chance: 0.75, minQty: 1, maxQty: 1 },
      ]
    );

    const revCfg = getV12C03RevivalConfig('v12_boss_ancestor_remnant_shadow');
    assert.ok(revCfg);
    assert.equal(revCfg.classId, 'revival_class_04_ancestor_shadow');
    assert.equal(revCfg.maxRevivals, 1);
    assert.equal(revCfg.healRatio, 0.35);
    assert.equal(revCfg.recondenseSec, 1.5);
  });

  it('T05 · New monster isolation from Ten Ancestors, endgame authority, and L2/exclusive drops', () => {
    const monster = VOLUME12_MONSTERS.v12_boss_ancestor_remnant_shadow;
    const spec = VOLUME12_C03_ANCESTOR_REMNANT_SHADOW_SPEC;
    assert.equal(monster.v12BossCategory, null);
    assert.equal(resolveVolume12BossCategory(monster), undefined);
    assert.equal(VOLUME12_BOSS_MIN_AUTHORITY.v12_boss_ancestor_remnant_shadow, 'P2');
    assert.equal(spec.ancestorIsolation.countsForTenAncestorsKill, false);
    assert.equal(spec.ancestorIsolation.countsForEndgameAuthority, false);
    assert.equal(spec.ancestorIsolation.countsForPermanentOriginShatter, false);
    assert.equal(spec.dropConstraints.forbidsL2Sample, true);
    assert.equal(spec.dropConstraints.forbidsNewExclusiveMaterials, true);
    assert.equal(getEffectiveRespawnSec(monster), 3600);

    for (const drop of monster.drops) {
      assert.notEqual(drop.itemId, 'mat_v12_origin_l2_sample');
      assert.equal(drop.itemId.includes('_l2_'), false);
    }
    assert.equal(VOLUME12_C03_ALTAR_PROTECTOR_ISOLATION.monsterId, 'v12_boss_anlan_altar_protector');
    assert.equal(VOLUME12_C03_REVIVAL_EXCLUDED_IDS.tenFiends.includes('v12_boss_ancestor_remnant_shadow'), false);
  });

  it('T06 · Dormant new content cannot be executed, claimed, or triggered in IMPL-0', () => {
    const now = 1_765_000_000_000;
    const state = createPreparedV12State('未激活隔离验证', now);

    // 1. Ancestor shadow boss is now unlocked in IMPL-B (subject to P2 & respawn limits)
    const bossCheck = checkBossAvailability(state, VOLUME12_MONSTERS.v12_boss_ancestor_remnant_shadow, now);
    assert.equal(bossCheck.available, true);

    // 2. IMPL-0, IMPL-A, IMPL-B & IMPL-C are now active in build; missing prereqs & invalid sources remain rejected
    assert.equal(isV12C03StageActivatedInBuild('IMPL-0'), true);
    assert.equal(isV12C03StageActivatedInBuild('IMPL-A'), true);
    assert.equal(isV12C03StageActivatedInBuild('IMPL-B'), true);
    assert.equal(isV12C03StageActivatedInBuild('IMPL-C'), true);

    assert.equal(getV12C03AssetActivationStatus('node', 'node_v12_m10_nameless_warden_camp')?.activatedInCurrentBuild, true);
    assert.equal(getV12C03AssetActivationStatus('node', 'node_v12_m14_isolation_sampling_station')?.activatedInCurrentBuild, true);
    assert.equal(getV12C03AssetActivationStatus('node', 'node_v12_m10_grey_fog_observation')?.activatedInCurrentBuild, true);

    // Continuous L2 node without P05/14-02 prerequisites cannot be started prematurely
    const unreadyExploreRes = startTimedExploration(state, 'node_v12_m14_isolation_sampling_station', now);
    assert.equal(unreadyExploreRes.ok, false);

    // Non-authorized quest (missing requiredNodes prereq) cannot be accepted prematurely
    const questAccepted = acceptQuest(state, 'q_v12_side_m10_unreturned_warden');
    assert.equal(questAccepted, false);

    // 3. E3 reward settlement guard refuses nonexistent/unqualified sources
    const settleRes = tryTriggerV12C03RewardSettlement(state, 'node_v12_m14_l2_continuous_harvest');
    assert.equal(settleRes.ok, false);

    // 4. E5 calm breath is active in IMPL-C, and refuses execution when corruption === 0
    const calmStatus = getV12C03CalmBreathStatus(state, now);
    assert.equal(calmStatus.activatedInCurrentBuild, true);
    assert.equal(calmStatus.eligibleToExecute, false);

    // 5. Two C03 commemorative titles registered with zero stats, ungranted until collection achievements complete, and visible in UI library (36 + 2 = 38)
    assert.deepEqual(TITLE_CATALOG[V12_C03_ETERNAL_WITNESS_TITLE_NAME]?.equippedBonuses, {});
    assert.deepEqual(TITLE_CATALOG[V12_C03_SEVERING_SEEKER_TITLE_NAME]?.equippedBonuses, {});
    assert.equal(state.combatBuild.unlockedTitles.includes(V12_C03_ETERNAL_WITNESS_TITLE_NAME), false);
    assert.equal(state.combatBuild.unlockedTitles.includes(V12_C03_SEVERING_SEEKER_TITLE_NAME), false);
    const libEntries = getTitleLibraryEntries(state);
    assert.equal(libEntries.length, 40);
    assert.equal(libEntries.some((e) => e.def.name === V12_C03_ETERNAL_WITNESS_TITLE_NAME), true);
    assert.equal(libEntries.some((e) => e.def.name === V12_C03_SEVERING_SEEKER_TITLE_NAME), true);
  });

  it('T07 · Schema 9 old save missing C03 fields safely normalizes on load/parse', () => {
    const now = 1_765_000_000_000;
    const state = createPreparedV12State('旧档归一化', now);
    const plain = JSON.parse(serializeGameStateToJson(state)) as Record<string, unknown>;
    const v12Raw = { ...(plain.volume12 as Record<string, unknown>) };
    for (const k of [
      'c03CompletedNodes',
      'c03SideQuests',
      'c03HiddenEventsCompleted',
      'c03PuzzleProgress',
      'c03RepeatCooldowns',
      'c03PrepFlags',
      'calmBreathReadyAtMs',
      'c03Relics',
      'c03CollectionAchievements',
      'c03SettledSources',
    ]) {
      delete v12Raw[k];
    }
    plain.volume12 = v12Raw;

    const loaded = parseSaveJson(JSON.stringify(plain), now);
    assert.ok(loaded && loaded.volume12);
    assert.equal(loaded.modSaves.perfect_zhetian?.schemaVersion, CURRENT_MOD_SCHEMA_VERSION);
    assert.deepEqual(loaded.volume12.c03CompletedNodes, []);
    assert.deepEqual(loaded.volume12.c03SideQuests, {});
    assert.deepEqual(loaded.volume12.c03HiddenEventsCompleted, []);
    assert.deepEqual(loaded.volume12.c03PuzzleProgress, {});
    assert.deepEqual(loaded.volume12.c03RepeatCooldowns, {});
    assert.deepEqual(loaded.volume12.c03PrepFlags, []);
    assert.equal(loaded.volume12.calmBreathReadyAtMs, null);
    assert.deepEqual(loaded.volume12.c03Relics, {});
    assert.deepEqual(loaded.volume12.c03CollectionAchievements, {});
    assert.deepEqual(loaded.volume12.c03SettledSources, {});
  });

  it('T08 · Old save completed main quests stay completed and do not relock', () => {
    const now = 1_765_000_000_000;
    const state = createPreparedV12State('旧档不回锁', now);
    state.quests['q_v12_ch4_01_grey_fog'] = { questId: 'q_v12_ch4_01_grey_fog', status: 'claimed', progress: [1, 2] };
    state.quests['q_v12_ch4_02_war_plain'] = { questId: 'q_v12_ch4_02_war_plain', status: 'claimed', progress: [1, 2] };
    state.quests['q_v12_ch5_01_infection_plain'] = {
      questId: 'q_v12_ch5_01_infection_plain',
      status: 'claimed',
      progress: [1, 2],
    };
    state.exploration.completedNodes = ['node_v12_m10_grey_fog_observation', 'node_v12_m14_isolation_sampling'];

    const token = exportEncryptedSave(state, now);
    const imported = importEncryptedSave(token, now);
    assert.equal(imported.ok, true);
    if (!imported.ok) return;

    for (const qId of ['q_v12_ch4_01_grey_fog', 'q_v12_ch4_02_war_plain', 'q_v12_ch5_01_infection_plain']) {
      assert.equal(imported.state.quests[qId]?.status, 'claimed', `${qId} relocked!`);
    }
    assert.equal(isV12C03NodeCompleted(imported.state, 'node_v12_m10_grey_fog_observation'), true);
    assert.equal(isV12C03NodeCompleted(imported.state, 'node_v12_m14_isolation_sampling'), true);
  });

  it('T09 · Migration does not duplicate rewards, auto-grant flags/titles, or accept forged IDs', () => {
    const now = 1_765_000_000_000;
    const state = createPreparedV12State('防伪造审计', now);
    const copperBefore = state.copper;
    const countL2 = (inv: typeof state.inventory) =>
      inv.filter((i) => i.itemId === 'mat_v12_origin_l2_sample').reduce((s, i) => s + i.quantity, 0);
    const l2Before = countL2(state.inventory);

    const base = createDefaultVolume12State();
    base.c03CompletedNodes = ['node_v12_forged_fake', 'node_v12_m10_nameless_warden_camp'];
    base.c03PrepFlags = ['forged_flag', VOLUME12_C03_PREP_FLAGS.anlan];
    base.c03Relics = {
      relic_fake: {
        relicId: 'relic_fake',
        name: '伪造遗物',
        series: 'outer_epoch_relics',
        sourceQuestId: 'q_fake',
        acquiredAt: now,
      },
      relic_xii_c03_01_nameless_warden_token: {
        relicId: 'relic_xii_c03_01_nameless_warden_token',
        name: '无名巡守令',
        series: 'outer_epoch_relics',
        sourceQuestId: 'q_v12_side_m10_unreturned_warden',
        acquiredAt: now,
      },
    };
    base.calmBreathReadyAtMs = now + 999_999_999; // > 600s clamp ceiling
    const cloned = cloneVolume12State(base, { now });

    assert.deepEqual(cloned.c03CompletedNodes, ['node_v12_m10_nameless_warden_camp']);
    assert.deepEqual(cloned.c03PrepFlags, [VOLUME12_C03_PREP_FLAGS.anlan]);
    assert.deepEqual(Object.keys(cloned.c03Relics ?? {}), ['relic_xii_c03_01_nameless_warden_token']);
    assert.equal(cloned.calmBreathReadyAtMs, now + 600_000);

    const loaded = parseSaveJson(serializeGameStateToJson(state), now);
    assert.ok(loaded);
    assert.equal(loaded.copper, copperBefore);
    assert.equal(countL2(loaded.inventory), l2Before);
    assert.deepEqual(loaded.volume12?.c03PrepFlags ?? [], []);
    assert.equal(loaded.combatBuild.unlockedTitles.includes(V12_C03_ETERNAL_WITNESS_TITLE_NAME), false);
    assert.equal(loaded.combatBuild.unlockedTitles.includes(V12_C03_SEVERING_SEEKER_TITLE_NAME), false);
  });

  it('T10 · Six save slots isolate CONTENT-03 fields without cross-slot bleed', () => {
    installMockStorage();
    const now = 1_765_000_000_000;
    initializeSaveSlotSystem(now);

    for (const slot of ['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5', 'slot_6'] as const) {
      const created = createNewSaveInSlot(slot, { playerName: `测试_${slot}`, now });
      assert.equal(created.ok, true);
      const prepared = createPreparedV12State(`测试_${slot}`, now);
      if (slot === 'slot_1' && prepared.volume12) {
        prepared.volume12.c03CompletedNodes = ['node_v12_m10_nameless_warden_camp'];
        prepared.volume12.c03Relics = {
          relic_xii_c03_01_nameless_warden_token: {
            relicId: 'relic_xii_c03_01_nameless_warden_token',
            name: '无名巡守令',
            series: 'outer_epoch_relics',
            sourceQuestId: 'q_v12_side_m10_unreturned_warden',
            acquiredAt: now,
          },
        };
        prepared.volume12.calmBreathReadyAtMs = now + 120_000;
      }
      assert.equal(trySaveGameToSlot(slot, prepared, { now }).ok, true);
    }

    const reload1 = loadSaveSlot('slot_1', now);
    const reload2 = loadSaveSlot('slot_2', now);
    const reload6 = loadSaveSlot('slot_6', now);
    assert.equal(reload1.ok && reload2.ok && reload6.ok, true);
    if (!reload1.ok || !reload2.ok || !reload6.ok) return;

    assert.deepEqual(reload1.state.volume12?.c03CompletedNodes, ['node_v12_m10_nameless_warden_camp']);
    assert.equal(
      reload1.state.volume12?.c03Relics?.relic_xii_c03_01_nameless_warden_token?.relicId,
      'relic_xii_c03_01_nameless_warden_token'
    );
    assert.equal(reload1.state.volume12?.calmBreathReadyAtMs, now + 120_000);
    assert.deepEqual(reload2.state.volume12?.c03CompletedNodes, []);
    assert.deepEqual(reload6.state.volume12?.c03Relics, {});
    assert.equal(reload6.state.volume12?.calmBreathReadyAtMs, null);
  });

  it('T11 · WDCS1 encrypted export/import roundtrip preserves Schema 9 CONTENT-03 fields', () => {
    const now = 1_765_000_000_000;
    const state = createPreparedV12State('WDCS1往返', now);
    assert.ok(state.volume12);
    state.volume12.c03CompletedNodes = ['node_v12_m10_nameless_warden_camp'];
    state.volume12.c03SideQuests = {
      q_v12_side_m10_unreturned_warden: { status: 'active', acceptedAt: now },
    };
    state.volume12.c03HiddenEventsCompleted = ['ev_v12_c03_hidden_10_08'];
    state.volume12.c03PuzzleProgress = {
      puz_v12_m10_fog_reflow_observation: { completedStages: [1], cleared: false },
    };
    state.volume12.c03RepeatCooldowns = { node_v12_m10_fogwood_grove: now + 90_000 };
    state.volume12.c03PrepFlags = [VOLUME12_C03_PREP_FLAGS.m16FourFiends];
    state.volume12.calmBreathReadyAtMs = now + 300_000;
    state.volume12.c03Relics = {
      relic_xii_c03_01_nameless_warden_token: {
        relicId: 'relic_xii_c03_01_nameless_warden_token',
        name: '无名巡守令',
        series: 'outer_epoch_relics',
        sourceQuestId: 'q_v12_side_m10_unreturned_warden',
        acquiredAt: now,
      },
    };
    state.volume12.c03CollectionAchievements = {
      ach_v12_c03_epoch_all_sacrificed: { rewarded: false, unlockedAt: now },
    };
    state.volume12.c03SettledSources = {
      node_v12_m10_nameless_warden_camp: {
        settlementSourceId: 'node_v12_m10_nameless_warden_camp',
        settledAt: now,
        copper: 2_000_000,
        category: 'main_node',
      },
    };

    const token = exportEncryptedSave(state, now);
    assert.ok(token.startsWith('WDCS1'));
    const imported = importEncryptedSave(token, now);
    assert.equal(imported.ok, true);
    if (!imported.ok) return;

    assert.deepEqual(imported.state.volume12?.c03CompletedNodes, state.volume12.c03CompletedNodes);
    assert.deepEqual(imported.state.volume12?.c03SideQuests, state.volume12.c03SideQuests);
    assert.deepEqual(imported.state.volume12?.c03HiddenEventsCompleted, state.volume12.c03HiddenEventsCompleted);
    assert.deepEqual(imported.state.volume12?.c03PuzzleProgress, state.volume12.c03PuzzleProgress);
    assert.deepEqual(imported.state.volume12?.c03RepeatCooldowns, state.volume12.c03RepeatCooldowns);
    assert.deepEqual(imported.state.volume12?.c03PrepFlags, state.volume12.c03PrepFlags);
    assert.equal(imported.state.volume12?.calmBreathReadyAtMs, now + 300_000);
    assert.deepEqual(imported.state.volume12?.c03Relics, state.volume12.c03Relics);
    assert.deepEqual(imported.state.volume12?.c03CollectionAchievements, state.volume12.c03CollectionAchievements);
    assert.deepEqual(imported.state.volume12?.c03SettledSources, state.volume12.c03SettledSources);
  });

  it('T12 · Bad ending read-only state stays protected across save and C03 queries', () => {
    installMockStorage();
    const now = 1_765_000_000_000;
    initializeSaveSlotSystem(now);
    const created = createNewSaveInSlot('slot_1', { playerName: '坏结局验证', now });
    assert.equal(created.ok, true);

    const preLock = createPreparedV12State('坏结局验证', now);
    assert.equal(trySaveGameToSlot('slot_1', preLock, { now }).ok, true);

    const terminalState = createPreparedV12State('坏结局验证', now);
    terminalState.saveId = preLock.saveId;
    terminalState.currentMapId = 'xii_m24_primordial_ultimate_altar';
    assert.ok(terminalState.volume12);
    terminalState.volume12.v12Corruption = 99.5;
    settleV12CorruptionExposure(terminalState, 600, 'xii_m24_primordial_ultimate_altar', {
      isOffline: false,
      now,
    });
    assert.equal(terminalState.volume12.endingReached, 'corruption_ending');

    const savedTerminal = trySaveGameToSlot('slot_1', terminalState, {
      now: now + 100,
      allowTerminalTransitionPersist: true,
    });
    assert.equal(savedTerminal.ok, true);

    const rollbackBlocked = guardedSaveGameToSlot('slot_1', preLock, {
      loadStatus: 'VALID',
      expectedSaveId: preLock.saveId,
      isSandboxMode: false,
      now: now + 200,
    });
    assert.equal(rollbackBlocked.ok, false);
    assert.equal(getV12C03CalmBreathStatus(terminalState, now).eligibleToExecute, false);
    assert.equal(tryTriggerV12C03RewardSettlement(terminalState, 'node_v12_m14_isolation_sample_vault').ok, false);
  });

  it('T13 · Authority levels P0-P10 unchanged and no extra tiers introduced', () => {
    const allowed: readonly Volume12AuthorityLevel[] = ['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10'];
    const allowedSet = new Set<string>(allowed);

    for (const ch of VOLUME12_C03_CHAPTER_META) {
      assert.ok(allowedSet.has(ch.minAuthority), `Unexpected authority ${ch.minAuthority}`);
    }
    for (const node of VOLUME12_C03_NODES) {
      assert.ok(allowedSet.has(node.prerequisites.minAuthority), `Unexpected node authority ${node.prerequisites.minAuthority}`);
    }
    for (const val of Object.values(VOLUME12_BOSS_MIN_AUTHORITY)) {
      assert.ok(allowedSet.has(val), `Unexpected boss min authority ${val}`);
    }
  });

  it('T14 · REALMS.length === 30 and Realm 29 structure unchanged', () => {
    assert.equal(REALMS.length, 30);
    assert.equal(REALMS[29]?.index, 29);
    assert.equal(REALMS[29]?.id, 'ascend_immortal_emperor');
    assert.equal(REALMS[29]?.fullName, '仙帝');
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
  });

  it('T15 · Non-Volume-12 content and combat mechanics have zero regression', () => {
    const now = 1_765_000_000_000;
    const mortalState = createInitialGameState('前十一卷校验', { now });
    assert.equal(mortalState.realmIndex, 0);
    assert.equal(mortalState.volume12, undefined);

    const firstNonV12Node = EXPLORATION_NODES.find((n) => !n.id.startsWith('node_v12_'));
    assert.ok(firstNonV12Node);
    const nonV12Monster = MONSTERS.wild_rabbit;
    assert.ok(nonV12Monster);
    assert.equal(getV12C03CombatMechanismConfig('wild_rabbit'), null);
    assert.equal(resolveVolume12BossCategory(nonV12Monster), undefined);
    assert.equal(getEffectiveRespawnSec(nonV12Monster), nonV12Monster.respawnSec ?? 0);
  });

  it('T16 · CONTENT-02 58-source ledger untouched and title index invariants preserved', () => {
    assert.equal(VOLUME12_NODES.length, 79);

    const titleKeys = Object.keys(TITLE_CATALOG);
    const sanDaoIndex = titleKeys.indexOf('三道溯源者');
    assert.ok(sanDaoIndex >= 31 && sanDaoIndex < titleKeys.length - 1, '三道溯源者 position invariant preserved');
    assert.equal(TITLE_CATALOG[V12_C03_ETERNAL_WITNESS_TITLE_ID], undefined);
    assert.equal(TITLE_CATALOG[V12_C03_ETERNAL_WITNESS_TITLE_NAME]?.name, V12_C03_ETERNAL_WITNESS_TITLE_NAME);
    assert.equal(TITLE_CATALOG[V12_C03_SEVERING_SEEKER_TITLE_ID], undefined);
    assert.equal(TITLE_CATALOG[V12_C03_SEVERING_SEEKER_TITLE_NAME]?.name, V12_C03_SEVERING_SEEKER_TITLE_NAME);
  });

  it('T17 · Reward ledger uniqueness & R1 budget invariants (236M copper, L1=141, L2=14, pills=24)', () => {
    const summary = VOLUME12_C03_BUDGET_SUMMARY;
    assert.equal(summary.totalNewCopperBudget, 236_000_000);
    assert.equal(summary.newBudgetL1, 141);
    assert.equal(summary.newBudgetL2, 14);
    assert.equal(summary.newBudgetPills, 24);
    assert.equal(summary.relicsFromSideQuests, 14);
    assert.equal(summary.uniqueCounts.ledgerRows, 108);

    let copper = 0;
    let l1 = 0;
    let l2 = 0;
    let pills = 0;
    let relics = 0;
    for (const row of VOLUME12_C03_REWARD_LEDGER) {
      assert.ok(row.settlementSourceId);
      if (row.inNewBudget) {
        copper += row.copper;
        l1 += row.l1Qty;
        l2 += row.l2Qty;
        pills += row.pillQty;
      }
      if (row.relicId) {
        relics += 1;
      }
    }
    assert.equal(copper, 236_000_000);
    assert.equal(l1, 141);
    assert.equal(l2, 14);
    assert.equal(pills, 24);
    assert.equal(relics, 14);
    assert.equal(VOLUME12_C03_L2_RESOURCE_CONFIG.oneTimeNewTotal, 14);
    assert.equal(VOLUME12_C03_L2_RESOURCE_CONFIG.oneTimeTotalWithLegacy, 16);
    assert.equal(VOLUME12_C03_L2_RESOURCE_CONFIG.demandTotal, 199);
    assert.equal(VOLUME12_C03_SETTLEMENT_SOURCE_IDS.length, 108);
  });

  it('T18 · Mechanism configs contain zero unresolved fields and evaluate R0-R4/P08/P09 correctly', () => {
    const serialized = JSON.stringify({
      revival: VOLUME12_C03_REVIVAL_CLASSES,
      tenFiends: VOLUME12_C03_TEN_FIENDS_MECHANISMS,
      anlan: VOLUME12_C03_ANLAN_MECHANISMS,
    });
    assert.equal(/pendingGptFields|candidate|\bTBD\b/i.test(serialized), false);

    const now = 1_765_000_000_000;
    const state = createPreparedV12State('机制倍率验证', now);

    // R0-R4 uses highest unlocked tier (non-stacking)
    const revBase = evaluateV12C03RevivalEffectiveParams(state, 'v12_boss_ancestor_remnant_shadow');
    assert.equal(revBase?.highestUnlockedTier, 'R0');
    assert.equal(revBase?.effectiveMaxRevivals, 1);
    assert.equal(revBase?.effectiveHealRatio, 0.35);

    grantPlotFlag(state, VOLUME12_C03_PREP_FLAGS.revivalR1);
    grantPlotFlag(state, VOLUME12_C03_PREP_FLAGS.revivalR2);
    const revR2 = evaluateV12C03RevivalEffectiveParams(state, 'v12_boss_ancestor_remnant_shadow');
    assert.equal(revR2?.highestUnlockedTier, 'R2');
    assert.ok(Math.abs((revR2?.effectiveHealRatio ?? 0) - 0.35 * 0.7) < 1e-12);

    // P08 only multiplies ALREADY acquired XII-16 fiend prep by 0.80, never auto-grants
    grantPlotFlag(state, VOLUME12_C03_PREP_FLAGS.m16FourFiends);
    const tf7NoIndividual = evaluateV12C03TenFiendEffectiveParams(state, 'v12_boss_fiend_qilin');
    assert.equal(tf7NoIndividual?.individualPrepActive, false);
    assert.equal(tf7NoIndividual?.p08EnhancementActive, false);
    assert.equal(tf7NoIndividual?.effectivePrepMultiplier, 1);

    grantPlotFlag(state, VOLUME12_C03_PREP_FLAGS.fiend07Qilin);
    const tf7WithBoth = evaluateV12C03TenFiendEffectiveParams(state, 'v12_boss_fiend_qilin');
    assert.equal(tf7WithBoth?.individualPrepActive, true);
    assert.equal(tf7WithBoth?.p08EnhancementActive, true);
    assert.equal(tf7WithBoth?.effectivePrepMultiplier, 0.48);

    // P09 Anlan exact formal values
    const xBase = evaluateV12C03AnlanEffectiveParams(state, 'v12_boss_anlan_xiandi');
    const jBase = evaluateV12C03AnlanEffectiveParams(state, 'v12_boss_anlan_jidao');
    assert.equal(xBase?.xiandiPhase2AtkMult, 1.25);
    assert.equal(jBase?.jidaoRegenShieldHpRatio, 0.08);
    assert.equal(jBase?.jidaoMarkAtkPctPerLayer, 0.06);
    assert.equal(jBase?.jidaoMarkMaxLayersAtkMult, 1.3);

    grantPlotFlag(state, VOLUME12_C03_PREP_FLAGS.anlan);
    const xP09 = evaluateV12C03AnlanEffectiveParams(state, 'v12_boss_anlan_xiandi');
    const jP09 = evaluateV12C03AnlanEffectiveParams(state, 'v12_boss_anlan_jidao');
    assert.equal(xP09?.xiandiPhase2AtkMult, 1.2);
    assert.equal(jP09?.jidaoRegenShieldHpRatio, 0.064);
    assert.equal(jP09?.jidaoMarkAtkPctPerLayer, 0.045);
    assert.equal(jP09?.jidaoMarkMaxLayersAtkMult, 1.225);
  });

  it('T19 · Invalid/missing IDs fail safely without producing pseudo-completion state', () => {
    const now = 1_765_000_000_000;
    const state = createPreparedV12State('异常ID安全拒绝', now);

    for (const badId of ['', 'nonexistent_id', '__proto__', 'constructor', 'toString']) {
      assert.equal(getV12C03NodeConfig(badId), null);
      assert.equal(getV12C03MainQuestConfig(badId), null);
      assert.equal(getV12C03SideQuestConfig(badId), null);
      assert.equal(getV12C03PuzzleConfig(badId), null);
      assert.equal(getV12C03HiddenEventConfig(badId), null);
      assert.equal(getV12C03RepeatNodeConfig(badId), null);
      assert.equal(getV12C03RelicConfig(badId), null);
      assert.equal(getV12C03AchievementConfig(badId), null);
      assert.equal(getV12C03TitleConfig(badId), null);
      assert.equal(getV12C03RewardSourceConfig(badId), null);
      assert.equal(getV12C03CombatMechanismConfig(badId), null);
      assert.equal(isValidV12C03PrepFlag(badId), false);
      assert.equal(isV12C03NodeCompleted(state, badId), false);
      assert.equal(areV12C03NodePrereqsMet(state, badId).ok, false);
      assert.equal(getV12C03SideQuestStatus(state, badId).registered, false);
      assert.equal(getV12C03PuzzleProgressState(state, badId).registered, false);
      assert.equal(getV12C03RewardClaimStatus(state, badId).registered, false);
      assert.equal(isV12C03SettlementSourceSettled(state, badId), false);
      assert.equal(getV12C03RepeatNodeCooldownState(state, badId, now).registered, false);
      assert.equal(tryTriggerV12C03RewardSettlement(state, badId).ok, false);
    }
    assert.equal(computeV12C03RepeatCooldownReadyAt(now, 1800), now + 1_800_000);
    assert.equal(computeV12C03RepeatCooldownReadyAt(-1, 1800), null);
    assert.equal(computeV12C03RepeatCooldownReadyAt(now, -5), null);
  });

  it('T20 · Frozen config files & implementation-test-matrix align with production registries', () => {
    const validationReport = readFrozenJson<{
      result: string;
      failedChecks: unknown[];
      uniqueCounts: { nodes: number; puzzles: number; stages: number; ledgerRows: number };
    }>('config-validation-report.json');
    assert.equal(validationReport.result, 'PASS');
    assert.equal(validationReport.failedChecks.length, 0);
    assert.equal(validationReport.uniqueCounts.nodes, VOLUME12_C03_NODES.length);
    assert.equal(validationReport.uniqueCounts.puzzles, VOLUME12_C03_PUZZLES.length);
    assert.equal(validationReport.uniqueCounts.ledgerRows, VOLUME12_C03_REWARD_LEDGER.length);

    const matrix = readFrozenJson<{
      counts: { nodeCountByMap: Record<string, number> };
      scopeSplit: {
        'IMPL-A': { nodeCount: number };
        'IMPL-B': { nodeCount: number };
        'IMPL-C': { nodeCount: number };
      };
    }>('implementation-test-matrix.json');
    const sumByStage =
      matrix.scopeSplit['IMPL-A'].nodeCount +
      matrix.scopeSplit['IMPL-B'].nodeCount +
      matrix.scopeSplit['IMPL-C'].nodeCount;
    assert.equal(sumByStage, VOLUME12_C03_NODES.length);
    for (const [mapCode, expectedCount] of Object.entries(matrix.counts.nodeCountByMap)) {
      const actualCount = VOLUME12_C03_NODES.filter((n) => n.mapCode === mapCode).length;
      assert.equal(actualCount, expectedCount, `Map ${mapCode} node count mismatch`);
    }

    assert.equal(VOLUME12_C03_CALM_BREATH_CONFIG.stateField, 'state.volume12.calmBreathReadyAtMs');
    assert.equal(VOLUME12_C03_CALM_BREATH_CONFIG.corruptionDrop, 15);
    assert.equal(VOLUME12_C03_CALM_BREATH_CONFIG.cooldownSec, 600);
  });
});
