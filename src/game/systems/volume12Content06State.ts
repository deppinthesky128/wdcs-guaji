// Stage XII-CONTENT-06-IMPL-0 (WP-03 ~ WP-13):
// Production foundation state, strict fail-closed sanitizer, unified permission resolver,
// immutable module wiring authority, legacy copper coffin safe-stop/migration,
// beyond pill legacy count migration, and single shared respawn authority projection.

import type {
  BeyondDaoBonuses,
  GameState,
  Volume12C06ActiveExploreRun,
  Volume12C06BeyondPillConsumedMap,
  Volume12C06BeyondPillId,
  Volume12C06BeyondPillMigrationMeta,
  Volume12C06CopperCoffinState,
  Volume12C06CopperCoffinTier,
  Volume12C06MapId,
  Volume12C06ModuleKey,
  Volume12C06PendingCopperCoffinDrop,
  Volume12C06PermissionResult,
  Volume12C06PurificationIdleState,
  Volume12C06PurificationZoneId,
  Volume12C06PuzzleProgressEntry,
  Volume12C06RefinementTxRecord,
  Volume12C06RegionBossId,
  Volume12C06RegionBossVictoryRecord,
  Volume12C06State,
  Volume12C06TerminalEquipmentId,
  Volume12C06ThreeEraProofs,
  Volume12C06ThreeEraStoryEvidence,
  Volume12C06TxReplayGuardState,
  Volume12C06ZoneAuthEntry,
  Volume12C06ZoneAuthMap,
} from '../types';
import {
  isV12C06TerminalEquipmentId,
  V12_C06_ACHIEVEMENTS,
  V12_C06_BEYOND_PILL_IDS,
  V12_C06_FROZEN_CONFIG_VERSION,
  V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
  V12_C06_LEGACY_BASE_ACHIEVEMENT_ID_SET,
  V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
  V12_C06_LEGACY_COPPER_COFFIN_MAP_ID,
  V12_C06_MAIN_QUEST_MAP,
  V12_C06_MAP_CODE_TO_ID,
  V12_C06_MAP_DESCRIPTOR_MAP,
  V12_C06_MAP_ID_SET,
  V12_C06_MEMORIAL_ITEM_ID,
  V12_C06_NODE_MAP,
  V12_C06_ONCE_REWARD_SOURCE_ID_SET,
  V12_C06_ORIGIN_REFINEMENT_RECIPE_MAP,
  V12_C06_PURIFICATION_IDLE_TIERS,
  V12_C06_PURIFICATION_ZONE_IDS,
  V12_C06_PURIFICATION_ZONE_SET,
  V12_C06_PUZZLE_MAP,
  V12_C06_REGION_BOSS_IDS,
  V12_C06_SIDE_QUEST_MAP,
  getV12C06BeyondPillConfig,
} from '../data/volume12Content06FrozenData';
import { clearV12C03CombatRuntime } from './volume12C03CombatMech';
import { clearV12C04CombatRuntime } from './volume12C04CombatMech';
import { clearV12C05CombatRuntime } from './volume12C05CombatMech';

const MAX_CREDIBLE_CLOCK_MS = 4_102_444_800_000; // 2100-01-01T00:00:00Z
const PILL_STEP_PCT = 0.01;
const PILL_FLOAT_TOLERANCE = 1e-4;

/**
 * WP-06 / WP-A01: Production-code immutable module wiring authority.
 * Cannot be overridden by save data, imported WDCS1 payloads, or UI toggles.
 * In IMPL-A, ONLY `foundationAndSave` and `mapAndStory` are wired;
 * all IMPL-B/C/D/E modules remain strictly fail-closed (`false`).
 */
export const V12_C06_MODULE_WIRING: Readonly<Record<Volume12C06ModuleKey, boolean>> = Object.freeze({
  foundationAndSave: true,
  mapAndStory: true,
  purificationIdle: true,
  purificationBattle: true,
  regionBoss: true,
  materialExchange: true,
  threeEraInvestigation: true,
  copperCoffinChallenge: true,
  terminalEquipment: true,
  beyondPillCap: true,
  achievementBackfill: true,
  ui: true,
});

/**
 * WP-D01: Fine-grained C06 sub-feature gates.
 * IMPL-D opens copperCoffinFourTierCombat (8 true / 4 false in V12_C06_MODULE_WIRING);
 * terminalEquipment, beyondPillCap, achievementBackfill, and fullEndgameTerminalUi
 * remain strictly fail-closed (`false`).
 */
export const V12_C06_STORY_SUBFEATURES = Object.freeze({
  mapsRegistry: true,
  explorationNodes: true,
  mainQuests: true,
  sideQuests: true,
  puzzles: true,
  materialsBaseRegistry: true,
  unifiedRewardRegistry: true,
  threeEraStoryEvidence: true,
  minimalStoryUi: true,
  // Wired in IMPL-B:
  purificationIdleYield: true,
  purificationMobCombat: true,
  purificationRegionBossCombat: true,
  // Wired in IMPL-C:
  originMaterialExchange: true,
  threeEraCombatPrepBonus: true,
  // Wired in IMPL-D:
  copperCoffinFourTierCombat: true,
  // Explicitly unwired until IMPL-E:
  terminalEquipmentCrafting: false,
  beyondPillCapEnforcement: false,
  legacyAchievementBackfill: false,
  fullEndgameTerminalUi: false,
});

export const V12_C06_COPPER_COFFIN_UNAVAILABLE_REASON =
  '【三世铜棺之主】属于第十二卷 CONTENT-06 铜棺挑战系统（C06铜棺系统尚未开放），当前暂不允许开启战斗；您的真结局资格与既有历史装备均已完整保留。' as const;

export const V12_C06_COPPER_COFFIN_ONLINE_ONLY_REASON =
  '【三世铜棺之主】四档终极试炼严格限定在线挑战，禁止离线结算或跨读档续战；已安全中止并释放活动槽，未结算任何奖励。' as const;

const BEYOND_PILL_TO_BONUS_FIELD: Readonly<Record<Volume12C06BeyondPillId, keyof BeyondDaoBonuses>> =
  Object.freeze({
    pill_beyond_atk: 'atkPct',
    pill_beyond_def: 'defPct',
    pill_beyond_hp: 'maxHpPct',
    pill_beyond_qi: 'maxQiPct',
    pill_beyond_critdmg: 'critDmgPct',
    pill_beyond_hit: 'hitRatePct',
    pill_beyond_dodge: 'dodgeRatePct',
  });

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function safeNonNegInt(v: unknown, fallback = 0): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || !Number.isSafeInteger(v) || v < 0) {
    return fallback;
  }
  return v;
}

function safeTimestampMs(v: unknown, nowCeil?: number): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0 || v > MAX_CREDIBLE_CLOCK_MS) {
    return null;
  }
  const floored = Math.floor(v);
  if (!Number.isSafeInteger(floored) || floored <= 0) return null;
  if (nowCeil !== undefined && Number.isFinite(nowCeil) && nowCeil > 0) {
    // Guard against absurd future timestamps (> 1 day ahead of wall clock)
    const futureLimit = Math.min(MAX_CREDIBLE_CLOCK_MS, Math.floor(nowCeil) + 86_400_000);
    if (floored > futureLimit) return null;
  }
  return floored;
}

function createDefaultZoneAuthEntry(): Volume12C06ZoneAuthEntry {
  return {
    zoneAccess: false,
    zoneCombat: false,
    purificationIdleCert: false,
    bossDefeatedRecord: false,
  };
}

export function createDefaultV12C06ZoneAuth(): Volume12C06ZoneAuthMap {
  return {
    'EX-01': createDefaultZoneAuthEntry(),
    'EX-02': createDefaultZoneAuthEntry(),
    'EX-03': createDefaultZoneAuthEntry(),
    'EX-04': createDefaultZoneAuthEntry(),
  };
}

export function createDefaultV12C06PurificationIdleState(): Volume12C06PurificationIdleState {
  return {
    activeMapId: null,
    startedAt: null,
    lastWatermarkAt: null,
    remainderNum: 0,
    lastSettlementBatchId: null,
    sessionVersion: 1,
  };
}

