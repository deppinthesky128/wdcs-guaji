/**
 * Stage XIII-FINAL-01-R2-RESUME-FIX-01-CLOSURE (WP-01 / D221):
 * Formal Production Nine-Dao Trial Service (DAO-01..DAO-09 <-> DT01..DT09, design IDs DB01..DB09).
 *
 * Guarantees:
 * - D221-A: Enforces formal D8 prerequisite (D0..D7 rejected, D8+ permitted with permission >= Q6).
 *   Retains canonical runtime boss IDs DT01..DT09 (61 bosses total) with 1-to-1 DB01..DB09 design mapping.
 *   Derives all first-clear & repeatable rewards strictly from `combat/rewardService.ts`.
 * - D221-B: Builds combat profile strictly from real player state (`computeDerivedStats`, V13 realm stage
 *   multipliers, real `activeBuild` without unactivated fusion auto-fill, D198-B-R1 `techniqueSkillService`,
 *   real `equipmentService`, real `legacyAscensionContract`, real `authorityLevels`, player's actual
 *   `autoAuthorityStrategyId`, and real `activeDomainId`). Zero benchmark table substitution.
 * - D221-C: WeakMap anti-forgery + strict binding to save identity/slot, `stateRevision`, valid entry/map,
 *   `daoId`/`bossId`, permission, `sessionId`, and online real-run context; re-verified independently at
 *   execute & settle. First clear atomically writes `clearedDaoTrials`, `permanentClaims.bossFirstClear`
 *   (`DT01..DT09`), and `permanentClaims.questOneTime` (`DAO_TRIAL_CLEAR:<daoId>`).
 * - D221-D: Real combat-duration monotonic time-range guard (`mode: 'time_range'`) on all repeat clears:
 *   omitting or forging `cycleKey` or churning `txId` cannot bypass replay protection or zero-time farm,
 *   while legitimate repeats after real combat duration continue granting frozen 120 `dao_origin` with no daily cap.
 */

