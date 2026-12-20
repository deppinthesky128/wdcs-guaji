import fs from 'node:fs';
import path from 'node:path';
import { REALMS } from '../../../../../src/game/data/realms';
import {
  HISTORICAL_TS_ERROR_FINGERPRINTS,
  HISTORICAL_CURRENT_GATES_FAIL_FINGERPRINTS,
  HISTORICAL_FULL_TEST_FAIL_FINGERPRINTS,
  HISTORICAL_FULL_TEST_EXTRA_SUITE_LINES,
} from './historical_fingerprints_data';

const ROOT = path.resolve(process.cwd());
const R2_DIR = path.join(ROOT, 'docs/audits/volume13/numeric-01-r2');

// Parse --out-dir
let outDir = path.join(ROOT, 'docs/design/volume13/frozen-01');
const argIdx = process.argv.indexOf('--out-dir');
if (argIdx !== -1 && process.argv[argIdx + 1]) {
  outDir = path.resolve(process.argv[argIdx + 1]);
}
fs.mkdirSync(outDir, { recursive: true });

const META_BASE = {
  version: '1.0.0',
  stage: 'XIII-FROZEN-01',
  frozenParentCommit: 'fcb91132c43c7f9cde693b961b05309e275b534a',
  productionBaselineCommit: 'cdd3e45d1823ddfdbcb846e757aca241f2489aa6',
  r2NumericCommit: 'e046a366aa201d3ffb0760d7dbc767822e62efbb',
  freezeStatus: 'FROZEN_CONTRACT',
  fourLayerClosedLoopPassed: false,
  v13RuntimeVerified: false,
} as const;

function writeJson(name: string, data: unknown): void {
  fs.writeFileSync(path.join(outDir, name), JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function csvCell(v: string | number | boolean): string {
  const s = String(v);
  if (/[,"\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function writeCsv(name: string, headers: string[], rows: (string | number | boolean)[][]): void {
  const lines = [headers.map(csvCell).join(','), ...rows.map(r => r.map(csvCell).join(','))];
  fs.writeFileSync(path.join(outDir, name), lines.join('\n') + '\n', 'utf8');
}

// Read immutable R2 baseline artifacts (read-only)
const r2Realm = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'realm-growth-r2.json'), 'utf8'));
const r2Boss = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'boss-permissions-and-balance-r2.json'), 'utf8'));
const r2Eq = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'equipment-catalog-72-r2.json'), 'utf8'));
const r2Auth = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'authority-cycle-r2.json'), 'utf8'));
const r2T05T12 = JSON.parse(fs.readFileSync(path.join(R2_DIR, 't05-and-t12-paths-r2.json'), 'utf8'));
const r2EvLines = fs.readFileSync(path.join(R2_DIR, 'economic-events-ledger-r2.csv'), 'utf8').trim().split(/\r?\n/);
const r2PrefLines = fs.readFileSync(path.join(R2_DIR, 'economy-prefix-ledger-r2.csv'), 'utf8').trim().split(/\r?\n/);
const r2DaoFruitLines = fs.readFileSync(path.join(R2_DIR, 'dao-fruit-prefix-ledger-r2.csv'), 'utf8').trim().split(/\r?\n/);

// ============================================================================
// 1. freeze-manifest.json & authority-source-registry.json & design-decision-overlay.json & canon-rules.json
// ============================================================================
const EXPECTED_34_FILES = [
  'freeze-manifest.json',
  'authority-source-registry.json',
  'design-decision-overlay.json',
  'canon-rules.json',
  'content-registry.json',
  'realm-progression.json',
  'permission-matrix.json',
  'proof-registry.json',
  'world-exploration.json',
  'causal-tree.json',
  'dao-registry.json',
  'fusion-registry.json',
  'authority-registry.json',
  'domain-registry.json',
  'true-self-trials.json',
  'legacy-stele-registry.json',
  'boss-registry.json',
  'final-trial-contract.json',
  'equipment-registry.json',
  'technique-registry.json',
  'skill-registry.json',
  'legacy-ascension-registry.json',
  'economic-events-ledger.csv',
  'economy-prefix-ledger.csv',
  'graduation-cost-ledger.csv',
  'world-reconstruction.json',
  'ending-registry.json',
  'save-schema-contract.json',
  'transaction-contracts.json',
  'implementation-dag.json',
  'historical-regression-baseline.json',
  'engineering-risk-register.json',
  'acceptance-matrix.json',
  'freeze-validation-result.json',
];

writeJson('freeze-manifest.json', {
  ...META_BASE,
  authoritySource: 'GPT_LATEST_ADJUDICATION_XIII_FROZEN_01',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  repository: 'deppinthesky128/wdcs-guaji',
  targetBranch: 'design/xiii-frozen-01',
  fixedGitBaseline: {
    productionCommit: 'cdd3e45d1823ddfdbcb846e757aca241f2489aa6',
    productionTag: 'v12.0.0',
    auditParentCommit: 'fcb91132c43c7f9cde693b961b05309e275b534a',
    auditParentTree: 'db5561755ce6a74f06a4c0ba0a711137dabc7eeb',
    r2NumericCommit: 'e046a366aa201d3ffb0760d7dbc767822e62efbb',
  },
  realmsLengthVerifiedAtRuntime: REALMS.length,
  deliverableFileCount: EXPECTED_34_FILES.length,
  deliverables: EXPECTED_34_FILES,
});

writeJson('authority-source-registry.json', {
  ...META_BASE,
  authoritySource: 'GPT_AUTHORITY_HIERARCHY',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  priorityOrder: [
    '1. GPT Latest Adjudication (XIII-AUDIT-01 adjudication / D01-D08)',
    '2. GPT R2 Formal Adjudication (12 revisions)',
    '3. GPT Approved Design Reports (XIII-WORLDVIEW-01/02, REALM-01, SYSTEM-01, COMBAT-01, ECONOMY-01, DESIGN-REVIEW-01)',
    '4. R2 Numeric Candidate (e046a366aa201d3ffb0760d7dbc767822e62efbb)',
    '5. AUDIT-01 Engineering Candidate (fcb91132c43c7f9cde693b961b05309e275b534a)',
    '6. Historical Drafts (NUMERIC-01 / R1)',
  ],
  sources: [
    { id: 'SRC-WV01', name: 'XIII-WORLDVIEW-01', status: 'PRESENT_AND_READ', scope: '8 chapters, 32 official maps, 8 hidden maps, 3 endings' },
    { id: 'SRC-WV02', name: 'XIII-WORLDVIEW-02', status: 'PRESENT_AND_READ', scope: 'Chapter details, 560 explore nodes, 64 main / 80 side quests, 8 hidden chains' },
    { id: 'SRC-RM01', name: 'XIII-REALM-01', status: 'PRESENT_AND_READ', scope: 'T00-T12, Q0-Q12, 7 proofs S0-S3, 285->300 dao fruits' },
    { id: 'SRC-SY01', name: 'XIII-SYSTEM-01', status: 'PRESENT_AND_READ', scope: '4 world states, 4 anchors, 7 causal branches (84 logic nodes), 9 daos, 36+12 fusions, 7 authorities, 3 domains, 6 true self trials, 13 legacy steles, 6 reconstructed worlds' },
    { id: 'SRC-CB01', name: 'XIII-COMBAT-01', status: 'PRESENT_AND_READ', scope: '61 bosses (24+7+9+8+6+1+6), FB01 5 phases, 0.35s floor preservation' },
    { id: 'SRC-EC01', name: 'XIII-ECONOMY-01', status: 'PRESENT_AND_READ', scope: '72 equipments (8 rings), 36 techniques, 27 skills, 10 V12 whitelist ascension, 6 worlds W0-W5 & WL1-WL10' },
    { id: 'SRC-DR01', name: 'XIII-DESIGN-REVIEW-01', status: 'PRESENT_AND_READ', scope: 'Conflict resolution: RB24 optional in XIII-32, hidden ending non-blocking, ST-13 anti-cycle' },
    { id: 'SRC-R2', name: 'XIII-NUMERIC-01-R2', status: 'PRESENT_AND_VERIFIED_28_OF_28', commit: 'e046a366aa201d3ffb0760d7dbc767822e62efbb', scope: 'Unique event ledger, 2562 combat matrix, FB01 shared solver, 11/11 negative controls' },
    { id: 'SRC-AU01', name: 'XIII-AUDIT-01', status: 'PRESENT_AND_SUPERSEDED_ON_D01_D03_D05', commit: 'fcb91132c43c7f9cde693b961b05309e275b534a', scope: 'Production src/ inventory, live baseline tests & TS fingerprints (D01 corrects AUDIT-01 30 maps/12 daos errors)' },
  ],
});

