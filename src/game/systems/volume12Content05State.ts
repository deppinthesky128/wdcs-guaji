// CONTENT-05 IMPL-A: default state + fail-closed sanitization for c05 exploration,
// side quests, puzzles, relics and pending 本源属性点 entitlements (Schema 9 compatible).
import type {
  Volume12C05AllocationAuditEntry,
  Volume12C05AttributeDirection,
  Volume12C05AttributeGrowthState,
  Volume12C05EntitlementRecord,
  Volume12C05PendingItems,
  Volume12C05PuzzleProgressEntry,
  Volume12C05RelicRecord,
  Volume12C05SideQuestEntry,
  Volume12C05State,
  Volume12C05WorldSealProof,
} from '../types';
import {
  VOLUME12_C05_HIDDEN_EVENTS,
  VOLUME12_C05_LEDGER,
  VOLUME12_C05_LEDGER_MAP,
  VOLUME12_C05_NODES,
  VOLUME12_C05_NODE_MAP,
  VOLUME12_C05_PUZZLES,
  VOLUME12_C05_PUZZLE_MAP,
  VOLUME12_C05_RELICS,
  VOLUME12_C05_REPEAT_NODES,
  VOLUME12_C05_SIDE_QUESTS,
  VOLUME12_C05_MAIN_QUESTS,
} from '../data/volume12Content05Data';
import { V12_C06_REWARD_ROW_MAP } from '../data/volume12Content06FrozenData';

const NODE_ID_SET = new Set<string>(VOLUME12_C05_NODES.map((n: any) => n.nodeId));
const NODE_REPEAT_IDS = new Set<string>(VOLUME12_C05_REPEAT_NODES.map((n: any) => n.nodeId));
const HIDDEN_EVENT_IDS = new Set<string>(VOLUME12_C05_HIDDEN_EVENTS.map((e: any) => e.eventId));
const SIDE_QUEST_IDS = new Set<string>(VOLUME12_C05_SIDE_QUESTS.map((q: any) => q.questId));
const MAIN_QUEST_IDS = new Set<string>(VOLUME12_C05_MAIN_QUESTS.map((q: any) => q.questId));
const RELIC_IDS = new Set<string>(VOLUME12_C05_RELICS.map((r: any) => r.relicId));
const PUZZLE_IDS = new Set<string>(VOLUME12_C05_PUZZLES.map((p: any) => p.puzzleId));
const PREP_FLAG_SET = new Set<string>(VOLUME12_C05_PUZZLES.map((p: any) => `c05_prep_${p.code}`));
const LEDGER_SOURCE_SET = new Set<string>(VOLUME12_C05_LEDGER.map((r: any) => r.sourceId));
export const VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES: ReadonlySet<string> = new Set([
  'main_quest',
  'explore_main',
  'explore_side',
  'explore_hidden',
  'explore_repeat',
  'explore_repeat_cycle',
  'puzzle_stage',
  'side_quest',
  // IMPL-B: legal combat victories (altar protector / ten ancestors / zealot mob repeat)
  'mob_repeat',
  'boss_first',
  'boss_repeat',
  'ancestor_first',
  'ancestor_repeat',
  // IMPL-D: four primordial altar sources / plateau consciousness first kill / true-ending joint transaction
  'altar_node_first',
  'boss_terminal_once',
  'terminal_true_ending_tx',
]);

export function getV12C05ActivationStageForCategory(category: string): 'IMPL-A' | 'IMPL-B' | 'IMPL-D' {
  if (['altar_node_first', 'boss_terminal_once', 'terminal_true_ending_tx'].includes(category)) {
    return 'IMPL-D';
  }
  return ['mob_repeat', 'boss_first', 'boss_repeat', 'ancestor_first', 'ancestor_repeat'].includes(category)
    ? 'IMPL-B'
    : 'IMPL-A';
}
const MAX_CLOCK = 4_102_444_800_000; // same credible-clock ceiling as V12 window validation
const CONFIG_VERSION = 'c05-frozen-v1' as const;

function safeNonNegInt(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && Number.isSafeInteger(v)
    ? v
    : fallback;
}
function safeTimestamp(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= MAX_CLOCK
    ? Math.floor(v)
    : undefined;
}

export function createDefaultV12C05State(): Volume12C05State {
  return {
    activationStage: 'IMPL-A',
    completedNodes: [],
    hiddenEvents: [],
    sideQuests: {},
    puzzleProgress: {},
    repeatCooldowns: {},
    prepFlags: [],
    relics: {},
    mainQuestsSettled: {},
    settledSourceIds: [],
    entitlements: {},
    pendingItems: {},
    worldSeal: null,
  };
}

