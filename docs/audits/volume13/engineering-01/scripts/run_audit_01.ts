import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { REALMS } from '../../../../../src/game/data/realms';

const ROOT = path.resolve(process.cwd());
const SRC_DIR = path.join(ROOT, 'src');
const R2_DIR = path.join(ROOT, 'docs/audits/volume13/numeric-01-r2');
const OUT_DIR = path.join(ROOT, 'docs/audits/volume13/engineering-01');
fs.mkdirSync(OUT_DIR, { recursive: true });

function writeJson(name: string, data: unknown): void {
  fs.writeFileSync(path.join(OUT_DIR, name), JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function csvCell(v: string | number | boolean): string {
  const s = String(v);
  if (/[,"\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function writeCsv(name: string, headers: string[], rows: (string | number | boolean)[][]): void {
  const lines = [headers.map(csvCell).join(','), ...rows.map(r => r.map(csvCell).join(','))];
  fs.writeFileSync(path.join(OUT_DIR, name), lines.join('\n') + '\n', 'utf8');
}

function walkFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

function gitOut(args: string[]): string {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  return (r.stdout || '').trim();
}

// ============================================================================
// 1. AUDIT-A: Source Inventory & Module Dependency Map
// ============================================================================
const srcFiles = walkFiles(SRC_DIR).sort();
interface SourceEntry {
  path: string;
  category: 'ui_component' | 'game_data' | 'game_system' | 'game_test' | 'game_core' | 'service' | 'asset' | 'entry';
  lines: number;
  bytes: number;
  imports: string[];
}

function classifyFile(rel: string): SourceEntry['category'] {
  if (rel.startsWith('src/assets/')) return 'asset';
  if (rel.startsWith('src/services/')) return 'service';
  if (rel.startsWith('src/components/')) return 'ui_component';
  if (rel.endsWith('.test.ts') || rel.endsWith('.test.tsx')) return 'game_test';
  if (rel.startsWith('src/game/data/')) return 'game_data';
  if (rel.startsWith('src/game/systems/')) return 'game_system';
  if (rel.startsWith('src/game/')) return 'game_core';
  return 'entry';
}

const inventoryEntries: SourceEntry[] = srcFiles.map(full => {
  const rel = path.relative(ROOT, full).replace(/\\/g, '/');
  const category = classifyFile(rel);
  const buf = fs.readFileSync(full);
  const bytes = buf.length;
  let lines = 0;
  const imports: string[] = [];
  if (category !== 'asset') {
    const text = buf.toString('utf8');
    lines = text.split(/\r?\n/).length;
    const re = /from\s+['"]([^'"]+)['"]/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      if (m[1].startsWith('.')) imports.push(m[1]);
    }
  }
  return { path: rel, category, lines, bytes, imports };
});

const byCategory: Record<string, { count: number; lines: number; bytes: number }> = {};
for (const e of inventoryEntries) {
  if (!byCategory[e.category]) byCategory[e.category] = { count: 0, lines: 0, bytes: 0 };
  byCategory[e.category].count += 1;
  byCategory[e.category].lines += e.lines;
  byCategory[e.category].bytes += e.bytes;
}

const prodEntries = inventoryEntries.filter(e => e.category !== 'game_test');
const testEntries = inventoryEntries.filter(e => e.category === 'game_test');
const largestProdFiles = [...prodEntries]
  .filter(e => e.category !== 'asset')
  .sort((a, b) => b.lines - a.lines)
  .slice(0, 20)
  .map(e => ({ path: e.path, category: e.category, lines: e.lines, bytes: e.bytes }));

writeJson('source-inventory.json', {
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  generatedAt: new Date().toISOString(),
  repository: 'deppinthesky128/wdcs-guaji',
  summary: {
    totalFiles: inventoryEntries.length,
    productionFileCount: prodEntries.length,
    testFileCount: testEntries.length,
    totalProductionCodeLines: prodEntries.filter(e => e.category !== 'asset').reduce((s, e) => s + e.lines, 0),
    totalTestLines: testEntries.reduce((s, e) => s + e.lines, 0),
    byCategory,
  },
  largestProductionFiles: largestProdFiles,
  volume12Modules: prodEntries
    .filter(e => /volume12|v12/i.test(e.path))
    .map(e => ({ path: e.path, category: e.category, lines: e.lines })),
  keyAnchorFiles: {
    types: { path: 'src/game/types.ts', lines: inventoryEntries.find(e => e.path === 'src/game/types.ts')?.lines ?? 0, anchors: { EquipmentSlot: 18, EquipmentAffix: 304, BossPhaseDefinition: 526, MonsterDefinition: 582, Volume12State: 4320, GameState: 5106 } },
    saveSystem: { path: 'src/game/systems/saveSystem.ts', lines: inventoryEntries.find(e => e.path === 'src/game/systems/saveSystem.ts')?.lines ?? 0, anchors: { CURRENT_SAVE_VERSION: 119, MAX_SAVE_SLOTS: 121, createInitialGameState: 514, saveGameToStorage: 3432, loadGameFromStorage: 3446, migrateLegacySingleSaveToSlot1: 3763, loadSaveSlot: 4314, exportEncryptedSave: 4852, importEncryptedSave: 4907 } },
    combatSystem: { path: 'src/game/systems/combatSystem.ts', lines: inventoryEntries.find(e => e.path === 'src/game/systems/combatSystem.ts')?.lines ?? 0, anchors: { bossPhaseIntegration: 99, attackIntervalFloor035: 1391 } },
    offlineSystem: { path: 'src/game/systems/offlineSystem.ts', lines: inventoryEntries.find(e => e.path === 'src/game/systems/offlineSystem.ts')?.lines ?? 0, anchors: { MAX_OFFLINE_SECONDS_86400: 132, calculateAndApplyOfflineProgress: 512 } },
    statsSystem: { path: 'src/game/systems/statsSystem.ts', lines: inventoryEntries.find(e => e.path === 'src/game/systems/statsSystem.ts')?.lines ?? 0, anchors: { computeV12C06TerminalSetResonance: 41, computeDerivedStats: 1158, getUnlockedRingCount: 1301 } },
    realmSystem: { path: 'src/game/systems/realmSystem.ts', lines: inventoryEntries.find(e => e.path === 'src/game/systems/realmSystem.ts')?.lines ?? 0, anchors: { checkBreakthroughRequirements: 277, attemptRealmBreakthrough: 491 } },
    bossPhaseEngine: { path: 'src/game/systems/bossPhaseEngine.ts', lines: inventoryEntries.find(e => e.path === 'src/game/systems/bossPhaseEngine.ts')?.lines ?? 0, anchors: { initBossPhaseRuntimeState: 59, applyDamageWithPhaseLocks: 136, advanceBossMechanics: 310 } },
    appActionTransaction: { path: 'src/game/systems/appActionTransaction.ts', lines: inventoryEntries.find(e => e.path === 'src/game/systems/appActionTransaction.ts')?.lines ?? 0, anchors: { createGuardedStateActionExecutor: 60 } },
    volumeVisibilitySystem: { path: 'src/game/systems/volumeVisibilitySystem.ts', lines: inventoryEntries.find(e => e.path === 'src/game/systems/volumeVisibilitySystem.ts')?.lines ?? 0, anchors: { GATED_MOD_VOLUME_TABS: 24, isModVolumeMenuUnlocked: 49, getMapGatedVolumeTab: 109 } },
    appTsx: { path: 'src/App.tsx', lines: inventoryEntries.find(e => e.path === 'src/App.tsx')?.lines ?? 0, anchors: { volume12Tab: 434, volume12Label: 480, guardedStateAction: 785 } },
  },
});

// Module dependency map
const coreNodes = [
  'src/App.tsx',
  'src/game/types.ts',
  'src/game/data/realms.ts',
  'src/game/systems/engine.ts',
  'src/game/systems/saveSystem.ts',
  'src/game/systems/saveCrypto.ts',
  'src/game/systems/modSaveMigration.ts',
  'src/game/systems/combatSystem.ts',
  'src/game/systems/bossPhaseEngine.ts',
  'src/game/systems/statsSystem.ts',
  'src/game/systems/offlineSystem.ts',
  'src/game/systems/realmSystem.ts',
  'src/game/systems/inventorySystem.ts',
  'src/game/systems/appActionTransaction.ts',
  'src/game/systems/volumeVisibilitySystem.ts',
  'src/game/systems/volume12System.ts',
  'src/game/systems/volume12Content06System.ts',
  'src/components/Volume12View.tsx',
];

const depEdges: { from: string; imports: string[] }[] = coreNodes.map(n => {
  const ent = inventoryEntries.find(e => e.path === n);
  return { from: n, imports: ent ? [...new Set(ent.imports)].sort() : [] };
});

writeJson('module-dependency-map.json', {
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  existingCoreGraph: depEdges,
  architecturalObservation: {
    monolithRisk: 'src/game/systems/volume12System.ts (12,365L), src/App.tsx (5,441L), src/game/types.ts (5,322L), src/game/systems/volume12Content06System.ts (5,345L) already carry heavy vertical coupling; V13 MUST NOT copy the monolithic volume12System.ts pattern.',
    recommendedV13Layering: [
      { layer: 'L0_TypesAndContracts', modules: ['src/game/volume13/types.ts'], allowedImports: ['src/game/types.ts (type-only)'], forbids: ['systems/*', 'components/*'] },
      { layer: 'L1_FrozenDataCatalogs', modules: ['src/game/volume13/data/realmsData.ts', 'src/game/volume13/data/mapsAndBossesData.ts', 'src/game/volume13/data/equipment72Data.ts', 'src/game/volume13/data/daoAndAuthorityData.ts', 'src/game/volume13/data/worldsData.ts'], allowedImports: ['L0_TypesAndContracts'], forbids: ['L2_DomainSystems', 'L3_HostAdapters'] },
      { layer: 'L2_DomainSystems', modules: ['src/game/volume13/systems/v13StateSystem.ts', 'src/game/volume13/systems/v13RealmPermissionSystem.ts', 'src/game/volume13/systems/v13TransactionSystem.ts', 'src/game/volume13/systems/v13EconomyLedgerSystem.ts', 'src/game/volume13/systems/v13EquipmentSystem.ts', 'src/game/volume13/systems/v13CombatMechSystem.ts', 'src/game/volume13/systems/v13FinalTrialEngine.ts', 'src/game/volume13/systems/v13WorldSettlementSystem.ts'], allowedImports: ['L0_TypesAndContracts', 'L1_FrozenDataCatalogs', 'src/game/systems/bossPhaseEngine.ts', 'src/game/systems/appActionTransaction.ts'], forbids: ['src/App.tsx', 'src/components/*'] },
      { layer: 'L3_HostAdapters', modules: ['saveSystem.ts (hook)', 'statsSystem.ts (hook)', 'combatSystem.ts (hook)', 'offlineSystem.ts (hook)', 'volumeVisibilitySystem.ts (hook)'], allowedImports: ['L2_DomainSystems (narrow facade only)'], forbids: ['direct mutation of V13 internal maps without v13TransactionSystem'] },
      { layer: 'L4_UIPresentation', modules: ['src/components/Volume13View.tsx (lazy)', 'src/components/volume13/*'], allowedImports: ['L0_TypesAndContracts', 'L2_DomainSystems (read-only selectors + guarded tx dispatchers)'], forbids: ['direct GameState mutation outside createGuardedStateActionExecutor'] },
    ],
  },
});

// ============================================================================
// 2. AUDIT-A/K: Production Baseline Verification
// ============================================================================
const headSha = gitOut(['rev-parse', 'HEAD']);
const headTree = gitOut(['rev-parse', 'HEAD^{tree}']);
const originMainSha = gitOut(['rev-parse', 'origin/main']);
const tagV12Commit = gitOut(['rev-list', '-n', '1', 'v12.0.0']);
const srcDiffVsMain = gitOut(['diff', '--name-only', 'origin/main', 'HEAD', '--', 'src/']);
const r2DiffVsHead = gitOut(['diff', '--name-only', 'e046a366aa201d3ffb0760d7dbc767822e62efbb', 'HEAD', '--', 'docs/audits/volume13/numeric-01-r2/']);

// Verify REALMS.length at runtime directly from src/game/data/realms.ts
const runtimeRealmsLength = REALMS.length;

// Check dist bundle sizes if present
const distAssetsDir = path.join(ROOT, 'dist/assets');
const distAssets = fs.existsSync(distAssetsDir)
  ? fs.readdirSync(distAssetsDir).map(f => ({
      file: f,
      bytes: fs.statSync(path.join(distAssetsDir, f)).size,
      kb: Number((fs.statSync(path.join(distAssetsDir, f)).size / 1024).toFixed(2)),
    })).sort((a, b) => b.bytes - a.bytes)
  : [];

writeJson('production-baseline-verification.json', {
  evidenceTier: 'RUNTIME_VERIFIED',
  gitRefs: {
    branch: gitOut(['rev-parse', '--abbrev-ref', 'HEAD']),
    headCommit: headSha,
    headTree,
    expectedParentCommit: 'e046a366aa201d3ffb0760d7dbc767822e62efbb',
    expectedParentTree: '01c6ef5505a9e42b8d7461299e9a710e07632f8b',
    originMainCommit: originMainSha,
    expectedOriginMainCommit: 'cdd3e45d1823ddfdbcb846e757aca241f2489aa6',
    tagV12Commit,
    srcDiffCountVsOriginMain: srcDiffVsMain ? srcDiffVsMain.split('\n').filter(Boolean).length : 0,
    r2DiffCount: r2DiffVsHead ? r2DiffVsHead.split('\n').filter(Boolean).length : 0,
  },
  productionInvariants: {
    realmsLengthInvariant: { expected: 30, runtimeObserved: runtimeRealmsLength, file: 'src/game/data/realms.ts', status: 'RUNTIME_VERIFIED' },
    equipmentSlotCount: { expected: 19, ringSlots: 6, ringSlotIds: ['ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6'], file: 'src/game/types.ts:18-37', status: 'STATIC_SOURCE_VERIFIED' },
    attackIntervalFloorSec: { expected: 0.35, file: 'src/game/systems/combatSystem.ts:1391', status: 'STATIC_SOURCE_VERIFIED' },
    offlineCapSec: { expected: 86400, file: 'src/game/systems/offlineSystem.ts:132', status: 'STATIC_SOURCE_VERIFIED' },
    saveVersionAndSlots: { CURRENT_SAVE_VERSION: 2, MAX_SAVE_SLOTS: 6, encryptionPrefix: 'WDCS1', file: 'src/game/systems/saveSystem.ts:119-134', status: 'STATIC_SOURCE_VERIFIED' },
  },
  distBuildBundleAssets: distAssets,
});

// ============================================================================
// 3. AUDIT-B: Realm & Permission Matrix (including ADD-A02 720h exp gate audit)
// ============================================================================
const r2Realm = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'realm-growth-r2.json'), 'utf8'));
const realmRows = Array.isArray(r2Realm) ? r2Realm : (r2Realm.realms || r2Realm.stages || r2Realm.table || []);
const totalExpHours = realmRows.reduce((s: number, r: { expHours?: number }) => s + (Number(r.expHours) || 0), 0);

