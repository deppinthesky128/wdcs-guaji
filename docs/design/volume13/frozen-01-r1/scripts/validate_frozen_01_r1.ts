import fs from 'node:fs';
import path from 'node:path';
import { runIndependentEconomySolver } from './economy_solver_r1.ts';
import { solveEventReachability, type DepNode } from './permission_solver_r1.ts';
import { runTransactionPrototypes } from './transaction_prototype_r1.ts';
import { runLegalPreT12GrowthSimulation } from './growth_simulator_r1.ts';
import { buildRegistryAndCrossRefReports, R1_META, FROZEN_01_PROVENANCE_CATALOG } from './generate_frozen_01_r1.ts';

export interface CheckResult {
  id: string;
  name: string;
  passed: boolean;
  errorCode: string | null;
  detail: string;
}

export interface ValidationResultR1 {
  version: string;
  stage: string;
  frozenParentCommit: string;
  productionBaselineCommit: string;
  r2NumericCommit: string;
  freezeStatus: string;
  verdict: 'PASS' | 'FAIL';
  fourLayerClosedLoopPassed: false;
  v13RuntimeVerified: false;
  passedCount: number;
  totalChecks: number;
  errorCodes: string[];
  checks: CheckResult[];
}

function readJson<T = Record<string, unknown>>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function hasCycle(phases: Array<{ id: string; dependsOn: string[] }>): boolean {
  const adj = new Map<string, string[]>();
  const validIds = new Set(phases.map((p) => p.id));
  for (const p of phases) {
    adj.set(p.id, (p.dependsOn ?? []).filter((d) => validIds.has(d)));
  }
  const color = new Map<string, number>(); // 0=unvisited, 1=visiting, 2=done
  const dfs = (u: string): boolean => {
    color.set(u, 1);
    for (const v of adj.get(u) ?? []) {
      const c = color.get(v) ?? 0;
      if (c === 1) return true;
      if (c === 0 && dfs(v)) return true;
    }
    color.set(u, 2);
    return false;
  };
  for (const p of phases) {
    if ((color.get(p.id) ?? 0) === 0 && dfs(p.id)) return true;
  }
  return false;
}

