import fs from 'node:fs';
import path from 'node:path';
import { REALMS } from '../../../../../src/game/data/realms';

const ROOT = path.resolve(process.cwd());
let targetDir = path.join(ROOT, 'docs/design/volume13/frozen-01');
const argIdx = process.argv.indexOf('--target-dir');
if (argIdx !== -1 && process.argv[argIdx + 1]) {
  targetDir = path.resolve(process.argv[argIdx + 1]);
}
const writeResult = process.argv.includes('--write-result');

function readJson(name: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(targetDir, name), 'utf8'));
}

function readCsv(name: string): string[][] {
  return fs.readFileSync(path.join(targetDir, name), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(','));
}

interface CheckResult {
  id: string;
  code: string;
  pass: boolean;
  detail: string;
}

const checks: CheckResult[] = [];
function addCheck(id: string, code: string, pass: boolean, detail: string): void {
  checks.push({ id, code, pass, detail });
}

const manifest = readJson('freeze-manifest.json');
const canon = readJson('canon-rules.json');
const content = readJson('content-registry.json');
const realm = readJson('realm-progression.json');
const perm = readJson('permission-matrix.json');
const dao = readJson('dao-registry.json');
const fusion = readJson('fusion-registry.json');
const auth = readJson('authority-registry.json');
const boss = readJson('boss-registry.json');
const finalTrial = readJson('final-trial-contract.json');
const equip = readJson('equipment-registry.json');
const tech = readJson('technique-registry.json');
const skill = readJson('skill-registry.json');
const legacy = readJson('legacy-ascension-registry.json');
const world = readJson('world-reconstruction.json');
const ending = readJson('ending-registry.json');
const save = readJson('save-schema-contract.json');
const tx = readJson('transaction-contracts.json');
const dag = readJson('implementation-dag.json');
const hist = readJson('historical-regression-baseline.json');
const risk = readJson('engineering-risk-register.json');
const acc = readJson('acceptance-matrix.json');
const evRows = readCsv('economic-events-ledger.csv');
const prefRows = readCsv('economy-prefix-ledger.csv');
const gradRows = readCsv('graduation-cost-ledger.csv');

// NC-F01: Official maps === 32, hidden === 8, total === 40
const officialMaps = (content.officialMaps as { id: string }[]) || [];
const hiddenMaps = (content.hiddenMaps as { id: string }[]) || [];
addCheck('V01', 'ERR_NC_F01_OFFICIAL_MAP_COUNT',
  officialMaps.length === 32 && hiddenMaps.length === 8 && (content.totals as { officialMaps: number; totalMaps: number }).officialMaps === 32 && (content.totals as { totalMaps: number }).totalMaps === 40,
  'official=' + officialMaps.length + ', hidden=' + hiddenMaps.length);

// NC-F02: Daos === 9, basic fusions === 36, adv fusions === 12
const daosArr = (dao.daos as unknown[]) || [];
addCheck('V02', 'ERR_NC_F02_DAO_COUNT',
  daosArr.length === 9 && dao.daoCount === 9 && fusion.basicFusionCount === 36 && fusion.advancedFusionCount === 12 && fusion.allAdvancedDerivedFromBasic === true,
  'daos=' + daosArr.length + ', basic=' + String(fusion.basicFusionCount) + ', adv=' + String(fusion.advancedFusionCount));

// NC-F03: XIII-31 and XIII-32 present
const mapIds = new Set(officialMaps.map(m => m.id));
addCheck('V03', 'ERR_NC_F03_MISSING_XIII_31_32',
  mapIds.has('XIII-31') && mapIds.has('XIII-32'),
  'has31=' + mapIds.has('XIII-31') + ', has32=' + mapIds.has('XIII-32'));

// NC-F04: Early A1-A4 authority upgrades consume 0 transcend_mark
const authPolicy = auth.transcendMarkPaymentPolicyD03 as { earlyA1ToA4TranscendMarkCost: number; unificationCertificationTotalCost: number; mustExecuteBeforeQ11Grant: boolean };
const earlyAuthEvent = evRows.find(r => r[0] === 'C_AUTH_7XA4');
const earlyAuthTm = earlyAuthEvent ? Number(earlyAuthEvent[11]) : -1;
addCheck('V04', 'ERR_NC_F04_EARLY_AUTH_TRANSCEND_MARK',
  authPolicy.earlyA1ToA4TranscendMarkCost === 0 && earlyAuthTm === 0,
  'policyEarlyTm=' + authPolicy.earlyA1ToA4TranscendMarkCost + ', ledgerEarlyTm=' + earlyAuthTm);

