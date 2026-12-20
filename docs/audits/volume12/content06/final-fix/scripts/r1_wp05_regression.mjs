import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_FILE = path.join(ROOT, 'docs/audits/volume12/content06/final-fix/07-regression-and-build-matrix.json');

function runCmd(label, cmd, timeoutMs = 180000) {
  const t0 = Date.now();
  const res = spawnSync(cmd, {
    cwd: ROOT,
    shell: true,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 20 * 1024 * 1024,
  });
  const durationMs = Date.now() - t0;
  const stdout = res.stdout || '';
  const stderr = res.stderr || '';
  return {
    label,
    command: cmd,
    exitCode: res.status ?? -1,
    durationMs,
    passed: res.status === 0,
    stdoutTail: stdout.trim().split('\n').slice(-20).join('\n'),
    stderrTail: stderr.trim().split('\n').slice(-20).join('\n'),
    stdoutFull: stdout,
    stderrFull: stderr,
  };
}

const keySuites = [
  'src/game/stage_xii_content_06_final_fix.test.ts',
  'src/game/stage_xii_content_06_impl_e.test.ts',
  'src/game/stage_xii_content_06_impl_d.test.ts',
  'src/game/stage_xii_content_06_impl_c.test.ts',
  'src/game/stage_xii_content_06_material_economy_r1.test.ts',
  'src/game/stage_xii_content_06_impl_b.test.ts',
  'src/game/stage_xii_content_06_impl_a.test.ts',
  'src/game/stage_xii_content_06_impl_0.test.ts',
  'src/game/stage_xii_content_06_frozen_config_01.test.ts',
  'src/game/stage_xii_content_05_final_audit.test.ts',
  'src/game/stage_xii_content_04_final.test.ts',
];

const suiteResults = keySuites.map((f) => {
  const r = runCmd(path.basename(f), `npx tsx ${f}`, 180000);
  return {
    suite: f,
    command: r.command,
    exitCode: r.exitCode,
    durationMs: r.durationMs,
    passed: r.passed,
    stdoutTail: r.stdoutTail,
    stderrTail: r.stderrTail,
  };
});

// Lint, Build, TSC
const lintRes = runCmd('npm run lint', 'npm run lint', 120000);
const buildRes = runCmd('npm run build', 'npm run build', 180000);
const tscRes = runCmd('npx tsc --noEmit', 'npx tsc --noEmit', 180000);

const tscAllLines = (tscRes.stdoutFull + '\n' + tscRes.stderrFull)
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => /error TS\d+/.test(l));
const tscProdLines = tscAllLines.filter((l) => !/\.test\.ts/.test(l));
const tscTestLines = tscAllLines.filter((l) => /\.test\.ts/.test(l));

// Full npm test
const npmTestRes = runCmd('npm test', 'npm test', 300000);
const npmTestOut = npmTestRes.stdoutFull + '\n' + npmTestRes.stderrFull;
const passMatch = npmTestOut.match(/# pass (\d+)/);
const failMatch = npmTestOut.match(/# fail (\d+)/);
const testsMatch = npmTestOut.match(/# tests (\d+)/);
const failLines = npmTestOut
  .split('\n')
  .filter((l) => l.startsWith('not ok ') || l.includes('✖ '))
  .map((l) => l.trim())
  .slice(0, 60);

const out = {
  auditStage: 'Stage XII-CONTENT-06-FINAL-FIX-R1',
  workPackage: 'WP-R1-04 & WP-R1-05',
  generatedAt: new Date().toISOString(),
  finalReferenceComparison: {
    npmTestPassed: 368,
    npmTestTotal: 405,
    npmTestHistoricalFails: 37,
    v12SuitesPassed: 25,
    v12SuitesTotal: 34,
    tscProductionErrors: 0,
    tscHistoricalTestErrors: 11,
  },
  keySuites: suiteResults,
  keySuitesSummary: {
    total: suiteResults.length,
    passed: suiteResults.filter((s) => s.passed).length,
    failed: suiteResults.filter((s) => !s.passed).length,
    failedNames: suiteResults.filter((s) => !s.passed).map((s) => s.suite),
  },
  lint: {
    command: lintRes.command,
    exitCode: lintRes.exitCode,
    durationMs: lintRes.durationMs,
    passed: lintRes.passed,
    stdoutTail: lintRes.stdoutTail,
    stderrTail: lintRes.stderrTail,
  },
  build: {
    command: buildRes.command,
    exitCode: buildRes.exitCode,
    durationMs: buildRes.durationMs,
    passed: buildRes.passed,
    stdoutTail: buildRes.stdoutTail,
    stderrTail: buildRes.stderrTail,
  },
  tsc: {
    command: tscRes.command,
    exitCode: tscRes.exitCode,
    durationMs: tscRes.durationMs,
    totalDiagnostics: tscAllLines.length,
    productionDiagnostics: tscProdLines.length,
    historicalTestDiagnostics: tscTestLines.length,
    productionLines: tscProdLines,
    historicalTestLines: tscTestLines,
  },
  npmTest: {
    command: npmTestRes.command,
    exitCode: npmTestRes.exitCode,
    durationMs: npmTestRes.durationMs,
    passed: testsMatch ? Number(passMatch?.[1] ?? 0) : null,
    failed: failMatch ? Number(failMatch[1]) : null,
    total: testsMatch ? Number(testsMatch[1]) : null,
    failureSample: failLines,
    stdoutTail: npmTestRes.stdoutTail,
    stderrTail: npmTestRes.stderrTail,
  },
};

fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2));
console.log(JSON.stringify({
  keySuitesSummary: out.keySuitesSummary,
  lintPassed: out.lint.passed,
  buildPassed: out.build.passed,
  tscTotal: out.tsc.totalDiagnostics,
  tscProd: out.tsc.productionDiagnostics,
  tscTest: out.tsc.historicalTestDiagnostics,
  npmTest: { passed: out.npmTest.passed, failed: out.npmTest.failed, total: out.npmTest.total, exitCode: out.npmTest.exitCode },
}, null, 2));