export function validateFrozen01R1(frozenDir: string, r1Dir: string): ValidationResultR1 {
  const checks: CheckResult[] = [];
  const add = (id: string, name: string, passed: boolean, errorCode: string, detail: string) => {
    checks.push({ id, name, passed, errorCode: passed ? null : errorCode, detail });
  };

  // 1-10. Deep actual-entry registry & cross-reference checks (zero-trust)
  const { registryIntegrity, crossReferenceReport } = buildRegistryAndCrossRefReports(frozenDir);
  const c = registryIntegrity.counts;

  add(
    'CHK-R1-01',
    '32 Official Maps exact set XIII-01..32',
    c.officialMaps.ok,
    'ERR_NC_R1_01_MISSING_OR_DUP_OFFICIAL_MAP',
    `actual=${c.officialMaps.actual}, unique=${c.officialMaps.unique}, missing=${registryIntegrity.missingOfficialMaps.length}`
  );
  add(
    'CHK-R1-02',
    '36 Basic Fusions exact C(9,2) unordered pairs',
    c.basicFusions.ok && c.daos.ok,
    'ERR_NC_R1_02_BASIC_FUSION_PAIR_INVALID',
    `actual=${c.basicFusions.actual}, uniquePairs=${c.basicFusions.uniqueUnorderedPairs}, errors=${c.basicFusions.errors.length}`
  );
  add(
    'CHK-R1-03',
    '12 Advanced Fusions reference valid Basic Fusions & Official Maps',
    c.advancedFusions.ok,
    'ERR_NC_R1_03_ADV_FUSION_REF_BROKEN',
    `actual=${c.advancedFusions.actual}, refErrors=${c.advancedFusions.refErrors.length}`
  );
  add(
    'CHK-R1-04',
    '7 Proofs reference valid Official Maps',
    c.proofs.ok,
    'ERR_NC_R1_04_PROOF_MAP_REF_BROKEN',
    `actual=${c.proofs.actual}, refErrors=${c.proofs.refErrors.length}`
  );
  add(
    'CHK-R1-05',
    '7 Causal Branches x 12 = 84 unique logic nodes',
    c.causalTree.ok,
    'ERR_NC_R1_05_CAUSAL_NODE_COUNT_OR_DUP',
    `branches=${c.causalTree.branches}, uniqueNodes=${c.causalTree.uniqueNodes}, errors=${c.causalTree.errors.length}`
  );
  add(
    'CHK-R1-06',
    '61 Bosses exact category breakdown (24+7+9+8+6+1+6)',
    c.bosses.ok,
    'ERR_NC_R1_06_BOSS_CATEGORY_OR_COUNT_MISMATCH',
    `actual=${c.bosses.actual}, dups=${c.bosses.duplicates}, cats=${JSON.stringify(c.bosses.categories)}`
  );
  add(
    'CHK-R1-07',
    '72 Equipments with exact 8 V13 rings & 6 host ring slots',
    c.equipments.ok,
    'ERR_NC_R1_07_RING_CATALOG_OR_COUNT_MISMATCH',
    `actual=${c.equipments.actual}, rings=${c.equipments.v13RingCount}, mismatch=${c.equipments.ringCatalogMismatch}`
  );
  add(
    'CHK-R1-08',
    '36 Techniques (6 world-exclusive inside 36) reference valid Daos & RW01..06',
    c.techniques.ok && c.reconstructedWorlds.ok,
    'ERR_NC_R1_08_TECHNIQUE_DAO_OR_WORLD_REF_BROKEN',
    `actual=${c.techniques.actual}, worldExcl=${c.techniques.worldExclusiveCount}, errors=${c.techniques.errors.length}`
  );
  add(
    'CHK-R1-09',
    '27 Skills reference valid Daos',
    c.skills.ok,
    'ERR_NC_R1_09_SKILL_DAO_REF_BROKEN',
    `actual=${c.skills.actual}, errors=${c.skills.errors.length}`
  );
  add(
    'CHK-R1-10',
    '8 Hidden Maps all non-mainline + 3 Domains + 6 Trials + 13 Steles(52) + 3 Endings + 10 Whitelist',
    c.hiddenMaps.ok && c.domains.ok && c.trueSelfTrials.ok && c.legacySteles.ok && c.endings.ok && c.legacyWhitelist.ok && crossReferenceReport.allPassed,
    'ERR_NC_R1_10_HIDDEN_MAP_MAINLINE_LEAK',
    `hiddenViolations=${c.hiddenMaps.mainlineViolations.length}, stelesRes=${c.legacySteles.totalResonances}, whitelist=${c.legacyWhitelist.actual}`
  );

  // 11-13. Independent economy solver (from raw economic-events-ledger.csv)
  const econ = runIndependentEconomySolver(frozenDir);
  const econPrefixOk =
    econ.negativePrefixRows.length === 0 &&
    econ.duplicateEventIds.length === 0 &&
    econ.invalidStageOrdering.length === 0 &&
    econ.t05VoidReachable &&
    econ.transcendMarkAudit.t11BtReachable &&
    econ.transcendMarkAudit.t12BtReachable &&
    econ.transcendMarkAudit.deterministicIncome === 40 &&
    econ.transcendMarkAudit.normalSpend === 34 &&
    econ.transcendMarkAudit.finalSurplus === 6 &&
    econ.daoFruitAudit.preT12 === 285 &&
    econ.daoFruitAudit.postT12 === 300 &&
    econ.daoFruitAudit.allStagesNonNegative;
  add(
    'CHK-R1-11',
    'Independent Economy Prefix & Invariant Solver (zero-trust from raw ledger)',
    econPrefixOk,
    'ERR_NC_R1_11_ECON_NEGATIVE_PREFIX_OR_LEDGER_TAMPER',
    `negPrefix=${econ.negativePrefixRows.length}, dupTx=${econ.duplicateEventIds.length}, orderErr=${econ.invalidStageOrdering.length}, t05Void=${econ.t05VoidReachable}, markSurplus=${econ.transcendMarkAudit.finalSurplus}, fruit=${econ.daoFruitAudit.preT12}->${econ.daoFruitAudit.postT12}`
  );

  const gradExpected: Record<string, number> = {
    normal_graduation: 26680,
    hidden_ending: 38450,
    deep_graduation: 76780,
    full_collection: 272540,
  };
  const gradOk =
    Object.entries(gradExpected).every(([tier, exp]) => econ.graduationRecomputed[tier]?.dao_origin === exp) &&
    econ.graduationMismatchVsFrozen.length === 0;
  add(
    'CHK-R1-12',
    'Independent 4-Tier Graduation Cost Recomputation (26680/38450/76780/272540)',
    gradOk,
    'ERR_NC_R1_12_GRADUATION_COST_MISMATCH',
    Object.entries(gradExpected).map(([t, exp]) => `${t}=${econ.graduationRecomputed[t]?.dao_origin ?? 'N/A'}/${exp}`).join(', ')
  );

  add(
    'CHK-R1-13',
    '7 Authorities early A1-A4 mark=0 & C_AUTH_UNIFY_CERT=14 once',
    c.authorities.ok &&
      econ.transcendMarkAudit.earlyA1A4Spend === 0 &&
      econ.transcendMarkAudit.unifyCertCount === 1 &&
      econ.transcendMarkAudit.unifyCertSpend === 14 &&
      econ.transcendMarkAudit.unifyCertReachable,
    'ERR_NC_R1_13_AUTH_UNIFY_MARK_BUDGET_BROKEN',
    `earlyNonZero=${c.authorities.earlyA1A4NonZero.length}, totalUnifyMarks=${c.authorities.totalUnifyCertMarks}, ledgerEarly=${econ.transcendMarkAudit.earlyA1A4Spend}, unifyCount=${econ.transcendMarkAudit.unifyCertCount}`
  );

  // 14. Independent event dependency graph + forward-fixpoint reachability (reads R1 graph so mutations to graph are caught!)
  const graphPath = path.join(r1Dir, 'event-dependency-graph.json');
  const graphJson = readJson<{ nodes: DepNode[] }>(graphPath);
  const reach = solveEventReachability(graphJson.nodes);
  const reachPassed =
    !reach.hasCycle &&
    reach.unreachableNodes.length === 0 &&
    reach.allNormalTargetsReached &&
    reach.normalMainlineInvariants.zeroHiddenMaps &&
    reach.normalMainlineInvariants.zeroPostT12WorldOutput &&
    reach.normalMainlineInvariants.zeroXIII31Or32PreT12 &&
    reach.normalMainlineInvariants.zeroA5ForFb01;
  add(
    'CHK-R1-14',
    'Independent Event Dependency Graph & Forward-Fixpoint Reachability',
    reachPassed,
    'ERR_NC_R1_14_PERM_GRAPH_CYCLE_OR_UNREACHABLE',
    `hasCycle=${reach.hasCycle}, unreachable=${reach.unreachableNodes.length}, invariants=${JSON.stringify(reach.normalMainlineInvariants)}`
  );

  // 15. Save field classification (19 domains) + honest downgrade boundary + corruption isolation
  const saveClass = readJson<{ totalDomains: number; domains: Array<{ domain: string; storageCategory: string }> }>(
    path.join(r1Dir, 'save-field-classification.json')
  );
  const saveContract = readJson<{
    totalDomains: number;
    corruptionIsolationPolicy: { neverSilentlyZeroPermanentAuthoritative: boolean; neverTruncatePermanentClaims: boolean };
    honestDowngradeBoundary: { unmodifiedOldBinaryCanNativelyRecognizeV13: boolean; mandatoryMitigations: string[] };
  }>(path.join(r1Dir, 'save-schema-contract-r1.json'));
  const validCategories = new Set(['PERMANENT_AUTHORITATIVE', 'REBUILDABLE_DERIVED', 'COMBAT_TRANSIENT', 'UI_PREFERENCE']);
  const saveOk =
    saveClass.domains.length === 19 &&
    saveClass.totalDomains === 19 &&
    new Set(saveClass.domains.map((d) => d.domain)).size === 19 &&
    saveClass.domains.every((d) => validCategories.has(d.storageCategory)) &&
    saveContract.corruptionIsolationPolicy.neverSilentlyZeroPermanentAuthoritative === true &&
    saveContract.corruptionIsolationPolicy.neverTruncatePermanentClaims === true &&
    saveContract.honestDowngradeBoundary.unmodifiedOldBinaryCanNativelyRecognizeV13 === false &&
    saveContract.honestDowngradeBoundary.mandatoryMitigations.length >= 4;
  add(
    'CHK-R1-15',
    'Save Schema 19-Domain Classification, Corruption Isolation & Honest Downgrade Boundary',
    saveOk,
    'ERR_NC_R1_15_SAVE_DOMAIN_CLASSIFICATION_INCOMPLETE',
    `domains=${saveClass.domains.length}, oldBinaryNative=${saveContract.honestDowngradeBoundary.unmodifiedOldBinaryCanNativelyRecognizeV13}`
  );

  // 16. Implementation contract DAG acyclic + IMPL-3/4 decoupled + IMPL-0 strictly infra-bounded
  const implContract = readJson<{
    impl3Impl4Resolution: { cycleCount: number };
    impl0StrictBoundary: { allowedScope: string[]; forbiddenInImpl0: string[] };
    phases: Array<{ id: string; dependsOn: string[]; outputs: string[]; requiredTests: string[] }>;
  }>(path.join(r1Dir, 'implementation-contract-r1.json'));
  const implHasCycle = hasCycle(implContract.phases);
  const impl0Phase = implContract.phases.find((p) => p.id === 'IMPL-0');
  const impl0Clean =
    !!impl0Phase &&
    impl0Phase.outputs.every((o) => !/boss|combat|ending|map/i.test(o)) &&
    implContract.impl0StrictBoundary.forbiddenInImpl0.length >= 3;
  add(
    'CHK-R1-16',
    'Implementation Contract R1 DAG Acyclic, IMPL-3/4 Decoupled & IMPL-0 Strictly Bounded',
    !implHasCycle && implContract.impl3Impl4Resolution.cycleCount === 0 && impl0Clean && implContract.phases.length === 15,
    'ERR_NC_R1_16_IMPL_DAG_CYCLE_OR_IMPL0_SCOPE_LEAK',
    `phases=${implContract.phases.length}, hasCycle=${implHasCycle}, impl0Clean=${impl0Clean}`
  );

  // 17. Historical fingerprint reconciliation (147 TS / 19 gates / 37 deterministic + 1 B33-PERF)
  const hist = readJson<{
    typeScript: { totalErrors: number; prodRuntimeSrcErrors: number; sumCheckOk: boolean };
    currentGates: { total: number; pass: number; fail: number; exactMatchOk: boolean };
    fullNpmTest: { deterministicFailFingerprintsCount: number; timingSensitivePerfLinesCount: number; suiteSummaryLinesCount: number; reconciledOk: boolean };
  }>(path.join(r1Dir, 'historical-fingerprint-validation.json'));
  const histOk =
    hist.typeScript.totalErrors === 147 &&
    hist.typeScript.prodRuntimeSrcErrors === 0 &&
    hist.typeScript.sumCheckOk === true &&
    hist.currentGates.fail === 19 &&
    hist.currentGates.exactMatchOk === true &&
    hist.fullNpmTest.deterministicFailFingerprintsCount === 37 &&
    hist.fullNpmTest.timingSensitivePerfLinesCount === 1 &&
    hist.fullNpmTest.suiteSummaryLinesCount === 0 &&
    hist.fullNpmTest.reconciledOk === true;
  add(
    'CHK-R1-17',
    'Historical Regression Fingerprints Reconciled (147 TS / 19 Gates / 37+1 Test)',
    histOk,
    'ERR_NC_R1_17_HISTORICAL_FINGERPRINT_MISMATCH',
    `ts=${hist.typeScript.totalErrors}, gatesFail=${hist.currentGates.fail}, testDet=${hist.fullNpmTest.deterministicFailFingerprintsCount}, perf=${hist.fullNpmTest.timingSensitivePerfLinesCount}`
  );

  // 18. Honesty flags + 34-asset coverage + 11 tx prototype + legal growth sim
  const prov = readJson<{ totalFrozen01AssetsOnDisk: number; totalCatalogedAssets: number; uncatalogedFiles: string[]; missingCatalogFiles: string[]; fourLayerClosedLoopPassed: boolean; v13RuntimeVerified: boolean }>(
    path.join(r1Dir, 'authority-provenance-matrix.json')
  );
  const r1Manifest = readJson<{ fourLayerClosedLoopPassed: boolean; v13RuntimeVerified: boolean; deliverableCount: number }>(
    path.join(r1Dir, 'freeze-r1-manifest.json')
  );
  const txProto = runTransactionPrototypes();
  const growthSim = runLegalPreT12GrowthSimulation(false);
  const growthOk =
    !growthSim.usesPostT12WorldOutput &&
    Object.values(growthSim.firstT12DayByArchetype).length === 3 &&
    Object.values(growthSim.firstT12DayByArchetype).every((d) => d > 0 && d <= 365);
  const honestyOk =
    prov.fourLayerClosedLoopPassed === false &&
    prov.v13RuntimeVerified === false &&
    r1Manifest.fourLayerClosedLoopPassed === false &&
    r1Manifest.v13RuntimeVerified === false &&
    prov.totalFrozen01AssetsOnDisk === 34 &&
    prov.totalCatalogedAssets === FROZEN_01_PROVENANCE_CATALOG.length &&
    prov.uncatalogedFiles.length === 0 &&
    prov.missingCatalogFiles.length === 0 &&
    txProto.allPassed &&
    txProto.totalCount === 11 &&
    growthOk;
  add(
    'CHK-R1-18',
    'Mandatory Honesty Flags, 34/34 Provenance Coverage, 11/11 TX Prototypes & Legal Growth Sim',
    honestyOk,
    'ERR_NC_R1_18_HONESTY_FLAG_VIOLATION',
    `fourLayer=${r1Manifest.fourLayerClosedLoopPassed}, runtime=${r1Manifest.v13RuntimeVerified}, assets=${prov.totalCatalogedAssets}/34, txProto=${txProto.passedCount}/11, growth=${growthOk}`
  );

  const errorCodes = checks.filter((ck) => !ck.passed && ck.errorCode).map((ck) => ck.errorCode as string);
  const passedCount = checks.filter((ck) => ck.passed).length;

  return {
    version: R1_META.version,
    stage: R1_META.stage,
    frozenParentCommit: R1_META.frozenParentCommit,
    productionBaselineCommit: R1_META.productionBaselineCommit,
    r2NumericCommit: R1_META.r2NumericCommit,
    freezeStatus: R1_META.freezeStatus,
    verdict: errorCodes.length === 0 ? 'PASS' : 'FAIL',
    fourLayerClosedLoopPassed: false,
    v13RuntimeVerified: false,
    passedCount,
    totalChecks: checks.length,
    errorCodes,
    checks,
  };
}

function parseArg(flag: string, fallback: string): string {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && process.argv[idx + 1]) return process.argv[idx + 1];
  return fallback;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (isMain) {
  const frozenDir = path.resolve(parseArg('--frozen-dir', 'docs/design/volume13/frozen-01'));
  const r1Dir = path.resolve(parseArg('--r1-dir', 'docs/design/volume13/frozen-01-r1'));
  const writeResult = process.argv.includes('--write-result');
  const res = validateFrozen01R1(frozenDir, r1Dir);
  if (writeResult) {
    fs.writeFileSync(path.join(r1Dir, 'freeze-validation-result-r1.json'), JSON.stringify(res, null, 2) + '\n', 'utf8');
  }
  console.log(JSON.stringify({
    verdict: res.verdict,
    passedCount: res.passedCount,
    totalChecks: res.totalChecks,
    errorCodes: res.errorCodes,
  }));
  process.exit(res.verdict === 'PASS' ? 0 : 1);
}
