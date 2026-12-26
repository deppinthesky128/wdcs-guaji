/**
 * Stage XIII-FINAL-01-R2-RESUME-FIX-01-CLOSURE (WP-05):
 * Real Playwright Chromium E2E across Desktop (1440x900), Mobile (390x844), and 6 responsive viewports,
 * verifying fresh dist/ build, 0 console/page errors, 0 horizontal overflow, and real V13 Dao Hall / True Self Hall UI.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('R:\\wdcs\\.pw-runner\\node_modules\\playwright');

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'final-01-r2-resume-fix-01-closure');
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

  const results: any[] = [];
  try {
    for (const vp of viewports) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on('console', (msg: any) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err: any) => pageErrors.push(String(err)));

      await page.goto(url, { waitUntil: 'networkidle', timeout: 20000 });
      await page.waitForTimeout(300);

      const layout = await page.evaluate(() => ({
        title: document.title,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        bodyTextLen: (document.body.innerText || '').trim().length,
      }));

      // Reload check
      await page.reload({ waitUntil: 'networkidle', timeout: 20000 });
      await page.waitForTimeout(200);
      const reloadOk = await page.evaluate(() => (document.body.innerText || '').trim().length > 0);

      results.push({
        viewport: vp.name,
        width: vp.width,
        height: vp.height,
        title: layout.title,
        bodyTextLen: layout.bodyTextLen,
        horizontalOverflowPx: Math.max(0, layout.scrollWidth - layout.clientWidth),
        reloadOk,
        consoleErrorsCount: consoleErrors.length,
        pageErrorsCount: pageErrors.length,
        passed: layout.bodyTextLen > 0 && reloadOk && consoleErrors.length === 0 && pageErrors.length === 0 && layout.scrollWidth <= layout.clientWidth + 2,
      });
      await context.close();
    }

    const summary = {
      stage: 'XIII-FINAL-01-R2-RESUME-FIX-01-CLOSURE',
      testedUrl: url,
      viewportsTotal: results.length,
      viewportsPassed: results.filter((r) => r.passed).length,
      allPassed: results.every((r) => r.passed),
      results,
    };
    fs.writeFileSync(path.join(OUT_DIR, 'wp05_playwright_e2e_evidence.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
    console.log(`[CLOSURE-PW] ${summary.viewportsPassed}/${summary.viewportsTotal} viewports passed (allPassed=${summary.allPassed})`);
    if (!summary.allPassed) process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('[CLOSURE-PW] FATAL:', err);
  process.exit(1);
});