import type { GameState } from '../../../types';
import { computeDerivedStats } from '../../../systems/statsSystem';
import {
  V13_PERMISSION_LEVELS,
  type V13PersistenceAdapter,
  type Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import { mintV13DomainAuthSeal } from '../authorityToken';
import { V13_DAO_MAP } from './daoRegistry';
import {
  V13_BOSS_RUNTIME_MAP,
  simulateV13BossEncounter,
  type V13BossEncounterResult,
} from '../../combat/bossEngine';
import { resolveV13BossRewardSpec } from '../../combat/rewardService';
import { evaluateV13TechniqueSkillContributionFromState } from '../../combat/techniqueSkillService';
import { evaluateV13EquipmentLoadout, V13_EQUIPMENT_MAP } from '../../combat/equipmentService';
import { evaluateV13LegacyAscensionCombatRights } from '../../combat/legacyAscensionContract';
import { V13_SIX_BUILD_COMBAT_SPECS } from '../../combat/buildCombat';
import type { V13OfficialAutoAuthorityStrategyId } from '../authority/combatContract';
import type { V13CombatPlayerProfile } from '../../combat/types';

export interface V13DaoTrialDescriptor {
  readonly designBossId: string;
  readonly daoId: string;
  readonly daoName: string;
  readonly bossId: string;
  readonly bossName: string;
  readonly targetTier: string;
  readonly minDaoLevel: 8;
  readonly firstClearDaoOrigin: number;
  readonly firstClearTranscendMark: number;
  readonly repeatableDaoOrigin: number;
}

export const V13_DAO_TRIAL_BOSS_BY_DAO_ID: Readonly<Record<string, string>> = Object.freeze({
  'DAO-01': 'DT01',
  'DAO-02': 'DT02',
  'DAO-03': 'DT03',
  'DAO-04': 'DT04',
  'DAO-05': 'DT05',
  'DAO-06': 'DT06',
  'DAO-07': 'DT07',
  'DAO-08': 'DT08',
  'DAO-09': 'DT09',
});

/** D221-A: Formal 1-to-1 mapping between design IDs (DB01..DB09), runtime IDs (DT01..DT09), and Nine Daos. */
export const V13_DAO_TRIAL_DESIGN_ID_MAPPING: readonly {
  readonly designId: string;
  readonly runtimeBossId: string;
  readonly daoId: string;
}[] = Object.freeze([
  { designId: 'DB01', runtimeBossId: 'DT01', daoId: 'DAO-01' },
  { designId: 'DB02', runtimeBossId: 'DT02', daoId: 'DAO-02' },
  { designId: 'DB03', runtimeBossId: 'DT03', daoId: 'DAO-03' },
  { designId: 'DB04', runtimeBossId: 'DT04', daoId: 'DAO-04' },
  { designId: 'DB05', runtimeBossId: 'DT05', daoId: 'DAO-05' },
  { designId: 'DB06', runtimeBossId: 'DT06', daoId: 'DAO-06' },
  { designId: 'DB07', runtimeBossId: 'DT07', daoId: 'DAO-07' },
  { designId: 'DB08', runtimeBossId: 'DT08', daoId: 'DAO-08' },
  { designId: 'DB09', runtimeBossId: 'DT09', daoId: 'DAO-09' },
]);

export const V13_DAO_TRIAL_DESCRIPTORS: readonly V13DaoTrialDescriptor[] = Object.freeze(
  V13_DAO_TRIAL_DESIGN_ID_MAPPING.map(({ designId, runtimeBossId, daoId }) => {
    const dao = V13_DAO_MAP[daoId];
    const boss = V13_BOSS_RUNTIME_MAP[runtimeBossId];
    const rewardSpec = resolveV13BossRewardSpec(runtimeBossId);
    return Object.freeze({
      designBossId: designId,
      daoId,
      daoName: dao?.name ?? daoId,
      bossId: runtimeBossId,
      bossName: boss?.name ?? runtimeBossId,
      targetTier: boss?.targetTier ?? 'G3',
      minDaoLevel: 8 as const,
      firstClearDaoOrigin: rewardSpec.firstClearDaoOrigin,
      firstClearTranscendMark: rewardSpec.firstClearTranscendMark,
      repeatableDaoOrigin: rewardSpec.repeatableDaoOrigin,
    });
  })
);

export interface V13DaoTrialSession {
  readonly sessionId: string;
  readonly daoId: string;
  readonly bossId: string;
  readonly saveIdentity: string;
  readonly stateRevision: number;
  readonly entryMapId: string;
  readonly startedAt: number;
  readonly isOnlineRealRun: true;
  readonly isFixtureRun: false;
}

export interface V13DaoTrialCombatReceipt {
  readonly sessionId: string;
  readonly daoId: string;
  readonly bossId: string;
  readonly saveIdentity: string;
  readonly stateRevision: number;
  readonly entryMapId: string;
  readonly victory: boolean;
  readonly combat: V13BossEncounterResult;
  readonly combatDurationMs: number;
  readonly settledAt: number;
}

export interface V13DaoTrialChallengeResult {
  readonly ok: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
  readonly daoId: string;
  readonly bossId: string | null;
  readonly victory: boolean;
  readonly isFirstClear: boolean;
  readonly daoOriginGranted: number;
  readonly transcendMarkGranted: number;
  readonly combat: V13BossEncounterResult | null;
  readonly state: Volume13State;
}

interface SealedSessionRecord {
  readonly sessionId: string;
  readonly daoId: string;
  readonly bossId: string;
  readonly saveIdentity: string;
  readonly stateRevision: number;
  readonly entryMapId: string;
  readonly authorityTier: string;
  readonly startedAt: number;
  executed: boolean;
}

interface SealedReceiptRecord {
  readonly sessionId: string;
  readonly daoId: string;
  readonly bossId: string;
  readonly saveIdentity: string;
  readonly stateRevision: number;
  readonly entryMapId: string;
  readonly victory: boolean;
  readonly combat: V13BossEncounterResult;
  readonly combatDurationMs: number;
  readonly settledAt: number;
  consumed: boolean;
}

const SEALED_DAO_TRIAL_SESSIONS = new WeakMap<V13DaoTrialSession, SealedSessionRecord>();
const SEALED_DAO_TRIAL_RECEIPTS = new WeakMap<V13DaoTrialCombatReceipt, SealedReceiptRecord>();
const SAVE_INSTANCE_TOKENS = new WeakMap<object, number>();

let daoTrialSessionSeq = 0;
let saveInstanceTokenSeq = 0;

export const VALID_DAO_TRIAL_SAVE_SLOTS: ReadonlySet<string> = new Set([
  'slot_1',
  'slot_2',
  'slot_3',
  'slot_4',
  'slot_5',
  'slot_6',
]);

const MAX_TRUSTED_CLOCK_FUTURE_SKEW_MS = 60_000;

export type V13DaoTrialRuntimeMode = 'ONLINE_REAL' | 'OFFLINE' | 'AUTO_EXPLORE' | 'TEST_FIXTURE';

function getSaveInstanceToken(v13: Volume13State): number {
  let tok = SAVE_INSTANCE_TOKENS.get(v13);
  if (tok === undefined) {
    saveInstanceTokenSeq += 1;
    tok = saveInstanceTokenSeq;
    SAVE_INSTANCE_TOKENS.set(v13, tok);
  }
  return tok;
}

function resolveValidatedSaveSlotId(
  saveSlotId?: string,
  trustedSaveSlotId?: string
): { ok: true; slotId: string } | { ok: false; errorCode: string; errorDetail: string } {
  const reqSlot = typeof saveSlotId === 'string' ? saveSlotId.trim() : '';
  const trustedSlot = typeof trustedSaveSlotId === 'string' ? trustedSaveSlotId.trim() : '';
  if (trustedSlot && !VALID_DAO_TRIAL_SAVE_SLOTS.has(trustedSlot)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_INVALID_SLOT',
      errorDetail: `Invalid trusted saveSlotId: ${trustedSlot}`,
    };
  }
  if (reqSlot && !VALID_DAO_TRIAL_SAVE_SLOTS.has(reqSlot)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_INVALID_SLOT',
      errorDetail: `Invalid or forged saveSlotId: ${reqSlot}`,
    };
  }
  if (trustedSlot && reqSlot && trustedSlot !== reqSlot) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_FORGED_SLOT',
      errorDetail: `Caller saveSlotId=${reqSlot} does not match trusted saveSlotId=${trustedSlot}`,
    };
  }
  const resolved = trustedSlot || reqSlot;
  if (!resolved) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_MISSING_SLOT',
      errorDetail: 'Formal Dao trial requires a valid trusted saveSlotId (slot_1..slot_6)',
    };
  }
  return { ok: true, slotId: resolved };
}

