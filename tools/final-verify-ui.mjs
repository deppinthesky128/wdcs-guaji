// Stage XII-CONTENT-02-FINAL · FINAL-06 browser interaction matrix + SSR supplementary evidence.
// Run: node --import tsx tools/final-verify-ui.mjs
import { mkdirSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { clock } from '../src/game/stage_xii_content_02_player.ts';
Date.now = () => clock;

const { ExplorationView } = await import('../src/components/ExplorationView.tsx');
const { CombatView } = await import('../src/components/CombatView.tsx');
const F = await import('../src/game/testHelpers/fourPolesVerifySamples.ts');
const T = await import('../src/game/testHelpers/tombVerifySamples.ts');
const V = await import('../src/game/data/volume12WorldData.ts');
const { MONSTERS } = await import('../src/game/data/maps.ts');
const BS = await import('../src/game/systems/bossPhaseEngine.ts');
const { computeDerivedStats } = await import('../src/game/systems/statsSystem.ts');

const OUT = 'docs/reports/Stage-XII-CONTENT-02-FINAL-data';
mkdirSync(OUT, { recursive: true });

const BROWSER_PATHS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Mozilla Firefox/firefox.exe',
  'C:/Program Files (x86)/Mozilla Firefox/firefox.exe',
];
const browserChecks = BROWSER_PATHS.map(p => ({ path: p, exists: existsSync(p) }));
let automationLibs = [];
try {
  const nm = readdirSync('node_modules');
  automationLibs = nm.filter(n => /playwright|puppeteer|selenium|chromium|electron$/i.test(n));
} catch { /* ignore */ }
const browserAvailable = browserChecks.some(x => x.exists);

const UI_ITEMS = [
  ['UI01', '第十二卷三入口显示及进入', 'Volume12 map entry / map list UI'],
  ['UI02', '主线节点显示与探索', 'ExplorationView node list + action'],
  ['UI03', '独立支线接取及追踪', 'ExplorationView side quest panel'],
  ['UI04', '先探后接任务追认', 'ExplorationView quest offer after pre-exploration'],
  ['UI05', '多阶段机关题面', 'ExplorationView array puzzle prompt (3/4 stages)'],
  ['UI06', '错答反馈及重新作答', 'ExplorationView wrong answer feedback + retry'],
  ['UI07', '机关阶段进度保存', 'ExplorationView saved puzzle progress'],
  ['UI08', '隐藏事件发现及回应', 'ExplorationView hidden event reply buttons'],
  ['UI09', '重复探索首次奖励', 'ExplorationView repeatable node first reward'],
  ['UI10', '重复探索冷却显示', 'ExplorationView cooldown timer display'],
  ['UI11', '三Boss阶段及特殊机制HUD', 'CombatView HUD for soul/tomb/four guardians'],
  ['UI12', '九件遗物及四项收藏成就', 'ExplorationView relic counter + achievement paid indicator'],
  ['UI13', '三道溯源者称号显示', 'title display / title system'],
  ['UI14', '旧档补探及三通道完成后进入XII-10', 'legacy save backfill + map travel UI'],
].map(([id, content, target]) => ({
  id, content, target, status: browserAvailable ? 'NOT_RUN' : 'NOT_RUN', result: browserAvailable ? 'pending manual/automation run' : 'BLOCKED_BY_BROWSER_ENVIRONMENT', screenshots: [],
}));