export function sanitizeV12C05State(raw: unknown): Volume12C05State {
  const base = createDefaultV12C05State();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const src = raw as Record<string, any>;

  // completed nodes: only known C05 node IDs
  if (Array.isArray(src.completedNodes)) {
    const seen = new Set<string>();
    for (const id of src.completedNodes) {
      if (typeof id === 'string' && NODE_ID_SET.has(id) && !seen.has(id)) {
        seen.add(id);
        base.completedNodes.push(id);
      }
    }
  }
  if (Array.isArray(src.hiddenEvents)) {
    const seen = new Set<string>();
    for (const id of src.hiddenEvents) {
      if (typeof id === 'string' && HIDDEN_EVENT_IDS.has(id) && !seen.has(id)) {
        seen.add(id);
        base.hiddenEvents.push(id);
      }
    }
  }
  // side quests
  if (src.sideQuests && typeof src.sideQuests === 'object' && !Array.isArray(src.sideQuests)) {
    const out: Record<string, Volume12C05SideQuestEntry> = {};
    for (const [qId, e] of Object.entries<any>(src.sideQuests)) {
      if (!SIDE_QUEST_IDS.has(qId) || !e || typeof e !== 'object') continue;
      if (!['active', 'completed', 'claimed'].includes(e.status)) continue;
      const rec: Volume12C05SideQuestEntry = { status: e.status };
      const a = safeTimestamp(e.acceptedAt);
      const c = safeTimestamp(e.completedAt);
      const cl = safeTimestamp(e.claimedAt);
      if (a !== undefined) rec.acceptedAt = a;
      if (c !== undefined) rec.completedAt = c;
      if (cl !== undefined) rec.claimedAt = cl;
      if (typeof e.pendingRelicId === 'string' && RELIC_IDS.has(e.pendingRelicId)) rec.pendingRelicId = e.pendingRelicId;
      out[qId] = rec;
    }
    base.sideQuests = out;
  }
  // puzzles
  if (src.puzzleProgress && typeof src.puzzleProgress === 'object' && !Array.isArray(src.puzzleProgress)) {
    const out: Record<string, Volume12C05PuzzleProgressEntry> = {};
    for (const [pId, e] of Object.entries<any>(src.puzzleProgress)) {
      const cfg = VOLUME12_C05_PUZZLE_MAP[pId];
      if (!cfg || !e || typeof e !== 'object' || !Array.isArray(e.completedStages)) continue;
      const total = cfg.stages.length;
      const prefix: number[] = [];
      for (let i = 1; i <= total; i += 1) {
        if (e.completedStages.includes(i)) prefix.push(i);
        else break;
      }
      const cleared = prefix.length === total;
      const rec: Volume12C05PuzzleProgressEntry = { completedStages: prefix, cleared };
      const ca = safeTimestamp(e.clearedAt);
      if (cleared && ca !== undefined) rec.clearedAt = ca;
      out[pId] = rec;
    }
    base.puzzleProgress = out;
  }
  // repeat cooldowns
  if (src.repeatCooldowns && typeof src.repeatCooldowns === 'object' && !Array.isArray(src.repeatCooldowns)) {
    for (const [nodeId, ts] of Object.entries<any>(src.repeatCooldowns)) {
      if (!NODE_REPEAT_IDS.has(nodeId)) continue;
      const v = safeTimestamp(ts);
      if (v !== undefined) base.repeatCooldowns[nodeId] = v;
    }
  }
  // prep flags
  if (Array.isArray(src.prepFlags)) {
    for (const f of src.prepFlags) {
      if (typeof f === 'string' && PREP_FLAG_SET.has(f) && !base.prepFlags.includes(f)) {
        base.prepFlags.push(f);
      }
    }
  }
  // relics
  if (src.relics && typeof src.relics === 'object' && !Array.isArray(src.relics)) {
    const out: Record<string, Volume12C05RelicRecord> = {};
    for (const [rId, e] of Object.entries<any>(src.relics)) {
      const cfg = VOLUME12_C05_RELICS.find((r: any) => r.relicId === rId);
      if (!cfg || !e || typeof e !== 'object') continue;
      const at = safeTimestamp(e.acquiredAt);
      if (at === undefined) continue;
      out[rId] = {
        relicId: rId,
        name: cfg.name,
        mapId: cfg.mapId,
        sourceQuestId: cfg.sourceQuestId,
        acquiredAt: at,
      };
    }
    base.relics = out;
  }
  // main quest settled (once)
  if (src.mainQuestsSettled && typeof src.mainQuestsSettled === 'object' && !Array.isArray(src.mainQuestsSettled)) {
    for (const [qId, e] of Object.entries<any>(src.mainQuestsSettled)) {
      const cfg = VOLUME12_C05_MAIN_QUESTS.find((q: any) => q.questId === qId);
      if (!cfg || !e || typeof e !== 'object') continue;
      const at = safeTimestamp(e.settledAt);
      if (at === undefined) continue;
      base.mainQuestsSettled[qId] = { settledAt: at, sourceId: cfg.rewardSourceId };
    }
  }
  // entitlements: only source-of-truth amounts from frozen ledger
  if (src.entitlements && typeof src.entitlements === 'object' && !Array.isArray(src.entitlements)) {
    for (const [entId, e] of Object.entries<any>(src.entitlements)) {
      if (!e || typeof e !== 'object') continue;
      const row = VOLUME12_C05_LEDGER_MAP[e.sourceId];
      if (!row || typeof e.sourceId !== 'string') continue;
      if (!VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(row.category)) continue;
      if (e.category !== row.category || e.frequency !== row.frequency) continue;
      if (e.amountUnits !== row.attrUnits || !Number.isSafeInteger(e.amountUnits)) continue;
      if (
        e.configVersion !== CONFIG_VERSION ||
        (e.settlementStatus !== 'pending_impl_e' && e.settlementStatus !== 'claimed')
      ) {
        continue;
      }
      const at = safeTimestamp(e.createdAt);
      if (at === undefined || typeof e.eventId !== 'string' || !e.eventId) continue;
      const expectedId =
        row.frequency === 'once' ? `ent_${row.sourceId}` : `ent_${row.sourceId}_${e.eventId}`;
      if (entId !== expectedId) continue;
      const claimedAt = e.settlementStatus === 'claimed' ? safeTimestamp(e.claimedAt) : undefined;
      const rec: Volume12C05EntitlementRecord = {
        entitlementId: expectedId,
        sourceId: row.sourceId,
        category: row.category,
        frequency: row.frequency,
        eventId: e.eventId,
        amountUnits: row.attrUnits,
        createdAt: at,
        configVersion: CONFIG_VERSION,
        activationStage: getV12C05ActivationStageForCategory(row.category),
        settlementStatus: e.settlementStatus,
        ...(claimedAt !== undefined ? { claimedAt } : {}),
      };
      base.entitlements[entId] = rec;
      if (row.frequency === 'once' && !base.settledSourceIds.includes(row.sourceId)) {
        base.settledSourceIds.push(row.sourceId);
      }
    }
  }
  if (Array.isArray(src.settledSourceIds)) {
    for (const sid of src.settledSourceIds) {
      if (typeof sid !== 'string' || !LEDGER_SOURCE_SET.has(sid)) continue;
      const row = VOLUME12_C05_LEDGER_MAP[sid];
      if (!VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(row.category)) continue;
      if (row.frequency !== 'once') continue;
      if (!base.settledSourceIds.includes(sid)) base.settledSourceIds.push(sid);
    }
  }
  // pending item rewards (e.g. full inventory at node settlement)
  if (src.pendingItems && typeof src.pendingItems === 'object' && !Array.isArray(src.pendingItems)) {
    const out: Record<string, Volume12C05PendingItems> = {};
    for (const [sid, pe] of Object.entries<any>(src.pendingItems)) {
      if (!LEDGER_SOURCE_SET.has(sid) || !pe || !Array.isArray(pe.items)) continue;
      const items = pe.items
        .filter(
          (it: any) =>
            it && typeof it.itemId === 'string' && Number.isSafeInteger(it.count) && it.count > 0 && it.count <= 9999
        )
        .map((it: any) => ({ itemId: it.itemId, count: it.count }));
      if (items.length === 0) continue;
      const at = safeTimestamp(pe.createdAt) ?? 0;
      out[sid] = { sourceId: sid, items, createdAt: at };
    }
    base.pendingItems = out;
  }
  // world seal proof
  if (src.worldSeal && typeof src.worldSeal === 'object' && !Array.isArray(src.worldSeal)) {
    const w = src.worldSeal as any;
    const at = safeTimestamp(w.sealedAt);
    if (
      at !== undefined &&
      typeof w.sealProofId === 'string' && w.sealProofId.startsWith('v12_world_seal_') &&
      typeof w.evidenceDigest === 'string' && w.evidenceDigest.length > 0
    ) {
      const proof: Volume12C05WorldSealProof = {
        sealProofId: w.sealProofId,
        sealedAt: at,
        evidenceDigest: w.evidenceDigest,
      };
      base.worldSeal = proof;
    }
  }
  return base;
}

