// Stage XII-CONTENT-06-IMPL-0 (WP-03 ~ WP-13):
// Production foundation state, strict fail-closed sanitizer, unified permission resolver,
// immutable module wiring authority, legacy copper coffin safe-stop/migration,
// beyond pill legacy count migration, and single shared respawn authority projection.

import type {
  BeyondDaoBonuses,
  GameState,
  Volume12C06BeyondPillConsumedMap,
  Volume12C06BeyondPillId,
  Volume12C06BeyondPillMigrationMeta,
  Volume12C06CopperCoffinState,
  Volume12C06CopperCoffinTier,
  Volume12C06MapId,
  Volume12C06ModuleKey,
  Volume12C06PermissionResult,
  Volume12C06PurificationIdleState,
  Volume12C06PurificationZoneId,
  Volume12C06State,
  Volume12C06ThreeEraProofs,
  Volume12C06ZoneAuthEntry,
  Volume12C06ZoneAuthMap,
} from '../types';
import {
  V12_C06_BEYOND_PILL_IDS,
  V12_C06_FROZEN_CONFIG_VERSION,
  V12_C06_LEGACY_BASE_ACHIEVEMENT_ID_SET,
  V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
  V12_C06_LEGACY_COPPER_COFFIN_MAP_ID,
  V12_C06_MAP_ID_SET,
  V12_C06_ONCE_REWARD_SOURCE_ID_SET,
  V12_C06_PURIFICATION_ZONE_IDS,
  V12_C06_PURIFICATION_ZONE_SET,
  getV12C06BeyondPillConfig,
} from '../data/volume12Content06FrozenData';
import { clearV12C03CombatRuntime } from './volume12C03CombatMech';
import { clearV12C04CombatRuntime } from './volume12C04CombatMech';
import { clearV12C05CombatRuntime } from './volume12C05CombatMech';

const MAX_CREDIBLE_CLOCK_MS = 4_102_444_800_000; // 2100-01-01T00:00:00Z
const PILL_STEP_PCT = 0.01;
const PILL_FLOAT_TOLERANCE = 1e-4;

/**
 * WP-06: Production-code immutable module wiring authority.
 * Cannot be overridden by save data, imported WDCS1 payloads, or UI toggles.
 * In IMPL-0, ONLY `foundationAndSave` is wired; all gameplay modules are fail-closed.
 */
export const V12_C06_MODULE_WIRING: Readonly<Record<Volume12C06ModuleKey, boolean>> = Object.freeze({
  foundationAndSave: true,
  mapAndStory: false,
  purificationIdle: false,
  purificationBattle: false,
  regionBoss: false,
  materialExchange: false,
  threeEraInvestigation: false,
  copperCoffinChallenge: false,
  terminalEquipment: false,
  beyondPillCap: false,
  achievementBackfill: false,
  ui: false,
});

export const V12_C06_COPPER_COFFIN_UNAVAILABLE_REASON =
  '【三世铜棺之主】属于第十二卷 CONTENT-06 铜棺挑战系统（C06铜棺系统尚未开放），当前暂不允许开启战斗；您的真结局资格与既有历史装备均已完整保留。' as const;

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

/**
 * WP-03: Default C06 state grants ZERO growth authority, ZERO rewards,
 * ZERO fake boss clears, ZERO fake three-era proofs, ZERO fake idle certs.
 */