export function createDefaultV12C06ThreeEraProofs(): Volume12C06ThreeEraProofs {
  return {
    past: false,
    present: false,
    future: false,
    convergence: false,
  };
}

export function createDefaultV12C06CopperCoffinState(): Volume12C06CopperCoffinState {
  return {
    highestClearedTier: 0,
    tierFirstCleared: {
      1: false,
      2: false,
      3: false,
      4: false,
    },
    lastVictoryTier: null,
    sharedRespawnUntil: null,
  };
}

export function createDefaultV12C06BeyondPillConsumed(): Volume12C06BeyondPillConsumedMap {
  return {
    pill_beyond_atk: 0,
    pill_beyond_def: 0,
    pill_beyond_hp: 0,
    pill_beyond_qi: 0,
    pill_beyond_critdmg: 0,
    pill_beyond_hit: 0,
    pill_beyond_dodge: 0,
  };
}

export function createDefaultV12C06BeyondPillMigrationMeta(): Volume12C06BeyondPillMigrationMeta {
  return {
    migratedFromBeyondDaoBonuses: false,
    evidenceComplete: true,
    incompleteFields: [],
    overCapFields: [],
  };
}

export function createDefaultV12C06ThreeEraStoryEvidence(): Volume12C06ThreeEraStoryEvidence {
  return {
    past: false,
    present: false,
    future: false,
    convergence: false,
  };
}

/**
 * WP-03 / WP-A02: Default C06 state grants ZERO growth authority, ZERO rewards,
 * ZERO fake boss clears, ZERO fake three-era proofs, ZERO fake idle certs.
 */
export function createDefaultV12C06State(): Volume12C06State {
  return {
    configVersion: V12_C06_FROZEN_CONFIG_VERSION,
    unlockedMaps: [],
    zoneAuth: createDefaultV12C06ZoneAuth(),
    purificationIdle: createDefaultV12C06PurificationIdleState(),
    threeEraProofs: createDefaultV12C06ThreeEraProofs(),
    threeEraStoryEvidence: createDefaultV12C06ThreeEraStoryEvidence(),
    copperCoffin: createDefaultV12C06CopperCoffinState(),
    beyondPillConsumed: createDefaultV12C06BeyondPillConsumed(),
    beyondPillMigrationMeta: createDefaultV12C06BeyondPillMigrationMeta(),
    claimedC06OnceRewardIds: [],
    paidV12BaseAchievementIds: [],
    visitedMaps: [],
    discoveredHiddenNodes: [],
    completedExploreNodes: [],
    repeatNodeLastCompletedAt: {},
    repeatNodeCompletionCounts: {},
    acceptedQuests: [],
    completedQuests: [],
    puzzleProgress: {},
    activeExploreRun: null,
  };
}

/**
 * WP-12: Derive legacy beyond pill consumption counts from production `state.beyondDaoBonuses`.
 * - NEVER modifies or claws back `state.beyondDaoBonuses`.
 * - NEVER deletes inventory items.
 * - Uses deterministic tolerance for IEEE-754 multiples of 0.01; marks incomplete evidence
 *   explicitly when a legacy bonus value cannot be uniquely inverted to an exact integer count.
 */
export function deriveV12C06BeyondPillMigration(
  beyondDaoBonuses: Partial<BeyondDaoBonuses> | undefined | null,
  rawExistingConsumed?: unknown
): {
  consumed: Volume12C06BeyondPillConsumedMap;
  meta: Volume12C06BeyondPillMigrationMeta;
} {
  const pillCfg = getV12C06BeyondPillConfig();
  const consumed = createDefaultV12C06BeyondPillConsumed();
  const incompleteFields: Volume12C06BeyondPillId[] = [];
  const overCapFields: Volume12C06BeyondPillId[] = [];
  let anyBonusPositive = false;

  const existingRec = isRecord(rawExistingConsumed) ? rawExistingConsumed : null;

  for (const pillId of V12_C06_BEYOND_PILL_IDS) {
    const bonusKey = BEYOND_PILL_TO_BONUS_FIELD[pillId];
    const rawBonus = beyondDaoBonuses ? beyondDaoBonuses[bonusKey] : undefined;
    const validBonus =
      typeof rawBonus === 'number' && Number.isFinite(rawBonus) && rawBonus > 0 ? rawBonus : 0;

    let derivedFromBonus = 0;
    if (validBonus > 0) {
      anyBonusPositive = true;
      const ratio = validBonus / PILL_STEP_PCT;
      const rounded = Math.round(ratio);
      if (Number.isSafeInteger(rounded) && Math.abs(ratio - rounded) <= PILL_FLOAT_TOLERANCE) {
        derivedFromBonus = Math.max(0, rounded);
      } else {
        // Cannot uniquely invert to exact integer pill count: preserve bonus, mark incomplete,
        // and use conservative ceiling count so future IMPL-E cap enforcement never under-counts.
        incompleteFields.push(pillId);
        derivedFromBonus = Number.isSafeInteger(Math.ceil(ratio))
          ? Math.max(1, Math.ceil(ratio))
          : pillCfg.caps[pillId];
      }
    }

    const existingVal = existingRec ? safeNonNegInt(existingRec[pillId], 0) : 0;
    // Never blind-zero a legacy bonus: keep at least the bonus-derived count.
    const finalCount = Math.max(derivedFromBonus, existingVal);
    consumed[pillId] = finalCount;

    if (finalCount > pillCfg.caps[pillId]) {
      overCapFields.push(pillId);
    }
  }

  return {
    consumed,
    meta: {
      migratedFromBeyondDaoBonuses: anyBonusPositive,
      evidenceComplete: incompleteFields.length === 0,
      incompleteFields,
      overCapFields,
    },
  };
}

/**
 * WP-11: Single shared respawn authority projection.
 * Authoritative source is `state.bossRespawns['special_boss_copper_coffin_lord']`.
 * `sharedRespawnUntil` is strictly a read-only projection so two independent timers can never diverge.
 * Clock rollback never shortens an existing valid respawn deadline.
 */
export function resolveV12C06CopperCoffinSharedRespawnUntil(
  bossRespawns: Record<string, number> | undefined | null
): number | null {
  if (!bossRespawns) return null;
  const raw = bossRespawns[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID];
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0 || raw > MAX_CREDIBLE_CLOCK_MS) {
    return null;
  }
  const floored = Math.floor(raw);
  return Number.isSafeInteger(floored) && floored > 0 ? floored : null;
}

export interface SanitizeV12C06Context {
  now?: number;
  beyondDaoBonuses?: Partial<BeyondDaoBonuses> | null;
  bossRespawns?: Record<string, number> | null;
  /** C06-I0-A01 / WP-A02: Optional authoritative true-ending eligibility & unified ledger for derived permission recomputation */
  hasVerifiedTrueEnding?: boolean;
  defeatedBosses?: readonly string[] | null;
  unifiedClaimedEntitlementIds?: readonly string[] | null;
  /** FINAL-FIX (WP-FIX-04 / WP-FIX-05): Optional inventory snapshot for migrating legacy memorial token holders */
  inventory?: readonly { itemId?: string }[] | null;
}

function strictBoolTrue(v: unknown): boolean {
  return v === true;
}

/**
 * WP-03 / WP-04 / WP-A02 (C06-I0-A01) / WP-A14 (C06-I0-A03):
 * Strict, idempotent, fail-closed sanitizer for `state.volume12.c06`.
 * - NEVER uses `Boolean(anyImportedValue)` to grant permissions (rejects "true", "false", 1, 0, {}, []).
 * - NEVER trusts isolated imported `unlockedMaps`, `zoneAuth`, `threeEraProofs`, `copperCoffin`,
 *   or `claimedC06OnceRewardIds` without verified raw evidence & unified ledger proof.
 * - Unwired future module fields stay strictly fail-closed (`false` / `0` / `null`).
 */
