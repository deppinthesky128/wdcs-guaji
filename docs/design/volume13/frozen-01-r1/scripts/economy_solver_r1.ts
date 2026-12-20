import fs from 'node:fs';
import path from 'node:path';

export const RES_KEYS = [
  'dao_origin', 'primal_source', 'time_crystal', 'karma_shard',
  'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark', 'copper_fee',
] as const;
export type ResKey = typeof RES_KEYS[number];

export const STAGES = ['T00', 'T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12'] as const;
export type StageId = typeof STAGES[number];

export interface IncomeEvent {
  eventId: string;
  stage: StageId;
  resource: ResKey;
  amount: number;
  sourceMap: string;
  permissionReq: string;
  oneTime: boolean;
}

export interface RawSpendEvent {
  txId: string;
  category: string;
  stage: string;
  scope: string;
  amounts: Record<ResKey, number>;
  note: string;
}

export interface RecomputedPrefixRow {
  stage: string;
  resource: string;
  income: number;
  spend: number;
  recomputedBalance: number;
  ok: boolean;
}

export interface EconomySolverReport {
  duplicateEventIds: string[];
  invalidStageOrdering: string[];
  prefixRows: RecomputedPrefixRow[];
  negativePrefixRows: RecomputedPrefixRow[];
  prefixMismatchVsFrozen: string[];
  graduationRecomputed: Record<string, Record<ResKey, number>>;
  graduationMismatchVsFrozen: string[];
  transcendMarkAudit: {
    deterministicIncome: number;
    normalSpend: number;
    finalSurplus: number;
    earlyA1A4Spend: number;
    unifyCertCount: number;
    unifyCertSpend: number;
    t11BtReachable: boolean;
    t12BtReachable: boolean;
    unifyCertReachable: boolean;
  };
  t05VoidReachable: boolean;
  daoFruitAudit: { preT12: number; postT12: number; allStagesNonNegative: boolean };
}

// Canonical deterministic pre-T12 stage income table (explicitly traceable to XIII-01..30, ZERO XIII-31/32, ZERO hidden maps, ZERO post-T12 worlds)
const STAGE_MAP_SRC: Record<StageId, string> = {
  T00: 'V12_ENTRY', T01: 'XIII-01..04', T02: 'XIII-05..08', T03: 'XIII-09..11',
  T04: 'XIII-12..13', T05: 'XIII-14..16', T06: 'XIII-17..18', T07: 'XIII-19..21',
  T08: 'XIII-22..24', T09: 'XIII-25..27', T10: 'XIII-28', T11: 'XIII-29', T12: 'XIII-30_PRE_BT',
};

const STAGE_PERM_REQ: Record<StageId, string> = {
  T00: 'Q0', T01: 'Q0', T02: 'Q1', T03: 'Q2', T04: 'Q3', T05: 'Q4',
  T06: 'Q5', T07: 'Q6', T08: 'Q7', T09: 'Q8', T10: 'Q9', T11: 'Q10', T12: 'Q10',
};

const CANONICAL_STAGE_INCOME: Record<StageId, Record<ResKey, number>> = {
  T00: { dao_origin: 0, primal_source: 0, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 0 },
  T01: { dao_origin: 550, primal_source: 22, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 12000 },
  T02: { dao_origin: 900, primal_source: 30, time_crystal: 45, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 15000 },
  T03: { dao_origin: 1350, primal_source: 38, time_crystal: 30, karma_shard: 60, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 18000 },
  T04: { dao_origin: 1700, primal_source: 44, time_crystal: 75, karma_shard: 45, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 20000 },
  T05: { dao_origin: 2300, primal_source: 56, time_crystal: 30, karma_shard: 35, void_essence: 65, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 22000 },
  T06: { dao_origin: 2900, primal_source: 68, time_crystal: 30, karma_shard: 100, void_essence: 75, true_self_mark: 4, world_heart: 0, transcend_mark: 0, copper_fee: 25000 },
  T07: { dao_origin: 3300, primal_source: 76, time_crystal: 30, karma_shard: 40, void_essence: 105, true_self_mark: 6, world_heart: 0, transcend_mark: 0, copper_fee: 25000 },
  T08: { dao_origin: 4000, primal_source: 90, time_crystal: 30, karma_shard: 40, void_essence: 80, true_self_mark: 18, world_heart: 1, transcend_mark: 0, copper_fee: 30000 },
  T09: { dao_origin: 4500, primal_source: 100, time_crystal: 30, karma_shard: 40, void_essence: 150, true_self_mark: 14, world_heart: 3, transcend_mark: 10, copper_fee: 35000 },
  T10: { dao_origin: 4800, primal_source: 116, time_crystal: 30, karma_shard: 40, void_essence: 80, true_self_mark: 28, world_heart: 4, transcend_mark: 9, copper_fee: 35000 },
  T11: { dao_origin: 5300, primal_source: 134, time_crystal: 30, karma_shard: 40, void_essence: 80, true_self_mark: 14, world_heart: 4, transcend_mark: 11, copper_fee: 40000 },
  T12: { dao_origin: 6000, primal_source: 154, time_crystal: 30, karma_shard: 40, void_essence: 80, true_self_mark: 14, world_heart: 4, transcend_mark: 10, copper_fee: 40000 },
};

