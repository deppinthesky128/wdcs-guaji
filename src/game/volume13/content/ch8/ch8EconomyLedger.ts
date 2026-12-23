/**
 * Stage XIII-CONTENT-08 (WP-00A D78 + WP-00B D79 + WP-13):
 * Authoritative Terminal Resource Reconciliation, Source-Array Aggregation,
 * Strict Negative Controls (>= 12), and Chapter 8 Optional Economy Sinks.
 *
 * GPT Authoritative Ruling (D79):
 * - World Heart (16 total):
 *   Ch7 open (8): XIII-24 (1) + XIII-25~27 (3) + XIII-28 (4)
 *   Ch8 open (8): XIII-29 pre-T11 (4) + XIII-30 pre-T12 (4)
 *   Mandatory costs: T11 (3) + T12 (5) = 8 -> Final surplus = 8 (4 after optional 4xE4)
 * - Transcend Mark (40 total — NEVER double-count historical 25 + 15):
 *   Ch7 open (16): XIII-25 (2) + XIII-26 (2) + XIII-27 (2) + XIII-28 (10)
 *   Ch8 open (24): XIII-29 pre-T11 (10) + XIII-30 pre-T12 (14)
 *   Mandatory costs: T11 (8) + C_AUTH_UNIFY_CERT (14) + T12 (12) = 34 -> Final surplus = 6
 * - Authoritative Chronological Prefix Order:
 *   1. Ch7 End: WH 8 / TM 16
 *   2. XIII-29 exploration: WH +4 -> 12 / TM +10 -> 26 (all reachable BEFORE T11)
 *   3. T11 breakthrough: WH -3 -> 9 / TM -8 -> 18
 *   4. XIII-30 pre-T12 exploration: WH +4 -> 13 / TM +14 -> 32 (all reachable BEFORE T12)
 *   5. C_AUTH_UNIFY_CERT (RB23): WH 0 -> 13 / TM -14 -> 18
 *   6. T12 breakthrough: WH -5 -> 8 / TM -12 -> 6
 */

import type { V13Currencies } from '../../types';

export type V13TerminalCurrency = 'world_heart' | 'transcend_mark';

export interface V13TerminalResourceSourceEntry {
  readonly sourceId: string;
  readonly currency: V13TerminalCurrency;
  readonly mapId: 'XIII-24' | 'XIII-25' | 'XIII-26' | 'XIII-27' | 'XIII-28' | 'XIII-29' | 'XIII-30';
  readonly chapter: 6 | 7 | 8;
  readonly phaseBucket: 'CH7_OPEN' | 'CH8_XIII29_PRE_T11' | 'CH8_XIII30_PRE_T12';
  readonly amount: number;
  readonly stage: 'T08' | 'T09' | 'T10' | 'T11';
  readonly reachableBeforeT11: boolean;
  readonly reachableBeforeT12: boolean;
  readonly openInContent07: boolean;
  readonly openInContent08: boolean;
  readonly eventKind: 'DEFERRED_CLAIM' | 'BOSS_FIRST_CLEAR' | 'PROOF_S2' | 'PERMISSION_GRANT' | 'RESEARCH' | 'MAIN_QUEST' | 'ANCHOR_GROWTH';
  readonly note: string;
}