export function sanitizeV12C06State(
  raw: unknown,
  ctx?: SanitizeV12C06Context
): Volume12C06State {
  const defaults = createDefaultV12C06State();
  const src = isRecord(raw) ? raw : null;
  const nowCeil =
    typeof ctx?.now === 'number' && Number.isFinite(ctx.now) && ctx.now > 0 ? ctx.now : undefined;
  const hasTrueEnd = ctx?.hasVerifiedTrueEnding === true;
  const hasBossEvidenceCtx = Array.isArray(ctx?.defeatedBosses);
  const defeatedBossSet = new Set<string>(hasBossEvidenceCtx ? ctx!.defeatedBosses! : []);
  const hasUnifiedLedgerCtx = Array.isArray(ctx?.unifiedClaimedEntitlementIds);
  const unifiedOnceSourceSet = new Set<string>();
  if (hasTrueEnd && hasUnifiedLedgerCtx) {
    for (const txKey of ctx!.unifiedClaimedEntitlementIds!) {
      if (typeof txKey !== 'string') continue;
      const sourceId = txKey.startsWith('c06_once:') ? txKey.slice('c06_once:'.length) : txKey;
      if (V12_C06_ONCE_REWARD_SOURCE_ID_SET.has(sourceId)) {
        unifiedOnceSourceSet.add(sourceId);
      }
    }
  }
  const rawCopperCoffinTfc =
    src && isRecord(src.copperCoffin) && isRecord(src.copperCoffin.tierFirstCleared)
      ? src.copperCoffin.tierFirstCleared
      : null;
  const verifiedCopperCoffinTier1Clear =
    hasTrueEnd &&
    V12_C06_MODULE_WIRING.copperCoffinChallenge &&
    (!hasBossEvidenceCtx || defeatedBossSet.has(V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID)) &&
    (hasUnifiedLedgerCtx
      ? unifiedOnceSourceSet.has('c06_rew_coffin_tier_1_first')
      : strictBoolTrue(rawCopperCoffinTfc?.['1']));

  // 0. Sanitize IMPL-A raw persisted story/exploration/quest/puzzle evidence first
  const visitedMaps: Volume12C06MapId[] = [];
  if (hasTrueEnd && src && Array.isArray(src.visitedMaps)) {
    const seen = new Set<string>();
    for (const id of src.visitedMaps) {
      if (typeof id === 'string' && V12_C06_MAP_ID_SET.has(id) && !seen.has(id)) {
        seen.add(id);
        visitedMaps.push(id as Volume12C06MapId);
      }
    }
  }
  const visitedMapSet = new Set<Volume12C06MapId>(visitedMaps);

  const completedExploreNodes: string[] = [];
  if (hasTrueEnd && src && Array.isArray(src.completedExploreNodes)) {
    const seen = new Set<string>();
    for (const id of src.completedExploreNodes) {
      if (typeof id === 'string' && Boolean(V12_C06_NODE_MAP[id]) && !seen.has(id)) {
        seen.add(id);
        completedExploreNodes.push(id);
      }
    }
  }
  const completedNodeSet = new Set<string>(completedExploreNodes);

  const discoveredHiddenNodes: string[] = [];
  if (hasTrueEnd && src && Array.isArray(src.discoveredHiddenNodes)) {
    const seen = new Set<string>();
    for (const id of src.discoveredHiddenNodes) {
      const node = typeof id === 'string' ? V12_C06_NODE_MAP[id] : undefined;
      if (node && node.nodeCategory === 'hidden' && !seen.has(id)) {
        seen.add(id);
        discoveredHiddenNodes.push(id);
      }
    }
  }

  const repeatNodeLastCompletedAt: Record<string, number> = {};
  if (hasTrueEnd && src && isRecord(src.repeatNodeLastCompletedAt)) {
    for (const [nodeId, tsRaw] of Object.entries(src.repeatNodeLastCompletedAt)) {
      const node = V12_C06_NODE_MAP[nodeId];
      if (!node || !node.repeatable) continue;
      const ts = safeTimestampMs(tsRaw, nowCeil);
      if (ts !== null) {
        repeatNodeLastCompletedAt[nodeId] = ts;
      }
    }
  }

  const repeatNodeCompletionCounts: Record<string, number> = {};
  if (hasTrueEnd && src && isRecord(src.repeatNodeCompletionCounts)) {
    for (const [nodeId, cntRaw] of Object.entries(src.repeatNodeCompletionCounts)) {
      const node = V12_C06_NODE_MAP[nodeId];
      if (!node || !node.repeatable) continue;
      const cnt = safeNonNegInt(cntRaw, 0);
      if (cnt > 0) {
        repeatNodeCompletionCounts[nodeId] = cnt;
      }
    }
  }

  const puzzleProgress: Record<string, Volume12C06PuzzleProgressEntry> = {};
  if (hasTrueEnd && src && isRecord(src.puzzleProgress)) {
    for (const [puzzleId, entryRaw] of Object.entries(src.puzzleProgress)) {
      const puz = V12_C06_PUZZLE_MAP[puzzleId];
      if (!puz || !isRecord(entryRaw)) continue;
      const rawStages = Array.isArray(entryRaw.solvedStages) ? entryRaw.solvedStages : [];
      const stageSet = new Set<number>();
      for (const s of rawStages) {
        if (typeof s === 'number' && Number.isSafeInteger(s) && s >= 0 && s < puz.stageCount) {
          stageSet.add(s);
        }
      }
      // Enforce strictly sequential stage completion (0, 1, 2, ...); reject skipped-stage forgery
      const solvedStages: number[] = [];
      for (let i = 0; i < puz.stageCount; i++) {
        if (stageSet.has(i)) solvedStages.push(i);
        else break;
      }
      const completed = solvedStages.length === puz.stageCount;
      const completedAt = completed ? safeTimestampMs(entryRaw.completedAt, nowCeil) : null;
      if (solvedStages.length > 0) {
        puzzleProgress[puzzleId] = { solvedStages, completed, completedAt };
      }
    }
  }

  const acceptedQuests: string[] = [];
  if (hasTrueEnd && src && Array.isArray(src.acceptedQuests)) {
    const seen = new Set<string>();
    for (const qId of src.acceptedQuests) {
      if (
        typeof qId === 'string' &&
        (Boolean(V12_C06_MAIN_QUEST_MAP[qId]) || Boolean(V12_C06_SIDE_QUEST_MAP[qId])) &&
        !seen.has(qId)
      ) {
        seen.add(qId);
        acceptedQuests.push(qId);
      }
    }
  }

  // Validate completedQuests against real prereq chain (reject forged EX-Q07/EX-Q08 without prereqs!)
  const rawCompletedQuestSet = new Set<string>();
  if (hasTrueEnd && src && Array.isArray(src.completedQuests)) {
    for (const qId of src.completedQuests) {
      if (
        typeof qId === 'string' &&
        (Boolean(V12_C06_MAIN_QUEST_MAP[qId]) || Boolean(V12_C06_SIDE_QUEST_MAP[qId]))
      ) {
        rawCompletedQuestSet.add(qId);
      }
    }
  }
  const completedQuests: string[] = [];
  const verifiedQuestSet = new Set<string>();
  const canVerifyQuestCompletion = (qId: string): boolean => {
    if (!rawCompletedQuestSet.has(qId)) return false;
    const mq = V12_C06_MAIN_QUEST_MAP[qId];
    if (mq) {
      // C06-IB-A06 (IMPL-C): Decouple EX-Q08 story completion & EX-B01 arrival from unwired
      // copperCoffinChallenge so EX-Q08 can complete once EX-Q07 is verified and EX-B01 is visited,
      // WITHOUT forging any Copper Coffin tier clear or boss reward!
      if (
        qId === 'EX-Q08' &&
        !V12_C06_MODULE_WIRING.copperCoffinChallenge &&
        !V12_C06_MODULE_WIRING.threeEraInvestigation
      ) {
        return false;
      }
      // Check prereq quests
      for (const pre of mq.prerequisites) {
        if (pre.startsWith('quest_complete:')) {
          const dep = pre.slice('quest_complete:'.length);
          if (!verifiedQuestSet.has(dep)) return false;
        }
      }
      // Check objective evidence where wired
      for (const obj of mq.objectives) {
        if (obj.type === 'map_visit' && !visitedMapSet.has(obj.targetId as Volume12C06MapId)) return false;
        if (obj.type === 'explore_node' && !completedNodeSet.has(obj.targetId)) return false;
        if (obj.type === 'boss_defeat' && hasBossEvidenceCtx && !defeatedBossSet.has(obj.targetId)) return false;
        if (obj.type === 'boss_tier_clear') {
          if (V12_C06_MODULE_WIRING.copperCoffinChallenge) {
            if (!verifiedCopperCoffinTier1Clear) return false;
          } else if (!(qId === 'EX-Q08' && V12_C06_MODULE_WIRING.threeEraInvestigation)) {
            return false;
          }
        }
      }
      return true;
    }
    const sq = V12_C06_SIDE_QUEST_MAP[qId];
    if (sq) {
      for (const obj of sq.objectives) {
        if (obj.targetId.startsWith('node_') && !completedNodeSet.has(obj.targetId)) return false;
        if (obj.targetId.startsWith('c06_mob_') && !V12_C06_MODULE_WIRING.purificationBattle) return false;
      }
      return true;
    }
    return false;
  };
  // Deterministic topological pass over main quests then side quests
  for (const qId of ['EX-Q01', 'EX-Q02', 'EX-Q03', 'EX-Q04', 'EX-Q05', 'EX-Q06', 'EX-Q07', 'EX-Q08']) {
    if (canVerifyQuestCompletion(qId)) {
      verifiedQuestSet.add(qId);
      completedQuests.push(qId);
    }
  }
  for (const sqId of Object.keys(V12_C06_SIDE_QUEST_MAP)) {
    if (canVerifyQuestCompletion(sqId)) {
      verifiedQuestSet.add(sqId);
      completedQuests.push(sqId);
    }
  }

  let activeExploreRun: Volume12C06ActiveExploreRun | null = null;
  if (hasTrueEnd && V12_C06_MODULE_WIRING.mapAndStory && src && isRecord(src.activeExploreRun)) {
    const r = src.activeExploreRun;
    const node = typeof r.nodeId === 'string' ? V12_C06_NODE_MAP[r.nodeId] : undefined;
    const startedAt = safeTimestampMs(r.startedAt, nowCeil);
    if (node && startedAt !== null && r.mapId === node.mapId) {
      activeExploreRun = {
        nodeId: node.nodeId,
        mapId: node.mapId,
        startedAt,
        durationSec: node.durationSec,
        isRepeat: node.repeatable && strictBoolTrue(r.isRepeat),
      };
    }
  }

  // 1. unlockedMaps: DERIVED STRICTLY from verified true-ending + frozen DAG prerequisites
  //    (NEVER trusts isolated imported `raw.unlockedMaps`!)
  const unlockedMaps: Volume12C06MapId[] = [];
  if (hasTrueEnd && V12_C06_MODULE_WIRING.mapAndStory) {
    for (const mapId of Object.keys(V12_C06_MAP_DESCRIPTOR_MAP) as Volume12C06MapId[]) {
      const desc = V12_C06_MAP_DESCRIPTOR_MAP[mapId];
      let prereqsMet = true;
      for (const pre of desc.entryPrerequisites) {
        if (pre === 'v12_true_ending_shatter_origin') continue;
        if (pre.startsWith('boss_defeat:')) {
          const bossId = pre.slice('boss_defeat:'.length);
          if (!defeatedBossSet.has(bossId)) {
            prereqsMet = false;
            break;
          }
        } else if (pre.startsWith('quest_complete:')) {
          const depQ = pre.slice('quest_complete:'.length);
          if (!verifiedQuestSet.has(depQ)) {
            prereqsMet = false;
            break;
          }
        } else {
          prereqsMet = false;
          break;
        }
      }
      if (prereqsMet) {
        unlockedMaps.push(mapId);
      }
    }
  }
  const unlockedMapSet = new Set<string>(unlockedMaps);

  // 2. zoneAuth: ALL 4 separated authorities DERIVED STRICTLY from verified raw evidence
  //    (NEVER trusts isolated imported booleans; NEVER depends on Copper Coffin clears!)
  //    Closes C06-I0-A01 zoneAuth sub-item.
  const zoneAuth = createDefaultV12C06ZoneAuth();
  for (const zoneId of V12_C06_PURIFICATION_ZONE_IDS) {
    const tierCfg = V12_C06_PURIFICATION_IDLE_TIERS[zoneId];
    const mapId = V12_C06_MAP_CODE_TO_ID[zoneId];
    const prereqBossDefeated =
      tierCfg.prereqBossId === null ? true : defeatedBossSet.has(tierCfg.prereqBossId);
    const accessOk = hasTrueEnd && V12_C06_MODULE_WIRING.mapAndStory && unlockedMapSet.has(mapId);
    const combatOk =
      hasTrueEnd && V12_C06_MODULE_WIRING.purificationBattle && accessOk && prereqBossDefeated;
    const idleCertOk =
      hasTrueEnd && V12_C06_MODULE_WIRING.purificationIdle && accessOk && prereqBossDefeated;
    const bossDefeatedOk =
      hasTrueEnd && V12_C06_MODULE_WIRING.regionBoss && defeatedBossSet.has(tierCfg.bossId);
    zoneAuth[zoneId] = {
      zoneAccess: accessOk,
      zoneCombat: combatOk,
      purificationIdleCert: idleCertOk,
      bossDefeatedRecord: bossDefeatedOk,
    };
  }

  // 2b. regionBossVictories: strictly gated by verified defeatedBossSet
  const regionBossVictories: Partial<
    Record<Volume12C06RegionBossId, Volume12C06RegionBossVictoryRecord>
  > = {};
  const rawVictories = src && isRecord(src.regionBossVictories) ? src.regionBossVictories : null;
  if (hasTrueEnd && V12_C06_MODULE_WIRING.regionBoss) {
    for (const bossId of V12_C06_REGION_BOSS_IDS) {
      if (!defeatedBossSet.has(bossId)) continue;
      const rv = rawVictories && isRecord(rawVictories[bossId]) ? rawVictories[bossId] : null;
      const fallbackTs = nowCeil ?? 0;
      const firstDefeatedAt = (rv && safeTimestampMs(rv.firstDefeatedAt, nowCeil)) ?? fallbackTs;
      const lastDefeatedAt = Math.max(
        firstDefeatedAt,
        (rv && safeTimestampMs(rv.lastDefeatedAt, nowCeil)) ?? firstDefeatedAt
      );
      const killCount = Math.max(1, rv ? safeNonNegInt(rv.killCount, 1) : 1);
      regionBossVictories[bossId] = { firstDefeatedAt, lastDefeatedAt, killCount };
    }
  }

  // 3. purificationIdle: sanitize numbers/watermarks; activeMapId requires verified purificationIdleCert
  const rawIdle = src && isRecord(src.purificationIdle) ? src.purificationIdle : null;
  let activeMapId: Volume12C06PurificationZoneId | null = null;
  if (
    hasTrueEnd &&
    V12_C06_MODULE_WIRING.purificationIdle &&
    rawIdle &&
    typeof rawIdle.activeMapId === 'string' &&
    V12_C06_PURIFICATION_ZONE_SET.has(rawIdle.activeMapId) &&
    zoneAuth[rawIdle.activeMapId as Volume12C06PurificationZoneId]?.purificationIdleCert
  ) {
    activeMapId = rawIdle.activeMapId as Volume12C06PurificationZoneId;
  }

  let startedAt = rawIdle ? safeTimestampMs(rawIdle.startedAt, nowCeil) : null;
  let lastWatermarkAt = rawIdle ? safeTimestampMs(rawIdle.lastWatermarkAt, nowCeil) : null;
  if (!V12_C06_MODULE_WIRING.purificationIdle || !hasTrueEnd) {
    activeMapId = null;
    startedAt = null;
    lastWatermarkAt = null;
  } else {
    if (activeMapId === null || startedAt === null) {
      activeMapId = null;
      startedAt = null;
    } else if (lastWatermarkAt === null || lastWatermarkAt < startedAt) {
      lastWatermarkAt = startedAt;
    }
  }

  const rawRem = rawIdle ? safeNonNegInt(rawIdle.remainderNum, 0) : 0;
  const remainderNum =
    hasTrueEnd && V12_C06_MODULE_WIRING.purificationIdle && rawRem >= 0 && rawRem <= 59 ? rawRem : 0;
  const rawMatRem = rawIdle ? safeNonNegInt(rawIdle.materialRemainderNum, 0) : 0;
  const materialRemainderNum =
    hasTrueEnd && V12_C06_MODULE_WIRING.purificationIdle && rawMatRem >= 0 && rawMatRem <= 59
      ? rawMatRem
      : 0;
  const lastSettlementBatchId =
    hasTrueEnd &&
    V12_C06_MODULE_WIRING.purificationIdle &&
    rawIdle &&
    typeof rawIdle.lastSettlementBatchId === 'string' &&
    rawIdle.lastSettlementBatchId.trim().length > 0 &&
    rawIdle.lastSettlementBatchId.length <= 128
      ? rawIdle.lastSettlementBatchId.trim()
      : null;
  const sessionVersion = rawIdle ? Math.max(1, safeNonNegInt(rawIdle.sessionVersion, 1)) : 1;
  const settledCyclesTotal =
    hasTrueEnd && rawIdle ? safeNonNegInt(rawIdle.settledCyclesTotal, 0) : 0;
  const settledUnitsTotal =
    hasTrueEnd && rawIdle ? safeNonNegInt(rawIdle.settledUnitsTotal, 0) : 0;
  const settledBatchIds: string[] = [];
  if (hasTrueEnd && rawIdle && Array.isArray(rawIdle.settledBatchIds)) {
    const seenBatch = new Set<string>();
    for (const bid of rawIdle.settledBatchIds) {
      if (typeof bid === 'string' && bid.startsWith('c06_idle_') && bid.length <= 128 && !seenBatch.has(bid)) {
        seenBatch.add(bid);
        settledBatchIds.push(bid);
        if (settledBatchIds.length >= 200) break;
      }
    }
  }

  const purificationIdle: Volume12C06PurificationIdleState = {
    activeMapId,
    startedAt,
    lastWatermarkAt,
    remainderNum,
    materialRemainderNum,
    lastSettlementBatchId,
    sessionVersion,
    settledCyclesTotal,
    settledUnitsTotal,
    settledBatchIds,
  };

  // 4b. threeEraStoryEvidence (IMPL-A story completion): DERIVED strictly from verified quest + final node evidence
  const pastStoryDone =
    hasTrueEnd && verifiedQuestSet.has('EX-Q04') && completedNodeSet.has('node_v12_c06_ex06_m04');
  const presentStoryDone =
    hasTrueEnd && verifiedQuestSet.has('EX-Q05') && completedNodeSet.has('node_v12_c06_ex07_m04');
  const futureStoryDone =
    hasTrueEnd && verifiedQuestSet.has('EX-Q06') && completedNodeSet.has('node_v12_c06_ex08_m04');
  const threeEraStoryEvidence: Volume12C06ThreeEraStoryEvidence = {
    past: pastStoryDone,
    present: presentStoryDone,
    future: futureStoryDone,
    convergence: pastStoryDone && presentStoryDone && futureStoryDone && verifiedQuestSet.has('EX-Q07'),
  };

  // 4. threeEraProofs (IMPL-C combat prep): DERIVED STRICTLY from verified raw evidence chain
  //    (mapVisit + finalNode + quest + puzzle for past/present/future; EX-Q07 + EX-05 + 3-era story for convergence).
  //    NEVER trusts isolated imported booleans! Closes C06-I0-A01 three-era sub-item.
  const threeEraProofs: Volume12C06ThreeEraProofs = V12_C06_MODULE_WIRING.threeEraInvestigation
    ? {
        past:
          pastStoryDone &&
          visitedMapSet.has('map_v12_c06_ex06_past_burial_river') &&
          Boolean(puzzleProgress['puzzle_v12_c06_05']?.completed),
        present:
          presentStoryDone &&
          visitedMapSet.has('map_v12_c06_ex07_present_heavens_silence') &&
          Boolean(puzzleProgress['puzzle_v12_c06_06']?.completed),
        future:
          futureStoryDone &&
          visitedMapSet.has('map_v12_c06_ex08_future_originless_shore') &&
          Boolean(puzzleProgress['puzzle_v12_c06_07']?.completed),
        convergence:
          threeEraStoryEvidence.convergence &&
          visitedMapSet.has('map_v12_c06_ex05_wan_dao_origin_hall'),
      }
    : createDefaultV12C06ThreeEraProofs();

  // 5. copperCoffin (WP-D04 / C06-I0-A01): REAL-EVIDENCE verification ONLY!
  //    NEVER trusts isolated imported tierFirstCleared booleans without unified ledger & boss/gate proof.
  //    sharedRespawnUntil strictly projected from single authority `state.bossRespawns`.
  const copperCoffin = createDefaultV12C06CopperCoffinState();
  if (hasTrueEnd && V12_C06_MODULE_WIRING.copperCoffinChallenge) {
    const bossEvidenceOk =
      !hasBossEvidenceCtx || defeatedBossSet.has(V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID);
    const hasTierLedgerProof = (tier: Volume12C06CopperCoffinTier): boolean =>
      hasUnifiedLedgerCtx
        ? unifiedOnceSourceSet.has(`c06_rew_coffin_tier_${tier}_first`)
        : strictBoolTrue(rawCopperCoffinTfc?.[String(tier)]);
    const t1 = bossEvidenceOk && hasTierLedgerProof(1);
    const t2 = t1 && verifiedQuestSet.has('EX-Q08') && threeEraProofs.past && hasTierLedgerProof(2);
    const t3 = t2 && threeEraProofs.present && hasTierLedgerProof(3);
    const t4 = t3 && threeEraProofs.future && hasTierLedgerProof(4);
    copperCoffin.tierFirstCleared = { 1: t1, 2: t2, 3: t3, 4: t4 };
    copperCoffin.highestClearedTier = t4 ? 4 : t3 ? 3 : t2 ? 2 : t1 ? 1 : 0;
    const rawLast = src && isRecord(src.copperCoffin) ? src.copperCoffin.lastVictoryTier : null;
    if (
      (rawLast === 1 || rawLast === 2 || rawLast === 3 || rawLast === 4) &&
      copperCoffin.tierFirstCleared[rawLast as Volume12C06CopperCoffinTier]
    ) {
      copperCoffin.lastVictoryTier = rawLast;
    } else if (copperCoffin.highestClearedTier > 0) {
      copperCoffin.lastVictoryTier = copperCoffin.highestClearedTier as Volume12C06CopperCoffinTier;
    }
  }
  copperCoffin.sharedRespawnUntil = resolveV12C06CopperCoffinSharedRespawnUntil(ctx?.bossRespawns);

  // 6. beyondPillConsumed: derive safely from production beyondDaoBonuses (zero clawback)
  const { consumed: beyondPillConsumed, meta: beyondPillMigrationMeta } =
    deriveV12C06BeyondPillMigration(ctx?.beyondDaoBonuses, src?.beyondPillConsumed);

  // 7. claimedC06OnceRewardIds (C06-I0-A03): controlled projection from unified C05 primordial ledger ONLY
  //    Isolated imported IDs without unified ledger `c06_once:<sourceId>` proof are stripped!
  const claimedC06OnceRewardIds: string[] = [];
  if (hasTrueEnd && Array.isArray(ctx?.unifiedClaimedEntitlementIds)) {
    const seen = new Set<string>();
    for (const txKey of ctx!.unifiedClaimedEntitlementIds) {
      if (typeof txKey !== 'string') continue;
      const sourceId = txKey.startsWith('c06_once:') ? txKey.slice('c06_once:'.length) : txKey;
      if (V12_C06_ONCE_REWARD_SOURCE_ID_SET.has(sourceId) && !seen.has(sourceId)) {
        seen.add(sourceId);
        claimedC06OnceRewardIds.push(sourceId);
      }
    }
  }

  // 8. paidV12BaseAchievementIds: preserve only valid historical V12 base achievement IDs (deduped)
  const paidV12BaseAchievementIds: string[] = [];
  if (src && Array.isArray(src.paidV12BaseAchievementIds)) {
    const seen = new Set<string>();
    for (const id of src.paidV12BaseAchievementIds) {
      if (
        typeof id === 'string' &&
        V12_C06_LEGACY_BASE_ACHIEVEMENT_ID_SET.has(id) &&
        !seen.has(id)
      ) {
        seen.add(id);
        paidV12BaseAchievementIds.push(id);
      }
    }
  }

  // 9. refinementTxHistory (IMPL-C): sanitize atomic origin refinement transactions (capped at 200)
  const refinementTxHistory: Volume12C06RefinementTxRecord[] = [];
  if (
    hasTrueEnd &&
    V12_C06_MODULE_WIRING.materialExchange &&
    src &&
    Array.isArray(src.refinementTxHistory)
  ) {
    const seenTx = new Set<string>();
    for (const rawTx of src.refinementTxHistory) {
      if (!isRecord(rawTx)) continue;
      const txId = typeof rawTx.txId === 'string' ? rawTx.txId.trim() : '';
      const recipeId = typeof rawTx.recipeId === 'string' ? rawTx.recipeId : '';
      const recipe = V12_C06_ORIGIN_REFINEMENT_RECIPE_MAP[recipeId];
      const batchCount = safeNonNegInt(rawTx.batchCount, 0);
      const executedAt = safeTimestampMs(rawTx.executedAt, nowCeil);
      if (
        !txId ||
        txId.length > 128 ||
        seenTx.has(txId) ||
        !recipe ||
        batchCount <= 0 ||
        executedAt === null
      ) {
        continue;
      }
      const inputConsumed = batchCount * recipe.inputQty;
      const outputProduced = batchCount * recipe.outputQty;
      if (!Number.isSafeInteger(inputConsumed) || !Number.isSafeInteger(outputProduced)) {
        continue;
      }
      seenTx.add(txId);
      refinementTxHistory.push({
        txId,
        recipeId: recipe.id,
        batchCount,
        inputId: recipe.inputId,
        inputConsumed,
        outputId: recipe.outputId,
        outputProduced,
        executedAt,
      });
      if (refinementTxHistory.length >= 200) break;
    }
  }

  // 10. pendingCopperCoffinDrops (IMPL-E / WP-E09): sanitize deterministic full-bag pending drops
  const pendingCopperCoffinDrops: Volume12C06PendingCopperCoffinDrop[] = [];
  if (hasTrueEnd && V12_C06_MODULE_WIRING.terminalEquipment && src && Array.isArray(src.pendingCopperCoffinDrops)) {
    const seenDropTx = new Set<string>();
    for (const rawDrop of src.pendingCopperCoffinDrops) {
      if (!isRecord(rawDrop)) continue;
      const dropTxId = typeof rawDrop.dropTxId === 'string' ? rawDrop.dropTxId.trim() : '';
      if (!dropTxId || dropTxId.length > 160 || seenDropTx.has(dropTxId)) continue;
      const tier = rawDrop.tier;
      if (tier !== 1 && tier !== 2 && tier !== 3 && tier !== 4) continue;
      const itemId = rawDrop.itemId;
      if (typeof itemId !== 'string' || !isV12C06TerminalEquipmentId(itemId)) continue;
      const rolledAt = safeTimestampMs(rawDrop.rolledAt, nowCeil) ?? (nowCeil ?? 0);
      seenDropTx.add(dropTxId);
      pendingCopperCoffinDrops.push({
        dropTxId,
        tier,
        itemId: itemId as Volume12C06TerminalEquipmentId,
        rolledAt,
      });
      if (pendingCopperCoffinDrops.length >= 50) break;
    }
  }

  // 11. txReplayGuard (IMPL-E / WP-E24 + FINAL-FIX / WP-FIX-08~12 / closes C06-FINAL-A01):
  //     bounded replay window + monotonic eviction watermark + op-kind & paramsHash binding
  const rawGuard = src && isRecord(src.txReplayGuard) ? src.txReplayGuard : null;
  const recentTxIds: string[] = [];
  const recentTxMeta: Record<string, { seq: number; ts: number; kind: string; paramsHash?: string }> = {};
  let maxRecentSeq = 0;
  if (rawGuard && Array.isArray(rawGuard.recentTxIds)) {
    const seenGuard = new Set<string>();
    const rawMeta = isRecord(rawGuard.recentTxMeta) ? rawGuard.recentTxMeta : null;
    for (const rawId of rawGuard.recentTxIds) {
      if (typeof rawId !== 'string') continue;
      const trimmed = rawId.trim();
      if (!trimmed || trimmed.length > 160 || seenGuard.has(trimmed)) continue;
      seenGuard.add(trimmed);
      recentTxIds.push(trimmed);
      const m = rawMeta && isRecord(rawMeta[trimmed]) ? rawMeta[trimmed] : null;
      if (m) {
        const seq = safeNonNegInt(m.seq, 0);
        const ts = safeTimestampMs(m.ts, nowCeil) ?? 0;
        const kind = typeof m.kind === 'string' && m.kind.length <= 40 ? m.kind : 'tx';
        const paramsHash =
          typeof m.paramsHash === 'string' && m.paramsHash.length > 0 && m.paramsHash.length <= 256
            ? m.paramsHash
            : undefined;
        if (seq > 0) {
          recentTxMeta[trimmed] = paramsHash ? { seq, ts, kind, paramsHash } : { seq, ts, kind };
          if (seq > maxRecentSeq) maxRecentSeq = seq;
        }
      }
      if (recentTxIds.length >= 200) break;
    }
  }
  const evictedCount = rawGuard ? safeNonNegInt(rawGuard.evictedCount, 0) : 0;
  const rawHighWaterSeq = rawGuard ? safeNonNegInt(rawGuard.evictedHighWaterSeq, 0) : 0;
  const evictedHighWaterSeq = evictedCount > 0 ? Math.max(rawHighWaterSeq, evictedCount) : rawHighWaterSeq;
  const rawNextSeq = rawGuard ? safeNonNegInt(rawGuard.nextSeq, 1) : 1;
  const txReplayGuard: Volume12C06TxReplayGuardState = {
    nextSeq: Math.max(1, rawNextSeq, evictedHighWaterSeq + 1, maxRecentSeq + 1),
    evictedCount,
    evictedHighWaterSeq,
    evictedHighWaterTs: (rawGuard ? safeTimestampMs(rawGuard.evictedHighWaterTs, nowCeil) : null) ?? 0,
    recentTxIds,
    recentTxMeta,
  };

  // 12. unlockedC06AchievementIds (IMPL-E / WP-E19): derived strictly from verified unified ledger proof
  const unlockedC06AchievementIds: string[] = [];
  if (hasTrueEnd && V12_C06_MODULE_WIRING.achievementBackfill) {
    for (const ach of V12_C06_ACHIEVEMENTS) {
      if (unifiedOnceSourceSet.has(ach.rewardSourceId)) {
        unlockedC06AchievementIds.push(ach.id);
      }
    }
  }

  // 13. memorialTokenClaimed (FINAL-FIX / WP-FIX-04 & WP-FIX-05 / C06-FINAL-A02):
  //     Permanent per-slot claim authority. Once true (or migrated from legacy inventory ownership),
  //     NEVER resets on missing item, map switch, Mod off, repeated normalization, or tx eviction.
  const hasMemorialInInventory = Array.isArray(ctx?.inventory)
    ? ctx!.inventory.some((it) => it?.itemId === V12_C06_MEMORIAL_ITEM_ID)
    : false;
  const memorialTokenClaimed = Boolean(src?.memorialTokenClaimed === true || hasMemorialInInventory);
  const memorialTokenClaimedAt = memorialTokenClaimed
    ? safeTimestampMs(src?.memorialTokenClaimedAt, nowCeil)
    : null;

  return {
    configVersion: defaults.configVersion,
    unlockedMaps,
    zoneAuth,
    purificationIdle,
    threeEraProofs,
    threeEraStoryEvidence,
    copperCoffin,
    beyondPillConsumed,
    beyondPillMigrationMeta,
    claimedC06OnceRewardIds,
    paidV12BaseAchievementIds,
    visitedMaps,
    discoveredHiddenNodes,
    completedExploreNodes,
    repeatNodeLastCompletedAt,
    repeatNodeCompletionCounts,
    acceptedQuests,
    completedQuests,
    puzzleProgress,
    activeExploreRun,
    regionBossVictories,
    refinementTxHistory,
    pendingCopperCoffinDrops,
    txReplayGuard,
    unlockedC06AchievementIds,
    memorialTokenClaimed,
    memorialTokenClaimedAt,
  };
}

