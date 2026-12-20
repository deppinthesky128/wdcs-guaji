import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs/audits/volume12/closure-precheck');

const suites = [
  { id: 'IMPL-E', file: 'src/game/stage_xii_content_06_impl_e.test.ts' },
  { id: 'IMPL-D', file: 'src/game/stage_xii_content_06_impl_d.test.ts' },
  { id: 'IMPL-C', file: 'src/game/stage_xii_content_06_impl_c.test.ts' },
  { id: 'MATERIAL-ECONOMY-R1', file: 'src/game/stage_xii_content_06_material_economy_r1.test.ts' },
  { id: 'IMPL-B', file: 'src/game/stage_xii_content_06_impl_b.test.ts' },
  { id: 'IMPL-A', file: 'src/game/stage_xii_content_06_impl_a.test.ts' },
  { id: 'IMPL-0', file: 'src/game/stage_xii_content_06_impl_0.test.ts' },
  { id: 'FROZEN-CONFIG-01', file: 'src/game/stage_xii_content_06_frozen_config_01.test.ts' },
];

const suiteReports = [];
for (const s of suites) {
  const t0 = Date.now();
  const res = spawnSync(`npx tsx --test-reporter=tap ${s.file}`, {
    cwd: ROOT,
    shell: true,
    encoding: 'utf8',
    timeout: 180000,
    maxBuffer: 20 * 1024 * 1024,
  });
  const combined = (res.stdout || '') + '\n' + (res.stderr || '');
  const lines = combined.split('\n');
  const notOk = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim();
    if (l.startsWith('not ok ')) {
      const ctx = lines.slice(i, i + 25).join('\n');
      notOk.push({ header: l, context: ctx });
    }
  }
  suiteReports.push({
    id: s.id,
    file: s.file,
    exitCode: res.status ?? -1,
    durationMs: Date.now() - t0,
    passed: res.status === 0,
    notOkCount: notOk.length,
    failures: notOk,
  });
  console.log(`${s.id.padEnd(22)} exit=${res.status} notOk=${notOk.length} ms=${Date.now() - t0}`);
}

fs.writeFileSync(path.join(OUT_DIR, '_raw_8_suites.json'), JSON.stringify(suiteReports, null, 2));

// Full tsc --noEmit
const tscRes = spawnSync('npx tsc --noEmit', {
  cwd: ROOT,
  shell: true,
  encoding: 'utf8',
  timeout: 180000,
  maxBuffer: 20 * 1024 * 1024,
});
const tscLines = ((tscRes.stdout || '') + '\n' + (tscRes.stderr || ''))
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => /error TS\d+/.test(l));

const buckets = {
  productionSrc: [],
  finalFixTest: [],
  implBHistoricalTest: [],
  otherSrcTests: [],
  finalOriginalAuditScripts: [],
  finalFixAuditScripts: [],
  finalFixR1AuditScripts: [],
  other: [],
};

for (const line of tscLines) {
  const norm = line.replace(/\\/g, '/');
  if (norm.startsWith('src/game/stage_xii_content_06_final_fix.test.ts')) {
    buckets.finalFixTest.push(norm);
  } else if (norm.startsWith('src/game/stage_xii_content_06_impl_b.test.ts')) {
    buckets.implBHistoricalTest.push(norm);
  } else if (norm.startsWith('src/') && /\.test\.ts/.test(norm)) {
    buckets.otherSrcTests.push(norm);
  } else if (norm.startsWith('src/')) {
    buckets.productionSrc.push(norm);
  } else if (norm.startsWith('docs/audits/volume12/content06/final/scripts/')) {
    buckets.finalOriginalAuditScripts.push(norm);
  } else if (norm.startsWith('docs/audits/volume12/content06/final-fix/scripts/r1_')) {
    buckets.finalFixR1AuditScripts.push(norm);
  } else if (norm.startsWith('docs/audits/volume12/content06/final-fix/scripts/')) {
    buckets.finalFixAuditScripts.push(norm);
  } else {
    buckets.other.push(norm);
  }
}

fs.writeFileSync(path.join(OUT_DIR, '_raw_tsc_buckets.json'), JSON.stringify({
  exitCode: tscRes.status ?? -1,
  total: tscLines.length,
  counts: Object.fromEntries(Object.entries(buckets).map(([k, v]) => [k, v.length])),
  buckets,
}, null, 2));

console.log('=== TSC COUNTS ===');
console.log(JSON.stringify({
  total: tscLines.length,
  counts: Object.fromEntries(Object.entries(buckets).map(([k, v]) => [k, v.length])),
}, null, 2));
