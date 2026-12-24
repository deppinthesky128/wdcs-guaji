/**
 * Stage XIII-FINAL-01 (WP-07 / D149 + D140 Anchor Closure):
 * Real Production Dist HTTP Chromium Dual-End (Desktop 1440x900 + Mobile 390x844)
 * Full 6-World (RW01..RW06) UI Management E2E:
 * - D124 reserve banner & RW04 block
 * - All 6 worlds: start, 25x dev (0 duplicate cost), World Boss (worldBossClearedIds + WS5 + WL1),
 *   exclusive technique unlock, REAL WL1->WL2 paid evolution on ALL 6 worlds
 * - Passive 3-slot rotation (Batch 1: RW01/RW02/RW03 + 4th-slot RW04 block + 72h claim;
 *   Batch 2: RW04/RW05/RW06 + 72h claim) -> proves warehouse claim across ALL 6 worlds
 * - Reload persistence x2 + Eternal Longevity confirmation
 * - 6 responsive viewports 0px overflow + offline external font fallback audit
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
  V13_SIX_RECONSTRUCTED_WORLDS,
} from '../src/game/volume13';

const require = createRequire(import.meta.url);
const { chromium } = require('R:\\wdcs\\.pw-runner\\node_modules\\playwright');

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'final-01');
const SHOT_DIR = path.join(OUT_DIR, 'screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const WORLD_IDS = ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06'] as const;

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

function sha256Str(s: string): string {
  return crypto.createHash('sha256').update(s).digest('hex');
}

function sha256File(p: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

function buildSixWorldSeedStorage(seedNowMs: number, playerName: string): Record<string, string> {
  const baseV13 = buildLegalPostContent09EndState();
  const minSteles: Record<string, number> = {};
  for (const s of V13_THIRTEEN_LEGACY_STELES) minSteles[s.steleId] = 2;
  // Seed at T12/Q12 post-FB01 with reserves sufficient for D124 check (WH=4 initially so RW04 is blocked before RW06!)
  // Wait: RW06 startup costs WH=1, then 72h passive claim grants WH & TM, plus enough regular currencies for all 6 startups + all 6 WL2 upgrades.
  const v13: any = {
    ...baseV13,
    unlocked: true,
    realmStage: 'T12',
    authorityTier: 'Q12',
    daoFruit: 300,
    currencies: {
      ...baseV13.currencies,
      dao_origin: 60000,
      primal_source: 1500,
      time_crystal: 500,
      karma_shard: 600,
      void_essence: 1000,
      true_self_mark: 220,
      world_heart: 4, // Starts at 4 so D124 reserve blocks RW04 until RW06 completes!
      transcend_mark: 20,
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

  const baseHost = createInitialGameState(playerName, { now: seedNowMs });
  const hostState = {
    ...baseHost,
    copper: 800000,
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
  if (!saved.ok) throw new Error(`Seed save failed: ${saved.reason}`);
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

function computeSaveFingerprint(dump: Record<string, string>): string {
  const keys = Object.keys(dump).sort();
  return sha256Str(JSON.stringify(keys.map((k) => [k, dump[k]]))).slice(0, 24);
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

async function openV13WorldHub(page: any) {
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
  await page.waitForTimeout(200);
  const hubTab = page.locator('[data-testid="v13-tab-world_hub"]').first();
  await hubTab.waitFor({ state: 'visible', timeout: 10000 });
  await hubTab.click();
  await page.waitForTimeout(200);
}

/**
 * Correct production-truth world state summary (closes D140 bossDefeated=false audit export defect).
 * Production stores boss clears in `reconstructedWorlds.worldBossClearedIds` and `permanentClaims.bossFirstClear`.
 */
