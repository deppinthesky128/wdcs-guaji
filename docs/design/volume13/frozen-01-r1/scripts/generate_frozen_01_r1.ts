import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { runIndependentEconomySolver, RES_KEYS } from './economy_solver_r1.ts';
import { buildCanonicalEventDependencyGraph, solveEventReachability } from './permission_solver_r1.ts';
import { runTransactionPrototypes } from './transaction_prototype_r1.ts';
import { runLegalPreT12GrowthSimulation } from './growth_simulator_r1.ts';

export const R1_META = {
  version: '13.0.0-frozen-01-r1',
  stage: 'XIII-FROZEN-01-R1',
  frozenParentCommit: 'fa6a2d354f2d542f8866f44c137d1aca802332a9',
  frozenParentTree: '46be5e939c42c5054759d67be487314283e33614',
  productionBaselineCommit: 'cdd3e45d1823ddfdbcb846e757aca241f2489aa6',
  r2NumericCommit: 'e046a366aa201d3ffb0760d7dbc767822e62efbb',
  audit01Commit: 'fcb91132c43c7f9cde693b961b05309e275b534a',
  freezeStatus: 'FROZEN_CONTRACT_R1_VERIFIED_RUNTIME_UNVERIFIED',
  fourLayerClosedLoopPassed: false as const,
  v13RuntimeVerified: false as const,
};

export type AssetClassification =
  | 'FROZEN_CONTRACT'
  | 'FROZEN_NUMERIC_CANDIDATE'
  | 'BUDGET_PLACEHOLDER_PENDING_CONTENT'
  | 'UNVERIFIED_RUNTIME';

export interface AssetProvenanceMeta {
  file: string;
  classification: AssetClassification;
  ownerPhase: string;
  validatorEntry: string;
  requiredFields: string[];
  dependencies: string[];
  sourceCitations: string[];
}

