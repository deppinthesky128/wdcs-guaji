// Manual audit helper only (renamed from run_npm_test_diff.mjs to prevent Node test auto-discovery).
// Requires explicit --run flag.
if (!process.argv.includes('--run')) {
  process.exit(0);
}
﻿import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.join(process.cwd(), 'docs/audits/volume12/closure-precheck');

function runAndParseNpmTest(label, cwd) {
  const t0 = Date.now();
  const res = spawnSync('node --test --import tsx --test-reporter=tap', {
    cwd,
    shell: true,
    encoding: 'utf8',
    timeout: 300000,
    maxBuffer: 40 * 1024 * 1024,
  });
  const combined = (res.stdout || '') + '\n' + (res.stderr || '');
  const lines = combined.split(/\r?\n/);

  const parseNum = (re) => {
    const m = combined.match(re);
    return m ? Number(m[1]) : 0;
  };
  const stats = {
    tests: parseNum(/^# tests (\d+)/m),
    pass: parseNum(/^# pass (\d+)/m),
    fail: parseNum(/^# fail (\d+)/m),
    skipped: parseNum(/^# skipped (\d+)/m),
    cancelled: parseNum(/^# cancelled (\d+)/m),
    todo: parseNum(/^# todo (\d+)/m),
  };

  // Unique top-level & nested failures with file+name key
  const failures = [];
  const seen = new Set();
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim();
    const m = l.match(/^not ok \d+ - (.+)$/);
    if (!m) continue;
    const name = m[1].trim();
    let loc = '';
    for (let j = i + 1; j < Math.min(i + 15, lines.length); j++) {
      const lm = lines[j].match(/location:\s*'([^']+)'/);
      if (lm) {
        loc = lm[1].replace(/\\/g, '/');
        const rel = loc.match(/(src\/[^:]+)/);
        if (rel) loc = rel[1];
        break;
      }
      if (lines[j].trim().startsWith('ok ') || lines[j].trim().startsWith('not ok ')) break;
    }
    const key = `${loc || 'unknown'} :: ${name}`;
    if (!seen.has(key)) {
      seen.add(key);
      failures.push({ key, location: loc || null, name });
    }
  }

  return {
    label,
    cwd,
    exitCode: res.status ?? -1,
    durationMs: Date.now() - t0,
    stats,
    uniqueFailureCount: failures.length,
    failures,
  };
}

// Run on current candidate first
const cur = runAndParseNpmTest('current_candidate', 'R:/wdcs/xii-closure-precheck');
console.log('CURRENT:', JSON.stringify({ exitCode: cur.exitCode, stats: cur.stats, uniqueFailures: cur.uniqueFailureCount, durationMs: cur.durationMs }));

// Check FINAL worktree commit
const headFinal = spawnSync('git rev-parse HEAD', { cwd: 'R:/wdcs/xii-content-06-final', shell: true, encoding: 'utf8' }).stdout.trim();
const baseDir = 'R:/wdcs/xii-content-06-final';
const base = runAndParseNpmTest('final_baseline', baseDir);
console.log('FINAL_BASE:', JSON.stringify({ head: headFinal, exitCode: base.exitCode, stats: base.stats, uniqueFailures: base.uniqueFailureCount, durationMs: base.durationMs }));

const baseKeys = new Set(base.failures.map((f) => f.key));
const curKeys = new Set(cur.failures.map((f) => f.key));
const common = cur.failures.filter((f) => baseKeys.has(f.key));
const added = cur.failures.filter((f) => !baseKeys.has(f.key));
const removed = base.failures.filter((f) => !curKeys.has(f.key));

const report = {
  auditStage: 'Stage XII-CLOSURE-PRECHECK',
  workPackage: 'WP-CLOSURE-07',
  generatedAt: new Date().toISOString(),
  nodeVersion: process.version,
  finalBaselineWorktreeCommit: headFinal,
  finalProductionBaselineTarget: 'ad852cff1f5484812287fdb584b53ec2625b5772',
  baselineRun: base,
  currentRun: cur,
  comparison: {
    commonFailureCount: common.length,
    addedFailureCount: added.length,
    removedFailureCount: removed.length,
    addedFailures: added,
    removedFailures: removed,
    commonFailures: common,
  },
};

fs.writeFileSync(path.join(OUT_DIR, '07-npm-test-failure-set-comparison.json'), JSON.stringify(report, null, 2));
console.log('DIFF:', JSON.stringify({
  common: common.length,
  added: added.length,
  removed: removed.length,
  addedNames: added.map((a) => a.key),
  removedNames: removed.map((r) => r.key),
}, null, 2));