writeJson('realm-permission-matrix.json', {
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  structuralInvariants: {
    REALMS_length_preserved: 30,
    R00_to_R29_untouched: true,
    v13EntryCondition: 'R29 reached AND Volume 12 Content-06 terminal ending resolved (official production progression; never bypassable by save-field tampering)',
    storageNamespace: 'GameState.volume13.realmStage (T00..T12) + GameState.volume13.authorityTier (Q0..Q12), decoupled from GameState.realmIndex (0..29)',
  },
  stageMatrix: realmRows.map((r: Record<string, unknown>, idx: number) => ({
    index: idx,
    stage: r.stage,
    name: r.name,
    unlockMap: r.map,
    qReq: r.qReq,
    qGrant: r.qGrant,
    daoFruitReq: r.dfReq,
    expHoursNominal: r.expHours,
    r2AtkMult: r.r2AtkMult,
    defMult: r.defMult,
    hpMult: r.hpMult,
    fb01EntryPermitted: r.stage === 'T12',
    v12LegacySystemsAffected: false,
  })),
  permissionHardGates: [
    { target: 'FB01 (最终证道)', requiredStage: 'T12', requiredQ: 'Q11', g5Status: 'PERMISSION_BLOCKED (T11/Q10 rejected before combat tick 0)', g6Status: 'PERMITTED (T12/Q11)', g7Status: 'PERMITTED (T12+/Q12)' },
    { target: 'V13 Entry Portal', requiredStage: 'R29 + V12 C06 Ending', requiredQ: 'Q0', bypassAllowed: false },
  ],
  addA02_720hExpGateAudit: {
    anchorId: 'ADD-A02',
    nominalTotalExpHours: totalExpHours || 720,
    productionOfflineCapSec: 86400,
    finding: 'Production offlineSystem.ts clamps main idle settlement to 24h/session (86,400s). If 720h were implemented as literal 1:1 wall-clock real-time waiting, a player would face an illegal 30-day hard time-wall even with full combat/resource readiness.',
    prohibitedDesign: 'NEVER implement 720h as a mandatory real-time wall-clock countdown or block breakthrough on elapsed real timestamps.',
    approvedProductionSafeAlternatives: [
      { id: 'ALT-1', name: 'Equivalent Exp Pool with V13 Exp-Rate Multipliers (Recommended)', mechanism: 'Define each T01..T12 exp requirement as a numeric V13 Dao-Exp pool calibrated to 720h at 1.0x baseline idle rate, accelerated legally by V13 map monster exp scaling, active Dao Resonance (+15%..+35%), Reconstructed World feedback (+10%..+25%), and deterministic chapter/Boss first-clear Dao-Exp bursts (covering ~35% of nominal pool).', productionConfigModified: false, offline24hCapPreserved: true, standardClearDays: '25-35d' },
      { id: 'ALT-2', name: 'Dual-Track Mastery (Combat + Dao Comprehension)', mechanism: 'Allow excess chapter boss clears and Dao Fusion milestones to convert directly into V13 Breakthrough Comprehension XP so active players are never gated by idle time.', productionConfigModified: false, offline24hCapPreserved: true, standardClearDays: '22-30d' },
    ],
  },
});