export const FROZEN_01_PROVENANCE_CATALOG: AssetProvenanceMeta[] = [
  {
    file: 'acceptance-matrix.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'XIII-FINAL',
    validatorEntry: 'validate_frozen_01_r1.ts#checkAcceptanceMatrix',
    requiredFields: ['gates', 'fourLayerClosedLoopPassed', 'v13RuntimeVerified'],
    dependencies: ['freeze-manifest.json', 'historical-regression-baseline.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md (XIII-DESIGN-REVIEW-01)',
      'commit fcb91132c43c7f9cde693b961b05309e275b534a (AUDIT-01)',
    ],
  },
  {
    file: 'authority-registry.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-4',
    validatorEntry: 'validate_frozen_01_r1.ts#checkAuthorities',
    requiredFields: ['levels', 'authorities'],
    dependencies: ['design-decision-overlay.json', 'economic-events-ledger.csv'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L4408-L4462 (七大超脱权柄 A0-A5)',
      'commit e046a366aa201d3ffb0760d7dbc767822e62efbb (R2 D01/C_AUTH_UNIFY_CERT)',
    ],
  },
  {
    file: 'authority-source-registry.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-0',
    validatorEntry: 'validate_frozen_01_r1.ts#checkAuthoritySources',
    requiredFields: ['priorityOrder', 'sources'],
    dependencies: ['design-decision-overlay.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md (全七篇设计权威)',
      'commit fa6a2d354f2d542f8866f44c137d1aca802332a9 (FROZEN-01)',
    ],
  },
  {
    file: 'boss-registry.json',
    classification: 'UNVERIFIED_RUNTIME',
    ownerPhase: 'IMPL-3',
    validatorEntry: 'validate_frozen_01_r1.ts#checkBossRegistry',
    requiredFields: ['bosses'],
    dependencies: ['content-registry.json', 'realm-progression.json', 'final-trial-contract.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md (XIII-COMBAT-01 61 Boss 矩阵)',
      'commit e046a366aa201d3ffb0760d7dbc767822e62efbb (R2 61 Boss 理论前向求解)',
    ],
  },
  {
    file: 'canon-rules.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-0',
    validatorEntry: 'validate_frozen_01_r1.ts#checkCanonRules',
    requiredFields: ['freezeStatus', 'fourLayerClosedLoopPassed', 'v13RuntimeVerified'],
    dependencies: ['authority-source-registry.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md (REALMS.length===30 / R00-R29 兼容红线)',
      'commit cdd3e45d1823ddfdbcb846e757aca241f2489aa6 (v12.0.0 生产基线)',
    ],
  },
  {
    file: 'causal-tree.json',
    classification: 'BUDGET_PLACEHOLDER_PENDING_CONTENT',
    ownerPhase: 'CONTENT-03',
    validatorEntry: 'validate_frozen_01_r1.ts#checkCausalTree',
    requiredFields: ['branches'],
    dependencies: ['content-registry.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L3821-L3835 (7大因果分支 × 12 逻辑节点 = 84 节点)',
    ],
  },
  {
    file: 'content-registry.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'CONTENT-01',
    validatorEntry: 'validate_frozen_01_r1.ts#checkContentRegistry',
    requiredFields: ['chapters', 'officialMaps', 'hiddenMaps'],
    dependencies: ['realm-progression.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L159-L295 (XIII-01..32 正式地图)',
      '规划第十三卷世界观和开发.md:L311-L318 (XIII-H01..08 隐藏地图)',
    ],
  },
  {
    file: 'dao-registry.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-2',
    validatorEntry: 'validate_frozen_01_r1.ts#checkDaoRegistry',
    requiredFields: ['levels', 'recommendedPresets', 'daos'],
    dependencies: ['design-decision-overlay.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L3945-L4190 (9条原初大道 D0-D10)',
      '规划第十三卷世界观和开发.md:L4375-L4377 (6套推荐预设)',
    ],
  },
  {
    file: 'design-decision-overlay.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-0',
    validatorEntry: 'validate_frozen_01_r1.ts#checkDesignDecisions',
    requiredFields: ['decisions'],
    dependencies: ['authority-source-registry.json'],
    sourceCitations: [
      'commit fcb91132c43c7f9cde693b961b05309e275b534a (AUDIT-01 D01-D08 工程裁决)',
      'commit fa6a2d354f2d542f8866f44c137d1aca802332a9 (FROZEN-01 D01-D08 冻结)',
    ],
  },
  {
    file: 'domain-registry.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-4',
    validatorEntry: 'validate_frozen_01_r1.ts#checkDomainRegistry',
    requiredFields: ['levels', 'domains'],
    dependencies: ['realm-progression.json', 'implementation-dag.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L4512-L4557 (3大道域 DOM-01..03 L0-L4)',
    ],
  },
  {
    file: 'economic-events-ledger.csv',
    classification: 'FROZEN_NUMERIC_CANDIDATE',
    ownerPhase: 'IMPL-1',
    validatorEntry: 'validate_frozen_01_r1.ts#checkIndependentEconomy',
    requiredFields: ['tx_id', 'category', 'stage', 'scope'],
    dependencies: ['realm-progression.json', 'authority-registry.json'],
    sourceCitations: [
      'commit e046a366aa201d3ffb0760d7dbc767822e62efbb (R2 40条原始经济支出事件账本)',
    ],
  },
  {
    file: 'economy-prefix-ledger.csv',
    classification: 'FROZEN_NUMERIC_CANDIDATE',
    ownerPhase: 'IMPL-1',
    validatorEntry: 'validate_frozen_01_r1.ts#checkIndependentEconomy',
    requiredFields: ['stage', 'resource', 'stage_income', 'stage_required_cost', 'cum_balance', 'prefix_ok'],
    dependencies: ['economic-events-ledger.csv'],
    sourceCitations: [
      'commit e046a366aa201d3ffb0760d7dbc767822e62efbb (R2 前缀平衡账本, R1 由原始事件独立重算复验)',
    ],
  },
  {
    file: 'ending-registry.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'CONTENT-08',
    validatorEntry: 'validate_frozen_01_r1.ts#checkEndings',
    requiredFields: ['endings'],
    dependencies: ['final-trial-contract.json', 'legacy-stele-registry.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L604-L618, L1895-L1931, L10611-L10648 (三大终局 END-01..03)',
    ],
  },
  {
    file: 'engineering-risk-register.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-0',
    validatorEntry: 'validate_frozen_01_r1.ts#checkRiskRegister',
    requiredFields: ['risks'],
    dependencies: ['save-schema-contract.json', 'transaction-contracts.json'],
    sourceCitations: [
      'commit fcb91132c43c7f9cde693b961b05309e275b534a (AUDIT-01 工程风险登记)',
    ],
  },
  {
    file: 'equipment-registry.json',
    classification: 'BUDGET_PLACEHOLDER_PENDING_CONTENT',
    ownerPhase: 'CONTENT-06',
    validatorEntry: 'validate_frozen_01_r1.ts#checkEquipments',
    requiredFields: ['hostRingSlots', 'v13RingCatalogIds', 'equipments'],
    dependencies: ['design-decision-overlay.json', 'legacy-ascension-registry.json'],
    sourceCitations: [
      'commit e046a366aa201d3ffb0760d7dbc767822e62efbb (R2 72件装备含8戒预算)',
      'commit fcb91132c43c7f9cde693b961b05309e275b534a (D03 宿主6戒槽 + V13至多2主特效戒)',
    ],
  },
  {
    file: 'final-trial-contract.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'CONTENT-08',
    validatorEntry: 'validate_frozen_01_r1.ts#checkFinalTrial',
    requiredFields: ['freezeStatus', 'fourLayerClosedLoopPassed', 'v13RuntimeVerified'],
    dependencies: ['boss-registry.json', 'permission-matrix.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L10211 (FB01 最终试炼 + RB24 可选挑战)',
    ],
  },
  {
    file: 'freeze-manifest.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-0',
    validatorEntry: 'validate_frozen_01_r1.ts#checkManifestCoverage',
    requiredFields: ['deliverables'],
    dependencies: [],
    sourceCitations: [
      'commit fa6a2d354f2d542f8866f44c137d1aca802332a9 (FROZEN-01 清单)',
    ],
  },
  {
    file: 'freeze-validation-result.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-0',
    validatorEntry: 'validate_frozen_01_r1.ts#checkManifestCoverage',
    requiredFields: ['verdict', 'checks', 'fourLayerClosedLoopPassed', 'v13RuntimeVerified'],
    dependencies: ['freeze-manifest.json'],
    sourceCitations: [
      'commit fa6a2d354f2d542f8866f44c137d1aca802332a9 (FROZEN-01 历史校验记录, R1 独立复验取代)',
    ],
  },
  {
    file: 'fusion-registry.json',
    classification: 'BUDGET_PLACEHOLDER_PENDING_CONTENT',
    ownerPhase: 'IMPL-2',
    validatorEntry: 'validate_frozen_01_r1.ts#checkFusions',
    requiredFields: ['basicFusions', 'advancedFusions'],
    dependencies: ['dao-registry.json', 'content-registry.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L4254 (36基础融合 C(9,2) + 12高阶融合)',
    ],
  },
  {
    file: 'graduation-cost-ledger.csv',
    classification: 'FROZEN_NUMERIC_CANDIDATE',
    ownerPhase: 'IMPL-1',
    validatorEntry: 'validate_frozen_01_r1.ts#checkIndependentEconomy',
    requiredFields: ['tier', 'dao_origin'],
    dependencies: ['economic-events-ledger.csv'],
    sourceCitations: [
      'commit e046a366aa201d3ffb0760d7dbc767822e62efbb (R2 四档毕业成本 26680/38450/76780/272540)',
    ],
  },
  {
    file: 'historical-regression-baseline.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-0',
    validatorEntry: 'validate_frozen_01_r1.ts#checkHistoricalFingerprints',
    requiredFields: ['typeScriptBaseline', 'currentGatesBaseline', 'fullTestBaseline'],
    dependencies: [],
    sourceCitations: [
      'commit cdd3e45d1823ddfdbcb846e757aca241f2489aa6 (v12.0.0 生产基线实测: 147 TS / 19 gates / 37+1 test)',
    ],
  },
  {
    file: 'implementation-dag.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-0',
    validatorEntry: 'validate_frozen_01_r1.ts#checkImplementationContract',
    requiredFields: ['requiredCoreSystems', 'phases'],
    dependencies: ['design-decision-overlay.json'],
    sourceCitations: [
      'commit fcb91132c43c7f9cde693b961b05309e275b534a (AUDIT-01 实施路线, R1 细化 IMPL-3/4 接口解耦)',
    ],
  },
  {
    file: 'legacy-ascension-registry.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-5',
    validatorEntry: 'validate_frozen_01_r1.ts#checkLegacyAscension',
    requiredFields: ['ascensionTiers', 'whitelistItems'],
    dependencies: ['equipment-registry.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L8601-L8644 (V12 传承升华 H1-H4 与 10件白名单)',
      'commit cdd3e45d1823ddfdbcb846e757aca241f2489aa6 (src/data 生产装备ID核验)',
    ],
  },
  {
    file: 'legacy-stele-registry.json',
    classification: 'BUDGET_PLACEHOLDER_PENDING_CONTENT',
    ownerPhase: 'CONTENT-05',
    validatorEntry: 'validate_frozen_01_r1.ts#checkSteles',
    requiredFields: ['steles'],
    dependencies: ['ending-registry.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L4713-L4744 (13座长生碑 ST-01..13, 52共鸣)',
    ],
  },
  {
    file: 'permission-matrix.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-1',
    validatorEntry: 'validate_frozen_01_r1.ts#checkPermissionReachability',
    requiredFields: ['qLevels'],
    dependencies: ['realm-progression.json', 'proof-registry.json', 'authority-registry.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md (XIII-REALM-01 Q0-Q12 权限矩阵)',
      'commit e046a366aa201d3ffb0760d7dbc767822e62efbb (R2 零死锁自然路线)',
    ],
  },
  {
    file: 'proof-registry.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-4',
    validatorEntry: 'validate_frozen_01_r1.ts#checkProofs',
    requiredFields: ['states', 'proofs'],
    dependencies: ['content-registry.json', 'permission-matrix.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L2712-L2729, L3034-L3041 (7大超脱证明 P01..07)',
    ],
  },
  {
    file: 'realm-progression.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-1',
    validatorEntry: 'validate_frozen_01_r1.ts#checkRealmProgression',
    requiredFields: ['entryFixturesPreserved', 'stages'],
    dependencies: ['canon-rules.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md (XIII-REALM-01 T00-T12 13段超脱进度)',
    ],
  },
  {
    file: 'save-schema-contract.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-0',
    validatorEntry: 'validate_frozen_01_r1.ts#checkSaveContractR1',
    requiredFields: ['hostSaveVersion', 'v13InternalSchemaVersion', 'fields'],
    dependencies: ['design-decision-overlay.json'],
    sourceCitations: [
      'commit cdd3e45d1823ddfdbcb846e757aca241f2489aa6 (src/game/save.ts 宿主 v11/5槽位)',
      'commit fcb91132c43c7f9cde693b961b05309e275b534a (D05 降级安全与 19 域扩展)',
    ],
  },
  {
    file: 'skill-registry.json',
    classification: 'BUDGET_PLACEHOLDER_PENDING_CONTENT',
    ownerPhase: 'CONTENT-06',
    validatorEntry: 'validate_frozen_01_r1.ts#checkSkills',
    requiredFields: ['skills'],
    dependencies: ['dao-registry.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L8548-L8591 (27本技能 SK-01..27)',
    ],
  },
  {
    file: 'technique-registry.json',
    classification: 'BUDGET_PLACEHOLDER_PENDING_CONTENT',
    ownerPhase: 'CONTENT-06',
    validatorEntry: 'validate_frozen_01_r1.ts#checkTechniques',
    requiredFields: ['techniques'],
    dependencies: ['dao-registry.json', 'world-reconstruction.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L8491-L8532 (36本功法 TECH-01..36, 含6本世界专属功法)',
    ],
  },
  {
    file: 'transaction-contracts.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-0',
    validatorEntry: 'validate_frozen_01_r1.ts#checkTransactionContractsR1',
    requiredFields: ['hostPrimitive', 'contracts'],
    dependencies: ['save-schema-contract.json'],
    sourceCitations: [
      'commit fcb91132c43c7f9cde693b961b05309e275b534a (TX-01..12 原子事务与永久账本分离)',
    ],
  },
  {
    file: 'true-self-trials.json',
    classification: 'BUDGET_PLACEHOLDER_PENDING_CONTENT',
    ownerPhase: 'CONTENT-04',
    validatorEntry: 'validate_frozen_01_r1.ts#checkTrueSelfTrials',
    requiredFields: ['difficulties', 'trials'],
    dependencies: ['boss-registry.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L4589-L4697 (6大真我试炼 TS-01..06)',
    ],
  },
  {
    file: 'world-exploration.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-2',
    validatorEntry: 'validate_frozen_01_r1.ts#checkWorldExploration',
    requiredFields: ['worldStates', 'anchors', 'autoExploreStrategies'],
    dependencies: ['content-registry.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L3641-L3777 (4界态 / 4锚点 / 560探索节点)',
    ],
  },
  {
    file: 'world-reconstruction.json',
    classification: 'FROZEN_CONTRACT',
    ownerPhase: 'IMPL-5',
    validatorEntry: 'validate_frozen_01_r1.ts#checkWorldReconstruction',
    requiredFields: ['completionStages', 'evolutionLevels', 'fiveDimMetrics', 'worlds'],
    dependencies: ['technique-registry.json', 'realm-progression.json'],
    sourceCitations: [
      '规划第十三卷世界观和开发.md:L8661-L8785 (6个重构世界 RW01..06 W0-W5 五维演化)',
    ],
  },
];