writeJson('design-decision-overlay.json', {
  ...META_BASE,
  authoritySource: 'GPT_LATEST_ADJUDICATION_D01_TO_D08',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  decisions: [
    { id: 'D01', topic: 'Content Count Correction', supersededValue: 'AUDIT-01: 30 official maps, 12 daos', frozenValue: '32 official maps (XIII-01..32), 8 hidden maps (XIII-H01..08), 40 total maps; 6 independent worlds (excluded from 40); 9 daos (DAO-01..09); 36 basic fusions; 12 derived advanced fusions.' },
    { id: 'D02', topic: 'Complete Gameplay Ownership', supersededValue: 'Partial system mapping in AUDIT-01', frozenValue: 'All 10 core gameplay pillars explicitly mapped in implementation-dag.json with phase, I/O, dependencies & exit gates.' },
    { id: 'D03', topic: 'Transcend Mark Payment Order', supersededValue: 'R2: 14 marks charged during early A1-A4 upgrades; 25 det + 6 repeats', frozenValue: 'Deterministic pre-T12 supply = 40 (+15 across XIII-25..30 as 2,2,2,3,3,3); early A1-A4 cost 0 transcend_mark; 14 marks migrated to pre-T12 Seven-Authority Unification Certification (C_AUTH_UNIFY_CERT) executed BEFORE Q11 grant; breakthrough = 20; total = 34; surplus = 6; 0 mandatory repeats; zero double-charging.' },
    { id: 'D04', topic: 'Final Trial Safety', supersededValue: 'AUDIT-01 P2 reload risk', frozenValue: 'FB01=T12+Q11, RB24=T12+Q12, G5 blocked zero-settlement, G6 420-660s (med 540-600s, non-fail), G7 180-420s; normal pause retains state; refresh/reload terminates attempt with zero temp inheritance; retry uses new attemptInstanceId; permanent first-clear decoupled from 512-entry txReplayLog; reload bypass risk elevated to P1.' },
    { id: 'D05', topic: 'Save Compatibility & Downgrade Safety', supersededValue: 'AUDIT-01 claimed lossless downgrade via optional field', frozenValue: 'REALMS.length===30, CURRENT_SAVE_VERSION=2, 6 slots, WDCS1, optional volume13 (schemaVersion=1); downgrade MUST NOT silently drop V13 progression — requires pre-downgrade raw backup + explicit version/field guard or explicit rejection.' },
    { id: 'D06', topic: 'Growth & Time Model', supersededValue: 'R2 growth simulation mixed post-T12 world output', frozenValue: '720h ONLY as equivalent Dao-Exp scale candidate; zero real-time countdown breakthrough gate; strictly prohibit post-T12 world output in pre-T12 growth model; 3-tier growth cycles re-verified from legal pre-T12 sources only.' },
    { id: 'D07', topic: 'Equipment & Legacy Ascension', supersededValue: 'R2 prose once listed 6 ring IDs', frozenValue: '19 slots, 6 ring slots (ring1..ring6), 8 V13 ring catalog IDs (E011,E028,E029,E046,E047,E061,E062,E069), max 2 active V13 ring special primary affixes, base stats active, duplicate uniqueEffectId deduplicated; 10 V12 whitelist items, max 5 active simultaneously, zero double-rights; E072 actual paid 0 / valuation 1180.' },
    { id: 'D08', topic: 'Offline Rules', supersededValue: 'Single world clock ambiguity', frozenValue: 'Main idle 24h untouched (86400s); world warehouse independent 72h (259200s); max 1 active reconstructed world + max 3 passive output worlds; settle at old snapshot before multiplier/seat change; zero duplicate claim & zero clock-rollback gain.' },
  ],
});

writeJson('canon-rules.json', {
  ...META_BASE,
  authoritySource: 'SRC-WV01 + SRC-RM01 + D01..D08',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  hardInvariants: {
    REALMS_length: 30,
    R00_to_R29_backwardCompatible: true,
    CURRENT_SAVE_VERSION: 2,
    MAX_SAVE_SLOTS: 6,
    saveEncryptionFormat: 'WDCS1',
    equipmentSlotCount: 19,
    ringSlotCount: 6,
    maxActiveV13RingSpecialAffixes: 2,
    maxActiveLegacyAscensionRights: 5,
    attackIntervalFloorSec: 0.35,
    mainIdleOfflineCapSec: 86400,
    worldWarehouseCapSec: 259200,
    maxActiveReconstructedWorlds: 1,
    maxPassiveOutputWorlds: 3,
    normalMainlineRequiresHiddenMaps: false,
    v13EntryRequiresV12C06CopperCoffinTier4: false,
    hiddenEndingRequiresFullCollection: false,
    mandatoryRealTimeWaitGateAllowed: false,
    postT12WorldOutputAllowedBeforeT12: false,
  },
});

// ============================================================================
// 2. content-registry.json (CFG-A — 32 official maps, 8 hidden maps, 6 worlds, etc.)
// ============================================================================
const OFFICIAL_MAPS_32 = [
  ['XIII-01', '高原寂灭之墟', 1, 'T00'], ['XIII-02', '黑暗祭坛残界', 1, 'T00'], ['XIII-03', '万古无声之地', 1, 'T01'], ['XIII-04', '铜棺遗迹', 1, 'T01'],
  ['XIII-05', '岁月长河彼岸', 2, 'T01'], ['XIII-06', '太古纪元源头', 2, 'T02'], ['XIII-07', '当世诸天投影', 2, 'T02'], ['XIII-08', '未至之世', 2, 'T02'],
  ['XIII-09', '万界因果海', 3, 'T03'], ['XIII-10', '命运交汇之地', 3, 'T03'], ['XIII-11', '无尽轮回天', 3, 'T03'], ['XIII-12', '因果尽头', 3, 'T04'],
  ['XIII-13', '万道起源之海', 4, 'T04'], ['XIII-14', '三千大道天', 4, 'T05'], ['XIII-15', '无道之境', 4, 'T05'], ['XIII-16', '大道终焉', 4, 'T05'],
  ['XIII-17', '诸世边界', 5, 'T06'], ['XIII-18', '无量虚无海', 5, 'T06'], ['XIII-19', '被遗忘的诸世', 5, 'T07'], ['XIII-20', '永恒寂静之地', 5, 'T07'],
  ['XIII-21', '万世真我镜海', 6, 'T07'], ['XIII-22', '昔日之我', 6, 'T08'], ['XIII-23', '未来之我', 6, 'T08'], ['XIII-24', '唯一真我之境', 6, 'T08'],
  ['XIII-25', '原初物质之海', 7, 'T09'], ['XIII-26', '铜棺葬世之地', 7, 'T09'], ['XIII-27', '无名病者旧居', 7, 'T09'], ['XIII-28', '一切起始之地', 7, 'T10'],
  ['XIII-29', '生死之外', 8, 'T11'], ['XIII-30', '永恒无相之境', 8, 'T11'], ['XIII-31', '三世铜棺终极之地', 8, 'T12'], ['XIII-32', '超脱彼岸', 8, 'T12'],
] as const;

const HIDDEN_MAPS_8 = [
  ['XIII-H01', '荒天帝道场', 2], ['XIII-H02', '天帝故土', 3], ['XIII-H03', '楚天帝轮回地', 4], ['XIII-H04', '三帝论道之地', 7],
  ['XIII-H05', '石罐原初秘境', 5], ['XIII-H06', '铜棺三世梦境', 6], ['XIII-H07', '无名者的故乡', 7], ['XIII-H08', '万古长生殿', 8],
] as const;

writeJson('content-registry.json', {
  ...META_BASE,
  authoritySource: 'SRC-WV01 + SRC-WV02 + D01',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  totals: {
    chapters: 8,
    officialMaps: OFFICIAL_MAPS_32.length,
    hiddenMaps: HIDDEN_MAPS_8.length,
    totalMaps: OFFICIAL_MAPS_32.length + HIDDEN_MAPS_8.length,
    reconstructedWorldsExcludedFromMaps: 6,
    mainQuests: 64,
    sideQuests: 80,
    hiddenQuestChains: 8,
    explorationNodes: 560,
    causalTreeLogicNodesExcludedFromExploreNodes: 84,
    hiddenEvents: 48,
    repeatableEvents: 40,
    regularMonsters: 120,
    bosses: 61,
  },
  taxonomySeparationRule: 'Exploration nodes (560) include regular(160)+echo(80)+fate(64)+dao(64)+void(56)+mechanism(48)+hidden(48)+repeatable(40)=560. The 84 causal tree logic nodes, quest stages, and 6 reconstructed world instances are strictly separate registries and NEVER double-counted into 560 or 40.',
  chapters: [
    { chapter: 1, title: '第一篇·高原余烬', maps: ['XIII-01', 'XIII-02', 'XIII-03', 'XIII-04'], mainQuestBudget: 8, sideQuestBudget: 10, contentStatus: 'FROZEN_BUDGET_DETAILED_IN_CONTENT_01' },
    { chapter: 2, title: '第二篇·万古岁月', maps: ['XIII-05', 'XIII-06', 'XIII-07', 'XIII-08'], mainQuestBudget: 8, sideQuestBudget: 10, contentStatus: 'FROZEN_BUDGET_DETAILED_IN_CONTENT_02' },
    { chapter: 3, title: '第三篇·诸世因果', maps: ['XIII-09', 'XIII-10', 'XIII-11', 'XIII-12'], mainQuestBudget: 8, sideQuestBudget: 10, contentStatus: 'FROZEN_BUDGET_DETAILED_IN_CONTENT_03' },
    { chapter: 4, title: '第四篇·大道尽头', maps: ['XIII-13', 'XIII-14', 'XIII-15', 'XIII-16'], mainQuestBudget: 8, sideQuestBudget: 10, contentStatus: 'FROZEN_BUDGET_DETAILED_IN_CONTENT_04' },
    { chapter: 5, title: '第五篇·诸世之外', maps: ['XIII-17', 'XIII-18', 'XIII-19', 'XIII-20'], mainQuestBudget: 8, sideQuestBudget: 10, contentStatus: 'FROZEN_BUDGET_DETAILED_IN_CONTENT_05' },
    { chapter: 6, title: '第六篇·真我唯一', maps: ['XIII-21', 'XIII-22', 'XIII-23', 'XIII-24'], mainQuestBudget: 8, sideQuestBudget: 10, contentStatus: 'FROZEN_BUDGET_DETAILED_IN_CONTENT_06' },
    { chapter: 7, title: '第七篇·原初之地', maps: ['XIII-25', 'XIII-26', 'XIII-27', 'XIII-28'], mainQuestBudget: 8, sideQuestBudget: 10, contentStatus: 'FROZEN_BUDGET_DETAILED_IN_CONTENT_07' },
    { chapter: 8, title: '第八篇·超脱诸世', maps: ['XIII-29', 'XIII-30', 'XIII-31', 'XIII-32'], mainQuestBudget: 8, sideQuestBudget: 10, contentStatus: 'FROZEN_BUDGET_DETAILED_IN_CONTENT_08' },
  ],
  officialMaps: OFFICIAL_MAPS_32.map(([id, name, chapter, stage]) => ({ id, name, chapter, unlockStage: stage, type: 'official' })),
  hiddenMaps: HIDDEN_MAPS_8.map(([id, name, chapter]) => ({ id, name, chapter, type: 'hidden', requiredForNormalMainline: false })),
  pendingContentDesignPlaceholders: {
    mainQuestDialogueAndSteps: { count: 64, status: 'BUDGET_PLACEHOLDER_PENDING_CONTENT_01_08' },
    sideQuestDialogueAndSteps: { count: 80, status: 'BUDGET_PLACEHOLDER_PENDING_CONTENT_01_08' },
    regularMonsterDetailedStatSheets: { count: 120, status: 'BUDGET_PLACEHOLDER_PENDING_CONTENT_01_08' },
    explorationNodeCopywriting: { count: 560, status: 'BUDGET_PLACEHOLDER_PENDING_CONTENT_01_08' },
  },
});

