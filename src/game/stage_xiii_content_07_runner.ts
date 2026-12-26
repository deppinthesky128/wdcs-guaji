import assert from 'node:assert/strict';

import { createInitialGameState } from './systems/saveSystem';
import type { GameState } from './types';
import {
  V13_CONTENT_INTEGRATION_CONTRACTS,
  V13_OFFICIAL_MAP_CONTRACTS,
  V13_HIDDEN_MAP_ENTRIES,
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13_SEVEN_AUTHORITIES,
  V13_AUTHORITY_QUALIFICATION_SCHEDULE,
  V13_D44_END_OF_CHAPTER_MAX_QUAL,
  V13_NINE_DAOS,
  V13_DAO_FROZEN_ORIGIN_CURVE,
  V13_DAO_LEGACY_ORIGIN_CURVE,
  V13_OFFICIAL_BUILD_PRESETS,
  V13_FORMAL_GROWTH_EVENT_MAP,
  V13_PERMISSION_EVENT_MAP,
  V13_SIX_TRUE_SELF_TRIALS,
  V13_THIRTEEN_LEGACY_STELES,
  V13_BASIC_FUSIONS,
  V13_ADVANCED_FUSIONS,
  checkV13ContentStageGate,
  checkV13MapContentGate,
  reconcileD44LegacyAuthorityQualificationsAndLevels,
  reconcileV13LegacyDaoOvercharge,
  upgradeV13DaoLevel,
  discoverAndResearchBasicFusion,
  setV13ActiveDaoBuild,
  applyV13OfficialBuildPreset,
  grantV13AuthorityQualificationTier,
  unlockV13Authority,
  upgradeV13AuthorityLevel,
  executeHostFormalVolume13Entry,
  createV13HostSavePersistenceAdapter,
  dispatchV13HostDomainAction,
  buildV13UiViewModel,
  validateVolume13State,
  // Ch1
  CH1_OFFICIAL_MAPS,
  CH1_EXPLORATION_NODES,
  CH1_MAIN_QUESTS,
  CH1_SIDE_QUESTS,
  CH1_HIDDEN_EVENTS,
  CH1_REPEATABLE_EVENTS,
  CH1_REGULAR_MONSTERS,
  CH1_BOSSES,
  switchCh1Map,
  exploreCh1Node,
  submitCh1CoreResearchAndGrantQ1,
  completeCh1MainQuest,
  claimCh1DaoFruitDfS01,
  deriveCh1CombatPanelFromHost,
  fightCh1Target,
  executeCh1T01Breakthrough,
  completeCh1ChapterClosure,
  // Ch2
  CH2_MAP_DEFINITIONS,
  CH2_EXPLORATION_NODES,
  CH2_MAIN_QUESTS,
  CH2_SIDE_QUESTS,
  CH2_HIDDEN_EVENTS,
  CH2_REPEATABLE_EVENTS,
  CH2_MONSTERS,
  CH2_BOSSES,
  enterCh2Map,
  switchCh2WorldState,
  exploreCh2Node,
  completeCh2TimeAnchorAndGrantQ2,
  completeCh2TimeTrialAndGrantQ3,
  completeCh2MainQuest,
  advanceCh2ProofP03,
  claimCh2DaoFruitDfS02,
  deriveCh2CombatPanelFromHost,
  fightCh2Target,
  attemptCh2BreakthroughT02,
  // Ch3
  CH3_MAP_DEFINITIONS,
  CH3_EXPLORATION_NODES,
  CH3_MAIN_QUESTS,
  CH3_SIDE_QUESTS,
  CH3_HIDDEN_EVENTS,
  CH3_REPEATABLE_EVENTS,
  CH3_MONSTERS,
  CH3_BOSSES,
  enterCh3Map,
  exploreCh3Node,
  completeCh3CausalTreeInitAndGrantQ4,
  advanceCh3CausalBranchNode,
  completeCh3CausalConvergeAndGrantQ5,
  completeCh3PostReverseTimeTrial,
  completeCh3MainQuest,
  advanceCh3ProofP02,
  claimCh3DaoFruitDfS03,
  attemptCh3BreakthroughT03,
  claimCh3DaoFruitDfS04,
  attemptCh3BreakthroughT04,
  deriveCh3CombatPanelFromHost,
  fightCh3Target,
  // Ch4
  CH4_OFFICIAL_MAPS,
  CH4_EXPLORATION_NODES,
  CH4_MAIN_QUESTS,
  CH4_SIDE_QUESTS,
  CH4_HIDDEN_EVENTS,
  CH4_REPEATABLE_EVENTS,
  CH4_MONSTERS,
  CH4_BOSSES,
  enterCh4Map,
  exploreCh4Node,
  completeCh4DaoConstructAndGrantQ6,
  unlockCh4FusionHall,
  completeCh4SuppressionTrialAndGrantAuth01A2,
  completeCh4DaoEndTrialAndGrantQ7,
  advanceCh4ProofP01,
  claimCh4DaoFruitDfS05,
  completeCh4MainQuest,
  fightCh4Target,
  // Ch5
  CH5_MAPS,
  CH5_EXPLORATION_NODES,
  CH5_MAIN_QUESTS,
  CH5_SIDE_QUESTS,
  CH5_HIDDEN_EVENTS,
  CH5_REPEATABLE_EVENTS,
  CH5_REGULAR_MONSTERS,
  CH5_BOSSES,
  CH5_OPTIONAL_SINKS,
  ensureCh5ContentState,
  evaluateCh5ExistenceStability,
  evacuateCh5FromCriticalZone,
  enterCh5Map,
  exploreCh5Node,
  recoverCh5ExistenceStability,
  performCh5T05Breakthrough,
  unlockCh5Q8Anchor03AndAuth05,
  completeCh5MainQuest,
  completeCh5SideQuest,
  triggerCh5HiddenEvent,
  purchaseCh5OptionalSink,
  fightCh5Target,
  deriveCh5CombatPanelFromHost,
  simulateCh5Combat,
  completeCh5P04Proof,
  claimCh5DfS06,
  performCh5T06Breakthrough,
  closeCh5Chapter,
  settleCh5OfflineAndAutoExplore,
  // Ch6
  CH6_MAPS,
  CH6_EXPLORATION_NODES,
  CH6_DF_S08_SUB_KEYS,
  CH6_MAIN_QUESTS,
  CH6_SIDE_QUESTS,
  CH6_HIDDEN_EVENTS,
  CH6_REPEATABLE_EVENTS,
  CH6_REGULAR_MONSTERS,
  CH6_BOSSES,
  CH6_BOSS_MAP,
  CH6_MONSTER_MAP,
  CH6_OPTIONAL_SINKS,
  computeCh6EconomyBudgetSummary,
  ensureCh6ContentState,
  checkCh6EntryGate,
  enterCh6Map,
  exploreCh6Node,
  completeCh6MainQuest,
  completeCh6SideQuest,
  triggerCh6HiddenEvent,
  runCh6RepeatableEvent,
  claimCh6OptionalSink,
  deriveCh6CombatPanelFromHost,
  simulateCh6Combat,
  fightCh6Target,
  runCh6TrueSelfTrial,
  upgradeCh6LegacyStele,
  claimCh6DfS07,
  performCh6T07Breakthrough,
  unlockCh6Q9Permission,
  completeCh6P06Proof,
  claimCh6DfS08,
  performCh6T08Breakthrough,
  closeCh6Chapter,
  settleCh6Offline,
  runCh6AutoExploreStep,
  // Ch7
  CH7_OFFICIAL_MAPS,
  CH7_EXPLORATION_NODES,
  CH7_PRIMORDIAL_RESEARCH,
  CH7_MAIN_QUESTS,
  CH7_SIDE_QUESTS,
  CH7_HIDDEN_EVENTS,
  CH7_REPEATABLE_EVENTS,
  CH7_REGULAR_MONSTERS,
  CH7_BOSSES,
  CH7_OPTIONAL_SINKS,
  initCh7Content,
  enterCh7Map,
  claimCh7Xiii24DeferredWorldHeart,
  exploreCh7Node,
  advanceCh7PrimordialResearch,
  completeCh7MainQuest,
  completeCh7SideQuest,
  triggerCh7HiddenEvent,
  runCh7RepeatableEvent,
  spendCh7OptionalSink,
  fightCh7Target,
  unlockCh7Auth04A4Qualification,
  executeCh7CtB07Node,
  exploreCh7CtB07Projection,
  claimCh7DfS09,
  performCh7T09Breakthrough,
  grantCh7Q10Permission,
  advanceCh7P07Proof,
  claimCh7DfS10,
  performCh7T10Breakthrough,
  closeCh7Chapter,
  settleCh7Offline,
  type Volume13State,
  type V13Ch6MapId,
} from './volume13';
const __legacyTestPaymentHost = () => ({ ...createInitialGameState('legacy_test_player', { now: 1762000000000 }), copper: 1_000_000_000 });