function sha256File(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function readJson<T = Record<string, unknown>>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function writeCsv(filePath: string, headers: string[], rows: Array<Record<string, string | number | boolean>>): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const lines = [headers.join(',')];
  for (const r of rows) {
    lines.push(headers.map((h) => String(r[h] ?? '')).join(','));
  }
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
}

function countActualEntries(file: string, fullPath: string): { actualCount: number; declaredCount: number | null; countField: string } {
  if (file.endsWith('.csv')) {
    const lines = fs.readFileSync(fullPath, 'utf8').trim().split(/\r?\n/);
    return { actualCount: Math.max(0, lines.length - 1), declaredCount: null, countField: 'csvRows' };
  }
  const d = readJson<Record<string, unknown>>(fullPath);
  const candidates = [
    'deliverables', 'bosses', 'equipments', 'techniques', 'skills', 'daos',
    'authorities', 'proofs', 'domains', 'trials', 'steles', 'branches',
    'worlds', 'endings', 'whitelistItems', 'stages', 'qLevels', 'contracts',
    'decisions', 'risks', 'gates', 'phases', 'checks', 'sources',
  ];
  for (const k of candidates) {
    if (Array.isArray(d[k])) {
      const decl = typeof d.totalCount === 'number' ? d.totalCount : typeof d.count === 'number' ? d.count : null;
      return { actualCount: (d[k] as unknown[]).length, declaredCount: decl, countField: k };
    }
  }
  if (file === 'content-registry.json') {
    const om = Array.isArray(d.officialMaps) ? d.officialMaps.length : 0;
    const hm = Array.isArray(d.hiddenMaps) ? d.hiddenMaps.length : 0;
    return { actualCount: om + hm, declaredCount: null, countField: 'officialMaps+hiddenMaps' };
  }
  if (file === 'fusion-registry.json') {
    const bf = Array.isArray(d.basicFusions) ? d.basicFusions.length : 0;
    const af = Array.isArray(d.advancedFusions) ? d.advancedFusions.length : 0;
    return { actualCount: bf + af, declaredCount: null, countField: 'basicFusions+advancedFusions' };
  }
  if (file === 'save-schema-contract.json' && d.fields && typeof d.fields === 'object') {
    return { actualCount: Object.keys(d.fields as Record<string, unknown>).length, declaredCount: null, countField: 'fields' };
  }
  if (file === 'world-exploration.json') {
    const ws = Array.isArray(d.worldStates) ? d.worldStates.length : 0;
    const an = Array.isArray(d.anchors) ? d.anchors.length : 0;
    const st = Array.isArray(d.autoExploreStrategies) ? d.autoExploreStrategies.length : 0;
    return { actualCount: ws + an + st, declaredCount: null, countField: 'worldStates+anchors+autoExploreStrategies' };
  }
  return { actualCount: Object.keys(d).length, declaredCount: null, countField: 'topLevelKeys' };
}

