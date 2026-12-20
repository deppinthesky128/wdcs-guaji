import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(process.cwd());
const FROZEN_DIR = path.join(ROOT, 'docs/design/volume13/frozen-01');
const GEN_SCRIPT = path.join(FROZEN_DIR, 'scripts/generate_frozen_01.ts');
const VAL_SCRIPT = path.join(FROZEN_DIR, 'scripts/validate_frozen_01.ts');

function copyDir(src: string, dst: string): void {
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    if (ent.name === 'scripts' || ent.name === 'freeze-validation-result.json') continue;
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isFile()) fs.copyFileSync(s, d);
  }
}

function sha256File(p: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

function mutateJson(dir: string, file: string, mutator: (obj: Record<string, unknown>) => void): void {
  const p = path.join(dir, file);
  const obj = JSON.parse(fs.readFileSync(p, 'utf8'));
  mutator(obj);
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

interface NegCase {
  id: string;
  expectedCode: string;
  mutate: (dir: string) => void;
}

const cases: NegCase[] = [
  { id: 'NC-F01', expectedCode: 'ERR_NC_F01_OFFICIAL_MAP_COUNT', mutate: d => mutateJson(d, 'content-registry.json', o => { (o.officialMaps as unknown[]).splice(30); (o.totals as { officialMaps: number }).officialMaps = 30; }) },
  { id: 'NC-F02', expectedCode: 'ERR_NC_F02_DAO_COUNT', mutate: d => mutateJson(d, 'dao-registry.json', o => { o.daoCount = 12; (o.daos as unknown[]).push({ id: 'DAO-10' }, { id: 'DAO-11' }, { id: 'DAO-12' }); }) },
  { id: 'NC-F03', expectedCode: 'ERR_NC_F03_MISSING_XIII_31_32', mutate: d => mutateJson(d, 'content-registry.json', o => { o.officialMaps = (o.officialMaps as { id: string }[]).map(m => m.id === 'XIII-32' ? { ...m, id: 'XIII-99' } : m); }) },
  { id: 'NC-F04', expectedCode: 'ERR_NC_F04_EARLY_AUTH_TRANSCEND_MARK', mutate: d => mutateJson(d, 'authority-registry.json', o => { (o.transcendMarkPaymentPolicyD03 as { earlyA1ToA4TranscendMarkCost: number }).earlyA1ToA4TranscendMarkCost = 14; }) },
  { id: 'NC-F05', expectedCode: 'ERR_NC_F05_DUPLICATE_UNIFY_CERT_MARK', mutate: d => { const p = path.join(d, 'economic-events-ledger.csv'); fs.appendFileSync(p, 'C_AUTH_UNIFY_CERT,七权归一认证,T12_PRE_Q11,normal,0,0,0,0,0,0,0,14,0,dup\n'); } },
  { id: 'NC-F06', expectedCode: 'ERR_NC_F06_EARLY_Q11_OR_Q12_GRANT', mutate: d => mutateJson(d, 'permission-matrix.json', o => { (o.hardGates as { Q11_precondition: { requiresCAuthUnifyCertBeforeGrant: boolean } }).Q11_precondition.requiresCAuthUnifyCertBeforeGrant = false; }) },
  { id: 'NC-F07', expectedCode: 'ERR_NC_F07_RING_AFFIX_CAP_EXCEEDED', mutate: d => mutateJson(d, 'equipment-registry.json', o => { (o.v13RingPolicy as { maxActiveV13SpecialPrimaryAffixes: number }).maxActiveV13SpecialPrimaryAffixes = 3; }) },
  { id: 'NC-F08', expectedCode: 'ERR_NC_F08_LEGACY_ASCENSION_CAP_EXCEEDED', mutate: d => mutateJson(d, 'legacy-ascension-registry.json', o => { o.maxSimultaneouslyActiveRights = 6; }) },
  { id: 'NC-F09', expectedCode: 'ERR_NC_F09_PERMANENT_REWARD_COUPLED_TO_LOG', mutate: d => mutateJson(d, 'transaction-contracts.json', o => { o.permanentLedgerDecoupledFromTxReplayLog = false; }) },
  { id: 'NC-F10', expectedCode: 'ERR_NC_F10_WORLD_WAREHOUSE_CLAMPED_24H', mutate: d => mutateJson(d, 'world-reconstruction.json', o => { (o.seatPolicyD08 as { worldWarehouseCapSec: number }).worldWarehouseCapSec = 86400; }) },
  { id: 'NC-F11', expectedCode: 'ERR_NC_F11_PRE_T12_WORLD_OUTPUT_LEAK', mutate: d => mutateJson(d, 'realm-progression.json', o => { (o.daoExpPoolContract as { postT12WorldOutputAllowedPreT12: boolean }).postT12WorldOutputAllowedPreT12 = true; }) },
  { id: 'NC-F12', expectedCode: 'ERR_NC_F12_CORE_SYSTEM_UNASSIGNED_IN_DAG', mutate: d => mutateJson(d, 'implementation-dag.json', o => { (o.phases as { systemsOwned: string[] }[]).forEach(p => { p.systemsOwned = p.systemsOwned.filter(s => s !== 'causal_tree'); }); }) },
  { id: 'NC-F13', expectedCode: 'ERR_NC_F13_THEORETICAL_MARKED_RUNTIME_VERIFIED', mutate: d => mutateJson(d, 'boss-registry.json', o => { o.evidenceTier = 'RUNTIME_VERIFIED'; }) },
];

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'xiii-frozen-01-nc-'));
const ncResults: { id: string; expectedCode: string; exitCode: number | null; matchedCode: boolean; pass: boolean }[] = [];

