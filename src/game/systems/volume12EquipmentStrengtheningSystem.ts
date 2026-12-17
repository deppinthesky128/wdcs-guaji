// Stage XII-CONTENT-05-IMPL-A2 — 祭道炼器·本源淬炼（第十二卷高阶装备合法强化系统）
// 权威后端：所有强化必须经 executeV12EquipmentStrengthening；调用方只给出装备实例 uid 与目标模式，
// 成本/上限/属性均由生产配置与 computeDerivedStats 计算，不接受调用方提供的材料清单或数值。
import type {
  EquipmentSlot,
  GameState,
  InventoryItem,
  Volume12AuthorityLevel,
} from '../types';
import { ITEMS } from '../data/items';
import {
  V12_STRENGTHENING_CAP_BY_AUTHORITY,
  V12_STRENGTHENING_COST_BY_LEVEL,
  V12_STRENGTHENING_LEVEL_COSTS,
  V12_STRENGTHENING_MAX_LEVEL,
  V12_STRENGTHENING_OPEN_AUTHORITY,
  V12_STRENGTHENING_REGISTERED_IDS,
  V12_STRENGTHENING_REGISTRY,
} from '../data/volume12StrengtheningData';
import { computeDerivedStats } from './statsSystem';
import {
  checkV12OperationAuthority,
  isV12OfflineSettlementInProgress,
  normalizeV12AuthorityLevel,
} from './volume12System';
import { getItemCount, removeItemFromInventory } from './inventorySystem';
import { isModEnabled } from './modSystem';
import { parseStoredEnhanceLevel } from './volume12StrengtheningState';

export const V12_STRENGTHENING_FEATURE_KEY = 'v12_c05_a2_equipment_strengthening' as const;

export interface V12StrengtheningMaterialCost {
  itemId: string;
  name: string;
  count: number;
  have: number;
  enough: boolean;
}

export interface V12StrengtheningStepCost {
  level: number;
  stageName: string;
  minAuthority: Volume12AuthorityLevel;
  costs: V12StrengtheningMaterialCost[];
}

export interface V12StrengtheningLocatedInstance {
  eq: InventoryItem;
  location: 'inventory' | 'equipment';
  slot: EquipmentSlot | null;
  inventoryIndex: number | null;
  duplicate: boolean;
}

const EQUIPMENT_SLOT_KEYS: readonly EquipmentSlot[] = [
  'weapon', 'helmet', 'top', 'bottom', 'shoes', 'belt', 'cloak', 'shoulder', 'gloves', 'necklace',
  'ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6',
];

export function getV12StrengtheningCapForAuthority(level: Volume12AuthorityLevel | string | null | undefined): number {
  const norm = normalizeV12AuthorityLevel(level);
  return V12_STRENGTHENING_CAP_BY_AUTHORITY[norm] ?? 0;
}

export function getV12StrengtheningStageName(level: number): string | null {
  if (!Number.isInteger(level) || level < 1 || level > V12_STRENGTHENING_MAX_LEVEL) return null;
  return V12_STRENGTHENING_COST_BY_LEVEL[level]?.stageName ?? null;
}

export function isV12StrengtheningRegisteredItem(itemId: string): boolean {
  return Object.prototype.hasOwnProperty.call(V12_STRENGTHENING_REGISTRY, itemId);
}

/** 定位具体装备实例（行囊或已穿戴槽位）；uid 重复出现视为歧义，拒绝强化。 */
export function locateV12EquipmentInstance(state: GameState, uid: string): V12StrengtheningLocatedInstance | null {
  if (typeof uid !== 'string' || uid.length === 0 || uid.length > 128) return null;
  const matches: V12StrengtheningLocatedInstance[] = [];
  const inv = Array.isArray(state.inventory) ? state.inventory : [];
  for (let i = 0; i < inv.length; i++) {
    const it = inv[i];
    if (it && it.uid === uid) matches.push({ eq: it, location: 'inventory', slot: null, inventoryIndex: i, duplicate: false });
  }
  const eqMap = state.equipment ?? ({} as GameState['equipment']);
  for (const slot of EQUIPMENT_SLOT_KEYS) {
    const it = eqMap[slot];
    if (it && it.uid === uid) matches.push({ eq: it, location: 'equipment', slot, inventoryIndex: null, duplicate: false });
  }
  if (matches.length === 0) return null;
  if (matches.length > 1) return { ...matches[0], duplicate: true };
  return matches[0];
}