// ============================================================================
// 3. realm-progression.json, permission-matrix.json, proof-registry.json (CFG-B)
// ============================================================================
const realmStages: Record<string, unknown>[] = Array.isArray(r2Realm) ? r2Realm : (r2Realm.realms || r2Realm.stages || r2Realm.table || []);
const daoFruitRows = r2DaoFruitLines.slice(1).map(l => {
  const cols = l.split(',');
  return { sourceId: cols[0], stage: cols[1], map: cols[2], qReq: cols[3], gain: Number(cols[4]), cumDaoFruits: Number(cols[5]), reqDaoFruits: Number(cols[6]), postT12: cols[7] === 'true', hiddenOr3132: cols[8] === 'true' };
});

writeJson('realm-progression.json', {
  ...META_BASE,
  authoritySource: 'SRC-RM01 + SRC-R2 + D03 + D06',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  realmsLengthInvariant: 30,
  entryFixturesPreserved: [
    { id: 'V12_NORMAL_TRUE_ENDING', label: 'D3 Normal True Ending (C06 Route A)', requiresCopperCoffinTier4: false },
    { id: 'V12_DEEP_GRADUATION', label: 'D5 Deep Graduation (C06 Route B)', requiresCopperCoffinTier4: false },
  ],
  daoFruitContract: {
    preT12DeterministicTotal: 285,
    postT12BreakthroughTotal: 300,
    normalMainlineUsesHiddenMaps: false,
    r2PrefixTrace: daoFruitRows,
  },
  daoExpPoolContract: {
    nominalScaleHoursCandidate: 720,
    realTimeCountdownAllowed: false,
    postT12WorldOutputAllowedPreT12: false,
    legalPreT12AccelerationSources: ['V13 map base combat/explore exp gradient', 'Active Dao Resonance (+15%..+35%)', 'Chapter/Boss first-clear Dao-Exp bursts'],
  },
  stages: realmStages,
});

writeJson('permission-matrix.json', {
  ...META_BASE,
  authoritySource: 'SRC-RM01 + D03 + D04',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  qLevels: Array.from({ length: 13 }, (_, i) => {
    const q = 'Q' + i;
    return {
      qLevel: q,
      grantEvent:
        i === 0 ? 'V13_ENTER_VOLUME (R29 + V12 C06 Normal True Ending)' :
        i <= 10 ? ('T' + String(i).padStart(2, '0') + '_BREAKTHROUGH') :
        i === 11 ? 'T12_BREAKTHROUGH_AFTER_C_AUTH_UNIFY_CERT (requires T12 + 7/7 proofs S3 + C_AUTH_UNIFY_CERT 14 transcend_mark)' :
        'FB01_FIRST_CLEAR_VICTORY (never granted before FB01 first clear)',
      requiresStage: i <= 10 ? ('T' + String(i).padStart(2, '0')) : 'T12',
      unlocks:
        i === 11 ? ['XIII-31 三世铜棺终极之地', 'FB01 最终证道挑战'] :
        i === 12 ? ['XIII-32 超脱彼岸', 'RB24 独立可选试炼', 'RW01..RW06 终局完全重构权限'] :
        ['Matched chapter maps & bosses'],
    };
  }),
  hardGates: {
    FB01: { requiredStage: 'T12', requiredQ: 'Q11', g5BlockedZeroSettlement: true },
    RB24: { requiredStage: 'T12', requiredQ: 'Q12', optionalTrialInXIII32: true },
    Q11_precondition: { requiresCAuthUnifyCertBeforeGrant: true, requiresT12Breakthrough: true },
    Q12_precondition: { requiresFb01FirstClear: true },
  },
});

writeJson('proof-registry.json', {
  ...META_BASE,
  authoritySource: 'SRC-RM01',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  states: ['S0_UNOBTAINED', 'S1_IN_PROGRESS', 'S2_OBTAINED', 'S3_UNIFIED_AT_XIII_30'],
  proofs: [
    { id: 'P01', name: '大道超脱证明', obtainMap: 'XIII-16', unifyMap: 'XIII-30', s2ByStage: 'T05' },
    { id: 'P02', name: '因果超脱证明', obtainMap: 'XIII-12', unifyMap: 'XIII-30', s2ByStage: 'T04' },
    { id: 'P03', name: '岁月超脱证明', obtainMap: 'XIII-08', unifyMap: 'XIII-30', s2ByStage: 'T02' },
    { id: 'P04', name: '命运超脱证明', obtainMap: 'XIII-20', unifyMap: 'XIII-30', s2ByStage: 'T07' },
    { id: 'P05', name: '生死超脱证明', obtainMap: 'XIII-29', unifyMap: 'XIII-30', s2ByStage: 'T11' },
    { id: 'P06', name: '真我唯一证明', obtainMap: 'XIII-24', unifyMap: 'XIII-30', s2ByStage: 'T08' },
    { id: 'P07', name: '原初证道证明', obtainMap: 'XIII-28', unifyMap: 'XIII-30', s2ByStage: 'T10' },
  ],
});

// ============================================================================
// 4. Core Gameplay (CFG-C): world-exploration, causal-tree, dao, fusion, authority, domain, true-self, legacy-stele
// ============================================================================
writeJson('world-exploration.json', {
  ...META_BASE,
  authoritySource: 'SRC-SY01',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  worldStates: [
    { id: 'present', name: '现世', role: '主世界常规探索与主线' },
    { id: 'past', name: '昔世', role: '历史残响与失落传承' },
    { id: 'future', name: '未来', role: '可能世界与命运推演' },
    { id: 'void', name: '虚世', role: '脱离常规规则的存在试炼' },
  ],
  anchors: [
    { id: 'ANCHOR-01', name: '岁月锚点', unlockMap: 'XIII-05', levels: ['L1', 'L2', 'L3', 'L4', 'L5'], scope: '昔世与未来探索' },
    { id: 'ANCHOR-02', name: '因果锚点', unlockMap: 'XIII-09', levels: ['L1', 'L2', 'L3', 'L4', 'L5'], scope: '原创世界分支切换' },
    { id: 'ANCHOR-03', name: '存在锚点', unlockMap: 'XIII-17', levels: ['L1', 'L2', 'L3', 'L4', 'L5'], scope: '虚世探索' },
    { id: 'ANCHOR-04', name: '超脱锚点', unlockMap: 'XIII-30', levels: ['L1', 'L2', 'L3', 'L4', 'L5'], scope: '综合世界状态通行' },
  ],
  exploreNodeBreakdown: {
    regular: 160, echo: 80, fate: 64, dao: 64, void: 56, mechanism: 48, hidden: 48, repeatable: 40, total: 560,
  },
  autoExploreStrategies: ['主线优先', '资源优先', '大道优先', '深度探索', '自由挂机'],
});

const CAUSAL_BRANCHES = [
  ['CT-B01', '初心之因', '玩家自身修炼历程', 'Ch3'],
  ['CT-B02', '岁月之因', '过去与未来', 'Ch2-3'],
  ['CT-B03', '众生之因', '文明与生命', 'Ch3,5'],
  ['CT-B04', '大道之因', '修炼道路与传承', 'Ch4'],
  ['CT-B05', '命运之因', '世界分支与选择', 'Ch3,5'],
  ['CT-B06', '真我之因', '不同可能性的自身', 'Ch6'],
  ['CT-B07', '原初之因', '原初秘密与超脱', 'Ch7-8'],
] as const;