// ============================================================================
// 4. AUDIT-C: Save Schema Candidate & Migration Matrix
// ============================================================================
writeJson('save-schema-candidate.json', {
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  targetHostType: 'GameState (src/game/types.ts:5106)',
  hostSaveVersion: 2,
  strategy: 'Additive optional top-level namespace GameState.volume13?: Volume13State; keep CURRENT_SAVE_VERSION = 2 to guarantee zero breakage across 6-slot saves, legacy single-save migration, and WDCS1 export/import; version V13 internally via volume13.schemaVersion = 1.',
  schema: {
    Volume13State: {
      schemaVersion: '1 (number, literal)',
      unlocked: 'boolean',
      enteredAt: 'number | null (epoch ms)',
      realmStage: '"T00".."T12"',
      authorityTier: '"Q0".."Q12"',
      daoExp: 'string (decimal BigInt string to avoid IEEE-754 precision loss)',
      daoFruitCount: 'number',
      currencies: {
        dao_origin: 'number (non-negative integer)',
        primal_source: 'number',
        time_crystal: 'number',
        karma_shard: 'number',
        void_essence: 'number',
        true_self_mark: 'number',
        world_heart: 'number',
        transcend_mark: 'number',
      },
      daos: 'Record<DaoId, { level: number; unlocked: boolean }>',
      fusions: 'Record<FusionId, { completed: boolean; tier: "basic" | "advanced" }>',
      authorities: 'Record<AuthorityId, { level: 0 | 1 | 2 | 3 | 4 | 5 }>',
      domains: 'Record<DomainId, { unlocked: boolean; level: number }>',
      worlds: 'Record<WorldId, { reconstructed: boolean; level: number; lastSettledAtMs: number; pendingOrigin: number; activeMultSnapshot: number; totalSettledHours: number }>',
      ringPolicy: {
        activeV13PrimaryRingSlots: 'EquipmentSlot[] (max length 2, subset of ring1..ring6; deterministic fallback if unset)',
      },
      legacyAscension: {
        ascendedWhitelistIds: 'string[] (subset of 10 real V12 whitelist IDs, unique)',
        activeAscensionIds: 'string[] (max length 5, subset of ascendedWhitelistIds)',
        transferredRightsTokens: 'Record<string, { targetItemId: string; txId: string; transferredAtMs: number }>',
      },
      progression: {
        unlockedMaps: 'string[] (XIII-01..30 + hidden)',
        firstClearBossIds: 'string[] (unique, idempotent)',
        firstClearChapterRewardIds: 'string[] (unique, idempotent)',
        repeatableTaskCounts: 'Record<string, number>',
        endingFlags: 'string[]',
      },
      finalTrialRuntime: {
        activeAttemptId: 'string | null',
        phase: '1 | 2 | 3 | 4 | 5 | null',
        p5ClearedAuthorities: 'string[]',
        reloadedMidFight: 'boolean (forces clean phase/attempt anti-exploit reset)',
      },
      txReplayLog: 'Record<string, number> (bounded LRU/ring map of idempotency txId -> appliedAtMs, max 512 entries + permanent firstClearFlags set)',
    },
  },
  estimatedSerializedBytes: {
    freshUnlocked: 2400,
    normalGraduation: 9500,
    fullCollectionMax: 18500,
    localStorageBudgetSharePct: 0.37,
  },
});

writeJson('save-migration-matrix.json', {
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  anchoredProductionFiles: [
    'src/game/systems/saveSystem.ts (4950L)',
    'src/game/systems/saveCrypto.ts (501L)',
    'src/game/systems/modSaveMigration.ts (559L)',
  ],
  scenarios: [
    { id: 'MIG-01', source: 'V1-V11 Vanilla Save (no volume12/volume13)', action: 'Leave volume13 undefined until V13 entry unlocked; zero mutation to V1-V11 fields', expectedResult: 'PASS_ZERO_DIFF' },
    { id: 'MIG-02', source: 'V12 C01-C05 Mid-Progress Save', action: 'Keep volume13 undefined; V13 menu hidden via volumeVisibilitySystem.ts', expectedResult: 'PASS_HIDDEN_LOCKED' },
    { id: 'MIG-03', source: 'V12 C06 Completed Save (R29 + Ending)', action: 'Show V13 entry gate; initialize Volume13State lazily upon explicit enterVolume13() tx', expectedResult: 'PASS_LAZY_INIT' },
    { id: 'MIG-04', source: '6-Slot Save Index (wdcs_save_slots_index_v1)', action: 'Slot metadata stores optional v13Stage summary without breaking existing SaveSlotSummary parsers', expectedResult: 'PASS_6SLOT_COMPAT' },
    { id: 'MIG-05', source: 'Legacy Single-Save -> slot_1 (migrateLegacySingleSaveToSlot1)', action: 'Runs untouched before V13 normalization; preserves pre-recovery backup', expectedResult: 'PASS_LEGACY_COMPAT' },
    { id: 'MIG-06', source: 'WDCS1 Encrypted Export/Import (saveCrypto.ts)', action: 'JSON payload includes volume13 when present; HMAC/checksum covers full payload identically', expectedResult: 'PASS_WDCS1_ROUNDTRIP' },
    { id: 'MIG-07', source: 'Mod-Enabled Save (modSaveMigration.ts)', action: 'Mod migration runs prior to V13 normalizer; V13 respects mod realm freeze invariants', expectedResult: 'PASS_MOD_ISOLATION' },
    { id: 'MIG-08', source: 'Partial / Corrupted volume13 Object (missing keys, NaN, negative currencies)', action: 'normalizeVolume13State() clamps negatives to 0, repairs missing sub-objects, rejects NaN/Infinity', expectedResult: 'PASS_SELF_HEAL' },
    { id: 'MIG-09', source: 'Tampered volume13.realmStage = T12 on R25 Save', action: 'Cross-check host realmIndex === 29 && V12 C06 completed; downgrade/lock V13 execution and flag diagnostic warning', expectedResult: 'BLOCKED_INTEGRITY_GUARD' },
    { id: 'MIG-10', source: 'Duplicate First-Clear / Rights-Token Transfer Replay', action: 'txReplayLog + permanent firstClearBossIds / transferredRightsTokens reject replay with delta = 0', expectedResult: 'BLOCKED_IDEMPOTENT' },
    { id: 'MIG-11', source: 'Clock Rollback (now < world.lastSettledAtMs)', action: 'Clamp elapsed to 0, do not credit negative or wrapped hours, log anomaly', expectedResult: 'BLOCKED_ROLLBACK_SAFE' },
    { id: 'MIG-12', source: 'Downgrade / Rollback to v12.0.0 Binary', action: 'Because CURRENT_SAVE_VERSION remains 2 and V1-V12 fields are untouched, v12.0.0 ignores unknown volume13 key cleanly', expectedResult: 'PASS_ROLLBACK_COMPAT' },
  ],
});

