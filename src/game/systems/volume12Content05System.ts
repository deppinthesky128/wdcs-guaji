// CONTENT-05 IMPL-A system: 66-node exploration registry, 3-layer main quest progress,
// 10 side quests + 10 collection relics, 10 puzzles / 41 stages, 12 hidden events,
// 8 repeatable nodes and pending 本源属性点 entitlements (no allocation ledger in IMPL-A).
import {
  checkGlobalSaveWriteAccess,
  checkV12OperationAuthority,
  ensureVolume12State,
  evaluateV12AuthorityTierEvidence,
  extractV12AuthorityEvidenceFromState,
  getDeterministicStateNow,
  getV12C05WorldSealReadiness,
  isV12OfflineSettlementInProgress,
} from './volume12System';
import { addItemToInventory } from './inventorySystem';
import { isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import {
  VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES,
  createDefaultV12C05State,
  getV12C05ActivationStageForCategory,
} from './volume12Content05State';
import {
  VOLUME12_C05_ENDINGS,
  VOLUME12_C05_HIDDEN_EVENT_BY_NODE_MAP,
  VOLUME12_C05_HIDDEN_EVENTS,
  VOLUME12_C05_LEDGER,
  VOLUME12_C05_LEDGER_MAP,
  VOLUME12_C05_MAIN_QUESTS,
  VOLUME12_C05_MAIN_QUEST_MAP,
  VOLUME12_C05_NODES,
  VOLUME12_C05_NODE_MAP,
  VOLUME12_C05_PREP_ENTRIES,
  VOLUME12_C05_PUZZLES,
  VOLUME12_C05_PUZZLE_MAP,
  VOLUME12_C05_RELICS,
  VOLUME12_C05_RELIC_MAP,
  VOLUME12_C05_REPEAT_NODES,
  VOLUME12_C05_REPEAT_NODE_MAP,
  VOLUME12_C05_SIDE_QUESTS,
  VOLUME12_C05_SIDE_QUEST_MAP,
  VOLUME12_C05_TOTALS,
} from '../data/volume12Content05Data';
import type {
  ExplorationNodeDefinition,
  GameState,
  PuzzleDefinition,
  Volume12C05ActivationStage,
  Volume12C05EntitlementRecord,
  Volume12C05SideQuestEntry,
  Volume12C05State,
} from '../types';

export {
  VOLUME12_C05_ENDINGS,
  VOLUME12_C05_HIDDEN_EVENTS,
  VOLUME12_C05_LEDGER,
  VOLUME12_C05_LEDGER_MAP,
  VOLUME12_C05_MAIN_QUESTS,
  VOLUME12_C05_MAIN_QUEST_MAP,
  VOLUME12_C05_NODES,
  VOLUME12_C05_NODE_MAP,
  VOLUME12_C05_PREP_ENTRIES,
  VOLUME12_C05_PUZZLES,
  VOLUME12_C05_PUZZLE_MAP,
  VOLUME12_C05_RELICS,
  VOLUME12_C05_RELIC_MAP,
  VOLUME12_C05_REPEAT_NODES,
  VOLUME12_C05_REPEAT_NODE_MAP,
  VOLUME12_C05_SIDE_QUESTS,
  VOLUME12_C05_SIDE_QUEST_MAP,
  VOLUME12_C05_TOTALS,
};

// ------------------------------------------------------------------ activation
/** IMPL-A activates exploration/quests/puzzles/relics/seal hook/pending entitlements only. */
export const VOLUME12_C05_CURRENT_ACTIVE_STAGES: ReadonlySet<Volume12C05ActivationStage> = new Set([
  'IMPL-A',
  'IMPL-B',
  'IMPL-C',
  'IMPL-D',
  'IMPL-E',
]);

export const VOLUME12_C05_KNOWN_STAGES: readonly Volume12C05ActivationStage[] = [
  'IMPL-A',
  'IMPL-A2',
  'IMPL-B',
  'IMPL-C',
  'IMPL-D',
  'IMPL-E',
];

export function isV12C05StageActivatedInBuild(stage: Volume12C05ActivationStage): boolean {
  return VOLUME12_C05_CURRENT_ACTIVE_STAGES.has(stage);
}

/** Categories whose pending entitlements may be created in IMPL-A (exploration/puzzle/quest rows only). */
export function isV12C05LedgerCategoryActivated(category: string): boolean {
  return VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(category);
}

/** Boss / altar / terminal / mob-repeat rows stay inert until their owning stage is implemented. */
export function isV12C05SourceActivated(sourceId: string): boolean {
  const row = VOLUME12_C05_LEDGER_MAP[sourceId];
  return Boolean(row && VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(row.category));
}

// ------------------------------------------------------------------ config getters
export function getV12C05NodeConfig(nodeId: string): any | null {
  return typeof nodeId === 'string' && nodeId ? VOLUME12_C05_NODE_MAP[nodeId] ?? null : null;
}
export function getV12C05MainQuestConfig(questId: string): any | null {
  return typeof questId === 'string' && questId ? VOLUME12_C05_MAIN_QUEST_MAP[questId] ?? null : null;
}
export function getV12C05SideQuestConfig(questId: string): any | null {
  return typeof questId === 'string' && questId ? VOLUME12_C05_SIDE_QUEST_MAP[questId] ?? null : null;
}
export function getV12C05PuzzleConfig(puzzleId: string): any | null {
  return typeof puzzleId === 'string' && puzzleId ? VOLUME12_C05_PUZZLE_MAP[puzzleId] ?? null : null;
}
export function getV12C05HiddenEventByNodeId(nodeId: string): any | null {
  return typeof nodeId === 'string' && nodeId ? VOLUME12_C05_HIDDEN_EVENT_BY_NODE_MAP[nodeId] ?? null : null;
}
export function getV12C05RepeatNodeConfig(nodeId: string): any | null {
  return typeof nodeId === 'string' && nodeId ? VOLUME12_C05_REPEAT_NODE_MAP[nodeId] ?? null : null;
}
export function getV12C05RelicConfig(relicId: string): any | null {
  return typeof relicId === 'string' && relicId ? VOLUME12_C05_RELIC_MAP[relicId] ?? null : null;
}

// ------------------------------------------------------------------ state
export function ensureV12C05State(state: GameState): Volume12C05State {
  const v12 = ensureVolume12State(state);
  if (!v12.c05) v12.c05 = createDefaultV12C05State();
  return v12.c05;
}

export function hasVerifiedV12C05Authority(state: GameState, level: string): boolean {
  if (!isModEnabled(state, 'perfect_zhetian')) return false;
  const input = extractV12AuthorityEvidenceFromState(state);
  return evaluateV12AuthorityTierEvidence(input, level as any).met;
}

const MAP_AUTHORITY: Record<string, 'P7' | 'P8' | 'P9'> = {
  xii_m22_myriad_ancestor_altar_periphery: 'P7',
  xii_m23_ten_ancestor_oblivion_hall: 'P8',
  xii_m24_primordial_ultimate_altar: 'P9',
};

// ------------------------------------------------------------------ entitlements
function nowOf(state: GameState, now?: number): number {
  if (typeof now === 'number' && Number.isFinite(now) && now > 0 && now <= 4_102_444_800_000) {
    return Math.floor(now);
  }
  const det = getDeterministicStateNow(state);
  return Number.isFinite(det) && det > 0 ? det : Date.now();
}

export interface V12C05EntitlementSettleResult {
  ok: boolean;
  created: boolean;
  reason: string;
  entitlement?: Volume12C05EntitlementRecord;
}

/**
 * Authoritative (single-source) pending-entitlement creator for IMPL-A.
 * Amount is always taken from the frozen ledger row — never from callers.
 * - once: keyed by sourceId only; idempotent; no repeat payout.
 * - repeat: requires a real eventId and is keyed by (sourceId, eventId).
 */
export function settleV12C05SourceEntitlement(
  state: GameState,
  sourceId: string,
  options?: { eventId?: string; now?: number }
): V12C05EntitlementSettleResult {
  const row = typeof sourceId === 'string' ? VOLUME12_C05_LEDGER_MAP[sourceId] : undefined;
  if (!row) return { ok: false, created: false, reason: 'UNKNOWN_SOURCE_ID' };
  if (!VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(row.category)) {
    return { ok: false, created: false, reason: 'SOURCE_NOT_ACTIVATED_IN_IMPL_A' };
  }
  if (row.frequency !== 'once' && row.frequency !== 'repeat') {
    return { ok: false, created: false, reason: 'INVALID_FREQUENCY' };
  }
  if (!Number.isSafeInteger(row.attrUnits) || row.attrUnits <= 0) {
    return { ok: false, created: false, reason: 'INVALID_LEDGER_AMOUNT' };
  }
  const ts = nowOf(state, options?.now);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, '结算待领取本源属性权益');
  if (!writeGate.allowed) {
    return { ok: false, created: false, reason: writeGate.reason ?? 'WRITE_LOCKED' };
  }
  const c05 = ensureV12C05State(state);
  if (row.frequency === 'once') {
    const entId = `ent_${row.sourceId}`;
    if (c05.entitlements[entId] || c05.settledSourceIds.includes(row.sourceId)) {
      return { ok: true, created: false, reason: 'ALREADY_SETTLED', entitlement: c05.entitlements[entId] };
    }
    const rec: Volume12C05EntitlementRecord = {
      entitlementId: entId,
      sourceId: row.sourceId,
      category: row.category,
      frequency: 'once',
      eventId: `once:${row.sourceId}`,
      amountUnits: row.attrUnits,
      createdAt: ts,
      configVersion: 'c05-frozen-v1',
      activationStage: getV12C05ActivationStageForCategory(row.category),
      settlementStatus: 'pending_impl_e',
    };
    c05.entitlements[entId] = rec;
    c05.settledSourceIds.push(row.sourceId);
    return { ok: true, created: true, reason: 'CREATED', entitlement: rec };
  }
  const eventId = typeof options?.eventId === 'string' ? options.eventId.trim() : '';
  if (!eventId) return { ok: false, created: false, reason: 'EVENT_ID_REQUIRED_FOR_REPEAT' };
  const entId = `ent_${row.sourceId}_${eventId}`;
  if (c05.entitlements[entId]) {
    return { ok: true, created: false, reason: 'ALREADY_SETTLED', entitlement: c05.entitlements[entId] };
  }
  const rec: Volume12C05EntitlementRecord = {
    entitlementId: entId,
    sourceId: row.sourceId,
    category: row.category,
    frequency: 'repeat',
    eventId,
    amountUnits: row.attrUnits,
    createdAt: ts,
    configVersion: 'c05-frozen-v1',
    activationStage: 'IMPL-A',
    settlementStatus: 'pending_impl_e',
  };
  c05.entitlements[entId] = rec;
  return { ok: true, created: true, reason: 'CREATED', entitlement: rec };
}