try {
  for (const c of cases) {
    const dir = path.join(tmpRoot, c.id);
    copyDir(FROZEN_DIR, dir);
    c.mutate(dir);
    const r = spawnSync('npx', ['tsx', VAL_SCRIPT, '--target-dir', dir], {
      cwd: ROOT, shell: true, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024,
    });
    const matchedCode = (r.stdout || '').includes(c.expectedCode);
    const pass = r.status !== 0 && matchedCode;
    ncResults.push({ id: c.id, expectedCode: c.expectedCode, exitCode: r.status, matchedCode, pass });
  }

  // Dual-empty-dir determinism proof
  const dirA = path.join(tmpRoot, 'detA');
  const dirB = path.join(tmpRoot, 'detB');
  fs.mkdirSync(dirA, { recursive: true });
  fs.mkdirSync(dirB, { recursive: true });
  const rA = spawnSync('npx', ['tsx', GEN_SCRIPT, '--out-dir', dirA], { cwd: ROOT, shell: true, encoding: 'utf8' });
  const rB = spawnSync('npx', ['tsx', GEN_SCRIPT, '--out-dir', dirB], { cwd: ROOT, shell: true, encoding: 'utf8' });
  if (rA.status !== 0 || rB.status !== 0) throw new Error('Determinism generation failed');

  const filesA = fs.readdirSync(dirA).sort();
  const filesB = fs.readdirSync(dirB).sort();
  let matchedHashes = 0;
  const mismatchedFiles: string[] = [];
  for (const f of filesA) {
    if (sha256File(path.join(dirA, f)) === sha256File(path.join(dirB, f))) matchedHashes++;
    else mismatchedFiles.push(f);
  }
  const determinismPassed = filesA.length === filesB.length && mismatchedFiles.length === 0 && filesA.length === 33;
  const allNcPassed = ncResults.every(x => x.pass);

  console.log(JSON.stringify({
    allControlsPassed: allNcPassed,
    passedControls: ncResults.filter(x => x.pass).length,
    totalControls: ncResults.length,
    determinismPassed,
    determinismFilesMatched: matchedHashes,
    determinismFilesTotal: filesA.length,
    mismatchedFiles,
    controls: ncResults,
  }, null, 2));

  if (!allNcPassed || !determinismPassed) process.exit(1);
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
