/**
 * 仙途道树 (Dao Tree) 系统逻辑
 *
 * - 点数：境界 r (0..29) 应得总点数 = (r+1)(r+2)/2 → R00=1 … R29=465。
 *   第 k 次突破 (进入 realmIndex k) 额外获得 k+1 点。旧存档在加载/迁移时自动补齐。
 * - 节点：等级上限 1；cost === tier；需满足 minPrereqCount（Lv2+ 严格 2 合 1）。
 * - 退点：单点退还不得使任一已点亮子节点失去前置约束；一键洗树保留道根并全额返还。
 * - 原版与 Mod 通用（不做 modId 门控）。
 */
import type {
  DaoCombatRuntime,
  DaoKeystoneFlag,
  DaoTreeBonuses,
  DaoTreeEvaluatedBonuses,
  DaoTreePreset,
  DaoTreePresetIndex,
  DaoTreeState,
  GameState,
} from '../types';
import { DAO_ROOT_ID, DAO_TREE_CHILDREN, DAO_TREE_NODE_MAP } from '../data/daoTreeData';
import { checkGlobalStateMutationAllowed } from './volume12System';

export const DAO_MAX_REALM_INDEX = 29;
export const DAO_PRESET_DEFAULT_NAMES: readonly [string, string, string] = [
  '方案一',
  '方案二',
  '方案三',
];
export const DAO_PRESET_MAX_NAME_LENGTH = 7;
export const DAO_PRESET_CODE_PREFIX = 'WDCS_DAO1:';

const PRESET_INDICES: readonly [0, 1, 2] = [0, 1, 2];

function isValidPresetIndex(value: unknown): value is DaoTreePresetIndex {
  return value === 0 || value === 1 || value === 2;
}

/** 去除首尾空白并按 Unicode 字符数严格截断至 7 字；为空时回退默认槽位名 */
export function sanitizeDaoPresetName(rawName: unknown, index: DaoTreePresetIndex): string {
  const trimmed = typeof rawName === 'string' ? rawName.trim() : '';
  const clipped = Array.from(trimmed).slice(0, DAO_PRESET_MAX_NAME_LENGTH).join('');
  return clipped.length > 0 ? clipped : DAO_PRESET_DEFAULT_NAMES[index];
}

/** 计算给定节点集合的总道点消耗（自动去重并忽略非法 ID） */
export function computeDaoNodeListCost(ids: readonly string[]): number {
  const seen = new Set<string>();
  let total = 0;
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    total += DAO_TREE_NODE_MAP[id]?.cost ?? 0;
  }
  return total;
}

/** 清理单个节点列表：补齐道根、过滤非法 ID、迭代移除失去前置约束的节点、去重并计算消耗 */
function sanitizePresetNodeIds(rawIds: unknown): {
  unlockedNodeIds: string[];
  spentPoints: number;
} {
  const listed = Array.isArray(rawIds) ? rawIds : [];
  const valid = new Set<string>([DAO_ROOT_ID]);
  for (const id of listed) {
    if (typeof id === 'string' && DAO_TREE_NODE_MAP[id]) valid.add(id);
  }
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of [...valid]) {
      if (id === DAO_ROOT_ID) continue;
      const node = DAO_TREE_NODE_MAP[id];
      const have = node.prereqNodeIds.filter((p) => valid.has(p)).length;
      if (have < node.minPrereqCount) {
        valid.delete(id);
        changed = true;
      }
    }
  }
  const ordered = [
    ...new Set([
      DAO_ROOT_ID,
      ...listed.filter((id): id is string => typeof id === 'string' && id !== DAO_ROOT_ID && valid.has(id)),
    ]),
  ];
  const spentPoints = computeDaoNodeListCost(ordered);
  return { unlockedNodeIds: ordered, spentPoints };
}

function createEmptyPresets(): [DaoTreePreset, DaoTreePreset, DaoTreePreset] {
  return [
    { name: DAO_PRESET_DEFAULT_NAMES[0], unlockedNodeIds: [DAO_ROOT_ID] },
    { name: DAO_PRESET_DEFAULT_NAMES[1], unlockedNodeIds: [DAO_ROOT_ID] },
    { name: DAO_PRESET_DEFAULT_NAMES[2], unlockedNodeIds: [DAO_ROOT_ID] },
  ];
}

/** 境界 realmIndex 对应的累计应得总点数 */
export function getDaoTreePointsForRealm(realmIndex: number): number {
  const r = Math.max(0, Math.min(DAO_MAX_REALM_INDEX, Math.floor(Number(realmIndex) || 0)));
  return ((r + 1) * (r + 2)) / 2;
}

export function createInitialDaoTreeState(realmIndex = 0): DaoTreeState {
  return {
    unlockedNodeIds: [DAO_ROOT_ID],
    totalPoints: getDaoTreePointsForRealm(realmIndex),
    spentPoints: 0,
    activePresetIndex: 0,
    presets: createEmptyPresets(),
  };
}

/**
 * 规范化道树状态：补齐缺失字段、迁移老存档预设槽位、剔除非法/重复节点、确保道根常亮、
 * 移除前置约束已失效的节点，并按节点表重算已花费点数。
 */