export interface V12C05CombatRewardResult {
  settled: Array<{ sourceId: string; created: boolean; amountUnits: number; reason: string }>;
  logs: string[];
}

/**
 * IMPL-B combat victory reward settlement (single authoritative path).
 * Only called from real kill handlers after verified victory evidence (defeatedBosses/codex/ancestor event).
 * Amounts always come from the frozen ledger; never accepts caller amounts.
 */
export function settleV12C05CombatVictoryRewards(
  state: GameState,
  monster: { id: string; name?: string },
  options: { now: number; wasFirstDefeat: boolean; eventId: string; source?: 'online_combat' | 'offline_combat' }
): V12C05CombatRewardResult {
  const out: V12C05CombatRewardResult = { settled: [], logs: [] };
  if (!monster || typeof monster.id !== 'string') return out;
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) return out;
  const eventId = typeof options?.eventId === 'string' ? options.eventId.trim() : '';
  if (!eventId) return out;
  const codexKills = Math.max(0, Math.floor(Number(state.codex?.monsters?.[monster.id]) || 0));
  const defeated = (state.defeatedBosses ?? []).includes(monster.id);
  const settleOne = (sourceId: string, repeatEvent?: string) => {
    const res = settleV12C05SourceEntitlement(state, sourceId, {
      now: options.now,
      ...(repeatEvent ? { eventId: repeatEvent } : {}),
    });
    const row = VOLUME12_C05_LEDGER_MAP[sourceId];
    out.settled.push({ sourceId, created: res.created, amountUnits: row?.attrUnits ?? 0, reason: res.reason });
    if (res.created && row) {
      out.logs.push(
        `【本源属性点·待领取权益】${monster.name ?? monster.id} 结算 ${row.sourceId}：+${row.attrPoints} 点（${row.attrUnits} 内部单位，IMPL-E 开放分配）。`
      );
    }
  };

  if (monster.id === 'v12_mob_altar_zealot_emperor') {
    if (codexKills >= 1) settleOne('c05_ledger_zealot_emperor_repeat', `kill:${eventId}`);
    return out;
  }
  if (monster.id === 'v12_boss_anlan_altar_protector') {
    if (!defeated || codexKills < 1) return out;
    if (options.wasFirstDefeat) {
      if (codexKills < 1) return out;
      settleOne('c05_ledger_altar_protector_first');
    } else {
      if (codexKills < 2) return out;
      settleOne('c05_ledger_altar_protector_repeat', `kill:${eventId}`);
    }
    return out;
  }
  if (monster.id === 'v12_boss_plateau_consciousness') {
    // WP-D10: 仅在线终局独立战斗真实首次击败结算 6,500 点；离线/重复/伪造不结算
    if (options.source === 'offline_combat') return out;
    if (!defeated || codexKills < 1) return out;
    if (!options.wasFirstDefeat && codexKills < 2) return out;
    if (!options.wasFirstDefeat) return out; // 高原意识无重复属性奖励
    const battle = state.volume12?.altarFinalBattle;
    if (
      !battle ||
      !battle.tenAncestorsDefeatedInFinal ||
      !battle.playerDeliveredFinalShatter ||
      state.currentMapId !== 'xii_m24_primordial_ultimate_altar'
    ) {
      return out;
    }
    settleOne('c05_ledger_plateau_consciousness_first');
    return out;
  }
  const ancestorRepeatMap: Record<string, string> = {
    'v12_boss_ancestor_01_gaoyang': 'c05_ledger_v12_boss_ancestor_01_gaoyang_repeat',
    'v12_boss_ancestor_02_cangyuan': 'c05_ledger_v12_boss_ancestor_02_cangyuan_repeat',
    'v12_boss_ancestor_03_moshu': 'c05_ledger_v12_boss_ancestor_03_moshu_repeat',
    'v12_boss_ancestor_04_qijin': 'c05_ledger_v12_boss_ancestor_04_qijin_repeat',
    'v12_boss_ancestor_05_huanyou': 'c05_ledger_v12_boss_ancestor_05_huanyou_repeat',
    'v12_boss_ancestor_06_loushang': 'c05_ledger_v12_boss_ancestor_06_loushang_repeat',
    'v12_boss_ancestor_07_mingyan': 'c05_ledger_v12_boss_ancestor_07_mingyan_repeat',
    'v12_boss_ancestor_08_xue': 'c05_ledger_v12_boss_ancestor_08_xue_repeat',
    'v12_boss_ancestor_09_chaoji': 'c05_ledger_v12_boss_ancestor_09_chaoji_repeat',
    'v12_boss_ancestor_10_kuihuang': 'c05_ledger_v12_boss_ancestor_10_kuihuang_repeat',
  };
  const repeatSource = ancestorRepeatMap[monster.id];
  if (!repeatSource) return out;
  const firstSource = `c05_ledger_${monster.id}_first`;
  const tracker = state.volume12.ancestorsTracker?.[monster.id];
  const eventRecorded = (state.v12AncestorVictoryEvents ?? []).find(
    (e) => e.eventId === eventId && e.ancestorId === monster.id
  );
  if (!eventRecorded || !defeated || codexKills < 1) return out;
  if (options.wasFirstDefeat) {
    settleOne(firstSource);
  } else {
    if (tracker?.permanentlyTerminated) return out;
    if (codexKills < 2) return out;
    // WP-C06: 重复压制奖励必须满足合法权限、合法复生状态与独立事件身份
    const auth = checkV12OperationAuthority(state, 'boss_combat', monster.id, options.now);
    if (!auth.ok) return out;
    const priorObserved = Math.max(
      Math.floor(Number(tracker?.revivalObservedCount) || 0),
      Math.floor(Number(tracker?.baselineSuppressedCount) || 0)
    );
    const suppressed = Math.max(0, Math.floor(Number(tracker?.suppressedCount) || 0));
    const legallyRevivedBeforeKill = suppressed >= 2 && priorObserved >= suppressed - 1;
    if (!legallyRevivedBeforeKill) return out;
    if (eventRecorded.cycle !== undefined && eventRecorded.revivalCycleConfirmed !== true) return out;
    settleOne(repeatSource, 'kill:' + eventId);
  }
  return out;
}

