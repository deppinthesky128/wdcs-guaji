/**
 * Stage XIII-CONTENT-10-R1 (D118):
 * Real Production Dist Browser E2E Verification from un-reconstructed CONTENT-09-R1 save:
 * - Desktop 1440x900 + Mobile 390x844
 * - Starts with all RW01..RW06 at WS0/WL0 and low-resource rare balance (world_heart=4, transcend_mark=8)
 * - Drives real UI clicks:
 *   1. Verifies D124 V13_ORIGIN_RECONSTRUCTION_RESERVE banner & blocks RW04 startup with Chinese recovery guidance
 *   2. Clicks RW01 Start (WS0->WS1), 25x Develop (WS1->WS4, 0 duplicate dao_origin/primal_source), World Boss WB01 (->WS5/WL1)
 *   3. Clicks RW01 Evolve (WL1->WL2) & Passive Slot activation
 *   4. Reloads Chromium and verifies decrypted localStorage + UI persistence
 *   5. Manually confirms Eternal Longevity (E01..E10) -> reloads -> verifies persistence
 *   6. Verifies 6 responsive viewports (0 horizontal overflow, 0 console/page errors)
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import {
  createInitialGameState,
  inspectSaveSlot,
  trySaveGameToStorage,
} from '../src/game/systems/saveSystem';
import {
  buildLegalPostContent09EndState,
  V13_THIRTEEN_LEGACY_STELES,
} from '../src/game/volume13';

const require = createRequire(import.meta.url);
const { chromium } = require('R:\\wdcs\\.pw-runner\\node_modules\\playwright');

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'content-10-r1');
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

function buildUnreconstructedContent09R1SeedStorage(): Record<string, string> {
  const baseV13 = buildLegalPostContent09EndState();
  const minSteles: Record<string, number> = {};
  for (const s of V13_THIRTEEN_LEGACY_STELES) minSteles[s.steleId] = 2;

  const v13: any = {
    ...baseV13,
    currencies: {
      dao_origin: 5000,
      primal_source: 200,
      time_crystal: 60,
      karma_shard: 60,
      void_essence: 200,
      true_self_mark: 40,
      world_heart: 4,
      transcend_mark: 8,
    },
    trueSelfAndSteles: {
      ...baseV13.trueSelfAndSteles,
      steleLevels: minSteles,
    },
    reconstructedWorlds: {
      ...baseV13.reconstructedWorlds,
      worldStartupPaidIds: [],
      worldPaymentLedger: [],
    },
    permanentClaims: {
      ...baseV13.permanentClaims,
      worldFirstReconstruct: [],
    },
    endingsAndAchievements: {
      ...baseV13.endingsAndAchievements,
      highestEnding: 'transcend_all_worlds',
      endingHistory: ['transcend_all_worlds'],
    },
  };

  const now = Date.now();
  const baseHost = createInitialGameState('超脱行者R1', { now });
  const hostState = {
    ...baseHost,
    copper: 200000,
    realmIndex: 29,
    settings: {
      ...baseHost.settings,
      enabledMods: { ...(baseHost.settings?.enabledMods ?? {}), perfect_zhetian: true },
    },
    volume13: v13,
  };

  const mem = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, v); },
    removeItem: (k: string) => { mem.delete(k); },
    clear: () => { mem.clear(); },
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    get length() { return mem.size; },
  };
  const saved = trySaveGameToStorage(hostState as any, { slotId: 'slot_1', now });
  if (!saved.ok) throw new Error(`Seed save failed: ${saved.reason ?? JSON.stringify(saved)}`);
  return Object.fromEntries(mem.entries());
}

function decryptPersistedStorage(dump: Record<string, string>) {
  const mem = new Map<string, string>(Object.entries(dump));
  (globalThis as any).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, v); },
    removeItem: (k: string) => { mem.delete(k); },
    clear: () => { mem.clear(); },
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    get length() { return mem.size; },
  };
  const inspected = inspectSaveSlot('slot_1', Date.now());
  return inspected.status === 'VALID' ? inspected.state ?? null : null;
}

async function seedPageStorage(page: any, url: string, dump: Record<string, string>) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate((entries: Array<[string, string]>) => {
    window.localStorage.clear();
    for (const [k, v] of entries) window.localStorage.setItem(k, v);
  }, Object.entries(dump));
  await page.reload({ waitUntil: 'networkidle' });
}

async function readPageStorageDump(page: any): Promise<Record<string, string>> {
  return page.evaluate(() => {
    const out: Record<string, string> = {};
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k) out[k] = window.localStorage.getItem(k) ?? '';
    }
    return out;
  });
}

function sha256File(p: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

async function dismissDialogs(page: any) {
  for (let i = 0; i < 3; i++) {
    const dlg = page.locator('[role="dialog"]').first();
    if (await dlg.isVisible().catch(() => false)) {
      const btn = dlg.locator('button:visible').first();
      if (await btn.isVisible().catch(() => false)) {
        await btn.click().catch(() => {});
        await page.waitForTimeout(150);
      }
    }
  }
}

async function openV13WorldHub(page: any) {
  const continueBtn = page.locator('button:visible', { hasText: '继续修行' }).first();
  if (await continueBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await continueBtn.click();
    await page.waitForTimeout(350);
  }
  await dismissDialogs(page);
  let v13Nav = page.locator('button:visible', { hasText: /超脱诸世|^超脱$/ }).first();
  if (!(await v13Nav.isVisible({ timeout: 2500 }).catch(() => false))) {
    const moreBtn = page.locator('button:visible', { hasText: /^更多$/ }).first();
    if (await moreBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await moreBtn.click();
      await page.waitForTimeout(250);
      v13Nav = page.locator('button:visible', { hasText: /超脱诸世|^超脱$/ }).first();
    }
  }
  await v13Nav.click();
  await page.waitForTimeout(450);

  const hubTab = page.getByTestId('v13-tab-world_hub');
  await hubTab.waitFor({ state: 'visible', timeout: 8000 });
  await hubTab.click();
  await page.waitForSelector('[data-testid="v13-page-world-hub"]', { timeout: 8000 });
  await page.waitForTimeout(250);
}

async function runProfileFlow(
  browser: any,
  url: string,
  profileName: 'desktop' | 'mobile',
  viewport: { width: number; height: number }
) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const localFailedRequests: string[] = [];
  const externalFontFailedRequests: string[] = [];
  page.on('console', (msg: any) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err: any) => pageErrors.push(String(err)));
  page.on('requestfailed', (req: any) => {
    const reqUrl = String(req.url() ?? '');
    const entry = `${req.method()} ${reqUrl}`;
    if (reqUrl.includes('fonts.googleapis.com') || reqUrl.includes('fonts.gstatic.com')) {
      externalFontFailedRequests.push(entry);
    } else {
      localFailedRequests.push(entry);
    }
  });

  const seed = buildUnreconstructedContent09R1SeedStorage();
  await seedPageStorage(page, url, seed);
  await openV13WorldHub(page);

  const screenshots: { name: string; file: string; sha256: string; bytes: number }[] = [];
  const snap = async (name: string) => {
    const file = `${profileName}-${name}.png`;
    const full = path.join(SHOT_DIR, file);
    await page.screenshot({ path: full, fullPage: true });
    screenshots.push({ name, file, sha256: sha256File(full), bytes: fs.statSync(full).size });
  };

  // 1. Verify initial WS0/WL0 state & D124 reserve banner
  const reserveText = await page.locator('[data-testid="v13-origin-reserve-status"]').innerText();
  const reserveBannerVisible = reserveText.includes('RW06') || reserveText.includes('原初新界') || reserveText.includes('保留');
  await snap('01-initial-ws0-reserve-banner');

  // 2. Click RW04 Start -> MUST be blocked by D124 reserve guard with Chinese guidance
  await page.locator('[data-testid="v13-btn-start-RW04"]').click();
  await page.waitForTimeout(250);
  const bodyAfterRw04Block = await page.locator('body').innerText();
  const rw04BlockedFeedbackShown =
    bodyAfterRw04Block.includes('RW06') &&
    (bodyAfterRw04Block.includes('世界之心') || bodyAfterRw04Block.includes('保留'));
  await snap('02-d124-rw04-blocked-feedback');

  // 3. Click RW01 Start (WS0 -> WS1)
  await page.locator('[data-testid="v13-btn-start-RW01"]').click();
  await page.waitForTimeout(250);
  const dumpAfterStart = await readPageStorageDump(page);
  const stAfterStart = decryptPersistedStorage(dumpAfterStart);
  const rw01StartedOk = Boolean(stAfterStart?.volume13?.reconstructedWorlds?.worldStartupPaidIds?.includes('RW01'));
  const daoAfterStart = stAfterStart?.volume13?.currencies?.dao_origin ?? -1;

  // 4. Click RW01 Develop 25 times (WS1 -> WS4, 0 duplicate dao_origin)
  for (let i = 0; i < 25; i++) {
    await page.locator('[data-testid="v13-btn-develop-RW01"]').click();
    await page.waitForTimeout(40);
  }
  await page.waitForTimeout(200);
  const dumpAfterDev = await readPageStorageDump(page);
  const stAfterDev = decryptPersistedStorage(dumpAfterDev);
  const rw01StageAfterDev = stAfterDev?.volume13?.reconstructedWorlds?.worlds?.RW01?.completionStage ?? null;
  const daoAfterDev = stAfterDev?.volume13?.currencies?.dao_origin ?? -1;
  const zeroDuplicateDevCost = daoAfterStart > 0 && daoAfterDev === daoAfterStart;

  // 5. Click RW01 World Boss WB01 (-> WS5 / WL1)
  await page.locator('[data-testid="v13-btn-boss-RW01"]').click();
  await page.waitForTimeout(300);
  await snap('03-rw01-ws5-wl1-boss-clear');

  // 6. Click RW01 Evolve (WL1 -> WL2) & ensure Passive Slot is active (testing toggle if already active)
  await page.locator('[data-testid="v13-btn-evolve-RW01"]').click();
  await page.waitForTimeout(250);
  const passiveBtn = page.locator('[data-testid="v13-btn-passive-RW01"]');
  const passiveLabelBefore = (await passiveBtn.innerText()).trim();
  if (passiveLabelBefore.includes('移出挂机')) {
    // Already auto-activated on WS5 clear: toggle off then back on to verify real UI toggle
    await passiveBtn.click();
    await page.waitForTimeout(150);
    await passiveBtn.click();
    await page.waitForTimeout(200);
  } else {
    await passiveBtn.click();
    await page.waitForTimeout(250);
  }
  await snap('04-rw01-wl2-and-passive-slot');

  // 7. Reload & verify persistence of RW01 WS5/WL2 + passive slot
  await page.reload({ waitUntil: 'networkidle' });
  await openV13WorldHub(page);
  const dumpAfterReload1 = await readPageStorageDump(page);
  const stAfterReload1 = decryptPersistedStorage(dumpAfterReload1);
  const rw01AfterReload1 = stAfterReload1?.volume13?.reconstructedWorlds?.worlds?.RW01;
  const reload1Persisted =
    rw01AfterReload1?.completionStage === 'WS5' &&
    rw01AfterReload1?.worldEvolutionLevel === 2 &&
    Boolean(stAfterReload1?.volume13?.reconstructedWorlds?.passiveWorldIds?.includes('RW01'));

  // 8. Manually confirm Eternal Longevity -> reload -> verify persistence
  await page.locator('[data-testid="v13-btn-ending-eternal_longevity"]').click();
  await page.waitForTimeout(350);
  await snap('05-eternal-longevity-confirmed');

  await page.reload({ waitUntil: 'networkidle' });
  await openV13WorldHub(page);
  const dumpAfterReload2 = await readPageStorageDump(page);
  const stAfterReload2 = decryptPersistedStorage(dumpAfterReload2);
  const eternalLongevityPersisted =
    stAfterReload2?.volume13?.endingsAndAchievements?.highestEnding === 'eternal_longevity';
  await snap('06-post-reload-eternal-longevity');

  const overflowPx = await page.evaluate(() =>
    Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
  );

  await context.close();
  const passed =
    reserveBannerVisible &&
    rw04BlockedFeedbackShown &&
    rw01StartedOk &&
    rw01StageAfterDev === 'WS4' &&
    zeroDuplicateDevCost &&
    reload1Persisted &&
    eternalLongevityPersisted &&
    consoleErrors.length === 0 &&
    pageErrors.length === 0 &&
    localFailedRequests.length === 0 &&
    overflowPx <= 2;

  return {
    profile: profileName,
    viewport,
    passed,
    reserveBannerVisible,
    rw04BlockedFeedbackShown,
    rw01StartedOk,
    rw01StageAfterDev,
    zeroDuplicateDevCost,
    rw01FinalStage: rw01AfterReload1?.completionStage ?? null,
    rw01FinalWl: rw01AfterReload1?.worldEvolutionLevel ?? 0,
    reload1Persisted,
    eternalLongevityPersisted,
    overflowPx,
    consoleErrorCount: consoleErrors.length,
    pageErrorCount: pageErrors.length,
    failedRequestCount: localFailedRequests.length,
    externalFontFailedRequestCount: externalFontFailedRequests.length,
    consoleErrors,
    pageErrors,
    failedRequests: localFailedRequests,
    externalFontFailedRequests,
    screenshots,
  };
}

async function runResponsiveAudit(browser: any, url: string) {
  const viewports = [
    { name: 'desktop_1920x1080', width: 1920, height: 1080 },
    { name: 'desktop_1440x900', width: 1440, height: 900 },
    { name: 'laptop_1280x720', width: 1280, height: 720 },
    { name: 'tablet_768x1024', width: 768, height: 1024 },
    { name: 'mobile_390x844', width: 390, height: 844 },
    { name: 'mobile_360x800', width: 360, height: 800 },
  ];
  const seed = buildUnreconstructedContent09R1SeedStorage();
  const results = [];
  for (const vp of viewports) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();
    const errs: string[] = [];
    page.on('console', (m: any) => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', (e: any) => errs.push(String(e)));
    await seedPageStorage(page, url, seed);
    await openV13WorldHub(page);
    const overflowPx = await page.evaluate(() =>
      Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
    );
    const shotFile = `viewport-${vp.name}.png`;
    const shotFull = path.join(SHOT_DIR, shotFile);
    await page.screenshot({ path: shotFull, fullPage: true });
    results.push({
      viewport: vp.name,
      width: vp.width,
      height: vp.height,
      overflowPx,
      errorCount: errs.length,
      passed: overflowPx <= 2 && errs.length === 0,
      screenshot: shotFile,
      sha256: sha256File(shotFull),
    });
    await context.close();
  }
  return results;
}

async function main() {
  const { server, url } = await startDistServer();
  const browser = await chromium.launch({ headless: true });
  try {
    const desktop = await runProfileFlow(browser, url, 'desktop', { width: 1440, height: 900 });
    const mobile = await runProfileFlow(browser, url, 'mobile', { width: 390, height: 844 });
    const responsive = await runResponsiveAudit(browser, url);

    const browserResults = {
      stageId: 'XIII-CONTENT-10-R1',
      gate: 'D118',
      generatedAt: new Date().toISOString(),
      sourceBuild: 'dist/',
      startedFromUnreconstructedContent09R1Save: true,
      passed: desktop.passed && mobile.passed && responsive.every((r) => r.passed),
      desktop,
      mobile,
      totalConsoleErrors: desktop.consoleErrorCount + mobile.consoleErrorCount,
      totalPageErrors: desktop.pageErrorCount + mobile.pageErrorCount,
    };

    fs.writeFileSync(
      path.join(OUT_DIR, 'browser-playthrough-results.json'),
      JSON.stringify(browserResults, null, 2)
    );
    fs.writeFileSync(
      path.join(OUT_DIR, 'responsive-layout-audit.json'),
      JSON.stringify({
        stageId: 'XIII-CONTENT-10-R1',
        generatedAt: new Date().toISOString(),
        passed: responsive.every((r) => r.passed),
        viewportsTested: responsive.length,
        maxHorizontalOverflowPx: Math.max(...responsive.map((r) => r.overflowPx)),
        viewports: responsive,
      }, null, 2)
    );
    fs.writeFileSync(
      path.join(OUT_DIR, 'browser-console-and-network-log.json'),
      JSON.stringify({
        stageId: 'XIII-CONTENT-10-R1',
        generatedAt: new Date().toISOString(),
        consoleErrorCount: browserResults.totalConsoleErrors,
        pageErrorCount: browserResults.totalPageErrors,
        failedRequestCount: desktop.failedRequestCount + mobile.failedRequestCount,
        passed: browserResults.totalConsoleErrors === 0 && browserResults.totalPageErrors === 0,
      }, null, 2)
    );
    const allShots = [
      ...desktop.screenshots.map((s) => ({ ...s, group: 'desktop' })),
      ...mobile.screenshots.map((s) => ({ ...s, group: 'mobile' })),
      ...responsive.map((r) => ({ name: r.viewport, file: r.screenshot, sha256: r.sha256, group: 'responsive' })),
    ];
    fs.writeFileSync(
      path.join(OUT_DIR, 'screenshot-manifest.json'),
      JSON.stringify({
        stageId: 'XIII-CONTENT-10-R1',
        generatedAt: new Date().toISOString(),
        count: allShots.length,
        screenshots: allShots,
      }, null, 2)
    );

    console.log(JSON.stringify({
      passed: browserResults.passed,
      desktopPassed: desktop.passed,
      mobilePassed: mobile.passed,
      responsivePassed: responsive.every((r) => r.passed),
      screenshots: allShots.length,
    }, null, 2));
    if (!browserResults.passed) process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