function cloneRawDaoTreeValue<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => cloneRawDaoTreeValue(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(value as Record<string, unknown>)) {
    out[key] = cloneRawDaoTreeValue((value as Record<string, unknown>)[key]);
  }
  return out as T;
}

/**
 * 深拷贝持久化道树原始数据，不做任何归一化、点数重算、节点清理或预设重建。
 * 供终局只读存档读档保真使用。
 */
export function clonePersistedDaoTree(raw: unknown): DaoTreeState | undefined {
  if (raw === undefined) return undefined;
  return cloneRawDaoTreeValue(raw) as DaoTreeState;
}

/**
 * 为终局只读存档构造不修改原始 state、不按境界补发点数、不清理节点、不重算花费的只读道树视图。
 */
export function createReadOnlyDaoTreeView(raw: unknown): DaoTreeState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      unlockedNodeIds: [],
      totalPoints: 0,
      spentPoints: 0,
      activePresetIndex: 0,
      presets: [
        { name: DAO_PRESET_DEFAULT_NAMES[0], unlockedNodeIds: [] },
        { name: DAO_PRESET_DEFAULT_NAMES[1], unlockedNodeIds: [] },
        { name: DAO_PRESET_DEFAULT_NAMES[2], unlockedNodeIds: [] },
      ],
    };
  }
  const src = raw as Partial<DaoTreeState>;
  const unlockedNodeIds = Array.isArray(src.unlockedNodeIds)
    ? src.unlockedNodeIds.filter((id): id is string => typeof id === 'string')
    : [];
  const totalPoints =
    typeof src.totalPoints === 'number' && Number.isFinite(src.totalPoints) && src.totalPoints >= 0
      ? Math.floor(src.totalPoints)
      : 0;
  const spentPoints =
    typeof src.spentPoints === 'number' && Number.isFinite(src.spentPoints) && src.spentPoints >= 0
      ? Math.floor(src.spentPoints)
      : 0;
  const activePresetIndex: DaoTreePresetIndex = isValidPresetIndex(src.activePresetIndex)
    ? src.activePresetIndex
    : 0;
  const srcPresets = Array.isArray(src.presets) ? (src.presets as Partial<DaoTreePreset>[]) : [];
  const presets = PRESET_INDICES.map((i) => {
    const rawPreset = srcPresets[i];
    const name = sanitizeDaoPresetName(rawPreset?.name, i);
    const ids = Array.isArray(rawPreset?.unlockedNodeIds)
      ? rawPreset.unlockedNodeIds.filter((id): id is string => typeof id === 'string')
      : i === activePresetIndex
        ? [...unlockedNodeIds]
        : [];
    return { name, unlockedNodeIds: ids };
  }) as [DaoTreePreset, DaoTreePreset, DaoTreePreset];

  return {
    unlockedNodeIds: [...unlockedNodeIds],
    totalPoints,
    spentPoints,
    activePresetIndex,
    presets,
  };
}

export function normalizeDaoTreeState(raw: unknown, realmIndex: number): DaoTreeState {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<DaoTreeState>;
  const hasPresets = Array.isArray(src.presets) && src.presets.length > 0;
  const activePresetIndex: DaoTreePresetIndex =
    hasPresets && isValidPresetIndex(src.activePresetIndex) ? src.activePresetIndex : 0;

  const rawActiveNodes = Array.isArray(src.unlockedNodeIds)
    ? src.unlockedNodeIds
    : hasPresets
      ? src.presets?.[activePresetIndex]?.unlockedNodeIds
      : [];

  const sanitizedActive = sanitizePresetNodeIds(rawActiveNodes);
  const totalPoints = getDaoTreePointsForRealm(realmIndex);
  let ordered = sanitizedActive.unlockedNodeIds;
  let spent = sanitizedActive.spentPoints;

  // 若当前激活方案花费超过应得（如境界被回退），按点亮逆序回收，保持依赖安全
  if (spent > totalPoints) {
    const kept = new Set(ordered);
    for (let i = ordered.length - 1; i > 0 && spent > totalPoints; i -= 1) {
      const id = ordered[i];
      const children = DAO_TREE_CHILDREN[id] ?? [];
      const safe = children.every((c) => {
        if (!kept.has(c)) return true;
        const cn = DAO_TREE_NODE_MAP[c];
        const have = cn.prereqNodeIds.filter((p) => p !== id && kept.has(p)).length;
        return have >= cn.minPrereqCount;
      });
      if (!safe) continue;
      kept.delete(id);
      spent -= DAO_TREE_NODE_MAP[id].cost;
    }
    if (spent > totalPoints) {
      ordered = [DAO_ROOT_ID];
      spent = 0;
    } else {
      ordered = ordered.filter((id) => kept.has(id));
    }
  }

  let presets: [DaoTreePreset, DaoTreePreset, DaoTreePreset];
  if (!hasPresets) {
    // 老存档无缝迁移：原 unlockedNodeIds 迁入方案一，方案二/三初始化为空树
    presets = [
      { name: DAO_PRESET_DEFAULT_NAMES[0], unlockedNodeIds: [...ordered] },
      { name: DAO_PRESET_DEFAULT_NAMES[1], unlockedNodeIds: [DAO_ROOT_ID] },
      { name: DAO_PRESET_DEFAULT_NAMES[2], unlockedNodeIds: [DAO_ROOT_ID] },
    ];
  } else {
    const srcPresets = src.presets as Partial<DaoTreePreset>[];
    presets = PRESET_INDICES.map((i) => {
      const rawPreset = srcPresets[i];
      const name = sanitizeDaoPresetName(rawPreset?.name, i);
      if (i === activePresetIndex) {
        return { name, unlockedNodeIds: [...ordered] };
      }
      // 非当前槽位清理非法/断链节点但保留原始点数，留待切换时由 switchDaoTreePreset 安全校验拦截
      const cleaned = sanitizePresetNodeIds(rawPreset?.unlockedNodeIds);
      return { name, unlockedNodeIds: cleaned.unlockedNodeIds };
    }) as [DaoTreePreset, DaoTreePreset, DaoTreePreset];
  }

  return {
    unlockedNodeIds: ordered,
    totalPoints,
    spentPoints: spent,
    activePresetIndex,
    presets,
  };
}