export function getV12C05PendingEntitlementsOverview(state: GameState): {
  count: number;
  totalUnits: number;
  totalPoints: number;
  byCategory: Record<string, { count: number; units: number; points: number }>;
  records: Volume12C05EntitlementRecord[];
} {
  const ents = Object.values(state.volume12?.c05?.entitlements ?? {}).filter(
    (e) => e && e.settlementStatus === 'pending_impl_e'
  );
  const totalUnits = ents.reduce((a, e) => a + e.amountUnits, 0);
  const byCategory: Record<string, { count: number; units: number; points: number }> = {};
  for (const e of ents) {
    if (!byCategory[e.category]) byCategory[e.category] = { count: 0, units: 0, points: 0 };
    byCategory[e.category].count += 1;
    byCategory[e.category].units += e.amountUnits;
    byCategory[e.category].points = byCategory[e.category].units / 10;
  }
  return { count: ents.length, totalUnits, totalPoints: totalUnits / 10, byCategory, records: ents };
}

// ------------------------------------------------------------------ node runtime defs
function rewardItemsFrom(r: any): { itemId: string; count: number }[] {
  const items: { itemId: string; count: number }[] = [];
  if (!r) return items;
  if (r.l1 > 0) items.push({ itemId: 'mat_v12_primordial_l1_fragment', count: r.l1 });
  if (r.l2 > 0) items.push({ itemId: 'mat_v12_primordial_l2_sample', count: r.l2 });
  if (r.blackGold > 0) items.push({ itemId: 'mat_v12_core_black_gold', count: r.blackGold });
  if (r.pureLotusDew > 0) items.push({ itemId: 'pill_v12_pure_lotus_dew', count: r.pureLotusDew });
  return items;
}

