import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const R2_DIR = path.resolve(THIS_DIR, '..');
const REPO_ROOT = path.resolve(R2_DIR, '../../../..');
const GEN_SCRIPT = path.join(THIS_DIR, 'generate_r2_audit.ts');
const VAL_SCRIPT = path.join(THIS_DIR, 'validate_r2_audit.ts');

function runTsx(scriptPath: string, args: string[]): { status: number; stdout: string; stderr: string } {
  const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const res = spawnSync(cmd, ['tsx', scriptPath, ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    timeout: 120_000,
  });
  return {
    status: res.status ?? -1,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
  };
}

function copyDir(src: string, dst: string) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.isDirectory()) continue;
    fs.copyFileSync(path.join(src, entry.name), path.join(dst, entry.name));
  }
}

function sha256Normalized(filePath: string): string {
  let buf = fs.readFileSync(filePath, 'utf8');
  if (path.basename(filePath) === 'input-manifest.json') {
    const j = JSON.parse(buf);
    j.outDir = '<NORMALIZED_OUT_DIR>';
    buf = JSON.stringify(j, null, 2) + '\n';
  }
  return crypto.createHash('sha256').update(buf, 'utf8').digest('hex');
}

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'wdcs-xiii-r2-nc-'));

try {
  // -------------------------------------------------------------------------
  // 1. DETERMINISM CHECK: Two brand-new output dirs from generate_r2_audit.ts
  // -------------------------------------------------------------------------
  const detA = path.join(tmpRoot, 'det_A');
  const detB = path.join(tmpRoot, 'det_B');
  const genA = runTsx(GEN_SCRIPT, ['--out-dir', detA]);
  const genB = runTsx(GEN_SCRIPT, ['--out-dir', detB]);
  if (genA.status !== 0 || genB.status !== 0) {
    throw new Error(`Generator failed in determinism check: A=${genA.status}, B=${genB.status}`);
  }

  const filesA = fs.readdirSync(detA).sort();
  const filesB = fs.readdirSync(detB).sort();
  const fileHashes: { file: string; sha256A: string; sha256B: string; identical: boolean }[] = [];
  for (const f of filesA) {
    const hA = sha256Normalized(path.join(detA, f));
    const hB = filesB.includes(f) ? sha256Normalized(path.join(detB, f)) : 'MISSING';
    fileHashes.push({ file: f, sha256A: hA, sha256B: hB, identical: hA === hB });
  }
  const allDeterminismMatch = filesA.length === filesB.length && fileHashes.every(x => x.identical);

  const detProof = {
    stage: 'XIII-NUMERIC-01-R2',
    allIdentical: allDeterminismMatch,
    fileCount: filesA.length,
    note: 'input-manifest.json normalizes outDir path before SHA-256 comparison; all other files hashed verbatim.',
    files: fileHashes,
  };
  fs.writeFileSync(path.join(R2_DIR, 'determinism-proof-r2.json'), JSON.stringify(detProof, null, 2) + '\n', 'utf8');

  // -------------------------------------------------------------------------
  // 2. POSITIVE CONTROL (PC-01) ON CLEAN detA
  // -------------------------------------------------------------------------
  const results: any[] = [];
  const pcRun = runTsx(VAL_SCRIPT, ['--dir', detA, '--no-write']);
  const pcJson = JSON.parse(pcRun.stdout);
  results.push({
    id: 'PC-01',
    type: 'POSITIVE_CONTROL',
    desc: '纯净基线(detA)独立复验应返回0且PASS_WITH_ANCHORS',
    expectedExitNonZero: false,
    actualExitCode: pcRun.status,
    expectedErrorCode: null,
    actualFailureCodes: pcJson.failureCodes,
    interceptedAsExpected: pcRun.status === 0 && pcJson.verdict === 'PASS_WITH_ANCHORS',
  });

  // Helper to run one negative control in a clean copy of detA
  function runNeg(
    id: string,
    desc: string,
    expectedErrorCode: string,
    r1BugRef: string | null,
    mutate: (dir: string) => void
  ) {
    const work = path.join(tmpRoot, id);
    copyDir(detA, work);
    mutate(work);
    const run = runTsx(VAL_SCRIPT, ['--dir', work, '--no-write']);
    let parsed: any = null;
    try { parsed = JSON.parse(run.stdout); } catch { parsed = null; }
    const codes: string[] = parsed?.failureCodes ?? [];
    const ok = run.status !== 0 && parsed !== null && codes.includes(expectedErrorCode);
    results.push({
      id,
      type: 'NEGATIVE_CONTROL',
      r1HistoricalBugRef: r1BugRef,
      desc,
      expectedExitNonZero: true,
      actualExitCode: run.status,
      expectedErrorCode,
      actualFailureCodes: codes,
      parseError: parsed === null,
      interceptedAsExpected: ok,
    });
  }

  // NC-01: T05 supply 65 -> 45
  runNeg(
    'NC-01_T05_SUPPLY_65_TO_45',
    'WP-01负控1：T05虚无精粹供给65改为45，正常支付变负余额',
    'ERR_T05_NORMAL_INSUFFICIENT_VOID',
    null,
    (dir) => {
      const p = path.join(dir, 't05-and-t12-paths-r2.json');
      const d = JSON.parse(fs.readFileSync(p, 'utf8'));
      const row = d.t05SixPaths.find((x: any) => x.path_id === 'T05_P1_NORMAL');
      row.start_void = 45;
      row.end_balance = -15;
      fs.writeFileSync(p, JSON.stringify(d, null, 2), 'utf8');
    }
  );

  // NC-02A: T12_PRE daoFruit 5 -> 4
  runNeg(
    'NC-02A_DAO_FRUIT_PRE_5_TO_4',
    'WP-01负控2a / R1历史错判#1：DF_S12_PRE道果供给5改为4导致T12前仅284<285',
    'ERR_DAO_FRUIT_PRE_T12_SHORTFALL',
    'R1-BUG-01',
    (dir) => {
      const p = path.join(dir, 'dao-fruit-prefix-ledger-r2.csv');
      let txt = fs.readFileSync(p, 'utf8');
      txt = txt.replace('DF_S12_PRE,T12_PRE,XIII-30前置,Q10+归一资格,5,285,285,false,false',
                        'DF_S12_PRE,T12_PRE,XIII-30前置,Q10+归一资格,4,284,285,false,false');
      txt = txt.replace('DF_S12_POST,T12_POST,T12突破结算,Q11(突破后授予),15,300,300,true,false',
                        'DF_S12_POST,T12_POST,T12突破结算,Q11(突破后授予),15,299,300,true,false');
      fs.writeFileSync(p, txt, 'utf8');
    }
  );

  // NC-02B: Fake daoFruit total 299
  runNeg(
    'NC-02B_DAO_FRUIT_FAKE_299',
    'WP-01负控2b：篡改DF_S12_POST累计道果为299制造伪总计',
    'ERR_DAO_FRUIT_TOTAL_OR_SUM_MISMATCH',
    'R1-BUG-01',
    (dir) => {
      const p = path.join(dir, 'dao-fruit-prefix-ledger-r2.csv');
      let txt = fs.readFileSync(p, 'utf8');
      txt = txt.replace('DF_S12_POST,T12_POST,T12突破结算,Q11(突破后授予),15,300,300,true,false',
                        'DF_S12_POST,T12_POST,T12突破结算,Q11(突破后授予),15,299,300,true,false');
      fs.writeFileSync(p, txt, 'utf8');
    }
  );

  // NC-03A: P5 S01 drop 7th window
  runNeg(
    'NC-03A_P5_S01_DROP_7TH_WINDOW',
    'WP-01负控3a：P5 S01丢弃第7个破除窗口(仅6窗)',
    'ERR_P5_WINDOW_COUNT_BELOW_7',
    null,
    (dir) => {
      const p = path.join(dir, 'authority-cycle-r2.json');
      const d = JSON.parse(fs.readFileSync(p, 'utf8'));
      const s01 = d.scenarios.find((x: any) => x.id === 'S01_ZERO_SPIRIT_MAX_CD');
      s01.trace.pop();
      s01.clearedCount = 6;
      s01.distinctClearedCount = 6;
      fs.writeFileSync(p, JSON.stringify(d, null, 2), 'utf8');
    }
  );

  // NC-03B: P5 S01 duplicate authority fills 7 windows
  runNeg(
    'NC-03B_P5_S01_DUP_AUTHORITY_7_WINDOWS',
    'WP-01负控3b：P5 S01第7窗改为重复AUTH-01(总窗7但去重权能仅6)',
    'ERR_P5_DUPLICATE_AUTHORITY',
    null,
    (dir) => {
      const p = path.join(dir, 'authority-cycle-r2.json');
      const d = JSON.parse(fs.readFileSync(p, 'utf8'));
      const s01 = d.scenarios.find((x: any) => x.id === 'S01_ZERO_SPIRIT_MAX_CD');
      s01.trace[6].authId = 'AUTH-01';
      s01.trace[6].authName = '斩道';
      fs.writeFileSync(p, JSON.stringify(d, null, 2), 'utf8');
    }
  );

  // NC-04: 6-ring fake 3rd special affix
  runNeg(
    'NC-04_RING_FAKE_3RD_SPECIAL_AFFIX',
    'WP-01负控4：6戒位篡改为生效3条特殊词条(突破<=2上限)',
    'ERR_RING_SPECIAL_AFFIX_CAP_EXCEEDED',
    null,
    (dir) => {
      const p = path.join(dir, 'ring-and-ascension-eval-r2.json');
      const d = JSON.parse(fs.readFileSync(p, 'utf8'));
      d.loadouts[0].activeSpecialAffixes = 3;
      fs.writeFileSync(p, JSON.stringify(d, null, 2), 'utf8');
    }
  );

  // NC-05: G5 unauthorized FB01 entry & settlement
  runNeg(
    'NC-05_G5_UNAUTHORIZED_FB01_ENTRY',
    'WP-01负控5 / R1历史错判#2：越权G5进入FB01并产生非零战斗结算',
    'ERR_UNAUTHORIZED_BOSS_ENTRY_OR_SETTLEMENT',
    'R1-BUG-02',
    (dir) => {
      const p = path.join(dir, 'final-trial-simulation-r2.csv');
      let txt = fs.readFileSync(p, 'utf8');
      txt = txt.replace('G5_B6_UNAUTHORIZED,G5,B6_ORIGIN,false,BLOCKED,ENTRY_GATE,0,0,0,0,0,PERMISSION_BLOCKED',
                        'G5_B6_UNAUTHORIZED,G5,B6_ORIGIN,true,P1,万道寂灭,0,180,162,18,180,THEORETICAL_PASS');
      fs.writeFileSync(p, txt, 'utf8');
    }
  );

  // NC-06A: Full-collection +1 mutation
  runNeg(
    'NC-06A_FULL_COLLECTION_PLUS_1',
    'WP-01负控6a / R1历史错判#4：全收藏实付总计+1制造跨表不一致',
    'ERR_FULL_COLLECTION_MISMATCH',
    'R1-BUG-04',
    (dir) => {
      const p = path.join(dir, 'full-collection-cost-ledger-r2.csv');
      let txt = fs.readFileSync(p, 'utf8');
      txt = txt.replace('TOTAL_ACTUAL_PAID,完整全收藏实付总计,full_collection,272540,',
                        'TOTAL_ACTUAL_PAID,完整全收藏实付总计,full_collection,272541,');
      fs.writeFileSync(p, txt, 'utf8');
    }
  );

  // NC-06B: Duplicate cost tx_id
  runNeg(
    'NC-06B_DUPLICATE_COST_TX_ID',
    'WP-01负控6b：主支出表注入重复tx_id(C_BT_T01)',
    'ERR_DUPLICATE_COST_TX_ID',
    'R1-BUG-04',
    (dir) => {
      const p = path.join(dir, 'economic-events-ledger-r2.csv');
      const lines = fs.readFileSync(p, 'utf8').trim().split('\n');
      lines.push(lines[1]); // duplicate C_BT_T01
      fs.writeFileSync(p, lines.join('\n') + '\n', 'utf8');
    }
  );

  // NC-07 (R1-BUG-03): FB01 split solver / 0.42 hack mismatch
  runNeg(
    'NC-07_R1_BUG3_FB01_SOLVER_SPLIT',
    'R1历史错判#3复现：篡改FB01专表P5耗时导致专表与矩阵求解器分裂',
    'ERR_FB01_SOLVER_SPLIT_MISMATCH',
    'R1-BUG-03',
    (dir) => {
      const p = path.join(dir, 'final-trial-simulation-r2.csv');
      let txt = fs.readFileSync(p, 'utf8');
      txt = txt.replace('G6_B1_BURST,G6,B1_BURST,true,P1,万道寂灭,0,84.5,66.5,18,84.5,THEORETICAL_PASS',
                        'G6_B1_BURST,G6,B1_BURST,true,P1,万道寂灭,0,99.5,81.5,18,99.5,THEORETICAL_PASS');
      fs.writeFileSync(p, txt, 'utf8');
    }
  );

  const allIntercepted = results.every(r => r.interceptedAsExpected === true);
  const summary = {
    stage: 'XIII-NUMERIC-01-R2',
    allControlsPassed: allIntercepted,
    determinismPassed: allDeterminismMatch,
    totalControls: results.length,
    passedControls: results.filter(r => r.interceptedAsExpected).length,
    r1FourHistoricalBugsReproStatus: {
      'R1-BUG-01_daoFruit_285_300_Q10_Q11': 'INTERCEPTED_BY_NC-02A_AND_NC-02B',
      'R1-BUG-02_unauthorized_G5_FB01_and_CB_leaks': 'INTERCEPTED_BY_NC-05',
      'R1-BUG-03_FB01_split_solver_and_042_hack': 'INTERCEPTED_BY_NC-07',
      'R1-BUG-04_cross_table_cost_conflict_and_5600_plug': 'INTERCEPTED_BY_NC-06A_AND_NC-06B',
    },
    controls: results,
  };
  fs.writeFileSync(path.join(R2_DIR, 'negative-controls-results-r2.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');

  console.log(JSON.stringify({
    allControlsPassed: allIntercepted,
    passedControls: summary.passedControls,
    totalControls: summary.totalControls,
    determinismPassed: allDeterminismMatch,
    determinismFiles: detProof.fileCount,
  }, null, 2));

  if (!allIntercepted || !allDeterminismMatch) {
    process.exit(1);
  }
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