/** 确保 state.daoTree 存在且合法，返回该引用；终局只读档不写入且返回零注入只读视图 */
export function ensureDaoTreeState(state: GameState): DaoTreeState {
  if (!checkGlobalStateMutationAllowed(state, '初始化道树状态').allowed) {
    return createReadOnlyDaoTreeView(state.daoTree);
  }
  state.daoTree = normalizeDaoTreeState(state.daoTree, state.realmIndex);
  return state.daoTree;
}

/** 确保 3 套道树 BD 预设已初始化/从旧存档无缝迁移，返回规范化后的 DaoTreeState */
export function ensureDaoTreePresets(state: GameState): DaoTreeState {
  return ensureDaoTreeState(state);
}

/** 按当前境界同步应得总点数（突破、加载、迁移时调用） */
export function syncDaoTreePointsForRealm(state: GameState): DaoTreeState {
  if (!checkGlobalStateMutationAllowed(state, '同步道树点数').allowed) {
    return createReadOnlyDaoTreeView(state.daoTree);
  }
  return ensureDaoTreePresets(state);
}

function syncActivePresetSnapshot(tree: DaoTreeState): void {
  const idx: DaoTreePresetIndex = isValidPresetIndex(tree.activePresetIndex)
    ? tree.activePresetIndex
    : 0;
  tree.activePresetIndex = idx;
  if (!tree.presets || tree.presets.length < 3) {
    tree.presets = createEmptyPresets();
  }
  tree.presets[idx].unlockedNodeIds = [...tree.unlockedNodeIds];
}

export function getDaoAvailablePoints(tree: DaoTreeState): number {
  const total =
    typeof tree?.totalPoints === 'number' && Number.isFinite(tree.totalPoints)
      ? tree.totalPoints
      : 0;
  const spent =
    typeof tree?.spentPoints === 'number' && Number.isFinite(tree.spentPoints)
      ? tree.spentPoints
      : 0;
  return Math.max(0, total - spent);
}

export function countUnlockedPrereqs(tree: DaoTreeState, nodeId: string): number {
  const node = DAO_TREE_NODE_MAP[nodeId];
  if (!node) return 0;
  const set = new Set(Array.isArray(tree?.unlockedNodeIds) ? tree.unlockedNodeIds : []);
  return node.prereqNodeIds.filter((p) => set.has(p)).length;
}

export function canUnlockDaoNode(
  state: GameState,
  nodeId: string
): { ok: boolean; reason?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '点亮道树节点');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const tree = ensureDaoTreeState(state);
  const node = DAO_TREE_NODE_MAP[nodeId];
  if (!node) return { ok: false, reason: '未知的道树节点。' };
  if (tree.unlockedNodeIds.includes(nodeId)) return { ok: false, reason: '该节点已点亮。' };
  const have = countUnlockedPrereqs(tree, nodeId);
  if (have < node.minPrereqCount) {
    return {
      ok: false,
      reason: `前置节点不足（${have}/${node.minPrereqCount}）。`,
    };
  }
  if (getDaoAvailablePoints(tree) < node.cost) {
    return {
      ok: false,
      reason: `道点不足：需要 ${node.cost} 点，剩余 ${getDaoAvailablePoints(tree)} 点。`,
    };
  }
  return { ok: true };
}

export function unlockDaoNode(
  state: GameState,
  nodeId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '点亮道树节点');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const check = canUnlockDaoNode(state, nodeId);
  if (!check.ok) return { ok: false, message: check.reason ?? '无法点亮。' };
  const tree = state.daoTree!;
  const node = DAO_TREE_NODE_MAP[nodeId];
  tree.unlockedNodeIds.push(nodeId);
  tree.spentPoints += node.cost;
  syncActivePresetSnapshot(tree);
  return { ok: true, message: `道树点亮【${node.name}】（-${node.cost} 道点）。` };
}