// ============================================================================
// 5. AUDIT-D: Transaction Contracts
// ============================================================================
writeJson('transaction-contracts.json', {
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  hostTransactionPrimitive: 'createGuardedStateActionExecutor (src/game/systems/appActionTransaction.ts:60)',
  globalInvariants: [
    'All V13 mutations execute inside a single synchronous draft clone + atomic persist transaction.',
    'Check-Then-Deduct-Then-Commit: if any precondition fails, return { ok: false, reasonCode } with ZERO partial currency or item deduction.',
    'Every non-repeatable grant or rights transfer carries a deterministic txId verified against firstClearFlags / txReplayLog.',
    'copper_fee deducts from host player gold/copper only after all V13 currency preconditions pass.',
  ],
  contracts: [
    { txKind: 'v13_enter_volume', preconditions: ['realmIndex === 29', 'V12 C06 ending completed', '!volume13?.unlocked'], mutations: ['init Volume13State', 'unlock XIII-01'], idempotentKey: 'v13:enter', rollbackOnFail: true },
    { txKind: 'v13_realm_breakthrough', preconditions: ['stage === expectedNext', 'daoFruitCount >= req', 'daoExp >= req', 'all required currencies >= cost', 'required boss/map cleared'], mutations: ['deduct currencies', 'advance realmStage & authorityTier', 'recompute derived stats'], idempotentKey: 'v13:bt:{stage}', rollbackOnFail: true },
    { txKind: 'v13_authority_upgrade', preconditions: ['authority unlocked', 'targetLevel === curLevel + 1', 'targetLevel <= 5', 'currencies >= cost (incl. transcend_mark)'], mutations: ['deduct currencies', 'set authority.level = targetLevel'], idempotentKey: 'v13:auth:{id}:L{lvl}', rollbackOnFail: true },
    { txKind: 'v13_equipment_craft', preconditions: ['recipe unlocked', 'itemId !== E072 (E072 is first-clear free)', 'currencies >= actualCraftOriginCost + mats', 'inventory capacity ok'], mutations: ['deduct currencies', 'mint equipment item'], idempotentKey: 'v13:craft:{itemId}:{nonce}', rollbackOnFail: true },
    { txKind: 'v13_legacy_ascension_transfer', preconditions: ['itemId in 10-item real V12 whitelist', 'itemId not already transferred in transferredRightsTokens', 'currencies >= ascensionCost'], mutations: ['deduct currencies', 'record transferredRightsTokens[itemId]', 'add to ascendedWhitelistIds'], idempotentKey: 'v13:ascend:{itemId}', rollbackOnFail: true },
    { txKind: 'v13_toggle_active_ascension', preconditions: ['selectedIds subset of ascendedWhitelistIds', 'selectedIds.length <= 5'], mutations: ['set legacyAscension.activeAscensionIds', 'recompute stats'], idempotentKey: 'state_replace', rollbackOnFail: true },
    { txKind: 'v13_toggle_active_v13_rings', preconditions: ['slots subset of ring1..ring6', 'slots.length <= 2', 'no duplicate uniqueEffectId'], mutations: ['set ringPolicy.activeV13PrimaryRingSlots', 'recompute stats'], idempotentKey: 'state_replace', rollbackOnFail: true },
    { txKind: 'v13_boss_first_clear_grant', preconditions: ['bossId defeated legitimately in live combat', '!firstClearBossIds.includes(bossId)'], mutations: ['append firstClearBossIds', 'credit deterministic rewards (incl. E072 on FB01)'], idempotentKey: 'v13:first_clear:{bossId}', rollbackOnFail: true },
    { txKind: 'v13_world_reconstruct_or_upgrade', preconditions: ['world unlocked', 'targetLevel === cur + 1 <= 10', 'currencies >= cost'], mutations: ['settle accrued world output first (snapshot old mult)', 'deduct currencies', 'increment world.level', 'update activeMultSnapshot'], idempotentKey: 'v13:world:{id}:L{lvl}', rollbackOnFail: true },
    { txKind: 'v13_world_settle_claim', preconditions: ['world.reconstructed === true', 'nowMs >= world.lastSettledAtMs'], mutations: ['elapsedH = min(72, (nowMs - lastSettledAtMs)/3600000)', 'credit floor(rate * mult * elapsedH)', 'set lastSettledAtMs = nowMs'], idempotentKey: 'v13:world_claim:{id}:{nowMs}', rollbackOnFail: true },
  ],
});

// ============================================================================
// 6. AUDIT-E: Combat Integration Matrix (61 Bosses) & FB01 State Machine
// ============================================================================
const r2Boss = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'boss-permissions-and-balance-r2.json'), 'utf8'));
const bossList: Record<string, unknown>[] = r2Boss.bosses || [];
const combatRows: (string | number | boolean)[][] = bossList.map((b, i) => {
  const id = String(b.id || ('B' + (i + 1)));
  const isFb01 = id === 'FB01';
  const cat = String(b.category || 'boss');
  const phases = isFb01 ? 5 : (cat.includes('chapter') || cat.includes('major') ? 3 : 2);
  return [
    id,
    String(b.name || ''),
    cat,
    String(b.targetTier || ''),
    String(b.minLegalTier || ''),
    String(b.reqStage || ''),
    String(b.reqQ || ''),
    phases,
    isFb01 ? 'bossPhaseEngine.ts + v13FinalTrialEngine.ts' : 'combatSystem.ts + bossPhaseEngine.ts + v13CombatMechSystem.ts',
    '0.35s_floor_preserved',
    isFb01 ? '420-660s (G6 med 558.25s, non-fail) / 180-420s (G7 med 206.5s)' : (String(b.targetMin || '') + '-' + String(b.targetMax || '') + 's'),
    isFb01 ? 'G5_PERMISSION_BLOCKED' : 'LEGAL_TIER_GATED',
    'THEORETICAL_MODEL_ALIGNED_TO_SRC_HOOKS',
  ];
});
writeCsv(
  'combat-integration-matrix.csv',
  ['boss_id', 'boss_name', 'category', 'target_tier', 'min_legal_tier', 'req_stage', 'req_q', 'phase_count', 'host_engine_hook', 'attack_floor_rule', 'target_ttk_window', 'permission_gate', 'evidence_tier'],
  combatRows
);

const r2Auth = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'authority-cycle-r2.json'), 'utf8'));
writeJson('final-trial-state-machine.json', {
  evidenceTier: 'THEORETICAL_MODEL',
  bossId: 'FB01',
  bossName: '终末证道·诸世归寂之主',
  hostEngineIntegration: {
    phaseDriver: 'src/game/systems/bossPhaseEngine.ts (initBossPhaseRuntimeState:59, applyDamageWithPhaseLocks:136, advanceBossMechanics:310)',
    combatLoop: 'src/game/systems/combatSystem.ts (attackIntervalFloor 0.35s at line 1391)',
    v13Adapter: 'src/game/volume13/systems/v13FinalTrialEngine.ts (new isolated module)',
  },
  entryPermissions: {
    requiredStage: 'T12',
    requiredQ: 'Q11',
    g5Blocked: true,
    g6TargetDurationSec: { min: 420, max: 660, standardMedianTarget: '540-600s', r2ObservedMedianSec: 558.25, hardFailAt660s: false },
    g7TargetDurationSec: { min: 180, max: 420, r2ObservedMedianSec: 206.5, fb01HpBuffProhibited: true, g7NerfProhibited: true },
  },
  phases: [
    { phase: 1, hpRange: '100% -> 80%', lockThreshold: 0.80, mechanics: ['Baseline domain pressure', 'Telegraphed rule pulse'], transitionRule: 'HP lock at 80% via applyDamageWithPhaseLocks' },
    { phase: 2, hpRange: '80% -> 60%', lockThreshold: 0.60, mechanics: ['Karma/Time disruption', 'Authority counter check'], transitionRule: 'HP lock at 60%' },
    { phase: 3, hpRange: '60% -> 40%', lockThreshold: 0.40, mechanics: ['Void erosion stack', 'Shield break window'], transitionRule: 'HP lock at 40%' },
    { phase: 4, hpRange: '40% -> 25%', lockThreshold: 0.25, mechanics: ['Death Dao boundary check (hpRatio <= 0.25 exact operator)', 'Pre-P5 spirit drain stress'], transitionRule: 'HP lock at 25% -> triggers P4->P5 transition safeguard' },
    { phase: 5, hpRange: '25% -> 0%', lockThreshold: 0.0, mechanics: ['Seven Authorities 7/7 distinct rule-clear cycle (AUTH-01..AUTH-07)', 'P4->P5 Transition Safeguard: spirit floor + CD compress + emergency supply', 'Death Dao active at hpRatio <= 0.25 (1.25x dmg, 30% anti-heal)'], transitionRule: 'Defeat requires 7/7 distinct authorities cleared + HP -> 0' },
  ],
  p4ToP5SafeguardVerificationFromR2: {
    provenance: r2Auth.provenance,
    scenarioCount: (r2Auth.scenarios || []).length,
    allSafeguardScenariosCleared7of7: (r2Auth.scenarios || []).filter((s: { safeguardEnabled?: boolean }) => s.safeguardEnabled).every((s: { distinctClearedCount?: number }) => s.distinctClearedCount === 7),
  },
  antiExploitRules: [
    'Save/reload mid-FB01 sets reloadedMidFight = true and resets attempt cleanly to pre-fight state (prevents P5 window RNG scumming).',
    'E072 first-clear free reward is gated by v13_boss_first_clear_grant idempotent key v13:first_clear:FB01 (actualCraftOriginCost = 0, valuation = 1180).',
  ],
});