/**
 * WP-05: Check whether the player holds verified C05 True Ending (`shatter_origin`) authority.
 * Strictly reuses existing C05 ending & plot-flag authority; NEVER trusts isolated map unlocks,
 * single achievement IDs, or `highestClearedTier`.
 */
export function hasVerifiedV12C06TrueEndingEligibility(state: GameState): {
  eligible: boolean;
  isReadOnly: boolean;
  modEnabled: boolean;
  denialCode: 'NONE' | 'READ_ONLY_BAD_ENDING' | 'MOD_DISABLED' | 'NO_V12_TRUE_ENDING';
  reason: string;
} {
  const v12 = state.volume12;
  const isBadEndingReadOnly = Boolean(
    v12 &&
      (v12.endingReached === 'corruption_ending' ||
        v12.authorityConflictReason !== null ||
        v12.badEndingEvidence !== null ||
        (typeof v12.v12Corruption === 'number' && v12.v12Corruption >= 100 && v12.endingReached !== 'shatter_origin'))
  );
  if (isBadEndingReadOnly) {
    return {
      eligible: false,
      isReadOnly: true,
      modEnabled: Boolean(state.modConfig?.installedMods?.perfect_zhetian?.enabled),
      denialCode: 'READ_ONLY_BAD_ENDING',
      reason: '当前存档处于第十二卷不可逆坏结局只读保护态，无法进入或操作 CONTENT-06 内容。',
    };
  }

  const modEnabled = Boolean(state.modConfig?.installedMods?.perfect_zhetian?.enabled);
  if (!modEnabled) {
    return {
      eligible: false,
      isReadOnly: false,
      modEnabled: false,
      denialCode: 'MOD_DISABLED',
      reason: '须启用《完美遮天》Mod 并达成第十二卷真结局【重创本源（shatter_origin）】。',
    };
  }

  const hasEnteredV12 = Boolean(v12?.enteredAt);
  const endingIsShatter = v12?.endingReached === 'shatter_origin';
  const flags = state.lore?.plotFlags ?? [];
  const hasTrueEndingFlag = flags.includes('flag_v12_ending_shatter_origin');
  const defeatedBosses = state.defeatedBosses ?? [];
  const plateauDefeated = defeatedBosses.includes('v12_boss_plateau_consciousness');
  // WP-A03 (C06-I0-A02): NEVER allow `copperCoffinLordPrereqUnlocked` alone to substitute for
  // ten-ancestors termination + plateau/origin-shatter authority!
  const tenAncestorsTerminated = v12?.altarFinalBattle?.ancestorsTerminated === true;
  const originShatteredEvidence =
    flags.includes('flag_v12_altar_origin_shattered') ||
    (v12?.endingLocked === true && v12?.altarFinalBattle?.playerDeliveredFinalShatter === true) ||
    (Array.isArray(v12?.altarFinalBattle?.nodesRemaining) &&
      v12!.altarFinalBattle!.nodesRemaining.length === 4 &&
      v12!.altarFinalBattle!.nodesRemaining.every((rem) => rem === false));

  if (
    hasEnteredV12 &&
    endingIsShatter &&
    hasTrueEndingFlag &&
    tenAncestorsTerminated &&
    plateauDefeated &&
    originShatteredEvidence
  ) {
    return {
      eligible: true,
      isReadOnly: false,
      modEnabled: true,
      denialCode: 'NONE',
      reason: '已持有第十二卷真结局【重创本源（shatter_origin）】合法权威资格。',
    };
  }

  if (v12?.endingReached === 'seal_darkness') {
    return {
      eligible: false,
      isReadOnly: false,
      modEnabled: true,
      denialCode: 'NO_V12_TRUE_ENDING',
      reason: '当前为【暂封黑暗（seal_darkness）】结局，须完成真结局【重创本源（shatter_origin）】方可具备 CONTENT-06 剧情资格。',
    };
  }

  return {
    eligible: false,
    isReadOnly: false,
    modEnabled: true,
    denialCode: 'NO_V12_TRUE_ENDING',
    reason: '尚未达成第十二卷真结局【重创本源（shatter_origin）】，无法进入 CONTENT-06 终局篇。',
  };
}

