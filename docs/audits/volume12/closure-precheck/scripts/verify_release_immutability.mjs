import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

function snapshotHashes() {
  const files = [
    ...walkFiles(path.join(ROOT, 'src')),
    path.join(ROOT, 'package.json'),
    path.join(ROOT, 'tsconfig.json'),
    ...walkFiles(path.join(ROOT, 'docs/design/volume12/content06/frozen')),
    ...walkFiles(path.join(ROOT, 'docs/design/volume12/content06/amendments')),
  ].sort();
  const map = {};
  for (const f of files) {
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    map[rel] = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  }
  return map;
}

function diffSnapshots(before, after) {
  const changed = [];
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const k of keys) {
    if (before[k] !== after[k]) changed.push(k);
  }
  return changed;
}

function runCmd(cmd, timeoutMs = 300000) {
  const t0 = Date.now();
  const res = spawnSync(cmd, {
    cwd: ROOT,
    shell: true,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 40 * 1024 * 1024,
  });
  return {
    cmd,
    exitCode: res.status ?? -1,
    durationMs: Date.now() - t0,
    stdout: res.stdout || '',
    stderr: res.stderr || '',
  };
}

const isQuick = process.argv.includes('--quick');
const beforeAll = snapshotHashes();
const fileCount = Object.keys(beforeAll).length;

const rounds = [];
for (let r = 1; r <= 2; r++) {
  const rBefore = snapshotHashes();
  const ff = runCmd('npx tsx src/game/stage_xii_content_06_final_fix.test.ts', 120000);
  const cl = runCmd('npx tsx --test src/game/stage_xii_closure_precheck.test.ts', 120000);
  // Also run Node test discovery specifically on docs/audits/volume12/closure-precheck/scripts and (on full mode) repo-wide
  const discCmd = isQuick
    ? 'node --test --import tsx docs/audits/volume12/closure-precheck/scripts'
    : 'node --test --import tsx';
  const disc = runCmd(discCmd, 330000);
  const rAfter = snapshotHashes();
  const changed = diffSnapshots(rBefore, rAfter);
  const combined = disc.stdout + '\n' + disc.stderr;
  const mutScriptTriggered = /^[✔✖].*(patch_final_fix_test|fix_closure_test|isolate_memorial_test|run_npm_test_diff)/m.test(combined);
  rounds.push({
    round: r,
    finalFixExit: ff.exitCode,
    closureExit: cl.exitCode,
    discoveryCmd: discCmd,
    discoveryExit: disc.exitCode,
    discoveryDurationMs: disc.durationMs,
    changedFilesCount: changed.length,
    changedFiles: changed,
    mutatingScriptTriggered: mutScriptTriggered,
  });
}

const afterAll = snapshotHashes();
const totalChanged = diffSnapshots(beforeAll, afterAll);

const summary = {
  filesHashed: fileCount,
  totalChangedAcross2Rounds: totalChanged.length,
  changedFiles: totalChanged,
  rounds,
  allInvariantsHeld:
    totalChanged.length === 0 &&
    rounds.every((x) => x.finalFixExit === 0 && x.closureExit === 0 && x.changedFilesCount === 0 && !x.mutatingScriptTriggered),
};

console.log(JSON.stringify(summary, null, 2));
if (!summary.allInvariantsHeld) process.exit(1);