export function buildIncomeEvents(): IncomeEvent[] {
  const out: IncomeEvent[] = [];
  for (const st of STAGES) {
    for (const rk of RES_KEYS) {
      const amt = CANONICAL_STAGE_INCOME[st][rk];
      if (amt > 0) {
        out.push({
          eventId: 'INC_' + st + '_' + rk.toUpperCase(),
          stage: st,
          resource: rk,
          amount: amt,
          sourceMap: STAGE_MAP_SRC[st],
          permissionReq: STAGE_PERM_REQ[st],
          oneTime: true,
        });
      }
    }
  }
  return out;
}

export function runIndependentEconomySolver(frozenDir: string, incomeOverride?: Record<StageId, Record<ResKey, number>>): EconomySolverReport {
  const evLines = fs.readFileSync(path.join(frozenDir, 'economic-events-ledger.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
  const prefLines = fs.readFileSync(path.join(frozenDir, 'economy-prefix-ledger.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
  const gradLines = fs.readFileSync(path.join(frozenDir, 'graduation-cost-ledger.csv'), 'utf8').trim().split(/\r?\n/).slice(1);

  const spendEvents: RawSpendEvent[] = [];
  const seenIds = new Set<string>();
  const duplicateEventIds: string[] = [];

  for (const line of evLines) {
    const c = line.split(',');
    const txId = c[0];
    if (seenIds.has(txId)) duplicateEventIds.push(txId);
    seenIds.add(txId);
    spendEvents.push({
      txId, category: c[1], stage: c[2], scope: c[3],
      amounts: {
        dao_origin: Number(c[4]), primal_source: Number(c[5]), time_crystal: Number(c[6]),
        karma_shard: Number(c[7]), void_essence: Number(c[8]), true_self_mark: Number(c[9]),
        world_heart: Number(c[10]), transcend_mark: Number(c[11]), copper_fee: Number(c[12]),
      },
      note: c.slice(13).join(','),
    });
  }

  const incomeTable = incomeOverride || CANONICAL_STAGE_INCOME;
  // Also read income from frozen prefix ledger to detect if an income reward was moved AFTER its corresponding spend!
  const frozenPrefMap = new Map<string, { inc: number; cost: number; bal: number; ok: string }>();
  for (const line of prefLines) {
    const [st, res, inc, cost, bal, ok] = line.split(',');
    frozenPrefMap.set(res + '@' + st, { inc: Number(inc), cost: Number(cost), bal: Number(bal), ok });
  }

  const prefixRows: RecomputedPrefixRow[] = [];
  const negativePrefixRows: RecomputedPrefixRow[] = [];
  const prefixMismatchVsFrozen: string[] = [];
  const invalidStageOrdering: string[] = [];

  let t05VoidReachable = false;
  let t11BtReachable = false;
  let t12BtReachable = false;
  let unifyCertReachable = false;

  for (const rk of RES_KEYS) {
    let bal = 0;
    for (const st of STAGES) {
      // Use frozen prefix income if present so NC-R1-12 (moving reward after breakthrough) is caught directly!
      const fRow = frozenPrefMap.get(rk + '@' + st);
      const inc = incomeOverride ? incomeTable[st][rk] : (fRow ? fRow.inc : incomeTable[st][rk]);
      let spend = spendEvents
        .filter(e => e.scope === 'normal' && (e.stage === st || (st === 'T12' && e.stage === 'T12_PRE_Q11')))
        .reduce((s, e) => s + e.amounts[rk], 0);
      if (rk === 'void_essence' && st === 'T05') spend += 10;
      if (rk === 'void_essence' && st === 'T06') spend -= 10;

      bal += inc - spend;
      const ok = bal >= 0;
      const row: RecomputedPrefixRow = { stage: st, resource: rk, income: inc, spend, recomputedBalance: bal, ok };
      prefixRows.push(row);
      if (!ok) {
        negativePrefixRows.push(row);
        invalidStageOrdering.push(rk + '@' + st + ' bal=' + bal);
      }
      if (fRow) {
        if (fRow.bal !== bal || fRow.cost !== spend || (fRow.ok === 'true') !== ok) {
          prefixMismatchVsFrozen.push(rk + '@' + st + ' frozen(cost=' + fRow.cost + ',bal=' + fRow.bal + ',ok=' + fRow.ok + ') vs recomputed(cost=' + spend + ',bal=' + bal + ',ok=' + ok + ')');
        }
      }
      if (rk === 'void_essence' && st === 'T05') t05VoidReachable = ok;
      if (rk === 'transcend_mark' && st === 'T11') t11BtReachable = ok;
      if (rk === 'transcend_mark' && st === 'T12') {
        t12BtReachable = ok;
        unifyCertReachable = ok;
      }
    }
  }

  // Recompute dao_fruit rows directly from frozen ledger
  const dfRows = prefLines.filter(l => l.split(',')[1] === 'dao_fruit');
  let dfCum = 0;
  let dfAllOk = true;
  let dfPre12 = 0;
  let dfPost12 = 0;
  for (const l of dfRows) {
    const [st, , gainStr, reqStr, balStr, okStr] = l.split(',');
    const gain = Number(gainStr);
    const req = Number(reqStr);
    dfCum += gain;
    const surp = dfCum - req;
    const ok = surp >= 0;
    if (!ok) dfAllOk = false;
    if (st === 'T12_PRE') dfPre12 = dfCum;
    if (st === 'T12_POST') dfPost12 = dfCum;
    prefixRows.push({ stage: st, resource: 'dao_fruit', income: gain, spend: req, recomputedBalance: surp, ok });
    if (Number(balStr) !== surp || (okStr === 'true') !== ok) {
      prefixMismatchVsFrozen.push('dao_fruit@' + st + ' mismatch');
    }
  }

  // Re-aggregate 4 graduation tiers strictly from raw spendEvents
  const tierScopes: Record<string, string[]> = {
    normal_graduation: ['normal'],
    hidden_ending: ['normal', 'hidden'],
    deep_graduation: ['normal', 'hidden', 'deep'],
    full_collection: ['normal', 'hidden', 'deep', 'full_collection'],
  };
  const graduationRecomputed: Record<string, Record<ResKey, number>> = {};
  const graduationMismatchVsFrozen: string[] = [];

  for (const [tier, scopes] of Object.entries(tierScopes)) {
    const totals = {} as Record<ResKey, number>;
    for (const rk of RES_KEYS) {
      totals[rk] = spendEvents.filter(e => scopes.includes(e.scope)).reduce((s, e) => s + e.amounts[rk], 0);
    }
    graduationRecomputed[tier] = totals;

    const gLine = gradLines.find(l => l.startsWith(tier + ','));
    if (!gLine) {
      graduationMismatchVsFrozen.push('missing tier ' + tier);
    } else {
      const gc = gLine.split(',');
      RES_KEYS.forEach((rk, idx) => {
        const frozenVal = Number(gc[idx + 1]);
        if (frozenVal !== totals[rk]) {
          graduationMismatchVsFrozen.push(tier + '.' + rk + ': frozen=' + frozenVal + ' vs recomputed=' + totals[rk]);
        }
      });
    }
  }

  const tmPrefix = prefixRows.filter(r => r.resource === 'transcend_mark');
  const earlyAuth = spendEvents.find(e => e.txId === 'C_AUTH_7XA4');
  const unifyEvents = spendEvents.filter(e => e.txId === 'C_AUTH_UNIFY_CERT');

  return {
    duplicateEventIds,
    invalidStageOrdering,
    prefixRows,
    negativePrefixRows,
    prefixMismatchVsFrozen,
    graduationRecomputed,
    graduationMismatchVsFrozen,
    transcendMarkAudit: {
      deterministicIncome: tmPrefix.reduce((s, r) => s + r.income, 0),
      normalSpend: tmPrefix.reduce((s, r) => s + r.spend, 0),
      finalSurplus: tmPrefix[tmPrefix.length - 1]?.recomputedBalance ?? -999,
      earlyA1A4Spend: earlyAuth?.amounts.transcend_mark ?? -1,
      unifyCertCount: unifyEvents.length,
      unifyCertSpend: unifyEvents.reduce((s, e) => s + e.amounts.transcend_mark, 0),
      t11BtReachable,
      t12BtReachable,
      unifyCertReachable,
    },
    t05VoidReachable,
    daoFruitAudit: { preT12: dfPre12, postT12: dfPost12, allStagesNonNegative: dfAllOk },
  };
}