// ---------- SSR supplementary evidence (not a substitute for browser interaction) ----------
const ssr = {};
const sFull = F.buildPolesRoute('G2', true).state;
function renderExploration(state, mapId) {
  try { return renderToStaticMarkup(createElement(ExplorationView, { state, initialMapId: mapId })); } catch (e) { return 'SSR_ERROR: ' + String(e.message || e).slice(0, 160); }
}
for (const [mapId, tokens] of [
  ['xii_m01_wan_hun_ferry', ['魂河支线', '遗物']],
  ['xii_m05_myriad_emperor_mausoleum', ['葬坑支线', '三棺封印阵', '遗物']],
  ['xii_m07_east_pole_sunken_star', ['四极支线', '四极坐标阵', '遗物']],
]) {
  const html = renderExploration(sFull, mapId);
  ssr[`exploration:${mapId}`] = { rendered: !html.startsWith('SSR_ERROR'), includes: Object.fromEntries(tokens.map(t => [t, html.includes(t)])), length: html.length };
}
// Puzzle 4-stage prompt / progress SSR (state with array stage) -> ExplorationView contains coord array UI when map m08 selected and stage present.
{
  const sPuz = structuredClone(sFull);
  sPuz.currentMapId = 'xii_m08_four_poles_broken_plain';
  const html = renderExploration(sPuz, 'xii_m08_four_poles_broken_plain');
  ssr.exploration_puzzle = { rendered: !html.startsWith('SSR_ERROR'), includes: { '四极坐标阵': html.includes('四极坐标阵'), '东极阵位': html.includes('东极阵位'), '南极阵位': html.includes('南极阵位'), '西极阵位': html.includes('西极阵位'), '北极阵位': html.includes('北极阵位') }, length: html.length };
}
// Combat HUD for each guardian
const preStates = {
  soul: T.buildTombRoute('C', false).state,
  tomb: T.buildTombRoute('C', false).state,
  four: F.buildPolesRoute('G2', false).state,
};
for (const [key, bossId] of [['soul', 'v12_boss_soul_river_emperor'], ['tomb', 'v12_boss_tomb_coffin_emperor'], ['four', 'v12_boss_four_poles_emperor']]) {
  const boss = MONSTERS[bossId];
  const s = structuredClone(preStates[key]);
  s.combat = { ...(s.combat ?? {}), activeMonsterId: boss.id, monsterHp: boss.hp, monsterMaxHp: boss.hp };
  s.activity = { type: 'combat', mapId: boss.mapId, monsterId: boss.id, targetTier: 'boss', autoContinue: false };
  s.combat.bossPhaseState = BS.initBossPhaseRuntimeState(boss);
  s.combat.bossPhaseState.mechElapsedSec = 1;
  const stats = computeDerivedStats(s);
  let html;
  try { html = renderToStaticMarkup(createElement(CombatView, { state: s, stats })); } catch (e) { html = 'SSR_ERROR: ' + String(e.message || e).slice(0, 160); }
  const tokens = key === 'soul' ? ['魂河侵袭', '输出受压制', '阶段'] : key === 'tomb' ? ['帝尸回生', '复苏次数', '阶段'] : ['四极镇压', '法则压制生效', '阶段'];
  ssr[`combat:${key}`] = { rendered: !html.startsWith('SSR_ERROR'), includes: Object.fromEntries(tokens.map(t => [t, html.includes(t)])), length: html.length };
}
// Title display check: derived title accessor exists but no component consumes it.
{
  const s = structuredClone(sFull);
  // emulate 9-relic achievement state presence via production state fields already in sFull? sFull has 9 relics & 4 achievements after withSides?
  const relicCount = Object.keys(s.volume12?.xiiRelics ?? {}).length;
  const ach = s.volume12?.xiiCollectionAchievements ?? {};
  const htmlExp = renderExploration(s, 'xii_m07_east_pole_sunken_star');
  ssr.titleDisplay = {
    relicCount, collectionAchievementsRewarded: Object.keys(ach).filter(k => ach[k]?.rewarded),
    derivedTitleAccessorReturns: (await import('../src/game/systems/volume12System.ts')).getV12CollectionTitle(s) ?? null,
    explorationHtmlIncludesTitleName: htmlExp.includes('三道溯源者'),
    titleDefinitionInCatalog: Boolean((await import('../src/game/data/titlesData.ts')).TITLE_CATALOG['三道溯源者']),
    titleInCombatBuildUnlocked: (s.combatBuild?.unlockedTitles ?? []).includes('三道溯源者'),
    staticConsumerSearch: 'No component imports getV12CollectionTitle; title is not inserted into TITLE_CATALOG or state.combatBuild.unlockedTitles.',
  };
}

const out = {
  generatedAt: new Date(clock).toISOString(),
  browserEnvironment: {
    platform: process.platform,
    browserExecutablesChecked: browserChecks,
    browserAvailable,
    automationLibrariesFound: automationLibs,
    automationLibrariesExpected: ['playwright', 'puppeteer', 'selenium-webdriver', 'electron'],
    workbuddyCapability: 'No built-in browser automation or desktop GUI tool is available to this CLI session; installing browser binaries/dependencies is prohibited by task constraints (不得擅自修改项目依赖或锁文件).',
    status: browserAvailable ? 'BROWSER_BINARY_FOUND_BUT_NOT_EXECUTED' : 'BLOCKED_BY_BROWSER_ENVIRONMENT',
    screenshots: [],
  },
  uiItems: UI_ITEMS,
  ssrSupplement: { note: 'SSR/renderToStaticMarkup checks are auxiliary only; they do not substitute for browser interaction acceptance (FINAL-06).', checks: ssr },
  deferredTo: 'If GPT wants browser interaction evidence, transfer to an Agent with real browser capability; required flow and 14-item checklist are listed in uiItems.',
  conclusion: browserAvailable ? 'BROWSER ENV FOUND BUT NOT RUN' : 'BLOCKED_BY_BROWSER_ENVIRONMENT',
};
writeFileSync(`${OUT}/browser-ui-matrix.json`, JSON.stringify(out, null, 2) + '\n');
console.log('UI', JSON.stringify({ browserAvailable, status: out.browserEnvironment.status, ssr: Object.fromEntries(Object.entries(ssr).map(([k, v]) => [k, v.includes ?? v.derivedTitleAccessorReturns ?? v])), titleDisplay: ssr.titleDisplay }));