function buildRuntimeNodeDef(n: any): ExplorationNodeDefinition {
  return {
    id: n.nodeId,
    mapId: n.mapId,
    title: n.name,
    category: n.nodeType === 'repeat' ? 'repeatable' : n.nodeType,
    actionType: 'timed_observation',
    requireOnMap: true,
    requireMapABComplete: false,
    summary: `${n.displayIndex} · 终局探索（${n.nodeType === 'main' ? '主线' : n.nodeType === 'side' ? '支线' : n.nodeType === 'hidden' ? '隐藏事件' : '可重复'}）`,
    narrative: n.description,
    requiredAuthority: n.prereqAuthority,
    requiredNodes: [],
    requiredFlags: [],
    observationDurationSec: n.durationSec,
    repeatable: n.nodeType === 'repeat',
    cooldownSec: n.cooldownSec > 0 ? n.cooldownSec : undefined,
    repeatRewards: n.repeatReward
      ? ({ copper: 0, items: rewardItemsFrom({ ...n.repeatReward, l2: 0 }) } as any)
      : undefined,
    rewards: {
      copper: 0,
      items: rewardItemsFrom(n.firstReward),
      plotFlags: Array.isArray(n.flags) ? [...n.flags] : [],
    },
    skipV12StatSnapshotBonus: true,
    modId: 'perfect_zhetian',
  };
}

export const VOLUME12_C05_RUNTIME_NEW_NODES: readonly ExplorationNodeDefinition[] = Object.freeze(
  VOLUME12_C05_NODES.filter((n: any) => !n.legacyPreserved).map(buildRuntimeNodeDef)
);
export const VOLUME12_C05_RUNTIME_NEW_NODE_MAP: Readonly<Record<string, ExplorationNodeDefinition>> =
  Object.fromEntries(VOLUME12_C05_RUNTIME_NEW_NODES.map((n) => [n.id, n]));

export function getV12C05RuntimeNodeDef(nodeId: string): ExplorationNodeDefinition | null {
  if (typeof nodeId !== 'string' || !nodeId) return null;
  return VOLUME12_C05_RUNTIME_NEW_NODE_MAP[nodeId] ?? null;
}
export function getV12C05MapRuntimeNewNodeDefs(mapId: string): readonly ExplorationNodeDefinition[] {
  return VOLUME12_C05_RUNTIME_NEW_NODES.filter((n) => n.mapId === mapId);
}

/** Base-node C05 hook: 3 legacy production nodes also carry a frozen c05 entitlement row. */
export function getV12C05LegacyNodeIds(): string[] {
  return VOLUME12_C05_NODES.filter((n: any) => n.legacyPreserved).map((n: any) => n.nodeId);
}

export function isV12C05NodeCompleted(state: GameState, nodeId: string): boolean {
  return Boolean(
    state.volume12?.c05?.completedNodes?.includes(nodeId) ||
      state.exploration?.completedNodes?.includes(nodeId)
  );
}

// ------------------------------------------------------------------ node settlement hooks
export function settleV12C05NodeFirstCompletion(
  state: GameState,
  nodeId: string,
  options?: { now?: number }
): { ok: boolean; created: boolean; reason: string } {
  const cfg = getV12C05NodeConfig(nodeId);
  if (!cfg) return { ok: false, created: false, reason: 'UNKNOWN_NODE' };
  if (cfg.nodeType === 'repeat') return { ok: false, created: false, reason: 'REPEAT_NODE_USES_REPEAT_HOOK' };
  const ts = nowOf(state, options?.now);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, '结算终局探索节点');
  if (!writeGate.allowed) return { ok: false, created: false, reason: writeGate.reason ?? 'WRITE_LOCKED' };
  if (!state.exploration?.completedNodes?.includes(nodeId)) {
    return { ok: false, created: false, reason: 'NO_LEGAL_COMPLETION_PROOF' };
  }
  const c05 = ensureV12C05State(state);
  const firstTime = !c05.completedNodes.includes(nodeId);
  if (firstTime) c05.completedNodes.push(nodeId);
  let created = false;
  let reason = 'ALREADY_SETTLED';
  // Legacy production nodes keep their old production rewards; the frozen c05 ledger row
  // is settled only for lawful completion (once), never pre-paid.
  if (!cfg.legacyPreserved) {
    const res = settleV12C05SourceEntitlement(state, cfg.rewardSourceId, { now: ts });
    if (!res.ok) return { ok: false, created: false, reason: res.reason };
    created = res.created;
    reason = res.reason;
  } else {
    const res = settleV12C05SourceEntitlement(state, cfg.rewardSourceId, { now: ts });
    if (!res.ok) return { ok: false, created: false, reason: res.reason };
    created = res.created;
    reason = res.reason;
  }
  if (cfg.nodeType === 'hidden') {
    const he = getV12C05HiddenEventByNodeId(nodeId);
    if (he && !c05.hiddenEvents.includes(he.eventId)) c05.hiddenEvents.push(he.eventId);
    if (he?.plotFlag) grantPlotFlag(state, he.plotFlag);
  }
  syncV12C05MainQuestSettlements(state, ts);
  return { ok: true, created, reason };
}

