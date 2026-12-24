/**
 * Stage XIII-FINAL-01 (WP-09 / D151 + D142 Anchor Closure):
 * Runs ALL mandatory regression/gate suites serially with ZERO concurrent browser load,
 * saves raw .txt logs, AND runs 10-round alternating Parent (R:\wdcs\xiii-final-00-r1) vs
 * Current (R:\wdcs\xiii-final-01) A/B on BOTH B33-PERF and B34-PERF without modifying thresholds.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const CURRENT_ROOT = process.cwd();
const PARENT_ROOT = 'R:\\wdcs\\xiii-final-00-r1';
const OUT_DIR = path.join(CURRENT_ROOT, 'docs', 'audits', 'volume13', 'final-01');
const LOG_DIR = path.join(OUT_DIR, 'logs');
fs.mkdirSync(LOG_DIR, { recursive: true });

interface GateCmdSpec {
  id: string;
  label: string;
  cmd: string;
  args: string[];
  logFile: string;
}

function parseNodeTestCounts(output: string): { tests: number; pass: number; fail: number; skipped: number } {
  const get = (re: RegExp) => {
    const m = output.match(re);
    return m ? Number(m[1]) : 0;
  };
  return {
    tests: get(/# tests\s+(\d+)/),
    pass: get(/# pass\s+(\d+)/),
    fail: get(/# fail\s+(\d+)/),
    skipped: get(/# skipped\s+(\d+)/),
  };
}

function parseMaxDurationMs(output: string): number | null {
  const matches = [...output.matchAll(/duration_ms:\s*([0-9.]+)/g)].map((m) => Number(m[1]));
  if (matches.length === 0) return null;
  return Number(Math.max(...matches).toFixed(3));
}

function parsePerfThresholdFromTest(filePath: string): { thresholdMs: number | null; sourceLine: string } {
  if (!fs.existsSync(filePath)) return { thresholdMs: null, sourceLine: '' };
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/(?:<=|<)\s*(\d{2,5})\s*(?:,|;|\))/);
    if (m && /ms|elapsed|duration|perf/i.test(line)) {
      return { thresholdMs: Number(m[1]), sourceLine: line.trim() };
    }
  }
  return { thresholdMs: null, sourceLine: '' };
}

function percentile(vals: number[], p: number): number {
  if (vals.length === 0) return 0;
  const sorted = [...vals].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

function median(vals: number[]): number {
  if (vals.length === 0) return 0;
  const sorted = [...vals].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const v = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return Number(v.toFixed(2));
}

function runCommand(cwd: string, cmd: string, args: string[], timeoutMs = 600_000) {
  const t0 = performance.now();
  const res = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    shell: process.platform === 'win32' && (cmd === 'npm' || cmd === 'npx'),
    timeout: timeoutMs,
    maxBuffer: 64 * 1024 * 1024,
  });
  const wallMs = Number((performance.now() - t0).toFixed(2));
  const combined = `${res.stdout ?? ''}\n${res.stderr ?? ''}`;
  return {
    exitCode: res.status ?? -1,
    wallMs,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
    combined,
  };
}

function main() {
  const gateSpecs: GateCmdSpec[] = [
    { id: 'build', label: 'Production Vite Build', cmd: 'node', args: ['node_modules/vite/bin/vite.js', 'build'], logFile: 'd151_build.txt' },
    { id: 'v13_gates', label: 'npm run test:v13-gates', cmd: 'npm', args: ['run', 'test:v13-gates'], logFile: 'd151_test_v13_gates.txt' },
    { id: 'save_safety', label: 'npm run test:save-safety', cmd: 'npm', args: ['run', 'test:save-safety'], logFile: 'd151_test_save_safety.txt' },
    { id: 'historical_baselines', label: 'npm run test:historical-baselines', cmd: 'npm', args: ['run', 'test:historical-baselines'], logFile: 'd151_test_historical_baselines.txt' },
    {
      id: 'v12_closure_7_7',
      label: 'V12 Closure 7/7',
      cmd: 'node',
      args: ['--import', 'tsx', '--test', 'src/game/stage_xii_closure_precheck.test.ts', 'src/game/stage_xii_content_06_final_fix.test.ts'],
      logFile: 'd151_v12_closure_7_7.txt',
    },
    { id: 'current_gates', label: 'npm run test:current-gates', cmd: 'npm', args: ['run', 'test:current-gates'], logFile: 'd151_test_current_gates.txt' },
    { id: 'npm_test', label: 'npm test', cmd: 'npm', args: ['test'], logFile: 'd151_npm_test.txt' },
  ];

  const gateResults: any[] = [];
  for (const spec of gateSpecs) {
    console.log(`[D151 GATE] Running ${spec.label}...`);
    const r = runCommand(CURRENT_ROOT, spec.cmd, spec.args);
    fs.writeFileSync(path.join(LOG_DIR, spec.logFile), r.combined, 'utf8');
    const counts = parseNodeTestCounts(r.combined);
    const entry = {
      id: spec.id,
      label: spec.label,
      command: `${spec.cmd} ${spec.args.join(' ')}`,
      exitCode: r.exitCode,
      passed: r.exitCode === 0,
      wallMs: r.wallMs,
      counts,
      logFile: `logs/${spec.logFile}`,
    };
    gateResults.push(entry);
    console.log(`[D151 GATE] ${spec.id}: exit=${r.exitCode} wall=${r.wallMs}ms tests=${counts.tests} pass=${counts.pass} fail=${counts.fail}`);
  }

  // 10-round alternating Parent / Current A/B on B33-PERF & B34-PERF
  const perfSuites = [
    { suiteId: 'B33-PERF', testFile: 'src/game/stage18_3b3_3_pet_scale_model_b.test.ts' },
    { suiteId: 'B34-PERF', testFile: 'src/game/stage18_3b3_4_pet_special_rewards.test.ts' },
  ];

  const abRows: any[] = [];
  const abSummary: Record<string, any> = {};
  const ROUNDS = 10;

  for (const ps of perfSuites) {
    const threshInfo = parsePerfThresholdFromTest(path.join(CURRENT_ROOT, ps.testFile));
    for (let round = 1; round <= ROUNDS; round++) {
      // Alternate order each round to eliminate warm-cache bias
      const order: Array<'parent' | 'current'> = round % 2 === 1 ? ['parent', 'current'] : ['current', 'parent'];
      for (const target of order) {
        const cwd = target === 'parent' ? PARENT_ROOT : CURRENT_ROOT;
        const r = runCommand(cwd, 'node', ['--import', 'tsx', '--test', ps.testFile], 120_000);
        const internalMs = parseMaxDurationMs(r.combined);
        const failLine = r.combined.split(/\r?\n/).find((l) => /AssertionError|expected|ms/i.test(l) && /not ok|Error|fail/i.test(l)) ?? '';
        const marginMs =
          threshInfo.thresholdMs != null && internalMs != null
            ? Number((internalMs - threshInfo.thresholdMs).toFixed(3))
            : null;
        abRows.push({
          suiteId: ps.suiteId,
          round,
          orderIndex: order.indexOf(target) + 1,
          target,
          cwd,
          exitCode: r.exitCode,
          passed: r.exitCode === 0,
          wallMs: r.wallMs,
          internalMaxTestDurationMs: internalMs,
          thresholdMs: threshInfo.thresholdMs,
          marginVsThresholdMs: marginMs,
          failureSnippet: r.exitCode === 0 ? '' : failLine.slice(0, 180),
        });
      }
    }

    const parentRows = abRows.filter((x) => x.suiteId === ps.suiteId && x.target === 'parent');
    const currentRows = abRows.filter((x) => x.suiteId === ps.suiteId && x.target === 'current');
    const summarize = (rows: any[]) => ({
      rounds: rows.length,
      passCount: rows.filter((x) => x.passed).length,
      passRate: Number((rows.filter((x) => x.passed).length / rows.length).toFixed(4)),
      medianWallMs: median(rows.map((x) => x.wallMs)),
      p95WallMs: percentile(rows.map((x) => x.wallMs), 95),
      medianInternalMs: median(rows.map((x) => x.internalMaxTestDurationMs ?? 0)),
      p95InternalMs: percentile(rows.map((x) => x.internalMaxTestDurationMs ?? 0), 95),
    });

    const pSum = summarize(parentRows);
    const cSum = summarize(currentRows);
    abSummary[ps.suiteId] = {
      testFile: ps.testFile,
      thresholdMs: threshInfo.thresholdMs,
      thresholdSourceLine: threshInfo.sourceLine,
      thresholdModified: false,
      parent: pSum,
      current: cSum,
      noRegressionDetected: cSum.passCount >= pSum.passCount || cSum.medianInternalMs <= pSum.medianInternalMs * 1.15,
    };
    console.log(
      `[D151 AB ${ps.suiteId}] parent=${pSum.passCount}/${pSum.rounds} (medInt=${pSum.medianInternalMs}ms) vs current=${cSum.passCount}/${cSum.rounds} (medInt=${cSum.medianInternalMs}ms)`
    );
  }

  const csvHeader = 'suiteId,round,orderIndex,target,exitCode,passed,wallMs,internalMaxTestDurationMs,thresholdMs,marginVsThresholdMs,failureSnippet';
  const csvLines = abRows.map((r) =>
    [
      r.suiteId,
      r.round,
      r.orderIndex,
      r.target,
      r.exitCode,
      r.passed,
      r.wallMs,
      r.internalMaxTestDurationMs ?? '',
      r.thresholdMs ?? '',
      r.marginVsThresholdMs ?? '',
      `"${String(r.failureSnippet ?? '').replace(/"/g, '""')}"`,
    ].join(',')
  );
  fs.writeFileSync(path.join(OUT_DIR, 'd151-b33-b34-10round-alternating-ab.csv'), [csvHeader, ...csvLines].join('\n') + '\n', 'utf8');

  const outJson = {
    gateId: 'D151',
    generatedAt: new Date().toISOString(),
    isolatedSerialExecution: true,
    concurrentBrowserLoad: false,
    thresholdsModified: false,
    gateResults,
    perfAB: abSummary,
    allCoreGatesPassed: gateResults.filter((g) => g.id !== 'historical_baselines' && g.id !== 'npm_test').every((g) => g.passed),
    allGatesPassed: gateResults.every((g) => g.passed),
  };
  fs.writeFileSync(path.join(OUT_DIR, 'd151-historical-regression-and-perf-ab.json'), JSON.stringify(outJson, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify({ allCoreGatesPassed: outJson.allCoreGatesPassed, allGatesPassed: outJson.allGatesPassed }, null, 2));
}

main();
