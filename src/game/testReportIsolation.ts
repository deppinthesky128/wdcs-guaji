import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Read-only historical Stage 18.3 report directory (`docs/reports`).
 * Tests MUST NEVER write or overwrite files under this directory.
 */
export const HISTORICAL_REPORT_DIR = path.resolve(__dirname, '../../docs/reports');

const TEMP_DIR_PREFIX = 'wdcs-test-';

/**
 * Creates a dedicated temporary directory under `os.tmpdir()` for a single test suite's
 * runtime CSV / diagnostic artifacts so `docs/reports/` historical assets are never mutated
 * and parallel test workers never contend on shared output paths.
 */
export function createIsolatedReportDir(suiteTag: string): string {
  const safeTag = suiteTag.replace(/[^a-zA-Z0-9_-]/g, '_');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `${TEMP_DIR_PREFIX}${safeTag}-`));
  const resolved = path.resolve(dir);
  const resolvedTmp = path.resolve(os.tmpdir());
  if (
    !resolved.startsWith(resolvedTmp + path.sep) ||
    resolved.startsWith(HISTORICAL_REPORT_DIR)
  ) {
    throw new Error(`Unsafe isolated report directory rejected: ${resolved}`);
  }
  return resolved;
}

/**
 * Safely deletes ONLY an isolated temporary report directory created by `createIsolatedReportDir`.
 * Strictly refuses to delete anything outside `os.tmpdir()` or inside `docs/reports/`.
 */
export function cleanupIsolatedReportDir(dir: string): void {
  if (!dir) return;
  const resolved = path.resolve(dir);
  const resolvedTmp = path.resolve(os.tmpdir());
  const base = path.basename(resolved);
  if (
    !resolved.startsWith(resolvedTmp + path.sep) ||
    !base.startsWith(TEMP_DIR_PREFIX) ||
    resolved.startsWith(HISTORICAL_REPORT_DIR)
  ) {
    throw new Error(`Refusing to remove non-isolated directory: ${resolved}`);
  }
  fs.rmSync(resolved, { recursive: true, force: true });
}

/**
 * Reads an immutable historical CSV from `docs/reports/`.
 * Optionally falls back read-only to `git show HEAD:...` when an audit explicitly requires
 * the committed Stage 18.3 baseline row count while working tree CSVs remain frozen on disk.
 */
export function readHistoricalCsvReadOnly(
  filename: string,
  options?: { preferCommittedHeadIfPreDirty?: boolean }
): string {
  const fullPath = path.resolve(HISTORICAL_REPORT_DIR, filename);
  if (!fullPath.startsWith(HISTORICAL_REPORT_DIR + path.sep)) {
    throw new Error(`Invalid historical CSV path: ${filename}`);
  }
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing historical CSV: ${fullPath}`);
  }
  if (options?.preferCommittedHeadIfPreDirty) {
    try {
      const repoRoot = path.resolve(__dirname, '../..');
      const status = execFileSync(
        'git',
        ['status', '--porcelain', '--', `docs/reports/${filename}`],
        { cwd: repoRoot, encoding: 'utf8' }
      ).trim();
      if (status.length > 0) {
        const committed = execFileSync(
          'git',
          ['show', `HEAD:docs/reports/${filename}`],
          { cwd: repoRoot, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }
        );
        if (committed.trim().length > 0) {
          return committed;
        }
      }
    } catch {
      // Fallback safely to on-disk historical CSV when git metadata is unavailable
    }
  }
  return fs.readFileSync(fullPath, 'utf8');
}