export function settleV12C05RepeatCompletion(
  state: GameState,
  nodeId: string,
  completedAt: number
): { ok: boolean; created: boolean; first: boolean; reason: string } {
  const cfg = getV12C05RepeatNodeConfig(nodeId);
  if (!cfg) return { ok: false, created: false, first: false, reason: 'UNKNOWN_REPEAT_NODE' };
  if (!Number.isFinite(completedAt) || completedAt <= 0) {
    return { ok: false, created: false, first: false, reason: 'INVALID_COMPLETED_AT' };
  }
  const writeGate = checkGlobalSaveWriteAccess(state, completedAt, '结算重复探索节点');
  if (!writeGate.allowed) return { ok: false, created: false, first: false, reason: writeGate.reason ?? 'WRITE_LOCKED' };
  if (!state.exploration?.completedNodes?.includes(nodeId)) {
    return { ok: false, created: false, first: false, reason: 'NO_LEGAL_COMPLETION_PROOF' };
  }
  const c05 = ensureV12C05State(state);
  const prevCd = c05.repeatCooldowns[nodeId] ?? 0;
  if (completedAt < prevCd) return { ok: false, created: false, first: false, reason: 'COOLDOWN_ACTIVE' };
  const first = !c05.completedNodes.includes(nodeId);
  let created = false;
  let reason = 'ALREADY_SETTLED';
  if (first) {
    // First clear settles the once "explore_repeat" row; production grants node.rewards (not repeatRewards).
    const firstSourceId =
      cfg.firstRewardSourceId ?? getV12C05NodeConfig(nodeId)?.rewardSourceId ?? cfg.rewardSourceId;
    const firstRes = settleV12C05SourceEntitlement(state, firstSourceId, { now: completedAt });
    if (!firstRes.ok) return { ok: false, created: false, first, reason: firstRes.reason };
    c05.completedNodes.push(nodeId);
    created = firstRes.created;
    reason = firstRes.reason;
  } else {
    // Subsequent clears settle the repeat "explore_repeat_cycle" row keyed by real completion event.
    const repSourceId = cfg.repeatReward?.rewardSourceId ?? cfg.repeatRewardSourceId;
    const repRes = settleV12C05SourceEntitlement(state, repSourceId, {
      eventId: `${nodeId}:${Math.floor(completedAt)}`,
      now: completedAt,
    });
    if (!repRes.ok) return { ok: false, created: false, first, reason: repRes.reason };
    created = repRes.created;
    reason = repRes.reason;
  }
  c05.repeatCooldowns[nodeId] = completedAt + cfg.cooldownSec * 1000;
  syncV12C05MainQuestSettlements(state, completedAt);
  return { ok: true, created, first, reason };
}

export function getV12C05RepeatNodeCooldownState(
  state: GameState,
  nodeId: string,
  now: number
): { readyAt: number; remainingSec: number; ready: boolean } {
  const cfg = getV12C05RepeatNodeConfig(nodeId);
  const readyAt = state.volume12?.c05?.repeatCooldowns?.[nodeId] ?? 0;
  const cooldownSec = cfg?.cooldownSec ?? 0;
  const remainingSec = Math.max(0, Math.ceil((readyAt - now) / 1000));
  return { readyAt: readyAt > 0 ? readyAt : cooldownSec ? now : 0, remainingSec, ready: remainingSec <= 0 };
}

// ------------------------------------------------------------------ puzzle runtime defs + submit
const PUZZLE_HOST_NODE: Record<string, string> = {
  puz_v12_c05_k01: 'node_v12_c05_m22_03',
  puz_v12_c05_k02: 'node_v12_c05_m22_04',
  puz_v12_c05_k03: 'node_v12_c05_m22_05',
  puz_v12_c05_k04: 'node_v12_c05_m23_04',
  puz_v12_c05_k05: 'node_v12_c05_m23_05',
  puz_v12_c05_k06: 'node_v12_c05_m23_06',
  puz_v12_c05_k07: 'node_v12_c05_m23_07',
  puz_v12_c05_k08: 'node_v12_c05_m24_06',
  puz_v12_c05_k09: 'node_v12_c05_m24_07',
  puz_v12_c05_k10: 'node_v12_c05_m24_08',
};

function buildRuntimePuzzleDef(p: any): PuzzleDefinition {
  return {
    id: p.puzzleId,
    title: `${p.code} · ${p.name}`,
    mapId: p.mapId,
    nodeId: PUZZLE_HOST_NODE[p.puzzleId],
    type: 'array',
    category: 'main',
    description: `${p.prepEffect}（可选机关；不阻塞主线与真结局）`,
    clueNotes: p.stages.map((s: any, i: number) => `第${i + 1}阶段线索：${s.clue}`),
    hints: [
      '请结合所在区域已解读的碑林/铭文与各阶段线索作答；机关完全可选。',
      p.stages.map((s: any, i: number) => `阶段${i + 1}：${s.clue}`).join('；'),
      p.stages.map((s: any, i: number) => `阶段${i + 1}：${s.correctFeedback}`).join(' · '),
    ],
    stages: p.stages.map((s: any, i: number) => ({
      id: `${p.puzzleId}_s${s.stage}`,
      title: `${p.code} 第 ${s.stage}/${p.stageCount} 阶段`,
      prompt: s.question,
      mode: 'select' as const,
      options: s.options.map((o: any) => ({ id: o.key, label: o.text })),
      solution: [s.correctOption],
      wrongFeedback: s.wrongFeedback,
      successFeedback: s.correctFeedback,
      evidenceNote: s.clue,
    })),
    rewards: {
      copper: 0,
      items: [],
      plotFlags: [`flag_v12_c05_${String(p.code).toLowerCase()}_cleared`],
    },
    modId: 'perfect_zhetian',
  };
}

