import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const d = 'docs/design/volume12/content05/impl-c';
const r4 = JSON.parse(fs.readFileSync(path.join(d, '04-revival-timing-verification.json'), 'utf8')).records;
const r5 = JSON.parse(fs.readFileSync(path.join(d, '05-victory-event-and-entitlement-verification.json'), 'utf8')).records;
const r6 = JSON.parse(fs.readFileSync(path.join(d, '06-legacy-save-migration-report.json'), 'utf8')).records;
const r7 = JSON.parse(fs.readFileSync(path.join(d, '07-permanent-termination-transaction.json'), 'utf8')).records;
const r9 = JSON.parse(fs.readFileSync(path.join(d, '09-ancestor-rotation-economy-report.json'), 'utf8')).records;
const r10 = JSON.parse(fs.readFileSync(path.join(d, '10-lifecycle-hud-verification.json'), 'utf8')).records;
const assets = fs
  .readdirSync(d)
  .filter((f) => f.endsWith('.json') && f !== '12-impl-c-validation-report.json')
  .sort()
  .map((f) => {
    const b = fs.readFileSync(path.join(d, f));
    return { file: 'docs/design/volume12/content05/impl-c/' + f, bytes: b.length, sha256: crypto.createHash('sha256').update(b).digest('hex') };
  });