/**
 * WP-05 / WP-06: Unified fail-closed permission resolver for all C06 modules.
 */
export function resolveV12C06ModuleAccess(
  state: GameState,
  module: Volume12C06ModuleKey
): Volume12C06PermissionResult {
  const elig = hasVerifiedV12C06TrueEndingEligibility(state);
  const moduleWired = V12_C06_MODULE_WIRING[module] === true;

  if (elig.isReadOnly) {
    return {
      module,
      hasC06StoryEligibility: false,
      moduleWired,
      operationAllowed: false,
      settlementAllowed: false,
      isReadOnly: true,
      denialCode: 'READ_ONLY_BAD_ENDING',
      reason: elig.reason,
    };
  }

  if (!moduleWired) {
    return {
      module,
      hasC06StoryEligibility: elig.eligible,
      moduleWired: false,
      operationAllowed: false,
      settlementAllowed: false,
      isReadOnly: false,
      denialCode: 'MODULE_NOT_WIRED',
      reason:
        module === 'copperCoffinChallenge'
          ? V12_C06_COPPER_COFFIN_UNAVAILABLE_REASON
          : `CONTENT-06 模块【${module}】尚未完成生产接线，当前处于安全关闭状态。`,
    };
  }

  // `foundationAndSave` is wired for state normalization/compatibility,
  // while gameplay settlement stays strictly disabled in IMPL-0.
  if (module === 'foundationAndSave') {
    return {
      module,
      hasC06StoryEligibility: elig.eligible,
      moduleWired: true,
      operationAllowed: true,
      settlementAllowed: false,
      isReadOnly: false,
      denialCode: 'NONE',
      reason: elig.eligible
        ? 'CONTENT-06 基础状态与存档兼容层已就绪（具备真结局资格，新增玩法待后续阶段开放）。'
        : 'CONTENT-06 基础状态与存档兼容层已就绪（当前存档尚不具备真结局剧情资格）。',
    };
  }

  if (!elig.eligible) {
    return {
      module,
      hasC06StoryEligibility: false,
      moduleWired: true,
      operationAllowed: false,
      settlementAllowed: false,
      isReadOnly: false,
      denialCode: elig.denialCode,
      reason: elig.reason,
    };
  }

  return {
    module,
    hasC06StoryEligibility: true,
    moduleWired: true,
    operationAllowed: true,
    settlementAllowed: true,
    isReadOnly: false,
    denialCode: 'NONE',
    reason: '已满足 CONTENT-06 权限与模块接线条件。',
  };
}

