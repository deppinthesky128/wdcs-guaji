/**
 * Stage XIII-CONTENT-06-R1 (WP-03 / D63):
 * True Self Historical & Future Projection Snapshot & Transient Session Isolation Engine.
 *
 * Guarantees:
 * - Historical Projection (RB17, XIII-22 昔日之我):
 *   - References genuine player historical records when present (REAL_HISTORY_REFERENCE).
 *   - Falls back cleanly to standard retrospective template when absent (STANDARD_RETROSPECTIVE_TEMPLATE).
 *   - Never mutates/overwrites player history and never re-mints historical unique rewards.
 * - Future Projection (RB18, XIII-23 未来之我):
 *   - Strictly bounded future build & stat multipliers (BOUNDED_FUTURE_PROJECTION).
 *   - Never grants future realm/gear to the player and never copies permanent growth state.
 *   - Snapshot is deeply frozen at challenge start; live player buff changes during combat never sync to the projection.
 * - Recursion & Transient Isolation:
 *   - Reflection/follow-up/heal chain depth is strictly capped at 1 (non-recursive).
 *   - All projection attempt state lives in transient memory (never persisted to Volume13State),
 *     so failure, reload, or slot switch discards transient state cleanly and retry issues a fresh attemptInstanceId.
 */

import type { GameState } from '../../../types';
import type { Volume13State } from '../../types';
import { CH6_BOSS_MAP } from './ch6CombatData';

export type Ch6ProjectionKind = 'HISTORICAL_PROJECTION' | 'FUTURE_PROJECTION';

export type Ch6ProjectionSourceMode =
  | 'REAL_HISTORY_REFERENCE'
  | 'STANDARD_RETROSPECTIVE_TEMPLATE'
  | 'BOUNDED_FUTURE_PROJECTION';

export interface Ch6ProjectionSnapshot {
  readonly attemptInstanceId: string;
  readonly targetBossId: 'RB17' | 'RB18';
  readonly kind: Ch6ProjectionKind;
  readonly sourceMode: Ch6ProjectionSourceMode;
  readonly snapshotFrozenAt: number;
  readonly referencedHistorySignature: readonly string[];
  readonly boundedHpMult: number;
  readonly boundedAtkMult: number;
  readonly boundedDefMult: number;
  readonly effectiveHp: number;
  readonly effectiveAtk: number;
  readonly effectiveDef: number;
  readonly maxReflectionChainDepth: 1;
  readonly liveBuffSyncDisabled: true;
  readonly overwritesPlayerHistory: false;
  readonly mintsHistoricalUniqueRewards: false;
  readonly grantsFutureRealmOrGear: false;
  readonly copiesPermanentGrowth: false;
  readonly isolatedFromPersistentSave: true;
}

export interface Ch6TransientProjectionSession {
  readonly sessionId: string;
  readonly slotKey: string;
  readonly snapshot: Ch6ProjectionSnapshot;
  readonly status: 'ACTIVE' | 'PAUSED' | 'DEFEATED' | 'TERMINATED_BY_RELOAD' | 'TERMINATED_BY_SLOT_SWITCH' | 'CLEARED';
  readonly elapsedSec: number;
  readonly lastTick: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Number(Math.max(lo, Math.min(hi, v)).toFixed(4));
}

export function buildCh6HistoricalProjectionSnapshot(
  hostState: GameState | null | undefined,
  v13State: Volume13State,
  opts: { attemptInstanceId: string; timestamp: number }
): Ch6ProjectionSnapshot {
  const base = CH6_BOSS_MAP.RB17;
  const historyRefs: string[] = [];

  if (hostState?.equipment) {
    for (const [slot, item] of Object.entries(hostState.equipment)) {
      if (item && typeof item === 'object' && 'id' in item && typeof item.id === 'string') {
        historyRefs.push(`equip:${slot}:${item.id}`);
      }
    }
  }
  const steleEntries = Object.entries(v13State.trueSelfAndSteles.steleLevels ?? {}).filter(([, lv]) => (lv ?? 0) > 0);
  for (const [steleId, lv] of steleEntries) {
    historyRefs.push(`stele:${steleId}:L${lv}`);
  }
  const completedVolumes = v13State.endingsAndAchievements.endingHistory ?? [];
  for (const endId of completedVolumes) {
    historyRefs.push(`ending:${endId}`);
  }

  const hasRealHistory = historyRefs.length > 0;
  const sourceMode: Ch6ProjectionSourceMode = hasRealHistory
    ? 'REAL_HISTORY_REFERENCE'
    : 'STANDARD_RETROSPECTIVE_TEMPLATE';

  // Strictly bounded [0.92, 1.14] when referencing real history; exact 1.0 template when absent
  const refFactor = hasRealHistory ? Math.min(12, historyRefs.length) / 12 : 0;
  const boundedHpMult = hasRealHistory ? clamp(0.96 + refFactor * 0.14, 0.92, 1.14) : 1.0;
  const boundedAtkMult = hasRealHistory ? clamp(0.95 + refFactor * 0.12, 0.92, 1.12) : 1.0;
  const boundedDefMult = hasRealHistory ? clamp(0.95 + refFactor * 0.12, 0.92, 1.12) : 1.0;

  return Object.freeze({
    attemptInstanceId: opts.attemptInstanceId,
    targetBossId: 'RB17',
    kind: 'HISTORICAL_PROJECTION',
    sourceMode,
    snapshotFrozenAt: opts.timestamp,
    referencedHistorySignature: Object.freeze(hasRealHistory ? historyRefs.slice(0, 12) : ['TEMPLATE:V1_TO_V12_RETROSPECTIVE']),
    boundedHpMult,
    boundedAtkMult,
    boundedDefMult,
    effectiveHp: Math.round(base.hp * boundedHpMult),
    effectiveAtk: Math.round(base.atk * boundedAtkMult),
    effectiveDef: Math.round(base.def * boundedDefMult),
    maxReflectionChainDepth: 1,
    liveBuffSyncDisabled: true,
    overwritesPlayerHistory: false,
    mintsHistoricalUniqueRewards: false,
    grantsFutureRealmOrGear: false,
    copiesPermanentGrowth: false,
    isolatedFromPersistentSave: true,
  });
}