export function canRefundDaoNode(
  state: GameState,
  nodeId: string
): { ok: boolean; reason?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '退还道树节点');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const tree = ensureDaoTreeState(state);
  if (nodeId === DAO_ROOT_ID) return { ok: false, reason: '道根不可退还。' };
  const node = DAO_TREE_NODE_MAP[nodeId];
  if (!node) return { ok: false, reason: '未知的道树节点。' };
  const set = new Set(tree.unlockedNodeIds);
  if (!set.has(nodeId)) return { ok: false, reason: '该节点尚未点亮。' };
  set.delete(nodeId);
  for (const childId of DAO_TREE_CHILDREN[nodeId] ?? []) {
    if (!set.has(childId)) continue;
    const child = DAO_TREE_NODE_MAP[childId];
    const have = child.prereqNodeIds.filter((p) => set.has(p)).length;
    if (have < child.minPrereqCount) {
      return { ok: false, reason: `退还将导致【${child.name}】前置不足，请先退还该节点。` };
    }
  }
  return { ok: true };
}

export function refundDaoNode(
  state: GameState,
  nodeId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '退还道树节点');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const check = canRefundDaoNode(state, nodeId);
  if (!check.ok) return { ok: false, message: check.reason ?? '无法退还。' };
  const tree = state.daoTree!;
  const node = DAO_TREE_NODE_MAP[nodeId];
  tree.unlockedNodeIds = tree.unlockedNodeIds.filter((id) => id !== nodeId);
  tree.spentPoints = Math.max(0, tree.spentPoints - node.cost);
  syncActivePresetSnapshot(tree);
  return { ok: true, message: `已退还【${node.name}】（+${node.cost} 道点）。` };
}

export function resetDaoTree(state: GameState): { ok: boolean; message: string; refunded: number } {
  const writeGate = checkGlobalStateMutationAllowed(state, '重置道树');
  if (!writeGate.allowed) {
    return { ok: false, refunded: 0, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const tree = ensureDaoTreePresets(state);
  const refunded = tree.spentPoints;
  tree.unlockedNodeIds = [DAO_ROOT_ID];
  tree.spentPoints = 0;
  syncActivePresetSnapshot(tree);
  state.combat.daoRuntime = undefined;
  return {
    ok: true,
    refunded,
    message: refunded > 0 ? `道树已重置，返还 ${refunded} 道点。` : '道树尚未点亮任何节点。',
  };
}

// ----------------------------------------------------------------------------
// BD 预设方案管理与分享码 (WDCS_DAO1:<base64url>)
// ----------------------------------------------------------------------------

const B64URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64URL_LOOKUP = (() => {
  const table = new Int16Array(128).fill(-1);
  for (let i = 0; i < B64URL_ALPHABET.length; i += 1) {
    table[B64URL_ALPHABET.charCodeAt(i)] = i;
  }
  return table;
})();

function utf8ToBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let out = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out +=
      B64URL_ALPHABET[(n >>> 18) & 63] +
      B64URL_ALPHABET[(n >>> 12) & 63] +
      B64URL_ALPHABET[(n >>> 6) & 63] +
      B64URL_ALPHABET[n & 63];
  }
  const rem = bytes.length - i;
  if (rem === 1) {
    const n = bytes[i];
    out += B64URL_ALPHABET[(n >>> 2) & 63] + B64URL_ALPHABET[(n << 4) & 63];
  } else if (rem === 2) {
    const n = (bytes[i] << 8) | bytes[i + 1];
    out +=
      B64URL_ALPHABET[(n >>> 10) & 63] +
      B64URL_ALPHABET[(n >>> 4) & 63] +
      B64URL_ALPHABET[(n << 2) & 63];
  }
  return out;
}

function base64UrlToUtf8(b64: string): string | null {
  if (!b64 || b64.length % 4 === 1) return null;
  const outLen = Math.floor((b64.length * 3) / 4);
  const bytes = new Uint8Array(outLen);
  let byteIdx = 0;
  let i = 0;
  for (; i + 3 < b64.length; i += 4) {
    const c0 = b64.charCodeAt(i);
    const c1 = b64.charCodeAt(i + 1);
    const c2 = b64.charCodeAt(i + 2);
    const c3 = b64.charCodeAt(i + 3);
    if (c0 >= 128 || c1 >= 128 || c2 >= 128 || c3 >= 128) return null;
    const v0 = B64URL_LOOKUP[c0];
    const v1 = B64URL_LOOKUP[c1];
    const v2 = B64URL_LOOKUP[c2];
    const v3 = B64URL_LOOKUP[c3];
    if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) return null;
    const n = (v0 << 18) | (v1 << 12) | (v2 << 6) | v3;
    bytes[byteIdx++] = (n >>> 16) & 255;
    bytes[byteIdx++] = (n >>> 8) & 255;
    bytes[byteIdx++] = n & 255;
  }
  const rem = b64.length - i;
  if (rem === 2) {
    const c0 = b64.charCodeAt(i);
    const c1 = b64.charCodeAt(i + 1);
    if (c0 >= 128 || c1 >= 128) return null;
    const v0 = B64URL_LOOKUP[c0];
    const v1 = B64URL_LOOKUP[c1];
    if (v0 < 0 || v1 < 0) return null;
    bytes[byteIdx++] = ((v0 << 2) | (v1 >>> 4)) & 255;
  } else if (rem === 3) {
    const c0 = b64.charCodeAt(i);
    const c1 = b64.charCodeAt(i + 1);
    const c2 = b64.charCodeAt(i + 2);
    if (c0 >= 128 || c1 >= 128 || c2 >= 128) return null;
    const v0 = B64URL_LOOKUP[c0];
    const v1 = B64URL_LOOKUP[c1];
    const v2 = B64URL_LOOKUP[c2];
    if (v0 < 0 || v1 < 0 || v2 < 0) return null;
    const n = (v0 << 10) | (v1 << 4) | (v2 >>> 2);
    bytes[byteIdx++] = (n >>> 8) & 255;
    bytes[byteIdx++] = n & 255;
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, byteIdx));
  } catch {
    return null;
  }
}

