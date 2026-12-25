/**
 * Stage XIII-ECONOMY-RECONCILIATION-01-R2-CLOSURE
 * WP-03 / D206 (Part D): B33/B34 3-Baseline (main / parent R2 / current closure) 10-Round Alternating A/B.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'economy-reconciliation-01-r2-closure');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MAIN_COMMIT = 'cdd3e45d1823ddfdbcb846e757aca241f2489aa6';
const PARENT_COMMIT = '15dfa8d002f76e6ee9541536293bebb1097a52bf';
const PARENT_DIR = 'R:\\wdcs\\xiii-economy-reconciliation-01-r2';
const MAIN_WORKTREE = 'R:\\wdcs\\_tmp_main_perf_ab_r2c';

const B33_THRESHOLDS: Record<string, number> = {
  'PERF-SINGLE-PET-10K': 100,
  'PERF-THREE-PETS-10K': 150,
  'PERF-LV41_7M-10K': 100,
  'PERF-NEAR_MAX_SAFE_INT-10K': 100,
  'PERF-DERIVED-STATS-NO-PET-1K': 1500,
  'PERF-DERIVED-STATS-WITH-PET-1K': 1500,
};

const B34_THRESHOLDS: Record<string, number> = {
  'PERF-RESOLVE-10K': 120,
  'PERF-SINGLE-R29-SETTLE': 50,
  'PERF-BATCH-100X-BD10': 150,
  'PERF-3PETS-CATCHUP-50X': 250,
  'PERF-MAX-SAFE-LEVEL-10X': 100,
};

function median(vals: number[]): number {
  if (!vals.length) return 0;
  const s = [...vals].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return Number((s.length % 2 === 1 ? s[m] : (s[m - 1] + s[m]) / 2).toFixed(4));
}

function p95(vals: number[]): number {
  if (!vals.length) return 0;
  const s = [...vals].sort((a, b) => a - b);
  const idx = Math.min(s.length - 1, Math.ceil(s.length * 0.95) - 1);
  return Number(s[idx].toFixed(4));
}

function sha256File(p: string): string {
  return fs.existsSync(p) ? crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex') : 'MISSING';
}

function ensureMainWorktree(): boolean {
  try {
    if (!fs.existsSync(MAIN_WORKTREE)) {
      execFileSync('git', ['worktree', 'add', '--detach', MAIN_WORKTREE, MAIN_COMMIT], { cwd: ROOT, stdio: 'pipe' });
    }
    const nm = path.join(MAIN_WORKTREE, 'node_modules');
    if (!fs.existsSync(nm)) {
      execFileSync('cmd', ['/c', 'mklink', '/J', nm, path.join(ROOT, 'node_modules')], { stdio: 'pipe' });
    }
    return true;
  } catch (e) {
    console.error('Failed to prepare main worktree:', e);
    return false;
  }
}

function cleanupMainWorktree() {
  try {
    const nm = path.join(MAIN_WORKTREE, 'node_modules');
    if (fs.existsSync(nm)) execFileSync('cmd', ['/c', 'rmdir', nm], { stdio: 'pipe' });
    execFileSync('git', ['worktree', 'remove', '--force', MAIN_WORKTREE], { cwd: ROOT, stdio: 'pipe' });
  } catch {
    // ignore cleanup errors
  }
}

function runPerfAssertion(cwd: string, testFile: string, pattern: string) {
  const t0 = performance.now();
  const res = spawnSync(
    process.execPath,
    ['--import', 'tsx', '--test', `--test-name-pattern=${pattern}`, testFile],
    { cwd, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }
  );
  const wallMs = Number((performance.now() - t0).toFixed(3));
  const out = `${res.stdout || ''}\n${res.stderr || ''}`;
  const tag = pattern === 'B33-PERF' ? 'B33_PERF_SUMMARY' : 'B34_PERF_SUMMARY';
  const re = new RegExp(`${tag}\\s+(\\[[^\\n]+\\])`);
  const m = out.match(re);
  let benches: Array<{ benchId: string; elapsedMs: number; iterations: number }> = [];
  if (m) {
    try { benches = JSON.parse(m[1]); } catch { benches = []; }
  }
  const internalTotalMs = Number(benches.reduce((s, b) => s + Number(b.elapsedMs || 0), 0).toFixed(4));
  const thresholds = pattern === 'B33-PERF' ? B33_THRESHOLDS : B34_THRESHOLDS;
  let maxUtilizationRatio = 0;
  for (const b of benches) {
    const lim = thresholds[b.benchId] ?? 1000;
    maxUtilizationRatio = Math.max(maxUtilizationRatio, Number((b.elapsedMs / lim).toFixed(4)));
  }
  return {
    exitCode: res.status ?? -1,
    passed: res.status === 0,
    wallMs,
    internalTotalMs,
    maxUtilizationRatio,
    benches,
  };
}

function main() {
  const mainReady = ensureMainWorktree();
  if (!mainReady) throw new Error('Could not create main worktree for 3-baseline A/B');
  try {
    const nodeVersion = process.version;
    const lockSha = sha256File(path.join(ROOT, 'package-lock.json'));
    const baselines: Array<{ name: 'main' | 'parent' | 'current'; dir: string }> = [
      { name: 'main', dir: MAIN_WORKTREE },
      { name: 'parent', dir: PARENT_DIR },
      { name: 'current', dir: ROOT },
    ];
    const suites = [
      { suiteId: 'B33-PERF', testFile: 'src/game/stage18_3b3_3_pet_scale_model_b.test.ts', formalThresholdSummary: 'single<100ms;3pets<150ms;lv41.7M<100ms;maxSafe<100ms;derived<1500ms' },
      { suiteId: 'B34-PERF', testFile: 'src/game/stage18_3b3_4_pet_special_rewards.test.ts', formalThresholdSummary: 'resolve10k<120ms;singleR29<50ms;batch100<150ms;catchup50<250ms;maxSafe10<100ms' },
    ];

    const csvRows: string[] = [
      'suiteId,round,orderIndex,baseline,passed,exitCode,internalTotalMs,wallMs,startupOverheadMs,maxThresholdUtilization,formalThresholdSummary',
    ];
    const stats: Record<string, Record<string, { passCount: number; internalMs: number[]; wallMs: number[]; maxUtil: number[] }>> = {};

    for (const s of suites) {
      stats[s.suiteId] = {
        main: { passCount: 0, internalMs: [], wallMs: [], maxUtil: [] },
        parent: { passCount: 0, internalMs: [], wallMs: [], maxUtil: [] },
        current: { passCount: 0, internalMs: [], wallMs: [], maxUtil: [] },
      };
      for (let round = 1; round <= 10; round++) {
        const rot = (round - 1) % 3;
        const order = [baselines[rot], baselines[(rot + 1) % 3], baselines[(rot + 2) % 3]];
        for (let idx = 0; idx < order.length; idx++) {
          const b = order[idx];
          const r = runPerfAssertion(b.dir, s.testFile, s.suiteId);
          const startupOverheadMs = Number(Math.max(0, r.wallMs - r.internalTotalMs).toFixed(3));
          if (r.passed) stats[s.suiteId][b.name].passCount++;
          stats[s.suiteId][b.name].internalMs.push(r.internalTotalMs);
          stats[s.suiteId][b.name].wallMs.push(r.wallMs);
          stats[s.suiteId][b.name].maxUtil.push(r.maxUtilizationRatio);
          csvRows.push(
            `${s.suiteId},${round},${idx + 1},${b.name},${r.passed},${r.exitCode},${r.internalTotalMs},${r.wallMs},${startupOverheadMs},${r.maxUtilizationRatio},"${s.formalThresholdSummary}"`
          );
        }
      }
    }

    fs.writeFileSync(path.join(OUT_DIR, 'd206_b33_b34_3baseline_ab.csv'), csvRows.join('\n') + '\n', 'utf8');

    const summarize = (suiteId: string) => {
      const out: Record<string, Record<string, number>> = {};
      for (const b of ['main', 'parent', 'current'] as const) {
        const d = stats[suiteId][b];
        out[b] = {
          rounds: 10,
          passCount: d.passCount,
          passRatePct: Number(((d.passCount / 10) * 100).toFixed(1)),
          medianInternalMs: median(d.internalMs),
          p95InternalMs: p95(d.internalMs),
          medianWallMs: median(d.wallMs),
          p95WallMs: p95(d.wallMs),
          maxThresholdUtilization: Math.max(...d.maxUtil),
        };
      }
      return out;
    };

    const b33Sum = summarize('B33-PERF');
    const b34Sum = summarize('B34-PERF');
    const summary = {
      stage: 'XIII-ECONOMY-RECONCILIATION-01-R2-CLOSURE',
      gate: 'WP-03/D206-PERF-AB',
      generatedAt: new Date().toISOString(),
      environment: { nodeVersion, packageLockSha256: lockSha },
      baselines: {
        main: MAIN_COMMIT,
        parent: PARENT_COMMIT,
        currentBranch: 'test/xiii-economy-reconciliation-01-r2-closure',
      },
      thresholdsModified: false,
      roundsPerBaseline: 10,
      results: {
        'B33-PERF': b33Sum,
        'B34-PERF': b34Sum,
      },
      b33AllPassed: b33Sum.current.passCount === 10 && b33Sum.current.maxThresholdUtilization < 0.85,
      b34AllPassed: b34Sum.current.passCount === 10 && b34Sum.current.maxThresholdUtilization < 0.85,
      allPerfPassed: b33Sum.current.passCount === 10 && b34Sum.current.passCount === 10
        && b33Sum.current.maxThresholdUtilization < 0.85 && b34Sum.current.maxThresholdUtilization < 0.85,
    };

    fs.writeFileSync(path.join(OUT_DIR, 'd206_b33_b34_3baseline_ab_summary.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
    console.log(JSON.stringify({
      allPerfPassed: summary.allPerfPassed,
      b33: { main: b33Sum.main.medianInternalMs, parent: b33Sum.parent.medianInternalMs, current: b33Sum.current.medianInternalMs, curPass: b33Sum.current.passCount, curMaxUtil: b33Sum.current.maxThresholdUtilization },
      b34: { main: b34Sum.main.medianInternalMs, parent: b34Sum.parent.medianInternalMs, current: b34Sum.current.medianInternalMs, curPass: b34Sum.current.passCount, curMaxUtil: b34Sum.current.maxThresholdUtilization },
    }, null, 2));
  } finally {
    cleanupMainWorktree();
  }
}

main();