export const V13_AUTHORITATIVE_WORLD_HEART_SOURCES: readonly V13TerminalResourceSourceEntry[] = Object.freeze([
  // Chapter 7 open & verified (8)
  Object.freeze({
    sourceId: 'EVT_V13_XIII24_WORLD_HEART_CLAIM',
    currency: 'world_heart',
    mapId: 'XIII-24',
    chapter: 7,
    phaseBucket: 'CH7_OPEN',
    amount: 1,
    stage: 'T08',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: true,
    openInContent08: true,
    eventKind: 'DEFERRED_CLAIM',
    note: 'XIII-24 延迟补领 1 枚世界之心（凭 XIII-24/CB06 可信记录）',
  }),
  Object.freeze({
    sourceId: 'BOSS_FIRST_CLEAR:RB19',
    currency: 'world_heart',
    mapId: 'XIII-25',
    chapter: 7,
    phaseBucket: 'CH7_OPEN',
    amount: 1,
    stage: 'T08',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: true,
    openInContent08: true,
    eventKind: 'BOSS_FIRST_CLEAR',
    note: 'XIII-25 RB19 原初源海巨灵首胜',
  }),
  Object.freeze({
    sourceId: 'BOSS_FIRST_CLEAR:RB20',
    currency: 'world_heart',
    mapId: 'XIII-26',
    chapter: 7,
    phaseBucket: 'CH7_OPEN',
    amount: 1,
    stage: 'T08',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: true,
    openInContent08: true,
    eventKind: 'BOSS_FIRST_CLEAR',
    note: 'XIII-26 RB20 葬世铜棺守灵首胜',
  }),
  Object.freeze({
    sourceId: 'BOSS_FIRST_CLEAR:RB21',
    currency: 'world_heart',
    mapId: 'XIII-27',
    chapter: 7,
    phaseBucket: 'CH7_OPEN',
    amount: 1,
    stage: 'T08',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: true,
    openInContent08: true,
    eventKind: 'BOSS_FIRST_CLEAR',
    note: 'XIII-27 RB21 原初记忆聚合体首胜',
  }),
  Object.freeze({
    sourceId: 'BOSS_FIRST_CLEAR:CB07',
    currency: 'world_heart',
    mapId: 'XIII-28',
    chapter: 7,
    phaseBucket: 'CH7_OPEN',
    amount: 2,
    stage: 'T09',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: true,
    openInContent08: true,
    eventKind: 'BOSS_FIRST_CLEAR',
    note: 'XIII-28 CB07 原初残响首胜',
  }),
  Object.freeze({
    sourceId: 'EVT_PROOF_P07_S2_WORLD_HEART',
    currency: 'world_heart',
    mapId: 'XIII-28',
    chapter: 7,
    phaseBucket: 'CH7_OPEN',
    amount: 2,
    stage: 'T09',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: true,
    openInContent08: true,
    eventKind: 'PROOF_S2',
    note: 'XIII-28 原初证明 P07=S2 圆满达成',
  }),
  // Chapter 8 XIII-29 pre-T11 (4)
  Object.freeze({
    sourceId: 'EVT_PROOF_P05_S2_WORLD_HEART',
    currency: 'world_heart',
    mapId: 'XIII-29',
    chapter: 8,
    phaseBucket: 'CH8_XIII29_PRE_T11',
    amount: 2,
    stage: 'T10',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: false,
    openInContent08: true,
    eventKind: 'PROOF_S2',
    note: 'XIII-29 生死证明 P05=S2 圆满达成（T11突破前合法可达）',
  }),
  Object.freeze({
    sourceId: 'BOSS_FIRST_CLEAR:RB22',
    currency: 'world_heart',
    mapId: 'XIII-29',
    chapter: 8,
    phaseBucket: 'CH8_XIII29_PRE_T11',
    amount: 2,
    stage: 'T10',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: false,
    openInContent08: true,
    eventKind: 'BOSS_FIRST_CLEAR',
    note: 'XIII-29 RB22 生死轮回守墓者首胜（T11突破前合法可达）',
  }),
  // Chapter 8 XIII-30 pre-T12 (4)
  Object.freeze({
    sourceId: 'EVT_CH8_XIII30_ANCHOR04_WORLD_HEART',
    currency: 'world_heart',
    mapId: 'XIII-30',
    chapter: 8,
    phaseBucket: 'CH8_XIII30_PRE_T12',
    amount: 2,
    stage: 'T11',
    reachableBeforeT11: false,
    reachableBeforeT12: true,
    openInContent07: false,
    openInContent08: true,
    eventKind: 'ANCHOR_GROWTH',
    note: 'XIII-30 ANCHOR-04 超脱锚点定锚研究完成（T12突破前合法可达）',
  }),
  Object.freeze({
    sourceId: 'BOSS_FIRST_CLEAR:RB23',
    currency: 'world_heart',
    mapId: 'XIII-30',
    chapter: 8,
    phaseBucket: 'CH8_XIII30_PRE_T12',
    amount: 2,
    stage: 'T11',
    reachableBeforeT11: false,
    reachableBeforeT12: true,
    openInContent07: false,
    openInContent08: true,
    eventKind: 'BOSS_FIRST_CLEAR',
    note: 'XIII-30 RB23 无相归一裁定者首胜（T12突破前合法可达）',
  }),
]);

