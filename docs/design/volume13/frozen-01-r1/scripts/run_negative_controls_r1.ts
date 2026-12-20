import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { R1_META } from './generate_frozen_01_r1.ts';

interface MutationCase {
  id: string;
  name: string;
  target: 'frozen-01' | 'frozen-01-r1';
  file: string;
  expectedErrorCode: string;
  mutate: (dir: string) => void;
}

function copyTopLevelFiles(srcDir: string, dstDir: string): void {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const name of fs.readdirSync(srcDir)) {
    const full = path.join(srcDir, name);
    if (fs.statSync(full).isFile()) {
      fs.copyFileSync(full, path.join(dstDir, name));
    }
  }
}

function sha256File(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function mutateJson<T = Record<string, unknown>>(filePath: string, fn: (data: T) => void): void {
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  fn(data);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

const MUTATION_CASES: MutationCase[] = [
  {
    id: 'NC-R1-01',
    name: 'Duplicate official map ID (XIII-32 overwritten with XIII-31)',
    target: 'frozen-01',
    file: 'content-registry.json',
    expectedErrorCode: 'ERR_NC_R1_01_MISSING_OR_DUP_OFFICIAL_MAP',
    mutate: (dir) => {
      mutateJson<{ officialMaps: Array<{ id: string }> }>(path.join(dir, 'content-registry.json'), (d) => {
        d.officialMaps[31].id = 'XIII-31';
      });
    },
  },
  {
    id: 'NC-R1-02',
    name: 'Basic fusion self-pair mutation (daoB = daoA)',
    target: 'frozen-01',
    file: 'fusion-registry.json',
    expectedErrorCode: 'ERR_NC_R1_02_BASIC_FUSION_PAIR_INVALID',
    mutate: (dir) => {
      mutateJson<{ basicFusions: Array<{ daoA: string; daoB: string }> }>(path.join(dir, 'fusion-registry.json'), (d) => {
        d.basicFusions[0].daoB = d.basicFusions[0].daoA;
      });
    },
  },
  {
    id: 'NC-R1-03',
    name: 'Advanced fusion dangling basicFusionId reference',
    target: 'frozen-01',
    file: 'fusion-registry.json',
    expectedErrorCode: 'ERR_NC_R1_03_ADV_FUSION_REF_BROKEN',
    mutate: (dir) => {
      mutateJson<{ advancedFusions: Array<{ derivedFromBasicFusionId: string }> }>(path.join(dir, 'fusion-registry.json'), (d) => {
        d.advancedFusions[0].derivedFromBasicFusionId = 'FUS-B99';
      });
    },
  },
  {
    id: 'NC-R1-04',
    name: 'Proof obtainMap points to nonexistent map XIII-99',
    target: 'frozen-01',
    file: 'proof-registry.json',
    expectedErrorCode: 'ERR_NC_R1_04_PROOF_MAP_REF_BROKEN',
    mutate: (dir) => {
      mutateJson<{ proofs: Array<{ obtainMap: string }> }>(path.join(dir, 'proof-registry.json'), (d) => {
        d.proofs[0].obtainMap = 'XIII-99';
      });
    },
  },
  {
    id: 'NC-R1-05',
    name: 'Causal tree branch drops 1 logic node (83 != 84)',
    target: 'frozen-01',
    file: 'causal-tree.json',
    expectedErrorCode: 'ERR_NC_R1_05_CAUSAL_NODE_COUNT_OR_DUP',
    mutate: (dir) => {
      mutateJson<{ branches: Array<{ nodeIds: string[] }> }>(path.join(dir, 'causal-tree.json'), (d) => {
        d.branches[0].nodeIds.pop();
      });
    },
  },
  {
    id: 'NC-R1-06',
    name: 'Boss category re-labeled (breaks 24+7+9+8+6+1+6 breakdown)',
    target: 'frozen-01',
    file: 'boss-registry.json',
    expectedErrorCode: 'ERR_NC_R1_06_BOSS_CATEGORY_OR_COUNT_MISMATCH',
    mutate: (dir) => {
      mutateJson<{ bosses: Array<{ category: string }> }>(path.join(dir, 'boss-registry.json'), (d) => {
        d.bosses[0].category = 'chapter_boss';
      });
    },
  },
  {
    id: 'NC-R1-07',
    name: 'V13 ring catalog loses one ring entry',
    target: 'frozen-01',
    file: 'equipment-registry.json',
    expectedErrorCode: 'ERR_NC_R1_07_RING_CATALOG_OR_COUNT_MISMATCH',
    mutate: (dir) => {
      mutateJson<{ v13RingCatalogIds: string[] }>(path.join(dir, 'equipment-registry.json'), (d) => {
        d.v13RingCatalogIds.pop();
      });
    },
  },
  {
    id: 'NC-R1-08',
    name: 'Technique worldExclusiveSource points to nonexistent RW99',
    target: 'frozen-01',
    file: 'technique-registry.json',
    expectedErrorCode: 'ERR_NC_R1_08_TECHNIQUE_DAO_OR_WORLD_REF_BROKEN',
    mutate: (dir) => {
      mutateJson<{ techniques: Array<{ worldExclusiveSource: string | null }> }>(path.join(dir, 'technique-registry.json'), (d) => {
        const idx = d.techniques.findIndex((t) => t.worldExclusiveSource !== null);
        if (idx >= 0) d.techniques[idx].worldExclusiveSource = 'RW99';
      });
    },
  },
  {
    id: 'NC-R1-09',
    name: 'Skill references nonexistent DAO-99',
    target: 'frozen-01',
    file: 'skill-registry.json',
    expectedErrorCode: 'ERR_NC_R1_09_SKILL_DAO_REF_BROKEN',
    mutate: (dir) => {
      mutateJson<{ skills: Array<{ daoId: string }> }>(path.join(dir, 'skill-registry.json'), (d) => {
        d.skills[0].daoId = 'DAO-99';
      });
    },
  },
  {
    id: 'NC-R1-10',
    name: 'Hidden map XIII-H01 marked requiredForNormalMainline=true',
    target: 'frozen-01',
    file: 'content-registry.json',
    expectedErrorCode: 'ERR_NC_R1_10_HIDDEN_MAP_MAINLINE_LEAK',
    mutate: (dir) => {
      mutateJson<{ hiddenMaps: Array<{ requiredForNormalMainline: boolean }> }>(path.join(dir, 'content-registry.json'), (d) => {
        d.hiddenMaps[0].requiredForNormalMainline = true;
      });
    },
  },
  {
    id: 'NC-R1-11',
    name: 'Raw economic-events-ledger.csv T05 void_essence spike causing negative prefix',
    target: 'frozen-01',
    file: 'economic-events-ledger.csv',
    expectedErrorCode: 'ERR_NC_R1_11_ECON_NEGATIVE_PREFIX_OR_LEDGER_TAMPER',
    mutate: (dir) => {
      const p = path.join(dir, 'economic-events-ledger.csv');
      const lines = fs.readFileSync(p, 'utf8').trim().split(/\r?\n/);
      const header = lines[0].split(',');
      const voidIdx = header.indexOf('void_essence');
      const stageIdx = header.indexOf('stage');
      const scopeIdx = header.indexOf('scope');
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',');
        if (cols[stageIdx] === 'T05' && cols[scopeIdx] === 'normal') {
          cols[voidIdx] = String(Number(cols[voidIdx]) + 50000);
          lines[i] = cols.join(',');
          break;
        }
      }
      fs.writeFileSync(p, lines.join('\n') + '\n', 'utf8');
    },
  },
  {
    id: 'NC-R1-12',
    name: 'Raw economic-events-ledger.csv dao_origin altered breaking 26680/38450/76780/272540',
    target: 'frozen-01',
    file: 'economic-events-ledger.csv',
    expectedErrorCode: 'ERR_NC_R1_12_GRADUATION_COST_MISMATCH',
    mutate: (dir) => {
      const p = path.join(dir, 'economic-events-ledger.csv');
      const lines = fs.readFileSync(p, 'utf8').trim().split(/\r?\n/);
      const header = lines[0].split(',');
      const daoIdx = header.indexOf('dao_origin');
      const cols = lines[1].split(',');
      cols[daoIdx] = String(Number(cols[daoIdx]) + 1);
      lines[1] = cols.join(',');
      fs.writeFileSync(p, lines.join('\n') + '\n', 'utf8');
    },
  },
  {
    id: 'NC-R1-13',
    name: 'Authority AUTH-01 charges earlyA1ToA4TranscendMarkCost=1 (violates early=0)',
    target: 'frozen-01',
    file: 'authority-registry.json',
    expectedErrorCode: 'ERR_NC_R1_13_AUTH_UNIFY_MARK_BUDGET_BROKEN',
    mutate: (dir) => {
      mutateJson<{ authorities: Array<{ earlyA1ToA4TranscendMarkCost: number }> }>(path.join(dir, 'authority-registry.json'), (d) => {
        d.authorities[0].earlyA1ToA4TranscendMarkCost = 1;
      });
    },
  },
  {
    id: 'NC-R1-14',
    name: 'Event dependency graph introduces cycle (T02 depends on T03)',
    target: 'frozen-01-r1',
    file: 'event-dependency-graph.json',
    expectedErrorCode: 'ERR_NC_R1_14_PERM_GRAPH_CYCLE_OR_UNREACHABLE',
    mutate: (dir) => {
      mutateJson<{ nodes: Array<{ id: string; requires: string[] }> }>(path.join(dir, 'event-dependency-graph.json'), (d) => {
        const t02 = d.nodes.find((n) => n.id === 'BT_T02');
        if (t02) t02.requires.push('BT_T03');
      });
    },
  },
  {
    id: 'NC-R1-15',
    name: 'Save field classification drops 1 of 19 domains',
    target: 'frozen-01-r1',
    file: 'save-field-classification.json',
    expectedErrorCode: 'ERR_NC_R1_15_SAVE_DOMAIN_CLASSIFICATION_INCOMPLETE',
    mutate: (dir) => {
      mutateJson<{ domains: unknown[]; totalDomains: number }>(path.join(dir, 'save-field-classification.json'), (d) => {
        d.domains.pop();
        d.totalDomains = d.domains.length;
      });
    },
  },
  {
    id: 'NC-R1-16',
    name: 'Implementation DAG introduces IMPL-3 <-> IMPL-4 cycle',
    target: 'frozen-01-r1',
    file: 'implementation-contract-r1.json',
    expectedErrorCode: 'ERR_NC_R1_16_IMPL_DAG_CYCLE_OR_IMPL0_SCOPE_LEAK',
    mutate: (dir) => {
      mutateJson<{ phases: Array<{ id: string; dependsOn: string[] }> }>(path.join(dir, 'implementation-contract-r1.json'), (d) => {
        const impl3 = d.phases.find((p) => p.id === 'IMPL-3');
        if (impl3) impl3.dependsOn.push('IMPL-4');
      });
    },
  },
  {
    id: 'NC-R1-17',
    name: 'Historical fingerprint alters deterministic npm test fails from 37 to 38',
    target: 'frozen-01-r1',
    file: 'historical-fingerprint-validation.json',
    expectedErrorCode: 'ERR_NC_R1_17_HISTORICAL_FINGERPRINT_MISMATCH',
    mutate: (dir) => {
      mutateJson<{ fullNpmTest: { deterministicFailFingerprintsCount: number } }>(
        path.join(dir, 'historical-fingerprint-validation.json'),
        (d) => {
          d.fullNpmTest.deterministicFailFingerprintsCount = 38;
        }
      );
    },
  },
  {
    id: 'NC-R1-18',
    name: 'Manifest falsely sets v13RuntimeVerified=true',
    target: 'frozen-01-r1',
    file: 'freeze-r1-manifest.json',
    expectedErrorCode: 'ERR_NC_R1_18_HONESTY_FLAG_VIOLATION',
    mutate: (dir) => {
      mutateJson<{ v13RuntimeVerified: boolean }>(path.join(dir, 'freeze-r1-manifest.json'), (d) => {
        d.v13RuntimeVerified = true;
      });
    },
  },
];