function computeDaoTrialSaveIdentity(hostState: GameState, validatedSlotId: string): string {
  const anyHost = hostState as unknown as {
    saveId?: string;
    id?: string;
    playerName?: string;
    name?: string;
    createdAt?: number;
  };
  const v13 = hostState.volume13!;
  const idPart = String(anyHost.saveId ?? anyHost.id ?? '');
  const namePart = String(anyHost.playerName ?? anyHost.name ?? 'player');
  const createdPart = typeof anyHost.createdAt === 'number' ? String(anyHost.createdAt) : '0';
  const schemaPart = String(v13.schemaVersion ?? 0);
  // Distinguish distinct save instances even if playerName & createdAt collide and saveId is absent.
  const instancePart = idPart ? '' : `#inst_${getSaveInstanceToken(v13)}`;
  return `${validatedSlotId}|${idPart}${instancePart}|${namePart}|${createdPart}|v${schemaPart}`;
}

function getLatestDaoTrialCombatWindowEndMs(v13: Volume13State): number | null {
  const timeWatermarks = v13.repeatableReplayGuard?.settledTimeBoundaryBySource ?? {};
  let latest: number | null = null;
  for (const [k, wm] of Object.entries(timeWatermarks)) {
    if (k.startsWith('DAO_TRIAL_REPEAT:') && typeof wm === 'number' && Number.isFinite(wm)) {
      if (latest === null || wm > latest) latest = wm;
    }
  }
  return latest;
}

function isValidDaoTrialEntryMap(v13: Volume13State, entryMapId: string): boolean {
  if (!entryMapId || typeof entryMapId !== 'string') return false;
  const trimmed = entryMapId.trim();
  if (trimmed === 'DAO_HALL' || trimmed === 'V13_DAO_HALL') return true;
  if (!/^XIII-(?:0[1-9]|[12][0-9]|3[0-2]|H0[1-8])$/.test(trimmed)) return false;
  // Formal map entry must match an unlocked/reached or current map on this save.
  if (v13.worldExploration.currentMapId === trimmed) return true;
  if ((v13.worldExploration.clearedOfficialMaps ?? []).includes(trimmed)) return true;
  if ((v13.worldExploration.clearedHiddenMaps ?? []).includes(trimmed)) return true;
  return false;
}

const VALID_AUTO_STRATEGIES = new Set<V13OfficialAutoAuthorityStrategyId>([
  'SMART_BALANCED',
  'EXTREME_OFFENSE',
  'ETERNAL_DEFENSE',
  'CAUSAL_COUNTER',
  'TIME_STABILITY',
  'CUSTOM',
]);

function resolvePlayerAutoAuthorityStrategy(
  v13: Volume13State,
  explicit?: V13OfficialAutoAuthorityStrategyId
): V13OfficialAutoAuthorityStrategyId {
  if (explicit && VALID_AUTO_STRATEGIES.has(explicit)) {
    return explicit;
  }
  const pref = v13.uiPreferences?.autoAuthorityStrategyId;
  if (pref && VALID_AUTO_STRATEGIES.has(pref)) {
    return pref;
  }
  const presetId = v13.uiPreferences?.selectedPresetId ?? v13.daosAndFusions.buildPresets?.[0]?.id;
  if (presetId) {
    const spec = V13_SIX_BUILD_COMBAT_SPECS.find((s) => s.presetId === presetId);
    if (spec) return spec.defaultAutoStrategy;
  }
  return 'CAUSAL_COUNTER';
}

/**
 * D221-B / D225: Builds the formal Dao Trial combat profile strictly from real player state:
 * - Real host derived stats (`computeDerivedStats`, which ALREADY applies `getV13RealmPanelMultiplier` once
 *   when `v13.unlocked === true` — never re-multiplied here to prevent panelMult^2 double-counting)
 * - Real `activeBuild` (primary/secondary Daos, ONLY activated & unlocked fusion — zero auto-fill)
 * - Real D198-B-R1 `techniqueSkill` contribution (`evaluateV13TechniqueSkillContributionFromState`)
 *   selecting top-6 learned skills by level (deterministic ID tie-breaker; V13 has no independent skill-equip slot table)
 * - Real `equipment` loadout (`evaluateV13EquipmentLoadout`) and `legacyAscension` (`evaluateV13LegacyAscensionCombatRights`)
 * - Real `authorityLevels`, player's actual `autoAuthorityStrategyId`, and real `activeDomainId`
 */
