// CONTENT-05 IMPL-E: 【本源塑道·永久成长】
// Authoritative primordial attribute entitlement claiming, conservation ledger,
// atomic allocation, real computeDerivedStats preview, and cross-volume/ending gates.
// Respec is explicitly NOT enabled in IMPL-E (V12_C05_RESPEC_ENABLED === false).
import {
  VOLUME12_C05_LEDGER,
  VOLUME12_C05_LEDGER_MAP,
  VOLUME12_C05_MAIN_QUEST_MAP,
  VOLUME12_C05_NODE_MAP,
  VOLUME12_C05_PUZZLE_MAP,
  VOLUME12_C05_SIDE_QUEST_MAP,
} from '../data/volume12Content05Data';
import type {
  GameState,
  Volume12C05AttributeDirection,
  Volume12C05AttributeGrowthState,
  Volume12C05EntitlementRecord,
} from '../types';
import { isModEnabled } from './modSystem';
import { computeDerivedStats } from './statsSystem';
import {
  V12_C05_ALLOCATION_PRESETS,
  V12_C05_ATTR_DIRECTIONS,
  V12_C05_ATTR_UNITS_PER_POINT,
  V12_C05_ATTR_VALUES,
  V12_C05_RESPEC_ENABLED,
  VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES,
  createDefaultV12C05AttributeGrowthState,
  getV12C05PrimordialStatBonusesFromGrowth,
} from './volume12Content05State';
import { ensureV12C05State } from './volume12Content05System';
import {
  checkGlobalSaveWriteAccess,
  ensureVolume12State,
  getDeterministicStateNow,
  isV12OfflineSettlementInProgress,
} from './volume12System';

export {
  V12_C05_ALLOCATION_PRESETS,
  V12_C05_ATTR_DIRECTIONS,
  V12_C05_ATTR_UNITS_PER_POINT,
  V12_C05_ATTR_VALUES,
  V12_C05_RESPEC_ENABLED,
  getV12C05PrimordialStatBonusesFromGrowth,
};

export const V12_C05_ATTR_DIRECTION_META: Readonly<
  Record<
    Volume12C05AttributeDirection,
    { key: Volume12C05AttributeDirection; label: string; statName: string; perPoint: number }
  >
> = Object.freeze({
  attack: {
    key: 'attack',
    label: '本源杀伐',
    statName: '攻击',
    perPoint: V12_C05_ATTR_VALUES.attack,
  },
  defense: {
    key: 'defense',
    label: '本源御道',
    statName: '防御',
    perPoint: V12_C05_ATTR_VALUES.defense,
  },
  health: {
    key: 'health',
    label: '本源命轮',
    statName: '生命上限',
    perPoint: V12_C05_ATTR_VALUES.health,
  },
});

export const V12_C05_CATEGORY_LABELS: Readonly<Record<string, string>> = Object.freeze({
  main_quest: '主线任务',
  explore_main: '主线探索',
  explore_side: '支线探索',
  explore_hidden: '隐藏事件',
  explore_repeat: '重复节点首通',
  explore_repeat_cycle: '重复探索循环',
  puzzle_stage: '终局机关推演',
  side_quest: '终局支线',
  mob_repeat: '祭坛狂信诡帝',
  boss_first: '祭坛护法首杀',
  boss_repeat: '祭坛护法再战',
  ancestor_first: '十大始祖首压',
  ancestor_repeat: '十大始祖复生再压',
  altar_node_first: '四源祭柱首破',
  boss_terminal_once: '高原意识首败',
  terminal_true_ending_tx: '永久寂灭·真结局联合',
});

const ALTAR_SOURCE_INDEX_BY_LEDGER_ID: Readonly<Record<string, 0 | 1 | 2 | 3>> = Object.freeze({
  c05_ledger_altar_source_flesh_first: 0,
  c05_ledger_altar_source_primordial_first: 1,
  c05_ledger_altar_source_consciousness_first: 2,
  c05_ledger_altar_source_restoration_first: 3,
});

const MAX_CLOCK = 4_102_444_800_000;

function resolveNow(state: GameState, explicitNow?: number): number {
  if (
    typeof explicitNow === 'number' &&
    Number.isFinite(explicitNow) &&
    explicitNow > 0 &&
    explicitNow <= MAX_CLOCK
  ) {
    return Math.floor(explicitNow);
  }
  const det = getDeterministicStateNow(state);
  return Number.isFinite(det) && det > 0 ? det : Date.now();
}

export function ensureV12C05AttributeGrowthState(state: GameState): Volume12C05AttributeGrowthState {
  const v12 = ensureVolume12State(state);
  if (!v12.c05AttributeGrowth) {
    v12.c05AttributeGrowth = createDefaultV12C05AttributeGrowthState();
  }
  return v12.c05AttributeGrowth;
}

export function isV12C05AttributeLedgerConserved(
  growth: Volume12C05AttributeGrowthState | undefined | null
): boolean {
  if (!growth) return true;
  const { totalEarnedUnits, unallocatedUnits, allocated } = growth;
  if (!allocated) return false;
  const fields = [totalEarnedUnits, unallocatedUnits, allocated.attack, allocated.defense, allocated.health];
  if (fields.some((v) => typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0)) {
    return false;
  }
  const allocPts = allocated.attack + allocated.defense + allocated.health;
  if (!Number.isSafeInteger(allocPts)) return false;
  const allocUnits = allocPts * V12_C05_ATTR_UNITS_PER_POINT;
  if (!Number.isSafeInteger(allocUnits)) return false;
  return totalEarnedUnits === unallocatedUnits + allocUnits;
}

export interface V12C05PrimordialAccessCheck {
  allowed: boolean;
  reasonCode:
    | 'OK'
    | 'MOD_DISABLED'
    | 'NOT_IN_VOLUME12'
    | 'OFFLINE_FORBIDDEN'
    | 'WRITE_LOCKED'
    | 'IN_COMBAT'
    | 'IN_TERMINAL_BATTLE';
  reason?: string;
}

/**
 * WP-E07: 本源塑道在合法进入第十二卷后开放（不要求 P10 / 真结局 / 古地府）。
 * - 前十一卷或未开启模组：拒绝。
 * - 坏结局（corruption_ending）或证据冲突：由 checkGlobalSaveWriteAccess 拒绝（只读）。
 * - 暂封黑暗（seal_darkness）与真结局（shatter_origin）：允许合法领取与分配。
 * - 离线结算中：禁止自动领取与分配。
 * - 战斗中或终局独立战斗态：禁止分配。
 */
export function checkV12C05PrimordialAttributeAccess(
  state: GameState,
  now?: number,
  operationLabel = '本源塑道操作',
  options?: { requireNonCombat?: boolean; allowOfflinePurificationIdle?: boolean }
): V12C05PrimordialAccessCheck {
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      allowed: false,
      reasonCode: 'MOD_DISABLED',
      reason: '未启用【完美遮天】模组，无法使用本源塑道。',
    };
  }
  if (!state.volume12?.enteredAt || state.realmIndex < 29) {
    return {
      allowed: false,
      reasonCode: 'NOT_IN_VOLUME12',
      reason: '需合法进入第十二卷后方可开启【本源塑道】（前十一卷不开放）。',
    };
  }
  if (isV12OfflineSettlementInProgress(state) && !options?.allowOfflinePurificationIdle) {
    return {
      allowed: false,
      reasonCode: 'OFFLINE_FORBIDDEN',
      reason: '离线结算期间禁止自动领取或自动分配本源属性点。',
    };
  }
  const ts = resolveNow(state, now);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, operationLabel);
  if (!writeGate.allowed) {
    return {
      allowed: false,
      reasonCode: 'WRITE_LOCKED',
      reason: writeGate.reason ?? '当前存档处于只读锁定态，禁止修改本源属性。',
    };
  }
  if (options?.requireNonCombat) {
    if (state.activity?.type === 'combat') {
      return {
        allowed: false,
        reasonCode: 'IN_COMBAT',
        reason: '战斗进行中禁止分配本源属性点，请结束战斗后再操作。',
      };
    }
    if (state.volume12?.altarFinalBattle?.active) {
      return {
        allowed: false,
        reasonCode: 'IN_TERMINAL_BATTLE',
        reason: '终局破源独立战斗态进行中禁止分配本源属性点，请撤退或结束终局战斗后再操作。',
      };
    }
  }
  return { allowed: true, reasonCode: 'OK' };
}