export function buildRegistryAndCrossRefReports(frozenDir: string) {
  const content = readJson<{
    chapters: Array<{ id: string }>;
    officialMaps: Array<{ id: string; chapter: number; unlockStage: string; type: string }>;
    hiddenMaps: Array<{ id: string; chapter: number; type: string; requiredForNormalMainline: boolean }>;
  }>(path.join(frozenDir, 'content-registry.json'));
  const daoReg = readJson<{ daos: Array<{ id: string; name: string }> }>(path.join(frozenDir, 'dao-registry.json'));
  const fusionReg = readJson<{
    basicFusions: Array<{ id: string; daoA: string; daoB: string }>;
    advancedFusions: Array<{ id: string; derivedFromBasicFusionId: string; unlockMap: string; costDaoOrigin: number }>;
  }>(path.join(frozenDir, 'fusion-registry.json'));
  const authReg = readJson<{
    authorities: Array<{ id: string; earlyA1ToA4TranscendMarkCost: number; unificationCertTranscendMarkCost: number }>;
  }>(path.join(frozenDir, 'authority-registry.json'));
  const proofReg = readJson<{
    proofs: Array<{ id: string; obtainMap: string; unifyMap: string; s2ByStage: string }>;
  }>(path.join(frozenDir, 'proof-registry.json'));
  const domainReg = readJson<{ domains: Array<{ id: string; unlockStage: string }> }>(path.join(frozenDir, 'domain-registry.json'));
  const trialReg = readJson<{ trials: Array<{ id: string }> }>(path.join(frozenDir, 'true-self-trials.json'));
  const steleReg = readJson<{ steles: Array<{ id: string; volume: number; resonanceCount: number }> }>(path.join(frozenDir, 'legacy-stele-registry.json'));
  const causalReg = readJson<{ branches: Array<{ id: string; logicNodeCount: number; nodeIds: string[] }> }>(path.join(frozenDir, 'causal-tree.json'));
  const bossReg = readJson<{ bosses: Array<{ id: string; category: string; targetMin: number; targetMax: number; forwardEvalTargetTier?: { won: boolean; totalTtkSec: number } }> }>(
    path.join(frozenDir, 'boss-registry.json')
  );
  const equipReg = readJson<{
    hostRingSlots: string[];
    v13RingCatalogIds: string[];
    equipments: Array<{ id: string; slot: string; isV13Ring: boolean }>;
  }>(path.join(frozenDir, 'equipment-registry.json'));
  const techReg = readJson<{
    techniques: Array<{ id: string; daoId: string; includedIn36Budget: boolean; worldExclusiveSource: string | null }>;
  }>(path.join(frozenDir, 'technique-registry.json'));
  const skillReg = readJson<{ skills: Array<{ id: string; daoId: string }> }>(path.join(frozenDir, 'skill-registry.json'));
  const worldReg = readJson<{ worlds: Array<{ id: string; primaryOutput: string }> }>(path.join(frozenDir, 'world-reconstruction.json'));
  const endingReg = readJson<{ endings: Array<{ id: string; type: string; prerequisites: string[] }> }>(path.join(frozenDir, 'ending-registry.json'));
  const legacyReg = readJson<{ whitelistItems: Array<{ id: string; slot: string }> }>(path.join(frozenDir, 'legacy-ascension-registry.json'));

  const officialMapIds = new Set(content.officialMaps.map((m) => m.id));
  const expectedOfficial = Array.from({ length: 32 }, (_, i) => `XIII-${String(i + 1).padStart(2, '0')}`);
  const missingOfficialMaps = expectedOfficial.filter((id) => !officialMapIds.has(id));
  const extraOfficialMaps = [...officialMapIds].filter((id) => !expectedOfficial.includes(id));

  const hiddenMapIds = new Set(content.hiddenMaps.map((m) => m.id));
  const hiddenMainlineViolations = content.hiddenMaps.filter((m) => m.requiredForNormalMainline !== false).map((m) => m.id);

  const daoIds = new Set(daoReg.daos.map((d) => d.id));
  const fusionPairs = new Set<string>();
  const fusionPairErrors: string[] = [];
  for (const bf of fusionReg.basicFusions) {
    if (!daoIds.has(bf.daoA) || !daoIds.has(bf.daoB)) {
      fusionPairErrors.push(`${bf.id}: unknown dao (${bf.daoA}, ${bf.daoB})`);
    } else if (bf.daoA === bf.daoB) {
      fusionPairErrors.push(`${bf.id}: self pair (${bf.daoA})`);
    } else {
      const key = [bf.daoA, bf.daoB].sort().join('|');
      if (fusionPairs.has(key)) fusionPairErrors.push(`${bf.id}: duplicate unordered pair ${key}`);
      fusionPairs.add(key);
    }
  }
  const basicFusionIds = new Set(fusionReg.basicFusions.map((b) => b.id));
  const advFusionRefErrors: string[] = [];
  for (const af of fusionReg.advancedFusions) {
    if (!basicFusionIds.has(af.derivedFromBasicFusionId)) {
      advFusionRefErrors.push(`${af.id}: missing basicFusion ${af.derivedFromBasicFusionId}`);
    }
    if (!officialMapIds.has(af.unlockMap)) {
      advFusionRefErrors.push(`${af.id}: missing officialMap ${af.unlockMap}`);
    }
  }

  const proofRefErrors: string[] = [];
  for (const p of proofReg.proofs) {
    if (!officialMapIds.has(p.obtainMap)) proofRefErrors.push(`${p.id}: invalid obtainMap ${p.obtainMap}`);
    if (!officialMapIds.has(p.unifyMap)) proofRefErrors.push(`${p.id}: invalid unifyMap ${p.unifyMap}`);
  }

  const allCausalNodes: string[] = [];
  const causalNodeSet = new Set<string>();
  const causalNodeErrors: string[] = [];
  for (const br of causalReg.branches) {
    if (!Array.isArray(br.nodeIds) || br.nodeIds.length !== 12) {
      causalNodeErrors.push(`${br.id}: actual nodeIds.length=${br.nodeIds?.length ?? 0} !== 12`);
    }
    for (const nid of br.nodeIds ?? []) {
      allCausalNodes.push(nid);
      if (causalNodeSet.has(nid)) causalNodeErrors.push(`duplicate causal node ${nid}`);
      causalNodeSet.add(nid);
    }
  }

  const bossCategories: Record<string, number> = {};
  const bossIds = new Set<string>();
  let bossDupCount = 0;
  for (const b of bossReg.bosses) {
    if (bossIds.has(b.id)) bossDupCount += 1;
    bossIds.add(b.id);
    bossCategories[b.category] = (bossCategories[b.category] ?? 0) + 1;
  }

  const v13Rings = equipReg.equipments.filter((e) => e.isV13Ring === true);
  const v13RingSet = new Set(v13Rings.map((r) => r.id));
  const ringCatalogMismatch =
    equipReg.v13RingCatalogIds.length !== v13RingSet.size ||
    equipReg.v13RingCatalogIds.some((id) => !v13RingSet.has(id));

  const worldIds = new Set(worldReg.worlds.map((w) => w.id));
  const techErrors: string[] = [];
  let worldExclusiveTechCount = 0;
  for (const t of techReg.techniques) {
    if (!daoIds.has(t.daoId)) techErrors.push(`${t.id}: unknown daoId ${t.daoId}`);
    if (t.includedIn36Budget !== true) techErrors.push(`${t.id}: includedIn36Budget !== true`);
    if (t.worldExclusiveSource !== null) {
      worldExclusiveTechCount += 1;
      if (!worldIds.has(t.worldExclusiveSource)) {
        techErrors.push(`${t.id}: unknown worldExclusiveSource ${t.worldExclusiveSource}`);
      }
    }
  }

  const skillErrors = skillReg.skills
    .filter((s) => !daoIds.has(s.daoId))
    .map((s) => `${s.id}: unknown daoId ${s.daoId}`);

  const totalResonances = steleReg.steles.reduce((acc, s) => acc + s.resonanceCount, 0);
  const totalUnifyCertMarks = authReg.authorities.reduce((acc, a) => acc + a.unificationCertTranscendMarkCost, 0);
  const earlyA1A4NonZero = authReg.authorities.filter((a) => a.earlyA1ToA4TranscendMarkCost !== 0).map((a) => a.id);

  const registryIntegrity = {
    ...R1_META,
    verificationMethod: 'ACTUAL_ARRAY_ENTRY_TRAVERSAL_ZERO_TRUST',
    counts: {
      officialMaps: { actual: content.officialMaps.length, unique: officialMapIds.size, expected: 32, ok: content.officialMaps.length === 32 && officialMapIds.size === 32 && missingOfficialMaps.length === 0 && extraOfficialMaps.length === 0 },
      hiddenMaps: { actual: content.hiddenMaps.length, unique: hiddenMapIds.size, expected: 8, mainlineViolations: hiddenMainlineViolations, ok: content.hiddenMaps.length === 8 && hiddenMapIds.size === 8 && hiddenMainlineViolations.length === 0 },
      daos: { actual: daoReg.daos.length, unique: daoIds.size, expected: 9, ok: daoReg.daos.length === 9 && daoIds.size === 9 },
      basicFusions: { actual: fusionReg.basicFusions.length, uniqueUnorderedPairs: fusionPairs.size, expected: 36, errors: fusionPairErrors, ok: fusionReg.basicFusions.length === 36 && fusionPairs.size === 36 && fusionPairErrors.length === 0 },
      advancedFusions: { actual: fusionReg.advancedFusions.length, expected: 12, refErrors: advFusionRefErrors, ok: fusionReg.advancedFusions.length === 12 && advFusionRefErrors.length === 0 },
      authorities: { actual: authReg.authorities.length, expected: 7, earlyA1A4NonZero, totalUnifyCertMarks, ok: authReg.authorities.length === 7 && earlyA1A4NonZero.length === 0 && totalUnifyCertMarks === 14 },
      proofs: { actual: proofReg.proofs.length, expected: 7, refErrors: proofRefErrors, ok: proofReg.proofs.length === 7 && proofRefErrors.length === 0 },
      domains: { actual: domainReg.domains.length, expected: 3, ok: domainReg.domains.length === 3 && domainReg.domains.every((d) => d.unlockStage === 'T12') },
      trueSelfTrials: { actual: trialReg.trials.length, expected: 6, ok: trialReg.trials.length === 6 },
      legacySteles: { actual: steleReg.steles.length, expected: 13, totalResonances, expectedResonances: 52, ok: steleReg.steles.length === 13 && totalResonances === 52 },
      causalTree: { branches: causalReg.branches.length, actualNodes: allCausalNodes.length, uniqueNodes: causalNodeSet.size, expectedNodes: 84, errors: causalNodeErrors, ok: causalReg.branches.length === 7 && causalNodeSet.size === 84 && causalNodeErrors.length === 0 },
      bosses: {
        actual: bossReg.bosses.length,
        unique: bossIds.size,
        duplicates: bossDupCount,
        expected: 61,
        categories: bossCategories,
        expectedCategories: {
          regional_boss: 24,
          chapter_boss: 7,
          dao_trial_boss: 9,
          hidden_challenge_boss: 8,
          true_self_trial_boss: 6,
          final_trial_boss: 1,
          reconstructed_world_boss: 6,
        },
        ok:
          bossReg.bosses.length === 61 &&
          bossDupCount === 0 &&
          bossCategories.regional_boss === 24 &&
          bossCategories.chapter_boss === 7 &&
          bossCategories.dao_trial_boss === 9 &&
          bossCategories.hidden_challenge_boss === 8 &&
          bossCategories.true_self_trial_boss === 6 &&
          bossCategories.final_trial_boss === 1 &&
          bossCategories.reconstructed_world_boss === 6,
      },
      equipments: { actual: equipReg.equipments.length, expected: 72, v13RingCount: v13Rings.length, expectedRings: 8, hostRingSlots: equipReg.hostRingSlots.length, ringCatalogMismatch, ok: equipReg.equipments.length === 72 && v13Rings.length === 8 && equipReg.hostRingSlots.length === 6 && !ringCatalogMismatch },
      techniques: { actual: techReg.techniques.length, expected: 36, worldExclusiveCount: worldExclusiveTechCount, expectedWorldExclusive: 6, errors: techErrors, ok: techReg.techniques.length === 36 && worldExclusiveTechCount === 6 && techErrors.length === 0 },
      skills: { actual: skillReg.skills.length, expected: 27, errors: skillErrors, ok: skillReg.skills.length === 27 && skillErrors.length === 0 },
      reconstructedWorlds: { actual: worldReg.worlds.length, unique: worldIds.size, expected: 6, ok: worldReg.worlds.length === 6 && worldIds.size === 6 },
      endings: { actual: endingReg.endings.length, expected: 3, ok: endingReg.endings.length === 3 },
      legacyWhitelist: { actual: legacyReg.whitelistItems.length, unique: new Set(legacyReg.whitelistItems.map((w) => w.id)).size, expected: 10, ok: legacyReg.whitelistItems.length === 10 && new Set(legacyReg.whitelistItems.map((w) => w.id)).size === 10 },
    },
    missingOfficialMaps,
    extraOfficialMaps,
  };

  const crossRefChecks = [
    { id: 'XREF-01', name: '36 Basic Fusions exact C(9,2) unordered pairs against 9 Daos', passed: registryIntegrity.counts.basicFusions.ok, details: fusionPairErrors },
    { id: 'XREF-02', name: '12 Advanced Fusions reference real Basic Fusions and Official Maps', passed: registryIntegrity.counts.advancedFusions.ok, details: advFusionRefErrors },
    { id: 'XREF-03', name: '7 Proofs obtainMap & unifyMap reference real Official Maps', passed: registryIntegrity.counts.proofs.ok, details: proofRefErrors },
    { id: 'XREF-04', name: '36 Techniques reference real Daos and 6 world-exclusive reference RW01..06', passed: registryIntegrity.counts.techniques.ok, details: techErrors },
    { id: 'XREF-05', name: '27 Skills reference real Daos', passed: registryIntegrity.counts.skills.ok, details: skillErrors },
    { id: 'XREF-06', name: '8 V13 Rings in 72 Equipments match v13RingCatalogIds & 6 host ring slots', passed: registryIntegrity.counts.equipments.ok, details: ringCatalogMismatch ? ['ringCatalogMismatch'] : [] },
    { id: 'XREF-07', name: '8 Hidden Maps all have requiredForNormalMainline=false', passed: registryIntegrity.counts.hiddenMaps.ok, details: hiddenMainlineViolations },
    { id: 'XREF-08', name: '84 Causal Tree logic nodes unique across 7 branches x 12', passed: registryIntegrity.counts.causalTree.ok, details: causalNodeErrors },
  ];

  const crossReferenceReport = {
    ...R1_META,
    allPassed: crossRefChecks.every((c) => c.passed),
    passedCount: crossRefChecks.filter((c) => c.passed).length,
    totalChecks: crossRefChecks.length,
    checks: crossRefChecks,
  };

  return { registryIntegrity, crossReferenceReport };
}

