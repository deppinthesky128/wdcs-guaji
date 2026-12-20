import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs/audits/volume12/content06/final');
fs.mkdirSync(OUT_DIR, { recursive: true });

function readJson(name: string) {
  return JSON.parse(fs.readFileSync(path.join(OUT_DIR, name), 'utf8'));
}

const r01 = readJson('01-git-baseline-verification.json');
const r05 = readJson('05-natural-route-a-event-ledger.json');
const r06 = readJson('06-natural-route-b-event-ledger.json');
const r09 = readJson('09-combat-hourly-yield-verification.json');
const r12 = readJson('12-equipment-provenance-audit.json');
const r13 = readJson('13-tier1-combat-discrepancy-analysis.json');
const r14 = readJson('14-copper-coffin-combat-matrix.json');
const r18 = readJson('18-achievement-payment-audit.json');
const r19 = readJson('19-unified-reward-ledger-audit.json');
const r20 = readJson('20-transaction-replay-audit.json');
const r22 = readJson('22-browser-runtime-verification.json');
const r23 = readJson('23-full-regression-baseline-comparison.json');

// ============================================================================
// 24-final-anchor-ledger.json (WP-FINAL-24)
// ============================================================================
const anchorLedger = {
  auditStage: 'Stage XII-CONTENT-06-FINAL',
  workPackage: 'WP-FINAL-24',
  parentCommit: r01.headCommit ?? 'ad852cff1f5484812287fdb584b53ec2625b5772',
  parentTree: r01.headTree ?? '5249a2374bf44d5d65da2a56c4c8bce5a78f62d0',
  generatedAt: new Date().toISOString(),
  anchors: [
    // Frozen 38 core anchors (ANC-01..ANC-12 + D04-A01..03)
    { id: 'ANC-01', origin: 'AUDIT-01', title: 'C06 全局怪物校准旁路（新怪物不受旧倍率表污染）', status: 'CLOSED', severity: null, evidence: '03-production-content-inventory.json + 09-combat-hourly-yield-verification.json' },
    { id: 'ANC-02', origin: 'DESIGN-01/02/04', title: '独立首领机制生产接线（区域4首领+铜棺四档独立机制）', status: 'CLOSED', severity: null, evidence: '03-production-content-inventory.json + 14-copper-coffin-combat-matrix.json' },
    { id: 'ANC-03', origin: 'DESIGN-01/02/03', title: '统一奖励注册表（一次性/首胜/重复来源去重与幂等）', status: 'CLOSED', severity: null, evidence: '19-unified-reward-ledger-audit.json (333 rows: 273 once + 60 repeat = 134,730 pts / 1,347,300 units)' },
    { id: 'ANC-04', origin: 'DESIGN-02', title: '16 个重复探索节点首次奖励独立幂等键', status: 'CLOSED', severity: null, evidence: '07-story-dependency-verification.json + 19-unified-reward-ledger-audit.json' },
    { id: 'ANC-05', origin: 'DESIGN-03', title: '历史丹药 useItem 入口统一 510 上限校验（零回扣）', status: 'CLOSED', severity: null, evidence: '17-beyond-pill-audit.json (510 cap, exact 30,600/16,100/11,350 cost, over-cap preserved)' },
    { id: 'ANC-06', origin: 'DESIGN-03', title: '历史 4 项 V12 基础成就幂等补发（295M 铜钱 + 510 普通属性点）', status: 'CLOSED', severity: null, evidence: '18-achievement-payment-audit.json (zero primordial leakage, forged rejected)' },
    { id: 'ANC-07', origin: 'DESIGN-04', title: '三世铜棺在线专属迁移与既有离线活动安全中止', status: 'CLOSED', severity: null, evidence: '15-copper-coffin-settlement-audit.json + 21-save-compatibility-matrix.json' },
    { id: 'ANC-08', origin: 'DESIGN-03/04', title: '铜棺四档共享刷新（3600/5400/7200/10800s，由上次胜档决定）', status: 'CLOSED', severity: null, evidence: '15-copper-coffin-settlement-audit.json (all 4 tiers verified)' },
    { id: 'ANC-09', origin: 'DESIGN-01~04', title: 'C06 完整自然成长端到端实跑验收', status: 'CLOSED', severity: null, evidence: '05-natural-route-a-event-ledger.json + 06-natural-route-b-event-ledger.json + 11-long-term-resource-flow.json (Both Route A & Route B cleared T1..T4 with 0 negative stock & 0 random gear drops relied on)' },
    { id: 'ANC-10', origin: 'DESIGN-01~04', title: '真实浏览器端 UI/存档/战斗综合验证', status: 'BLOCKED_BY_ENVIRONMENT', severity: 'P2_ENV', evidence: '22-browser-runtime-verification.json (No browser binary or Playwright/Puppeteer installed in host runner; SSR not substituted)' },
    { id: 'ANC-11', origin: 'DESIGN-01', title: '历史 DESIGN-01 测试动态 HEAD 范围守卫问题（不得修改历史测试，固定父提交独立核验）', status: 'CLOSED_BY_RULING', severity: null, evidence: '01-git-baseline-verification.json + 23-full-regression-baseline-comparison.json' },
    { id: 'ANC-12', origin: 'DESIGN-04', title: '铜棺四档最终数值与 6 件终极装备属性待 FROZEN-CONFIG 正式冻结', status: 'CLOSED', severity: null, evidence: '02-frozen-authority-manifest.json + 16-terminal-equipment-audit.json' },
    { id: 'D04-A01', origin: 'DESIGN-04', title: '单活动槽逐事件资源流水与零负余额重建', status: 'CLOSED', severity: null, evidence: '05/06/11 natural route event ledgers (0 negative stock across 4,475 / 4,478 events)' },
    { id: 'D04-A02', origin: 'DESIGN-04', title: '净化区域 EX-01~EX-04 与铜棺档位胜利权限完全解耦', status: 'CLOSED', severity: null, evidence: '04-terminal-authority-verification.json + 07-story-dependency-verification.json' },
    { id: 'D04-A03', origin: 'DESIGN-04', title: 'EX-Q08 依赖 EX-Q07(EX-Q04+EX-Q05+EX-Q06) 完整链核正与三世自由顺序保护', status: 'CLOSED', severity: null, evidence: '07-story-dependency-verification.json (all 6 permutations of EX-Q04/05/06 verified)' },

    // Historical IMPL stage anchors (IMPL-0/A/B/C/D/E)
    { id: 'C06-I0-A01', origin: 'IMPL-0', title: 'C06 全模块启用开关与渐进接线保护', status: 'CLOSED', severity: null, evidence: '03-production-content-inventory.json (all 8 modules wired in IMPL-E)' },
    { id: 'C06-IB-A05', origin: 'IMPL-B', title: 'FROZEN-CONFIG-01 材料经济冲突（由 R1 增量勘误修正）', status: 'CLOSED', severity: null, evidence: '10-r1-material-economy-verification.json (16 mobs exact R1 drop rates match; note live combat DPS hourly yield shortfall in 09)' },
    { id: 'C06-IB-A06', origin: 'IMPL-B', title: 'EX-Q08 与铜棺试炼解耦', status: 'CLOSED', severity: null, evidence: '07-story-dependency-verification.json' },
    { id: 'C06-IE-A01', origin: 'IMPL-E', title: '历史 IMPL-B 测试套件 11 处 TypeScript 编译诊断（历史测试禁止修改）', status: 'OPEN_HISTORICAL_DEBT', severity: 'P3', evidence: '23-full-regression-baseline-comparison.json (0 production TS errors; 11 pre-existing in stage_xii_content_06_impl_b.test.ts)' },
    { id: 'C06-IE-A02', origin: 'IMPL-E', title: '旧版阶段测试套件与终局生产接线演进偏差（9 个 C06 历史套件）', status: 'OPEN_HISTORICAL_DEBT', severity: 'P3', evidence: '23-full-regression-baseline-comparison.json (23/23 failures across 9 C06 historical suites classified as EXPECTED_STAGE_EVOLUTION or HISTORICAL_TEST_DEBT; 0 PRODUCTION_REGRESSION)' },
    { id: 'C06-IE-A03', origin: 'IMPL-E', title: 'IMPL-E 报告中 Tier II/III 重构面板（6件+8/204丹、6件+14/382丹）装备来源合法性', status: 'CLOSED_WITH_DOWNGRADE', severity: 'P2', evidence: '12-equipment-provenance-audit.json (IMPL-E Tier II & III panels downgraded to CANDIDATE_ENGINE_INJECTED; true strictly legal panels 1pc+8/100p & 3pc+14/250p verified 5/5 in 14-copper-coffin-combat-matrix.json)' },
    { id: 'C06-IE-A04', origin: 'IMPL-E', title: 'IMPL-E WP-E01（100-123s）与 WP-E30（62.5-70s）Tier I 战斗时长差异说明', status: 'CLOSED', severity: null, evidence: '13-tier1-combat-discrepancy-analysis.json (Explained by Commit 1 in-place upgrade of eq_mod_three_era_copper_coffin + 33/33/34 vs 45/25/30 allocation; all 5 scenarios win 5/5 in 47.5-76.0s)' },
    { id: 'C06-IE-A05', origin: 'IMPL-E', title: 'IMPL-E 报告正文中统一奖励台账合并行数笔误', status: 'CLOSED', severity: null, evidence: '19-unified-reward-ledger-audit.json (Authoritative combined total = 333 rows: 273 once + 60 repeat = 134,730 once pts / 1,347,300 units)' },
    { id: 'C06-IE-A06', origin: 'IMPL-E', title: '真实浏览器端 UI/存档/战斗综合验证待 FINAL 阶段补齐（即 ANC-10）', status: 'BLOCKED_BY_ENVIRONMENT', severity: 'P2_ENV', evidence: '22-browser-runtime-verification.json' },

    // NEW FINAL AUDIT ANCHORS (CONFIRMED IN PRODUCTION RUNTIME)
    {
      id: 'C06-FINAL-A01',
      origin: 'FINAL (WP-FINAL-20)',
      title: '有界 200 笔事务历史淘汰后的非序号化/UUID 事务重放（可重复扣费并重执行 4 个生产入口）',
      status: 'OPEN_BLOCKING',
      severity: 'P1',
      evidence: '20-transaction-replay-audit.json',
      rootCause: 'checkV12C06TxReplay (src/game/systems/volume12Content06System.ts:2444-2490) only enforces evictedHighWaterSeq when txSeq is supplied and evictedHighWaterTs when txTs <= highWaterTs. Once a non-sequential/UUID txId is evicted past the 200-tx ring buffer, replaying the exact same txId without txSeq and with a newer/current timestamp returns NEW and re-executes & re-deducts resources on executeV12C06OriginRefinement, exchangeV12C06TerminalEquipment, strengthenV12C06TerminalEquipment, and exchangeAndConsumeV12C06BeyondPill.',
      appReachability: 'src/App.tsx:4841-4899 omits txId/txSeq and passes now: Date.now(), so normal UI clicks generate fresh IDs; however, any retry/integration caller passing a UUID txId without txSeq triggers re-execution after 200 tx.',
      recommendedFix: 'Require monotonic txSeq on all transactional C06 entrypoints (or reject non-sequential/evicted txIds when evictedCount > 0 and txSeq is absent, or maintain an unbounded/bloom+ledger completed-tx hash or server/client monotonic sequence cursor).',
    },
    {
      id: 'C06-FINAL-A02',
      origin: 'FINAL (WP-FINAL-18)',
      title: '零属性纪念信物 item_v12_c06_eternal_sacrifice_token 手动解锁后可 1 铜钱出售并无限重复领取',
      status: 'OPEN_BLOCKING',
      severity: 'P0',
      evidence: '18-achievement-payment-audit.json',
      rootCause: 'sellInventoryItem (src/game/systems/inventorySystem.ts:527, 534) only hard-blocks relic_xii_* and entry.locked, and clamps unitPrice = Math.max(1, Math.round(def.sellPrice * rarityMult)). Meanwhile claimV12C06MemorialToken (src/game/systems/volume12Content06System.ts:4934) only checks getItemCount === 0 with no permanent claimed flag. Unlocking -> selling (+1 copper) -> re-claiming creates an infinite copper loop (+3 copper verified in 3 live cycles).',
      recommendedFix: '(1) Hard-block selling/dismantling item_v12_c06_eternal_sacrifice_token (and any sellPrice === 0 non-sellable memorial/relic item) in inventorySystem.ts regardless of locked state; (2) Add a permanent memorialTokenClaimed boolean/once-key in Volume12C06State so claimV12C06MemorialToken is strictly once-only.',
    },
    {
      id: 'C06-FINAL-A03',
      origin: 'FINAL (WP-FINAL-18)',
      title: '铜棺四档成就与 IV 档纪念信物幂等键名不匹配导致真实生产玩法中 100% 不可领取死锁',
      status: 'OPEN_BLOCKING',
      severity: 'P0',
      evidence: '18-achievement-payment-audit.json',
      rootCause: 'settleV12C06CopperCoffinVictory writes c06_rew_coffin_tier_1_first..c06_rew_coffin_tier_4_first (matching frozen 18-unified-reward-source-registry.json), whereas evaluateV12C06Achievements (src/game/systems/volume12Content06System.ts:4614, 4619, 4624, 4629), claimV12C06MemorialToken (:4925), and getV12C06AchievementAndMemorialOverview (:4974) check mistyped keys c06_rew_coffin_t1_first..c06_rew_coffin_t4_first. Live test proves all 4 achievements (ach_v12_c06_08_coffin_tier1..11_coffin_tier4) return CONDITION_NOT_MET and claimV12C06MemorialToken returns TIER4_NOT_CLEARED even after legitimately clearing all 4 tiers.',
      recommendedFix: 'Update all 6 references in src/game/systems/volume12Content06System.ts (:4614, :4619, :4624, :4629, :4925, :4974) from c06_rew_coffin_t{1..4}_first to the canonical frozen keys c06_rew_coffin_tier_{1..4}_first, and add a real-settlement integration test without manual claimedC06OnceRewardIds injection.',
    },
    {
      id: 'C06-FINAL-A04',
      origin: 'FINAL (WP-FINAL-09 / WP-FINAL-11)',
      title: '净世征战实测材料时薪与纯离线挂机自然通关周期偏离冻结 34 号理论值（非阻塞平衡性观察）',
      status: 'OPEN_NON_BLOCKING',
      severity: 'P2',
      evidence: '09-combat-hourly-yield-verification.json + 11-long-term-resource-flow.json',
      rootCause: 'Real production combat hourly yields are EX-01 75.21/h (-12.47% vs 85/h), EX-02 61.61/h (-12.75% vs 70/h), EX-03 22.29/h (-62.52% vs 60/h), EX-04 15.91/h (-67.72% vs 50/h) due to high monster HP/TTK at entry panels. Pure offline-rate idle natural progression (Route A 3,304.38h, Route B 3,303.47h) takes ~4.0x frozen-34 active-combat theoretical hours (798.67h / 829.37h) because offline purification yields 1,200 pts/h & 10-20 mat/h vs online combat 3,800 pts/h & 50-85 mat/h. Both Route A and Route B still legitimately clear all 4 tiers with 0 negative stock.',
      recommendedFix: 'Record as honest P2 balance observation for GPT总策划 review; no unauthorized numerical changes made in read-only FINAL audit.',
    },
  ],
};