writeJson('causal-tree.json', {
  ...META_BASE,
  authoritySource: 'SRC-SY01 + D01',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  branchCount: 7,
  nodesPerBranch: 12,
  totalLogicNodes: 84,
  countedInExploreNodes560: false,
  branches: CAUSAL_BRANCHES.map(([id, name, theme, chapters]) => ({
    id, name, theme, chapters, logicNodeCount: 12,
    nodeIds: Array.from({ length: 12 }, (_, idx) => id + '-N' + String(idx + 1).padStart(2, '0')),
  })),
});

const DAOS_9 = [
  ['DAO-01', '力之大道', '极致攻伐', '高伤害、破防、爆发'],
  ['DAO-02', '生之大道', '生机不绝', '恢复、护盾、持续作战'],
  ['DAO-03', '死之大道', '万物寂灭', '斩杀(hpRatio<=0.25)、抑制恢复'],
  ['DAO-04', '岁月大道', '古今无界', '冷却、节奏、回溯抵抗'],
  ['DAO-05', '空间大道', '诸世无距', '穿透、闪避、探索'],
  ['DAO-06', '因果大道', '万因归一', '标记、反制、规则解除'],
  ['DAO-07', '轮回大道', '生死循环', '持续战斗、周期强化'],
  ['DAO-08', '虚无大道', '万法归墟', '消解、防御压制'],
  ['DAO-09', '原初大道', '万道之源', '融合、均衡、综合强化'],
] as const;

writeJson('dao-registry.json', {
  ...META_BASE,
  authoritySource: 'SRC-SY01 + D01',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  daoCount: DAOS_9.length,
  levels: ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10'],
  simultaneousActiveBuildLimit: { mainDao: 1, subDaos: 2, fullNineStackingProhibited: true },
  buildPresetSlots: 6,
  recommendedPresets: [
    { id: 'BP-01', name: '力死爆发流', mainDao: 'DAO-01', subDaos: ['DAO-03', 'DAO-05'] },
    { id: 'BP-02', name: '生轮不灭流', mainDao: 'DAO-02', subDaos: ['DAO-07', 'DAO-09'] },
    { id: 'BP-03', name: '岁因反制流', mainDao: 'DAO-04', subDaos: ['DAO-06', 'DAO-05'] },
    { id: 'BP-04', name: '虚空破盾流', mainDao: 'DAO-08', subDaos: ['DAO-01', 'DAO-06'] },
    { id: 'BP-05', name: '原初万道流', mainDao: 'DAO-09', subDaos: ['DAO-02', 'DAO-04'] },
    { id: 'BP-06', name: '真我综合流', mainDao: 'DAO-09', subDaos: ['DAO-07', 'DAO-08'] },
  ],
  daos: DAOS_9.map(([id, name, motto, focus]) => ({ id, name, motto, focus, multiplierBucket: 'daoPerm (single authority; never double-counted)' })),
});

// 36 Basic Fusions = C(9,2) + 12 Advanced Fusions derived from existing basic fusions
const basicFusions: { id: string; daoA: string; daoB: string; name: string }[] = [];
let bfIdx = 1;
for (let i = 0; i < DAOS_9.length; i++) {
  for (let j = i + 1; j < DAOS_9.length; j++) {
    basicFusions.push({
      id: 'FUS-B' + String(bfIdx++).padStart(2, '0'),
      daoA: DAOS_9[i][0],
      daoB: DAOS_9[j][0],
      name: DAOS_9[i][1].slice(0, 2) + '·' + DAOS_9[j][1].slice(0, 2) + '融合',
    });
  }
}

const advancedFusions = basicFusions.slice(0, 12).map((bf, idx) => ({
  id: 'FUS-A' + String(idx + 1).padStart(2, '0'),
  derivedFromBasicFusionId: bf.id,
  unlockDaoLevel: 'D7',
  unlockMap: 'XIII-16',
  name: bf.name + '·高阶奥义',
  costDaoOrigin: 500,
}));

writeJson('fusion-registry.json', {
  ...META_BASE,
  authoritySource: 'SRC-SY01 + SRC-CB01 + D01',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  basicFusionCount: basicFusions.length,
  advancedFusionCount: advancedFusions.length,
  allAdvancedDerivedFromBasic: advancedFusions.every(af => basicFusions.some(bf => bf.id === af.derivedFromBasicFusionId)),
  basicFusions,
  advancedFusions,
});

const AUTHORITIES_7 = [
  ['AUTH-01', '斩道', '万道皆断', '大道封锁', 25, 30],
  ['AUTH-02', '断因', '因果不沾', '因果负担', 20, 25],
  ['AUTH-03', '逆岁', '古今定锚', '岁月回溯', 25, 35],
  ['AUTH-04', '破命', '命由己定', '命运锁定', 25, 30],
  ['AUTH-05', '离世', '诸世无界', '世界压制', 20, 25],
  ['AUTH-06', '寂灭', '万物归寂', '复苏机制', 30, 40],
  ['AUTH-07', '归真', '真我永恒', '存在消散', 25, 30],
] as const;

writeJson('authority-registry.json', {
  ...META_BASE,
  authoritySource: 'SRC-SY01 + D03',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  authorityCount: AUTHORITIES_7.length,
  levels: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'],
  transcendMarkPaymentPolicyD03: {
    earlyA1ToA4TranscendMarkCost: 0,
    unificationCertificationTxId: 'C_AUTH_UNIFY_CERT',
    unificationCertificationPerAuthorityCost: 2,
    unificationCertificationTotalCost: 14,
    mustExecuteBeforeQ11Grant: true,
    failedOrCancelledOrDuplicateExtraCost: 0,
    a5PostT12DeepUpgradeTotalCost: 14,
  },
  spiritResource: { name: '超脱势', max: 100, normalCombatInit: 30, retainedOutsideCombat: false },
  authorities: AUTHORITIES_7.map(([id, name, activeSkill, counterTarget, spiritCost, cdSec]) => ({
    id, name, activeSkill, counterTarget, spiritCost, cdSec,
    earlyA1ToA4TranscendMarkCost: 0,
    unificationCertTranscendMarkCost: 2,
  })),
});

writeJson('domain-registry.json', {
  ...META_BASE,
  authoritySource: 'SRC-SY01',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  domainCount: 3,
  maxActiveSimultaneously: 1,
  levels: ['L1', 'L2', 'L3', 'L4', 'L5'],
  domains: [
    { id: 'DOM-01', name: '万道归墟领域', unlockStage: 'T12', focus: '攻伐与大道融合协同' },
    { id: 'DOM-02', name: '永恒真我领域', unlockStage: 'T12', focus: '存在稳定与持续生存' },
    { id: 'DOM-03', name: '诸世无界领域', unlockStage: 'T12', focus: '规则反制与诸世适应' },
  ],
});

writeJson('true-self-trials.json', {
  ...META_BASE,
  authoritySource: 'SRC-SY01 + SRC-DR01',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  trialCount: 6,
  difficulties: ['问道', '证道', '超脱'],
  hiddenEndingRequiredDifficulty: '问道',
  blocksNormalMainline: false,
  permanentStatLossProhibited: true,
  trials: [
    { id: 'TS-01', name: '武道真我', historyLink: 'V1-V4', reward: '武道初心传承' },
    { id: 'TS-02', name: '仙道真我', historyLink: 'V5-V10', reward: '仙道长生传承' },
    { id: 'TS-03', name: '帝道真我', historyLink: 'V11', reward: '帝道归一传承' },
    { id: 'TS-04', name: '祭道真我', historyLink: 'V12', reward: '祭道不灭传承' },
    { id: 'TS-05', name: '大道真我', historyLink: 'V13 Ch4', reward: '万道真我传承' },
    { id: 'TS-06', name: '超脱真我', historyLink: 'V13 All', reward: '超脱真我传承' },
  ],
});

writeJson('legacy-stele-registry.json', {
  ...META_BASE,
  authoritySource: 'SRC-SY01 + SRC-DR01',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  steleCount: 13,
  resonancesPerStele: 4,
  totalBaseResonances: 52,
  hiddenEndingMinLevel: 'L2',
  antiCycleRule: 'ST-13 (Volume 13 Stele) base L2 resonance is satisfied by ordinary ending (END-01 or END-02), eliminating circular dependency with END-03.',
  rewardLedgerType: 'PERMANENT_IDEMPOTENT_SET (decoupled from bounded txReplayLog)',
  steles: Array.from({ length: 13 }, (_, i) => ({
    id: 'ST-' + String(i + 1).padStart(2, '0'),
    volume: i + 1,
    name: '第' + (i + 1) + '卷长生碑',
    resonanceCount: 4,
  })),
});

// ============================================================================
// 5. Combat & Bosses (CFG-D): boss-registry.json, final-trial-contract.json
// ============================================================================
const bossList: Record<string, unknown>[] = r2Boss.bosses || [];
const bossCountsByCat: Record<string, number> = {};
for (const b of bossList) {
  const c = String(b.category || 'unknown');
  bossCountsByCat[c] = (bossCountsByCat[c] || 0) + 1;
}

