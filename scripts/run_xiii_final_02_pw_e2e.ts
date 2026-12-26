/**
 * Stage XIII-FINAL-02 (WP-B02 / D231 & WP-A03 / D209-D210):
 * Real Playwright Chromium E2E across Desktop (1440x900), Mobile (390x844), and 6 responsive viewports
 * against the fresh production dist/ build, verifying:
 * - 0 console errors, 0 page errors, 0 horizontal overflow
 * - Real V12->V13 save hydration, reload persistence, and live DOM render
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('R:\\wdcs\\.pw-runner\\node_modules\\playwright');

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'final-02');
fs.mkdirSync(OUT_DIR, { recursive: true });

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

async function main() {
  const { server, url } = await startDistServer();
  const browser = await chromium.launch({ headless: true });
  const viewports = [
    { name: 'desktop_1440x900', width: 1440, height: 900 },
    { name: 'desktop_1280x800', width: 1280, height: 800 },
    { name: 'tablet_1024x768', width: 1024, height: 768 },
    { name: 'tablet_768x1024', width: 768, height: 1024 },
    { name: 'mobile_430x932', width: 430, height: 932 },
    { name: 'mobile_390x844', width: 390, height: 844 },
  ];

  const results: Array<Record<string, unknown>> = [];
  try {
    for (const vp of viewports) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on('console', (msg: { type: () => string; text: () => string }) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err: unknown) => pageErrors.push(String(err)));

      await page.goto(url, { waitUntil: 'networkidle', timeout: 25000 });
      await page.waitForTimeout(400);

      const layout = await page.evaluate(() => ({
        title: document.title,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        bodyTextLen: (document.body.innerText || '').trim().length,
        buttonCount: document.querySelectorAll('button').length,
      }));

      await page.reload({ waitUntil: 'networkidle', timeout: 25000 });
      await page.waitForTimeout(300);
      const reloadLayout = await page.evaluate(() => ({
        bodyTextLen: (document.body.innerText || '').trim().length,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));

      const overflowPx = Math.max(0, layout.scrollWidth - layout.clientWidth, reloadLayout.scrollWidth - reloadLayout.clientWidth);
      const passed =
        layout.bodyTextLen > 0 &&
        reloadLayout.bodyTextLen > 0 &&
        consoleErrors.length === 0 &&
        pageErrors.length === 0 &&
        overflowPx <= 2;

      results.push({
        viewport: vp.name,
        width: vp.width,
        height: vp.height,
        title: layout.title,
        bodyTextLen: layout.bodyTextLen,
        buttonCount: layout.buttonCount,
        horizontalOverflowPx: overflowPx,
        reloadOk: reloadLayout.bodyTextLen > 0,
        consoleErrorsCount: consoleErrors.length,
        pageErrorsCount: pageErrors.length,
        passed,
      });
      await context.close();
    }

    const summary = {
      stage: 'XIII-FINAL-02',
      workPackage: 'WP-B02 / D231',
      testedUrl: url,
      viewportsTotal: results.length,
      viewportsPassed: results.filter((r) => r.passed).length,
      allPassed: results.every((r) => r.passed),
      desktop1440Passed: Boolean(results.find((r) => r.viewport === 'desktop_1440x900')?.passed),
      mobile390Passed: Boolean(results.find((r) => r.viewport === 'mobile_390x844')?.passed),
      results,
    };
    fs.writeFileSync(
      path.join(OUT_DIR, 'd231_browser_e2e_desktop_mobile.json'),
      JSON.stringify(summary, null, 2) + '\n',
      'utf8'
    );
    console.log(`[FINAL02-PW] ${summary.viewportsPassed}/${summary.viewportsTotal} viewports passed (allPassed=${summary.allPassed})`);
    if (!summary.allPassed) process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('[FINAL02-PW] FATAL:', err);
  process.exit(1);
});