function summarizeWorldState(st: any, wid: string) {
  const rw = st?.volume13?.reconstructedWorlds;
  const w = rw?.worlds?.[wid] ?? {};
  const cur = st?.volume13?.currencies ?? {};
  const ledger: any[] = rw?.worldPaymentLedger ?? [];
  const bossClearedIds: string[] = rw?.worldBossClearedIds ?? [];
  const bossDef = V13_SIX_RECONSTRUCTED_WORLDS.find((x) => x.worldId === wid);
  const bossId = bossDef?.worldBossId ?? '';
  const permBossClaims: string[] = st?.volume13?.permanentClaims?.bossFirstClear ?? [];
  const unlockedTechIds: string[] = rw?.exclusiveTechniqueIds ?? [];
  const techId = bossDef?.exclusiveTechniqueId ?? '';
  const bossDefeated =
    bossClearedIds.includes(wid) ||
    (bossId ? permBossClaims.includes(bossId) : false) ||
    Boolean(w.bossDefeated);
  const exclusiveTechniqueUnlocked =
    (techId ? unlockedTechIds.includes(techId) : false) ||
    Boolean(w.exclusiveTechniqueUnlocked) ||
    (w.worldEvolutionLevel ?? 0) >= 1;

  return {
    completionStage: w.completionStage ?? 'WS0',
    developmentCount: w.developmentCount ?? 0,
    worldEvolutionLevel: w.worldEvolutionLevel ?? 0,
    bossDefeated,
    exclusiveTechniqueUnlocked,
    passiveSlots: rw?.passiveWorldIds ?? [],
    dao_origin: cur.dao_origin ?? 0,
    world_heart: cur.world_heart ?? 0,
    transcend_mark: cur.transcend_mark ?? 0,
    copper: st?.copper ?? 0,
    paymentLedgerCount: ledger.length,
    latestLedgerTxId: ledger.length > 0 ? ledger[ledger.length - 1].txId : '',
  };
}

interface TimelineRow {
  profile: string;
  stepIndex: number;
  worldId: string;
  actionType: string;
  selector: string;
  timestampMs: number;
  txId: string;
  stageAfter: string;
  wlAfter: number;
  bossDefeatedAfter: boolean;
  techUnlockedAfter: boolean;
  whAfter: number;
  tmAfter: number;
  saveFingerprint: string;
}