// NC-F05: Unification certification charges exactly 14 transcend_mark once (normal total = 34, no double-charge)
const unifyEvents = evRows.filter(r => r[0] === 'C_AUTH_UNIFY_CERT');
const normalTmTotal = evRows.filter(r => r[3] === 'normal').reduce((s, r) => s + Number(r[11]), 0);
addCheck('V05', 'ERR_NC_F05_DUPLICATE_UNIFY_CERT_MARK',
  unifyEvents.length === 1 && Number(unifyEvents[0][11]) === 14 && normalTmTotal === 34,
  'unifyCount=' + unifyEvents.length + ', normalTmTotal=' + normalTmTotal);

// NC-F06: Q11 granted only after T12 + C_AUTH_UNIFY_CERT; Q12 only after FB01 first clear
const hardGates = perm.hardGates as {
  Q11_precondition: { requiresCAuthUnifyCertBeforeGrant: boolean; requiresT12Breakthrough: boolean };
  Q12_precondition: { requiresFb01FirstClear: boolean };
  FB01: { requiredStage: string; requiredQ: string };
  RB24: { requiredStage: string; requiredQ: string };
};
addCheck('V06', 'ERR_NC_F06_EARLY_Q11_OR_Q12_GRANT',
  hardGates.Q11_precondition.requiresCAuthUnifyCertBeforeGrant === true &&
  hardGates.Q11_precondition.requiresT12Breakthrough === true &&
  hardGates.Q12_precondition.requiresFb01FirstClear === true &&
  hardGates.FB01.requiredStage === 'T12' && hardGates.FB01.requiredQ === 'Q11' &&
  hardGates.RB24.requiredStage === 'T12' && hardGates.RB24.requiredQ === 'Q12',
  'Q11/Q12/FB01/RB24 gates checked');

// NC-F07: Max 2 active V13 ring special primary affixes + 8 ring catalog IDs + 6 ring slots
const ringPolicy = equip.v13RingPolicy as { maxActiveV13SpecialPrimaryAffixes: number; maxEquippedRingsTotal: number; duplicateUniqueEffectIdDeduplicated: boolean };
const ringIds = (equip.v13RingCatalogIds as string[]) || [];
addCheck('V07', 'ERR_NC_F07_RING_AFFIX_CAP_EXCEEDED',
  ringPolicy.maxActiveV13SpecialPrimaryAffixes === 2 && ringPolicy.maxEquippedRingsTotal === 6 &&
  ringPolicy.duplicateUniqueEffectIdDeduplicated === true && ringIds.length === 8 && equip.totalNewEquipments === 72,
  'maxAffix=' + ringPolicy.maxActiveV13SpecialPrimaryAffixes + ', rings=' + ringIds.length);

// NC-F08: Max 5 legacy ascension rights active + 10 whitelist items
addCheck('V08', 'ERR_NC_F08_LEGACY_ASCENSION_CAP_EXCEEDED',
  legacy.maxSimultaneouslyActiveRights === 5 && legacy.whitelistCount === 10 && legacy.doubleRightsProhibited === true,
  'maxActive=' + String(legacy.maxSimultaneouslyActiveRights) + ', whitelist=' + String(legacy.whitelistCount));

// NC-F09: Permanent reward ledger decoupled from bounded txReplayLog
addCheck('V09', 'ERR_NC_F09_PERMANENT_REWARD_COUPLED_TO_LOG',
  tx.permanentLedgerDecoupledFromTxReplayLog === true &&
  (finalTrial.lifecycleSafetyD04 as { permanentFirstClearLedgerDecoupledFromTxReplayLog: boolean }).permanentFirstClearLedgerDecoupledFromTxReplayLog === true,
  'decoupled=' + String(tx.permanentLedgerDecoupledFromTxReplayLog));