/**
 * WP-07 / WP-08: Identify whether a map/monster target belongs to the legacy Copper Coffin encounter.
 */
export function isLegacyCopperCoffinTarget(
  mapId?: string | null,
  monsterId?: string | null,
  monsterMapId?: string | null
): boolean {
  return (
    monsterId === V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID ||
    mapId === V12_C06_LEGACY_COPPER_COFFIN_MAP_ID ||
    monsterMapId === V12_C06_LEGACY_COPPER_COFFIN_MAP_ID
  );
}

/**
 * WP-D05 / WP-D17: Exact Copper Coffin Boss / Canonical Arena target detector.
 * Distinguishes `special_boss_copper_coffin_lord` & `map_v12_c06_exb01_copper_coffin_arena`
 * from `beyond_dao_1..10` on `endgame_beyond_jidao_domain`!
 */
export function isCopperCoffinBossTarget(
  mapId?: string | null,
  monsterId?: string | null
): boolean {
  return (
    monsterId === V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID ||
    mapId === V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID
  );
}

/**
 * WP-D05 / WP-D17 (ANC-07): Always abort any in-flight Copper Coffin combat session
 * (on save load, WDCS1 import, or offline settlement).
 * Strictly releases activity slot to `{ type: 'idle' }`, clears ephemeral combat runtime,
 * grants ZERO rewards/marks/gear/points, and preserves `bossRespawns` & historical gear.
 */