const NOW = 1_765_000_000_000;

export function makeMemStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

export type CohortId = 'min' | 'std' | 'deep';
export type RouteId = 'A' | 'B' | 'C';

export function createCohortV12Host(cohort: CohortId, tag: string = cohort): GameState {
  const base = createInitialGameState(`Ch6_${tag}`, { now: NOW });
  const ancestorsTracker: Record<
    string,
    { suppressedCount: number; revivalObservedCount: number; permanentlyTerminated: boolean; lifecycleVersion: number; permanentlyTerminatedAt: number }
  > = {};
  for (let i = 1; i <= 10; i++) {
    ancestorsTracker[`anc_${i}`] = {
      suppressedCount: 2,
      revivalObservedCount: 1,
      permanentlyTerminated: true,
      lifecycleVersion: 2,
      permanentlyTerminatedAt: NOW - 1000,
    };
  }
  const tierCfg =
    cohort === 'min'
      ? {
          level: 280,
          daoTraceInsight: 110,
          attr: 12_000,
          equipment: {
            weapon: { uid: 'uid_min_w', itemId: 'eq_mod_three_era_copper_coffin', level: 1, rarity: 'primordial' },
          },
          skills: ['skill_v12_basic_slash', 'skill_v12_guard'],
        }
      : cohort === 'std'
        ? {
            level: 310,
            daoTraceInsight: 150,
            attr: 280_000,
            equipment: {
              weapon: { uid: 'uid_std_w', itemId: 'eq_mod_three_era_copper_coffin', level: 10, rarity: 'primordial' },
              helmet: { uid: 'uid_std_h', itemId: 'eq_v12_c06_past_dao_crown', level: 10, rarity: 'primordial' },
              top: { uid: 'uid_std_t', itemId: 'eq_v12_c06_present_dao_robe', level: 10, rarity: 'primordial' },
            },
            skills: ['skill_v12_jidao_strike', 'skill_v12_void_ward', 'skill_v12_time_step'],
          }
        : {
            level: 345,
            daoTraceInsight: 210,
            attr: 4_500_000,
            equipment: {
              weapon: { uid: 'uid_deep_w', itemId: 'eq_mod_three_era_copper_coffin', level: 20, rarity: 'primordial' },
              helmet: { uid: 'uid_deep_h', itemId: 'eq_v12_c06_past_dao_crown', level: 20, rarity: 'primordial' },
              top: { uid: 'uid_deep_t', itemId: 'eq_v12_c06_present_dao_robe', level: 20, rarity: 'primordial' },
              shoes: { uid: 'uid_deep_s', itemId: 'eq_v12_c06_future_dao_boots', level: 20, rarity: 'primordial' },
              ring1: { uid: 'uid_deep_r', itemId: 'eq_v12_c06_wan_dao_origin_ring', level: 20, rarity: 'primordial' },
              necklace: { uid: 'uid_deep_n', itemId: 'eq_v12_c06_three_era_origin_pendant', level: 20, rarity: 'primordial' },
            },
            skills: ['skill_v12_c06_sunder', 'skill_v12_c06_domain', 'skill_v12_c06_eternal', 'skill_v12_c06_counter'],
          };

  return {
    ...base,
    level: tierCfg.level,
    realmIndex: 29,
    copper: 2_000_000,
    baseAttributes: {
      strength: tierCfg.attr,
      constitution: tierCfg.attr,
      agility: Math.round(tierCfg.attr * 0.8),
      boneRoot: tierCfg.attr,
      comprehension: tierCfg.attr,
    },
    equipment: {
      ...(base.equipment ?? {}),
      ...tierCfg.equipment,
    } as unknown as GameState['equipment'],
    ...({ equippedSkills: tierCfg.skills } as Partial<GameState>),
    settings: {
      ...base.settings,
      enabledMods: { ...base.settings.enabledMods, perfect_zhetian: true },
    },
    volume12: {
      ...(base.volume12 ?? ({} as NonNullable<GameState['volume12']>)),
      enteredAt: NOW - 100_000,
      r29InternalTier: 10,
      r29StageId: 'r29_jidao_steady',
      xiandiInternalSubStage: 'peak',
      jidaoSubStage: 'steady',
      daoTraceInsight: tierCfg.daoTraceInsight,
      daoTraceSourcesRecorded: [],
      authorityLevel: 'P10',
      completedChannels: { soulRiver: true, emperorTomb: true, fourPoles: true },
      v12Corruption: 0,
      v12CorruptionLastSettledAt: NOW - 1000,
      ancestorsTracker,
      altarFinalBattle: {
        active: false,
        route: 'sages',
        nodesRemaining: [false, false, false, false],
        nodeHp: [0, 0, 0, 0],
        sourceBreakWindowSec: 0,
        interferenceBlocked: true,
        ancestorsTerminated: true,
        retreatCount: 0,
        triggeredAt: NOW - 5000,
      },
      endingReached: 'shatter_origin',
      endingHistory: ['shatter_origin'],
      endingLocked: true,
      copperCoffinLordPrereqUnlocked: true,
    } as unknown as NonNullable<GameState['volume12']>,
  };
}