export function buildV13DaoTrialCombatProfile(
  hostState: GameState,
  opts?: { autoAuthorityStrategyId?: V13OfficialAutoAuthorityStrategyId }
): V13CombatPlayerProfile {
  const v13 = hostState.volume13!;
  const derived = computeDerivedStats(hostState);

  const rawAtk = Number.isFinite(derived.atk) ? Math.max(1, derived.atk) : 1;
  const rawDef = Number.isFinite(derived.def) ? Math.max(1, derived.def) : 1;
  const rawMaxHp = Number.isFinite(derived.maxHp) ? Math.max(1, derived.maxHp) : 1;
  const critRate = Number.isFinite(derived.critRate) ? Math.min(1, Math.max(0, derived.critRate)) : 0;
  const critDamage = Number.isFinite(derived.critDmg) ? Math.max(1, derived.critDmg) : 1.5;
  const attackSpeed = Number.isFinite(derived.attackSpeed) ? Math.max(0.25, derived.attackSpeed) : 1;
  const expectedCritFactor = 1 + critRate * (critDamage - 1);

  const activeBuild = v13.daosAndFusions.activeBuild;
  const primaryDaoId = activeBuild?.primaryDaoId ?? '';
  const sec0 = activeBuild?.secondaryDaoIds?.[0] ?? '';
  const sec1 = activeBuild?.secondaryDaoIds?.[1] ?? '';

  // D221-B: Only include fusion if explicitly activated in activeBuild AND genuinely unlocked.
  const equippedFusionIds: string[] = [];
  if (activeBuild?.fusionId) {
    const unlockedBasic = v13.daosAndFusions.unlockedBasicFusions ?? [];
    const unlockedAdv = v13.daosAndFusions.unlockedAdvancedFusions ?? [];
    if (unlockedBasic.includes(activeBuild.fusionId) || unlockedAdv.includes(activeBuild.fusionId)) {
      equippedFusionIds.push(activeBuild.fusionId);
    }
  }

  // Real D198-B-R1 technique & skill contribution from actual state (top-6 by level, deterministic tie-breaker)
  const skillLevels = v13.techniquesAndSkills?.skillLevels ?? {};
  const equippedSkillIds = Object.entries(skillLevels)
    .filter(([, lv]) => typeof lv === 'number' && lv > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([id]) => id);
  const techniqueSkill = evaluateV13TechniqueSkillContributionFromState(
    v13,
    equippedSkillIds,
    primaryDaoId || 'DAO-01'
  );

  // Real V13 equipment loadout from hostState.equipment present in V13_EQUIPMENT_MAP
  const hostEquipIds = Object.values(hostState.equipment ?? {})
    .filter((item): item is NonNullable<typeof item> => Boolean(item && typeof item === 'object'))
    .map((item) => String((item as { itemId?: string; id?: string }).itemId ?? (item as { id?: string }).id ?? ''))
    .filter((id) => Boolean(id && V13_EQUIPMENT_MAP[id]));
  const v13EquipCandidateIds = Array.from(new Set(hostEquipIds)).slice(0, 19);
  const equipAudit =
    v13EquipCandidateIds.length > 0
      ? evaluateV13EquipmentLoadout(v13EquipCandidateIds)
      : null;

  // Real legacy ascension combat rights (max 5 active whitelisted items)
  const activeLegacyIds = v13.ringPolicyAndLegacyAscension?.activeLegacyAscensionIds ?? [];
  const legacyTiers = v13.ringPolicyAndLegacyAscension?.ascensionTiers ?? {};
  const legacyAudit =
    activeLegacyIds.length > 0
      ? evaluateV13LegacyAscensionCombatRights(activeLegacyIds, legacyTiers)
      : null;

  const equipHpMult = equipAudit?.ok ? equipAudit.contribution.hpMultiplier : 1;
  const equipDefMult = equipAudit?.ok ? equipAudit.contribution.defMultiplier : 1;
  const survivalMult = 1 + (techniqueSkill.survivalBonusPct ?? 0);

  return {
    realmStage: v13.realmStage,
    baseLegacyDps: rawAtk * expectedCritFactor * attackSpeed,
    maxHp: rawMaxHp * equipHpMult * survivalMult,
    def: rawDef * equipDefMult,
    primaryDaoId,
    secondaryDaoIds: [sec0, sec1],
    daoLevels: { ...(v13.daosAndFusions.daoLevels ?? {}) },
    equippedFusionIds,
    fusionResearchTiers: { ...(v13.daosAndFusions.basicFusionLevels ?? {}) },
    authorityLevels: { ...(v13.authoritiesAndProofs.authorityLevels ?? {}) },
    autoAuthorityStrategyId: resolvePlayerAutoAuthorityStrategy(v13, opts?.autoAuthorityStrategyId),
    activeDomainId:
      (v13.domainsState?.activeDomainId as V13CombatPlayerProfile['activeDomainId']) ?? null,
    buildPresetId: v13.uiPreferences?.selectedPresetId ?? v13.daosAndFusions.buildPresets?.[0]?.id,
    ...(equipAudit?.ok ? { equipment: equipAudit.contribution } : {}),
    techniqueSkill,
    ...(legacyAudit?.ok ? { legacyAscension: legacyAudit.contribution } : {}),
  };
}