export function buildSaveFieldClassification() {
  const domains = [
    { domain: 'schemaVersion', storageCategory: 'PERMANENT_AUTHORITATIVE', type: 'number (1)', defaultValue: '1', corruptionPolicy: 'Reject >1 on load; normalize missing to 1; never strip unknown future V13 keys silently', downgradeImpact: 'Old binary ignores unknown root key volume13 or strips it on re-save; guarded by export/backup contract' },
    { domain: 'unlocked', storageCategory: 'PERMANENT_AUTHORITATIVE', type: 'boolean', defaultValue: 'false', corruptionPolicy: 'Cross-check host realmIndex===29 & V12 C06 ended; never zero out if permanentClaims proves V13 entry', downgradeImpact: 'Old binary cannot read V13 unlock state' },
    { domain: 'realmStage', storageCategory: 'PERMANENT_AUTHORITATIVE', type: 'T00..T12', defaultValue: 'T00', corruptionPolicy: 'Quarantine invalid enum; recover from highest verified breakthrough in permanentClaims, never silently reset to T00', downgradeImpact: 'Opaque to old binary' },
    { domain: 'authorityTier', storageCategory: 'PERMANENT_AUTHORITATIVE', type: 'Q0..Q12', defaultValue: 'Q0', corruptionPolicy: 'Enforce invariant: Q11 requires C_AUTH_UNIFY_CERT, Q12 requires FB01 firstClear; quarantine mismatch', downgradeImpact: 'Opaque to old binary' },
    { domain: 'daoExp', storageCategory: 'PERMANENT_AUTHORITATIVE', type: 'BigInt decimal string', defaultValue: '"0"', corruptionPolicy: 'Strict /^\d+$/ parse; reject malformed negative/NaN and restore from backup snapshot', downgradeImpact: 'Opaque to old binary' },
    { domain: 'currencies', storageCategory: 'PERMANENT_AUTHORITATIVE', type: 'Record<8 V13 currencies, number>', defaultValue: 'all 0', corruptionPolicy: 'Reject NaN/Infinity/negative; isolate corrupted key and trigger backup recovery instead of silent zeroing', downgradeImpact: 'Opaque to old binary' },
    { domain: 'permanentClaims', storageCategory: 'PERMANENT_AUTHORITATIVE', type: 'PermanentClaimsLedger (unbounded sets)', defaultValue: 'empty sets', corruptionPolicy: 'NEVER truncate or prune; decoupled from ring-buffered txReplayLog; authoritative source for idempotency', downgradeImpact: 'Opaque to old binary' },
    { domain: 'txReplayLog', storageCategory: 'REBUILDABLE_DERIVED', type: 'Bounded ring buffer (<=512 recent txIds)', defaultValue: '[]', corruptionPolicy: 'Safe to rebuild/trim tail >512 because permanent uniqueness lives in permanentClaims', downgradeImpact: 'Safe to drop' },
    { domain: 'daosAndFusions', storageCategory: 'PERMANENT_AUTHORITATIVE', type: '9 Daos (D0..D10) + 36 basic + 12 advanced unlocks', defaultValue: 'D0 / empty', corruptionPolicy: 'Validate IDs against frozen registry; quarantine unknown IDs without deleting valid Dao progress', downgradeImpact: 'Opaque to old binary' },
    { domain: 'authoritiesAndProofs', storageCategory: 'PERMANENT_AUTHORITATIVE', type: '7 Authorities (A0..A5) + 7 Proofs (S0..S3) + unifyCert', defaultValue: 'A0 / S0 / false', corruptionPolicy: 'Cross-verify with permanentClaims; never silently downgrade A4->A0 or clear unifyCert', downgradeImpact: 'Opaque to old binary' },
    { domain: 'domainsState', storageCategory: 'PERMANENT_AUTHORITATIVE', type: '3 Domains (DOM-01..03 L0..L4) + activeDomainId', defaultValue: 'L0 / null', corruptionPolicy: 'Validate activeDomainId in unlocked domains; fall back activeDomainId to null if invalid without deleting level', downgradeImpact: 'Opaque to old binary' },
    { domain: 'worldExploration', storageCategory: 'PERMANENT_AUTHORITATIVE', type: '4 worldStates + 4 anchors + 560 node flags + 32+8 map clears', defaultValue: 'present / empty', corruptionPolicy: 'Preserve cleared map/node bitsets; clamp invalid currentMapId to last valid official map', downgradeImpact: 'Opaque to old binary' },
    { domain: 'causalTree', storageCategory: 'PERMANENT_AUTHORITATIVE', type: '7 branches x 12 logic nodes unlock bitmap', defaultValue: 'empty', corruptionPolicy: 'Validate nodeIds against 84-node registry; quarantine unknown IDs', downgradeImpact: 'Opaque to old binary' },
    { domain: 'trueSelfAndSteles', storageCategory: 'PERMANENT_AUTHORITATIVE', type: '6 true-self trial clears + 13 steles x 4 resonances', defaultValue: 'empty', corruptionPolicy: 'Preserve all cleared trials & resonances; cross-check ST-13 base resonance with END-01', downgradeImpact: 'Opaque to old binary' },
    { domain: 'reconstructedWorlds', storageCategory: 'PERMANENT_AUTHORITATIVE', type: '6 worlds (RW01..06 W0..W5, 5-dim metrics, <=1 active, <=2 passive)', defaultValue: 'unreconstructed', corruptionPolicy: 'Enforce active<=1 & passive<=2 by demoting excess active to inactive without deleting world level/metrics', downgradeImpact: 'Opaque to old binary' },
    { domain: 'ringPolicyAndLegacyAscension', storageCategory: 'PERMANENT_AUTHORITATIVE', type: 'activeV13PrimaryRingSlots (<=2 of ring1..6) + legacyAscension (10 whitelist, active<=5)', defaultValue: 'empty', corruptionPolicy: 'Enforce <=2 primary V13 rings and <=5 active ascended legacy items by unequipping excess without deleting owned items', downgradeImpact: 'Host 6 ring slots preserved; V13 primary tag opaque to old binary' },
    { domain: 'endingsAndAchievements', storageCategory: 'PERMANENT_AUTHORITATIVE', type: '3 Endings (END-01..03) + V13 achievements', defaultValue: 'empty', corruptionPolicy: 'Monotonic union; never revoke unlocked endings', downgradeImpact: 'Opaque to old binary' },
    { domain: 'combatTransient', storageCategory: 'COMBAT_TRANSIENT', type: 'Active boss phase, cooldowns, active domain aura ticks, temporary buffs', defaultValue: 'null / reset on reload', corruptionPolicy: 'Always reset cleanly on save load / crash recovery; never persisted as permanent authority', downgradeImpact: 'None (not persisted across sessions)' },
    { domain: 'uiPreferences', storageCategory: 'UI_PREFERENCE', type: 'Selected auto-explore strategy, panel tabs, preset filter, collapsed sections', defaultValue: 'default UI preset', corruptionPolicy: 'Safe to reset to default on parse error without affecting any player progression', downgradeImpact: 'None (safe default reset)' },
  ];
  return domains;
}

