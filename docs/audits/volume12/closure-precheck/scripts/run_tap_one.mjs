import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.join(process.cwd(), 'docs/audits/volume12/closure-precheck');

function runTap(label, cwd) {
  const t0 = Date.now();
  const res = spawnSync('node --test --import tsx --test-reporter=tap', {
    cwd,
    shell: true,
    encoding: 'utf8',
    timeout: 330000,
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

const which = process.argv[2] || 'baseline';
const targetDir = which === 'current' ? 'R:/wdcs/xii-closure-precheck' : 'R:/wdcs/xii-content-06-final';
const result = runTap(which, targetDir);
fs.writeFileSync(path.join(OUT_DIR, `_tap_${which}.json`), JSON.stringify(result, null, 2));
console.log(which.toUpperCase(), JSON.stringify({
  exitCode: result.exitCode,
  stats: result.stats,
  uniqueFailureCount: result.uniqueFailureCount,
  durationMs: result.durationMs,
}));
