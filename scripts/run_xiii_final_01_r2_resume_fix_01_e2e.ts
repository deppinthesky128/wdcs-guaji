/**
 * Stage XIII-FINAL-01-R2-RESUME-FIX-01 (WP-07):
 * Real Playwright Desktop (1440x900) & Mobile (390x844) + 6-Viewport Browser E2E Verification
 * covering D215 real UI Dao Trial click (DT01 -> clearedDaoTrials + D9 unlock + reload persistence),
 * D216-B real UI Dao upgrade atomic copper deduction, and zero console/page errors.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import {
  exportEncryptedSave,
  importEncryptedSave,
  inspectSaveSlot,
  trySaveGameToStorage,
} from '../src/game/systems/saveSystem';
import { createDefaultVolume13State } from '../src/game/volume13/index';

const require = createRequire(import.meta.url);
const { chromium } = require('R:\\wdcs\\.pw-runner\\node_modules\\playwright');

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'final-01-r2-resume-fix-01');
const SHOT_DIR = path.join(OUT_DIR, 'screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};

function startDistServer(): Promise<{ server: http.Server; url: string }> {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanPath = (req.url || '/').split('?')[0];
      let filePath = path.join(DIST_DIR, cleanPath === '/' ? 'index.html' : cleanPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as { port: number };
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function prepareRichDaoTrialStorage(nowMs: number): Record<string, string> {
  const baseRaw = fs
    .readFileSync(
      path.join(ROOT, 'docs/audits/volume13/final-01-r1/checkpoints/d157_desktop_continuous_six_world_final_wdcs1.txt'),
      'utf8'
    )
    .trim();
  const imported: any = importEncryptedSave(baseRaw, nowMs);
  if (!imported.ok || !imported.state) {
    throw new Error(`WDCS1 import failed: ${imported.reason}`);
  }
  const gs = imported.state;
  const v13 = gs.volume13 ?? createDefaultVolume13State();
  v13.unlocked = true;
  v13.transcendenceTier = 'T10';
  v13.authorityTier = 'Q10';
  v13.daosAndFusions.daoLevels['DAO-01'] = 8;
  v13.daosAndFusions.clearedDaoTrials = [];
  // Ensure player has sufficient combat power & currencies for DT01 + D9 upgrade
  v13.currencies.dao_origin = 500_000;
  v13.currencies.primal_source = 500_000;
  v13.currencies.time_crystal = 500_000;
  v13.currencies.karma_shard = 500_000;
  v13.currencies.void_essence = 500_000;
  v13.currencies.true_self_mark = 500_000;
  v13.currencies.world_heart = 500_000;
  v13.currencies.transcend_mark = 100;
  gs.copper = 50_000_000;
  // Remove any historical DT01 bossFirstClear claim so DT01 is genuinely fresh
  if (v13.claimLedger?.claims) {
    delete v13.claimLedger.claims['bossFirstClear:DT01'];
  }
  gs.volume13 = v13;

  const mem = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, v); },
    removeItem: (k: string) => { mem.delete(k); },
    clear: () => mem.clear(),
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    get length() { return mem.size; },
  };
  const saved = trySaveGameToStorage(gs, { slotId: 'slot_1', now: nowMs });
  if (!saved.ok) throw new Error(`trySaveGameToStorage failed: ${saved.reason}`);
  const out: Record<string, string> = {};
  for (const [k, v] of mem.entries()) out[k] = v;
  return out;
}

function decryptSlot1(storage: Record<string, string>, nowMs: number): any {
  const mem = new Map<string, string>(Object.entries(storage));
  (globalThis as any).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, v); },
    removeItem: (k: string) => { mem.delete(k); },
    clear: () => mem.clear(),
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    get length() { return mem.size; },
  };
  const info = inspectSaveSlot('slot_1', nowMs);
  if (!info.state) throw new Error('decryptSlot1 failed: slot_1 empty or invalid');
  return info.state;
}

async function openV13(browser: any, url: string, viewport: { width: number; height: number }, storage: Record<string, string>, consoleErrors: string[], pageErrors: string[]) {
  const context = await browser.newContext({ viewport });
  await context.addInitScript((entries: Record<string, string>) => {
    if (!window.sessionStorage.getItem('__fix01_seeded')) {
      window.localStorage.clear();
      for (const [k, v] of Object.entries(entries)) {
        window.localStorage.setItem(k, v);
      }
      window.sessionStorage.setItem('__fix01_seeded', '1');
    }
  }, storage);
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('console', (msg: any) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err: any) => {
    pageErrors.push(String(err));
  });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(350);
  const continueBtn = page.locator('button:visible', { hasText: '继续修行' }).first();
  if (await continueBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await continueBtn.click();
    await page.waitForTimeout(300);
  }
  for (let i = 0; i < 3; i++) {
    const dlg = page.locator('[role="dialog"]').first();
    if (await dlg.isVisible().catch(() => false)) {
      const btn = dlg.locator('button:visible').first();
      if (await btn.isVisible().catch(() => false)) {
        await btn.click().catch(() => {});
        await page.waitForTimeout(120);
      }
    }
  }
  let v13Nav = page.locator('button:visible', { hasText: /超脱诸世|^超脱$/ }).first();
  if (!(await v13Nav.isVisible({ timeout: 2500 }).catch(() => false))) {
    const moreBtn = page.locator('button:visible', { hasText: /^更多$/ }).first();
    if (await moreBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await moreBtn.click();
      await page.waitForTimeout(200);
    }
    v13Nav = page.locator('button:visible', { hasText: /超脱诸世|^超脱$/ }).first();
  }
  await v13Nav.waitFor({ state: 'visible', timeout: 10000 });
  await v13Nav.click();
  await page.waitForTimeout(250);
  await page.locator('[data-testid="volume13-root"]').waitFor({ state: 'visible', timeout: 10000 });
  return { context, page };
}

async function readStorage(page: any): Promise<Record<string, string>> {
  return page.evaluate(() => {
    const out: Record<string, string> = {};
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k) out[k] = window.localStorage.getItem(k) ?? '';
    }
    return out;
  });
}

async function runDaoTrialProfile(browser: any, url: string, label: string, viewport: { width: number; height: number }, consoleErrors: string[], pageErrors: string[]) {
  const nowMs = Math.max(Date.now(), 1_798_700_000_000);
  const storage = prepareRichDaoTrialStorage(nowMs);
  const { context, page } = await openV13(browser, url, viewport, storage, consoleErrors, pageErrors);

  // Switch to dao_hall tab
  await page.locator('[data-testid="v13-tab-dao_hall"]').click();
  await page.locator('[data-testid="v13-page-dao-hall"]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('[data-testid="v13-dao-trials-grid"]').waitFor({ state: 'visible', timeout: 5000 });

  const beforeGs = decryptSlot1(await readStorage(page), nowMs + 100);
  const daoOriginBefore = beforeGs.volume13.currencies.dao_origin;
  const transcendBefore = beforeGs.volume13.currencies.transcend_mark;
  const copperBefore = beforeGs.copper;

  // 1. Click DT01 Dao Trial button
  await page.locator('[data-testid="v13-btn-dao-trial-DAO-01"]').click();
  await page.waitForTimeout(350);

  const afterFirstGs = decryptSlot1(await readStorage(page), nowMs + 200);
  const clearedAfterFirst: string[] = afterFirstGs.volume13.daosAndFusions.clearedDaoTrials ?? [];
  const dt01Cleared = clearedAfterFirst.includes('DAO-01');
  const firstDaoOriginDelta = afterFirstGs.volume13.currencies.dao_origin - daoOriginBefore;
  const firstTranscendDelta = afterFirstGs.volume13.currencies.transcend_mark - transcendBefore;

  // 2. Click DT01 again (repeat clear: +120 dao_origin, +0 transcend_mark)
  await page.locator('[data-testid="v13-btn-dao-trial-DAO-01"]').click();
  await page.waitForTimeout(350);
  const afterRepeatGs = decryptSlot1(await readStorage(page), nowMs + 300);
  const repeatDaoOriginDelta = afterRepeatGs.volume13.currencies.dao_origin - afterFirstGs.volume13.currencies.dao_origin;
  const repeatTranscendDelta = afterRepeatGs.volume13.currencies.transcend_mark - afterFirstGs.volume13.currencies.transcend_mark;

  // 3. Click DAO-01 upgrade (D8 -> D9) and verify D9 unlocked + copper deducted atomically
  await page.locator('[data-testid="v13-btn-ch4-dao-DAO-01"]').click();
  await page.waitForTimeout(350);
  const afterD9Gs = decryptSlot1(await readStorage(page), nowMs + 400);
  const dao01LevelAfter = afterD9Gs.volume13.daosAndFusions.daoLevels['DAO-01'];
  const copperDeductedForD9 = copperBefore - afterD9Gs.copper;

  await page.screenshot({ path: path.join(SHOT_DIR, `${label}_dao_hall_after_dt01_d9.png`), fullPage: false });

  // 4. Reload page and verify persistence
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);
  const afterReloadGs = decryptSlot1(await readStorage(page), nowMs + 500);
  const persistedDt01 = (afterReloadGs.volume13.daosAndFusions.clearedDaoTrials ?? []).includes('DAO-01');
  const persistedD9 = afterReloadGs.volume13.daosAndFusions.daoLevels['DAO-01'] === 9;

  await context.close();
  return {
    label,
    viewport,
    dt01Cleared,
    firstDaoOriginDelta,
    firstTranscendDelta,
    repeatDaoOriginDelta,
    repeatTranscendDelta,
    dao01LevelAfter,
    copperDeductedForD9,
    persistedDt01,
    persistedD9,
    passed:
      dt01Cleared &&
      firstDaoOriginDelta === 360 &&
      firstTranscendDelta === 1 &&
      repeatDaoOriginDelta === 120 &&
      repeatTranscendDelta === 0 &&
      dao01LevelAfter === 9 &&
      copperDeductedForD9 > 0 &&
      persistedDt01 &&
      persistedD9,
  };
}

async function main() {
  const { server, url } = await startDistServer();
  const browser = await chromium.launch({ headless: true });
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  try {
    const desktop = await runDaoTrialProfile(browser, url, 'desktop_1440x900', { width: 1440, height: 900 }, consoleErrors, pageErrors);
    const mobile = await runDaoTrialProfile(browser, url, 'mobile_390x844', { width: 390, height: 844 }, consoleErrors, pageErrors);

    const viewports = [
      { name: 'desktop_1440x900', width: 1440, height: 900 },
      { name: 'desktop_1280x720', width: 1280, height: 720 },
      { name: 'tablet_1024x768', width: 1024, height: 768 },
      { name: 'tablet_768x1024', width: 768, height: 1024 },
      { name: 'mobile_412x915', width: 412, height: 915 },
      { name: 'mobile_390x844', width: 390, height: 844 },
    ];
    const vpStorage = prepareRichDaoTrialStorage(Math.max(Date.now(), 1_798_700_000_000));
    const sixViewportResults: any[] = [];
    for (const vp of viewports) {
      const { context, page } = await openV13(browser, url, { width: vp.width, height: vp.height }, vpStorage, consoleErrors, pageErrors);
      await page.locator('[data-testid="v13-tab-dao_hall"]').click();
      await page.locator('[data-testid="v13-dao-trials-grid"]').waitFor({ state: 'visible', timeout: 5000 });
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        overflowPx: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
        daoTrialsVisible: Boolean(document.querySelector('[data-testid="v13-dao-trials-grid"]')),
        daoTrialBtnCount: document.querySelectorAll('[data-testid^="v13-btn-dao-trial-DAO-"]').length,
      }));
      await page.screenshot({ path: path.join(SHOT_DIR, `vp_${vp.name}_dao_hall.png`), fullPage: false });
      await context.close();
      sixViewportResults.push({
        viewport: vp.name,
        width: vp.width,
        height: vp.height,
        ...metrics,
        passed: metrics.overflowPx === 0 && metrics.daoTrialsVisible && metrics.daoTrialBtnCount === 9,
      });
    }

    const report = {
      stage: 'XIII-FINAL-01-R2-RESUME-FIX-01',
      gate: 'WP-07_PLAYWRIGHT_E2E',
      desktop,
      mobile,
      sixViewportResults,
      consoleErrorCount: consoleErrors.length,
      pageErrorCount: pageErrors.length,
      consoleErrors,
      pageErrors,
      allPassed:
        desktop.passed &&
        mobile.passed &&
        sixViewportResults.every((r) => r.passed) &&
        consoleErrors.length === 0 &&
        pageErrors.length === 0,
    };

    fs.writeFileSync(
      path.join(OUT_DIR, 'wp07_playwright_desktop_mobile_6vp.json'),
      JSON.stringify(report, null, 2) + '\n',
      'utf8'
    );
    console.log(
      `[FIX-01 E2E] desktop=${desktop.passed} mobile=${mobile.passed} 6vp=${sixViewportResults.filter((r) => r.passed).length}/6 consoleErr=${consoleErrors.length} pageErr=${pageErrors.length}`
    );
    if (!report.allPassed) {
      console.error(JSON.stringify(report, null, 2));
      process.exit(1);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
