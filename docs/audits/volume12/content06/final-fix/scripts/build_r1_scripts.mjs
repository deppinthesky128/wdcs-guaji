import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_SCRIPTS = path.join(ROOT, 'docs/audits/volume12/content06/final-fix/scripts');

// ------------------------------------------------------------
// 1. Build r1_wp02_natural_routes.ts from audit_part5_natural_routes_and_provenance.ts
// ------------------------------------------------------------
let p5 = fs.readFileSync(path.join(ROOT, 'docs/audits/volume12/content06/final/scripts/audit_part5_natural_routes_and_provenance.ts'), 'utf8');

// Redirect output dir
p5 = p5.replace(
  "const OUT_DIR = path.join(ROOT, 'docs/audits/volume12/content06/final');",
  "const OUT_DIR = path.join(ROOT, 'docs/audits/volume12/content06/final-fix');"
);

// Add extra imports
p5 = p5.replace(
  "  claimV12C06Achievement,\n",
  "  allocateV12C06TransactionIdentity,\n  claimV12C06Achievement,\n  claimV12C06MemorialToken,\n  hasVerifiedV12C06CopperCoffinTierFirstClear,\n"
);
p5 = p5.replace(
  "import { computeDerivedStats } from '../../../../../../src/game/systems/statsSystem';",
  "import { computeDerivedStats } from '../../../../../../src/game/systems/statsSystem';\nimport { exportEncryptedSave, importEncryptedSave } from '../../../../../../src/game/systems/saveSystem';\nimport { sellInventoryItem } from '../../../../../../src/game/systems/inventorySystem';\nimport { V12_C06_MEMORIAL_ITEM_ID } from '../../../../../../src/game/data/volume12Content06FrozenData';"
);

// Replace 5 transactional calls with allocateV12C06TransactionIdentity
p5 = p5.replace(
  "const ex = exchangeV12C06TerminalEquipment(s, { itemId, txId: `nat_${panel}_exg_${txSeq++}`, now });",
  "const _txEx = allocateV12C06TransactionIdentity(s, 'terminal_exchange', now);\n    now = Math.max(now, _txEx.txTs);\n    const ex = exchangeV12C06TerminalEquipment(s, { itemId, txId: _txEx.txId, txSeq: _txEx.txSeq, now: _txEx.txTs });"
);
p5 = p5.replace(
  "const stRes = strengthenV12C06TerminalEquipment(s, { uid: eq.uid, txId: `nat_${panel}_str_${txSeq++}`, now });",
  "const _txSt = allocateV12C06TransactionIdentity(s, 'terminal_strengthen', now);\n        now = Math.max(now, _txSt.txTs);\n        const stRes = strengthenV12C06TerminalEquipment(s, { uid: eq.uid, txId: _txSt.txId, txSeq: _txSt.txSeq, now: _txSt.txTs });"
);
p5 = p5.replace(
  "const pRes = exchangeAndConsumeV12C06BeyondPill(s, { pillId, quantity: 10, txId: `nat_${panel}_pill_${txSeq++}`, now });",
  "const _txP10 = allocateV12C06TransactionIdentity(s, 'beyond_pill', now);\n        now = Math.max(now, _txP10.txTs);\n        const pRes = exchangeAndConsumeV12C06BeyondPill(s, { pillId, quantity: 10, txId: _txP10.txId, txSeq: _txP10.txSeq, now: _txP10.txTs });"
);
p5 = p5.replace(
  "const pRes1 = exchangeAndConsumeV12C06BeyondPill(s, { pillId, quantity: 1, txId: `nat_${panel}_pill_${txSeq++}`, now });",
  "const _txP1 = allocateV12C06TransactionIdentity(s, 'beyond_pill', now);\n          now = Math.max(now, _txP1.txTs);\n          const pRes1 = exchangeAndConsumeV12C06BeyondPill(s, { pillId, quantity: 1, txId: _txP1.txId, txSeq: _txP1.txSeq, now: _txP1.txTs });"
);
p5 = p5.replace(
  "claimV12C06PendingCopperCoffinDrops(s, { txId: `nat_${panel}_pend_${txSeq++}`, now });",
  "const _txPend = allocateV12C06TransactionIdentity(s, 'claim_pending_drops', now);\n    now = Math.max(now, _txPend.txTs);\n    claimV12C06PendingCopperCoffinDrops(s, { txId: _txPend.txId, txSeq: _txPend.txSeq, now: _txPend.txTs });"
);