/** 切换道树 BD 预设槽位；目标槽位点数超限时安全拦截，成功时重置战斗道树运行时状态 */
export function switchDaoTreePreset(
  state: GameState,
  index: DaoTreePresetIndex
): { ok: boolean; changed: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '切换道树方案');
  if (!writeGate.allowed) {
    return { ok: false, changed: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  if (!isValidPresetIndex(index)) {
    return { ok: false, changed: false, message: '无效的方案槽位。' };
  }
  const tree = ensureDaoTreePresets(state);
  const currentIndex = tree.activePresetIndex ?? 0;
  const presets = tree.presets!;
  if (index === currentIndex) {
    return { ok: true, changed: false, message: `当前已激活【${presets[index].name}】。` };
  }
  // 先确保当前槽位快照同步
  presets[currentIndex].unlockedNodeIds = [...tree.unlockedNodeIds];

  const target = presets[index];
  const sanitized = sanitizePresetNodeIds(target.unlockedNodeIds);
  if (sanitized.spentPoints > tree.totalPoints) {
    const deficit = sanitized.spentPoints - tree.totalPoints;
    return {
      ok: false,
      changed: false,
      message: `切换失败：【${target.name}】需要 ${sanitized.spentPoints} 点，当前境界总点数为 ${tree.totalPoints} 点（尚差 ${deficit} 点）。`,
    };
  }

  tree.activePresetIndex = index;
  tree.unlockedNodeIds = [...sanitized.unlockedNodeIds];
  tree.spentPoints = sanitized.spentPoints;
  target.unlockedNodeIds = [...sanitized.unlockedNodeIds];
  state.combat.daoRuntime = undefined;

  return {
    ok: true,
    changed: true,
    message: `已切换至方案 ${index + 1}【${target.name}】（已耗 ${sanitized.spentPoints}/${tree.totalPoints} 点）。`,
  };
}

/** 重命名指定槽位预设：去除首尾空白、按 Unicode 字符数严格截断至 7 字，空串回退默认名 */
export function renameDaoTreePreset(
  state: GameState,
  index: DaoTreePresetIndex,
  rawName: string
): { ok: boolean; name: string; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '重命名道树方案');
  if (!writeGate.allowed) {
    return { ok: false, name: '', message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  if (!isValidPresetIndex(index)) {
    return { ok: false, name: '', message: '无效的方案槽位。' };
  }
  const tree = ensureDaoTreePresets(state);
  const finalName = sanitizeDaoPresetName(rawName, index);
  tree.presets![index].name = finalName;
  return {
    ok: true,
    name: finalName,
    message: `方案 ${index + 1} 已命名为【${finalName}】。`,
  };
}

/** 导出紧凑分享码 WDCS_DAO1:<base64url>，仅保存除 dao_root 外的已点亮节点 ID */
export function exportDaoTreePresetCode(
  state: GameState,
  index?: DaoTreePresetIndex
): string {
  const tree = ensureDaoTreePresets(state);
  const slot: DaoTreePresetIndex = isValidPresetIndex(index)
    ? index
    : (tree.activePresetIndex ?? 0);
  const preset = tree.presets![slot];
  const nodes = [
    ...new Set(
      preset.unlockedNodeIds.filter((id) => id !== DAO_ROOT_ID && Boolean(DAO_TREE_NODE_MAP[id]))
    ),
  ];
  const payload = {
    v: 1,
    name: sanitizeDaoPresetName(preset.name, slot),
    nodes,
  };
  return `${DAO_PRESET_CODE_PREFIX}${utf8ToBase64Url(JSON.stringify(payload))}`;
}

export interface ParsedDaoTreePresetCode {
  ok: true;
  name?: string;
  unlockedNodeIds: string[];
  nodeCount: number;
  needPoints: number;
  ignoredCount: number;
}

export interface FailedDaoTreePresetCode {
  ok: false;
  reason: string;
}

/**
 * 解析并校验分享码（前缀、解码结构、过滤非法 ID、补齐道根、去重、tier 1→7 拓扑防作弊校验）。
 * 供导入执行与前端实时预览共用。
 */
export function parseDaoTreePresetCode(
  code: string
): ParsedDaoTreePresetCode | FailedDaoTreePresetCode {
  if (typeof code !== 'string') {
    return { ok: false, reason: '请输入有效的道树分享码。' };
  }
  const trimmed = code.trim();
  if (!trimmed.startsWith(DAO_PRESET_CODE_PREFIX)) {
    return { ok: false, reason: `分享码格式无效，需以 ${DAO_PRESET_CODE_PREFIX} 开头。` };
  }
  const body = trimmed.slice(DAO_PRESET_CODE_PREFIX.length);
  if (!body) {
    return { ok: false, reason: '分享码内容为空。' };
  }
  const decoded = base64UrlToUtf8(body);
  if (!decoded) {
    return { ok: false, reason: '分享码解码失败，请确认未遗漏或误改字符。' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(decoded);
  } catch {
    return { ok: false, reason: '分享码 JSON 结构损坏，无法解析。' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, reason: '分享码数据结构无效。' };
  }
  const obj = parsed as { v?: unknown; name?: unknown; nodes?: unknown };
  if (obj.v !== 1 || !Array.isArray(obj.nodes)) {
    return { ok: false, reason: '不支持的分享码版本或缺少节点列表。' };
  }

  // a) 过滤非法/不存在的节点 ID，自动补齐 dao_root 并去重
  const candidateSet = new Set<string>();
  let ignoredCount = 0;
  for (const rawId of obj.nodes) {
    if (typeof rawId !== 'string') {
      ignoredCount += 1;
      continue;
    }
    if (rawId === DAO_ROOT_ID) continue;
    if (!DAO_TREE_NODE_MAP[rawId]) {
      ignoredCount += 1;
      continue;
    }
    candidateSet.add(rawId);
  }

  // b) 拓扑防作弊校验：按 tier = 1 → 7 逐层验证每个导入节点均满足 minPrereqCount（2 合 1 前置规则）
  const verified = new Set<string>([DAO_ROOT_ID]);
  const verifiedOrder: string[] = [DAO_ROOT_ID];
  for (let tier = 1; tier <= 7; tier += 1) {
    const remaining = new Set<string>();
    for (const id of candidateSet) {
      if (DAO_TREE_NODE_MAP[id].tier === tier) remaining.add(id);
    }
    // 同层内可能存在 core_t1 -> base_t1 依赖，使用同层不动点迭代避免顺序误判
    let progressed = true;
    while (progressed && remaining.size > 0) {
      progressed = false;
      for (const id of [...remaining]) {
        const node = DAO_TREE_NODE_MAP[id];
        const have = node.prereqNodeIds.filter((p) => verified.has(p)).length;
        if (have >= node.minPrereqCount) {
          verified.add(id);
          verifiedOrder.push(id);
          remaining.delete(id);
          progressed = true;
        }
      }
    }
    if (remaining.size > 0) {
      const badId = [...remaining][0];
      const badNode = DAO_TREE_NODE_MAP[badId];
      const have = badNode.prereqNodeIds.filter((p) => verified.has(p)).length;
      return {
        ok: false,
        reason: `拓扑校验失败：节点【${badNode.name}】(Lv.${badNode.tier}) 前置不足（${have}/${badNode.minPrereqCount}），存在跳点或非法链路。`,
      };
    }
  }

  const needPoints = computeDaoNodeListCost(verifiedOrder);
  let parsedName: string | undefined;
  if (typeof obj.name === 'string') {
    const trimmedName = obj.name.trim();
    if (trimmedName.length > 0) {
      parsedName = Array.from(trimmedName).slice(0, DAO_PRESET_MAX_NAME_LENGTH).join('');
    }
  }

  return {
    ok: true,
    name: parsedName,
    unlockedNodeIds: verifiedOrder,
    nodeCount: verifiedOrder.length,
    needPoints,
    ignoredCount,
  };
}

/** 校验并覆盖导入分享码到目标槽位（默认当前激活槽位） */
export function importDaoTreePresetCode(
  state: GameState,
  code: string,
  targetIndex?: DaoTreePresetIndex
): { ok: boolean; message: string; name?: string; nodeCount?: number; needPoints?: number } {
  const writeGate = checkGlobalStateMutationAllowed(state, '导入道树方案');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const tree = ensureDaoTreePresets(state);
  const activeIdx = tree.activePresetIndex ?? 0;
  const slot = targetIndex !== undefined ? targetIndex : activeIdx;
  if (!isValidPresetIndex(slot)) {
    return { ok: false, message: '无效的方案槽位。' };
  }

  const parsed = parseDaoTreePresetCode(code);
  if (!parsed.ok) {
    return { ok: false, message: parsed.reason };
  }

  // c) 点数上限校验
  if (parsed.needPoints > tree.totalPoints) {
    const deficit = parsed.needPoints - tree.totalPoints;
    return {
      ok: false,
      name: parsed.name,
      nodeCount: parsed.nodeCount,
      needPoints: parsed.needPoints,
      message: `该方案需要 ${parsed.needPoints} 点，当前境界总点数为 ${tree.totalPoints} 点（尚差 ${deficit} 点）`,
    };
  }

  // d) 写入目标槽位；若为当前激活槽位则立即刷新道树与战斗运行时
  const preset = tree.presets![slot];
  preset.unlockedNodeIds = [...parsed.unlockedNodeIds];
  if (parsed.name) {
    preset.name = parsed.name;
  }
  if (slot === activeIdx) {
    tree.unlockedNodeIds = [...parsed.unlockedNodeIds];
    tree.spentPoints = parsed.needPoints;
    state.combat.daoRuntime = undefined;
  }

  return {
    ok: true,
    name: preset.name,
    nodeCount: parsed.nodeCount,
    needPoints: parsed.needPoints,
    message: `已导入方案【${preset.name}】至槽位 ${slot + 1}（${parsed.nodeCount} 节点，消耗 ${parsed.needPoints}/${tree.totalPoints} 点）。`,
  };
}

const ZERO_BONUSES: Required<DaoTreeBonuses> = {
  atkPct: 0,
  defPct: 0,
  maxHpPct: 0,
  maxQiPct: 0,
  critRateFlat: 0,
  critDmgPct: 0,
  hitRatePct: 0,
  dodgeRateFlat: 0,
  attackSpeedFlat: 0,
  attackSpeedPct: 0,
  armorPenFlat: 0,
  ignoreDefFlat: 0,
  ignoreCritRedFlat: 0,
  executeThresholdFlat: 0,
  executeDmgFlat: 0,
  dmgReductionFlat: 0,
  comboRateFlat: 0,
  counterDmgFlat: 0,
  swordQiPct: 0,
  ignoreEnemyPenFlat: 0,
  ignoreEnemyTrueHitFlat: 0,
  hpRegenPctPerSec: 0,
  cultivationRatePct: 0,
  maxDodgeCap: 0,
  maxDmgReductionCap: 0,
  maxAttackSpeedCap: 0,
  maxArmorPenCap: 0,
  strength: 0,
  constitution: 0,
  agility: 0,
  boneRoot: 0,
  comprehension: 0,
  moveSpeed: 0,
};

/**
 * 汇总已点亮节点的加成与 Keystone 标记。不修改 state（纯函数，可在属性计算中频繁调用）。
 * 无 daoTree 字段的旧存档返回全零加成。
 */
export function evaluateDaoTreeBonuses(state: Pick<GameState, 'daoTree'>): DaoTreeEvaluatedBonuses {
  const bonuses: Required<DaoTreeBonuses> = { ...ZERO_BONUSES };
  const keystones: DaoKeystoneFlag[] = [];
  const ids = state.daoTree?.unlockedNodeIds;
  if (!Array.isArray(ids) || ids.length <= 1) return { bonuses, keystones };
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const node = DAO_TREE_NODE_MAP[id];
    if (!node) continue;
    for (const [k, v] of Object.entries(node.bonuses) as [keyof DaoTreeBonuses, number][]) {
      if (typeof v === 'number' && Number.isFinite(v)) bonuses[k] += v;
    }
    if (node.keystoneFlags) {
      for (const f of node.keystoneFlags) if (!keystones.includes(f)) keystones.push(f);
    }
  }
  return { bonuses, keystones };
}

// ----------------------------------------------------------------------------
// 战斗 Keystone 辅助 (在线 tickCombat 与离线期望结算共用常量/公式)
// ----------------------------------------------------------------------------

export const DAO_KS = {
  bloodLeechRatio: 0.08,
  bloodLeechCapPctMaxHp: 0.15,
  executeLostHpRatio: 0.15,
  executeLostHpAtkCap: 3,
  swordQiMinAtkRatio: 0.25,
  absoluteArmorPenMult: 3,
  absoluteArmorPenSpeed: 1.0,
  chargeMult: 8,
  chargeSpeed: 0.5,
  hybridBladeSwordSpeed: 2.5,
  thirdHitMult: 4.5,
  overflowPenToAtk: 2.5,
  bodyReflectPctMaxHp: 0.2,
  bodyReflectAtkCap: 4,
  bodyDefStrikeDefRatio: 1.0,
  bodyDefStrikeHpRatio: 0.02,
  bodyRegenPct: 0.15,
  bodyRegenIntervalSec: 5,
  maxHitCapPct: 0.1,
  hpTrueStrikePct: 0.1,
  hpTrueStrikeAtkCap: 2.5,
  hpTrueStrikeMinHpRatio: 0.2,
  dodgeStrikeEvery: 3,
  dodgeStrikeMult: 2.4,
  dodgeComboWindowSec: 2,
  shadowHitRatio: 0.6,
  dodgeStackMax: 10,
  dodgeStackDmgPct: 0.06,
  dodgeStackDodgePct: 0.02,
  dodgeStackDurationSec: 8,
  bladeAgilityEmpowerPct: 1.5,
  bodyAgilityDodgeHealPct: 0.03,
  bodyAgilityNegateChance: 0.15,
  swordBodyCritHealPct: 0.02,
} as const;

export function hasDaoKeystone(
  stats: { daoKeystones?: DaoKeystoneFlag[] },
  flag: DaoKeystoneFlag
): boolean {
  return Array.isArray(stats.daoKeystones) && stats.daoKeystones.includes(flag);
}

export function createDaoCombatRuntime(): DaoCombatRuntime {
  return {
    hitCounter: 0,
    dodgeCounter: 0,
    dodgeStacks: 0,
    comboWindowSec: 0,
    dodgeStackSec: 0,
    regenTimerSec: 0,
    empoweredHits: 0,
  };
}

export function getDaoCombatRuntime(state: GameState): DaoCombatRuntime {
  const rt = state.combat.daoRuntime;
  if (!rt || typeof rt !== 'object') {
    state.combat.daoRuntime = createDaoCombatRuntime();
    return state.combat.daoRuntime;
  }
  const fresh = createDaoCombatRuntime();
  for (const k of Object.keys(fresh) as (keyof DaoCombatRuntime)[]) {
    if (typeof rt[k] !== 'number' || !Number.isFinite(rt[k])) rt[k] = fresh[k];
  }
  return rt;
}

/**
 * 离线期望结算用的 Keystone 修正（与在线公式同源的期望值近似）。
 * 无道树加成时所有修正均为恒等值 (×1 / +0 / Infinity 上限)。
 */
export interface DaoOfflineModifiers {
  defFactorMult: number;
  swingMult: number;
  /** 替代 (1 + critRate × critBonus) 的暴击期望；null 表示沿用原公式 */
  critExpectOverride: ((normalCritExpect: number) => number) | null;
  extraFlatPerHit: (monsterMaxHp: number) => number;
  monsterHitCap: number;
  hpRegenPerSec: number;
  extraPerMonsterSwing: (dodgeChance: number) => number;
  monsterHitTakenMult: number;
}

export function computeDaoOfflineModifiers(stats: {
  atk: number;
  def: number;
  maxHp: number;
  critRate: number;
  critDmg: number;
  daoKeystones?: DaoKeystoneFlag[];
  daoIgnoreDef?: number;
  daoHpRegenPctPerSec?: number;
}): DaoOfflineModifiers {
  const ks = new Set(stats.daoKeystones ?? []);
  const has = (f: DaoKeystoneFlag) => ks.has(f);
  const ignoreDef = Math.max(0, Math.min(0.8, stats.daoIgnoreDef ?? 0));
  let swingMult = 1;
  if (has('blade_absolute_armor_pen')) swingMult *= DAO_KS.absoluteArmorPenMult;
  if (has('agility_shadow_double_hit')) swingMult *= 1 + DAO_KS.shadowHitRatio;
  if (has('agility_stack_dodge_buff')) swingMult *= 1 + DAO_KS.dodgeStackDmgPct * 3;
  let critExpectOverride: DaoOfflineModifiers['critExpectOverride'] = null;
  if (has('blade_charge_8x_crit')) {
    critExpectOverride = () => DAO_KS.chargeMult;
  } else if (has('blade_3rd_hit_450_crit')) {
    critExpectOverride = (normal) => (normal * 2 + DAO_KS.thirdHitMult) / 3;
  }
  const atk = Math.max(0, stats.atk);
  const maxHp = Math.max(1, stats.maxHp);
  const flatParts: ((monsterMaxHp: number) => number)[] = [];
  if (has('body_def_hp_strike')) {
    flatParts.push(
      () => stats.def * DAO_KS.bodyDefStrikeDefRatio + maxHp * DAO_KS.bodyDefStrikeHpRatio
    );
  }
  if (has('body_hp_20pct_true_strike')) {
    flatParts.push(() => Math.min(maxHp * DAO_KS.hpTrueStrikePct, atk * DAO_KS.hpTrueStrikeAtkCap));
  }
  if (has('sword_execute_lost_hp_15')) {
    // 平均已损失 50% 气血的期望
    flatParts.push((mhp) =>
      Math.min(mhp * 0.5 * DAO_KS.executeLostHpRatio, atk * DAO_KS.executeLostHpAtkCap)
    );
  }
  const extraFlatPerHit = (monsterMaxHp: number) =>
    flatParts.reduce((s, f) => s + Math.max(0, f(Math.max(0, monsterMaxHp))), 0);
  let hpRegenPerSec = maxHp * Math.max(0, stats.daoHpRegenPctPerSec ?? 0);
  if (has('body_def_hp_strike')) {
    hpRegenPerSec += (maxHp * DAO_KS.bodyRegenPct) / DAO_KS.bodyRegenIntervalSec;
  }
  const swingExtras: ((dodgeChance: number) => number)[] = [];
  if (has('body_no_crit_30hp_reflect')) {
    swingExtras.push(
      (dc) => Math.min(maxHp * DAO_KS.bodyReflectPctMaxHp, atk * DAO_KS.bodyReflectAtkCap) * (1 - dc)
    );
  }
  if (has('agility_dodge_3x240_strike')) {
    swingExtras.push((dc) => (dc / DAO_KS.dodgeStrikeEvery) * atk * DAO_KS.dodgeStrikeMult);
  }
  return {
    defFactorMult: has('blade_absolute_armor_pen') ? 0 : 1 - ignoreDef,
    swingMult,
    critExpectOverride,
    extraFlatPerHit,
    monsterHitCap: has('body_max_hit_cap_10pct') ? Math.max(1, maxHp * DAO_KS.maxHitCapPct) : Infinity,
    hpRegenPerSec,
    extraPerMonsterSwing: (dc) => swingExtras.reduce((s, f) => s + Math.max(0, f(dc)), 0),
    monsterHitTakenMult: has('hybrid_body_agility_apex') ? 1 - DAO_KS.bodyAgilityNegateChance : 1,
  };
}