const VALID_ATTR_DIRECTIONS: ReadonlySet<string> = new Set(['attack', 'defense', 'health']);

export const V12_C05_ATTR_UNITS_PER_POINT = 10 as const;

export const V12_C05_ATTR_VALUES = Object.freeze({
  attack: 1.6e24,
  defense: 5.2e24,
  health: 5.2e25,
} as const);

export const V12_C05_ATTR_DIRECTIONS: readonly Volume12C05AttributeDirection[] = Object.freeze([
  'attack',
  'defense',
  'health',
]);

export const V12_C05_ALLOCATION_PRESETS: readonly number[] = Object.freeze([1, 10, 100, 1000]);

export const V12_C05_RESPEC_ENABLED = false as const;

export function getV12C05PrimordialStatBonusesFromGrowth(
  growth: Volume12C05AttributeGrowthState | undefined | null
): {
  atk: number;
  def: number;
  maxHp: number;
  allocated: { attack: number; defense: number; health: number };
} {
  const rawAlloc = growth?.allocated;
  const attack =
    rawAlloc && typeof rawAlloc.attack === 'number' && Number.isSafeInteger(rawAlloc.attack) && rawAlloc.attack > 0
      ? rawAlloc.attack
      : 0;
  const defense =
    rawAlloc && typeof rawAlloc.defense === 'number' && Number.isSafeInteger(rawAlloc.defense) && rawAlloc.defense > 0
      ? rawAlloc.defense
      : 0;
  const health =
    rawAlloc && typeof rawAlloc.health === 'number' && Number.isSafeInteger(rawAlloc.health) && rawAlloc.health > 0
      ? rawAlloc.health
      : 0;
  const atk = attack * V12_C05_ATTR_VALUES.attack;
  const def = defense * V12_C05_ATTR_VALUES.defense;
  const maxHp = health * V12_C05_ATTR_VALUES.health;
  return {
    atk: Number.isFinite(atk) && atk > 0 ? atk : 0,
    def: Number.isFinite(def) && def > 0 ? def : 0,
    maxHp: Number.isFinite(maxHp) && maxHp > 0 ? maxHp : 0,
    allocated: { attack, defense, health },
  };
}