// NC-F10: World warehouse 72h (259200s), main idle 24h (86400s), active<=1, passive<=3
const seatPolicy = world.seatPolicyD08 as { worldWarehouseCapSec: number; mainIdleOfflineCapSec: number; maxActiveReconstructedWorlds: number; maxPassiveOutputWorlds: number };
addCheck('V10', 'ERR_NC_F10_WORLD_WAREHOUSE_CLAMPED_24H',
  seatPolicy.worldWarehouseCapSec === 259200 && seatPolicy.mainIdleOfflineCapSec === 86400 &&
  seatPolicy.maxActiveReconstructedWorlds === 1 && seatPolicy.maxPassiveOutputWorlds === 3,
  'worldCapSec=' + seatPolicy.worldWarehouseCapSec + ', mainCapSec=' + seatPolicy.mainIdleOfflineCapSec);

// NC-F11: Pre-T12 growth strictly prohibits post-T12 world output
const daoExpContract = realm.daoExpPoolContract as { postT12WorldOutputAllowedPreT12: boolean; realTimeCountdownAllowed: boolean };
const gradUsesPreT12World = gradRows.some(r => r[12] === 'true');
addCheck('V11', 'ERR_NC_F11_PRE_T12_WORLD_OUTPUT_LEAK',
  world.preT12OutputStrictlyProhibited === true && daoExpContract.postT12WorldOutputAllowedPreT12 === false &&
  daoExpContract.realTimeCountdownAllowed === false && !gradUsesPreT12World,
  'preT12WorldAllowed=' + String(daoExpContract.postT12WorldOutputAllowedPreT12));

// NC-F12: Implementation DAG covers all 10 core gameplay systems & is acyclic
const reqSys = (dag.requiredCoreSystems as string[]) || [];
const phases = (dag.phases as { id: string; dependsOn: string[]; systemsOwned: string[] }[]) || [];
const assignedSet = new Set(phases.flatMap(p => p.systemsOwned || []));
const missingSys = reqSys.filter(s => !assignedSet.has(s));
function isAcyclic(): boolean {
  const m = new Map(phases.map(p => [p.id, p.dependsOn]));
  const st = new Map<string, number>();
  function dfs(id: string): boolean {
    const v = st.get(id) || 0;
    if (v === 1) return false;
    if (v === 2) return true;
    st.set(id, 1);
    for (const d of m.get(id) || []) {
      if (!m.has(d) || !dfs(d)) return false;
    }
    st.set(id, 2);
    return true;
  }
  return phases.every(p => dfs(p.id));
}
addCheck('V12', 'ERR_NC_F12_CORE_SYSTEM_UNASSIGNED_IN_DAG',
  missingSys.length === 0 && isAcyclic(),
  'missingSystems=' + JSON.stringify(missingSys));

// NC-F13: Theoretical combat results MUST NOT be marked as runtime verified
const solver = boss.r2SharedForwardSolverSummary as { evidenceTier: string; v13RuntimeVerified: boolean; fourLayerClosedLoopPassed: boolean };
const truthFlags = acc.globalReleaseTruthFlags as { fourLayerClosedLoopPassed: boolean; v13RuntimeVerified: boolean };
addCheck('V13', 'ERR_NC_F13_THEORETICAL_MARKED_RUNTIME_VERIFIED',
  boss.evidenceTier === 'THEORETICAL_MODEL' && solver.evidenceTier === 'THEORETICAL_MODEL' &&
  solver.v13RuntimeVerified === false && solver.fourLayerClosedLoopPassed === false &&
  truthFlags.v13RuntimeVerified === false && truthFlags.fourLayerClosedLoopPassed === false,
  'bossTier=' + String(boss.evidenceTier) + ', runtimeVerified=' + String(truthFlags.v13RuntimeVerified));