export const VOLUME12_C05_RUNTIME_PUZZLES: readonly PuzzleDefinition[] = Object.freeze(
  VOLUME12_C05_PUZZLES.map(buildRuntimePuzzleDef)
);
export const VOLUME12_C05_RUNTIME_PUZZLE_MAP: Readonly<Record<string, PuzzleDefinition>> =
  Object.fromEntries(VOLUME12_C05_RUNTIME_PUZZLES.map((p) => [p.id, p]));

export function getV12C05RuntimePuzzleDef(puzzleId: string): PuzzleDefinition | null {
  if (typeof puzzleId !== 'string' || !puzzleId) return null;
  return VOLUME12_C05_RUNTIME_PUZZLE_MAP[puzzleId] ?? null;
}
export function getV12C05MapRuntimePuzzleDefs(mapId: string): readonly PuzzleDefinition[] {
  return VOLUME12_C05_RUNTIME_PUZZLES.filter((p) => p.mapId === mapId);
}

export function getV12C05PuzzleProgress(state: GameState, puzzleId: string): { completedStages: number[]; cleared: boolean; currentStage: number } {
  const cfg = getV12C05PuzzleConfig(puzzleId);
  const prog = state.volume12?.c05?.puzzleProgress?.[puzzleId];
  const completedStages = prog?.completedStages ?? [];
  const cleared = Boolean(prog?.cleared && completedStages.length === (cfg?.stages?.length ?? -1));
  return { completedStages, cleared, currentStage: Math.min(completedStages.length, Math.max(0, (cfg?.stages?.length ?? 0) - 1)) };
}

export function submitV12C05PuzzleAttempt(
  state: GameState,
  puzzleId: string,
  optionKey: string,
  options?: { now?: number }
): { ok: boolean; solved: boolean; stageAdvanced: boolean; perfectClear: boolean; message: string } {
  const fail = (message: string) => ({ ok: false, solved: false, stageAdvanced: false, perfectClear: false, message });
  const cfg = getV12C05PuzzleConfig(puzzleId);
  if (!cfg) return fail('机关不存在。');
  if (!isModEnabled(state, 'perfect_zhetian')) return fail('请先启用 Mod 扩展包。');
  const ts = nowOf(state, options?.now);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, 'CONTENT-05 机关推演');
  if (!writeGate.allowed) return fail(writeGate.reason ?? '当前存档处于全局只读终局态。');
  if (isV12OfflineSettlementInProgress(state)) return fail('机关推演仅支持在线主动作答。');
  if (state.currentMapId !== cfg.mapId || !state.unlockedMaps.includes(cfg.mapId)) {
    return fail('请亲赴机关所在地图并保持在线状态下主动解谜。');
  }
  const reqAuth = MAP_AUTHORITY[cfg.mapId];
  if (!hasVerifiedV12C05Authority(state, reqAuth)) {
    return fail(`实证权限不足：该机关需要 ${reqAuth} 权能。`);
  }
  const c05 = ensureV12C05State(state);
  const prog = c05.puzzleProgress[puzzleId] ?? { completedStages: [], cleared: false };
  if (prog.cleared) {
    return { ok: true, solved: true, stageAdvanced: false, perfectClear: false, message: '该机关已经完成，无需重复作答。' };
  }
  const stageIdx = prog.completedStages.length;
  const stage = cfg.stages[stageIdx];
  if (!stage) return fail('机关阶段数据异常。');
  const validKeys = stage.options.map((o: any) => o.key as string);
  if (typeof optionKey !== 'string' || !validKeys.includes(optionKey)) {
    return fail('请选择一个有效选项。');
  }
  if (optionKey !== stage.correctOption) {
    return fail(stage.wrongFeedback ?? '推演有误，阶段未推进。');
  }
  // correct: settle stage entitlement (once) then advance
  const entRes = settleV12C05SourceEntitlement(state, stage.rewardSourceId, { now: ts });
  if (!entRes.ok && entRes.reason !== 'ALREADY_SETTLED') return fail(`权益结算失败：${entRes.reason}`);
  prog.completedStages = [...prog.completedStages, stage.stage];
  const isFinal = prog.completedStages.length >= cfg.stages.length;
  if (isFinal) {
    prog.cleared = true;
    prog.clearedAt = ts;
    const flag = `c05_prep_${cfg.code}`;
    if (!c05.prepFlags.includes(flag)) c05.prepFlags.push(flag);
    grantPlotFlag(state, `flag_v12_c05_${String(cfg.code).toLowerCase()}_cleared`);
  }
  c05.puzzleProgress[puzzleId] = { completedStages: [...prog.completedStages], cleared: prog.cleared, ...(prog.clearedAt ? { clearedAt: prog.clearedAt } : {}) };
  syncV12C05MainQuestSettlements(state, ts);
  const baseMsg = isFinal
    ? `【${cfg.code} · ${cfg.name}】全 ${cfg.stages.length} 阶段推演完成！${stage.correctFeedback}`
    : `【${cfg.code}】第 ${stage.stage}/${cfg.stages.length} 阶段推演成功！${stage.correctFeedback}`;
  return { ok: true, solved: isFinal, stageAdvanced: !isFinal, perfectClear: false, message: baseMsg };
}