export function abortCopperCoffinInFlightSession(
  state: GameState,
  reason: string = V12_C06_COPPER_COFFIN_ONLINE_ONLY_REASON
): { stopped: boolean; reason?: string } {
  const activityIsCopperCoffin =
    state.activity?.type === 'combat' &&
    isCopperCoffinBossTarget(state.activity.mapId, state.activity.monsterId);
  const combatTargetIsCopperCoffin =
    state.combat?.activeMonsterId === V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID ||
    Boolean(state.combat?.c06CopperCoffin);

  if (!activityIsCopperCoffin && !combatTargetIsCopperCoffin) {
    return { stopped: false };
  }

  if (activityIsCopperCoffin) {
    state.activity = { type: 'idle' };
  }
  if (state.combat) {
    state.combat.activeMonsterId = null;
    state.combat.monsterHp = 0;
    state.combat.monsterMaxHp = 0;
    state.combat.respawnTimer = 0;
    state.combat.bossPhaseState = undefined;
    state.combat.c06CopperCoffin = undefined;
    state.combat.c06Mech = undefined;
    state.combat.daoRuntime = undefined;
  }
  clearV12C03CombatRuntime(state);
  clearV12C04CombatRuntime(state);
  clearV12C05CombatRuntime(state);

  return { stopped: true, reason };
}

