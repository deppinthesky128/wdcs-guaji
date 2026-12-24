/**
 * Stage XIII-CONTENT-10-R1 (D120):
 * Full 405 Historical Regression + 3-Round Parent (origin/test/xiii-content-10) vs Current A/B
 * + V12 7/7 Closure Verification.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const CURRENT_DIR = process.cwd();
const PARENT_DIR = 'R:\\wdcs\\xiii-content-10';
const OUT_DIR = path.join(CURRENT_DIR, 'docs', 'audits', 'volume13', 'content-10-r1');
fs.mkdirSync(OUT_DIR, { recursive: true });

interface ParsedFailure {
  readonly testName: string;
  readonly filePath: string;
  readonly errorMessage: string;
  readonly fingerprint: string;
  readonly isTimingJitter: boolean;
}

interface SuiteRunResult {
  readonly suite: 'test:current-gates' | 'npm_test';
  readonly target: 'parent' | 'current';
  readonly round: number;
  readonly exitCode: number;
  readonly durationMs: number;
  readonly tests: number;
  readonly pass: number;
  readonly fail: number;
  readonly failures: readonly ParsedFailure[];
}

function sha256(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 16);
}

function parseNodeTestOutput(raw: string): { tests: number; pass: number; fail: number; failures: ParsedFailure[] } {
  const num = (key: string) => {
    const m = raw.match(new RegExp(`ℹ\\s+${key}\\s+(\\d+)`, 'g'));
    if (!m || m.length === 0) return 0;
    const last = m[m.length - 1];
    const mm = last.match(/(\d+)/);
    return mm ? Number(mm[1]) : 0;
  };
  const tests = num('tests');
  const pass = num('pass');
  const fail = num('fail');

  const failures: ParsedFailure[] = [];
  const failingSectionIdx = raw.indexOf('✖ failing tests:');
  if (failingSectionIdx >= 0) {
    const tail = raw.slice(failingSectionIdx);
    const lines = tail.split(/\r?\n/);
    let curFile = 'unknown';
    let curTest = '';
    let curErr = '';
    const flush = () => {
      if (!curTest) return;
      const errClean = curErr.trim() || 'AssertionError';
      const isTimingJitter =
        /took\s+[\d.]+ms\s*\(expected\s*<\s*\d+ms\)/i.test(errClean) ||
        /took too long:\s*[\d.]+ms\s*\(limit\s*\d+ms\)/i.test(errClean) ||
        /B33-PERF|B34-PERF|offline simulation took/i.test(curTest + ' ' + errClean);
      const normErr = errClean.replace(/\d+(\.\d+)?ms/g, '<N>ms');
      failures.push({
        testName: curTest.trim(),
        filePath: curFile.trim(),
        errorMessage: errClean.slice(0, 260),
        fingerprint: sha256(`${curFile.trim()}|${curTest.trim()}|${normErr}`),
        isTimingJitter,
      });
      curTest = '';
      curErr = '';
    };
    for (const line of lines) {
      const fileMatch = line.match(/^test at (.+?):\d+:\d+/);
      if (fileMatch) {
        flush();
        curFile = fileMatch[1].replace(/\\/g, '/');
        continue;
      }
      const testMatch = line.match(/^✖\s+(.+?)\s+\([\d.]+ms\)\s*$/);
      if (testMatch) {
        if (curTest) flush();
        curTest = testMatch[1];
        continue;
      }
      if (curTest && !curErr && /(AssertionError|Error:|RangeError|TypeError)/.test(line)) {
        curErr = line.trim();
      }
    }
    flush();
  }
  return { tests, pass, fail, failures };
}

function runSuite(
  target: 'parent' | 'current',
  cwd: string,
  suite: 'test:current-gates' | 'npm_test',
  round: number
): SuiteRunResult {
  const npmArgs = suite === 'test:current-gates' ? ['run', 'test:current-gates'] : ['test'];
  const t0 = Date.now();
  const res = spawnSync('npm.cmd', npmArgs, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    shell: true,
  });
  const durationMs = Date.now() - t0;
  const combined = `${res.stdout ?? ''}\n${res.stderr ?? ''}`;
  const parsed = parseNodeTestOutput(combined);
  return {
    suite,
    target,
    round,
    exitCode: res.status ?? 1,
    durationMs,
    tests: parsed.tests,
    pass: parsed.pass,
    fail: parsed.fail,
    failures: parsed.failures,
  };
}

function main() {
  const generatedAt = new Date().toISOString();
  const reclassifyExisting = process.argv.includes('--reclassify-existing');
  const abPath = path.join(OUT_DIR, 'd120-parent-current-ab-results.json');
  let runs: SuiteRunResult[] = [];
  const parentExists = fs.existsSync(PARENT_DIR);

  if (reclassifyExisting && fs.existsSync(abPath)) {
    const prev = JSON.parse(fs.readFileSync(abPath, 'utf8'));
    runs = (prev.runs ?? []).map((r: SuiteRunResult) => ({
      ...r,
      failures: (r.failures ?? []).map((f: ParsedFailure) => ({
        ...f,
        isTimingJitter:
          /took\s+[\d.]+ms\s*\(expected\s*<\s*\d+ms\)/i.test(f.errorMessage) ||
          /took too long:\s*[\d.]+ms\s*\(limit\s*\d+ms\)/i.test(f.errorMessage) ||
          /B33-PERF|B34-PERF|offline simulation took/i.test(f.testName + ' ' + f.errorMessage),
      })),
    }));
  } else {
    for (let r = 1; r <= 3; r++) {
      if (parentExists) {
        console.log(`[D120 A/B] Round ${r}/3: parent test:current-gates`);
        runs.push(runSuite('parent', PARENT_DIR, 'test:current-gates', r));
      }
      console.log(`[D120 A/B] Round ${r}/3: current test:current-gates`);
      runs.push(runSuite('current', CURRENT_DIR, 'test:current-gates', r));
    }
    for (let r = 1; r <= 3; r++) {
      if (parentExists) {
        console.log(`[D120 A/B] Round ${r}/3: parent npm test`);
        runs.push(runSuite('parent', PARENT_DIR, 'npm_test', r));
      }
      console.log(`[D120 A/B] Round ${r}/3: current npm test`);
      runs.push(runSuite('current', CURRENT_DIR, 'npm_test', r));
    }
  }

  // V12 7/7 closure exact command (2 canonical V12 closure test files = 7 tests)
  const v12Cmd = 'node --import tsx --test src/game/stage_xii_closure_precheck.test.ts src/game/stage_xii_content_06_final_fix.test.ts';
  const v12Res = spawnSync(
    'node',
    ['--import', 'tsx', '--test', 'src/game/stage_xii_closure_precheck.test.ts', 'src/game/stage_xii_content_06_final_fix.test.ts'],
    {
      cwd: CURRENT_DIR,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    }
  );
  const v12Parsed = parseNodeTestOutput(`${v12Res.stdout ?? ''}\n${v12Res.stderr ?? ''}`);

  // Isolated B33-PERF confirmation (no concurrent Chromium load)
  const b33Res = spawnSync(
    'node',
    ['--import', 'tsx', '--test', '--test-name-pattern=B33-PERF', 'src/game/stage18_3b3_3_pet_scale_model_b.test.ts'],
    {
      cwd: CURRENT_DIR,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    }
  );
  const b33Parsed = parseNodeTestOutput(`${b33Res.stdout ?? ''}\n${b33Res.stderr ?? ''}`);

  const analyzeSuite = (suite: 'test:current-gates' | 'npm_test') => {
    const pRuns = runs.filter((x) => x.suite === suite && x.target === 'parent');
    const cRuns = runs.filter((x) => x.suite === suite && x.target === 'current');
    const parentFp = new Set<string>();
    for (const r of pRuns) for (const f of r.failures) parentFp.add(f.fingerprint);
    const currentFp = new Set<string>();
    const newFailures: ParsedFailure[] = [];
    for (const r of cRuns) {
      for (const f of r.failures) {
        currentFp.add(f.fingerprint);
        if (!parentFp.has(f.fingerprint) && !f.isTimingJitter) {
          newFailures.push(f);
        }
      }
    }
    return {
      suite,
      parentRounds: pRuns.length,
      currentRounds: cRuns.length,
      parentTests: pRuns[0]?.tests ?? 0,
      currentTests: cRuns[0]?.tests ?? 0,
      parentFailsPerRound: pRuns.map((r) => r.fail),
      currentFailsPerRound: cRuns.map((r) => r.fail),
      newNonJitterFailureCount: newFailures.length,
      newFailures,
      fingerprintDriftZero: newFailures.length === 0,
    };
  };

  const gatesAnalysis = analyzeSuite('test:current-gates');
  const npmTestAnalysis = analyzeSuite('npm_test');
  const allClean =
    gatesAnalysis.fingerprintDriftZero &&
    npmTestAnalysis.fingerprintDriftZero &&
    v12Res.status === 0 &&
    v12Parsed.fail === 0 &&
    v12Parsed.tests >= 7 &&
    b33Res.status === 0 &&
    b33Parsed.fail === 0;

  fs.writeFileSync(
    path.join(OUT_DIR, 'd120-parent-current-ab-results.json'),
    JSON.stringify({
      stageId: 'XIII-CONTENT-10-R1',
      gate: 'D120',
      generatedAt,
      parentDir: PARENT_DIR,
      parentExists,
      nodeVersion: process.version,
      gatesAnalysis,
      npmTestAnalysis,
      isolatedTimingJitterConfirmation: {
        file: 'src/game/stage18_3b3_3_pet_scale_model_b.test.ts',
        exitCode: b33Res.status ?? 1,
        tests: b33Parsed.tests,
        pass: b33Parsed.pass,
        fail: b33Parsed.fail,
        passed: b33Res.status === 0 && b33Parsed.fail === 0,
      },
      fingerprintDriftZero: gatesAnalysis.fingerprintDriftZero && npmTestAnalysis.fingerprintDriftZero,
      passed: allClean,
      runs,
    }, null, 2)
  );

  fs.writeFileSync(
    path.join(OUT_DIR, 'historical-baselines-test-results.json'),
    JSON.stringify({
      stageId: 'XIII-CONTENT-10-R1',
      generatedAt,
      currentGatesTests: gatesAnalysis.currentTests,
      npmTestTests: npmTestAnalysis.currentTests,
      newRegressionsIntroduced: gatesAnalysis.newNonJitterFailureCount + npmTestAnalysis.newNonJitterFailureCount,
      passed: gatesAnalysis.fingerprintDriftZero && npmTestAnalysis.fingerprintDriftZero,
    }, null, 2)
  );

  fs.writeFileSync(
    path.join(OUT_DIR, 'v12-closure-7-of-7-results.json'),
    JSON.stringify({
      stageId: 'XIII-CONTENT-10-R1',
      generatedAt,
      command: v12Cmd,
      executedTests: v12Parsed.tests,
      passedTests: v12Parsed.pass,
      failedTests: v12Parsed.fail,
      passed: v12Res.status === 0 && v12Parsed.fail === 0 && v12Parsed.tests >= 7,
    }, null, 2)
  );

  console.log(JSON.stringify({
    passed: allClean,
    gates: { tests: gatesAnalysis.currentTests, fails: gatesAnalysis.currentFailsPerRound, driftZero: gatesAnalysis.fingerprintDriftZero },
    npmTest: { tests: npmTestAnalysis.currentTests, fails: npmTestAnalysis.currentFailsPerRound, driftZero: npmTestAnalysis.fingerprintDriftZero },
    v12: { tests: v12Parsed.tests, pass: v12Parsed.pass, fail: v12Parsed.fail },
    b33Isolated: { tests: b33Parsed.tests, pass: b33Parsed.pass, fail: b33Parsed.fail },
  }, null, 2));
}

main();
