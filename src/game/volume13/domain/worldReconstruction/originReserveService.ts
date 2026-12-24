/**
 * Stage XIII-CONTENT-10-R1 (D124):
 * Production Anti-Deadlock Guard: V13_ORIGIN_RECONSTRUCTION_RESERVE.
 *
 * Strict policy:
 * - Protects unpaid RW06 (原初新界) startup rare resources ONLY: world_heart = 4, transcend_mark = 8.
 * - NOT a new currency; NEVER mints, injects, or compensates any resource.
 * - NEVER blocks mainline T01..T12 breakthroughs, Guardian Q10/Q11 limited route, or RW06's own startup payment.
 * - Automatically lifted once RW06 startup cost is paid (or RW06 is already completed at WS5 / WL >= 1).
 * - Blocks rare-spend entrypoints (RW01..05 startup, WL2..10 evolution, A5, D10, domains, legacy ascension, equipment/txEngine)
 *   whenever post-spend balance would drop below protected RW06 startup reserve.
 */
import type { Volume13State, V13Currencies } from '../../types';

export const V13_ORIGIN_RECONSTRUCTION_RESERVE_POLICY_ID = 'V13_ORIGIN_RECONSTRUCTION_RESERVE' as const;
export const ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE = 'ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE' as const;

export const V13_ORIGIN_RESERVE_PROTECTED_RESOURCES: Readonly<{
  readonly world_heart: 4;
  readonly transcend_mark: 8;
}> = Object.freeze({
  world_heart: 4,
  transcend_mark: 8,
});

export type V13ReserveSpendCategory =
  | 'RW06_STARTUP'
  | 'WORLD_STARTUP_OTHER'
  | 'WORLD_EVOLUTION'
  | 'AUTHORITY_A5'
  | 'DAO_D10'
  | 'TRANSCEND_DOMAIN'
  | 'LEGACY_ASCENSION'
  | 'EQUIPMENT_OR_TX'
  | 'MAINLINE_BREAKTHROUGH'
  | 'GUARDIAN_LIMITED_ROUTE';

export interface V13DeterministicFutureRareSource {
  readonly sourceId: string;
  readonly category: 'UNLOCKED_UNCLAIMED_HIDDEN_BOSS' | 'UNLOCKED_UNCLAIMED_MAINLINE_NODE';
  readonly world_heart: number;
  readonly transcend_mark: number;
  readonly alreadyClaimed: boolean;
  readonly counted: boolean;
}

export interface V13DeterministicFutureRareEvaluation {
  readonly world_heart: number;
  readonly transcend_mark: number;
  readonly sources: readonly V13DeterministicFutureRareSource[];
  readonly excludesLockedWorlds: true;
  readonly deduplicatedBySourceId: true;
}

/**
 * D128 Deterministic Future Rare Resource DAG:
 * Computes ONLY already-unlocked, unclaimed deterministic one-time rare sources accessible at the player's
 * current permission tier. Strictly NEVER counts locked/unreleased worlds (e.g. unpaid RW06) and NEVER double-counts.
 */
export function evaluateDeterministicFutureRareSources(
  state: Volume13State
): V13DeterministicFutureRareEvaluation {
  const claimedBosses = new Set<string>(state.permanentClaims.bossFirstClear ?? []);
  const claimedMaps = new Set<string>(state.permanentClaims.uniqueExplore ?? []);
  const seen = new Set<string>();
  const sources: V13DeterministicFutureRareSource[] = [];

  // Deterministic unclaimed rare first-clear sources already accessible at T12/Q12 (never locked worlds)
  const candidates: readonly {
    readonly sourceId: string;
    readonly claimKey: string;
    readonly claimBucket: 'boss' | 'map';
    readonly world_heart: number;
    readonly transcend_mark: number;
  }[] = [
    { sourceId: 'HM07_BOSS_FIRST_CLEAR', claimKey: 'B_HM07', claimBucket: 'boss', world_heart: 1, transcend_mark: 2 },
    { sourceId: 'HM08_BOSS_FIRST_CLEAR', claimKey: 'B_HM08', claimBucket: 'boss', world_heart: 1, transcend_mark: 2 },
  ];

  let totalWh = 0;
  let totalTm = 0;
  const canAccessHidden = state.unlocked && state.authorityTier === 'Q12' && state.realmStage === 'T12';

  for (const c of candidates) {
    if (seen.has(c.sourceId)) continue;
    seen.add(c.sourceId);
    const alreadyClaimed =
      c.claimBucket === 'boss' ? claimedBosses.has(c.claimKey) : claimedMaps.has(c.claimKey);
    const counted = canAccessHidden && !alreadyClaimed;
    if (counted) {
      totalWh += c.world_heart;
      totalTm += c.transcend_mark;
    }
    sources.push({
      sourceId: c.sourceId,
      category: 'UNLOCKED_UNCLAIMED_HIDDEN_BOSS',
      world_heart: c.world_heart,
      transcend_mark: c.transcend_mark,
      alreadyClaimed,
      counted,
    });
  }

  return {
    world_heart: totalWh,
    transcend_mark: totalTm,
    sources,
    excludesLockedWorlds: true,
    deduplicatedBySourceId: true,
  };
}

