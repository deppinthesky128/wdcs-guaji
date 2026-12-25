/**
 * Stage XIII-ECONOMY-RECONCILIATION-01-R2-CLOSURE
 * WP-03 / D206 (Part E): Full Regression Runner (v13-gates, save-safety, historical-baselines,
 * V12 Closure, current-gates, npm test, tsc --noEmit, vite build).
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'economy-reconciliation-01-r2-closure');
fs.mkdirSync(OUT_DIR, { recursive: true });

interface CmdSpec {
  id: string;
  label: string;
  cmd: string;
  args: string[];
}

const SPECS: CmdSpec[] = [
  { id: 'v13_gates', label: 'npm run test:v13-gates', cmd: 'cmd', args: ['/c', 'npm', 'run', 'test:v13-gates'] },
  { id: 'save_safety', label: 'npm run test:save-safety', cmd: 'cmd', args: ['/c', 'npm', 'run', 'test:save-safety'] },
  { id: 'historical_baselines', label: 'npm run test:historical-baselines', cmd: 'cmd', args: ['/c', 'npm', 'run', 'test:historical-baselines'] },
  { id: 'v12_closure', label: 'V12 Closure (stage18_5b + stage18_7_r4)', cmd: process.execPath, args: ['--import', 'tsx', '--test', 'src/game/stage18_5b.test.ts', 'src/game/stage18_7_r4_current_realm_breakthrough.test.ts'] },
  { id: 'current_gates', label: 'npm run test:current-gates', cmd: 'cmd', args: ['/c', 'npm', 'run', 'test:current-gates'] },
  { id: 'npm_test', label: 'npm test', cmd: 'cmd', args: ['/c', 'npm', 'test'] },
  { id: 'tsc', label: 'tsc --noEmit', cmd: process.execPath, args: ['node_modules/typescript/bin/tsc', '--noEmit'] },
  { id: 'vite_build', label: 'vite build', cmd: process.execPath, args: ['node_modules/vite/bin/vite.js', 'build'] },
];

const results: Array<Record<string, unknown>> = [];
for (const s of SPECS) {
  const t0 = Date.now();
  const res = spawnSync(s.cmd, s.args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  const durationMs = Date.now() - t0;
  const out = `${res.stdout || ''}\n${res.stderr || ''}`;
  const testsM = out.match(/ℹ tests (\d+)/);
  const passM = out.match(/ℹ pass (\d+)/);
  const failM = out.match(/ℹ fail (\d+)/);
  const failedLines = out
    .split(/\r?\n/)
    .filter((l) => l.trim().startsWith('✖ ') && !l.includes('.test.ts'))
    .map((l) => l.trim());
  results.push({
    id: s.id,
    label: s.label,
    exitCode: res.status ?? -1,
    passed: res.status === 0,
    durationMs,
    testsCount: testsM ? Number(testsM[1]) : null,
    passCount: passM ? Number(passM[1]) : null,
    failCount: failM ? Number(failM[1]) : null,
    failedSubtests: failedLines.slice(0, 30),
  });
}

const report = {
  stage: 'XIII-ECONOMY-RECONCILIATION-01-R2-CLOSURE',
  gate: 'WP-03/D206-FULL-REGRESSION',
  generatedAt: new Date().toISOString(),
  results,
  coreGatesAllPassed: results
    .filter((r) => ['v13_gates', 'save_safety', 'historical_baselines', 'v12_closure', 'current_gates', 'tsc', 'vite_build'].includes(String(r.id)))
    .every((r) => Boolean(r.passed)),
};

fs.writeFileSync(path.join(OUT_DIR, 'd206_full_regression_summary.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(results.map((r) => ({ id: r.id, exitCode: r.exitCode, tests: r.testsCount, pass: r.passCount, fail: r.failCount, durationMs: r.durationMs })), null, 2));