export function startV13DaoTrialSession(
  hostState: GameState,
  req: {
    daoId: string;
    isOnlineRealRun?: boolean;
    isAutoExplore?: boolean;
    isFixtureRun?: boolean;
    runtimeMode?: V13DaoTrialRuntimeMode;
    saveSlotId?: string;
    trustedSaveSlotId?: string;
    entryMapId?: string;
    timestamp: number;
    trustedNowMs?: number;
  }
): {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  session: V13DaoTrialSession | null;
} {
  const v13 = hostState?.volume13;
  if (!v13 || !v13.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', session: null };
  }
  if (v13.quarantine?.quarantined) {
    return { ok: false, errorCode: 'ERR_QUARANTINE_READ_ONLY', errorDetail: 'Volume 13 state is quarantined', session: null };
  }
  if (!V13_DAO_MAP[req.daoId]) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_DAO', errorDetail: `Unknown Dao ${req.daoId}`, session: null };
  }
  const bossId = V13_DAO_TRIAL_BOSS_BY_DAO_ID[req.daoId];
  if (!bossId || !V13_BOSS_RUNTIME_MAP[bossId]) {
    return { ok: false, errorCode: 'ERR_V13_DAO_TRIAL_BOSS_NOT_FOUND', errorDetail: `Trial boss missing for ${req.daoId}`, session: null };
  }
  const hasStateFixtureMarker = Boolean((v13 as unknown as { testFixtureSeal?: unknown }).testFixtureSeal);
  if (req.isFixtureRun === true || req.runtimeMode === 'TEST_FIXTURE' || hasStateFixtureMarker) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_FIXTURE_BLOCKED',
      errorDetail: 'Fixture runs are strictly blocked from formal Dao trial settlement',
      session: null,
    };
  }
  const isStateAutoExploring = v13.worldExploration.automationStatus === 'RUNNING';
  if (
    req.isAutoExplore === true ||
    req.isOnlineRealRun !== true ||
    req.runtimeMode === 'OFFLINE' ||
    req.runtimeMode === 'AUTO_EXPLORE' ||
    isStateAutoExploring
  ) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_ONLINE_ONLY',
      errorDetail: 'Formal Dao trial requires an explicit active online real-run challenge (no offline or auto-explore)',
      session: null,
    };
  }
  if (!Number.isSafeInteger(req.timestamp) || req.timestamp <= 0) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_INVALID_TIMESTAMP',
      errorDetail: `Invalid timestamp ${String(req.timestamp)}`,
      session: null,
    };
  }
  const entryMapId = req.entryMapId ?? v13.worldExploration.currentMapId ?? 'DAO_HALL';
  if (!isValidDaoTrialEntryMap(v13, entryMapId)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_INVALID_ENTRY',
      errorDetail: `Invalid or unreached Dao trial entry/map context: ${String(entryMapId)}`,
      session: null,
    };
  }
  if (V13_PERMISSION_LEVELS.indexOf(v13.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q6')) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_PERMISSION_NOT_MET',
      errorDetail: `Dao trial requires permission >= Q6, current=${v13.authorityTier}`,
      session: null,
    };
  }
  const daoLv = v13.daosAndFusions.daoLevels?.[req.daoId] ?? 0;
  if (daoLv < 8) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_REQUIRES_D8',
      errorDetail: `Dao ${req.daoId} must reach at least D8 before entering its formal trial (current=D${daoLv})`,
      session: null,
    };
  }
  const slotCheck = resolveValidatedSaveSlotId(req.saveSlotId, req.trustedSaveSlotId);
  if (!slotCheck.ok) {
    return { ok: false, errorCode: slotCheck.errorCode, errorDetail: slotCheck.errorDetail, session: null };
  }
  if (req.trustedNowMs !== undefined) {
    if (!Number.isSafeInteger(req.trustedNowMs) || req.timestamp > req.trustedNowMs + MAX_TRUSTED_CLOCK_FUTURE_SKEW_MS) {
      return {
        ok: false,
        errorCode: 'ERR_V13_DAO_TRIAL_FUTURE_TIMESTAMP',
        errorDetail: `Timestamp ${req.timestamp} exceeds trusted clock ${req.trustedNowMs}`,
        session: null,
      };
    }
  } else if (req.timestamp > Date.now() + 86_400_000 * 365 * 50) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_FUTURE_TIMESTAMP',
      errorDetail: `Timestamp ${req.timestamp} exceeds plausible upper clock bound`,
      session: null,
    };
  }
  const latestTrialWindowEndMs = getLatestDaoTrialCombatWindowEndMs(v13);
  if (latestTrialWindowEndMs !== null && req.timestamp < latestTrialWindowEndMs) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_CLOCK_ROLLBACK',
      errorDetail: `Timestamp ${req.timestamp} precedes last Dao trial combat window end ${latestTrialWindowEndMs}`,
      session: null,
    };
  }

  daoTrialSessionSeq += 1;
  const saveIdentity = computeDaoTrialSaveIdentity(hostState, slotCheck.slotId);
  const sessionId = `dao_trial_${req.daoId}_${bossId}_${req.timestamp}_${daoTrialSessionSeq}`;
  const session: V13DaoTrialSession = Object.freeze({
    sessionId,
    daoId: req.daoId,
    bossId,
    saveIdentity,
    stateRevision: v13.stateRevision,
    entryMapId,
    startedAt: req.timestamp,
    isOnlineRealRun: true as const,
    isFixtureRun: false as const,
  });
  SEALED_DAO_TRIAL_SESSIONS.set(session, {
    sessionId,
    daoId: req.daoId,
    bossId,
    saveIdentity,
    stateRevision: v13.stateRevision,
    entryMapId,
    authorityTier: v13.authorityTier,
    startedAt: req.timestamp,
    executed: false,
  });
  return { ok: true, errorCode: null, errorDetail: null, session };
}