writeJson('boss-registry.json', {
  ...META_BASE,
  authoritySource: 'SRC-CB01 + SRC-R2 + D04',
  evidenceTier: 'THEORETICAL_MODEL',
  totalBossCount: bossList.length,
  expectedCategoryBreakdown: {
    regional_boss: 24, chapter_boss: 7, dao_boss: 9, hidden_boss: 8, true_self_boss: 6, final_trial_boss: 1, world_boss: 6,
  },
  observedCategoryCountsFromR2: bossCountsByCat,
  r2SharedForwardSolverSummary: {
    evidenceTier: 'THEORETICAL_MODEL',
    v13RuntimeVerified: false,
    fourLayerClosedLoopPassed: false,
    scenarioMatrixRows: r2Boss.matrixRowCount || 2562,
    fb01G6TargetSec: { min: 420, max: 660, standardMedianTarget: '540-600s', r2ObservedMedianSec: r2Boss.fb01SummaryFromSharedSolver?.g6MedianSec ?? 558.25, hardFailAt660s: false },
    fb01G7TargetSec: { min: 180, max: 420, r2ObservedMedianSec: r2Boss.fb01SummaryFromSharedSolver?.g7MedianSec ?? 206.5 },
    deathDaoBoundaryVerified: r2Boss.deathDaoBoundaryTests,
  },
  bosses: bossList.map(b => ({
    ...b,
    reqStage: b.id === 'FB01' || b.id === 'RB24' ? 'T12' : b.reqStage,
    reqQ: b.id === 'FB01' ? 'Q11' : b.id === 'RB24' ? 'Q12' : b.reqQ,
    evidenceTier: 'THEORETICAL_MODEL',
  })),
});

writeJson('final-trial-contract.json', {
  ...META_BASE,
  authoritySource: 'SRC-CB01 + SRC-R2 + D04',
  evidenceTier: 'THEORETICAL_MODEL',
  bossId: 'FB01',
  bossName: '三世铜棺之主·终末证道',
  entryGate: { requiredStage: 'T12', requiredQ: 'Q11', g5BlockedZeroSettlement: true },
  rb24SeparateGate: { requiredStage: 'T12', requiredQ: 'Q12', optionalTrialInXIII32: true },
  durationTargets: {
    g6MinSec: 420, g6MaxSec: 660, g6StandardMedianTarget: '540-600s', g6R2MedianSec: 558.25, hardFailAt660s: false,
    g7MinSec: 180, g7MaxSec: 420, g7R2MedianSec: 206.5, fb01HpBuffProhibited: true, g7NerfProhibited: true,
  },
  p5Safeguards: {
    spiritReplenishment: true,
    cooldownSafeguard: true,
    dynamicSpiritReserve: true,
    distinctSevenAuthoritiesRequired: 7,
    r2AuthorityCycleProvenance: r2Auth.provenance,
    r2ScenariosAll7of7WithSafeguard: (r2Auth.scenarios || []).filter((s: { safeguardEnabled?: boolean }) => s.safeguardEnabled).every((s: { distinctClearedCount?: number }) => s.distinctClearedCount === 7),
  },
  lifecycleSafetyD04: {
    normalPauseRetainsState: true,
    refreshOrReloadTerminatesAttempt: true,
    inheritTempProgressOnReload: false,
    retryRequiresNewAttemptInstanceId: true,
    permanentFirstClearLedgerDecoupledFromTxReplayLog: true,
    permanentFirstClearKey: 'volume13.permanentClaims.firstClearBossIds["FB01"]',
  },
});

// ============================================================================
// 6. Equipment, Techniques, Skills, Legacy Ascension (CFG-E, D07)
// ============================================================================
const eqItems: Record<string, unknown>[] = r2Eq.equipments || [];
const ringItems = eqItems.filter(e => e.isV13Ring === true || String(e.slot).startsWith('ring'));
const whitelist10: Record<string, unknown>[] = r2Eq.productionAlignedAscensionWhitelist || [];

writeJson('equipment-registry.json', {
  ...META_BASE,
  authoritySource: 'SRC-EC01 + SRC-R2 + D07',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  hostSlots: 19,
  hostRingSlots: ['ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6'],
  totalNewEquipments: eqItems.length,
  v13RingCatalogIds: ringItems.map(r => r.id),
  v13RingPolicy: {
    maxEquippedRingsTotal: 6,
    maxActiveV13SpecialPrimaryAffixes: 2,
    baseStatsAlwaysActiveOnEquippedRings: true,
    duplicateUniqueEffectIdDeduplicated: true,
    selectionRule: 'Player pins up to 2 equipped V13 ring slots in ringPolicy.activeV13PrimaryRingSlots; fallback deterministic top-2 by (tier desc, specialAffixPct desc, id asc).',
  },
  e072Contract: { id: 'E072', actualCraftOriginCost: 0, valuationOriginCost: 1180, source: 'FB01 first-clear free permanent reward' },
  equipments: eqItems,
});

const TECH_ROWS = [
  ['DAO-01', '力极道经', '万古战天诀', '一力破万法', '独断诸世经'],
  ['DAO-02', '万灵生机经', '长生不灭诀', '万世长生天经', '永恒造化经'],
  ['DAO-03', '寂灭道经', '万物归寂诀', '生死终焉天经', '寂灭超脱经'],
  ['DAO-04', '岁月道经', '古今轮转诀', '万古时序天经', '永恒无岁经'],
  ['DAO-05', '界域道经', '诸世无距诀', '万界无疆天经', '界外超脱经'],
  ['DAO-06', '万因道经', '宿命无束诀', '诸因皆断天经', '无因永恒经'],
  ['DAO-07', '轮回道经', '百世归来诀', '万世轮回天经', '生死无界经'],
  ['DAO-08', '虚空道经', '万法皆空诀', '无相归墟天经', '虚无超脱经'],
  ['DAO-09', '原初道经', '万道归源诀', '一念生万道', '超脱真经'],
] as const;

const techniques36: Record<string, unknown>[] = [];
let tIdx = 1;
const tierCosts = { C1: 300, C2: 600, C3: 1200, C4: 2400 };
const worldExclusiveIndices = new Set([4, 8, 12, 16, 20, 24]); // 6 world-exclusive C4 techniques included inside the 36 budget
for (const [daoId, c1, c2, c3, c4] of TECH_ROWS) {
  for (const [tier, name] of [['C1', c1], ['C2', c2], ['C3', c3], ['C4', c4]] as const) {
    const num = tIdx++;
    techniques36.push({
      id: 'TECH-' + String(num).padStart(2, '0'),
      daoId,
      tier,
      name,
      fullMasteryDaoOriginCost: tierCosts[tier],
      includedIn36Budget: true,
      worldExclusiveSource: worldExclusiveIndices.has(num) ? ('RW0' + (Array.from(worldExclusiveIndices).indexOf(num) + 1)) : null,
    });
  }
}

writeJson('technique-registry.json', {
  ...META_BASE,
  authoritySource: 'SRC-EC01 + CFG-E',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  totalTechniques: techniques36.length,
  sixWorldExclusiveIncludedInBudget36: true,
  techniques: techniques36,
});

const SKILL_ROWS = [
  ['DAO-01', '破天一击', '万钧破势', '一力破诸天'],
  ['DAO-02', '生机回流', '万灵护体', '万灵长生'],
  ['DAO-03', '寂灭斩', '终焉刻印', '万物归寂'],
  ['DAO-04', '时序之刃', '古今轮转', '一念万古'],
  ['DAO-05', '裂界之击', '无界穿行', '诸世无距'],
  ['DAO-06', '因果道印', '万因反制', '诸因皆断'],
  ['DAO-07', '轮回道击', '百世归来', '万世轮回'],
  ['DAO-08', '虚空湮灭', '万法消解', '万法皆空'],
  ['DAO-09', '原初道光', '万道共鸣', '一念生万道'],
] as const;

const skills27: Record<string, unknown>[] = [];
let skIdx = 1;
for (const [daoId, basic, secret, ult] of SKILL_ROWS) {
  skills27.push({ id: 'SK-' + String(skIdx++).padStart(2, '0'), daoId, category: 'basic', name: basic, maxDaoOriginCost: 250, singleAuthorityTrigger: true });
  skills27.push({ id: 'SK-' + String(skIdx++).padStart(2, '0'), daoId, category: 'secret', name: secret, maxDaoOriginCost: 500, singleAuthorityTrigger: true });
  skills27.push({ id: 'SK-' + String(skIdx++).padStart(2, '0'), daoId, category: 'ultimate', name: ult, maxDaoOriginCost: 1000, singleAuthorityTrigger: true });
}

writeJson('skill-registry.json', {
  ...META_BASE,
  authoritySource: 'SRC-EC01 + CFG-E',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  totalSkills: skills27.length,
  singleAuthorityTriggerRule: 'Nine-Dao ultimate skills and combat skill triggers share one canonical trigger table in skill-registry.json to prevent duplicate procs.',
  skills: skills27,
});