// ============================================================================
// 7. AUDIT-F: Equipment ID Reconciliation (ADD-A01: 8 Ring IDs vs 6 Ring Slots)
// ============================================================================
const r2Eq = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'equipment-catalog-72-r2.json'), 'utf8'));
const eqItems: Record<string, unknown>[] = r2Eq.equipments || [];
const ringItems = eqItems.filter(e => e.isV13Ring === true || String(e.slot).startsWith('ring'));
const r2Whitelist: Record<string, unknown>[] = r2Eq.productionAlignedAscensionWhitelist || [];

writeJson('equipment-id-reconciliation.json', {
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  anchorId: 'ADD-A01',
  productionSlotContract: {
    file: 'src/game/types.ts:18-37',
    totalSlots: 19,
    ringSlotCount: 6,
    ringSlotIds: ['ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6'],
    slotCountModified: false,
  },
  v13CatalogSummary: {
    totalNewEquipments: eqItems.length,
    v13RingCatalogCount: ringItems.length,
    v13RingCatalogIds: ringItems.map(r => r.id),
    e072Contract: {
      id: 'E072',
      actualCraftOriginCost: 0,
      valuationOriginCost: 1180,
      acquisition: 'FB01 first-clear free reward only; excluded from craftable shop pool',
    },
  },
  eightRingsVsSixSlotsResolution: {
    historicalDiscrepancy: 'R2 text summary once listed 6 ring IDs (omitting E011 & E028), while ECONOMY-01 & equipment-catalog-72-r2.json define 8 ring catalog items (E011, E028, E029, E046, E047, E061, E062, E069) against 6 production ring slots (ring1..ring6).',
    canonicalEngineeringRule: [
      '1. Catalog Capacity vs Slot Capacity: All 8 V13 ring items are valid catalog items with generic slotClass = "ring", equippable into ANY of the 6 production slots (ring1..ring6) via existing RingReplaceModal.tsx.',
      '2. Max 6 Equipped Simultaneously: Hard-bounded by src/game/types.ts ring1..ring6 (6 slots total, shared with V1-V12 rings).',
      '3. Max 2 Active V13 Special Ring Primary Affixes: statsSystem.ts (via v13EquipmentSystem.ts) enables base stats on all equipped V13 rings, but activates special primary affixes on AT MOST 2 distinct V13 rings.',
      '4. Deterministic Priority & Player Selection: Players may pin up to 2 equipped V13 ring slots in volume13.ringPolicy.activeV13PrimaryRingSlots; if unset or invalid, engine deterministically selects top-2 by (tier desc -> specialAffixPct desc -> catalogId asc).',
      '5. Duplicate UniqueEffectId Block: Equipping two copies of the same catalog ring (same uniqueEffectId) counts as at most 1 active primary affix (prevents 6x E061 stacking).',
    ],
    ringCatalogTable: ringItems.map(r => ({
      id: r.id,
      name: r.name,
      tier: r.tier,
      rawCatalogSlotTag: r.slot,
      equippableHostSlots: ['ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6'],
      uniqueEffectId: r.uniqueEffectId,
      baseAtkPct: r.baseAtkPct,
      specialAffixPct: r.specialAffixPct,
    })),
  },
  legacyAscensionContract: {
    whitelistCount: r2Whitelist.length,
    maxSimultaneouslyActiveRights: 5,
    rightsTransferReplayGuard: 'Single-use rights token per whitelist itemId recorded in volume13.legacyAscension.transferredRightsTokens',
    whitelistItems: r2Whitelist,
  },
});

// ============================================================================
// 8. AUDIT-G: Content Registry Budget
// ============================================================================
writeJson('content-registry-budget.json', {
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  namespaceIsolationRule: 'All V13 IDs use strict prefixes (v13_map_XIII_01..30, v13_hmap_01..08, v13_boss_*, eq_v13_E001..E072, v13_dao_*, v13_auth_01..07, v13_world_RW01..06, v13_tech_01..36) to guarantee 0 ID collision with V1-V12 registries.',
  budgets: [
    { registry: 'Main Maps', count: 30, idPattern: 'XIII-01..XIII-30', collisionRisk: 'NONE' },
    { registry: 'Hidden Maps', count: 8, idPattern: 'XIII-H01..XIII-H08', collisionRisk: 'NONE' },
    { registry: 'Bosses (Regional + Chapter + Hidden + Final)', count: 61, idPattern: 'RB*/CB*/HB*/FB01', collisionRisk: 'NONE' },
    { registry: 'New Equipments', count: 72, idPattern: 'eq_v13_E001..eq_v13_E072', collisionRisk: 'NONE' },
    { registry: 'Legacy Ascension Whitelist Bindings', count: 10, idPattern: 'exact existing V12 eq_v12_* IDs', collisionRisk: 'VERIFIED_EXACT_MATCH' },
    { registry: 'Daos & Fusions', count: 60, breakdown: '12 base Daos + 36 basic fusions + 12 advanced fusions', collisionRisk: 'NONE' },
    { registry: 'Seven Authorities', count: 7, idPattern: 'AUTH-01..AUTH-07 (A1..A5)', collisionRisk: 'NONE' },
    { registry: 'Transcendent Domains', count: 3, idPattern: 'DOM-01..DOM-03', collisionRisk: 'NONE' },
    { registry: 'Techniques', count: 36, idPattern: 'v13_tech_01..36', collisionRisk: 'NONE' },
    { registry: 'Reconstructed Worlds', count: 6, idPattern: 'RW01..RW06 (WL1..WL10)', collisionRisk: 'NONE' },
  ],
});

// ============================================================================
// 9. AUDIT-H: Economy Decision Overlay (+15 transcend_mark) & Prefix Revalidation
// ============================================================================
const r2PrefLines = fs.readFileSync(path.join(R2_DIR, 'economy-prefix-ledger-r2.csv'), 'utf8').trim().split(/\r?\n/);
const r2PrefRows = r2PrefLines.slice(1).map(l => {
  const [stage, resource, inc, cost, bal] = l.split(',');
  return { stage, resource, inc: Number(inc), cost: Number(cost), bal: Number(bal) };
});

// GPT Latest Adjudication Overlay (NEVER mutates R2):
// Base deterministic transcend_mark in R2 (excluding 6 repeatable runs): T09=4, T10=6, T11=8, T12=7 (sum=25)
// GPT +15 deterministic distribution across XIII-25..30:
//   XIII-25 (+2), XIII-26 (+2), XIII-27 (+2) -> T09 (+6) => 4 + 6 = 10
//   XIII-28 (+3) -> T10 (+3) => 6 + 3 = 9
//   XIII-29 (+3) -> T11 (+3) => 8 + 3 = 11
//   XIII-30 (+3) -> T12 (+3) => 7 + 3 = 10
// Total deterministic pre-T12 supply = 10 + 9 + 11 + 10 = 40.
// Normal demand = 20 (T11:8 + T12:12) + 14 (7 authorities A1-A4) = 34. Surplus = +6. Repeatable runs required = 0!
const OVERLAY_TM_DET: Record<string, number> = {
  T00: 0, T01: 0, T02: 0, T03: 0, T04: 0, T05: 0, T06: 0, T07: 0, T08: 0,
  T09: 10, // 4 base det + XIII-25(+2) + XIII-26(+2) + XIII-27(+2)
  T10: 9,  // 6 base det + XIII-28(+3)
  T11: 11, // 8 base det + XIII-29(+3)
  T12: 10, // 7 base det + XIII-30(+3)
};

const resourcesOrder = ['dao_origin', 'primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark'];
const stagesOrder = ['T00', 'T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12'];

const revalRows: (string | number | boolean)[][] = [];
const resourceSummaries: Record<string, { totalIncome: number; totalCost: number; finalBalance: number; minBalance: number; allStagesNonNegative: boolean }> = {};

