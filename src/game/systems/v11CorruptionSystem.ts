import {
  V11_CORRUPTION_CRITICAL_THRESHOLD,
  V11_CORRUPTION_RESIST_CAP,
  V11_CORRUPTION_RETREAT_RETAINED,
  V11_CORRUPTION_TIERS,
  V11_PURIFY_METHODS,
  V11_SAFE_HUB_MAP_ID,
  V11_SAFE_HUB_RECOVERY_PER_MIN,
  V11_SOURCE_REFINEMENT_PATHS,
  V11CorruptionTierDef,
} from '../data/aboveHeavensSystemsData';
import { ITEMS } from '../data/items';
import { MAPS } from '../data/maps';
import { AboveHeavensState, GameState, V11PurifyMethodId } from '../types';
import { getItemCount, removeItemFromInventory } from './inventorySystem';
import { isModEnabled } from './modSystem';
import { appendLog } from './questSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

/**
 * Independent Volume 11 Corruption Engine (v11Corruption: 0..100)
 * - Strictly isolated from V9–V10 seaOfRealms.darkErosion (never reads/writes darkErosion)
 * - Unified deterministic formula shared by BOTH online tickGame & offline settlement:
 *     ΔC = T_min × R × (1 - A) × M
 *   where:
 *     T_min = elapsedSec / 60
 *     R     = map base corruption rate (0.5..5.0 / min)
 *     A     = total V11 corruption resistance capped at 50% (0..0.50)
 *     M     = map envMult adjusted by region purification (100% purified -> 0.55× M)
 * - Critical safe retreat at >= 80: safely returns player to V11 safe hub (v11_above_sanctuary_anchor),
 *   retaining corruption at 68 (Decision 4A) with zero item loss or exploration rollback.
 */

export function isV11Map(mapId: string | undefined | null): boolean {
  if (!mapId) return false;
  return MAPS[mapId]?.regionGroup === 'above_heavens';
}

export function isV11HazardMap(mapId: string | undefined | null): boolean {
  if (!mapId) return false;
  const map = MAPS[mapId];
  return Boolean(map && map.regionGroup === 'above_heavens' && !map.v11SafeHub && (map.v11CorruptionRatePerMin ?? 0) > 0);
}

export function getV11CorruptionTierInfo(value: number): V11CorruptionTierDef {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  for (const tier of V11_CORRUPTION_TIERS) {
    if (clamped >= tier.min && clamped <= tier.max) {
      return tier;
    }
  }
  return V11_CORRUPTION_TIERS[V11_CORRUPTION_TIERS.length - 1];
}

/**
 * Computes total V11 corruption resistance A (0..0.50 hard cap).
 * Sources:
 *   1. V11 Source Refinement paths (v11SourceRefinement)
 *   2. Equipped items with v11Bonuses.corruptionResist
 *   3. Completed V11 Seal Stages (+2% each, max +10%)
 */
export function getV11CorruptionResistance(state: GameState): number {
  if (!isModEnabled(state, 'perfect_zhetian')) return 0;
  const ah = state.aboveHeavens;
  let total = 0;

  if (ah) {
    for (const path of V11_SOURCE_REFINEMENT_PATHS) {
      const lv = Math.max(0, Math.min(path.maxLevel, ah.v11SourceRefinement[path.id] ?? 0));
      total += lv * path.corruptionResistPerLv;
    }
    total += Math.min(5, ah.v11CompletedSealStages.length) * 0.02;
  }

  for (const eq of Object.values(state.equipment)) {
    if (!eq) continue;
    const def = ITEMS[eq.itemId];
    if (def?.v11Bonuses?.corruptionResist) {
      total += def.v11Bonuses.corruptionResist;
    }
  }

  return Math.max(0, Math.min(V11_CORRUPTION_RESIST_CAP, Number(total.toFixed(4))));
}

/**
 * Computes effective map environmental multiplier M after Region Purification discount.
 * At 0% purification: M = map.v11EnvMult (default 1.0)
 * At 100% purification: M = baseM * 0.55 (45% reduction)
 */
export function getV11EffectiveEnvMultiplier(state: GameState, mapId: string, envMultOverride?: number): number {
  const map = MAPS[mapId];
  const baseM = envMultOverride ?? map?.v11EnvMult ?? 1.0;
  if (baseM <= 0) return 0;
  const purificationPct = Math.max(0, Math.min(100, state.aboveHeavens?.v11RegionPurification[mapId] ?? 0));
  const discount = (purificationPct / 100) * 0.45;
  return Number((baseM * (1 - discount)).toFixed(4));
}