// Replace tail of runNaturalProgressionRoute to also verify 4 Copper Coffin achievements (+3,800 pts), memorial token, disposal block, duplicate reclaim block, and WDCS1 roundtrip
const returnMarker = "  const finalC06 = getC06();\n  return {";
const returnIdx = p5.indexOf(returnMarker);
if (returnIdx < 0) throw new Error('Could not find returnMarker in audit_part5');

const r1VerificationBlock = `  const finalC06 = getC06();
  const coffinAchIds = [
    'ach_v12_c06_08_coffin_tier1',
    'ach_v12_c06_09_coffin_tier2',
    'ach_v12_c06_10_coffin_tier3',
    'ach_v12_c06_11_coffin_tier4',
  ] as const;
  const coffinAchVerified = coffinAchIds.map((achId) => {
    const claimed = finalC06.claimedAchievementIds.includes(achId);
    const meta = V12_C06_ACHIEVEMENTS.find((a) => a.id === achId);
    return {
      achId,
      claimed,
      rewardPoints: meta?.rewardPoints ?? 0,
    };
  });
  const coffinAchPointsTotal = coffinAchVerified
    .filter((a) => a.claimed)
    .reduce((acc, a) => acc + a.rewardPoints, 0);
  const tierEvidenceVerified = {
    1: hasVerifiedV12C06CopperCoffinTierFirstClear(s, 1),
    2: hasVerifiedV12C06CopperCoffinTierFirstClear(s, 2),
    3: hasVerifiedV12C06CopperCoffinTierFirstClear(s, 3),
    4: hasVerifiedV12C06CopperCoffinTierFirstClear(s, 4),
  };

  // Claim Tier IV memorial token & verify protection
  const memClaim = claimV12C06MemorialToken(s, { now });
  const tok = s.inventory.find((it) => it.itemId === V12_C06_MEMORIAL_ITEM_ID);
  if (tok) tok.locked = false;
  const sellUnlockedRes = tok ? sellInventoryItem(s, tok.uid, 1) : { ok: false, reason: 'NO_TOKEN' };
  const dupClaimRes = claimV12C06MemorialToken(s, { now: now + 1000 });

  // WDCS1 roundtrip protection check
  const exported = exportEncryptedSave(s);
  const imported = importEncryptedSave(exported);
  const rtState = imported.ok ? imported.state : null;
  const wdcs1Roundtrip = {
    ok: imported.ok,
    tierEvidenceAfterRoundtrip: rtState
      ? {
          1: hasVerifiedV12C06CopperCoffinTierFirstClear(rtState, 1),
          2: hasVerifiedV12C06CopperCoffinTierFirstClear(rtState, 2),
          3: hasVerifiedV12C06CopperCoffinTierFirstClear(rtState, 3),
          4: hasVerifiedV12C06CopperCoffinTierFirstClear(rtState, 4),
        }
      : null,
    memorialCountAfterRoundtrip: rtState ? getItemCount(rtState, V12_C06_MEMORIAL_ITEM_ID) : 0,
    reclaimAfterRoundtripReasonCode: rtState ? claimV12C06MemorialToken(rtState, { now: now + 2000 }).reasonCode : null,
  };

  return {
    route: panel === 'D3' ? 'Route A (Legal D3 True Ending)' : 'Route B (Legal D5 No-Crown No-Netherworld)',
    panel,
    evidenceLevel: 'NATURAL_ROUTE_REPLAY_VERIFIED',
    upstreamStartingSnapshotSource: \`buildDPanelState('\${panel}') + real production altar final battle & resolveVolume12Ending('shatter_origin')\`,
    zeroFutureResourceInjection: true,
    negativeStockDetected,
    totalEventsCount: events.length,
    txCounterFinal: finalC06.txReplay?.counter ?? (finalC06 as any).txCounter ?? null,
    coffinAchVerified,
    coffinAchPointsTotal,
    tierEvidenceVerified,
    memorialProtection: {
      claimOk: memClaim.ok,
      claimReasonCode: memClaim.reasonCode,
      tokenCountAfterClaim: getItemCount(s, V12_C06_MEMORIAL_ITEM_ID),
      unlockedSellBlocked: !sellUnlockedRes.ok,
      unlockedSellResult: sellUnlockedRes,
      duplicateClaimBlocked: !dupClaimRes.ok && dupClaimRes.reasonCode === 'ALREADY_CLAIMED',
      duplicateClaimReasonCode: dupClaimRes.reasonCode,
    },
    wdcs1Roundtrip,
    milestones: {
`;