export function createDefaultV12C05AttributeGrowthState(): Volume12C05AttributeGrowthState {
  return {
    totalEarnedUnits: 0,
    unallocatedUnits: 0,
    allocated: {
      attack: 0,
      defense: 0,
      health: 0,
    },
    claimedEntitlementIds: [],
    processedAllocationOpIds: [],
    allocations: [],
  };
}

/**
 * Fail-closed sanitization and conservation reconciliation for c05AttributeGrowth.
 * - Derives authoritative earned units strictly from verified claimed entitlements in sanitizedC05.
 * - Rejects forged/negative/float/NaN/Infinity/unsafe-integer counters and forged allocated points.
 * - Never converts forged allocated points into legal stats, and never deletes verifiable claimed balance.
 */
export function sanitizeV12C05AttributeGrowthState(
  raw: unknown,
  sanitizedC05?: Volume12C05State
): Volume12C05AttributeGrowthState {
  const base = createDefaultV12C05AttributeGrowthState();
  const claimedIds: string[] = [];
  let verifiedEarnedUnits = 0;

  if (sanitizedC05 && sanitizedC05.entitlements) {
    const claimedEntries = Object.values(sanitizedC05.entitlements)
      .filter((e) => e && e.settlementStatus === 'claimed')
      .sort((a, b) => a.createdAt - b.createdAt || a.entitlementId.localeCompare(b.entitlementId));
    for (const e of claimedEntries) {
      if (!Number.isSafeInteger(e.amountUnits) || e.amountUnits <= 0) continue;
      if (!Number.isSafeInteger(verifiedEarnedUnits + e.amountUnits)) break;
      verifiedEarnedUnits += e.amountUnits;
      claimedIds.push(e.entitlementId);
    }
  }

  // Also reconcile verified wired IMPL-A + IMPL-B + IMPL-D C06 unified reward txKeys
  // (`c06_once:*`, `c06_repeat:*`, `c06_kill:*`, `c06_idle:*`, `c06_coffin_repeat:*`) strictly using
  // frozen C06 reward amounts and mathematical bounds (never trusting arbitrary saved numbers
  // or unwired future IMPL-E categories such as achievement backfill).
  const C06_WIRED_ONCE_CATS = new Set([
    'c06_explore_main',
    'c06_explore_side',
    'c06_explore_hidden',
    'c06_explore_repeat_first',
    'c06_main_quest',
    'c06_side_quest',
    'c06_puzzle',
    'c06_purification_boss',
    'c06_copper_coffin_first',
    'c06_achievement',
  ]);
  const C06_COFFIN_REPEAT_UNITS_BY_TIER: Record<string, number> = {
    t1: 5000,
    t2: 12000,
    t3: 25000,
    t4: 60000,
  };
  const C06_IDLE_UNITS_PER_HOUR: Record<string, number> = {
    'EX-01': 3250,
    'EX-02': 5000,
    'EX-03': 8000,
    'EX-04': 12000,
  };
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const rawIds = (raw as Record<string, unknown>).claimedEntitlementIds;
    if (Array.isArray(rawIds)) {
      const seen = new Set(claimedIds);
      for (const rawTx of rawIds) {
        if (typeof rawTx !== 'string' || seen.has(rawTx)) continue;
        if (rawTx.startsWith('c06_once:')) {
          const sourceId = rawTx.slice('c06_once:'.length);
          const row = V12_C06_REWARD_ROW_MAP[sourceId];
          if (!row || row.frequency !== 'once' || !C06_WIRED_ONCE_CATS.has(row.category)) {
            continue;
          }
          const units = Math.round(row.oneTimePoints * 10);
          if (!Number.isSafeInteger(units) || units <= 0) continue;
          if (!Number.isSafeInteger(verifiedEarnedUnits + units)) break;
          verifiedEarnedUnits += units;
          claimedIds.push(rawTx);
          seen.add(rawTx);
        } else if (rawTx.startsWith('c06_repeat:')) {
          const rest = rawTx.slice('c06_repeat:'.length);
          const parts = rest.split(':');
          const sourceId = parts[0] ?? '';
          const row = V12_C06_REWARD_ROW_MAP[sourceId];
          if (
            !row ||
            row.frequency !== 'repeat' ||
            (row.category !== 'c06_explore_repeat' && row.category !== 'c06_battle_kill')
          ) {
            continue;
          }
          const units = row.repeatUnitsPerCompletion;
          if (!Number.isSafeInteger(units) || units <= 0) continue;
          if (!Number.isSafeInteger(verifiedEarnedUnits + units)) break;
          verifiedEarnedUnits += units;
          claimedIds.push(rawTx);
          seen.add(rawTx);
        } else if (rawTx.startsWith('c06_kill:')) {
          const parts = rawTx.slice('c06_kill:'.length).split(':');
          const sourceId = parts[0] ?? '';
          const row = V12_C06_REWARD_ROW_MAP[sourceId];
          if (!row || row.frequency !== 'repeat' || row.category !== 'c06_battle_kill') {
            continue;
          }
          const units = row.repeatUnitsPerCompletion;
          if (!Number.isSafeInteger(units) || units <= 0) continue;
          if (!Number.isSafeInteger(verifiedEarnedUnits + units)) break;
          verifiedEarnedUnits += units;
          claimedIds.push(rawTx);
          seen.add(rawTx);
        } else if (rawTx.startsWith('c06_idle:')) {
          // Format: c06_idle:${mapCode}:${startMs}:${settledCycles}:${units}
          const parts = rawTx.slice('c06_idle:'.length).split(':');
          if (parts.length !== 4) continue;
          const [mapCode, startStr, cyclesStr, unitsStr] = parts;
          const unitsPerHour = C06_IDLE_UNITS_PER_HOUR[mapCode];
          if (!unitsPerHour) continue;
          const startMs = Number(startStr);
          const settledCycles = Number(cyclesStr);
          const units = Number(unitsStr);
          if (
            !Number.isSafeInteger(startMs) ||
            startMs < 0 ||
            startMs > MAX_CLOCK ||
            !Number.isSafeInteger(settledCycles) ||
            settledCycles <= 0 ||
            !Number.isSafeInteger(units) ||
            units <= 0
          ) {
            continue;
          }
          const minUnits = Math.floor((settledCycles * unitsPerHour) / 60);
          const maxUnits = Math.ceil((settledCycles * unitsPerHour) / 60);
          if (units < minUnits || units > maxUnits) continue;
          if (!Number.isSafeInteger(verifiedEarnedUnits + units)) break;
          verifiedEarnedUnits += units;
          claimedIds.push(rawTx);
          seen.add(rawTx);
        } else if (rawTx.startsWith('c06_coffin_repeat:')) {
          // Format: c06_coffin_repeat:t${tier}:${ts}:${killSeq}
          const parts = rawTx.slice('c06_coffin_repeat:'.length).split(':');
          if (parts.length !== 3) continue;
          const [tierKey, tsStr, seqStr] = parts;
          const units = C06_COFFIN_REPEAT_UNITS_BY_TIER[tierKey];
          if (!units) continue;
          const tsVal = Number(tsStr);
          const seqVal = Number(seqStr);
          if (
            !Number.isSafeInteger(tsVal) ||
            tsVal < 0 ||
            tsVal > MAX_CLOCK ||
            !Number.isSafeInteger(seqVal) ||
            seqVal <= 0
          ) {
            continue;
          }
          if (!Number.isSafeInteger(verifiedEarnedUnits + units)) break;
          verifiedEarnedUnits += units;
          claimedIds.push(rawTx);
          seen.add(rawTx);
        }
      }
    }
  }

  base.claimedEntitlementIds = claimedIds;
  base.totalEarnedUnits = verifiedEarnedUnits;
  base.unallocatedUnits = verifiedEarnedUnits;

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return base;
  }

  const src = raw as Record<string, any>;
  const rawAlloc =
    src.allocated && typeof src.allocated === 'object' && !Array.isArray(src.allocated)
      ? (src.allocated as Record<string, unknown>)
      : null;

  if (rawAlloc) {
    const atkValid =
      typeof rawAlloc.attack === 'number' && Number.isSafeInteger(rawAlloc.attack) && rawAlloc.attack >= 0;
    const defValid =
      typeof rawAlloc.defense === 'number' && Number.isSafeInteger(rawAlloc.defense) && rawAlloc.defense >= 0;
    const hpValid =
      typeof rawAlloc.health === 'number' && Number.isSafeInteger(rawAlloc.health) && rawAlloc.health >= 0;

    if (atkValid && defValid && hpValid) {
      const atk = rawAlloc.attack as number;
      const def = rawAlloc.defense as number;
      const hp = rawAlloc.health as number;
      const totalPts = atk + def + hp;
      const allocatedUnits = totalPts * 10;
      if (
        Number.isSafeInteger(totalPts) &&
        Number.isSafeInteger(allocatedUnits) &&
        allocatedUnits >= 0 &&
        allocatedUnits <= verifiedEarnedUnits
      ) {
        base.allocated = { attack: atk, defense: def, health: hp };
        base.unallocatedUnits = verifiedEarnedUnits - allocatedUnits;
      }
    }
  }

  if (Array.isArray(src.processedAllocationOpIds)) {
    const seen = new Set<string>();
    for (const id of src.processedAllocationOpIds) {
      if (typeof id === 'string' && id.trim().length > 0 && id.length <= 128 && !seen.has(id)) {
        seen.add(id);
        base.processedAllocationOpIds.push(id);
      }
    }
  }

  if (Array.isArray(src.allocations)) {
    const validLogs: Volume12C05AllocationAuditEntry[] = [];
    for (const entry of src.allocations) {
      if (!entry || typeof entry !== 'object') continue;
      if (typeof entry.operationId !== 'string' || !entry.operationId.trim()) continue;
      if (typeof entry.direction !== 'string' || !VALID_ATTR_DIRECTIONS.has(entry.direction)) continue;
      if (typeof entry.points !== 'number' || !Number.isSafeInteger(entry.points) || entry.points <= 0) continue;
      if (entry.unitsSpent !== entry.points * 10 || !Number.isSafeInteger(entry.unitsSpent)) continue;
      const at = safeTimestamp(entry.allocatedAt);
      if (at === undefined) continue;
      validLogs.push({
        operationId: entry.operationId,
        direction: entry.direction as Volume12C05AttributeDirection,
        points: entry.points,
        unitsSpent: entry.unitsSpent,
        allocatedAt: at,
      });
    }
    base.allocations = validLogs;
  }

  return base;
}