export function getV12C05EntitlementSourceLabel(sourceId: string): string {
  const row = VOLUME12_C05_LEDGER_MAP[sourceId];
  if (!row) return sourceId;
  if (row.category === 'main_quest') {
    const mq = VOLUME12_C05_MAIN_QUEST_MAP[row.legacyRef ?? ''];
    return mq?.title ?? mq?.name ?? row.note ?? row.sourceId;
  }
  if (row.category === 'side_quest') {
    const sq = VOLUME12_C05_SIDE_QUEST_MAP[row.legacyRef ?? ''];
    return sq?.title ?? sq?.name ?? row.note ?? row.sourceId;
  }
  if (
    row.category === 'explore_main' ||
    row.category === 'explore_side' ||
    row.category === 'explore_hidden' ||
    row.category === 'explore_repeat' ||
    row.category === 'explore_repeat_cycle'
  ) {
    const nodeId = extractNodeIdFromLedgerRow(row);
    const node = nodeId ? VOLUME12_C05_NODE_MAP[nodeId] : null;
    if (node?.name) {
      return row.category === 'explore_repeat_cycle' ? `${node.name}（重复）` : node.name;
    }
  }
  if (row.category === 'puzzle_stage') {
    return row.note || row.sourceId;
  }
  if (row.category === 'mob_repeat') return '祭坛狂信诡帝（重复击杀）';
  if (row.category === 'boss_first') return '祭坛护法安澜（首杀）';
  if (row.category === 'boss_repeat') return '祭坛护法安澜（再战）';
  if (row.category === 'altar_node_first') return row.note?.split('；')[0] || row.sourceId;
  if (row.category === 'boss_terminal_once') return '高原意识（终局首败）';
  if (row.category === 'terminal_true_ending_tx') return '永久寂灭·真结局联合结算';
  if (row.category === 'ancestor_first' || row.category === 'ancestor_repeat') {
    const ref = row.legacyRef ?? row.sourceId;
    return `${ref}${row.category === 'ancestor_first' ? '（首压）' : '（复生再压）'}`;
  }
  return row.note || row.sourceId;
}

function extractNodeIdFromLedgerRow(row: any): string | null {
  if (typeof row?.legacyRef === 'string' && row.legacyRef.startsWith('node_')) {
    return row.legacyRef;
  }
  if (typeof row?.configRef === 'string' && row.configRef.includes('#node_')) {
    return row.configRef.split('#')[1] ?? null;
  }
  if (typeof row?.sourceId === 'string' && row.sourceId.startsWith('c05_ledger_node_')) {
    return row.sourceId.replace(/^c05_ledger_node_/, '').replace(/_(first|repeat)$/, '');
  }
  return null;
}

function extractPuzzleStageFromLedgerRow(row: any): { puzzleId: string; stage: number } | null {
  if (typeof row?.sourceId !== 'string') return null;
  const m = row.sourceId.match(/^c05_ledger_(puz_v12_c05_k\d+)_s(\d+)$/);
  if (!m) return null;
  return { puzzleId: m[1], stage: Number(m[2]) };
}

export interface V12C05EntitlementAuthenticityResult {
  valid: boolean;
  reasonCode:
    | 'OK'
    | 'RECORD_NOT_FOUND'
    | 'ALREADY_CLAIMED'
    | 'UNKNOWN_SOURCE_ID'
    | 'CATEGORY_NOT_ACTIVATED'
    | 'METADATA_MISMATCH'
    | 'TAMPERED_AMOUNT'
    | 'INVALID_CONFIG_VERSION'
    | 'INVALID_ENTITLEMENT_ID'
    | 'INVALID_TIMESTAMP'
    | 'MISSING_SOURCE_PROOF';
  reason?: string;
  ledgerUnits?: number;
}

/**
 * WP-E03: 领取前来源真实性校验（不信任 UI 传入金额，不凭孤立字段直接放行）。
 */