export interface V12EquipmentStrengtheningEligibility {
  ok: boolean;
  code: string;
  reason?: string;
  uid: string;
  itemId: string | null;
  name: string | null;
  tier: number | null;
  location: 'inventory' | 'equipment' | null;
  slot: EquipmentSlot | null;
  currentLevel: number;
  authorityLevel: Volume12AuthorityLevel;
  cap: number;
  maxTargetLevel: number;
  atCap: boolean;
  registered: boolean;
}

function failEligibility(
  base: Partial<V12EquipmentStrengtheningEligibility> & { uid: string; code: string; reason: string }
): V12EquipmentStrengtheningEligibility {
  return {
    ok: false,
    code: base.code,
    reason: base.reason,
    uid: base.uid,
    itemId: base.itemId ?? null,
    name: base.name ?? null,
    tier: base.tier ?? null,
    location: base.location ?? null,
    slot: base.slot ?? null,
    currentLevel: base.currentLevel ?? 0,
    authorityLevel: base.authorityLevel ?? 'P0',
    cap: base.cap ?? 0,
    maxTargetLevel: base.maxTargetLevel ?? 0,
    atCap: base.atCap ?? false,
    registered: base.registered ?? false,
  };
}

/**
 * 只读资格判定（Fail-Closed）：
 * P4 以下不开放；权限上限按实证有效权限计算；未注册装备 / 不存在的实例 / 非法强化值 / 战斗与终局战斗进行中一律拒绝。
 */