export function buildCh6FutureProjectionSnapshot(
  v13State: Volume13State,
  opts: { attemptInstanceId: string; timestamp: number }
): Ch6ProjectionSnapshot {
  const base = CH6_BOSS_MAP.RB18;
  const primaryDao = v13State.daosAndFusions.activeBuild?.primaryDaoId ?? 'NONE';
  const fusionId = v13State.daosAndFusions.activeBuild?.fusionId ?? 'NO_FUSION';
  const daoSum = Object.values(v13State.daosAndFusions.daoLevels ?? {}).reduce<number>((a, b) => a + (b ?? 0), 0);
  const authSum = Object.values(v13State.authoritiesAndProofs.authorityLevels ?? {}).reduce<number>((a, b) => a + (b ?? 0), 0);

  // Strictly bounded [0.94, 1.18] future projection envelope — never mirrors unbounded live buffs or grants future gear
  const growthNorm = Math.min(1, (daoSum / 45) * 0.6 + (authSum / 20) * 0.4);
  const boundedHpMult = clamp(0.96 + growthNorm * 0.18, 0.94, 1.18);
  const boundedAtkMult = clamp(0.96 + growthNorm * 0.14, 0.94, 1.14);
  const boundedDefMult = clamp(0.96 + growthNorm * 0.14, 0.94, 1.14);

  return Object.freeze({
    attemptInstanceId: opts.attemptInstanceId,
    targetBossId: 'RB18',
    kind: 'FUTURE_PROJECTION',
    sourceMode: 'BOUNDED_FUTURE_PROJECTION',
    snapshotFrozenAt: opts.timestamp,
    referencedHistorySignature: Object.freeze([`future_build:${primaryDao}`, `future_fusion:${fusionId}`]),
    boundedHpMult,
    boundedAtkMult,
    boundedDefMult,
    effectiveHp: Math.round(base.hp * boundedHpMult),
    effectiveAtk: Math.round(base.atk * boundedAtkMult),
    effectiveDef: Math.round(base.def * boundedDefMult),
    maxReflectionChainDepth: 1,
    liveBuffSyncDisabled: true,
    overwritesPlayerHistory: false,
    mintsHistoricalUniqueRewards: false,
    grantsFutureRealmOrGear: false,
    copiesPermanentGrowth: false,
    isolatedFromPersistentSave: true,
  });
}

export function createCh6TransientProjectionSession(
  slotKey: string,
  snapshot: Ch6ProjectionSnapshot
): Ch6TransientProjectionSession {
  return Object.freeze({
    sessionId: `proj_sess_${snapshot.attemptInstanceId}`,
    slotKey,
    snapshot,
    status: 'ACTIVE',
    elapsedSec: 0,
    lastTick: 0,
  });
}

export function transitionCh6TransientProjectionSession(
  session: Ch6TransientProjectionSession,
  event: 'PAUSE' | 'RESUME' | 'DEFEAT' | 'RELOAD' | 'SLOT_SWITCH' | 'CLEAR',
  opts?: { elapsedSec?: number; lastTick?: number; newSlotKey?: string }
): Ch6TransientProjectionSession | null {
  if (event === 'RELOAD') {
    return Object.freeze({ ...session, status: 'TERMINATED_BY_RELOAD' });
  }
  if (event === 'SLOT_SWITCH') {
    return Object.freeze({ ...session, status: 'TERMINATED_BY_SLOT_SWITCH' });
  }
  if (event === 'PAUSE') {
    return Object.freeze({
      ...session,
      status: 'PAUSED',
      elapsedSec: opts?.elapsedSec ?? session.elapsedSec,
      lastTick: opts?.lastTick ?? session.lastTick,
    });
  }
  if (event === 'RESUME' && session.status === 'PAUSED') {
    return Object.freeze({ ...session, status: 'ACTIVE' });
  }
  if (event === 'DEFEAT') {
    return Object.freeze({ ...session, status: 'DEFEATED' });
  }
  if (event === 'CLEAR') {
    return Object.freeze({ ...session, status: 'CLEARED' });
  }
  return session;
}