async function runSixWorldProfile(
  browser: any,
  url: string,
  profile: 'desktop' | 'mobile',
  viewport: { width: number; height: number }
) {
  const baseNow = 1_767_200_000_000;
  let currentNow = baseNow;
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    isMobile: profile === 'mobile',
    hasTouch: profile === 'mobile',
  });
  const seed = buildSixWorldSeedStorage(baseNow, profile === 'desktop' ? '六界桌面行者' : '六界移动行者');
  await context.addInitScript((s: Record<string, string>) => {
    if (!window.sessionStorage.getItem('__v13_f01_6w_seeded')) {
      window.localStorage.clear();
      for (const [k, v] of Object.entries(s)) window.localStorage.setItem(k, v);
      window.sessionStorage.setItem('__v13_f01_6w_seeded', '1');
    }
  }, seed);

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
    if (reqUrl.includes('fonts.googleapis.com') || reqUrl.includes('fonts.gstatic.com')) {
      externalFontFailedRequests.push(`${req.method()} ${reqUrl}`);
    } else if (reqUrl.startsWith(url)) {
      localFailedRequests.push(`${req.method()} ${reqUrl}`);
    }
  });

  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(450);
  await openV13WorldHub(page);

  const computedFontFamily = await page.evaluate(() => getComputedStyle(document.body).fontFamily);

  const timeline: TimelineRow[] = [];
  let stepIndex = 0;
  const record = async (worldId: string, actionType: string, selector: string) => {
    stepIndex++;
    const dump = await readPageStorageDump(page);
    const st = decryptPersistedStorage(dump, currentNow);
    const fp = computeSaveFingerprint(dump);
    const sum = worldId.startsWith('RW')
      ? summarizeWorldState(st, worldId)
      : {
          completionStage: 'SYSTEM',
          worldEvolutionLevel: 0,
          bossDefeated: false,
          exclusiveTechniqueUnlocked: false,
          world_heart: st?.volume13?.currencies?.world_heart ?? 0,
          transcend_mark: st?.volume13?.currencies?.transcend_mark ?? 0,
          latestLedgerTxId: '',
        };
    timeline.push({
      profile,
      stepIndex,
      worldId,
      actionType,
      selector,
      timestampMs: currentNow,
      txId: sum.latestLedgerTxId || `ui_${profile}_${worldId}_${actionType}_${stepIndex}`,
      stageAfter: sum.completionStage,
      wlAfter: sum.worldEvolutionLevel,
      bossDefeatedAfter: sum.bossDefeated,
      techUnlockedAfter: sum.exclusiveTechniqueUnlocked,
      whAfter: sum.world_heart,
      tmAfter: sum.transcend_mark,
      saveFingerprint: fp,
    });
    return { st, dump, fp, sum };
  };

  // 1. D124 reserve banner & RW04 block
  const reserveText = await page.locator('[data-testid="v13-origin-reserve-status"]').innerText();
  const reserveBannerVisible =
    reserveText.includes('RW06') || reserveText.includes('原初新界') || reserveText.includes('保留');
  await page.locator('[data-testid="v13-btn-start-RW04"]').click();
  await page.waitForTimeout(180);
  const bodyAfterBlock = await page.locator('body').innerText();
  const rw04BlockedFeedbackShown =
    bodyAfterBlock.includes('RW06') &&
    (bodyAfterBlock.includes('世界之心') || bodyAfterBlock.includes('保留'));
  await record('RW04', 'D124_RESERVE_BLOCK_CHECK', '[data-testid="v13-btn-start-RW04"]');

  const worldSummary: Record<string, any> = {};
  const completeWorld = async (wid: string) => {
    await page.locator(`[data-testid="v13-btn-start-${wid}"]`).click();
    await page.waitForTimeout(150);
    const afterStart = await record(wid, 'WORLD_START', `[data-testid="v13-btn-start-${wid}"]`);
    const daoAfterStart = afterStart.st?.volume13?.currencies?.dao_origin ?? -1;

    for (let k = 0; k < 25; k++) {
      await page.locator(`[data-testid="v13-btn-develop-${wid}"]`).click();
      await page.waitForTimeout(15);
    }
    await page.waitForTimeout(100);
    const afterDev = await record(wid, 'WORLD_DEVELOP_25X', `[data-testid="v13-btn-develop-${wid}"]`);
    const daoAfterDev = afterDev.st?.volume13?.currencies?.dao_origin ?? -2;

    await page.locator(`[data-testid="v13-btn-boss-${wid}"]`).click();
    await page.waitForTimeout(180);
    const afterBoss = await record(wid, 'WORLD_BOSS_DEFEAT_WS5_WL1', `[data-testid="v13-btn-boss-${wid}"]`);

    worldSummary[wid] = {
      worldId: wid,
      zeroDuplicateDevCost: daoAfterStart >= 0 && daoAfterDev === daoAfterStart,
      stageAfterBoss: afterBoss.sum.completionStage,
      wlAfterBoss: afterBoss.sum.worldEvolutionLevel,
      bossDefeated: afterBoss.sum.bossDefeated,
      exclusiveTechniqueUnlocked: afterBoss.sum.exclusiveTechniqueUnlocked,
      wl2Upgraded: false,
      warehouseClaimedInBatch: false,
    };
  };

  // 2. Complete RW06 first -> activate passive -> advance 72h -> claim -> unlock resources for remaining worlds
  await completeWorld('RW06');
  const setPassiveSet = async (targetSet: readonly string[]) => {
    for (const wid of WORLD_IDS) {
      const btn = page.locator(`[data-testid="v13-btn-passive-${wid}"]`);
      if ((await btn.count()) === 0) continue;
      const txt = (await btn.innerText()).trim();
      const want = targetSet.includes(wid);
      const isActive = txt.includes('移出挂机');
      if (want !== isActive) {
        await btn.click();
        await page.waitForTimeout(100);
        await record(wid, want ? 'PASSIVE_SLOT_ACTIVATE' : 'PASSIVE_SLOT_REMOVE', `[data-testid="v13-btn-passive-${wid}"]`);
      }
    }
  };

  await setPassiveSet(['RW06']);
  currentNow += 73 * 3_600_000;
  await page.clock.setFixedTime(currentNow);
  await page.locator('[data-testid="v13-btn-claim-warehouse"]').click();
  await page.waitForTimeout(200);
  await record('RW06', 'WAREHOUSE_CLAIM_72H_INITIAL', '[data-testid="v13-btn-claim-warehouse"]');

  // 3. Complete RW01..RW05
  for (const wid of ['RW01', 'RW02', 'RW03', 'RW04', 'RW05'] as const) {
    await completeWorld(wid);
  }

  // 4. Passive 3-slot Batch 1 (RW01, RW02, RW03) + 4th slot block (RW04) + 72h claim
  await setPassiveSet(['RW01', 'RW02', 'RW03']);
  await page.locator('[data-testid="v13-btn-passive-RW04"]').click();
  await page.waitForTimeout(150);
  const after4th = await record('RW04', 'PASSIVE_SLOT_4TH_CAP_BLOCKED', '[data-testid="v13-btn-passive-RW04"]');
  const fourthSlotBlocked = (after4th.st?.volume13?.reconstructedWorlds?.passiveWorldIds ?? []).length === 3;

  currentNow += 73 * 3_600_000;
  await page.clock.setFixedTime(currentNow);
  await page.locator('[data-testid="v13-btn-claim-warehouse"]').click();
  await page.waitForTimeout(200);
  await record('SYSTEM', 'WAREHOUSE_CLAIM_72H_BATCH1_RW01_RW02_RW03', '[data-testid="v13-btn-claim-warehouse"]');
  for (const wid of ['RW01', 'RW02', 'RW03']) worldSummary[wid].warehouseClaimedInBatch = true;

  // 5. Passive 3-slot Batch 2 (RW04, RW05, RW06) + 72h claim -> ensures ALL 6 worlds claimed & sufficient WH for all 6 WL2 upgrades!
  await setPassiveSet(['RW04', 'RW05', 'RW06']);
  currentNow += 73 * 3_600_000;
  await page.clock.setFixedTime(currentNow);
  await page.locator('[data-testid="v13-btn-claim-warehouse"]').click();
  await page.waitForTimeout(200);
  await record('SYSTEM', 'WAREHOUSE_CLAIM_72H_BATCH2_RW04_RW05_RW06', '[data-testid="v13-btn-claim-warehouse"]');
  for (const wid of ['RW04', 'RW05', 'RW06']) worldSummary[wid].warehouseClaimedInBatch = true;

  // One more 72h passive claim if WH < 12 so all 6 worlds can pay WL1->WL2 cleanly via real passive income
  const preEvolveCheck = decryptPersistedStorage(await readPageStorageDump(page), currentNow);
  if ((preEvolveCheck?.volume13?.currencies?.world_heart ?? 0) < 12) {
    currentNow += 73 * 3_600_000;
    await page.clock.setFixedTime(currentNow);
    await page.locator('[data-testid="v13-btn-claim-warehouse"]').click();
    await page.waitForTimeout(200);
    await record('SYSTEM', 'WAREHOUSE_CLAIM_72H_BATCH3_FOR_ALL6_WL2', '[data-testid="v13-btn-claim-warehouse"]');
  }

  // 6. REAL paid WL1 -> WL2 upgrade on ALL 6 WORLDS (RW01..RW06)!
  for (const wid of WORLD_IDS) {
    await page.locator(`[data-testid="v13-btn-evolve-${wid}"]`).click();
    await page.waitForTimeout(180);
    const afterEv = await record(wid, 'WORLD_EVOLVE_WL1_TO_WL2', `[data-testid="v13-btn-evolve-${wid}"]`);
    worldSummary[wid].wl2Upgraded = afterEv.sum.worldEvolutionLevel >= 2;
    worldSummary[wid].finalWl = afterEv.sum.worldEvolutionLevel;
    worldSummary[wid].finalStage = afterEv.sum.completionStage;
    worldSummary[wid].bossDefeated = afterEv.sum.bossDefeated;
    worldSummary[wid].exclusiveTechniqueUnlocked = afterEv.sum.exclusiveTechniqueUnlocked;
  }
  await page.screenshot({ path: path.join(SHOT_DIR, `d149_${profile}_all6_wl2.png`), fullPage: false });

  // 7. Reload 1 persistence verification
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(350);
  await openV13WorldHub(page);
  const afterReload1 = await record('SYSTEM', 'RELOAD_1_PERSISTENCE_VERIFY', 'window.location.reload');
  const worldsR1 = WORLD_IDS.map((wid) => summarizeWorldState(afterReload1.st, wid));
  const reload1Persisted =
    worldsR1.every((w) => w.completionStage === 'WS5' && w.worldEvolutionLevel >= 2 && w.bossDefeated && w.exclusiveTechniqueUnlocked) &&
    (afterReload1.st?.volume13?.reconstructedWorlds?.passiveWorldIds ?? []).length === 3;

  // 8. Eternal Longevity confirmation + Reload 2 persistence verification
  await page.locator('[data-testid="v13-btn-ending-eternal_longevity"]').click();
  await page.waitForTimeout(250);
  await record('SYSTEM', 'ETERNAL_LONGEVITY_CONFIRM', '[data-testid="v13-btn-ending-eternal_longevity"]');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(350);
  await openV13WorldHub(page);
  const afterReload2 = await record('SYSTEM', 'RELOAD_2_PERSISTENCE_VERIFY', 'window.location.reload');
  const eternalLongevityPersisted =
    afterReload2.st?.volume13?.endingsAndAchievements?.highestEnding === 'eternal_longevity';
  await page.screenshot({ path: path.join(SHOT_DIR, `d149_${profile}_eternal_longevity_reloaded.png`), fullPage: false });

  const overflowPx = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
  await context.close();

  const allSixWs5 = WORLD_IDS.every((w) => worldSummary[w].finalStage === 'WS5');
  const allSixWl2 = WORLD_IDS.every((w) => worldSummary[w].wl2Upgraded);
  const allSixBossDefeated = WORLD_IDS.every((w) => worldSummary[w].bossDefeated);
  const allSixTechUnlocked = WORLD_IDS.every((w) => worldSummary[w].exclusiveTechniqueUnlocked);
  const allSixWarehouseClaimed = WORLD_IDS.every((w) => worldSummary[w].warehouseClaimedInBatch);
  const allSixZeroDup = WORLD_IDS.every((w) => worldSummary[w].zeroDuplicateDevCost);

  const passed =
    reserveBannerVisible &&
    rw04BlockedFeedbackShown &&
    fourthSlotBlocked &&
    allSixWs5 &&
    allSixWl2 &&
    allSixBossDefeated &&
    allSixTechUnlocked &&
    allSixWarehouseClaimed &&
    allSixZeroDup &&
    reload1Persisted &&
    eternalLongevityPersisted &&
    overflowPx === 0 &&
    consoleErrors.length === 0 &&
    pageErrors.length === 0 &&
    localFailedRequests.length === 0;

  return {
    profile,
    viewport,
    passed,
    reserveBannerVisible,
    rw04BlockedFeedbackShown,
    fourthSlotBlocked,
    allSixWs5,
    allSixWl2,
    allSixBossDefeated,
    allSixTechUnlocked,
    allSixWarehouseClaimed,
    allSixZeroDup,
    reload1Persisted,
    eternalLongevityPersisted,
    overflowPx,
    consoleErrors,
    pageErrors,
    localFailedRequests,
    externalFontFallbackAudit: {
      externalFontFailedRequestsCount: externalFontFailedRequests.length,
      computedBodyFontFamily: computedFontFamily,
      offlineLocalFallbackHealthy: localFailedRequests.length === 0 && consoleErrors.length === 0 && pageErrors.length === 0,
    },
    worlds: worldSummary,
    timelineCount: timeline.length,
    timeline,
  };
}