export const V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES: readonly V13TerminalResourceSourceEntry[] = Object.freeze([
  // Chapter 7 open & verified (16)
  Object.freeze({
    sourceId: 'EVT_CH7_PR_03',
    currency: 'transcend_mark',
    mapId: 'XIII-25',
    chapter: 7,
    phaseBucket: 'CH7_OPEN',
    amount: 2,
    stage: 'T08',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: true,
    openInContent08: true,
    eventKind: 'RESEARCH',
    note: 'XIII-25 原初稳定验证（2枚）',
  }),
  Object.freeze({
    sourceId: 'EVT_CH7_PR_06',
    currency: 'transcend_mark',
    mapId: 'XIII-26',
    chapter: 7,
    phaseBucket: 'CH7_OPEN',
    amount: 2,
    stage: 'T08',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: true,
    openInContent08: true,
    eventKind: 'RESEARCH',
    note: 'XIII-26 原初物质残留比对（2枚）',
  }),
  Object.freeze({
    sourceId: 'EVT_CH7_PR_09',
    currency: 'transcend_mark',
    mapId: 'XIII-27',
    chapter: 7,
    phaseBucket: 'CH7_OPEN',
    amount: 2,
    stage: 'T08',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: true,
    openInContent08: true,
    eventKind: 'RESEARCH',
    note: 'XIII-27 存在消亡正史印证（2枚）',
  }),
  Object.freeze({
    sourceId: 'BOSS_FIRST_CLEAR:CB07',
    currency: 'transcend_mark',
    mapId: 'XIII-28',
    chapter: 7,
    phaseBucket: 'CH7_OPEN',
    amount: 4,
    stage: 'T09',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: true,
    openInContent08: true,
    eventKind: 'BOSS_FIRST_CLEAR',
    note: 'XIII-28 CB07 原初残响首胜（4枚）',
  }),
  Object.freeze({
    sourceId: 'EVT_V13_Q10_XIII28_PRIMAL_PROOF',
    currency: 'transcend_mark',
    mapId: 'XIII-28',
    chapter: 7,
    phaseBucket: 'CH7_OPEN',
    amount: 3,
    stage: 'T09',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: true,
    openInContent08: true,
    eventKind: 'PERMISSION_GRANT',
    note: 'XIII-28 Q10 原初证明权限达成（3枚）',
  }),
  Object.freeze({
    sourceId: 'EVT_PROOF_P07_S2_TRANSCEND_MARK',
    currency: 'transcend_mark',
    mapId: 'XIII-28',
    chapter: 7,
    phaseBucket: 'CH7_OPEN',
    amount: 3,
    stage: 'T09',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: true,
    openInContent08: true,
    eventKind: 'PROOF_S2',
    note: 'XIII-28 P07=S2 圆满达成（3枚）',
  }),
  // Chapter 8 XIII-29 pre-T11 (10)
  Object.freeze({
    sourceId: 'EVT_CH8_XIII29_LIFE_DEATH_SYNC',
    currency: 'transcend_mark',
    mapId: 'XIII-29',
    chapter: 8,
    phaseBucket: 'CH8_XIII29_PRE_T11',
    amount: 3,
    stage: 'T10',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: false,
    openInContent08: true,
    eventKind: 'RESEARCH',
    note: 'XIII-29 生死双态存在连续性验证完成（T11前合法可达，3枚）',
  }),
  Object.freeze({
    sourceId: 'EVT_PROOF_P05_S2_TRANSCEND_MARK',
    currency: 'transcend_mark',
    mapId: 'XIII-29',
    chapter: 8,
    phaseBucket: 'CH8_XIII29_PRE_T11',
    amount: 3,
    stage: 'T10',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: false,
    openInContent08: true,
    eventKind: 'PROOF_S2',
    note: 'XIII-29 生死证明 P05=S2 圆满达成（T11前合法可达，3枚）',
  }),
  Object.freeze({
    sourceId: 'BOSS_FIRST_CLEAR:RB22',
    currency: 'transcend_mark',
    mapId: 'XIII-29',
    chapter: 8,
    phaseBucket: 'CH8_XIII29_PRE_T11',
    amount: 4,
    stage: 'T10',
    reachableBeforeT11: true,
    reachableBeforeT12: true,
    openInContent07: false,
    openInContent08: true,
    eventKind: 'BOSS_FIRST_CLEAR',
    note: 'XIII-29 RB22 生死轮回守墓者首胜（T11前合法可达，4枚）',
  }),
  // Chapter 8 XIII-30 pre-T12 (14)
  Object.freeze({
    sourceId: 'EVT_CH8_XIII30_FORMLESS_STUDY',
    currency: 'transcend_mark',
    mapId: 'XIII-30',
    chapter: 8,
    phaseBucket: 'CH8_XIII30_PRE_T12',
    amount: 4,
    stage: 'T11',
    reachableBeforeT11: false,
    reachableBeforeT12: true,
    openInContent07: false,
    openInContent08: true,
    eventKind: 'RESEARCH',
    note: 'XIII-30 永恒无相本源推演完成（T12前合法可达，4枚）',
  }),
  Object.freeze({
    sourceId: 'EVT_CH8_XIII30_ANCHOR04_TM',
    currency: 'transcend_mark',
    mapId: 'XIII-30',
    chapter: 8,
    phaseBucket: 'CH8_XIII30_PRE_T12',
    amount: 4,
    stage: 'T11',
    reachableBeforeT11: false,
    reachableBeforeT12: true,
    openInContent07: false,
    openInContent08: true,
    eventKind: 'ANCHOR_GROWTH',
    note: 'XIII-30 ANCHOR-04 超脱锚点定锚完成（T12前合法可达，4枚）',
  }),
  Object.freeze({
    sourceId: 'EVT_CH8_XIII30_AUTH07_A4_STUDY',
    currency: 'transcend_mark',
    mapId: 'XIII-30',
    chapter: 8,
    phaseBucket: 'CH8_XIII30_PRE_T12',
    amount: 3,
    stage: 'T11',
    reachableBeforeT11: false,
    reachableBeforeT12: true,
    openInContent07: false,
    openInContent08: true,
    eventKind: 'RESEARCH',
    note: 'XIII-30 最终归真研究与 AUTH-07 A4 资格达成（T12前合法可达，3枚）',
  }),
  Object.freeze({
    sourceId: 'BOSS_FIRST_CLEAR:RB23',
    currency: 'transcend_mark',
    mapId: 'XIII-30',
    chapter: 8,
    phaseBucket: 'CH8_XIII30_PRE_T12',
    amount: 3,
    stage: 'T11',
    reachableBeforeT11: false,
    reachableBeforeT12: true,
    openInContent07: false,
    openInContent08: true,
    eventKind: 'BOSS_FIRST_CLEAR',
    note: 'XIII-30 RB23 无相归一裁定者首胜（T12前合法可达，3枚）',
  }),
]);