export function executeV13DaoTrialEncounter(
  session: V13DaoTrialSession,
  hostState: GameState,
  opts: {
    timestamp: number;
    trustedNowMs?: number;
    saveSlotId?: string;
    trustedSaveSlotId?: string;
    autoAuthorityStrategyId?: V13OfficialAutoAuthorityStrategyId;
    disableAuthorities?: boolean;
  }
): {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  receipt: V13DaoTrialCombatReceipt | null;
} {
  const rec = SEALED_DAO_TRIAL_SESSIONS.get(session);
  if (!rec) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_FORGED_SESSION',
      errorDetail: 'Dao trial session is not a genuine runtime-minted session',
      receipt: null,
    };
  }
  if (rec.executed) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_SESSION_CONSUMED',
      errorDetail: `Dao trial session ${session.sessionId} has already been executed`,
      receipt: null,
    };
  }
  const v13 = hostState?.volume13;
  if (!v13 || !v13.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', receipt: null };
  }
  if (v13.quarantine?.quarantined) {
    return { ok: false, errorCode: 'ERR_QUARANTINE_READ_ONLY', errorDetail: 'Volume 13 state is quarantined', receipt: null };
  }
  const slotCheck = resolveValidatedSaveSlotId(opts.saveSlotId, opts.trustedSaveSlotId);
  if (!slotCheck.ok) {
    return { ok: false, errorCode: slotCheck.errorCode, errorDetail: slotCheck.errorDetail, receipt: null };
  }
  if (v13.stateRevision !== rec.stateRevision) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_STALE_REVISION',
      errorDetail: `Dao trial session bound to stateRevision=${rec.stateRevision}, current=${v13.stateRevision}`,
      receipt: null,
    };
  }
  const currentSaveIdentity = computeDaoTrialSaveIdentity(hostState, slotCheck.slotId);
  if (currentSaveIdentity !== rec.saveIdentity) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_CONTEXT_MISMATCH',
      errorDetail: `Dao trial session bound to ${rec.saveIdentity}, got ${currentSaveIdentity}`,
      receipt: null,
    };
  }
  if (V13_PERMISSION_LEVELS.indexOf(v13.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q6')) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_PERMISSION_NOT_MET',
      errorDetail: `Dao trial requires permission >= Q6, current=${v13.authorityTier}`,
      receipt: null,
    };
  }
  if ((v13.daosAndFusions.daoLevels?.[rec.daoId] ?? 0) < 8) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_REQUIRES_D8',
      errorDetail: `Dao ${rec.daoId} no longer satisfies D8 prerequisite`,
      receipt: null,
    };
  }
  if (!Number.isSafeInteger(opts.timestamp) || opts.timestamp < rec.startedAt) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_CLOCK_ROLLBACK',
      errorDetail: `Encounter timestamp ${String(opts.timestamp)} precedes session start ${rec.startedAt}`,
      receipt: null,
    };
  }
  if (opts.trustedNowMs !== undefined) {
    if (!Number.isSafeInteger(opts.trustedNowMs) || opts.timestamp > opts.trustedNowMs + MAX_TRUSTED_CLOCK_FUTURE_SKEW_MS) {
      return {
        ok: false,
        errorCode: 'ERR_V13_DAO_TRIAL_FUTURE_TIMESTAMP',
        errorDetail: `Encounter timestamp ${opts.timestamp} exceeds trusted clock ${opts.trustedNowMs}`,
        receipt: null,
      };
    }
  }

  rec.executed = true;
  const profile = buildV13DaoTrialCombatProfile(hostState, {
    autoAuthorityStrategyId: opts.autoAuthorityStrategyId,
  });
  const combat = simulateV13BossEncounter(rec.bossId, profile, {
    disableAuthorities: opts.disableAuthorities,
  });
  const combatDurationMs = Math.max(1000, Math.ceil(Math.max(1, combat.ttkSec) * 1000));

  const receipt: V13DaoTrialCombatReceipt = Object.freeze({
    sessionId: rec.sessionId,
    daoId: rec.daoId,
    bossId: rec.bossId,
    saveIdentity: rec.saveIdentity,
    stateRevision: rec.stateRevision,
    entryMapId: rec.entryMapId,
    victory: combat.victory,
    combat,
    combatDurationMs,
    settledAt: opts.timestamp,
  });
  SEALED_DAO_TRIAL_RECEIPTS.set(receipt, {
    sessionId: rec.sessionId,
    daoId: rec.daoId,
    bossId: rec.bossId,
    saveIdentity: rec.saveIdentity,
    stateRevision: rec.stateRevision,
    entryMapId: rec.entryMapId,
    victory: combat.victory,
    combat,
    combatDurationMs,
    settledAt: opts.timestamp,
    consumed: false,
  });
  return { ok: true, errorCode: null, errorDetail: null, receipt };
}