export function verifyV12C05EntitlementAuthenticity(
  state: GameState,
  entitlementId: string,
  record?: Volume12C05EntitlementRecord
): V12C05EntitlementAuthenticityResult {
  const rec = record ?? state.volume12?.c05?.entitlements?.[entitlementId];
  if (!rec || typeof rec !== 'object') {
    return { valid: false, reasonCode: 'RECORD_NOT_FOUND', reason: '未找到指定待领取权益记录。' };
  }
  if (rec.settlementStatus === 'claimed') {
    return { valid: false, reasonCode: 'ALREADY_CLAIMED', reason: '该权益已完成领取，禁止重复领取。' };
  }
  if (rec.settlementStatus !== 'pending_impl_e') {
    return { valid: false, reasonCode: 'METADATA_MISMATCH', reason: '权益结算状态非法。' };
  }
  const row = typeof rec.sourceId === 'string' ? VOLUME12_C05_LEDGER_MAP[rec.sourceId] : undefined;
  if (!row) {
    return { valid: false, reasonCode: 'UNKNOWN_SOURCE_ID', reason: `未知来源标识：${String(rec.sourceId)}` };
  }
  if (!VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(row.category)) {
    return { valid: false, reasonCode: 'CATEGORY_NOT_ACTIVATED', reason: `来源类别未激活：${row.category}` };
  }
  if (rec.category !== row.category || rec.frequency !== row.frequency) {
    return { valid: false, reasonCode: 'METADATA_MISMATCH', reason: '权益类别或频次与冻结账本不一致。' };
  }
  if (!Number.isSafeInteger(rec.amountUnits) || rec.amountUnits !== row.attrUnits || row.attrUnits <= 0) {
    return {
      valid: false,
      reasonCode: 'TAMPERED_AMOUNT',
      reason: `权益金额与冻结账本不符（记录=${rec.amountUnits}，权威=${row.attrUnits}）。`,
    };
  }
  if (rec.configVersion !== 'c05-frozen-v1') {
    return { valid: false, reasonCode: 'INVALID_CONFIG_VERSION', reason: '权益配置版本非法。' };
  }
  if (typeof rec.eventId !== 'string' || !rec.eventId.trim()) {
    return { valid: false, reasonCode: 'INVALID_ENTITLEMENT_ID', reason: '权益缺少合法事件身份。' };
  }
  const expectedId =
    row.frequency === 'once' ? `ent_${row.sourceId}` : `ent_${row.sourceId}_${rec.eventId}`;
  if (entitlementId !== expectedId || rec.entitlementId !== expectedId) {
    return { valid: false, reasonCode: 'INVALID_ENTITLEMENT_ID', reason: '权益标识与事件身份不匹配。' };
  }
  if (
    typeof rec.createdAt !== 'number' ||
    !Number.isFinite(rec.createdAt) ||
    rec.createdAt < 0 ||
    rec.createdAt > MAX_CLOCK
  ) {
    return { valid: false, reasonCode: 'INVALID_TIMESTAMP', reason: '权益时间戳非法。' };
  }

  // Real production source proof verification by category
  const c05 = state.volume12?.c05;
  const v12 = state.volume12;
  const defeated = state.defeatedBosses ?? [];
  const codexKills = (id: string) => Math.max(0, Math.floor(Number(state.codex?.monsters?.[id]) || 0));

  switch (row.category) {
    case 'explore_main':
    case 'explore_side':
    case 'explore_hidden':
    case 'explore_repeat':
    case 'explore_repeat_cycle': {
      const nodeId = extractNodeIdFromLedgerRow(row);
      const completed =
        Boolean(nodeId) &&
        Boolean(
          c05?.completedNodes?.includes(nodeId!) || state.exploration?.completedNodes?.includes(nodeId!)
        );
      if (!completed) {
        return {
          valid: false,
          reasonCode: 'MISSING_SOURCE_PROOF',
          reason: `缺少探索节点 ${nodeId ?? row.sourceId} 的真实完成证据。`,
        };
      }
      break;
    }
    case 'main_quest': {
      const qId = row.legacyRef;
      const settled = Boolean(qId && c05?.mainQuestsSettled?.[qId]);
      if (!settled) {
        return {
          valid: false,
          reasonCode: 'MISSING_SOURCE_PROOF',
          reason: `缺少主线任务 ${qId ?? row.sourceId} 的真实完成结算证据。`,
        };
      }
      break;
    }
    case 'side_quest': {
      const qId = row.legacyRef;
      const entry = qId ? c05?.sideQuests?.[qId] : undefined;
      if (!entry || (entry.status !== 'completed' && entry.status !== 'claimed')) {
        return {
          valid: false,
          reasonCode: 'MISSING_SOURCE_PROOF',
          reason: `缺少支线任务 ${qId ?? row.sourceId} 的真实完成证据。`,
        };
      }
      break;
    }
    case 'puzzle_stage': {
      const parsed = extractPuzzleStageFromLedgerRow(row);
      const prog = parsed ? c05?.puzzleProgress?.[parsed.puzzleId] : undefined;
      if (!parsed || !prog || !prog.completedStages.includes(parsed.stage)) {
        return {
          valid: false,
          reasonCode: 'MISSING_SOURCE_PROOF',
          reason: `缺少机关谜题 ${row.sourceId} 对应阶段的真实完成证据。`,
        };
      }
      break;
    }
    case 'mob_repeat': {
      const mobId = row.legacyRef || 'v12_mob_altar_zealot_emperor';
      if (codexKills(mobId) < 1 || !rec.eventId.startsWith('kill:')) {
        return {
          valid: false,
          reasonCode: 'MISSING_SOURCE_PROOF',
          reason: `缺少 ${mobId} 的真实击杀事件证据。`,
        };
      }
      break;
    }
    case 'boss_first': {
      const bossId = row.legacyRef || 'v12_boss_anlan_altar_protector';
      if (!defeated.includes(bossId) || codexKills(bossId) < 1) {
        return {
          valid: false,
          reasonCode: 'MISSING_SOURCE_PROOF',
          reason: `缺少护法 ${bossId} 的首次真实击败证据。`,
        };
      }
      break;
    }
    case 'boss_repeat': {
      const bossId = row.legacyRef || 'v12_boss_anlan_altar_protector';
      if (!defeated.includes(bossId) || codexKills(bossId) < 2 || !rec.eventId.startsWith('kill:')) {
        return {
          valid: false,
          reasonCode: 'MISSING_SOURCE_PROOF',
          reason: `缺少护法 ${bossId} 的重复击败事件证据。`,
        };
      }
      break;
    }
    case 'ancestor_first': {
      const ancId = row.legacyRef ?? '';
      const tracker = v12?.ancestorsTracker?.[ancId];
      const hasEvent = (state.v12AncestorVictoryEvents ?? []).some((e) => e.ancestorId === ancId);
      if (
        !ancId ||
        !defeated.includes(ancId) ||
        codexKills(ancId) < 1 ||
        (!hasEvent && (tracker?.suppressedCount ?? 0) < 1)
      ) {
        return {
          valid: false,
          reasonCode: 'MISSING_SOURCE_PROOF',
          reason: `缺少始祖 ${ancId || row.sourceId} 的首次真实压制证据。`,
        };
      }
      break;
    }
    case 'ancestor_repeat': {
      const ancId = row.legacyRef ?? '';
      const rawKillEventId = rec.eventId.startsWith('kill:') ? rec.eventId.slice(5) : '';
      const hasMatchingEvent =
        Boolean(rawKillEventId) &&
        (state.v12AncestorVictoryEvents ?? []).some(
          (e) => e.ancestorId === ancId && e.eventId === rawKillEventId
        );
      if (!ancId || !defeated.includes(ancId) || codexKills(ancId) < 2 || !hasMatchingEvent) {
        return {
          valid: false,
          reasonCode: 'MISSING_SOURCE_PROOF',
          reason: `缺少始祖 ${ancId || row.sourceId} 对应的独立复生再压胜利事件凭证。`,
        };
      }
      break;
    }
    case 'altar_node_first': {
      const idx = ALTAR_SOURCE_INDEX_BY_LEDGER_ID[row.sourceId];
      const battle = v12?.altarFinalBattle;
      const destroyed =
        idx !== undefined &&
        Boolean(
          (battle && Array.isArray(battle.nodeHp) && typeof battle.nodeHp[idx] === 'number' && battle.nodeHp[idx] <= 0) ||
            (battle && Array.isArray(battle.nodesRemaining) && battle.nodesRemaining[idx] === false) ||
            v12?.endingReached === 'shatter_origin'
        );
      if (!destroyed) {
        return {
          valid: false,
          reasonCode: 'MISSING_SOURCE_PROOF',
          reason: `缺少祭柱 ${row.sourceId} 的真实首次摧毁证据。`,
        };
      }
      break;
    }
    case 'boss_terminal_once': {
      const bossId = 'v12_boss_plateau_consciousness';
      const battle = v12?.altarFinalBattle;
      if (
        !defeated.includes(bossId) ||
        codexKills(bossId) < 1 ||
        (!battle?.playerDeliveredFinalShatter && v12?.endingReached !== 'shatter_origin')
      ) {
        return {
          valid: false,
          reasonCode: 'MISSING_SOURCE_PROOF',
          reason: '缺少高原意识终局在线首次击败证据。',
        };
      }
      break;
    }
    case 'terminal_true_ending_tx': {
      if (
        v12?.endingReached !== 'shatter_origin' ||
        v12?.endingLocked !== true ||
        !v12?.altarFinalBattle?.ancestorsTerminated
      ) {
        return {
          valid: false,
          reasonCode: 'MISSING_SOURCE_PROOF',
          reason: '缺少真结局【永久破源】与十祖永久寂灭的原子完成证据。',
        };
      }
      break;
    }
    default:
      return {
        valid: false,
        reasonCode: 'CATEGORY_NOT_ACTIVATED',
        reason: `未知权益类别：${row.category}`,
      };
  }

  return { valid: true, reasonCode: 'OK', ledgerUnits: row.attrUnits };
}

export interface V12C05EntitlementOverviewItem {
  entitlementId: string;
  sourceId: string;
  label: string;
  category: string;
  categoryLabel: string;
  frequency: 'once' | 'repeat';
  eventId: string;
  amountUnits: number;
  amountPoints: number;
  createdAt: number;
  settlementStatus: 'pending_impl_e' | 'claimed';
  claimedAt?: number;
  claimable: boolean;
  invalidReason?: string;
}

export interface V12C05AttributeEntitlementOverview {
  accessible: boolean;
  accessReason?: string;
  pendingCount: number;
  pendingUnits: number;
  pendingPoints: number;
  claimableCount: number;
  claimableUnits: number;
  claimablePoints: number;
  rejectedCount: number;
  claimedCount: number;
  totalEarnedUnits: number;
  totalEarnedPoints: number;
  unallocatedUnits: number;
  allocatablePoints: number;
  remainderUnits: number;
  allocated: {
    attack: number;
    defense: number;
    health: number;
  };
  totalAllocatedPoints: number;
  conserved: boolean;
  respecEnabled: false;
  pendingItems: V12C05EntitlementOverviewItem[];
  claimedItems: V12C05EntitlementOverviewItem[];
  byCategory: Record<string, { pendingCount: number; pendingUnits: number; claimedCount: number; claimedUnits: number }>;
}

