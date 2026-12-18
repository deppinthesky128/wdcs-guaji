/**
 * Stage XII-CONTENT-05-IMPL-C
 * 十祖生灭录：诡异高原十祖世界生命周期状态机（六态）与 5400s 独立复生协调。
 *
 * 权威字段（不引入第二套计时器/第二套复生货币）：
 *  - v12.ancestorsTracker[id]（压制次数 / 合法复生观察次数 / 永久寂灭）
 *  - state.v12AncestorVictoryEvents（真实战斗胜利事件，含周期序号）
 *  - v12.v12AncestorRevivalEvents（合法重新出现观察事件，每压制周期最多一次）
 *  - state.bossRespawns[id]（唯一刷新权威：real kill time + 5400s*1000，由既有 handleMonsterDefeated/offlineSystem 写入）
 *  - v12.altarFinalBattle + shatter_origin 真结局权威（永久寂灭事务）
 */
import type {
  GameState,
  Volume12AncestorRecord,
  Volume12AncestorRevivalEvent,
} from '../types';
import { VOLUME12_ANCESTOR_BOSS_IDS, VOLUME12_MONSTERS } from '../data/volume12WorldData';
import {
  checkGlobalSaveWriteAccess,
  checkV12OperationAuthority,
  evaluateV12ShatterOriginReadiness,
  getDeterministicStateNow,
  normalizeV12EndingType,
  resolveVerifiedV12AncestorVictoryEvents,
} from './volume12System';

export type V12AncestorLifecycleState =
  | 'AVAILABLE'
  | 'IN_COMBAT'
  | 'SUPPRESSED'
  | 'REVIVAL_COUNTDOWN'
  | 'RECONSTITUTING'
  | 'PERMANENTLY_TERMINATED';

export const V12_ANCESTOR_REVIVAL_INTERVAL_SEC = 5400;
export const V12_ANCESTOR_LIFECYCLE_VERSION = 2;

export const V12_ANCESTOR_LIFECYCLE_LABELS: Record<V12AncestorLifecycleState, string> = {
  AVAILABLE: '存世',
  IN_COMBAT: '战斗中',
  SUPPRESSED: '已压制（待复生登记）',
  REVIVAL_COUNTDOWN: '复生中',
  RECONSTITUTING: '已重聚',
  PERMANENTLY_TERMINATED: '永久寂灭',
};

export interface V12AncestorRevivalReconcileResult {
  changed: boolean;
  observedIds: string[];
  events: Volume12AncestorRevivalEvent[];
  blockedByWriteGate?: boolean;
  reason?: string;
}

export interface V12AncestorLifecycleEntry {
  id: string;
  name: string;
  state: V12AncestorLifecycleState;
  stateLabel: string;
  inCombat: boolean;
  challengeEligible: boolean;
  challengeBlockReason: string | null;
  suppressedCount: number;
  revivalObservedCount: number;
  legacyRevivalObservedCount: number;
  baselineSuppressedCount: number;
  revivalObservedCycle: number;
  permanentlyTerminated: boolean;
  permanentlyTerminatedAt: number | null;
  revivalRespawnAtMs: number | null;
  revivalRemainingSec: number;
  firstEntitlementSettled: boolean;
  firstSourceId: string;
  repeatSourceId: string;
  repeatRewardPoints: number;
  currentRepeatRewardAvailable: boolean;
}

export interface V12AncestorLifecycleOverview {
  ancestors: V12AncestorLifecycleEntry[];
  summary: {
    total: number;
    suppressedHistory: number;
    challengeEligible: number;
    inCombat: number;
    revivalCountdown: number;
    permanentlyTerminated: number;
    available: number;
    reconstituting: number;
    suppressedPending: number;
  };
  endingMode: {
    endingReached: string;
    isTrueEndingShatterOrigin: boolean;
    allTenPermanentlyTerminated: boolean;
    banner: string | null;
  };
  reconciled: boolean;
}

function safeNow(state: GameState, now?: number): number {
  if (typeof now === 'number' && Number.isFinite(now) && now > 0) return Math.floor(now);
  const det = getDeterministicStateNow(state);
  return Number.isFinite(det) && det > 0 ? Math.floor(det) : 1;
}

function getAncestorMonster(id: string) {
  return VOLUME12_MONSTERS[id];
}

function safeRespawnAt(state: GameState, id: string): number | null {
  const raw = Number(state.bossRespawns?.[id]);
  return Number.isFinite(raw) && raw > 0 ? raw : null;
}