export function getV12EquipmentStrengtheningEligibility(
  state: GameState,
  uid: string,
  options?: { now?: number }
): V12EquipmentStrengtheningEligibility {
  const located = locateV12EquipmentInstance(state, uid);
  if (!located) {
    return failEligibility({ uid, code: 'INSTANCE_NOT_FOUND', reason: '未找到对应装备实例（必须为行囊或装备槽中的真实实例 uid）。' });
  }
  if (located.duplicate) {
    return failEligibility({ uid, code: 'AMBIGUOUS_INSTANCE', reason: '装备实例 uid 重复，无法确定强化对象。' });
  }
  const eq = located.eq;
  const def = ITEMS[eq.itemId];
  if (!def || def.category !== 'equipment') {
    return failEligibility({ uid, code: 'NOT_EQUIPMENT', reason: '目标物品不是装备。', location: located.location, slot: located.slot, itemId: eq.itemId });
  }
  if (def.modId && !isModEnabled(state, def.modId)) {
    return failEligibility({ uid, code: 'MOD_DISABLED', reason: '对应 Mod 未启用，该装备不生效且不可强化。', itemId: eq.itemId, name: def.name, location: located.location, slot: located.slot });
  }
  const registered = isV12StrengtheningRegisteredItem(eq.itemId);
  const reg = V12_STRENGTHENING_REGISTRY[eq.itemId];
  if (!registered) {
    return failEligibility({
      uid, code: 'UNREGISTERED_EQUIPMENT',
      reason: '该装备不在第十二卷高阶装备强化注册表内（前十一卷及普通装备保持原行为，不可强化）。',
      itemId: eq.itemId, name: def.name, location: located.location, slot: located.slot,
    });
  }
  const gate = checkV12OperationAuthority(state, 'equipment_strengthening', uid, options?.now);
  const authorityLevel = gate.currentLevel;
  const cap = getV12StrengtheningCapForAuthority(authorityLevel);
  let currentLevel = 0;
  if (eq.enhanceLevel !== undefined && eq.enhanceLevel !== null) {
    const parsed = parseStoredEnhanceLevel(eq.enhanceLevel);
    if (parsed === null) {
      return failEligibility({
        uid, code: 'INVALID_ENHANCE_LEVEL', reason: '装备当前强化等级为非法值（须为 0..20 的整数），请先经存档归一化修复。',
        itemId: eq.itemId, name: def.name, tier: reg.tier, location: located.location, slot: located.slot,
        authorityLevel, cap, registered: true,
      });
    }
    currentLevel = parsed;
  }
  if (!gate.ok) {
    return failEligibility({
      uid, code: 'AUTHORITY_DENIED', reason: gate.reason ?? '当前状态无权执行祭道炼器·本源淬炼。',
      itemId: eq.itemId, name: def.name, tier: reg.tier, location: located.location, slot: located.slot,
      currentLevel, authorityLevel, cap, registered: true,
    });
  }
  if (cap <= 0) {
    return failEligibility({
      uid, code: 'AUTHORITY_TOO_LOW',
      reason: `祭道炼器·本源淬炼自 ${V12_STRENGTHENING_OPEN_AUTHORITY} 起开放（当前有效权限 ${authorityLevel}）。`,
      itemId: eq.itemId, name: def.name, tier: reg.tier, location: located.location, slot: located.slot,
      currentLevel, authorityLevel, cap, registered: true,
    });
  }
  if (state.combat?.activeMonsterId || state.activity?.type === 'combat') {
    return failEligibility({
      uid, code: 'BLOCKED_IN_COMBAT', reason: '战斗中禁止强化装备（防止修改战斗快照）。',
      itemId: eq.itemId, name: def.name, tier: reg.tier, location: located.location, slot: located.slot,
      currentLevel, authorityLevel, cap, registered: true,
    });
  }
  if (state.volume12?.altarFinalBattle?.active) {
    return failEligibility({
      uid, code: 'BLOCKED_IN_ALTAR_FINAL_BATTLE', reason: '原初终极祭坛终局战斗进行中禁止强化装备（防止修改终局战斗快照）。',
      itemId: eq.itemId, name: def.name, tier: reg.tier, location: located.location, slot: located.slot,
      currentLevel, authorityLevel, cap, registered: true,
    });
  }
  if (isV12OfflineSettlementInProgress(state)) {
    return failEligibility({
      uid, code: 'BLOCKED_IN_OFFLINE_SETTLEMENT', reason: '离线结算进行中禁止强化装备（不开放离线自动强化）。',
      itemId: eq.itemId, name: def.name, tier: reg.tier, location: located.location, slot: located.slot,
      currentLevel, authorityLevel, cap, registered: true,
    });
  }
  if (currentLevel > cap) {
    return failEligibility({
      uid, code: 'LEVEL_EXCEEDS_AUTHORITY_CAP',
      reason: `当前强化等级 +${currentLevel} 超出该权限允许上限 +${cap}，不可继续强化。`,
      itemId: eq.itemId, name: def.name, tier: reg.tier, location: located.location, slot: located.slot,
      currentLevel, authorityLevel, cap, registered: true, atCap: true,
    });
  }
  return {
    ok: true, code: 'ELIGIBLE', uid, itemId: eq.itemId, name: def.name, tier: reg.tier,
    location: located.location, slot: located.slot,
    currentLevel, authorityLevel, cap, maxTargetLevel: cap,
    atCap: currentLevel >= cap, registered: true,
  };
}

/** 逐级累计成本（纯函数，权威成本表）；不接收调用方传入的任何成本。 */
export function getV12StrengtheningCostForRange(
  fromLevel: number,
  toLevelExclusiveOrInclusive: number,
  inclusive = true
): { ok: boolean; reason?: string; steps: { level: number; stageName: string; minAuthority: Volume12AuthorityLevel; costs: { itemId: string; name: string; count: number }[] }[]; totals: Record<string, number> } {
  const empty = { ok: false, steps: [], totals: {} };
  if (!Number.isInteger(fromLevel) || fromLevel < 0 || fromLevel > V12_STRENGTHENING_MAX_LEVEL) {
    return { ...empty, reason: '起始强化等级非法。' };
  }
  const target = inclusive ? toLevelExclusiveOrInclusive : toLevelExclusiveOrInclusive - 1;
  if (!Number.isInteger(target) || target <= fromLevel) {
    return { ...empty, reason: '目标强化等级必须高于当前等级。' };
  }
  if (target > V12_STRENGTHENING_MAX_LEVEL) {
    return { ...empty, reason: `目标强化等级超过系统上限 +${V12_STRENGTHENING_MAX_LEVEL}。` };
  }
  const steps: { level: number; stageName: string; minAuthority: Volume12AuthorityLevel; costs: { itemId: string; name: string; count: number }[] }[] = [];
  const totals: Record<string, number> = {};
  for (let lv = fromLevel + 1; lv <= target; lv++) {
    const def = V12_STRENGTHENING_COST_BY_LEVEL[lv];
    if (!def) return { ...empty, reason: `缺少 +${lv} 强化成本配置。` };
    const costs = def.costs.map((c) => ({ itemId: c.itemId, name: c.name, count: c.count }));
    for (const c of costs) totals[c.itemId] = (totals[c.itemId] ?? 0) + c.count;
    steps.push({ level: lv, stageName: def.stageName, minAuthority: def.minAuthority, costs });
  }
  return { ok: true, steps, totals };
}