export function getV12C05ClaimableAttributeUnits(state: GameState): {
  claimableUnits: number;
  claimablePoints: number;
  claimableCount: number;
  rejectedCount: number;
} {
  const ents = state.volume12?.c05?.entitlements ?? {};
  let claimableUnits = 0;
  let claimableCount = 0;
  let rejectedCount = 0;
  for (const [entId, rec] of Object.entries(ents)) {
    if (!rec || rec.settlementStatus !== 'pending_impl_e') continue;
    const auth = verifyV12C05EntitlementAuthenticity(state, entId, rec);
    if (auth.valid && auth.ledgerUnits && Number.isSafeInteger(claimableUnits + auth.ledgerUnits)) {
      claimableUnits += auth.ledgerUnits;
      claimableCount += 1;
    } else {
      rejectedCount += 1;
    }
  }
  return {
    claimableUnits,
    claimablePoints: claimableUnits / V12_C05_ATTR_UNITS_PER_POINT,
    claimableCount,
    rejectedCount,
  };
}

export function getV12C05AttributeEntitlementOverview(state: GameState): V12C05AttributeEntitlementOverview {
  const access = checkV12C05PrimordialAttributeAccess(state, undefined, '查看本源塑道');
  const ents = state.volume12?.c05?.entitlements ?? {};
  const growth = state.volume12?.c05AttributeGrowth ?? createDefaultV12C05AttributeGrowthState();
  const pendingItems: V12C05EntitlementOverviewItem[] = [];
  const claimedItems: V12C05EntitlementOverviewItem[] = [];
  const byCategory: Record<
    string,
    { pendingCount: number; pendingUnits: number; claimedCount: number; claimedUnits: number }
  > = {};

  let pendingUnits = 0;
  let claimableUnits = 0;
  let claimableCount = 0;
  let rejectedCount = 0;

  const sortedEntries = Object.entries(ents).sort(([, a], [, b]) => {
    const tDiff = (a?.createdAt ?? 0) - (b?.createdAt ?? 0);
    if (tDiff !== 0) return tDiff;
    return String(a?.entitlementId ?? '').localeCompare(String(b?.entitlementId ?? ''));
  });

  for (const [entId, rec] of sortedEntries) {
    if (!rec) continue;
    const cat = rec.category || 'unknown';
    if (!byCategory[cat]) {
      byCategory[cat] = { pendingCount: 0, pendingUnits: 0, claimedCount: 0, claimedUnits: 0 };
    }
    const baseItem = {
      entitlementId: entId,
      sourceId: rec.sourceId,
      label: getV12C05EntitlementSourceLabel(rec.sourceId),
      category: cat,
      categoryLabel: V12_C05_CATEGORY_LABELS[cat] ?? cat,
      frequency: rec.frequency,
      eventId: rec.eventId,
      amountUnits: rec.amountUnits,
      amountPoints: rec.amountUnits / V12_C05_ATTR_UNITS_PER_POINT,
      createdAt: rec.createdAt,
      settlementStatus: rec.settlementStatus,
      ...(rec.claimedAt !== undefined ? { claimedAt: rec.claimedAt } : {}),
    };
    if (rec.settlementStatus === 'claimed') {
      byCategory[cat].claimedCount += 1;
      byCategory[cat].claimedUnits += rec.amountUnits;
      claimedItems.push({ ...baseItem, claimable: false });
    } else if (rec.settlementStatus === 'pending_impl_e') {
      const auth = verifyV12C05EntitlementAuthenticity(state, entId, rec);
      byCategory[cat].pendingCount += 1;
      byCategory[cat].pendingUnits += rec.amountUnits;
      pendingUnits += rec.amountUnits;
      if (auth.valid && auth.ledgerUnits) {
        claimableUnits += auth.ledgerUnits;
        claimableCount += 1;
      } else {
        rejectedCount += 1;
      }
      pendingItems.push({
        ...baseItem,
        claimable: auth.valid,
        ...(auth.valid ? {} : { invalidReason: auth.reason ?? auth.reasonCode }),
      });
    }
  }

  const allocatablePoints = Math.floor(growth.unallocatedUnits / V12_C05_ATTR_UNITS_PER_POINT);
  const remainderUnits = growth.unallocatedUnits % V12_C05_ATTR_UNITS_PER_POINT;
  const totalAllocatedPoints =
    growth.allocated.attack + growth.allocated.defense + growth.allocated.health;

  return {
    accessible: access.allowed,
    ...(access.reason ? { accessReason: access.reason } : {}),
    pendingCount: pendingItems.length,
    pendingUnits,
    pendingPoints: pendingUnits / V12_C05_ATTR_UNITS_PER_POINT,
    claimableCount,
    claimableUnits,
    claimablePoints: claimableUnits / V12_C05_ATTR_UNITS_PER_POINT,
    rejectedCount,
    claimedCount: claimedItems.length,
    totalEarnedUnits: growth.totalEarnedUnits,
    totalEarnedPoints: growth.totalEarnedUnits / V12_C05_ATTR_UNITS_PER_POINT,
    unallocatedUnits: growth.unallocatedUnits,
    allocatablePoints,
    remainderUnits,
    allocated: { ...growth.allocated },
    totalAllocatedPoints,
    conserved: isV12C05AttributeLedgerConserved(growth),
    respecEnabled: V12_C05_RESPEC_ENABLED,
    pendingItems,
    claimedItems,
    byCategory,
  };
}

export interface V12C05ClaimEntitlementsResult {
  ok: boolean;
  claimedCount: number;
  claimedUnits: number;
  claimedPoints: number;
  claimedEntitlementIds: string[];
  rejected: Array<{ entitlementId: string; sourceId: string; reasonCode: string; reason: string }>;
  reasonCode: string;
  message: string;
}

/**
 * WP-E03: 正式权益领取事务（支持单项原子领取与全部确定性领取）。
 * - 金额严格取自冻结账本（VOLUME12_C05_LEDGER_MAP），永不信任 UI 传入金额。
 * - 单项失败零部分写入；全部领取采用确定性顺序并在安全整数边界内原子提交合法项，同时记录拒绝原因。
 */