export function settleV13DaoTrialVictory(
  hostState: GameState,
  receipt: V13DaoTrialCombatReceipt,
  req: {
    txId: string;
    timestamp: number;
    trustedNowMs?: number;
    saveSlotId?: string;
    trustedSaveSlotId?: string;
    /** Ignored for bypassing D221-D time-range guard; retained only for call-site compatibility */
    cycleKey?: string;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): V13DaoTrialChallengeResult {
  const v13 = hostState?.volume13!;
  if (!v13 || !v13.unlocked) {
    return {
      ok: false,
      errorCode: 'ERR_V13_NOT_UNLOCKED',
      errorDetail: 'Volume 13 is not unlocked',
      daoId: receipt?.daoId ?? '',
      bossId: receipt?.bossId ?? null,
      victory: false,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: null,
      state: v13,
    };
  }

  const rec = SEALED_DAO_TRIAL_RECEIPTS.get(receipt);
  if (!rec) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_FORGED_RECEIPT',
      errorDetail: 'Dao trial combat receipt is forged or not minted by executeV13DaoTrialEncounter',
      daoId: receipt?.daoId ?? '',
      bossId: receipt?.bossId ?? null,
      victory: false,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: null,
      state: v13,
    };
  }
  if (rec.consumed) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_RECEIPT_CONSUMED',
      errorDetail: `Dao trial receipt ${rec.sessionId} has already been settled`,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: rec.victory,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: v13,
    };
  }
  const slotCheck = resolveValidatedSaveSlotId(req.saveSlotId, req.trustedSaveSlotId);
  if (!slotCheck.ok) {
    return {
      ok: false,
      errorCode: slotCheck.errorCode,
      errorDetail: slotCheck.errorDetail,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: rec.victory,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: v13,
    };
  }
  if (v13.stateRevision !== rec.stateRevision) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_STALE_REVISION',
      errorDetail: `Dao trial receipt bound to stateRevision=${rec.stateRevision}, current=${v13.stateRevision}`,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: rec.victory,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: v13,
    };
  }
  const currentSaveIdentity = computeDaoTrialSaveIdentity(hostState, slotCheck.slotId);
  if (currentSaveIdentity !== rec.saveIdentity) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_CONTEXT_MISMATCH',
      errorDetail: `Dao trial receipt bound to ${rec.saveIdentity}, got ${currentSaveIdentity}`,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: rec.victory,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: v13,
    };
  }
  if (V13_PERMISSION_LEVELS.indexOf(v13.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q6')) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_PERMISSION_NOT_MET',
      errorDetail: `Dao trial settlement requires permission >= Q6, current=${v13.authorityTier}`,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: rec.victory,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: v13,
    };
  }
  if ((v13.daosAndFusions.daoLevels?.[rec.daoId] ?? 0) < 8) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_REQUIRES_D8',
      errorDetail: `Dao ${rec.daoId} no longer satisfies D8 prerequisite at settlement`,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: rec.victory,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: v13,
    };
  }
  if (!Number.isSafeInteger(req.timestamp) || req.timestamp < rec.settledAt) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_CLOCK_ROLLBACK',
      errorDetail: `Settlement timestamp ${String(req.timestamp)} precedes encounter timestamp ${rec.settledAt}`,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: rec.victory,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: v13,
    };
  }
  if (req.trustedNowMs !== undefined) {
    if (!Number.isSafeInteger(req.trustedNowMs) || req.timestamp > req.trustedNowMs + MAX_TRUSTED_CLOCK_FUTURE_SKEW_MS) {
      return {
        ok: false,
        errorCode: 'ERR_V13_DAO_TRIAL_FUTURE_TIMESTAMP',
        errorDetail: `Settlement timestamp ${req.timestamp} exceeds trusted clock ${req.trustedNowMs}`,
        daoId: rec.daoId,
        bossId: rec.bossId,
        victory: rec.victory,
        isFirstClear: false,
        daoOriginGranted: 0,
        transcendMarkGranted: 0,
        combat: rec.combat,
        state: v13,
      };
    }
  }
  if (!rec.victory) {
    rec.consumed = true;
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_DEFEATED',
      errorDetail: `Defeated by ${rec.bossId} (remainingBossHpRatio=${rec.combat.remainingBossHpRatio.toFixed(4)})`,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: false,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: v13,
    };
  }

  const rewardSpec = resolveV13BossRewardSpec(rec.bossId);
  if (!rewardSpec.ok) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_BOSS_NOT_FOUND',
      errorDetail: `Reward spec missing for ${rec.bossId}`,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: true,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: v13,
    };
  }

  const questClaimId = `DAO_TRIAL_CLEAR:${rec.daoId}`;
  const alreadyCleared =
    (v13.daosAndFusions.clearedDaoTrials ?? []).includes(rec.daoId) ||
    v13.permanentClaims.bossFirstClear.includes(rec.bossId) ||
    v13.permanentClaims.questOneTime.includes(questClaimId);

  const daoOriginGranted = alreadyCleared
    ? rewardSpec.repeatableDaoOrigin
    : rewardSpec.firstClearDaoOrigin;
  const transcendMarkGranted = alreadyCleared ? 0 : rewardSpec.firstClearTranscendMark;

  // D221-D / D226: Mandatory monotonic combat-duration time-range guard for repeatable rewards
  // AND cross-boss global online combat window exclusivity (a single online player cannot clear
  // two different Dao bosses in overlapping real combat time windows).
  const repeatSource = `DAO_TRIAL_REPEAT:${rec.bossId}`;
  const latestGlobalWindowEndMs = getLatestDaoTrialCombatWindowEndMs(v13);
  const rawWindowStartMs = req.timestamp - rec.combatDurationMs;
  if (latestGlobalWindowEndMs !== null && rawWindowStartMs < latestGlobalWindowEndMs) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_PARALLEL_WINDOW_OVERLAP',
      errorDetail: `Dao trial combat window [${rawWindowStartMs}, ${req.timestamp}] overlaps prior Dao trial combat window ending at ${latestGlobalWindowEndMs}`,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: true,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: v13,
    };
  }
  const windowStartMs = alreadyCleared
    ? rawWindowStartMs
    : Math.max(0, rawWindowStartMs);
  const windowEndMs = alreadyCleared
    ? req.timestamp
    : Math.max(windowStartMs + 1, req.timestamp);
  const derivedCycleKey = `DAO_TRIAL_TIME:${rec.bossId}:${windowStartMs}:${windowEndMs}`;

  const authSeal = mintV13DomainAuthSeal(
    'daoService',
    `V13_DAO_TRIAL_SETTLE:${rec.daoId}:${rec.bossId}`,
    false
  );
  const txRes = executeV13Transaction(
    v13,
    {
      txId: req.txId,
      actionType: `V13_DAO_TRIAL_SETTLE:${rec.daoId}:${rec.bossId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_ADVANCE'],
      rewards: alreadyCleared
        ? { dao_origin: daoOriginGranted }
        : { dao_origin: daoOriginGranted, transcend_mark: transcendMarkGranted },
      permanentClaim: alreadyCleared
        ? undefined
        : { category: 'bossFirstClear', claimId: rec.bossId },
      additionalPermanentClaims: alreadyCleared
        ? undefined
        : [{ category: 'questOneTime', claimId: questClaimId }],
      repeatableEvent: {
        eventType: repeatSource,
        cycleKey: derivedCycleKey,
        repeatable: true,
        mode: 'time_range',
        windowStartMs,
        windowEndMs,
      },
      applyStateMutation: (draft) => {
        if (!draft.daosAndFusions.clearedDaoTrials) draft.daosAndFusions.clearedDaoTrials = [];
        if (!draft.daosAndFusions.clearedDaoTrials.includes(rec.daoId)) {
          draft.daosAndFusions.clearedDaoTrials.push(rec.daoId);
        }
      },
    },
    req.persistenceAdapter,
    authSeal
  );

  if (!txRes.ok) {
    return {
      ok: false,
      errorCode: txRes.errorCode,
      errorDetail: txRes.errorDetail,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: true,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: txRes.state,
    };
  }

  rec.consumed = true;
  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    daoId: rec.daoId,
    bossId: rec.bossId,
    victory: true,
    isFirstClear: !alreadyCleared,
    daoOriginGranted,
    transcendMarkGranted,
    combat: rec.combat,
    state: txRes.state,
  };
}

export function challengeV13DaoTrial(
  hostState: GameState,
  req: {
    daoId: string;
    txId: string;
    timestamp: number;
    trustedNowMs?: number;
    saveSlotId?: string;
    trustedSaveSlotId?: string;
    entryMapId?: string;
    autoAuthorityStrategyId?: V13OfficialAutoAuthorityStrategyId;
    cycleKey?: string;
    isOnlineRealRun?: boolean;
    isAutoExplore?: boolean;
    isFixtureRun?: boolean;
    runtimeMode?: V13DaoTrialRuntimeMode;
    disableAuthorities?: boolean;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): V13DaoTrialChallengeResult {
  const v13 = hostState?.volume13!;
  const start = startV13DaoTrialSession(hostState, {
    daoId: req.daoId,
    isOnlineRealRun: req.isOnlineRealRun,
    isAutoExplore: req.isAutoExplore,
    isFixtureRun: req.isFixtureRun,
    runtimeMode: req.runtimeMode,
    saveSlotId: req.saveSlotId,
    trustedSaveSlotId: req.trustedSaveSlotId,
    entryMapId: req.entryMapId,
    timestamp: req.timestamp,
    trustedNowMs: req.trustedNowMs,
  });
  if (!start.ok || !start.session) {
    return {
      ok: false,
      errorCode: start.errorCode,
      errorDetail: start.errorDetail,
      daoId: req.daoId,
      bossId: V13_DAO_TRIAL_BOSS_BY_DAO_ID[req.daoId] ?? null,
      victory: false,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: null,
      state: v13,
    };
  }
  const exec = executeV13DaoTrialEncounter(start.session, hostState, {
    timestamp: req.timestamp,
    trustedNowMs: req.trustedNowMs,
    saveSlotId: req.saveSlotId,
    trustedSaveSlotId: req.trustedSaveSlotId,
    autoAuthorityStrategyId: req.autoAuthorityStrategyId,
    disableAuthorities: req.disableAuthorities,
  });
  if (!exec.ok || !exec.receipt) {
    return {
      ok: false,
      errorCode: exec.errorCode,
      errorDetail: exec.errorDetail,
      daoId: req.daoId,
      bossId: start.session.bossId,
      victory: false,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: null,
      state: v13,
    };
  }
  return settleV13DaoTrialVictory(hostState, exec.receipt, {
    txId: req.txId,
    timestamp: req.timestamp,
    trustedNowMs: req.trustedNowMs,
    saveSlotId: req.saveSlotId,
    trustedSaveSlotId: req.trustedSaveSlotId,
    cycleKey: req.cycleKey,
    persistenceAdapter: req.persistenceAdapter,
  });
}
