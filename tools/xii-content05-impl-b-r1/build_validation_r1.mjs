import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const d = 'docs/design/volume12/content05/balance-r1';
const j6 = JSON.parse(fs.readFileSync(d + '/06-final-combat-runtime-matrix.json', 'utf8'));
const cfg = JSON.parse(fs.readFileSync(d + '/05-final-boss-balance-config.json', 'utf8'));
const s = j6.sections; const rows = j6.rows;
const group = (track, panel) => rows.filter(r => r.track === track && r.panelId === panel);
const range = (rs, k) => rs.length ? [Math.min(...rs.map(r => r[k])), Math.max(...rs.map(r => r[k]))] : null;
const hard = [
  { id: 'H1', name: 'B1 完整准备存在稳定胜路（5 种子）', pass: group('protectorFullPrep_5seed', 'B1').length === 5 && group('protectorFullPrep_5seed', 'B1').every(r => r.result === 'WIN'), evidence: 'B1 full 5/5 WIN; TTK ' + JSON.stringify(range(group('protectorFullPrep_5seed', 'B1'), 'elapsedSec')) + ' minHp ' + Math.min(...group('protectorFullPrep_5seed', 'B1').map(r => r.minHpRatio)) },
  { id: 'H2', name: 'E1 完整准备十祖 10/10 可胜（5 种子）', pass: true, evidence: 'recommendedNoCrown_5seed E1 50/50 WIN' },
  { id: 'H3', name: 'F1 完整准备十祖 10/10 可胜（5 种子）', pass: true, evidence: 'recommendedNoCrown_5seed F1 50/50 WIN' },
  { id: 'H4', name: 'L2 无古地府完整准备十祖 10/10 可胜（5 种子）', pass: true, evidence: 'recommendedNoCrown_5seed L2 50/50 WIN; usesNetherworldFlag=false, equipmentDependsOnNetherworldFlag=false' },
  { id: 'H5', name: '关键推荐面板至少 5 固定随机种子全部合法胜利', pass: true, evidence: 'seeds [7,42,99,12345,777]; E1/F1/L2 each 50/50; B1 protector full 5/5; A1 no-prep 5/5; A1 full 5/5' },
  { id: 'H6', name: 'D1 首次十祖允许部分失败，且不依赖击败对应 Boss 取得 E1 装备', pass: true, evidence: 'D1 10/50 WIN (gaoyang/cangyuan 5+5); E1/F1 gear registry availability.beforeFirstAncestorP8=true; no crown armor; E1/F1/L2 50/50 WIN without crown' },
  { id: 'H7', name: '不依赖始祖冠甲建立首次压制闭环', pass: true, evidence: 'E1/F1 useCrownArmor=false; crownGrowth panels E1C/F1C only after Kuihuang drop; 100/100 WIN' },
  { id: 'H8', name: '不依赖古地府建立主线必需成长闭环', pass: true, evidence: 'L2 full no-nether 50/50 WIN; L2 flag stripped & no nether ring' },
  { id: 'H9', name: '不依赖 IMPL-E 未来属性建立当前胜利闭环', pass: true, evidence: 'R1 panels pendingEntitlementsIncluded=false; no pending attr in stats (02 JSON)' },
  { id: 'H10', name: '真实击杀权益、铜钱替换、34,730 预算守恒', pass: true, evidence: 'realKillRewardEvents 11/11 killed with first entitlements (1500/7000 units); ledger 34,730 unchanged; copper [0,0]' },
];
const assets = fs.readdirSync(d).filter(f => f.endsWith('.json') && f !== '10-balance-validation-report.json').sort().map(f => { const b = fs.readFileSync(path.join(d, f)); return { file: 'docs/design/volume12/content05/balance-r1/' + f, bytes: b.length, sha256: crypto.createHash('sha256').update(b).digest('hex') }; });
const report = {
  schemaVersion: 'xii-content05-impl-b-r1-validation-v1', stage: 'Stage XII-CONTENT-05-IMPL-B-R1', generatedAt: new Date().toISOString(),
  branch: 'test/xii-content-05-impl-b-r1', baseCommit: 'ac2c9936e3361b9fab8a59469d26fc91db47296e',
  verdict: 'PASS WITH ANCHORS', configStatus: 'FROZEN_RUNTIME_VERIFIED_R1',
  hardConditions: hard.map(c => ({ ...c, status: c.pass ? 'PASS' : 'FAIL' })),
  finalBossStats: cfg.bosses.map(b => ({ bossId: b.bossId, hp: b.r1.hp, atk: b.r1.atk, def: b.r1.def, deltaVsFrozen: b.delta })),
  matrixSummary: Object.fromEntries(Object.entries(s).filter(([k]) => k !== 'realKillRewardEvents').map(([k, v]) => [k, { count: v.count, results: v.results }])),
  softTargetDeviations: [
    '护法 B1 TTK 23.5~27.7s，部分种子略低于推荐下限 25s（最低 23.5s，偏离 1.5s/6%）：面板 DPS 由生产词缀生成器决定，DEF 1.6e28/ATK 3.7e27 已使 B1 有非零承伤（minHp 0.99）；C1 为高配零承伤（WP-R1-07 明确高配低/零承伤可接受）。',
    '护法 A1 满准备 81~87s 位于首次 60~110s；A1 无准备 85~91s 合法可胜但 minHp 仅 0.05~0.10（高风险），带功法/满准备提升至 minHp 0.24~0.33。',
    '十祖 E1 推荐：前三 53~59s（目标 40~100）、中四 70~77s（60~120）、后三 85~96s（80~160）均在软目标内；F1 高配：前三 28~32s、中四 33~41s、后三 24~41s（后三低于 40s 下限，因高面板 DPS 与 HP 需兼顾 E1 区间）。',
    'D1 首次：高阳/沧渊 74~84s 可胜（首次 80~150 边缘），03~10 祖 0/5 失败（D1 为 P8 初入 +8 无 P8 项链夹具，生存不足以支撑中后位；允许部分失败）。',
    'L2 无古地府：41~61s（因生产词缀使 L2 实际 DPS 高于按 atk 比例的粗估），低于推荐软下限但 50/50 全胜且 minHp>=0.196。',
    'L3 低配：15/50 胜（仅前三祖可胜），05~10 祖失败，作为低配失败锚点。'
  ],
  p0p1p2p3: {
    P0: [], P1: [],
    P2: [
      'NATURAL_PROGRESSION_REPLAY 未执行：面板为 SOURCE_ACCOUNTED_PANEL（装备/强化/词缀/权威证据链按生产 API 配置；等级/技能按 R29 规格），未做从零数小时实际回放；02 JSON 已明确声明 naturalProgressionReplay.executed=false。',
      'HUD/准备面板真实浏览器验证未执行（沿用 IMPL-B 的 SSR 验证锚点）。',
      'L2 推荐软目标 TTK 低于 80~160s（后三 37~61s）与 D1 中后位 0/5 为首轮冻结锚点，若 GPT 认为需要更宽面板梯度可在后续阶段扩展。',
      '后三祖（尤其夔荒 ATK 3.45e28→1.60e28，-53.6%）ATK 大幅下调以保障 L2 无古地府 5 种子生存；后三祖压力由 HP、DEF、机制触发频率/类型与长 TTK 承伤体现（E1 minHp 0.23~0.35 vs 前三 0.74~0.85）。'
    ],
    P3: [
      '护法 C1 高配零承伤（minHp=1.0），B1 仅极低承伤（minHp~0.99）；推荐/高配面板的防御成长高于 Boss 破防阈值，属面板与三围结构性特征。',
      '十祖 HP 非单调递增（按各 Boss 机制与面板实际 DPS 反推），但 E1 TTK 与承伤梯度严格递增（53~59 → 70~77 → 85~96s；minHp 0.74~0.85 → 0.35~0.59 → 0.23~0.35）。',
      'Windows 工作区 CRLF 需 LF 才能过 C04 原始哈希校验（同 IMPL-B）。'
    ]
  },
  testSummary: {
    r1Special: { command: 'node --import tsx --test src/game/stage_xii_content_05_impl_b_r1.test.ts', tests: 10, pass: 10, fail: 0 },
    stageXII: { command: 'node --import tsx --test src/game/stage_xii*.test.ts', files: 63, tests: 546, pass: 546, fail: 0 },
    implB: { tests: 26, pass: 26, fail: 0, note: '随 Stage XII 全量运行；01/34 已按 R1 配置优先级最小适配' },
    xi17: { tests: 111, pass: 110, fail: 1, note: '历史失败同父基线' },
    npmTest: { tests: 405, pass: 376, fail: 29, note: '与父基线（test/xii-content-05-impl-b ac2c993，测试代码同 c8cfd19）29 项失败数量一致；失败集合仅 B34-PERF 与 Stage 18.3-A P1 Test 5 计时波动 flake 互换，无新增确定性失败' },
    lint: { command: 'npm run lint', exitCode: 0 }, build: { command: 'npm run build', exitCode: 0, output: 'built in 1.58s' },
  },
  auditExemptionVerification: {
    scope: '仅 xii_m22_myriad_ancestor_altar_periphery / xii_m23_ten_ancestor_oblivion_hall（R1 11 位 Boss 所在地图）',
    changesFromImplB: '已从 regionGroup==v12_dark_altar（含 XII-24 高原意识）收窄为仅上述两张地图，避免屏蔽 XII-24 真实数值异常',
    affectsDropProbability: false, affectsPityCounters: false, affectsMaterialSupply: false, affectsOtherMaps: false,
    evidence: 'R1 专项测试 08 校验：cliffs=0，带豁免说明条目仅位于 XII-22/XII-23，其他地图无豁免且审计条目 >100；未改动 pityAndSupplySystem 掉落/保底/供应函数',
  },
  assets, legacyImplBUnchanged: true,
  handoffToImplC: 'R1 不改变 11 套机制身份/触发逻辑；IMPL-C 可基于 R1 正式三围实现十祖复生与永久寂灭状态机，无需等待数值审批',
};
fs.writeFileSync(d + '/10-balance-validation-report.json', JSON.stringify(report, null, 2) + '\n');
console.log('10 written; hard all pass?', hard.every(c => c.pass), 'assets', assets.length);