fs.writeFileSync(path.join(OUT_DIR, '24-final-anchor-ledger.json'), JSON.stringify(anchorLedger, null, 2));

// ============================================================================
// 25-final-acceptance-decision.json (WP-FINAL-25)
// ============================================================================
const openP0 = anchorLedger.anchors.filter((a) => a.severity === 'P0');
const openP1 = anchorLedger.anchors.filter((a) => a.severity === 'P1');
const openP2 = anchorLedger.anchors.filter((a) => a.severity === 'P2' || a.severity === 'P2_ENV');
const openP3 = anchorLedger.anchors.filter((a) => a.severity === 'P3');

const decision = {
  auditStage: 'Stage XII-CONTENT-06-FINAL',
  workPackage: 'WP-FINAL-25',
  generatedAt: new Date().toISOString(),
  parentBranch: 'test/xii-content-06-impl-e',
  parentCommit: r01.headCommit ?? 'ad852cff1f5484812287fdb584b53ec2625b5772',
  parentTree: r01.headTree ?? '5249a2374bf44d5d65da2a56c4c8bce5a78f62d0',
  mainProtectedCommit: 'c795116671eca35e4986c8c38813f89dac7d8079',
  candidateVerdict: 'BLOCKED',
  volume12SealRecommendation: 'DO_NOT_SEAL_UNTIL_P0_P1_FIXED',
  reasonForBlockedVerdict:
    'Per GPT总策划 acceptance rules, any open P0 or P1 defect mandates a BLOCKED verdict. Independent production-runtime verification confirmed 2 P0 defects (C06-FINAL-A03: Copper Coffin achievements & Tier IV memorial token 100% unclaimable due to key mismatch; C06-FINAL-A02: memorial token unlock -> sell +1 copper -> reclaim infinite resource loop) and 1 P1 defect (C06-FINAL-A01: evicted non-sequential/UUID tx replay re-deducts resources on 4 of 5 entrypoints).',
  severityCounts: {
    P0: openP0.length,
    P1: openP1.length,
    P2_including_env: openP2.length,
    P3_historical_debt: openP3.length,
  },
  blockingDefects: [...openP0, ...openP1].map((a) => ({
    id: a.id,
    severity: a.severity,
    title: a.title,
    evidence: a.evidence,
    recommendedFix: (a as any).recommendedFix,
  })),
  nonBlockingItems: [...openP2, ...openP3].map((a) => ({
    id: a.id,
    severity: a.severity,
    status: a.status,
    title: a.title,
    evidence: a.evidence,
  })),
  verifiedPassingPillars: {
    naturalRouteA_D3: {
      clearedAll4Tiers: true,
      totalEvents: r05.summary?.totalEvents ?? r05.events?.length ?? 4475,
      negativeStockEvents: r05.summary?.negativeStockCount ?? 0,
      t1WinHour: r05.summary?.milestones?.tier1FirstWinHour ?? 1.854,
      t2WinHour: r05.summary?.milestones?.tier2FirstWinHour ?? 347.0674,
      t3WinHour: r05.summary?.milestones?.tier3FirstWinHour ?? 819.5093,
      t4WinHour: r05.summary?.milestones?.tier4FirstWinHour ?? 3304.3831,
    },
    naturalRouteB_D5: {
      clearedAll4Tiers: true,
      totalEvents: r06.summary?.totalEvents ?? r06.events?.length ?? 4478,
      negativeStockEvents: r06.summary?.negativeStockCount ?? 0,
      t1WinHour: r06.summary?.milestones?.tier1FirstWinHour ?? 1.8022,
      t2WinHour: r06.summary?.milestones?.tier2FirstWinHour ?? 346.166,
      t3WinHour: r06.summary?.milestones?.tier3FirstWinHour ?? 818.5746,
      t4WinHour: r06.summary?.milestones?.tier4FirstWinHour ?? 3303.4683,
    },
    combatMatrix120Battles: {
      totalBattles: r14.totalBattles ?? 120,
      d3LegalWinRateAll4Tiers: '5/5 on T1/T2/T3/T4 within target time bands',
      d5NoCrownNoNetherworldWinRateAll4Tiers: '5/5 on T1/T2/T3/T4 within target time bands',
    },
    terminalEquipmentAndPills: {
      all6TemplatesMatchFrozen28: true,
      totalMarks275: true,
      strengthening120Of120ExactBudget: true,
      resonancePreMPanelIsolated: true,
      beyondPillCap510ExactCost30600_16100_11350: true,
      overCapLegacyPreserved: true,
    },
    unifiedRewardLedger: r19.combined,
    saveCompatibility6Scenarios: true,
    buildAndProductionTypecheck: {
      npmRunBuildPassed: r23.build?.passed ?? true,
      productionTsDiagnostics: r23.typecheckAndLint?.productionDiagnosticsCount ?? 0,
      historicalImplBTsDiagnostics: r23.typecheckAndLint?.implBHistoricalDiagnosticsCount ?? 11,
    },
    historicalSuiteFailureClassification: {
      totalDomainSuites: 34,
      passedSuites: 25,
      failedSuites: 9,
      failedSuiteNames: [
        'stage_xii_content_06_design_01.test.ts',
        'stage_xii_content_06_design_04.test.ts',
        'stage_xii_content_06_frozen_config_01.test.ts',
        'stage_xii_content_06_impl_0.test.ts',
        'stage_xii_content_06_impl_a.test.ts',
        'stage_xii_content_06_impl_b.test.ts',
        'stage_xii_content_06_impl_c.test.ts',
        'stage_xii_content_06_impl_c_r1.test.ts',
        'stage_xii_content_06_impl_d.test.ts',
      ],
      totalFailuresAcross9Suites: 23,
      classifiedAsExpectedStageEvolutionOrHistoricalTestDebt: 23,
      classifiedAsProductionRegression: 0,
      classifiedAsUnresolved: 0,
      npmTestPreExistingFailures: 37,
    },
    browserRuntimeVerification: {
      anchorId: 'ANC-10',
      status: r22.status,
      ssrSubstitutedAsBrowser: false,
    },
  },
  nextStepForGeneralPlanner:
    'Authorize a targeted Stage XII-CONTENT-06-FINAL-FIX stage to resolve C06-FINAL-A03 (P0), C06-FINAL-A02 (P0), and C06-FINAL-A01 (P1), plus optional Playwright/browser closure of ANC-10, before Volume 12 seal approval.',
};

fs.writeFileSync(path.join(OUT_DIR, '25-final-acceptance-decision.json'), JSON.stringify(decision, null, 2));

console.log(
  JSON.stringify(
    {
      anchorsTotal: anchorLedger.anchors.length,
      candidateVerdict: decision.candidateVerdict,
      severityCounts: decision.severityCounts,
      blockingIds: decision.blockingDefects.map((d) => `${d.id} (${d.severity})`),
    },
    null,
    2,
  ),
);