function latestVerifiedVictoryTimestamp(state: GameState, id: string): number | null {
  const events = Array.isArray(state.v12AncestorVictoryEvents) ? state.v12AncestorVictoryEvents : [];
  let latest = 0;
  for (const ev of events) {
    if (!ev || ev.ancestorId !== id) continue;
    if (typeof ev.timestamp === 'number' && Number.isFinite(ev.timestamp) && ev.timestamp > latest) {
      latest = ev.timestamp;
    }
  }
  return latest > 0 ? latest : null;
}

function effectiveObservedFloor(rec: Volume12AncestorRecord): number {
  const observed = Math.max(0, Math.floor(Number(rec.revivalObservedCount) || 0));
  const baseline = Math.max(0, Math.floor(Number(rec.baselineSuppressedCount) || 0));
  return Math.max(observed, baseline);
}

function normalizeRevivalEvents(raw: unknown): Volume12AncestorRevivalEvent[] {
  if (!Array.isArray(raw)) return [];
  const out: Volume12AncestorRevivalEvent[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const ev = item as Partial<Volume12AncestorRevivalEvent>;
    if (
      typeof ev.eventId !== 'string' ||
      !ev.eventId.startsWith('v12_revival_') ||
      typeof ev.ancestorId !== 'string' ||
      !VOLUME12_ANCESTOR_BOSS_IDS.includes(ev.ancestorId as any) ||
      typeof ev.cycle !== 'number' ||
      !Number.isInteger(ev.cycle) ||
      ev.cycle < 1 ||
      typeof ev.timestamp !== 'number' ||
      !Number.isFinite(ev.timestamp) ||
      ev.timestamp <= 0 ||
      ev.source !== 'runtime_reconcile'
    ) {
      continue;
    }
    const key = `${ev.ancestorId}|cycle:${ev.cycle}`;
    if (seen.has(key) || seen.has(ev.eventId)) continue;
    seen.add(key);
    seen.add(ev.eventId);
    out.push({
      eventId: ev.eventId,
      ancestorId: ev.ancestorId,
      cycle: ev.cycle,
      timestamp: Math.floor(ev.timestamp),
      source: 'runtime_reconcile',
    });
  }
  return out;
}

/**
 * 合法复生协调（唯一允许增加 revivalObservedCount 的生产入口）。
 * - 仅在真实合法压制周期到期（bossRespawns 到期 / 已无有效冷却）后推进一次观察；
 * - 同一 respawn 截止键（或同一压制周期）重复调用、UI 刷新、切图、读档均幂等；
 * - 长时间离线跳跃不会按 5400s 除法凭空生成多次观察；
 * - 写入/坏结局只读态下拒绝协调。
 */