// Additional structural & numeric invariants (V14..V20)
addCheck('V14', 'ERR_REALMS_LENGTH_INVARIANT', REALMS.length === 30 && manifest.realmsLengthVerifiedAtRuntime === 30, 'REALMS.length=' + REALMS.length);
addCheck('V15', 'ERR_PREFIX_NEGATIVE_BALANCE', prefRows.every(r => Number(r[4]) >= 0 && r[5] === 'true'), 'prefixRows=' + prefRows.length);
const tmRows = prefRows.filter(r => r[1] === 'transcend_mark');
const tmIn = tmRows.reduce((s, r) => s + Number(r[2]), 0);
const tmOut = tmRows.reduce((s, r) => s + Number(r[3]), 0);
const tmFinal = Number(tmRows[tmRows.length - 1]?.[4] ?? -999);
addCheck('V16', 'ERR_TRANSCEND_MARK_40_34_6', tmIn === 40 && tmOut === 34 && tmFinal === 6, 'in=' + tmIn + ', out=' + tmOut + ', bal=' + tmFinal);
addCheck('V17', 'ERR_BOSS_TECH_SKILL_COUNTS', boss.totalBossCount === 61 && tech.totalTechniques === 36 && skill.totalSkills === 27 && ending.endingCount === 3, 'boss=61,tech=36,skill=27,end=3');
const fb01Risk = ((risk.risks as { id: string; severity: string }[]) || []).find(r => r.id === 'RISK-P1-01');
addCheck('V18', 'ERR_FB01_RELOAD_RISK_P1_AND_D05_DOWNGRADE',
  fb01Risk?.severity === 'P1' && (save.downgradeSafetyPolicyD05 as { claimsLosslessDowngradeByOptionalFieldAlone: boolean; silentV13LossProhibited: boolean }).claimsLosslessDowngradeByOptionalFieldAlone === false,
  'fb01Risk=' + String(fb01Risk?.severity));
const tsBase = hist.typeScriptBaseline as { totalErrors: number; fingerprints: string[] };
const cgBase = hist.currentGatesBaseline as { fail: number; failFingerprints: string[] };
addCheck('V19', 'ERR_HISTORICAL_FINGERPRINTS_COMPLETE',
  tsBase.totalErrors === 147 && tsBase.fingerprints.length === 147 && cgBase.fail === 19 && cgBase.failFingerprints.length === 19,
  'tsFp=' + tsBase.fingerprints.length + ', cgFp=' + cgBase.failFingerprints.length);
const gradNormalOrigin = Number(gradRows.find(r => r[0] === 'normal_graduation')?.[1] ?? 0);
const gradHiddenOrigin = Number(gradRows.find(r => r[0] === 'hidden_ending')?.[1] ?? 0);
const gradDeepOrigin = Number(gradRows.find(r => r[0] === 'deep_graduation')?.[1] ?? 0);
const gradFullOrigin = Number(gradRows.find(r => r[0] === 'full_collection')?.[1] ?? 0);
addCheck('V20', 'ERR_GRADUATION_COST_TOTALS',
  gradNormalOrigin === 26680 && gradHiddenOrigin === 38450 && gradDeepOrigin === 76780 && gradFullOrigin === 272540,
  [gradNormalOrigin, gradHiddenOrigin, gradDeepOrigin, gradFullOrigin].join('/'));

const failed = checks.filter(c => !c.pass);
const resultObj = {
  version: '1.0.0',
  stage: 'XIII-FROZEN-01',
  authoritySource: 'INDEPENDENT_VALIDATOR_validate_frozen_01.ts',
  evidenceTier: 'PROTOTYPE_VERIFIED',
  freezeStatus: failed.length === 0 ? 'VALIDATED_PASS_WITH_ANCHORS' : 'VALIDATION_FAILED',
  verdict: failed.length === 0 ? 'PASS_WITH_ANCHORS' : 'CHANGES_REQUIRED',
  fourLayerClosedLoopPassed: false,
  v13RuntimeVerified: false,
  checksPassed: checks.length - failed.length,
  checksTotal: checks.length,
  errorCodes: failed.map(f => f.code),
  checks,
};

if (writeResult) {
  fs.writeFileSync(path.join(targetDir, 'freeze-validation-result.json'), JSON.stringify(resultObj, null, 2) + '\n', 'utf8');
}

console.log(JSON.stringify({
  verdict: resultObj.verdict,
  checksPassed: resultObj.checksPassed,
  checksTotal: resultObj.checksTotal,
  errorCodes: resultObj.errorCodes,
}, null, 2));

if (failed.length > 0) process.exit(1);