export interface V12EquipmentStrengtheningCostPlan {
  ok: boolean;
  code: string;
  reason?: string;
  eligibility: V12EquipmentStrengtheningEligibility;
  fromLevel: number;
  targetLevel: number;
  steps: V12StrengtheningStepCost[];
  cumulativeCosts: V12StrengtheningMaterialCost[];
  totalMaterialUnits: number;
  affordable: boolean;
}

function buildPlan(
  state: GameState,
  eligibility: V12EquipmentStrengtheningEligibility,
  targetLevel: number
): V12EquipmentStrengtheningCostPlan {
  const base: V12EquipmentStrengtheningCostPlan = {
    ok: false, code: 'INVALID_TARGET', eligibility,
    fromLevel: eligibility.currentLevel, targetLevel, steps: [], cumulativeCosts: [], totalMaterialUnits: 0, affordable: false,
  };
  if (!eligibility.ok) return { ...base, code: eligibility.code, reason: eligibility.reason };
  if (!Number.isInteger(targetLevel) || targetLevel <= eligibility.currentLevel) {
    return { ...base, reason: '目标强化等级必须为高于当前等级的整数。' };
  }
  if (targetLevel > V12_STRENGTHENING_MAX_LEVEL) {
    return { ...base, code: 'EXCEEDS_SYSTEM_MAX', reason: `目标强化等级超过系统上限 +${V12_STRENGTHENING_MAX_LEVEL}。` };
  }
  if (targetLevel > eligibility.cap) {
    return {
      ...base, code: 'EXCEEDS_AUTHORITY_CAP',
      reason: `当前有效权限 ${eligibility.authorityLevel} 的强化上限为 +${eligibility.cap}，无法强化至 +${targetLevel}。`,
    };
  }
  const range = getV12StrengtheningCostForRange(eligibility.currentLevel, targetLevel);
  if (!range.ok) return { ...base, code: 'CONFIG_MISSING', reason: range.reason };
  const steps: V12StrengtheningStepCost[] = range.steps.map((s) => {
    const def = V12_STRENGTHENING_COST_BY_LEVEL[s.level];
    return {
      level: s.level, stageName: def.stageName, minAuthority: def.minAuthority,
      costs: def.costs.map((c) => {
        const have = getItemCount(state, c.itemId);
        return { itemId: c.itemId, name: c.name, count: c.count, have, enough: have >= c.count };
      }),
    };
  });
  const cumulativeCosts: V12StrengtheningMaterialCost[] = Object.entries(range.totals).map(([itemId, count]) => {
    const have = getItemCount(state, itemId);
    return { itemId, name: ITEMS[itemId]?.name ?? itemId, count, have, enough: have >= count };
  });
  const affordable = cumulativeCosts.every((c) => c.count > 0 && c.have >= c.count);
  return {
    ok: true, code: affordable ? 'READY' : 'INSUFFICIENT_MATERIALS', reason: affordable ? undefined : '强化材料不足。',
    eligibility, fromLevel: eligibility.currentLevel, targetLevel, steps, cumulativeCosts,
    totalMaterialUnits: cumulativeCosts.reduce((a, c) => a + c.count, 0), affordable,
  };
}

/** 计算从当前等级强化至指定等级的完整成本与可负担性（含逐级明细）。 */
export function getV12EquipmentStrengtheningCost(
  state: GameState,
  uid: string,
  targetLevel: number,
  options?: { now?: number }
): V12EquipmentStrengtheningCostPlan {
  const eligibility = getV12EquipmentStrengtheningEligibility(state, uid, options);
  return buildPlan(state, eligibility, targetLevel);
}