/**
 * WP-07: Check Copper Coffin challenge availability through C06 unified gate.
 * While `copperCoffinChallenge` is unwired (IMPL-0 ~ IMPL-C), strictly blocks combat start
 * with a clear C06-not-open reason WITHOUT revoking the player's true ending eligibility.
 */
export function resolveV12C06CopperCoffinChallengeAccess(state: GameState): {
  allowed: boolean;
  hasTrueEndingEligibility: boolean;
  moduleWired: boolean;
  reason: string;
} {
  const perm = resolveV12C06ModuleAccess(state, 'copperCoffinChallenge');
  return {
    allowed: perm.operationAllowed,
    hasTrueEndingEligibility: perm.hasC06StoryEligibility,
    moduleWired: perm.moduleWired,
    reason: perm.reason,
  };
}

/**
 * WP-08: Safe stop & migration for any in-progress legacy Copper Coffin combat activity
 * (online combat, offline combat, legacy save load, WDCS1 import, auto-continue).
 * - Releases activity slot to `{ type: 'idle' }`.
 * - Clears active combat runtime fields.
 * - Grants ZERO rewards, ZERO marks, ZERO gear, ZERO C06 attr points, ZERO fake first clear.
 * - Preserves all existing equipment, historical gains, other bosses/activities, and bossRespawns.
 * - Strictly idempotent.
 */
export function sanitizeLegacyCopperCoffinActivity(
  state: GameState
): { stopped: boolean; reason?: string } {
  if (V12_C06_MODULE_WIRING.copperCoffinChallenge) {
    return { stopped: false };
  }

  const activityIsCopperCoffin =
    state.activity?.type === 'combat' &&
    isLegacyCopperCoffinTarget(state.activity.mapId, state.activity.monsterId, undefined);
  const combatTargetIsCopperCoffin =
    state.combat?.activeMonsterId === V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID;

  if (!activityIsCopperCoffin && !combatTargetIsCopperCoffin) {
    return { stopped: false };
  }

  if (activityIsCopperCoffin) {
    state.activity = { type: 'idle' };
  }
  if (state.combat) {
    state.combat.activeMonsterId = null;
    state.combat.monsterHp = 0;
    state.combat.monsterMaxHp = 0;
    state.combat.respawnTimer = 0;
    state.combat.bossPhaseState = undefined;
    state.combat.daoRuntime = undefined;
  }
  clearV12C03CombatRuntime(state);
  clearV12C04CombatRuntime(state);
  clearV12C05CombatRuntime(state);

  return {
    stopped: true,
    reason: V12_C06_COPPER_COFFIN_UNAVAILABLE_REASON,
  };
}

/**
 * WP-04 / WP-08 / WP-11 / WP-12:
 * Reconcile C06 state during save normalization/import/load, BEFORE any offline settlement.
 */
export function reconcileV12C06SaveNormalization(
  state: GameState,
  now?: number,
  options?: { preserveInFlightCopperCoffin?: boolean }
): void {
  if (state.volume12) {
    const elig = hasVerifiedV12C06TrueEndingEligibility(state);
    state.volume12.c06 = sanitizeV12C06State(state.volume12.c06, {
      now,
      beyondDaoBonuses: state.beyondDaoBonuses,
      bossRespawns: state.bossRespawns,
      hasVerifiedTrueEnding: elig.eligible,
      defeatedBosses: state.defeatedBosses,
      unifiedClaimedEntitlementIds: state.volume12.c05AttributeGrowth?.claimedEntitlementIds,
      inventory: state.inventory,
    });
    // Sync derived unlocked C06 maps into state.unlockedMaps (remove any forged C06 map IDs!)
    if (Array.isArray(state.unlockedMaps)) {
      const validC06Set = new Set<string>(state.volume12.c06.unlockedMaps);
      state.unlockedMaps = state.unlockedMaps.filter(
        (id) => !V12_C06_MAP_ID_SET.has(id) || validC06Set.has(id)
      );
      for (const mapId of state.volume12.c06.unlockedMaps) {
        if (!state.unlockedMaps.includes(mapId)) {
          state.unlockedMaps.push(mapId);
        }
      }
    }
  }
  sanitizeLegacyCopperCoffinEquipmentInstances(state);
  sanitizeLegacyCopperCoffinActivity(state);
  if (!options?.preserveInFlightCopperCoffin) {
    abortCopperCoffinInFlightSession(state);
  }
}

/**
 * WP-E06: Legacy `eq_mod_three_era_copper_coffin` (and C06 terminal gear) instance migration.
 * - Preserves uid, rarity, enhanceLevel (clamped integer 0..20), affixes, equipped slot, ownership.
 * - Strips any stale legacy `baseStats` snapshot field so `statsSystem` always reads the authoritative template.
 * - NEVER clones, deletes, rerolls affixes, resets enhanceLevel, or treats legacy ownership as Tier 1 clear.
 */
export function sanitizeLegacyCopperCoffinEquipmentInstances(state: GameState): void {
  const cleanInstance = (inst: unknown) => {
    if (!inst || typeof inst !== 'object') return;
    const rec = inst as Record<string, unknown>;
    if (typeof rec.itemId !== 'string' || !isV12C06TerminalEquipmentId(rec.itemId)) return;
    if ('baseStats' in rec) {
      delete rec.baseStats;
    }
    if (typeof rec.enhanceLevel === 'number') {
      if (!Number.isFinite(rec.enhanceLevel) || rec.enhanceLevel < 0) {
        rec.enhanceLevel = 0;
      } else {
        rec.enhanceLevel = Math.min(20, Math.floor(rec.enhanceLevel));
      }
    } else if (rec.enhanceLevel !== undefined) {
      rec.enhanceLevel = 0;
    }
  };
  if (Array.isArray(state.inventory)) {
    for (const item of state.inventory) {
      cleanInstance(item);
    }
  }
  if (state.equipment && typeof state.equipment === 'object') {
    for (const eq of Object.values(state.equipment)) {
      cleanInstance(eq);
    }
  }
}
