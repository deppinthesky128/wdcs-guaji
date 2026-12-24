import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CURRENT_DIR = path.resolve(process.cwd());
const PARENT_DIR = path.resolve('R:\\wdcs\\xiii-content-10-r1');
const OUT_DIR = path.join(CURRENT_DIR, 'docs/audits/volume13/final-00');
const LOG_DIR = path.join(OUT_DIR, 'logs');
fs.mkdirSync(LOG_DIR, { recursive: true });

interface CmdRunResult {
  cwd: string;
  command: string;
  exitCode: number;
  durationMs: number;
  tests: number;
  pass: number;
  fail: number;
  failedTests: string[];
}

function parseNodeTestOutput(out: string) {
  const testsMatches = [...out.matchAll(/ℹ tests\s+(\d+)/g)];
  const passMatches = [...out.matchAll(/ℹ pass\s+(\d+)/g)];
  const failMatches = [...out.matchAll(/ℹ fail\s+(\d+)/g)];
  const tests = testsMatches.length > 0 ? Number(testsMatches[testsMatches.length - 1][1]) : 0;
  const pass = passMatches.length > 0 ? Number(passMatches[passMatches.length - 1][1]) : 0;
  const fail = failMatches.length > 0 ? Number(failMatches[failMatches.length - 1][1]) : 0;

  const failedTests: string[] = [];
  for (const line of out.split(/\r?\n/)) {
    const m = line.match(/^\s*✖\s+(.+?)\s+\(\d+(?:\.\d+)?m?s\)\s*$/);
    if (m) failedTests.push(m[1].trim());
  }
  return { tests, pass, fail, failedTests };
}

function runCommand(cwd: string, command: string): CmdRunResult {
  const start = Date.now();
  let exitCode = 0;
  let output = '';
  try {
    output = execSync(command, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, FORCE_COLOR: '0' },
    });
  } catch (err: any) {
    exitCode = typeof err.status === 'number' ? err.status : 1;
    output = `${err.stdout ?? ''}\n${err.stderr ?? ''}`;
  }
  const durationMs = Date.now() - start;
  const parsed = parseNodeTestOutput(output);
  return {
    cwd,
    command,
    exitCode,
    durationMs,
    ...parsed,
  };
}

function main() {
  if (!fs.existsSync(PARENT_DIR)) {
    throw new Error(`Parent worktree missing: ${PARENT_DIR}`);
  }

  const rounds: Array<{
    round: number;
    currentGates: {
      parent: CmdRunResult;
      current: CmdRunResult;
      newFailuresInCurrent: string[];
      resolvedFailuresInCurrent: string[];
    };
    fullNpmTest: {
      parent: CmdRunResult;
      current: CmdRunResult;
      newFailuresInCurrent: string[];
      resolvedFailuresInCurrent: string[];
    };
  }> = [];

  const summaryLines: string[] = [];

  for (let r = 1; r <= 3; r++) {
    console.log(`=== Round ${r}/3 ===`);
    const cgParent = runCommand(PARENT_DIR, 'npm run test:current-gates');
    const cgCurrent = runCommand(CURRENT_DIR, 'npm run test:current-gates');
    const cgParentSet = new Set(cgParent.failedTests);
    const cgCurrentSet = new Set(cgCurrent.failedTests);
    const cgNew = [...cgCurrentSet].filter((x) => !cgParentSet.has(x));
    const cgResolved = [...cgParentSet].filter((x) => !cgCurrentSet.has(x));

    const cgLine = `R${r} current-gates: parent=${cgParent.pass}/${cgParent.tests}(fail=${cgParent.fail}, ${cgParent.durationMs}ms) vs current=${cgCurrent.pass}/${cgCurrent.tests}(fail=${cgCurrent.fail}, ${cgCurrent.durationMs}ms) newFail=${cgNew.length}`;
    console.log(cgLine);
    summaryLines.push(cgLine);

    const ntParent = runCommand(PARENT_DIR, 'npm test');
    const ntCurrent = runCommand(CURRENT_DIR, 'npm test');
    const ntParentSet = new Set(ntParent.failedTests);
    const ntCurrentSet = new Set(ntCurrent.failedTests);
    const ntNew = [...ntCurrentSet].filter((x) => !ntParentSet.has(x));
    const ntResolved = [...ntParentSet].filter((x) => !ntCurrentSet.has(x));

    const ntLine = `R${r} npm-test: parent=${ntParent.pass}/${ntParent.tests}(fail=${ntParent.fail}, ${ntParent.durationMs}ms) vs current=${ntCurrent.pass}/${ntCurrent.tests}(fail=${ntCurrent.fail}, ${ntCurrent.durationMs}ms) newFail=${ntNew.length}`;
    console.log(ntLine);
    summaryLines.push(ntLine);

    rounds.push({
      round: r,
      currentGates: {
        parent: cgParent,
        current: cgCurrent,
        newFailuresInCurrent: cgNew,
        resolvedFailuresInCurrent: cgResolved,
      },
      fullNpmTest: {
        parent: ntParent,
        current: ntCurrent,
        newFailuresInCurrent: ntNew,
        resolvedFailuresInCurrent: ntResolved,
      },
    });
  }

  const allCgNew = [...new Set(rounds.flatMap((r) => r.currentGates.newFailuresInCurrent))];
  const allNtNew = [...new Set(rounds.flatMap((r) => r.fullNpmTest.newFailuresInCurrent))];

  // Check if any failure is consistently new in Current across rounds (>=2 rounds) or even any non-perf regression
  const nonPerfCgNew = allCgNew.filter((name) => !/B33-PERF|perf|耗时|timeout/i.test(name));
  const nonPerfNtNew = allNtNew.filter((name) => !/B33-PERF|perf|耗时|timeout/i.test(name));

  const payload = {
    generatedAt: new Date().toISOString(),
    parentWorktree: PARENT_DIR,
    currentWorktree: CURRENT_DIR,
    roundsCount: 3,
    summary: {
      currentGatesParentTests: rounds[0].currentGates.parent.tests,
      currentGatesCurrentTests: rounds[0].currentGates.current.tests,
      fullNpmTestParentTests: rounds[0].fullNpmTest.parent.tests,
      fullNpmTestCurrentTests: rounds[0].fullNpmTest.current.tests,
      anyNewCurrentGatesFailures: allCgNew,
      anyNewFullNpmTestFailures: allNtNew,
      nonPerfNewCurrentGatesFailures: nonPerfCgNew,
      nonPerfNewFullNpmTestFailures: nonPerfNtNew,
      zeroNewRegressions: nonPerfCgNew.length === 0 && nonPerfNtNew.length === 0,
      allThreeRoundsClean: allCgNew.length === 0 && allNtNew.length === 0,
    },
    rounds,
  };

  fs.writeFileSync(
    path.join(OUT_DIR, 'd134-three-round-ab-comparison.json'),
    JSON.stringify(payload, null, 2),
    'utf8',
  );
  fs.writeFileSync(
    path.join(LOG_DIR, 'd134-three-round-ab-summary.txt'),
    summaryLines.join('\n') + '\n',
    'utf8',
  );
  console.log('Saved d134-three-round-ab-comparison.json');
}

main();
