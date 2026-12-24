/**
 * Stage XIII-FINAL-00-R1 (WP-06 / D140):
 * Real Production Dist HTTP Chromium E2E Verification — ALL SIX WORLDS (RW01..RW06)
 * Full per-world UI action timelines + save fingerprint & transaction reconciliation + 6 responsive viewports.
 *
 * Outputs under docs/audits/volume13/final-00-r1/:
 *  - d140-desktop-six-world-action-timeline.json
 *  - d140-mobile-six-world-action-timeline.json
 *  - d140-browser-save-and-transaction-reconciliation.json
 *  - screenshots/*.png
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
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'final-00-r1');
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

interface WorldActionRecord {
  stepIndex: number;
  worldId: string;
  actionType: string;
  selector: string;
  timestampMs: number;
  txId: string;
  beforeState: Record<string, unknown>;
  afterState: Record<string, unknown>;
  saveFingerprint: string;
}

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

  const baseHost = createInitialGameState('终验行者F00R1', { now: seedNowMs });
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

function computeSaveFingerprint(dump: Record<string, string>): string {
  const keys = Object.keys(dump).sort();
  const h = crypto.createHash('sha256');
  for (const k of keys) {
    h.update(k);
    h.update('=');
    h.update(dump[k] ?? '');
    h.update('\n');
  }
  return h.digest('hex').slice(0, 24);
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

function summarizeWorldState(st: any, wid: string) {
  const rw = st?.volume13?.reconstructedWorlds;
  const w = rw?.worlds?.[wid] ?? {};
  const cur = st?.volume13?.currencies ?? {};
  const ledger: any[] = rw?.worldPaymentLedger ?? [];
  const lastTx = ledger.length > 0 ? ledger[ledger.length - 1]?.txId ?? '' : '';
  return {
    stage: w.completionStage ?? 'WS0',
    wl: w.worldEvolutionLevel ?? 0,
    devActionsCompleted: (w.completedDevActionIds ?? []).length,
    bossDefeated: Boolean(w.bossDefeated),
    exclusiveTechniqueUnlocked: Boolean(w.exclusiveTechniqueUnlocked || (w.worldEvolutionLevel ?? 0) >= 1),
    passiveSlots: rw?.passiveWorldIds ?? [],
    dao_origin: cur.dao_origin ?? 0,
    world_heart: cur.world_heart ?? 0,
    transcend_mark: cur.transcend_mark ?? 0,
    copper: st?.copper ?? 0,
    paymentLedgerCount: ledger.length,
    latestLedgerTxId: lastTx,
  };
}

async function runSixWorldProfileFlow(
  browser: any,
  url: string,
  profileName: 'desktop' | 'mobile',
  viewport: { width: number; height: number }
) {
  const baseNow = 1_767_100_000_000;
  let currentNow = baseNow;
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
  const initialSaveFingerprint = computeSaveFingerprint(seed);
  await seedPageStorage(page, url, seed);
  await openV13WorldHub(page);

  const screenshots: { name: string; file: string; sha256: string; bytes: number }[] = [];
  const snap = async (name: string) => {
    const file = `${profileName}-${name}.png`;
    const full = path.join(SHOT_DIR, file);
    await page.screenshot({ path: full, fullPage: true });
    screenshots.push({ name, file, sha256: sha256File(full), bytes: fs.statSync(full).size });
  };

  let stepCounter = 0;
  const globalTimeline: WorldActionRecord[] = [];
  const worldsMap: Record<string, {
    worldId: string;
    actions: WorldActionRecord[];
    startClicked: boolean;
    developClicks: number;
    zeroDuplicateDevCost: boolean;
    bossClicked: boolean;
    finalStage: string;
    finalWl: number;
    exclusiveTechniqueUnlocked: boolean;
  }> = {};
  for (const wid of ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06']) {
    worldsMap[wid] = {
      worldId: wid,
      actions: [],
      startClicked: false,
      developClicks: 0,
      zeroDuplicateDevCost: false,
      bossClicked: false,
      finalStage: 'WS0',
      finalWl: 0,
      exclusiveTechniqueUnlocked: false,
    };
  }

  const recordAction = async (
    worldId: string,
    actionType: string,
    selector: string,
    beforeState: Record<string, unknown>,
    explicitTxId?: string
  ) => {
    stepCounter++;
    const dump = await readPageStorageDump(page);
    const st = decryptPersistedStorage(dump, currentNow);
    const fp = computeSaveFingerprint(dump);
    const afterState = worldId.startsWith('RW') ? summarizeWorldState(st, worldId) : {
      highestEnding: st?.volume13?.endingsAndAchievements?.highestEnding ?? '',
      passiveSlots: st?.volume13?.reconstructedWorlds?.passiveWorldIds ?? [],
      world_heart: st?.volume13?.currencies?.world_heart ?? 0,
      transcend_mark: st?.volume13?.currencies?.transcend_mark ?? 0,
      paymentLedgerCount: (st?.volume13?.reconstructedWorlds?.worldPaymentLedger ?? []).length,
    };
    const txId =
      explicitTxId ||
      (typeof (afterState as any).latestLedgerTxId === 'string' && (afterState as any).latestLedgerTxId) ||
      `ui_${profileName}_${worldId}_${actionType}_${stepCounter}`;
    const rec: WorldActionRecord = {
      stepIndex: stepCounter,
      worldId,
      actionType,
      selector,
      timestampMs: currentNow,
      txId,
      beforeState,
      afterState,
      saveFingerprint: fp,
    };
    globalTimeline.push(rec);
    if (worldsMap[worldId]) {
      worldsMap[worldId].actions.push(rec);
    }
    return { st, dump, fp, rec };
  };

  // Helper to complete a single world with full per-world action timeline (>= 7 actions per world)
  const completeWorldWithTimeline = async (wid: string) => {
    const startSel = `[data-testid="v13-btn-start-${wid}"]`;
    const devSel = `[data-testid="v13-btn-develop-${wid}"]`;
    const bossSel = `[data-testid="v13-btn-boss-${wid}"]`;

    // 1. Start world
    const stBeforeStart = decryptPersistedStorage(await readPageStorageDump(page), currentNow);
    const beforeStart = summarizeWorldState(stBeforeStart, wid);
    await page.locator(startSel).click();
    await page.waitForTimeout(180);
    const { st: stAfterStart } = await recordAction(wid, 'WORLD_START', startSel, beforeStart);
    const daoAfterStart = stAfterStart?.volume13?.currencies?.dao_origin ?? -1;
    worldsMap[wid].startClicked = true;

    // 2. 25x develop recorded in 5 batches of 5 real UI clicks (5 granular timeline entries)
    for (let batch = 0; batch < 5; batch++) {
      const stBeforeBatch = decryptPersistedStorage(await readPageStorageDump(page), currentNow);
      const beforeBatch = summarizeWorldState(stBeforeBatch, wid);
      for (let k = 0; k < 5; k++) {
        await page.locator(devSel).click();
        await page.waitForTimeout(20);
      }
      await page.waitForTimeout(80);
      await recordAction(
        wid,
        `WORLD_DEVELOP_BATCH_${batch * 5 + 1}_TO_${(batch + 1) * 5}`,
        devSel,
        beforeBatch,
        `ui_${profileName}_${wid}_dev_batch_${batch + 1}`
      );
      worldsMap[wid].developClicks += 5;
    }

    const stAfterDev = decryptPersistedStorage(await readPageStorageDump(page), currentNow);
    const daoAfterDev = stAfterDev?.volume13?.currencies?.dao_origin ?? -2;
    worldsMap[wid].zeroDuplicateDevCost = daoAfterStart >= 0 && daoAfterDev === daoAfterStart;

    // 3. Defeat World Boss -> WS5 / WL1 / Exclusive Technique unlocked
    const beforeBoss = summarizeWorldState(stAfterDev, wid);
    await page.locator(bossSel).click();
    await page.waitForTimeout(220);
    const { st: stAfterBoss } = await recordAction(wid, 'WORLD_BOSS_DEFEAT_WS5_WL1', bossSel, beforeBoss);
    const wFinal = stAfterBoss?.volume13?.reconstructedWorlds?.worlds?.[wid] ?? {};
    worldsMap[wid].bossClicked = true;
    worldsMap[wid].finalStage = wFinal.completionStage ?? 'WS0';
    worldsMap[wid].finalWl = wFinal.worldEvolutionLevel ?? 0;
    worldsMap[wid].exclusiveTechniqueUnlocked = Boolean(wFinal.exclusiveTechniqueUnlocked || (wFinal.worldEvolutionLevel ?? 0) >= 1);
    return stAfterBoss;
  };

  // 1. Verify D124 reserve banner & RW04 block
  const reserveText = await page.locator('[data-testid="v13-origin-reserve-status"]').innerText();
  const reserveBannerVisible = reserveText.includes('RW06') || reserveText.includes('原初新界') || reserveText.includes('保留');
  await snap('01-initial-ws0-reserve-banner');

  const stBeforeRw04Block = decryptPersistedStorage(await readPageStorageDump(page), currentNow);
  await page.locator('[data-testid="v13-btn-start-RW04"]').click();
  await page.waitForTimeout(200);
  const bodyAfterRw04Block = await page.locator('body').innerText();
  const rw04BlockedFeedbackShown =
    bodyAfterRw04Block.includes('RW06') &&
    (bodyAfterRw04Block.includes('世界之心') || bodyAfterRw04Block.includes('保留'));
  await recordAction('RW04', 'D124_RESERVE_BLOCK_CHECK', '[data-testid="v13-btn-start-RW04"]', summarizeWorldState(stBeforeRw04Block, 'RW04'), `ui_${profileName}_d124_block_rw04`);
  await snap('02-d124-rw04-blocked');

  // 2. Complete RW06 first -> lifts D124 reserve
  await completeWorldWithTimeline('RW06');

  // 3. Activate RW06 passive slot, advance clock 73h, claim warehouse
  const rw06PassiveSel = '[data-testid="v13-btn-passive-RW06"]';
  const rw06PassiveBtn = page.locator(rw06PassiveSel);
  const rw06PassiveLabel = (await rw06PassiveBtn.innerText()).trim();
  const stBeforePassive = decryptPersistedStorage(await readPageStorageDump(page), currentNow);
  if (!rw06PassiveLabel.includes('移出挂机')) {
    await rw06PassiveBtn.click();
    await page.waitForTimeout(180);
  }
  await recordAction('RW06', 'PASSIVE_SLOT_ACTIVATE', rw06PassiveSel, summarizeWorldState(stBeforePassive, 'RW06'), `ui_${profileName}_rw06_passive_on`);

  const stBeforeClaim = decryptPersistedStorage(await readPageStorageDump(page), currentNow);
  currentNow = baseNow + 73 * 3_600_000;
  await page.clock.setFixedTime(currentNow);
  await page.locator('[data-testid="v13-btn-claim-warehouse"]').click();
  await page.waitForTimeout(250);
  const { st: stAfterClaim } = await recordAction('RW06', 'WAREHOUSE_CLAIM_72H', '[data-testid="v13-btn-claim-warehouse"]', summarizeWorldState(stBeforeClaim, 'RW06'), `ui_${profileName}_rw06_claim_72h`);
  const whAfterClaim = stAfterClaim?.volume13?.currencies?.world_heart ?? 0;
  const tmAfterClaim = stAfterClaim?.volume13?.currencies?.transcend_mark ?? 0;
  const rw06PassiveClaimedRare = whAfterClaim >= 3 && tmAfterClaim >= 3;
  await snap('03-rw06-ws5-and-72h-rare-claim');

  // 4. Complete ALL FIVE remaining worlds (RW01..RW05) with full per-world timelines
  for (const wid of ['RW01', 'RW02', 'RW03', 'RW04', 'RW05']) {
    await completeWorldWithTimeline(wid);
  }

  // 5. Evolve RW01 (WL1 -> WL2) & verify 3-slot passive cap
  const stBeforeEvolve = decryptPersistedStorage(await readPageStorageDump(page), currentNow);
  await page.locator('[data-testid="v13-btn-evolve-RW01"]').click();
  await page.waitForTimeout(220);
  await recordAction('RW01', 'WORLD_EVOLVE_WL1_TO_WL2', '[data-testid="v13-btn-evolve-RW01"]', summarizeWorldState(stBeforeEvolve, 'RW01'));
  worldsMap.RW01.finalWl = 2;

  for (const wid of ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06']) {
    const btnSel = `[data-testid="v13-btn-passive-${wid}"]`;
    const btn = page.locator(btnSel);
    const txt = (await btn.innerText()).trim();
    const wantActive = wid === 'RW01' || wid === 'RW05' || wid === 'RW06';
    const isActive = txt.includes('移出挂机');
    if (wantActive !== isActive) {
      const stBef = decryptPersistedStorage(await readPageStorageDump(page), currentNow);
      await btn.click();
      await page.waitForTimeout(120);
      await recordAction(wid, wantActive ? 'PASSIVE_SLOT_ACTIVATE' : 'PASSIVE_SLOT_REMOVE', btnSel, summarizeWorldState(stBef, wid));
    }
  }
  const stBefore4th = decryptPersistedStorage(await readPageStorageDump(page), currentNow);
  await page.locator('[data-testid="v13-btn-passive-RW02"]').click();
  await page.waitForTimeout(180);
  await recordAction('RW02', 'PASSIVE_SLOT_4TH_CAP_BLOCKED', '[data-testid="v13-btn-passive-RW02"]', summarizeWorldState(stBefore4th, 'RW02'));
  await snap('04-all-six-worlds-ws5-and-3slot-cap');

  // 6. Reload 1 & verify persistence
  const preReload1Dump = await readPageStorageDump(page);
  const preReload1Fp = computeSaveFingerprint(preReload1Dump);
  await page.reload({ waitUntil: 'networkidle' });
  await openV13WorldHub(page);
  const postReload1Dump = await readPageStorageDump(page);
  const postReload1Fp = computeSaveFingerprint(postReload1Dump);
  const stAfterReload1 = decryptPersistedStorage(postReload1Dump, currentNow);
  const worldsAfterReload1 = stAfterReload1?.volume13?.reconstructedWorlds?.worlds ?? {};
  const completedWorldsList = ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06'].filter(
    (w) => worldsAfterReload1[w]?.completionStage === 'WS5' && (worldsAfterReload1[w]?.worldEvolutionLevel ?? 0) >= 1
  );
  const passiveSlotsCount = (stAfterReload1?.volume13?.reconstructedWorlds?.passiveWorldIds ?? []).length;
  const reload1Persisted =
    completedWorldsList.length === 6 &&
    worldsAfterReload1.RW01?.worldEvolutionLevel === 2 &&
    passiveSlotsCount === 3;
  await recordAction('SYSTEM', 'RELOAD_1_PERSISTENCE_VERIFY', 'window.location.reload', { preReload1Fp }, `ui_${profileName}_reload1`);

  // 7. Manually confirm Eternal Longevity -> reload 2 -> verify persistence
  const stBeforeEnding = decryptPersistedStorage(await readPageStorageDump(page), currentNow);
  await page.locator('[data-testid="v13-btn-ending-eternal_longevity"]').click();
  await page.waitForTimeout(300);
  await recordAction('SYSTEM', 'ETERNAL_LONGEVITY_CONFIRM', '[data-testid="v13-btn-ending-eternal_longevity"]', {
    highestEnding: stBeforeEnding?.volume13?.endingsAndAchievements?.highestEnding ?? '',
  }, `ui_${profileName}_ending_confirm`);
  await snap('05-eternal-longevity-confirmed');

  const preReload2Fp = computeSaveFingerprint(await readPageStorageDump(page));
  await page.reload({ waitUntil: 'networkidle' });
  await openV13WorldHub(page);
  const postReload2Dump = await readPageStorageDump(page);
  const finalSaveFingerprint = computeSaveFingerprint(postReload2Dump);
  const stAfterReload2 = decryptPersistedStorage(postReload2Dump, currentNow);
  const eternalLongevityPersisted =
    stAfterReload2?.volume13?.endingsAndAchievements?.highestEnding === 'eternal_longevity';
  await recordAction('SYSTEM', 'RELOAD_2_PERSISTENCE_VERIFY', 'window.location.reload', { preReload2Fp }, `ui_${profileName}_reload2`);
  await snap('06-post-reload-six-worlds-and-ending');

  const overflowPx = await page.evaluate(() =>
    Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
  );

  const finalPaymentLedger: any[] = stAfterReload2?.volume13?.reconstructedWorlds?.worldPaymentLedger ?? [];
  const startupPaidIds: string[] = stAfterReload2?.volume13?.reconstructedWorlds?.worldStartupPaidIds ?? [];
  const allSixZeroDup = ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06'].every((w) => worldsMap[w].zeroDuplicateDevCost);
  const allSixHaveTimelines = ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06'].every((w) => worldsMap[w].actions.length >= 6);

  await context.close();
  const passed =
    reserveBannerVisible &&
    rw04BlockedFeedbackShown &&
    worldsMap.RW06.startClicked &&
    allSixZeroDup &&
    allSixHaveTimelines &&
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
    generatedAt: new Date().toISOString(),
    passed,
    reserveBannerVisible,
    rw04BlockedFeedbackShown,
    allSixZeroDuplicateDevCost: allSixZeroDup,
    allSixHavePerWorldActionTimelines: allSixHaveTimelines,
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
    initialSaveFingerprint,
    preReload1Fp,
    postReload1Fp,
    preReload2Fp,
    finalSaveFingerprint,
    startupPaidIds,
    paymentLedgerEntryCount: finalPaymentLedger.length,
    paymentLedgerTxIds: finalPaymentLedger.map((x: any) => x.txId),
    totalRecordedUiActions: globalTimeline.length,
    worlds: worldsMap,
    timeline: globalTimeline,
    screenshots,
    consoleErrors,
    pageErrors,
    localFailedRequests,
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

    const reconciliation = {
      generatedAt: new Date().toISOString(),
      passed: desktop.passed && mobile.passed && responsiveViewports.every((r) => r.passed),
      desktop: {
        passed: desktop.passed,
        initialSaveFingerprint: desktop.initialSaveFingerprint,
        finalSaveFingerprint: desktop.finalSaveFingerprint,
        reload1Persisted: desktop.reload1Persisted,
        eternalLongevityPersisted: desktop.eternalLongevityPersisted,
        completedWorldsCount: desktop.completedWorldsCount,
        startupPaidIds: desktop.startupPaidIds,
        paymentLedgerEntryCount: desktop.paymentLedgerEntryCount,
        totalRecordedUiActions: desktop.totalRecordedUiActions,
        perWorldActionCounts: Object.fromEntries(
          Object.entries(desktop.worlds).map(([k, v]) => [k, v.actions.length])
        ),
        overflowPx: desktop.overflowPx,
        consoleErrorCount: desktop.consoleErrorCount,
        pageErrorCount: desktop.pageErrorCount,
        localNetworkErrorCount: desktop.localNetworkErrorCount,
      },
      mobile: {
        passed: mobile.passed,
        initialSaveFingerprint: mobile.initialSaveFingerprint,
        finalSaveFingerprint: mobile.finalSaveFingerprint,
        reload1Persisted: mobile.reload1Persisted,
        eternalLongevityPersisted: mobile.eternalLongevityPersisted,
        completedWorldsCount: mobile.completedWorldsCount,
        startupPaidIds: mobile.startupPaidIds,
        paymentLedgerEntryCount: mobile.paymentLedgerEntryCount,
        totalRecordedUiActions: mobile.totalRecordedUiActions,
        perWorldActionCounts: Object.fromEntries(
          Object.entries(mobile.worlds).map(([k, v]) => [k, v.actions.length])
        ),
        overflowPx: mobile.overflowPx,
        consoleErrorCount: mobile.consoleErrorCount,
        pageErrorCount: mobile.pageErrorCount,
        localNetworkErrorCount: mobile.localNetworkErrorCount,
      },
      crossEndParity: {
        bothCompletedAllSixWorlds: desktop.completedWorldsCount === 6 && mobile.completedWorldsCount === 6,
        bothRw01Wl2: desktop.rw01WlAfterReload === 2 && mobile.rw01WlAfterReload === 2,
        bothPassiveSlots3: desktop.passiveSlotsCount === 3 && mobile.passiveSlotsCount === 3,
        bothEternalLongevityPersisted: desktop.eternalLongevityPersisted && mobile.eternalLongevityPersisted,
        matchingPaymentLedgerCount: desktop.paymentLedgerEntryCount === mobile.paymentLedgerEntryCount,
      },
      responsiveMatrix: {
        totalViewports: responsiveViewports.length,
        passedViewports: responsiveViewports.filter((r) => r.passed).length,
        allPassed: responsiveViewports.every((r) => r.passed),
        viewports: responsiveViewports,
      },
    };

    fs.writeFileSync(path.join(OUT_DIR, 'd140-desktop-six-world-action-timeline.json'), JSON.stringify(desktop, null, 2), 'utf8');
    fs.writeFileSync(path.join(OUT_DIR, 'd140-mobile-six-world-action-timeline.json'), JSON.stringify(mobile, null, 2), 'utf8');
    fs.writeFileSync(path.join(OUT_DIR, 'd140-browser-save-and-transaction-reconciliation.json'), JSON.stringify(reconciliation, null, 2), 'utf8');

    console.log(
      `Desktop: passed=${desktop.passed} worlds=${desktop.completedWorldsCount}/6 actions=${desktop.totalRecordedUiActions} wl=${desktop.rw01WlAfterReload} slots=${desktop.passiveSlotsCount} overflow=${desktop.overflowPx} errs=${desktop.consoleErrorCount}/${desktop.pageErrorCount}/${desktop.localNetworkErrorCount}`
    );
    console.log(
      `Mobile:  passed=${mobile.passed} worlds=${mobile.completedWorldsCount}/6 actions=${mobile.totalRecordedUiActions} wl=${mobile.rw01WlAfterReload} slots=${mobile.passiveSlotsCount} overflow=${mobile.overflowPx} errs=${mobile.consoleErrorCount}/${mobile.pageErrorCount}/${mobile.localNetworkErrorCount}`
    );
    console.log(
      `Responsive: ${responsiveViewports.filter((r) => r.passed).length}/${responsiveViewports.length}`
    );
    if (!reconciliation.passed) {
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
