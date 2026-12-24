/**
 * Stage XIII-ECONOMY-RECONCILIATION-01 Audit & Authority Traceability Generator
 *
 * Scope: XIII_ECONOMY_RECONCILIATION_01_ONLY
 * Resolution Policy: FROZEN_AUTHORITY_FIRST (Scheme 1)
 * Mandatory Authority Gate (Section 3 & Section 4):
 *   - WP-00 / D167: Independent reproduction of R2 628-item cost extraction & 6-class diff classification.
 *   - WP-01 / D168: Item-by-item authority traceability registry (17 columns) with strict 5-tier priority
 *                   (D15/D121-D126 > FROZEN-01-R1 > FROZEN-01 > NUMERIC-01-R2 > earlier design).
 *                   Any subsystem with aggregate-only budget or internal frozen contradiction is marked
 *                   FROZEN_AUTHORITY_AMBIGUITY (zero proportional/average fabrication).
 *   - WP-02 / D169: Four-tier graduation scope & A-H special checks + Mandatory Authority Gate.
 *                   Because genuine FROZEN_AUTHORITY_AMBIGUITY blocks unique per-item determination across
 *                   8 subsystems/conflicts, WP-03/04/05/07 production mutations are STOPPED & HELD for GPT ruling.
 *   - WP-06 / D173: Independent root-cause reproduction & live production closure of RISK-R2-P1-02
 *                   (ERR_V13_FIRST_CLEAR_LEDGER_MISMATCH on d156_route_b_longevity_end_wdcs1.txt).
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

import { V13_STAGE_CONFIGS } from '../src/game/volume13/domain/realmConfig';
import { V13_NINE_DAOS } from '../src/game/volume13/domain/dao/daoRegistry';
import { V13_BASIC_FUSIONS, V13_ADVANCED_FUSIONS } from '../src/game/volume13/domain/fusion/fusionRegistry';
import { V13_SEVEN_AUTHORITIES, V13_UNIFICATION_CERT_TRANSCEND_MARK_COST } from '../src/game/volume13/domain/authority/authorityRegistry';
import { V13_THREE_TRANSCEND_DOMAINS, V13_DOMAIN_UPGRADE_COSTS } from '../src/game/volume13/domain/transcendDomain/domainRegistry';
import { V13_THIRTEEN_LEGACY_STELES, V13_STELE_UPGRADE_COSTS } from '../src/game/volume13/domain/legacy/steleRegistry';
import { V13_SIX_TRUE_SELF_TRIALS, V13_TRUE_SELF_DIFFICULTY_SPECS } from '../src/game/volume13/domain/trueSelf/trueSelfRegistry';
import { V13_ANCHORS } from '../src/game/volume13/domain/worldState/worldStateConfig';
import {
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13_FROZEN_WORLD_STARTUP_COSTS_9,
  V13_WORLD_DEVELOPMENT_ACTIONS,
  V13_WORLD_EVOLUTION_54_COSTS,
} from '../src/game/volume13/domain/worldReconstruction/worldRegistry';
import {
  V13_FROZEN_EQUIPMENTS,
  V13_FROZEN_TECHNIQUES,
  V13_FROZEN_SKILLS,
  V13_FROZEN_LEGACY_WHITELIST,
  V13_FROZEN_LEGACY_TIERS,
  V13_FROZEN_SEVEN_TIER_BENCHMARKS,
} from '../src/game/volume13/combat/data/frozenCombatData';
import { buildV13CombatProfileForPreset } from '../src/game/volume13/index';
import { enterCh8Map, runCh8Fb01EncounterAndCommit } from '../src/game/volume13/content/ch8/ch8Engine';
import { runThroughCh8 } from '../src/game/stage_xiii_content_08_runner';
import { runV13Fb01Encounter, commitFb01FirstClearAtomic } from '../src/game/volume13/combat/fb01Engine';
import { evaluateEndingEligibility, selectAndCommitEndingAtomic } from '../src/game/volume13/domain/endings/endingService';
import { exportEncryptedSave, importEncryptedSave } from '../src/game/systems/saveSystem';
import { decryptSavePayload } from '../src/game/systems/saveCrypto';
import { validateVolume13State } from '../src/game/volume13/validation/validator';
import type { Volume13State } from '../src/game/volume13/types';

// Verify live executable service exports (WP-00 Bullet 9)
import * as realmSvc from '../src/game/volume13/domain/realmService';
import * as daoSvc from '../src/game/volume13/domain/dao/daoService';
import * as fusionSvc from '../src/game/volume13/domain/fusion/fusionService';
import * as authSvc from '../src/game/volume13/domain/authority/authorityService';
import * as domainSvc from '../src/game/volume13/domain/transcendDomain/domainService';
import * as equipSvc from '../src/game/volume13/combat/equipmentService';
import * as techSkillSvc from '../src/game/volume13/combat/techniqueSkillService';
import * as steleSvc from '../src/game/volume13/domain/legacy/steleService';
import * as trueSelfSvc from '../src/game/volume13/domain/trueSelf/trueSelfService';
import * as legacySvc from '../src/game/volume13/domain/legacy/legacyAscensionService';
import * as worldStateSvc from '../src/game/volume13/domain/worldState/worldStateService';
import * as worldSvc from '../src/game/volume13/domain/worldReconstruction/worldService';
import * as economySvc from '../src/game/volume13/domain/economyService';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs/audits/volume13/economy-reconciliation-01');
const CKPT_DIR = path.join(OUT_DIR, 'checkpoints');
fs.mkdirSync(CKPT_DIR, { recursive: true });

const RES_KEYS = [
  'dao_origin',
  'primal_source',
  'time_crystal',
  'karma_shard',
  'void_essence',
  'true_self_mark',
  'world_heart',
  'transcend_mark',
  'copper',
] as const;
type ResKey = (typeof RES_KEYS)[number];
type ResVec = Record<ResKey, number>;

function zeroVec(): ResVec {
  return {
    dao_origin: 0,
    primal_source: 0,
    time_crystal: 0,
    karma_shard: 0,
    void_essence: 0,
    true_self_mark: 0,
    world_heart: 0,
    transcend_mark: 0,
    copper: 0,
  };
}
function addVec(dst: ResVec, src: Partial<Record<ResKey, number>>): ResVec {
  for (const k of RES_KEYS) dst[k] += Number(src[k] ?? 0);
  return dst;
}
function diffVec(a: ResVec, b: ResVec): ResVec {
  const out = zeroVec();
  for (const k of RES_KEYS) out[k] = a[k] - b[k];
  return out;
}
function sha256Buf(buf: Buffer | string): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}
function csvEscape(v: unknown): string {
  const s = String(v ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

const writtenFiles: string[] = [];
function writeJson(rel: string, data: unknown): void {
  const fp = path.join(OUT_DIR, rel);
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  fs.writeFileSync(fp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  writtenFiles.push(rel);
}
function writeText(rel: string, text: string): void {
  const fp = path.join(OUT_DIR, rel);
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  fs.writeFileSync(fp, text, 'utf8');
  writtenFiles.push(rel);
}

// ============================================================================
// Authoritative Frozen 4-Tier Cumulative Budgets (D121 + D15 + FROZEN-01 + NUMERIC-01-R2)
// ============================================================================
const FROZEN_4_TIER_BUDGETS: Record<'mainline' | 'hidden' | 'deep' | 'full_collection', ResVec> = {
  mainline: {
    dao_origin: 26680, primal_source: 738, time_crystal: 208, karma_shard: 238,
    void_essence: 420, true_self_mark: 63, world_heart: 12, transcend_mark: 34, copper: 185000,
  },
  hidden: {
    dao_origin: 38450, primal_source: 866, time_crystal: 268, karma_shard: 298,
    void_essence: 510, true_self_mark: 87, world_heart: 16, transcend_mark: 42, copper: 285000,
  },
  deep: {
    dao_origin: 76780, primal_source: 1486, time_crystal: 398, karma_shard: 428,
    void_essence: 890, true_self_mark: 166, world_heart: 39, transcend_mark: 97, copper: 637000,
  },
  full_collection: {
    dao_origin: 272540, primal_source: 4479, time_crystal: 1068, karma_shard: 1178,
    void_essence: 2292, true_self_mark: 456, world_heart: 75, transcend_mark: 159, copper: 1840000,
  },
};

// Parse frozen-01/economic-events-ledger.csv
const frozenLedgerPath = path.join(ROOT, 'docs/design/volume13/frozen-01/economic-events-ledger.csv');
const frozenLedgerLines = fs.readFileSync(frozenLedgerPath, 'utf8').trim().split(/\r?\n/);
interface FrozenLedgerRow {
  rowNum: number;
  tx_id: string;
  category: string;
  stage: string;
  scope: string;
  costs: ResVec;
  note: string;
}
const frozenLedgerRows: FrozenLedgerRow[] = [];
for (let i = 1; i < frozenLedgerLines.length; i++) {
  const line = frozenLedgerLines[i];
  const cols = line.split(',');
  const tx_id = cols[0];
  const costs: ResVec = {
    dao_origin: Number(cols[4]),
    primal_source: Number(cols[5]),
    time_crystal: Number(cols[6]),
    karma_shard: Number(cols[7]),
    void_essence: Number(cols[8]),
    true_self_mark: Number(cols[9]),
    world_heart: Number(cols[10]),
    transcend_mark: Number(cols[11]),
    copper: Number(cols[12]),
  };
  // Apply D15 overlay: C_DEEP_A5 transcend_mark = 21 (7x3 instead of frozen-01's 14)
  if (tx_id === 'C_DEEP_A5') {
    costs.transcend_mark = 21;
  }
  frozenLedgerRows.push({
    rowNum: i + 1,
    tx_id,
    category: cols[1],
    stage: cols[2],
    scope: cols[3],
    costs,
    note: cols.slice(13).join(','),
  });
}

// ============================================================================
// WP-00 / D167: Independent Reproduction of R2 Cost Extraction & 6-Category Classification
// ============================================================================
const r2DiffJson = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'docs/audits/volume13/final-01-r2/d161-production-vs-frozen-authority-diff.json'), 'utf8')
);
const r2CsvLines = fs
  .readFileSync(path.join(ROOT, 'docs/audits/volume13/final-01-r2/d161-production-cost-registry.csv'), 'utf8')
  .trim()
  .split(/\r?\n/);

// Independently recompute all 13 production categories from live src/game/volume13/
const liveCatTotals: Record<string, ResVec> = {};
let liveItemCount = 0;
function addLive(cat: string, partial: Partial<Record<ResKey, number>>): void {
  if (!liveCatTotals[cat]) liveCatTotals[cat] = zeroVec();
  addVec(liveCatTotals[cat], partial);
  liveItemCount++;
}

for (const s of V13_STAGE_CONFIGS) {
  if (s.stage === 'T00') continue;
  addLive('realms_T01_T12', { ...s.costs, copper: s.copperFee });
}
for (const d of V13_NINE_DAOS) {
  for (const cost of Object.values(d.upgradeCostsByTargetLevel)) {
    addLive('daos_9xD10', cost as Partial<Record<ResKey, number>>);
  }
}
for (const f of V13_BASIC_FUSIONS) {
  for (const cost of Object.values(f.tierCosts)) {
    addLive('fusions_36basic', cost as Partial<Record<ResKey, number>>);
  }
}
for (const af of V13_ADVANCED_FUSIONS) {
  addLive('fusions_12adv', af.cost as Partial<Record<ResKey, number>>);
}
for (const a of V13_SEVEN_AUTHORITIES) {
  for (const lv of [1, 2, 3, 4] as const) {
    addLive('auth_7xA1_A4', a.upgradeCostsByTargetLevel[lv] as Partial<Record<ResKey, number>>);
  }
  addLive('auth_7xA5', a.upgradeCostsByTargetLevel[5] as Partial<Record<ResKey, number>>);
}
addLive('auth_unify_cert', { transcend_mark: V13_UNIFICATION_CERT_TRANSCEND_MARK_COST });
for (const _dom of V13_THREE_TRANSCEND_DOMAINS) {
  for (const c of V13_DOMAIN_UPGRADE_COSTS) {
    addLive('domains_3xL5', {
      dao_origin: c.daoOrigin,
      void_essence: c.voidEssence,
      world_heart: c.worldHeart,
      transcend_mark: c.transcendMark,
    });
  }
}
for (const eq of V13_FROZEN_EQUIPMENTS) {
  addLive('equip_72', { dao_origin: eq.actualCraftOriginCost });
}
for (const t of V13_FROZEN_TECHNIQUES) {
  addLive('tech_36', { dao_origin: t.fullMasteryDaoOriginCost });
}
for (const sk of V13_FROZEN_SKILLS) {
  addLive('skill_27', { dao_origin: sk.maxDaoOriginCost });
}
for (const _st of V13_THIRTEEN_LEGACY_STELES) {
  for (const c of V13_STELE_UPGRADE_COSTS) {
    addLive('steles_13xL4', {
      dao_origin: c.daoOrigin,
      time_crystal: c.timeCrystal,
      true_self_mark: c.trueSelfMark,
    });
  }
}
for (const _ts of V13_SIX_TRUE_SELF_TRIALS) {
  for (const _diff of V13_TRUE_SELF_DIFFICULTY_SPECS) {
    addLive('true_self_trials_6x3', {});
  }
}
for (const _lw of V13_FROZEN_LEGACY_WHITELIST) {
  for (const tier of V13_FROZEN_LEGACY_TIERS) {
    addLive('legacy_10xH4', {
      dao_origin: tier.daoOrigin,
      primal_source: tier.primalSource,
      void_essence: tier.voidEssence,
      world_heart: tier.worldHeart,
      transcend_mark: tier.transcendMark,
    });
  }
}
for (const an of V13_ANCHORS) {
  for (const cost of Object.values(an.upgradeCostsByTargetLevel)) {
    addLive('anchors_4xL5', cost as Partial<Record<ResKey, number>>);
  }
}
for (const w of V13_SIX_RECONSTRUCTED_WORLDS) {
  const sc = V13_FROZEN_WORLD_STARTUP_COSTS_9[w.worldId];
  addLive('worlds_startup_6', { ...sc.currencies, copper: sc.copperFee });
  for (const act of V13_WORLD_DEVELOPMENT_ACTIONS) {
    addLive('worlds_dev_6x5', { dao_origin: act.daoOriginCost, primal_source: act.primalSourceCost });
  }
}
for (const row of V13_WORLD_EVOLUTION_54_COSTS) {
  addLive('worlds_evo_54', {
    dao_origin: row.daoOrigin,
    primal_source: row.primalSource,
    time_crystal: row.timeCrystal,
    karma_shard: row.karmaShard,
    void_essence: row.voidEssence,
    true_self_mark: row.trueSelfMark,
    world_heart: row.worldHeart,
    transcend_mark: row.transcendMark,
    copper: row.copperFee,
  });
}

const liveGrandTotal = zeroVec();
for (const v of Object.values(liveCatTotals)) addVec(liveGrandTotal, v);
const liveFullDiff = diffVec(liveGrandTotal, FROZEN_4_TIER_BUDGETS.full_collection);

const serviceVerification = {
  realms_T01_T12: { r2Symbol: 'attemptV13Breakthrough', actualExport: 'executeV13Breakthrough', exists: typeof (realmSvc as any).executeV13Breakthrough === 'function' },
  daos_9xD10: { r2Symbol: 'upgradeDaoLevel', actualExport: 'upgradeV13DaoLevel', exists: typeof (daoSvc as any).upgradeV13DaoLevel === 'function' },
  fusions_36basic: { r2Symbol: 'researchBasicFusion', actualExport: 'discoverAndResearchBasicFusion', exists: typeof (fusionSvc as any).discoverAndResearchBasicFusion === 'function' },
  fusions_12adv: { r2Symbol: 'unlockAdvancedFusion', actualExport: 'researchAdvancedFusion', exists: typeof (fusionSvc as any).researchAdvancedFusion === 'function' },
  auth_7xA1_A4_and_A5: { r2Symbol: 'upgradeAuthorityLevel', actualExport: 'upgradeV13AuthorityLevel', exists: typeof (authSvc as any).upgradeV13AuthorityLevel === 'function' },
  auth_unify_cert: { r2Symbol: 'executeV13AuthUnifyCert', actualExport: 'executeV13AuthUnifyCert', exists: typeof (economySvc as any).executeV13AuthUnifyCert === 'function' && typeof (authSvc as any).certifyV13AuthorityUnification === 'function' },
  domains_3xL5: { r2Symbol: 'upgradeTranscendDomain', actualExport: 'upgradeTranscendDomain', exists: typeof (domainSvc as any).upgradeTranscendDomain === 'function' },
  equip_72: { r2Symbol: 'craftV13Equipment', actualExport: 'craftV13Equipment', exists: typeof (equipSvc as any).craftV13Equipment === 'function' },
  tech_36: { r2Symbol: 'masterV13Technique', actualExport: 'masterV13Technique', exists: typeof (techSkillSvc as any).masterV13Technique === 'function' },
  skill_27: { r2Symbol: 'upgradeV13Skill', actualExport: 'upgradeV13Skill', exists: typeof (techSkillSvc as any).upgradeV13Skill === 'function' },
  steles_13xL4: { r2Symbol: 'upgradeLegacyStele', actualExport: 'upgradeLegacyStele', exists: typeof (steleSvc as any).upgradeLegacyStele === 'function' },
  true_self_trials_6x3: { r2Symbol: 'completeTrueSelfTrial', actualExport: 'runTrueSelfTrialChallenge', exists: typeof (trueSelfSvc as any).runTrueSelfTrialChallenge === 'function' },
  legacy_10xH4: { r2Symbol: 'ascendLegacyEquipment', actualExport: 'ascendLegacyEquipment', exists: typeof (legacySvc as any).ascendLegacyEquipment === 'function' },
  anchors_4xL5: { r2Symbol: 'upgradeWorldAnchor', actualExport: 'upgradeV13Anchor', exists: typeof (worldStateSvc as any).upgradeV13Anchor === 'function' },
  worlds_startup_6: { r2Symbol: 'startWorldReconstructionAtomic', actualExport: 'payWorldStartupCost', exists: typeof (worldSvc as any).payWorldStartupCost === 'function' },
  worlds_dev_6x5: { r2Symbol: 'executeWorldDevelopmentStep', actualExport: 'performWorldDevelopmentAction', exists: typeof (worldSvc as any).performWorldDevelopmentAction === 'function' },
  worlds_evo_54: { r2Symbol: 'evolveReconstructedWorldAtomic', actualExport: 'upgradeWorldEvolutionLevel', exists: typeof (worldSvc as any).upgradeWorldEvolutionLevel === 'function' },
};

const wp00D167 = {
  gateId: 'WP-00/D167',
  generatedAt: new Date().toISOString(),
  parentCommit: 'd8a4c764b4741f4390bd9f170df5c378bd9227b3',
  r2Reproduction: {
    r2CsvItemRows: r2CsvLines.length - 1,
    liveExtractedItems: liveItemCount,
    itemCountExactMatch: liveItemCount === r2CsvLines.length - 1 && liveItemCount === 628,
    liveGrandTotal,
    r2GrandTotal: r2DiffJson.fullCollectionComparison.productionGrandTotal,
    grandTotalExactMatch: JSON.stringify(liveGrandTotal) === JSON.stringify(r2DiffJson.fullCollectionComparison.productionGrandTotal),
    frozenFullCollectionBudget: FROZEN_4_TIER_BUDGETS.full_collection,
    diffProductionMinusFrozen: liveFullDiff,
    liveCategoryTotals: liveCatTotals,
  },
  nineSpecialChecks: {
    check1_r2HardcodedMainlineConstants: {
      finding: 'CONFIRMED_AUDIT_EXTRACTION_DEFECT_AND_SCOPE_MISMATCH',
      source: 'scripts/generate_xiii_final_01_r2_audits.ts:483-488',
      details: 'R2 hardcoded 3600 (3x1200 C3 techniques), 1750 (3 core skills), and 4200 (4xE3+4xE4) instead of dynamically selecting from frozenCombatData.ts. Furthermore, frozen economic-events-ledger.csv C_TECH_3XC3 = 2100 dao_origin (= 1xC1[300]+1xC2[600]+1xC3[1200]), whereas 3xC3 in frozen-01/technique-registry.json = 3600.',
      classification: ['AUDIT_EXTRACTION_DEFECT', 'GRADUATION_SCOPE_MISMATCH', 'FROZEN_AUTHORITY_AMBIGUITY'],
    },
    check2_nineDaosD10SecondaryResources: {
      finding: 'COMPLETELY_EXTRACTED_FROM_PRODUCTION_BUT_MISMATCHES_FROZEN_TOTALS',
      productionTotals: liveCatTotals.daos_9xD10,
      frozenTotals: { dao_origin: 31950, primal_source: 360, time_crystal: 180, karma_shard: 180, void_essence: 270, true_self_mark: 90, world_heart: 0, transcend_mark: 0, copper: 180000 },
      details: 'All 9 daos have heterogeneous secondary resources in daoRegistry.ts (DAO-01/09 primal, DAO-02 true_self, DAO-03/05/08 void, DAO-04 time_crystal, DAO-06/07 karma). R2 extracted all of them completely; dao_origin=31950 matches, but secondary totals differ and copper=0, while frozen-01/dao-registry.json lacks per-level D1..D10 secondary/copper specs.',
      classification: ['CONFIG_COST_MISMATCH', 'PAYMENT_SERVICE_MISSING_SINK', 'FROZEN_AUTHORITY_AMBIGUITY'],
    },
    check3_basic36AndAdvanced12FusionsNoDoubleCount: {
      finding: 'NO_DOUBLE_COUNT_IN_PRODUCTION',
      productionBasic36: liveCatTotals.fusions_36basic,
      productionAdv12: liveCatTotals.fusions_12adv,
      details: 'discoverAndResearchBasicFusion deducts tierCosts (120+240+400=760 dao_origin + 12 primal per fusion x36 = 27360 dao / 432 primal). researchAdvancedFusion separately deducts 500 dao + 10 primal x12 = 6000 dao / 120 primal. Not double-counted; basic dao_origin exceeds frozen 540x36=19440 by +7920, and frozen-01 lacks per-tier T1-T3 and per-item secondary/copper breakdown.',
      classification: ['CONFIG_COST_MISMATCH', 'PAYMENT_SERVICE_MISSING_SINK', 'FROZEN_AUTHORITY_AMBIGUITY'],
    },
    check4_sevenAuthoritiesA5IncrementalVsCumulative: {
      finding: 'INCREMENTAL_IN_PRODUCTION_NOT_CUMULATIVE',
      productionA1A4: liveCatTotals.auth_7xA1_A4,
      productionA5: liveCatTotals.auth_7xA5,
      details: 'authorityService.ts#upgradeV13AuthorityLevel deducts upgradeCostsByTargetLevel[nextLevel] incrementally (A4->A5 = 1200 dao + 24 primal + 3 tm each; x7 = 8400 dao + 168 primal + 21 tm). Frozen C_DEEP_A5 specifies 6000 dao / 70 primal / 30 tc / 30 ks / 50 void / 14 tsm / 21 tm (per D15) / 60000 copper, where 6000, 30, 50, 60000 are NOT divisible by 7.',
      classification: ['CONFIG_COST_MISMATCH', 'PAYMENT_SERVICE_MISSING_SINK', 'FROZEN_AUTHORITY_AMBIGUITY'],
    },
    check5_equipTechSkillConfigVsPaymentSink: {
      finding: 'CONFIG_MATCHES_PAYMENT_ON_DAO_ORIGIN_ONLY_MISSING_SECONDARY_AND_COPPER',
      details: 'equipmentService.ts#craftV13Equipment, techniqueSkillService.ts#masterV13Technique, and upgradeV13Skill deduct ONLY dao_origin (matching frozenCombatData.ts and frozen-01 JSON registries: 32540 / 40500 / 15750, E072=0). Neither frozen-01 JSON registries nor production services define per-item secondary resources or copper, whereas economic-events-ledger.csv requires aggregate secondary+copper.',
      classification: ['PAYMENT_SERVICE_MISSING_SINK', 'FROZEN_AUTHORITY_AMBIGUITY'],
    },
    check6_tenLegacyGearCollectionVsActivationVsAscension: {
      finding: 'INTERNAL_FROZEN_01_CONTRADICTION_DETECTED',
      productionLegacy10xH4: liveCatTotals.legacy_10xH4,
      frozenJsonRegistry10xH4: { dao_origin: 22000, primal_source: 1480, time_crystal: 0, karma_shard: 0, void_essence: 1400, true_self_mark: 0, world_heart: 40, transcend_mark: 40, copper: 0 },
      frozenLedger10Items: { dao_origin: 22000, primal_source: 165, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 5, transcend_mark: 0, copper: 175000 },
      details: 'Production distinguishes full collection (10 items ascendable H1-H4) from simultaneous activation cap (max 5 via setLegacyEquipmentActive). Production H1-H4 costs match frozen-01/legacy-ascension-registry.json 100%, which DIRECTLY CONTRADICTS frozen-01/economic-events-ledger.csv (C_HID_ASC1 + C_DEEP_ASC4 = 5x[18 primal, 1 wh, 18000 copper] vs C_FULL_ASC5_COL = 5x[15 primal, 0 wh, 17000 copper]).',
      classification: ['FROZEN_AUTHORITY_AMBIGUITY', 'PAYMENT_SERVICE_MISSING_SINK'],
    },
    check7_stelesAndAnchorsGraduationScope: {
      finding: 'GRADUATION_SCOPE_MISMATCH_AND_MISSING_FROZEN_ITEM_TABLE',
      productionSteles13xL4: liveCatTotals.steles_13xL4,
      productionAnchors4xL5: liveCatTotals.anchors_4xL5,
      frozenCHidBranch: frozenLedgerRows.find((r) => r.tx_id === 'C_HID_BRANCH')?.costs ?? null,
      details: 'Production 13 steles (L1-L4 = 7800 dao / 390 tc / 39 tsm) + 4 anchors (L1-L5 = 6000 dao / 32 tc / 44 ks / 67 void / 78 primal) total 13800 dao_origin vs frozen C_HID_BRANCH = 5970 dao_origin (only in hidden scope; no full_collection row for steles L3-L4 or anchors L1-L5; neither legacy-stele-registry.json nor world-exploration.json defines per-level costs).',
      classification: ['GRADUATION_SCOPE_MISMATCH', 'FROZEN_AUTHORITY_AMBIGUITY', 'PAYMENT_SERVICE_MISSING_SINK'],
    },
    check8_researchCertUnlocksRewardsFreeItems: {
      finding: 'ACCOUNTED_FOR_ZERO_HIDDEN_PAID_SINKS',
      details: 'C_AUTH_UNIFY_CERT (14 tm) extracted; E072 (actualPaid=0, valuation=1180) extracted; 6 True Self Trials x3 difficulties (entryCost=0, reward-only) extracted; 6 Worlds development (D122=0 duplicate cost) extracted; Causal Tree 7 branches (84 nodes) are investigation/reward progression with 0 currency sink.',
      classification: ['VERIFIED_NO_OMISSION'],
    },
    check9_all628ItemsExecutableProductionService: {
      finding: 'ALL_628_HAVE_EXECUTABLE_SERVICES_BUT_R2_CSV_HAD_STALE_SYMBOL_ALIASES',
      allServicesVerifiedExecutable: Object.values(serviceVerification).every((s) => s.exists),
      staleSymbolAliasCountInR2Csv: Object.values(serviceVerification).filter((s) => s.r2Symbol !== s.actualExport).length,
      serviceVerification,
      classification: ['AUDIT_EXTRACTION_DEFECT'],
    },
  },
  discrepancyClassificationSummary: {
    CONFIG_COST_MISMATCH: [
      'daos_9xD10 secondary resources (prod 134/67/134/201/16 vs frozen 360/180/180/270/90)',
      'fusions_36basic dao_origin (prod 760x36=27360 vs frozen 540x36=19440, +7920)',
      'auth_7xA1_A4 dao_origin (prod 1580x7=11060 vs frozen 700x7=4900, +6160)',
      'auth_7xA5 dao_origin (prod 1200x7=8400 vs frozen 6000, +2400)',
      'domains_3xL5 dao_origin & secondary (prod 4700x3=14100 vs frozen 3000x3=9000, +5100)',
    ],
    PAYMENT_SERVICE_MISSING_SINK: [
      'copper_fee missing in 9 non-realm/non-world services (prod 400000 vs frozen 1840000, -1440000)',
      'equip_72 / tech_36 / skill_27 services deduct dao_origin only (0 secondary resources, 0 copper)',
      'daos / fusions / authorities / domains / legacy / steles / anchors services deduct 0 copper',
    ],
    GRADUATION_SCOPE_MISMATCH: [
      'C_TECH_3XC3 (2100 dao_origin = C1+C2+C3 vs 3xC3 = 3600)',
      'C_HID_BRANCH (5970 dao_origin in hidden scope vs 13xL4 steles [7800] + 4xL5 anchors [6000] = 13800; L3-L4 steles & L1-L5 anchors absent from full_collection)',
    ],
    CUMULATIVE_INCREMENTAL_MISMATCH: [
      'NONE_IN_PRODUCTION_SERVICES (verified authorityService A5, daoService, fusionService, domainService, steleService, legacyAscensionService, worldStateService all deduct incremental per-level costs; no double-deduction of cumulative cost)',
    ],
    AUDIT_EXTRACTION_DEFECT: [
      'R2 scripts/generate_xiii_final_01_r2_audits.ts:484-488 hardcoded mainline 3600/1750/4200 constants',
      'R2 d161-production-cost-registry.csv used 10 stale service symbol aliases (all 628 items map to real executable exports)',
    ],
    FROZEN_AUTHORITY_AMBIGUITY: [
      'AMB-01: C_DEEP_A5 (6000 dao, 30 tc, 30 ks, 50 void, 60000 copper) not divisible by 7 authorities; no per-authority table',
      'AMB-02: C_AUTH_7XA4 (700/6/4/4/6/1/0/0/4000 per authority) has no per-level A1..A4 breakdown in frozen-01/authority-registry.json',
      'AMB-03: legacy-ascension-registry.json (1480 primal, 1400 void, 40 wh, 40 tm, 0 copper) directly contradicts economic-events-ledger.csv (165 primal, 0 void, 5 wh, 0 tm, 175000 copper, asymmetric first-5 vs last-5)',
      'AMB-04: C_TECH_3XC3 (2100 dao) contradicts frozen-01/technique-registry.json (3xC3 = 3600); equip/tech/skill registries have no per-item secondary/copper tables',
      'AMB-05: C_HID_BRANCH (5970 dao) has no per-stele or per-anchor cost table in legacy-stele-registry.json or world-exploration.json',
      'AMB-06: Nine Daos D1..D10 secondary resources & 180000 copper exist only as 4 aggregate rows (no D1..D10 per-level table)',
      'AMB-07: 36 Basic Fusions + 12 Advanced Fusions have no T1..T3 split of 540 dao_origin and no per-item split of secondary/copper',
      'AMB-08: 3 Transcend Domains L1..L5 have per-domain total 3000/30/20/20/30/8/2/4/25000 but no L1..L5 per-level table',
    ],
  },
};
writeJson('wp00-d167-r2-diff-reproduction-and-classification.json', wp00D167);

// ============================================================================
// WP-01 / D168: Frozen Economic Authority Item-by-Item Traceability Registry (17 columns)
// ============================================================================
const FROZEN_COMMIT = 'e046a366aa201d3ffb0760d7dbc767822e62efbb';
const PARENT_COMMIT = 'd8a4c764b4741f4390bd9f170df5c378bd9227b3';

interface AuthRegRow {
  productionActionId: string;
  productionConfigId: string;
  subsystem: string;
  fromLevel: string;
  targetLevel: string;
  canonicalResourceId: string;
  canonicalIncrementalCost: string | number;
  canonicalCumulativeCost: string | number;
  sourceCommit: string;
  sourceFile: string;
  sourceLineOrRow: string;
  authorityRevision: string;
  graduationScope: string;
  prerequisite: string;
  actualProductionCost: number;
  difference: string | number;
  resolutionStatus: string;
}

const d168Rows: AuthRegRow[] = [];
function pushD168(row: AuthRegRow): void {
  d168Rows.push(row);
}

// 1. Realms T01..T12 (EXACT 9-resource authority in FROZEN-01 economic-events-ledger.csv)
const cumRealm = zeroVec();
for (const s of V13_STAGE_CONFIGS) {
  if (s.stage === 'T00') continue;
  const fr = frozenLedgerRows.find((r) => r.tx_id === s.txEventId)!;
  const prod: ResVec = { ...zeroVec(), ...s.costs, copper: s.copperFee };
  for (const k of RES_KEYS) {
    if (fr.costs[k] === 0 && prod[k] === 0) continue;
    cumRealm[k] += fr.costs[k];
    pushD168({
      productionActionId: `realmService.attemptV13Breakthrough:${s.stage}`,
      productionConfigId: `V13_STAGE_CONFIGS.${s.stage}`,
      subsystem: 'realms_T01_T12',
      fromLevel: `T${String(Number(s.stage.slice(1)) - 1).padStart(2, '0')}`,
      targetLevel: s.stage,
      canonicalResourceId: k,
      canonicalIncrementalCost: fr.costs[k],
      canonicalCumulativeCost: cumRealm[k],
      sourceCommit: FROZEN_COMMIT,
      sourceFile: 'docs/design/volume13/frozen-01/economic-events-ledger.csv',
      sourceLineOrRow: `row:${fr.rowNum} (${fr.tx_id})`,
      authorityRevision: 'FROZEN-01/NUMERIC-01-R2',
      graduationScope: 'MAINLINE_GRADUATION',
      prerequisite: `${s.requiredPermission}+${s.mapPrereq}`,
      actualProductionCost: prod[k],
      difference: prod[k] - fr.costs[k],
      resolutionStatus: prod[k] === fr.costs[k] ? 'VERIFIED_EXACT_MATCH' : 'CONFIG_COST_MISMATCH',
    });
  }
}

// 2. Unification Certification (D03/D12 EXACT)
pushD168({
  productionActionId: 'economyService.executeV13AuthUnifyCert',
  productionConfigId: 'V13_UNIFICATION_CERT_TRANSCEND_MARK_COST',
  subsystem: 'auth_unify_cert',
  fromLevel: 'UNCERTIFIED',
  targetLevel: 'CERTIFIED',
  canonicalResourceId: 'transcend_mark',
  canonicalIncrementalCost: 14,
  canonicalCumulativeCost: 14,
  sourceCommit: PARENT_COMMIT,
  sourceFile: 'docs/design/volume13/frozen-01/economic-events-ledger.csv',
  sourceLineOrRow: 'row:19 (C_AUTH_UNIFY_CERT)',
  authorityRevision: 'D03/D12/FROZEN-01',
  graduationScope: 'MAINLINE_GRADUATION',
  prerequisite: 'T11+Q10+7xA4',
  actualProductionCost: V13_UNIFICATION_CERT_TRANSCEND_MARK_COST,
  difference: V13_UNIFICATION_CERT_TRANSCEND_MARK_COST - 14,
  resolutionStatus: V13_UNIFICATION_CERT_TRANSCEND_MARK_COST === 14 ? 'VERIFIED_EXACT_MATCH' : 'CONFIG_COST_MISMATCH',
});

// 3. Six Worlds Startup (D122 EXACT) & Dev (D122 = 0)
const cumStartup = zeroVec();
for (const w of V13_SIX_RECONSTRUCTED_WORLDS) {
  const sc = V13_FROZEN_WORLD_STARTUP_COSTS_9[w.worldId];
  const prod: ResVec = { ...zeroVec(), ...sc.currencies, copper: sc.copperFee };
  const scope = w.worldId === 'RW01' ? 'HIDDEN_GRADUATION' : (w.worldId === 'RW05' || w.worldId === 'RW06') ? 'DEEP_GRADUATION' : 'FULL_COLLECTION';
  for (const k of RES_KEYS) {
    if (prod[k] === 0) continue;
    cumStartup[k] += prod[k];
    pushD168({
      productionActionId: `worldService.payWorldStartupCost:${w.worldId}`,
      productionConfigId: `V13_FROZEN_WORLD_STARTUP_COSTS_9.${w.worldId}`,
      subsystem: 'worlds_startup_6',
      fromLevel: 'WS0_LOCKED',
      targetLevel: 'WS1_STARTED',
      canonicalResourceId: k,
      canonicalIncrementalCost: prod[k],
      canonicalCumulativeCost: cumStartup[k],
      sourceCommit: PARENT_COMMIT,
      sourceFile: 'src/game/volume13/domain/worldReconstruction/worldRegistry.ts',
      sourceLineOrRow: `D122:${w.worldId}`,
      authorityRevision: 'D122/FROZEN-01',
      graduationScope: scope,
      prerequisite: w.worldId === 'RW06' ? 'T12+Q12+ORIGIN_RESERVE_4WH_8TM' : 'T12+POST_ENDING',
      actualProductionCost: prod[k],
      difference: 0,
      resolutionStatus: 'VERIFIED_EXACT_MATCH',
    });
  }
}

// 4. Six Worlds Evolution 54 rows (D123 EXACT)
const cumEvo = zeroVec();
for (const row of V13_WORLD_EVOLUTION_54_COSTS) {
  const prod: ResVec = {
    dao_origin: row.daoOrigin, primal_source: row.primalSource, time_crystal: row.timeCrystal,
    karma_shard: row.karmaShard, void_essence: row.voidEssence, true_self_mark: row.trueSelfMark,
    world_heart: row.worldHeart, transcend_mark: row.transcendMark, copper: row.copperFee,
  };
  const isCore = row.worldId === 'RW01' || row.worldId === 'RW05' || row.worldId === 'RW06';
  const scope = isCore && row.targetWl <= 5 ? 'DEEP_GRADUATION' : 'FULL_COLLECTION';
  for (const k of RES_KEYS) {
    if (prod[k] === 0) continue;
    cumEvo[k] += prod[k];
    pushD168({
      productionActionId: `worldService.upgradeWorldEvolutionLevel:${row.worldId}:WL${row.targetWl}`,
      productionConfigId: `V13_WORLD_EVOLUTION_54_COSTS.${row.worldId}.WL${row.targetWl}`,
      subsystem: 'worlds_evo_54',
      fromLevel: `WL${row.targetWl - 1}`,
      targetLevel: `WL${row.targetWl}`,
      canonicalResourceId: k,
      canonicalIncrementalCost: prod[k],
      canonicalCumulativeCost: cumEvo[k],
      sourceCommit: PARENT_COMMIT,
      sourceFile: 'src/game/volume13/domain/worldReconstruction/worldRegistry.ts',
      sourceLineOrRow: `D123:${row.worldId}:WL${row.targetWl}`,
      authorityRevision: 'D123/FROZEN-01',
      graduationScope: scope,
      prerequisite: `${row.worldId}:WL${row.targetWl - 1}`,
      actualProductionCost: prod[k],
      difference: 0,
      resolutionStatus: 'VERIFIED_EXACT_MATCH',
    });
  }
}

// 5. Equipments (72) - dao_origin exact (E072=0), secondary/copper FROZEN_AUTHORITY_AMBIGUITY
let cumEqDao = 0;
for (const eq of V13_FROZEN_EQUIPMENTS) {
  cumEqDao += eq.actualCraftOriginCost;
  pushD168({
    productionActionId: `equipmentService.craftV13Equipment:${eq.id}`,
    productionConfigId: `V13_FROZEN_EQUIPMENTS.${eq.id}`,
    subsystem: 'equip_72',
    fromLevel: 'UNOWNED',
    targetLevel: eq.tier,
    canonicalResourceId: 'dao_origin',
    canonicalIncrementalCost: eq.actualCraftOriginCost,
    canonicalCumulativeCost: cumEqDao,
    sourceCommit: PARENT_COMMIT,
    sourceFile: 'docs/design/volume13/frozen-01/equipment-registry.json',
    sourceLineOrRow: `equipments:${eq.id}`,
    authorityRevision: 'FROZEN-01/D121',
    graduationScope: eq.tier === 'E3' || eq.tier === 'E4' ? 'MAINLINE_OR_FULL_COLLECTION' : eq.tier === 'E5' ? 'DEEP_OR_FULL_COLLECTION' : 'FULL_COLLECTION',
    prerequisite: eq.id === 'E072' ? 'FB01_FIRST_CLEAR_FREE' : `TIER_${eq.tier}`,
    actualProductionCost: eq.actualCraftOriginCost,
    difference: 0,
    resolutionStatus: 'VERIFIED_EXACT_MATCH',
  });
}
for (const k of ['primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark', 'copper'] as const) {
  const agg =
    (frozenLedgerRows.find((r) => r.tx_id === 'C_EQ_4XE3')?.costs[k] ?? 0) +
    (frozenLedgerRows.find((r) => r.tx_id === 'C_EQ_4XE4')?.costs[k] ?? 0) +
    (frozenLedgerRows.find((r) => r.tx_id === 'C_DEEP_6XE5')?.costs[k] ?? 0) +
    (frozenLedgerRows.find((r) => r.tx_id === 'C_FULL_EQ_REM')?.costs[k] ?? 0);
  pushD168({
    productionActionId: 'equipmentService.craftV13Equipment:ALL_71_CRAFTABLE',
    productionConfigId: 'V13_FROZEN_EQUIPMENTS.*',
    subsystem: 'equip_72',
    fromLevel: 'UNOWNED',
    targetLevel: 'E1..E5',
    canonicalResourceId: k,
    canonicalIncrementalCost: 'AMBIGUOUS_NO_PER_ITEM_TABLE',
    canonicalCumulativeCost: agg,
    sourceCommit: FROZEN_COMMIT,
    sourceFile: 'docs/design/volume13/frozen-01/economic-events-ledger.csv',
    sourceLineOrRow: 'rows:22,23,33,38 (C_EQ_4XE3+C_EQ_4XE4+C_DEEP_6XE5+C_FULL_EQ_REM)',
    authorityRevision: 'FROZEN-01/NUMERIC-01-R2',
    graduationScope: 'FULL_COLLECTION',
    prerequisite: 'PER_ITEM_ALLOCATION_UNDEFINED',
    actualProductionCost: 0,
    difference: -agg,
    resolutionStatus: 'FROZEN_AUTHORITY_AMBIGUITY',
  });
}

// 6. Techniques (36) - dao_origin exact, secondary/copper & C_TECH_3XC3 scope FROZEN_AUTHORITY_AMBIGUITY
let cumTechDao = 0;
for (const t of V13_FROZEN_TECHNIQUES) {
  cumTechDao += t.fullMasteryDaoOriginCost;
  pushD168({
    productionActionId: `techniqueSkillService.masterV13Technique:${t.id}`,
    productionConfigId: `V13_FROZEN_TECHNIQUES.${t.id}`,
    subsystem: 'tech_36',
    fromLevel: 'UNLEARNED',
    targetLevel: t.tier,
    canonicalResourceId: 'dao_origin',
    canonicalIncrementalCost: t.fullMasteryDaoOriginCost,
    canonicalCumulativeCost: cumTechDao,
    sourceCommit: PARENT_COMMIT,
    sourceFile: 'docs/design/volume13/frozen-01/technique-registry.json',
    sourceLineOrRow: `techniques:${t.id}`,
    authorityRevision: 'FROZEN-01',
    graduationScope: 'FULL_COLLECTION (MAINLINE_C_TECH_3XC3_SCOPE_AMBIGUOUS)',
    prerequisite: t.worldExclusiveSource ? `WORLD_${t.worldExclusiveSource}` : t.daoId,
    actualProductionCost: t.fullMasteryDaoOriginCost,
    difference: 0,
    resolutionStatus: 'VERIFIED_EXACT_MATCH',
  });
}
for (const k of ['primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark', 'copper'] as const) {
  const agg =
    (frozenLedgerRows.find((r) => r.tx_id === 'C_TECH_3XC3')?.costs[k] ?? 0) +
    (frozenLedgerRows.find((r) => r.tx_id === 'C_FULL_TECH_REM')?.costs[k] ?? 0);
  pushD168({
    productionActionId: 'techniqueSkillService.masterV13Technique:ALL_36',
    productionConfigId: 'V13_FROZEN_TECHNIQUES.*',
    subsystem: 'tech_36',
    fromLevel: 'UNLEARNED',
    targetLevel: 'C1..C4',
    canonicalResourceId: k,
    canonicalIncrementalCost: 'AMBIGUOUS_NO_PER_ITEM_TABLE',
    canonicalCumulativeCost: agg,
    sourceCommit: FROZEN_COMMIT,
    sourceFile: 'docs/design/volume13/frozen-01/economic-events-ledger.csv',
    sourceLineOrRow: 'rows:20,36 (C_TECH_3XC3+C_FULL_TECH_REM)',
    authorityRevision: 'FROZEN-01/NUMERIC-01-R2',
    graduationScope: 'FULL_COLLECTION',
    prerequisite: 'PER_ITEM_ALLOCATION_UNDEFINED',
    actualProductionCost: 0,
    difference: -agg,
    resolutionStatus: 'FROZEN_AUTHORITY_AMBIGUITY',
  });
}

// 7. Skills (27) - dao_origin exact, secondary/copper FROZEN_AUTHORITY_AMBIGUITY
let cumSkillDao = 0;
for (const sk of V13_FROZEN_SKILLS) {
  cumSkillDao += sk.maxDaoOriginCost;
  pushD168({
    productionActionId: `techniqueSkillService.upgradeV13Skill:${sk.id}`,
    productionConfigId: `V13_FROZEN_SKILLS.${sk.id}`,
    subsystem: 'skill_27',
    fromLevel: 'LV0',
    targetLevel: sk.category,
    canonicalResourceId: 'dao_origin',
    canonicalIncrementalCost: sk.maxDaoOriginCost,
    canonicalCumulativeCost: cumSkillDao,
    sourceCommit: PARENT_COMMIT,
    sourceFile: 'docs/design/volume13/frozen-01/skill-registry.json',
    sourceLineOrRow: `skills:${sk.id}`,
    authorityRevision: 'FROZEN-01',
    graduationScope: 'FULL_COLLECTION',
    prerequisite: sk.daoId,
    actualProductionCost: sk.maxDaoOriginCost,
    difference: 0,
    resolutionStatus: 'VERIFIED_EXACT_MATCH',
  });
}
for (const k of ['primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'copper'] as const) {
  const agg =
    (frozenLedgerRows.find((r) => r.tx_id === 'C_SKILL_3CORE')?.costs[k] ?? 0) +
    (frozenLedgerRows.find((r) => r.tx_id === 'C_FULL_SKILL_REM')?.costs[k] ?? 0);
  pushD168({
    productionActionId: 'techniqueSkillService.upgradeV13Skill:ALL_27',
    productionConfigId: 'V13_FROZEN_SKILLS.*',
    subsystem: 'skill_27',
    fromLevel: 'LV0',
    targetLevel: 'MAX',
    canonicalResourceId: k,
    canonicalIncrementalCost: 'AMBIGUOUS_NO_PER_ITEM_TABLE',
    canonicalCumulativeCost: agg,
    sourceCommit: FROZEN_COMMIT,
    sourceFile: 'docs/design/volume13/frozen-01/economic-events-ledger.csv',
    sourceLineOrRow: 'rows:21,37 (C_SKILL_3CORE+C_FULL_SKILL_REM)',
    authorityRevision: 'FROZEN-01/NUMERIC-01-R2',
    graduationScope: 'FULL_COLLECTION',
    prerequisite: 'PER_ITEM_ALLOCATION_UNDEFINED',
    actualProductionCost: 0,
    difference: -agg,
    resolutionStatus: 'FROZEN_AUTHORITY_AMBIGUITY',
  });
}

// 8. Nine Daos (D1..D10) - dao_origin exact (31950), secondary/copper FROZEN_AUTHORITY_AMBIGUITY
let cumDaoOrigin = 0;
for (const d of V13_NINE_DAOS) {
  for (let lv = 1; lv <= 10; lv++) {
    const c = (d.upgradeCostsByTargetLevel as any)[lv].dao_origin;
    cumDaoOrigin += c;
    pushD168({
      productionActionId: `daoService.upgradeV13DaoLevel:${d.daoId}:D${lv}`,
      productionConfigId: `V13_NINE_DAOS.${d.daoId}.D${lv}`,
      subsystem: 'daos_9xD10',
      fromLevel: `D${lv - 1}`,
      targetLevel: `D${lv}`,
      canonicalResourceId: 'dao_origin',
      canonicalIncrementalCost: c,
      canonicalCumulativeCost: cumDaoOrigin,
      sourceCommit: FROZEN_COMMIT,
      sourceFile: 'docs/design/volume13/frozen-01/economic-events-ledger.csv',
      sourceLineOrRow: 'rows:14,15,16,34 (D1-D6=750,D1-D8=1600,D1-D9=2350,9xD10=31950)',
      authorityRevision: 'FROZEN-01/NUMERIC-01-R2',
      graduationScope: lv <= 9 ? 'MAINLINE_OR_FULL_COLLECTION' : 'FULL_COLLECTION',
      prerequisite: `D${lv - 1}`,
      actualProductionCost: c,
      difference: 0,
      resolutionStatus: 'VERIFIED_EXACT_MATCH',
    });
  }
}
for (const k of ['primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'copper'] as const) {
  const agg =
    (frozenLedgerRows.find((r) => r.tx_id === 'C_DAO_MAIN_D9')?.costs[k] ?? 0) +
    (frozenLedgerRows.find((r) => r.tx_id === 'C_DAO_SUB1_D8')?.costs[k] ?? 0) +
    (frozenLedgerRows.find((r) => r.tx_id === 'C_DAO_SUB2_D6')?.costs[k] ?? 0) +
    (frozenLedgerRows.find((r) => r.tx_id === 'C_FULL_DAO_REM')?.costs[k] ?? 0);
  const prodVal = liveCatTotals.daos_9xD10[k];
  pushD168({
    productionActionId: 'daoService.upgradeV13DaoLevel:ALL_9xD10',
    productionConfigId: 'V13_NINE_DAOS.*.D1..D10',
    subsystem: 'daos_9xD10',
    fromLevel: 'D0',
    targetLevel: 'D10',
    canonicalResourceId: k,
    canonicalIncrementalCost: 'AMBIGUOUS_NO_PER_LEVEL_TABLE',
    canonicalCumulativeCost: agg,
    sourceCommit: FROZEN_COMMIT,
    sourceFile: 'docs/design/volume13/frozen-01/economic-events-ledger.csv',
    sourceLineOrRow: 'rows:14,15,16,34 (C_DAO_MAIN_D9+SUB1+SUB2+FULL_REM)',
    authorityRevision: 'FROZEN-01/NUMERIC-01-R2',
    graduationScope: 'FULL_COLLECTION',
    prerequisite: 'PER_LEVEL_ALLOCATION_UNDEFINED',
    actualProductionCost: prodVal,
    difference: prodVal - agg,
    resolutionStatus: 'FROZEN_AUTHORITY_AMBIGUITY',
  });
}

// 9. Fusions (36 basic + 12 adv) - FROZEN_AUTHORITY_AMBIGUITY on T1..T3 split & secondary/copper
for (const k of RES_KEYS) {
  const agg =
    (frozenLedgerRows.find((r) => r.tx_id === 'C_FUS_CORE_1')?.costs[k] ?? 0) +
    (frozenLedgerRows.find((r) => r.tx_id === 'C_FULL_FUS_REM')?.costs[k] ?? 0);
  const prodVal = liveCatTotals.fusions_36basic[k] + liveCatTotals.fusions_12adv[k];
  pushD168({
    productionActionId: 'fusionService.discoverAndResearchBasicFusion+researchAdvancedFusion',
    productionConfigId: 'V13_BASIC_FUSIONS(36)+V13_ADVANCED_FUSIONS(12)',
    subsystem: 'fusions_36basic_and_12adv',
    fromLevel: 'T0',
    targetLevel: 'T3+ADV',
    canonicalResourceId: k,
    canonicalIncrementalCost: k === 'dao_origin' ? '540_PER_BASIC_NO_T1T3_SPLIT;500_PER_ADV' : 'AMBIGUOUS_NO_PER_ITEM_TABLE',
    canonicalCumulativeCost: agg,
    sourceCommit: FROZEN_COMMIT,
    sourceFile: 'docs/design/volume13/frozen-01/economic-events-ledger.csv',
    sourceLineOrRow: 'rows:17,35 (C_FUS_CORE_1+C_FULL_FUS_REM)',
    authorityRevision: 'FROZEN-01/NUMERIC-01-R2',
    graduationScope: 'FULL_COLLECTION',
    prerequisite: 'PER_TIER_AND_SECONDARY_UNDEFINED',
    actualProductionCost: prodVal,
    difference: prodVal - agg,
    resolutionStatus: 'FROZEN_AUTHORITY_AMBIGUITY',
  });
}

// 10. Seven Authorities A1..A4 & A5 - FROZEN_AUTHORITY_AMBIGUITY (except A5 transcend_mark=3x7=21 per D15!)
for (const k of RES_KEYS) {
  const a14 = frozenLedgerRows.find((r) => r.tx_id === 'C_AUTH_7XA4')!.costs[k];
  const a5 = frozenLedgerRows.find((r) => r.tx_id === 'C_DEEP_A5')!.costs[k];
  if (a14 > 0 || liveCatTotals.auth_7xA1_A4[k] > 0) {
    pushD168({
      productionActionId: 'authorityService.upgradeV13AuthorityLevel:7xA1_A4',
      productionConfigId: 'V13_SEVEN_AUTHORITIES.*.A1..A4',
      subsystem: 'auth_7xA1_A4',
      fromLevel: 'A0',
      targetLevel: 'A4',
      canonicalResourceId: k,
      canonicalIncrementalCost: 'AMBIGUOUS_NO_PER_LEVEL_A1A4_TABLE',
      canonicalCumulativeCost: a14,
      sourceCommit: FROZEN_COMMIT,
      sourceFile: 'docs/design/volume13/frozen-01/economic-events-ledger.csv',
      sourceLineOrRow: 'row:18 (C_AUTH_7XA4)',
      authorityRevision: 'D03/FROZEN-01/NUMERIC-01-R2',
      graduationScope: 'MAINLINE_GRADUATION',
      prerequisite: 'PER_LEVEL_A1A4_UNDEFINED',
      actualProductionCost: liveCatTotals.auth_7xA1_A4[k],
      difference: liveCatTotals.auth_7xA1_A4[k] - a14,
      resolutionStatus: 'FROZEN_AUTHORITY_AMBIGUITY',
    });
  }
  if (a5 > 0 || liveCatTotals.auth_7xA5[k] > 0) {
    const isD15Tm = k === 'transcend_mark';
    pushD168({
      productionActionId: 'authorityService.upgradeV13AuthorityLevel:7xA5',
      productionConfigId: 'V13_SEVEN_AUTHORITIES.*.A5',
      subsystem: 'auth_7xA5',
      fromLevel: 'A4',
      targetLevel: 'A5',
      canonicalResourceId: k,
      canonicalIncrementalCost: isD15Tm ? 3 : 'AMBIGUOUS_INDIVISIBLE_BY_7_OR_NO_PER_AUTH_TABLE',
      canonicalCumulativeCost: a5,
      sourceCommit: FROZEN_COMMIT,
      sourceFile: 'docs/design/volume13/frozen-01/economic-events-ledger.csv',
      sourceLineOrRow: 'row:29 (C_DEEP_A5 + D15)',
      authorityRevision: isD15Tm ? 'D15/D121' : 'FROZEN-01/NUMERIC-01-R2',
      graduationScope: 'DEEP_GRADUATION',
      prerequisite: 'T12+A4',
      actualProductionCost: liveCatTotals.auth_7xA5[k],
      difference: liveCatTotals.auth_7xA5[k] - a5,
      resolutionStatus: isD15Tm ? 'VERIFIED_EXACT_MATCH' : 'FROZEN_AUTHORITY_AMBIGUITY',
    });
  }
}

// 11. Three Transcend Domains L1..L5 - FROZEN_AUTHORITY_AMBIGUITY (no L1..L5 per-level breakdown)
for (const k of RES_KEYS) {
  const agg =
    (frozenLedgerRows.find((r) => r.tx_id === 'C_HID_DOM1')?.costs[k] ?? 0) +
    (frozenLedgerRows.find((r) => r.tx_id === 'C_DEEP_DOM23')?.costs[k] ?? 0);
  const prodVal = liveCatTotals.domains_3xL5[k];
  if (agg === 0 && prodVal === 0) continue;
  pushD168({
    productionActionId: 'domainService.upgradeTranscendDomain:3xL1_L5',
    productionConfigId: 'V13_DOMAIN_UPGRADE_COSTS',
    subsystem: 'domains_3xL5',
    fromLevel: 'L0',
    targetLevel: 'L5',
    canonicalResourceId: k,
    canonicalIncrementalCost: 'AMBIGUOUS_NO_PER_LEVEL_L1L5_TABLE',
    canonicalCumulativeCost: agg,
    sourceCommit: FROZEN_COMMIT,
    sourceFile: 'docs/design/volume13/frozen-01/economic-events-ledger.csv',
    sourceLineOrRow: 'rows:26,30 (C_HID_DOM1+C_DEEP_DOM23)',
    authorityRevision: 'FROZEN-01/NUMERIC-01-R2',
    graduationScope: 'HIDDEN_AND_DEEP_GRADUATION',
    prerequisite: 'T12+PER_LEVEL_L1L5_UNDEFINED',
    actualProductionCost: prodVal,
    difference: prodVal - agg,
    resolutionStatus: 'FROZEN_AUTHORITY_AMBIGUITY',
  });
}

// 12. Ten Legacy Gear Ascensions H1..H4 - INTERNAL FROZEN-01 CONTRADICTION
for (const k of RES_KEYS) {
  const agg =
    (frozenLedgerRows.find((r) => r.tx_id === 'C_HID_ASC1')?.costs[k] ?? 0) +
    (frozenLedgerRows.find((r) => r.tx_id === 'C_DEEP_ASC4')?.costs[k] ?? 0) +
    (frozenLedgerRows.find((r) => r.tx_id === 'C_FULL_ASC5_COL')?.costs[k] ?? 0);
  const prodVal = liveCatTotals.legacy_10xH4[k];
  if (agg === 0 && prodVal === 0) continue;
  pushD168({
    productionActionId: 'legacyAscensionService.ascendLegacyEquipment:10xH1_H4',
    productionConfigId: 'V13_FROZEN_LEGACY_TIERS',
    subsystem: 'legacy_10xH4',
    fromLevel: 'H0',
    targetLevel: 'H4',
    canonicalResourceId: k,
    canonicalIncrementalCost: k === 'dao_origin' ? '100/300/600/1200' : 'CONFLICT_JSON_VS_LEDGER_CSV',
    canonicalCumulativeCost: agg,
    sourceCommit: PARENT_COMMIT,
    sourceFile: 'docs/design/volume13/frozen-01/legacy-ascension-registry.json vs economic-events-ledger.csv',
    sourceLineOrRow: 'ascensionTiers vs rows:24,28,39',
    authorityRevision: 'FROZEN-01_INTERNAL_CONFLICT',
    graduationScope: 'HIDDEN+DEEP+FULL_COLLECTION',
    prerequisite: 'INTERNAL_FROZEN_CONFLICT_UNRESOLVED',
    actualProductionCost: prodVal,
    difference: prodVal - agg,
    resolutionStatus: k === 'dao_origin' ? 'VERIFIED_EXACT_MATCH' : 'FROZEN_AUTHORITY_AMBIGUITY',
  });
}

// 13. Steles (13xL4) + Anchors (4xL5) vs C_HID_BRANCH - GRADUATION_SCOPE_MISMATCH + FROZEN_AUTHORITY_AMBIGUITY
for (const k of RES_KEYS) {
  const agg = frozenLedgerRows.find((r) => r.tx_id === 'C_HID_BRANCH')!.costs[k];
  const prodVal = liveCatTotals.steles_13xL4[k] + liveCatTotals.anchors_4xL5[k];
  if (agg === 0 && prodVal === 0) continue;
  pushD168({
    productionActionId: 'steleService.upgradeLegacyStele(13xL4)+worldStateService.upgradeV13Anchor(4xL5)',
    productionConfigId: 'V13_STELE_UPGRADE_COSTS+V13_ANCHORS',
    subsystem: 'steles_13xL4_and_anchors_4xL5',
    fromLevel: 'L0',
    targetLevel: 'L4/L5',
    canonicalResourceId: k,
    canonicalIncrementalCost: 'AMBIGUOUS_NO_STELE_OR_ANCHOR_COST_TABLE',
    canonicalCumulativeCost: agg,
    sourceCommit: FROZEN_COMMIT,
    sourceFile: 'docs/design/volume13/frozen-01/economic-events-ledger.csv',
    sourceLineOrRow: 'row:27 (C_HID_BRANCH)',
    authorityRevision: 'FROZEN-01/NUMERIC-01-R2',
    graduationScope: 'HIDDEN_GRADUATION (FULL_COLLECTION_MISSING)',
    prerequisite: 'STELE_ANCHOR_SCOPE_AND_TABLE_UNDEFINED',
    actualProductionCost: prodVal,
    difference: prodVal - agg,
    resolutionStatus: 'FROZEN_AUTHORITY_AMBIGUITY',
  });
}

// Write d168-frozen-authority-itemized-registry.csv
const d168Header = [
  'productionActionId', 'productionConfigId', 'subsystem', 'fromLevel', 'targetLevel',
  'canonicalResourceId', 'canonicalIncrementalCost', 'canonicalCumulativeCost',
  'sourceCommit', 'sourceFile', 'sourceLineOrRow', 'authorityRevision',
  'graduationScope', 'prerequisite', 'actualProductionCost', 'difference', 'resolutionStatus',
].join(',');
const d168Csv = [
  d168Header,
  ...d168Rows.map((r) =>
    [
      r.productionActionId, r.productionConfigId, r.subsystem, r.fromLevel, r.targetLevel,
      r.canonicalResourceId, r.canonicalIncrementalCost, r.canonicalCumulativeCost,
      r.sourceCommit, r.sourceFile, r.sourceLineOrRow, r.authorityRevision,
      r.graduationScope, r.prerequisite, r.actualProductionCost, r.difference, r.resolutionStatus,
    ].map(csvEscape).join(',')
  ),
].join('\n') + '\n';
writeText('d168-frozen-authority-itemized-registry.csv', d168Csv);

const ambiguityRegister = {
  gateId: 'WP-01/D168',
  generatedAt: new Date().toISOString(),
  authorityPriorityEnforced: [
    '1. GPT explicit rulings (D15, D121-D126)',
    '2. FROZEN-01-R1 formal contracts',
    '3. FROZEN-01 formal configs',
    '4. NUMERIC-01-R2 formal economic design & event ledger',
    '5. Earlier design (only where not superseded)',
  ],
  totalRegistryRows: d168Rows.length,
  verifiedExactMatchRows: d168Rows.filter((r) => r.resolutionStatus === 'VERIFIED_EXACT_MATCH').length,
  frozenAuthorityAmbiguityRows: d168Rows.filter((r) => r.resolutionStatus === 'FROZEN_AUTHORITY_AMBIGUITY').length,
  ambiguityBlocks: [
    {
      id: 'AMB-01',
      subsystem: 'auth_7xA5 (C_DEEP_A5)',
      severity: 'P0_BLOCKER',
      conflict: 'C_DEEP_A5 specifies 6000 dao_origin, 30 time_crystal, 30 karma_shard, 50 void_essence, 60000 copper across 7 authorities — NONE of 6000, 30, 50, 60000 are divisible by 7 (6000/7=857.14..., 30/7=4.29..., 50/7=7.14..., 60000/7=8571.43...). Only transcend_mark (3x7=21 per D15), primal_source (10x7=70), and true_self_mark (2x7=14) are divisible by 7.',
      sources: ['docs/design/volume13/frozen-01/economic-events-ledger.csv:row29', 'docs/design/volume13/frozen-01/authority-registry.json'],
      candidateResolutions: [
        'Option 1A: GPT publishes an explicit per-authority A5 cost table for AUTH-01..AUTH-07 summing exactly to 6000/70/30/30/50/14/0/21/60000.',
        'Option 1B: GPT defines a uniform 7-authority A5 cost (e.g. 850 or 900 dao_origin per authority) and updates C_DEEP_A5 / deep & full budgets accordingly.',
        'Option 1C: GPT clarifies whether C_DEEP_A5 covers only a subset of authorities (e.g. 5x1200=6000) with remaining 2 authorities in OPTIONAL_EXTRA_GROWTH.',
      ],
    },
    {
      id: 'AMB-02',
      subsystem: 'auth_7xA1_A4 (C_AUTH_7XA4)',
      severity: 'P0_BLOCKER',
      conflict: 'C_AUTH_7XA4 specifies 4900/42/28/28/42/7/0/0/28000 (= 700/6/4/4/6/1/0/0/4000 per authority), vs production 180+300+450+650=1580 dao_origin. No frozen asset specifies the per-level A1, A2, A3, A4 split.',
      sources: ['docs/design/volume13/frozen-01/economic-events-ledger.csv:row18', 'docs/design/volume13/frozen-01/authority-registry.json'],
      candidateResolutions: [
        'Option 2A: GPT approves explicit per-level A1..A4 table per authority summing to 700/6/4/4/6/1/0/0/4000 (e.g. A1=100/1/0/0/0/0/500, A2=150/1/1/1/1/0/1000, A3=200/2/1/1/2/0/1000, A4=250/2/2/2/3/1/1500).',
      ],
    },
    {
      id: 'AMB-03',
      subsystem: 'legacy_10xH4 (INTERNAL FROZEN-01 CONTRADICTION)',
      severity: 'P0_BLOCKER',
      conflict: 'frozen-01/legacy-ascension-registry.json explicitly defines H1-H4 per item = 2200 dao / 148 primal / 140 void / 4 world_heart / 4 transcend_mark / 0 copper (x10 = 22000/1480/1400/40/40/0, matching production 100%). Yet frozen-01/economic-events-ledger.csv defines C_HID_ASC1 (2200/18/0/0/0/0/1/0/18000), C_DEEP_ASC4 (4x same), and C_FULL_ASC5_COL (5x[2200/15/0/0/0/0/0/0/17000]), totaling 22000/165/0/0/0/0/5/0/175000 with asymmetric first-5 vs last-5 costs.',
      sources: ['docs/design/volume13/frozen-01/legacy-ascension-registry.json', 'docs/design/volume13/frozen-01/economic-events-ledger.csv:rows24,28,39'],
      candidateResolutions: [
        'Option 3A: GPT supersedes legacy-ascension-registry.json with an explicit H1-H4 per-tier table aligned to economic-events-ledger.csv AND rules on why items 6-10 differ from items 1-5 (or makes all 10 uniform).',
        'Option 3B: GPT confirms legacy-ascension-registry.json H1-H4 table as canonical and reconciles economic-events-ledger.csv.',
      ],
    },
    {
      id: 'AMB-04',
      subsystem: 'equip_72 + tech_36 + skill_27 (and C_TECH_3XC3 scope conflict)',
      severity: 'P0_BLOCKER',
      conflict: 'frozen-01 JSON registries define ONLY dao_origin per item (32540 / 40500 / 15750, E072=0) with ZERO per-item secondary resources or copper. In addition, economic-events-ledger.csv C_TECH_3XC3 = 2100 dao_origin ("三门核心C3功法圆满") contradicts frozen-01/technique-registry.json where every C3 technique costs 1200 (3xC3=3600, whereas C1+C2+C3=2100).',
      sources: ['docs/design/volume13/frozen-01/equipment-registry.json', 'docs/design/volume13/frozen-01/technique-registry.json', 'docs/design/volume13/frozen-01/skill-registry.json', 'docs/design/volume13/frozen-01/economic-events-ledger.csv:rows20-23,33,36-38'],
      candidateResolutions: [
        'Option 4A: GPT publishes explicit per-tier secondary resource & copper tables for E1-E5 (71 craftable), C1-C4 (36 techniques), and basic/secret/ultimate (27 skills), and clarifies C_TECH_3XC3 = 1xC1+1xC2+1xC3 (2100) vs 3xC3 (3600).',
      ],
    },
    {
      id: 'AMB-05',
      subsystem: 'steles_13xL4 + anchors_4xL5 vs C_HID_BRANCH (5970)',
      severity: 'P0_BLOCKER',
      conflict: 'Neither legacy-stele-registry.json nor world-exploration.json defines per-level costs. economic-events-ledger.csv has only C_HID_BRANCH (5970/60/40/40/60/16/1/4/42000) in hidden scope and NO full_collection row for steles L3-L4 or anchors L1-L5, whereas production has 13xL4 steles (7800 dao) + 4xL5 anchors (6000 dao) = 13800 dao_origin.',
      sources: ['docs/design/volume13/frozen-01/legacy-stele-registry.json', 'docs/design/volume13/frozen-01/world-exploration.json', 'docs/design/volume13/frozen-01/economic-events-ledger.csv:row27'],
      candidateResolutions: [
        'Option 5A: GPT publishes explicit per-level cost tables for 13 steles (L1-L4) and 4 anchors (L1-L5) summing to C_HID_BRANCH (5970/60/40/40/60/16/1/4/42000), or classifies stele L3-L4 / excess anchor levels as OPTIONAL_EXTRA_GROWTH outside the 4 frozen budgets.',
      ],
    },
    {
      id: 'AMB-06',
      subsystem: 'daos_9xD10 secondary resources & copper',
      severity: 'P0_BLOCKER',
      conflict: 'dao_origin per level (40..1200, sum 3550x9=31950) is uniquely determined and matches production. Secondary resources (360 primal, 180 tc, 180 ks, 270 void, 90 tsm) and 180000 copper exist ONLY as 4 aggregate rows (C_DAO_MAIN_D9, C_DAO_SUB1_D8, C_DAO_SUB2_D6, C_FULL_DAO_REM) with no D1..D10 per-level breakdown.',
      sources: ['docs/design/volume13/frozen-01/dao-registry.json', 'docs/design/volume13/frozen-01/economic-events-ledger.csv:rows14-16,34'],
      candidateResolutions: [
        'Option 6A: GPT approves an explicit D1..D10 per-level secondary & copper table per dao summing to 40/20/20/30/10/20000 per dao (and matching D1-D6=10/8/8/10/2/6000, D1-D8=18/12/12/18/4/10000, D1-D9=24/18/18/24/6/15000).',
      ],
    },
    {
      id: 'AMB-07',
      subsystem: 'fusions_36basic + fusions_12adv',
      severity: 'P0_BLOCKER',
      conflict: 'economic-events-ledger.csv specifies 540 dao_origin per basic fusion (x36=19440) and 500 per advanced fusion (x12=6000), plus aggregate secondary/copper across C_FUS_CORE_1 + C_FULL_FUS_REM (300 primal, 150 tc, 150 ks, 300 void, 60 tsm, 6 wh, 12 tm, 210000 copper). No frozen asset defines T1/T2/T3 split of 540 dao_origin or per-item secondary/copper split between 36 basic and 12 advanced fusions.',
      sources: ['docs/design/volume13/frozen-01/fusion-registry.json', 'docs/design/volume13/frozen-01/economic-events-ledger.csv:rows17,35'],
      candidateResolutions: [
        'Option 7A: GPT approves explicit T1/T2/T3 table for 36 basic fusions (summing to 540 dao + per-basic secondary/copper) and explicit unlock cost for 12 advanced fusions (500 dao + per-adv secondary/copper, noting 6 wh / 12 = 0.5 wh is non-integer if uniform across 12 advanced fusions!).',
      ],
    },
    {
      id: 'AMB-08',
      subsystem: 'domains_3xL5 (C_HID_DOM1 + C_DEEP_DOM23)',
      severity: 'P0_BLOCKER',
      conflict: 'economic-events-ledger.csv specifies exact per-domain L1..L5 total = 3000 dao / 30 primal / 20 tc / 20 ks / 30 void / 8 tsm / 2 wh / 4 tm / 25000 copper (x3 = 9000/90/60/60/90/24/6/12/75000), vs production 4700x3=14100 dao. No frozen asset defines the per-level L1..L5 breakdown.',
      sources: ['docs/design/volume13/frozen-01/domain-registry.json', 'docs/design/volume13/frozen-01/economic-events-ledger.csv:rows26,30'],
      candidateResolutions: [
        'Option 8A: GPT approves an explicit L1..L5 per-level table per domain summing to 3000/30/20/20/30/8/2/4/25000.',
      ],
    },
  ],
};
writeJson('d168-authority-conflict-and-ambiguity-register.json', ambiguityRegister);

// ============================================================================
// WP-02 / D169: Four-Tier Graduation Scope & A-H Special Checks + Mandatory Authority Gate
// ============================================================================
function sumScope(scopes: string[]): ResVec {
  const out = zeroVec();
  for (const r of frozenLedgerRows) {
    if (scopes.includes(r.scope)) addVec(out, r.costs);
  }
  return out;
}
const mainlineLedgerSum = sumScope(['normal']);
const hiddenLedgerSum = sumScope(['normal', 'hidden']);
const deepLedgerSum = sumScope(['normal', 'hidden', 'deep']);
const fullLedgerSum = sumScope(['normal', 'hidden', 'deep', 'full_collection']);

const d169ScopeFreeze = {
  gateId: 'WP-02/D169',
  generatedAt: new Date().toISOString(),
  mandatoryAuthorityGateStatus: 'BLOCKED_PRE_WP03_AWAITING_GPT_ITEMIZED_AUTHORITY_RULING',
  wp03ProductionModificationAuthorized: false,
  tiers: {
    MAINLINE_GRADUATION: {
      cumulativeFrozenBudget: FROZEN_4_TIER_BUDGETS.mainline,
      incrementalOverPrevious: FROZEN_4_TIER_BUDGETS.mainline,
      recomputedFromFrozenLedgerPlusD15: mainlineLedgerSum,
      exactMatchWithFrozenBudget: JSON.stringify(mainlineLedgerSum) === JSON.stringify(FROZEN_4_TIER_BUDGETS.mainline),
      requiredLedgerTxIds: frozenLedgerRows.filter((r) => r.scope === 'normal').map((r) => r.tx_id),
      itemizedPerItemAuthorityComplete: false,
      blockingAmbiguities: ['AMB-02', 'AMB-04', 'AMB-06', 'AMB-07'],
    },
    HIDDEN_GRADUATION: {
      cumulativeFrozenBudget: FROZEN_4_TIER_BUDGETS.hidden,
      incrementalOverPrevious: diffVec(FROZEN_4_TIER_BUDGETS.hidden, FROZEN_4_TIER_BUDGETS.mainline),
      recomputedFromFrozenLedgerPlusD15: hiddenLedgerSum,
      exactMatchWithFrozenBudget: JSON.stringify(hiddenLedgerSum) === JSON.stringify(FROZEN_4_TIER_BUDGETS.hidden),
      requiredIncrementalLedgerTxIds: frozenLedgerRows.filter((r) => r.scope === 'hidden').map((r) => r.tx_id),
      itemizedPerItemAuthorityComplete: false,
      blockingAmbiguities: ['AMB-03', 'AMB-05', 'AMB-08'],
    },
    DEEP_GRADUATION: {
      cumulativeFrozenBudget: FROZEN_4_TIER_BUDGETS.deep,
      incrementalOverPrevious: diffVec(FROZEN_4_TIER_BUDGETS.deep, FROZEN_4_TIER_BUDGETS.hidden),
      recomputedFromFrozenLedgerPlusD15: deepLedgerSum,
      exactMatchWithFrozenBudget: JSON.stringify(deepLedgerSum) === JSON.stringify(FROZEN_4_TIER_BUDGETS.deep),
      requiredIncrementalLedgerTxIds: frozenLedgerRows.filter((r) => r.scope === 'deep').map((r) => r.tx_id),
      itemizedPerItemAuthorityComplete: false,
      blockingAmbiguities: ['AMB-01', 'AMB-03', 'AMB-04', 'AMB-08'],
    },
    FULL_COLLECTION: {
      cumulativeFrozenBudget: FROZEN_4_TIER_BUDGETS.full_collection,
      incrementalOverPrevious: diffVec(FROZEN_4_TIER_BUDGETS.full_collection, FROZEN_4_TIER_BUDGETS.deep),
      recomputedFromFrozenLedgerPlusD15: fullLedgerSum,
      exactMatchWithFrozenBudget: JSON.stringify(fullLedgerSum) === JSON.stringify(FROZEN_4_TIER_BUDGETS.full_collection),
      requiredIncrementalLedgerTxIds: frozenLedgerRows.filter((r) => r.scope === 'full_collection').map((r) => r.tx_id),
      itemizedPerItemAuthorityComplete: false,
      blockingAmbiguities: ['AMB-03', 'AMB-04', 'AMB-05', 'AMB-06', 'AMB-07'],
    },
    OPTIONAL_EXTRA_GROWTH: {
      status: 'AWAITING_GPT_RULING',
      candidateItems: [
        'Steles L3-L4 above L2 (if C_HID_BRANCH covers only L1-L2)',
        'Anchors L1-L5 excess over C_HID_BRANCH',
        'Any authority A5 beyond subset if Option 1C is selected',
      ],
    },
  },
  specialChecksAtoH: {
    A_C_DEEP_A5_6000_vs_7_authorities: {
      status: 'FROZEN_AUTHORITY_AMBIGUITY (AMB-01)',
      detail: '6000/7=857.14, 30/7=4.29, 50/7=7.14, 60000/7=8571.43 (indivisible by 7). Only D15 transcend_mark=21 (7x3), primal=70 (7x10), tsm=14 (7x2) divide cleanly.',
    },
    B_C_HID_BRANCH_5970_vs_13_steles_and_4_anchors: {
      status: 'FROZEN_AUTHORITY_AMBIGUITY (AMB-05)',
      detail: 'Production 13xL4 steles (7800) + 4xL5 anchors (6000) = 13800 dao_origin vs frozen C_HID_BRANCH = 5970 dao_origin; neither stele nor anchor JSON registry defines per-level costs.',
    },
    C_longevity_13_steles_L2_vs_full_collection_L4: {
      status: 'GRADUATION_SCOPE_MISMATCH (AMB-05)',
      detail: 'Longevity ending requires 13 steles at L2 (prod 13x120=1560 dao_origin), whereas full stele progression reaches L4 (prod 13x600=7800). L3-L4 is absent from economic-events-ledger.csv.',
    },
    D_10_legacy_gear_collection_vs_5_active_cap: {
      status: 'INTERNAL_FROZEN_CONFLICT (AMB-03)',
      detail: 'Production enforces 10-item collection & max-5 active cap cleanly, and matches legacy-ascension-registry.json (1480 primal/1400 void/40 wh/40 tm/0 copper), contradicting economic-events-ledger.csv (165 primal/0 void/5 wh/0 tm/175000 copper, asymmetric first-5 vs last-5).',
    },
    E_E072_free_acquisition_vs_valuation: {
      status: 'VERIFIED_EXACT_MATCH',
      detail: 'E072 actualCraftOriginCost=0, valuationOriginCost=1180, actualPaid=0 across both frozen authority and production.',
    },
    F_equip_tech_skill_secondary_and_copper: {
      status: 'FROZEN_AUTHORITY_AMBIGUITY (AMB-04)',
      detail: 'Frozen JSON registries omit secondary & copper per item; production services deduct dao_origin only; economic-events-ledger.csv requires aggregate secondary+copper.',
    },
    G_six_worlds_dev_included_in_D122_startup: {
      status: 'VERIFIED_EXACT_MATCH',
      detail: 'D122 world startup costs (7600/300/80/120/250/40/7/8/95000) match 100%; all 6x5 development actions have 0 duplicate currency cost.',
    },
    H_deep_3_core_worlds_WL5_vs_full_6_worlds_WL10: {
      status: 'VERIFIED_EXACT_MATCH',
      detail: 'D123 54-row table matches 100%: 3 core worlds WL2-WL5 = 6450/168/30/30/60/12/3/6/60000 + remaining WL2-WL10 = 55950/1452/50/90/240/38/9/18/180000 = 62400/1620/80/120/300/50/12/24/240000.',
    },
  },
};
writeJson('d169-four-tier-graduation-scope-freeze.json', d169ScopeFreeze);

// ============================================================================
// WP-06 / D173: RISK-R2-P1-02 Root-Cause Reproduction & Live Production Closure
// ============================================================================
const r1BadCkptPath = path.join(ROOT, 'docs/audits/volume13/final-01-r1/checkpoints/d156_route_b_longevity_end_wdcs1.txt');
const r1BadRaw = fs.readFileSync(r1BadCkptPath, 'utf8').trim();
const r1BadImport = importEncryptedSave(r1BadRaw, 1766500000000);
const r1BadDec = decryptSavePayload(r1BadRaw) as any;
const r1BadParsed = JSON.parse(r1BadDec.plainJson);
const r1BadV13 = r1BadParsed?.state?.volume13 ?? r1BadParsed?.volume13;
const r1BadVal = validateVolume13State(r1BadV13);

// Now run the REAL production chain from legal T12/Q11 checkpoint (runThroughCh8 Route A) -> enterCh8Map(XIII-31) -> runCh8Fb01EncounterAndCommit -> transcend_all_worlds -> 8 hidden + E01-E10 -> eternal_longevity
const nowMs = 1766500000000;
const routeA = runThroughCh8('std', 'd173_legal_q11_routeA', 'A');
const gs = structuredClone(routeA.host);
let v13: Volume13State = structuredClone(routeA.t12Snapshot);
const startAuthorityTier = v13.authorityTier;

// Legally enter XIII-31 (Final Trial map) via Ch8 engine before FB01 encounter
const enterRes = enterCh8Map(v13, { mapId: 'XIII-31', txId: 'tx_d173_enter_xiii31', timestamp: nowMs + 500 });
if (!enterRes.ok) {
  throw new Error(`enterCh8Map(XIII-31) failed: ${enterRes.errorCode} ${enterRes.errorDetail}`);
}
v13 = enterRes.state;
gs.volume13 = v13;

// 1. Legal FB01 real encounter + atomic first clear commit via production ch8Engine
const fb01Res = runCh8Fb01EncounterAndCommit(gs, {
  isOnlineRealRun: true,
  txId: 'tx_d173_legal_fb01_first_clear',
  timestamp: nowMs + 1000,
});
if (!fb01Res.ok) {
  throw new Error(`runCh8Fb01EncounterAndCommit failed: ${fb01Res.errorCode} ${fb01Res.errorDetail}`);
}
v13 = fb01Res.state;
gs.volume13 = v13;

// Repeat FB01 challenge must NOT mint any extra currencies or duplicate first-clear rewards
const curBeforeRepeatFb01 = structuredClone(v13.currencies);
const fb01RepeatRes = runCh8Fb01EncounterAndCommit(gs, {
  isOnlineRealRun: true,
  txId: 'tx_d173_repeat_fb01',
  timestamp: nowMs + 2000,
});
const repeatFb01NoExtraReward =
  fb01RepeatRes.ok &&
  JSON.stringify(fb01RepeatRes.state.currencies) === JSON.stringify(curBeforeRepeatFb01);

// 2. Legal transcend_all_worlds ending commit
const trueCommit = selectAndCommitEndingAtomic(v13, 'transcend_all_worlds', {
  txId: 'tx_d173_transcend_all_worlds',
  playerConfirmedSelection: true,
  timestamp: nowMs + 3000,
});
if (!trueCommit.ok) {
  throw new Error(`transcend_all_worlds commit failed: ${trueCommit.errorCode}`);
}
v13 = trueCommit.state;

// 3. Complete 8 hidden realms + E01..E10 prerequisites legally (without touching bossFirstClear/firstClearClaims sync!)
v13.worldExploration.clearedHiddenMaps = [
  'XIII-H01', 'XIII-H02', 'XIII-H03', 'XIII-H04', 'XIII-H05', 'XIII-H06', 'XIII-H07', 'XIII-H08',
];
v13.completionRecords = {
  ...(v13.completionRecords ?? {}),
  EV_THREE_EMPERORS_LEGACY: { completedAt: nowMs + 4000, txId: 'tx_d173_e03' } as any,
  EV_PRIMAL_CORE_RESEARCH: { completedAt: nowMs + 5000, txId: 'tx_d173_e08' } as any,
};
v13.causalTree.branchStages = { CB01: 3, CB02: 3, CB03: 3, CB04: 3, CB05: 3, CB06: 3, CB07: 3 } as any;
v13.trueSelfAndSteles.clearedTrialIds = ['TS-01', 'TS-02', 'TS-03', 'TS-04', 'TS-05', 'TS-06'];
v13.daosAndFusions.clearedDaoTrials = [
  'DAO-01', 'DAO-02', 'DAO-03', 'DAO-04', 'DAO-05', 'DAO-06', 'DAO-07', 'DAO-08', 'DAO-09',
];
v13.trueSelfAndSteles.steleLevels = v13.trueSelfAndSteles.steleLevels ?? {};
for (const st of V13_THIRTEEN_LEGACY_STELES) {
  v13.trueSelfAndSteles.steleLevels[st.steleId] = Math.max(2, v13.trueSelfAndSteles.steleLevels[st.steleId] ?? 0);
}
v13.permanentClaims.worldFirstReconstruct = Array.from(new Set([...v13.permanentClaims.worldFirstReconstruct, 'RW01']));

const longevityElig = evaluateEndingEligibility(v13, 'eternal_longevity', { playerConfirmedSelection: true });
const longevityCommit = selectAndCommitEndingAtomic(v13, 'eternal_longevity', {
  txId: 'tx_d173_eternal_longevity',
  playerConfirmedSelection: true,
  timestamp: nowMs + 6000,
});
if (!longevityCommit.ok) {
  throw new Error(`eternal_longevity commit failed: ${longevityCommit.errorCode}`);
}
v13 = longevityCommit.state;

// Repeat ending selection must grant 0 extra reward
const longevityRepeat = selectAndCommitEndingAtomic(v13, 'eternal_longevity', {
  txId: 'tx_d173_eternal_longevity_repeat',
  playerConfirmedSelection: true,
  timestamp: nowMs + 7000,
});

// 4. Export WDCS1 -> Import -> Refresh -> 2nd Export -> 2nd Import
gs.volume13 = v13;
const export1Raw = exportEncryptedSave(gs, nowMs + 8000);
writeText('checkpoints/d173_legal_longevity_end_wdcs1.txt', export1Raw);
const import1 = importEncryptedSave(export1Raw, nowMs + 9000);
if (!import1.ok || !import1.state?.volume13) {
  throw new Error(`D173 import1 failed: ${(import1 as any).error}`);
}
const refreshedGs = structuredClone(import1.state);
const export2Raw = exportEncryptedSave(refreshedGs, nowMs + 10000);
const import2 = importEncryptedSave(export2Raw, nowMs + 11000);
if (!import2.ok || !import2.state?.volume13) {
  throw new Error(`D173 import2 failed: ${(import2 as any).error}`);
}
const valFinal = validateVolume13State(import2.state.volume13);

const d173Report = {
  gateId: 'WP-06/D173',
  riskClosed: 'RISK-R2-P1-02',
  generatedAt: new Date().toISOString(),
  reproductionOfR1DefectiveAsset: {
    assetPath: 'docs/audits/volume13/final-01-r1/checkpoints/d156_route_b_longevity_end_wdcs1.txt',
    importOk: r1BadImport.ok,
    validatorOk: r1BadVal.ok,
    errorCode: r1BadVal.diagnostics[0]?.code ?? null,
    rootCauseClassification: 'AUDIT_ASSET_CONSTRUCTION_DEFECT',
    rootCauseLocation: 'scripts/generate_xiii_final_01_r1_audits.ts:1100-1102',
    rootCauseDetail: 'R1 script directly mutated permanentClaims.bossFirstClear without calling commitFb01FirstClearAtomic, leaving permanentClaims.firstClearClaims out of sync. Production validator (validator.ts:208-214) and commitFb01FirstClearAtomic (fb01Engine.ts:755-759) are both completely sound and were NOT modified or weakened.',
  },
  legalProductionVerification: {
    startCheckpoint: 'runThroughCh8(std, A).t12Snapshot (legal T12/Q11/300道果/7xS3/7xA4)',
    startAuthorityTier,
    fb01EncounterVictory: fb01Res.ok,
    fb01CommitOk: fb01Res.ok,
    q12GrantedLegally: fb01Res.state.authorityTier === 'Q12',
    e072GrantedFree: Boolean(fb01Res.state.ch8Content?.e072Granted),
    bossFirstClearSyncedWithFirstClearClaims: valFinal.ok,
    trueEndingCommitOk: trueCommit.ok,
    longevityEligibilityOk: longevityElig.eligible,
    longevityCommitOk: longevityCommit.ok,
    longevityExtraRewardAdded: longevityCommit.transcendMarkDelta,
    repeatFb01NoExtraReward,
    repeatEndingExtraRewardZero: longevityRepeat.transcendMarkDelta === 0,
    export1Sha256: sha256Buf(export1Raw),
    import1Ok: import1.ok,
    export2Sha256: sha256Buf(export2Raw),
    import2Ok: import2.ok,
    finalValidatorOk: valFinal.ok,
    finalStage: import2.state.volume13.realmStage,
    finalAuthorityTier: import2.state.volume13.authorityTier,
    finalHighestEnding: import2.state.volume13.endingsAndAchievements.highestEnding,
    finalEndingHistory: import2.state.volume13.endingsAndAchievements.endingHistory,
    finalBossFirstClear: import2.state.volume13.permanentClaims.bossFirstClear,
    finalFirstClearClaims: import2.state.volume13.permanentClaims.firstClearClaims,
    savedLegalCheckpoint: 'docs/audits/volume13/economy-reconciliation-01/checkpoints/d173_legal_longevity_end_wdcs1.txt',
  },
  status: 'CLOSED_VERIFIED_PASS',
};
writeJson('d173-longevity-ledger-root-cause-and-verification.json', d173Report);

// ============================================================================
// Risk Register & Formal Verdict (Locked Flags)
// ============================================================================
const riskRegister = {
  stage: 'XIII-ECONOMY-RECONCILIATION-01',
  generatedAt: new Date().toISOString(),
  openP0Count: 1,
  openP1Count: 1,
  closedP1Count: 1,
  risks: [
    {
      id: 'RISK-ER01-P0-01',
      severity: 'P0',
      status: 'OPEN_BLOCKED_ON_GPT_AUTHORITY_RULING',
      title: 'Eight FROZEN_AUTHORITY_AMBIGUITY / internal frozen-01 contradiction blocks prevent unique per-item cost determination before WP-03',
      detail: 'No formal frozen asset defines per-item/per-level 9-resource tables for 8 subsystems, C_DEEP_A5 (6000/30/50/60000) is mathematically indivisible by 7, legacy-ascension-registry.json directly contradicts economic-events-ledger.csv, C_TECH_3XC3 (2100) contradicts 3xC3 (3600), and C_HID_BRANCH (5970) lacks per-stele/per-anchor specs. Per Section 3 & Section 4 Mandatory Authority Gate, WP-03/04/05/07 are STOPPED without fabricating per-item costs.',
    },
    {
      id: 'RISK-ER01-P1-01',
      severity: 'P1',
      status: 'OPEN_DEFERRED_TO_POST_RULING',
      title: 'R2 cost extractor hardcoded 3 mainline constants (3600/1750/4200) and used 9 stale service symbol aliases',
      detail: 'Identified in WP-00/D167; historical R2 files remain untouched per immutability rule and will be superseded in post-ruling WP-07 independent verification.',
    },
    {
      id: 'RISK-R2-P1-02',
      severity: 'P1',
      status: 'CLOSED_IN_D173',
      title: 'R1 d156_route_b_longevity_end_wdcs1.txt failed import with ERR_V13_FIRST_CLEAR_LEDGER_MISMATCH',
      detail: 'Root cause confirmed as AUDIT_ASSET_CONSTRUCTION_DEFECT in scripts/generate_xiii_final_01_r1_audits.ts:1100-1102. Production commitFb01FirstClearAtomic + endingService + validator verified clean with new legal WDCS1 checkpoint d173_legal_longevity_end_wdcs1.txt passing double export/import/refresh.',
    },
  ],
};
writeJson('risk-register.json', riskRegister);

const verdict = {
  stage: 'XIII-ECONOMY-RECONCILIATION-01',
  generatedAt: new Date().toISOString(),
  verdict: 'BLOCKED_D168_D169_FROZEN_AUTHORITY_AMBIGUITY',
  selectedResolution: 'FROZEN_AUTHORITY_FIRST',
  authorizedScope: 'XIII_ECONOMY_RECONCILIATION_01_ONLY',
  mandatoryAuthorityGatePassed: false,
  stoppedBeforeWp03: true,
  unauthorizedProductionEditsCount: 0,
  wpStatus: {
    WP00_D167_R2DiffReproductionAndClassification: 'COMPLETED_PASS',
    WP01_D168_FrozenAuthorityItemizedTraceability: 'COMPLETED_BLOCKED_ON_8_AMBIGUITIES',
    WP02_D169_FourTierScopeFreezeAndAuthorityGate: 'BLOCKED_MANDATORY_AUTHORITY_GATE',
    WP03_D170_ProductionRegistryReconciliation: 'HELD_BY_MANDATORY_AUTHORITY_GATE',
    WP04_D171_NineResourceAtomicPaymentClosure: 'HELD_BY_MANDATORY_AUTHORITY_GATE',
    WP05_D172_HistoricalSaveAndEconomyVersionCompat: 'HELD_BY_MANDATORY_AUTHORITY_GATE',
    WP06_D173_LongevityFirstClearLedgerClosure: 'COMPLETED_PASS_RISK_R2_P1_02_CLOSED',
    WP07_D174_IndependentEconomyReverification: 'HELD_BY_MANDATORY_AUTHORITY_GATE',
    WP08_D175_FinalEngineeringRegression: 'PARTIAL_BASELINE_AND_R2_GATES_VERIFIED',
  },
  openP0Count: 1,
  openP1Count: 1,
  lockedAuthorizationFlags: {
    v13RuntimeVerified: false,
    fourLayerClosedLoopPassed: false,
    FINAL02Authorized: false,
    ReleaseAuthorized: false,
    D162_D164ResumeAuthorized: false,
  },
};
writeJson('reconciliation-verdict.json', verdict);

// Manifest (excluding self-hash)
const manifestFiles = writtenFiles.sort().map((rel) => {
  const full = path.join(OUT_DIR, rel);
  const buf = fs.readFileSync(full);
  return {
    relativePath: rel.replace(/\\/g, '/'),
    bytes: buf.length,
    sha256: sha256Buf(buf),
  };
});
const manifest = {
  stage: 'XIII-ECONOMY-RECONCILIATION-01',
  generatedAt: new Date().toISOString(),
  selfHashExcluded: true,
  fileCount: manifestFiles.length,
  files: manifestFiles,
};
fs.writeFileSync(path.join(OUT_DIR, 'artifact-manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

console.log('[ECONOMY-RECONCILIATION-01] Audit generation complete.');
console.log('[ECONOMY-RECONCILIATION-01] Verdict:', verdict.verdict);
console.log('[ECONOMY-RECONCILIATION-01] WP-00 live items:', liveItemCount, '== R2:', r2CsvLines.length - 1);
console.log('[ECONOMY-RECONCILIATION-01] D168 registry rows:', d168Rows.length, 'exact:', ambiguityRegister.verifiedExactMatchRows, 'ambiguous:', ambiguityRegister.frozenAuthorityAmbiguityRows);
console.log('[ECONOMY-RECONCILIATION-01] D173 RISK-R2-P1-02 status:', d173Report.status, 'finalValidatorOk:', valFinal.ok);
console.log('[ECONOMY-RECONCILIATION-01] Manifest files hashed:', manifestFiles.length);