// ------------------------------------------------------------------ main quest layer
export function getV12C05MainQuestProgressRows(state: GameState): {
  questId: string;
  title: string;
  mapId: string;
  prereqQuestId: string;
  objectives: { type: string; targetId: string; targetName: string; required: number; met: boolean }[];
  allMet: boolean;
  settled: boolean;
  rewardAttrPoints: number;
  rewardSourceId: string;
}[] {
  return VOLUME12_C05_MAIN_QUESTS.map((q: any) => {
    const objectives = q.objectives.map((o: any) => {
      let met = false;
      if (o.type === 'explore') met = isV12C05NodeCompleted(state, o.targetId);
      else if (o.type === 'boss') met = (state.defeatedBosses ?? []).includes(o.targetId);
      return { type: o.type, targetId: o.targetId, targetName: o.targetName, required: o.required ?? 1, met };
    });
    return {
      questId: q.questId,
      title: q.title,
      mapId: q.mapId,
      prereqQuestId: q.prereqQuestId,
      objectives,
      allMet: objectives.every((o: { met: boolean }) => o.met),
      settled: Boolean(state.volume12?.c05?.mainQuestsSettled?.[q.questId]),
      rewardAttrPoints: q.rewards.attrPoints,
      rewardSourceId: q.rewardSourceId,
    };
  });
}

/** Settles main-quest rows once when every frozen formal objective is legally met. */
export function syncV12C05MainQuestSettlements(state: GameState, now?: number): number {
  if (!isModEnabled(state, 'perfect_zhetian')) return 0;
  const ts = nowOf(state, now);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, '同步 CONTENT-05 主线权益');
  if (!writeGate.allowed) return 0;
  const c05 = ensureV12C05State(state);
  let createdCount = 0;
  for (const row of getV12C05MainQuestProgressRows(state)) {
    if (!row.allMet || c05.mainQuestsSettled[row.questId]) continue;
    const res = settleV12C05SourceEntitlement(state, row.rewardSourceId, { now: ts });
    if (res.ok) {
      c05.mainQuestsSettled[row.questId] = { settledAt: ts, sourceId: row.rewardSourceId };
      if (res.created) createdCount += 1;
    }
  }
  return createdCount;
}

// ------------------------------------------------------------------ side quests + relics
export function isV12C05SideQuestObjectivesMet(state: GameState, questId: string): boolean {
  const cfg = getV12C05SideQuestConfig(questId);
  if (!cfg) return false;
  return cfg.objectives.every((o: any) => isV12C05NodeCompleted(state, o.targetId));
}

export function acceptV12C05SideQuest(
  state: GameState,
  questId: string,
  options?: { now?: number } | number
): { ok: boolean; message: string } {
  const cfg = getV12C05SideQuestConfig(questId);
  if (!cfg) return { ok: false, message: '支线任务不存在。' };
  if (!isModEnabled(state, 'perfect_zhetian')) return { ok: false, message: '请先启用 Mod 扩展包。' };
  const ts = nowOf(state, typeof options === 'number' ? options : options?.now);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, '接受 CONTENT-05 支线');
  if (!writeGate.allowed) return { ok: false, message: writeGate.reason ?? '当前存档不可写。' };
  if (state.currentMapId !== cfg.mapId || !state.unlockedMaps.includes(cfg.mapId)) {
    return { ok: false, message: '请前往支线所在地图后再接受任务。' };
  }
  const reqAuth = MAP_AUTHORITY[cfg.mapId];
  if (!hasVerifiedV12C05Authority(state, reqAuth)) {
    return { ok: false, message: `实证权限不足：需要 ${reqAuth} 权能。` };
  }
  const c05 = ensureV12C05State(state);
  if (c05.sideQuests[questId]) {
    return { ok: true, message: `支线【${cfg.title}】已在任务簿中。` };
  }
  c05.sideQuests[questId] = { status: 'active', acceptedAt: ts };
  return { ok: true, message: `已接受支线【${cfg.title}】（可选内容，不阻塞主线与真结局）。` };
}

export function claimV12C05SideQuestReward(
  state: GameState,
  questId: string,
  options?: { now?: number } | number
): { ok: boolean; message: string } {
  const cfg = getV12C05SideQuestConfig(questId);
  if (!cfg) return { ok: false, message: '支线任务不存在。' };
  const ts = nowOf(state, typeof options === 'number' ? options : options?.now);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, '领取 CONTENT-05 支线奖励');
  if (!writeGate.allowed) return { ok: false, message: writeGate.reason ?? '当前存档不可写。' };
  if (isV12OfflineSettlementInProgress(state)) return { ok: false, message: '支线领取仅支持在线操作。' };
  const c05 = ensureV12C05State(state);
  const entry = c05.sideQuests[questId];
  if (!entry) return { ok: false, message: '请先接受该支线任务。' };
  if (entry.status === 'claimed') return { ok: false, message: '该支线奖励已经领取，不可重复领取。' };
  if (!isV12C05SideQuestObjectivesMet(state, questId)) {
    return { ok: false, message: '支线目标尚未全部完成。' };
  }
  // atomic-ish item grant on a draft inventory; full bag keeps entitlement & leaves quest claimable
  const draftState: GameState = { ...state, inventory: structuredClone(state.inventory) };
  const grantItems: { itemId: string; count: number }[] = [];
  if (cfg.rewards.l1 > 0) grantItems.push({ itemId: 'mat_v12_primordial_l1_fragment', count: cfg.rewards.l1 });
  if (cfg.rewards.blackGold > 0) grantItems.push({ itemId: 'mat_v12_core_black_gold', count: cfg.rewards.blackGold });
  for (const it of grantItems) {
    if (!addItemToInventory(draftState, it.itemId, it.count)) {
      return { ok: false, message: '背包已满：请腾出空间后再领取；支线权益将保留。' };
    }
  }
  const entRes = settleV12C05SourceEntitlement(state, cfg.rewardSourceId, { now: ts });
  if (!entRes.ok && entRes.reason !== 'ALREADY_SETTLED') {
    return { ok: false, message: `权益记账失败：${entRes.reason}` };
  }
  state.inventory = draftState.inventory;
  const relicCfg = getV12C05RelicConfig(cfg.linkedRelicId);
  if (relicCfg && !c05.relics[relicCfg.relicId]) {
    c05.relics[relicCfg.relicId] = {
      relicId: relicCfg.relicId,
      name: relicCfg.name,
      mapId: relicCfg.mapId,
      sourceQuestId: questId,
      acquiredAt: ts,
    };
  }
  for (const fl of cfg.plotFlags ?? []) grantPlotFlag(state, fl);
  c05.sideQuests[questId] = { status: 'claimed', acceptedAt: entry.acceptedAt ?? ts, completedAt: ts, claimedAt: ts };
  return {
    ok: true,
    message: `支线【${cfg.title}】领取成功：本源属性点 ${cfg.rewards.attrPoints} 点已进入待领取权益，遗物【${relicCfg?.name ?? cfg.linkedRelicId}】已入藏。`,
  };
}