export interface V13PrefixSimStep {
  readonly stepOrder: number;
  readonly milestone: string;
  readonly worldHeartDelta: number;
  readonly worldHeartBalance: number;
  readonly transcendMarkDelta: number;
  readonly transcendMarkBalance: number;
  readonly nonNegativeOk: boolean;
}

export interface V13TerminalReconciliationResult {
  readonly currency: V13TerminalCurrency;
  readonly totalSupply: number;
  readonly ch7OpenSupply: number;
  readonly ch8Supply: number;
  readonly xiii29Supply: number;
  readonly xiii30PreT12Supply: number;
  readonly mandatoryCostTotal: number;
  readonly surplusAfterMandatory: number;
  readonly duplicateSourceIds: readonly string[];
  readonly invalidEntries: readonly string[];
  readonly reconciliationPassed: boolean;
  readonly failureReasons: readonly string[];
}

export interface V13TerminalEconomyAuditBundle {
  readonly worldHeart: V13TerminalReconciliationResult;
  readonly transcendMark: V13TerminalReconciliationResult;
  readonly prefixSteps: readonly V13PrefixSimStep[];
  readonly allPrefixesNonNegative: boolean;
  readonly overallPassed: boolean;
  readonly failureReasons: readonly string[];
}

/**
 * D78/D79 Strict Source-Array Reconciliation Evaluator.
 * Every single total MUST be derived from actual source array entries;
 * any zero total, missing source, duplicate sourceId, wrong amount,
 * negative prefix balance, or sub-reconciliation failure MUST fail overallPassed.
 */