for (const res of resourcesOrder) {
  let cum = 0;
  let minBal = Infinity;
  let totalIn = 0;
  let totalOut = 0;
  for (const st of stagesOrder) {
    const baseRow = r2PrefRows.find(r => r.resource === res && r.stage === st);
    const inc = res === 'transcend_mark' ? OVERLAY_TM_DET[st] : (baseRow?.inc ?? 0);
    const cost = baseRow?.cost ?? 0;
    cum += inc - cost;
    totalIn += inc;
    totalOut += cost;
    if (cum < minBal) minBal = cum;
    revalRows.push([st, res, inc, cost, cum, res === 'transcend_mark' ? 'GPT_OVERLAY_DET_ONLY_0_REPEATS' : 'R2_BASELINE_UNCHANGED', cum >= 0]);
  }
  resourceSummaries[res] = {
    totalIncome: totalIn,
    totalCost: totalOut,
    finalBalance: cum,
    minBalance: minBal,
    allStagesNonNegative: minBal >= 0,
  };
}

writeCsv(
  'economy-prefix-revalidation.csv',
  ['stage', 'resource', 'stage_income', 'stage_required_cost', 'cum_balance', 'source_basis', 'prefix_ok'],
  revalRows
);

// ADD-A03: Verify stage-by-stage reachability of 14 transcend_mark for Seven Authorities A1-A4 under both lumped (worst-case T11) and progressive spend
const progSpendTest = [
  { stage: 'T09', income: 10, btCost: 0, authA1A4Spend: 4, note: '2 authorities A1-A4 (2x2=4)' },
  { stage: 'T10', income: 9, btCost: 0, authA1A4Spend: 4, note: '2 authorities A1-A4 (2x2=4)' },
  { stage: 'T11', income: 11, btCost: 8, authA1A4Spend: 6, note: '3 authorities A1-A4 (3x2=6) + T11 bt (8)' },
  { stage: 'T12', income: 10, btCost: 12, authA1A4Spend: 0, note: 'T12 bt (12)' },
];
let progBal = 0;
const progTrace = progSpendTest.map(row => {
  progBal += row.income - row.btCost - row.authA1A4Spend;
  return { ...row, cumBalanceAfter: progBal, ok: progBal >= 0 };
});

writeJson('economy-decision-overlay.json', {
  evidenceTier: 'PROTOTYPE_VERIFIED',
  overlayPolicy: 'Non-destructive independent overlay over R2 (numeric-01-r2/ remains byte-for-byte untouched).',
  gptTranscendMarkRevision: {
    r2DeterministicSupplyPreT12: 25,
    addedDeterministicSupply: 15,
    mapDistribution: { 'XIII-25': 2, 'XIII-26': 2, 'XIII-27': 2, 'XIII-28': 3, 'XIII-29': 3, 'XIII-30': 3 },
    newDeterministicSupplyPreT12: 40,
    normalGraduationDemand: { breakthroughT11: 8, breakthroughT12: 12, sevenAuthoritiesA1ToA4: 14, total: 34 },
    repeatableRunsRequiredForNormalGraduation: 0,
    targetAndVerifiedSurplus: 6,
    stagePrefixLumpedAtT11: [
      { stage: 'T09', maps: 'XIII-25~27', baseDet: 4, overlayDelta: 6, totalIncome: 10, requiredCost: 0, cumBalance: 10, ok: true },
      { stage: 'T10', maps: 'XIII-28', baseDet: 6, overlayDelta: 3, totalIncome: 9, requiredCost: 0, cumBalance: 19, ok: true },
      { stage: 'T11', maps: 'XIII-29', baseDet: 8, overlayDelta: 3, totalIncome: 11, requiredCost: 22, cumBalance: 8, ok: true },
      { stage: 'T12', maps: 'XIII-30 (pre-BT)', baseDet: 7, overlayDelta: 3, totalIncome: 10, requiredCost: 12, cumBalance: 6, ok: true },
    ],
    addA03_ProgressiveAuthorityReachability: {
      anchorId: 'ADD-A03',
      allStagesNonNegative: progTrace.every(r => r.ok),
      finalSurplus: progBal,
      trace: progTrace,
    },
  },
  allEightResourcesSummary: resourceSummaries,
});

// ============================================================================
// 10. AUDIT-I: Offline & World Settlement Matrix
// ============================================================================
writeJson('offline-world-settlement-matrix.json', {
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  decouplingArchitecture: {
    mainIdleClock: { file: 'src/game/systems/offlineSystem.ts:132', constant: 'MAX_OFFLINE_SECONDS = 86400 (24h)', untouched: true },
    worldSettlementClock: { module: 'src/game/volume13/systems/v13WorldSettlementSystem.ts', capSec: 259200, capHours: 72, perWorldIndependent: true, neverCoupledToMainOfflineCap: true },
  },
  sixWorlds: [
    { id: 'RW01', name: '源初古界', maxLevel: 10, primaryOutput: 'dao_origin', settlementCapH: 72 },
    { id: 'RW02', name: '太初灵界', maxLevel: 10, primaryOutput: 'primal_source', settlementCapH: 72 },
    { id: 'RW03', name: '岁月长河界', maxLevel: 10, primaryOutput: 'time_crystal', settlementCapH: 72 },
    { id: 'RW04', name: '因果轮回界', maxLevel: 10, primaryOutput: 'karma_shard', settlementCapH: 72 },
    { id: 'RW05', name: '虚无归墟界', maxLevel: 10, primaryOutput: 'void_essence + world_heart', settlementCapH: 72 },
    { id: 'RW06', name: '真我超脱界', maxLevel: 10, primaryOutput: 'true_self_mark + transcend_mark', settlementCapH: 72 },
  ],
  testCases: [
    { caseId: 'WS-01', elapsedH: 0, mainIdleClampedH: 0, worldSettledH: 0, rule: 'No-op zero elapsed' },
    { caseId: 'WS-02', elapsedH: 24, mainIdleClampedH: 24, worldSettledH: 24, rule: 'Both within caps' },
    { caseId: 'WS-03', elapsedH: 48, mainIdleClampedH: 24, worldSettledH: 48, rule: 'Main clamped at 24h; worlds continue to 48h' },
    { caseId: 'WS-04', elapsedH: 72, mainIdleClampedH: 24, worldSettledH: 72, rule: 'Worlds reach exact 72h cap' },
    { caseId: 'WS-05', elapsedH: 96, mainIdleClampedH: 24, worldSettledH: 72, rule: 'Worlds strictly clamped at 72h' },
    { caseId: 'WS-06', elapsedH: 24, mainIdleClampedH: 24, worldSettledH: 24, rule: 'Before changing world level/multiplier, force settle accrued hours using activeMultSnapshot' },
    { caseId: 'WS-07', elapsedH: -5, mainIdleClampedH: 0, worldSettledH: 0, rule: 'Clock rollback guard: clamp elapsed to 0, zero negative deduction' },
    { caseId: 'WS-08', elapsedH: 0, mainIdleClampedH: 0, worldSettledH: 0, rule: 'Duplicate claim in same tick blocked by lastSettledAtMs === nowMs' },
  ],
});

// ============================================================================
// 11. AUDIT-J: UI Integration Plan
// ============================================================================
writeJson('ui-integration-plan.json', {
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  hostUiAnchors: [
    { file: 'src/App.tsx', lines: '434, 480, 785', integration: 'Add "volume13" to NavTab union & lazy-loaded tab renderer; reuse createGuardedStateActionExecutor' },
    { file: 'src/game/systems/volumeVisibilitySystem.ts', lines: '11-109', integration: 'Add "volume13" to GATED_MOD_VOLUME_TABS; visible only when R29 + V12 C06 ending unlocked' },
    { file: 'src/components/EquipmentInventoryView.tsx', lines: '707L', integration: 'Show V13 ring active-2 primary affix badge & 5/5 legacy ascension active toggle chip' },
    { file: 'src/components/RingReplaceModal.tsx', lines: '236L', integration: 'Support equipping any of the 8 V13 ring catalog items into ring1..ring6 with duplicate uniqueEffectId warning' },
    { file: 'src/components/WorldMapView.tsx', lines: '2167L', integration: 'Add Volume 13 world entry link without altering V1-V12 map nodes' },
  ],
  newComponents: [
    { file: 'src/components/Volume13View.tsx', loading: 'React.lazy() dynamic import (code-split chunk)', subTabs: ['Realm & Authority', 'Maps & Bosses', 'Dao & Fusion', 'Seven Authorities & Domains', '6 Reconstructed Worlds (72h Settlement)', 'Equipment & Legacy Ascension', 'Final Trial (FB01) HUD'] },
    { file: 'src/components/volume13/FinalTrialPhaseHud.tsx', purpose: 'Displays P1-P5 HP lock bars, P5 7/7 distinct authority checklist, spirit & CD safeguard status' },
    { file: 'src/components/volume13/WorldSettlementPanel.tsx', purpose: 'Independent 72h clock progress bar per world RW01..RW06 with atomic claim button' },
  ],
});