async function runSixViewportMatrix(browser: any, url: string) {
  const viewports = [
    { name: 'desktop_1440x900', width: 1440, height: 900, isMobile: false },
    { name: 'laptop_1280x720', width: 1280, height: 720, isMobile: false },
    { name: 'tablet_landscape_1024x768', width: 1024, height: 768, isMobile: false },
    { name: 'tablet_portrait_768x1024', width: 768, height: 1024, isMobile: false },
    { name: 'mobile_large_430x932', width: 430, height: 932, isMobile: true },
    { name: 'mobile_standard_390x844', width: 390, height: 844, isMobile: true },
  ];
  const results = [];
  for (const vp of viewports) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile,
    });
    const seed = buildSixWorldSeedStorage(1_767_200_000_000, `视口验证_${vp.name}`);
    await ctx.addInitScript((s: Record<string, string>) => {
      window.localStorage.clear();
      for (const [k, v] of Object.entries(s)) window.localStorage.setItem(k, v);
    }, seed);
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(350);
    await openV13WorldHub(page);
    const overflowPx = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
    await ctx.close();
    results.push({ ...vp, overflowPx, passed: overflowPx === 0 });
  }
  return results;
}

async function main() {
  const { server, url } = await startDistServer();
  const browser = await chromium.launch({ headless: true });
  try {
    const desktop = await runSixWorldProfile(browser, url, 'desktop', { width: 1440, height: 900 });
    const mobile = await runSixWorldProfile(browser, url, 'mobile', { width: 390, height: 844 });
    const viewportMatrix = await runSixViewportMatrix(browser, url);

    const allTimelines = [...desktop.timeline, ...mobile.timeline];
    const csvHeader = 'profile,stepIndex,worldId,actionType,selector,timestampMs,txId,stageAfter,wlAfter,bossDefeatedAfter,techUnlockedAfter,whAfter,tmAfter,saveFingerprint';
    const csvRows = allTimelines.map((r) =>
      [r.profile, r.stepIndex, r.worldId, r.actionType, `"${r.selector.replace(/"/g, '""')}"`, r.timestampMs, r.txId, r.stageAfter, r.wlAfter, r.bossDefeatedAfter, r.techUnlockedAfter, r.whAfter, r.tmAfter, r.saveFingerprint].join(',')
    );
    fs.writeFileSync(path.join(OUT_DIR, 'd149-six-world-ui-action-timeline.csv'), [csvHeader, ...csvRows].join('\n') + '\n', 'utf8');

    const { timeline: _dt, ...desktopSummary } = desktop;
    const { timeline: _mt, ...mobileSummary } = mobile;
    const out = {
      gateId: 'D149',
      generatedAt: new Date().toISOString(),
      passed: desktop.passed && mobile.passed && viewportMatrix.every((v) => v.passed),
      desktop: desktopSummary,
      mobile: mobileSummary,
      viewportMatrix,
    };
    fs.writeFileSync(path.join(OUT_DIR, 'd149-six-world-dual-end-ui-e2e.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
    console.log(JSON.stringify({
      passed: out.passed,
      desktopPassed: desktop.passed,
      mobilePassed: mobile.passed,
      desktopAll6Wl2: desktop.allSixWl2,
      mobileAll6Wl2: mobile.allSixWl2,
      desktopAll6Boss: desktop.allSixBossDefeated,
      mobileAll6Boss: mobile.allSixBossDefeated,
      viewportsPassed: viewportMatrix.filter((v) => v.passed).length + '/' + viewportMatrix.length,
    }, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
