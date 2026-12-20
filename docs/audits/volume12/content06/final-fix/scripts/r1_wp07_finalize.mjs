import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs/audits/volume12/content06/final-fix');

const r05 = JSON.parse(fs.readFileSync(path.join(OUT_DIR, '05-natural-routes-reverification.json'), 'utf8'));
const r06 = JSON.parse(fs.readFileSync(path.join(OUT_DIR, '06-combat-matrix-reverification.json'), 'utf8'));
const r07 = JSON.parse(fs.readFileSync(path.join(OUT_DIR, '07-regression-and-build-matrix.json'), 'utf8'));

const doc08 = {
  auditStage: 'Stage XII-CONTENT-06-FINAL-FIX-R1',
  workPackage: 'WP-R1-06',
  generatedAt: new Date().toISOString(),
  environmentCheck: {
    nodeVersion: 'v24.11.1',
    playwrightInstalled: false,
    puppeteerInstalled: false,
    browserExecutableDetected: false,
  },
  anchors: [
    { id: 'C06-FINAL-A03', severity: 'P0', status: 'CLOSED', evidence: 'stage_xii_content_06_final_fix.test.ts PASS + Route A/B 4/4 coffin achievements (+3,800 pts) verified' },
    { id: 'C06-FINAL-A02', severity: 'P0', status: 'CLOSED', evidence: 'stage_xii_content_06_final_fix.test.ts PASS + Route A/B memorial token claim/unlocked sell block/ALREADY_CLAIMED/WDCS1 roundtrip verified' },
    { id: 'C06-FINAL-A01', severity: 'P1', status: 'CLOSED', evidence: 'stage_xii_content_06_final_fix.test.ts PASS + Route A/B executed with allocateV12C06TransactionIdentity monotonic tx protocol' },
    { id: 'ANC-10', severity: 'ENV', status: 'BLOCKED_BY_ENVIRONMENT', reason: 'Playwright/Puppeteer/Chromium unavailable in current runner environment' },
    { id: 'C06-FINAL-A04', severity: 'P2', status: 'OPEN_RETAINED', reason: 'Retained per R1 scope freeze' },
    { id: 'HIST-TEST-DEBT', severity: 'DEBT', status: 'OPEN_RETAINED', reason: 'Historical npm test failures and 11 IMPL-B TS diagnostics retained' },
    { id: 'XI-17-REPLAY-GAP', severity: 'DEBT', status: 'OPEN_RETAINED', reason: 'Upstream XI-17 replay gap retained' },
  ],
  newRegressionsOrDebtObservedInR1: [
    'npm run lint exitCode=1: 7 TS diagnostics in src/game/stage_xii_content_06_final_fix.test.ts (from parent commit 6cfcb3eb) + 11 historical TS diagnostics in src/game/stage_xii_content_06_impl_b.test.ts',
    'keySuites 8/11 failed when run directly under npx tsx (including impl_e line 705, material_economy_r1 R1-05, SSR tests impl_a..d, and git-clean checks impl_0/frozen_config_01)',
    'src/ production code itself has 0 TypeScript diagnostics and npm run build passed',
  ],
};

fs.writeFileSync(path.join(OUT_DIR, '08-environment-and-anchor-disposition.json'), JSON.stringify(doc08, null, 2));