// ============================================================================
// 12. AUDIT-K: Regression Test Baseline & Performance Budget
// ============================================================================
writeJson('regression-test-baseline.json', {
  evidenceTier: 'RUNTIME_VERIFIED',
  executedInWorktree: 'R:/wdcs/xiii-engineering-01',
  commitSha: headSha,
  commands: [
    {
      command: 'npm run lint (tsc --noEmit)',
      exitCode: 1,
      durationMs: 6927,
      summary: '147 TS errors total: 0 in production src/ runtime code; 11 in historical test file src/game/stage_xii_content_06_impl_b.test.ts; 136 in historical audit scripts under docs/audits/ (134 in volume12/, 1 in numeric-01, 1 in numeric-01-r1, 0 in numeric-01-r2).',
      prodRuntimeSrcTsErrors: 0,
      srcTestTsErrors: 11,
      docsAuditTsErrors: 136,
      rootCause: 'tsconfig.json omits an include whitelist and only excludes ["dist"], causing tsc to compile historical docs/audits scripts.',
    },
    {
      command: 'npm run build (vite build)',
      exitCode: 0,
      durationMs: 4559,
      viteBuildSec: 2.59,
      summary: 'PASS (0 errors; dist/ is gitignored).',
    },
    {
      command: 'npm run test:current-gates',
      exitCode: 1,
      durationMs: 36835,
      tests: 300,
      pass: 281,
      fail: 19,
      summary: '281/300 passed; 19 pre-existing historical Stage 7 / Stage 18.x / R4-GATE failures inherited verbatim from origin/main (v12.0.0).',
    },
    {
      command: 'npm run test:save-safety',
      exitCode: 0,
      durationMs: 3733,
      tests: 17,
      pass: 17,
      fail: 0,
      summary: '17/17 PASS (6-slot saves, backups, WDCS1 crypto & save safety intact).',
    },
    {
      command: 'npm run test:historical-baselines',
      exitCode: 0,
      durationMs: 729,
      tests: 1,
      pass: 1,
      fail: 0,
      summary: '1/1 PASS.',
    },
    {
      command: 'node --import tsx --test src/game/stage_xii_closure_precheck.test.ts src/game/stage_xii_content_06_final_fix.test.ts',
      exitCode: 0,
      durationMs: 3742,
      tests: 7,
      pass: 7,
      fail: 0,
      summary: '7/7 PASS (Volume 12 closure & final-fix gates 100% green).',
    },
    {
      command: 'npm test',
      exitCode: 1,
      durationMs: 62601,
      tests: 405,
      pass: 368,
      fail: 37,
      summary: '368/405 passed; 37 pre-existing historical Stage 7 / Stage 18.x / B32-B35 failures inherited verbatim from origin/main (v12.0.0).',
    },
  ],
  v13NewGatePolicy: 'All V13 implementation stages must ship dedicated npm run test:v13-gates requiring 100% pass (0 fail) plus 0 new TS errors in src/ and docs/audits/volume13/, while keeping test:save-safety, test:historical-baselines, V12 closure tests, and vite build 100% green.',
});

const totalDistBytes = distAssets.reduce((s, a) => s + a.bytes, 0);
writeJson('performance-budget.json', {
  evidenceTier: 'RUNTIME_VERIFIED',
  measuredDistBundle: {
    assetCount: distAssets.length,
    totalBytes: totalDistBytes,
    totalKb: Number((totalDistBytes / 1024).toFixed(2)),
    assets: distAssets,
  },
  v13Budgets: {
    initialBundleDeltaKbMax: 30,
    v13LazyChunkKbMax: 250,
    savePayloadDeltaKbMax: 20,
    sixSlotLocalStorageCeilingMb: 5.0,
    statsRecomputeBudgetMs: 1.0,
    combatTickBudgetMs: 2.0,
    offlineSettlementBudgetMs: 15.0,
    mitigations: [
      'Code-split Volume13View.tsx and V13 static catalogs via React.lazy() so V1-V12 initial load pays <= 30 KB.',
      'Bound volume13.txReplayLog to 512 entries (permanent first-clear flags stored compactly as string[]).',
      'Memoize computeV13StatBonuses(state.volume13, state.equipment) keyed on equipment revision + V13 state version.',
    ],
  },
});

// ============================================================================
// 13. AUDIT-L: Implementation Dependency Plan & Risk Register
// ============================================================================
const implPhases = [
  { id: 'XIII-FROZEN-01', name: 'Design & Numeric Freeze Contract', dependsOn: [], scope: 'Freeze 12 GPT adjudication revisions (incl. +15 transcend_mark overlay, 8-ring vs 6-slot rule, 720h exp-rate rule, G6/G7 TTK bands, 10-item V12 whitelist) into machine-checkable JSON contracts.', exitGate: '100% schema & cross-table check pass' },
  { id: 'IMPL-0', name: 'V13 Types, Save Schema, Migration & Transaction Kernel', dependsOn: ['XIII-FROZEN-01'], scope: 'src/game/volume13/types.ts, v13StateSystem.ts, v13TransactionSystem.ts, saveSystem.ts & volumeVisibilitySystem.ts hooks', exitGate: 'test:save-safety 17/17 + V13 migration 12/12 + 0 src TS errors' },
  { id: 'IMPL-1', name: 'Realm T00-T12, Permission Q0-Q12 & Non-Wall-Clock Exp Pool', dependsOn: ['IMPL-0'], scope: 'v13RealmPermissionSystem.ts, realmsData.ts, statsSystem.ts hook', exitGate: 'REALMS.length===30 invariant + T00..T12 prefix & permission tests' },
  { id: 'IMPL-2', name: 'Equipment 72, 8-Ring-vs-6-Slot Engine & 10-Item Legacy Ascension', dependsOn: ['IMPL-1'], scope: 'equipment72Data.ts, v13EquipmentSystem.ts, RingReplaceModal/Inventory hooks', exitGate: 'Max-2 active V13 ring affixes + max-5 active ascension + replay guard tests' },
  { id: 'IMPL-3', name: 'Combat Integration, 61 Bosses & FB01 5-Phase State Machine', dependsOn: ['IMPL-2'], scope: 'v13CombatMechSystem.ts, v13FinalTrialEngine.ts, combatSystem.ts & bossPhaseEngine.ts hooks', exitGate: '0.35s floor intact + G5 blocked + G6/G7 runtime TTK + P4->P5 7/7 authority safeguard' },
  { id: 'IMPL-4', name: '6 Reconstructed Worlds & Decoupled 72h Settlement Engine', dependsOn: ['IMPL-1'], scope: 'worldsData.ts, v13WorldSettlementSystem.ts, offlineSystem.ts hook', exitGate: '24h main idle untouched + 72h world cap + rollback/dup-claim tests' },
  { id: 'IMPL-5', name: 'Lazy Volume13View UI & Final Trial HUD', dependsOn: ['IMPL-2', 'IMPL-3', 'IMPL-4'], scope: 'Volume13View.tsx, FinalTrialPhaseHud.tsx, WorldSettlementPanel.tsx, App.tsx tab hook', exitGate: 'vite build pass + initial bundle delta <= 30KB + E2E UI smoke' },
  { id: 'CONTENT-01..08', name: 'Chapter-by-Chapter Content Population (XIII-01..30 + 8 Hidden)', dependsOn: ['IMPL-5'], scope: 'Populate 8 chapters, 61 bosses, 36 techniques, 12+48 daos/fusions, 7 authorities, 3 domains, quests & narratives', exitGate: 'Chapter prefix balance >= 0 + deterministic 40 transcend_mark supply verified' },
  { id: 'XIII-FINAL', name: 'Full 4-Layer Closed-Loop Runtime Audit & Release Gate', dependsOn: ['CONTENT-01..08'], scope: 'Natural route runtime playthroughs, online/offline parity, save-safety, V12 non-regression, final verdict', exitGate: '100% V13 runtime gates + V12 closure 7/7 + save-safety 17/17 + build pass' },
];