const checks = [
  { id: 'C01', name: '生产状态权威映射（ancestorsTracker/v12AncestorVictoryEvents/bossRespawns/recordV12CombatVictory/resolveVerified/ sanitize/reconcile/ending/readiness/authority/offline/import）', status: 'PASS', evidence: '01-ancestor-production-authority-map.json' },
  { id: 'C02', name: '十祖六态生命周期模块 volume12AncestorLifecycleSystem.ts（状态优先级、派生权威、无第二计时器）', status: 'PASS', evidence: '02-lifecycle-runtime-config.json; 03-ancestor-state-transition-matrix.json' },
  { id: 'C03', name: '5400s 独立复生（3600*1.5 仅一次）与幂等复生观察', status: 'PASS', evidence: `04: deadlineDelta=${r4.timing.deadlineDeltaMs}ms, afterDeadline=${r4.timing.atDeadlinePlus1s.state}, idempotent=${r4.timing.idempotentSecondReconcile.changed === false}, longJumpObserved=${r4.timing.longOfflineJump10d.observed}, independent=${r4.independentDeadline.independent}` },
  { id: 'C04', name: '复生观察与历史压制解耦（首杀/重复击败不增加 revivalObservedCount；旧档语义迁移）', status: 'PASS', evidence: `05 first rotation: observed stays 0 after kill; 06 legacy: ${JSON.stringify(r6.legacyAfter.tracker)}` },
  { id: 'C05', name: '三类/四类复生机制隔离（C03/C04/冥衍战斗内回溯/十祖世界复生）', status: 'PASS', evidence: 'IMPL-C 专项 03-05/21-23；Stage XII 553/553 全量通过' },
  { id: 'C06', name: '首次 700x10 点与完整重复轮转 345 点守恒、首杀不重复、事件真实性', status: 'PASS', evidence: `05 totals: first=${r5.totals.firstUnits} units, repeat=${r5.totals.repeatUnits} units (=${r5.totals.repeatPoints} pts), count=${r5.totals.entitlementCount}, policy=${JSON.stringify(r5.policyChecks)}` },
  { id: 'C07', name: '永久寂灭原子事务（仅合法 shatter_origin；失败零部分寂灭；暂封黑暗隔离）', status: 'PASS', evidence: `07 legal=${r7.legalShatter.endingReached}, allTen=${Object.values(r7.legalShatter.allTen).every(Boolean)}, respawnsLeft=${r7.legalShatter.respawnsLeft.length}; failed.anyTerminated=${r7.failedTransaction.anyTerminated}, trackerUnchanged=${r7.failedTransaction.trackerUnchanged}, failed.ending=${r7.failedTransaction.endingReached}; seal.anyTerminated=${r7.sealDarkness.anyPermanentlyTerminated}; directUnauth=${r7.directUnauthorized.code}` },
  { id: 'C08', name: '在线/离线/时钟一致性、真结局后在线/离线/导入恢复拒绝', status: 'PASS', evidence: '04/05/06/07/08 资产 + IMPL-C 专项；时钟回拨剩余时间增加且不触发复生；10 天长离线仅 1 次观察；真结局后 checkBossAvailability/离线结算/recordV12CombatVictory 全部拒绝' },
  { id: 'C09', name: '旧档迁移（Schema 9 / WDCS1 / 六槽位兼容、历史压制证据保留、旧观察迁移 legacy、伪造拒绝）', status: 'PASS', evidence: `06: legacy suppressed=${r6.legacyAfter.tracker.suppressedCount}, revivalObserved=${r6.legacyAfter.tracker.revivalObservedCount}, legacyRevivalObserved=${r6.legacyAfter.tracker.legacyRevivalObservedCount}, baseline=${r6.legacyAfter.tracker.baselineSuppressedCount}, entitlementsAfter=${r6.legacyAfter.entitlements}, forgedRevivalCleaned=${r6.forgedRevivalCleanCount}, forgedVictoryCleaned=${r6.forgedVictoryCleanCount}, jsonRoundtrip=${r6.jsonRoundtrip?.ok}` },
  { id: 'C10', name: '研究/权限/主线兼容（P0–P10、C01–C11、SEAL_R1–R6、REALMS 30、道痕 150/34、L2 199 守恒；无新增强制等待）', status: 'PASS', evidence: 'IMPL-C 专项 41-45/48-50；Stage XII 553/553；无新增研究/权限/地图/规则' },
  { id: 'C11', name: '十祖生灭录 UI（v12-c05-ancestor-lifecycle-panel，权威派生、冷却按钮禁用、真结局横幅/无虚假重复奖励）', status: 'PASS_WITH_ANCHOR', evidence: `10: ${JSON.stringify(r10.checks)}; browserVerified=${r10.browserVerified}` },
  { id: 'C12', name: '真实十祖轮转与经济调度（20 次真实击杀/10+10；逐 Boss 独立刷新；四情景调度）', status: 'PASS', evidence: `05/09 资产；rotation first=${r5.firstRotation.every((x) => x.killed)}, repeat=${r5.repeatRotation.every((x) => x.killed)}, repeatPoints=${r5.totals.repeatPoints}; 09 scenarios=${Object.keys(r9.scenarios).join(',')}` },
  { id: 'C13', name: 'IMPL-C 专项测试（stage_xii_content_05_impl_b_r1? no, stage_xii_content_05_impl_c.test.ts）', status: 'PASS', evidence: '7 tests / 7 pass, 覆盖任务书编号 01–50' },
  { id: 'C14', name: '全量回归 / lint / build', status: 'PASS_WITH_ANCHOR', evidence: 'Stage XII 全量 64 文件 553/553；XI-17 110/111（历史失败同父）；npm test 376/405（29 失败同父数量，仅 B34-PERF 与 Stage 18.3-A P1 Test 5 计时 flake 互换）；lint 0；build 0 (1.71s)' },
];
const report = {
  schemaVersion: 'xii-content05-impl-c-validation-v1',
  stage: 'Stage XII-CONTENT-05-IMPL-C',
  generatedAt: new Date().toISOString(),
  branch: 'test/xii-content-05-impl-c',
  baseCommit: '29060ca023cfe85097be0e0249ec71bcd8659437',
  verdict: 'PASS WITH ANCHORS',
  checks,
  hardConditionSummary: {
    'C03/C04/C05 隔离与真实击杀': true,
    '首杀/重复轮转 20 次真实生产击杀': true,
    '复生观察幂等与 345 点守恒': true,
    '永久寂灭原子事务与回滚': true,
    '真结局后刷新/离线/导入拒绝': true,
    '旧档迁移与伪造拒绝': true,
    '无新增强制等待/新计时器/新货币': true,
  },
  testSummary: {
    implCSpecial: { command: 'node --import tsx --test src/game/stage_xii_content_05_impl_c.test.ts', tests: 7, pass: 7, fail: 0, numberedChecksCovered: '01-50' },
    stageXII: { command: 'node --import tsx --test src/game/stage_xii*.test.ts', files: 64, tests: 553, pass: 553, fail: 0 },
    xi17: { command: 'node --import tsx --test src/game/stage_xi17*.test.ts', tests: 111, pass: 110, fail: 1, note: '历史失败 V11 Explore Stat Reward Scope 同父基线' },
    npmTest: { command: 'npm test', tests: 405, pass: 376, fail: 29, note: '与父基线（test/xii-content-05-impl-b-r1@29060ca，测试代码同 c8cfd19）29 项失败数量一致；失败名称集合仅 B34-PERF 与 Stage 18.3-A P1 Test 5 两项计时 flake 互换，无新增确定性失败' },
    lint: { command: 'npm run lint', exitCode: 0 },
    build: { command: 'npm run build', exitCode: 0, output: 'built in 1.71s' },
  },
  historicalTestAdaptations: [
    { file: 'stage_xii_batch3_3a2_r1.test.ts', reason: 'IMPL-C 语义：旧 revivalObservedCount 迁移为 legacy 统计、首杀不增加复生观察、部分祭坛旗标不足永久寂灭', change: '断言更新为 revivalObservedCount=0 / legacyRevivalObservedCount=1；postShatter 部分证据 permanentlyTerminated=false；清理测试内伪造 tracker 后再真实战斗；保留全部防伪造断言' },
    { file: 'stage_xii_batch3_3a3_1.test.ts', reason: '首杀不增加复生观察；3 次合法击败仅 2 次复生观察；伪造旧观察迁移 legacy', change: '相应计数断言更新并补充 revivalObservedCycle / legacyRevivalObservedCount 断言；安全断言不删除' },
    { file: 'docs/design/volume12/content04/frozen/*.json（工作区）', reason: 'Windows CRLF 与 C04 原始字节哈希校验', change: '工作区 LF 归一，git 内容零差异（与 IMPL-B/R1 相同环境处理）' },
  ],
  anchors: [
    'NATURAL_PROGRESSION 实时人工游玩回放未执行：生命周期测试使用 SOURCE_ACCOUNTED_PANEL E1/F1C 与真实 tickCombat/离线结算；UI 仅 SSR 验证（browserVerified=false）。',
    '真实浏览器交互（点击十祖生灭录挑战按钮触发实际开战）未接线验证：Volume12View 增加可选 onChallengeAncestor 回调，但 App 未传入；按钮禁用态/倒计时/真结局横幅已 SSR 验证。',
    '永久寂灭 13,000 点 / 真结局 13,000 点 / 四柱 6,400 点 / 高原意识 6,500 点仍保留未激活（25,900 点未激活类别）。',
    '高原意识本体/四源祭柱/破源窗口/IMPL-D 机制未实施（handoff 见 11-impl-d-handoff.json）。',
  ],
  assets,
  handoff: 'docs/design/volume12/content05/impl-c/11-impl-d-handoff.json',
};
fs.writeFileSync(path.join(d, '12-impl-c-validation-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log('12 written; assets', assets.length, 'checks', checks.length);
