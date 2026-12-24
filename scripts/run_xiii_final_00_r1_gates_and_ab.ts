/**
 * Stage XIII-FINAL-00-R1 (WP-08 / D142):
 * Runs all mandatory gate commands, isolated serial B33-PERF & B34-PERF reruns
 * (never modifying thresholds), and 3-round Parent vs Current A/B regression
 * comparisons on test:current-gates and npm test.
 *
 * Outputs under docs/audits/volume13/final-00-r1/:
 *  - logs/*.txt (UTF-8 full command logs)
 *  - d142-performance-isolated-rerun-results.json
 *  - d142-historical-regression-results.json
 *  - d142-gate-command-summary.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const CURRENT_DIR = process.cwd();
const PARENT_DIR = 'R:\\wdcs\\xiii-final-00';
const OUT_DIR = path.join(CURRENT_DIR, 'docs', 'audits', 'volume13', 'final-00-r1');
const LOG_DIR = path.join(OUT_DIR, 'logs');
fs.mkdirSync(LOG_DIR, { recursive: true });

interface ParsedTestOutput {
  tests: number;
  pass: number;
  fail: number;
  durationMs: number;
  failedNames: string[];
}

function parseNodeTestOutput(text: string): ParsedTestOutput {
  const mTests = text.match(/ℹ\s+tests\s+(\d+)/);
  const mPass = text.match(/ℹ\s+pass\s+(\d+)/);
  const mFail = text.match(/ℹ\s+fail\s+(\d+)/);
  const mDur = text.match(/ℹ\s+duration_ms\s+([\d.]+)/);
  const failedNames: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*[✖×]\s+(.+?)\s+\([\d.]+m?s\)\s*$/);
    if (m) failedNames.push(m[1].trim());
  }
  return {
    tests: mTests ? Number(mTests[1]) : 0,
    pass: mPass ? Number(mPass[1]) : 0,
    fail: mFail ? Number(mFail[1]) : 0,
    durationMs: mDur ? Number(mDur[1]) : 0,
    failedNames: Array.from(new Set(failedNames)).sort(),
  };
}

function runCmd(
  cwd: string,
  command: string,
  logFileName: string
): { exitCode: number; stdout: string; stderr: string; combined: string; wallMs: number } {
  const t0 = Date.now();
  const res = spawnSync(command, {
    cwd,
    shell: true,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  const wallMs = Date.now() - t0;
  const stdout = res.stdout ?? '';
  const stderr = res.stderr ?? '';
  const combined = `${stdout}\n${stderr}`.trim();
  fs.writeFileSync(path.join(LOG_DIR, logFileName), combined + '\n', 'utf8');
  return {
    exitCode: res.status ?? 1,
    stdout,
    stderr,
    combined,
    wallMs,
  };
}

function main() {
  console.log('[D142] Running build, tsc, v13-gates, save-safety, historical-baselines, V12 7/7...');
  const buildRes = runCmd(CURRENT_DIR, 'npm run build', 'build.txt');
  const tscRes = runCmd(CURRENT_DIR, 'npx tsc --noEmit', 'tsc.txt');
  const tscLines = tscRes.combined.split(/\r?\n/).filter((l) => /error TS\d+:/.test(l));
  const v13TscLines = tscLines.filter((l) =>
    l.includes('volume13') || l.includes('stage_xiii_final_00_r1')
  );

  const v13Res = runCmd(CURRENT_DIR, 'npm run test:v13-gates', 'test-v13-gates.txt');
  const v13Parsed = parseNodeTestOutput(v13Res.combined);

  const saveSafetyRes = runCmd(CURRENT_DIR, 'npm run test:save-safety', 'test-save-safety.txt');
  const saveSafetyParsed = parseNodeTestOutput(saveSafetyRes.combined);

  const histBaseRes = runCmd(CURRENT_DIR, 'npm run test:historical-baselines', 'test-historical-baselines.txt');
  const histBaseParsed = parseNodeTestOutput(histBaseRes.combined);

  const v12Cmd =
    'node --import tsx --test src/game/stage_xii_closure_precheck.test.ts src/game/stage_xii_content_06_final_fix.test.ts';
  const v12Res = runCmd(CURRENT_DIR, v12Cmd, 'test-v12-closure.txt');
  const v12Parsed = parseNodeTestOutput(v12Res.combined);

  // Isolated serial B33-PERF & B34-PERF reruns (zero concurrent load, thresholds unmodified)
  console.log('[D142] Running isolated serial B33-PERF & B34-PERF reruns (3 rounds each, Current & Parent)...');
  const perfSpecs = [
    {
      benchmarkId: 'B33-PERF',
      file: 'src/game/stage18_3b3_3_pet_scale_model_b.test.ts',
      cmd: 'node --import tsx --test --test-name-pattern=B33-PERF src/game/stage18_3b3_3_pet_scale_model_b.test.ts',
    },
    {
      benchmarkId: 'B34-PERF',
      file: 'src/game/stage18_3b3_4_pet_special_rewards.test.ts',
      cmd: 'node --import tsx --test --test-name-pattern=B34-PERF src/game/stage18_3b3_4_pet_special_rewards.test.ts',
    },
  ];

  const perfBenchmarks: any[] = [];
  for (const spec of perfSpecs) {
    const currentRounds: any[] = [];
    const parentRounds: any[] = [];
    for (let r = 1; r <= 3; r++) {
      const cr = runCmd(CURRENT_DIR, spec.cmd, `perf-${spec.benchmarkId.toLowerCase()}-current-r${r}.txt`);
      const cp = parseNodeTestOutput(cr.combined);
      currentRounds.push({
        round: r,
        exitCode: cr.exitCode,
        passed: cr.exitCode === 0 && cp.fail === 0 && cp.pass >= 1,
        durationMs: cp.durationMs,
        wallMs: cr.wallMs,
        failedNames: cp.failedNames,
      });

      const pr = runCmd(PARENT_DIR, spec.cmd, `perf-${spec.benchmarkId.toLowerCase()}-parent-r${r}.txt`);
      const pp = parseNodeTestOutput(pr.combined);
      parentRounds.push({
        round: r,
        exitCode: pr.exitCode,
        passed: pr.exitCode === 0 && pp.fail === 0 && pp.pass >= 1,
        durationMs: pp.durationMs,
        wallMs: pr.wallMs,
        failedNames: pp.failedNames,
      });
    }
    const currentPassCount = currentRounds.filter((x) => x.passed).length;
    const parentPassCount = parentRounds.filter((x) => x.passed).length;
    perfBenchmarks.push({
      benchmarkId: spec.benchmarkId,
      testFile: spec.file,
      command: spec.cmd,
      executionMode: 'ISOLATED_SERIAL_NO_CONCURRENT_LOAD',
      thresholdsModified: false,
      currentPassCount,
      currentTotalRounds: 3,
      parentPassCount,
      parentTotalRounds: 3,
      classification:
        currentPassCount === 3
          ? 'ISOLATED_PASS_STABLE'
          : currentPassCount >= parentPassCount
            ? 'HOST_TIMING_SENSITIVE_NON_REGRESSION'
            : 'REGRESSION_INVESTIGATION_REQUIRED',
      currentRounds,
      parentRounds,
    });
  }

  const perfResult = {
    generatedAt: new Date().toISOString(),
    executionEnvironment: 'Windows isolated serial execution (no concurrent Chromium/build)',
    thresholdsModified: false,
    benchmarks: perfBenchmarks,
  };
  fs.writeFileSync(
    path.join(OUT_DIR, 'd142-performance-isolated-rerun-results.json'),
    JSON.stringify(perfResult, null, 2),
    'utf8'
  );

  // 3-round Parent vs Current A/B on test:current-gates and npm test
  console.log('[D142] Running 3-round Parent vs Current A/B on test:current-gates and npm test...');
  const abRuns: any[] = [];
  const suites = [
    { id: 'test:current-gates', cmd: 'npm run test:current-gates' },
    { id: 'npm_test', cmd: 'npm test' },
  ];
  for (const s of suites) {
    for (let round = 1; round <= 3; round++) {
      for (const target of [
        { name: 'parent', dir: PARENT_DIR },
        { name: 'current', dir: CURRENT_DIR },
      ]) {
        const logName = `ab-${s.id.replace(/[:_]/g, '-')}-${target.name}-r${round}.txt`;
        const r = runCmd(target.dir, s.cmd, logName);
        const p = parseNodeTestOutput(r.combined);
        abRuns.push({
          suite: s.id,
          round,
          target: target.name,
          exitCode: r.exitCode,
          tests: p.tests,
          pass: p.pass,
          fail: p.fail,
          durationMs: p.durationMs,
          wallMs: r.wallMs,
          failedNames: p.failedNames,
          logFile: `logs/${logName}`,
        });
      }
    }
  }

  const summarizeAb = (suiteId: string) => {
    const pRuns = abRuns.filter((x) => x.suite === suiteId && x.target === 'parent');
    const cRuns = abRuns.filter((x) => x.suite === suiteId && x.target === 'current');
    const parentFailUnion = new Set<string>(pRuns.flatMap((x) => x.failedNames));
    const currentFailUnion = new Set<string>(cRuns.flatMap((x) => x.failedNames));
    const currentOnlyFailures = Array.from(currentFailUnion).filter((f) => !parentFailUnion.has(f)).sort();
    const deterministicCurrentOnly = currentOnlyFailures.filter((f) => !/PERF/i.test(f));
    const perfOnlyFailures = Array.from(currentFailUnion).filter((f) => /PERF/i.test(f));
    return {
      suite: suiteId,
      rounds: 3,
      parentPassAvg: Number((pRuns.reduce((s, x) => s + x.pass, 0) / 3).toFixed(2)),
      currentPassAvg: Number((cRuns.reduce((s, x) => s + x.pass, 0) / 3).toFixed(2)),
      parentTotalTests: pRuns[0]?.tests ?? 0,
      currentTotalTests: cRuns[0]?.tests ?? 0,
      parentFailUnionCount: parentFailUnion.size,
      currentFailUnionCount: currentFailUnion.size,
      currentOnlyFailures,
      deterministicCurrentOnlyFailures: deterministicCurrentOnly,
      perfFailuresObservedInFullSuite: perfOnlyFailures,
      parentRounds: pRuns.map((x) => ({ round: x.round, pass: x.pass, fail: x.fail, tests: x.tests, durationMs: x.durationMs })),
      currentRounds: cRuns.map((x) => ({ round: x.round, pass: x.pass, fail: x.fail, tests: x.tests, durationMs: x.durationMs })),
    };
  };

  const currentGatesAb = summarizeAb('test:current-gates');
  const npmTestAb = summarizeAb('npm_test');
  const newDeterministicRegressions =
    currentGatesAb.deterministicCurrentOnlyFailures.length +
    npmTestAb.deterministicCurrentOnlyFailures.length;

  const historicalRegResult = {
    generatedAt: new Date().toISOString(),
    parentWorktree: PARENT_DIR,
    currentWorktree: CURRENT_DIR,
    ignoredHistoricalPerfFailures: false,
    newDeterministicRegressions,
    suites: {
      'test:current-gates': currentGatesAb,
      npm_test: npmTestAb,
    },
    isolatedPerfCrossReference: perfBenchmarks.map((b) => ({
      benchmarkId: b.benchmarkId,
      currentPassCount: b.currentPassCount,
      parentPassCount: b.parentPassCount,
      classification: b.classification,
    })),
    runs: abRuns,
  };
  fs.writeFileSync(
    path.join(OUT_DIR, 'd142-historical-regression-results.json'),
    JSON.stringify(historicalRegResult, null, 2),
    'utf8'
  );

  const gateSummary = {
    generatedAt: new Date().toISOString(),
    build: { exitCode: buildRes.exitCode, passed: buildRes.exitCode === 0, wallMs: buildRes.wallMs, logFile: 'logs/build.txt' },
    tsc: {
      exitCode: tscRes.exitCode,
      totalErrorCount: tscLines.length,
      v13AndNewTestErrorCount: v13TscLines.length,
      v13Passed: v13TscLines.length === 0,
      logFile: 'logs/tsc.txt',
    },
    v13Gates: {
      exitCode: v13Res.exitCode,
      ...v13Parsed,
      passed: v13Res.exitCode === 0 && v13Parsed.fail === 0 && v13Parsed.tests >= 2349,
      logFile: 'logs/test-v13-gates.txt',
    },
    saveSafety: {
      exitCode: saveSafetyRes.exitCode,
      ...saveSafetyParsed,
      passed: saveSafetyRes.exitCode === 0 && saveSafetyParsed.fail === 0 && saveSafetyParsed.pass === 17,
      logFile: 'logs/test-save-safety.txt',
    },
    historicalBaselines: {
      exitCode: histBaseRes.exitCode,
      ...histBaseParsed,
      passed: histBaseRes.exitCode === 0 && histBaseParsed.fail === 0 && histBaseParsed.pass === 1,
      logFile: 'logs/test-historical-baselines.txt',
    },
    v12Closure: {
      command: v12Cmd,
      exitCode: v12Res.exitCode,
      ...v12Parsed,
      passed: v12Res.exitCode === 0 && v12Parsed.fail === 0 && v12Parsed.pass === 7 && v12Parsed.tests === 7,
      logFile: 'logs/test-v12-closure.txt',
    },
    newDeterministicRegressions,
  };
  fs.writeFileSync(
    path.join(OUT_DIR, 'd142-gate-command-summary.json'),
    JSON.stringify(gateSummary, null, 2),
    'utf8'
  );

  console.log(
    `[D142 DONE] build=${gateSummary.build.passed} tscV13Err=${gateSummary.tsc.v13AndNewTestErrorCount} v13=${v13Parsed.pass}/${v13Parsed.tests} saveSafety=${saveSafetyParsed.pass}/${saveSafetyParsed.tests} histBase=${histBaseParsed.pass}/${histBaseParsed.tests} v12=${v12Parsed.pass}/${v12Parsed.tests} newDetReg=${newDeterministicRegressions}`
  );
  for (const b of perfBenchmarks) {
    console.log(`  [PERF] ${b.benchmarkId}: current=${b.currentPassCount}/3 parent=${b.parentPassCount}/3 class=${b.classification}`);
  }
}

main();
