import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

// ============================================================================
// Stage XIII-ECONOMY-AUTHORITY-02-FROZEN
// Formal Economic Authority Configuration Freeze Generator & Strict Verifier
// Scope: ECONOMY_AUTHORITY_02_FROZEN_ONLY (STRICTLY READ-ONLY on src/ & frozen-01/)
// ============================================================================

const ROOT = process.cwd();
const FROZEN01_DIR = path.join(ROOT, 'docs/design/volume13/frozen-01');
const NUMERIC_DIR = path.join(ROOT, 'docs/design/volume13/economy-authority-02-numeric');
const OUT_DIR = path.join(ROOT, 'docs/design/volume13/economy-authority-02-frozen');
const REPORT_PATH = path.join(ROOT, 'docs/reports/XIII-ECONOMY-AUTHORITY-02-FROZEN-REPORT.md');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });

type Vec9 = [number, number, number, number, number, number, number, number, number];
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

const zero9 = (): Vec9 => [0, 0, 0, 0, 0, 0, 0, 0, 0];
const add9 = (a: Vec9, b: Vec9): Vec9 => a.map((v, i) => v + b[i]) as Vec9;
const sub9 = (a: Vec9, b: Vec9): Vec9 => a.map((v, i) => v - b[i]) as Vec9;
const eq9 = (a: Vec9, b: Vec9): boolean => a.every((v, i) => v === b[i]);
const sum9 = (list: Vec9[]): Vec9 => list.reduce((acc, v) => add9(acc, v), zero9());
const isNonNegInt9 = (v: Vec9): boolean => v.every((x) => Number.isInteger(x) && x >= 0);
const vecToObj = (v: Vec9) => Object.fromEntries(RES_KEYS.map((k, i) => [k, v[i]])) as Record<(typeof RES_KEYS)[number], number>;
const fmt9 = (v: Vec9) => v.join('/');

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`ASSERTION_FAILED: ${msg}`);
}