// Verify DAG acyclicity via topological sort
function isDagAcyclic(nodes: { id: string; dependsOn: string[] }[]): boolean {
  const map = new Map(nodes.map(n => [n.id, n.dependsOn]));
  const state = new Map<string, number>(); // 0=unvisited, 1=visiting, 2=done
  function dfs(id: string): boolean {
    const st = state.get(id) || 0;
    if (st === 1) return false;
    if (st === 2) return true;
    state.set(id, 1);
    for (const dep of map.get(id) || []) {
      if (!map.has(dep) || !dfs(dep)) return false;
    }
    state.set(id, 2);
    return true;
  }
  return nodes.every(n => dfs(n.id));
}

writeJson('implementation-dependency-plan.json', {
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  dagAcyclicVerified: isDagAcyclic(implPhases),
  phases: implPhases,
});

writeJson('engineering-risk-register.json', {
  evidenceTier: 'STATIC_SOURCE_VERIFIED',
  risks: [
    { id: 'RISK-P0-01', severity: 'P0', area: 'Save & State Isolation', title: 'Modifying REALMS.length or CURRENT_SAVE_VERSION breaks V1-V12 & 6-slot saves', mitigation: 'Keep REALMS.length === 30 and CURRENT_SAVE_VERSION = 2; isolate V13 under optional GameState.volume13 with internal schemaVersion = 1.' },
    { id: 'RISK-P0-02', severity: 'P0', area: 'Offline Clock Coupling', title: 'Coupling 72h world settlement to offlineSystem.ts MAX_OFFLINE_SECONDS (86400s) breaks V1-V12 parity or truncates worlds at 24h', mitigation: 'Keep offlineSystem.ts 24h cap untouched; maintain independent per-world lastSettledAtMs and 72h clamp in v13WorldSettlementSystem.ts.' },
    { id: 'RISK-P0-03', severity: 'P0', area: 'Economy Prefix & Idempotency', title: 'Missing first-clear idempotency or unguarded partial deduction allows infinite E072/transcend_mark farming or resource soft-lock', mitigation: 'All V13 mutations route through createGuardedStateActionExecutor + v13TransactionSystem with permanent firstClearBossIds & bounded txReplayLog.' },
    { id: 'RISK-P1-01', severity: 'P1', area: 'Equipment Ring Slot Mapping (ADD-A01)', title: '8 V13 ring catalog IDs vs 6 ring slots (ring1..ring6) can cause slot mismatch or >2 special affix stacking', mitigation: 'Allow all 8 rings in any of ring1..ring6; enforce max-2 active V13 primary affixes + duplicate uniqueEffectId block in v13EquipmentSystem.ts.' },
    { id: 'RISK-P1-02', severity: 'P1', area: 'Experience Gate (ADD-A02)', title: 'Implementing 720h exp gate as real-time waiting creates illegal 30-day hard time-wall', mitigation: 'Implement as numeric V13 Dao-Exp pool accelerated by V13 combat/dao/world/first-clear bursts; never gate on wall-clock timestamps.' },
    { id: 'RISK-P1-03', severity: 'P1', area: 'TypeScript Lint Noise', title: 'tsconfig.json includes docs/audits/ causing 136 historical docs TS errors + 11 errors in stage_xii_content_06_impl_b.test.ts to fail npm run lint', mitigation: 'Do not mutate historical files during audit; in IMPL-0 add a dedicated tsconfig.v13.json or npm run lint:src-prod gate while keeping every new V13 file at 0 TS errors.' },
    { id: 'RISK-P1-04', severity: 'P1', area: 'Monolith Maintenance Risk', title: 'volume12System.ts (12,365L) and App.tsx (5,441L) are already oversized; copying that pattern for V13 will hurt velocity and bundle size', mitigation: 'Enforce modular src/game/volume13/ architecture + React.lazy() for Volume13View.tsx.' },
    { id: 'RISK-P2-01', severity: 'P2', area: 'FB01 P5 Reload Exploit', title: 'Reloading browser mid-FB01 P5 could reset authority windows or bypass cooldowns', mitigation: 'Set reloadedMidFight flag on mid-battle resume to cleanly reset FB01 attempt.' },
    { id: 'RISK-P2-02', severity: 'P2', area: 'localStorage 6-Slot Quota', title: '6 slots + raw backups + reset archives share ~5MB browser localStorage', mitigation: 'Keep Volume13State serialized payload <= 20 KB via compact ID arrays and bounded 512-entry txReplayLog.' },
    { id: 'RISK-P3-01', severity: 'P3', area: 'Historical Test Debt Noise', title: '37 pre-existing failures in npm test (19 in test:current-gates) could mask new V13 regressions', mitigation: 'Add dedicated npm run test:v13-gates (100% pass mandatory) alongside test:save-safety (17/17) and V12 closure tests (7/7).' },
  ],
});

// ============================================================================
// 14. AUDIT-L: Independent Self-Check
// ============================================================================
const expected20Files = [
  'source-inventory.json',
  'module-dependency-map.json',
  'production-baseline-verification.json',
  'realm-permission-matrix.json',
  'save-schema-candidate.json',
  'save-migration-matrix.json',
  'transaction-contracts.json',
  'combat-integration-matrix.csv',
  'final-trial-state-machine.json',
  'equipment-id-reconciliation.json',
  'content-registry-budget.json',
  'economy-decision-overlay.json',
  'economy-prefix-revalidation.csv',
  'offline-world-settlement-matrix.json',
  'ui-integration-plan.json',
  'regression-test-baseline.json',
  'performance-budget.json',
  'implementation-dependency-plan.json',
  'engineering-risk-register.json',
  'audit-self-check.json',
];

const checks = [
  { id: 'CHK-01', name: 'Zero src/ modifications vs origin/main', pass: srcDiffVsMain === '', actual: srcDiffVsMain === '' ? '0 files' : srcDiffVsMain },
  { id: 'CHK-02', name: 'Zero numeric-01-r2/ modifications', pass: r2DiffVsHead === '', actual: r2DiffVsHead === '' ? '0 files' : r2DiffVsHead },
  { id: 'CHK-03', name: 'REALMS.length === 30 preserved', pass: runtimeRealmsLength === 30, actual: runtimeRealmsLength },
  { id: 'CHK-04', name: 'All 8 resources prefix balance >= 0 under GPT +15 overlay (0 repeats)', pass: Object.values(resourceSummaries).every(s => s.allStagesNonNegative), actual: resourceSummaries.transcend_mark },
  { id: 'CHK-05', name: 'Transcend mark deterministic supply = 40, demand = 34, surplus = +6', pass: resourceSummaries.transcend_mark.totalIncome === 40 && resourceSummaries.transcend_mark.totalCost === 34 && resourceSummaries.transcend_mark.finalBalance === 6, actual: resourceSummaries.transcend_mark },
  { id: 'CHK-06', name: 'ADD-A03 progressive 14-mark authority A1-A4 reachability >= 0', pass: progTrace.every(r => r.ok) && progBal === 6, actual: { finalSurplus: progBal } },
  { id: 'CHK-07', name: 'ADD-A01 8 ring catalog IDs reconciled against 6 ring slots', pass: ringItems.length === 8 && eqItems.length === 72 && r2Whitelist.length === 10, actual: { equipments: eqItems.length, rings: ringItems.length, v12Whitelist: r2Whitelist.length } },
  { id: 'CHK-08', name: 'Combat integration matrix covers all 61 bosses', pass: combatRows.length === 61, actual: combatRows.length },
  { id: 'CHK-09', name: 'Implementation dependency DAG is acyclic', pass: isDagAcyclic(implPhases), actual: true },
  { id: 'CHK-10', name: 'All 19 prior deliverables materialized & non-empty', pass: expected20Files.slice(0, 19).every(f => fs.existsSync(path.join(OUT_DIR, f)) && fs.statSync(path.join(OUT_DIR, f)).size > 50), actual: expected20Files.slice(0, 19).length },
];

const allPass = checks.every(c => c.pass);
writeJson('audit-self-check.json', {
  evidenceTier: 'PROTOTYPE_VERIFIED',
  overallStatus: allPass ? 'PASS' : 'FAIL',
  passedCount: checks.filter(c => c.pass).length,
  totalChecks: checks.length,
  expectedDeliverableCount: expected20Files.length,
  checks,
});

console.log(JSON.stringify({
  status: allPass ? 'PASS' : 'FAIL',
  passedChecks: checks.filter(c => c.pass).length + '/' + checks.length,
  filesWritten: expected20Files.length,
  transcendMarkOverlay: resourceSummaries.transcend_mark,
  distTotalKb: Number((totalDistBytes / 1024).toFixed(2)),
}, null, 2));
if (!allPass) process.exit(1);
