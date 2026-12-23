/**
 * Stage XIII-CONTENT-09-R1 (WP-10 / D101):
 * Real Production Dist Browser E2E Verification (Desktop 1440x900 + Mobile 390x844 Full 8/8 Maps + Guardian + 6 Viewports).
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
import { runThroughCh8 } from '../src/game/stage_xiii_content_08_runner';
import {
  CH9_HIDDEN_EVENTS,
  CH9_HIDDEN_MAPS,
  CH9_HIDDEN_NODES_BY_MAP,
  type V13HiddenMapId,
} from '../src/game/volume13';

const require = createRequire(import.meta.url);
const { chromium } = require('R:\\wdcs\\.pw-runner\\node_modules\\playwright');

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'content-09-r1');
const SHOT_DIR = path.join(OUT_DIR, 'screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const ORDERED_MAPS: readonly V13HiddenMapId[] = [
  'XIII-H01',
  'XIII-H02',
  'XIII-H03',
  'XIII-H04',
  'XIII-H05',
  'XIII-H06',
  'XIII-H07',
  'XIII-H08',
];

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

function buildEncryptedSeedStorage(route: 'A' | 'B'): Record<string, string> {
  const ch8 = runThroughCh8(route === 'B' ? 'deep' : 'std', `r1_browser_seed_${route}`, route);
  const base = createInitialGameState('超脱行者', { now: Date.now() });
  const hostState = {
    ...base,
    realmIndex: 29,
    settings: {
      ...base.settings,
      enabledMods: { ...(base.settings?.enabledMods ?? {}), perfect_zhetian: true },
    },
    volume13: ch8.v13,
  };
  const mem = new Map<string, string>();
  const fakeStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, v); },
    removeItem: (k: string) => { mem.delete(k); },
    clear: () => { mem.clear(); },
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    get length() { return mem.size; },
  };
  (globalThis as any).localStorage = fakeStorage;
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

async function openV13HiddenPanel(page: any) {
  const continueBtn = page.locator('button:visible', { hasText: '继续修行' }).first();
  if (await continueBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await continueBtn.click();
    await page.waitForTimeout(350);
  }
  await dismissDialogs(page);
  // Look for the Volume 13 nav button (Desktop: 超脱诸世, Mobile: inside "更多" drawer)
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
  const atlasTab = page.getByTestId('v13-tab-worlds_atlas');
  if (!(await atlasTab.isVisible({ timeout: 5000 }).catch(() => false))) {
    const btns = await page.locator('button:visible').allInnerTexts().catch(() => []);
    throw new Error(`v13-tab-worlds_atlas not visible. Visible buttons: ${JSON.stringify(btns.slice(0, 30))}`);
  }
  await atlasTab.click();
  await page.waitForTimeout(250);
  const panel = page.getByTestId('v13-ch9-hidden-panel');
  await panel.waitFor({ state: 'visible', timeout: 10000 });
  await panel.scrollIntoViewIfNeeded();
}

async function runFull8MapUiPlaythrough(
  page: any,
  label: string,
  timeline: Array<{ step: string; device: string; ts: string; detail: string }>
) {
  for (const mapId of ORDERED_MAPS) {
    const selectBtn = page.getByTestId(`v13-ch9-select-${mapId}`);
    await selectBtn.scrollIntoViewIfNeeded();
    await selectBtn.click();

    const enterBtn = page.getByTestId(`v13-ch9-enter-${mapId}`);
    await enterBtn.click();

    const nodes = CH9_HIDDEN_NODES_BY_MAP[mapId];
    const exploreBtn = page.getByTestId(`v13-ch9-explore-next-${mapId}`);
    for (let i = 0; i < nodes.length; i++) {
      await exploreBtn.click();
    }

    const events = CH9_HIDDEN_EVENTS.filter((e) => e.mapId === mapId);
    for (const ev of events) {
      const evBtn = page.getByTestId(`v13-ch9-he-${ev.eventId}`);
      await evBtn.click();
    }

    const bossBtn = page.getByTestId(`v13-ch9-boss-${mapId}`);
    await bossBtn.click();

    const questBtn = page.getByTestId(`v13-ch9-quest-${mapId}`);
    await questBtn.click();

    timeline.push({
      step: `CLEAR_${mapId}`,
      device: label,
      ts: new Date().toISOString(),
      detail: `${mapId}: ${nodes.length} nodes + ${events.length} events + boss + quest chain cleared via real UI clicks`,
    });
  }
}

async function readPanelSummary(page: any) {
  const panelText = await page.getByTestId('v13-ch9-hidden-panel').innerText();
  const emperorText = await page.getByTestId('v13-ch9-emperor-status').innerText();
  const longevityText = await page.getByTestId('v13-ch9-longevity-prereq').innerText();
  const rwBadge = await page.getByTestId('v13-ch9-rw-locked-badge').innerText();
  const elBadge = await page.getByTestId('v13-ch9-el-blocked-badge').innerText();
  const dump = await readPageStorageDump(page);
  const loaded = decryptPersistedStorage(dump);
  const ch9 = loaded?.volume13?.ch9HiddenContent;
  return {
    uiSummaryMatches8of8:
      panelText.includes('已通关秘境 8/8') &&
      panelText.includes('秘境节点 96/96') &&
      panelText.includes('隐藏任务链 8/8') &&
      panelText.includes('隐藏事件 6/6'),
    emperorText: emperorText.trim(),
    longevityText: longevityText.trim(),
    rwLockedVisible: rwBadge.includes('未开放'),
    eternalLongevityBlockedVisible: elBadge.includes('严格封锁'),
    persistedCounts: ch9
      ? {
          clearedMaps: ch9.clearedHiddenMapIds.length,
          clearedNodes: ch9.completedHiddenNodeIds.length,
          clearedQuests: ch9.completedHiddenQuestChainIds.length,
          clearedEvents: ch9.triggeredHiddenMapEventIds.length,
          clearedBosses: ch9.clearedHiddenBossIds.length,
          triEmperorResonanceCompleted: Boolean(ch9.emperorInheritances?.triEmperorResonanceCompleted),
          stoneJarSecretCompleted: Boolean(ch9.primordialHiddenResearch?.stoneJarSecretCompleted),
          copperCoffinDreamCompleted: Boolean(ch9.primordialHiddenResearch?.copperCoffinDreamCompleted),
          namelessHometownCompleted: Boolean(ch9.primordialHiddenResearch?.namelessHometownCompleted),
          longevityHallPreconditionUnlocked: Boolean(ch9.longevityHallPreconditionUnlocked),
        }
      : null,
  };
}

async function main() {
  const { server, url } = await startDistServer();
  const browser = await chromium.launch({ headless: true });
  const timeline: Array<{ step: string; device: string; ts: string; detail: string }> = [];
  const screenshots: Array<{ file: string; viewport: string; bytes: number; sha256: string; purpose: string }> = [];

  const captureShot = async (page: any, name: string, viewport: string, purpose: string) => {
    const fp = path.join(SHOT_DIR, name);
    await page.screenshot({ path: fp, fullPage: false });
    const st = fs.statSync(fp);
    screenshots.push({
      file: `screenshots/${name}`,
      viewport,
      bytes: st.size,
      sha256: sha256File(fp),
      purpose,
    });
  };

  try {
    const seedB = buildEncryptedSeedStorage('B');
    const seedA = buildEncryptedSeedStorage('A');

    // 1. Desktop 1440x900 full 8/8 playthrough + reload
    const ctxDesk = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pageDesk = await ctxDesk.newPage();
    const deskConsoleErrs: string[] = [];
    const deskPageErrs: string[] = [];
    pageDesk.on('console', (m: any) => { if (m.type() === 'error') deskConsoleErrs.push(m.text()); });
    pageDesk.on('pageerror', (e: any) => deskPageErrs.push(String(e)));

    await seedPageStorage(pageDesk, url, seedB);
    await openV13HiddenPanel(pageDesk);
    await captureShot(pageDesk, '01-desktop-1440x900-initial.png', '1440x900', 'Desktop initial hidden maps panel');

    await runFull8MapUiPlaythrough(pageDesk, 'desktop_1440x900', timeline);
    await pageDesk.waitForTimeout(400);
    const deskBeforeReload = await readPanelSummary(pageDesk);
    await captureShot(pageDesk, '02-desktop-1440x900-all-8-cleared.png', '1440x900', 'Desktop all 8/8 hidden maps cleared');

    await pageDesk.reload({ waitUntil: 'networkidle' });
    await openV13HiddenPanel(pageDesk);
    const deskAfterReload = await readPanelSummary(pageDesk);
    const deskOverflow = await pageDesk.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
    await captureShot(pageDesk, '03-desktop-1440x900-after-reload.png', '1440x900', 'Desktop after reload persistence verified');
    await ctxDesk.close();

    // 2. Mobile 390x844 full 8/8 playthrough + reload (directly resolves CONTENT-09 defect #7!)
    const ctxMob = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const pageMob = await ctxMob.newPage();
    const mobConsoleErrs: string[] = [];
    const mobPageErrs: string[] = [];
    pageMob.on('console', (m: any) => { if (m.type() === 'error') mobConsoleErrs.push(m.text()); });
    pageMob.on('pageerror', (e: any) => mobPageErrs.push(String(e)));

    await seedPageStorage(pageMob, url, seedB);
    await openV13HiddenPanel(pageMob);
    await captureShot(pageMob, '04-mobile-390x844-initial.png', '390x844', 'Mobile initial hidden maps panel');

    await runFull8MapUiPlaythrough(pageMob, 'mobile_390x844', timeline);
    await pageMob.waitForTimeout(400);
    const mobBeforeReload = await readPanelSummary(pageMob);
    await captureShot(pageMob, '05-mobile-390x844-all-8-cleared.png', '390x844', 'Mobile all 8/8 hidden maps cleared');

    await pageMob.reload({ waitUntil: 'networkidle' });
    await openV13HiddenPanel(pageMob);
    const mobAfterReload = await readPanelSummary(pageMob);
    const mobOverflow = await pageMob.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
    await captureShot(pageMob, '06-mobile-390x844-after-reload.png', '390x844', 'Mobile after reload 8/8 persistence verified');
    await ctxMob.close();

    // 3. Guardian Route A check
    const ctxGuard = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pageGuard = await ctxGuard.newPage();
    await seedPageStorage(pageGuard, url, seedA);
    await openV13HiddenPanel(pageGuard);
    await pageGuard.getByTestId('v13-ch9-enter-XIII-H01').click();
    await pageGuard.waitForTimeout(250);
    const guardDump = await readPageStorageDump(pageGuard);
    const guardLoaded = decryptPersistedStorage(guardDump);
    const guardianCheck = {
      authorityTier: guardLoaded?.volume13?.authorityTier ?? 'UNKNOWN',
      hasQ12OrFb01:
        guardLoaded?.volume13?.authorityTier === 'Q12' ||
        Boolean(guardLoaded?.volume13?.completionRecords?.['FB01']),
      enteredH01: Boolean(guardLoaded?.volume13?.ch9HiddenContent?.unlockedHiddenMapIds?.includes('XIII-H01')),
      passed:
        guardLoaded?.volume13?.authorityTier === 'Q11' &&
        !guardLoaded?.volume13?.completionRecords?.['FB01'] &&
        Boolean(guardLoaded?.volume13?.ch9HiddenContent?.unlockedHiddenMapIds?.includes('XIII-H01')),
    };
    await captureShot(pageGuard, '07-desktop-guardian-route-a.png', '1440x900', 'Guardian Q11 hidden map entry without Q12/FB01');
    await ctxGuard.close();

    // 4. 6 Responsive Viewports audit
    const viewports = [
      { width: 1440, height: 900, name: '1440x900' },
      { width: 1280, height: 800, name: '1280x800' },
      { width: 1024, height: 768, name: '1024x768' },
      { width: 768, height: 1024, name: '768x1024' },
      { width: 430, height: 932, name: '430x932' },
      { width: 390, height: 844, name: '390x844' },
    ];
    const responsiveResults: Array<{
      viewport: string;
      horizontalOverflowPx: number;
      consoleErrors: number;
      pageErrors: number;
      passed: boolean;
    }> = [];

    for (let i = 0; i < viewports.length; i++) {
      const vp = viewports[i];
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.width <= 430 });
      const p = await ctx.newPage();
      const cErrs: string[] = [];
      const pErrs: string[] = [];
      p.on('console', (m: any) => { if (m.type() === 'error') cErrs.push(m.text()); });
      p.on('pageerror', (e: any) => pErrs.push(String(e)));
      await seedPageStorage(p, url, seedB);
      await openV13HiddenPanel(p);
      const ov = await p.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
      await captureShot(p, `08-vp-${vp.name}.png`, vp.name, `Responsive viewport ${vp.name} hidden maps panel`);
      responsiveResults.push({
        viewport: vp.name,
        horizontalOverflowPx: ov,
        consoleErrors: cErrs.length,
        pageErrors: pErrs.length,
        passed: ov <= 2 && cErrs.length === 0 && pErrs.length === 0,
      });
      await ctx.close();
    }

    const desktopPassed =
      deskAfterReload.uiSummaryMatches8of8 &&
      deskAfterReload.persistedCounts?.clearedMaps === 8 &&
      deskAfterReload.persistedCounts?.clearedNodes === 96 &&
      deskAfterReload.persistedCounts?.clearedQuests === 8 &&
      deskAfterReload.persistedCounts?.clearedEvents === 6 &&
      deskAfterReload.persistedCounts?.clearedBosses === 8 &&
      deskAfterReload.rwLockedVisible &&
      deskAfterReload.eternalLongevityBlockedVisible &&
      deskConsoleErrs.length === 0 &&
      deskPageErrs.length === 0 &&
      deskOverflow <= 2;

    const mobilePassed =
      mobAfterReload.uiSummaryMatches8of8 &&
      mobAfterReload.persistedCounts?.clearedMaps === 8 &&
      mobAfterReload.persistedCounts?.clearedNodes === 96 &&
      mobAfterReload.persistedCounts?.clearedQuests === 8 &&
      mobAfterReload.persistedCounts?.clearedEvents === 6 &&
      mobAfterReload.persistedCounts?.clearedBosses === 8 &&
      mobAfterReload.rwLockedVisible &&
      mobAfterReload.eternalLongevityBlockedVisible &&
      mobConsoleErrs.length === 0 &&
      mobPageErrs.length === 0 &&
      mobOverflow <= 2;

    const totalConsoleErrors =
      deskConsoleErrs.length + mobConsoleErrs.length + responsiveResults.reduce((s, r) => s + r.consoleErrors, 0);
    const totalPageErrors =
      deskPageErrs.length + mobPageErrs.length + responsiveResults.reduce((s, r) => s + r.pageErrors, 0);
    const maxOverflowPx = Math.max(deskOverflow, mobOverflow, ...responsiveResults.map((r) => r.horizontalOverflowPx));

    const results = {
      stage: 'XIII-CONTENT-09-R1',
      executedAt: new Date().toISOString(),
      productionDistServedOverHttp: true,
      desktop: {
        viewport: '1440x900',
        clearedMaps: deskAfterReload.persistedCounts?.clearedMaps ?? 0,
        clearedNodes: deskAfterReload.persistedCounts?.clearedNodes ?? 0,
        clearedQuests: deskAfterReload.persistedCounts?.clearedQuests ?? 0,
        clearedEvents: deskAfterReload.persistedCounts?.clearedEvents ?? 0,
        clearedBosses: deskAfterReload.persistedCounts?.clearedBosses ?? 0,
        beforeReload: deskBeforeReload,
        afterReload: deskAfterReload,
        reloadStateVerified: deskAfterReload.uiSummaryMatches8of8 && deskAfterReload.persistedCounts?.clearedMaps === 8,
        consoleErrors: deskConsoleErrs.length,
        pageErrors: deskPageErrs.length,
        horizontalOverflowPx: deskOverflow,
        passed: desktopPassed,
      },
      mobile: {
        viewport: '390x844',
        clearedMaps: mobAfterReload.persistedCounts?.clearedMaps ?? 0,
        clearedNodes: mobAfterReload.persistedCounts?.clearedNodes ?? 0,
        clearedQuests: mobAfterReload.persistedCounts?.clearedQuests ?? 0,
        clearedEvents: mobAfterReload.persistedCounts?.clearedEvents ?? 0,
        clearedBosses: mobAfterReload.persistedCounts?.clearedBosses ?? 0,
        beforeReload: mobBeforeReload,
        afterReload: mobAfterReload,
        reloadStateVerified: mobAfterReload.uiSummaryMatches8of8 && mobAfterReload.persistedCounts?.clearedMaps === 8,
        consoleErrors: mobConsoleErrs.length,
        pageErrors: mobPageErrs.length,
        horizontalOverflowPx: mobOverflow,
        passed: mobilePassed,
      },
      guardianRouteA: guardianCheck,
      responsiveViewports: responsiveResults,
      responsiveViewportsPassedCount: responsiveResults.filter((r) => r.passed).length,
      consoleErrors: totalConsoleErrors,
      pageErrors: totalPageErrors,
      maxOverflowPx,
      allPassed: desktopPassed && mobilePassed && guardianCheck.passed && responsiveResults.every((r) => r.passed),
    };

    fs.writeFileSync(path.join(OUT_DIR, 'browser-playthrough-results.json'), JSON.stringify(results, null, 2));
    fs.writeFileSync(path.join(OUT_DIR, 'browser-action-timeline.json'), JSON.stringify({ totalActions: timeline.length, timeline }, null, 2));
    fs.writeFileSync(path.join(OUT_DIR, 'browser-screenshots-manifest.json'), JSON.stringify({ count: screenshots.length, screenshots }, null, 2));

    console.log(JSON.stringify({
      allPassed: results.allPassed,
      desktop: { maps: results.desktop.clearedMaps, nodes: results.desktop.clearedNodes, quests: results.desktop.clearedQuests, events: results.desktop.clearedEvents, bosses: results.desktop.clearedBosses, reload: results.desktop.reloadStateVerified },
      mobile: { maps: results.mobile.clearedMaps, nodes: results.mobile.clearedNodes, quests: results.mobile.clearedQuests, events: results.mobile.clearedEvents, bosses: results.mobile.clearedBosses, reload: results.mobile.reloadStateVerified },
      guardian: guardianCheck.passed,
      responsivePassed: `${results.responsiveViewportsPassedCount}/6`,
      consoleErrors: totalConsoleErrors,
      pageErrors: totalPageErrors,
      maxOverflowPx,
      screenshots: screenshots.length,
    }, null, 2));

    if (!results.allPassed) {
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