export function claimV12C05AttributeEntitlements(
  state: GameState,
  options?: { entitlementId?: string; now?: number }
): V12C05ClaimEntitlementsResult {
  const ts = resolveNow(state, options?.now);
  const access = checkV12C05PrimordialAttributeAccess(state, ts, '领取本源属性权益');
  if (!access.allowed) {
    return {
      ok: false,
      claimedCount: 0,
      claimedUnits: 0,
      claimedPoints: 0,
      claimedEntitlementIds: [],
      rejected: [],
      reasonCode: access.reasonCode,
      message: access.reason ?? '当前状态不允许领取本源属性权益。',
    };
  }

  const c05 = ensureV12C05State(state);
  const growth = ensureV12C05AttributeGrowthState(state);
  if (!isV12C05AttributeLedgerConserved(growth)) {
    return {
      ok: false,
      claimedCount: 0,
      claimedUnits: 0,
      claimedPoints: 0,
      claimedEntitlementIds: [],
      rejected: [],
      reasonCode: 'LEDGER_CONSERVATION_BROKEN',
      message: '本源属性账本守恒校验未通过，已拒绝领取以防数据异常。',
    };
  }

  // Single-item atomic claim
  if (options?.entitlementId !== undefined) {
    const entId = typeof options.entitlementId === 'string' ? options.entitlementId.trim() : '';
    if (!entId) {
      return {
        ok: false,
        claimedCount: 0,
        claimedUnits: 0,
        claimedPoints: 0,
        claimedEntitlementIds: [],
        rejected: [{ entitlementId: '', sourceId: '', reasonCode: 'INVALID_ENTITLEMENT_ID', reason: '权益标识为空。' }],
        reasonCode: 'INVALID_ENTITLEMENT_ID',
        message: '权益标识无效，未发生写入。',
      };
    }
    const rec = c05.entitlements[entId];
    const auth = verifyV12C05EntitlementAuthenticity(state, entId, rec);
    if (!auth.valid || !auth.ledgerUnits || !rec) {
      return {
        ok: false,
        claimedCount: 0,
        claimedUnits: 0,
        claimedPoints: 0,
        claimedEntitlementIds: [],
        rejected: [
          {
            entitlementId: entId,
            sourceId: rec?.sourceId ?? '',
            reasonCode: auth.reasonCode,
            reason: auth.reason ?? '权益真实性校验失败。',
          },
        ],
        reasonCode: auth.reasonCode,
        message: auth.reason ?? '权益真实性校验失败，未发生写入。',
      };
    }
    if (growth.claimedEntitlementIds.includes(entId)) {
      return {
        ok: false,
        claimedCount: 0,
        claimedUnits: 0,
        claimedPoints: 0,
        claimedEntitlementIds: [],
        rejected: [{ entitlementId: entId, sourceId: rec.sourceId, reasonCode: 'ALREADY_CLAIMED', reason: '该权益已领取。' }],
        reasonCode: 'ALREADY_CLAIMED',
        message: '该权益已完成领取，禁止重复领取。',
      };
    }
    const addUnits = auth.ledgerUnits;
    const nextTotal = growth.totalEarnedUnits + addUnits;
    const nextUnalloc = growth.unallocatedUnits + addUnits;
    if (!Number.isSafeInteger(nextTotal) || !Number.isSafeInteger(nextUnalloc)) {
      return {
        ok: false,
        claimedCount: 0,
        claimedUnits: 0,
        claimedPoints: 0,
        claimedEntitlementIds: [],
        rejected: [
          {
            entitlementId: entId,
            sourceId: rec.sourceId,
            reasonCode: 'SAFE_INTEGER_OVERFLOW',
            reason: '安全整数余额容量不足，已保留待领取权益。',
          },
        ],
        reasonCode: 'SAFE_INTEGER_OVERFLOW',
        message: '安全整数余额容量不足，已拒绝本次领取并保留待领取权益。',
      };
    }

    // Atomic commit
    rec.settlementStatus = 'claimed';
    rec.claimedAt = ts;
    growth.totalEarnedUnits = nextTotal;
    growth.unallocatedUnits = nextUnalloc;
    growth.claimedEntitlementIds.push(entId);

    const pts = addUnits / V12_C05_ATTR_UNITS_PER_POINT;
    return {
      ok: true,
      claimedCount: 1,
      claimedUnits: addUnits,
      claimedPoints: pts,
      claimedEntitlementIds: [entId],
      rejected: [],
      reasonCode: 'CLAIMED',
      message: `已领取【${getV12C05EntitlementSourceLabel(rec.sourceId)}】：+${pts} 本源属性点（${addUnits} 内部单位）。`,
    };
  }

  // Claim-all deterministic transaction
  const pendingEntries = Object.entries(c05.entitlements)
    .filter(([, rec]) => rec && rec.settlementStatus === 'pending_impl_e')
    .sort(([, a], [, b]) => {
      const tDiff = (a.createdAt ?? 0) - (b.createdAt ?? 0);
      if (tDiff !== 0) return tDiff;
      return a.entitlementId.localeCompare(b.entitlementId);
    });

  if (pendingEntries.length === 0) {
    return {
      ok: false,
      claimedCount: 0,
      claimedUnits: 0,
      claimedPoints: 0,
      claimedEntitlementIds: [],
      rejected: [],
      reasonCode: 'NO_PENDING_ENTITLEMENTS',
      message: '当前没有待领取的本源属性权益。',
    };
  }

  const toClaim: Array<{ entId: string; rec: Volume12C05EntitlementRecord; units: number }> = [];
  const rejected: Array<{ entitlementId: string; sourceId: string; reasonCode: string; reason: string }> = [];
  let runningTotal = growth.totalEarnedUnits;
  let runningUnalloc = growth.unallocatedUnits;

  for (const [entId, rec] of pendingEntries) {
    if (growth.claimedEntitlementIds.includes(entId)) {
      rejected.push({
        entitlementId: entId,
        sourceId: rec.sourceId,
        reasonCode: 'ALREADY_CLAIMED',
        reason: '该权益已在已领取列表中。',
      });
      continue;
    }
    const auth = verifyV12C05EntitlementAuthenticity(state, entId, rec);
    if (!auth.valid || !auth.ledgerUnits) {
      rejected.push({
        entitlementId: entId,
        sourceId: rec.sourceId,
        reasonCode: auth.reasonCode,
        reason: auth.reason ?? '权益真实性校验失败。',
      });
      continue;
    }
    const nextTotal = runningTotal + auth.ledgerUnits;
    const nextUnalloc = runningUnalloc + auth.ledgerUnits;
    if (!Number.isSafeInteger(nextTotal) || !Number.isSafeInteger(nextUnalloc)) {
      rejected.push({
        entitlementId: entId,
        sourceId: rec.sourceId,
        reasonCode: 'SAFE_INTEGER_OVERFLOW',
        reason: '安全整数余额容量不足，已保留待领取权益。',
      });
      continue;
    }
    runningTotal = nextTotal;
    runningUnalloc = nextUnalloc;
    toClaim.push({ entId, rec, units: auth.ledgerUnits });
  }

  if (toClaim.length === 0) {
    return {
      ok: false,
      claimedCount: 0,
      claimedUnits: 0,
      claimedPoints: 0,
      claimedEntitlementIds: [],
      rejected,
      reasonCode: rejected[0]?.reasonCode ?? 'NO_CLAIMABLE_ENTITLEMENTS',
      message: `无可领取的合法本源属性权益（拒绝 ${rejected.length} 项）。`,
    };
  }

  let totalClaimedUnits = 0;
  const claimedIds: string[] = [];
  for (const item of toClaim) {
    item.rec.settlementStatus = 'claimed';
    item.rec.claimedAt = ts;
    growth.claimedEntitlementIds.push(item.entId);
    totalClaimedUnits += item.units;
    claimedIds.push(item.entId);
  }
  growth.totalEarnedUnits = runningTotal;
  growth.unallocatedUnits = runningUnalloc;

  const claimedPoints = totalClaimedUnits / V12_C05_ATTR_UNITS_PER_POINT;
  return {
    ok: true,
    claimedCount: toClaim.length,
    claimedUnits: totalClaimedUnits,
    claimedPoints,
    claimedEntitlementIds: claimedIds,
    rejected,
    reasonCode: rejected.length > 0 ? 'CLAIMED_PARTIAL_REJECTED' : 'CLAIMED_ALL',
    message:
      rejected.length > 0
        ? `已领取 ${toClaim.length} 项合法本源属性权益：+${claimedPoints} 点（${totalClaimedUnits} 内部单位）；另有 ${rejected.length} 项未通过校验已保留/拒绝。`
        : `已全部领取 ${toClaim.length} 项本源属性权益：+${claimedPoints} 点（${totalClaimedUnits} 内部单位）。`,
  };
}

export function getV12C05FrozenLedgerSummary() {
  let onceRows = 0;
  let repeatRows = 0;
  let onceUnits = 0;
  for (const r of VOLUME12_C05_LEDGER as any[]) {
    if (r.frequency === 'once') {
      onceRows += 1;
      onceUnits += r.attrUnits;
    } else if (r.frequency === 'repeat') {
      repeatRows += 1;
    }
  }
  return {
    totalRows: VOLUME12_C05_LEDGER.length,
    onceRows,
    repeatRows,
    onceUnits,
    oncePoints: onceUnits / V12_C05_ATTR_UNITS_PER_POINT,
  };
}

// ------------------------------------------------------------------ WP-E04 / WP-E06 / WP-E10: Allocation & Preview

const VALID_DIRECTION_SET: ReadonlySet<string> = new Set(V12_C05_ATTR_DIRECTIONS);

