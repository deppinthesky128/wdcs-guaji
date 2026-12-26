/**
 * Stage XIII-FINAL-01-R2-RESUME (WP-00 / D211):
 * Real Long-Term Player Runtime Driver (Zero Balance Injection, Zero testFixtureSeal, Zero Synthetic Income).
 *
 * Strictly invokes real production engines, real time settlement (24h ordinary + 72h world warehouse),
 * real D124 RW06 origin reconstruction reserve, and real AUTHORITY-02 9-resource atomic payments.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import type { GameState } from '../../src/game/types';
import { exportEncryptedSave, importEncryptedSave } from '../../src/game/systems/saveSystem';
import {
  type Volume13State,
  type V13Currencies,
  type V13HiddenMapId,
  type V13WorldStateMode,
  V13_ALL9_RESOURCE_ORDER,
  type V13All9ResourceKey,
  V13_SEVEN_AUTHORITIES,
  V13_SIX_TRUE_SELF_TRIALS,
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13_CAUSAL_BRANCH_MAP,
  unlockV13CausalNode,
  V13_BASIC_FUSIONS,
  V13_ADVANCED_FUSIONS,
  V13_A02_TECHNIQUE_LEVEL_COSTS,
  V13_A02_SKILL_LEVEL_COSTS,
  V13_A02_WORLD_STARTUP_COSTS,
  V13_A02_WORLD_EVOLUTION_COSTS,
  V13_WORLD_DEVELOPMENT_ACTIONS,
  // Ch1
  CH1_OFFICIAL_MAPS,
  CH1_EXPLORATION_NODES,
  CH1_MAIN_QUESTS,
  CH1_SIDE_QUESTS,
  CH1_HIDDEN_EVENTS,
  CH1_REPEATABLE_EVENTS,
  CH1_BOSSES,
  switchCh1Map,
  exploreCh1Node,
  submitCh1CoreResearchAndGrantQ1,
  completeCh1MainQuest,
  completeCh1SideQuest,
  triggerCh1HiddenEvent,
  runCh1RepeatableEvent,
  claimCh1DaoFruitDfS01,
  fightCh1Target,
  deriveCh1CombatPanelFromHost,
  executeCh1T01Breakthrough,
  completeCh1ChapterClosure,
  settleCh1OfflineAndAutoExplore,
  // Ch2
  CH2_MAP_DEFINITIONS,
  CH2_EXPLORATION_NODES,
  CH2_MAIN_QUESTS,
  CH2_SIDE_QUESTS,
  CH2_HIDDEN_EVENTS,
  CH2_REPEATABLE_EVENTS,
  CH2_BOSSES,
  enterCh2Map,
  switchCh2WorldState,
  exploreCh2Node,
  completeCh2TimeAnchorAndGrantQ2,
  completeCh2TimeTrialAndGrantQ3,
  completeCh2MainQuest,
  completeCh2SideQuest,
  triggerCh2HiddenEvent,
  runCh2RepeatableEvent,
  advanceCh2ProofP03,
  claimCh2DaoFruitDfS02,
  fightCh2Target,
  deriveCh2CombatPanelFromHost,
  attemptCh2BreakthroughT02,
  settleCh2OfflineAndAutoExplore,
  // Ch3
  CH3_MAP_DEFINITIONS,
  CH3_EXPLORATION_NODES,
  CH3_MAIN_QUESTS,
  CH3_SIDE_QUESTS,
  CH3_HIDDEN_EVENTS,
  CH3_REPEATABLE_EVENTS,
  CH3_BOSSES,
  enterCh3Map,
  exploreCh3Node,
  completeCh3CausalTreeInitAndGrantQ4,
  advanceCh3CausalBranchNode,
  completeCh3CausalConvergeAndGrantQ5,
  completeCh3PostReverseTimeTrial,
  completeCh3MainQuest,
  completeCh3SideQuest,
  triggerCh3HiddenEvent,
  runCh3RepeatableEvent,
  advanceCh3ProofP02,
  claimCh3DaoFruitDfS03,
  attemptCh3BreakthroughT03,
  claimCh3DaoFruitDfS04,
  attemptCh3BreakthroughT04,
  fightCh3Target,
  deriveCh3CombatPanelFromHost,
  settleCh3OfflineAndAutoExplore,
  // Ch4
  CH4_OFFICIAL_MAPS,
  CH4_EXPLORATION_NODES,
  CH4_MAIN_QUESTS,
  CH4_SIDE_QUESTS,
  CH4_HIDDEN_EVENTS,
  CH4_REPEATABLE_EVENTS,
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
  completeCh4SideQuest,
  triggerCh4HiddenEvent,
  runCh4RepeatableEvent,
  fightCh4Target,
  settleCh4OfflineAndAutoExplore,
  // Ch5
  CH5_EXPLORATION_NODES,
  CH5_MAIN_QUESTS,
  CH5_SIDE_QUESTS,
  CH5_HIDDEN_EVENTS,
  CH5_REPEATABLE_EVENTS,
  enterCh5Map,
  exploreCh5Node,
  evacuateCh5FromCriticalZone,
  recoverCh5ExistenceStability,
  performCh5T05Breakthrough,
  unlockCh5Q8Anchor03AndAuth05,
  switchCh5WorldState,
  completeCh5MainQuest,
  completeCh5SideQuest,
  triggerCh5HiddenEvent,
  runCh5RepeatableEvent,
  fightCh5Target,
  completeCh5P04Proof,
  claimCh5DfS06,
  performCh5T06Breakthrough,
  closeCh5Chapter,
  settleCh5OfflineAndAutoExplore,
  // Ch6
  CH6_EXPLORATION_NODES,
  CH6_MAIN_QUESTS,
  CH6_SIDE_QUESTS,
  CH6_HIDDEN_EVENTS,
  CH6_REPEATABLE_EVENTS,
  enterCh6Map,
  exploreCh6Node,
  completeCh6MainQuest,
  completeCh6SideQuest,
  triggerCh6HiddenEvent,
  runCh6RepeatableEvent,
  fightCh6Target,
  runCh6TrueSelfTrial,
  claimCh6DfS07,
  performCh6T07Breakthrough,
  unlockCh6Q9Permission,
  completeCh6P06Proof,
  claimCh6DfS08,
  performCh6T08Breakthrough,
  closeCh6Chapter,
  settleCh6Offline,
  // Ch7
  CH7_EXPLORATION_NODES,
  CH7_PRIMORDIAL_RESEARCH,
  CH7_MAIN_QUESTS,
  CH7_SIDE_QUESTS,
  CH7_HIDDEN_EVENTS,
  CH7_REPEATABLE_EVENTS,
  initCh7Content,
  enterCh7Map,
  claimCh7Xiii24DeferredWorldHeart,
  exploreCh7Node,
  advanceCh7PrimordialResearch,
  completeCh7MainQuest,
  completeCh7SideQuest,
  triggerCh7HiddenEvent,
  runCh7RepeatableEvent,
  fightCh7Target,
  unlockCh7Auth04A4Qualification,
  executeCh7CtB07Node,
  claimCh7DfS09,
  performCh7T09Breakthrough,
  grantCh7Q10Permission,
  advanceCh7P07Proof,
  claimCh7DfS10,
  performCh7T10Breakthrough,
  closeCh7Chapter,
  settleCh7Offline,
  // Ch8
  CH8_EXPLORATION_NODES,
  CH8_T12_RITUAL_STAGES,
  CH8_MAIN_QUESTS,
  CH8_SIDE_QUESTS,
  CH8_HIDDEN_EVENTS,
  CH8_REPEATABLE_EVENTS,
  initCh8Content,
  enterCh8Map,
  toggleCh8LifeDeathState,
  verifyCh8ExistenceContinuity,
  exploreCh8Node,
  advanceCh8P05Proof,
  unlockCh8Auth06Qualification,
  claimCh8DfS11,
  performCh8T11Breakthrough,
  completeCh8FormlessStudy,
  completeCh8Anchor04Ritual,
  unlockCh8Auth07A4Qualification,
  claimCh8DfS12Pre,
  advanceCh8T12RitualStage,
  performCh8T12Breakthrough,
  fightCh8Target,
  runCh8Fb01EncounterAndCommit,
  chooseCh8Ending,
  completeCh8MainQuest,
  completeCh8SideQuest,
  triggerCh8HiddenEvent,
  runCh8RepeatableEvent,
  settleCh8Offline,
  // Ch9
  CH9_HIDDEN_EVENTS,
  CH9_HIDDEN_NODES_BY_MAP,
  unlockAndEnterHiddenMap,
  exploreHiddenMapNode,
  triggerCh9HiddenEvent,
  challengeHiddenMapBoss,
  completeHiddenQuestChain,
  // Production Growth & World Services
  upgradeV13DaoLevel,
  challengeV13DaoTrial,
  recordV13DaoTrialClear,
  discoverAndResearchBasicFusion,
  researchAdvancedFusion,
  unlockV13Authority,
  upgradeV13AuthorityLevel,
  certifyV13AuthorityUnification,
  upgradeTranscendDomain,
  upgradeLegacyStele,
  upgradeV13Anchor,
  ascendLegacyEquipment,
  unlockMainResonanceSlot,
  craftV13Equipment,
  getV13TechniqueLevel,
  getV13SkillLevel,
  upgradeV13TechniqueLevel,
  upgradeV13TechniqueBatch,
  upgradeV13SkillLevel,
  upgradeV13SkillBatch,
  payWorldStartupCost,
  performWorldDevelopmentAction,
  challengeWorldBossAndCompleteWs5,
  upgradeWorldEvolutionLevel,
  setPassiveYieldWorldSlots,
  settlePassiveReconstructedWorlds,
  isOriginReconstructionReserveActive,
  isRw06StartupPaidOrCompleted,
  ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE,
  evaluateEndingEligibility,
  selectAndCommitEndingAtomic,
  validateVolume13State,
  certifyCh8SevenAuthorityUnification,
  buildV13CombatProfileForPreset,
  V13_FROZEN_SEVEN_TIER_BENCHMARKS,
} from '../../src/game/volume13';
import type { V13WorldId } from '../../src/game/volume13/domain/worldReconstruction/worldRegistry';

export type ResVec = Record<V13All9ResourceKey, number>;

export const BASE_START_EPOCH_MS = 1_800_000_000_000; // 2027-01-15T08:00:00.000Z
export const MS_PER_DAY = 86_400_000;
export const V13_SAVE_HARD_CEILING_BYTES = 262_144;
export const V13_SAVE_WARN_THRESHOLD_BYTES = Math.floor(262_144 * 0.98); // 256,901

export type ArchetypeId = 'high_active' | 'standard' | 'casual';

export interface FrozenArchetypePolicy {
  readonly archetypeId: ArchetypeId;
  readonly labelZh: string;
  readonly dailyActiveMinutes: number;
  readonly loginsPerDay: number;
  readonly evaluationCadence: 'EVERY_LOGIN' | 'DAILY' | 'WEEKLY';
  readonly maxRepeatableCyclesPerEventPerDay: number;
  readonly actionMinuteCosts: Readonly<{
    exploreNode: number;
    questOrEvent: number;
    bossFight: number;
    repeatableEvent: number;
    worldDevAction: number;
    worldBoss: number;
    trueSelfTrial: number;
    growthPayment: number;
  }>;
  readonly frozenBeforeRun: true;
}

export const FROZEN_ARCHETYPE_POLICIES: Readonly<Record<ArchetypeId, FrozenArchetypePolicy>> = Object.freeze({
  high_active: {
    archetypeId: 'high_active',
    labelZh: '高频高效率玩家',
    dailyActiveMinutes: 120,
    loginsPerDay: 4,
    evaluationCadence: 'EVERY_LOGIN',
    maxRepeatableCyclesPerEventPerDay: 3,
    actionMinuteCosts: {
      exploreNode: 1.5,
      questOrEvent: 1.5,
      bossFight: 3.0,
      repeatableEvent: 2.0,
      worldDevAction: 2.0,
      worldBoss: 3.5,
      trueSelfTrial: 2.5,
      growthPayment: 0.5,
    },
    frozenBeforeRun: true,
  },
  standard: {
    archetypeId: 'standard',
    labelZh: '普通活跃玩家',
    dailyActiveMinutes: 45,
    loginsPerDay: 2,
    evaluationCadence: 'DAILY',
    maxRepeatableCyclesPerEventPerDay: 2,
    actionMinuteCosts: {
      exploreNode: 1.5,
      questOrEvent: 1.5,
      bossFight: 3.0,
      repeatableEvent: 2.0,
      worldDevAction: 2.0,
      worldBoss: 3.5,
      trueSelfTrial: 2.5,
      growthPayment: 0.5,
    },
    frozenBeforeRun: true,
  },
  casual: {
    archetypeId: 'casual',
    labelZh: '轻度休闲玩家',
    dailyActiveMinutes: 15,
    loginsPerDay: 1,
    evaluationCadence: 'WEEKLY',
    maxRepeatableCyclesPerEventPerDay: 1,
    actionMinuteCosts: {
      exploreNode: 1.5,
      questOrEvent: 1.5,
      bossFight: 3.0,
      repeatableEvent: 2.0,
      worldDevAction: 2.0,
      worldBoss: 3.5,
      trueSelfTrial: 2.5,
      growthPayment: 0.5,
    },
    frozenBeforeRun: true,
  },
});

export interface FrozenGrowthActionDef {
  readonly actionId: string;
  readonly productionConfigId: string;
  readonly subsystem: string;
  readonly fromLevel: string;
  readonly targetLevel: string;
  readonly graduationTier:
    | 'MAINLINE_GRADUATION'
    | 'HIDDEN_GRADUATION_INCREMENTAL'
    | 'DEEP_GRADUATION_INCREMENTAL'
    | 'STANDARD_FULL_COLLECTION_INCREMENTAL'
    | 'OPTIONAL_EXTRA_GROWTH';
  readonly prerequisiteIds: readonly string[];
  readonly costAll9: ResVec;
}

export interface IncomeRecord {
  readonly day: number;
  readonly loginIndex: number;
  readonly timestampMs: number;
  readonly category: 'STORY_ONE_TIME' | 'REPEATABLE_EVENT' | 'ORDINARY_OFFLINE_24H' | 'WORLD_PASSIVE_72H' | 'WORLD_FIRST_CLEAR' | 'ENDING_REWARD';
  readonly sourceId: string;
  readonly gained: ResVec;
}

export interface PaymentRecord {
  readonly day: number;
  readonly loginIndex: number;
  readonly timestampMs: number;
  readonly txId: string;
  readonly actionId: string;
  readonly subsystem: string;
  readonly graduationTier: string;
  readonly callChain: string;
  readonly paid: ResVec;
  readonly balanceBefore: ResVec;
  readonly balanceAfter: ResVec;
  readonly batchMode: boolean;
}

export interface D124ReserveRejectionRecord {
  readonly day: number;
  readonly timestampMs: number;
  readonly attemptedAction: string;
  readonly errorCode: string;
  readonly isLiveProbe: boolean;
  readonly worldHeartBefore: number;
  readonly transcendMarkBefore: number;
  readonly reserveActive: boolean;
}

export interface WorldSettlementLogRecord {
  readonly day: number;
  readonly loginIndex: number;
  readonly timestampMs: number;
  readonly track: 'ORDINARY_24H' | 'WORLD_72H';
  readonly chapterOrWorlds: string;
  readonly elapsedHours: number;
  readonly minted: ResVec;
}

export interface DailyBalanceSnapshot {
  readonly day: number;
  readonly timestampMs: number;
  readonly realmStage: string;
  readonly authorityTier: string;
  readonly daoFruit: number;
  readonly activeWorlds: string;
  readonly unlockedWorldsCount: number;
  readonly balances: ResVec;
  readonly cumulativeIncome: ResVec;
  readonly cumulativePaid: ResVec;
  readonly actionsPaidToday: number;
  readonly repeatableRunsToday: number;
  readonly v13StateBytes: number;
}

export interface MilestoneRecord {
  readonly milestoneId: string;
  readonly labelZh: string;
  readonly status: 'REACHED' | 'NOT_REACHED';
  readonly verdict: 'REACHED' | 'BLOCKED' | 'INCOMPLETE_OBSERVATION';
  readonly dayReached: number | null;
  readonly timestampMs: number | null;
  readonly realmStageAtReach: string | null;
  readonly authorityTierAtReach: string | null;
  readonly detail: string;
}

export interface SaveCheckpointAudit {
  readonly checkpointId: string;
  readonly day: number;
  readonly timestampMs: number;
  readonly realmStage: string;
  readonly authorityTier: string;
  readonly v13StateBytes: number;
  readonly fullHostStateBytes: number;
  readonly wdcs1ExportBytes: number;
  readonly withinHardCeiling262144: boolean;
  readonly withinWarn98Pct: boolean;
  readonly wdcs1RoundtripOk: boolean;
  readonly wdcs1Sha256: string;
  readonly wdcs1Text: string;
}

export interface DeterministicDefectRecord {
  readonly defectId: string;
  readonly dayFirstObserved: number;
  readonly timestampMs: number;
  readonly serviceLocation: string;
  readonly errorCode: string;
  readonly errorDetail: string;
  readonly affectedActionIds: readonly string[];
  readonly affectedMilestones: readonly string[];
  readonly minimalReproSummary: string;
}

export interface ArchetypeSimulationResult {
  readonly archetype: FrozenArchetypePolicy;
  readonly simulatedDays: number;
  readonly initialSaveSha256: string;
  readonly finalRealmStage: string;
  readonly finalAuthorityTier: string;
  readonly finalDaoFruit: number;
  readonly finalEndings: readonly string[];
  readonly finalBalances: ResVec;
  readonly totalIncome: ResVec;
  readonly totalPaid: ResVec;
  readonly totalPaymentTransactions: number;
  readonly batchPaymentTransactions: number;
  readonly completedActionIds: readonly string[];
  readonly blockedActionIds: readonly string[];
  readonly unreachedActionIds: readonly string[];
  readonly rw06PaidDay: number | null;
  readonly rw06Ws5Day: number | null;
  readonly rw06FirstYieldDay: number | null;
  readonly d124ReserveRejections: readonly D124ReserveRejectionRecord[];
  readonly milestones: readonly MilestoneRecord[];
  readonly dailyBalances: readonly DailyBalanceSnapshot[];
  readonly incomeLedger: readonly IncomeRecord[];
  readonly paymentLedger: readonly PaymentRecord[];
  readonly settlementLogs: readonly WorldSettlementLogRecord[];
  readonly checkpoints: readonly SaveCheckpointAudit[];
  readonly deterministicDefects: readonly DeterministicDefectRecord[];
  readonly invariants: {
    readonly zeroNegativeBalances: boolean;
    readonly zeroNaNValues: boolean;
    readonly zeroDuplicateCharges: boolean;
    readonly zeroPreInjectedV13Resources: boolean;
    readonly zeroTestFixtureSealUsed: true;
    readonly finalStateValid: boolean;
    readonly maxV13StateBytes: number;
    readonly maxFullHostBytes: number;
    readonly maxWdcs1Bytes: number;
    readonly allCheckpointsWithinCeiling: boolean;
    readonly allCheckpointsRoundtripPassed: boolean;
  };
  readonly finalHostState: GameState;
}

export function zeroVec(): ResVec {
  return {
    dao_origin: 0,
    primal_source: 0,
    time_crystal: 0,
    karma_shard: 0,
    void_essence: 0,
    true_self_mark: 0,
    world_heart: 0,
    transcend_mark: 0,
    copper: 0,
  };
}

export function readBalanceVec(host: GameState): ResVec {
  const c = host.volume13!.currencies;
  return {
    dao_origin: c.dao_origin ?? 0,
    primal_source: c.primal_source ?? 0,
    time_crystal: c.time_crystal ?? 0,
    karma_shard: c.karma_shard ?? 0,
    void_essence: c.void_essence ?? 0,
    true_self_mark: c.true_self_mark ?? 0,
    world_heart: c.world_heart ?? 0,
    transcend_mark: c.transcend_mark ?? 0,
    copper: host.copper ?? 0,
  };
}

export function addVecInPlace(target: ResVec, src: Partial<ResVec>): void {
  for (const k of V13_ALL9_RESOURCE_ORDER) {
    target[k] += src[k] ?? 0;
  }
}

export function diffPositive(after: ResVec, before: ResVec): ResVec {
  const out = zeroVec();
  for (const k of V13_ALL9_RESOURCE_ORDER) {
    out[k] = Math.max(0, after[k] - before[k]);
  }
  return out;
}

export function diffSpent(before: ResVec, after: ResVec): ResVec {
  const out = zeroVec();
  for (const k of V13_ALL9_RESOURCE_ORDER) {
    out[k] = Math.max(0, before[k] - after[k]);
  }
  return out;
}

export function hasAnyNonZero(v: ResVec): boolean {
  return V13_ALL9_RESOURCE_ORDER.some((k) => v[k] !== 0);
}

export function canAfford(bal: ResVec, cost: ResVec): boolean {
  return V13_ALL9_RESOURCE_ORDER.every((k) => bal[k] >= cost[k]);
}

export function loadFrozen972Actions(rootDir: string): FrozenGrowthActionDef[] {
  const p = path.join(rootDir, 'docs', 'design', 'volume13', 'economy-authority-02-frozen', '06-graduation-tiers-expanded-registry.json');
  const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
  return raw.actions as FrozenGrowthActionDef[];
}

export function loadAuthenticInitialSave(rootDir: string): { host: GameState; wdcs1Text: string; sha256: string } {
  const p = path.join(rootDir, 'docs', 'audits', 'volume13', 'final-01', 'checkpoints', 'desktop_entry_wdcs1.txt');
  const wdcs1Text = fs.readFileSync(p, 'utf8').trim();
  const sha256 = crypto.createHash('sha256').update(wdcs1Text).digest('hex');
  const dec = importEncryptedSave(wdcs1Text, BASE_START_EPOCH_MS);
  if (!dec.ok || !dec.state || !dec.state.volume13) {
    throw new Error(`Failed to decode authentic V12 graduation checkpoint: ${dec.ok ? 'missing volume13' : dec.reason}`);
  }
  return { host: dec.state, wdcs1Text, sha256 };
}

interface StoryStep {
  readonly id: string;
  readonly chapter: number;
  readonly minutes: number;
  readonly isBreakthrough?: string;
  readonly isAuthorityCert?: boolean;
  readonly run: (ctx: DriverMutableCtx) => { ok: boolean; waitForResources?: boolean; errorCode?: string; errorDetail?: string };
}

interface DriverMutableCtx {
  host: GameState;
  v13: Volume13State;
  day: number;
  loginIndex: number;
  ts: number;
  seq: number;
  nextTx: (tag: string) => string;
  sync: (nextV13: Volume13State, nextHost?: GameState) => void;
  recordIncome: (category: IncomeRecord['category'], sourceId: string, before: ResVec, after: ResVec) => void;
  recordPayment: (actionId: string, subsystem: string, tier: string, callChain: string, txId: string, before: ResVec, after: ResVec, batchMode?: boolean) => void;
  completedActionSet: Set<string>;
}

function buildAuthenticStorySteps(): StoryStep[] {
  const steps: StoryStep[] = [];
  const push = (
    id: string,
    chapter: number,
    minutes: number,
    fn: (ctx: DriverMutableCtx) => { ok: boolean; state?: Volume13State; hostState?: GameState; errorCode?: string | null; errorDetail?: string | null },
    extra?: { isBreakthrough?: string; isAuthorityCert?: boolean; incomeCategory?: IncomeRecord['category'] }
  ) => {
    steps.push({
      id,
      chapter,
      minutes,
      isBreakthrough: extra?.isBreakthrough,
      isAuthorityCert: extra?.isAuthorityCert,
      run: (ctx) => {
        const before = readBalanceVec(ctx.host);
        const res = fn(ctx);
        if (!res.ok) {
          const code = res.errorCode ?? 'ERR_UNKNOWN';
          const isResourceWait =
            code.includes('INSUFFICIENT') ||
            code.includes('AUTH_UNIFY_REQUIRES_ALL_SEVEN_A4') ||
            code.includes('CURRENCY') ||
            code.includes('COPPER') ||
            code.includes('DAO_EXP');
          return { ok: false, waitForResources: isResourceWait, errorCode: code, errorDetail: res.errorDetail ?? undefined };
        }
        if (res.state) {
          ctx.sync(res.state, res.hostState);
        } else if (res.hostState?.volume13) {
          ctx.sync(res.hostState.volume13, res.hostState);
        }
        const after = readBalanceVec(ctx.host);
        if (extra?.isBreakthrough) {
          ctx.recordPayment(
            `ACT_REALM_${extra.isBreakthrough}`,
            'REALM_BREAKTHROUGH',
            'MAINLINE_GRADUATION',
            `ch${chapter}Engine.breakthrough_${extra.isBreakthrough}`,
            `${ctx.day}_${id}`,
            before,
            after
          );
          ctx.completedActionSet.add(`ACT_REALM_${extra.isBreakthrough}`);
        } else if (extra?.isAuthorityCert) {
          ctx.recordPayment(
            'ACT_AUTH_UNIFY_CERT',
            'SEVEN_AUTHORITIES_CERT',
            'MAINLINE_GRADUATION',
            'authorityService.certifyV13AuthorityUnification',
            `${ctx.day}_${id}`,
            before,
            after
          );
          ctx.completedActionSet.add('ACT_AUTH_UNIFY_CERT');
        } else {
          ctx.recordIncome(extra?.incomeCategory ?? 'STORY_ONE_TIME', id, before, after);
        }
        return { ok: true };
      },
    });
  };

  // ==================== CHAPTER 1 ====================
  for (const m of CH1_OFFICIAL_MAPS) {
    push(`CH1_MAP_${m.mapId}`, 1, 0.5, (c) => switchCh1Map(c.v13, { mapId: m.mapId, txId: c.nextTx(`c1_m_${m.mapId}`), timestamp: c.ts++ }));
    for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === m.mapId)) {
      push(`CH1_NODE_${n.nodeId}`, 1, 1.5, (c) => exploreCh1Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c1_n_${n.nodeId}`), timestamp: c.ts++ }));
    }
    if (m.mapId === 'XIII-04') {
      push('CH1_MQ_07', 1, 1.5, (c) => completeCh1MainQuest(c.v13, { questId: 'MQ_CH1_07', txId: c.nextTx('c1_mq07'), timestamp: c.ts++ }));
      push('CH1_CORE_Q1', 1, 1.5, (c) => submitCh1CoreResearchAndGrantQ1(c.v13, { txId: c.nextTx('c1_q1'), timestamp: c.ts++ }));
    }
    const boss = CH1_BOSSES.find((b) => b.mapId === m.mapId);
    if (boss) {
      push(`CH1_BOSS_${boss.bossId}`, 1, 3.0, (c) =>
        fightCh1Target(c.v13, { targetId: boss.bossId, isBoss: true, panel: deriveCh1CombatPanelFromHost(c.host), txId: c.nextTx(`c1_b_${boss.bossId}`), timestamp: c.ts++ })
      );
    }
    for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === m.mapId && x.questId !== 'MQ_CH1_07')) {
      push(`CH1_MQ_${q.questId}`, 1, 1.5, (c) => completeCh1MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c1_${q.questId}`), timestamp: c.ts++ }));
    }
    for (const sq of CH1_SIDE_QUESTS.filter((x) => x.mapId === m.mapId)) {
      push(`CH1_SQ_${sq.questId}`, 1, 1.5, (c) => completeCh1SideQuest(c.v13, { questId: sq.questId, txId: c.nextTx(`c1_${sq.questId}`), timestamp: c.ts++ }));
    }
    for (const he of CH1_HIDDEN_EVENTS.filter((x) => x.mapId === m.mapId)) {
      push(`CH1_HE_${he.eventId}`, 1, 1.5, (c) => triggerCh1HiddenEvent(c.v13, { eventId: he.eventId, txId: c.nextTx(`c1_${he.eventId}`), timestamp: c.ts++ }));
    }
  }
  push('CH1_DF_S01', 1, 1.0, (c) => claimCh1DaoFruitDfS01(c.v13, { txId: c.nextTx('c1_df01'), timestamp: c.ts++ }));
  push('CH1_BT_T01', 1, 1.0, (c) => executeCh1T01Breakthrough(c.host, { txId: c.nextTx('c1_t01'), timestamp: c.ts++ }), { isBreakthrough: 'T01' });
  push('CH1_CLOSE', 1, 0.5, (c) => completeCh1ChapterClosure(c.v13, { txId: c.nextTx('c1_close'), timestamp: c.ts++ }));

  // ==================== CHAPTER 2 ====================
  for (const m of CH2_MAP_DEFINITIONS) {
    push(`CH2_MAP_${m.mapId}`, 2, 0.5, (c) => enterCh2Map(c.v13, { mapId: m.mapId, txId: c.nextTx(`c2_m_${m.mapId}`), timestamp: c.ts++ }));
    for (const n of CH2_EXPLORATION_NODES.filter((x) => x.mapId === m.mapId)) {
      push(`CH2_NODE_${n.nodeId}`, 2, 1.5, (c) => {
        let cur = c.v13;
        if (n.requiredWorldState && cur.worldExploration.worldStateMode !== n.requiredWorldState) {
          const sw = switchCh2WorldState(cur, { targetWorldState: n.requiredWorldState as V13WorldStateMode, txId: c.nextTx(`c2_ws_${n.nodeId}`), timestamp: c.ts++ });
          if (!sw.ok) return sw;
          cur = sw.state;
        }
        return exploreCh2Node(cur, { nodeId: n.nodeId, txId: c.nextTx(`c2_n_${n.nodeId}`), timestamp: c.ts++ });
      });
    }
    const boss = CH2_BOSSES.find((b) => b.mapId === m.mapId);
    if (boss) {
      push(`CH2_BOSS_${boss.bossId}`, 2, 3.0, (c) =>
        fightCh2Target(c.v13, { targetId: boss.bossId, isBoss: true, panel: deriveCh2CombatPanelFromHost(c.host, 'v12_standard_t01'), txId: c.nextTx(`c2_b_${boss.bossId}`), timestamp: c.ts++ })
      );
    }
    if (m.mapId === 'XIII-05') {
      push('CH2_Q2_ANCHOR', 2, 1.5, (c) => completeCh2TimeAnchorAndGrantQ2(c.v13, { txPrefix: c.nextTx('c2_q2'), timestamp: c.ts++, hostState: c.host }));
    }
    if (m.mapId === 'XIII-08') {
      push('CH2_P03_S1', 2, 1.5, (c) => advanceCh2ProofP03(c.v13, { targetState: 'S1', txPrefix: c.nextTx('c2_p03_1'), timestamp: c.ts++ }));
      push('CH2_P03_S2', 2, 1.5, (c) => advanceCh2ProofP03(c.v13, { targetState: 'S2', txPrefix: c.nextTx('c2_p03_2'), timestamp: c.ts++ }));
      push('CH2_Q3_TRIAL', 2, 1.5, (c) => completeCh2TimeTrialAndGrantQ3(c.v13, { txPrefix: c.nextTx('c2_q3'), timestamp: c.ts++ }));
    }
    for (const q of CH2_MAIN_QUESTS.filter((x) => x.mapId === m.mapId && x.questId !== 'CH2_MQ_08')) {
      push(`CH2_MQ_${q.questId}`, 2, 1.5, (c) => completeCh2MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c2_${q.questId}`), timestamp: c.ts++ }));
    }
    for (const sq of CH2_SIDE_QUESTS.filter((x) => x.mapId === m.mapId)) {
      push(`CH2_SQ_${sq.questId}`, 2, 1.5, (c) => completeCh2SideQuest(c.v13, { questId: sq.questId, txId: c.nextTx(`c2_${sq.questId}`), timestamp: c.ts++ }));
    }
    for (const he of CH2_HIDDEN_EVENTS.filter((x) => x.mapId === m.mapId)) {
      push(`CH2_HE_${he.eventId}`, 2, 1.5, (c) => triggerCh2HiddenEvent(c.v13, { eventId: he.eventId, txId: c.nextTx(`c2_${he.eventId}`), timestamp: c.ts++ }));
    }
  }
  push('CH2_DF_S02', 2, 1.0, (c) => claimCh2DaoFruitDfS02(c.v13, { txPrefix: c.nextTx('c2_df02'), timestamp: c.ts++ }));
  push('CH2_MQ_08', 2, 1.5, (c) => completeCh2MainQuest(c.v13, { questId: 'CH2_MQ_08', txId: c.nextTx('c2_mq08'), timestamp: c.ts++ }));
  push('CH2_BT_T02', 2, 1.0, (c) => {
    const r = attemptCh2BreakthroughT02(c.v13, { txId: c.nextTx('c2_t02'), timestamp: c.ts++, hostCopperBalance: c.host.copper });
    if (r.ok) {
      c.host.copper = Math.max(0, c.host.copper - 4000);
    }
    return r;
  }, { isBreakthrough: 'T02' });

  // ==================== CHAPTER 3 ====================
  for (const m of CH3_MAP_DEFINITIONS) {
    push(`CH3_MAP_${m.mapId}`, 3, 0.5, (c) => enterCh3Map(c.v13, { mapId: m.mapId, txId: c.nextTx(`c3_m_${m.mapId}`), timestamp: c.ts++ }));
    for (const n of CH3_EXPLORATION_NODES.filter((x) => x.mapId === m.mapId && (m.mapId !== 'XIII-12' || x.indexInMap < 13))) {
      push(`CH3_NODE_${n.nodeId}`, 3, 1.5, (c) => {
        let cur = c.v13;
        if (n.requiredWorldState && cur.worldExploration.worldStateMode !== n.requiredWorldState) {
          const sw = switchCh2WorldState(cur, { targetWorldState: n.requiredWorldState as V13WorldStateMode, txId: c.nextTx(`c3_ws_${n.nodeId}`), timestamp: c.ts++ });
          if (!sw.ok) return sw;
          cur = sw.state;
        }
        return exploreCh3Node(cur, { nodeId: n.nodeId, txId: c.nextTx(`c3_n_${n.nodeId}`), timestamp: c.ts++ });
      });
    }
    if (m.mapId === 'XIII-09') {
      push('CH3_Q4_CAUSAL', 3, 1.5, (c) => completeCh3CausalTreeInitAndGrantQ4(c.v13, { txPrefix: c.nextTx('c3_q4'), timestamp: c.ts++, hostState: c.host }));
    }
    if (m.mapId === 'XIII-12') {
      push('CH3_P02_S1', 3, 1.5, (c) => advanceCh3ProofP02(c.v13, { targetState: 'S1', txPrefix: c.nextTx('c3_p02_1'), timestamp: c.ts++ }));
      push('CH3_Q5_CONVERGE', 3, 1.5, (c) => completeCh3CausalConvergeAndGrantQ5(c.v13, { txPrefix: c.nextTx('c3_q5'), timestamp: c.ts++ }));
    }
    const boss = CH3_BOSSES.find((b) => b.mapId === m.mapId);
    if (boss) {
      push(`CH3_BOSS_${boss.bossId}`, 3, 3.0, (c) =>
        fightCh3Target(c.v13, {
          targetId: boss.bossId,
          isBoss: true,
          panel: deriveCh3CombatPanelFromHost(c.host, c.v13.realmStage === 'T04' ? 'v12_t04' : c.v13.realmStage === 'T03' ? 'v12_t03' : 'v12_standard_t02'),
          txId: c.nextTx(`c3_b_${boss.bossId}`),
          timestamp: c.ts++,
        })
      );
    }
    if (m.mapId === 'XIII-09') {
      for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-09')) {
        push(`CH3_MQ_${q.questId}`, 3, 1.5, (c) => completeCh3MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c3_${q.questId}`), timestamp: c.ts++ }));
      }
    } else if (m.mapId === 'XIII-10') {
      for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-10')) {
        push(`CH3_MQ_${q.questId}`, 3, 1.5, (c) => completeCh3MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c3_${q.questId}`), timestamp: c.ts++ }));
      }
    } else if (m.mapId === 'XIII-11') {
      for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-11')) {
        push(`CH3_MQ_${q.questId}`, 3, 1.5, (c) => completeCh3MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c3_${q.questId}`), timestamp: c.ts++ }));
      }
      for (const nid of ['CT-B01-N01', 'CT-B01-N02', 'CT-B01-N03', 'CT-B01-N04', 'CT-B01-N05']) {
        push(`CH3_CAUSAL_${nid}`, 3, 1.0, (c) => advanceCh3CausalBranchNode(c.v13, { branchId: 'CT-B01', nodeId: nid, txId: c.nextTx(`c3_${nid}`), timestamp: c.ts++ }));
      }
    } else if (m.mapId === 'XIII-12') {
      push('CH3_P02_S2', 3, 1.5, (c) => advanceCh3ProofP02(c.v13, { targetState: 'S2', txPrefix: c.nextTx('c3_p02_2'), timestamp: c.ts++ }));
      push('CH3_DF_S03', 3, 1.0, (c) => claimCh3DaoFruitDfS03(c.v13, { txPrefix: c.nextTx('c3_df03'), timestamp: c.ts++ }));
      push('CH3_MQ_06', 3, 1.5, (c) => completeCh3MainQuest(c.v13, { questId: 'CH3_MQ_06', txId: c.nextTx('c3_mq06'), timestamp: c.ts++ }));
      push('CH3_BT_T03', 3, 1.0, (c) => {
        const r = attemptCh3BreakthroughT03(c.v13, { txId: c.nextTx('c3_t03'), timestamp: c.ts++, hostCopperBalance: c.host.copper });
        if (r.ok) c.host.copper = Math.max(0, c.host.copper - 5000);
        return r;
      }, { isBreakthrough: 'T03' });
      for (const n of CH3_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-12' && x.indexInMap >= 13)) {
        push(`CH3_NODE_${n.nodeId}`, 3, 1.5, (c) => {
          let cur = c.v13;
          if (n.requiredWorldState && cur.worldExploration.worldStateMode !== n.requiredWorldState) {
            const sw = switchCh2WorldState(cur, { targetWorldState: n.requiredWorldState as V13WorldStateMode, txId: c.nextTx(`c3_ws_${n.nodeId}`), timestamp: c.ts++ });
            if (!sw.ok) return sw;
            cur = sw.state;
          }
          return exploreCh3Node(cur, { nodeId: n.nodeId, txId: c.nextTx(`c3_n_${n.nodeId}`), timestamp: c.ts++ });
        });
      }
      push('CH3_POST_REV', 3, 1.5, (c) => completeCh3PostReverseTimeTrial(c.v13, { txPrefix: c.nextTx('c3_postrev'), timestamp: c.ts++ }));
      push('CH3_MQ_07', 3, 1.5, (c) => completeCh3MainQuest(c.v13, { questId: 'CH3_MQ_07', txId: c.nextTx('c3_mq07'), timestamp: c.ts++ }));
      push('CH3_DF_S04', 3, 1.0, (c) => claimCh3DaoFruitDfS04(c.v13, { txPrefix: c.nextTx('c3_df04'), timestamp: c.ts++ }));
      push('CH3_BT_T04', 3, 1.0, (c) => {
        const r = attemptCh3BreakthroughT04(c.v13, { txId: c.nextTx('c3_t04'), timestamp: c.ts++, hostCopperBalance: c.host.copper });
        if (r.ok) c.host.copper = Math.max(0, c.host.copper - 5000);
        return r;
      }, { isBreakthrough: 'T04' });
      push('CH3_MQ_08', 3, 1.5, (c) => completeCh3MainQuest(c.v13, { questId: 'CH3_MQ_08', txId: c.nextTx('c3_mq08'), timestamp: c.ts++ }));
    }
    for (const sq of CH3_SIDE_QUESTS.filter((x) => x.mapId === m.mapId)) {
      push(`CH3_SQ_${sq.questId}`, 3, 1.5, (c) => completeCh3SideQuest(c.v13, { questId: sq.questId, txId: c.nextTx(`c3_${sq.questId}`), timestamp: c.ts++ }));
    }
    for (const he of CH3_HIDDEN_EVENTS.filter((x) => x.mapId === m.mapId)) {
      push(`CH3_HE_${he.eventId}`, 3, 1.5, (c) => triggerCh3HiddenEvent(c.v13, { eventId: he.eventId, txId: c.nextTx(`c3_${he.eventId}`), timestamp: c.ts++ }));
    }
  }

  // ==================== CHAPTER 4 ====================
  for (const m of CH4_OFFICIAL_MAPS) {
    push(`CH4_MAP_${m.mapId}`, 4, 0.5, (c) => enterCh4Map(c.v13, { mapId: m.mapId, txId: c.nextTx(`c4_m_${m.mapId}`), timestamp: c.ts++ }));
    const mapNodes = CH4_EXPLORATION_NODES.filter((x) => x.mapId === m.mapId);
    const preNodes =
      m.mapId === 'XIII-13'
        ? mapNodes.filter((x) => x.requiredPermission !== 'Q6' && x.requiredPermission !== 'Q7')
        : m.mapId === 'XIII-16'
          ? mapNodes.filter((x) => x.requiredPermission !== 'Q7')
          : mapNodes;
    const postNodes =
      m.mapId === 'XIII-13'
        ? mapNodes.filter((x) => x.requiredPermission === 'Q6' || x.requiredPermission === 'Q7')
        : m.mapId === 'XIII-16'
          ? mapNodes.filter((x) => x.requiredPermission === 'Q7')
          : [];
    for (const n of preNodes) {
      push(`CH4_NODE_${n.nodeId}`, 4, 1.5, (c) => exploreCh4Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c4_n_${n.nodeId}`), timestamp: c.ts++ }));
    }
    if (m.mapId === 'XIII-13') {
      push('CH4_Q6', 4, 1.5, (c) => completeCh4DaoConstructAndGrantQ6(c.v13, { txId: c.nextTx('c4_q6'), timestamp: c.ts++ }));
    } else if (m.mapId === 'XIII-14') {
      push('CH4_FUSION_HALL', 4, 1.5, (c) => unlockCh4FusionHall(c.v13, { txId: c.nextTx('c4_fh'), timestamp: c.ts++ }));
    } else if (m.mapId === 'XIII-15') {
      push('CH4_AUTH01_A2', 4, 1.5, (c) => completeCh4SuppressionTrialAndGrantAuth01A2(c.v13, { txId: c.nextTx('c4_a1a2'), timestamp: c.ts++ }));
    } else if (m.mapId === 'XIII-16') {
      push('CH4_Q7', 4, 1.5, (c) => completeCh4DaoEndTrialAndGrantQ7(c.v13, { txId: c.nextTx('c4_q7'), timestamp: c.ts++ }));
    }
    for (const n of postNodes) {
      push(`CH4_NODE_${n.nodeId}`, 4, 1.5, (c) => exploreCh4Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c4_n_${n.nodeId}`), timestamp: c.ts++ }));
    }
    const boss = CH4_BOSSES.find((b) => b.mapId === m.mapId);
    if (boss) {
      push(`CH4_BOSS_${boss.bossId}`, 4, 3.0, (c) => fightCh4Target(c.host, c.v13, { targetId: boss.bossId, txId: c.nextTx(`c4_b_${boss.bossId}`), timestamp: c.ts++ }));
    }
    for (const sq of CH4_SIDE_QUESTS.filter((x) => x.mapId === m.mapId)) {
      push(`CH4_SQ_${sq.questId}`, 4, 1.5, (c) => completeCh4SideQuest(c.v13, { questId: sq.questId, txId: c.nextTx(`c4_${sq.questId}`), timestamp: c.ts++ }));
    }
    for (const he of CH4_HIDDEN_EVENTS.filter((x) => x.mapId === m.mapId)) {
      push(`CH4_HE_${he.eventId}`, 4, 1.5, (c) => triggerCh4HiddenEvent(c.v13, { eventId: he.eventId, txId: c.nextTx(`c4_${he.eventId}`), timestamp: c.ts++ }));
    }
  }
  push('CH4_P01_S1', 4, 1.5, (c) => advanceCh4ProofP01(c.v13, { targetState: 'S1', txId: c.nextTx('c4_p01_1'), timestamp: c.ts++ }));
  push('CH4_P01_S2', 4, 1.5, (c) => advanceCh4ProofP01(c.v13, { targetState: 'S2', txId: c.nextTx('c4_p01_2'), timestamp: c.ts++ }));
  push('CH4_DF_S05', 4, 1.0, (c) => claimCh4DaoFruitDfS05(c.v13, { txId: c.nextTx('c4_df05'), timestamp: c.ts++ }));
  for (const q of CH4_MAIN_QUESTS) {
    push(`CH4_MQ_${q.questId}`, 4, 1.5, (c) => completeCh4MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c4_${q.questId}`), timestamp: c.ts++ }));
  }

  // ==================== CHAPTER 5 ====================
  push('CH5_MAP_XIII-17', 5, 0.5, (c) => enterCh5Map(c.v13, { mapId: 'XIII-17', txId: c.nextTx('c5_m17'), timestamp: c.ts++ }));
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage !== 'T05')) {
    push(`CH5_NODE_${n.nodeId}`, 5, 1.5, (c) => exploreCh5Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c5_${n.nodeId}`), timestamp: c.ts++ }));
  }
  push('CH5_BOSS_RB13', 5, 3.0, (c) => fightCh5Target(c.host, c.v13, { targetId: 'RB13', txId: c.nextTx('c5_rb13'), timestamp: c.ts++ }));
  push('CH5_BT_T05', 5, 1.0, (c) => performCh5T05Breakthrough(c.host, { txId: c.nextTx('c5_t05'), timestamp: c.ts++ }), { isBreakthrough: 'T05' });
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage === 'T05' && x.requiredPermission !== 'Q8')) {
    push(`CH5_NODE_${n.nodeId}`, 5, 1.5, (c) => exploreCh5Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c5_${n.nodeId}`), timestamp: c.ts++ }));
  }
  push('CH5_Q8_ANCHOR03', 5, 1.5, (c) => unlockCh5Q8Anchor03AndAuth05(c.v13, { txId: c.nextTx('c5_q8'), timestamp: c.ts++, hostState: c.host }));
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredPermission === 'Q8')) {
    push(`CH5_NODE_${n.nodeId}`, 5, 1.5, (c) => exploreCh5Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c5_${n.nodeId}`), timestamp: c.ts++ }));
  }
  push('CH5_MAP_XIII-18', 5, 0.5, (c) => enterCh5Map(c.v13, { mapId: 'XIII-18', txId: c.nextTx('c5_m18'), timestamp: c.ts++ }));
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-18')) {
    push(`CH5_NODE_${n.nodeId}`, 5, 1.5, (c) => exploreCh5Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c5_${n.nodeId}`), timestamp: c.ts++ }));
  }
  push('CH5_BOSS_RB14', 5, 3.0, (c) => fightCh5Target(c.host, c.v13, { targetId: 'RB14', txId: c.nextTx('c5_rb14'), timestamp: c.ts++ }));
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-17' || x.mapId === 'XIII-18')) {
    push(`CH5_MQ_${q.questId}`, 5, 1.5, (c) => completeCh5MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c5_${q.questId}`), timestamp: c.ts++ }));
  }
  push('CH5_MAP_XIII-19', 5, 0.5, (c) => enterCh5Map(c.v13, { mapId: 'XIII-19', txId: c.nextTx('c5_m19'), timestamp: c.ts++ }));
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-19')) {
    push(`CH5_NODE_${n.nodeId}`, 5, 1.5, (c) => {
      let cur = c.v13;
      if ((cur.ch5Content?.existenceStability ?? 100) < 25) {
        const ev = evacuateCh5FromCriticalZone(cur, { txId: c.nextTx(`c5_evac_${n.nodeId}`), timestamp: c.ts++ });
        if (ev.ok) cur = ev.state;
        const rec = recoverCh5ExistenceStability(cur, { source: 'ANCHOR_03', txId: c.nextTx(`c5_rec_${n.nodeId}`), timestamp: c.ts++ });
        if (rec.ok) cur = rec.state;
        const re = enterCh5Map(cur, { mapId: 'XIII-19', txId: c.nextTx(`c5_rem19_${n.nodeId}`), timestamp: c.ts++ });
        if (re.ok) cur = re.state;
      }
      if (n.requiredWorldState && cur.worldExploration.worldStateMode !== n.requiredWorldState) {
        const sw = switchCh5WorldState(cur, { targetState: n.requiredWorldState as V13WorldStateMode, txId: c.nextTx(`c5_ws_${n.nodeId}`), timestamp: c.ts++ });
        if (sw.ok) cur = sw.state;
      }
      return exploreCh5Node(cur, { nodeId: n.nodeId, txId: c.nextTx(`c5_${n.nodeId}`), timestamp: c.ts++ });
    });
  }
  push('CH5_BOSS_RB15', 5, 3.0, (c) => fightCh5Target(c.host, c.v13, { targetId: 'RB15', txId: c.nextTx('c5_rb15'), timestamp: c.ts++ }));
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-19')) {
    push(`CH5_MQ_${q.questId}`, 5, 1.5, (c) => completeCh5MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c5_${q.questId}`), timestamp: c.ts++ }));
  }
  push('CH5_MAP_XIII-20', 5, 0.5, (c) => enterCh5Map(c.v13, { mapId: 'XIII-20', txId: c.nextTx('c5_m20'), timestamp: c.ts++ }));
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-20')) {
    push(`CH5_NODE_${n.nodeId}`, 5, 1.5, (c) => exploreCh5Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c5_${n.nodeId}`), timestamp: c.ts++ }));
  }
  push('CH5_BOSS_CB05', 5, 3.0, (c) => fightCh5Target(c.host, c.v13, { targetId: 'CB05', txId: c.nextTx('c5_cb05'), timestamp: c.ts++ }));
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-20')) {
    push(`CH5_MQ_${q.questId}`, 5, 1.5, (c) => completeCh5MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c5_${q.questId}`), timestamp: c.ts++ }));
  }
  for (const sq of CH5_SIDE_QUESTS) {
    push(`CH5_SQ_${sq.questId}`, 5, 1.5, (c) => completeCh5SideQuest(c.v13, { questId: sq.questId, txId: c.nextTx(`c5_${sq.questId}`), timestamp: c.ts++ }));
  }
  for (const he of CH5_HIDDEN_EVENTS) {
    push(`CH5_HE_${he.eventId}`, 5, 1.5, (c) => triggerCh5HiddenEvent(c.v13, { eventId: he.eventId, txId: c.nextTx(`c5_${he.eventId}`), timestamp: c.ts++ }));
  }
  push('CH5_P04', 5, 1.5, (c) => completeCh5P04Proof(c.v13, { txId: c.nextTx('c5_p04'), timestamp: c.ts++ }));
  push('CH5_DF_S06', 5, 1.0, (c) => claimCh5DfS06(c.v13, { txId: c.nextTx('c5_df06'), timestamp: c.ts++ }));
  push('CH5_BT_T06', 5, 1.0, (c) => performCh5T06Breakthrough(c.host, { txId: c.nextTx('c5_t06'), timestamp: c.ts++ }), { isBreakthrough: 'T06' });
  push('CH5_CLOSE', 5, 0.5, (c) => closeCh5Chapter(c.v13, { txId: c.nextTx('c5_close'), timestamp: c.ts++ }));

  // ==================== CHAPTER 6 ====================
  push('CH6_MAP_XIII-21', 6, 0.5, (c) => enterCh6Map(c.v13, { mapId: 'XIII-21', txId: c.nextTx('c6_m21'), timestamp: c.ts++ }));
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-21' && x.requiredStage === 'T06')) {
    push(`CH6_NODE_${n.nodeId}`, 6, 1.5, (c) => exploreCh6Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c6_${n.nodeId}`), timestamp: c.ts++ }));
  }
  push('CH6_BOSS_RB16', 6, 3.0, (c) => fightCh6Target(c.host, c.v13, { targetId: 'RB16', txId: c.nextTx('c6_rb16'), timestamp: c.ts++ }));
  push('CH6_DF_S07', 6, 1.0, (c) => claimCh6DfS07(c.v13, { txId: c.nextTx('c6_df07'), timestamp: c.ts++ }));
  push('CH6_BT_T07', 6, 1.0, (c) => performCh6T07Breakthrough(c.host, { txId: c.nextTx('c6_t07'), timestamp: c.ts++ }), { isBreakthrough: 'T07' });
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-21' && x.requiredStage === 'T07')) {
    push(`CH6_NODE_${n.nodeId}`, 6, 1.5, (c) => exploreCh6Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c6_${n.nodeId}`), timestamp: c.ts++ }));
  }
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-21')) {
    push(`CH6_MQ_${q.questId}`, 6, 1.5, (c) => completeCh6MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c6_${q.questId}`), timestamp: c.ts++ }));
  }
  push('CH6_MAP_XIII-22', 6, 0.5, (c) => enterCh6Map(c.v13, { mapId: 'XIII-22', txId: c.nextTx('c6_m22'), timestamp: c.ts++ }));
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-22')) {
    push(`CH6_NODE_${n.nodeId}`, 6, 1.5, (c) => exploreCh6Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c6_${n.nodeId}`), timestamp: c.ts++ }));
  }
  for (const trial of V13_SIX_TRUE_SELF_TRIALS.slice(0, 4)) {
    push(`CH6_TRIAL_${trial.trialId}`, 6, 2.5, (c) => runCh6TrueSelfTrial(c.host, c.v13, { trialId: trial.trialId, difficulty: '问道', txId: c.nextTx(`c6_${trial.trialId}`), timestamp: c.ts++ }));
  }
  push('CH6_BOSS_RB17', 6, 3.0, (c) => fightCh6Target(c.host, c.v13, { targetId: 'RB17', txId: c.nextTx('c6_rb17'), timestamp: c.ts++ }));
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-22')) {
    push(`CH6_MQ_${q.questId}`, 6, 1.5, (c) => completeCh6MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c6_${q.questId}`), timestamp: c.ts++ }));
  }
  push('CH6_MAP_XIII-23', 6, 0.5, (c) => enterCh6Map(c.v13, { mapId: 'XIII-23', txId: c.nextTx('c6_m23'), timestamp: c.ts++ }));
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-23')) {
    push(`CH6_NODE_${n.nodeId}`, 6, 1.5, (c) => exploreCh6Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c6_${n.nodeId}`), timestamp: c.ts++ }));
  }
  for (const trial of V13_SIX_TRUE_SELF_TRIALS.slice(4)) {
    push(`CH6_TRIAL_${trial.trialId}`, 6, 2.5, (c) => runCh6TrueSelfTrial(c.host, c.v13, { trialId: trial.trialId, difficulty: '问道', txId: c.nextTx(`c6_${trial.trialId}`), timestamp: c.ts++ }));
  }
  push('CH6_BOSS_RB18', 6, 3.0, (c) => fightCh6Target(c.host, c.v13, { targetId: 'RB18', txId: c.nextTx('c6_rb18'), timestamp: c.ts++ }));
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-23')) {
    push(`CH6_MQ_${q.questId}`, 6, 1.5, (c) => completeCh6MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c6_${q.questId}`), timestamp: c.ts++ }));
  }
  push('CH6_MAP_XIII-24', 6, 0.5, (c) => enterCh6Map(c.v13, { mapId: 'XIII-24', txId: c.nextTx('c6_m24'), timestamp: c.ts++ }));
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24' && x.requiredPermission === 'Q8')) {
    push(`CH6_NODE_${n.nodeId}`, 6, 1.5, (c) => exploreCh6Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c6_${n.nodeId}`), timestamp: c.ts++ }));
  }
  push('CH6_BOSS_CB06', 6, 3.0, (c) => fightCh6Target(c.host, c.v13, { targetId: 'CB06', txId: c.nextTx('c6_cb06'), timestamp: c.ts++ }));
  push('CH6_Q9', 6, 1.5, (c) => unlockCh6Q9Permission(c.v13, { txId: c.nextTx('c6_q9'), timestamp: c.ts++ }));
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24' && x.requiredPermission === 'Q9' && x.requiredStage !== 'T08')) {
    push(`CH6_NODE_${n.nodeId}`, 6, 1.5, (c) => exploreCh6Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c6_${n.nodeId}`), timestamp: c.ts++ }));
  }
  push('CH6_P06', 6, 1.5, (c) => completeCh6P06Proof(c.v13, { txId: c.nextTx('c6_p06'), timestamp: c.ts++ }));
  push('CH6_DF_S08', 6, 1.0, (c) => claimCh6DfS08(c.v13, { txId: c.nextTx('c6_df08'), timestamp: c.ts++ }));
  push('CH6_BT_T08', 6, 1.0, (c) => performCh6T08Breakthrough(c.host, { txId: c.nextTx('c6_t08'), timestamp: c.ts++ }), { isBreakthrough: 'T08' });
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24' && x.requiredStage === 'T08')) {
    push(`CH6_NODE_${n.nodeId}`, 6, 1.5, (c) => exploreCh6Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c6_${n.nodeId}`), timestamp: c.ts++ }));
  }
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-24')) {
    push(`CH6_MQ_${q.questId}`, 6, 1.5, (c) => completeCh6MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c6_${q.questId}`), timestamp: c.ts++ }));
  }
  for (const sq of CH6_SIDE_QUESTS) {
    push(`CH6_SQ_${sq.questId}`, 6, 1.5, (c) => completeCh6SideQuest(c.v13, { questId: sq.questId, txId: c.nextTx(`c6_${sq.questId}`), timestamp: c.ts++ }));
  }
  for (const he of CH6_HIDDEN_EVENTS) {
    push(`CH6_HE_${he.eventId}`, 6, 1.5, (c) => triggerCh6HiddenEvent(c.v13, { eventId: he.eventId, txId: c.nextTx(`c6_${he.eventId}`), timestamp: c.ts++ }));
  }
  push('CH6_CLOSE', 6, 0.5, (c) => closeCh6Chapter(c.v13, { txId: c.nextTx('c6_close'), timestamp: c.ts++ }));

  // ==================== CHAPTER 7 ====================
  const pushResearch = (rid: string) => {
    const def = CH7_PRIMORDIAL_RESEARCH.find((r) => r.researchId === rid)!;
    push(`CH7_RES_${rid}`, 7, 1.5, (c) => {
      let cur = c.v13;
      for (const stg of ['evidence_collected', 'analyzed', 'verified'] as const) {
        const r = advanceCh7PrimordialResearch(cur, {
          researchId: rid,
          targetStage: stg,
          evidenceIds: stg === 'evidence_collected' ? def.requiredEvidenceIds : undefined,
          crossVerified: stg === 'verified' ? def.requiresCrossVerification : undefined,
          txId: c.nextTx(`c7_${rid}_${stg}`),
          timestamp: c.ts++,
        });
        if (!r.ok) return r;
        cur = r.state;
      }
      return { ok: true, state: cur };
    });
  };
  push('CH7_INIT', 7, 0.5, (c) => initCh7Content(c.v13, { txId: c.nextTx('c7_init'), timestamp: c.ts++ }));
  push('CH7_WH24', 7, 0.5, (c) => claimCh7Xiii24DeferredWorldHeart(c.v13, { txId: c.nextTx('c7_wh24'), timestamp: c.ts++ }));
  const ch7MapPlan: Array<{ mapId: 'XIII-25' | 'XIII-26' | 'XIII-27'; rids: string[]; bossId: string }> = [
    { mapId: 'XIII-25', rids: ['PR-01', 'PR-02', 'PR-03'], bossId: 'RB19' },
    { mapId: 'XIII-26', rids: ['PR-04', 'PR-05', 'PR-06'], bossId: 'RB20' },
    { mapId: 'XIII-27', rids: ['PR-07', 'PR-08', 'PR-09'], bossId: 'RB21' },
  ];
  for (const mp of ch7MapPlan) {
    push(`CH7_MAP_${mp.mapId}`, 7, 0.5, (c) => enterCh7Map(c.v13, { mapId: mp.mapId, txId: c.nextTx(`c7_${mp.mapId}`), timestamp: c.ts++ }));
    for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === mp.mapId)) {
      push(`CH7_NODE_${n.nodeId}`, 7, 1.5, (c) => exploreCh7Node(c.v13, { nodeId: n.nodeId, isOffline: false, txId: c.nextTx(`c7_${n.nodeId}`), timestamp: c.ts++ }));
    }
    for (const rid of mp.rids) pushResearch(rid);
    push(`CH7_BOSS_${mp.bossId}`, 7, 3.0, (c) => fightCh7Target(c.v13, { targetId: mp.bossId, isBoss: true, hostGameState: c.host, txId: c.nextTx(`c7_${mp.bossId}`), timestamp: c.ts++ }));
    for (const q of CH7_MAIN_QUESTS.filter((x) => x.mapId === mp.mapId)) {
      push(`CH7_MQ_${q.questId}`, 7, 1.5, (c) => completeCh7MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c7_${q.questId}`), timestamp: c.ts++ }));
    }
  }
  push('CH7_DF_S09', 7, 1.0, (c) => claimCh7DfS09(c.v13, { txId: c.nextTx('c7_df09'), timestamp: c.ts++ }));
  push('CH7_BT_T09', 7, 1.0, (c) => performCh7T09Breakthrough(c.v13, c.host, { txId: c.nextTx('c7_t09'), timestamp: c.ts++ }), { isBreakthrough: 'T09' });
  push('CH7_MAP_XIII-28', 7, 0.5, (c) => enterCh7Map(c.v13, { mapId: 'XIII-28', txId: c.nextTx('c7_m28'), timestamp: c.ts++ }));
  for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-28' && x.requiredPermission === 'Q9')) {
    push(`CH7_NODE_${n.nodeId}`, 7, 1.5, (c) => exploreCh7Node(c.v13, { nodeId: n.nodeId, isOffline: false, txId: c.nextTx(`c7_${n.nodeId}`), timestamp: c.ts++ }));
  }
  pushResearch('PR-10');
  pushResearch('PR-11');
  for (const nid of ['CT-B07-N01', 'CT-B07-N02', 'CT-B07-N03', 'CT-B07-N04', 'CT-B07-N05']) {
    push(`CH7_CAUSAL_${nid}`, 7, 1.0, (c) => executeCh7CtB07Node(c.v13, { nodeId: nid, txId: c.nextTx(`c7_${nid}`), timestamp: c.ts++ }));
  }
  push('CH7_P07_S1', 7, 1.5, (c) => advanceCh7P07Proof(c.v13, { targetState: 'S1', txId: c.nextTx('c7_p07_1'), timestamp: c.ts++ }));
  push('CH7_BOSS_CB07', 7, 3.0, (c) => fightCh7Target(c.v13, { targetId: 'CB07', isBoss: true, hostGameState: c.host, txId: c.nextTx('c7_cb07'), timestamp: c.ts++ }));
  push('CH7_Q10', 7, 1.5, (c) => grantCh7Q10Permission(c.v13, { txId: c.nextTx('c7_q10'), timestamp: c.ts++ }));
  push('CH7_AUTH04_A4', 7, 1.5, (c) => unlockCh7Auth04A4Qualification(c.v13, { txId: c.nextTx('c7_a04a4'), timestamp: c.ts++ }));
  for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-28' && x.requiredPermission === 'Q10' && x.requiredStage !== 'T10')) {
    push(`CH7_NODE_${n.nodeId}`, 7, 1.5, (c) => exploreCh7Node(c.v13, { nodeId: n.nodeId, isOffline: false, txId: c.nextTx(`c7_${n.nodeId}`), timestamp: c.ts++ }));
  }
  pushResearch('PR-12');
  push('CH7_P07_S2', 7, 1.5, (c) => advanceCh7P07Proof(c.v13, { targetState: 'S2', txId: c.nextTx('c7_p07_2'), timestamp: c.ts++ }));
  push('CH7_DF_S10', 7, 1.0, (c) => claimCh7DfS10(c.v13, { txId: c.nextTx('c7_df10'), timestamp: c.ts++ }));
  for (const q of CH7_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-28')) {
    push(`CH7_MQ_${q.questId}`, 7, 1.5, (c) => completeCh7MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c7_${q.questId}`), timestamp: c.ts++ }));
  }
  for (const sq of CH7_SIDE_QUESTS) {
    push(`CH7_SQ_${sq.questId}`, 7, 1.5, (c) => completeCh7SideQuest(c.v13, { questId: sq.questId, txId: c.nextTx(`c7_${sq.questId}`), timestamp: c.ts++ }));
  }
  for (const he of CH7_HIDDEN_EVENTS) {
    push(`CH7_HE_${he.eventId}`, 7, 1.5, (c) => triggerCh7HiddenEvent(c.v13, { eventId: he.eventId, txId: c.nextTx(`c7_${he.eventId}`), timestamp: c.ts++ }));
  }
  push('CH7_BT_T10', 7, 1.0, (c) => performCh7T10Breakthrough(c.v13, c.host, { txId: c.nextTx('c7_t10'), timestamp: c.ts++ }), { isBreakthrough: 'T10' });
  for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-28' && x.requiredStage === 'T10')) {
    push(`CH7_NODE_${n.nodeId}`, 7, 1.5, (c) => exploreCh7Node(c.v13, { nodeId: n.nodeId, isOffline: false, txId: c.nextTx(`c7_${n.nodeId}`), timestamp: c.ts++ }));
  }
  push('CH7_CLOSE', 7, 0.5, (c) => closeCh7Chapter(c.v13, { txId: c.nextTx('c7_close'), timestamp: c.ts++ }));

  // ==================== CHAPTER 8 ====================
  push('CH8_INIT', 8, 0.5, (c) => initCh8Content(c.v13, { txId: c.nextTx('c8_init'), timestamp: c.ts++ }));
  push('CH8_CONTINUITY', 8, 1.5, (c) => {
    let cur = c.v13;
    const d = toggleCh8LifeDeathState(cur, { targetState: 'DEATH', txId: c.nextTx('c8_d'), timestamp: c.ts++ });
    if (!d.ok) return d;
    cur = d.state;
    const v = verifyCh8ExistenceContinuity(cur, { txId: c.nextTx('c8_cont'), timestamp: c.ts++ });
    if (!v.ok) return v;
    cur = v.state;
    return toggleCh8LifeDeathState(cur, { targetState: 'LIFE', txId: c.nextTx('c8_l'), timestamp: c.ts++ });
  });
  for (const n of CH8_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-29')) {
    push(`CH8_NODE_${n.nodeId}`, 8, 1.5, (c) => exploreCh8Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c8_${n.nodeId}`), timestamp: c.ts++ }));
  }
  push('CH8_P05_S1', 8, 1.5, (c) => advanceCh8P05Proof(c.v13, { targetState: 'S1', txId: c.nextTx('c8_p05_1'), timestamp: c.ts++ }));
  push('CH8_P05_S2', 8, 1.5, (c) => advanceCh8P05Proof(c.v13, { targetState: 'S2', txId: c.nextTx('c8_p05_2'), timestamp: c.ts++ }));
  push('CH8_AUTH06_Q2', 8, 1.0, (c) => unlockCh8Auth06Qualification(c.v13, { tier: 2, txId: c.nextTx('c8_a06_2'), timestamp: c.ts++ }));
  push('CH8_AUTH06_Q4', 8, 1.0, (c) => unlockCh8Auth06Qualification(c.v13, { tier: 4, txId: c.nextTx('c8_a06_4'), timestamp: c.ts++ }));
  push('CH8_BOSS_RB22', 8, 3.0, (c) => fightCh8Target(c.host, { targetId: 'RB22', isBoss: true, counterMode: 'optimal', txId: c.nextTx('c8_rb22'), timestamp: c.ts++ }));
  push('CH8_MQ_01', 8, 1.5, (c) => completeCh8MainQuest(c.v13, { questId: 'CH8-MQ-01', txId: c.nextTx('c8_mq01'), timestamp: c.ts++ }));
  push('CH8_MQ_02', 8, 1.5, (c) => completeCh8MainQuest(c.v13, { questId: 'CH8-MQ-02', txId: c.nextTx('c8_mq02'), timestamp: c.ts++ }));
  for (const sq of CH8_SIDE_QUESTS.filter((x) => x.mapId === 'XIII-29')) {
    push(`CH8_SQ_${sq.questId}`, 8, 1.5, (c) => completeCh8SideQuest(c.v13, { questId: sq.questId, txId: c.nextTx(`c8_${sq.questId}`), timestamp: c.ts++ }));
  }
  for (const he of CH8_HIDDEN_EVENTS.filter((x) => x.mapId === 'XIII-29')) {
    push(`CH8_HE_${he.eventId}`, 8, 1.5, (c) => triggerCh8HiddenEvent(c.v13, { eventId: he.eventId, txId: c.nextTx(`c8_${he.eventId}`), timestamp: c.ts++ }));
  }
  push('CH8_DF_S11', 8, 1.0, (c) => claimCh8DfS11(c.v13, { txId: c.nextTx('c8_df11'), timestamp: c.ts++ }));
  push('CH8_BT_T11', 8, 1.0, (c) => performCh8T11Breakthrough(c.host, { txId: c.nextTx('c8_t11'), timestamp: c.ts++ }), { isBreakthrough: 'T11' });
  push('CH8_MQ_03', 8, 1.5, (c) => completeCh8MainQuest(c.v13, { questId: 'CH8-MQ-03', txId: c.nextTx('c8_mq03'), timestamp: c.ts++ }));
  push('CH8_MAP_XIII-30', 8, 0.5, (c) => enterCh8Map(c.v13, { mapId: 'XIII-30', txId: c.nextTx('c8_m30'), timestamp: c.ts++ }));
  for (const n of CH8_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-30')) {
    push(`CH8_NODE_${n.nodeId}`, 8, 1.5, (c) => exploreCh8Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c8_${n.nodeId}`), timestamp: c.ts++ }));
  }
  push('CH8_FORMLESS', 8, 1.5, (c) => completeCh8FormlessStudy(c.v13, { txId: c.nextTx('c8_formless'), timestamp: c.ts++ }));
  push('CH8_ANCHOR04', 8, 1.5, (c) => completeCh8Anchor04Ritual(c.v13, { txId: c.nextTx('c8_a04'), timestamp: c.ts++, hostState: c.host }));
  push('CH8_AUTH07_A4', 8, 1.5, (c) => unlockCh8Auth07A4Qualification(c.v13, { txId: c.nextTx('c8_a07a4'), timestamp: c.ts++ }));
  push('CH8_DF_S12_PRE', 8, 1.0, (c) => claimCh8DfS12Pre(c.v13, { txId: c.nextTx('c8_df12pre'), timestamp: c.ts++ }));
  push('CH8_BOSS_RB23', 8, 3.0, (c) => fightCh8Target(c.host, { targetId: 'RB23', isBoss: true, counterMode: 'optimal', txId: c.nextTx('c8_rb23'), timestamp: c.ts++ }));

  // C_AUTH_UNIFY_CERT: invoke the real production ch8Engine wrapper with genuine hostState (D216-B atomic 50,000 copper deduction)
  push('CH8_C_AUTH_UNIFY_CERT', 8, 1.5, (c) => {
    return certifyCh8SevenAuthorityUnification(c.v13, {
      txId: c.nextTx('c8_unify_cert'),
      timestamp: c.ts++,
      hostState: c.host,
    });
  }, { isAuthorityCert: true });

  for (const st of CH8_T12_RITUAL_STAGES) {
    push(`CH8_RITUAL_${st.stageId}`, 8, 1.0, (c) => advanceCh8T12RitualStage(c.v13, { stageId: st.stageId, txId: c.nextTx(`c8_rit_${st.stageId}`), timestamp: c.ts++ }));
  }
  push('CH8_BT_T12', 8, 1.5, (c) => performCh8T12Breakthrough(c.host, { txId: c.nextTx('c8_t12'), timestamp: c.ts++ }), { isBreakthrough: 'T12' });
  for (const q of CH8_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-30')) {
    push(`CH8_MQ_${q.questId}`, 8, 1.5, (c) => completeCh8MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c8_${q.questId}`), timestamp: c.ts++ }));
  }
  for (const sq of CH8_SIDE_QUESTS.filter((x) => x.mapId === 'XIII-30')) {
    push(`CH8_SQ_${sq.questId}`, 8, 1.5, (c) => completeCh8SideQuest(c.v13, { questId: sq.questId, txId: c.nextTx(`c8_${sq.questId}`), timestamp: c.ts++ }));
  }
  for (const he of CH8_HIDDEN_EVENTS.filter((x) => x.mapId === 'XIII-30')) {
    push(`CH8_HE_${he.eventId}`, 8, 1.5, (c) => triggerCh8HiddenEvent(c.v13, { eventId: he.eventId, txId: c.nextTx(`c8_${he.eventId}`), timestamp: c.ts++ }));
  }

  // M06: Guardian Ending (eternal_guardian) at T12/Q11 before FB01 (per D93 cumulative tiering: +2 TM -> then FB01 -> transcend_all_worlds +2 TM)
  push('CH8_MAP_XIII-32_GUARDIAN', 8, 0.5, (c) => enterCh8Map(c.v13, { mapId: 'XIII-32', txId: c.nextTx('c8_m32_g'), timestamp: c.ts++ }));
  push('CH8_MQ_08', 8, 1.5, (c) => completeCh8MainQuest(c.v13, { questId: 'CH8-MQ-08', txId: c.nextTx('c8_mq08'), timestamp: c.ts++ }));
  push('CH8_ENDING_GUARDIAN', 8, 1.0, (c) => chooseCh8Ending(c.v13, { endingId: 'eternal_guardian', playerConfirmedSelection: true, txId: c.nextTx('c8_end_g'), timestamp: c.ts++ }), { incomeCategory: 'ENDING_REWARD' });

  // M07: XIII-31 -> FB01 -> Q12 -> transcend_all_worlds
  push('CH8_MAP_XIII-31', 8, 0.5, (c) => enterCh8Map(c.v13, { mapId: 'XIII-31', txId: c.nextTx('c8_m31'), timestamp: c.ts++ }));
  for (const n of CH8_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-31')) {
    push(`CH8_NODE_${n.nodeId}`, 8, 1.5, (c) => exploreCh8Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c8_${n.nodeId}`), timestamp: c.ts++ }));
  }
  push('CH8_BOSS_FB01', 8, 4.0, (c) => runCh8Fb01EncounterAndCommit(c.host, { isOnlineRealRun: true, cohort: 'std', txId: c.nextTx('c8_fb01'), timestamp: c.ts++ }));
  for (const q of CH8_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-31')) {
    push(`CH8_MQ_${q.questId}`, 8, 1.5, (c) => completeCh8MainQuest(c.v13, { questId: q.questId, txId: c.nextTx(`c8_${q.questId}`), timestamp: c.ts++ }));
  }
  for (const sq of CH8_SIDE_QUESTS.filter((x) => x.mapId === 'XIII-31')) {
    push(`CH8_SQ_${sq.questId}`, 8, 1.5, (c) => completeCh8SideQuest(c.v13, { questId: sq.questId, txId: c.nextTx(`c8_${sq.questId}`), timestamp: c.ts++ }));
  }
  for (const he of CH8_HIDDEN_EVENTS.filter((x) => x.mapId === 'XIII-31')) {
    push(`CH8_HE_${he.eventId}`, 8, 1.5, (c) => triggerCh8HiddenEvent(c.v13, { eventId: he.eventId, txId: c.nextTx(`c8_${he.eventId}`), timestamp: c.ts++ }));
  }
  for (const n of CH8_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-32')) {
    push(`CH8_NODE_${n.nodeId}`, 8, 1.5, (c) => exploreCh8Node(c.v13, { nodeId: n.nodeId, txId: c.nextTx(`c8_${n.nodeId}`), timestamp: c.ts++ }));
  }
  push('CH8_BOSS_RB24', 8, 3.0, (c) => fightCh8Target(c.host, { targetId: 'RB24', isBoss: true, counterMode: 'optimal', txId: c.nextTx('c8_rb24'), timestamp: c.ts++ }));
  for (const sq of CH8_SIDE_QUESTS.filter((x) => x.mapId === 'XIII-32')) {
    push(`CH8_SQ_${sq.questId}`, 8, 1.5, (c) => completeCh8SideQuest(c.v13, { questId: sq.questId, txId: c.nextTx(`c8_${sq.questId}`), timestamp: c.ts++ }));
  }
  for (const he of CH8_HIDDEN_EVENTS.filter((x) => x.mapId === 'XIII-32')) {
    push(`CH8_HE_${he.eventId}`, 8, 1.5, (c) => triggerCh8HiddenEvent(c.v13, { eventId: he.eventId, txId: c.nextTx(`c8_${he.eventId}`), timestamp: c.ts++ }));
  }
  push('CH8_ENDING_TRUE', 8, 1.0, (c) => chooseCh8Ending(c.v13, { endingId: 'transcend_all_worlds', playerConfirmedSelection: true, txId: c.nextTx('c8_end_true'), timestamp: c.ts++ }), { incomeCategory: 'ENDING_REWARD' });

  // ==================== CHAPTER 9 (8 HIDDEN MAPS XIII-H01..H08) ====================
  const hiddenMaps: readonly V13HiddenMapId[] = [
    'XIII-H01', 'XIII-H02', 'XIII-H03', 'XIII-H04',
    'XIII-H05', 'XIII-H06', 'XIII-H07', 'XIII-H08',
  ];
  for (const mapId of hiddenMaps) {
    push(`CH9_ENTER_${mapId}`, 9, 0.5, (c) => unlockAndEnterHiddenMap(c.v13, { mapId, txId: c.nextTx(`c9_e_${mapId}`), timestamp: c.ts++ }));
    for (const node of CH9_HIDDEN_NODES_BY_MAP[mapId]) {
      push(`CH9_NODE_${node.nodeId}`, 9, 1.5, (c) => exploreHiddenMapNode(c.v13, { nodeId: node.nodeId, txId: c.nextTx(`c9_${node.nodeId}`), timestamp: c.ts++ }));
    }
    for (const ev of CH9_HIDDEN_EVENTS.filter((e) => e.mapId === mapId)) {
      push(`CH9_HE_${ev.eventId}`, 9, 1.5, (c) => triggerCh9HiddenEvent(c.v13, { eventId: ev.eventId, txId: c.nextTx(`c9_${ev.eventId}`), timestamp: c.ts++ }));
    }
    push(`CH9_BOSS_${mapId}`, 9, 3.0, (c) => challengeHiddenMapBoss(c.host, { mapId, presetId: 'BP-01', txId: c.nextTx(`c9_b_${mapId}`), timestamp: c.ts++ }));
    push(`CH9_CHAIN_${mapId}`, 9, 1.5, (c) => completeHiddenQuestChain(c.v13, { mapId, txId: c.nextTx(`c9_hc_${mapId}`), timestamp: c.ts++ }));
  }

  return steps;
}

const TIER_EXECUTION_ORDER = [
  'MAINLINE_GRADUATION',
  'HIDDEN_GRADUATION_INCREMENTAL',
  'DEEP_GRADUATION_INCREMENTAL',
  'STANDARD_FULL_COLLECTION_INCREMENTAL',
  'OPTIONAL_EXTRA_GROWTH',
] as const;

const WORLD_IDS_ORDER: readonly V13WorldId[] = ['RW06', 'RW01', 'RW02', 'RW03', 'RW04', 'RW05'];

function createCheckpointAudit(checkpointId: string, day: number, timestampMs: number, host: GameState): SaveCheckpointAudit {
  const v13 = host.volume13!;
  const v13StateBytes = Buffer.byteLength(JSON.stringify(v13), 'utf8');
  const fullHostStateBytes = Buffer.byteLength(JSON.stringify(host), 'utf8');
  const wdcs1Text = exportEncryptedSave(host, timestampMs);
  const wdcs1ExportBytes = Buffer.byteLength(wdcs1Text, 'utf8');
  const wdcs1Sha256 = crypto.createHash('sha256').update(wdcs1Text).digest('hex');
  const reimp = importEncryptedSave(wdcs1Text, timestampMs);
  const roundtripOk =
    reimp.ok === true &&
    reimp.state !== undefined &&
    reimp.state.volume13?.realmStage === v13.realmStage &&
    reimp.state.volume13?.authorityTier === v13.authorityTier &&
    reimp.state.copper === host.copper &&
    V13_ALL9_RESOURCE_ORDER.filter((k) => k !== 'copper').every(
      (k) => (reimp.state!.volume13!.currencies[k as keyof V13Currencies] ?? 0) === (v13.currencies[k as keyof V13Currencies] ?? 0)
    );
  return {
    checkpointId,
    day,
    timestampMs,
    realmStage: v13.realmStage,
    authorityTier: v13.authorityTier,
    v13StateBytes,
    fullHostStateBytes,
    wdcs1ExportBytes,
    withinHardCeiling262144: v13StateBytes <= V13_SAVE_HARD_CEILING_BYTES,
    withinWarn98Pct: v13StateBytes <= V13_SAVE_WARN_THRESHOLD_BYTES,
    wdcs1RoundtripOk: roundtripOk,
    wdcs1Sha256,
    wdcs1Text,
  };
}

export function runRealLongTermArchetype(
  archetypeId: ArchetypeId,
  rootDir: string,
  simulatedDays = 365,
  options?: { diagnosticAllowOverCeiling?: boolean; postGraduationContinueDays?: number }
): ArchetypeSimulationResult {
  const policy = FROZEN_ARCHETYPE_POLICIES[archetypeId];
  const { host: initialHost, sha256: initialSaveSha256 } = loadAuthenticInitialSave(rootDir);
  const frozenActions = loadFrozen972Actions(rootDir);
  const actionsByTier = new Map<string, FrozenGrowthActionDef[]>();
  for (const t of TIER_EXECUTION_ORDER) actionsByTier.set(t, []);
  for (const a of frozenActions) {
    actionsByTier.get(a.graduationTier)?.push(a);
  }

  let host: GameState = structuredClone(initialHost);
  let v13: Volume13State = host.volume13!;
  const initialBal = readBalanceVec(host);
  const zeroPreInjectedV13Resources = V13_ALL9_RESOURCE_ORDER.filter((k) => k !== 'copper').every(
    (k) => initialBal[k] === 0
  );

  const storySteps = buildAuthenticStorySteps();
  let storyIdx = 0;

  const completedActionSet = new Set<string>();
  const blockedActionSet = new Set<string>();
  const seenPaymentActionIds = new Set<string>();
  let zeroDuplicateCharges = true;
  let zeroNegativeBalances = true;
  let zeroNaNValues = true;

  const totalIncome = zeroVec();
  const totalPaid = zeroVec();
  const incomeLedger: IncomeRecord[] = [];
  const paymentLedger: PaymentRecord[] = [];
  const settlementLogs: WorldSettlementLogRecord[] = [];
  const dailyBalances: DailyBalanceSnapshot[] = [];
  const d124ReserveRejections: D124ReserveRejectionRecord[] = [];
  const checkpoints: SaveCheckpointAudit[] = [];
  const defectsMap = new Map<string, DeterministicDefectRecord>();
  let batchPaymentTransactions = 0;

  let rw06PaidDay: number | null = null;
  let rw06Ws5Day: number | null = null;
  let rw06FirstYieldDay: number | null = null;
  let d124ProbeDone = false;
  let eternalLongevityAttemptedBlocked = false;

  const milestoneDays: Record<string, { day: number; ts: number; stage: string; perm: string }> = {
    M00: { day: 1, ts: BASE_START_EPOCH_MS, stage: v13.realmStage, perm: v13.authorityTier },
  };
  const recordMilestone = (id: string, day: number, ts: number) => {
    if (!milestoneDays[id]) {
      milestoneDays[id] = { day, ts, stage: v13.realmStage, perm: v13.authorityTier };
    }
  };
  const capturedCheckpointIds = new Set<string>();
  const maybeCaptureCheckpoint = (cpId: string, day: number, ts: number) => {
    if (capturedCheckpointIds.has(cpId)) return;
    capturedCheckpointIds.add(cpId);
    checkpoints.push(createCheckpointAudit(cpId, day, ts, host));
  };

  let seq = 1;
  let lastLoginMs = BASE_START_EPOCH_MS;
  let currentChapter = 1;

  const checkInvariants = () => {
    const bal = readBalanceVec(host);
    for (const k of V13_ALL9_RESOURCE_ORDER) {
      if (!Number.isFinite(bal[k]) || Number.isNaN(bal[k])) zeroNaNValues = false;
      if (bal[k] < 0) zeroNegativeBalances = false;
    }
  };

  const archShort = archetypeId === 'high_active' ? 'ha' : archetypeId === 'standard' ? 'st' : 'ca';
  const ctx: DriverMutableCtx = {
    host,
    v13,
    day: 1,
    loginIndex: 1,
    ts: BASE_START_EPOCH_MS,
    seq: 1,
    nextTx: (_tag: string) => `tx_${archShort}_d${ctx.day}_${seq++}`,
    sync: (nextV13: Volume13State, nextHost?: GameState) => {
      if (nextHost) {
        host = nextHost;
        host.volume13 = nextV13;
      } else {
        host.volume13 = nextV13;
      }
      v13 = nextV13;
      ctx.host = host;
      ctx.v13 = v13;
      checkInvariants();
    },
    recordIncome: (category, sourceId, before, after) => {
      const gained = diffPositive(after, before);
      if (hasAnyNonZero(gained)) {
        addVecInPlace(totalIncome, gained);
        incomeLedger.push({
          day: ctx.day,
          loginIndex: ctx.loginIndex,
          timestampMs: ctx.ts,
          category,
          sourceId,
          gained,
        });
      }
    },
    recordPayment: (actionId, subsystem, tier, callChain, txId, before, after, batchMode = false) => {
      const paid = diffSpent(before, after);
      if (seenPaymentActionIds.has(actionId)) {
        zeroDuplicateCharges = false;
      }
      seenPaymentActionIds.add(actionId);
      addVecInPlace(totalPaid, paid);
      if (batchMode) batchPaymentTransactions++;
      paymentLedger.push({
        day: ctx.day,
        loginIndex: ctx.loginIndex,
        timestampMs: ctx.ts,
        txId,
        actionId,
        subsystem,
        graduationTier: tier,
        callChain,
        paid,
        balanceBefore: before,
        balanceAfter: after,
        batchMode,
      });
    },
    completedActionSet,
  };

  // Helper: execute ordinary 24h offline settlement using current unlocked chapter's real production service
  const settleOrdinaryOffline = (elapsedMs: number) => {
    if (elapsedMs <= 0) return;
    const before = readBalanceVec(host);
    const txId = ctx.nextTx(`off_ch${currentChapter}`);
    let ok = false;
    let nextV13 = v13;
    if (currentChapter >= 8 && v13.ch8Content) {
      const r = settleCh8Offline(v13, { elapsedMs, strategy: 'resource_first', txId, timestamp: ctx.ts++ });
      ok = r.ok;
      nextV13 = r.state;
    } else if (currentChapter >= 7 && v13.ch7Content) {
      const r = settleCh7Offline(v13, { elapsedMs, txId, timestamp: ctx.ts++ });
      ok = r.ok;
      nextV13 = r.state;
    } else if (currentChapter >= 6 && v13.ch6Content) {
      const r = settleCh6Offline(v13, { elapsedMs, txId, timestamp: ctx.ts++ });
      ok = r.ok;
      nextV13 = r.state;
    } else if (currentChapter >= 5 && v13.ch5Content) {
      const r = settleCh5OfflineAndAutoExplore(v13, { elapsedMs, strategy: 'resource_first', mapId: 'XIII-19', txId, timestamp: ctx.ts++ });
      ok = r.ok;
      nextV13 = r.state;
    } else if (currentChapter >= 4 && v13.ch4Content) {
      const r = settleCh4OfflineAndAutoExplore(v13, { elapsedMs, strategy: 'resource_first', txId, timestamp: ctx.ts++ });
      ok = r.ok;
      nextV13 = r.state;
    } else if (currentChapter >= 3 && v13.ch3Content) {
      const r = settleCh3OfflineAndAutoExplore(v13, { nowMs: ctx.ts++, strategy: 'resource_first', txId });
      ok = r.ok;
      nextV13 = r.state;
    } else if (currentChapter >= 2 && v13.ch2Content) {
      const r = settleCh2OfflineAndAutoExplore(v13, { nowMs: ctx.ts++, strategy: 'resource_first', txId });
      ok = r.ok;
      nextV13 = r.state;
    } else {
      const r = settleCh1OfflineAndAutoExplore(v13, { nowMs: ctx.ts++, strategy: 'resource_first', txId });
      ok = r.ok;
      nextV13 = r.state;
    }
    if (ok) {
      ctx.sync(nextV13);
      const after = readBalanceVec(host);
      ctx.recordIncome('ORDINARY_OFFLINE_24H', `CH${currentChapter}_OFFLINE`, before, after);
      settlementLogs.push({
        day: ctx.day,
        loginIndex: ctx.loginIndex,
        timestampMs: ctx.ts,
        track: 'ORDINARY_24H',
        chapterOrWorlds: `CH${currentChapter}`,
        elapsedHours: Number((Math.min(elapsedMs, MS_PER_DAY) / 3_600_000).toFixed(2)),
        minted: diffPositive(after, before),
      });
    }
  };

  // Helper: settle 72h passive reconstructed worlds
  const settlePassiveWorlds = (nowMs: number) => {
    const passiveIds = v13.reconstructedWorlds.passiveWorldIds ?? [];
    if (passiveIds.length === 0) return;
    const before = readBalanceVec(host);
    const res = settlePassiveReconstructedWorlds(v13, nowMs, {
      txId: ctx.nextTx('world_settle'),
      claimToInventory: true,
    });
    if (res.ok) {
      ctx.sync(res.state);
      const after = readBalanceVec(host);
      const gained = diffPositive(after, before);
      if (hasAnyNonZero(gained)) {
        ctx.recordIncome('WORLD_PASSIVE_72H', `WORLDS:${passiveIds.join('+')}`, before, after);
        if (rw06FirstYieldDay === null && passiveIds.includes('RW06') && (gained.world_heart > 0 || gained.transcend_mark > 0)) {
          rw06FirstYieldDay = ctx.day;
        }
        settlementLogs.push({
          day: ctx.day,
          loginIndex: ctx.loginIndex,
          timestampMs: nowMs,
          track: 'WORLD_72H',
          chapterOrWorlds: passiveIds.join(','),
          elapsedHours: Number(
            (Object.values(res.elapsedHoursAppliedByWorld)[0] ?? 0).toFixed(2)
          ),
          minted: gained,
        });
      }
    }
  };

  // Helper: dynamic 3-world passive slot rotation based on remaining deficits
  const rotatePassiveWorldSlots = () => {
    const ws5Worlds = WORLD_IDS_ORDER.filter(
      (wid) => v13.reconstructedWorlds.worlds[wid]?.completionStage === 'WS5' && (v13.reconstructedWorlds.worlds[wid]?.worldEvolutionLevel ?? 0) >= 1
    );
    if (ws5Worlds.length === 0) return;
    const remNeed = zeroVec();
    const curBal = readBalanceVec(host);
    for (const a of frozenActions) {
      if (completedActionSet.has(a.actionId) || blockedActionSet.has(a.actionId)) continue;
      addVecInPlace(remNeed, a.costAll9);
    }
    const deficit = zeroVec();
    for (const k of V13_ALL9_RESOURCE_ORDER) {
      deficit[k] = Math.max(0, remNeed[k] - curBal[k]);
    }
    const scoreWorld = (wid: V13WorldId): number => {
      const def = V13_SIX_RECONSTRUCTED_WORLDS.find((w) => w.worldId === wid)!;
      let score = 0;
      for (const [ck, daily] of Object.entries(def.baseDailyYield) as [keyof V13Currencies, number][]) {
        if (!daily) continue;
        const d = deficit[ck as V13All9ResourceKey] ?? 0;
        const weight = ck === 'world_heart' ? 5000 : ck === 'transcend_mark' ? 4000 : ck === 'true_self_mark' ? 300 : ck === 'primal_source' ? 120 : ck === 'time_crystal' || ck === 'karma_shard' ? 40 : ck === 'void_essence' ? 25 : 1;
        score += d > 0 ? weight * (d / daily) : 0;
      }
      return score;
    };
    const ranked = [...ws5Worlds].sort((a, b) => scoreWorld(b) - scoreWorld(a));
    const desired = ranked.slice(0, 3);
    const current = v13.reconstructedWorlds.passiveWorldIds ?? [];
    const same = desired.length === current.length && desired.every((id) => current.includes(id));
    if (!same) {
      const res = setPassiveYieldWorldSlots(v13, desired, { txId: ctx.nextTx('rotate_worlds'), nowMs: ctx.ts++ });
      if (res.ok) ctx.sync(res.state);
    }
  };

  // Helper: advance reconstructed world development (WS1..WS5) for any world whose startup is already paid
  const developPaidWorlds = (remainingMins: { value: number }) => {
    for (const wid of WORLD_IDS_ORDER) {
      if (!v13.reconstructedWorlds.worldStartupPaidIds?.includes(wid)) continue;
      const wState = v13.reconstructedWorlds.worlds[wid];
      if (wState?.completionStage === 'WS5') continue;
      for (const spec of V13_WORLD_DEVELOPMENT_ACTIONS) {
        while (remainingMins.value >= policy.actionMinuteCosts.worldDevAction) {
          const ind = v13.reconstructedWorlds.worldIndicators?.[wid] ?? {
            stability: 0,
            prosperity: 0,
            daoIntegrity: 0,
            causalOrder: 0,
            lifeEvolution: 0,
          };
          if (ind[spec.targetIndicator] >= 100) break;
          if (v13.currencies.dao_origin < spec.daoOriginCost || v13.currencies.primal_source < spec.primalSourceCost) break;
          const res = performWorldDevelopmentAction(v13, wid, spec.actionType, {
            txId: ctx.nextTx(`wdev_${wid}_${spec.actionType}`),
            timestamp: ctx.ts++,
          });
          if (!res.ok) break;
          ctx.sync(res.state);
          remainingMins.value -= policy.actionMinuteCosts.worldDevAction;
        }
      }
      const curW2 = v13.reconstructedWorlds.worlds[wid];
      if (curW2 && curW2.completionStage === 'WS4' && remainingMins.value >= policy.actionMinuteCosts.worldBoss) {
        const before = readBalanceVec(host);
        const maxDaoLvl = Math.max(1, ...Object.values(v13.daosAndFusions.daoLevels ?? {}).map((x) => Number(x) || 1));
        const maxAuthLvl = Math.max(1, ...Object.values(v13.authoritiesAndProofs.authorityLevels ?? {}).map((x) => Number(x) || 1));
        const g7 = V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((b) => b.tier === 'G7')!;
        const worldProfile = buildV13CombatProfileForPreset('BP-01', {
          realmStage: v13.realmStage,
          baseLegacyDps: g7.rawDps,
          maxHp: g7.sheetHp,
          def: g7.sheetDef,
          daoLevel: Math.min(10, maxDaoLvl) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10,
          fusionTier: 3,
          authorityLevel: Math.min(5, maxAuthLvl) as 0 | 1 | 2 | 3 | 4 | 5,
        });
        const bossRes = challengeWorldBossAndCompleteWs5(v13, wid, worldProfile, {
          txId: ctx.nextTx(`wboss_${wid}`),
          timestamp: ctx.ts++,
        });
        if (bossRes.ok) {
          ctx.sync(bossRes.state);
          remainingMins.value -= policy.actionMinuteCosts.worldBoss;
          const after = readBalanceVec(host);
          ctx.recordIncome('WORLD_FIRST_CLEAR', `WB_${wid}`, before, after);
          if (wid === 'RW06' && rw06Ws5Day === null) {
            rw06Ws5Day = ctx.day;
            maybeCaptureCheckpoint('RW06_WS5_ONLINE', ctx.day, ctx.ts);
          }
          rotatePassiveWorldSlots();
        }
      }
    }
  };

  // Helper: execute a single frozen growth action through its real production service
  const tryExecuteGrowthAction = (a: FrozenGrowthActionDef): { executed: boolean; blocked: boolean; waited: boolean } => {
    if (completedActionSet.has(a.actionId) || blockedActionSet.has(a.actionId)) {
      return { executed: false, blocked: blockedActionSet.has(a.actionId), waited: false };
    }
    // REALM_BREAKTHROUGH & SEVEN_AUTHORITIES_CERT are executed in the real story queue
    if (a.subsystem === 'REALM_BREAKTHROUGH' || a.subsystem === 'SEVEN_AUTHORITIES_CERT') {
      return { executed: false, blocked: false, waited: true };
    }
    const bal = readBalanceVec(host);
    if (!canAfford(bal, a.costAll9)) {
      return { executed: false, blocked: false, waited: true };
    }

    const before = readBalanceVec(host);
    const txId = ctx.nextTx(`pay_${a.actionId}`);

    const handleDefect = (defectId: string, serviceLocation: string, errorCode: string, errorDetail: string, affectedMilestones: string[]) => {
      blockedActionSet.add(a.actionId);
      const prev = defectsMap.get(defectId);
      if (!prev) {
        defectsMap.set(defectId, {
          defectId,
          dayFirstObserved: ctx.day,
          timestampMs: ctx.ts,
          serviceLocation,
          errorCode,
          errorDetail,
          affectedActionIds: [a.actionId],
          affectedMilestones,
          minimalReproSummary: `Called production service without testFixtureSeal -> ${errorCode}: ${errorDetail}`,
        });
      } else {
        defectsMap.set(defectId, {
          ...prev,
          affectedActionIds: Array.from(new Set([...prev.affectedActionIds, a.actionId])),
        });
      }
    };

    const handleReserveReject = (errorCode: string) => {
      d124ReserveRejections.push({
        day: ctx.day,
        timestampMs: ctx.ts,
        attemptedAction: a.actionId,
        errorCode,
        isLiveProbe: false,
        worldHeartBefore: before.world_heart,
        transcendMarkBefore: before.transcend_mark,
        reserveActive: isOriginReconstructionReserveActive(v13),
      });
    };

    if (a.subsystem === 'DAO_CONSTRUCTION') {
      const curLv = v13.daosAndFusions.daoLevels[a.productionConfigId] ?? 0;
      const targetLv = Number(a.targetLevel.replace('D', ''));
      if (curLv >= targetLv) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      if (curLv !== targetLv - 1) return { executed: false, blocked: false, waited: true };
      const r = upgradeV13DaoLevel(v13, { daoId: a.productionConfigId, txId, timestamp: ctx.ts++, hostState: host });
      if (!r.ok) {
        if (r.errorCode === ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE) {
          handleReserveReject(r.errorCode);
          return { executed: false, blocked: false, waited: true };
        }
        if (r.errorCode === 'ERR_V13_DAO_D9_REQUIRES_TRIAL') {
          // D215/D221 formal production Nine-Dao Trial (real combat + real player state + WeakMap anti-forgery, zero testFixtureSeal)
          const trialBefore = readBalanceVec(host);
          const trialRes = challengeV13DaoTrial(host, {
            daoId: a.productionConfigId,
            isOnlineRealRun: true,
            isAutoExplore: false,
            isFixtureRun: false,
            runtimeMode: 'ONLINE_REAL',
            saveSlotId: 'slot_1',
            trustedSaveSlotId: 'slot_1',
            entryMapId: 'DAO_HALL',
            txId: ctx.nextTx(`dao_trial_${a.productionConfigId}`),
            timestamp: ctx.ts++,
            trustedNowMs: ctx.ts + 1000,
          });
          if (!trialRes.ok) {
            if (
              trialRes.errorCode === 'ERR_V13_DAO_TRIAL_DEFEATED' ||
              trialRes.errorCode === 'ERR_V13_DAO_TRIAL_DEFEAT' ||
              trialRes.errorCode === 'ERR_V13_DAO_TRIAL_REQUIRES_D8' ||
              trialRes.errorCode === 'ERR_V13_DAO_TRIAL_REQUIRES_Q6' ||
              trialRes.errorCode === 'ERR_V13_DAO_PERMISSION_NOT_MET'
            ) {
              return { executed: false, blocked: false, waited: true };
            }
            handleDefect(
              'DEFECT-RESUME-01',
              'src/game/volume13/domain/dao/daoTrialService.ts',
              trialRes.errorCode ?? r.errorCode,
              `${r.errorDetail} | challengeV13DaoTrial returned ${trialRes.errorCode}: ${trialRes.errorDetail}`,
              ['M08', 'M09', 'M10', 'M11', 'M12', 'M13']
            );
            return { executed: false, blocked: true, waited: false };
          }
          // Advance simulated clock by real combat duration (D221-D / D226 non-overlapping online window)
          ctx.ts += Math.max(60_000, Math.ceil(Math.max(1, trialRes.combat?.ttkSec ?? 1) * 1000) + 1000);
          ctx.sync(trialRes.state);
          ctx.recordIncome('STORY_ONE_TIME', `DAO_TRIAL_FIRST_CLEAR:${a.productionConfigId}`, trialBefore, readBalanceVec(host));
          const retryBefore = readBalanceVec(host);
          const retryTxId = ctx.nextTx(`growth_${a.actionId}_post_trial`);
          const retryRes = upgradeV13DaoLevel(v13, { daoId: a.productionConfigId, txId: retryTxId, timestamp: ctx.ts++, hostState: host });
          if (!retryRes.ok) {
            return { executed: false, blocked: false, waited: true };
          }
          ctx.sync(retryRes.state);
          ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'daoService.upgradeV13DaoLevel', retryTxId, retryBefore, readBalanceVec(host));
          completedActionSet.add(a.actionId);
          return { executed: true, blocked: false, waited: false };
        }
        return { executed: false, blocked: false, waited: true };
      }
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'daoService.upgradeV13DaoLevel', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      return { executed: true, blocked: false, waited: false };
    }

    if (a.subsystem === 'DAO_FUSION_BASIC') {
      const def = V13_BASIC_FUSIONS.find((f) => f.fusionId === a.productionConfigId);
      if (!def) return { executed: false, blocked: true, waited: false };
      const targetTier = Number(a.targetLevel.replace('T', '')) as 1 | 2 | 3;
      const curTier = v13.daosAndFusions.basicFusionLevels?.[def.fusionId] ?? 0;
      if (curTier >= targetTier) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      if (curTier !== targetTier - 1) return { executed: false, blocked: false, waited: true };
      const r = discoverAndResearchBasicFusion(v13, { daoA: def.daoA, daoB: def.daoB, targetTier, txId, timestamp: ctx.ts++, hostState: host });
      if (!r.ok) return { executed: false, blocked: false, waited: true };
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'fusionService.discoverAndResearchBasicFusion', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      return { executed: true, blocked: false, waited: false };
    }

    if (a.subsystem === 'DAO_FUSION_ADVANCED') {
      const def = V13_ADVANCED_FUSIONS.find((f) => f.fusionId === a.productionConfigId);
      if (!def) return { executed: false, blocked: true, waited: false };
      if (v13.daosAndFusions.unlockedAdvancedFusions.includes(def.fusionId)) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      const r = researchAdvancedFusion(v13, { advancedFusionId: def.fusionId, txId, timestamp: ctx.ts++, hostState: host });
      if (!r.ok) {
        if (r.errorCode === 'ERR_V13_ADVANCED_FUSION_DAO_LEVEL_NOT_MET' && def.unlockDaoLevel >= 9 && defectsMap.has('DEFECT-RESUME-01')) {
          handleDefect(
            'DEFECT-RESUME-01',
            'src/game/volume13/domain/dao/daoService.ts:76-100',
            r.errorCode,
            `${r.errorDetail} (downstream of ERR_V13_DAO_TRIAL_PENDING_CONTENT)`,
            ['M12', 'M13']
          );
          return { executed: false, blocked: true, waited: false };
        }
        return { executed: false, blocked: false, waited: true };
      }
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'fusionService.researchAdvancedFusion', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      return { executed: true, blocked: false, waited: false };
    }

    if (a.subsystem === 'SEVEN_AUTHORITIES') {
      const authId = a.productionConfigId;
      const targetLv = Number(a.targetLevel.replace('A', ''));
      const curLv = v13.authoritiesAndProofs.authorityLevels[authId] ?? 0;
      if (curLv >= targetLv) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      if (curLv !== targetLv - 1) return { executed: false, blocked: false, waited: true };
      let cur = v13;
      if (!(cur.authoritiesAndProofs.unlockedAuthorities ?? []).includes(authId)) {
        const u = unlockV13Authority(cur, { authorityId: authId, txId: ctx.nextTx(`unlk_${authId}`), timestamp: ctx.ts++ });
        if (!u.ok) return { executed: false, blocked: false, waited: true };
        cur = u.state;
        ctx.sync(cur);
      }
      const r = upgradeV13AuthorityLevel(cur, { authorityId: authId, txId, timestamp: ctx.ts++, hostState: host });
      if (!r.ok) {
        if (r.errorCode === ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE) {
          handleReserveReject(r.errorCode);
        }
        return { executed: false, blocked: false, waited: true };
      }
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'authorityService.upgradeV13AuthorityLevel', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      return { executed: true, blocked: false, waited: false };
    }

    if (a.subsystem === 'TECHNIQUE_MASTERY') {
      const techId = a.productionConfigId;
      const targetLv = Number(a.targetLevel.replace('L', ''));
      const curLv = getV13TechniqueLevel(v13, techId);
      if (curLv >= targetLv) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      if (curLv !== targetLv - 1) return { executed: false, blocked: false, waited: true };
      // Exercise D209/D210 batch cultivation when curLv === 0 and all 5 levels are affordable (and all 5 are in same/earlier tier)
      const batchCost = zeroVec();
      for (let lv = 1; lv <= 5; lv++) {
        const c = V13_A02_TECHNIQUE_LEVEL_COSTS[techId]?.[lv];
        if (c) addVecInPlace(batchCost, c);
      }
      if (curLv === 0 && canAfford(bal, batchCost)) {
        const br = upgradeV13TechniqueBatch(v13, techId, 5, { txId, timestampMs: ctx.ts++, hostState: host });
        if (br.ok) {
          ctx.sync(br.state);
          ctx.recordPayment(`${a.actionId}_BATCH_L1_L5`, a.subsystem, a.graduationTier, 'techniqueSkillService.upgradeV13TechniqueBatch', txId, before, readBalanceVec(host), true);
          for (let lv = 1; lv <= 5; lv++) completedActionSet.add(`ACT_TECH_${techId}_L${lv}`);
          return { executed: true, blocked: false, waited: false };
        }
      }
      const r = upgradeV13TechniqueLevel(v13, techId, { txId, timestampMs: ctx.ts++, hostState: host });
      if (!r.ok) return { executed: false, blocked: false, waited: true };
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'techniqueSkillService.upgradeV13TechniqueLevel', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      return { executed: true, blocked: false, waited: false };
    }

    if (a.subsystem === 'SKILL_UPGRADE') {
      const skillId = a.productionConfigId;
      const targetLv = Number(a.targetLevel.replace('L', ''));
      const curLv = getV13SkillLevel(v13, skillId);
      if (curLv >= targetLv) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      if (curLv !== targetLv - 1) return { executed: false, blocked: false, waited: true };
      // Exercise D209/D210 batch skill cultivation when curLv === 0 and all 10 levels are affordable
      const batchCost = zeroVec();
      for (let lv = 1; lv <= 10; lv++) {
        const c = V13_A02_SKILL_LEVEL_COSTS[skillId]?.[lv];
        if (c) addVecInPlace(batchCost, c);
      }
      if (curLv === 0 && canAfford(bal, batchCost)) {
        const br = upgradeV13SkillBatch(v13, skillId, 10, { txId, timestampMs: ctx.ts++, hostState: host });
        if (br.ok) {
          ctx.sync(br.state);
          ctx.recordPayment(`${a.actionId}_BATCH_L1_L10`, a.subsystem, a.graduationTier, 'techniqueSkillService.upgradeV13SkillBatch', txId, before, readBalanceVec(host), true);
          for (let lv = 1; lv <= 10; lv++) completedActionSet.add(`ACT_SKILL_${skillId}_L${lv}`);
          return { executed: true, blocked: false, waited: false };
        }
      }
      const r = upgradeV13SkillLevel(v13, skillId, { txId, timestampMs: ctx.ts++, hostState: host });
      if (!r.ok) return { executed: false, blocked: false, waited: true };
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'techniqueSkillService.upgradeV13SkillLevel', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      return { executed: true, blocked: false, waited: false };
    }

    if (a.subsystem === 'EQUIPMENT_FORGE') {
      if ((v13.craftedEquipmentIds ?? []).includes(a.productionConfigId)) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      const r = craftV13Equipment(v13, a.productionConfigId, { txId, timestampMs: ctx.ts++, hostState: host });
      if (!r.ok) {
        if (r.errorCode === ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE) handleReserveReject(r.errorCode);
        return { executed: false, blocked: false, waited: true };
      }
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'equipmentService.craftV13Equipment', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      return { executed: true, blocked: false, waited: false };
    }

    if (a.subsystem === 'TRANSCEND_DOMAIN') {
      const domId = a.productionConfigId;
      const targetLv = Number(a.targetLevel.replace('L', ''));
      const curLv = v13.domainsState.domainLevels[domId] ?? 0;
      if (curLv >= targetLv) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      if (curLv !== targetLv - 1) return { executed: false, blocked: false, waited: true };
      const r = upgradeTranscendDomain(v13, domId, { txId, timestamp: ctx.ts++, hostState: host });
      if (!r.ok) {
        if (r.errorCode === ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE) handleReserveReject(r.errorCode);
        return { executed: false, blocked: false, waited: true };
      }
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'domainService.upgradeTranscendDomain', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      return { executed: true, blocked: false, waited: false };
    }

    if (a.subsystem === 'LEGACY_STELE') {
      const steleId = a.productionConfigId;
      const targetLv = Number(a.targetLevel.replace('L', ''));
      const curLv = v13.trueSelfAndSteles.steleLevels?.[steleId] ?? 0;
      if (curLv >= targetLv) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      if (curLv !== targetLv - 1) return { executed: false, blocked: false, waited: true };
      const r = upgradeLegacyStele(
        v13,
        steleId,
        { trustedCompletedVolumes: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
        { txId, timestamp: ctx.ts++, hostState: host }
      );
      if (!r.ok) return { executed: false, blocked: false, waited: true };
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'steleService.upgradeLegacyStele', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      return { executed: true, blocked: false, waited: false };
    }

    if (a.subsystem === 'WORLD_ANCHOR') {
      const anchorId = a.productionConfigId as 'ANCHOR-01' | 'ANCHOR-02' | 'ANCHOR-03' | 'ANCHOR-04';
      const targetLv = Number(a.targetLevel.replace('L', ''));
      const curLv = v13.worldExploration.anchorLevels?.[anchorId] ?? 0;
      if (curLv >= targetLv) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      if (curLv !== targetLv - 1) return { executed: false, blocked: false, waited: true };
      const r = upgradeV13Anchor(v13, { anchorId, txId, timestamp: ctx.ts++, hostState: host });
      if (!r.ok) return { executed: false, blocked: false, waited: true };
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'worldStateService.upgradeV13Anchor', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      return { executed: true, blocked: false, waited: false };
    }

    if (a.subsystem === 'LEGACY_ASCENSION_ITEM_BASE') {
      const itemId = a.productionConfigId;
      const tierOrder = ['H0', 'H1', 'H2', 'H3', 'H4'];
      const curTier = v13.ringPolicyAndLegacyAscension.ascensionTiers?.[itemId] ?? 'H0';
      if (tierOrder.indexOf(curTier) >= tierOrder.indexOf(a.targetLevel)) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      if (tierOrder.indexOf(curTier) !== tierOrder.indexOf(a.targetLevel) - 1) {
        return { executed: false, blocked: false, waited: true };
      }
      const r = ascendLegacyEquipment(v13, itemId, { txId, timestamp: ctx.ts++, hostState: host });
      if (!r.ok) {
        if (r.errorCode === ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE) handleReserveReject(r.errorCode);
        return { executed: false, blocked: false, waited: true };
      }
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'legacyAscensionService.ascendLegacyEquipment', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      return { executed: true, blocked: false, waited: false };
    }

    if (a.subsystem === 'LEGACY_RESONANCE_SLOT') {
      const slotId = a.productionConfigId;
      if ((v13.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds ?? []).includes(slotId)) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      const r = unlockMainResonanceSlot(v13, slotId, { txId, timestamp: ctx.ts++, hostState: host });
      if (!r.ok) {
        if (r.errorCode === ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE) handleReserveReject(r.errorCode);
        return { executed: false, blocked: false, waited: true };
      }
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'legacyAscensionService.unlockMainResonanceSlot', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      return { executed: true, blocked: false, waited: false };
    }

    if (a.subsystem === 'WORLD_STARTUP_D122') {
      const wid = a.productionConfigId as V13WorldId;
      if (v13.reconstructedWorlds.worldStartupPaidIds?.includes(wid)) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      const r = payWorldStartupCost(v13, wid, { txId, timestamp: ctx.ts++, hostState: host });
      if (!r.ok) {
        if (r.errorCode === ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE) handleReserveReject(r.errorCode);
        return { executed: false, blocked: false, waited: true };
      }
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'worldService.payWorldStartupCost', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      if (wid === 'RW06' && rw06PaidDay === null) rw06PaidDay = ctx.day;
      return { executed: true, blocked: false, waited: false };
    }

    if (a.subsystem === 'WORLD_EVOLUTION_D123') {
      const wid = a.productionConfigId as V13WorldId;
      const targetLv = Number(a.targetLevel.replace('WL', ''));
      const curLv = v13.reconstructedWorlds.worlds[wid]?.worldEvolutionLevel ?? 0;
      if (curLv >= targetLv) {
        completedActionSet.add(a.actionId);
        return { executed: false, blocked: false, waited: false };
      }
      if (curLv !== targetLv - 1) return { executed: false, blocked: false, waited: true };
      const r = upgradeWorldEvolutionLevel(v13, wid, { txId, nowMs: ctx.ts++, hostState: host });
      if (!r.ok) {
        if (r.errorCode === ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE) handleReserveReject(r.errorCode);
        return { executed: false, blocked: false, waited: true };
      }
      ctx.sync(r.state);
      ctx.recordPayment(a.actionId, a.subsystem, a.graduationTier, 'worldService.upgradeWorldEvolutionLevel', txId, before, readBalanceVec(host));
      completedActionSet.add(a.actionId);
      return { executed: true, blocked: false, waited: false };
    }

    return { executed: false, blocked: false, waited: true };
  };

  // Helper: run unlocked repeatable events within remaining active minutes
  const runRepeatableFarming = (remainingMins: { value: number }, dailyEventCycles: Record<string, number>): number => {
    let runs = 0;
    const maxPerEvent = policy.maxRepeatableCyclesPerEventPerDay;
    const candidates: Array<{
      eventId: string;
      maxToday: number;
      run: (cycleKey: string) => { ok: boolean; state: Volume13State };
    }> = [];

    // Prioritize high-value later chapters first (Ch6 for TSM/KS/TC/VE, Ch8 for DO/PS, Ch7 for VE/PS/DO, Ch5 for VE/DO, Ch2/Ch3 for TC/KS, Ch1 for DO)
    if (v13.ch6Content) {
      for (const re of [CH6_REPEATABLE_EVENTS[2], CH6_REPEATABLE_EVENTS[4], CH6_REPEATABLE_EVENTS[1], CH6_REPEATABLE_EVENTS[3], CH6_REPEATABLE_EVENTS[0]]) {
        if (re && v13.ch6Content.completedNodeIds.includes(re.requiredNodeId)) {
          candidates.push({
            eventId: re.eventId,
            maxToday: Math.min(maxPerEvent, re.maxCyclesPerDay ?? maxPerEvent),
            run: (cycleKey) => runCh6RepeatableEvent(v13, { eventId: re.eventId, cycleKey, txId: ctx.nextTx(`re_${re.eventId}`), timestamp: ctx.ts++ }),
          });
        }
      }
    }
    if (v13.ch8Content) {
      for (const re of CH8_REPEATABLE_EVENTS) {
        candidates.push({
          eventId: re.eventId,
          maxToday: maxPerEvent,
          run: (cycleKey) => runCh8RepeatableEvent(v13, { eventId: re.eventId, cycleKey, txId: ctx.nextTx(`re_${re.eventId}`), timestamp: ctx.ts++ }),
        });
      }
    }
    if (v13.ch7Content) {
      for (const re of CH7_REPEATABLE_EVENTS) {
        if (v13.ch7Content.completedNodeIds.includes(re.requiredNodeId)) {
          candidates.push({
            eventId: re.eventId,
            maxToday: maxPerEvent,
            run: (cycleKey) => runCh7RepeatableEvent(v13, { eventId: re.eventId, cycleKey, txId: ctx.nextTx(`re_${re.eventId}`), timestamp: ctx.ts++ }),
          });
        }
      }
    }
    if (v13.ch5Content) {
      for (const re of CH5_REPEATABLE_EVENTS) {
        if (v13.ch5Content.completedNodeIds.includes(re.requiredNodeId)) {
          candidates.push({
            eventId: re.eventId,
            maxToday: Math.min(maxPerEvent, re.maxCyclesPerDay ?? maxPerEvent),
            run: (cycleKey) => runCh5RepeatableEvent(v13, { eventId: re.eventId, cycleKey, txId: ctx.nextTx(`re_${re.eventId}`), timestamp: ctx.ts++ }),
          });
        }
      }
    }
    if (v13.ch4Content) {
      for (const re of CH4_REPEATABLE_EVENTS) {
        if (v13.ch4Content.completedNodeIds.includes(re.requiredRepeatableNodeId)) {
          candidates.push({
            eventId: re.eventId,
            maxToday: maxPerEvent,
            run: (cycleKey) => runCh4RepeatableEvent(v13, { eventId: re.eventId, cycleKey, txId: ctx.nextTx(`re_${re.eventId}`), timestamp: ctx.ts++ }),
          });
        }
      }
    }
    if (v13.ch3Content) {
      for (const re of CH3_REPEATABLE_EVENTS) {
        if (v13.ch3Content.completedNodeIds.includes(re.nodeId)) {
          candidates.push({
            eventId: re.eventId,
            maxToday: maxPerEvent,
            run: (cycleKey) => runCh3RepeatableEvent(v13, { eventId: re.eventId, cycleKey, txId: ctx.nextTx(`re_${re.eventId}`), timestamp: ctx.ts++ }),
          });
        }
      }
    }
    if (v13.ch2Content) {
      for (const re of CH2_REPEATABLE_EVENTS) {
        if (v13.ch2Content.completedNodeIds.includes(re.nodeId)) {
          candidates.push({
            eventId: re.eventId,
            maxToday: maxPerEvent,
            run: (cycleKey) => runCh2RepeatableEvent(v13, { eventId: re.eventId, cycleKey, txId: ctx.nextTx(`re_${re.eventId}`), timestamp: ctx.ts++ }),
          });
        }
      }
    }
    if (v13.ch1Content) {
      for (const re of CH1_REPEATABLE_EVENTS) {
        candidates.push({
          eventId: re.eventId,
          maxToday: maxPerEvent,
          run: (cycleKey) => runCh1RepeatableEvent(v13, { eventId: re.eventId, cycleKey, txId: ctx.nextTx(`re_${re.eventId}`), timestamp: ctx.ts++ }),
        });
      }
    }

    for (const c of candidates) {
      while (remainingMins.value >= policy.actionMinuteCosts.repeatableEvent) {
        const used = dailyEventCycles[c.eventId] ?? 0;
        if (used >= c.maxToday) break;
        const cycleKey = `D${String(ctx.day).padStart(3, '0')}_C${used + 1}`;
        const before = readBalanceVec(host);
        const r = c.run(cycleKey);
        if (!r.ok) break;
        ctx.sync(r.state);
        dailyEventCycles[c.eventId] = used + 1;
        remainingMins.value -= policy.actionMinuteCosts.repeatableEvent;
        runs++;
        ctx.recordIncome('REPEATABLE_EVENT', `${c.eventId}@${cycleKey}`, before, readBalanceVec(host));
      }
    }
    return runs;
  };

  // Capture Day 1 initial checkpoint
  maybeCaptureCheckpoint('DAY_001_ENTRY', 1, BASE_START_EPOCH_MS);

  // ==================== MAIN LONG-TERM SIMULATION LOOP ====================
  let targetEndDay = simulatedDays;
  for (let day = 1; day <= targetEndDay; day++) {
    ctx.day = day;
    const dailyEventCycles: Record<string, number> = {};
    let actionsPaidToday = 0;
    let repeatableRunsToday = 0;
    const minsPerLogin = policy.dailyActiveMinutes / policy.loginsPerDay;
    const msBetweenLogins = Math.floor(MS_PER_DAY / policy.loginsPerDay);

    for (let login = 1; login <= policy.loginsPerDay; login++) {
      ctx.loginIndex = login;
      const loginStartMs = BASE_START_EPOCH_MS + (day - 1) * MS_PER_DAY + (login - 1) * msBetweenLogins;
      ctx.ts = Math.max(ctx.ts + 1000, loginStartMs);

      // 1. Settle real elapsed offline time (24h ordinary track + 72h passive world warehouse track)
      if (day > 1 || login > 1) {
        const elapsedMs = Math.max(0, loginStartMs - lastLoginMs);
        settleOrdinaryOffline(elapsedMs);
        settlePassiveWorlds(ctx.ts);
      }
      lastLoginMs = loginStartMs;

      const remainingMins = { value: minsPerLogin };

      // 2. Story progression queue (Ch1..Ch8..Ch9)
      while (storyIdx < storySteps.length && remainingMins.value >= storySteps[storyIdx].minutes) {
        const step = storySteps[storyIdx];
        // Before C_AUTH_UNIFY_CERT, ensure all 7 authorities are upgraded to A4 through real paid growth
        if (step.isAuthorityCert) {
          const allA4 = V13_SEVEN_AUTHORITIES.every((a) => (v13.authoritiesAndProofs.authorityLevels[a.authorityId] ?? 0) >= 4);
          if (!allA4) {
            let progressedAuth = false;
            for (const a of actionsByTier.get('MAINLINE_GRADUATION') ?? []) {
              if (a.subsystem !== 'SEVEN_AUTHORITIES') continue;
              if (remainingMins.value < policy.actionMinuteCosts.growthPayment) break;
              const r = tryExecuteGrowthAction(a);
              if (r.executed) {
                actionsPaidToday++;
                remainingMins.value -= policy.actionMinuteCosts.growthPayment;
                progressedAuth = true;
              }
            }
            if (!V13_SEVEN_AUTHORITIES.every((a) => (v13.authoritiesAndProofs.authorityLevels[a.authorityId] ?? 0) >= 4)) {
              if (!progressedAuth) break;
              continue;
            }
          }
        }
        const res = step.run(ctx);
        if (!res.ok) {
          if (res.waitForResources) {
            break; // Pause story; farm resources & retry next login
          }
          throw new Error(`[${archetypeId}] Story step ${step.id} failed unexpectedly on Day ${day}: ${res.errorCode} ${res.errorDetail ?? ''}`);
        }
        currentChapter = Math.max(currentChapter, step.chapter);
        remainingMins.value -= step.minutes;
        storyIdx++;
        if (step.isBreakthrough || step.isAuthorityCert) actionsPaidToday++;

        // Track story milestones M01..M07
        if (step.id === 'CH5_BOSS_RB13') {
          maybeCaptureCheckpoint('PRE_T05_AUTHENTIC', day, ctx.ts);
        }
        if (v13.realmStage === 'T01') {
          recordMilestone('M01', day, ctx.ts);
          maybeCaptureCheckpoint('M01_T01', day, ctx.ts);
        }
        if (v13.realmStage === 'T04') recordMilestone('M02', day, ctx.ts);
        if (v13.realmStage === 'T08') recordMilestone('M03', day, ctx.ts);
        if (v13.realmStage === 'T11') {
          recordMilestone('M04', day, ctx.ts);
          maybeCaptureCheckpoint('M04_T11', day, ctx.ts);
        }
        if (v13.realmStage === 'T12') {
          recordMilestone('M05', day, ctx.ts);
          maybeCaptureCheckpoint('M05_T12_Q11', day, ctx.ts);
        }
        if (v13.endingsAndAchievements.endingHistory.includes('eternal_guardian')) {
          recordMilestone('M06', day, ctx.ts);
        }
        if (v13.authorityTier === 'Q12' && v13.endingsAndAchievements.endingHistory.includes('transcend_all_worlds')) {
          recordMilestone('M07', day, ctx.ts);
          maybeCaptureCheckpoint('M07_FB01_Q12_TRUE', day, ctx.ts);
        }
      }

      // 3. D124 Origin Reconstruction Reserve live verification + RW06 priority startup & world development
      if (v13.realmStage === 'T12' && v13.authorityTier === 'Q12') {
        if (isOriginReconstructionReserveActive(v13) && !d124ProbeDone) {
          // Non-mutating live D124 reserve verification: try paying RW05 startup while reserve is active
          const probeRes = payWorldStartupCost(v13, 'RW05', { txId: ctx.nextTx('d124_live_probe'), timestamp: ctx.ts++, hostState: host });
          if (!probeRes.ok && probeRes.errorCode === ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE) {
            d124ProbeDone = true;
            d124ReserveRejections.push({
              day,
              timestampMs: ctx.ts,
              attemptedAction: 'LIVE_PROBE_WORLD_STARTUP_RW05_BEFORE_RW06',
              errorCode: probeRes.errorCode,
              isLiveProbe: true,
              worldHeartBefore: v13.currencies.world_heart,
              transcendMarkBefore: v13.currencies.transcend_mark,
              reserveActive: true,
            });
          }
        }
        // Prioritize paying RW06 startup first so daily world_heart & transcend_mark production begins ASAP
        if (!isRw06StartupPaidOrCompleted(v13) && remainingMins.value >= policy.actionMinuteCosts.growthPayment) {
          const rw06Action = frozenActions.find((a) => a.actionId === 'ACT_WORLD_STARTUP_RW06');
          if (rw06Action && canAfford(readBalanceVec(host), rw06Action.costAll9)) {
            const r = tryExecuteGrowthAction(rw06Action);
            if (r.executed) {
              actionsPaidToday++;
              remainingMins.value -= policy.actionMinuteCosts.growthPayment;
            }
          }
        }
        developPaidWorlds(remainingMins);
      }

      // 4. Growth & World Rotation Evaluation (at archetype cadence)
      const shouldEvaluateGrowth =
        policy.evaluationCadence === 'EVERY_LOGIN' ||
        (policy.evaluationCadence === 'DAILY' && login === 1) ||
        (policy.evaluationCadence === 'WEEKLY' && login === 1 && (day === 1 || day % 7 === 0));

      if (shouldEvaluateGrowth && remainingMins.value >= policy.actionMinuteCosts.growthPayment) {
        // Prioritize paying RW01..RW05 startup & RW06 WL2..10 once RW06 is online so passive world income compounds early
        if (isRw06StartupPaidOrCompleted(v13)) {
          for (const wid of ['RW01', 'RW02', 'RW03', 'RW04', 'RW05'] as const) {
            if (remainingMins.value < policy.actionMinuteCosts.growthPayment) break;
            const act = frozenActions.find((a) => a.actionId === `ACT_WORLD_STARTUP_${wid}`);
            if (act && !completedActionSet.has(act.actionId) && canAfford(readBalanceVec(host), act.costAll9)) {
              const r = tryExecuteGrowthAction(act);
              if (r.executed) {
                actionsPaidToday++;
                remainingMins.value -= policy.actionMinuteCosts.growthPayment;
              }
            }
          }
          developPaidWorlds(remainingMins);
          // Upgrade RW06 WL2..WL10 early to accelerate rare resource production
          for (let wl = 2; wl <= 10; wl++) {
            if (remainingMins.value < policy.actionMinuteCosts.growthPayment) break;
            const act = frozenActions.find((a) => a.actionId === `ACT_WORLD_EVO_RW06_WL${wl}`);
            if (act && !completedActionSet.has(act.actionId) && canAfford(readBalanceVec(host), act.costAll9)) {
              const r = tryExecuteGrowthAction(act);
              if (r.executed) {
                actionsPaidToday++;
                remainingMins.value -= policy.actionMinuteCosts.growthPayment;
              }
            }
          }
        }

        // Execute paid growth actions strictly in tier order (MAINLINE -> HIDDEN -> DEEP -> STANDARD_FULL -> OPTIONAL_EXTRA)
        for (const tier of TIER_EXECUTION_ORDER) {
          const list = actionsByTier.get(tier) ?? [];
          for (const a of list) {
            if (remainingMins.value < policy.actionMinuteCosts.growthPayment) break;
            if (completedActionSet.has(a.actionId) || blockedActionSet.has(a.actionId)) continue;
            const r = tryExecuteGrowthAction(a);
            if (r.executed) {
              actionsPaidToday++;
              remainingMins.value -= policy.actionMinuteCosts.growthPayment;
            }
          }
        }

        // Advance remaining causal branches (CT-B01..CT-B07) via real production unlockV13CausalNode for E04
        if (v13.authorityTier === 'Q12' && remainingMins.value >= policy.actionMinuteCosts.questOrEvent) {
          for (const branch of Object.values(V13_CAUSAL_BRANCH_MAP)) {
            if ((v13.causalTree.branchStages?.[branch.branchId] ?? 0) >= 3) continue;
            const unlockedSet = new Set(v13.causalTree.unlockedNodeIds);
            const formalChoice = v13.causalTree.formalChoices?.[branch.branchId];
            const pathNodes = [
              branch.nodes[0],
              branch.nodes[1],
              branch.nodes[2],
              branch.nodes[3],
              formalChoice
                ? branch.nodes.find((n) => n.nodeId === formalChoice) ?? branch.nodes[4]
                : branch.nodes[4],
              formalChoice
                ? branch.nodes.find((n) => n.role === 'OUTCOME' && n.pairedChoiceNodeId === formalChoice) ?? branch.nodes[7]
                : branch.nodes[7],
              branch.nodes[10],
            ];
            for (const node of pathNodes) {
              if (!node || unlockedSet.has(node.nodeId)) continue;
              if (remainingMins.value < policy.actionMinuteCosts.questOrEvent) break;
              const before = readBalanceVec(host);
              const cr = unlockV13CausalNode(v13, {
                branchId: branch.branchId,
                nodeId: node.nodeId,
                txId: ctx.nextTx('causal'),
                timestamp: ctx.ts++,
              });
              if (cr.ok) {
                ctx.sync(cr.state);
                unlockedSet.add(node.nodeId);
                remainingMins.value -= policy.actionMinuteCosts.questOrEvent;
                ctx.recordIncome('STORY_AND_EXPLORE', `CAUSAL_${node.nodeId}`, before, readBalanceVec(host));
              } else {
                break;
              }
            }
          }
        }

        // Check M08 (eternal_longevity) eligibility
        if (!milestoneDays['M08'] && v13.authorityTier === 'Q12' && v13.permanentClaims.worldFirstReconstruct.length >= 1) {
          const elig = evaluateEndingEligibility(v13, 'eternal_longevity', { playerConfirmedSelection: true });
          if (elig.eligible) {
            const before = readBalanceVec(host);
            const endRes = selectAndCommitEndingAtomic(v13, 'eternal_longevity', {
              txId: ctx.nextTx('end_longevity'),
              timestamp: ctx.ts++,
              playerConfirmedSelection: true,
            });
            if (endRes.ok) {
              ctx.sync(endRes.state);
              ctx.recordIncome('ENDING_REWARD', 'ENDING_ETERNAL_LONGEVITY', before, readBalanceVec(host));
              recordMilestone('M08', day, ctx.ts);
            }
          } else if (!eternalLongevityAttemptedBlocked && elig.blockedReasons.length === 1 && elig.blockedReasons[0].startsWith('E06:')) {
            eternalLongevityAttemptedBlocked = true;
          }
        }

        rotatePassiveWorldSlots();
      }

      // 5. Repeatable Event Farming with remaining active minutes
      if (remainingMins.value >= policy.actionMinuteCosts.repeatableEvent) {
        repeatableRunsToday += runRepeatableFarming(remainingMins, dailyEventCycles);
      }
    }

    // Check graduation tier milestones M09..M13 at end of day
    const isTierComplete = (tiers: readonly string[]) =>
      tiers.every((t) => (actionsByTier.get(t) ?? []).every((a) => completedActionSet.has(a.actionId)));
    if (isTierComplete(['MAINLINE_GRADUATION'])) recordMilestone('M09', day, ctx.ts);
    if (isTierComplete(['MAINLINE_GRADUATION', 'HIDDEN_GRADUATION_INCREMENTAL'])) recordMilestone('M10', day, ctx.ts);
    if (isTierComplete(['MAINLINE_GRADUATION', 'HIDDEN_GRADUATION_INCREMENTAL', 'DEEP_GRADUATION_INCREMENTAL'])) recordMilestone('M11', day, ctx.ts);
    if (isTierComplete(['MAINLINE_GRADUATION', 'HIDDEN_GRADUATION_INCREMENTAL', 'DEEP_GRADUATION_INCREMENTAL', 'STANDARD_FULL_COLLECTION_INCREMENTAL'])) recordMilestone('M12', day, ctx.ts);
    if (isTierComplete(TIER_EXECUTION_ORDER)) {
      const wasM13Reached = Boolean(milestoneDays['M13']);
      recordMilestone('M13', day, ctx.ts);
      if (!wasM13Reached) {
        maybeCaptureCheckpoint(`M13_GRADUATION_DAY_${String(day).padStart(3, '0')}`, day, ctx.ts);
        if (options?.postGraduationContinueDays && options.postGraduationContinueDays > 0) {
          targetEndDay = Math.max(targetEndDay, day + options.postGraduationContinueDays);
        }
      }
    }

    // Periodic save capacity checkpoints
    if (day === 90) maybeCaptureCheckpoint('DAY_090', day, ctx.ts);
    if (day === 180) maybeCaptureCheckpoint('DAY_180', day, ctx.ts);
    if (day === 365 && targetEndDay > 365) maybeCaptureCheckpoint('DAY_365', day, ctx.ts);
    if (milestoneDays['M13'] && day === milestoneDays['M13'].day + 180) {
      maybeCaptureCheckpoint(`POST_GRAD_PLUS_180_DAY_${String(day).padStart(3, '0')}`, day, ctx.ts);
    }
    if (day === targetEndDay) maybeCaptureCheckpoint(`DAY_${String(day).padStart(3, '0')}_FINAL`, day, ctx.ts);

    const dayV13Bytes = Buffer.byteLength(JSON.stringify(v13), 'utf8');
    dailyBalances.push({
      day,
      timestampMs: ctx.ts,
      realmStage: v13.realmStage,
      authorityTier: v13.authorityTier,
      daoFruit: v13.daoFruit,
      activeWorlds: (v13.reconstructedWorlds.passiveWorldIds ?? []).join('|'),
      unlockedWorldsCount: v13.permanentClaims.worldFirstReconstruct.length,
      balances: readBalanceVec(host),
      cumulativeIncome: { ...totalIncome },
      cumulativePaid: { ...totalPaid },
      actionsPaidToday,
      repeatableRunsToday,
      v13StateBytes: dayV13Bytes,
    });
    if (dayV13Bytes > V13_SAVE_HARD_CEILING_BYTES && !options?.diagnosticAllowOverCeiling) {
      maybeCaptureCheckpoint(`HARD_STOP_OVER_CEILING_DAY_${day}`, day, ctx.ts);
      if (!defectsMap.has('DEFECT-RESUME-03')) {
        defectsMap.set('DEFECT-RESUME-03', {
          defectId: 'DEFECT-RESUME-03',
          dayFirstObserved: day,
          timestampMs: ctx.ts,
          serviceLocation: 'src/game/volume13/transactions/claimLedger.ts',
          errorCode: 'ERR_V13_SAVE_CEILING_EXCEEDED',
          errorDetail: `Day ${day} v13StateBytes=${dayV13Bytes} exceeded V13_SAVE_HARD_CEILING_BYTES (${V13_SAVE_HARD_CEILING_BYTES}) in certifying mode`,
          affectedActionIds: [],
          affectedMilestones: ['M09', 'M10', 'M11', 'M12', 'M13'],
          minimalReproSummary: `Day ${day} v13StateBytes=${dayV13Bytes} > ${V13_SAVE_HARD_CEILING_BYTES}`,
        });
      }
      break;
    }
  }

  // Build M00..M13 Milestone Table
  const milestoneSpecs: Array<{ id: string; labelZh: string; tiers?: readonly string[] }> = [
    { id: 'M00', labelZh: 'V13 正式入口进入' },
    { id: 'M01', labelZh: 'T01 突破' },
    { id: 'M02', labelZh: 'T04 突破' },
    { id: 'M03', labelZh: 'T08 突破' },
    { id: 'M04', labelZh: 'T11 突破' },
    { id: 'M05', labelZh: 'T12 / Q11 达成' },
    { id: 'M06', labelZh: '万古守望者结局（eternal_guardian）' },
    { id: 'M07', labelZh: 'FB01 首通 / Q12 / 超脱诸世（transcend_all_worlds）' },
    { id: 'M08', labelZh: '万古长生结局（eternal_longevity）' },
    { id: 'M09', labelZh: '主线参考毕业构筑（120 项）', tiers: ['MAINLINE_GRADUATION'] },
    { id: 'M10', labelZh: '隐藏参考毕业构筑（累计 175 项）', tiers: ['MAINLINE_GRADUATION', 'HIDDEN_GRADUATION_INCREMENTAL'] },
    { id: 'M11', labelZh: '深度毕业（累计 232 项）', tiers: ['MAINLINE_GRADUATION', 'HIDDEN_GRADUATION_INCREMENTAL', 'DEEP_GRADUATION_INCREMENTAL'] },
    { id: 'M12', labelZh: '标准全收集（累计 934 项）', tiers: ['MAINLINE_GRADUATION', 'HIDDEN_GRADUATION_INCREMENTAL', 'DEEP_GRADUATION_INCREMENTAL', 'STANDARD_FULL_COLLECTION_INCREMENTAL'] },
    { id: 'M13', labelZh: '全收集加额外成长（累计 972 项）', tiers: TIER_EXECUTION_ORDER },
  ];

  const milestones: MilestoneRecord[] = milestoneSpecs.map((ms) => {
    const hit = milestoneDays[ms.id];
    if (hit) {
      return {
        milestoneId: ms.id,
        labelZh: ms.labelZh,
        status: 'REACHED',
        verdict: 'REACHED',
        dayReached: hit.day,
        timestampMs: hit.ts,
        realmStageAtReach: hit.stage,
        authorityTierAtReach: hit.perm,
        detail: `Day ${hit.day} reached (${hit.stage}/${hit.perm})`,
      };
    }
    if (ms.id === 'M08') {
      const elig = evaluateEndingEligibility(v13, 'eternal_longevity', { playerConfirmedSelection: true });
      const blockedByDefect = elig.blockedReasons.some((r) => r.startsWith('E06:')) && defectsMap.has('DEFECT-RESUME-01');
      return {
        milestoneId: ms.id,
        labelZh: ms.labelZh,
        status: 'NOT_REACHED',
        verdict: blockedByDefect ? 'BLOCKED' : 'INCOMPLETE_OBSERVATION',
        dayReached: null,
        timestampMs: null,
        realmStageAtReach: null,
        authorityTierAtReach: null,
        detail: `Unmet conditions: ${elig.blockedReasons.join('; ')}`,
      };
    }
    if (ms.tiers) {
      const tierActions = ms.tiers.flatMap((t) => actionsByTier.get(t) ?? []);
      const done = tierActions.filter((a) => completedActionSet.has(a.actionId)).length;
      const blocked = tierActions.filter((a) => blockedActionSet.has(a.actionId)).length;
      const unreachedNonBlocked = tierActions.length - done - blocked;
      return {
        milestoneId: ms.id,
        labelZh: ms.labelZh,
        status: 'NOT_REACHED',
        verdict: blocked > 0 ? 'BLOCKED' : 'INCOMPLETE_OBSERVATION',
        dayReached: null,
        timestampMs: null,
        realmStageAtReach: null,
        authorityTierAtReach: null,
        detail: `completed=${done}/${tierActions.length}, blockedByProductionDefect=${blocked}, remainingUnfunded=${unreachedNonBlocked}`,
      };
    }
    return {
      milestoneId: ms.id,
      labelZh: ms.labelZh,
      status: 'NOT_REACHED',
      verdict: 'INCOMPLETE_OBSERVATION',
      dayReached: null,
      timestampMs: null,
      realmStageAtReach: null,
      authorityTierAtReach: null,
      detail: `Not reached within ${simulatedDays} simulated days (final ${v13.realmStage}/${v13.authorityTier})`,
    };
  });

  const val = validateVolume13State(v13);
  const maxV13StateBytes = Math.max(...dailyBalances.map((d) => d.v13StateBytes), ...checkpoints.map((c) => c.v13StateBytes));
  const maxFullHostBytes = Math.max(...checkpoints.map((c) => c.fullHostStateBytes));
  const maxWdcs1Bytes = Math.max(...checkpoints.map((c) => c.wdcs1ExportBytes));

  return {
    archetype: policy,
    simulatedDays: dailyBalances.length,
    initialSaveSha256,
    finalRealmStage: v13.realmStage,
    finalAuthorityTier: v13.authorityTier,
    finalDaoFruit: v13.daoFruit,
    finalEndings: [...v13.endingsAndAchievements.endingHistory],
    finalBalances: readBalanceVec(host),
    totalIncome,
    totalPaid,
    totalPaymentTransactions: paymentLedger.length,
    batchPaymentTransactions,
    completedActionIds: Array.from(completedActionSet),
    blockedActionIds: Array.from(blockedActionSet),
    unreachedActionIds: frozenActions
      .map((a) => a.actionId)
      .filter((id) => !completedActionSet.has(id) && !blockedActionSet.has(id)),
    rw06PaidDay,
    rw06Ws5Day,
    rw06FirstYieldDay,
    d124ReserveRejections,
    milestones,
    dailyBalances,
    incomeLedger,
    paymentLedger,
    settlementLogs,
    checkpoints,
    deterministicDefects: Array.from(defectsMap.values()),
    invariants: {
      zeroNegativeBalances,
      zeroNaNValues,
      zeroDuplicateCharges,
      zeroPreInjectedV13Resources,
      zeroTestFixtureSealUsed: true,
      finalStateValid: val.ok,
      maxV13StateBytes,
      maxFullHostBytes,
      maxWdcs1Bytes,
      allCheckpointsWithinCeiling: checkpoints.every((c) => c.withinHardCeiling262144),
      allCheckpointsRoundtripPassed: checkpoints.every((c) => c.wdcs1RoundtripOk),
    },
    finalHostState: host,
  };
}