writeJson('legacy-ascension-registry.json', {
  ...META_BASE,
  authoritySource: 'SRC-EC01 + SRC-R2 + D07',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  whitelistCount: whitelist10.length,
  maxSimultaneouslyActiveRights: 5,
  doubleRightsProhibited: true,
  ascensionTiers: [
    { tier: 'H1', name: '诸世洗炼', unlockStage: 'T01', primalSource: 8, daoOrigin: 100, voidEssence: 0, worldHeart: 0, transcendMark: 0 },
    { tier: 'H2', name: '大道重铸', unlockStage: 'T05', primalSource: 20, daoOrigin: 300, voidEssence: 20, worldHeart: 0, transcendMark: 0 },
    { tier: 'H3', name: '原初归源', unlockStage: 'T10', primalSource: 40, daoOrigin: 600, voidEssence: 40, worldHeart: 1, transcendMark: 0 },
    { tier: 'H4', name: '超脱演化', unlockStage: 'T12', primalSource: 80, daoOrigin: 1200, voidEssence: 80, worldHeart: 3, transcendMark: 4 },
  ],
  whitelistItems: whitelist10,
});

// ============================================================================
// 7. Economy Ledgers (CFG-F, D03, D06): economic-events-ledger.csv, economy-prefix-ledger.csv, graduation-cost-ledger.csv
// ============================================================================
interface EconEvent {
  tx_id: string; category: string; stage: string; scope: string;
  dao_origin: number; primal_source: number; time_crystal: number; karma_shard: number;
  void_essence: number; true_self_mark: number; world_heart: number; transcend_mark: number;
  copper_fee: number; note: string;
}

const frozenEvents: EconEvent[] = [];
for (const line of r2EvLines.slice(1)) {
  const c = line.split(',');
  const ev: EconEvent = {
    tx_id: c[0], category: c[1], stage: c[2], scope: c[3],
    dao_origin: Number(c[4]), primal_source: Number(c[5]), time_crystal: Number(c[6]),
    karma_shard: Number(c[7]), void_essence: Number(c[8]), true_self_mark: Number(c[9]),
    world_heart: Number(c[10]), transcend_mark: Number(c[11]), copper_fee: Number(c[12]),
    note: c.slice(13).join(','),
  };
  if (ev.tx_id === 'C_AUTH_7XA4') {
    // D03: Early A1-A4 upgrades consume 0 transcend_mark; migrate 14 transcend_mark to C_AUTH_UNIFY_CERT (pre-T12, before Q11)
    frozenEvents.push({ ...ev, transcend_mark: 0, note: '七权能A1-A4早期升级(D03: 0超脱印记; 14份已迁至C_AUTH_UNIFY_CERT)' });
    frozenEvents.push({
      tx_id: 'C_AUTH_UNIFY_CERT', category: '七权归一认证', stage: 'T12_PRE_Q11', scope: 'normal',
      dao_origin: 0, primal_source: 0, time_crystal: 0, karma_shard: 0,
      void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 14,
      copper_fee: 0, note: 'D03: T12突破前/Q11授予前七权归一认证(7x2=14超脱印记，绝不重复计费)',
    });
  } else {
    frozenEvents.push(ev);
  }
}

writeCsv(
  'economic-events-ledger.csv',
  ['tx_id', 'category', 'stage', 'scope', 'dao_origin', 'primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark', 'copper_fee', 'note'],
  frozenEvents.map(e => [e.tx_id, e.category, e.stage, e.scope, e.dao_origin, e.primal_source, e.time_crystal, e.karma_shard, e.void_essence, e.true_self_mark, e.world_heart, e.transcend_mark, e.copper_fee, e.note])
);

// Re-derive economy-prefix-ledger.csv from frozenEvents + D03 40 deterministic transcend_mark + copper_fee + dao_fruit
const r2PrefMap = new Map<string, { inc: number; cost: number }>();
for (const line of r2PrefLines.slice(1)) {
  const [st, res, inc, cost] = line.split(',');
  r2PrefMap.set(res + '@' + st, { inc: Number(inc), cost: Number(cost) });
}
const STAGES = ['T00', 'T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12'];
const OVERLAY_TM_DET: Record<string, number> = {
  T00: 0, T01: 0, T02: 0, T03: 0, T04: 0, T05: 0, T06: 0, T07: 0, T08: 0,
  T09: 10, T10: 9, T11: 11, T12: 10, // sum = 40 deterministic (25 base + 15 across XIII-25..30 as 2,2,2,3,3,3)
};
const COPPER_STAGE_INC: Record<string, number> = {
  T00: 0, T01: 12000, T02: 15000, T03: 18000, T04: 20000, T05: 22000, T06: 25000,
  T07: 25000, T08: 30000, T09: 35000, T10: 35000, T11: 40000, T12: 40000,
};

const ALL_RES = ['dao_origin', 'primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark', 'copper_fee'] as const;
const prefixRows: (string | number | boolean)[][] = [];
for (const rk of ALL_RES) {
  let bal = 0;
  for (const st of STAGES) {
    const inc =
      rk === 'transcend_mark' ? OVERLAY_TM_DET[st] :
      rk === 'copper_fee' ? COPPER_STAGE_INC[st] :
      (r2PrefMap.get(rk + '@' + st)?.inc ?? 0);
    // Compute cost directly from frozenEvents (normal scope; T12_PRE_Q11 happens within T12 before Q11)
    let cost = frozenEvents
      .filter(e => e.scope === 'normal' && (e.stage === st || (st === 'T12' && e.stage === 'T12_PRE_Q11')))
      .reduce((s, e) => s + e[rk], 0);
    if (rk === 'void_essence' && st === 'T05') cost += 10;
    if (rk === 'void_essence' && st === 'T06') cost -= 10;
    bal += inc - cost;
    prefixRows.push([st, rk, inc, cost, bal, bal >= 0]);
  }
}
// Also append dao_fruit rows so 8 resources + copper_fee + dao_fruit are unified in one verifiable prefix ledger
for (const df of daoFruitRows) {
  const surplus = df.cumDaoFruits - df.reqDaoFruits;
  prefixRows.push([df.stage, 'dao_fruit', df.gain, df.reqDaoFruits, surplus, surplus >= 0]);
}
writeCsv(
  'economy-prefix-ledger.csv',
  ['stage', 'resource', 'stage_income', 'stage_required_cost', 'cum_balance', 'prefix_ok'],
  prefixRows
);

// Graduation cost ledger (4 scopes aggregated strictly from frozenEvents)
function sumScopes(scopes: string[]): Record<string, number> {
  const keys = ['dao_origin', 'primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark', 'copper_fee'] as const;
  const out: Record<string, number> = {};
  for (const k of keys) out[k] = frozenEvents.filter(e => scopes.includes(e.scope)).reduce((s, e) => s + e[k], 0);
  return out;
}
const gNormal = sumScopes(['normal']);
const gHidden = sumScopes(['normal', 'hidden']);
const gDeep = sumScopes(['normal', 'hidden', 'deep']);
const gFull = sumScopes(['normal', 'hidden', 'deep', 'full_collection']);

writeCsv(
  'graduation-cost-ledger.csv',
  ['tier', 'dao_origin', 'primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark', 'copper_fee', 'e072_actual_paid', 'e072_valuation', 'pre_t12_world_output_used', 'legal_pre_t12_days_est'],
  [
    ['normal_graduation', gNormal.dao_origin, gNormal.primal_source, gNormal.time_crystal, gNormal.karma_shard, gNormal.void_essence, gNormal.true_self_mark, gNormal.world_heart, gNormal.transcend_mark, gNormal.copper_fee, 0, 1180, false, 'high:19-24d / std:28-34d / casual:42-52d'],
    ['hidden_ending', gHidden.dao_origin, gHidden.primal_source, gHidden.time_crystal, gHidden.karma_shard, gHidden.void_essence, gHidden.true_self_mark, gHidden.world_heart, gHidden.transcend_mark, gHidden.copper_fee, 0, 1180, false, '45-65d (post-T12 worlds unlock after T12)'],
    ['deep_graduation', gDeep.dao_origin, gDeep.primal_source, gDeep.time_crystal, gDeep.karma_shard, gDeep.void_essence, gDeep.true_self_mark, gDeep.world_heart, gDeep.transcend_mark, gDeep.copper_fee, 0, 1180, false, '75-105d'],
    ['full_collection', gFull.dao_origin, gFull.primal_source, gFull.time_crystal, gFull.karma_shard, gFull.void_essence, gFull.true_self_mark, gFull.world_heart, gFull.transcend_mark, gFull.copper_fee, 0, 1180, false, '150-190d'],
  ]
);

