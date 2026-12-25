/**
 * Stage XIII-ECONOMY-RECONCILIATION-01-R2-CLOSURE
 * WP-04: 2nd Independent Clean Worktree Full Re-Execution (NOT hash-only).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'economy-reconciliation-01-r2-closure');
const CLEAN_WT = 'R:\\wdcs\\_verify_r2_closure_clean';

const verifiedCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
const verifiedTree = execFileSync('git', ['rev-parse', 'HEAD^{tree}'], { cwd: ROOT, encoding: 'utf8' }).trim();

function cleanup() {
  try {
    const nm = path.join(CLEAN_WT, 'node_modules');
    if (fs.existsSync(nm)) execFileSync('cmd', ['/c', 'rmdir', nm], { stdio: 'pipe' });
    if (fs.existsSync(CLEAN_WT)) execFileSync('git', ['worktree', 'remove', '--force', CLEAN_WT], { cwd: ROOT, stdio: 'pipe' });
  } catch {
    // ignore
  }
}

cleanup();
execFileSync('git', ['worktree', 'add', '--detach', CLEAN_WT, verifiedCommit], { cwd: ROOT, stdio: 'pipe' });
execFileSync('cmd', ['/c', 'mklink', '/J', path.join(CLEAN_WT, 'node_modules'), path.join(ROOT, 'node_modules')], { stdio: 'pipe' });

const commands = [
  { id: 'vite_build', cmd: process.execPath, args: ['node_modules/vite/bin/vite.js', 'build'] },
  { id: 'd207_capacity', cmd: process.execPath, args: ['node_modules/tsx/dist/cli.mjs', 'scripts/run_xiii_r2_closure_wp00_d207_capacity.ts'] },
  { id: 'd203_reconciliation', cmd: process.execPath, args: ['node_modules/tsx/dist/cli.mjs', 'scripts/run_xiii_r2_closure_wp01_d203_reconciliation.ts'] },
  { id: 'd206_combat_d173_d202_d205', cmd: process.execPath, args: ['node_modules/tsx/dist/cli.mjs', 'scripts/run_xiii_r2_closure_wp03_d206_audits.ts'] },
  { id: 'd204_dual_viewport_e2e', cmd: process.execPath, args: ['node_modules/tsx/dist/cli.mjs', 'scripts/run_xiii_r2_closure_wp02_d204_e2e.ts'] },
  { id: 'specialist_r1_r2_tests', cmd: process.execPath, args: ['--import', 'tsx', '--test', 'src/game/stage_xiii_economy_reconciliation_01_r1.test.ts', 'src/game/stage_xiii_economy_reconciliation_01_r2.test.ts'] },
];

const records: Array<Record<string, unknown>> = [];
try {
  for (const c of commands) {
    const t0 = Date.now();
    const res = spawnSync(c.cmd, c.args, { cwd: CLEAN_WT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
    const durationMs = Date.now() - t0;
    const stdout = (res.stdout || '').trim();
    const stderr = (res.stderr || '').trim();
    records.push({
      id: c.id,
      command: `${path.basename(c.cmd)} ${c.args.join(' ')}`,
      worktree: CLEAN_WT,
      exitCode: res.status ?? -1,
      passed: res.status === 0,
      durationMs,
      stdoutTail: stdout.split(/\r?\n/).slice(-20).join('\n'),
      stderrTail: stderr.split(/\r?\n/).slice(-10).join('\n'),
    });
  }
} finally {
  cleanup();
}

const out = {
  stage: 'XIII-ECONOMY-RECONCILIATION-01-R2-CLOSURE',
  gate: 'WP-04/SECOND-CLEAN-WORKTREE-REEXECUTION',
  generatedAt: new Date().toISOString(),
  verifiedCommit,
  verifiedTree,
  cleanWorktreePath: CLEAN_WT,
  cleanWorktreeRemovedAfterRun: !fs.existsSync(CLEAN_WT),
  allCommandsExitedZero: records.every((r) => r.exitCode === 0),
  commands: records,
};

fs.writeFileSync(path.join(OUT_DIR, 'd208_second_clean_worktree_reexecution.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({
  verifiedCommit,
  allCommandsExitedZero: out.allCommandsExitedZero,
  cleanWorktreeRemovedAfterRun: out.cleanWorktreeRemovedAfterRun,
  summary: records.map((r) => ({ id: r.id, exitCode: r.exitCode, durationMs: r.durationMs })),
}, null, 2));
