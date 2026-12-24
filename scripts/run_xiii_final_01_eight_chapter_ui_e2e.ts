/**
 * Stage XIII-FINAL-01 (WP-02 / D144 — Highest Priority):
 * Real Production Dist HTTP Chromium Continuous 8-Chapter Pure-UI Playthrough
 * Runs BOTH Desktop (1440x900) and Mobile (390x844) completely independently from
 * a legal Volume 12 true-ending save -> formal UI entry (T00 / Q0) ->
 * Chapters 1..8 (32 mainline maps, 464 mainline nodes, 64 mainline quests, T00..T12, Q0..Q12, FB01).
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import {
  inspectSaveSlot,
} from '../src/game/systems/saveSystem';
import { buildAuthenticV12TrueEndingSeedStorage } from './_v12_true_ending_seed';
import {
  evaluateV13EntryEligibility,
  CH1_OFFICIAL_MAPS,
  CH1_EXPLORATION_NODES,
  CH1_MAIN_QUESTS,
  CH1_BOSSES,
  CH2_MAP_DEFINITIONS,
  CH2_EXPLORATION_NODES,
  CH2_MAIN_QUESTS,
  CH2_BOSSES,
  CH3_MAP_DEFINITIONS,
  CH3_EXPLORATION_NODES,
  CH3_MAIN_QUESTS,
  CH3_BOSSES,
  CH4_OFFICIAL_MAPS,
  CH4_EXPLORATION_NODES,
  CH4_MAIN_QUESTS,
  CH4_BOSSES,
  CH5_MAPS,
  CH5_EXPLORATION_NODES,
  CH5_MAIN_QUESTS,
  CH5_BOSSES,
  CH6_MAPS,
  CH6_EXPLORATION_NODES,
  CH6_MAIN_QUESTS,
  CH6_BOSSES,
  V13_SIX_TRUE_SELF_TRIALS,
  CH7_OFFICIAL_MAPS,
  CH7_EXPLORATION_NODES,
  CH7_PRIMORDIAL_RESEARCH,
  CH7_MAIN_QUESTS,
  CH7_BOSSES,
  CH8_OFFICIAL_MAPS,
  CH8_EXPLORATION_NODES,
  CH8_T12_RITUAL_STAGES,
  CH8_MAIN_QUESTS,
} from '../src/game/volume13';

const require = createRequire(import.meta.url);
const { chromium } = require('R:\\wdcs\\.pw-runner\\node_modules\\playwright');

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'final-01');
const CKPT_DIR = path.join(OUT_DIR, 'checkpoints');
const SHOT_DIR = path.join(OUT_DIR, 'screenshots');
fs.mkdirSync(CKPT_DIR, { recursive: true });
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

function buildLegalV12TrueEndingSeedStorage(seedNowMs: number, playerName: string): Record<string, string> {
  return buildAuthenticV12TrueEndingSeedStorage(seedNowMs, playerName);
}

function hashStr(s: string): string {
  return crypto.createHash('sha256').update(s).digest('hex').slice(0, 24);
}

async function readStorageAndState(page: any): Promise<{
  rawWdcs1: string;
  fingerprint: string;
  hostState: any;
  v13: any;
}> {
  const dump: Record<string, string> = await page.evaluate(() => {
    const out: Record<string, string> = {};
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k) out[k] = window.localStorage.getItem(k) ?? '';
    }
    return out;
  });
  const mem = new Map<string, string>(Object.entries(dump));
  (globalThis as any).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, v); },
    removeItem: (k: string) => { mem.delete(k); },
    clear: () => { mem.clear(); },
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    get length() { return mem.size; },
  };
  const slotKey = Object.keys(dump).find((k) => k.includes('slot_1') || k.includes('save')) ?? '';
  const rawWdcs1 = dump[slotKey] ?? '';
  const inspected = inspectSaveSlot('slot_1', Date.now());
  const hostState = inspected.status === 'VALID' ? inspected.state ?? null : null;
  const v13 = hostState?.volume13 ?? null;
  const fpSource = JSON.stringify({
    unlocked: v13?.unlocked ?? false,
    realmStage: v13?.realmStage ?? null,
    authorityTier: v13?.authorityTier ?? null,
    daoFruit: v13?.daoFruit ?? 0,
    ch1Nodes: v13?.ch1Content?.completedNodeIds?.length ?? 0,
    ch1Mq: v13?.ch1Content?.completedMainQuestIds?.length ?? 0,
    ch2Nodes: v13?.ch2Content?.completedNodeIds?.length ?? 0,
    ch2Mq: v13?.ch2Content?.completedMainQuestIds?.length ?? 0,
    ch3Nodes: v13?.ch3Content?.completedNodeIds?.length ?? 0,
    ch3Mq: v13?.ch3Content?.completedMainQuestIds?.length ?? 0,
    ch4Nodes: v13?.ch4Content?.completedNodeIds?.length ?? 0,
    ch4Mq: v13?.ch4Content?.completedMainQuestIds?.length ?? 0,
    ch5Nodes: v13?.ch5Content?.completedNodeIds?.length ?? 0,
    ch5Mq: v13?.ch5Content?.completedMainQuestIds?.length ?? 0,
    ch6Nodes: v13?.ch6Content?.completedNodeIds?.length ?? 0,
    ch6Mq: v13?.ch6Content?.completedMainQuestIds?.length ?? 0,
    ch7Nodes: v13?.ch7Content?.completedNodeIds?.length ?? 0,
    ch7Mq: v13?.ch7Content?.completedMainQuestIds?.length ?? 0,
    ch8Nodes: v13?.ch8Content?.completedNodeIds?.length ?? 0,
    ch8Mq: v13?.ch8Content?.completedMainQuestIds?.length ?? 0,
    highestEnding: v13?.endingsAndAchievements?.highestEnding ?? null,
  });
  return { rawWdcs1, fingerprint: hashStr(fpSource), hostState, v13 };
}

async function clickTestIdIfVisible(page: any, testId: string, actionCounter: { count: number }): Promise<boolean> {
  const loc = page.locator(`[data-testid="${testId}"]`).first();
  if (!(await loc.isVisible().catch(() => false))) return false;
  if (await loc.isDisabled().catch(() => true)) return false;
  await loc.click({ force: false });
  actionCounter.count++;
  await page.waitForTimeout(4);
  return true;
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

async function openV13Tab(page: any, actionCounter: { count: number }) {
  const continueBtn = page.locator('button:visible', { hasText: '继续修行' }).first();
  if (await continueBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await continueBtn.click();
    actionCounter.count++;
    await page.waitForTimeout(300);
  }
  await dismissDialogs(page);
  let v13Nav = page.locator('button:visible', { hasText: /超脱诸世|^超脱$/ }).first();
  if (!(await v13Nav.isVisible({ timeout: 2500 }).catch(() => false))) {
    const moreBtn = page.locator('button:visible', { hasText: /^更多$/ }).first();
    if (await moreBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await moreBtn.click();
      actionCounter.count++;
      await page.waitForTimeout(200);
      v13Nav = page.locator('button:visible', { hasText: /超脱诸世|^超脱$/ }).first();
    }
  }
  await v13Nav.click();
  actionCounter.count++;
  await page.waitForTimeout(350);
}

interface ChapterReport {
  chapter: number;
  startFingerprint: string;
  endFingerprint: string;
  preReloadFingerprint: string;
  postReloadFingerprint: string;
  reloadPersisted: boolean;
  uiClicksInChapter: number;
  realmStart: string;
  realmEnd: string;
  permissionStart: string;
  permissionEnd: string;
  daoFruitStart: number;
  daoFruitEnd: number;
  nodesCompleted: number;
  nodesTarget: number;
  mainQuestsCompleted: number;
  mainQuestsTarget: number;
  mapsVisitedOrCleared: number;
  mapsTarget: number;
  checkpointFile: string;
  checkpointSha256: string;
  chapterComplete: boolean;
}

async function runProfile(
  browser: any,
  baseUrl: string,
  profile: 'desktop' | 'mobile',
  viewport: { width: number; height: number }
) {
  const seedNowMs = Date.now() - (profile === 'desktop' ? 60_000 : 30_000);
  const seedStorage = buildLegalV12TrueEndingSeedStorage(
    seedNowMs,
    profile === 'desktop' ? '终验桌面行者' : '终验移动行者'
  );

  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    isMobile: profile === 'mobile',
    hasTouch: profile === 'mobile',
  });

  await context.addInitScript((seed: Record<string, string>) => {
    if (!window.sessionStorage.getItem('__v13_f01_8ch_seeded')) {
      window.localStorage.clear();
      for (const [k, v] of Object.entries(seed)) window.localStorage.setItem(k, v);
      window.sessionStorage.setItem('__v13_f01_8ch_seeded', '1');
    }
  }, seedStorage);

  const page = await context.newPage();
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const localFailedRequests: string[] = [];
  let externalFontFailedRequestsCount = 0;

  page.on('console', (msg: any) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err: any) => pageErrors.push(String(err)));
  page.on('requestfailed', (req: any) => {
    const url = req.url();
    if (url.includes('fonts.googleapis.com') || url.includes('fonts.gstatic.com')) {
      externalFontFailedRequestsCount++;
    } else if (url.startsWith(baseUrl)) {
      localFailedRequests.push(`${url} (${req.failure()?.errorText ?? 'failed'})`);
    }
  });

  const actions = { count: 0 };
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(450);

  await openV13Tab(page, actions);
  await page.locator('[data-testid="v13-entry-confirm-panel"]').waitFor({ state: 'visible', timeout: 15000 });
  await page.locator('[data-testid="v13-entry-backup-checkbox"]').check();
  actions.count++;
  await page.locator('[data-testid="v13-entry-confirm-btn"]').click();
  actions.count++;
  await page.locator('[data-testid="v13-tab-worlds_atlas"]').waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(250);

  const afterEntry = await readStorageAndState(page);
  const entryCkptName = `${profile}_entry_wdcs1.txt`;
  fs.writeFileSync(path.join(CKPT_DIR, entryCkptName), afterEntry.rawWdcs1, 'utf8');
  await page.screenshot({ path: path.join(SHOT_DIR, `d144_${profile}_00_entry_t00_q0.png`), fullPage: false });

  await clickTestIdIfVisible(page, 'v13-tab-worlds_atlas', actions);
  await page.waitForTimeout(150);

  const chapters: ChapterReport[] = [];

  const finalizeChapter = async (
    chapter: number,
    startState: Awaited<ReturnType<typeof readStorageAndState>>,
    startClicks: number,
    getCounts: (v13: any) => { nodes: number; nodesTarget: number; mq: number; mqTarget: number; maps: number; mapsTarget: number }
  ) => {
    await page.waitForTimeout(200);
    const pre = await readStorageAndState(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(350);
    await openV13Tab(page, actions);
    await clickTestIdIfVisible(page, 'v13-tab-worlds_atlas', actions);
    await page.waitForTimeout(150);
    const post = await readStorageAndState(page);
    const counts = getCounts(post.v13);
    const ckptFile = `${profile}_ch${chapter}_wdcs1.txt`;
    fs.writeFileSync(path.join(CKPT_DIR, ckptFile), post.rawWdcs1, 'utf8');
    const ckptSha = crypto.createHash('sha256').update(post.rawWdcs1).digest('hex');

    chapters.push({
      chapter,
      startFingerprint: startState.fingerprint,
      endFingerprint: post.fingerprint,
      preReloadFingerprint: pre.fingerprint,
      postReloadFingerprint: post.fingerprint,
      reloadPersisted: pre.fingerprint === post.fingerprint,
      uiClicksInChapter: actions.count - startClicks,
      realmStart: startState.v13?.realmStage ?? 'UNKNOWN',
      realmEnd: post.v13?.realmStage ?? 'UNKNOWN',
      permissionStart: startState.v13?.authorityTier ?? 'UNKNOWN',
      permissionEnd: post.v13?.authorityTier ?? 'UNKNOWN',
      daoFruitStart: startState.v13?.daoFruit ?? 0,
      daoFruitEnd: post.v13?.daoFruit ?? 0,
      nodesCompleted: counts.nodes,
      nodesTarget: counts.nodesTarget,
      mainQuestsCompleted: counts.mq,
      mainQuestsTarget: counts.mqTarget,
      mapsVisitedOrCleared: counts.maps,
      mapsTarget: counts.mapsTarget,
      checkpointFile: `docs/audits/volume13/final-01/checkpoints/${ckptFile}`,
      checkpointSha256: ckptSha,
      chapterComplete:
        counts.nodes === counts.nodesTarget &&
        counts.mq === counts.mqTarget &&
        pre.fingerprint === post.fingerprint,
    });
    console.log(
      `[D144 ${profile.toUpperCase()} CH${chapter}] realm=${post.v13?.realmStage} perm=${post.v13?.authorityTier} df=${post.v13?.daoFruit} nodes=${counts.nodes}/${counts.nodesTarget} mq=${counts.mq}/${counts.mqTarget} reloadOk=${pre.fingerprint === post.fingerprint} clicks=${actions.count - startClicks}`
    );
  };

  // CH1
  {
    const s0 = await readStorageAndState(page);
    const c0 = actions.count;
    await clickTestIdIfVisible(page, 'v13-atlas-chapter-tab-1', actions);
    for (let pass = 0; pass < 4; pass++) {
      for (const m of CH1_OFFICIAL_MAPS) {
        await clickTestIdIfVisible(page, `v13-ch1-map-tab-${m.mapId}`, actions);
        for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === m.mapId)) {
          await clickTestIdIfVisible(page, `v13-btn-ch1-explore-${n.nodeId}`, actions);
        }
        for (const b of CH1_BOSSES.filter((x) => x.mapId === m.mapId)) {
          await clickTestIdIfVisible(page, `v13-btn-ch1-boss-${b.bossId}`, actions);
        }
        for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === m.mapId)) {
          await clickTestIdIfVisible(page, `v13-btn-ch1-mq-${q.questId}`, actions);
        }
      }
      await clickTestIdIfVisible(page, 'v13-btn-ch1-submit-q1', actions);
      await clickTestIdIfVisible(page, 'v13-btn-ch1-claim-dfs01', actions);
      await clickTestIdIfVisible(page, 'v13-btn-ch1-breakthrough-t01', actions);
      await clickTestIdIfVisible(page, 'v13-btn-ch1-closure', actions);
      const cur = await readStorageAndState(page);
      if (
        (cur.v13?.ch1Content?.completedNodeIds?.length ?? 0) === CH1_EXPLORATION_NODES.length &&
        (cur.v13?.ch1Content?.completedMainQuestIds?.length ?? 0) === CH1_MAIN_QUESTS.length &&
        cur.v13?.ch1Content?.chapterClosed
      ) break;
    }
    await finalizeChapter(1, s0, c0, (v13) => ({
      nodes: v13?.ch1Content?.completedNodeIds?.length ?? 0,
      nodesTarget: CH1_EXPLORATION_NODES.length,
      mq: v13?.ch1Content?.completedMainQuestIds?.length ?? 0,
      mqTarget: CH1_MAIN_QUESTS.length,
      maps: CH1_OFFICIAL_MAPS.filter((m) =>
        CH1_EXPLORATION_NODES.some((n) => n.mapId === m.mapId && v13?.ch1Content?.completedNodeIds?.includes(n.nodeId))
      ).length,
      mapsTarget: CH1_OFFICIAL_MAPS.length,
    }));
  }

  // CH2
  {
    const s0 = await readStorageAndState(page);
    const c0 = actions.count;
    await clickTestIdIfVisible(page, 'v13-atlas-chapter-tab-2', actions);
    let curWs = 'present';
    for (let pass = 0; pass < 2; pass++) {
      for (const m of CH2_MAP_DEFINITIONS) {
        await clickTestIdIfVisible(page, `v13-ch2-map-tab-${m.mapId}`, actions);
        const mNodes = CH2_EXPLORATION_NODES.filter((x) => x.mapId === m.mapId);
        for (const n of mNodes) {
          const reqWs = (n as any).requiredWorldState || 'present';
          if (reqWs !== curWs) {
            await clickTestIdIfVisible(page, `v13-btn-ch2-ws-${reqWs}`, actions);
            curWs = reqWs;
          }
          await clickTestIdIfVisible(page, `v13-btn-ch2-explore-${n.nodeId}`, actions);
        }
        if (m.mapId === 'XIII-08') {
          await clickTestIdIfVisible(page, 'v13-btn-ch2-p03-s1', actions);
        }
        for (const b of CH2_BOSSES.filter((x) => x.mapId === m.mapId)) {
          await clickTestIdIfVisible(page, `v13-btn-ch2-boss-${b.bossId}`, actions);
        }
        if (m.mapId === 'XIII-05') {
          await clickTestIdIfVisible(page, 'v13-btn-ch2-anchor-q2', actions);
        }
        if (m.mapId === 'XIII-08') {
          await clickTestIdIfVisible(page, 'v13-btn-ch2-p03-s2', actions);
          await clickTestIdIfVisible(page, 'v13-btn-ch2-trial-q3', actions);
        }
        for (const q of CH2_MAIN_QUESTS.filter((x) => x.mapId === m.mapId)) {
          await clickTestIdIfVisible(page, `v13-btn-ch2-mq-${q.questId}`, actions);
        }
      }
      await clickTestIdIfVisible(page, 'v13-btn-ch2-claim-dfs02', actions);
      await clickTestIdIfVisible(page, 'v13-ch2-map-tab-XIII-08', actions);
      await clickTestIdIfVisible(page, 'v13-btn-ch2-mq-CH2_MQ_08', actions);
      await clickTestIdIfVisible(page, 'v13-btn-ch2-breakthrough-t02', actions);
      const cur = await readStorageAndState(page);
      if (
        (cur.v13?.ch2Content?.completedNodeIds?.length ?? 0) === CH2_EXPLORATION_NODES.length &&
        (cur.v13?.ch2Content?.completedMainQuestIds?.length ?? 0) === CH2_MAIN_QUESTS.length &&
        cur.v13?.realmStage === 'T02'
      ) break;
    }
    await finalizeChapter(2, s0, c0, (v13) => ({
      nodes: v13?.ch2Content?.completedNodeIds?.length ?? 0,
      nodesTarget: CH2_EXPLORATION_NODES.length,
      mq: v13?.ch2Content?.completedMainQuestIds?.length ?? 0,
      mqTarget: CH2_MAIN_QUESTS.length,
      maps: CH2_MAP_DEFINITIONS.filter((m) =>
        CH2_EXPLORATION_NODES.some((n) => n.mapId === m.mapId && v13?.ch2Content?.completedNodeIds?.includes(n.nodeId))
      ).length,
      mapsTarget: CH2_MAP_DEFINITIONS.length,
    }));
  }

  // CH3
  {
    const s0 = await readStorageAndState(page);
    const c0 = actions.count;
    await clickTestIdIfVisible(page, 'v13-atlas-chapter-tab-3', actions);
    let curWs = 'present';
    const exploreCh3MapUI = async (mapId: string) => {
      await clickTestIdIfVisible(page, `v13-btn-ch3-map-${mapId}`, actions);
      for (const n of CH3_EXPLORATION_NODES.filter((x) => x.mapId === mapId)) {
        const reqWs = (n as any).requiredWorldState || 'present';
        if (reqWs !== curWs) {
          await clickTestIdIfVisible(page, `v13-btn-ch3-ws-${reqWs}`, actions);
          curWs = reqWs;
        }
        await clickTestIdIfVisible(page, `v13-btn-ch3-explore-${n.nodeId}`, actions);
      }
    };
    await exploreCh3MapUI('XIII-09');
    await clickTestIdIfVisible(page, 'v13-btn-ch3-q4', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch3-fight-RB07', actions);
    for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-09')) {
      await clickTestIdIfVisible(page, `v13-btn-ch3-mq-${q.questId}`, actions);
    }
    await exploreCh3MapUI('XIII-10');
    await clickTestIdIfVisible(page, 'v13-btn-ch3-fight-RB08', actions);
    for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-10')) {
      await clickTestIdIfVisible(page, `v13-btn-ch3-mq-${q.questId}`, actions);
    }
    await exploreCh3MapUI('XIII-11');
    await clickTestIdIfVisible(page, 'v13-btn-ch3-fight-RB09', actions);
    for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-11')) {
      await clickTestIdIfVisible(page, `v13-btn-ch3-mq-${q.questId}`, actions);
    }
    // Advance CT-B01 on Causal Tree tab via UI
    await clickTestIdIfVisible(page, 'v13-tab-causal_tree', actions);
    for (let i = 0; i < 10; i++) {
      await clickTestIdIfVisible(page, 'v13-btn-causal-advance-CT-B01', actions);
    }
    await clickTestIdIfVisible(page, 'v13-tab-worlds_atlas', actions);
    await clickTestIdIfVisible(page, 'v13-atlas-chapter-tab-3', actions);

    await exploreCh3MapUI('XIII-12');
    await clickTestIdIfVisible(page, 'v13-btn-ch3-p02-s1', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch3-q5', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch3-fight-CB03', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch3-p02-s2', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch3-df-s03', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch3-mq-CH3_MQ_06', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch3-bt-t03', actions);
    await exploreCh3MapUI('XIII-12');
    await clickTestIdIfVisible(page, 'v13-btn-ch3-post-trial', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch3-mq-CH3_MQ_07', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch3-df-s04', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch3-bt-t04', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch3-mq-CH3_MQ_08', actions);

    await finalizeChapter(3, s0, c0, (v13) => ({
      nodes: v13?.ch3Content?.completedNodeIds?.length ?? 0,
      nodesTarget: CH3_EXPLORATION_NODES.length,
      mq: v13?.ch3Content?.completedMainQuestIds?.length ?? 0,
      mqTarget: CH3_MAIN_QUESTS.length,
      maps: CH3_MAP_DEFINITIONS.filter((m) =>
        CH3_EXPLORATION_NODES.some((n) => n.mapId === m.mapId && v13?.ch3Content?.completedNodeIds?.includes(n.nodeId))
      ).length,
      mapsTarget: CH3_MAP_DEFINITIONS.length,
    }));
  }

  // CH4
  {
    const s0 = await readStorageAndState(page);
    const c0 = actions.count;
    await clickTestIdIfVisible(page, 'v13-atlas-chapter-tab-4', actions);
    for (let pass = 0; pass < 2; pass++) {
      for (const m of CH4_OFFICIAL_MAPS) {
        await clickTestIdIfVisible(page, `v13-btn-ch4-map-${m.mapId}`, actions);
        for (const n of CH4_EXPLORATION_NODES.filter((x) => x.mapId === m.mapId)) {
          await clickTestIdIfVisible(page, `v13-btn-ch4-node-${n.nodeId}`, actions);
          if ((n as any).specialRole === 'DAO_CONSTRUCT_ALTAR_Q6') await clickTestIdIfVisible(page, 'v13-btn-ch4-grant-q6', actions);
          if ((n as any).specialRole === 'FUSION_HALL_UNLOCK') await clickTestIdIfVisible(page, 'v13-btn-ch4-unlock-fusion', actions);
          if ((n as any).specialRole === 'DAO_SUPPRESSION_TRIAL_AUTH01_A2') await clickTestIdIfVisible(page, 'v13-btn-ch4-auth01-a2', actions);
          if ((n as any).specialRole === 'DAO_END_TRIAL_Q7_P01_AUTH01_A4') await clickTestIdIfVisible(page, 'v13-btn-ch4-grant-q7', actions);
        }
        for (const b of CH4_BOSSES.filter((x) => x.mapId === m.mapId)) {
          await clickTestIdIfVisible(page, `v13-btn-ch4-boss-${b.bossId}`, actions);
        }
      }
      await clickTestIdIfVisible(page, 'v13-btn-ch4-p01-s1', actions);
      await clickTestIdIfVisible(page, 'v13-btn-ch4-p01-s2', actions);
      await clickTestIdIfVisible(page, 'v13-btn-ch4-claim-dfs05', actions);
      for (const m of CH4_OFFICIAL_MAPS) {
        await clickTestIdIfVisible(page, `v13-btn-ch4-map-${m.mapId}`, actions);
        for (const q of CH4_MAIN_QUESTS.filter((x) => x.mapId === m.mapId)) {
          await clickTestIdIfVisible(page, `v13-btn-ch4-mq-${q.questId}`, actions);
        }
      }
      const cur = await readStorageAndState(page);
      if (
        (cur.v13?.ch4Content?.completedNodeIds?.length ?? 0) === CH4_EXPLORATION_NODES.length &&
        (cur.v13?.ch4Content?.completedMainQuestIds?.length ?? 0) === CH4_MAIN_QUESTS.length &&
        cur.v13?.ch4Content?.dfS05Claimed
      ) break;
    }
    await page.screenshot({ path: path.join(SHOT_DIR, `d144_${profile}_04_ch4_mid.png`), fullPage: false });
    await finalizeChapter(4, s0, c0, (v13) => ({
      nodes: v13?.ch4Content?.completedNodeIds?.length ?? 0,
      nodesTarget: CH4_EXPLORATION_NODES.length,
      mq: v13?.ch4Content?.completedMainQuestIds?.length ?? 0,
      mqTarget: CH4_MAIN_QUESTS.length,
      maps: CH4_OFFICIAL_MAPS.filter((m) =>
        CH4_EXPLORATION_NODES.some((n) => n.mapId === m.mapId && v13?.ch4Content?.completedNodeIds?.includes(n.nodeId))
      ).length,
      mapsTarget: CH4_OFFICIAL_MAPS.length,
    }));
  }

  // CH5
  {
    const s0 = await readStorageAndState(page);
    const c0 = actions.count;
    await clickTestIdIfVisible(page, 'v13-atlas-chapter-tab-5', actions);
    // XIII-17
    await clickTestIdIfVisible(page, 'v13-btn-ch5-map-XIII-17', actions);
    for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17')) {
      await clickTestIdIfVisible(page, `v13-btn-ch5-node-${n.nodeId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch5-boss-RB13', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch5-t05', actions);
    for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17')) {
      await clickTestIdIfVisible(page, `v13-btn-ch5-node-${n.nodeId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch5-q8', actions);
    for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17')) {
      await clickTestIdIfVisible(page, `v13-btn-ch5-node-${n.nodeId}`, actions);
    }
    for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-17')) {
      await clickTestIdIfVisible(page, `v13-btn-ch5-mq-${q.questId}`, actions);
    }
    // XIII-18
    await clickTestIdIfVisible(page, 'v13-btn-ch5-map-XIII-18', actions);
    let step18 = 0;
    for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-18')) {
      if (step18 % 4 === 3) await clickTestIdIfVisible(page, 'v13-btn-ch5-recover-anchor', actions);
      await clickTestIdIfVisible(page, `v13-btn-ch5-node-${n.nodeId}`, actions);
      step18++;
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch5-boss-RB14', actions);
    for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-18')) {
      await clickTestIdIfVisible(page, `v13-btn-ch5-mq-${q.questId}`, actions);
    }
    // XIII-19
    await clickTestIdIfVisible(page, 'v13-btn-ch5-map-XIII-19', actions);
    for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-19')) {
      await clickTestIdIfVisible(page, `v13-btn-ch5-node-${n.nodeId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch5-boss-RB15', actions);
    for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-19')) {
      await clickTestIdIfVisible(page, `v13-btn-ch5-mq-${q.questId}`, actions);
    }
    // XIII-20
    await clickTestIdIfVisible(page, 'v13-btn-ch5-map-XIII-20', actions);
    for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-20')) {
      await clickTestIdIfVisible(page, `v13-btn-ch5-node-${n.nodeId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch5-boss-CB05', actions);
    for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-20')) {
      await clickTestIdIfVisible(page, `v13-btn-ch5-mq-${q.questId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch5-p04', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch5-dfs06', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch5-t06', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch5-close', actions);

    await finalizeChapter(5, s0, c0, (v13) => ({
      nodes: v13?.ch5Content?.completedNodeIds?.length ?? 0,
      nodesTarget: CH5_EXPLORATION_NODES.length,
      mq: v13?.ch5Content?.completedMainQuestIds?.length ?? 0,
      mqTarget: CH5_MAIN_QUESTS.length,
      maps: CH5_MAPS.filter((m) =>
        CH5_EXPLORATION_NODES.some((n) => n.mapId === m.mapId && v13?.ch5Content?.completedNodeIds?.includes(n.nodeId))
      ).length,
      mapsTarget: CH5_MAPS.length,
    }));
  }

  // CH6
  {
    const s0 = await readStorageAndState(page);
    const c0 = actions.count;
    await clickTestIdIfVisible(page, 'v13-atlas-chapter-tab-6', actions);
    // XIII-21
    await clickTestIdIfVisible(page, 'v13-btn-ch6-map-XIII-21', actions);
    for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-21')) {
      await clickTestIdIfVisible(page, `v13-btn-ch6-node-${n.nodeId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch6-boss-RB16', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch6-dfs07', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch6-t07', actions);
    for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-21')) {
      await clickTestIdIfVisible(page, `v13-btn-ch6-node-${n.nodeId}`, actions);
    }
    for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-21')) {
      await clickTestIdIfVisible(page, `v13-btn-ch6-mq-${q.questId}`, actions);
    }
    // XIII-22
    await clickTestIdIfVisible(page, 'v13-btn-ch6-map-XIII-22', actions);
    for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-22')) {
      await clickTestIdIfVisible(page, `v13-btn-ch6-node-${n.nodeId}`, actions);
    }
    for (const t of V13_SIX_TRUE_SELF_TRIALS.slice(0, 4)) {
      await clickTestIdIfVisible(page, `v13-btn-ch6-ts-${t.trialId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch6-boss-RB17', actions);
    for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-22')) {
      await clickTestIdIfVisible(page, `v13-btn-ch6-mq-${q.questId}`, actions);
    }
    // XIII-23
    await clickTestIdIfVisible(page, 'v13-btn-ch6-map-XIII-23', actions);
    for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-23')) {
      await clickTestIdIfVisible(page, `v13-btn-ch6-node-${n.nodeId}`, actions);
    }
    for (const t of V13_SIX_TRUE_SELF_TRIALS.slice(4)) {
      await clickTestIdIfVisible(page, `v13-btn-ch6-ts-${t.trialId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch6-boss-RB18', actions);
    for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-23')) {
      await clickTestIdIfVisible(page, `v13-btn-ch6-mq-${q.questId}`, actions);
    }
    // XIII-24
    await clickTestIdIfVisible(page, 'v13-btn-ch6-map-XIII-24', actions);
    for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24')) {
      await clickTestIdIfVisible(page, `v13-btn-ch6-node-${n.nodeId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch6-boss-CB06', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch6-q9', actions);
    for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24')) {
      await clickTestIdIfVisible(page, `v13-btn-ch6-node-${n.nodeId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch6-p06', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch6-dfs08', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch6-t08', actions);
    for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24')) {
      await clickTestIdIfVisible(page, `v13-btn-ch6-node-${n.nodeId}`, actions);
    }
    for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-24')) {
      await clickTestIdIfVisible(page, `v13-btn-ch6-mq-${q.questId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch6-close', actions);

    await finalizeChapter(6, s0, c0, (v13) => ({
      nodes: v13?.ch6Content?.completedNodeIds?.length ?? 0,
      nodesTarget: CH6_EXPLORATION_NODES.length,
      mq: v13?.ch6Content?.completedMainQuestIds?.length ?? 0,
      mqTarget: CH6_MAIN_QUESTS.length,
      maps: CH6_MAPS.filter((m) =>
        CH6_EXPLORATION_NODES.some((n) => n.mapId === m.mapId && v13?.ch6Content?.completedNodeIds?.includes(n.nodeId))
      ).length,
      mapsTarget: CH6_MAPS.length,
    }));
  }

  // CH7
  {
    const s0 = await readStorageAndState(page);
    const c0 = actions.count;
    await clickTestIdIfVisible(page, 'v13-atlas-chapter-tab-7', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-init', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-xiii24-wh', actions);
    const advanceResearchUI = async (ids: string[]) => {
      for (const rid of ids) {
        for (let step = 0; step < 3; step++) {
          await clickTestIdIfVisible(page, `v13-btn-ch7-pr-${rid}`, actions);
        }
      }
    };
    // XIII-25
    await clickTestIdIfVisible(page, 'v13-btn-ch7-map-XIII-25', actions);
    for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-25')) {
      await clickTestIdIfVisible(page, `v13-btn-ch7-node-${n.nodeId}`, actions);
    }
    await advanceResearchUI(['PR-01', 'PR-02', 'PR-03']);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-boss-RB19', actions);
    for (const q of CH7_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-25')) {
      await clickTestIdIfVisible(page, `v13-btn-ch7-mq-${q.questId}`, actions);
    }
    // XIII-26
    await clickTestIdIfVisible(page, 'v13-btn-ch7-map-XIII-26', actions);
    for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-26')) {
      await clickTestIdIfVisible(page, `v13-btn-ch7-node-${n.nodeId}`, actions);
    }
    await advanceResearchUI(['PR-04', 'PR-05', 'PR-06']);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-boss-RB20', actions);
    for (const q of CH7_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-26')) {
      await clickTestIdIfVisible(page, `v13-btn-ch7-mq-${q.questId}`, actions);
    }
    // XIII-27
    await clickTestIdIfVisible(page, 'v13-btn-ch7-map-XIII-27', actions);
    for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-27')) {
      await clickTestIdIfVisible(page, `v13-btn-ch7-node-${n.nodeId}`, actions);
    }
    await advanceResearchUI(['PR-07', 'PR-08', 'PR-09']);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-boss-RB21', actions);
    for (const q of CH7_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-27')) {
      await clickTestIdIfVisible(page, `v13-btn-ch7-mq-${q.questId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch7-dfs09', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-t09', actions);
    // XIII-28
    await clickTestIdIfVisible(page, 'v13-btn-ch7-map-XIII-28', actions);
    for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-28')) {
      await clickTestIdIfVisible(page, `v13-btn-ch7-node-${n.nodeId}`, actions);
    }
    await advanceResearchUI(['PR-10', 'PR-11']);
    // CT-B07 on Causal Tree tab
    await clickTestIdIfVisible(page, 'v13-tab-causal_tree', actions);
    for (let i = 0; i < 6; i++) {
      await clickTestIdIfVisible(page, 'v13-btn-causal-advance-CT-B07', actions);
    }
    await clickTestIdIfVisible(page, 'v13-tab-worlds_atlas', actions);
    await clickTestIdIfVisible(page, 'v13-atlas-chapter-tab-7', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-map-XIII-28', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-p07-s1', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-boss-CB07', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-q10', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-auth04-a4', actions);
    for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-28')) {
      await clickTestIdIfVisible(page, `v13-btn-ch7-node-${n.nodeId}`, actions);
    }
    await advanceResearchUI(['PR-12']);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-p07-s2', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-dfs10', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch7-t10', actions);
    for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-28')) {
      await clickTestIdIfVisible(page, `v13-btn-ch7-node-${n.nodeId}`, actions);
    }
    for (const q of CH7_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-28')) {
      await clickTestIdIfVisible(page, `v13-btn-ch7-mq-${q.questId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch7-close', actions);

    await finalizeChapter(7, s0, c0, (v13) => ({
      nodes: v13?.ch7Content?.completedNodeIds?.length ?? 0,
      nodesTarget: CH7_EXPLORATION_NODES.length,
      mq: v13?.ch7Content?.completedMainQuestIds?.length ?? 0,
      mqTarget: CH7_MAIN_QUESTS.length,
      maps: CH7_OFFICIAL_MAPS.filter((m) =>
        CH7_EXPLORATION_NODES.some((n) => n.mapId === m.mapId && v13?.ch7Content?.completedNodeIds?.includes(n.nodeId))
      ).length,
      mapsTarget: CH7_OFFICIAL_MAPS.length,
    }));
  }

  // CH8
  {
    const s0 = await readStorageAndState(page);
    const c0 = actions.count;
    await clickTestIdIfVisible(page, 'v13-atlas-chapter-tab-8', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-init', actions);
    // XIII-29
    await clickTestIdIfVisible(page, 'v13-btn-ch8-map-XIII-29', actions);
    for (const n of CH8_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-29')) {
      await clickTestIdIfVisible(page, `v13-btn-ch8-node-${n.nodeId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch8-state-death', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-continuity', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-p05-s1', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-auth06-a2', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-boss-RB22', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-p05-s2', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-auth06-a4', actions);
    for (const q of CH8_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-29')) {
      await clickTestIdIfVisible(page, `v13-btn-ch8-mq-${q.questId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch8-dfs11', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-t11', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-mq-CH8-MQ-03', actions);

    // XIII-30
    await clickTestIdIfVisible(page, 'v13-btn-ch8-map-XIII-30', actions);
    for (const n of CH8_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-30')) {
      await clickTestIdIfVisible(page, `v13-btn-ch8-node-${n.nodeId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch8-formless', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-anchor04', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-auth07-a4', actions);
    // Unlock & upgrade all 7 Authorities to A4 on Authority Hall tab
    await clickTestIdIfVisible(page, 'v13-tab-authority_hall', actions);
    for (const authId of ['AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04', 'AUTH-05', 'AUTH-06', 'AUTH-07']) {
      for (let step = 0; step < 5; step++) {
        await clickTestIdIfVisible(page, `v13-btn-ch3-auth-${authId}`, actions);
      }
    }
    await clickTestIdIfVisible(page, 'v13-tab-worlds_atlas', actions);
    await clickTestIdIfVisible(page, 'v13-atlas-chapter-tab-8', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-map-XIII-30', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-dfs12', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-boss-RB23', actions);
    await clickTestIdIfVisible(page, 'v13-btn-ch8-unify', actions);
    for (const st of CH8_T12_RITUAL_STAGES) {
      await clickTestIdIfVisible(page, `v13-btn-ch8-ritual-${st.stageId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch8-t12', actions);
    for (const q of CH8_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-30')) {
      await clickTestIdIfVisible(page, `v13-btn-ch8-mq-${q.questId}`, actions);
    }

    // XIII-31 & XIII-32
    await clickTestIdIfVisible(page, 'v13-btn-ch8-map-XIII-31', actions);
    for (const n of CH8_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-31')) {
      await clickTestIdIfVisible(page, `v13-btn-ch8-node-${n.nodeId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch8-fb01', actions);
    for (const q of CH8_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-31')) {
      await clickTestIdIfVisible(page, `v13-btn-ch8-mq-${q.questId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch8-map-XIII-32', actions);
    for (const n of CH8_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-32')) {
      await clickTestIdIfVisible(page, `v13-btn-ch8-node-${n.nodeId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch8-boss-RB24', actions);
    for (const q of CH8_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-32')) {
      await clickTestIdIfVisible(page, `v13-btn-ch8-mq-${q.questId}`, actions);
    }
    await clickTestIdIfVisible(page, 'v13-btn-ch8-ending-transcend', actions);
    // Final sweep for any remaining CH8 MQs
    for (const m of CH8_OFFICIAL_MAPS) {
      await clickTestIdIfVisible(page, `v13-btn-ch8-map-${m.mapId}`, actions);
      for (const q of CH8_MAIN_QUESTS.filter((x) => x.mapId === m.mapId)) {
        await clickTestIdIfVisible(page, `v13-btn-ch8-mq-${q.questId}`, actions);
      }
    }

    await page.screenshot({ path: path.join(SHOT_DIR, `d144_${profile}_08_ch8_end.png`), fullPage: false });
    await finalizeChapter(8, s0, c0, (v13) => ({
      nodes: v13?.ch8Content?.completedNodeIds?.length ?? 0,
      nodesTarget: CH8_EXPLORATION_NODES.length,
      mq: v13?.ch8Content?.completedMainQuestIds?.length ?? 0,
      mqTarget: CH8_MAIN_QUESTS.length,
      maps: CH8_OFFICIAL_MAPS.filter((m) =>
        CH8_EXPLORATION_NODES.some((n) => n.mapId === m.mapId && v13?.ch8Content?.completedNodeIds?.includes(n.nodeId))
      ).length,
      mapsTarget: CH8_OFFICIAL_MAPS.length,
    }));
  }

  const finalSnap = await readStorageAndState(page);
  const totalNodesCompleted = chapters.reduce((s, c) => s + c.nodesCompleted, 0);
  const totalNodesTarget = chapters.reduce((s, c) => s + c.nodesTarget, 0);
  const totalMainQuestsCompleted = chapters.reduce((s, c) => s + c.mainQuestsCompleted, 0);
  const totalMainQuestsTarget = chapters.reduce((s, c) => s + c.mainQuestsTarget, 0);
  const totalMapsCleared = chapters.reduce((s, c) => s + c.mapsVisitedOrCleared, 0);
  const totalMapsTarget = chapters.reduce((s, c) => s + c.mapsTarget, 0);
  const allChaptersReloadPersisted = chapters.every((c) => c.reloadPersisted);
  const allChaptersComplete = chapters.every((c) => c.chapterComplete);

  const report = {
    profile,
    viewport,
    generatedAt: new Date().toISOString(),
    independentRunFromLegalV12TrueEnding: true,
    desktopSaveReused: false,
    directStateInjectionUsed: false,
    entryVerified: {
      initialRealm: afterEntry.v13?.realmStage ?? null,
      initialPermission: afterEntry.v13?.authorityTier ?? null,
      v13Unlocked: Boolean(afterEntry.v13?.unlocked),
      entryFingerprint: afterEntry.fingerprint,
      entryCheckpointFile: `docs/audits/volume13/final-01/checkpoints/${entryCkptName}`,
    },
    finalState: {
      realmStage: finalSnap.v13?.realmStage ?? null,
      authorityTier: finalSnap.v13?.authorityTier ?? null,
      daoFruit: finalSnap.v13?.daoFruit ?? 0,
      highestEnding: finalSnap.v13?.endingsAndAchievements?.highestEnding ?? null,
      finalFingerprint: finalSnap.fingerprint,
    },
    totals: {
      totalUiClicks: actions.count,
      totalMapsCleared,
      totalMapsTarget,
      totalNodesCompleted,
      totalNodesTarget,
      totalMainQuestsCompleted,
      totalMainQuestsTarget,
      allChaptersReloadPersisted,
      allChaptersComplete,
    },
    diagnostics: {
      consoleErrorCount: consoleErrors.length,
      pageErrorCount: pageErrors.length,
      localFailedRequestCount: localFailedRequests.length,
      externalFontFailedRequestsCount,
      consoleErrors,
      pageErrors,
      localFailedRequests,
    },
    chapters,
    passed:
      afterEntry.v13?.realmStage === 'T00' &&
      afterEntry.v13?.authorityTier === 'Q0' &&
      totalMapsCleared === 32 &&
      totalNodesCompleted === 464 &&
      totalMainQuestsCompleted === 64 &&
      finalSnap.v13?.realmStage === 'T12' &&
      finalSnap.v13?.authorityTier === 'Q12' &&
      allChaptersReloadPersisted &&
      consoleErrors.length === 0 &&
      pageErrors.length === 0 &&
      localFailedRequests.length === 0,
  };

  await context.close();
  return report;
}

async function main() {
  const profileArg = process.argv.find((a) => a.startsWith('--profile='))?.split('=')[1];
  const runDesktop = !profileArg || profileArg === 'desktop';
  const runMobile = !profileArg || profileArg === 'mobile';

  const { server, url } = await startDistServer();
  const browser = await chromium.launch({ headless: true });
  try {
    if (runDesktop) {
      const desktop = await runProfile(browser, url, 'desktop', { width: 1440, height: 900 });
      fs.writeFileSync(path.join(OUT_DIR, 'd144-desktop-eight-chapter-playthrough.json'), JSON.stringify(desktop, null, 2), 'utf8');
      console.log('D144 DESKTOP DONE:', JSON.stringify({ passed: desktop.passed, totals: desktop.totals, finalState: desktop.finalState }));
    }
    if (runMobile) {
      const mobile = await runProfile(browser, url, 'mobile', { width: 390, height: 844 });
      fs.writeFileSync(path.join(OUT_DIR, 'd144-mobile-eight-chapter-playthrough.json'), JSON.stringify(mobile, null, 2), 'utf8');
      console.log('D144 MOBILE DONE:', JSON.stringify({ passed: mobile.passed, totals: mobile.totals, finalState: mobile.finalState }));
    }

    const desktopPath = path.join(OUT_DIR, 'd144-desktop-eight-chapter-playthrough.json');
    const mobilePath = path.join(OUT_DIR, 'd144-mobile-eight-chapter-playthrough.json');
    if (fs.existsSync(desktopPath) && fs.existsSync(mobilePath)) {
      const desktop = JSON.parse(fs.readFileSync(desktopPath, 'utf8'));
      const mobile = JSON.parse(fs.readFileSync(mobilePath, 'utf8'));
      const checkpointIndex = {
        generatedAt: new Date().toISOString(),
        desktopPassed: desktop.passed,
        mobilePassed: mobile.passed,
        bothIndependentAndVerified:
          desktop.passed &&
          mobile.passed &&
          desktop.entryVerified.entryCheckpointFile !== mobile.entryVerified.entryCheckpointFile,
        desktopCheckpoints: [
          { stage: 'entry', file: desktop.entryVerified.entryCheckpointFile, fingerprint: desktop.entryVerified.entryFingerprint },
          ...desktop.chapters.map((c: any) => ({ stage: `ch${c.chapter}`, file: c.checkpointFile, sha256: c.checkpointSha256, fingerprint: c.endFingerprint })),
        ],
        mobileCheckpoints: [
          { stage: 'entry', file: mobile.entryVerified.entryCheckpointFile, fingerprint: mobile.entryVerified.entryFingerprint },
          ...mobile.chapters.map((c: any) => ({ stage: `ch${c.chapter}`, file: c.checkpointFile, sha256: c.checkpointSha256, fingerprint: c.endFingerprint })),
        ],
      };
      fs.writeFileSync(path.join(OUT_DIR, 'd144-eight-chapter-checkpoint-index.json'), JSON.stringify(checkpointIndex, null, 2), 'utf8');
      console.log('D144 COMBINED SUMMARY:', JSON.stringify({
        desktopPassed: desktop.passed,
        desktopTotals: desktop.totals,
        desktopFinal: desktop.finalState,
        mobilePassed: mobile.passed,
        mobileTotals: mobile.totals,
        mobileFinal: mobile.finalState,
      }, null, 2));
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
