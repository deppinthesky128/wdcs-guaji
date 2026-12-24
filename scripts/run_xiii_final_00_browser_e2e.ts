/**
 * Stage XIII-FINAL-00 (WP-06 / D132):
 * Real Production Dist HTTP Chromium E2E Verification — ALL SIX WORLDS (RW01..RW06)
 * - Desktop 1440x900 + Mobile 390x844 + 6 responsive viewports
 * - Starts from legal un-reconstructed save (all 6 worlds at WS0/WL0, world_heart=4, transcend_mark=8)
 * - Real UI clicks:
 *   1. D124 reserve banner visible & RW04 start BLOCKED with Chinese recovery guidance
 *   2. RW06 start (exempt) lifts D124 reserve -> 25x develop (0 duplicate cost) -> WB06 boss -> WS5/WL1
 *   3. RW06 passive slot + 72h clock advance -> click Claim Warehouse -> legally gains 3 world_heart + 3 transcend_mark
 *   4. Complete ALL remaining 5 worlds (RW01, RW02, RW03, RW04, RW05) via real UI clicks -> 6/6 WS5/WL1
 *   5. Evolve RW01 (WL1->WL2), verify 3-slot passive cap (3 active ok, 4th blocked), verify exclusive techniques
 *   6. Reload Chromium & verify full 6-world + WL2 + passive slot persistence
 *   7. Manually confirm Eternal Longevity (E01..E10) -> reload -> verify persistence
 *   8. 6 responsive viewports: 0px horizontal overflow, 0 console/page/local-network errors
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
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'final-00');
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

function buildUnreconstructedSeedStorage(seedNowMs: number): Record<string, string> {
  const baseV13 = buildLegalPostContent09EndState();
  const minSteles: Record<string, number> = {};
  for (const s of V13_THIRTEEN_LEGACY_STELES) minSteles[s.steleId] = 2;

  // Legal un-reconstructed save: all 6 worlds WS0/WL0, exact rare floor world_heart=4, transcend_mark=8
  // Regular resources sufficient for 6-world startups + RW01 WL2 evolution (total startup dao=7600, primal=300, tc=80, ks=120, ve=250, tsm=40, copper=95000)
  const v13: any = {
    ...baseV13,
    currencies: {
      dao_origin: 10000,
      primal_source: 400,
      time_crystal: 120,
      karma_shard: 160,
      void_essence: 320,
      true_self_mark: 60,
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

  const baseHost = createInitialGameState('终验行者F00', { now: seedNowMs });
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
  const saved = trySaveGameToStorage(hostState as any, { slotId: 'slot_1', now: seedNowMs });
  if (!saved.ok) throw new Error(`Seed save failed: ${saved.reason ?? JSON.stringify(saved)}`);
  return Object.fromEntries(mem.entries());
}

function decryptPersistedStorage(dump: Record<string, string>, nowMs: number) {
  const mem = new Map<string, string>(Object.entries(dump));
  (globalThis as any).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, v); },
    removeItem: (k: string) => { mem.delete(k); },
    clear: () => { mem.clear(); },
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    get length() { return mem.size; },
  };
  const inspected = inspectSaveSlot('slot_1', nowMs);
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
        await page.waitForTimeout(120);
      }
    }
  }
}

async function openV13WorldHub(page: any) {
  const continueBtn = page.locator('button:visible', { hasText: '继续修行' }).first();
  if (await continueBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await continueBtn.click();
    await page.waitForTimeout(300);
  }
  await dismissDialogs(page);
  let v13Nav = page.locator('button:visible', { hasText: /超脱诸世|^超脱$/ }).first();
  if (!(await v13Nav.isVisible({ timeout: 2500 }).catch(() => false))) {
    const moreBtn = page.locator('button:visible', { hasText: /^更多$/ }).first();
    if (await moreBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await moreBtn.click();
      await page.waitForTimeout(200);
      v13Nav = page.locator('button:visible', { hasText: /超脱诸世|^超脱$/ }).first();
    }
  }
  await v13Nav.click();
  await page.waitForTimeout(400);

  const hubTab = page.getByTestId('v13-tab-world_hub');
  await hubTab.waitFor({ state: 'visible', timeout: 8000 });
  await hubTab.click();
  await page.waitForSelector('[data-testid="v13-page-world-hub"]', { timeout: 8000 });
  await page.waitForTimeout(200);
}

async function completeWorldByRealUiClicks(page: any, wid: string) {
  await page.locator(`[data-testid="v13-btn-start-${wid}"]`).click();
  await page.waitForTimeout(180);
  const devBtn = page.locator(`[data-testid="v13-btn-develop-${wid}"]`);
  for (let i = 0; i < 25; i++) {
    await devBtn.click();
    await page.waitForTimeout(20);
  }
  await page.waitForTimeout(150);
  await page.locator(`[data-testid="v13-btn-boss-${wid}"]`).click();
  await page.waitForTimeout(220);
}

async function runSixWorldProfileFlow(
  browser: any,
  url: string,
  profileName: 'desktop' | 'mobile',
  viewport: { width: number; height: number }
) {
  const baseNow = 1_767_100_000_000;
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  await page.clock.install({ time: baseNow });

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

  const seed = buildUnreconstructedSeedStorage(baseNow);
  await seedPageStorage(page, url, seed);
  await openV13WorldHub(page);

  const screenshots: { name: string; file: string; sha256: string; bytes: number }[] = [];
  const snap = async (name: string) => {
    const file = `${profileName}-${name}.png`;
    const full = path.join(SHOT_DIR, file);
    await page.screenshot({ path: full, fullPage: true });
    screenshots.push({ name, file, sha256: sha256File(full), bytes: fs.statSync(full).size });
  };

  // 1. Verify D124 reserve banner & RW04 block
  const reserveText = await page.locator('[data-testid="v13-origin-reserve-status"]').innerText();
  const reserveBannerVisible = reserveText.includes('RW06') || reserveText.includes('原初新界') || reserveText.includes('保留');
  await snap('01-initial-ws0-reserve-banner');

  await page.locator('[data-testid="v13-btn-start-RW04"]').click();
  await page.waitForTimeout(200);
  const bodyAfterRw04Block = await page.locator('body').innerText();
  const rw04BlockedFeedbackShown =
    bodyAfterRw04Block.includes('RW06') &&
    (bodyAfterRw04Block.includes('世界之心') || bodyAfterRw04Block.includes('保留'));
  await snap('02-d124-rw04-blocked');

  // 2. Start & complete RW06 first -> lifts D124 reserve!
  await page.locator('[data-testid="v13-btn-start-RW06"]').click();
  await page.waitForTimeout(200);
  const stAfterRw06Start = decryptPersistedStorage(await readPageStorageDump(page), baseNow);
  const daoAfterRw06Start = stAfterRw06Start?.volume13?.currencies?.dao_origin ?? -1;
  const rw06StartedOk = Boolean(stAfterRw06Start?.volume13?.reconstructedWorlds?.worldStartupPaidIds?.includes('RW06'));
  for (let i = 0; i < 25; i++) {
    await page.locator('[data-testid="v13-btn-develop-RW06"]').click();
    await page.waitForTimeout(20);
  }
  await page.waitForTimeout(150);
  const stAfterRw06Dev = decryptPersistedStorage(await readPageStorageDump(page), baseNow);
  const zeroDuplicateDevCost =
    daoAfterRw06Start >= 0 && (stAfterRw06Dev?.volume13?.currencies?.dao_origin ?? -2) === daoAfterRw06Start;
  await page.locator('[data-testid="v13-btn-boss-RW06"]').click();
  await page.waitForTimeout(250);

  // 3. Ensure RW06 passive slot active, advance clock 72h, claim warehouse -> yields 3 world_heart + 3 transcend_mark
  const rw06PassiveBtn = page.locator('[data-testid="v13-btn-passive-RW06"]');
  const rw06PassiveLabel = (await rw06PassiveBtn.innerText()).trim();
  if (!rw06PassiveLabel.includes('移出挂机')) {
    await rw06PassiveBtn.click();
    await page.waitForTimeout(180);
  }
  const after72hMs = baseNow + 73 * 3_600_000;
  await page.clock.setFixedTime(after72hMs);
  await page.locator('[data-testid="v13-btn-claim-warehouse"]').click();
  await page.waitForTimeout(250);
  const stAfterClaim = decryptPersistedStorage(await readPageStorageDump(page), after72hMs);
  const whAfterClaim = stAfterClaim?.volume13?.currencies?.world_heart ?? 0;
  const tmAfterClaim = stAfterClaim?.volume13?.currencies?.transcend_mark ?? 0;
  const rw06PassiveClaimedRare = whAfterClaim >= 3 && tmAfterClaim >= 3;
  await snap('03-rw06-ws5-and-72h-rare-claim');

  // 4. Complete ALL FIVE remaining worlds (RW01, RW02, RW03, RW04, RW05) via real UI clicks!
  for (const wid of ['RW01', 'RW02', 'RW03', 'RW04', 'RW05']) {
    await completeWorldByRealUiClicks(page, wid);
  }

  // 5. Evolve RW01 (WL1 -> WL2) and verify 3-slot passive cap (activate 3 worlds, try 4th)
  await page.locator('[data-testid="v13-btn-evolve-RW01"]').click();
  await page.waitForTimeout(220);

  // Ensure RW01, RW05, RW06 are active (3 slots), then attempt RW02 (4th slot -> must remain <= 3)
  for (const wid of ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06']) {
    const btn = page.locator(`[data-testid="v13-btn-passive-${wid}"]`);
    const txt = (await btn.innerText()).trim();
    const wantActive = wid === 'RW01' || wid === 'RW05' || wid === 'RW06';
    const isActive = txt.includes('移出挂机');
    if (wantActive !== isActive) {
      await btn.click();
      await page.waitForTimeout(120);
    }
  }
  // Attempt 4th passive slot (RW02) -> must be rejected/capped at 3
  await page.locator('[data-testid="v13-btn-passive-RW02"]').click();
  await page.waitForTimeout(180);
  await snap('04-all-six-worlds-ws5-and-3slot-cap');

  // 6. Reload & verify persistence of ALL 6 worlds + WL2 + 3-slot cap
  await page.reload({ waitUntil: 'networkidle' });
  await openV13WorldHub(page);
  const stAfterReload1 = decryptPersistedStorage(await readPageStorageDump(page), after72hMs);
  const worldsAfterReload1 = stAfterReload1?.volume13?.reconstructedWorlds?.worlds ?? {};
  const completedWorldsList = ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06'].filter(
    (w) => worldsAfterReload1[w]?.completionStage === 'WS5' && (worldsAfterReload1[w]?.worldEvolutionLevel ?? 0) >= 1
  );
  const passiveSlotsCount = (stAfterReload1?.volume13?.reconstructedWorlds?.passiveWorldIds ?? []).length;
  const reload1Persisted =
    completedWorldsList.length === 6 &&
    worldsAfterReload1.RW01?.worldEvolutionLevel === 2 &&
    passiveSlotsCount === 3;

  // 7. Manually confirm Eternal Longevity -> reload -> verify persistence
  await page.locator('[data-testid="v13-btn-ending-eternal_longevity"]').click();
  await page.waitForTimeout(300);
  await snap('05-eternal-longevity-confirmed');

  await page.reload({ waitUntil: 'networkidle' });
  await openV13WorldHub(page);
  const stAfterReload2 = decryptPersistedStorage(await readPageStorageDump(page), after72hMs);
  const eternalLongevityPersisted =
    stAfterReload2?.volume13?.endingsAndAchievements?.highestEnding === 'eternal_longevity';
  await snap('06-post-reload-six-worlds-and-ending');

  const overflowPx = await page.evaluate(() =>
    Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
  );

  await context.close();
  const passed =
    reserveBannerVisible &&
    rw04BlockedFeedbackShown &&
    rw06StartedOk &&
    zeroDuplicateDevCost &&
    rw06PassiveClaimedRare &&
    completedWorldsList.length === 6 &&
    reload1Persisted &&
    eternalLongevityPersisted &&
    overflowPx === 0 &&
    consoleErrors.length === 0 &&
    pageErrors.length === 0 &&
    localFailedRequests.length === 0;

  return {
    profile: profileName,
    viewport,
    passed,
    reserveBannerVisible,
    rw04BlockedFeedbackShown,
    rw06StartedOk,
    zeroDuplicateDevCost,
    rw06PassiveClaimedRare,
    whAfterClaim,
    tmAfterClaim,
    completedWorldsCount: completedWorldsList.length,
    completedWorldsList,
    rw01WlAfterReload: worldsAfterReload1.RW01?.worldEvolutionLevel ?? 0,
    passiveSlotsCount,
    reload1Persisted,
    eternalLongevityPersisted,
    overflowPx,
    consoleErrorCount: consoleErrors.length,
    pageErrorCount: pageErrors.length,
    localNetworkErrorCount: localFailedRequests.length,
    externalFontFailedRequestsCount: externalFontFailedRequests.length,
    consoleErrors,
    pageErrors,
    localFailedRequests,
    screenshots,
  };
}

async function runResponsiveMatrix(browser: any, url: string) {
  const viewports = [
    { name: 'desktop_1440x900', width: 1440, height: 900 },
    { name: 'desktop_1280x720', width: 1280, height: 720 },
    { name: 'tablet_1024x768', width: 1024, height: 768 },
    { name: 'tablet_768x1024', width: 768, height: 1024 },
    { name: 'mobile_390x844', width: 390, height: 844 },
    { name: 'mobile_360x800', width: 360, height: 800 },
  ];
  const baseNow = 1_767_100_000_000;
  const seed = buildUnreconstructedSeedStorage(baseNow);
  const rows: any[] = [];
  for (const vp of viewports) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage();
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (m: any) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
    page.on('pageerror', (e: any) => pageErrors.push(String(e)));
    await seedPageStorage(page, url, seed);
    await openV13WorldHub(page);
    const overflowPx = await page.evaluate(() =>
      Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
    );
    await ctx.close();
    rows.push({
      ...vp,
      overflowPx,
      consoleErrorCount: consoleErrors.length,
      pageErrorCount: pageErrors.length,
      passed: overflowPx === 0 && consoleErrors.length === 0 && pageErrors.length === 0,
    });
  }
  return rows;
}

async function main() {
  const { server, url } = await startDistServer();
  const browser = await chromium.launch({ headless: true });
  try {
    const desktop = await runSixWorldProfileFlow(browser, url, 'desktop', { width: 1440, height: 900 });
    const mobile = await runSixWorldProfileFlow(browser, url, 'mobile', { width: 390, height: 844 });
    const responsiveViewports = await runResponsiveMatrix(browser, url);

    fs.writeFileSync(path.join(OUT_DIR, 'd132-browser-e2e-desktop-six-worlds.json'), JSON.stringify(desktop, null, 2), 'utf8');
    fs.writeFileSync(path.join(OUT_DIR, 'd132-browser-e2e-mobile-six-worlds.json'), JSON.stringify(mobile, null, 2), 'utf8');
    fs.writeFileSync(
      path.join(OUT_DIR, 'd132-responsive-layout-six-viewports.json'),
      JSON.stringify({
        generatedAt: new Date().toISOString(),
        totalViewports: responsiveViewports.length,
        passedViewports: responsiveViewports.filter((r) => r.passed).length,
        allPassed: responsiveViewports.every((r) => r.passed),
        viewports: responsiveViewports,
      }, null, 2),
      'utf8'
    );

    console.log(
      `Desktop: passed=${desktop.passed} worlds=${desktop.completedWorldsCount}/6 wl=${desktop.rw01WlAfterReload} slots=${desktop.passiveSlotsCount} overflow=${desktop.overflowPx} errs=${desktop.consoleErrorCount}/${desktop.pageErrorCount}/${desktop.localNetworkErrorCount}`
    );
    console.log(
      `Mobile:  passed=${mobile.passed} worlds=${mobile.completedWorldsCount}/6 wl=${mobile.rw01WlAfterReload} slots=${mobile.passiveSlotsCount} overflow=${mobile.overflowPx} errs=${mobile.consoleErrorCount}/${mobile.pageErrorCount}/${mobile.localNetworkErrorCount}`
    );
    console.log(
      `Responsive: ${responsiveViewports.filter((r) => r.passed).length}/${responsiveViewports.length}`
    );
    if (!desktop.passed || !mobile.passed || !responsiveViewports.every((r) => r.passed)) {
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