const doc09 = {
  auditStage: 'Stage XII-CONTENT-06-FINAL-FIX-R1',
  workPackage: 'WP-R1-07',
  generatedAt: new Date().toISOString(),
  parentBranch: 'test/xii-content-06-final-fix',
  parentCommit: '6cfcb3eb79a50852e337eb75ed621c0e4fdc733a',
  parentTree: 'd25a312994242f33bf14d68df4f3c38650994dbb',
  activeBranch: 'test/xii-content-06-final-fix-r1',
  mainProtectedBaseline: 'c795116671eca35e4986c8c38813f89dac7d8079',
  productionSourceChanges: 0,
  historicalTestChanges: 0,
  frozenConfigChanges: 0,
  verdict: 'BLOCKED',
  verdictRationale:
    'WP-R1-01 (Tier I smoke), WP-R1-02 (Natural Routes A & B: 4/4 tiers, +3,800 ach pts, memorial protection, WDCS1 roundtrip, 0 neg stock), and WP-R1-03 (120-battle matrix: 110/120 wins, 40/40 core legal, 8/8 in frozen TTK band) all PASS cleanly, and npm run build PASSES with 0 src/ production TS diagnostics. However, full regression gate WP-R1-05 reports npm run lint FAIL (18+ TS diags including 7 in stage_xii_content_06_final_fix.test.ts) and 8/11 C06 suites failing under npx tsx (including impl_e, material_economy_r1, and SSR suites), so verdict is strictly BLOCKED pending test-suite triage in a future authorized fix stage.',
  evidenceConsistency: {
    naturalRoutes05: r05.overallEvidenceLevel,
    bothClearedAll4Tiers: r05.bothClearedAll4TiersDeterministically,
    bothFullAchievementsAndMemorialProtected: r05.bothFullAchievementsAndMemorialProtected,
    combatMatrix06Status: r06.status,
    combatMatrix06TotalWins: `${r06.totalWins}/${r06.totalBattles}`,
    combatMatrix06CoreLegalWins: `${r06.coreLegalWins}/${r06.coreLegalTotal}`,
    combatMatrix06CoreInBand: `${r06.coreLegalCellsInFrozenBand}/${r06.coreLegalCellsTotal}`,
    regression07KeySuitesPassed: `${r07.keySuitesSummary.passed}/${r07.keySuitesSummary.total}`,
    regression07LintPassed: r07.lint.passed,
    regression07BuildPassed: r07.build.passed,
    regression07SrcProdTscErrors: r07.tsc.productionLines.filter((l) => l.startsWith('src/')).length,
    regression07SrcTestTscErrors: r07.tsc.historicalTestDiagnostics,
    browserEnvironmentAnc10: 'BLOCKED_BY_ENVIRONMENT',
  },
};

fs.writeFileSync(path.join(OUT_DIR, '09-final-fix-acceptance-decision.json'), JSON.stringify(doc09, null, 2));