export function getV12C05SideQuestOverview(state: GameState): {
  questId: string;
  title: string;
  mapId: string;
  description: string;
  status: 'not_accepted' | 'active' | 'completed' | 'claimed';
  accepted: boolean;
  objectivesMet: boolean;
  objectives: { targetId: string; targetName: string; met: boolean }[];
  rewardAttrPoints: number;
  linkedRelicId: string;
  relicName: string | null;
}[] {
  return VOLUME12_C05_SIDE_QUESTS.map((q: any) => {
    const entry = state.volume12?.c05?.sideQuests?.[q.questId];
    const met = isV12C05SideQuestObjectivesMet(state, q.questId);
    const status: any = entry?.status === 'claimed' ? 'claimed' : !entry ? 'not_accepted' : met ? 'completed' : 'active';
    return {
      questId: q.questId,
      title: q.title,
      mapId: q.mapId,
      description: q.description,
      status,
      accepted: Boolean(entry),
      objectivesMet: met,
      objectives: q.objectives.map((o: any) => ({ targetId: o.targetId, targetName: o.targetName, met: isV12C05NodeCompleted(state, o.targetId) })),
      rewardAttrPoints: q.rewards.attrPoints,
      linkedRelicId: q.linkedRelicId,
      relicName: getV12C05RelicConfig(q.linkedRelicId)?.name ?? null,
    };
  });
}

// ------------------------------------------------------------------ overview for UI/tests
export function getV12C05ProgressOverview(state: GameState): any {
  const c05 = state.volume12?.c05;
  const nodeDone = (id: string) => Boolean(c05?.completedNodes?.includes(id) || state.exploration?.completedNodes?.includes(id));
  const byMap: Record<string, { total: number; completed: number; main: number; side: number; hidden: number; repeat: number }> = {};
  for (const mapId of Object.keys(MAP_AUTHORITY)) byMap[mapId] = { total: 0, completed: 0, main: 0, side: 0, hidden: 0, repeat: 0 };
  for (const n of VOLUME12_C05_NODES as any[]) {
    byMap[n.mapId].total += 1;
    if (nodeDone(n.nodeId)) byMap[n.mapId].completed += 1;
  }
  const mainQuests = getV12C05MainQuestProgressRows(state);
  const sideQuests = getV12C05SideQuestOverview(state);
  const puzzles = (VOLUME12_C05_PUZZLES as any[]).map((p) => {
    const prog = getV12C05PuzzleProgress(state, p.puzzleId);
    const stage = prog.cleared ? null : p.stages[prog.currentStage];
    return {
      puzzleId: p.puzzleId,
      code: p.code,
      name: p.name,
      mapId: p.mapId,
      stageCount: p.stageCount,
      completedCount: prog.completedStages.length,
      cleared: prog.cleared,
      prepEffect: p.prepEffect,
      nextStage: stage
        ? { stage: stage.stage, question: stage.question, options: stage.options, clue: stage.clue }
        : null,
    };
  });
  const relicRows = (VOLUME12_C05_RELICS as any[]).map((r) => ({
    relicId: r.relicId,
    name: r.name,
    sourceQuestId: r.sourceQuestId,
    collected: Boolean(c05?.relics?.[r.relicId]),
  }));
  const repeatRows = (VOLUME12_C05_REPEAT_NODES as any[]).map((r) => {
    const cd = getV12C05RepeatNodeCooldownState(state, r.nodeId, getDeterministicStateNow(state));
    return { nodeId: r.nodeId, displayIndex: r.displayIndex, name: r.name, mapId: r.mapId, cooldownSec: r.cooldownSec, readyAt: cd.readyAt, remainingSec: cd.remainingSec, firstCompleted: Boolean(c05?.completedNodes?.includes(r.nodeId)) };
  });
  return {
    nodes: {
      total: VOLUME12_C05_TOTALS.nodes,
      completed: (VOLUME12_C05_NODES as any[]).filter((n) => nodeDone(n.nodeId)).length,
      byMap,
    },
    mainQuests,
    sideQuests,
    puzzles,
    hidden: {
      total: VOLUME12_C05_TOTALS.hiddenEvents,
      completed: c05?.hiddenEvents?.length ?? 0,
      events: (VOLUME12_C05_HIDDEN_EVENTS as any[]).map((e) => ({ eventId: e.eventId, title: e.title, mapId: e.mapId, nodeId: e.nodeId, completed: Boolean(c05?.hiddenEvents?.includes(e.eventId)) })),
    },
    relics: { total: relicRows.length, collected: relicRows.filter((r) => r.collected).length, rows: relicRows },
    repeat: { total: repeatRows.length, rows: repeatRows },
    prepFlags: c05?.prepFlags ?? [],
    entitlements: getV12C05PendingEntitlementsOverview(state),
    seal: getV12C05WorldSealReadiness(state),
  };
}