function summarizeStats(state: GameState) {
  const d = computeDerivedStats(state);
  return {
    atk: d.atk, def: d.def, maxHp: d.maxHp, maxQi: d.maxQi,
    attackSpeed: d.attackSpeed, critRate: d.critRate, critDmg: d.critDmg,
    combatPower: d.combatPower,
  };
}

/** 只读属性预览：在浅拷贝状态上替换目标实例强化等级后调用生产 computeDerivedStats，绝不写回原状态。 */
export function getV12EquipmentStrengtheningPreview(
  state: GameState,
  uid: string,
  targetLevel: number,
  options?: { now?: number }
): {
  ok: boolean;
  reason?: string;
  fromLevel: number;
  targetLevel: number;
  equipped: boolean;
  before: ReturnType<typeof summarizeStats>;
  after: ReturnType<typeof summarizeStats>;
  delta: { atk: number; def: number; maxHp: number; combatPower: number };
  pct: { atk: number; def: number; maxHp: number; combatPower: number };
} {
  const eligibility = getV12EquipmentStrengtheningEligibility(state, uid, options);
  const located = locateV12EquipmentInstance(state, uid);
  const before = summarizeStats(state);
  const zeroDelta = { atk: 0, def: 0, maxHp: 0, combatPower: 0 };
  if (!eligibility.ok || !located) {
    return {
      ok: false, reason: eligibility.reason, fromLevel: eligibility.currentLevel, targetLevel,
      equipped: false, before, after: before, delta: zeroDelta, pct: zeroDelta,
    };
  }
  if (!Number.isInteger(targetLevel) || targetLevel < eligibility.currentLevel || targetLevel > eligibility.cap) {
    return {
      ok: false, reason: '预览目标等级超出当前权限上限或低于当前等级。', fromLevel: eligibility.currentLevel, targetLevel,
      equipped: located.location === 'equipment', before, after: before, delta: zeroDelta, pct: zeroDelta,
    };
  }
  if (located.location !== 'equipment' || !located.slot) {
    // 行囊中未穿戴：不进入面板属性，预览变化为 0（仍返回合法预览对象）。
    return {
      ok: true, fromLevel: eligibility.currentLevel, targetLevel, equipped: false,
      before, after: before, delta: zeroDelta, pct: zeroDelta,
    };
  }
  const slot = located.slot;
  const previewState: GameState = {
    ...state,
    equipment: { ...state.equipment, [slot]: { ...located.eq, enhanceLevel: targetLevel } },
  };
  const after = summarizeStats(previewState);
  const delta = {
    atk: after.atk - before.atk,
    def: after.def - before.def,
    maxHp: after.maxHp - before.maxHp,
    combatPower: after.combatPower - before.combatPower,
  };
  const pct = {
    atk: before.atk ? delta.atk / before.atk : 0,
    def: before.def ? delta.def / before.def : 0,
    maxHp: before.maxHp ? delta.maxHp / before.maxHp : 0,
    combatPower: before.combatPower ? delta.combatPower / before.combatPower : 0,
  };
  return { ok: true, fromLevel: eligibility.currentLevel, targetLevel, equipped: true, before, after, delta, pct };
}

export type V12EquipmentStrengtheningMode = 'next' | 'count' | 'target' | 'affordable';

export interface V12EquipmentStrengtheningRequest {
  uid: string;
  mode: V12EquipmentStrengtheningMode;
  /** mode='count' 时的强化次数（整数 1..20） */
  count?: number;
  /** mode='target' 时的目标等级（整数 1..20） */
  targetLevel?: number;
  /** 可选幂等操作凭证；同凭证重复提交将明确拒绝且不重复扣费。 */
  opId?: string;
}

export interface V12EquipmentStrengtheningResult {
  ok: boolean;
  code: string;
  message: string;
  uid: string;
  itemId: string | null;
  fromLevel: number;
  toLevel: number;
  spent: { itemId: string; name: string; count: number }[];
  totalMaterialUnits: number;
  authorityLevel: Volume12AuthorityLevel;
  cap: number;
  stageName: string | null;
  duplicate?: boolean;
}