export function runThroughCh5(cohort: CohortId, tag: string, route: RouteId = 'A'): { host: GameState; v13: Volume13State; ch4Snapshot: Volume13State; nextTs: number } {
  const baseHost = createCohortV12Host(cohort, tag);
  const storage = makeMemStorage();
  const entered = executeHostFormalVolume13Entry(baseHost, {
    slotId: 'slot_1',
    storage,
    txId: `tx_entry_${tag}`,
    timestamp: NOW + 100,
    playerConfirmedEntry: true,
  });
  assert.equal(entered.ok, true, entered.feedback?.message ?? 'entry failed');
  let v13 = entered.state;
  let t = NOW + 1_000;
  const makeHost = (): GameState => ({ ...entered.hostState, volume13: v13 });

  // Ch1
  const panel1 = deriveCh1CombatPanelFromHost(makeHost());
  for (const m of CH1_OFFICIAL_MAPS) {
    v13 = switchCh1Map(v13, { mapId: m.mapId, txId: `tx_c1_${tag}_${m.mapId}`, timestamp: t++ }).state;
    for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === m.mapId)) {
      v13 = exploreCh1Node(v13, { nodeId: n.nodeId, txId: `tx_c1_${tag}_${n.nodeId}`, timestamp: t++ }).state;
    }
    if (m.mapId === 'XIII-04') {
      v13 = completeCh1MainQuest(v13, { questId: 'MQ_CH1_07', txId: `tx_c1_${tag}_MQ_CH1_07`, timestamp: t++ }).state;
      v13 = submitCh1CoreResearchAndGrantQ1(v13, { txId: `tx_c1_${tag}_q1`, timestamp: t++ }).state;
    }
    for (const b of CH1_BOSSES.filter((x) => x.mapId === m.mapId)) {
      v13 = fightCh1Target(v13, { targetId: b.bossId, isBoss: true, panel: panel1, txId: `tx_c1_${tag}_${b.bossId}`, timestamp: t++ }).state;
    }
    for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === m.mapId)) {
      v13 = completeCh1MainQuest(v13, { questId: q.questId, txId: `tx_c1_${tag}_${q.questId}`, timestamp: t++ }).state;
    }
  }
  v13 = claimCh1DaoFruitDfS01(v13, { txId: `tx_c1_${tag}_df01`, timestamp: t++ }).state;
  v13 = executeCh1T01Breakthrough(makeHost(), { txId: `tx_c1_${tag}_t01`, timestamp: t++ }).state;
  v13 = completeCh1ChapterClosure(v13, { txId: `tx_c1_${tag}_close`, timestamp: t++ }).state;

  // Ch2
  const panel2 = deriveCh2CombatPanelFromHost(makeHost(), 'v12_standard_t01');
  for (const m of CH2_MAP_DEFINITIONS) {
    v13 = enterCh2Map(v13, { mapId: m.mapId, txId: `tx_c2_${tag}_${m.mapId}`, timestamp: t++ }).state;
    for (const n of CH2_EXPLORATION_NODES.filter((x) => x.mapId === m.mapId && !x.isHiddenNode)) {
      if (v13.worldExploration.currentWorldState !== n.requiredWorldState) {
        v13 = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: `tx_c2_${tag}_ws_${n.nodeId}`, timestamp: t++ }).state;
      }
      v13 = exploreCh2Node(v13, { nodeId: n.nodeId, txId: `tx_c2_${tag}_${n.nodeId}`, timestamp: t++ }).state;
    }
    if (m.mapId === 'XIII-08') {
      v13 = advanceCh2ProofP03(v13, { targetState: 'S1', txPrefix: `tx_c2_${tag}_p03_1`, timestamp: t++ }).state;
    }
    for (const b of CH2_BOSSES.filter((x) => x.mapId === m.mapId)) {
      v13 = fightCh2Target(v13, { targetId: b.bossId, isBoss: true, panel: panel2, txId: `tx_c2_${tag}_${b.bossId}`, timestamp: t++ }).state;
    }
    if (m.mapId === 'XIII-05') {
      v13 = completeCh2TimeAnchorAndGrantQ2(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: `tx_c2_${tag}_q2`, timestamp: t++ }).state;
    }
    if (m.mapId === 'XIII-08') {
      v13 = advanceCh2ProofP03(v13, { targetState: 'S2', txPrefix: `tx_c2_${tag}_p03_2`, timestamp: t++ }).state;
      v13 = completeCh2TimeTrialAndGrantQ3(v13, { txPrefix: `tx_c2_${tag}_q3`, timestamp: t++ }).state;
    }
    for (const q of CH2_MAIN_QUESTS.filter((x) => x.mapId === m.mapId)) {
      if (q.questId === 'CH2_MQ_08') continue;
      v13 = completeCh2MainQuest(v13, { questId: q.questId, txId: `tx_c2_${tag}_${q.questId}`, timestamp: t++ }).state;
    }
  }
  v13 = claimCh2DaoFruitDfS02(v13, { txPrefix: `tx_c2_${tag}_df02`, timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_08', txId: `tx_c2_${tag}_CH2_MQ_08`, timestamp: t++ }).state;
  v13 = attemptCh2BreakthroughT02(v13, { txId: `tx_c2_${tag}_t02`, timestamp: t++, hostCopperBalance: 25000 }).state;

  // Ch3
  const panel3 = deriveCh3CombatPanelFromHost(makeHost(), 'v12_standard_t02');
  const exploreCh3Map = (mapId: 'XIII-09' | 'XIII-10' | 'XIII-11' | 'XIII-12', postOnly = false) => {
    v13 = enterCh3Map(v13, { mapId, txId: `tx_c3_${tag}_${mapId}_${t}`, timestamp: t++ }).state;
    const targets = CH3_EXPLORATION_NODES.filter(
      (n) => n.mapId === mapId && !n.isHiddenNode && (postOnly ? (n.mapId === 'XIII-12' && n.indexInMap >= 13) : !(n.mapId === 'XIII-12' && n.indexInMap >= 13))
    );
    for (const n of targets) {
      if (n.requiredWorldState && v13.worldExploration.currentWorldState !== n.requiredWorldState) {
        v13 = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: `tx_c3_${tag}_ws_${t}`, timestamp: t++ }).state;
      }
      v13 = exploreCh3Node(v13, { nodeId: n.nodeId, txId: `tx_c3_${tag}_${n.nodeId}`, timestamp: t++ }).state;
    }
  };
  exploreCh3Map('XIII-09', false);
  v13 = completeCh3CausalTreeInitAndGrantQ4(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: `tx_c3_${tag}_q4`, timestamp: t++ }).state;
  v13 = fightCh3Target(v13, { targetId: 'RB07', isBoss: true, panel: panel3, txId: `tx_c3_${tag}_RB07`, timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-09')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-10', false);
  v13 = fightCh3Target(v13, { targetId: 'RB08', isBoss: true, panel: panel3, txId: `tx_c3_${tag}_RB08`, timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-10')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-11', false);
  v13 = fightCh3Target(v13, { targetId: 'RB09', isBoss: true, panel: panel3, txId: `tx_c3_${tag}_RB09`, timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-11')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  for (const nid of ['CT-B01-N01', 'CT-B01-N02', 'CT-B01-N03', 'CT-B01-N04', 'CT-B01-N05', 'CT-B01-N08', 'CT-B01-N11', 'CT-B01-N12']) {
    v13 = advanceCh3CausalBranchNode(v13, { branchId: 'CT-B01', nodeId: nid, txId: `tx_c3_${tag}_${nid}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-12', false);
  v13 = advanceCh3ProofP02(v13, { targetState: 'S1', txPrefix: `tx_c3_${tag}_p02_1`, timestamp: t++ }).state;
  v13 = completeCh3CausalConvergeAndGrantQ5(v13, { txPrefix: `tx_c3_${tag}_q5`, timestamp: t++ }).state;
  v13 = fightCh3Target(v13, { targetId: 'CB03', isBoss: true, panel: panel3, txId: `tx_c3_${tag}_CB03`, timestamp: t++ }).state;
  v13 = advanceCh3ProofP02(v13, { targetState: 'S2', txPrefix: `tx_c3_${tag}_p02_2`, timestamp: t++ }).state;
  v13 = claimCh3DaoFruitDfS03(v13, { txPrefix: `tx_c3_${tag}_df03`, timestamp: t++ }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_06', txId: `tx_c3_${tag}_CH3_MQ_06`, timestamp: t++ }).state;
  v13 = attemptCh3BreakthroughT03(v13, { txId: `tx_c3_${tag}_t03`, timestamp: t++, hostCopperBalance: 25000 }).state;
  exploreCh3Map('XIII-12', true);
  v13 = completeCh3PostReverseTimeTrial(v13, { txPrefix: `tx_c3_${tag}_post_rev`, timestamp: t++ }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_07', txId: `tx_c3_${tag}_CH3_MQ_07`, timestamp: t++ }).state;
  v13 = claimCh3DaoFruitDfS04(v13, { txPrefix: `tx_c3_${tag}_df04`, timestamp: t++ }).state;
  v13 = attemptCh3BreakthroughT04(v13, { txId: `tx_c3_${tag}_t04`, timestamp: t++, hostCopperBalance: 25000 }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_08', txId: `tx_c3_${tag}_CH3_MQ_08`, timestamp: t++ }).state;

  // Ch4
  for (const mapId of ['XIII-13', 'XIII-14', 'XIII-15', 'XIII-16'] as const) {
    const ent = enterCh4Map(v13, { mapId, txId: `tx_c4_${tag}_${mapId}`, timestamp: t++ });
    assert.equal(ent.ok, true, `enter ${mapId}: ${ent.errorDetail ?? ''}`);
    v13 = ent.state;
    for (const n of CH4_EXPLORATION_NODES.filter((x) => x.mapId === mapId)) {
      if (n.isHiddenNode || n.isRepeatableNode) continue;
      const ex = exploreCh4Node(v13, { nodeId: n.nodeId, offlineMode: false, txId: `tx_c4_${tag}_${n.nodeId}`, timestamp: t++ });
      assert.equal(ex.ok, true, `explore ${n.nodeId}: ${ex.errorDetail ?? ''}`);
      v13 = ex.state;
      if (n.specialRole === 'DAO_CONSTRUCT_ALTAR_Q6') {
        v13 = completeCh4DaoConstructAndGrantQ6(v13, { txId: `tx_c4_${tag}_q6`, timestamp: t++ }).state;
      }
      if (n.specialRole === 'FUSION_HALL_UNLOCK') {
        v13 = unlockCh4FusionHall(v13, { txId: `tx_c4_${tag}_fh`, timestamp: t++ }).state;
      }
      if (n.specialRole === 'DAO_SUPPRESSION_TRIAL_AUTH01_A2') {
        v13 = completeCh4SuppressionTrialAndGrantAuth01A2(v13, { txId: `tx_c4_${tag}_a1a2`, timestamp: t++ }).state;
      }
      if (n.specialRole === 'DAO_END_TRIAL_Q7_P01_AUTH01_A4') {
        v13 = completeCh4DaoEndTrialAndGrantQ7(v13, { txId: `tx_c4_${tag}_q7`, timestamp: t++ }).state;
      }
    }
    const mapBoss = CH4_BOSSES.find((b) => b.mapId === mapId)!;
    const fight = fightCh4Target(makeHost(), v13, { targetId: mapBoss.bossId, txId: `tx_c4_${tag}_${mapBoss.bossId}`, timestamp: t++ });
    assert.equal(fight.ok, true, fight.errorDetail ?? '');
    v13 = fight.state;
  }
  v13 = advanceCh4ProofP01(v13, { targetState: 'S1', txId: `tx_c4_${tag}_p01_1`, timestamp: t++ }).state;
  v13 = advanceCh4ProofP01(v13, { targetState: 'S2', txId: `tx_c4_${tag}_p01_2`, timestamp: t++ }).state;
  v13 = claimCh4DaoFruitDfS05(v13, { txId: `tx_c4_${tag}_df05`, timestamp: t++ }).state;
  for (const q of CH4_MAIN_QUESTS) {
    v13 = completeCh4MainQuest(v13, { questId: q.questId, txId: `tx_c4_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  const ch4Snapshot = structuredClone(v13);

  // Ch5
  const e17 = enterCh5Map(v13, { mapId: 'XIII-17', txId: `tx_c5_${tag}_m17`, timestamp: t++ });
  assert.equal(e17.ok, true, e17.errorDetail ?? '');
  v13 = e17.state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage === 'T04')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = fightCh5Target(makeHost(), v13, { targetId: 'RB13', txId: `tx_c5_${tag}_rb13`, timestamp: t++ }).state;
  v13 = performCh5T05Breakthrough(makeHost(), { txId: `tx_c5_${tag}_t05`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage === 'T05' && x.requiredPermission === 'Q7')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = unlockCh5Q8Anchor03AndAuth05(v13, { hostState: __legacyTestPaymentHost(),  txId: `tx_c5_${tag}_q8`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage === 'T05' && x.requiredPermission === 'Q8')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-17')) {
    v13 = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_c5_${tag}_${q.questId}`, timestamp: t++ }).state;
  }

  // XIII-18 (Route C deliberately exercises critical evacuation!)
  v13 = enterCh5Map(v13, { mapId: 'XIII-18', txId: `tx_c5_${tag}_m18`, timestamp: t++ }).state;
  let routeCEvacuated = false;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-18')) {
    if (route === 'C' && !routeCEvacuated && ensureCh5ContentState(v13).existenceStability < 80) {
      // Exercise explicit safe evacuation loop on Route C
      const ev = evacuateCh5FromCriticalZone(v13, { txId: `tx_c5_${tag}_evac_loop`, timestamp: t++ });
      assert.equal(ev.ok, true);
      v13 = ev.state;
      v13 = recoverCh5ExistenceStability(v13, { source: 'ANCHOR_03', txId: `tx_c5_${tag}_post_evac_rec`, timestamp: t++ }).state;
      v13 = enterCh5Map(v13, { mapId: 'XIII-18', txId: `tx_c5_${tag}_reenter_18`, timestamp: t++ }).state;
      routeCEvacuated = true;
    } else if (ensureCh5ContentState(v13).existenceStability < 45) {
      v13 = recoverCh5ExistenceStability(v13, { source: 'ANCHOR_03', txId: `tx_c5_${tag}_rec_${n.nodeId}`, timestamp: t++ }).state;
    }
    const r = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }
  v13 = fightCh5Target(makeHost(), v13, { targetId: 'RB14', txId: `tx_c5_${tag}_rb14`, timestamp: t++ }).state;
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-18')) {
    v13 = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_c5_${tag}_${q.questId}`, timestamp: t++ }).state;
  }

  // XIII-19
  v13 = enterCh5Map(v13, { mapId: 'XIII-19', txId: `tx_c5_${tag}_m19`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-19')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = fightCh5Target(makeHost(), v13, { targetId: 'RB15', txId: `tx_c5_${tag}_rb15`, timestamp: t++ }).state;
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-19')) {
    v13 = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_c5_${tag}_${q.questId}`, timestamp: t++ }).state;
  }

  // Route B: extra side quests + hidden events + legal Dao + Fusion build before CB05
  if (route === 'B') {
    for (const sq of CH5_SIDE_QUESTS.slice(0, 4)) {
      const r = completeCh5SideQuest(v13, { questId: sq.questId, txId: `tx_c5_${tag}_${sq.questId}`, timestamp: t++ });
      if (r.ok) v13 = r.state;
    }
    for (const he of CH5_HIDDEN_EVENTS.slice(0, 2)) {
      const r = triggerCh5HiddenEvent(v13, { eventId: he.eventId, txId: `tx_c5_${tag}_${he.eventId}`, timestamp: t++ });
      if (r.ok) v13 = r.state;
    }
    // Legal Dao research (to D3) + basic fusion unlock
    for (let lv = 1; lv <= 3; lv++) {
      const u1 = upgradeV13DaoLevel(v13, { hostState: __legacyTestPaymentHost(),  daoId: 'DAO-01', txId: `tx_c5_${tag}_d1_${lv}`, timestamp: t++ });
      if (u1.ok) v13 = u1.state;
      const u2 = upgradeV13DaoLevel(v13, { hostState: __legacyTestPaymentHost(),  daoId: 'DAO-05', txId: `tx_c5_${tag}_d5_${lv}`, timestamp: t++ });
      if (u2.ok) v13 = u2.state;
    }
    const f1 = discoverAndResearchBasicFusion(v13, { hostState: __legacyTestPaymentHost(),  daoA: 'DAO-01', daoB: 'DAO-05', targetTier: 1, txId: `tx_c5_${tag}_f15`, timestamp: t++ });
    if (f1.ok) v13 = f1.state;
  }
  // Route C: optional sink spend + offline 72h cap test
  if (route === 'C') {
    for (const sink of CH5_OPTIONAL_SINKS.slice(0, 2)) {
      const r = purchaseCh5OptionalSink(v13, { sinkId: sink.sinkId, txId: `tx_c5_${tag}_${sink.sinkId}`, timestamp: t++ });
      if (r.ok) v13 = r.state;
    }
    const off = settleCh5OfflineAndAutoExplore(v13, {
      elapsedMs: 72 * 3_600_000,
      strategy: 'mainline_first',
      mapId: 'XIII-19',
      txId: `tx_c5_${tag}_off72`,
      timestamp: t++,
    });
    assert.equal(off.ok, true);
    v13 = off.state;
  }

  // XIII-20 -> CB05 -> P04 -> DF_S06 -> T06 -> Closure
  v13 = enterCh5Map(v13, { mapId: 'XIII-20', txId: `tx_c5_${tag}_m20`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-20')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = fightCh5Target(makeHost(), v13, { targetId: 'CB05', txId: `tx_c5_${tag}_cb05`, timestamp: t++ }).state;
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-20')) {
    v13 = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_c5_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  v13 = completeCh5P04Proof(v13, { txId: `tx_c5_${tag}_p04`, timestamp: t++ }).state;
  v13 = claimCh5DfS06(v13, { txId: `tx_c5_${tag}_df06`, timestamp: t++ }).state;
  v13 = performCh5T06Breakthrough(makeHost(), { txId: `tx_c5_${tag}_t06`, timestamp: t++ }).state;
  v13 = closeCh5Chapter(v13, { txId: `tx_c5_${tag}_close`, timestamp: t++ }).state;

  return { host: { ...baseHost, volume13: v13 }, v13, ch4Snapshot, nextTs: t };
}

export function runThroughCh6(
  cohort: CohortId,
  tag: string,
  route: RouteId = 'A'
): { host: GameState; v13: Volume13State; ch4Snapshot: Volume13State; ch5Snapshot: Volume13State } {
  const ch5Res = runThroughCh5(cohort, tag, route);
  const ch4Snapshot = ch5Res.ch4Snapshot;
  const ch5Snapshot = structuredClone(ch5Res.v13);
  let v13 = ch5Res.v13;
  let t = ch5Res.nextTs + 1_000;
  const baseHost = ch5Res.host;
  const makeHost = (): GameState => ({ ...baseHost, volume13: v13 });

  // Stage 1: XIII-21 pre-breakthrough (T06) -> RB16 -> DF_S07 (+22->176) -> T07
  const e21 = enterCh6Map(v13, { mapId: 'XIII-21', txId: `tx_c6_${tag}_m21`, timestamp: t++ });
  assert.equal(e21.ok, true, e21.errorDetail ?? '');
  v13 = e21.state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-21' && x.requiredStage === 'T06')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  const fRb16 = fightCh6Target(makeHost(), v13, { targetId: 'RB16', txId: `tx_c6_${tag}_rb16`, timestamp: t++ });
  assert.equal(fRb16.ok, true, fRb16.errorDetail ?? '');
  v13 = fRb16.state;
  const df7 = claimCh6DfS07(v13, { txId: `tx_c6_${tag}_df07`, timestamp: t++ });
  assert.equal(df7.ok, true, df7.errorDetail ?? '');
  v13 = df7.state;
  const bt7 = performCh6T07Breakthrough(makeHost(), { txId: `tx_c6_${tag}_t07`, timestamp: t++ });
  assert.equal(bt7.ok, true, bt7.errorDetail ?? '');
  v13 = bt7.state;

  // XIII-21 post-breakthrough (T07)
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-21' && x.requiredStage === 'T07')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-21')) {
    const r = completeCh6MainQuest(v13, { questId: q.questId, txId: `tx_c6_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }

  // Stage 2: XIII-22 (16 nodes) -> TS-01..TS-06 -> ST-01..ST-04 -> RB17
  const e22 = enterCh6Map(v13, { mapId: 'XIII-22', txId: `tx_c6_${tag}_m22`, timestamp: t++ });
  assert.equal(e22.ok, true, e22.errorDetail ?? '');
  v13 = e22.state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-22')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  for (const trial of V13_SIX_TRUE_SELF_TRIALS.slice(0, 4)) {
    const tr = runCh6TrueSelfTrial(makeHost(), v13, {
      trialId: trial.trialId,
      difficulty: '问道',
      txId: `tx_c6_${tag}_${trial.trialId}`,
      timestamp: t++,
    });
    assert.equal(tr.ok, true, `${trial.trialId}: ${tr.errorDetail}`);
    v13 = tr.state;
  }
  if (route === 'B') {
    // Route B lights multiple steles via fallback trial evidence & clears extra side quests/hidden events
    for (const sid of ['ST-01', 'ST-02', 'ST-03', 'ST-04']) {
      const hSt = makeHost();
      const sr = upgradeCh6LegacyStele(v13, { steleId: sid, txId: `tx_c6_${tag}_${sid}`, timestamp: t++, hostState: { ...hSt, copper: Math.max(hSt.copper, 500_000) } });
      assert.equal(sr.ok, true, `${sid}: ${sr.errorDetail}`);
      v13 = sr.state;
    }
    for (const sq of CH6_SIDE_QUESTS.filter((x) => x.mapId === 'XIII-21' || x.mapId === 'XIII-22')) {
      const r = completeCh6SideQuest(v13, { questId: sq.questId, txId: `tx_c6_${tag}_${sq.questId}`, timestamp: t++ });
      if (r.ok) v13 = r.state;
    }
  }
  const fRb17 = fightCh6Target(makeHost(), v13, { targetId: 'RB17', txId: `tx_c6_${tag}_rb17`, timestamp: t++ });
  assert.equal(fRb17.ok, true, fRb17.errorDetail ?? '');
  v13 = fRb17.state;
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-22')) {
    const r = completeCh6MainQuest(v13, { questId: q.questId, txId: `tx_c6_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }

  // Stage 3: XIII-23 (16 nodes) -> RB18
  const e23 = enterCh6Map(v13, { mapId: 'XIII-23', txId: `tx_c6_${tag}_m23`, timestamp: t++ });
  assert.equal(e23.ok, true, e23.errorDetail ?? '');
  v13 = e23.state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-23')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  for (const trial of V13_SIX_TRUE_SELF_TRIALS.slice(4)) {
    const tr = runCh6TrueSelfTrial(makeHost(), v13, {
      trialId: trial.trialId,
      difficulty: '问道',
      txId: `tx_c6_${tag}_${trial.trialId}`,
      timestamp: t++,
    });
    assert.equal(tr.ok, true, `${trial.trialId}: ${tr.errorDetail}`);
    v13 = tr.state;
  }
  const fRb18 = fightCh6Target(makeHost(), v13, { targetId: 'RB18', txId: `tx_c6_${tag}_rb18`, timestamp: t++ });
  assert.equal(fRb18.ok, true, fRb18.errorDetail ?? '');
  v13 = fRb18.state;
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-23')) {
    const r = completeCh6MainQuest(v13, { questId: q.questId, txId: `tx_c6_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }

  // Stage 4: XIII-24 (18 nodes) -> CB06 -> Q9 -> P06 -> DF_S08 (+28->204) -> T08 -> Closure
  const e24 = enterCh6Map(v13, { mapId: 'XIII-24', txId: `tx_c6_${tag}_m24`, timestamp: t++ });
  assert.equal(e24.ok, true, e24.errorDetail ?? '');
  v13 = e24.state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24' && x.requiredPermission === 'Q8')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  const fCb06 = fightCh6Target(makeHost(), v13, { targetId: 'CB06', txId: `tx_c6_${tag}_cb06`, timestamp: t++ });
  assert.equal(fCb06.ok, true, fCb06.errorDetail ?? '');
  v13 = fCb06.state;

  const q9 = unlockCh6Q9Permission(v13, { txId: `tx_c6_${tag}_q9`, timestamp: t++ });
  assert.equal(q9.ok, true, q9.errorDetail ?? '');
  v13 = q9.state;

  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24' && x.requiredPermission === 'Q9' && x.requiredStage !== 'T08')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }

  const p06 = completeCh6P06Proof(v13, { txId: `tx_c6_${tag}_p06`, timestamp: t++ });
  assert.equal(p06.ok, true, p06.errorDetail ?? '');
  v13 = p06.state;

  const df8 = claimCh6DfS08(v13, { txId: `tx_c6_${tag}_df08`, timestamp: t++ });
  assert.equal(df8.ok, true, df8.errorDetail ?? '');
  v13 = df8.state;

  if (route === 'C') {
    for (const sink of CH6_OPTIONAL_SINKS.slice(0, 2)) {
      const r = claimCh6OptionalSink(v13, { sinkId: sink.sinkId, txId: `tx_c6_${tag}_${sink.sinkId}`, timestamp: t++ });
      if (r.ok) v13 = r.state;
    }
    const off6 = settleCh6Offline(v13, { elapsedMs: 72 * 3_600_000, txId: `tx_c6_${tag}_off72`, timestamp: t++ });
    assert.equal(off6.ok, true);
    assert.equal(off6.effectiveHours, 24);
    v13 = off6.state;
  }

  const bt8 = performCh6T08Breakthrough(makeHost(), { txId: `tx_c6_${tag}_t08`, timestamp: t++ });
  assert.equal(bt8.ok, true, bt8.errorDetail ?? '');
  v13 = bt8.state;

  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24' && x.requiredStage === 'T08')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }

  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-24')) {
    const r = completeCh6MainQuest(v13, { questId: q.questId, txId: `tx_c6_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }

  const cls = closeCh6Chapter(v13, { txId: `tx_c6_${tag}_close`, timestamp: t++ });
  assert.equal(cls.ok, true, cls.errorDetail ?? '');
  v13 = cls.state;

  return { host: { ...baseHost, volume13: v13 }, v13, ch4Snapshot, ch5Snapshot };
}

export interface Ch7RouteRunResult {
  host: GameState;
  v13: Volume13State;
  ch4Snapshot: Volume13State;
  ch5Snapshot: Volume13State;
  ch6Snapshot: Volume13State;
  t09Snapshot: Volume13State;
  nextTs: number;
}

export function runThroughCh7(
  cohort: CohortId,
  tag: string,
  route: RouteId = 'A'
): Ch7RouteRunResult {
  const ch6Res = runThroughCh6(cohort, tag, route);
  const ch6Snapshot = structuredClone(ch6Res.v13);
  let v13 = ch6Res.v13;
  let host: GameState = ch6Res.host;
  let t = NOW + 50_000_000;

  const init = initCh7Content(v13, { txId: `tx_c7_${tag}_init`, timestamp: t++ });
  assert.equal(init.ok, true, init.errorDetail ?? '');
  v13 = init.state;

  // Claim deferred XIII-24 1 world_heart
  const wh24 = claimCh7Xiii24DeferredWorldHeart(v13, { txId: `tx_c7_${tag}_wh24`, timestamp: t++ });
  assert.equal(wh24.ok, true, wh24.errorDetail ?? '');
  v13 = wh24.state;

  const advanceResearchToVerified = (rid: string) => {
    const def = CH7_PRIMORDIAL_RESEARCH.find((r) => r.researchId === rid)!;
    for (const stg of ['evidence_collected', 'analyzed', 'verified'] as const) {
      const r = advanceCh7PrimordialResearch(v13, {
        researchId: rid,
        targetStage: stg,
        evidenceIds: stg === 'evidence_collected' ? def.requiredEvidenceIds : undefined,
        crossVerified: stg === 'verified' ? def.requiresCrossVerification : undefined,
        txId: `tx_c7_${tag}_${rid}_${stg}`,
        timestamp: t++,
      });
      assert.equal(r.ok, true, `${rid}:${stg}: ${r.errorDetail}`);
      v13 = r.state;
    }
  };

  // Map 1: XIII-25
  const e25 = enterCh7Map(v13, { mapId: 'XIII-25', txId: `tx_c7_${tag}_m25`, timestamp: t++ });
  assert.equal(e25.ok, true, e25.errorDetail ?? '');
  v13 = e25.state;
  for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-25')) {
    const r = exploreCh7Node(v13, { nodeId: n.nodeId, isOffline: false, txId: `tx_c7_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  for (const rid of ['PR-01', 'PR-02', 'PR-03']) advanceResearchToVerified(rid);
  const fRb19 = fightCh7Target(v13, { targetId: 'RB19', isBoss: true, hostGameState: { ...host, volume13: v13 }, txId: `tx_c7_${tag}_rb19`, timestamp: t++ });
  assert.equal(fRb19.ok, true, fRb19.errorDetail ?? '');
  v13 = fRb19.state;
  for (const q of CH7_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-25')) {
    const r = completeCh7MainQuest(v13, { questId: q.questId, txId: `tx_c7_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${q.questId}: ${r.errorDetail}`);
    v13 = r.state;
  }

  // Map 2: XIII-26
  const e26 = enterCh7Map(v13, { mapId: 'XIII-26', txId: `tx_c7_${tag}_m26`, timestamp: t++ });
  assert.equal(e26.ok, true, e26.errorDetail ?? '');
  v13 = e26.state;
  for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-26')) {
    const r = exploreCh7Node(v13, { nodeId: n.nodeId, isOffline: false, txId: `tx_c7_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  for (const rid of ['PR-04', 'PR-05', 'PR-06']) advanceResearchToVerified(rid);
  const fRb20 = fightCh7Target(v13, { targetId: 'RB20', isBoss: true, hostGameState: { ...host, volume13: v13 }, txId: `tx_c7_${tag}_rb20`, timestamp: t++ });
  assert.equal(fRb20.ok, true, fRb20.errorDetail ?? '');
  v13 = fRb20.state;
  for (const q of CH7_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-26')) {
    const r = completeCh7MainQuest(v13, { questId: q.questId, txId: `tx_c7_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${q.questId}: ${r.errorDetail}`);
    v13 = r.state;
  }

  // Map 3: XIII-27
  const e27 = enterCh7Map(v13, { mapId: 'XIII-27', txId: `tx_c7_${tag}_m27`, timestamp: t++ });
  assert.equal(e27.ok, true, e27.errorDetail ?? '');
  v13 = e27.state;
  for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-27')) {
    const r = exploreCh7Node(v13, { nodeId: n.nodeId, isOffline: false, txId: `tx_c7_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  for (const rid of ['PR-07', 'PR-08', 'PR-09']) advanceResearchToVerified(rid);
  const fRb21 = fightCh7Target(v13, { targetId: 'RB21', isBoss: true, hostGameState: { ...host, volume13: v13 }, txId: `tx_c7_${tag}_rb21`, timestamp: t++ });
  assert.equal(fRb21.ok, true, fRb21.errorDetail ?? '');
  v13 = fRb21.state;
  for (const q of CH7_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-27')) {
    const r = completeCh7MainQuest(v13, { questId: q.questId, txId: `tx_c7_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${q.questId}: ${r.errorDetail}`);
    v13 = r.state;
  }

  // DF_S09 (+26 -> 230) -> T09
  const df9 = claimCh7DfS09(v13, { txId: `tx_c7_${tag}_df09`, timestamp: t++ });
  assert.equal(df9.ok, true, df9.errorDetail ?? '');
  v13 = df9.state;
  const bt9 = performCh7T09Breakthrough(v13, { ...host, volume13: v13 }, { txId: `tx_c7_${tag}_t09`, timestamp: t++ });
  assert.equal(bt9.ok, true, bt9.errorDetail ?? '');
  v13 = bt9.state;
  host = bt9.hostState;
  const t09Snapshot = structuredClone(v13);

  // Map 4: XIII-28
  const e28 = enterCh7Map(v13, { mapId: 'XIII-28', txId: `tx_c7_${tag}_m28`, timestamp: t++ });
  assert.equal(e28.ok, true, e28.errorDetail ?? '');
  v13 = e28.state;

  // Explore Q9/T09 nodes up to CH7_N61 (pre-Q10)
  for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-28' && x.requiredPermission === 'Q9')) {
    const r = exploreCh7Node(v13, { nodeId: n.nodeId, isOffline: false, txId: `tx_c7_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  for (const rid of ['PR-10', 'PR-11']) advanceResearchToVerified(rid);

  // CT-B07 formal progression (N01..N05 choice) + Route B projection
  for (const nid of ['CT-B07-N01', 'CT-B07-N02', 'CT-B07-N03', 'CT-B07-N04', 'CT-B07-N05']) {
    const c = executeCh7CtB07Node(v13, { nodeId: nid, txId: `tx_c7_${tag}_${nid}`, timestamp: t++ });
    assert.equal(c.ok, true, `${nid}: ${c.errorDetail}`);
    v13 = c.state;
  }
  if (route === 'B') {
    const proj = exploreCh7CtB07Projection(v13, { alternativeChoiceNodeId: 'CT-B07-N06', txId: `tx_c7_${tag}_ctb07_proj`, timestamp: t++ });
    assert.equal(proj.ok, true, proj.errorDetail ?? '');
    v13 = proj.state;
  }

  // P07 S1 -> CB07 5-phase chapter boss -> Q10
  const p07s1 = advanceCh7P07Proof(v13, { targetState: 'S1', txId: `tx_c7_${tag}_p07s1`, timestamp: t++ });
  assert.equal(p07s1.ok, true, p07s1.errorDetail ?? '');
  v13 = p07s1.state;

  const fCb07 = fightCh7Target(v13, { targetId: 'CB07', isBoss: true, hostGameState: { ...host, volume13: v13 }, txId: `tx_c7_${tag}_cb07`, timestamp: t++ });
  assert.equal(fCb07.ok, true, fCb07.errorDetail ?? '');
  v13 = fCb07.state;

  const q10 = grantCh7Q10Permission(v13, { txId: `tx_c7_${tag}_q10`, timestamp: t++ });
  assert.equal(q10.ok, true, q10.errorDetail ?? '');
  v13 = q10.state;

  // AUTH-04 A4 qualification in XIII-28 (requires Q10)
  const a4 = unlockCh7Auth04A4Qualification(v13, { txId: `tx_c7_${tag}_auth04a4`, timestamp: t++ });
  assert.equal(a4.ok, true, a4.errorDetail ?? '');
  v13 = a4.state;

  // Post-Q10 / pre-T10 nodes (CH7_N62, CH7_N63)
  for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-28' && x.requiredPermission === 'Q10' && x.requiredStage !== 'T10')) {
    const r = exploreCh7Node(v13, { nodeId: n.nodeId, isOffline: false, txId: `tx_c7_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }

  advanceResearchToVerified('PR-12');

  const p07s2 = advanceCh7P07Proof(v13, { targetState: 'S2', txId: `tx_c7_${tag}_p07s2`, timestamp: t++ });
  assert.equal(p07s2.ok, true, p07s2.errorDetail ?? '');
  v13 = p07s2.state;

  const df10 = claimCh7DfS10(v13, { txId: `tx_c7_${tag}_df10`, timestamp: t++ });
  assert.equal(df10.ok, true, df10.errorDetail ?? '');
  v13 = df10.state;

  for (const q of CH7_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-28')) {
    const r = completeCh7MainQuest(v13, { questId: q.questId, txId: `tx_c7_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${q.questId}: ${r.errorDetail}`);
    v13 = r.state;
  }

  if (route === 'B') {
    for (const sq of CH7_SIDE_QUESTS) {
      const r = completeCh7SideQuest(v13, { questId: sq.questId, txId: `tx_c7_${tag}_${sq.questId}`, timestamp: t++ });
      assert.equal(r.ok, true, `${sq.questId}: ${r.errorDetail}`);
      v13 = r.state;
    }
    for (const he of CH7_HIDDEN_EVENTS) {
      const r = triggerCh7HiddenEvent(v13, { eventId: he.eventId, txId: `tx_c7_${tag}_${he.eventId}`, timestamp: t++ });
      assert.equal(r.ok, true, `${he.eventId}: ${r.errorDetail}`);
      v13 = r.state;
    }
    for (const re of CH7_REPEATABLE_EVENTS) {
      const r = runCh7RepeatableEvent(v13, { eventId: re.eventId, cycleKey: `${tag}_c1`, txId: `tx_c7_${tag}_${re.eventId}`, timestamp: t++ });
      assert.equal(r.ok, true, `${re.eventId}: ${r.errorDetail}`);
      v13 = r.state;
    }
  }

  if (route === 'C') {
    for (const sink of CH7_OPTIONAL_SINKS.slice(0, 2)) {
      const r = spendCh7OptionalSink(v13, { sinkId: sink.sinkId, txId: `tx_c7_${tag}_${sink.sinkId}`, timestamp: t++ });
      assert.equal(r.ok, true, `${sink.sinkId}: ${r.errorDetail}`);
      v13 = r.state;
    }
    const off = settleCh7Offline(v13, { elapsedMs: 72 * 3_600_000, txId: `tx_c7_${tag}_off72`, timestamp: t++ });
    assert.equal(off.ok, true, off.errorDetail ?? '');
    assert.equal(off.cappedAt24h, true);
    assert.equal(off.effectiveElapsedMs, 24 * 3_600_000);
    v13 = off.state;
  }

  // T10 breakthrough
  const bt10 = performCh7T10Breakthrough(v13, { ...host, volume13: v13 }, { txId: `tx_c7_${tag}_t10`, timestamp: t++ });
  assert.equal(bt10.ok, true, bt10.errorDetail ?? '');
  v13 = bt10.state;
  host = bt10.hostState;

  // Final T10 node (CH7_N64)
  for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-28' && x.requiredStage === 'T10')) {
    const r = exploreCh7Node(v13, { nodeId: n.nodeId, isOffline: false, txId: `tx_c7_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }

  // Formal Ch7 closure
  const cls = closeCh7Chapter(v13, { txId: `tx_c7_${tag}_close`, timestamp: t++ });
  assert.equal(cls.ok, true, cls.errorDetail ?? '');
  v13 = cls.state;
  host = { ...host, volume13: v13 };

  return {
    host,
    v13,
    ch4Snapshot: ch6Res.ch4Snapshot,
    ch5Snapshot: ch6Res.ch5Snapshot,
    ch6Snapshot,
    t09Snapshot,
    nextTs: t,
  };
}