function computeAllocationPreviewVersion(state: GameState): string {
  const g = state.volume12?.c05AttributeGrowth ?? createDefaultV12C05AttributeGrowthState();
  return [
    g.totalEarnedUnits,
    g.unallocatedUnits,
    g.allocated.attack,
    g.allocated.defense,
    g.allocated.health,
    state.realmIndex,
    state.volume12?.endingReached ?? 'none',
  ].join(':');
}

function validateDirection(direction: unknown): direction is Volume12C05AttributeDirection {
  return typeof direction === 'string' && VALID_DIRECTION_SET.has(direction);
}

export interface V12C05AllocationEligibilityResult {
  eligible: boolean;
  reasonCode: string;
  reason?: string;
  unallocatedUnits: number;
  allocatablePoints: number;
  remainderUnits: number;
  allocated: { attack: number; defense: number; health: number };
  totalEarnedUnits: number;
  conserved: boolean;
  respecEnabled: false;
  previewVersion: string;
}

export function getV12C05AttributeAllocationEligibility(
  state: GameState,
  now?: number
): V12C05AllocationEligibilityResult {
  const growth = state.volume12?.c05AttributeGrowth ?? createDefaultV12C05AttributeGrowthState();
  const conserved = isV12C05AttributeLedgerConserved(growth);
  const allocatablePoints = conserved
    ? Math.floor(growth.unallocatedUnits / V12_C05_ATTR_UNITS_PER_POINT)
    : 0;
  const remainderUnits = conserved
    ? growth.unallocatedUnits % V12_C05_ATTR_UNITS_PER_POINT
    : 0;
  const previewVersion = computeAllocationPreviewVersion(state);

  const access = checkV12C05PrimordialAttributeAccess(state, now, '分配本源属性点', {
    requireNonCombat: true,
  });
  if (!access.allowed) {
    return {
      eligible: false,
      reasonCode: access.reasonCode,
      reason: access.reason,
      unallocatedUnits: growth.unallocatedUnits,
      allocatablePoints,
      remainderUnits,
      allocated: { ...growth.allocated },
      totalEarnedUnits: growth.totalEarnedUnits,
      conserved,
      respecEnabled: V12_C05_RESPEC_ENABLED,
      previewVersion,
    };
  }
  if (!conserved) {
    return {
      eligible: false,
      reasonCode: 'LEDGER_CONSERVATION_BROKEN',
      reason: '本源属性账本守恒异常，已拒绝分配。',
      unallocatedUnits: growth.unallocatedUnits,
      allocatablePoints: 0,
      remainderUnits: 0,
      allocated: { ...growth.allocated },
      totalEarnedUnits: growth.totalEarnedUnits,
      conserved: false,
      respecEnabled: V12_C05_RESPEC_ENABLED,
      previewVersion,
    };
  }
  if (allocatablePoints <= 0) {
    return {
      eligible: false,
      reasonCode: 'INSUFFICIENT_BALANCE',
      reason:
        remainderUnits > 0
          ? `当前剩余 ${remainderUnits} 内部单位（${remainderUnits / 10} 点），不足 1 完整本源属性点（10 单位），无法分配。`
          : '当前无可用完整本源属性点。',
      unallocatedUnits: growth.unallocatedUnits,
      allocatablePoints: 0,
      remainderUnits,
      allocated: { ...growth.allocated },
      totalEarnedUnits: growth.totalEarnedUnits,
      conserved: true,
      respecEnabled: V12_C05_RESPEC_ENABLED,
      previewVersion,
    };
  }
  return {
    eligible: true,
    reasonCode: 'OK',
    unallocatedUnits: growth.unallocatedUnits,
    allocatablePoints,
    remainderUnits,
    allocated: { ...growth.allocated },
    totalEarnedUnits: growth.totalEarnedUnits,
    conserved: true,
    respecEnabled: V12_C05_RESPEC_ENABLED,
    previewVersion,
  };
}

export interface V12C05AllocationPreviewRequest {
  direction: Volume12C05AttributeDirection;
  mode?: 'points' | 'all';
  points?: number;
}

export interface V12C05AllocationPreviewResult {
  ok: boolean;
  reasonCode: string;
  reason?: string;
  direction: Volume12C05AttributeDirection | null;
  points: number;
  unitsCost: number;
  remainingUnits: number;
  remainingPoints: number;
  remainderUnits: number;
  currentStats: { atk: number; def: number; maxHp: number };
  previewStats: { atk: number; def: number; maxHp: number };
  delta: { atk: number; def: number; maxHp: number };
  expectedDelta: { atk: number; def: number; maxHp: number };
  previewVersion: string;
}

function resolveRequestedPoints(
  unallocatedUnits: number,
  mode: 'points' | 'all' | undefined,
  rawPoints: unknown
): { ok: true; points: number; unitsCost: number } | { ok: false; reasonCode: string; reason: string } {
  if (mode === 'all') {
    const pts = Math.floor(unallocatedUnits / V12_C05_ATTR_UNITS_PER_POINT);
    if (!Number.isSafeInteger(pts) || pts <= 0) {
      return { ok: false, reasonCode: 'INSUFFICIENT_BALANCE', reason: '当前可分配完整点数不足 1 点。' };
    }
    const cost = pts * V12_C05_ATTR_UNITS_PER_POINT;
    if (!Number.isSafeInteger(cost) || cost > unallocatedUnits) {
      return { ok: false, reasonCode: 'SAFE_INTEGER_OVERFLOW', reason: '全部分配单位计算超出安全整数范围。' };
    }
    return { ok: true, points: pts, unitsCost: cost };
  }
  if (typeof rawPoints !== 'number' || !Number.isFinite(rawPoints)) {
    return { ok: false, reasonCode: 'INVALID_POINTS', reason: '分配点数必须为有限正整数。' };
  }
  if (!Number.isInteger(rawPoints) || rawPoints <= 0) {
    return { ok: false, reasonCode: 'INVALID_POINTS', reason: '分配点数必须为大于 0 的整数（禁止负数或小数）。' };
  }
  if (!Number.isSafeInteger(rawPoints)) {
    return { ok: false, reasonCode: 'SAFE_INTEGER_OVERFLOW', reason: '分配点数超出安全整数范围。' };
  }
  const unitsCost = rawPoints * V12_C05_ATTR_UNITS_PER_POINT;
  if (!Number.isSafeInteger(unitsCost)) {
    return { ok: false, reasonCode: 'SAFE_INTEGER_OVERFLOW', reason: '分配消耗单位超出安全整数范围。' };
  }
  if (unallocatedUnits < unitsCost) {
    return {
      ok: false,
      reasonCode: 'INSUFFICIENT_BALANCE',
      reason: `未分配余额不足：需要 ${unitsCost} 内部单位（${rawPoints} 点），当前仅有 ${unallocatedUnits} 内部单位（${Math.floor(unallocatedUnits / 10)} 完整点）。`,
    };
  }
  return { ok: true, points: rawPoints, unitsCost };
}

/**
 * WP-E10: 纯计算预览，严格基于真实生产 computeDerivedStats，绝不修改原状态。
 */