export function reconcileV12AncestorRevival(
  state: GameState,
  now?: number
): V12AncestorRevivalReconcileResult {
  const out: V12AncestorRevivalReconcileResult = { changed: false, observedIds: [], events: [] };
  const t = safeNow(state, now);
  if (!state.volume12) return out;
  // 延迟导入避免与 volume12System 的循环初始化求值问题
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const gate = checkGlobalSaveWriteAccessLocal(state, t);
  if (!gate) {
    out.blockedByWriteGate = true;
    out.reason = '全局只读/终局写闸门拒绝复生状态协调';
    return out;
  }
  const v12 = state.volume12;
  const tracker = v12.ancestorsTracker;
  if (!tracker || typeof tracker !== 'object') return out;
  const events = normalizeRevivalEvents(v12.v12AncestorRevivalEvents);
  let changed = false;

  for (const id of VOLUME12_ANCESTOR_BOSS_IDS) {
    const rec = tracker[id];
    if (!rec || typeof rec !== 'object') continue;
    const suppressed = Math.max(0, Math.floor(Number(rec.suppressedCount) || 0));
    const observed = Math.max(0, Math.floor(Number(rec.revivalObservedCount) || 0));
    const baseline = Math.max(0, Math.floor(Number(rec.baselineSuppressedCount) || 0));
    if (rec.permanentlyTerminated || suppressed <= 0) continue;
    if (observed >= suppressed && rec.lifecycleVersion === V12_ANCESTOR_LIFECYCLE_VERSION) continue;

    // 刷新截止时间合法性（伪造超远/非法值按最新真实胜利事件 + 5400s 封顶，或删除非法值）
    let respawnAt = safeRespawnAt(state, id);
    const latestTs = latestVerifiedVictoryTimestamp(state, id);
    const maxDeadline = latestTs !== null ? latestTs + V12_ANCESTOR_REVIVAL_INTERVAL_SEC * 1000 : null;
    if (respawnAt !== null && maxDeadline !== null && respawnAt > maxDeadline) {
      respawnAt = maxDeadline;
      if (!state.bossRespawns) state.bossRespawns = {};
      state.bossRespawns[id] = respawnAt;
      changed = true;
    }
    if (state.bossRespawns && Object.prototype.hasOwnProperty.call(state.bossRespawns, id)) {
      const rawVal = Number(state.bossRespawns[id]);
      if (!Number.isFinite(rawVal) || rawVal <= 0) {
        delete state.bossRespawns[id];
        changed = true;
      }
    }

    if (effectiveObservedFloor(rec) >= suppressed) continue;
    const respawnKey =
      respawnAt !== null
        ? respawnAt
        : latestTs !== null
          ? -latestTs
          : typeof rec.lastSuppressionAt === 'number' && Number.isFinite(rec.lastSuppressionAt)
            ? -Math.floor(rec.lastSuppressionAt)
            : null;
    if (respawnKey === null) continue;
    const alreadyObservedForKey = rec.lastObservedRespawnKey === respawnKey;
    const due = respawnAt !== null ? t >= respawnAt : true;
    if (!due || alreadyObservedForKey) continue;

    const priorFloor = Math.max(observed, baseline);
    const cycle = Math.min(suppressed, priorFloor + 1);
    const newObserved = Math.max(0, cycle - baseline);
    rec.lifecycleVersion = V12_ANCESTOR_LIFECYCLE_VERSION;
    rec.baselineSuppressedCount = baseline;
    rec.revivalObservedCount = Math.min(suppressed, Math.max(observed + 1, newObserved));
    rec.revivalObservedCycle = cycle;
    rec.lastObservedRespawnKey = respawnKey;
    if (typeof rec.legacyRevivalObservedCount !== 'number' || !Number.isFinite(rec.legacyRevivalObservedCount)) {
      rec.legacyRevivalObservedCount = 0;
    }
    const ev: Volume12AncestorRevivalEvent = {
      eventId: `v12_revival_${id}_cycle_${cycle}_${respawnKey}`,
      ancestorId: id,
      cycle,
      timestamp: t,
      source: 'runtime_reconcile',
    };
    if (!events.some((e) => e.ancestorId === id && e.cycle === cycle)) events.push(ev);
    out.observedIds.push(id);
    out.events.push(ev);
    changed = true;
  }

  const prevLen = Array.isArray(v12.v12AncestorRevivalEvents) ? v12.v12AncestorRevivalEvents.length : -1;
  if (changed || events.length !== prevLen) {
    v12.v12AncestorRevivalEvents = events;
    out.changed = true;
  }
  return out;
}

function checkGlobalSaveWriteAccessLocal(state: GameState, now: number): boolean {
  if (!Number.isFinite(now) || now <= 0) return false;
  try {
    return checkGlobalSaveWriteAccess(state, now, '十祖世界复生协调').allowed;
  } catch {
    return false;
  }
}

function isInCombatWithAncestor(state: GameState, id: string): boolean {
  if (state.activity?.type !== 'combat') return false;
  const active = state.combat?.activeMonsterId ?? state.activity.monsterId ?? null;
  if (active !== id) return false;
  // 仅当当前活动怪物确为该始祖且战斗未结束时视为战斗中
  return Boolean(state.combat && (state.combat.monsterHp === undefined || state.combat.monsterHp > 0));
}

function firstEntitlementSettled(state: GameState, id: string): boolean {
  const ents = state.volume12?.c05?.entitlements;
  if (!ents || typeof ents !== 'object') return false;
  const sourceId = `c05_ledger_${id}_first`;
  return Object.values(ents).some((e: any) => e && e.sourceId === sourceId);
}

function repeatPointsFor(id: string): number {
  const idx = VOLUME12_ANCESTOR_BOSS_IDS.indexOf(id as any);
  const table = [28, 29, 30, 32, 33, 34, 36, 38, 40, 45];
  return idx >= 0 ? table[idx] : 0;
}