export interface V13OriginReserveEvaluation {
  readonly allowed: boolean;
  readonly policyId: typeof V13_ORIGIN_RECONSTRUCTION_RESERVE_POLICY_ID;
  readonly active: boolean;
  readonly errorCode: typeof ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE | null;
  readonly protectedResources: Readonly<{ readonly world_heart: number; readonly transcend_mark: number }>;
  readonly currentBalance: Readonly<{ readonly world_heart: number; readonly transcend_mark: number }>;
  readonly requestedSpend: Readonly<{ readonly world_heart: number; readonly transcend_mark: number }>;
  readonly postSpendBalance: Readonly<{ readonly world_heart: number; readonly transcend_mark: number }>;
  readonly deterministicFutureSources: V13DeterministicFutureRareEvaluation;
  readonly effectivePostSpendBalance: Readonly<{ readonly world_heart: number; readonly transcend_mark: number }>;
  readonly deficits: Readonly<{ readonly world_heart: number; readonly transcend_mark: number }>;
  readonly reasonZh: string;
  readonly recoveryGuidanceZh: string;
}

/**
 * Returns true if RW06 startup has already been paid or RW06 is already reconstructed (WS5 / WL >= 1).
 */
export function isRw06StartupPaidOrCompleted(state: Volume13State): boolean {
  if (state.reconstructedWorlds.worldStartupPaidIds?.includes('RW06')) return true;
  const rw06 = state.reconstructedWorlds.worlds['RW06'];
  if (rw06 && (rw06.completionStage === 'WS5' || rw06.worldEvolutionLevel >= 1)) return true;
  if (state.permanentClaims.worldFirstReconstruct.includes('RW06')) return true;
  return false;
}

/**
 * Returns true when the D124 Origin Reconstruction Reserve guard is currently active for this save.
 * Never active before V13 unlock, never active on Guardian Q10/Q11 limited route (non-Q12),
 * and automatically lifted once RW06 startup is paid.
 */
export function isOriginReconstructionReserveActive(state: Volume13State): boolean {
  if (!state.unlocked) return false;
  if (state.authorityTier !== 'Q12' || state.realmStage !== 'T12') return false;
  return !isRw06StartupPaidOrCompleted(state);
}

/**
 * Evaluates whether a proposed currency spend respects V13_ORIGIN_RECONSTRUCTION_RESERVE.
 * Read-only, deterministic, zero resource minting.
 */