export function getV12C05AttributeAllocationPreview(
  state: GameState,
  request: V12C05AllocationPreviewRequest
): V12C05AllocationPreviewResult {
  const curDerived = computeDerivedStats(state);
  const currentStats = { atk: curDerived.atk, def: curDerived.def, maxHp: curDerived.maxHp };
  const growth = state.volume12?.c05AttributeGrowth ?? createDefaultV12C05AttributeGrowthState();
  const previewVersion = computeAllocationPreviewVersion(state);
  const fail = (reasonCode: string, reason: string): V12C05AllocationPreviewResult => ({
    ok: false,
    reasonCode,
    reason,
    direction: validateDirection(request?.direction) ? request.direction : null,
    points: 0,
    unitsCost: 0,
    remainingUnits: growth.unallocatedUnits,
    remainingPoints: Math.floor(growth.unallocatedUnits / V12_C05_ATTR_UNITS_PER_POINT),
    remainderUnits: growth.unallocatedUnits % V12_C05_ATTR_UNITS_PER_POINT,
    currentStats,
    previewStats: { ...currentStats },
    delta: { atk: 0, def: 0, maxHp: 0 },
    expectedDelta: { atk: 0, def: 0, maxHp: 0 },
    previewVersion,
  });

  if (!request || !validateDirection(request.direction)) {
    return fail('UNKNOWN_DIRECTION', '未知本源属性方向（仅支持 attack / defense / health）。');
  }
  if (!isV12C05AttributeLedgerConserved(growth)) {
    return fail('LEDGER_CONSERVATION_BROKEN', '本源属性账本守恒校验未通过。');
  }
  const resolved = resolveRequestedPoints(growth.unallocatedUnits, request.mode, request.points);
  if (!resolved.ok) {
    return fail(resolved.reasonCode, resolved.reason);
  }

  const nextAllocatedCount = growth.allocated[request.direction] + resolved.points;
  const nextUnallocated = growth.unallocatedUnits - resolved.unitsCost;
  const nextBonusVal = nextAllocatedCount * V12_C05_ATTR_VALUES[request.direction];
  if (
    !Number.isSafeInteger(nextAllocatedCount) ||
    !Number.isSafeInteger(nextUnallocated) ||
    nextUnallocated < 0 ||
    !Number.isFinite(nextBonusVal)
  ) {
    return fail('SAFE_INTEGER_OVERFLOW', '分配后点数或属性值超出安全计算范围。');
  }

  // Construct read-only shadow state for authoritative computeDerivedStats
  const shadowGrowth: Volume12C05AttributeGrowthState = {
    totalEarnedUnits: growth.totalEarnedUnits,
    unallocatedUnits: nextUnallocated,
    allocated: {
      ...growth.allocated,
      [request.direction]: nextAllocatedCount,
    },
    claimedEntitlementIds: growth.claimedEntitlementIds,
    processedAllocationOpIds: growth.processedAllocationOpIds,
    allocations: growth.allocations,
  };
  const shadowState: GameState = {
    ...state,
    volume12: state.volume12
      ? {
          ...state.volume12,
          c05AttributeGrowth: shadowGrowth,
        }
      : state.volume12,
  };
  const nextDerived = computeDerivedStats(shadowState);
  const previewStats = { atk: nextDerived.atk, def: nextDerived.def, maxHp: nextDerived.maxHp };
  const expectedDelta = {
    atk: request.direction === 'attack' ? resolved.points * V12_C05_ATTR_VALUES.attack : 0,
    def: request.direction === 'defense' ? resolved.points * V12_C05_ATTR_VALUES.defense : 0,
    maxHp: request.direction === 'health' ? resolved.points * V12_C05_ATTR_VALUES.health : 0,
  };

  return {
    ok: true,
    reasonCode: 'OK',
    direction: request.direction,
    points: resolved.points,
    unitsCost: resolved.unitsCost,
    remainingUnits: nextUnallocated,
    remainingPoints: Math.floor(nextUnallocated / V12_C05_ATTR_UNITS_PER_POINT),
    remainderUnits: nextUnallocated % V12_C05_ATTR_UNITS_PER_POINT,
    currentStats,
    previewStats,
    delta: {
      atk: previewStats.atk - currentStats.atk,
      def: previewStats.def - currentStats.def,
      maxHp: previewStats.maxHp - currentStats.maxHp,
    },
    expectedDelta,
    previewVersion,
  };
}

export interface V12C05AllocationExecuteRequest {
  direction: Volume12C05AttributeDirection;
  mode?: 'points' | 'all';
  points?: number;
  operationId?: string;
  expectedPreviewVersion?: string;
  now?: number;
}

export interface V12C05AllocationExecuteResult {
  ok: boolean;
  idempotentReplay: boolean;
  previewStaleRecomputed: boolean;
  direction: Volume12C05AttributeDirection | null;
  pointsAllocated: number;
  unitsSpent: number;
  remainingUnits: number;
  remainingPoints: number;
  remainderUnits: number;
  newStats: { atk: number; def: number; maxHp: number };
  reasonCode: string;
  message: string;
}

/**
 * WP-E04 & WP-E06: 正式原子本源属性分配事务。
 * - 不开放洗点，不自动缩减请求数量，支持 operationId 幂等防重放。
 * - 生命上限提升时保持 currentHp 绝对值不变（不凭空回血、不非法复活、不超过新 maxHp）。
 */
export function executeV12C05AttributeAllocation(
  state: GameState,
  request: V12C05AllocationExecuteRequest
): V12C05AllocationExecuteResult {
  const ts = resolveNow(state, request?.now);
  const curStatsObj = computeDerivedStats(state);
  const currentStats = { atk: curStatsObj.atk, def: curStatsObj.def, maxHp: curStatsObj.maxHp };
  const existingGrowth = state.volume12?.c05AttributeGrowth ?? createDefaultV12C05AttributeGrowthState();

  const fail = (reasonCode: string, message: string): V12C05AllocationExecuteResult => ({
    ok: false,
    idempotentReplay: false,
    previewStaleRecomputed: false,
    direction: validateDirection(request?.direction) ? request.direction : null,
    pointsAllocated: 0,
    unitsSpent: 0,
    remainingUnits: existingGrowth.unallocatedUnits,
    remainingPoints: Math.floor(existingGrowth.unallocatedUnits / V12_C05_ATTR_UNITS_PER_POINT),
    remainderUnits: existingGrowth.unallocatedUnits % V12_C05_ATTR_UNITS_PER_POINT,
    newStats: currentStats,
    reasonCode,
    message,
  });

  // 1. Validate access, global write gate, non-combat, non-terminal-battle, non-offline
  const access = checkV12C05PrimordialAttributeAccess(state, ts, '分配本源属性点', {
    requireNonCombat: true,
  });
  if (!access.allowed) {
    return fail(access.reasonCode, access.reason ?? '当前状态不允许分配本源属性点。');
  }

  // 2. Validate direction
  if (!request || !validateDirection(request.direction)) {
    return fail('UNKNOWN_DIRECTION', '未知本源属性方向（仅支持 attack / defense / health）。');
  }

  // 3. Validate operationId if provided
  let normalizedOpId: string | null = null;
  if (request.operationId !== undefined) {
    if (
      typeof request.operationId !== 'string' ||
      request.operationId.trim().length === 0 ||
      request.operationId.length > 128 ||
      /[\x00-\x1f\x7f]/.test(request.operationId)
    ) {
      return fail('INVALID_OPERATION_ID', '分配操作标识（operationId）非法，已拒绝执行。');
    }
    normalizedOpId = request.operationId.trim();
  }

  const growth = ensureV12C05AttributeGrowthState(state);

  // 4. Idempotent replay check
  if (normalizedOpId && growth.processedAllocationOpIds.includes(normalizedOpId)) {
    return {
      ok: true,
      idempotentReplay: true,
      previewStaleRecomputed: false,
      direction: request.direction,
      pointsAllocated: 0,
      unitsSpent: 0,
      remainingUnits: growth.unallocatedUnits,
      remainingPoints: Math.floor(growth.unallocatedUnits / V12_C05_ATTR_UNITS_PER_POINT),
      remainderUnits: growth.unallocatedUnits % V12_C05_ATTR_UNITS_PER_POINT,
      newStats: currentStats,
      reasonCode: 'IDEMPOTENT_REPLAY',
      message: '该本源属性分配操作已执行（幂等防重放，未重复扣除余额）。',
    };
  }

  // 5. Verify ledger conservation before mutating
  if (!isV12C05AttributeLedgerConserved(growth)) {
    return fail('LEDGER_CONSERVATION_BROKEN', '本源属性账本守恒校验未通过，已拒绝分配。');
  }

  // 6. Detect stale preview and recompute authoritative cost from live state
  const currentVersion = computeAllocationPreviewVersion(state);
  const previewStaleRecomputed = Boolean(
    request.expectedPreviewVersion && request.expectedPreviewVersion !== currentVersion
  );

  const resolved = resolveRequestedPoints(growth.unallocatedUnits, request.mode, request.points);
  if (!resolved.ok) {
    return fail(resolved.reasonCode, resolved.reason);
  }

  const nextAllocated = {
    ...growth.allocated,
    [request.direction]: growth.allocated[request.direction] + resolved.points,
  };
  const nextUnallocated = growth.unallocatedUnits - resolved.unitsCost;
  const totalAllocPts = nextAllocated.attack + nextAllocated.defense + nextAllocated.health;
  const totalAllocUnits = totalAllocPts * V12_C05_ATTR_UNITS_PER_POINT;
  const nextBonusVal = nextAllocated[request.direction] * V12_C05_ATTR_VALUES[request.direction];

  if (
    !Number.isSafeInteger(nextAllocated[request.direction]) ||
    !Number.isSafeInteger(nextUnallocated) ||
    nextUnallocated < 0 ||
    !Number.isSafeInteger(totalAllocPts) ||
    !Number.isSafeInteger(totalAllocUnits) ||
    !Number.isFinite(nextBonusVal) ||
    growth.totalEarnedUnits !== nextUnallocated + totalAllocUnits
  ) {
    return fail('CONSERVATION_OR_OVERFLOW_REJECTED', '分配后账本守恒或安全整数校验未通过，已回滚。');
  }

  // 7. Atomic commit
  const effectiveOpId =
    normalizedOpId ??
    `alloc_${ts}_${request.direction}_${resolved.points}_${growth.allocations.length + 1}`;
  growth.unallocatedUnits = nextUnallocated;
  growth.allocated = nextAllocated;
  if (normalizedOpId) {
    growth.processedAllocationOpIds.push(normalizedOpId);
  }
  growth.allocations.push({
    operationId: effectiveOpId,
    direction: request.direction,
    points: resolved.points,
    unitsSpent: resolved.unitsCost,
    allocatedAt: ts,
  });

  // 8. WP-E06: Recompute authoritative stats; preserve currentHp absolute value (never heal / never revive / clamp to maxHp)
  const afterDerived = computeDerivedStats(state);
  if (Number.isFinite(state.currentHp) && state.currentHp > afterDerived.maxHp) {
    state.currentHp = afterDerived.maxHp;
  }

  const meta = V12_C05_ATTR_DIRECTION_META[request.direction];
  return {
    ok: true,
    idempotentReplay: false,
    previewStaleRecomputed,
    direction: request.direction,
    pointsAllocated: resolved.points,
    unitsSpent: resolved.unitsCost,
    remainingUnits: growth.unallocatedUnits,
    remainingPoints: Math.floor(growth.unallocatedUnits / V12_C05_ATTR_UNITS_PER_POINT),
    remainderUnits: growth.unallocatedUnits % V12_C05_ATTR_UNITS_PER_POINT,
    newStats: {
      atk: afterDerived.atk,
      def: afterDerived.def,
      maxHp: afterDerived.maxHp,
    },
    reasonCode: 'ALLOCATED',
    message: `已完成【${meta.label}】永久分配：+${resolved.points} 点（消耗 ${resolved.unitsCost} 内部单位，剩余 ${growth.unallocatedUnits} 内部单位）。`,
  };
}