export function evaluateTerminalResourceReconciliation(
  whSources: readonly V13TerminalResourceSourceEntry[],
  tmSources: readonly V13TerminalResourceSourceEntry[],
  opts: {
    expectedWhTotal?: number;
    expectedWhCh7?: number;
    expectedWhCh8?: number;
    expectedWhMandatory?: number;
    expectedTmTotal?: number;
    expectedTmCh7?: number;
    expectedTmCh8?: number;
    expectedTmMandatory?: number;
    overridePrefixOrder?: readonly { milestone: string; whDelta: number; tmDelta: number }[];
    forceChildFailureFlag?: boolean;
  } = {}
): V13TerminalEconomyAuditBundle {
  const expWhTotal = opts.expectedWhTotal ?? 16;
  const expWhCh7 = opts.expectedWhCh7 ?? 8;
  const expWhCh8 = opts.expectedWhCh8 ?? 8;
  const expWhMand = opts.expectedWhMandatory ?? 8;

  const expTmTotal = opts.expectedTmTotal ?? 40;
  const expTmCh7 = opts.expectedTmCh7 ?? 16;
  const expTmCh8 = opts.expectedTmCh8 ?? 24;
  const expTmMand = opts.expectedTmMandatory ?? 34;

  const auditOne = (
    currency: V13TerminalCurrency,
    sources: readonly V13TerminalResourceSourceEntry[],
    expTotal: number,
    expCh7: number,
    expCh8: number,
    expMand: number
  ): V13TerminalReconciliationResult => {
    const reasons: string[] = [];
    const seen = new Set<string>();
    const dupes: string[] = [];
    const invalid: string[] = [];

    if (!Array.isArray(sources) || sources.length === 0) {
      reasons.push(`${currency}: source array is empty`);
    }

    let total = 0;
    let ch7 = 0;
    let ch8 = 0;
    let xiii29 = 0;
    let xiii30 = 0;

    for (const entry of sources) {
      if (!entry || typeof entry.sourceId !== 'string' || entry.sourceId.trim().length === 0) {
        invalid.push('MISSING_SOURCE_ID');
        continue;
      }
      if (entry.currency !== currency) {
        invalid.push(`${entry.sourceId}:WRONG_CURRENCY(${String(entry.currency)})`);
      }
      if (seen.has(entry.sourceId)) {
        dupes.push(entry.sourceId);
      } else {
        seen.add(entry.sourceId);
      }
      if (typeof entry.amount !== 'number' || !Number.isFinite(entry.amount) || entry.amount <= 0) {
        invalid.push(`${entry.sourceId}:INVALID_AMOUNT(${String(entry.amount)})`);
        continue;
      }
      if (entry.sourceId.includes('RESERVED') || entry.sourceId.includes('PLACEHOLDER')) {
        invalid.push(`${entry.sourceId}:UNSPLIT_PLACEHOLDER_FORBIDDEN`);
      }
      if (entry.mapId === 'XIII-29' && !entry.reachableBeforeT11) {
        invalid.push(`${entry.sourceId}:XIII29_NOT_REACHABLE_BEFORE_T11`);
      }
      if (entry.mapId === 'XIII-30' && !entry.reachableBeforeT12) {
        invalid.push(`${entry.sourceId}:XIII30_NOT_REACHABLE_BEFORE_T12`);
      }
      total += entry.amount;
      if (entry.phaseBucket === 'CH7_OPEN') ch7 += entry.amount;
      else ch8 += entry.amount;
      if (entry.mapId === 'XIII-29') xiii29 += entry.amount;
      if (entry.mapId === 'XIII-30') xiii30 += entry.amount;
    }

    if (total === 0) reasons.push(`${currency}: computed totalSupply is 0`);
    if (total !== expTotal) reasons.push(`${currency}: totalSupply=${total} !== expected ${expTotal}`);
    if (ch7 !== expCh7) reasons.push(`${currency}: ch7OpenSupply=${ch7} !== expected ${expCh7}`);
    if (ch8 !== expCh8) reasons.push(`${currency}: ch8Supply=${ch8} !== expected ${expCh8}`);
    if (ch7 + ch8 !== total) reasons.push(`${currency}: ch7+ch8 (${ch7 + ch8}) !== total (${total})`);
    if (dupes.length > 0) reasons.push(`${currency}: duplicate sourceIds: ${dupes.join(',')}`);
    if (invalid.length > 0) reasons.push(`${currency}: invalid entries: ${invalid.join(',')}`);
    if (total - expMand < 0) reasons.push(`${currency}: negative surplus ${total - expMand}`);

    return {
      currency,
      totalSupply: total,
      ch7OpenSupply: ch7,
      ch8Supply: ch8,
      xiii29Supply: xiii29,
      xiii30PreT12Supply: xiii30,
      mandatoryCostTotal: expMand,
      surplusAfterMandatory: total - expMand,
      duplicateSourceIds: dupes,
      invalidEntries: invalid,
      reconciliationPassed: reasons.length === 0 && opts.forceChildFailureFlag !== true,
      failureReasons: opts.forceChildFailureFlag ? [...reasons, `${currency}: forced child reconciliation failure`] : reasons,
    };
  };

  const wh = auditOne('world_heart', whSources, expWhTotal, expWhCh7, expWhCh8, expWhMand);
  const tm = auditOne('transcend_mark', tmSources, expTmTotal, expTmCh7, expTmCh8, expTmMand);

  const rawSteps = opts.overridePrefixOrder ?? [
    { milestone: 'CH7_END_INHERITED', whDelta: wh.ch7OpenSupply, tmDelta: tm.ch7OpenSupply },
    { milestone: 'XIII_29_PRE_T11_EXPLORATION', whDelta: wh.xiii29Supply, tmDelta: tm.xiii29Supply },
    { milestone: 'T11_BREAKTHROUGH_COST', whDelta: -3, tmDelta: -8 },
    { milestone: 'XIII_30_PRE_T12_EXPLORATION', whDelta: wh.xiii30PreT12Supply, tmDelta: tm.xiii30PreT12Supply },
    { milestone: 'C_AUTH_UNIFY_CERT_7xA4_COST', whDelta: 0, tmDelta: -14 },
    { milestone: 'T12_BREAKTHROUGH_COST', whDelta: -5, tmDelta: -12 },
  ];

  const prefixSteps: V13PrefixSimStep[] = [];
  let whBal = 0;
  let tmBal = 0;
  let allPrefixesNonNegative = true;
  const prefixErrors: string[] = [];

  rawSteps.forEach((s, idx) => {
    whBal += s.whDelta;
    tmBal += s.tmDelta;
    const ok = whBal >= 0 && tmBal >= 0;
    if (!ok) {
      allPrefixesNonNegative = false;
      prefixErrors.push(`PREFIX_NEGATIVE_AT_STEP_${idx + 1}:${s.milestone}(WH=${whBal},TM=${tmBal})`);
    }
    prefixSteps.push({
      stepOrder: idx + 1,
      milestone: s.milestone,
      worldHeartDelta: s.whDelta,
      worldHeartBalance: whBal,
      transcendMarkDelta: s.tmDelta,
      transcendMarkBalance: tmBal,
      nonNegativeOk: ok,
    });
  });

  const allReasons = [
    ...wh.failureReasons,
    ...tm.failureReasons,
    ...prefixErrors,
  ];
  if (!wh.reconciliationPassed && !allReasons.some((r) => r.includes('world_heart'))) {
    allReasons.push('world_heart reconciliationPassed is false');
  }
  if (!tm.reconciliationPassed && !allReasons.some((r) => r.includes('transcend_mark'))) {
    allReasons.push('transcend_mark reconciliationPassed is false');
  }

  return {
    worldHeart: wh,
    transcendMark: tm,
    prefixSteps,
    allPrefixesNonNegative,
    overallPassed: wh.reconciliationPassed && tm.reconciliationPassed && allPrefixesNonNegative && allReasons.length === 0,
    failureReasons: allReasons,
  };
}