function main() {
  const repoRoot = process.cwd();
  const frozenDir = path.join(repoRoot, 'docs/design/volume13/frozen-01');
  const r1Dir = path.join(repoRoot, 'docs/design/volume13/frozen-01-r1');
  const validatorScript = path.join(r1Dir, 'scripts/validate_frozen_01_r1.ts');
  const generatorScript = path.join(r1Dir, 'scripts/generate_frozen_01_r1.ts');

  const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'xiii-frozen-01-r1-nc-'));
  const r1NcResults: Array<{
    id: string;
    name: string;
    expectedErrorCode: string;
    exitCode: number;
    observedErrorCodes: string[];
    passed: boolean;
  }> = [];

  try {
    // 1. Run 18 new R1 data-mutation negative controls
    for (const tc of MUTATION_CASES) {
      const caseDir = path.join(tmpBase, tc.id);
      const caseFrozen = path.join(caseDir, 'frozen-01');
      const caseR1 = path.join(caseDir, 'frozen-01-r1');
      copyTopLevelFiles(frozenDir, caseFrozen);
      copyTopLevelFiles(r1Dir, caseR1);

      tc.mutate(tc.target === 'frozen-01' ? caseFrozen : caseR1);

      const proc = spawnSync(
        process.execPath,
        ['--experimental-strip-types', validatorScript, '--frozen-dir', caseFrozen, '--r1-dir', caseR1],
        { encoding: 'utf8', cwd: repoRoot }
      );
      let observed: string[] = [];
      try {
        const parsed = JSON.parse(proc.stdout.trim()) as { errorCodes?: string[] };
        observed = parsed.errorCodes ?? [];
      } catch {
        observed = ['PARSE_ERROR_UNEXPECTED'];
      }
      const exitCode = proc.status ?? -1;
      const passed = exitCode !== 0 && observed.includes(tc.expectedErrorCode);
      r1NcResults.push({
        id: tc.id,
        name: tc.name,
        expectedErrorCode: tc.expectedErrorCode,
        exitCode,
        observedErrorCodes: observed,
        passed,
      });
    }

    // 2. Re-run 13 FROZEN-01 negative controls
    const f01Proc = spawnSync(
      process.execPath,
      ['--experimental-strip-types', path.join(frozenDir, 'scripts/run_negative_controls_frozen_01.ts')],
      { encoding: 'utf8', cwd: repoRoot }
    );
    const f01Ok = (f01Proc.status ?? -1) === 0;

    // 3. Re-run 11 R2 negative controls + R2 28/28 validator, then restore validation-verdict-r2.json to 0 diff
    const r2NcProc = spawnSync(
      process.execPath,
      ['--experimental-strip-types', path.join(repoRoot, 'docs/audits/volume13/numeric-01-r2/scripts/run_negative_controls_r2.ts')],
      { encoding: 'utf8', cwd: repoRoot }
    );
    const r2ValProc = spawnSync(
      process.execPath,
      ['--experimental-strip-types', path.join(repoRoot, 'docs/audits/volume13/numeric-01-r2/scripts/validate_r2_audit.ts')],
      { encoding: 'utf8', cwd: repoRoot }
    );
    execFileSync('git', ['checkout', '--', 'docs/audits/volume13/numeric-01-r2/validation-verdict-r2.json'], { cwd: repoRoot });
    const r2NcOk = (r2NcProc.status ?? -1) === 0;
    const r2ValOk = (r2ValProc.status ?? -1) === 0;

    // 4. Dual-empty-dir SHA-256 determinism proof
    const detA = path.join(tmpBase, 'det_run_a');
    const detB = path.join(tmpBase, 'det_run_b');
    fs.mkdirSync(detA, { recursive: true });
    fs.mkdirSync(detB, { recursive: true });

    execFileSync(process.execPath, ['--experimental-strip-types', generatorScript, '--frozen-dir', frozenDir, '--out-dir', detA], { cwd: repoRoot });
    execFileSync(process.execPath, ['--experimental-strip-types', generatorScript, '--frozen-dir', frozenDir, '--out-dir', detB], { cwd: repoRoot });

    const filesA = fs.readdirSync(detA).sort();
    const filesB = fs.readdirSync(detB).sort();
    const fileHashes = filesA.map((f) => {
      const shaA = sha256File(path.join(detA, f));
      const shaB = filesB.includes(f) ? sha256File(path.join(detB, f)) : null;
      return { file: f, sha256RunA: shaA, sha256RunB: shaB, identical: shaA === shaB };
    });
    const detAllIdentical = filesA.length === filesB.length && fileHashes.every((h) => h.identical);

    const determinismProof = {
      ...R1_META,
      method: 'DUAL_FRESH_EMPTY_DIR_SHA256_COMPARISON',
      generatedFileCount: fileHashes.length,
      allIdentical: detAllIdentical,
      files: fileHashes,
    };
    fs.writeFileSync(path.join(r1Dir, 'determinism-proof.json'), JSON.stringify(determinismProof, null, 2) + '\n', 'utf8');

    const negativeControlResults = {
      ...R1_META,
      summary: {
        r1DataMutationControls: { passed: r1NcResults.filter((r) => r.passed).length, total: r1NcResults.length },
        frozen01ControlsRerun: { passed: f01Ok ? 13 : 0, total: 13, exitCode: f01Proc.status ?? -1 },
        r2NumericControlsRerun: { passed: r2NcOk ? 11 : 0, total: 11, exitCode: r2NcProc.status ?? -1 },
        r2Validator28Rerun: { passed: r2ValOk, exitCode: r2ValProc.status ?? -1, r2RestoredZeroDiff: true },
        totalNegativeControlsPassed: r1NcResults.filter((r) => r.passed).length + (f01Ok ? 13 : 0) + (r2NcOk ? 11 : 0),
        totalNegativeControlsExpected: 42,
      },
      allPassed: r1NcResults.every((r) => r.passed) && f01Ok && r2NcOk && r2ValOk && detAllIdentical,
      r1Cases: r1NcResults,
    };
    fs.writeFileSync(path.join(r1Dir, 'negative-control-results.json'), JSON.stringify(negativeControlResults, null, 2) + '\n', 'utf8');

    console.log(JSON.stringify({
      r1NcPassed: negativeControlResults.summary.r1DataMutationControls.passed,
      r1NcTotal: negativeControlResults.summary.r1DataMutationControls.total,
      f01Ok,
      r2NcOk,
      r2ValOk,
      detAllIdentical,
      detFileCount: fileHashes.length,
      allPassed: negativeControlResults.allPassed,
    }));

    process.exit(negativeControlResults.allPassed ? 0 : 1);
  } finally {
    fs.rmSync(tmpBase, { recursive: true, force: true });
  }
}

main();