/**
 * Returns corruption accumulation rate per second on a V11 hazard map (0 on safe/non-V11 maps).
 */
export function computeV11CorruptionRatePerSec(
  state: GameState,
  mapId: string,
  envMultOverride?: number
): number {
  if (!isModEnabled(state, 'perfect_zhetian')) return 0;
  const map = MAPS[mapId];
  if (!map || map.regionGroup !== 'above_heavens' || map.v11SafeHub) return 0;
  const R = Math.max(0, map.v11CorruptionRatePerMin ?? 0);
  if (R <= 0) return 0;
  const A = getV11CorruptionResistance(state);
  const M = getV11EffectiveEnvMultiplier(state, mapId, envMultOverride);
  return (R / 60) * (1 - A) * M;
}

/**
 * Exact seconds remaining until v11Corruption reaches the 80 critical safe-retreat threshold.
 * Returns Infinity if ratePerSec <= 0, or 0 if already >= 80.
 */
export function computeTimeToCriticalRetreat(
  currentCorruption: number,
  ratePerSec: number
): number {
  if (ratePerSec <= 0) return Infinity;
  const cur = Math.max(0, Number.isFinite(currentCorruption) ? currentCorruption : 0);
  if (cur >= V11_CORRUPTION_CRITICAL_THRESHOLD) return 0;
  return (V11_CORRUPTION_CRITICAL_THRESHOLD - cur) / ratePerSec;
}

export interface V11CorruptionExposureResult {
  appliedDelta: number;
  startCorruption: number;
  endCorruption: number;
  /** Exact seconds spent before reaching 80 critical threshold (equals elapsedSec if no retreat) */
  effectiveDurationSec: number;
  triggeredCriticalRetreat: boolean;
  tierLabel: string;
  retreatMessage?: string;
}

function ensureAhBucketForCorruption(state: GameState): AboveHeavensState | null {
  if (!isModEnabled(state, 'perfect_zhetian')) return null;
  if (!state.aboveHeavens) return null;
  return state.aboveHeavens;
}