export interface V13Ch8OptionalSinkDef {
  readonly sinkId: string;
  readonly name: string;
  readonly cost: Partial<V13Currencies>;
  readonly maxPurchases: number;
  readonly description: string;
}

export const CH8_OPTIONAL_SINKS: readonly V13Ch8OptionalSinkDef[] = Object.freeze([
  Object.freeze({
    sinkId: 'CH8_SINK_LIFE_DEATH_TEMPERING',
    name: '生死道躯淬炼',
    cost: Object.freeze({ dao_origin: 450, primal_source: 15 }),
    maxPurchases: 3,
    description: '消耗大道本源与原初道源稳固生死双态抗性',
  }),
  Object.freeze({
    sinkId: 'CH8_SINK_FORMLESS_INSIGHT',
    name: '无相道韵推演',
    cost: Object.freeze({ dao_origin: 600, void_essence: 25 }),
    maxPurchases: 3,
    description: '消耗大道本源与虚无精华强化无相境探索适应性',
  }),
  Object.freeze({
    sinkId: 'CH8_SINK_UNIFY_RESONANCE',
    name: '七权共鸣铭刻',
    cost: Object.freeze({ dao_origin: 800, true_self_mark: 2 }),
    maxPurchases: 2,
    description: '消耗大道本源与真我印记微调七权共鸣回路',
  }),
]);

export const CH8_OPTIONAL_SINK_MAP: Readonly<Record<string, V13Ch8OptionalSinkDef>> = Object.freeze(
  Object.fromEntries(CH8_OPTIONAL_SINKS.map((s) => [s.sinkId, s]))
);