// ============================================================================
// Stage XII-CONTENT-06-IMPL-A (WP-A14 / C06-I0-A03):
// Single unified primordial attribute ledger credit for verified C06 rewards.
// - Reuses `state.volume12.c05AttributeGrowth` (ZERO second balance/currency).
// - Preserves exact integer conservation: totalEarnedUnits === unallocatedUnits + allocated * 10.
// - Enforces atomic idempotency via `growth.claimedEntitlementIds`.
// ============================================================================

export interface V12C06UnifiedRewardCreditResult {
  ok: boolean;
  creditedUnits: number;
  creditedPoints: number;
  txKey: string;
  reasonCode:
    | 'CREDITED'
    | 'ALREADY_CLAIMED'
    | 'INVALID_UNITS'
    | 'INVALID_TX_KEY'
    | 'LEDGER_CONSERVATION_BROKEN'
    | 'OVERFLOW_GUARD'
    | V12C05PrimordialAccessCheck['reasonCode'];
  message: string;
}

export function creditV12C06UnifiedPrimordialRewardUnits(
  state: GameState,
  params: {
    txKey: string;
    sourceId: string;
    units: number;
    isOnce: boolean;
    now?: number;
    allowOfflinePurificationIdle?: boolean;
  }
): V12C06UnifiedRewardCreditResult {
  const txKey = typeof params.txKey === 'string' ? params.txKey.trim() : '';
  if (!txKey) {
    return {
      ok: false,
      creditedUnits: 0,
      creditedPoints: 0,
      txKey: '',
      reasonCode: 'INVALID_TX_KEY',
      message: 'C06 奖励事务键为空，已拒绝入账。',
    };
  }
  if (!Number.isSafeInteger(params.units) || params.units <= 0) {
    return {
      ok: false,
      creditedUnits: 0,
      creditedPoints: 0,
      txKey,
      reasonCode: 'INVALID_UNITS',
      message: `C06 奖励内部单位非法（${String(params.units)}），已拒绝入账。`,
    };
  }

  const ts = resolveNow(state, params.now);
  const access = checkV12C05PrimordialAttributeAccess(state, ts, '结算 C06 本源属性奖励', {
    allowOfflinePurificationIdle: Boolean(
      params.allowOfflinePurificationIdle && !params.isOnce && txKey.startsWith('c06_idle:')
    ),
  });
  if (!access.allowed) {
    return {
      ok: false,
      creditedUnits: 0,
      creditedPoints: 0,
      txKey,
      reasonCode: access.reasonCode,
      message: access.reason ?? '当前状态不允许结算本源属性奖励。',
    };
  }

  const growth = ensureV12C05AttributeGrowthState(state);
  if (!isV12C05AttributeLedgerConserved(growth)) {
    return {
      ok: false,
      creditedUnits: 0,
      creditedPoints: 0,
      txKey,
      reasonCode: 'LEDGER_CONSERVATION_BROKEN',
      message: '本源属性统一账本守恒校验未通过，已拒绝 C06 奖励入账。',
    };
  }

  if (growth.claimedEntitlementIds.includes(txKey)) {
    return {
      ok: false,
      creditedUnits: 0,
      creditedPoints: 0,
      txKey,
      reasonCode: 'ALREADY_CLAIMED',
      message: `事务 ${txKey} 已入账，禁止重复领取。`,
    };
  }

  const nextTotal = growth.totalEarnedUnits + params.units;
  const nextUnallocated = growth.unallocatedUnits + params.units;
  if (!Number.isSafeInteger(nextTotal) || !Number.isSafeInteger(nextUnallocated)) {
    return {
      ok: false,
      creditedUnits: 0,
      creditedPoints: 0,
      txKey,
      reasonCode: 'OVERFLOW_GUARD',
      message: '本源属性单位超出安全整数上限，已回滚。',
    };
  }

  growth.totalEarnedUnits = nextTotal;
  growth.unallocatedUnits = nextUnallocated;
  growth.claimedEntitlementIds.push(txKey);

  // Synchronize controlled projection `c06.claimedC06OnceRewardIds` atomically
  if (params.isOnce && state.volume12?.c06) {
    if (!state.volume12.c06.claimedC06OnceRewardIds.includes(params.sourceId)) {
      state.volume12.c06.claimedC06OnceRewardIds.push(params.sourceId);
    }
  }

  return {
    ok: true,
    creditedUnits: params.units,
    creditedPoints: params.units / V12_C05_ATTR_UNITS_PER_POINT,
    txKey,
    reasonCode: 'CREDITED',
    message: `已原子入账本源属性 +${params.units / V12_C05_ATTR_UNITS_PER_POINT} 点（${params.units} 内部单位）。`,
  };
}
