// Stage XII-CONTENT-05-IMPL-A2: 祭道炼器·本源淬炼 持久化状态归一化。
// 说明：强化等级本身写在 InventoryItem.enhanceLevel（既有生产字段，Schema 9 不变）；
// Volume12State.strengthening 仅保存操作幂等凭证与计数，不保存任何成本/数值奖励。
import type { Volume12StrengtheningState } from '../types';

const MAX_PROCESSED_OP_IDS = 50;
const OP_ID_PATTERN = /^[A-Za-z0-9_:\-.]{1,96}$/;

export function createDefaultV12StrengtheningState(): Volume12StrengtheningState {
  return { processedOpIds: [], totalOperations: 0, lastOpAt: null };
}

export function sanitizeV12StrengtheningState(raw: unknown): Volume12StrengtheningState {
  const base = createDefaultV12StrengtheningState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  const ids: string[] = [];
  if (Array.isArray(obj.processedOpIds)) {
    for (const v of obj.processedOpIds) {
      if (typeof v !== 'string') continue;
      if (!OP_ID_PATTERN.test(v)) continue;
      if (!ids.includes(v)) ids.push(v);
      if (ids.length >= MAX_PROCESSED_OP_IDS) break;
    }
  }
  let totalOps = 0;
  if (typeof obj.totalOperations === 'number' && Number.isFinite(obj.totalOperations) && obj.totalOperations >= 0) {
    totalOps = Math.min(1_000_000_000, Math.floor(obj.totalOperations));
  }
  let lastOpAt: number | null = null;
  if (typeof obj.lastOpAt === 'number' && Number.isFinite(obj.lastOpAt) && obj.lastOpAt > 0) {
    lastOpAt = Math.floor(obj.lastOpAt);
  }
  return { processedOpIds: ids, totalOperations: totalOps, lastOpAt };
}

/** 合法强化等级区间（0..20，整数）；非法存储值返回 null，由归一化归 0。 */
export function parseStoredEnhanceLevel(raw: unknown): number | null {
  if (raw === undefined || raw === null) return 0;
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  if (!Number.isInteger(raw)) return null;
  if (raw < 0 || raw > 20) return null;
  return raw;
}