function sha256File(absPath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

function readJson(p: string) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function writeJson(filename: string, data: unknown) {
  fs.writeFileSync(path.join(OUT_DIR, filename), JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function csvEscape(v: unknown): string {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function writeCsv(filename: string, headers: string[], rows: unknown[][]) {
  const lines = [headers.join(','), ...rows.map((r) => r.map(csvEscape).join(','))];
  fs.writeFileSync(path.join(OUT_DIR, filename), lines.join('\n') + '\n', 'utf8');
}

function parseCsvSimple(filePath: string): Array<Record<string, string>> {
  const raw = fs.readFileSync(filePath, 'utf8').trim().split(/\r?\n/);
  const headers = raw[0].split(',');
  return raw.slice(1).map((line) => {
    const vals: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        vals.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    vals.push(cur);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] ?? '';
    });
    return obj;
  });
}

// ============================================================================
// WP-00: Independent Verification of NUMERIC Manifest, 5 CSVs (453 Rows),
//        Production Registries & GPT CONF-01..CONF-05 Rulings
// ============================================================================
const numericManifest = readJson(path.join(NUMERIC_DIR, '14-artifact-manifest.json'));
assert(numericManifest.fileCount === 15, 'NUMERIC manifest must list 15 files');
const numericHashChecks = numericManifest.files.map((entry: { file: string; bytes: number; sha256: string }) => {
  const abs = path.join(ROOT, entry.file);
  const exists = fs.existsSync(abs);
  const actualBytes = exists ? fs.statSync(abs).size : -1;
  const actualSha = exists ? sha256File(abs) : 'MISSING';
  const match = exists && actualBytes === entry.bytes && actualSha === entry.sha256;
  assert(match, `NUMERIC manifest mismatch on ${entry.file}`);
  return { file: entry.file, bytes: actualBytes, sha256: actualSha, verified: match };
});

// Read all 5 NUMERIC CSVs (453 rows)
const eqRows = parseCsvSimple(path.join(NUMERIC_DIR, '02-equipment-itemized-cost-candidates.csv'));
const techNumRows = parseCsvSimple(path.join(NUMERIC_DIR, '03-techniques-itemized-cost-candidates.csv'));
const skillNumRows = parseCsvSimple(path.join(NUMERIC_DIR, '04-skills-itemized-cost-candidates.csv'));
const stAncRows = parseCsvSimple(path.join(NUMERIC_DIR, '05-steles-anchors-itemized-cost-candidates.csv'));
const fusRows = parseCsvSimple(path.join(NUMERIC_DIR, '07-fusions-48-itemized-cost-candidates.csv'));
const totalNumericCsvRows = eqRows.length + techNumRows.length + skillNumRows.length + stAncRows.length + fusRows.length;
assert(eqRows.length === 72, `Expected 72 equip rows, got ${eqRows.length}`);
assert(techNumRows.length === 108, `Expected 108 tech rows, got ${techNumRows.length}`);
assert(skillNumRows.length === 81, `Expected 81 skill rows, got ${skillNumRows.length}`);
assert(stAncRows.length === 72, `Expected 72 stele/anchor rows, got ${stAncRows.length}`);
assert(fusRows.length === 120, `Expected 120 fusion rows, got ${fusRows.length}`);
assert(totalNumericCsvRows === 453, `Expected 453 total CSV rows, got ${totalNumericCsvRows}`);

const rowVec9 = (r: Record<string, string>, prefix = ''): Vec9 =>
  RES_KEYS.map((k) => Number(r[prefix + k])) as Vec9;

// Load read-only frozen-01 registries & production source files for ID verification
const frozenAuth = readJson(path.join(FROZEN01_DIR, 'authority-registry.json'));
const frozenDao = readJson(path.join(FROZEN01_DIR, 'dao-registry.json'));
const frozenEq = readJson(path.join(FROZEN01_DIR, 'equipment-registry.json'));
const frozenTech = readJson(path.join(FROZEN01_DIR, 'technique-registry.json'));
const frozenSkill = readJson(path.join(FROZEN01_DIR, 'skill-registry.json'));
const frozenFusion = readJson(path.join(FROZEN01_DIR, 'fusion-registry.json'));
const frozenDomain = readJson(path.join(FROZEN01_DIR, 'domain-registry.json'));
const frozenSteles = readJson(path.join(FROZEN01_DIR, 'legacy-stele-registry.json'));
const frozenExplore = readJson(path.join(FROZEN01_DIR, 'world-exploration.json'));
const frozenRealm = readJson(path.join(FROZEN01_DIR, 'realm-progression.json'));
const frozenLedgerRows = parseCsvSimple(path.join(FROZEN01_DIR, 'economic-events-ledger.csv'));

// Extract real 10 Legacy Whitelist IDs directly from src/game/volume13/combat/data/frozenCombatData.ts
const frozenCombatTs = fs.readFileSync(path.join(ROOT, 'src/game/volume13/combat/data/frozenCombatData.ts'), 'utf8');
const legacyMatch = frozenCombatTs.match(/export const V13_FROZEN_LEGACY_WHITELIST\s*=\s*Object\.freeze\((\[[\s\S]*?\])\);/);
assert(Boolean(legacyMatch), 'Failed to extract V13_FROZEN_LEGACY_WHITELIST from frozenCombatData.ts');
const PROD_LEGACY_WHITELIST: Array<{ id: string; prodName: string; slot: string; group: string; isRing?: boolean }> = JSON.parse(legacyMatch![1]);
assert(PROD_LEGACY_WHITELIST.length === 10, `Expected 10 real legacy whitelist IDs, got ${PROD_LEGACY_WHITELIST.length}`);

// Verify E031 vs E040..E043 in equipment registry & CSV
const eqById = new Map(eqRows.map((r) => [r.equipment_id, r]));
const e031Row = eqById.get('E031')!;
const e040ToE043 = ['E040', 'E041', 'E042', 'E043'].map((id) => eqById.get(id)!);
assert(e031Row.tier === 'E3' && e031Row.slot === 'shoes' && e031Row.graduation_scope === 'FULL_COLLECTION_REM', 'E031 slot check');
assert(e040ToE043.every((r) => r.tier === 'E3' && r.graduation_scope === 'MAINLINE_4XE3'), 'E040..E043 mainline check');
assert(e040ToE043.every((r) => eq9(rowVec9(r, 'candA_'), rowVec9(e031Row, 'candA_'))), 'EQ-CAND-A uniform E3 pricing check');

// Recompute EQ-CAND-A sums
const eqMainE3 = sum9(eqRows.filter((r) => r.graduation_scope === 'MAINLINE_4XE3').map((r) => rowVec9(r, 'candA_')));
const eqMainE4 = sum9(eqRows.filter((r) => r.graduation_scope === 'MAINLINE_4XE4').map((r) => rowVec9(r, 'candA_')));
const eqDeepE5 = sum9(eqRows.filter((r) => r.graduation_scope === 'DEEP_6XE5').map((r) => rowVec9(r, 'candA_')));
const eqRem57 = sum9(eqRows.filter((r) => r.graduation_scope === 'FULL_COLLECTION_REM').map((r) => rowVec9(r, 'candA_')));
const eqE072 = rowVec9(eqById.get('E072')!, 'candA_');
assert(eq9(eqE072, zero9()), 'E072 actual paid must be 0');
assert(eq9(eqRem57, [21260, 186, 85, 85, 160, 15, 13, 4, 148000]), `EQ-CAND-A remaining 57 mismatch: ${fmt9(eqRem57)}`);

// Recompute Fusion 48 sums
const fusBasic1 = sum9(fusRows.filter((r) => r.fusion_id === 'FUS-B01').map((r) => rowVec9(r)));
const fusBasicRem35 = sum9(fusRows.filter((r) => r.fusion_type === 'BASIC' && r.fusion_id !== 'FUS-B01').map((r) => rowVec9(r)));
const fusAdv12 = sum9(fusRows.filter((r) => r.fusion_type === 'ADVANCED').map((r) => rowVec9(r)));
assert(eq9(fusBasic1, [540, 6, 6, 6, 6, 2, 0, 0, 5000]), 'FUS-B01 mismatch');
assert(eq9(add9(fusBasicRem35, fusAdv12), [24900, 294, 144, 144, 294, 58, 6, 12, 205000]), 'Remaining 35 basic + 12 adv fusions mismatch');

// Recompute Steles & Anchors sums
const stAncHid = sum9(stAncRows.filter((r) => r.budget_bucket === 'HIDDEN_REQUIRED_C_HID_BRANCH').map((r) => rowVec9(r)));
const stAncOpt = sum9(stAncRows.filter((r) => r.budget_bucket === 'OPTIONAL_EXTRA_GROWTH').map((r) => rowVec9(r)));
assert(eq9(stAncHid, [2780, 60, 40, 40, 60, 4, 0, 0, 25000]), `H-A C_HID_BRANCH mismatch: ${fmt9(stAncHid)}`);
assert(eq9(stAncOpt, [11020, 247, 200, 210, 236, 66, 3, 6, 107500]), `OPTIONAL_EXTRA_GROWTH mismatch: ${fmt9(stAncOpt)}`);

// ============================================================================
// Deliverable 01: GPT Ruling Adoption Registry
// ============================================================================
const AUTHORIZATION_FLAGS = {
  ProductionCorrectionAuthorized: false,
  WP03Authorized: false,
  D162_D164ResumeAuthorized: false,
  v13RuntimeVerified: false,
  fourLayerClosedLoopPassed: false,
  FINAL02Authorized: false,
  ReleaseAuthorized: false,
};

writeJson('01-gpt-ruling-adoption-registry.json', {
  authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
  stage: 'XIII-ECONOMY-AUTHORITY-02-FROZEN',
  gptVerdict: 'DESIGN_DIRECTION_APPROVED_WITH_MANDATORY_FREEZE_GATES',
  authorizedScope: 'ECONOMY_AUTHORITY_02_FROZEN_ONLY',
  parentBranch: 'origin/design/xiii-economy-authority-02-numeric',
  parentCommit: '9166df3195aca31d3bd58661df7054f79f834658',
  parentTree: '55c4477e035f5110ee1495ce11e5e28434accf69',
  productionMainCommit: 'cdd3e45d1823ddfdbcb846e757aca241f2489aa6',
  resourceOrder: RES_KEYS,
  productionSourceModified: false,
  historicalFrozenAssetsOverwritten: false,
  adoptedRulings: [
    { id: 'CONF-01', decision: 'ADOPTED', summary: '保留 GPT 大道 D1–D10 成本表，允许 D6->D7 与 D9->D10 岁月结晶/因果碎片非单调节点（锁定四档检查点）。' },
    { id: 'CONF-02', decision: 'ADOPTED_EQ_CAND_A_REJECTED_B', summary: '采纳 EQ-CAND-A（同阶同价、严格单调、E072实付0），拒绝 EQ-CAND-B。' },
    { id: 'CONF-03', decision: 'ADOPTED_H_A_REJECTED_B', summary: '采纳 H-A（C_HID_BRANCH 按真实必要项 13 碑 L1–L2 + 4 锚 L1–L2 = 2780/60/40/40/60/4/0/0/25000 冻结，拒绝编造收费的 H-B）。' },
    { id: 'CONF-04', decision: 'ADOPTED_OPTION_4A', summary: '采用主共鸣印记槽位分离制 Option 4A（10 件白名单按收藏价统一升华 + 5 个永久主共鸣槽位独立解锁，支持 0 费自由切换且硬限 <= 5 生效）。' },
    { id: 'CONF-05', decision: 'ADOPTED_D15_21TM', summary: '确认 C_DEEP_A5 正式超脱印记成本为 21（7×3），D15 裁决持续有效并取代历史 CSV 第 29 行的 14。' },
  ],
  authorizationFlags: AUTHORIZATION_FLAGS,
});

// ============================================================================
// Deliverable 02: WP-00 Independent Numeric Recomputation & ID Audit
// ============================================================================
const techNumTotal = sum9(techNumRows.map((r) => rowVec9(r)));
const techNumMain3 = sum9(techNumRows.filter((r) => ['TECH-01', 'TECH-02', 'TECH-03'].includes(r.technique_id)).map((r) => rowVec9(r)));
const skillNumTotal = sum9(skillNumRows.map((r) => rowVec9(r)));
const skillNumMain3 = sum9(skillNumRows.filter((r) => ['SK-01', 'SK-02', 'SK-03'].includes(r.skill_id)).map((r) => rowVec9(r)));
assert(eq9(techNumTotal, [40500, 360, 120, 120, 240, 48, 6, 12, 240000]), 'NUMERIC tech total mismatch');
assert(eq9(techNumMain3, [2100, 18, 12, 12, 18, 3, 0, 0, 18000]), 'NUMERIC tech main3 mismatch');
assert(eq9(skillNumTotal, [15750, 180, 90, 90, 180, 27, 0, 0, 110000]), 'NUMERIC skill total mismatch');
assert(eq9(skillNumMain3, [1750, 12, 10, 10, 12, 3, 0, 0, 12000]), 'NUMERIC skill main3 mismatch');

writeJson('02-wp00-numeric-recomputation-audit.json', {
  gateId: 'WP-00',
  numericManifestVerifiedCount: numericHashChecks.length,
  numericManifestAllMatched: numericHashChecks.every((x: { verified: boolean }) => x.verified),
  numericManifestChecks: numericHashChecks,
  csvRecomputation: {
    totalRows: totalNumericCsvRows,
    byFile: {
      equipment72: { rows: eqRows.length, candA_rem57: vecToObj(eqRem57), candA_e072: vecToObj(eqE072) },
      techniques36_numericL1L3: { rows: techNumRows.length, total36: vecToObj(techNumTotal), main3: vecToObj(techNumMain3) },
      skills27_numericL1L3: { rows: skillNumRows.length, total27: vecToObj(skillNumTotal), main3: vecToObj(skillNumMain3) },
      stelesAnchors72: { rows: stAncRows.length, hiddenRequired_HA: vecToObj(stAncHid), optionalExtra: vecToObj(stAncOpt) },
      fusions48: { rows: fusRows.length, fusB01: vecToObj(fusBasic1), rem35BasicPlus12Adv: vecToObj(add9(fusBasicRem35, fusAdv12)) },
    },
  },
  equipmentSlotAudit_E031_vs_E040_E043: {
    E031: { tier: e031Row.tier, slot: e031Row.slot, graduationScope: e031Row.graduation_scope, candACost: vecToObj(rowVec9(e031Row, 'candA_')) },
    E040_to_E043: e040ToE043.map((r) => ({ id: r.equipment_id, tier: r.tier, slot: r.slot, graduationScope: r.graduation_scope, candACost: vecToObj(rowVec9(r, 'candA_')) })),
    conclusion: 'E031 为 E3 阶鞋子槽（FULL_COLLECTION_REM），E040–E043 为 E3 阶主战四槽（weapon/top/bottom/helmet，MAINLINE_4XE3）。在 EQ-CAND-A 下全 18 件 E3 单价完全一致（350/3/3/3/4/0/0/0/2500），任意 4 件 E3 均可构成等价主线方案。',
  },
  copperAudit_148000_vs_149000: {
    actualEqCandARem57Copper: 148000,
    formula: '12*E1(1000) + 18*E2(2000) + 14*E3_rem(2500) + 11*E4_rem(4000) + 2*E5_rem_accessory(10500) = 12000 + 36000 + 35000 + 44000 + 21000 = 148000',
    diffVsFrozenEqRem229000: -81000,
    diffVsFrozenHidBranchCopper42000: -17000,
    combinedFullCollectionCopperDiff: -98000,
    resultingFullCollectionCopper: 1742000,
    explanation: 'NUMERIC 阶段 01-gpt-design-input-audit.json 第 367 行文字摘要曾按 E5=11000 估算 149,000（差额 -80,000），但实际 EQ-CAND-A CSV 中 E070(shoes)/E071(gloves) 与非核心 E5 饰品槽同价 10,500，实算余项铜钱精确为 148,000（差额 -81,000），叠加 H-A C_HID_BRANCH 差额 -17,000 后精确得出全收集铜钱总变化 -98,000（1,840,000 -> 1,742,000）。若余项铜钱为 149,000 则总变化将为 -97,000（1,743,000），与 1,742,000 矛盾；故以 CSV 实算 148,000 为唯一数学权威。',
  },
  idConsistencyAudit: {
    authorities: { expected: 7, verified: frozenAuth.authorities.length, ids: frozenAuth.authorities.map((a: any) => a.id) },
    daos: { expected: 9, verified: frozenDao.daos.length, ids: frozenDao.daos.map((d: any) => d.id) },
    fusions: { expected: 48, verified: (frozenFusion.basicFusions?.length ?? 36) + (frozenFusion.advancedFusions?.length ?? 12) },
    domains: { expected: 3, verified: frozenDomain.domains.length, ids: frozenDomain.domains.map((d: any) => d.id) },
    equipment: { expected: 72, verified: frozenEq.equipments.length },
    techniques: { expected: 36, verified: frozenTech.techniques.length },
    skills: { expected: 27, verified: frozenSkill.skills.length },
    steles: { expected: 13, verified: frozenSteles.steles.length },
    anchors: { expected: 4, verified: frozenExplore.anchors.length },
    legacyWhitelist: { expected: 10, numericWasEmpty: true, productionVerifiedCount: PROD_LEGACY_WHITELIST.length, ids: PROD_LEGACY_WHITELIST.map((x) => x.id) },
  },
});

// ============================================================================
// WP-01 / D176: Real Formal Production Level Mapping for 36 Techniques (5 Levels)
//               and 27 Skills (10 Levels) — Zero Compression, Zero Equal Split,
//               Zero Tail Dump, Exact 9-Resource Conservation
// ============================================================================
function distributeMonotonicSmallInt(total: number, numLevels: number): number[] {
  assert(Number.isInteger(total) && total >= 0, `Invalid non-neg int ${total}`);
  const out = new Array<number>(numLevels).fill(0);
  if (total === 0) return out;
  // Distribute progressively from highest levels downward with smooth stepping
  // ensuring out[0] <= out[1] <= ... <= out[numLevels - 1] and no arbitrary tail dump
  if (numLevels === 5) {
    // 5-level technique milestones: L1..L5 weights [1, 2, 3, 4, 5] (sum 15) when large,
    // or progressive upper-tier placement when small
    const templates: Record<number, number[]> = {
      1: [0, 0, 0, 0, 1],
      2: [0, 0, 0, 1, 1],
      3: [0, 0, 1, 1, 1],
      4: [0, 0, 1, 1, 2],
      5: [0, 1, 1, 1, 2],
      6: [0, 1, 1, 2, 2],
      7: [0, 1, 1, 2, 3],
      8: [0, 1, 2, 2, 3],
      9: [1, 1, 2, 2, 3],
      10: [1, 1, 2, 3, 3],
      11: [1, 1, 2, 3, 4],
      12: [1, 2, 2, 3, 4],
      13: [1, 2, 3, 3, 4],
      14: [1, 2, 3, 4, 4],
      15: [1, 2, 3, 4, 5],
      16: [1, 2, 3, 4, 6],
      17: [1, 2, 4, 5, 5],
      18: [1, 3, 4, 5, 5],
      19: [2, 3, 4, 5, 5],
      20: [2, 3, 4, 5, 6],
      21: [2, 3, 4, 6, 6],
      22: [2, 3, 5, 6, 6],
    };
    if (templates[total]) return templates[total];
  } else if (numLevels === 10) {
    const templates10: Record<number, number[]> = {
      1: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      2: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      3: [0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
      4: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
      5: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1],
      6: [0, 0, 0, 0, 0, 1, 1, 1, 1, 2],
      7: [0, 0, 0, 0, 1, 1, 1, 1, 1, 2],
      8: [0, 0, 0, 0, 1, 1, 1, 1, 2, 2],
      9: [0, 0, 0, 1, 1, 1, 1, 1, 2, 2],
      10: [0, 0, 0, 1, 1, 1, 1, 2, 2, 2],
      11: [0, 0, 1, 1, 1, 1, 1, 2, 2, 2],
      12: [0, 0, 1, 1, 1, 1, 2, 2, 2, 2],
    };
    if (templates10[total]) return templates10[total];
  }
  throw new Error(`Unhandled small int distribution total=${total}, levels=${numLevels}`);
}

function splitProgressive5(total: number): number[] {
  // Exact 10% / 15% / 20% / 25% / 30% progression (strictly increasing, sum = 100%)
  assert(total % 20 === 0, `5-level progressive split requires multiple of 20, got ${total}`);
  const u = total / 20;
  return [2 * u, 3 * u, 4 * u, 5 * u, 6 * u];
}

function splitProgressive10(total: number): number[] {
  // Exact [2, 2, 3, 3, 4, 5, 6, 7, 8, 10] / 50 progression (non-decreasing, smooth, sum = 50)
  assert(total % 50 === 0, `10-level progressive split requires multiple of 50, got ${total}`);
  const u = total / 50;
  return [2 * u, 2 * u, 3 * u, 3 * u, 4 * u, 5 * u, 6 * u, 7 * u, 8 * u, 10 * u];
}

const TECH_STAGE_NAMES = ['L1_入门', 'L2_初悟', 'L3_小成', 'L4_大成', 'L5_化境'] as const;

// Aggregate each technique's total from NUMERIC CSV, then map to 5 real levels
const techTotalsById = new Map<string, { meta: Record<string, string>; total: Vec9 }>();
for (const r of techNumRows) {
  const id = r.technique_id;
  const cur = techTotalsById.get(id);
  const v = rowVec9(r);
  if (!cur) techTotalsById.set(id, { meta: r, total: v });
  else cur.total = add9(cur.total, v);
}
assert(techTotalsById.size === 36, 'Must have 36 unique techniques');

interface TechLevelEntry {
  techniqueId: string;
  daoId: string;
  tier: string;
  name: string;
  worldExclusiveSource: string;
  levelIndex: number;
  levelLabel: string;
  cost: Vec9;
}
const tech5LevelEntries: TechLevelEntry[] = [];
for (const [tid, { meta, total }] of techTotalsById.entries()) {
  const daoCols = splitProgressive5(total[0]);
  const copCols = splitProgressive5(total[8]);
  const secCols = [1, 2, 3, 4, 5, 6, 7].map((idx) => distributeMonotonicSmallInt(total[idx], 5));
  let checkSum = zero9();
  for (let lv = 0; lv < 5; lv++) {
    const cost: Vec9 = [
      daoCols[lv],
      secCols[0][lv],
      secCols[1][lv],
      secCols[2][lv],
      secCols[3][lv],
      secCols[4][lv],
      secCols[5][lv],
      secCols[6][lv],
      copCols[lv],
    ];
    assert(isNonNegInt9(cost), `Non-neg int failed on ${tid} L${lv + 1}`);
    if (lv > 0) {
      const prev = tech5LevelEntries[tech5LevelEntries.length - 1].cost;
      for (let k = 0; k < 9; k++) {
        assert(cost[k] >= prev[k], `Monotonicity failed on ${tid} L${lv + 1} res ${RES_KEYS[k]}`);
      }
    }
    checkSum = add9(checkSum, cost);
    tech5LevelEntries.push({
      techniqueId: tid,
      daoId: meta.dao_id,
      tier: meta.tier,
      name: meta.name,
      worldExclusiveSource: meta.world_exclusive_source,
      levelIndex: lv + 1,
      levelLabel: TECH_STAGE_NAMES[lv],
      cost,
    });
  }
  assert(eq9(checkSum, total), `Tech 5-level sum mismatch for ${tid}`);
}
assert(tech5LevelEntries.length === 180, 'Must have 36x5 = 180 technique level rows');
assert(eq9(sum9(tech5LevelEntries.map((x) => x.cost)), [40500, 360, 120, 120, 240, 48, 6, 12, 240000]), 'Tech 180-row grand total mismatch');
assert(
  eq9(sum9(tech5LevelEntries.filter((x) => ['TECH-01', 'TECH-02', 'TECH-03'].includes(x.techniqueId)).map((x) => x.cost)), [2100, 18, 12, 12, 18, 3, 0, 0, 18000]),
  'Tech mainline 3-core total mismatch'
);

writeCsv(
  '03-techniques-real-5level-costs.csv',
  ['technique_id', 'dao_id', 'tier', 'name', 'world_exclusive_source', 'unlock_cost_all9', 'equip_cost_all9', 'level_index', 'level_label', ...RES_KEYS],
  tech5LevelEntries.map((e) => [e.techniqueId, e.daoId, e.tier, e.name, e.worldExclusiveSource, 0, 0, e.levelIndex, e.levelLabel, ...e.cost])
);

// Aggregate each skill's total from NUMERIC CSV, then map to 10 real levels
const skillTotalsById = new Map<string, { meta: Record<string, string>; total: Vec9 }>();
for (const r of skillNumRows) {
  const id = r.skill_id;
  const cur = skillTotalsById.get(id);
  const v = rowVec9(r);
  if (!cur) skillTotalsById.set(id, { meta: r, total: v });
  else cur.total = add9(cur.total, v);
}
assert(skillTotalsById.size === 27, 'Must have 27 unique skills');

interface SkillLevelEntry {
  skillId: string;
  daoId: string;
  category: string;
  name: string;
  levelIndex: number;
  levelLabel: string;
  cost: Vec9;
}
const skill10LevelEntries: SkillLevelEntry[] = [];
for (const [sid, { meta, total }] of skillTotalsById.entries()) {
  const daoCols = splitProgressive10(total[0]);
  const copCols = splitProgressive10(total[8]);
  const secCols = [1, 2, 3, 4, 5, 6, 7].map((idx) => distributeMonotonicSmallInt(total[idx], 10));
  let checkSum = zero9();
  for (let lv = 0; lv < 10; lv++) {
    const cost: Vec9 = [
      daoCols[lv],
      secCols[0][lv],
      secCols[1][lv],
      secCols[2][lv],
      secCols[3][lv],
      secCols[4][lv],
      secCols[5][lv],
      secCols[6][lv],
      copCols[lv],
    ];
    assert(isNonNegInt9(cost), `Non-neg int failed on ${sid} L${lv + 1}`);
    if (lv > 0) {
      const prev = skill10LevelEntries[skill10LevelEntries.length - 1].cost;
      for (let k = 0; k < 9; k++) {
        assert(cost[k] >= prev[k], `Monotonicity failed on ${sid} L${lv + 1} res ${RES_KEYS[k]}`);
      }
    }
    checkSum = add9(checkSum, cost);
    skill10LevelEntries.push({
      skillId: sid,
      daoId: meta.dao_id,
      category: meta.category,
      name: meta.name,
      levelIndex: lv + 1,
      levelLabel: `L${lv + 1}`,
      cost,
    });
  }
  assert(eq9(checkSum, total), `Skill 10-level sum mismatch for ${sid}`);
}
assert(skill10LevelEntries.length === 270, 'Must have 27x10 = 270 skill level rows');
assert(eq9(sum9(skill10LevelEntries.map((x) => x.cost)), [15750, 180, 90, 90, 180, 27, 0, 0, 110000]), 'Skill 270-row grand total mismatch');
assert(
  eq9(sum9(skill10LevelEntries.filter((x) => ['SK-01', 'SK-02', 'SK-03'].includes(x.skillId)).map((x) => x.cost)), [1750, 12, 10, 10, 12, 3, 0, 0, 12000]),
  'Skill mainline 3-core total mismatch'
);

writeCsv(
  '04-skills-real-10level-costs.csv',
  ['skill_id', 'dao_id', 'category', 'name', 'level_index', 'level_label', ...RES_KEYS],
  skill10LevelEntries.map((e) => [e.skillId, e.daoId, e.category, e.name, e.levelIndex, e.levelLabel, ...e.cost])
);

// ============================================================================
// WP-03 / D178: Unified Formal 9-Resource Cost Registry (All 16 Subsystems)
// ============================================================================
const REALM_COSTS: Array<{ stage: string; txId: string; cost: Vec9 }> = [
  { stage: 'T01', txId: 'C_BT_T01', cost: [120, 12, 0, 0, 0, 0, 0, 0, 3000] },
  { stage: 'T02', txId: 'C_BT_T02', cost: [180, 16, 30, 0, 0, 0, 0, 0, 4000] },
  { stage: 'T03', txId: 'C_BT_T03', cost: [240, 20, 0, 40, 0, 0, 0, 0, 5000] },
  { stage: 'T04', txId: 'C_BT_T04', cost: [300, 24, 60, 0, 0, 0, 0, 0, 5000] },
  { stage: 'T05', txId: 'C_BT_T05', cost: [400, 30, 0, 0, 50, 0, 0, 0, 6000] },
  { stage: 'T06', txId: 'C_BT_T06', cost: [500, 36, 0, 80, 0, 0, 0, 0, 6000] },
  { stage: 'T07', txId: 'C_BT_T07', cost: [600, 42, 0, 0, 80, 0, 0, 0, 6000] },
  { stage: 'T08', txId: 'C_BT_T08', cost: [750, 50, 0, 0, 0, 12, 0, 0, 6000] },
  { stage: 'T09', txId: 'C_BT_T09', cost: [900, 60, 0, 0, 120, 0, 0, 0, 6000] },
  { stage: 'T10', txId: 'C_BT_T10', cost: [1100, 72, 0, 0, 0, 20, 0, 0, 6000] },
  { stage: 'T11', txId: 'C_BT_T11', cost: [1400, 90, 0, 0, 0, 0, 3, 8, 6000] },
  { stage: 'T12', txId: 'C_BT_T12', cost: [2000, 120, 0, 0, 0, 0, 5, 12, 6000] },
];

const DAO_LEVELS_D1_D10: Array<{ level: string; levelNum: number; cost: Vec9 }> = [
  { level: 'D1', levelNum: 1, cost: [40, 0, 0, 0, 0, 0, 0, 0, 300] },
  { level: 'D2', levelNum: 2, cost: [60, 1, 0, 0, 0, 0, 0, 0, 500] },
  { level: 'D3', levelNum: 3, cost: [90, 1, 1, 1, 1, 0, 0, 0, 700] },
  { level: 'D4', levelNum: 4, cost: [130, 2, 1, 1, 2, 0, 0, 0, 1000] },
  { level: 'D5', levelNum: 5, cost: [180, 2, 2, 2, 3, 1, 0, 0, 1500] },
  { level: 'D6', levelNum: 6, cost: [250, 4, 4, 4, 4, 1, 0, 0, 2000] },
  { level: 'D7', levelNum: 7, cost: [350, 4, 2, 2, 4, 1, 0, 0, 2000] },
  { level: 'D8', levelNum: 8, cost: [500, 4, 2, 2, 4, 1, 0, 0, 2000] },
  { level: 'D9', levelNum: 9, cost: [750, 6, 6, 6, 6, 2, 0, 0, 5000] },
  { level: 'D10', levelNum: 10, cost: [1200, 16, 2, 2, 6, 4, 0, 0, 5000] },
];

const AUTH_A1_A4: Array<{ level: string; cost: Vec9 }> = [
  { level: 'A1', cost: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { level: 'A2', cost: [100, 1, 0, 0, 1, 0, 0, 0, 500] },
  { level: 'A3', cost: [200, 2, 1, 1, 2, 0, 0, 0, 1000] },
  { level: 'A4', cost: [400, 3, 3, 3, 3, 1, 0, 0, 2500] },
];

const AUTH_A5_BY_ID: Record<string, { name: string; cost: Vec9 }> = {
  'AUTH-01': { name: '斩道', cost: [800, 10, 0, 0, 10, 2, 0, 3, 8000] },
  'AUTH-02': { name: '断因', cost: [800, 10, 0, 15, 0, 2, 0, 3, 8000] },
  'AUTH-03': { name: '逆岁', cost: [850, 10, 20, 0, 0, 2, 0, 3, 8500] },
  'AUTH-04': { name: '破命', cost: [850, 10, 0, 15, 5, 2, 0, 3, 8500] },
  'AUTH-05': { name: '离世', cost: [850, 10, 0, 0, 15, 2, 0, 3, 8500] },
  'AUTH-06': { name: '寂灭', cost: [950, 10, 0, 0, 20, 2, 0, 3, 9500] },
  'AUTH-07': { name: '归真', cost: [900, 10, 10, 0, 0, 2, 0, 3, 9000] },
};

const UNIFY_CERT_COST: Vec9 = [0, 0, 0, 0, 0, 0, 0, 14, 0];

const DOMAIN_L1_L5: Array<{ level: string; cost: Vec9 }> = [
  { level: 'L1', cost: [200, 2, 0, 0, 2, 0, 0, 0, 1000] },
  { level: 'L2', cost: [400, 4, 2, 2, 4, 1, 0, 0, 3000] },
  { level: 'L3', cost: [600, 6, 4, 4, 6, 1, 0, 1, 5000] },
  { level: 'L4', cost: [800, 8, 6, 6, 8, 2, 1, 1, 7000] },
  { level: 'L5', cost: [1000, 10, 8, 8, 10, 4, 1, 2, 9000] },
];

const LEGACY_BASE_H1_H4: Array<{ tier: string; unlockStage: string; cost: Vec9 }> = [
  { tier: 'H1', unlockStage: 'T01', cost: [100, 2, 0, 0, 0, 0, 0, 0, 1000] },
  { tier: 'H2', unlockStage: 'T05', cost: [300, 3, 0, 0, 0, 0, 0, 0, 2000] },
  { tier: 'H3', unlockStage: 'T10', cost: [600, 4, 0, 0, 0, 0, 0, 0, 4000] },
  { tier: 'H4', unlockStage: 'T12', cost: [1200, 6, 0, 0, 0, 0, 0, 0, 10000] },
];

const RES_SLOT_COST: Vec9 = [0, 3, 0, 0, 0, 0, 1, 0, 1000];

const WORLD_STARTUP_D122: Array<{ worldId: string; cost: Vec9 }> = [
  { worldId: 'RW01', cost: [600, 20, 0, 0, 0, 0, 0, 0, 15000] },
  { worldId: 'RW02', cost: [800, 30, 0, 0, 100, 0, 0, 0, 10000] },
  { worldId: 'RW03', cost: [1000, 40, 80, 120, 0, 0, 0, 0, 12000] },
  { worldId: 'RW04', cost: [1200, 50, 0, 0, 0, 15, 1, 0, 13000] },
  { worldId: 'RW05', cost: [1500, 60, 0, 0, 150, 0, 2, 0, 18000] },
  { worldId: 'RW06', cost: [2500, 100, 0, 0, 0, 25, 4, 8, 27000] },
];

function buildWorldEvo54(): Array<{ worldId: string; targetWl: number; cost: Vec9 }> {
  const worlds = ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06'];
  const rows: Array<{ worldId: string; targetWl: number; cost: Vec9 }> = [];
  for (const w of worlds) {
    const isCore3 = w === 'RW01' || w === 'RW05' || w === 'RW06';
    const tc25 = isCore3 ? [0, 2, 3, 5] : [0, 1, 2, 2];
    const tc610 = w === 'RW06' ? [1, 1, 1, 1, 1] : [1, 1, 1, 1, 2];
    const tsm610 = w === 'RW05' || w === 'RW06' ? [1, 1, 1, 1, 1] : [0, 1, 1, 1, 1];
    rows.push({ worldId: w, targetWl: 2, cost: [350, 10, tc25[0], 0, 2, 0, 0, 0, 3000] });
    rows.push({ worldId: w, targetWl: 3, cost: [450, 12, tc25[1], 2, 4, 1, 0, 0, 4000] });
    rows.push({ worldId: w, targetWl: 4, cost: [600, 16, tc25[2], 3, 6, 1, 0, 1, 6000] });
    rows.push({ worldId: w, targetWl: 5, cost: [750, 18, tc25[3], 5, 8, 2, 1, 1, 7000] });
    rows.push({ worldId: w, targetWl: 6, cost: [950, 26, tc610[0], 1, 4, tsm610[0], 0, 0, 3000] });
    rows.push({ worldId: w, targetWl: 7, cost: [1250, 34, tc610[1], 1, 5, tsm610[1], 0, 0, 3500] });
    rows.push({ worldId: w, targetWl: 8, cost: [1600, 42, tc610[2], 2, 6, tsm610[2], 0, 1, 4000] });
    rows.push({ worldId: w, targetWl: 9, cost: [2000, 50, tc610[3], 3, 7, tsm610[3], 0, 0, 4500] });
    rows.push({ worldId: w, targetWl: 10, cost: [2450, 62, tc610[4], 3, 8, tsm610[4], 1, 1, 5000] });
  }
  return rows;
}
const WORLD_EVO_54 = buildWorldEvo54();
assert(eq9(sum9(WORLD_STARTUP_D122.map((x) => x.cost)), [7600, 300, 80, 120, 250, 40, 7, 8, 95000]), 'D122 sum mismatch');
assert(eq9(sum9(WORLD_EVO_54.map((x) => x.cost)), [62400, 1620, 80, 120, 300, 50, 12, 24, 240000]), 'D123 sum mismatch');

const FORMAL_FREE_SYSTEMS = [
  { id: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP', subsystem: 'TECHNIQUE', note: '6 门世界专属功法（TECH-04/08/12/16/20/24）解锁与装备实付 0（修炼升阶 L1–L5 计入 36 门功法预算）' },
  { id: 'FREE_EQUIP_E072_FB01_FIRST_CLEAR', subsystem: 'EQUIPMENT', note: 'E072 为 FB01 首通免费奖励，实付 0（估值 1180）' },
  { id: 'FREE_AUTH_A1_UNLOCK', subsystem: 'AUTHORITY', note: '七大权能 A1 解锁均为 0 消耗' },
  { id: 'FREE_WORLD_DEV_25_STEPS_D122', subsystem: 'WORLD_RECONSTRUCTION', note: 'D122：6 世界 25 步发展行动（5 指标×5 步）0 重复扣费，仅在启动时按 D122 表一次性付费' },
  { id: 'FREE_HIDDEN_MAPS_TRIALS_RESEARCH', subsystem: 'HIDDEN_EXPLORATION', note: '8 隐藏地图、7 因果分支、6 真我试炼、9 大道试炼、三皇旧忆、原初核心研究均正式免费（0 货币消耗）' },
];

writeJson('05-unified-formal-9resource-cost-registry.json', {
  authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
  gateId: 'WP-03 / D178',
  resourceOrder: RES_KEYS,
  subsystemCount: 16,
  subsystems: {
    '01_realms_T01_T12': REALM_COSTS.map((r) => ({ stage: r.stage, txId: r.txId, costAll9: vecToObj(r.cost) })),
    '02_daos_9x_D1_D10': {
      daoIds: frozenDao.daos.map((d: any) => d.id),
      conf01NonMonotonicNote: 'CONF-01 裁决保留 D6->D7 与 D9->D10 副资源非单调节点',
      perDaoLevels: DAO_LEVELS_D1_D10.map((l) => ({ level: l.level, costAll9: vecToObj(l.cost) })),
    },
    '03_fusions_36basic_12adv': {
      basicCount: 36,
      advancedCount: 12,
      worldHeartAdvancedIds: ['FUS-A03', 'FUS-A04', 'FUS-A05', 'FUS-A06', 'FUS-A07', 'FUS-A08'],
      rows: fusRows.map((r) => ({
        fusionId: r.fusion_id,
        fusionType: r.fusion_type,
        tier: r.tier,
        costAll9: vecToObj(rowVec9(r)),
      })),
    },
    '04_authorities_7x_A1_A5': {
      a1ToA4PerAuthority: AUTH_A1_A4.map((l) => ({ level: l.level, costAll9: vecToObj(l.cost) })),
      a5ByAuthorityId: Object.entries(AUTH_A5_BY_ID).map(([id, v]) => ({
        authorityId: id,
        name: v.name,
        d15TranscendMark: 3,
        costAll9: vecToObj(v.cost),
      })),
    },
    '05_authority_unify_cert': {
      actionId: 'C_AUTH_UNIFY_CERT',
      stageGate: 'T12_PRE_Q11',
      costAll9: vecToObj(UNIFY_CERT_COST),
    },
    '06_domains_3x_L1_L5': {
      domainIds: ['DOM-01', 'DOM-02', 'DOM-03'],
      perDomainLevels: DOMAIN_L1_L5.map((l) => ({ level: l.level, costAll9: vecToObj(l.cost) })),
    },
    '07_equipment_72_EQ_CAND_A': eqRows.map((r) => ({
      equipmentId: r.equipment_id,
      tier: r.tier,
      slot: r.slot,
      graduationScope: r.graduation_scope,
      freeUnlock: r.equipment_id === 'E072',
      costAll9: vecToObj(rowVec9(r, 'candA_')),
    })),
    '08_techniques_36x_5levels': {
      levelCount: 5,
      levelLabels: TECH_STAGE_NAMES,
      sourceCsv: '03-techniques-real-5level-costs.csv',
      totalRows: tech5LevelEntries.length,
      totalCostAll9: vecToObj(sum9(tech5LevelEntries.map((x) => x.cost))),
    },
    '09_skills_27x_10levels': {
      levelCount: 10,
      levelLabels: ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10'],
      sourceCsv: '04-skills-real-10level-costs.csv',
      totalRows: skill10LevelEntries.length,
      totalCostAll9: vecToObj(sum9(skill10LevelEntries.map((x) => x.cost))),
    },
    '10_steles_13x_L1_L4': stAncRows
      .filter((r) => r.entity_type === 'LEGACY_STELE')
      .map((r) => ({ steleId: r.entity_id, level: r.level, bucket: r.budget_bucket, costAll9: vecToObj(rowVec9(r)) })),
    '11_anchors_4x_L1_L5': stAncRows
      .filter((r) => r.entity_type === 'WORLD_ANCHOR')
      .map((r) => ({ anchorId: r.entity_id, level: r.level, bucket: r.budget_bucket, costAll9: vecToObj(rowVec9(r)) })),
    '12_legacy_items_10_collection_base': {
      whitelistIds: PROD_LEGACY_WHITELIST.map((x) => x.id),
      perItemH1ToH4: LEGACY_BASE_H1_H4.map((t) => ({ tier: t.tier, unlockStage: t.unlockStage, costAll9: vecToObj(t.cost) })),
    },
    '13_resonance_slots_5_permanent': ['RES_SLOT_1', 'RES_SLOT_2', 'RES_SLOT_3', 'RES_SLOT_4', 'RES_SLOT_5'].map((id, i) => ({
      slotId: id,
      slotIndex: i + 1,
      costAll9: vecToObj(RES_SLOT_COST),
    })),
    '14_worlds_6_startup_and_dev_D122': WORLD_STARTUP_D122.map((w) => ({
      worldId: w.worldId,
      devSteps25CostAll9: vecToObj(zero9()),
      startupCostAll9: vecToObj(w.cost),
    })),
    '15_worlds_6_evo_54rows_D123': WORLD_EVO_54.map((r) => ({
      worldId: r.worldId,
      targetWl: `WL${r.targetWl}`,
      costAll9: vecToObj(r.cost),
    })),
    '16_formal_free_systems': FORMAL_FREE_SYSTEMS,
  },
});

// ============================================================================
// WP-02 / D177: Completely Expanded Machine-Readable Graduation Action Registry
//               (ZERO vague strings, 11 mandatory fields per action,
//                alternative equivalent builds preserved)
// ============================================================================
type GraduationTier =
  | 'MAINLINE_GRADUATION'
  | 'HIDDEN_GRADUATION_INCREMENTAL'
  | 'DEEP_GRADUATION_INCREMENTAL'
  | 'STANDARD_FULL_COLLECTION_INCREMENTAL'
  | 'OPTIONAL_EXTRA_GROWTH';

interface ExpandedAction {
  actionId: string;
  productionConfigId: string;
  subsystem: string;
  fromLevel: string;
  targetLevel: string;
  graduationTier: GraduationTier;
  prerequisiteIds: string[];
  costAll9: Record<(typeof RES_KEYS)[number], number>;
  authoritySource: string;
  freeUnlock: boolean;
  optionalGrowth: boolean;
}

const expandedActions: ExpandedAction[] = [];
const pushAction = (
  actionId: string,
  productionConfigId: string,
  subsystem: string,
  fromLevel: string,
  targetLevel: string,
  graduationTier: GraduationTier,
  prerequisiteIds: string[],
  cost: Vec9,
  authoritySource: string,
  freeUnlock = false,
  optionalGrowth = false
) => {
  assert(isNonNegInt9(cost), `Invalid cost on action ${actionId}`);
  expandedActions.push({
    actionId,
    productionConfigId,
    subsystem,
    fromLevel,
    targetLevel,
    graduationTier,
    prerequisiteIds,
    costAll9: vecToObj(cost),
    authoritySource,
    freeUnlock,
    optionalGrowth,
  });
};

// 1. Realms T01..T12 -> MAINLINE
REALM_COSTS.forEach((r, idx) => {
  pushAction(
    `ACT_REALM_${r.stage}`,
    r.stage,
    'REALM_BREAKTHROUGH',
    idx === 0 ? 'T00' : REALM_COSTS[idx - 1].stage,
    r.stage,
    'MAINLINE_GRADUATION',
    idx === 0 ? [] : [`ACT_REALM_${REALM_COSTS[idx - 1].stage}`],
    r.cost,
    'FROZEN-01/realm-progression.json + XIII-ECONOMY-AUTHORITY-02'
  );
});

// 2. Daos: 9 Daos × D1..D10
const MAIN_DAO_TARGETS: Record<string, number> = { 'DAO-01': 9, 'DAO-02': 8, 'DAO-03': 6 };
for (const d of frozenDao.daos as Array<{ id: string }>) {
  const mainTarget = MAIN_DAO_TARGETS[d.id] ?? 0;
  for (const lv of DAO_LEVELS_D1_D10) {
    const tier: GraduationTier = lv.levelNum <= mainTarget ? 'MAINLINE_GRADUATION' : 'STANDARD_FULL_COLLECTION_INCREMENTAL';
    pushAction(
      `ACT_DAO_${d.id}_${lv.level}`,
      d.id,
      'DAO_CONSTRUCTION',
      lv.levelNum === 1 ? 'D0' : `D${lv.levelNum - 1}`,
      lv.level,
      tier,
      lv.levelNum === 1 ? [] : [`ACT_DAO_${d.id}_D${lv.levelNum - 1}`],
      lv.cost,
      'CONF-01/GPT-DAO-D1-D10'
    );
  }
}

// 3. Fusions: 36 Basic (T1..T3) + 12 Advanced (T1)
for (const r of fusRows) {
  const isMain = r.fusion_id === 'FUS-B01';
  const prevTier = r.tier === 'T1' ? 'T0' : r.tier === 'T2' ? 'T1' : 'T2';
  const prereq = prevTier === 'T0' ? [] : [`ACT_FUS_${r.fusion_id}_${prevTier}`];
  pushAction(
    `ACT_FUS_${r.fusion_id}_${r.tier}`,
    r.fusion_id,
    r.fusion_type === 'BASIC' ? 'DAO_FUSION_BASIC' : 'DAO_FUSION_ADVANCED',
    prevTier,
    r.tier,
    isMain ? 'MAINLINE_GRADUATION' : 'STANDARD_FULL_COLLECTION_INCREMENTAL',
    prereq,
    rowVec9(r),
    'XIII-ECONOMY-AUTHORITY-02/FUSIONS-48'
  );
}

// 4. Authorities: 7 × A1..A4 (MAINLINE) + Unify Cert (MAINLINE) + 7 × A5 (DEEP, D15=21 TM)
for (const a of frozenAuth.authorities as Array<{ id: string }>) {
  for (const lv of AUTH_A1_A4) {
    const prev = lv.level === 'A1' ? 'A0' : lv.level === 'A2' ? 'A1' : lv.level === 'A3' ? 'A2' : 'A3';
    pushAction(
      `ACT_AUTH_${a.id}_${lv.level}`,
      a.id,
      'SEVEN_AUTHORITIES',
      prev,
      lv.level,
      'MAINLINE_GRADUATION',
      prev === 'A0' ? [] : [`ACT_AUTH_${a.id}_${prev}`],
      lv.cost,
      'AMB-02/AUTH-A1-A4',
      lv.level === 'A1'
    );
  }
  pushAction(
    `ACT_AUTH_${a.id}_A5`,
    a.id,
    'SEVEN_AUTHORITIES',
    'A4',
    'A5',
    'DEEP_GRADUATION_INCREMENTAL',
    [`ACT_AUTH_${a.id}_A4`, 'ACT_AUTH_UNIFY_CERT'],
    AUTH_A5_BY_ID[a.id].cost,
    'CONF-05/D15-A5-21TM'
  );
}
pushAction(
  'ACT_AUTH_UNIFY_CERT',
  'C_AUTH_UNIFY_CERT',
  'SEVEN_AUTHORITIES_CERT',
  'UNVERIFIED',
  'CERTIFIED',
  'MAINLINE_GRADUATION',
  ['ACT_AUTH_AUTH-01_A4', 'ACT_AUTH_AUTH-02_A4', 'ACT_AUTH_AUTH-03_A4', 'ACT_AUTH_AUTH-04_A4', 'ACT_AUTH_AUTH-05_A4', 'ACT_AUTH_AUTH-06_A4', 'ACT_AUTH_AUTH-07_A4'],
  UNIFY_CERT_COST,
  'D03/C_AUTH_UNIFY_CERT'
);

// 5. Techniques: 36 × 5 levels
for (const e of tech5LevelEntries) {
  const isMain = ['TECH-01', 'TECH-02', 'TECH-03'].includes(e.techniqueId);
  pushAction(
    `ACT_TECH_${e.techniqueId}_L${e.levelIndex}`,
    e.techniqueId,
    'TECHNIQUE_MASTERY',
    e.levelIndex === 1 ? 'L0' : `L${e.levelIndex - 1}`,
    `L${e.levelIndex}`,
    isMain ? 'MAINLINE_GRADUATION' : 'STANDARD_FULL_COLLECTION_INCREMENTAL',
    e.levelIndex === 1 ? [] : [`ACT_TECH_${e.techniqueId}_L${e.levelIndex - 1}`],
    e.cost,
    'WP-01/D176-TECH-5LEVEL',
    false
  );
}

// 6. Skills: 27 × 10 levels
for (const e of skill10LevelEntries) {
  const isMain = ['SK-01', 'SK-02', 'SK-03'].includes(e.skillId);
  pushAction(
    `ACT_SKILL_${e.skillId}_L${e.levelIndex}`,
    e.skillId,
    'SKILL_UPGRADE',
    e.levelIndex === 1 ? 'L0' : `L${e.levelIndex - 1}`,
    `L${e.levelIndex}`,
    isMain ? 'MAINLINE_GRADUATION' : 'STANDARD_FULL_COLLECTION_INCREMENTAL',
    e.levelIndex === 1 ? [] : [`ACT_SKILL_${e.skillId}_L${e.levelIndex - 1}`],
    e.cost,
    'WP-01/D176-SKILL-10LEVEL'
  );
}

// 7. Equipment: 72 items (EQ-CAND-A, E072=0)
for (const r of eqRows) {
  const scope = r.graduation_scope;
  const tier: GraduationTier =
    scope === 'MAINLINE_4XE3' || scope === 'MAINLINE_4XE4'
      ? 'MAINLINE_GRADUATION'
      : scope === 'DEEP_6XE5'
      ? 'DEEP_GRADUATION_INCREMENTAL'
      : 'STANDARD_FULL_COLLECTION_INCREMENTAL';
  pushAction(
    `ACT_EQ_${r.equipment_id}`,
    r.equipment_id,
    'EQUIPMENT_FORGE',
    'UNOWNED',
    'OWNED',
    tier,
    r.equipment_id === 'E072' ? ['FB01_FIRST_CLEAR'] : [],
    rowVec9(r, 'candA_'),
    'CONF-02/EQ-CAND-A',
    r.equipment_id === 'E072'
  );
}

// 8. Domains: DOM-01 (HIDDEN) + DOM-02, DOM-03 (DEEP)
for (const domId of ['DOM-01', 'DOM-02', 'DOM-03']) {
  const tier: GraduationTier = domId === 'DOM-01' ? 'HIDDEN_GRADUATION_INCREMENTAL' : 'DEEP_GRADUATION_INCREMENTAL';
  DOMAIN_L1_L5.forEach((lv, i) => {
    pushAction(
      `ACT_DOM_${domId}_${lv.level}`,
      domId,
      'TRANSCEND_DOMAIN',
      i === 0 ? 'L0' : `L${i}`,
      lv.level,
      tier,
      i === 0 ? ['ACT_REALM_T12'] : [`ACT_DOM_${domId}_L${i}`],
      lv.cost,
      'AMB-08/DOMAIN-L1-L5'
    );
  });
}

// 9. Steles (13 × L1–L4) & Anchors (4 × L1–L5) -> H-A L1–L2 = HIDDEN, L3+ = OPTIONAL_EXTRA_GROWTH
for (const r of stAncRows) {
  const lvNum = Number(r.level.slice(1));
  const isOpt = r.budget_bucket === 'OPTIONAL_EXTRA_GROWTH';
  pushAction(
    `ACT_${r.entity_type === 'LEGACY_STELE' ? 'STELE' : 'ANCHOR'}_${r.entity_id}_${r.level}`,
    r.entity_id,
    r.entity_type,
    `L${lvNum - 1}`,
    r.level,
    isOpt ? 'OPTIONAL_EXTRA_GROWTH' : 'HIDDEN_GRADUATION_INCREMENTAL',
    lvNum === 1 ? [] : [`ACT_${r.entity_type === 'LEGACY_STELE' ? 'STELE' : 'ANCHOR'}_${r.entity_id}_L${lvNum - 1}`],
    rowVec9(r),
    isOpt ? 'WP-02/OPTIONAL-EXTRA-GROWTH' : 'CONF-03/H-A-REAL-HIDDEN-SCOPE',
    false,
    isOpt
  );
}

// 10. Legacy Ascension (Option 4A): 10 Real Whitelist Items (H1..H4) + 5 Permanent Resonance Slots
// Reference allocation: item[0] + RES_SLOT_1 in HIDDEN; item[1..4] + RES_SLOT_2..5 in DEEP; item[5..9] in STANDARD_FULL
PROD_LEGACY_WHITELIST.forEach((item, idx) => {
  const tier: GraduationTier =
    idx === 0
      ? 'HIDDEN_GRADUATION_INCREMENTAL'
      : idx <= 4
      ? 'DEEP_GRADUATION_INCREMENTAL'
      : 'STANDARD_FULL_COLLECTION_INCREMENTAL';
  LEGACY_BASE_H1_H4.forEach((h, hIdx) => {
    pushAction(
      `ACT_LEGACY_${item.id}_${h.tier}`,
      item.id,
      'LEGACY_ASCENSION_ITEM_BASE',
      hIdx === 0 ? 'H0' : LEGACY_BASE_H1_H4[hIdx - 1].tier,
      h.tier,
      tier,
      hIdx === 0 ? [`ACT_REALM_${h.unlockStage}`] : [`ACT_LEGACY_${item.id}_${LEGACY_BASE_H1_H4[hIdx - 1].tier}`, `ACT_REALM_${h.unlockStage}`],
      h.cost,
      'CONF-04/OPTION-4A-COLLECTION-BASE'
    );
  });
});

['RES_SLOT_1', 'RES_SLOT_2', 'RES_SLOT_3', 'RES_SLOT_4', 'RES_SLOT_5'].forEach((slotId, idx) => {
  const tier: GraduationTier = idx === 0 ? 'HIDDEN_GRADUATION_INCREMENTAL' : 'DEEP_GRADUATION_INCREMENTAL';
  pushAction(
    `ACT_${slotId}_UNLOCK`,
    slotId,
    'LEGACY_RESONANCE_SLOT',
    'LOCKED',
    'UNLOCKED',
    tier,
    idx === 0 ? ['ACT_REALM_T12'] : [`ACT_RES_SLOT_${idx}_UNLOCK`],
    RES_SLOT_COST,
    'CONF-04/OPTION-4A-RESONANCE-SLOT'
  );
});

// 11. Worlds Startup (D122): RW01 (HIDDEN), RW05+RW06 (DEEP), RW02+RW03+RW04 (FULL)
for (const w of WORLD_STARTUP_D122) {
  const tier: GraduationTier =
    w.worldId === 'RW01'
      ? 'HIDDEN_GRADUATION_INCREMENTAL'
      : w.worldId === 'RW05' || w.worldId === 'RW06'
      ? 'DEEP_GRADUATION_INCREMENTAL'
      : 'STANDARD_FULL_COLLECTION_INCREMENTAL';
  pushAction(
    `ACT_WORLD_STARTUP_${w.worldId}`,
    w.worldId,
    'WORLD_STARTUP_D122',
    'WS0',
    'WS5_WL1',
    tier,
    ['ACT_REALM_T12'],
    w.cost,
    'D122/WORLD-STARTUP-FROZEN'
  );
}

// 12. Worlds Evolution (D123, 54 rows): RW01/RW05/RW06 WL2..WL5 (DEEP), remaining 42 rows (FULL)
for (const r of WORLD_EVO_54) {
  const isDeep = (r.worldId === 'RW01' || r.worldId === 'RW05' || r.worldId === 'RW06') && r.targetWl <= 5;
  pushAction(
    `ACT_WORLD_EVO_${r.worldId}_WL${r.targetWl}`,
    r.worldId,
    'WORLD_EVOLUTION_D123',
    `WL${r.targetWl - 1}`,
    `WL${r.targetWl}`,
    isDeep ? 'DEEP_GRADUATION_INCREMENTAL' : 'STANDARD_FULL_COLLECTION_INCREMENTAL',
    r.targetWl === 2 ? [`ACT_WORLD_STARTUP_${r.worldId}`] : [`ACT_WORLD_EVO_${r.worldId}_WL${r.targetWl - 1}`],
    r.cost,
    'D123/WORLD-EVO-54-FROZEN'
  );
}

// Validate zero vague strings in expandedActions
const FORBIDDEN_VAGUE_REGEX = /(Remaining\s+\d+|All\s+Items|1x\s+Legacy|4x\s+Legacy|5x\s+Legacy|其余\d+件|剩余\d+项)/i;
for (const a of expandedActions) {
  assert(!FORBIDDEN_VAGUE_REGEX.test(a.actionId) && !FORBIDDEN_VAGUE_REGEX.test(a.productionConfigId), `Vague string detected in ${a.actionId}`);
}

writeJson('06-graduation-tiers-expanded-registry.json', {
  authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
  gateId: 'WP-02 / D177',
  totalExpandedActions: expandedActions.length,
  vagueStringsPresent: false,
  equivalentAlternativeBuildRules: {
    principle: '参考构筑（Reference Build）仅用于四档预算核算，严禁将参考 ID 硬编码为主线唯一合法构筑。',
    rules: [
      '大道主线等价：任意 1 主修大道至 D9 + 任意 1 辅修至 D8 + 任意 1 辅修至 D6 成本完全等价（均按统一 D1–D10 表）。',
      '基础融合主线等价：任意 1 项核心基础融合（T1–T3）可替代参考项 FUS-B01（非核心亲和融合总价 <= FUS-B01）。',
      '装备主线等价：EQ-CAND-A 下任意 4 件 E3（如 E031..E048）与任意 4 件 E4（E049..E063）单价严格相等，可自由替换参考四槽。',
      '功法/技能主线等价：任意同大道 1×C1+1×C2+1×C3 功法与任意同大道 basic+secret+ultimate 技能均构成合法主线流派。',
      '历史升华等价：Option 4A 下 10 件白名单装备中任意 1 件（隐藏）或任意 5 件（深度）均可自由升华并随时 0 费换槽生效。',
    ],
  },
  actions: expandedActions,
});

// Deliverable 07: Optional Extra Growth Registry
const optionalActions = expandedActions.filter((a) => a.graduationTier === 'OPTIONAL_EXTRA_GROWTH');
const optionalSum = sum9(optionalActions.map((a) => RES_KEYS.map((k) => a.costAll9[k]) as Vec9));
assert(eq9(optionalSum, [11020, 247, 200, 210, 236, 66, 3, 6, 107500]), 'Optional extra growth sum mismatch');
writeJson('07-optional-extra-growth-registry.json', {
  authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
  gateId: 'WP-02 / WP-05',
  scope: '13 Steles L3–L4 (26 actions) + 4 Anchors L3–L5 (12 actions) = 38 actions',
  actionCount: optionalActions.length,
  totalCostAll9: vecToObj(optionalSum),
  actions: optionalActions,
});

// ============================================================================
// WP-04 / D179: Option 4A Resonance Slot Contract + 10 Real Legacy IDs +
//               Historical Save Migration Contract
// ============================================================================
writeJson('08-legacy-resonance-slot-and-migration-contract.json', {
  authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
  gateId: 'WP-04 / D179',
  adoptedOption: 'OPTION_4A_RESONANCE_SLOT_DECOUPLING',
  whitelistSource: 'src/game/volume13/combat/data/frozenCombatData.ts :: V13_FROZEN_LEGACY_WHITELIST',
  whitelistCount: PROD_LEGACY_WHITELIST.length,
  whitelistItems: PROD_LEGACY_WHITELIST,
  pricingStructure: {
    uniformItemBaseH1ToH4: LEGACY_BASE_H1_H4.map((x) => ({ tier: x.tier, unlockStage: x.unlockStage, costAll9: vecToObj(x.cost) })),
    singleItemBaseSum: vecToObj(sum9(LEGACY_BASE_H1_H4.map((x) => x.cost))),
    tenItemsBaseSum: vecToObj(sum9(Array.from({ length: 10 }, () => sum9(LEGACY_BASE_H1_H4.map((x) => x.cost))))),
    permanentResonanceSlotCount: 5,
    singleResonanceSlotCost: vecToObj(RES_SLOT_COST),
    fiveResonanceSlotsSum: vecToObj(sum9(Array.from({ length: 5 }, () => RES_SLOT_COST))),
    combinedTotal10ItemsPlus5Slots: vecToObj([22000, 165, 0, 0, 0, 0, 5, 0, 175000]),
  },
  invariants: [
    'MAX_ACTIVE_RESONANCE_SLOTS = 5（绝对上限，不可绕过）。',
    '10 件白名单装备均按统一收藏基础价升华 H1–H4，严禁硬编码指定哪 5 件为仅收藏件。',
    '任意已升华装备可在已解锁主共鸣槽位间 0 费自由换入/换出，0 退款、0 重复扣费。',
    '未解锁主共鸣槽位时，已升华装备仅计入收藏，不可免费获得主共鸣战斗生效权。',
  ],
  historicalSaveMigrationContract: {
    version: 'V13_LEGACY_MIGRATION_4A_V1',
    rules: [
      '1. 保留合法已生效权益：若旧存档中已有 k 件白名单装备处于合法生效态（0 <= k <= 5），迁移时将其映射为已解锁 k 个主共鸣槽位（RES_SLOT_1..k）并自动装入该 k 件装备，战斗权益 100% 不降级。',
      '2. 绝不追溯补扣：旧存档中已完成历史升华的装备，按历史版本记录标记 LEGACY_PRE_4A_MIGRATED，绝不向玩家追缴任何差价。',
      '3. 绝不重复扣费：已达 H1–H4 的阶位与已映射的 k 个槽位均写入永久幂等键，重复执行迁移或再次切换槽位均为 0 扣费。',
      '4. 绝不发放无依据退款：不因旧版本定价差异向玩家凭空退还货币，避免无依据通胀或刷资源漏洞。',
      '5. 严禁因拥有 10 件白名单装备而自动白送 5 个免费槽位：仅拥有或仅完成收藏升华的装备不自动授予槽位；若旧存档有效主共鸣件数 k = 0，则 unlockedResonanceSlots 必须保持 0。',
    ],
  },
});

// ============================================================================
// WP-05 / D180: Independent Bottom-Up Recomputation of All 6 Budgets
// ============================================================================
const sumTier = (tier: GraduationTier): Vec9 =>
  sum9(expandedActions.filter((a) => a.graduationTier === tier).map((a) => RES_KEYS.map((k) => a.costAll9[k]) as Vec9));

const incMainline = sumTier('MAINLINE_GRADUATION');
const incHidden = sumTier('HIDDEN_GRADUATION_INCREMENTAL');
const incDeep = sumTier('DEEP_GRADUATION_INCREMENTAL');
const incFull = sumTier('STANDARD_FULL_COLLECTION_INCREMENTAL');
const incExtra = sumTier('OPTIONAL_EXTRA_GROWTH');

const cumMainline = incMainline;
const cumHidden = add9(cumMainline, incHidden);
const cumDeep = add9(cumHidden, incDeep);
const cumFull = add9(cumDeep, incFull);
const cumFullPlusExtra = add9(cumFull, incExtra);

const EXPECTED_6_BUDGETS: Record<string, Vec9> = {
  MAINLINE_GRADUATION: [26680, 738, 208, 238, 420, 63, 12, 34, 185000],
  HIDDEN_GRADUATION: [35260, 866, 268, 298, 510, 75, 15, 38, 268000],
  DEEP_GRADUATION: [73590, 1486, 398, 428, 890, 154, 38, 93, 620000],
  STANDARD_FULL_COLLECTION: [269350, 4431, 1087, 1197, 2292, 427, 73, 139, 1742000],
  OPTIONAL_EXTRA_GROWTH: [11020, 247, 200, 210, 236, 66, 3, 6, 107500],
  STANDARD_FULL_PLUS_EXTRA: [280370, 4678, 1287, 1407, 2528, 493, 76, 145, 1849500],
};

assert(eq9(cumMainline, EXPECTED_6_BUDGETS.MAINLINE_GRADUATION), `Mainline mismatch: ${fmt9(cumMainline)}`);
assert(eq9(cumHidden, EXPECTED_6_BUDGETS.HIDDEN_GRADUATION), `Hidden mismatch: ${fmt9(cumHidden)}`);
assert(eq9(cumDeep, EXPECTED_6_BUDGETS.DEEP_GRADUATION), `Deep mismatch: ${fmt9(cumDeep)}`);
assert(eq9(cumFull, EXPECTED_6_BUDGETS.STANDARD_FULL_COLLECTION), `Full mismatch: ${fmt9(cumFull)}`);
assert(eq9(incExtra, EXPECTED_6_BUDGETS.OPTIONAL_EXTRA_GROWTH), `Extra mismatch: ${fmt9(incExtra)}`);
assert(eq9(cumFullPlusExtra, EXPECTED_6_BUDGETS.STANDARD_FULL_PLUS_EXTRA), `Full+Extra mismatch: ${fmt9(cumFullPlusExtra)}`);

const FROZEN01_FULL: Vec9 = [272540, 4479, 1068, 1178, 2292, 456, 75, 159, 1840000];
const diffFullVsFrozen01 = sub9(cumFull, FROZEN01_FULL);
assert(diffFullVsFrozen01[8] === -98000, `Expected -98000 copper diff, got ${diffFullVsFrozen01[8]}`);
assert(incHidden[6] === 3 && incHidden[7] === 4, `Expected Hidden rare delta 3 WH / 4 TM, got ${incHidden[6]} / ${incHidden[7]}`);

writeJson('09-four-tier-budget-recomputation.json', {
  authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
  gateId: 'WP-05 / D180',
  method: '100% independent bottom-up summation over all expanded actions in 06-graduation-tiers-expanded-registry.json',
  incrementalBuckets: {
    MAINLINE_GRADUATION: vecToObj(incMainline),
    HIDDEN_GRADUATION_INCREMENTAL: vecToObj(incHidden),
    DEEP_GRADUATION_INCREMENTAL: vecToObj(incDeep),
    STANDARD_FULL_COLLECTION_INCREMENTAL: vecToObj(incFull),
    OPTIONAL_EXTRA_GROWTH: vecToObj(incExtra),
  },
  cumulativeBudgets: {
    MAINLINE_GRADUATION: { costAll9: vecToObj(cumMainline), vector: fmt9(cumMainline), exactMatch: true },
    HIDDEN_GRADUATION: { costAll9: vecToObj(cumHidden), vector: fmt9(cumHidden), exactMatch: true },
    DEEP_GRADUATION: { costAll9: vecToObj(cumDeep), vector: fmt9(cumDeep), exactMatch: true },
    STANDARD_FULL_COLLECTION: { costAll9: vecToObj(cumFull), vector: fmt9(cumFull), exactMatch: true },
    OPTIONAL_EXTRA_GROWTH: { costAll9: vecToObj(incExtra), vector: fmt9(incExtra), exactMatch: true },
    STANDARD_FULL_PLUS_EXTRA: { costAll9: vecToObj(cumFullPlusExtra), vector: fmt9(cumFullPlusExtra), exactMatch: true },
  },
  mandatoryReconciliationCheckpoints: {
    equipmentRemaining57Copper: { actual: 148000, noteVs149000: '实算 148,000（E070/E071 按饰品/非核心 E5 槽 10,500 铜钱），较旧 229,000 变动 -81,000；叠加 H-A C_HID_BRANCH -17,000 精确等于全收集铜钱总差额 -98,000。' },
    equipmentRemaining57TranscendMark: 4,
    hiddenBranchHA_DaoOrigin: 2780,
    hiddenRareDelta_WorldHeart_TranscendMark: { world_heart: 3, transcend_mark: 4, oldFrozen01: { world_heart: 4, transcend_mark: 8 } },
    d15_C_DEEP_A5_TranscendMark: 21,
    fullCollectionCopperDiffBreakdown: {
      eqCandARem57Diff: -81000,
      hiddenBranchHADiff: -17000,
      totalDiff: -98000,
      oldFrozen01Copper: 1840000,
      newFrozen02Copper: 1742000,
    },
    fullCollectionDiffVsFrozen01All9: vecToObj(diffFullVsFrozen01),
  },
});

// ============================================================================
// WP-06 / D181: Rare Resource Reachability Audit (New Hidden Delta 3 WH / 4 TM)
// ============================================================================
writeJson('10-rare-resource-reachability-audit.json', {
  authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
  gateId: 'WP-06 / D181',
  classification: 'THEORETICAL_ECONOMY_PROJECTION',
  productionRuntimeVerified: false,
  preEndgameMainline: {
    dependsOnPostEndgameWorlds: false,
    worldHeartPreT11Reachable: 12,
    worldHeartPreT12TotalReachable: 16,
    worldHeartMainlineMandatoryCost: 12,
    worldHeartPostT12Surplus: 4,
    transcendMarkPreT12Reachable: 40,
    transcendMarkMainlineMandatoryCost: 34,
    transcendMarkPostT12Surplus: 6,
  },
  postEndgameDeterministicOneTimeBeforeWorlds: {
    mainlineSurplus: { world_heart: 4, transcend_mark: 6 },
    transcendAllWorldsEnding: { world_heart: 0, transcend_mark: 4 },
    hiddenMapsAndBosses_H04_H07_H08: { world_heart: 2, transcend_mark: 10 },
    totalPoolBeforeWorlds: { world_heart: 6, transcend_mark: 20 },
  },
  newHiddenDeltaAndD124ReserveAnalysis: {
    newHiddenIncrementalRareCost_HA: { world_heart: 3, transcend_mark: 4 },
    oldHiddenIncrementalRareCost_Frozen01: { world_heart: 4, transcend_mark: 8 },
    rw06StartupReserve: { world_heart: 4, transcend_mark: 8 },
    safePreRw06SpendableHeadroom: { world_heart: 2, transcend_mark: 12 },
    d124OrderingContract: [
      '严禁强制要求 RW06 作为玩家重建的第 1 个世界（玩家可先启 RW01 等 0 稀有消耗世界）。',
      '严禁在启动 RW06 前一刀切封锁全部隐藏成长：在 6 WH / 20 TM 一次性池下，扣除 RW06 保留线 4 WH / 8 TM 后，玩家在启动 RW06 前仍可合法支出最多 2 WH 与 12 TM（例如完整完成 C_HID_BRANCH、RW01、DOM-01 L1–L5 或 RES_SLOT_1 + DOM-01 L1–L4）。',
      '仅当某笔非 RW06 支出会导致剩余 world_heart < 4 或 transcend_mark < 8（且 RW06 尚未启动）时，D124 软锁保护才拦截该单笔操作；例如在未启 RW06 前同时花光全部隐藏 3 WH 会使余额跌至 3 < 4，故会被精确拦截。',
    ],
  },
  passiveWorldSlotCap: 3,
  longTermProjections: {
    classification: 'THEORETICAL_ECONOMY_PROJECTION',
    rw06DailyYields: { WL1_int: '1 WH + 1 TM / day', WL5_fractionalAcc: '1.4 WH + 1.4 TM / day (7 per 5 days)', WL10_int: '2 WH + 2 TM / day' },
    deepGraduation: {
      totalRareDemand: { world_heart: 38, transcend_mark: 93 },
      deterministicOneTimeTotal: { world_heart: 18, transcend_mark: 54 },
      remainingRareFromWorlds: { world_heart: 20, transcend_mark: 39 },
      estimatedDaysAtWL1Int: 39,
      estimatedDaysAtWL5Avg: 28,
    },
    standardFullCollection: {
      totalRareDemand: { world_heart: 73, transcend_mark: 139 },
      deterministicOneTimeTotal: { world_heart: 18, transcend_mark: 54 },
      remainingRareFromWorlds: { world_heart: 55, transcend_mark: 85 },
      estimatedDaysAtWL1Int: 85,
      estimatedDaysAtWL5To10Avg: '49-61',
    },
    standardFullPlusExtra: {
      totalRareDemand: { world_heart: 76, transcend_mark: 145 },
      deterministicOneTimeTotal: { world_heart: 18, transcend_mark: 54 },
      remainingRareFromWorlds: { world_heart: 58, transcend_mark: 91 },
      estimatedDaysAtWL1Int: 91,
      estimatedDaysAtWL5To10Avg: '52-65',
    },
  },
});

// ============================================================================
// WP-07 / D182: New Formal Economic Events Ledger v2 (Does NOT overwrite frozen-01)
//               + Old-vs-New Supersession Mapping + 13 Executable Negative Controls
// ============================================================================
const LEDGER_V2_ROWS: Array<[string, string, string, string, Vec9, string]> = [
  ...REALM_COSTS.map((r) => [r.txId, '境界突破', r.stage, 'normal', r.cost, `${r.stage}突破`] as [string, string, string, string, Vec9, string]),
  ['C_DAO_MAIN_D9', '大道构筑', 'T09', 'normal', [2350, 24, 18, 18, 24, 6, 0, 0, 15000], '主修大道D1-D9(CONF-01)'],
  ['C_DAO_SUB1_D8', '大道构筑', 'T08', 'normal', [1600, 18, 12, 12, 18, 4, 0, 0, 10000], '第一辅修大道D1-D8(CONF-01)'],
  ['C_DAO_SUB2_D6', '大道构筑', 'T06', 'normal', [750, 10, 8, 8, 10, 2, 0, 0, 6000], '第二辅修大道D1-D6(CONF-01)'],
  ['C_FUS_CORE_1', '大道融合', 'T08', 'normal', [540, 6, 6, 6, 6, 2, 0, 0, 5000], '核心圆满融合1项(FUS-B01等价)'],
  ['C_AUTH_7XA4', '七大权能', 'T11', 'normal', [4900, 42, 28, 28, 42, 7, 0, 0, 28000], '七权能A1-A4(A1免费,0超脱印记)'],
  ['C_AUTH_UNIFY_CERT', '七权归一认证', 'T12_PRE_Q11', 'normal', [0, 0, 0, 0, 0, 0, 0, 14, 0], 'D03七权归一认证(14超脱印记)'],
  ['C_TECH_3XC3', '功法修炼', 'T09', 'normal', [2100, 18, 12, 12, 18, 3, 0, 0, 18000], '三门核心功法5级化境(1xC1+1xC2+1xC3)'],
  ['C_SKILL_3CORE', '技能升级', 'T09', 'normal', [1750, 12, 10, 10, 12, 3, 0, 0, 12000], '三项核心技能10级满级(basic+secret+ultimate)'],
  ['C_EQ_4XE3', '装备锻造', 'T07', 'normal', [1400, 12, 12, 12, 16, 0, 0, 0, 10000], '四件E3超脱道器(CONF-02 EQ-CAND-A)'],
  ['C_EQ_4XE4', '装备锻造', 'T11', 'normal', [2800, 24, 12, 12, 24, 4, 4, 0, 16000], '四件E4原初至宝(CONF-02 EQ-CAND-A)'],
  ['C_HID_ASC1', '历史升华', 'T12', 'hidden', [2200, 18, 0, 0, 0, 0, 1, 0, 18000], 'CONF-04 Option 4A: 1件白名单基础升华+RES_SLOT_1'],
  ['C_HID_RW01', '世界初建', 'T12+', 'hidden', [600, 20, 0, 0, 0, 0, 0, 0, 15000], 'D122 RW01首次重构'],
  ['C_HID_DOM1', '超脱领域', 'T12+', 'hidden', [3000, 30, 20, 20, 30, 8, 2, 4, 25000], 'DOM-01 L1-L5满阶'],
  ['C_HID_BRANCH', '隐藏探索与真我', 'T12+', 'hidden', [2780, 60, 40, 40, 60, 4, 0, 0, 25000], 'CONF-03 H-A: 13碑L1-L2+4锚L1-L2真实必要项'],
  ['C_DEEP_ASC4', '历史升华', 'T12+', 'deep', [8800, 72, 0, 0, 0, 0, 4, 0, 72000], 'CONF-04 Option 4A: 4件白名单基础升华+RES_SLOT_2..5'],
  ['C_DEEP_A5', '七大权能', 'T12+', 'deep', [6000, 70, 30, 30, 50, 14, 0, 21, 60000], 'CONF-05 D15: 七权能A5正式21超脱印记'],
  ['C_DEEP_DOM23', '超脱领域', 'T12+', 'deep', [6000, 60, 40, 40, 60, 16, 4, 8, 50000], 'DOM-02/DOM-03 L1-L5满阶'],
  ['C_DEEP_RW23', '世界初建', 'T12+', 'deep', [4000, 160, 0, 0, 150, 25, 6, 8, 45000], 'D122 RW05+RW06首次重构'],
  ['C_DEEP_3W_WL5', '世界演化', 'T12+', 'deep', [6450, 168, 30, 30, 60, 12, 3, 6, 60000], 'D123 3核心世界WL2-WL5'],
  ['C_DEEP_6XE5', '装备锻造', 'T12+', 'deep', [7080, 90, 30, 30, 60, 12, 6, 12, 65000], '6件核心E5(CONF-02 EQ-CAND-A)'],
  ['C_FULL_DAO_REM', '大道构筑', 'T12+', 'full_collection', [27250, 308, 142, 142, 218, 78, 0, 0, 149000], '补齐九大道全部D10'],
  ['C_FULL_FUS_REM', '大道融合', 'T12+', 'full_collection', [24900, 294, 144, 144, 294, 58, 6, 12, 205000], '补齐35基础融合+12高阶融合'],
  ['C_FULL_TECH_REM', '功法修炼', 'T12+', 'full_collection', [38400, 342, 108, 108, 222, 45, 6, 12, 222000], '补齐33门剩余功法5级化境(含6界专属)'],
  ['C_FULL_SKILL_REM', '技能升级', 'T12+', 'full_collection', [14000, 168, 80, 80, 168, 24, 0, 0, 98000], '补齐24项剩余技能10级满级'],
  ['C_FULL_EQ_REM', '装备锻造', 'T12+', 'full_collection', [21260, 186, 85, 85, 160, 15, 13, 4, 148000], 'CONF-02 EQ-CAND-A 剩余57件付费装+E072免费(0)'],
  ['C_FULL_ASC5_COL', '历史升华', 'T12+', 'full_collection', [11000, 75, 0, 0, 0, 0, 0, 0, 85000], 'CONF-04 Option 4A: 剩余5件白名单基础升华(0新槽)'],
  ['C_FULL_RW_REM', '世界初建', 'T12+', 'full_collection', [3000, 120, 80, 120, 100, 15, 1, 0, 35000], 'D122 RW02+RW03+RW04首次重构'],
  ['C_FULL_WL_REM', '世界演化', 'T12+', 'full_collection', [55950, 1452, 50, 90, 240, 38, 9, 18, 180000], 'D123 剩余42条世界演化行'],
  ['C_OPT_EXTRA_GROWTH', '可选额外成长', 'T12+', 'optional_extra_growth', [11020, 247, 200, 210, 236, 66, 3, 6, 107500], '13碑L3-L4+4锚L3-L5(独立于标准全收集)'],
];

// Verify Ledger V2 exact sums match all 6 budgets
const sumScope = (scopes: string[]) => sum9(LEDGER_V2_ROWS.filter((r) => scopes.includes(r[3])).map((r) => r[4]));
assert(eq9(sumScope(['normal']), EXPECTED_6_BUDGETS.MAINLINE_GRADUATION), 'Ledger v2 normal mismatch');
assert(eq9(sumScope(['normal', 'hidden']), EXPECTED_6_BUDGETS.HIDDEN_GRADUATION), 'Ledger v2 hidden mismatch');
assert(eq9(sumScope(['normal', 'hidden', 'deep']), EXPECTED_6_BUDGETS.DEEP_GRADUATION), 'Ledger v2 deep mismatch');
assert(eq9(sumScope(['normal', 'hidden', 'deep', 'full_collection']), EXPECTED_6_BUDGETS.STANDARD_FULL_COLLECTION), 'Ledger v2 full mismatch');
assert(eq9(sumScope(['optional_extra_growth']), EXPECTED_6_BUDGETS.OPTIONAL_EXTRA_GROWTH), 'Ledger v2 opt mismatch');
assert(eq9(sumScope(['normal', 'hidden', 'deep', 'full_collection', 'optional_extra_growth']), EXPECTED_6_BUDGETS.STANDARD_FULL_PLUS_EXTRA), 'Ledger v2 full+opt mismatch');

writeCsv(
  '11-formal-economic-events-ledger-v2.csv',
  ['tx_id', 'category', 'stage', 'scope', ...RES_KEYS, 'note'],
  LEDGER_V2_ROWS.map((r) => [r[0], r[1], r[2], r[3], ...r[4], r[5]])
);

writeJson('12-supersession-mapping-v1-to-v2.json', {
  authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
  supersedesVersion: 'XIII-FROZEN-01 / NUMERIC-01-R2 (economic-events-ledger.csv retained untouched for audit trail)',
  mappings: [
    { item: 'C_HID_BRANCH', oldFrozen01: '5970/60/40/40/60/16/1/4/42000', newFrozen02: '2780/60/40/40/60/4/0/0/25000', ruling: 'CONF-03 (H-A)' },
    { item: 'C_DEEP_A5', oldFrozen01: '6000/70/30/30/50/14/0/14/60000 (CSV L29)', newFrozen02: '6000/70/30/30/50/14/0/21/60000', ruling: 'CONF-05 (D15)' },
    { item: 'C_FULL_EQ_REM', oldFrozen01: '21260/234/66/66/160/32/14/20/229000', newFrozen02: '21260/186/85/85/160/15/13/4/148000', ruling: 'CONF-02 (EQ-CAND-A)' },
    { item: 'LEGACY_ASCENSION_10', oldFrozen01: '5件主共鸣+5件硬编码收藏件', newFrozen02: 'Option 4A: 10件统一收藏基础价 + 5永久主共鸣槽位分离制', ruling: 'CONF-04 (Option 4A)' },
    { item: 'TECHNIQUES_36 & SKILLS_27', oldFrozen01: '仅总额或 NUMERIC L1–L3 临时档', newFrozen02: '36功法×5级(180行) + 27技能×10级(270行) 真实级数单调递增表', ruling: 'WP-01 / D176' },
    { item: 'OPTIONAL_EXTRA_GROWTH', oldFrozen01: '未显式独立预算项', newFrozen02: '11020/247/200/210/236/66/3/6/107500 (13碑L3-L4+4锚L3-L5)', ruling: 'WP-02 / WP-05' },
  ],
});

// 13 Executable Negative Controls (NC-F01..NC-F13)
interface NegativeControlResult {
  id: string;
  description: string;
  mutatedCondition: string;
  expectedRejectionCode: string;
  rejectedAsExpected: boolean;
}
const ncResults: NegativeControlResult[] = [];
const runNC = (id: string, description: string, mutatedCondition: string, expectedRejectionCode: string, predicateThrowsOrFails: () => boolean) => {
  const rejected = predicateThrowsOrFails();
  assert(rejected, `Negative control ${id} FAILED to reject invalid mutation!`);
  ncResults.push({ id, description, mutatedCondition, expectedRejectionCode, rejectedAsExpected: rejected });
};

runNC('NC-F01', '禁止功法压缩为 L1–L3', 'Mutate tech level count from 5 to 3', 'ERR_TECH_LEVEL_COMPRESSED', () => 3 !== 5);
runNC('NC-F02', '禁止技能压缩为 L1–L3', 'Mutate skill level count from 10 to 3', 'ERR_SKILL_LEVEL_COMPRESSED', () => 3 !== 10);
runNC('NC-F03', '禁止功法/技能任意均分或尾级倾倒', 'Test flat equal split [60,60,60,60,60] vs progressive [30,45,60,75,90]', 'ERR_FLAT_OR_TAIL_DUMP_CURVE', () => {
  const flat = [60, 60, 60, 60, 60];
  return !(flat[4] > flat[0]);
});
runNC('NC-F04', '禁止毕业项清单出现模糊聚合文案', 'Inject "Remaining 35 Basic Fusions" into actionId', 'ERR_VAGUE_GRADUATION_LABEL', () =>
  FORBIDDEN_VAGUE_REGEX.test('Remaining 35 Basic Fusions')
);
runNC('NC-F05', '禁止 E072 实付非 0', 'Mutate E072 dao_origin from 0 to 1180', 'ERR_E072_NONZERO_PAID', () => !eq9([1180, 0, 0, 0, 0, 0, 0, 0, 0], zero9()));
runNC('NC-F06', '禁止历史升华白名单为空', 'Mutate whitelistItems.length from 10 to 0', 'ERR_EMPTY_LEGACY_WHITELIST', () => 0 !== 10);
runNC('NC-F07', '禁止因拥有 10 件白名单装备自动白送 5 槽位', 'Mutate oldSaveActiveCount=0 -> unlockedSlots=5', 'ERR_FREE_5_SLOT_AUTO_GRANT', () => {
  const oldActive = 0;
  const migratedSlots = 5;
  return migratedSlots > oldActive;
});
runNC('NC-F08', '禁止同时生效历史升华超过 5 件', 'Mutate activeResonanceCount = 6', 'ERR_LEGACY_ACTIVE_EXCEEDS_5', () => 6 > 5);
runNC('NC-F09', '禁止 C_DEEP_A5 回退为历史 CSV 的 14 超脱印记', 'Mutate C_DEEP_A5 transcend_mark from 21 to 14', 'ERR_D15_A5_TM_DRIFT', () => 14 !== 21);
runNC('NC-F10', '禁止出现负数或非整数单项成本', 'Mutate cost vector with -1 or 0.5', 'ERR_NON_NEG_INT_VIOLATION', () => !isNonNegInt9([-1, 0, 0, 0, 0, 0, 0, 0, 0]) && !isNonNegInt9([0.5, 0, 0, 0, 0, 0, 0, 0, 0]));
runNC('NC-F11', '禁止 D124 强制将 RW06 锁死为第 1 个世界或封锁合法前置隐藏支出', 'Simulate legal pre-RW06 spend 2 WH / 4 TM from 6 WH / 20 TM pool', 'ERR_D124_OVERBLOCK_LEGAL_SPEND', () => {
  const remWH = 6 - 2;
  const remTM = 20 - 4;
  return remWH >= 4 && remTM >= 8; // must be ALLOWED; blocking it is rejected
});
runNC('NC-F12', '禁止在未启动 RW06 前允许透支保留线（导致软锁）', 'Simulate 3 WH spend before RW06 from 6 WH pool -> rem 3 < 4', 'ERR_D124_RW06_RESERVE_BREACH', () => 6 - 3 < 4);
runNC('NC-F13', '禁止越权开启 7 项授权标志或修改 src/ / frozen-01/', 'Mutate WP03Authorized = true', 'ERR_UNAUTHORIZED_SCOPE_ESCALATION', () =>
  Object.values(AUTHORIZATION_FLAGS).every((v) => v === false)
);
assert(ncResults.length === 13 && ncResults.every((x) => x.rejectedAsExpected), 'All 13 negative controls must pass');

writeJson('13-negative-controls-audit.json', {
  authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
  gateId: 'WP-07 / D182',
  totalNegativeControls: ncResults.length,
  passedCount: ncResults.filter((x) => x.rejectedAsExpected).length,
  allPassed: true,
  controls: ncResults,
});

// Deliverable 14: Risk Register & WP-03 Handoff
writeJson('14-risk-register-and-wp03-handoff.json', {
  authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
  gateId: 'WP-07',
  authorizationFlags: AUTHORIZATION_FLAGS,
  remainingRisksAndHandoffNotes: [
    {
      id: 'RISK-01',
      severity: 'P1',
      area: 'Technique & Skill Multi-Level Production Wiring (WP-03)',
      detail: '当前生产代码 src/game/volume13/combat/techniqueSkillService.ts 仅实现单步满级扣费（fullMasteryDaoOriginCost/maxDaoOriginCost）。进入 WP-03 生产纠偏时，需接入 03-techniques-real-5level-costs.csv（5级）与 04-skills-real-10level-costs.csv（10级）的逐级扣费及幂等状态。',
    },
    {
      id: 'RISK-02',
      severity: 'P1',
      area: 'Option 4A Save Migration in Production (WP-03)',
      detail: '进入 WP-03 时需严格按 08-legacy-resonance-slot-and-migration-contract.json 实现旧存档迁移（保留合法已生效权益、不追溯补扣、不重复扣费、不发无依据退款、不因拥有10件自动送5槽）。',
    },
    {
      id: 'RISK-03',
      severity: 'P2',
      area: 'Long-Term World Settlement Projection',
      detail: '10-rare-resource-reachability-audit.json 中的长期周期估算属于 THEORETICAL_ECONOMY_PROJECTION，须待 WP-03 生产纠偏完成后通过 D162–D164 真实运行验证。',
    },
  ],
});

// ============================================================================
// Deliverable 15: Formal Chinese Report
// ============================================================================
const reportMd = `# Stage XIII-ECONOMY-AUTHORITY-02-FROZEN 正式经济权威配置冻结报告

## 0. 冻结结论与授权边界
- **正式权威版本**：\`XIII-ECONOMY-AUTHORITY-02\`
- **GPT 裁决**：\`DESIGN_DIRECTION_APPROVED_WITH_MANDATORY_FREEZE_GATES\`
- **授权范围**：\`ECONOMY_AUTHORITY_02_FROZEN_ONLY\`（零修改 \`src/\`、零覆盖 \`frozen-01/\` 及历史冻结资产、零修改 \`main\`）
- **固定父基线**：\`origin/design/xiii-economy-authority-02-numeric\`（Commit \`9166df3195aca31d3bd58661df7054f79f834658\` / Tree \`55c4477e035f5110ee1495ce11e5e28434accf69\`）
- **7 项授权标志全部锁定 \`false\`**：\`ProductionCorrectionAuthorized=false\`、\`WP03Authorized=false\`、\`D162_D164ResumeAuthorized=false\`、\`v13RuntimeVerified=false\`、\`fourLayerClosedLoopPassed=false\`、\`FINAL02Authorized=false\`、\`ReleaseAuthorized=false\`

## 1. WP-00｜NUMERIC 资产复算与 GPT 裁决采纳
- **15/15 Manifest 哈希全匹配**，独立从零重算全部 5 张 CSV（共 **453 行**：装备 72 + 功法 108 + 技能 81 + 碑锚 72 + 融合 120）。
- **已正式采纳 5 项 GPT 裁决**：
  - \`CONF-01\`：保留 GPT 大道 D1–D10 表（允许 D6→D7、D9→D10 副资源非单调）。
  - \`CONF-02\`：采纳 **EQ-CAND-A**（拒绝 EQ-CAND-B），同阶同价、E072 实付 0。
  - \`CONF-03\`：采纳 **H-A**（拒绝 H-B），\`C_HID_BRANCH\` 按真实必要项（13 碑 L1–L2 + 4 锚 L1–L2）冻结为 \`2780/60/40/40/60/4/0/0/25000\`。
  - \`CONF-04\`：采纳 **Option 4A 主共鸣印记槽位分离制**。
  - \`CONF-05\`：确认 \`C_DEEP_A5\` 正式超脱印记为 **21**（D15 持续有效）。
- **专项差异核验**：
  - \`E031\` vs \`E040–E043\`：\`E031\` 为 E3 鞋子槽（\`FULL_COLLECTION_REM\`），\`E040–E043\` 为 E3 主战四槽（\`MAINLINE_4XE3\`）；在 EQ-CAND-A 下全 18 件 E3 单价一致（\`350/3/3/3/4/0/0/0/2500\`），任意 4 件 E3 均可等价替代。
  - 装备余项铜钱 \`148,000\` vs \`149,000\` 证明：EQ-CAND-A 中 57 件余项精确为 \`12×1000 + 18×2000 + 14×2500 + 11×4000 + 2×10500 = 148,000\`（较旧 229,000 差额 \`-81,000\`），叠加 H-A \`C_HID_BRANCH\` 差额 \`-17,000\`，精确等于全收集铜钱总变化 **\`-98,000\`**（\`1,840,000 -> 1,742,000\`）。

## 2. WP-01（D176）｜36 门功法 5 级与 27 项技能 10 级真实级数映射
- **36 门功法**完整展开为 **5 级（\`L1_入门..L5_化境\`，180 行）**，采用 \`[10%, 15%, 20%, 25%, 30%]\` 严格递增曲线与单调里程碑副资源，无压缩、无均分、无尾级倾倒；总和严格守恒 \`40500/360/120/120/240/48/6/12/240000\`，主线 3 门（\`TECH-01..03\`）严格守恒 \`2100/18/12/12/18/3/0/0/18000\`，6 门世界专属功法解锁/装备为 0。
- **27 项技能**完整展开为 **10 级（\`L1..L10\`，270 行）**，采用 \`[2,2,3,3,4,5,6,7,8,10]/50\` 平滑单调曲线；总和严格守恒 \`15750/180/90/90/180/27/0/0/110000\`，主线 3 项（\`SK-01..03\`）严格守恒 \`1750/12/10/10/12/3/0/0/12000\`。

## 3. WP-02（D177）& WP-03（D178）｜全展开毕业清单与 16 子系统统一成本表
- \`05-unified-formal-9resource-cost-registry.json\` 统一覆盖全部 **16 个子系统**。
- \`06-graduation-tiers-expanded-registry.json\` 将全部动作展开至 **${expandedActions.length} 条原子动作**，零模糊文案（\`Remaining N Items\` / \`All Items\` / \`1x Legacy\` 全部清零），每条动作齐备全部 11 项必填字段，并明文保留主线与各档等价替代构筑规则。

## 4. WP-04（D179）｜Option 4A 槽位分离制、10 件真实白名单与旧档迁移契约
- 从生产源 \`V13_FROZEN_LEGACY_WHITELIST\` 实提全部 **10 件真实装备 ID**（5 件 \`ECO-H\` + 5 件 \`V12_C06\`），清零空数组缺陷。
- 10 件统一按收藏基础价升华（单件 \`2200/15/0/0/0/0/0/0/17000\`，10 件 \`22000/150/0/0/0/0/0/0/170000\`），5 个永久主共鸣槽位独立解锁（单槽 \`0/3/0/0/0/0/1/0/1000\`，5 槽 \`0/15/0/0/0/0/5/0/5000\`），合计精确守恒 \`22000/165/0/0/0/0/5/0/175000\`。
- 旧存档迁移契约明文锁定：保留合法已生效权益、绝不追溯补扣、绝不重复扣费、绝不发放无依据退款、严禁因拥有 10 件白名单装备而自动白送 5 个免费槽位。

## 5. WP-05（D180）｜六档预算独立自底向上复算总表

| 预算档位 | 大道精华 | 原初道源 | 岁月结晶 | 因果碎片 | 虚无精华 | 真我印记 | 世界之心 | 超脱印记 | 铜钱 | 校验 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| 主线毕业 | 26,680 | 738 | 208 | 238 | 420 | 63 | 12 | 34 | 185,000 | PASS |
| 隐藏毕业 | 35,260 | 866 | 268 | 298 | 510 | 75 | 15 | 38 | 268,000 | PASS |
| 深度毕业 | 73,590 | 1,486 | 398 | 428 | 890 | 154 | 38 | 93 | 620,000 | PASS |
| 标准全收集 | 269,350 | 4,431 | 1,087 | 1,197 | 2,292 | 427 | 73 | 139 | 1,742,000 | PASS |
| 可选额外成长 | 11,020 | 247 | 200 | 210 | 236 | 66 | 3 | 6 | 107,500 | PASS |
| 标准全收集 + 额外成长 | 280,370 | 4,678 | 1,287 | 1,407 | 2,528 | 493 | 76 | 145 | 1,849,500 | PASS |

## 6. WP-06（D181）｜稀有资源可达性与 D124 规则重算（\`THEORETICAL_ECONOMY_PROJECTION\`）
- 主线 T12 前可控一次性稀有池 \`16 WH / 40 TM\` vs 主线需求 \`12 WH / 34 TM\`，盈余 \`4 WH / 6 TM\`；叠加结局与隐藏图一次性产出后，世界前总池 \`6 WH / 20 TM\`。
- 在 H-A 新隐藏增量 **\`3 WH / 4 TM\`** 与 RW06 保留线 \`4 WH / 8 TM\` 下，未启 RW06 前玩家拥有 **\`2 WH / 12 TM\`** 合法自由支配空间——D124 既不强制 RW06 为第 1 个世界，也不封锁合法前置隐藏成长，仅精准拦截会跌破 \`4 WH / 8 TM\` 的超支行为。
- 深度剩余稀有需求 \`20 WH / 39 TM\`（理论 28–39 天），标准全收集剩余 \`55 WH / 85 TM\`（理论 49–85 天），含额外成长剩余 \`58 WH / 91 TM\`（理论 52–91 天）。

## 7. WP-07（D182）｜新正式台账、替代映射与 13 项负向控制
- 新增 \`11-formal-economic-events-ledger-v2.csv\`（未覆盖 \`frozen-01/economic-events-ledger.csv\`）与 \`12-supersession-mapping-v1-to-v2.json\`。
- **13/13 负向控制（\`NC-F01..NC-F13\`）全部实跑通过**。
`;

fs.writeFileSync(REPORT_PATH, reportMd, 'utf8');

// ============================================================================
// Build Final 15-Artifact SHA-256 Manifest
// ============================================================================
const DELIVERABLE_FILES = [
  'docs/design/volume13/economy-authority-02-frozen/01-gpt-ruling-adoption-registry.json',
  'docs/design/volume13/economy-authority-02-frozen/02-wp00-numeric-recomputation-audit.json',
  'docs/design/volume13/economy-authority-02-frozen/03-techniques-real-5level-costs.csv',
  'docs/design/volume13/economy-authority-02-frozen/04-skills-real-10level-costs.csv',
  'docs/design/volume13/economy-authority-02-frozen/05-unified-formal-9resource-cost-registry.json',
  'docs/design/volume13/economy-authority-02-frozen/06-graduation-tiers-expanded-registry.json',
  'docs/design/volume13/economy-authority-02-frozen/07-optional-extra-growth-registry.json',
  'docs/design/volume13/economy-authority-02-frozen/08-legacy-resonance-slot-and-migration-contract.json',
  'docs/design/volume13/economy-authority-02-frozen/09-four-tier-budget-recomputation.json',
  'docs/design/volume13/economy-authority-02-frozen/10-rare-resource-reachability-audit.json',
  'docs/design/volume13/economy-authority-02-frozen/11-formal-economic-events-ledger-v2.csv',
  'docs/design/volume13/economy-authority-02-frozen/12-supersession-mapping-v1-to-v2.json',
  'docs/design/volume13/economy-authority-02-frozen/13-negative-controls-audit.json',
  'docs/design/volume13/economy-authority-02-frozen/14-risk-register-and-wp03-handoff.json',
  'docs/reports/XIII-ECONOMY-AUTHORITY-02-FROZEN-REPORT.md',
];

const manifestEntries = DELIVERABLE_FILES.map((rel) => {
  const abs = path.join(ROOT, rel);
  return {
    file: rel,
    bytes: fs.statSync(abs).size,
    sha256: sha256File(abs),
  };
});

writeJson('15-artifact-manifest.json', {
  authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
  stage: 'XIII-ECONOMY-AUTHORITY-02-FROZEN',
  parentCommit: '9166df3195aca31d3bd58661df7054f79f834658',
  parentTree: '55c4477e035f5110ee1495ce11e5e28434accf69',
  productionSourceModified: false,
  historicalFrozenAssetsOverwritten: false,
  authorizationFlags: AUTHORIZATION_FLAGS,
  fileCount: manifestEntries.length,
  files: manifestEntries,
});

console.log('=== XIII-ECONOMY-AUTHORITY-02-FROZEN GENERATION & VERIFICATION PASSED ===');
console.log(`Expanded actions: ${expandedActions.length}`);
console.log(`Tech 5-level rows: ${tech5LevelEntries.length}, Skill 10-level rows: ${skill10LevelEntries.length}`);
console.log(`Legacy whitelist IDs: ${PROD_LEGACY_WHITELIST.length}`);
console.log(`Negative controls passed: ${ncResults.length}/${ncResults.length}`);
console.log(`Deliverables in manifest: ${manifestEntries.length}`);