export function getV12AncestorLifecycleState(
  state: GameState,
  ancestorId: string,
  now?: number
): V12AncestorLifecycleEntry | null {
  if (!VOLUME12_ANCESTOR_BOSS_IDS.includes(ancestorId as any)) return null;
  const t = safeNow(state, now);
  const v12 = state.volume12;
  const rec: Volume12AncestorRecord | undefined = v12?.ancestorsTracker?.[ancestorId];
  const monster = getAncestorMonster(ancestorId);
  const suppressedCount = Math.max(0, Math.floor(Number(rec?.suppressedCount) || 0));
  const revivalObservedCount = Math.max(0, Math.floor(Number(rec?.revivalObservedCount) || 0));
  const baselineSuppressedCount = Math.max(0, Math.floor(Number(rec?.baselineSuppressedCount) || 0));
  const revivalObservedCycle = Math.max(0, Math.floor(Number(rec?.revivalObservedCycle) || 0));
  const legacyRevivalObservedCount = Math.max(0, Math.floor(Number(rec?.legacyRevivalObservedCount) || 0));
  const permanentlyTerminated = Boolean(rec?.permanentlyTerminated);
  const respawnAt = safeRespawnAt(state, ancestorId);
  const inCombat = isInCombatWithAncestor(state, ancestorId);
  const pendingSuppression = suppressedCount > Math.max(revivalObservedCount, baselineSuppressedCount);
  const cooldownActive = respawnAt !== null && respawnAt > t;
  const remainingSec = cooldownActive ? Math.max(1, Math.ceil((respawnAt! - t) / 1000)) : 0;

  let lifecycle: V12AncestorLifecycleState;
  if (permanentlyTerminated) lifecycle = 'PERMANENTLY_TERMINATED';
  else if (inCombat) lifecycle = 'IN_COMBAT';
  else if (cooldownActive) lifecycle = 'REVIVAL_COUNTDOWN';
  else if (pendingSuppression) lifecycle = 'SUPPRESSED';
  else if (suppressedCount > 0) lifecycle = 'RECONSTITUTING';
  else lifecycle = 'AVAILABLE';

  let eligible = true;
  let blockReason: string | null = null;
  if (lifecycle === 'PERMANENTLY_TERMINATED') {
    eligible = false;
    blockReason = '该始祖已永久寂灭，无法再次挑战或复生。';
  } else if (lifecycle === 'IN_COMBAT') {
    eligible = false;
    blockReason = '正在与该始祖交战。';
  } else if (lifecycle === 'REVIVAL_COUNTDOWN') {
    eligible = false;
    blockReason = `该始祖正在复生冷却中，剩余 ${remainingSec} 秒。`;
  } else if (lifecycle === 'SUPPRESSED') {
    eligible = false;
    blockReason = '该始祖已被压制，等待合法复生登记（无有效刷新截止记录）。';
  } else {
    const auth = checkAncestorChallengeAuthorityLocal(state, ancestorId, t);
    if (!auth.ok) {
      eligible = false;
      blockReason = auth.reason;
    }
  }

  const name = monster?.name ?? ancestorId;
  const repeatAvailable = !permanentlyTerminated && lifecycle === 'RECONSTITUTING' && suppressedCount >= 1;
  return {
    id: ancestorId,
    name,
    state: lifecycle,
    stateLabel: V12_ANCESTOR_LIFECYCLE_LABELS[lifecycle],
    inCombat,
    challengeEligible: eligible,
    challengeBlockReason: blockReason,
    suppressedCount,
    revivalObservedCount,
    legacyRevivalObservedCount,
    baselineSuppressedCount,
    revivalObservedCycle,
    permanentlyTerminated,
    permanentlyTerminatedAt:
      typeof rec?.permanentlyTerminatedAt === 'number' && Number.isFinite(rec.permanentlyTerminatedAt)
        ? rec.permanentlyTerminatedAt
        : null,
    revivalRespawnAtMs: respawnAt,
    revivalRemainingSec: remainingSec,
    firstEntitlementSettled: firstEntitlementSettled(state, ancestorId),
    firstSourceId: `c05_ledger_${ancestorId}_first`,
    repeatSourceId: `c05_ledger_${ancestorId}_repeat`,
    repeatRewardPoints: repeatPointsFor(ancestorId),
    currentRepeatRewardAvailable: repeatAvailable,
  };
}

function checkAncestorChallengeAuthorityLocal(
  state: GameState,
  ancestorId: string,
  now: number
): { ok: boolean; reason: string | null } {
  try {
    const res = checkV12OperationAuthority(state, 'boss_combat', ancestorId, now);
    if (!res?.ok) return { ok: false, reason: res?.reason ?? '权限不足，无法挑战该始祖。' };
    return { ok: true, reason: null };
  } catch {
    return { ok: false, reason: '权限校验异常，无法挑战该始祖。' };
  }
}

