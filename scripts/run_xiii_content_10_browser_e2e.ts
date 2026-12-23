/**
 * Stage XIII-CONTENT-10 (WP-21):
 * Real Production Dist Browser E2E Verification:
 * - Desktop 1440x900 + Mobile 390x844
 * - 6 Reconstructed Worlds Hub UI (RW01..RW06, passive slots, warehouse claim, E01..E10 checklist)
 * - Manual-only Eternal Longevity confirmation + Reload persistence (UI + decrypted localStorage)
 * - 6 Responsive Viewports (0 horizontal overflow, 0 console/page errors)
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
  runCh10ThreeIndependentPlaythroughRoutes,
  setPassiveYieldWorldSlots,
  settlePassiveReconstructedWorlds,
  V13_SIX_RECONSTRUCTED_WORLDS,
} from '../src/game/volume13';

const require = createRequire(import.meta.url);
const { chromium } = require('R:\\wdcs\\.pw-runner\\node_modules\\playwright');

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'content-10');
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

function buildCh10PreEndingSeedStorage(seedTag: string): Record<string, string> {
  const routes = runCh10ThreeIndependentPlaythroughRoutes();
  const routeCState = routes.routeC.finalState;
  const nowBase = Date.now() - 24 * 3600 * 1000;
  // Revert only eternal_longevity selection so the real user must manually confirm it in Chromium UI
  const ea: any = routeCState.endingsAndAchievements;
  let v13: any = {
    ...routeCState,
    endingsAndAchievements: {
      ...ea,
      highestEnding: 'transcend_all_worlds',
      unlockedEndings: (ea.unlockedEndings ?? []).filter((e: string) => e !== 'eternal_longevity'),
      selectedEndings: (ea.selectedEndings ?? []).filter((e: string) => e !== 'eternal_longevity'),
      endingHistory: (ea.endingHistory ?? []).filter((h: any) => h !== 'eternal_longevity' && h?.endingId !== 'eternal_longevity'),
      hubXiii32Tier: 'TRANSCENDENT_CORE',
    },
  };

  const slotRes = setPassiveYieldWorldSlots(v13, ['RW01', 'RW02', 'RW03'], {
    nowMs: nowBase + 1000,
    txId: `b_passive_${seedTag}`,
  });
  if (slotRes.ok) v13 = slotRes.state;
  const settleRes = settlePassiveReconstructedWorlds(v13, nowBase + 1000 + 12 * 3600 * 1000, {
    txId: `b_settle_12h_${seedTag}`,
  });
  if (settleRes.ok) v13 = settleRes.state;

  const base = createInitialGameState('超脱行者', { now: Date.now() });
  const hostState = {
    ...base,
    realmIndex: 29,
    settings: {
      ...base.settings,
      enabledMods: { ...(base.settings?.enabledMods ?? {}), perfect_zhetian: true },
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
  const saved = trySaveGameToStorage(hostState as any, { slotId: 'slot_1', now: Date.now() });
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
    }
    v13Nav = page.locator('button:visible', { hasText: /超脱诸世|^超脱$/ }).first();
  }
  if (await v13Nav.isVisible({ timeout: 5000 }).catch(() => false)) {
    await v13Nav.click();
    await page.waitForTimeout(300);
  }
  const hubTab = page.getByTestId('v13-tab-world_hub');
  if (!(await hubTab.isVisible({ timeout: 5000 }).catch(() => false))) {
    const btns = await page.locator('button:visible').allInnerTexts().catch(() => []);
    throw new Error(`v13-tab-world_hub not visible. Visible buttons: ${JSON.stringify(btns.slice(0, 30))}`);
  }
  await hubTab.click();
  await page.waitForTimeout(250);
  const panel = page.getByTestId('v13-page-world-hub');
  await panel.waitFor({ state: 'visible', timeout: 10000 });
  return panel;
}

async function checkOverflow(page: any): Promise<{ scrollWidth: number; clientWidth: number; horizontalOverflow: boolean }> {
  return page.evaluate(() => {
    const scrollWidth = document.documentElement.scrollWidth;
    const clientWidth = document.documentElement.clientWidth;
    return { scrollWidth, clientWidth, horizontalOverflow: scrollWidth > clientWidth + 2 };
  });
}

async function main() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    throw new Error('dist/index.html missing — run npm run build first');
  }
  const { server, url } = await startDistServer();
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const networkFailures: Array<{ url: string; status: number }> = [];
  const screenshots: Array<{ file: string; label: string; viewport: string; sha256: string; bytes: number }> = [];

  const recordShot = async (page: any, filename: string, label: string, viewport: string) => {
    const fullPath = path.join(SHOT_DIR, filename);
    await page.screenshot({ path: fullPath, fullPage: true });
    screenshots.push({
      file: `screenshots/${filename}`,
      label,
      viewport,
      sha256: sha256File(fullPath),
      bytes: fs.statSync(fullPath).size,
    });
  };

  const attachListeners = (page: any) => {
    page.on('console', (msg: any) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err: any) => {
      pageErrors.push(String(err));
    });
    page.on('response', (res: any) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) {
        networkFailures.push({ url: res.url(), status: res.status() });
      }
    });
  };

  const browser = await chromium.launch({ headless: true });
  try {
    const runDeviceFlow = async (deviceLabel: 'desktop' | 'mobile', width: number, height: number) => {
      const ctx = await browser.newContext({ viewport: { width, height } });
      const page = await ctx.newPage();
      attachListeners(page);
      const seedDump = buildCh10PreEndingSeedStorage(deviceLabel);
      await seedPageStorage(page, url, seedDump);
      const panel = await openV13WorldHub(page);

      // Verify all 6 world cards visible
      const visibleWorldCards: string[] = [];
      for (const w of V13_SIX_RECONSTRUCTED_WORLDS) {
        const vis = await page.getByTestId(`v13-world-card-${w.worldId}`).isVisible().catch(() => false);
        if (vis) visibleWorldCards.push(w.worldId);
      }

      // Verify E01-E10 checklist visible and all 10 satisfied
      const checklistText = await page.getByTestId('v13-eternal-longevity-checklist').innerText();
      const allTenChecksSatisfied = Array.from({ length: 10 }, (_, i) => `✓ E${String(i + 1).padStart(2, '0')}`).every((tok) =>
        checklistText.includes(tok)
      );

      // Verify eternal_longevity NOT auto-selected before manual click
      const panelBefore = await panel.innerText();
      const notAutoSelectedBeforeClick =
        panelBefore.includes('最高结局：transcend_all_worlds') && !panelBefore.includes('最高结局：eternal_longevity');

      await recordShot(page, `${deviceLabel}-world-hub-before-ending.png`, `${deviceLabel} World Hub before manual ending`, `${width}x${height}`);

      // Claim pending warehouse output via real UI click
      const claimBtn = page.getByTestId('v13-btn-claim-warehouse');
      await claimBtn.scrollIntoViewIfNeeded();
      await claimBtn.click();
      await page.waitForTimeout(250);

      // Click manual Eternal Longevity confirmation button
      const endingBtn = page.getByTestId('v13-btn-ending-eternal_longevity');
      await endingBtn.scrollIntoViewIfNeeded();
      const endingBtnEnabled = await endingBtn.isEnabled();
      await endingBtn.click();
      await page.waitForTimeout(350);

      const panelAfter = await panel.innerText();
      const uiShowsEternalLongevity = panelAfter.includes('最高结局：eternal_longevity');
      await recordShot(page, `${deviceLabel}-world-hub-after-ending.png`, `${deviceLabel} World Hub after manual Eternal Longevity`, `${width}x${height}`);

      // Reload & verify persistence in both UI and decrypted localStorage
      await page.reload({ waitUntil: 'networkidle' });
      const panelReload = await openV13WorldHub(page);
      const panelReloadText = await panelReload.innerText();
      const reloadUiPersisted =
        panelReloadText.includes('最高结局：eternal_longevity') && panelReloadText.includes('已完成重构：6 / 6');
      const overflowAfterReload = await checkOverflow(page);
      await recordShot(page, `${deviceLabel}-world-hub-after-reload.png`, `${deviceLabel} World Hub after reload persistence`, `${width}x${height}`);

      const dumpAfter = await readPageStorageDump(page);
      const loaded = decryptPersistedStorage(dumpAfter);
      const v13 = loaded?.volume13;
      const persistedWorldsCompleted = v13
        ? Object.values(v13.reconstructedWorlds.worlds).filter((w: any) => w.completionStage === 'WS5' && w.worldEvolutionLevel === 10).length
        : 0;
      const persistedHighestEnding = v13?.endingsAndAchievements?.highestEnding ?? null;
      const persistedHiddenMaps = Math.max(
        v13?.ch9HiddenContent?.clearedHiddenMapIds?.length ?? 0,
        (v13?.worldExploration?.clearedHiddenMaps ?? []).length
      );

      await ctx.close();
      return {
        device: deviceLabel,
        viewport: `${width}x${height}`,
        visibleWorldCardsCount: visibleWorldCards.length,
        visibleWorldCards,
        allTenChecksSatisfied,
        notAutoSelectedBeforeClick,
        endingBtnEnabled,
        uiShowsEternalLongevity,
        reloadUiPersisted,
        persistedWorldsCompleted,
        persistedHighestEnding,
        persistedHiddenMaps,
        horizontalOverflow: overflowAfterReload.horizontalOverflow,
        passed:
          visibleWorldCards.length === 6 &&
          allTenChecksSatisfied &&
          notAutoSelectedBeforeClick &&
          endingBtnEnabled &&
          uiShowsEternalLongevity &&
          reloadUiPersisted &&
          persistedWorldsCompleted === 6 &&
          persistedHighestEnding === 'eternal_longevity' &&
          persistedHiddenMaps === 8 &&
          !overflowAfterReload.horizontalOverflow,
      };
    };

    const desktop = await runDeviceFlow('desktop', 1440, 900);
    const mobile = await runDeviceFlow('mobile', 390, 844);

    // 6 Responsive viewports audit
    const viewports = [
      { name: 'desktop-1440x900', width: 1440, height: 900 },
      { name: 'laptop-1280x800', width: 1280, height: 800 },
      { name: 'tablet-landscape-1024x768', width: 1024, height: 768 },
      { name: 'tablet-portrait-768x1024', width: 768, height: 1024 },
      { name: 'mobile-large-430x932', width: 430, height: 932 },
      { name: 'mobile-standard-390x844', width: 390, height: 844 },
    ];
    const responsiveResults = [];
    const sharedSeed = buildCh10PreEndingSeedStorage('responsive');
    for (const vp of viewports) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      attachListeners(page);
      await seedPageStorage(page, url, sharedSeed);
      await openV13WorldHub(page);
      const ov = await checkOverflow(page);
      const worldCount = await page.locator('[data-testid^="v13-world-card-RW"]').count();
      await recordShot(page, `viewport-${vp.width}x${vp.height}.png`, `Responsive ${vp.name}`, `${vp.width}x${vp.height}`);
      responsiveResults.push({
        name: vp.name,
        width: vp.width,
        height: vp.height,
        scrollWidth: ov.scrollWidth,
        clientWidth: ov.clientWidth,
        horizontalOverflow: ov.horizontalOverflow,
        worldCardsRendered: worldCount,
        passed: !ov.horizontalOverflow && worldCount === 6,
      });
      await ctx.close();
    }

    const browserPlaythrough = {
      stage: 'XIII-CONTENT-10',
      generatedAt: new Date().toISOString(),
      distServerMode: 'REAL_HTTP_PRODUCTION_DIST',
      desktop,
      mobile,
      consoleErrorCount: consoleErrors.length,
      pageErrorCount: pageErrors.length,
      networkFailureCount: networkFailures.length,
      passed:
        desktop.passed &&
        mobile.passed &&
        consoleErrors.length === 0 &&
        pageErrors.length === 0 &&
        networkFailures.length === 0,
    };

    const responsiveAudit = {
      stage: 'XIII-CONTENT-10',
      generatedAt: new Date().toISOString(),
      viewportCount: responsiveResults.length,
      allPassed: responsiveResults.every((r) => r.passed),
      viewports: responsiveResults,
    };

    const consoleAndNetworkLog = {
      stage: 'XIII-CONTENT-10',
      generatedAt: new Date().toISOString(),
      consoleErrors,
      pageErrors,
      networkFailures,
      clean: consoleErrors.length === 0 && pageErrors.length === 0 && networkFailures.length === 0,
    };

    const screenshotManifest = {
      stage: 'XIII-CONTENT-10',
      generatedAt: new Date().toISOString(),
      count: screenshots.length,
      screenshots,
    };

    fs.writeFileSync(path.join(OUT_DIR, 'browser-playthrough-results.json'), JSON.stringify(browserPlaythrough, null, 2));
    fs.writeFileSync(path.join(OUT_DIR, 'responsive-layout-audit.json'), JSON.stringify(responsiveAudit, null, 2));
    fs.writeFileSync(path.join(OUT_DIR, 'browser-console-and-network-log.json'), JSON.stringify(consoleAndNetworkLog, null, 2));
    fs.writeFileSync(path.join(OUT_DIR, 'screenshot-manifest.json'), JSON.stringify(screenshotManifest, null, 2));

    console.log(JSON.stringify({
      desktopPassed: desktop.passed,
      mobilePassed: mobile.passed,
      responsiveAllPassed: responsiveAudit.allPassed,
      consoleErrors: consoleErrors.length,
      pageErrors: pageErrors.length,
      networkFailures: networkFailures.length,
      screenshots: screenshots.length,
    }, null, 2));

    if (!browserPlaythrough.passed || !responsiveAudit.allPassed) {
      process.exitCode = 1;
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