export function createDefaultV12C06State(): Volume12C06State {
  return {
    configVersion: V12_C06_FROZEN_CONFIG_VERSION,
    unlockedMaps: [],
    zoneAuth: createDefaultV12C06ZoneAuth(),
    purificationIdle: createDefaultV12C06PurificationIdleState(),
    threeEraProofs: createDefaultV12C06ThreeEraProofs(),
    copperCoffin: createDefaultV12C06CopperCoffinState(),
    beyondPillConsumed: createDefaultV12C06BeyondPillConsumed(),
    beyondPillMigrationMeta: createDefaultV12C06BeyondPillMigrationMeta(),
    claimedC06OnceRewardIds: [],
    paidV12BaseAchievementIds: [],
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
}

/**
 * WP-03 / WP-04 / WP-09 / WP-10 / WP-11 / WP-12 / WP-13 / WP-15:
 * Strict, idempotent, fail-closed sanitizer for `state.volume12.c06`.
 * - Ignores any forged module-enablement fields in save payloads.
 * - Rejects unknown map/zone/pill/reward/achievement IDs.
 * - Strips isolated un-wired authority booleans in IMPL-0 (fail-closed).
 * - Clamps/sanitizes NaN, Infinity, negative, unsafe-integer, future timestamps, and watermark rollbacks.
 */
export function sanitizeV12C06State(
  raw: unknown,
  ctx?: SanitizeV12C06Context
): Volume12C06State {
  const defaults = createDefaultV12C06State();
  const src = isRecord(raw) ? raw : null;
  const nowCeil =
    typeof ctx?.now === 'number' && Number.isFinite(ctx.now) && ctx.now > 0 ? ctx.now : undefined;

  // 1. unlockedMaps: only valid frozen C06 map IDs; fail-closed empty while mapAndStory is unwired
  const unlockedMaps: Volume12C06MapId[] = [];
  if (V12_C06_MODULE_WIRING.mapAndStory && src && Array.isArray(src.unlockedMaps)) {
    const seen = new Set<string>();
    for (const item of src.unlockedMaps) {
      if (typeof item === 'string' && V12_C06_MAP_ID_SET.has(item) && !seen.has(item)) {
        seen.add(item);
        unlockedMaps.push(item as Volume12C06MapId);
      }
    }
  }

  // 2. zoneAuth: strictly EX-01..EX-04; isolated booleans rejected while map/purification/boss unwired
  const zoneAuth = createDefaultV12C06ZoneAuth();
  if (src && isRecord(src.zoneAuth)) {
    for (const zoneId of V12_C06_PURIFICATION_ZONE_IDS) {
      const entry = src.zoneAuth[zoneId];
      if (!isRecord(entry)) continue;
      zoneAuth[zoneId] = {
        zoneAccess: V12_C06_MODULE_WIRING.mapAndStory ? Boolean(entry.zoneAccess) : false,
        zoneCombat: V12_C06_MODULE_WIRING.purificationBattle ? Boolean(entry.zoneCombat) : false,
        purificationIdleCert: V12_C06_MODULE_WIRING.purificationIdle
          ? Boolean(entry.purificationIdleCert)
          : false,
        bossDefeatedRecord: V12_C06_MODULE_WIRING.regionBoss
          ? Boolean(entry.bossDefeatedRecord)
          : false,
      };
    }
  }

  // 3. purificationIdle: sanitize numbers/watermarks; cannot start active idle while unwired
  const rawIdle = src && isRecord(src.purificationIdle) ? src.purificationIdle : null;
  let activeMapId: Volume12C06PurificationZoneId | null = null;
  if (
    V12_C06_MODULE_WIRING.purificationIdle &&
    rawIdle &&
    typeof rawIdle.activeMapId === 'string' &&
    V12_C06_PURIFICATION_ZONE_SET.has(rawIdle.activeMapId)
  ) {
    activeMapId = rawIdle.activeMapId as Volume12C06PurificationZoneId;
  }

  let startedAt = rawIdle ? safeTimestampMs(rawIdle.startedAt, nowCeil) : null;
  let lastWatermarkAt = rawIdle ? safeTimestampMs(rawIdle.lastWatermarkAt, nowCeil) : null;
  if (!V12_C06_MODULE_WIRING.purificationIdle) {
    // Import/save cannot start an unwired purification idle session
    activeMapId = null;
    startedAt = null;
    lastWatermarkAt = null;
  } else {
    if (startedAt !== null && lastWatermarkAt !== null && lastWatermarkAt < startedAt) {
      lastWatermarkAt = startedAt;
    }
    if (activeMapId === null) {
      startedAt = null;
    }
  }

  const rawRem = rawIdle ? safeNonNegInt(rawIdle.remainderNum, 0) : 0;
  const remainderNum = V12_C06_MODULE_WIRING.purificationIdle && rawRem >= 0 && rawRem <= 59 ? rawRem : 0;
  const lastSettlementBatchId =
    V12_C06_MODULE_WIRING.purificationIdle &&
    rawIdle &&
    typeof rawIdle.lastSettlementBatchId === 'string' &&
    rawIdle.lastSettlementBatchId.trim().length > 0 &&
    rawIdle.lastSettlementBatchId.length <= 128
      ? rawIdle.lastSettlementBatchId.trim()
      : null;
  const sessionVersion = rawIdle ? Math.max(1, safeNonNegInt(rawIdle.sessionVersion, 1)) : 1;

  const purificationIdle: Volume12C06PurificationIdleState = {
    activeMapId,
    startedAt,
    lastWatermarkAt,
    remainderNum,
    lastSettlementBatchId,
    sessionVersion,
  };

  // 4. threeEraProofs: fail-closed false while threeEraInvestigation is unwired
  const rawProofs = src && isRecord(src.threeEraProofs) ? src.threeEraProofs : null;
  const threeEraProofs: Volume12C06ThreeEraProofs = V12_C06_MODULE_WIRING.threeEraInvestigation && rawProofs
    ? {
        past: Boolean(rawProofs.past),
        present: Boolean(rawProofs.present),
        future: Boolean(rawProofs.future),
        convergence:
          Boolean(rawProofs.past) &&
          Boolean(rawProofs.present) &&
          Boolean(rawProofs.future) &&
          Boolean(rawProofs.convergence),
      }
    : createDefaultV12C06ThreeEraProofs();

  // 5. copperCoffin: fail-closed tier clears while copperCoffinChallenge is unwired;
  //    sharedRespawnUntil strictly projected from single authority `state.bossRespawns`
  const copperCoffin = createDefaultV12C06CopperCoffinState();
  if (V12_C06_MODULE_WIRING.copperCoffinChallenge && src && isRecord(src.copperCoffin)) {
    const rawTfc = isRecord(src.copperCoffin.tierFirstCleared)
      ? src.copperCoffin.tierFirstCleared
      : null;
    const t1 = Boolean(rawTfc?.['1']);
    const t2 = t1 && Boolean(rawTfc?.['2']);
    const t3 = t2 && Boolean(rawTfc?.['3']);
    const t4 = t3 && Boolean(rawTfc?.['4']);
    copperCoffin.tierFirstCleared = { 1: t1, 2: t2, 3: t3, 4: t4 };
    copperCoffin.highestClearedTier = t4 ? 4 : t3 ? 3 : t2 ? 2 : t1 ? 1 : 0;
    const rawLast = src.copperCoffin.lastVictoryTier;
    if (
      (rawLast === 1 || rawLast === 2 || rawLast === 3 || rawLast === 4) &&
      copperCoffin.tierFirstCleared[rawLast as Volume12C06CopperCoffinTier]
    ) {
      copperCoffin.lastVictoryTier = rawLast;
    }
  }
  copperCoffin.sharedRespawnUntil = resolveV12C06CopperCoffinSharedRespawnUntil(ctx?.bossRespawns);

  // 6. beyondPillConsumed: derive safely from production beyondDaoBonuses (zero clawback)
  const { consumed: beyondPillConsumed, meta: beyondPillMigrationMeta } =
    deriveV12C06BeyondPillMigration(ctx?.beyondDaoBonuses, src?.beyondPillConsumed);

  // 7. claimedC06OnceRewardIds: only valid frozen once-reward IDs (empty while no C06 reward module wired)
  const claimedC06OnceRewardIds: string[] = [];
  if (V12_C06_MODULE_WIRING.mapAndStory && src && Array.isArray(src.claimedC06OnceRewardIds)) {
    const seen = new Set<string>();
    for (const id of src.claimedC06OnceRewardIds) {
      if (typeof id === 'string' && V12_C06_ONCE_REWARD_SOURCE_ID_SET.has(id) && !seen.has(id)) {
        seen.add(id);
        claimedC06OnceRewardIds.push(id);
      }
    }
  }

  // 8. paidV12BaseAchievementIds: preserve only valid historical V12 base achievement IDs (deduped)
  //    Never infer payment from achievement completion; never infer non-payment from absence.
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

  return {
    configVersion: defaults.configVersion,
    unlockedMaps,
    zoneAuth,
    purificationIdle,
    threeEraProofs,
    copperCoffin,
    beyondPillConsumed,
    beyondPillMigrationMeta,
    claimedC06OnceRewardIds,
    paidV12BaseAchievementIds,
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
  const hasTrueEndingFlag = (state.lore?.plotFlags ?? []).includes('flag_v12_ending_shatter_origin');
  const tenAncestorsTerminated = Boolean(
    v12?.altarFinalBattle?.ancestorsTerminated ||
      v12?.copperCoffinLordPrereqUnlocked
  );

  if (hasEnteredV12 && endingIsShatter && hasTrueEndingFlag && tenAncestorsTerminated) {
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
export function reconcileV12C06SaveNormalization(state: GameState, now?: number): void {
  if (state.volume12) {
    state.volume12.c06 = sanitizeV12C06State(state.volume12.c06, {
      now,
      beyondDaoBonuses: state.beyondDaoBonuses,
      bossRespawns: state.bossRespawns,
    });
  }
  sanitizeLegacyCopperCoffinActivity(state);
}