function rejectResult(
  state: GameState,
  req: V12EquipmentStrengtheningRequest,
  code: string,
  message: string,
  extra?: Partial<V12EquipmentStrengtheningResult>
): V12EquipmentStrengtheningResult {
  const elig = getV12EquipmentStrengtheningEligibility(state, req.uid);
  const located = locateV12EquipmentInstance(state, req.uid);
  return {
    ok: false, code, message, uid: typeof req.uid === 'string' ? req.uid : '',
    itemId: located?.eq?.itemId ?? elig.itemId ?? null,
    fromLevel: elig.currentLevel, toLevel: elig.currentLevel,
    spent: [], totalMaterialUnits: 0,
    authorityLevel: elig.authorityLevel, cap: elig.cap,
    stageName: getV12StrengtheningStageName(elig.currentLevel),
    ...extra,
  };
}

/**
 * 权威强化操作（单次 / 批量 / 指定等级 / 可负担上限）：
 * 1) 逐级累计成本由冻结配置计算；2) 一次性校验全部材料与上限；3) 原子扣除全部材料并写入同一实例 enhanceLevel；
 * 4) 不直接写入任何基础属性，派生属性由生产 computeDerivedStats 重新计算；5) opId 幂等防重放。
 */
export function executeV12EquipmentStrengthening(
  state: GameState,
  request: V12EquipmentStrengtheningRequest,
  now?: number
): V12EquipmentStrengtheningResult {
  if (!request || typeof request !== 'object') {
    return rejectResult(state, { uid: '', mode: 'next' }, 'INVALID_REQUEST', '强化请求格式非法。');
  }
  const uid = request.uid;
  const eligibility = getV12EquipmentStrengtheningEligibility(state, uid, { now });
  if (!eligibility.ok) {
    return rejectResult(state, request, eligibility.code, eligibility.reason ?? '当前不可强化该装备。');
  }
  const located = locateV12EquipmentInstance(state, uid);
  if (!located) return rejectResult(state, request, 'INSTANCE_NOT_FOUND', '未找到对应装备实例。');
  const eq = located.eq;

  // 幂等凭证校验（在任何写操作之前）
  const opId = typeof request.opId === 'string' && request.opId.length > 0 ? request.opId : null;
  if (opId !== null && !/^[A-Za-z0-9_:\-.]{1,96}$/.test(opId)) {
    return rejectResult(state, request, 'INVALID_OP_ID', '操作凭证格式非法。');
  }
  const v12 = state.volume12;
  if (opId && v12?.strengthening?.processedOpIds?.includes(opId)) {
    return rejectResult(state, request, 'DUPLICATE_OPERATION', '该强化操作凭证已处理（幂等拒绝，不重复扣费）。', { duplicate: true });
  }

  if (eligibility.atCap || eligibility.currentLevel >= eligibility.cap) {
    return rejectResult(state, request, 'ALREADY_AT_AUTHORITY_CAP', `当前权限 ${eligibility.authorityLevel} 的强化上限 +${eligibility.cap} 已达成。`);
  }

  const current = eligibility.currentLevel;
  let targetLevel: number;
  switch (request.mode) {
    case 'next':
      targetLevel = current + 1;
      break;
    case 'count': {
      const count = request.count;
      if (typeof count !== 'number' || !Number.isInteger(count) || count < 1 || count > V12_STRENGTHENING_MAX_LEVEL) {
        return rejectResult(state, request, 'INVALID_COUNT', '批量强化次数必须为 1..20 的整数。');
      }
      targetLevel = current + count;
      break;
    }
    case 'target': {
      const t = request.targetLevel;
      if (typeof t !== 'number' || !Number.isInteger(t)) {
        return rejectResult(state, request, 'INVALID_TARGET', '目标强化等级必须为整数。');
      }
      if (t <= current) return rejectResult(state, request, 'TARGET_NOT_HIGHER', '目标强化等级必须高于当前等级（不开放降级）。');
      if (t > V12_STRENGTHENING_MAX_LEVEL) return rejectResult(state, request, 'EXCEEDS_SYSTEM_MAX', `目标强化等级超过系统上限 +${V12_STRENGTHENING_MAX_LEVEL}。`);
      targetLevel = t;
      break;
    }
    case 'affordable': {
      let best = current;
      for (let lv = current + 1; lv <= eligibility.cap; lv++) {
        const plan = buildPlan(state, eligibility, lv);
        if (plan.ok && plan.affordable) best = lv;
        else break;
      }
      if (best === current) {
        return rejectResult(state, request, 'INSUFFICIENT_MATERIALS', '材料不足，当前无法负担下一级强化。');
      }
      targetLevel = best;
      break;
    }
    default:
      return rejectResult(state, request, 'INVALID_MODE', '未知的强化模式。');
  }

  if (targetLevel > eligibility.cap) {
    return rejectResult(state, request, 'EXCEEDS_AUTHORITY_CAP', `当前有效权限 ${eligibility.authorityLevel} 的强化上限为 +${eligibility.cap}，无法强化至 +${targetLevel}。`);
  }
  const plan = buildPlan(state, eligibility, targetLevel);
  if (!plan.ok) return rejectResult(state, request, plan.code, plan.reason ?? '强化成本计算失败。');
  if (!plan.affordable) {
    const missing = plan.cumulativeCosts.filter((c) => !c.enough).map((c) => `${c.name} 需 ${c.count} / 持有 ${c.have}`);
    return rejectResult(state, request, 'INSUFFICIENT_MATERIALS', `强化材料不足：${missing.join('；')}。`);
  }

  // 原子事务：二次校验全部材料后统一扣除，再写入实例强化等级。
  for (const c of plan.cumulativeCosts) {
    if (getItemCount(state, c.itemId) < c.count) {
      return rejectResult(state, request, 'INSUFFICIENT_MATERIALS', '强化材料在校验后发生变化，已中止且未产生任何扣费。');
    }
  }
  const spent: { itemId: string; name: string; count: number }[] = [];
  for (const c of plan.cumulativeCosts) {
    const ok = removeItemFromInventory(state, c.itemId, c.count);
    if (!ok) {
      // 理论上不可达（已双重校验）；保持原子性：不做进一步部分写入（removeItem 仅在足量时修改）。
      return rejectResult(state, request, 'TRANSACTION_ABORTED', '强化事务异常中止。');
    }
    spent.push({ itemId: c.itemId, name: c.name, count: c.count });
  }
  eq.enhanceLevel = targetLevel;

  if (v12) {
    const st = v12.strengthening ?? { processedOpIds: [], totalOperations: 0, lastOpAt: null };
    const processed = Array.isArray(st.processedOpIds) ? st.processedOpIds.slice() : [];
    if (opId) {
      processed.push(opId);
      while (processed.length > 50) processed.shift();
    }
    const ts = typeof now === 'number' && Number.isFinite(now) && now > 0 ? Math.floor(now) : Date.now();
    v12.strengthening = {
      processedOpIds: processed,
      totalOperations: Math.min(1_000_000_000, (Number.isFinite(st.totalOperations) ? Math.floor(st.totalOperations) : 0) + 1),
      lastOpAt: ts,
    };
  }

  const stageName = getV12StrengtheningStageName(targetLevel);
  return {
    ok: true, code: 'STRENGTHENED',
    message: `【祭道炼器·本源淬炼】${ITEMS[eq.itemId]?.name ?? eq.itemId} 强化 +${current} → +${targetLevel}（${stageName ?? ''}），消耗 ${spent.map((s) => `${s.name}×${s.count}`).join('、')}。`,
    uid, itemId: eq.itemId, fromLevel: current, toLevel: targetLevel,
    spent, totalMaterialUnits: plan.totalMaterialUnits,
    authorityLevel: eligibility.authorityLevel, cap: eligibility.cap, stageName,
  };
}

