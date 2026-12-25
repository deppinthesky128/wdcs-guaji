/**
 * Stage XIII-ECONOMY-RECONCILIATION-01-R2-CLOSURE
 * WP-04: Generate & Verify SHA-256 Manifest for all closure audit artifacts.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'economy-reconciliation-01-r2-closure');

function walkFiles(dir: string, base: string): string[] {
  const out: string[] = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const rel = path.relative(base, full).replace(/\\/g, '/');
    if (ent.isDirectory()) {
      out.push(...walkFiles(full, base));
    } else if (rel !== 'sha256_manifest.json') {
      out.push(rel);
    }
  }
  return out.sort();
}

const files = walkFiles(OUT_DIR, OUT_DIR);
const entries = files.map((rel) => {
  const full = path.join(OUT_DIR, rel);
  const buf = fs.readFileSync(full);
  return {
    path: `docs/audits/volume13/economy-reconciliation-01-r2-closure/${rel}`,
    bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
  };
});

const manifest = {
  stage: 'XIII-ECONOMY-RECONCILIATION-01-R2-CLOSURE',
  generatedAt: new Date().toISOString(),
  artifactCount: entries.length,
  entries,
};

const manifestPath = path.join(OUT_DIR, 'sha256_manifest.json');
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

// Immediately self-verify every entry
let verified = 0;
for (const e of entries) {
  const full = path.join(ROOT, e.path);
  const actual = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
  if (actual !== e.sha256) throw new Error(`SHA-256 mismatch for ${e.path}`);
  verified++;
}

console.log(JSON.stringify({ artifactCount: entries.length, verifiedCount: verified, allVerified: verified === entries.length }, null, 2));