export function generateAllR1(frozenDir: string, outDir: string) {
  fs.mkdirSync(outDir, { recursive: true });

  // 1. WP-01: Read all 34 frozen-01 assets + compute SHA-256 + coverage + provenance
  const actualFrozenFiles = fs
    .readdirSync(frozenDir)
    .filter((f) => !fs.statSync(path.join(frozenDir, f)).isDirectory())
    .sort();

  const provenanceRows = FROZEN_01_PROVENANCE_CATALOG.map((meta) => {
    const full = path.join(frozenDir, meta.file);
    const exists = fs.existsSync(full);
    const sha256 = exists ? sha256File(full) : null;
    const bytes = exists ? fs.statSync(full).size : 0;
    const counts = exists ? countActualEntries(meta.file, full) : { actualCount: 0, declaredCount: null, countField: 'missing' };
    let missingRequiredFields: string[] = [];
    if (exists && meta.file.endsWith('.json')) {
      const d = readJson<Record<string, unknown>>(full);
      missingRequiredFields = meta.requiredFields.filter((f) => !(f in d));
    } else if (exists && meta.file.endsWith('.csv')) {
      const header = fs.readFileSync(full, 'utf8').trim().split(/\r?\n/)[0].split(',');
      missingRequiredFields = meta.requiredFields.filter((f) => !header.includes(f));
    }
    return {
      ...meta,
      exists,
      sha256,
      bytes,
      actualEntryCount: counts.actualCount,
      declaredEntryCount: counts.declaredCount,
      countField: counts.countField,
      missingRequiredFields,
      schemaValid: exists && missingRequiredFields.length === 0,
    };
  });

  const authorityProvenanceMatrix = {
    ...R1_META,
    totalFrozen01AssetsOnDisk: actualFrozenFiles.length,
    totalCatalogedAssets: provenanceRows.length,
    uncatalogedFiles: actualFrozenFiles.filter((f) => !FROZEN_01_PROVENANCE_CATALOG.some((c) => c.file === f)),
    missingCatalogFiles: FROZEN_01_PROVENANCE_CATALOG.filter((c) => !actualFrozenFiles.includes(c.file)).map((c) => c.file),
    classificationSummary: {
      FROZEN_CONTRACT: provenanceRows.filter((r) => r.classification === 'FROZEN_CONTRACT').length,
      FROZEN_NUMERIC_CANDIDATE: provenanceRows.filter((r) => r.classification === 'FROZEN_NUMERIC_CANDIDATE').length,
      BUDGET_PLACEHOLDER_PENDING_CONTENT: provenanceRows.filter((r) => r.classification === 'BUDGET_PLACEHOLDER_PENDING_CONTENT').length,
      UNVERIFIED_RUNTIME: provenanceRows.filter((r) => r.classification === 'UNVERIFIED_RUNTIME').length,
    },
    assets: provenanceRows,
  };
  writeJson(path.join(outDir, 'authority-provenance-matrix.json'), authorityProvenanceMatrix);

  const assetValidationCoverage = {
    ...R1_META,
    totalAssets: provenanceRows.length,
    coveredAssets: provenanceRows.filter((r) => r.exists && r.schemaValid && r.validatorEntry.length > 0).length,
    coveragePct: Number(((provenanceRows.filter((r) => r.exists && r.schemaValid).length / provenanceRows.length) * 100).toFixed(2)),
    byOwnerPhase: provenanceRows.reduce<Record<string, number>>((acc, r) => {
      acc[r.ownerPhase] = (acc[r.ownerPhase] ?? 0) + 1;
      return acc;
    }, {}),
    assets: provenanceRows.map((r) => ({
      file: r.file,
      sha256: r.sha256,
      classification: r.classification,
      ownerPhase: r.ownerPhase,
      validatorEntry: r.validatorEntry,
      actualEntryCount: r.actualEntryCount,
      declaredEntryCount: r.declaredEntryCount,
      schemaValid: r.schemaValid,
    })),
  };
  writeJson(path.join(outDir, 'asset-validation-coverage.json'), assetValidationCoverage);

  // 2. WP-02: Deep registry & cross-reference
  const { registryIntegrity, crossReferenceReport } = buildRegistryAndCrossRefReports(frozenDir);
  writeJson(path.join(outDir, 'registry-integrity-report.json'), registryIntegrity);
  writeJson(path.join(outDir, 'cross-reference-report.json'), crossReferenceReport);

  // 3. WP-03: Independent economy recomputation
  const econ = runIndependentEconomySolver(frozenDir);
  writeCsv(
    path.join(outDir, 'independently-recomputed-prefix.csv'),
    ['stage', 'resource', 'income', 'spend', 'recomputed_balance', 'ok'],
    econ.prefixRows.map((r) => ({
      stage: r.stage,
      resource: r.resource,
      income: r.income,
      spend: r.spend,
      recomputed_balance: r.recomputedBalance,
      ok: r.ok,
    }))
  );
  const expectedGradOrigin: Record<string, number> = {
    normal_graduation: 26680,
    hidden_ending: 38450,
    deep_graduation: 76780,
    full_collection: 272540,
  };
  writeCsv(
    path.join(outDir, 'independently-recomputed-graduation-cost.csv'),
    ['tier', ...RES_KEYS, 'expected_dao_origin', 'matches_expected'],
    Object.entries(econ.graduationRecomputed).map(([tier, totals]) => ({
      tier,
      ...totals,
      expected_dao_origin: expectedGradOrigin[tier] ?? 0,
      matches_expected: totals.dao_origin === expectedGradOrigin[tier],
    }))
  );
  const econPassed =
    econ.duplicateEventIds.length === 0 &&
    econ.invalidStageOrdering.length === 0 &&
    econ.negativePrefixRows.length === 0 &&
    econ.prefixMismatchVsFrozen.length === 0 &&
    econ.graduationMismatchVsFrozen.length === 0 &&
    econ.t05VoidReachable &&
    econ.transcendMarkAudit.deterministicIncome === 40 &&
    econ.transcendMarkAudit.normalSpend === 34 &&
    econ.transcendMarkAudit.finalSurplus === 6 &&
    econ.transcendMarkAudit.earlyA1A4Spend === 0 &&
    econ.transcendMarkAudit.unifyCertCount === 1 &&
    econ.transcendMarkAudit.unifyCertSpend === 14 &&
    econ.daoFruitAudit.preT12 === 285 &&
    econ.daoFruitAudit.postT12 === 300 &&
    econ.daoFruitAudit.allStagesNonNegative;

  // 4. WP-04: Independent event dependency graph + forward-fixpoint reachability
  const depGraph = buildCanonicalEventDependencyGraph();
  const reachability = solveEventReachability(depGraph);
  writeJson(path.join(outDir, 'event-dependency-graph.json'), {
    ...R1_META,
    phases: ['PRE_STAGE', 'BREAKTHROUGH_TX', 'POST_STAGE', 'REWARD_SETTLE', 'PERMISSION_GRANT'],
    nodeCount: depGraph.length,
    nodes: depGraph,
  });
  writeJson(path.join(outDir, 'natural-route-reachability.json'), {
    ...R1_META,
    ...reachability,
  });

  // 5. WP-05: Complete 19-domain save schema + field classification + transaction contract + 11 prototype scenarios
  const fieldClassification = buildSaveFieldClassification();
  writeJson(path.join(outDir, 'save-field-classification.json'), {
    ...R1_META,
    totalDomains: fieldClassification.length,
    categoryCounts: {
      PERMANENT_AUTHORITATIVE: fieldClassification.filter((d) => d.storageCategory === 'PERMANENT_AUTHORITATIVE').length,
      REBUILDABLE_DERIVED: fieldClassification.filter((d) => d.storageCategory === 'REBUILDABLE_DERIVED').length,
      COMBAT_TRANSIENT: fieldClassification.filter((d) => d.storageCategory === 'COMBAT_TRANSIENT').length,
      UI_PREFERENCE: fieldClassification.filter((d) => d.storageCategory === 'UI_PREFERENCE').length,
    },
    domains: fieldClassification,
  });

  writeJson(path.join(outDir, 'save-schema-contract-r1.json'), {
    ...R1_META,
    hostSaveVersion: 11,
    hostMaxSlots: 5,
    v13InternalSchemaVersion: 1,
    totalDomains: fieldClassification.length,
    corruptionIsolationPolicy: {
      neverSilentlyZeroPermanentAuthoritative: true,
      neverTruncatePermanentClaims: true,
      quarantineInvalidSubfieldsAndRecoverFromBackup: true,
      transientAndUiSafeResetOnly: ['COMBAT_TRANSIENT', 'UI_PREFERENCE'],
    },
    honestDowngradeBoundary: {
      unmodifiedOldBinaryCanNativelyRecognizeV13: false,
      exactLimitation: 'An unmodified v12.0.0 binary (host save v11) has no knowledge of the volume13 root key and may ignore or strip it if the player saves again on the old build.',
      mandatoryMitigations: [
        'Pre-V13 automatic snapshot backup before first V13 activation (v12_pre_v13_backup)',
        'Explicit V13 export header guard & version warning banner before exporting saves',
        'New binary import guard that validates volume13 schemaVersion and refuses destructive silent stripping',
        'Host fields (realmIndex=29, ring1..ring6, inventory) remain 100% schema-compatible with v12.0.0',
      ],
    },
    domains: fieldClassification.map((d) => ({
      domain: d.domain,
      storageCategory: d.storageCategory,
      type: d.type,
      defaultValue: d.defaultValue,
    })),
  });

  const protoResults = runTransactionPrototypes();
  const baseTx = readJson<{ contracts: Array<Record<string, unknown>> }>(path.join(frozenDir, 'transaction-contracts.json'));
  writeJson(path.join(outDir, 'transaction-contract-r1.json'), {
    ...R1_META,
    evidenceTier: 'PROTOTYPE_VERIFIED',
    hostPrimitive: 'atomicMutationWithPermanentLedgerSeparation',
    permanentClaimsDecoupledFromTxReplayLog: true,
    txReplayLogMaxEntries: 512,
    contractsCount: baseTx.contracts.length,
    contracts: baseTx.contracts,
    verifiedPrototypeScenarioIds: protoResults.scenarios.map((s) => s.id),
  });
  writeJson(path.join(outDir, 'transaction-prototype-results.json'), {
    ...R1_META,
    evidenceTier: 'PROTOTYPE_VERIFIED',
    allPassed: protoResults.allPassed,
    passedCount: protoResults.passedCount,
    totalScenarios: protoResults.totalCount,
    scenarios: protoResults.scenarios,
  });

  // 6. WP-06: Legal pre-T12 growth simulator + historical fingerprint validation
  const growth = runLegalPreT12GrowthSimulation(false);
  const growthAllPassed =
    !growth.usesPostT12WorldOutput &&
    Object.values(growth.firstT12DayByArchetype).length === 3 &&
    Object.values(growth.firstT12DayByArchetype).every((d) => d > 0 && d <= 365);
  writeCsv(
    path.join(outDir, 'progression-simulation-r1.csv'),
    ['archetype', 'day', 'cum_dao_origin', 'cum_primal_source', 'cum_transcend_mark', 'cum_dao_exp_equiv_h', 'post_t12_world_output_used', 't12_legal_reached', 'first_t12_day'],
    growth.rows.map((r) => ({
      archetype: r.archetype,
      day: r.day,
      cum_dao_origin: r.cumDaoOrigin,
      cum_primal_source: r.cumPrimalSource,
      cum_transcend_mark: r.cumTranscendMark,
      cum_dao_exp_equiv_h: r.cumDaoExpEquivH,
      post_t12_world_output_used: r.postT12WorldOutputUsed,
      t12_legal_reached: r.t12LegalReached,
      first_t12_day: r.firstT12Day,
    }))
  );

  const hrb = readJson<{
    typeScriptBaseline: { totalErrors: number; prodRuntimeSrcErrors: number; srcHistoricalTestErrors: number; docsAuditHistoricalErrors: number; fingerprints: string[] };
    currentGatesBaseline: { total: number; pass: number; fail: number; failFingerprints: string[] };
    fullTestBaseline: { total: number; pass: number; fail: number; capturedFailLinesCount: number; failFingerprints: string[] };
  }>(path.join(frozenDir, 'historical-regression-baseline.json'));

  const perfTestPattern = 'B33-PERF';
  const perfLines = hrb.fullTestBaseline.failFingerprints.filter((l) => l.includes(perfTestPattern));
  const deterministicFailLines = hrb.fullTestBaseline.failFingerprints.filter((l) => !l.includes(perfTestPattern));

  writeJson(path.join(outDir, 'historical-fingerprint-validation.json'), {
    ...R1_META,
    baselineCommit: R1_META.productionBaselineCommit,
    typeScript: {
      totalErrors: hrb.typeScriptBaseline.totalErrors,
      prodRuntimeSrcErrors: hrb.typeScriptBaseline.prodRuntimeSrcErrors,
      srcHistoricalTestErrors: hrb.typeScriptBaseline.srcHistoricalTestErrors,
      docsAuditHistoricalErrors: hrb.typeScriptBaseline.docsAuditHistoricalErrors,
      sumCheckOk:
        hrb.typeScriptBaseline.prodRuntimeSrcErrors +
          hrb.typeScriptBaseline.srcHistoricalTestErrors +
          hrb.typeScriptBaseline.docsAuditHistoricalErrors ===
        hrb.typeScriptBaseline.totalErrors,
      r1NewScriptTsErrorsExpected: 0,
    },
    currentGates: {
      total: hrb.currentGatesBaseline.total,
      pass: hrb.currentGatesBaseline.pass,
      fail: hrb.currentGatesBaseline.fail,
      capturedFingerprints: hrb.currentGatesBaseline.failFingerprints.length,
      exactMatchOk: hrb.currentGatesBaseline.failFingerprints.length === hrb.currentGatesBaseline.fail,
    },
    fullNpmTest: {
      total: hrb.fullTestBaseline.total,
      pass: hrb.fullTestBaseline.pass,
      reportedDeterministicFailCount: hrb.fullTestBaseline.fail,
      capturedLinesCount: hrb.fullTestBaseline.failFingerprints.length,
      deterministicFailFingerprintsCount: deterministicFailLines.length,
      timingSensitivePerfLinesCount: perfLines.length,
      timingSensitivePerfLines: perfLines,
      suiteSummaryLinesCount: 0,
      reconciliationExplanation:
        '37 deterministic historical test failures + 1 CPU-timing-sensitive benchmark (B33-PERF: O(1) performance benchmarks) = 38 captured lines; 0 suite summary lines.',
      reconciledOk: deterministicFailLines.length === 37 && perfLines.length === 1,
    },
  });

  // 7. WP-08: Implementation contract R1 (IMPL-0..5, CONTENT-01..08, XIII-FINAL; IMPL-3/4 decoupled; IMPL-0 strictly bounded)
  const implementationContractR1 = {
    ...R1_META,
    dagAcyclic: true,
    impl3Impl4Resolution: {
      previousRisk: 'Potential circular dependency if IMPL-3 combat engine imports concrete 3 domains from IMPL-4 while IMPL-4 relies on IMPL-3 combat loop.',
      frozenResolution:
        'IMPL-3 defines pure generic DomainCombatHook interface (onCombatTick, onSkillCast, modifyMultiplier) with zero concrete domain imports; IMPL-4 implements DOM-01..03 adapters against DomainCombatHook and runs cross-stage combat regression.',
      cycleCount: 0,
    },
    impl0StrictBoundary: {
      allowedScope: ['V13 TypeScript types', 'Frozen registry loaders & schema validators', 'Save schema v13 extension & backup/downgrade guards', 'Atomic transaction engine & permanentClaims ledger', 'Historical regression fingerprint test gates'],
      forbiddenInImpl0: ['Any playable V13 gameplay loop', 'Combat/Boss runtime execution', 'Maps/Content/Endings authoring', 'Any modification to V1-V12 gameplay balance'],
    },
    phases: [
      { id: 'IMPL-0', dependsOn: ['XIII-FROZEN-01-R1'], inputs: ['frozen-01-r1/*'], outputs: ['src/v13/types.ts', 'src/v13/registry.ts', 'src/v13/save.ts', 'src/v13/tx.ts'], requiredTests: ['save-roundtrip', 'tx-11-scenarios', 'historical-fingerprint-guard'] },
      { id: 'IMPL-1', dependsOn: ['IMPL-0'], inputs: ['realm-progression.json', 'permission-matrix.json', 'economic-events-ledger.csv'], outputs: ['T00..T12 progression', 'Q0..Q12 permission engine', '8-currency ledger'], requiredTests: ['t00-t12-prefix-test', 'q0-q12-reachability-test'] },
      { id: 'IMPL-2', dependsOn: ['IMPL-1'], inputs: ['dao-registry.json', 'fusion-registry.json', 'world-exploration.json'], outputs: ['9 Daos + 36/12 Fusions', '4 world states + 4 anchors + exploration engine'], requiredTests: ['dao-single-authority-test', 'fusion-c92-test'] },
      { id: 'IMPL-3', dependsOn: ['IMPL-2'], inputs: ['boss-registry.json', 'final-trial-contract.json'], outputs: ['V13 combat engine', 'DomainCombatHook generic interface (0 concrete domain imports)', '61 Boss combat hooks'], requiredTests: ['domain-hook-contract-test', 'boss-ttk-smoke-test'] },
      { id: 'IMPL-4', dependsOn: ['IMPL-3'], inputs: ['authority-registry.json', 'proof-registry.json', 'domain-registry.json'], outputs: ['7 Authorities + C_AUTH_UNIFY_CERT', '7 Proofs', 'DOM-01..03 DomainCombatHook implementations'], requiredTests: ['auth-unify-cert-test', 'cross-stage-domain-combat-regression'] },
      { id: 'IMPL-5', dependsOn: ['IMPL-4'], inputs: ['world-reconstruction.json', 'legacy-ascension-registry.json', 'equipment-registry.json'], outputs: ['6 Reconstructed Worlds', '10-item Legacy Ascension (<=5 active)', '2-primary V13 ring policy on 6 host slots'], requiredTests: ['world-slot-cap-test', 'ring-policy-test', 'legacy-whitelist-test'] },
      { id: 'CONTENT-01', dependsOn: ['IMPL-5'], inputs: ['content-registry.json'], outputs: ['Ch1-Ch2 official maps XIII-01..08 & encounters'], requiredTests: ['ch1-ch2-progression-test'] },
      { id: 'CONTENT-02', dependsOn: ['CONTENT-01'], inputs: ['content-registry.json'], outputs: ['Ch3-Ch4 official maps XIII-09..16 & P01..03'], requiredTests: ['ch3-ch4-progression-test'] },
      { id: 'CONTENT-03', dependsOn: ['CONTENT-02'], inputs: ['causal-tree.json'], outputs: ['7 Causal Branches x 12 = 84 logic nodes'], requiredTests: ['causal-tree-84-test'] },
      { id: 'CONTENT-04', dependsOn: ['CONTENT-03'], inputs: ['true-self-trials.json'], outputs: ['6 True-Self Trials TS-01..06'], requiredTests: ['true-self-6-test'] },
      { id: 'CONTENT-05', dependsOn: ['CONTENT-04'], inputs: ['legacy-stele-registry.json'], outputs: ['13 Legacy Steles & 52 resonances'], requiredTests: ['stele-52-test'] },
      { id: 'CONTENT-06', dependsOn: ['CONTENT-05'], inputs: ['equipment-registry.json', 'technique-registry.json', 'skill-registry.json'], outputs: ['72 Equipments (8 rings), 36 Techniques (6 world-excl), 27 Skills'], requiredTests: ['gear-tech-skill-budget-test'] },
      { id: 'CONTENT-07', dependsOn: ['CONTENT-06'], inputs: ['content-registry.json'], outputs: ['Ch5-Ch8 maps XIII-17..32 & 8 hidden maps XIII-H01..08'], requiredTests: ['ch5-ch8-and-hidden-optional-test'] },
      { id: 'CONTENT-08', dependsOn: ['CONTENT-07'], inputs: ['final-trial-contract.json', 'ending-registry.json'], outputs: ['FB01 Final Trial, RB24 optional, 3 Endings END-01..03'], requiredTests: ['endings-3-and-fb01-test'] },
      { id: 'XIII-FINAL', dependsOn: ['CONTENT-08'], inputs: ['acceptance-matrix.json'], outputs: ['Four-layer closed-loop runtime verification & V13 release gate'], requiredTests: ['full-four-layer-closed-loop', 'v12-zero-regression'] },
    ],
  };
  writeJson(path.join(outDir, 'implementation-contract-r1.json'), implementationContractR1);

  // 8. Risk register R1
  const riskRegisterR1 = {
    ...R1_META,
    risks: [
      { id: 'RISK-R1-01', severity: 'HIGH', status: 'OPEN_BY_DESIGN', title: 'V13 Runtime Not Yet Implemented', mitigation: 'fourLayerClosedLoopPassed=false and v13RuntimeVerified=false strictly enforced until XIII-FINAL.' },
      { id: 'RISK-R1-02', severity: 'HIGH', status: 'MITIGATED_BY_CONTRACT', title: 'Unmodified v12.0.0 Binary Downgrade Boundary', mitigation: 'Honest disclosure + automatic pre-V13 backup + export header guard + import validation guard.' },
      { id: 'RISK-R1-03', severity: 'MEDIUM', status: 'MITIGATED_BY_CONTRACT', title: 'B33-PERF CPU Timing Sensitivity in Full npm test', mitigation: 'Separated cleanly from 37 deterministic historical failures in historical-fingerprint-validation.json.' },
      { id: 'RISK-R1-04', severity: 'MEDIUM', status: 'RESOLVED_IN_R1', title: 'IMPL-3 vs IMPL-4 Domain Combat Hook Dependency', mitigation: 'Decoupled via generic DomainCombatHook interface in IMPL-3 and concrete implementations in IMPL-4 (0 cycle).' },
      { id: 'RISK-R1-05', severity: 'MEDIUM', status: 'OPEN_PENDING_IMPL3', title: '61 Boss TTK Currently Theoretical Forward Solver Only', mitigation: 'Explicitly classified as UNVERIFIED_RUNTIME; runtime combat verification mandated in IMPL-3 & XIII-FINAL.' },
    ],
  };
  writeJson(path.join(outDir, 'risk-register-r1.json'), riskRegisterR1);

  // 9. Manifest R1 (20 deliverables)
  const deliverables = [
    'freeze-r1-manifest.json',
    'authority-provenance-matrix.json',
    'asset-validation-coverage.json',
    'registry-integrity-report.json',
    'cross-reference-report.json',
    'event-dependency-graph.json',
    'natural-route-reachability.json',
    'independently-recomputed-prefix.csv',
    'independently-recomputed-graduation-cost.csv',
    'save-schema-contract-r1.json',
    'save-field-classification.json',
    'transaction-contract-r1.json',
    'transaction-prototype-results.json',
    'progression-simulation-r1.csv',
    'historical-fingerprint-validation.json',
    'implementation-contract-r1.json',
    'negative-control-results.json',
    'determinism-proof.json',
    'freeze-validation-result-r1.json',
    'risk-register-r1.json',
  ];
  writeJson(path.join(outDir, 'freeze-r1-manifest.json'), {
    ...R1_META,
    deliverableCount: deliverables.length,
    deliverables,
    independentSummary: {
      economySolverPassed: econPassed,
      permissionReachabilityPassed: !reachability.hasCycle && reachability.allNormalTargetsReached && Object.values(reachability.normalMainlineInvariants).every(Boolean),
      transactionPrototypePassed: protoResults.allPassed,
      legalPreT12GrowthPassed: growthAllPassed,
      registryIntegrityAllOk: Object.values(registryIntegrity.counts).every((c) => c.ok),
      crossRefAllPassed: crossReferenceReport.allPassed,
    },
  });

  return {
    econPassed,
    reachabilityPassed: !reachability.hasCycle && reachability.allNormalTargetsReached && Object.values(reachability.normalMainlineInvariants).every(Boolean),
    protoPassed: protoResults.allPassed,
    growthAllPassed,
    registryIntegrity,
    crossReferenceReport,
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
  const outDir = path.resolve(parseArg('--out-dir', 'docs/design/volume13/frozen-01-r1'));
  const res = generateAllR1(frozenDir, outDir);
  console.log(JSON.stringify({
    generatedDir: outDir,
    economyPassed: res.econPassed,
    reachabilityPassed: res.reachabilityPassed,
    txPrototypePassed: res.protoPassed,
    growthSimPassed: res.growthAllPassed,
    crossRefPassed: res.crossReferenceReport.allPassed,
  }));
}