p5 = p5.slice(0, returnIdx) + r1VerificationBlock + p5.slice(returnIdx + "  const finalC06 = getC06();\n  return {\n    route: panel === 'D3' ? 'Route A (Legal D3 True Ending)' : 'Route B (Legal D5 No-Crown No-Netherworld)',\n    panel,\n    evidenceLevel: 'NATURAL_ROUTE_REPLAY_VERIFIED',\n    upstreamStartingSnapshotSource: `buildDPanelState('${panel}') + real production altar final battle & resolveVolume12Ending('shatter_origin')`,\n    zeroFutureResourceInjection: true,\n    negativeStockDetected,\n    totalEventsCount: events.length,\n    milestones: {\n".length);

// Replace final writeFileSync section with R1 output files ONLY
const routeACallIdx = p5.indexOf("const routeA = runNaturalProgressionRoute('D3', 42);");
if (routeACallIdx < 0) throw new Error('Could not find routeA call');
const tail = `const routeA = runNaturalProgressionRoute('D3', 42);
const routeB = runNaturalProgressionRoute('D5', 42);

fs.writeFileSync(path.join(OUT_DIR, '05a-natural-route-a-event-ledger.json'), JSON.stringify(routeA, null, 2));
fs.writeFileSync(path.join(OUT_DIR, '05b-natural-route-b-event-ledger.json'), JSON.stringify(routeB, null, 2));

const bothClearedAll4 = Boolean(
  routeA.milestones.tier1.won &&
  routeA.milestones.tier2.won &&
  routeA.milestones.tier3.won &&
  routeA.milestones.tier4.won &&
  routeB.milestones.tier1.won &&
  routeB.milestones.tier2.won &&
  routeB.milestones.tier3.won &&
  routeB.milestones.tier4.won
);

const bothFullAchAndMemorial = Boolean(
  routeA.coffinAchPointsTotal === 3800 &&
  routeB.coffinAchPointsTotal === 3800 &&
  routeA.memorialProtection.claimOk &&
  routeB.memorialProtection.claimOk &&
  routeA.memorialProtection.unlockedSellBlocked &&
  routeB.memorialProtection.unlockedSellBlocked &&
  routeA.memorialProtection.duplicateClaimBlocked &&
  routeB.memorialProtection.duplicateClaimBlocked &&
  routeA.wdcs1Roundtrip.ok &&
  routeB.wdcs1Roundtrip.ok &&
  routeA.wdcs1Roundtrip.memorialCountAfterRoundtrip === 1 &&
  routeB.wdcs1Roundtrip.memorialCountAfterRoundtrip === 1 &&
  routeA.wdcs1Roundtrip.reclaimAfterRoundtripReasonCode === 'ALREADY_CLAIMED' &&
  routeB.wdcs1Roundtrip.reclaimAfterRoundtripReasonCode === 'ALREADY_CLAIMED'
);

const summary05 = {
  auditStage: 'Stage XII-CONTENT-06-FINAL-FIX-R1',
  workPackage: 'WP-R1-02',
  generatedAt: new Date().toISOString(),
  overallEvidenceLevel: bothClearedAll4 && !routeA.negativeStockDetected && !routeB.negativeStockDetected
    ? 'NATURAL_ROUTE_REPLAY_VERIFIED'
    : 'BLOCKED_OR_INCOMPLETE',
  bothClearedAll4TiersDeterministically: bothClearedAll4,
  bothFullAchievementsAndMemorialProtected: bothFullAchAndMemorial,
  hardenedMonotonicTxProtocolUsed: true,
  fullEventLedgers: {
    routeA: '05a-natural-route-a-event-ledger.json',
    routeB: '05b-natural-route-b-event-ledger.json',
  },
  routes: [routeA, routeB].map((r) => ({
    route: r.route,
    panel: r.panel,
    evidenceLevel: r.evidenceLevel,
    zeroFutureResourceInjection: r.zeroFutureResourceInjection,
    negativeStockDetected: r.negativeStockDetected,
    totalEventsCount: r.totalEventsCount,
    coffinAchPointsTotal: r.coffinAchPointsTotal,
    coffinAchVerified: r.coffinAchVerified,
    tierEvidenceVerified: r.tierEvidenceVerified,
    memorialProtection: r.memorialProtection,
    wdcs1Roundtrip: r.wdcs1Roundtrip,
    milestones: {
      tier1: { hours: r.milestones.tier1.hours, won: r.milestones.tier1.won, ttkSec: r.milestones.tier1.ttkSec, primordialTotalPts: r.milestones.tier1.snap.primordialTotalPts },
      tier2: { hours: r.milestones.tier2.hours, won: r.milestones.tier2.won, ttkSec: r.milestones.tier2.ttkSec, tier1FarmKills: r.milestones.tier2.tier1FarmKills, primordialTotalPts: r.milestones.tier2.snap.primordialTotalPts },
      tier3: { hours: r.milestones.tier3.hours, won: r.milestones.tier3.won, ttkSec: r.milestones.tier3.ttkSec, tier2FarmKills: r.milestones.tier3.tier2FarmKills, primordialTotalPts: r.milestones.tier3.snap.primordialTotalPts },
      tier4: { hours: r.milestones.tier4.hours, won: r.milestones.tier4.won, ttkSec: r.milestones.tier4.ttkSec, tier3FarmKills: r.milestones.tier4.tier3FarmKills, weaponEnhancedTo: r.milestones.tier4.weaponEnhancedTo, primordialTotalPts: r.milestones.tier4.snap.primordialTotalPts },
    },
    finalStateSummary: r.finalStateSummary,
  })),
};

fs.writeFileSync(path.join(OUT_DIR, '05-natural-routes-reverification.json'), JSON.stringify(summary05, null, 2));
console.log(JSON.stringify({
  ok: bothClearedAll4 && bothFullAchAndMemorial,
  overallEvidenceLevel: summary05.overallEvidenceLevel,
  bothClearedAll4TiersDeterministically: bothClearedAll4,
  bothFullAchievementsAndMemorialProtected: bothFullAchAndMemorial,
  routeATiers: { t1: routeA.milestones.tier1.won, t2: routeA.milestones.tier2.won, t3: routeA.milestones.tier3.won, t4: routeA.milestones.tier4.won, achPts: routeA.coffinAchPointsTotal, events: routeA.totalEventsCount, negStock: routeA.negativeStockDetected },
  routeBTiers: { t1: routeB.milestones.tier1.won, t2: routeB.milestones.tier2.won, t3: routeB.milestones.tier3.won, t4: routeB.milestones.tier4.won, achPts: routeB.coffinAchPointsTotal, events: routeB.totalEventsCount, negStock: routeB.negativeStockDetected },
}, null, 2));
`;