export function getV12AncestorRevivalRemaining(
  state: GameState,
  ancestorId: string,
  now?: number
): { ancestorId: string; cooldownActive: boolean; respawnAtMs: number | null; remainingSec: number } {
  const t = safeNow(state, now);
  const respawnAt = VOLUME12_ANCESTOR_BOSS_IDS.includes(ancestorId as any)
    ? safeRespawnAt(state, ancestorId)
    : null;
  const cooldownActive = respawnAt !== null && respawnAt > t;
  return {
    ancestorId,
    cooldownActive,
    respawnAtMs: respawnAt,
    remainingSec: cooldownActive ? Math.max(1, Math.ceil((respawnAt! - t) / 1000)) : 0,
  };
}

export function getV12AncestorChallengeEligibility(
  state: GameState,
  ancestorId: string,
  now?: number
): { eligible: boolean; reason: string | null; state: V12AncestorLifecycleState | null; remainingSec: number } {
  const entry = getV12AncestorLifecycleState(state, ancestorId, now);
  if (!entry) return { eligible: false, reason: '非法始祖ID', state: null, remainingSec: 0 };
  return {
    eligible: entry.challengeEligible,
    reason: entry.challengeBlockReason,
    state: entry.state,
    remainingSec: entry.revivalRemainingSec,
  };
}

export function getV12AncestorLifecycleOverview(
  state: GameState,
  now?: number
): V12AncestorLifecycleOverview {
  const t = safeNow(state, now);
  const rec = reconcileV12AncestorRevival(state, t);
  const ancestors = VOLUME12_ANCESTOR_BOSS_IDS.map((id) =>
    getV12AncestorLifecycleState(state, id, t)
  ).filter(Boolean) as V12AncestorLifecycleEntry[];
  const countBy = (st: V12AncestorLifecycleState) => ancestors.filter((a) => a.state === st).length;
  const ending = state.volume12?.endingReached ?? 'none';
  const allTerminated =
    ancestors.length === VOLUME12_ANCESTOR_BOSS_IDS.length &&
    ancestors.every((a) => a.permanentlyTerminated);
  const isShatter = ending === 'shatter_origin';
  return {
    ancestors,
    summary: {
      total: ancestors.length,
      suppressedHistory: ancestors.filter((a) => a.suppressedCount >= 1).length,
      challengeEligible: ancestors.filter((a) => a.challengeEligible).length,
      inCombat: countBy('IN_COMBAT'),
      revivalCountdown: countBy('REVIVAL_COUNTDOWN'),
      permanentlyTerminated: countBy('PERMANENTLY_TERMINATED'),
      available: countBy('AVAILABLE'),
      reconstituting: countBy('RECONSTITUTING'),
      suppressedPending: countBy('SUPPRESSED'),
    },
    endingMode: {
      endingReached: ending,
      isTrueEndingShatterOrigin: isShatter,
      allTenPermanentlyTerminated: allTerminated,
      banner:
        isShatter && allTerminated
          ? '十祖寂灭。高原复生根基已断，始祖不会再度归来。'
          : null,
    },
    reconciled: rec.changed,
  };
}

/**
 * 永久寂灭原子事务（WP-C07）。
 * 仅允许在合法真结局【永久爆破（shatter_origin）】权威成立时调用：
 *  - endingReached==='shatter_origin' + flag_v12_ending_shatter_origin + flag_v12_altar_origin_shattered
 *  - evaluateV12ShatterOriginReadiness(state).ready === true（C01–C11 完整，不新增 C12）
 *  - 十祖每位均具备真实胜利事件证据与 suppressedCount>=1
 * 事务先完整校验并在本地副本构造结果，校验失败零修改；成功后原子提交：
 *  - 十祖 ancestorsTracker.permanentlyTerminated=true（保留历史压制/复生观察/胜利事件）
 *  - 删除十祖 bossRespawns 截止（现有刷新记录永久失效）
 *  - altarFinalBattle.ancestorsTerminated=true（既有终局字段）
 */