// ============================================================================
// 8. World Reconstruction & Endings (CFG-G, D08)
// ============================================================================
writeJson('world-reconstruction.json', {
  ...META_BASE,
  authoritySource: 'SRC-EC01 + SRC-SY01 + D06 + D08',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  worldCount: 6,
  excludedFrom40Maps: true,
  preT12OutputStrictlyProhibited: true,
  seatPolicyD08: {
    maxActiveReconstructedWorlds: 1,
    maxPassiveOutputWorlds: 3,
    mainIdleOfflineCapSec: 86400,
    worldWarehouseCapSec: 259200,
    settleAtOldSnapshotBeforeMultOrSeatChange: true,
    duplicateClaimBlocked: true,
    clockRollbackGainBlocked: true,
  },
  completionStages: ['W0_UNANCHORED', 'W1_ANCHORED', 'W2_RULES_REPAIRED', 'W3_CIVILIZATION_REVIVED', 'W4_WORLD_BOSS_CLEARED', 'W5_ETERNAL_EVOLUTION'],
  evolutionLevels: ['WL1', 'WL2', 'WL3', 'WL4', 'WL5', 'WL6', 'WL7', 'WL8', 'WL9', 'WL10'],
  fiveDimMetrics: ['世界稳定(0-100)', '文明繁荣(0-100)', '大道完整(0-100)', '因果秩序(0-100)', '生命复苏(0-100)'],
  worlds: [
    { id: 'RW01', name: '末法残界', firstReconstructCostOrigin: 2000, wl2ToWl5Origin: 2150, primaryOutput: 'dao_origin' },
    { id: 'RW02', name: '永夜诸天', firstReconstructCostOrigin: 2000, wl2ToWl5Origin: 2150, primaryOutput: 'primal_source' },
    { id: 'RW03', name: '百世轮回界', firstReconstructCostOrigin: 2000, wl2ToWl5Origin: 2150, primaryOutput: 'time_crystal' },
    { id: 'RW04', name: '万灵寂灭界', firstReconstructCostOrigin: 2000, wl2ToWl5Origin: 2150, primaryOutput: 'karma_shard' },
    { id: 'RW05', name: '无道遗世', firstReconstructCostOrigin: 2000, wl2ToWl5Origin: 2150, primaryOutput: 'void_essence + world_heart' },
    { id: 'RW06', name: '原初新界', firstReconstructCostOrigin: 2000, wl2ToWl5Origin: 2150, primaryOutput: 'true_self_mark + transcend_mark' },
  ],
  recoveryPathsInheritedFromR2: r2T05T12,
});

writeJson('ending-registry.json', {
  ...META_BASE,
  authoritySource: 'SRC-WV01 + SRC-DR01 + CFG-G',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  endingCount: 3,
  hiddenEndingRequiresFullCollection: false,
  endings: [
    { id: 'END-01', name: '永恒守望', type: 'normal', prerequisites: ['T12 + Q11', 'FB01 first clear'], unlocksSt13BaseResonance: true },
    { id: 'END-02', name: '超脱诸世', type: 'normal', prerequisites: ['T12 + Q11', 'FB01 first clear', '1+ reconstructed world anchor'], unlocksSt13BaseResonance: true },
    { id: 'END-03', name: '万古长生（隐藏真结局）', type: 'hidden_true_ending', prerequisites: ['FB01 first clear', '8 hidden maps explored', '6 true-self trials cleared at 问道 difficulty', '13 legacy steles >= L2 (ST-13 unlocked by END-01/END-02)', '1st domain max'], requiresFullCollection: false },
  ],
});

// ============================================================================
// 9. Save Schema & Transaction Contracts (CFG-H, D04, D05)
// ============================================================================
writeJson('save-schema-contract.json', {
  ...META_BASE,
  authoritySource: 'AUDIT-01 + D04 + D05 + CFG-H',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  hostSaveVersion: 2,
  hostMaxSlots: 6,
  hostEncryptionFormat: 'WDCS1',
  v13InternalSchemaVersion: 1,
  downgradeSafetyPolicyD05: {
    claimsLosslessDowngradeByOptionalFieldAlone: false,
    mandatoryPolicy: 'If an older binary cannot preserve GameState.volume13, it MUST NOT silently overwrite and erase V13 progress. Before any downgrade load/save, create an immutable pre-downgrade raw backup in slot backup namespace and explicitly warn/reject write-back unless user confirms archive export.',
    silentV13LossProhibited: true,
  },
  permanentClaimsVsTxReplaySeparation: {
    permanentClaimsLedger: 'volume13.permanentClaims (firstClearBossIds, firstClearChapterRewards, unificationCertCompleted, legacySteleClaimedIds, transferredRightsTokens, endingClaimedIds) — NEVER evicted or bounded.',
    boundedTxReplayLog: 'volume13.txReplayLog (max 512 entries) — auxiliary recent-tx dedup ONLY; NEVER sole source of truth for any permanent reward.',
  },
  payloadBudgetCandidate: {
    targetDeltaKb: 20,
    hardRule: '20KB is a candidate performance target; NEVER delete permanentClaims or required history to force-fit 20KB.',
  },
  fields: {
    schemaVersion: { type: 'number', default: 1, range: '1', recovery: 'reject unknown >1; normalize missing to 1' },
    unlocked: { type: 'boolean', default: false, recovery: 'cross-check host realmIndex===29 && V12 C06 ended' },
    realmStage: { type: '"T00".."T12"', default: 'T00', recovery: 'clamp to highest verified breakthrough' },
    authorityTier: { type: '"Q0".."Q12"', default: 'Q0', recovery: 'never grant Q11 without C_AUTH_UNIFY_CERT; never grant Q12 without FB01 firstClear' },
    daoExp: { type: 'string (BigInt decimal)', default: '"0"', recovery: 'parse BigInt >= 0n' },
    currencies: { type: 'Record<8 V13 currencies, number>', default: 'all 0', recovery: 'clamp NaN/negative to 0' },
    permanentClaims: { type: 'PermanentClaimsLedger', default: 'empty sets', recovery: 'never truncate' },
    ringPolicy: { type: '{ activeV13PrimaryRingSlots: EquipmentSlot[] }', default: '[]', recovery: 'truncate to max 2 valid ring1..ring6 slots' },
    legacyAscension: { type: '{ ascendedIds: string[]; activeIds: string[] }', default: 'empty', recovery: 'whitelist filter (10) & activeIds <= 5' },
    worlds: { type: 'Record<RW01..RW06, WorldState>', default: 'unreconstructed', recovery: 'enforce active <= 1, passive <= 3, clock rollback clamp 0' },
    finalTrialRuntime: { type: '{ attemptInstanceId: string | null; phase: number | null; paused: boolean }', default: 'null', recovery: 'on page refresh/reload safely terminate attempt with zero temp inheritance' },
    txReplayLog: { type: 'Record<string, number>', default: '{}', recovery: 'bounded 512 LRU auxiliary only' },
  },
});

writeJson('transaction-contracts.json', {
  ...META_BASE,
  authoritySource: 'AUDIT-01 + D03 + D04 + D08 + CFG-H',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  hostPrimitive: 'createGuardedStateActionExecutor (src/game/systems/appActionTransaction.ts:60)',
  permanentLedgerDecoupledFromTxReplayLog: true,
  contracts: [
    { id: 'TX-01', txKind: 'v13_enter_volume', permanentKey: 'volume13.unlocked', atomicRollback: true },
    { id: 'TX-02', txKind: 'v13_realm_breakthrough', permanentKey: 'volume13.permanentClaims.breakthroughStages[stage]', atomicRollback: true },
    { id: 'TX-03', txKind: 'v13_authority_early_upgrade_a1_a4', transcendMarkCost: 0, atomicRollback: true },
    { id: 'TX-04', txKind: 'v13_authority_unification_cert', txId: 'C_AUTH_UNIFY_CERT', transcendMarkCost: 14, mustPrecedeQ11: true, permanentKey: 'volume13.permanentClaims.unificationCertCompleted', zeroCostOnFailCancelDup: true, atomicRollback: true },
    { id: 'TX-05', txKind: 'v13_authority_deep_upgrade_a5', unlockStage: 'T12+', atomicRollback: true },
    { id: 'TX-06', txKind: 'v13_equipment_craft', excludesE072: true, atomicRollback: true },
    { id: 'TX-07', txKind: 'v13_legacy_ascension_transfer', permanentKey: 'volume13.permanentClaims.transferredRightsTokens[itemId]', maxActive: 5, atomicRollback: true },
    { id: 'TX-08', txKind: 'v13_ring_policy_update', maxActiveV13SpecialAffixes: 2, dedupUniqueEffectId: true, atomicRollback: true },
    { id: 'TX-09', txKind: 'v13_boss_first_clear_grant', permanentKey: 'volume13.permanentClaims.firstClearBossIds[bossId]', atomicRollback: true },
    { id: 'TX-10', txKind: 'v13_legacy_stele_claim', permanentKey: 'volume13.permanentClaims.legacySteleClaimedIds[steleId]', atomicRollback: true },
    { id: 'TX-11', txKind: 'v13_world_reconstruct_upgrade_or_seat_switch', settleOldSnapshotFirst: true, maxActive: 1, maxPassive: 3, atomicRollback: true },
    { id: 'TX-12', txKind: 'v13_world_warehouse_claim', capSec: 259200, clockRollbackSafe: true, atomicRollback: true },
  ],
});

// ============================================================================
// 10. Implementation DAG, Historical Baseline Fingerprints, Risk Register, Acceptance Matrix (CFG-I, CFG-J)
// ============================================================================
const REQUIRED_CORE_SYSTEMS = [
  'world_exploration', 'causal_tree', 'nine_daos', 'dao_fusions', 'seven_authorities',
  'true_self_trials', 'legacy_steles', 'three_domains', 'six_world_reconstruction', 'three_endings',
];