fs.writeFileSync(path.join(OUT_SCRIPTS, 'r1_wp02_natural_routes.ts'), p5.slice(0, routeACallIdx) + tail);
console.log('Generated r1_wp02_natural_routes.ts');

// ------------------------------------------------------------
// 2. Build r1_wp03_combat_matrix.ts from audit_part4_combat_audits.ts
// ------------------------------------------------------------
let p4 = fs.readFileSync(path.join(ROOT, 'docs/audits/volume12/content06/final/scripts/audit_part4_combat_audits.ts'), 'utf8');
p4 = p4.replace(
  "const OUT_DIR = path.join(ROOT, 'docs/audits/volume12/content06/final');",
  "const OUT_DIR = path.join(ROOT, 'docs/audits/volume12/content06/final-fix');"
);
// Skip writing 13-tier1-combat-discrepancy-analysis.json inside final-fix
p4 = p4.replace(
  "path.join(OUT_DIR, '13-tier1-combat-discrepancy-analysis.json'),",
  "path.join(ROOT, 'docs/audits/volume12/content06/final-fix/_skip_tmp_13.json'),"
);
// Replace final 120-battle output filename if needed — let's check what audit_part4 writes
p4 = p4.replace(
  "path.join(OUT_DIR, '14-copper-coffin-120-combat-matrix.json'),",
  "path.join(OUT_DIR, '06-combat-matrix-reverification.json'),"
);
p4 = p4.replace(
  "path.join(OUT_DIR, '15-copper-coffin-mechanism-audit.json'),",
  "path.join(ROOT, 'docs/audits/volume12/content06/final-fix/_skip_tmp_15.json'),"
);
fs.writeFileSync(path.join(OUT_SCRIPTS, 'r1_wp03_combat_matrix.ts'), p4);
console.log('Generated r1_wp03_combat_matrix.ts');