export function applyV12AncestorPermanentTermination(
  state: GameState,
  now?: number
): { ok: boolean; code: string; message: string; terminatedIds?: string[] } {
  const t = safeNow(state, now);
  const v12 = state.volume12;
  if (!v12) return { ok: false, code: 'NO_VOLUME12', message: '第十二卷尚未开启。' };
  if (!Number.isFinite(t) || t <= 0) {
    return { ok: false, code: 'INVALID_NOW', message: '非法时间参数，无法执行永久寂灭事务。' };
  }
  const gate = checkGlobalSaveWriteAccessLocal(state, t);
  if (!gate) {
    return { ok: false, code: 'WRITE_GATE', message: '当前存档处于全局只读/不可写态，禁止永久寂灭事务。' };
  }
  const ending = normalizeV12EndingType(v12.endingReached);
  const flags = state.lore?.plotFlags ?? [];
  if (
    ending !== 'shatter_origin' ||
    !flags.includes('flag_v12_ending_shatter_origin') ||
    !flags.includes('flag_v12_altar_origin_shattered')
  ) {
    return {
      ok: false,
      code: 'NOT_SHATTER_ORIGIN_AUTHORIZED',
      message: '永久寂灭仅允许由合法真结局【永久破源（shatter_origin）】结算路径触发。',
    };
  }
  const readiness = evaluateV12ShatterOriginReadiness(state);
  if (!readiness?.ready) {
    return {
      ok: false,
      code: 'SHATTER_NOT_READY',
      message: readiness?.unmetReasons?.[0] ?? '真结局 C01–C11 条件未完整，禁止永久寂灭。',
    };
  }
  // 十祖真实压制证据校验（事件 + defeatedBosses + codex）
  const events: any[] = resolveVerifiedV12AncestorVictoryEvents(
    state.v12AncestorVictoryEvents,
    state.defeatedBosses ?? [],
    state.codex?.monsters
  );
  const verifiedByAncestor = new Map<string, any[]>();
  for (const ev of events) {
    if (!ev || typeof ev !== 'object') continue;
    if (!VOLUME12_ANCESTOR_BOSS_IDS.includes(ev.ancestorId)) continue;
    const arr = verifiedByAncestor.get(ev.ancestorId) ?? [];
    arr.push(ev);
    verifiedByAncestor.set(ev.ancestorId, arr);
  }
  const tracker = v12.ancestorsTracker;
  if (!tracker || typeof tracker !== 'object') {
    return { ok: false, code: 'NO_TRACKER', message: '始祖压制记录缺失，禁止永久寂灭。' };
  }
  for (const id of VOLUME12_ANCESTOR_BOSS_IDS) {
    const rec = tracker[id];
    const evs = verifiedByAncestor.get(id) ?? [];
    const suppressed = Math.max(0, Math.floor(Number(rec?.suppressedCount) || 0));
    if (!rec || suppressed < 1 || evs.length < 1) {
      return {
        ok: false,
        code: 'ANCESTOR_EVIDENCE_MISSING',
        message: `始祖 ${id} 缺少真实压制证据，永久寂灭事务已回滚（未产生部分寂灭）。`,
      };
    }
  }
  // 本地规划副本：只有全部校验通过后才提交
  const nextTracker: Record<string, Volume12AncestorRecord> = { ...tracker };
  const terminatedIds: string[] = [];
  for (const id of VOLUME12_ANCESTOR_BOSS_IDS) {
    const rec: Volume12AncestorRecord = { ...tracker[id] };
    rec.permanentlyTerminated = true;
    rec.permanentlyTerminatedAt = t;
    rec.lifecycleVersion = V12_ANCESTOR_LIFECYCLE_VERSION;
    nextTracker[id] = rec;
    terminatedIds.push(id);
  }
  const nextRespawns: Record<string, number> = { ...(state.bossRespawns ?? {}) };
  for (const id of VOLUME12_ANCESTOR_BOSS_IDS) {
    if (Object.prototype.hasOwnProperty.call(nextRespawns, id)) delete nextRespawns[id];
  }
  // 原子提交
  v12.ancestorsTracker = nextTracker;
  state.bossRespawns = nextRespawns;
  if (v12.altarFinalBattle) v12.altarFinalBattle.ancestorsTerminated = true;
  const logs = Array.isArray(v12.logs) ? v12.logs : [];
  logs.unshift({
    id: `v12_ancestor_termination_${t}`,
    timestamp: t,
    message: '【永久寂灭】十大始祖复生根基彻底斩断：十祖永久寂灭、刷新记录永久失效、不再重现。',
  });
  v12.logs = logs.slice(0, 60);
  return {
    ok: true,
    code: 'TERMINATED',
    message: '十祖永久寂灭事务完成（原子提交）。',
    terminatedIds,
  };
}