/** 保存/读档归一化：仅保留 0..20 的整数强化等级；非法值（负数/小数/NaN/Infinity/错误类型/超上限）归 0。 */
export function sanitizeV12EquipmentEnhanceLevels(state: GameState): void {
  const fix = (eq: InventoryItem | undefined | null) => {
    if (!eq || typeof eq !== 'object') return;
    if (!Object.prototype.hasOwnProperty.call(eq, 'enhanceLevel')) return;
    const parsed = parseStoredEnhanceLevel(eq.enhanceLevel);
    eq.enhanceLevel = parsed === null ? 0 : parsed;
  };
  if (Array.isArray(state.inventory)) for (const it of state.inventory) fix(it);
  const eqMap = state.equipment;
  if (eqMap && typeof eqMap === 'object') {
    for (const slot of EQUIPMENT_SLOT_KEYS) fix(eqMap[slot]);
  }
}

export interface V12StrengtheningOverviewRow {
  uid: string;
  itemId: string;
  name: string;
  slot: string;
  tier: number;
  location: 'inventory' | 'equipment';
  equipped: boolean;
  currentLevel: number;
  cap: number;
  authorityLevel: Volume12AuthorityLevel;
  atCap: boolean;
  stageName: string | null;
  nextLevel: number | null;
  nextStageName: string | null;
  nextCosts: V12StrengtheningMaterialCost[];
  nextAffordable: boolean;
  previewNext: { atk: number; def: number; maxHp: number; combatPower: number } | null;
}

