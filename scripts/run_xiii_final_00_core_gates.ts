import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs/audits/volume13/final-00');
const LOG_DIR = path.join(OUT_DIR, 'logs');
fs.mkdirSync(LOG_DIR, { recursive: true });

interface CmdResult {
  name: string;
  command: string;
  exitCode: number;
  durationMs: number;
  logFile: string;
  tests?: number;
  pass?: number;
  fail?: number;
  v13TsErrors?: number;
  totalTsErrors?: number;
}

function parseNodeTestCounts(output: string): { tests: number; pass: number; fail: number } {
  const mTests = output.match(/ℹ tests (\d+)/);
  const mPass = output.match(/ℹ pass (\d+)/);
  const mFail = output.match(/ℹ fail (\d+)/);
  return {
    tests: mTests ? Number(mTests[1]) : 0,
    pass: mPass ? Number(mPass[1]) : 0,
    fail: mFail ? Number(mFail[1]) : 0,
  };
}

function runCmd(name: string, command: string, logName: string, isNodeTest = false, isTsc = false): CmdResult {
  const t0 = Date.now();
  const proc = spawnSync(command, {
    cwd: ROOT,
    shell: true,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const durationMs = Date.now() - t0;
  const combined = `${proc.stdout ?? ''}\n${proc.stderr ?? ''}`;
  const logRel = `docs/audits/volume13/final-00/logs/${logName}`;
  fs.writeFileSync(path.join(ROOT, logRel), combined, 'utf8');

  const res: CmdResult = {
    name,
    command,
    exitCode: proc.status ?? -1,
    durationMs,
    logFile: logRel,
  };
  if (isNodeTest) {
    const c = parseNodeTestCounts(combined);
    res.tests = c.tests;
    res.pass = c.pass;
    res.fail = c.fail;
  }
  if (isTsc) {
    const lines = combined.split(/\r?\n/).filter((l) => /error TS\d+:/.test(l));
    res.totalTsErrors = lines.length;
    const v13Lines = lines.filter(
      (l) =>
        l.includes('src/game/volume13') ||
        l.includes('stage_xiii_') ||
        l.includes('Volume13') ||
        l.includes('volume13')
    );
    res.v13TsErrors = v13Lines.length;
  }
  console.log(`[${name}] exit=${res.exitCode} duration=${durationMs}ms` +
    (isNodeTest ? ` tests=${res.tests} pass=${res.pass} fail=${res.fail}` : '') +
    (isTsc ? ` totalTs=${res.totalTsErrors} v13Ts=${res.v13TsErrors}` : ''));
  return res;
}

const results: CmdResult[] = [];
results.push(runCmd('npm_build', 'npm run build', 'npm-build.txt'));
results.push(runCmd('tsc_noEmit', 'npx tsc --noEmit', 'tsc-check.txt', false, true));
results.push(runCmd('v13_gates', 'npm run test:v13-gates', 'v13-gates.txt', true));
results.push(runCmd('save_safety', 'npm run test:save-safety', 'save-safety.txt', true));
results.push(runCmd('historical_baselines', 'npm run test:historical-baselines', 'historical-baselines.txt', true));
results.push(
  runCmd(
    'v12_closure',
    'node --import tsx --test src/game/stage_xii_closure_precheck.test.ts src/game/stage_xii_content_06_final_fix.test.ts',
    'v12-closure.txt',
    true
  )
);
results.push(runCmd('current_gates', 'npm run test:current-gates', 'current-gates.txt', true));

const summary = {
  generatedAt: new Date().toISOString(),
  results,
};
fs.writeFileSync(path.join(OUT_DIR, 'd134-core-gates-summary.json'), JSON.stringify(summary, null, 2), 'utf8');
console.log('Saved d134-core-gates-summary.json');