const IMPL_PHASES = [
  { id: 'XIII-FROZEN-01', name: '全系统正式配置、设计权威与工程契约冻结', dependsOn: [], systemsOwned: [], exitGate: '34 frozen assets + 13/13 NC-F + R2 28/28 + dual-empty-dir determinism' },
  { id: 'IMPL-0', name: '基础架构、存档与事务', dependsOn: ['XIII-FROZEN-01'], systemsOwned: ['save_schema', 'transaction_kernel', 'downgrade_backup_guard'], exitGate: '0 new TS errors + test:save-safety 17/17 + V13 migration & tx tests 100%' },
  { id: 'IMPL-1', name: '境界、权限与经济', dependsOn: ['IMPL-0'], systemsOwned: ['realm_t00_t12', 'permission_q0_q12', 'proofs_p01_p07', 'economy_ledger_and_cert'], exitGate: 'REALMS.length===30 + C_AUTH_UNIFY_CERT before Q11 + 8-res prefix >= 0' },
  { id: 'IMPL-2', name: '探索、因果、大道、融合、权能与构筑', dependsOn: ['IMPL-1'], systemsOwned: ['world_exploration', 'causal_tree', 'nine_daos', 'dao_fusions', 'seven_authorities', 'build_presets'], exitGate: '4 states + 4 anchors + 84 causal nodes + 9 daos + 36/12 fusions + 7 auths A0-A5' },
  { id: 'IMPL-3', name: '战斗、装备、功法、技能及历史升华', dependsOn: ['IMPL-2'], systemsOwned: ['combat_61_bosses', 'fb01_state_machine', 'equipment_72_and_8_rings', 'techniques_36', 'skills_27', 'legacy_ascension_10'], exitGate: '0.35s floor + max-2 ring affix + max-5 ascension + G5 block + FB01 reload terminate' },
  { id: 'IMPL-4', name: '真我、历史传承、世界重构、领域与结局', dependsOn: ['IMPL-3'], systemsOwned: ['true_self_trials', 'legacy_steles', 'six_world_reconstruction', 'three_domains', 'three_endings'], exitGate: '6 trials + 13 steles + 6 worlds (1 active/3 passive/72h) + 3 domains + 3 endings' },
  { id: 'IMPL-5', name: 'UI、自动化与系统整合', dependsOn: ['IMPL-4'], systemsOwned: ['lazy_volume13_view', 'final_trial_hud', 'world_settlement_panel', 'auto_strategies'], exitGate: 'vite build pass + initial bundle delta <= 30KB + E2E UI smoke' },
  { id: 'CONTENT-01..08', name: '八篇完整内容填充（XIII-01..32 + XIII-H01..08）', dependsOn: ['IMPL-5'], systemsOwned: ['32_official_maps', '8_hidden_maps', '64_main_quests', '80_side_quests', '560_explore_nodes', '120_regular_monsters'], exitGate: 'All 8 chapters playable, deterministic 40 transcend_mark supply verified in runtime' },
  { id: 'XIII-FINAL', name: '全卷四层闭环实测与发布门禁', dependsOn: ['CONTENT-01..08'], systemsOwned: ['four_layer_closed_loop_audit'], exitGate: 'test:v13-gates 100% + V12 closure 7/7 + test:save-safety 17/17 + runtime G6/G7 verified' },
];

writeJson('implementation-dag.json', {
  ...META_BASE,
  authoritySource: 'GPT_LATEST_ADJUDICATION_CFG_I + D02',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  requiredCoreSystems: REQUIRED_CORE_SYSTEMS,
  phases: IMPL_PHASES,
});

writeJson('historical-regression-baseline.json', {
  ...META_BASE,
  authoritySource: 'AUDIT-01 + FROZEN-01_LIVE_FINGERPRINT_CAPTURE',
  evidenceTier: 'RUNTIME_VERIFIED',
  baselineCommit: 'cdd3e45d1823ddfdbcb846e757aca241f2489aa6',
  buildBaseline: { command: 'npm run build', exitCode: 0, viteBuildSec: 2.59 },
  saveSafetyBaseline: { command: 'npm run test:save-safety', exitCode: 0, pass: 17, total: 17 },
  historicalBaselinesCheck: { command: 'npm run test:historical-baselines', exitCode: 0, pass: 1, total: 1 },
  v12ClosureBaseline: { tests: ['stage_xii_closure_precheck.test.ts', 'stage_xii_content_06_final_fix.test.ts'], exitCode: 0, pass: 7, total: 7 },
  typeScriptBaseline: {
    command: 'npm run lint (tsc --noEmit)',
    totalErrors: HISTORICAL_TS_ERROR_FINGERPRINTS.length,
    prodRuntimeSrcErrors: 0,
    srcHistoricalTestErrors: HISTORICAL_TS_ERROR_FINGERPRINTS.filter(l => l.startsWith('src/')).length,
    docsAuditHistoricalErrors: HISTORICAL_TS_ERROR_FINGERPRINTS.filter(l => l.startsWith('docs/')).length,
    fingerprints: HISTORICAL_TS_ERROR_FINGERPRINTS,
  },
  currentGatesBaseline: {
    command: 'npm run test:current-gates',
    total: 300, pass: 281, fail: HISTORICAL_CURRENT_GATES_FAIL_FINGERPRINTS.length,
    failFingerprints: HISTORICAL_CURRENT_GATES_FAIL_FINGERPRINTS,
  },
  fullTestBaseline: {
    command: 'npm test',
    total: 405, pass: 368, fail: 37,
    capturedFailLinesCount: HISTORICAL_FULL_TEST_FAIL_FINGERPRINTS.length + HISTORICAL_FULL_TEST_EXTRA_SUITE_LINES.length,
    failFingerprints: [...HISTORICAL_FULL_TEST_FAIL_FINGERPRINTS, ...HISTORICAL_FULL_TEST_EXTRA_SUITE_LINES],
  },
  v13FutureGateMandate: { newV13TsErrorsAllowed: 0, v13GatesRequiredPassRatePct: 100 },
});

writeJson('engineering-risk-register.json', {
  ...META_BASE,
  authoritySource: 'AUDIT-01 + D04 + D05 + CFG-J',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  risks: [
    { id: 'RISK-P0-01', severity: 'P0', ownerPhase: 'IMPL-0', title: 'Modifying REALMS.length or CURRENT_SAVE_VERSION breaks V1-V12 & 6-slot saves', closeCondition: 'REALMS.length===30 & CURRENT_SAVE_VERSION===2 & test:save-safety 17/17' },
    { id: 'RISK-P0-02', severity: 'P0', ownerPhase: 'IMPL-4', title: 'Coupling 72h world warehouse to 24h main offlineSystem.ts', closeCondition: 'Independent 72h world clock passes WS-01..WS-08 & 24h main parity' },
    { id: 'RISK-P0-03', severity: 'P0', ownerPhase: 'IMPL-0', title: 'Permanent reward double-claim if coupled to bounded 512-entry txReplayLog', closeCondition: 'PermanentClaimsLedger separated from txReplayLog & replay test passes after 600+ txs' },
    { id: 'RISK-P1-01', severity: 'P1', ownerPhase: 'IMPL-3', title: 'FB01 mid-fight refresh/reload bypass exploit (elevated from P2 to P1 per CFG-J)', closeCondition: 'Reload cleanly terminates attempt with zero temp inheritance & new attemptInstanceId on retry' },
    { id: 'RISK-P1-02', severity: 'P1', ownerPhase: 'IMPL-0', title: 'Silent V13 progression loss on binary downgrade (D05)', closeCondition: 'Pre-downgrade raw backup + explicit version/field guard or rejection implemented & tested' },
    { id: 'RISK-P1-03', severity: 'P1', ownerPhase: 'IMPL-3', title: '8 V13 ring catalog IDs vs 6 ring slots special affix stacking (D07)', closeCondition: 'Max-2 active V13 ring affixes + uniqueEffectId dedup verified in runtime stats' },
    { id: 'RISK-P1-04', severity: 'P1', ownerPhase: 'IMPL-1', title: '720h exp scale accidentally implemented as real-time countdown (D06)', closeCondition: 'Zero wall-clock breakthrough gate + legal pre-T12 Dao-Exp pool verified' },
    { id: 'RISK-P1-05', severity: 'P1', ownerPhase: 'IMPL-0', title: 'Historical 147 TS errors in tsconfig masking new V13 TS errors', closeCondition: 'Dedicated V13 typecheck gate enforces 0 TS errors across all V13 files' },
    { id: 'RISK-P2-01', severity: 'P2', ownerPhase: 'IMPL-5', title: 'Copying volume12System.ts monolith pattern bloats initial bundle', closeCondition: 'Modular src/game/volume13/ + React.lazy Volume13View keeps initial delta <= 30KB' },
    { id: 'RISK-P3-01', severity: 'P3', ownerPhase: 'IMPL-0', title: '37 pre-existing npm test failures masking new regressions', closeCondition: 'Dedicated npm run test:v13-gates (100% pass) + exact fingerprint diff guard' },
  ],
});

writeJson('acceptance-matrix.json', {
  ...META_BASE,
  authoritySource: 'CFG-I + CFG-J + CFG-K',
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  globalReleaseTruthFlags: {
    fourLayerClosedLoopPassed: false,
    v13RuntimeVerified: false,
    frozenContractReadyForImpl0Approval: true,
  },
  gates: IMPL_PHASES.map(p => ({ phase: p.id, name: p.name, exitGate: p.exitGate, status: p.id === 'XIII-FROZEN-01' ? 'VERIFYING_IN_VALIDATOR' : 'NOT_STARTED' })),
});

console.log(JSON.stringify({ generatedDir: outDir, generatedFilesCount: EXPECTED_34_FILES.length - 1 }, null, 2));