export function evaluateOriginReconstructionReserve(
  state: Volume13State,
  spend: Readonly<Partial<V13Currencies>>,
  context: {
    readonly category: V13ReserveSpendCategory;
    readonly targetWorldId?: string;
    readonly actionType?: string;
  }
): V13OriginReserveEvaluation {
  const curWh = state.currencies.world_heart ?? 0;
  const curTm = state.currencies.transcend_mark ?? 0;
  const reqWh = spend.world_heart ?? 0;
  const reqTm = spend.transcend_mark ?? 0;
  const postWh = curWh - reqWh;
  const postTm = curTm - reqTm;

  const active = isOriginReconstructionReserveActive(state);
  const deterministicFutureSources = evaluateDeterministicFutureRareSources(state);
  const effPostWh = postWh + deterministicFutureSources.world_heart;
  const effPostTm = postTm + deterministicFutureSources.transcend_mark;
  const protectedResources = active
    ? V13_ORIGIN_RESERVE_PROTECTED_RESOURCES
    : Object.freeze({ world_heart: 0, transcend_mark: 0 });

  const pass = (reasonZh: string): V13OriginReserveEvaluation => ({
    allowed: true,
    policyId: V13_ORIGIN_RECONSTRUCTION_RESERVE_POLICY_ID,
    active,
    errorCode: null,
    protectedResources,
    currentBalance: { world_heart: curWh, transcend_mark: curTm },
    requestedSpend: { world_heart: reqWh, transcend_mark: reqTm },
    postSpendBalance: { world_heart: postWh, transcend_mark: postTm },
    deterministicFutureSources,
    effectivePostSpendBalance: { world_heart: effPostWh, transcend_mark: effPostTm },
    deficits: { world_heart: 0, transcend_mark: 0 },
    reasonZh,
    recoveryGuidanceZh: '',
  });

  if (!active) {
    return pass('RW06 原初新界启动稀缺储备保护已解除或未启用');
  }

  // Exempt routes that MUST NEVER be blocked by D124
  if (
    context.category === 'RW06_STARTUP' ||
    (context.category === 'WORLD_STARTUP_OTHER' && context.targetWorldId === 'RW06') ||
    context.category === 'MAINLINE_BREAKTHROUGH' ||
    context.category === 'GUARDIAN_LIMITED_ROUTE'
  ) {
    return pass('豁免路线（主线突破 / 永恒守望受限路线 / RW06 自身启动）放行');
  }

  // If the spend does not touch world_heart or transcend_mark, never block
  if (reqWh <= 0 && reqTm <= 0) {
    return pass('本次消耗不涉及世界之心或超脱印记，放行');
  }

  const whDeficit = reqWh > 0 ? Math.max(0, V13_ORIGIN_RESERVE_PROTECTED_RESOURCES.world_heart - postWh) : 0;
  const tmDeficit = reqTm > 0 ? Math.max(0, V13_ORIGIN_RESERVE_PROTECTED_RESOURCES.transcend_mark - postTm) : 0;

  if (whDeficit > 0 || tmDeficit > 0) {
    const parts: string[] = [];
    if (whDeficit > 0) parts.push(`世界之心需保留 4（消耗后剩余 ${postWh}，缺口 ${whDeficit}）`);
    if (tmDeficit > 0) parts.push(`超脱印记需保留 8（消耗后剩余 ${postTm}，缺口 ${tmDeficit}）`);
    return {
      allowed: false,
      policyId: V13_ORIGIN_RECONSTRUCTION_RESERVE_POLICY_ID,
      active: true,
      errorCode: ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE,
      protectedResources: V13_ORIGIN_RESERVE_PROTECTED_RESOURCES,
      currentBalance: { world_heart: curWh, transcend_mark: curTm },
      requestedSpend: { world_heart: reqWh, transcend_mark: reqTm },
      postSpendBalance: { world_heart: postWh, transcend_mark: postTm },
      deterministicFutureSources,
      effectivePostSpendBalance: { world_heart: effPostWh, transcend_mark: effPostTm },
      deficits: { world_heart: whDeficit, transcend_mark: tmDeficit },
      reasonZh: `原初新界（RW06）启动稀缺储备保护生效：${parts.join('；')}。已拦截本次消耗以防止终局稀缺资源死锁。`,
      recoveryGuidanceZh:
        '合法恢复路径：请先通过主线可重复收益、RW01（末法残界）与 RW05（无道遗世）补足常规启动资源后优先启动 RW06（原初新界）；RW06 启动支付完成后将自动解除储备保护并开启世界之心/超脱印记持续产出。',
    };
  }

  return pass('消耗后（含已解锁未领取确定性来源）仍满足 RW06 启动稀缺储备底线（世界之心 ≥ 4 且超脱印记 ≥ 8），放行');
}