export function triggerV11CriticalSafeRetreat(
  state: GameState,
  sourceLabel: string,
  now = Date.now()
): string {
  if (!checkGlobalStateMutationAllowed(state, 'V11临界撤离', now).allowed) {
    return '';
  }
  const ah = state.aboveHeavens;
  if (!ah) return '';
  const safeHubMap = MAPS[V11_SAFE_HUB_MAP_ID];
  const targetMapId =
    safeHubMap && safeHubMap.v11SafeHub ? safeHubMap.id : MAPS.novice_village ? 'novice_village' : Object.keys(MAPS)[0];
  const targetMapName = MAPS[targetMapId]?.name ?? '上苍·白玉锚界台';
  if (!state.unlockedMaps.includes(targetMapId)) {
    state.unlockedMaps.push(targetMapId);
  }
  state.currentMapId = targetMapId;
  state.activity = { type: 'idle' };
  state.combat.activeMonsterId = null;
  state.combat.monsterHp = 0;
  state.combat.monsterMaxHp = 0;
  state.combat.bossPhaseState = undefined;
  ah.v11Corruption = V11_CORRUPTION_RETREAT_RETAINED;
  ah.v11CorruptionSafeRetreats += 1;
  ah.lastCorruptionSettledAt = now;

  const msg =
    `【上苍侵蚀临界撤离（${sourceLabel}）】侵蚀值触及 80 临界线！白玉锚台护道大阵已将你无损撤回【${targetMapName}】` +
    `（全部道具与探索进度完整保留，当前侵蚀暂稳于 ${V11_CORRUPTION_RETREAT_RETAINED}，请先静心吐纳或服食清源净心露净化）。`;
  ah.lastActionNote = msg;
  ah.logs.unshift({
    id: `v11_ret_${now}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now,
    category: 'corruption',
    message: msg,
  });
  if (ah.logs.length > 60) ah.logs.length = 60;
  appendLog(state, 'system', msg, 'cinnabar');
  return msg;
}

/**
 * Applies a direct instantaneous V11 corruption burst (e.g. multi-phase Boss phase transition or skill).
 * Respects resistance A (capped at 50%) and checks the 80 critical retreat threshold.
 */
export function applyV11CorruptionBurst(
  state: GameState,
  rawGain: number,
  sourceLabel: string,
  now = Date.now()
): { appliedGain: number; triggeredCriticalRetreat: boolean; retreatMessage?: string } {
  if (!checkGlobalStateMutationAllowed(state, 'V11瞬间侵蚀', now).allowed) {
    return { appliedGain: 0, triggeredCriticalRetreat: false };
  }
  const ah = ensureAhBucketForCorruption(state);
  if (!ah || rawGain <= 0) {
    return { appliedGain: 0, triggeredCriticalRetreat: false };
  }
  const A = getV11CorruptionResistance(state);
  const appliedGain = Number(Math.max(0.1, rawGain * (1 - A)).toFixed(2));
  ah.v11Corruption = Math.min(100, Number((ah.v11Corruption + appliedGain).toFixed(2)));
  ah.lastCorruptionSettledAt = now;

  if (ah.v11Corruption >= V11_CORRUPTION_CRITICAL_THRESHOLD) {
    const retreatMessage = triggerV11CriticalSafeRetreat(state, sourceLabel, now);
    return { appliedGain, triggeredCriticalRetreat: true, retreatMessage };
  }
  return { appliedGain, triggeredCriticalRetreat: false };
}

/**
 * Unified online + offline deterministic V11 corruption exposure settlement:
 * - On V11 hazard maps: accumulates ΔC = (elapsedSec / 60) * R * (1 - A) * M, truncating at 80 & retreating safely.
 * - On V11 safe hub (v11_above_sanctuary_anchor): gently recovers corruption at V11_SAFE_HUB_RECOVERY_PER_MIN.
 * - On non-V11 maps or when Mod OFF or elapsedSec <= 0: no-op.
 */
export function settleV11CorruptionExposure(
  state: GameState,
  elapsedSec: number,
  mapId: string,
  options?: { envMultOverride?: number; now?: number; sourceLabel?: string; performRetreat?: boolean }
): V11CorruptionExposureResult {
  const ah = ensureAhBucketForCorruption(state);
  const startCorruption = ah ? ah.v11Corruption : 0;
  const safeElapsed = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  const now = options?.now ?? Date.now();

  if (!ah || safeElapsed <= 0 || !isV11Map(mapId) || !checkGlobalStateMutationAllowed(state, 'V11侵蚀结算', now).allowed) {
    return {
      appliedDelta: 0,
      startCorruption,
      endCorruption: startCorruption,
      effectiveDurationSec: safeElapsed,
      triggeredCriticalRetreat: false,
      tierLabel: getV11CorruptionTierInfo(startCorruption).label,
    };
  }

  const map = MAPS[mapId];
  // Safe hub gentle recovery
  if (map?.v11SafeHub) {
    const recovery = (safeElapsed / 60) * V11_SAFE_HUB_RECOVERY_PER_MIN;
    const next = Math.max(0, Number((startCorruption - recovery).toFixed(3)));
    ah.v11Corruption = next;
    ah.lastCorruptionSettledAt = now;
    return {
      appliedDelta: Number((next - startCorruption).toFixed(3)),
      startCorruption,
      endCorruption: next,
      effectiveDurationSec: safeElapsed,
      triggeredCriticalRetreat: false,
      tierLabel: getV11CorruptionTierInfo(next).label,
    };
  }

  const ratePerSec = computeV11CorruptionRatePerSec(state, mapId, options?.envMultOverride);
  if (ratePerSec <= 0) {
    return {
      appliedDelta: 0,
      startCorruption,
      endCorruption: startCorruption,
      effectiveDurationSec: safeElapsed,
      triggeredCriticalRetreat: false,
      tierLabel: getV11CorruptionTierInfo(startCorruption).label,
    };
  }

  const timeToRetreat = computeTimeToCriticalRetreat(startCorruption, ratePerSec);
  const willRetreat = safeElapsed + 1e-9 >= timeToRetreat;
  const effectiveDurationSec = willRetreat ? Math.max(0, Math.min(safeElapsed, timeToRetreat)) : safeElapsed;
  const delta = effectiveDurationSec * ratePerSec;
  const nextRaw = willRetreat
    ? V11_CORRUPTION_CRITICAL_THRESHOLD
    : Math.min(V11_CORRUPTION_CRITICAL_THRESHOLD - 0.0001, Number((startCorruption + delta).toFixed(4)));

  if (willRetreat) {
    ah.v11Corruption = Math.max(V11_CORRUPTION_CRITICAL_THRESHOLD, nextRaw);
    const shouldRetreat = options?.performRetreat !== false;
    const retreatMessage = shouldRetreat
      ? triggerV11CriticalSafeRetreat(state, options?.sourceLabel ?? map?.name ?? mapId, now)
      : undefined;
    return {
      appliedDelta: Number((ah.v11Corruption - startCorruption).toFixed(2)),
      startCorruption,
      endCorruption: ah.v11Corruption,
      effectiveDurationSec,
      triggeredCriticalRetreat: true,
      tierLabel: getV11CorruptionTierInfo(ah.v11Corruption).label,
      retreatMessage,
    };
  }

  ah.v11Corruption = nextRaw;
  ah.lastCorruptionSettledAt = now;
  return {
    appliedDelta: Number((nextRaw - startCorruption).toFixed(4)),
    startCorruption,
    endCorruption: nextRaw,
    effectiveDurationSec,
    triggeredCriticalRetreat: false,
    tierLabel: getV11CorruptionTierInfo(nextRaw).label,
  };
}

export function purifyV11Corruption(
  state: GameState,
  methodId: V11PurifyMethodId,
  now = Date.now()
): { ok: boolean; reduced: number; remaining: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '净化V11侵蚀', now);
  if (!writeGate.allowed) {
    return {
      ok: false,
      reduced: 0,
      remaining: state.aboveHeavens?.v11Corruption ?? 0,
      message: writeGate.reason ?? '当前存档已进入全局只读状态。',
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens) {
    return { ok: false, reduced: 0, remaining: 0, message: '请先启用 Mod 并开启第十一卷上苍通道。' };
  }
  const ah = state.aboveHeavens;
  const def = V11_PURIFY_METHODS.find((m) => m.id === methodId);
  if (!def) {
    return { ok: false, reduced: 0, remaining: ah.v11Corruption, message: '未知净化方式。' };
  }
  if (ah.v11Corruption <= 0.01) {
    return { ok: false, reduced: 0, remaining: 0, message: '当前道心清明（上苍侵蚀 0），无需额外净化。' };
  }
  if (def.requireSafeHub && state.currentMapId !== V11_SAFE_HUB_MAP_ID) {
    return {
      ok: false,
      reduced: 0,
      remaining: ah.v11Corruption,
      message: `【${def.name}】须先返回【上苍·白玉锚界台】安全枢纽执行。`,
    };
  }
  if (ah.v11SourceEssence < def.costEssence) {
    return {
      ok: false,
      reduced: 0,
      remaining: ah.v11Corruption,
      message: `上苍源质不足（需 ${def.costEssence}，当前 ${ah.v11SourceEssence}）。`,
    };
  }
  for (const req of def.costItems) {
    const have = getItemCount(state, req.itemId);
    if (have < req.count) {
      return {
        ok: false,
        reduced: 0,
        remaining: ah.v11Corruption,
        message: `缺少【${ITEMS[req.itemId]?.name ?? req.itemId}】（${have}/${req.count}）。`,
      };
    }
  }

  ah.v11SourceEssence -= def.costEssence;
  for (const req of def.costItems) {
    removeItemFromInventory(state, req.itemId, req.count);
  }
  const before = ah.v11Corruption;
  const after = Math.max(0, Number((before - def.reduceAmount).toFixed(2)));
  const reduced = Number((before - after).toFixed(2));
  ah.v11Corruption = after;
  ah.lastCorruptionSettledAt = now;

  const msg = `【${def.name}】驱散上苍侵蚀 -${reduced}（当前：${after.toFixed(1)} · ${getV11CorruptionTierInfo(after).label}）。`;
  ah.lastActionNote = msg;
  ah.logs.unshift({
    id: `v11_pur_${now}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now,
    category: 'corruption',
    message: msg,
  });
  if (ah.logs.length > 60) ah.logs.length = 60;
  appendLog(state, 'system', msg, 'jade');
  return { ok: true, reduced, remaining: after, message: msg };
}