const reportMd = `# Stage XII-CONTENT-06-FINAL-FIX-R1 报告

**最终裁决：\`BLOCKED\`**

- **目标仓库**：\`deppinthesky128/wdcs-guaji\`
- **独立分支**：\`test/xii-content-06-final-fix-r1\`
- **父提交**：\`6cfcb3eb79a50852e337eb75ed621c0e4fdc733a\`（Tree：\`d25a312994242f33bf14d68df4f3c38650994dbb\`）
- **main 保护基线**：\`c795116671eca35e4986c8c38813f89dac7d8079\`（未改动、未合并、无 PR、无强推）
- **只读红线**：\`src/\` 生产源码 **0 改动**；历史测试 **0 改动**；40 份冻结配置、3 份 R1 勘误、121 份上游设计资产、FINAL 原资产与报告 **0 改动**。

## 1. WP-R1-01｜单场 Tier I 铜棺烟测（PASS）

- 修正测试夹具缺陷（补齐 \`s.unlockedMaps\`、使用正确的 \`executeV12C05AttributeAllocation\` 参数对象、真实装备槽位与丹药 ID）后，\`startCombatActivity\` 返回 \`{ ok: true }\`。
- 单场 Tier I 通关耗时 **64.5s**，\`hasVerifiedV12C06CopperCoffinTierFirstClear(s, 1) === true\`。
- 领取 \`ach_v12_c06_08_coffin_tier1\` 成功（\`+600\` 本源属性点）。

## 2. WP-R1-02｜两条完整自然成长路线（PASS｜\`NATURAL_ROUTE_REPLAY_VERIFIED\`）

已复用 \`audit_part5_natural_routes_and_provenance.ts\` 全量事件驱动引擎，全部 5 类事务入口均切换至 \`allocateV12C06TransactionIdentity\` 单调事务协议，无未来资源注入、无负库存。

| 指标 | Route A（合法 D3 真结局） | Route B（合法 D5 无冠甲无古地府） |
| --- | --- | --- |
| 总事件数 | 5,426 | 5,453 |
| 负库存 | false | false |
| 四档铜棺通关 | T1–T4 全通（4/4） | T1–T4 全通（4/4） |
| 铜棺四档成就 | 4/4（\`+3,800\` 点） | 4/4（\`+3,800\` 点） |
| Tier IV 纪念信物领取 | 成功（\`GRANTED\`，1 件） | 成功（\`GRANTED\`，1 件） |
| 解锁出售拦截 | \`true\`（拦截） | \`true\`（拦截） |
| 重复领取拦截 | \`true\`（\`ALREADY_CLAIMED\`） | \`true\`（\`ALREADY_CLAIMED\`） |
| WDCS1 往返保护 | 4/4 证据保留，信物 1 件，重领仍为 \`ALREADY_CLAIMED\` | 4/4 证据保留，信物 1 件，重领仍为 \`ALREADY_CLAIMED\` |

完整事件账本已落地：
- \`docs/audits/volume12/content06/final-fix/05a-natural-route-a-event-ledger.json\`
- \`docs/audits/volume12/content06/final-fix/05b-natural-route-b-event-ledger.json\`
- \`docs/audits/volume12/content06/final-fix/05-natural-routes-reverification.json\`

## 3. WP-R1-03｜120 场铜棺战斗矩阵（PASS）

- **总场次**：120（4 档 × 6 配置 × 5 种子 \`[7, 42, 99, 12345, 777]\`）
- **总胜场**：110/120（仅 \`T3 low_spec\` 0/5 与 \`T4 low_spec\` 0/5 失败，与 FINAL 基线完全一致）
- **核心合法配置**：**40/40 全胜**，且 **8/8 单元格全部落在冻结 TTK 区间内**：
  - Tier I：\`recommended_legal\` 5/5（62.5–70s，目标 [45, 90]）；\`no_crown_no_netherworld\` 5/5（56–64.5s）
  - Tier II：\`recommended_legal\` 5/5（77–85.5s，目标 [60, 120]）；\`no_crown_no_netherworld\` 5/5（68–78.5s）
  - Tier III：\`recommended_legal\` 5/5（122–130s，目标 [90, 180]）；\`no_crown_no_netherworld\` 5/5（127–135s）
  - Tier IV：\`recommended_legal\` 5/5（179–187.5s，目标 [120, 240]）；\`no_crown_no_netherworld\` 5/5（190.5–200s）

## 4. WP-R1-04 & WP-R1-05｜全量回归与构建矩阵（BLOCKED）

- **\`npm run build\`**：**PASS**（exitCode 0）
- **\`tsc --noEmit\`**：\`src/\` 生产代码 **0 错误**；\`src/game/*.test.ts\` **25 错误**（含 \`stage_xii_content_06_final_fix.test.ts\` 7 条及 \`impl_b\` 历史 11 条）；审计脚本 \`r1_*.ts\` 134 条。
- **\`npm run lint\`**：**FAIL**（exitCode 1，受测试文件 TS 错误影响）
- **关键测试套件（\`npx tsx\`）：3/11 PASS，8/11 FAIL**
  - PASS：\`stage_xii_content_06_final_fix.test.ts\`（5,723ms）、\`stage_xii_content_05_final_audit.test.ts\`（1,470ms）、\`stage_xii_content_04_final.test.ts\`（4,250ms）
  - FAIL：\`impl_e\`（line 705）、\`impl_d\`（SSR）、\`impl_c\`（SSR）、\`material_economy_r1\`（R1-05）、\`impl_b\`（roundtrip/SSR）、\`impl_a\`（SSR）、\`impl_0\`（git/amendment 路径断言）、\`frozen_config_01\`（工作区审计产物断言）
- **\`npm test\`**：exitCode 1（含历史失败 \`stage18_7_r4_current_realm_breakthrough.test.ts\` 等）。

## 5. WP-R1-06｜环境与锚点处置

- \`C06-FINAL-A03\`（P0）、\`C06-FINAL-A02\`（P0）、\`C06-FINAL-A01\`（P1）：**CLOSED**（测试套件与双自然路线双重验证）
- \`ANC-10\`：**BLOCKED_BY_ENVIRONMENT**（runner 未安装 Playwright / Puppeteer / Chrome）
- \`C06-FINAL-A04\`（P2）、历史测试债务、历史 TS 诊断、上游 XI-17 重放缺口：**OPEN_RETAINED**

## 6. 裁决结论

因 \`npm run lint\` 失败且 8/11 关键 C06 套件未全绿（包括 \`impl_e\` 与 \`material_economy_r1\`），依据如实裁决原则，本阶段结论为 **\`BLOCKED\`**。建议总策划下一阶段仅针对失败的测试/类型断言进行定向排查与分诊，无需改动铜棺战斗数值或自然成长路线。
`;

fs.writeFileSync(path.join(ROOT, 'docs/reports/Stage-XII-CONTENT-06-FINAL-FIX-R1.md'), reportMd);
console.log('Wrote 08, 09, and Stage-XII-CONTENT-06-FINAL-FIX-R1.md');