/** 只读总览（供 UI 使用）：列出玩家持有的全部注册装备实例及其下一级成本与预览。 */
export function getV12EquipmentStrengtheningOverview(state: GameState, options?: { now?: number }): {
  systemName: string;
  authorityLevel: Volume12AuthorityLevel;
  cap: number;
  openAuthority: Volume12AuthorityLevel;
  rows: V12StrengtheningOverviewRow[];
  registeredCount: number;
} {
  const rows: V12StrengtheningOverviewRow[] = [];
  const seen = new Set<string>();
  const push = (eq: InventoryItem | undefined | null, location: 'inventory' | 'equipment') => {
    if (!eq || typeof eq.uid !== 'string' || seen.has(eq.uid)) return;
    if (!isV12StrengtheningRegisteredItem(eq.itemId)) return;
    seen.add(eq.uid);
    const elig = getV12EquipmentStrengtheningEligibility(state, eq.uid, options);
    if (!elig.registered || elig.code === 'NOT_EQUIPMENT' || elig.code === 'AMBIGUOUS_INSTANCE' || elig.code === 'INSTANCE_NOT_FOUND') return;
    const currentLevel = elig.currentLevel;
    const nextLevel = !elig.atCap && elig.ok ? currentLevel + 1 : null;
    let nextCosts: V12StrengtheningMaterialCost[] = [];
    let nextAffordable = false;
    let previewNext: V12StrengtheningOverviewRow['previewNext'] = null;
    if (nextLevel !== null) {
      const plan = buildPlan(state, elig, nextLevel);
      if (plan.ok) {
        const lastStep = plan.steps[plan.steps.length - 1];
        nextCosts = lastStep ? lastStep.costs : [];
        nextAffordable = plan.affordable;
      }
      const pv = getV12EquipmentStrengtheningPreview(state, eq.uid, nextLevel, options);
      if (pv.ok) previewNext = pv.delta;
    }
    rows.push({
      uid: eq.uid, itemId: eq.itemId, name: ITEMS[eq.itemId]?.name ?? eq.itemId, slot: ITEMS[eq.itemId]?.slot ?? '',
      tier: elig.tier ?? 0, location, equipped: location === 'equipment',
      currentLevel, cap: elig.cap, authorityLevel: elig.authorityLevel, atCap: elig.atCap,
      stageName: getV12StrengtheningStageName(currentLevel),
      nextLevel, nextStageName: nextLevel !== null ? getV12StrengtheningStageName(nextLevel) : null,
      nextCosts, nextAffordable, previewNext,
    });
  };
  if (Array.isArray(state.inventory)) for (const it of state.inventory) push(it, 'inventory');
  const eqMap = state.equipment ?? ({} as GameState['equipment']);
  for (const slot of EQUIPMENT_SLOT_KEYS) {
    const eq = eqMap[slot];
    if (eq) {
      // 已穿戴实例按槽位归属标记为 equipment
      push(eq, 'equipment');
    }
  }
  const auth = checkV12OperationAuthority(state, 'equipment_strengthening', 'overview', options?.now);
  return {
    systemName: '祭道炼器·本源淬炼',
    authorityLevel: auth.currentLevel,
    cap: getV12StrengtheningCapForAuthority(auth.currentLevel),
    openAuthority: V12_STRENGTHENING_OPEN_AUTHORITY,
    rows,
    registeredCount: V12_STRENGTHENING_REGISTERED_IDS.length,
  };
}
