import fs from 'node:fs';
import path from 'node:path';
const dir = path.resolve('docs/design/volume12/content05/baseline');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const required = ['schemaVersion', 'stage', 'productionCommit', 'sources', 'verificationMethod', 'records', 'limitations'];
let fail = 0;
for (const f of files) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (f === 'audit-progress.json') { console.log('PASS(progress)', f); continue; }
  const missing = required.filter((k) => !(k in j));
  const ok = missing.length === 0 && j.productionCommit === '8c6f3dbfb2fce7630e9c4d106bd7858893512bbb' && j.records && Object.keys(j.records).length > 0;
  if (!ok) fail += 1;
  console.log(ok ? 'PASS' : 'FAIL', f, 'recordsKeys=' + Object.keys(j.records).length, missing.length ? 'missing=' + missing.join(',') : '');
}
console.log('SUMMARY', files.length - 1, 'assets + progress; failures =', fail);
process.exit(fail ? 1 : 0);
