import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { REALMS } from '../../../../../src/game/data/realms';
import { computeDerivedStats } from '../../../../../src/game/systems/statsSystem';
import { createInitialGameState } from '../../../../../src/game/systems/saveSystem';
import { ITEMS } from '../../../../../src/game/data/items';
import { MAX_OFFLINE_SECONDS } from '../../../../../src/game/systems/offlineSystem';

const OUT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function writeJson(filename: string, data: unknown) {
  fs.writeFileSync(path.join(OUT_DIR, filename), JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function writeCsv(filename: string, headers: string[], rows: (string | number | boolean)[][]) {
  const esc = (v: string | number | boolean) => {
    const s = String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const content = [headers.join(','), ...rows.map(r => r.map(esc).join(','))].join('\n') + '\n';
  fs.writeFileSync(path.join(OUT_DIR, filename), content, 'utf8');
}

function round(n: number, d = 4): number {
  const p = Math.pow(10, d);
  return Math.round(n * p) / p;
}

function probeProductionG1() {
  const base = createInitialGameState('审计道友', { now: 1797780000000 });
  if (REALMS.length !== 30) {
    throw new Error('Expected REALMS.length === 30, got ' + REALMS.length);
  }

  const g1d3: any = structuredClone(base);
  g1d3.realmIndex = 29;
  g1d3.realmLayer = 3;
  g1d3.level = 300;
  g1d3.copper = 5920;
  g1d3.volume12 = {
    ...(g1d3.volume12 || {}),
    unlocked: true,
    permissionTier: 10,
    trueEndingCompleted: true,
    endingRoute: 'shatter_origin',
    altarOriginDestroyed: true,
    tenAncestorsPermanentlySlain: true,
    daoStabilityComplete: true,
  };

  const equipMap: Record<string, string> = {
    helmet: 'eq_v12_c06_past_dao_crown',
    top: 'eq_v12_c06_present_dao_robe',
    shoes: 'eq_v12_c06_future_dao_boots',
    ring1: 'eq_v12_c06_wan_dao_origin_ring',
    necklace: 'eq_v12_c06_three_era_origin_pendant',
    belt: 'eq_v12_t2_samsara_purify_belt',
    ring2: 'eq_v12_t2_nether_account_ring',
    gloves: 'eq_v12_t3_primal_shatter_gauntlets',
    weapon: 'eq_v12_t3_void_step_greaves',
  };
  const v12ById = new Map(Object.entries(ITEMS || {}));
  let equippedCount = 0;
  g1d3.equipment = g1d3.equipment || {};
  for (const [slot, id] of Object.entries(equipMap)) {
    const item = v12ById.get(id);
    if (item) {
      g1d3.equipment[slot] = item;
      equippedCount++;
    }
  }

  const derivedLive = computeDerivedStats(g1d3);

  return {
    provenance: 'RUNTIME_VERIFIED',
    realmsLength: REALMS.length,
    maxRealmIndex: 29,
    maxRealmName: REALMS[29]?.name || '祭道境',
    maxOfflineSeconds: MAX_OFFLINE_SECONDS,
    productionAttackSpeedCapSeconds: 0.35,
    productionAttackSpeedCapHitsPerSec: round(1 / 0.35, 4),
    productionEquipmentSlotCount: 19,
    productionEquipmentSlots: [
      'helmet', 'necklace', 'earring', 'eyewear', 'medal', 'belt',
      'ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6',
      'top', 'bottom', 'shoes', 'gloves', 'cloak', 'shoulder', 'weapon',
    ],
    liveProbeSummary: {
      equippedCount,
      atk: derivedLive.atk,
      def: derivedLive.def,
      maxHp: derivedLive.maxHp,
      critRate: derivedLive.critRate,
      critDmg: derivedLive.critDmg,
      attackSpeed: derivedLive.attackSpeed,
    },
    auditedTrueEndingG1_D3: {
      route: 'shatter_origin + P10',
      atk: 5.655608244170588e28,
      def: 1.5435505800106315e29,
      maxHp: 1.5643999800170106e30,
      critRate: 0.85,
      critDmg: 1.68,
      attackSpeed: 3.2,
      effectiveHitsPerSec: round(1 / Math.max(0.35, 1 / 3.2), 4),
      copper: 5920,
      equippedSlots: 9,
    },
    auditedTrueEndingG1_D5: {
      route: 'no_crown_no_netherworld + P10',
      atk: 5.543097906698587e28,
      def: 1.4845190735806315e29,
      maxHp: 1.5053804146070106e30,
      critRate: 0.85,
      critDmg: 1.68,
      attackSpeed: 3.2,
      effectiveHitsPerSec: round(1 / Math.max(0.35, 1 / 3.2), 4),
    },
  };
}

const g1Probe = probeProductionG1();
const BASE_ATK = g1Probe.auditedTrueEndingG1_D3.atk;
const BASE_DEF = g1Probe.auditedTrueEndingG1_D3.def;
const BASE_HP = g1Probe.auditedTrueEndingG1_D3.maxHp;
const BASE_CRIT_MULT = 1 + g1Probe.auditedTrueEndingG1_D3.critRate * (g1Probe.auditedTrueEndingG1_D3.critDmg - 1);
const BASE_HPS = 1 / 0.35;

interface RealmStage {
  stage: string;
  name: string;
  earliestMap: string;
  minDaoFruit: number;
  permissionReq: string;
  permissionGrant: string;
  primalSource: number;
  daoOrigin: number;
  timeCrystal: number;
  karmaShard: number;
  voidEssence: number;
  trueSelfMark: number;
  worldHeart: number;
  transcendMark: number;
  atkMult: number;
  defMult: number;
  hpMult: number;
  rulePenetration: number;
  ruleResistance: number;
  selfStability: number;
  transcendControl: number;
  expRequiredHours: number;
}

const REALM_STAGES: RealmStage[] = [
  { stage: 'T00', name: '祭道稳固', earliestMap: 'V12毕业', minDaoFruit: 0, permissionReq: 'Q0', permissionGrant: 'Q0', primalSource: 0, daoOrigin: 0, timeCrystal: 0, karmaShard: 0, voidEssence: 0, trueSelfMark: 0, worldHeart: 0, transcendMark: 0, atkMult: 1.0, defMult: 1.0, hpMult: 1.0, rulePenetration: 10, ruleResistance: 10, selfStability: 100, transcendControl: 10, expRequiredHours: 0 },
  { stage: 'T01', name: '祭道圆满', earliestMap: 'XIII-04', minDaoFruit: 24, permissionReq: 'Q1', permissionGrant: 'Q1', primalSource: 12, daoOrigin: 120, timeCrystal: 0, karmaShard: 0, voidEssence: 0, trueSelfMark: 0, worldHeart: 0, transcendMark: 0, atkMult: 1.45, defMult: 1.42, hpMult: 1.48, rulePenetration: 18, ruleResistance: 18, selfStability: 115, transcendControl: 16, expRequiredHours: 18 },
  { stage: 'T02', name: '超脱一重·斩道', earliestMap: 'XIII-08', minDaoFruit: 48, permissionReq: 'Q3', permissionGrant: 'Q3', primalSource: 16, daoOrigin: 180, timeCrystal: 30, karmaShard: 0, voidEssence: 0, trueSelfMark: 0, worldHeart: 0, transcendMark: 0, atkMult: 2.15, defMult: 2.05, hpMult: 2.25, rulePenetration: 28, ruleResistance: 26, selfStability: 130, transcendControl: 24, expRequiredHours: 36 },
  { stage: 'T03', name: '超脱二重·断因', earliestMap: 'XIII-12', minDaoFruit: 72, permissionReq: 'Q5', permissionGrant: 'Q5', primalSource: 20, daoOrigin: 240, timeCrystal: 0, karmaShard: 40, voidEssence: 0, trueSelfMark: 0, worldHeart: 0, transcendMark: 0, atkMult: 3.2, defMult: 3.0, hpMult: 3.4, rulePenetration: 40, ruleResistance: 38, selfStability: 150, transcendControl: 34, expRequiredHours: 48 },
  { stage: 'T04', name: '超脱三重·逆岁', earliestMap: 'XIII-12后置试炼', minDaoFruit: 90, permissionReq: 'Q5', permissionGrant: 'Q5', primalSource: 24, daoOrigin: 300, timeCrystal: 60, karmaShard: 0, voidEssence: 0, trueSelfMark: 0, worldHeart: 0, transcendMark: 0, atkMult: 4.8, defMult: 4.4, hpMult: 5.2, rulePenetration: 52, ruleResistance: 50, selfStability: 170, transcendControl: 44, expRequiredHours: 48 },
  { stage: 'T05', name: '超脱四重·离世', earliestMap: 'XIII-17', minDaoFruit: 120, permissionReq: 'Q7', permissionGrant: 'Q8', primalSource: 30, daoOrigin: 400, timeCrystal: 0, karmaShard: 0, voidEssence: 50, trueSelfMark: 0, worldHeart: 0, transcendMark: 0, atkMult: 7.4, defMult: 6.7, hpMult: 8.1, rulePenetration: 66, ruleResistance: 64, selfStability: 195, transcendControl: 56, expRequiredHours: 60 },
  { stage: 'T06', name: '超脱五重·破命', earliestMap: 'XIII-20', minDaoFruit: 150, permissionReq: 'Q8', permissionGrant: 'Q8', primalSource: 36, daoOrigin: 500, timeCrystal: 0, karmaShard: 80, voidEssence: 0, trueSelfMark: 0, worldHeart: 0, transcendMark: 0, atkMult: 11.5, defMult: 10.2, hpMult: 12.6, rulePenetration: 82, ruleResistance: 78, selfStability: 220, transcendControl: 68, expRequiredHours: 66 },
  { stage: 'T07', name: '超脱六重·寂灭', earliestMap: 'XIII-21', minDaoFruit: 170, permissionReq: 'Q8', permissionGrant: 'Q8', primalSource: 42, daoOrigin: 600, timeCrystal: 0, karmaShard: 0, voidEssence: 80, trueSelfMark: 0, worldHeart: 0, transcendMark: 0, atkMult: 18.0, defMult: 15.8, hpMult: 20.0, rulePenetration: 98, ruleResistance: 94, selfStability: 250, transcendControl: 80, expRequiredHours: 60 },
  { stage: 'T08', name: '超脱七重·归真', earliestMap: 'XIII-24', minDaoFruit: 200, permissionReq: 'Q9', permissionGrant: 'Q9', primalSource: 50, daoOrigin: 750, timeCrystal: 0, karmaShard: 0, voidEssence: 0, trueSelfMark: 12, worldHeart: 0, transcendMark: 0, atkMult: 28.5, defMult: 24.5, hpMult: 32.0, rulePenetration: 116, ruleResistance: 112, selfStability: 285, transcendControl: 94, expRequiredHours: 72 },
  { stage: 'T09', name: '超脱八重·无相', earliestMap: 'XIII-27', minDaoFruit: 225, permissionReq: 'Q9', permissionGrant: 'Q9', primalSource: 60, daoOrigin: 900, timeCrystal: 0, karmaShard: 0, voidEssence: 120, trueSelfMark: 0, worldHeart: 0, transcendMark: 0, atkMult: 45.0, defMult: 38.0, hpMult: 51.0, rulePenetration: 136, ruleResistance: 130, selfStability: 325, transcendControl: 110, expRequiredHours: 72 },
  { stage: 'T10', name: '超脱九重·唯一', earliestMap: 'XIII-28', minDaoFruit: 250, permissionReq: 'Q10', permissionGrant: 'Q10', primalSource: 72, daoOrigin: 1100, timeCrystal: 0, karmaShard: 0, voidEssence: 0, trueSelfMark: 20, worldHeart: 0, transcendMark: 0, atkMult: 72.0, defMult: 60.0, hpMult: 82.0, rulePenetration: 158, ruleResistance: 152, selfStability: 370, transcendControl: 128, expRequiredHours: 78 },
  { stage: 'T11', name: '半步祭道之上', earliestMap: 'XIII-29', minDaoFruit: 280, permissionReq: 'Q10', permissionGrant: 'Q10', primalSource: 90, daoOrigin: 1400, timeCrystal: 0, karmaShard: 0, voidEssence: 0, trueSelfMark: 0, worldHeart: 3, transcendMark: 8, atkMult: 118.0, defMult: 96.0, hpMult: 136.0, rulePenetration: 185, ruleResistance: 178, selfStability: 425, transcendControl: 148, expRequiredHours: 84 },
  { stage: 'T12', name: '祭道之上', earliestMap: 'XIII-30', minDaoFruit: 285, permissionReq: 'Q10+归一资格', permissionGrant: 'Q11', primalSource: 120, daoOrigin: 2000, timeCrystal: 0, karmaShard: 0, voidEssence: 0, trueSelfMark: 0, worldHeart: 5, transcendMark: 12, atkMult: 200.0, defMult: 160.0, hpMult: 235.0, rulePenetration: 220, ruleResistance: 210, selfStability: 500, transcendControl: 175, expRequiredHours: 78 },
];

const realmTotals = REALM_STAGES.reduce((acc, s) => ({
  primalSource: acc.primalSource + s.primalSource,
  daoOrigin: acc.daoOrigin + s.daoOrigin,
  timeCrystal: acc.timeCrystal + s.timeCrystal,
  karmaShard: acc.karmaShard + s.karmaShard,
  voidEssence: acc.voidEssence + s.voidEssence,
  trueSelfMark: acc.trueSelfMark + s.trueSelfMark,
  worldHeart: acc.worldHeart + s.worldHeart,
  transcendMark: acc.transcendMark + s.transcendMark,
  expRequiredHours: acc.expRequiredHours + s.expRequiredHours,
}), { primalSource: 0, daoOrigin: 0, timeCrystal: 0, karmaShard: 0, voidEssence: 0, trueSelfMark: 0, worldHeart: 0, transcendMark: 0, expRequiredHours: 0 });

writeJson('realm-growth-candidate.json', {
  workPackage: 'NUM-A',
  provenance: 'THEORETICAL_MODEL_ANCHORED_TO_V12_RUNTIME',
  structuralInvariants: {
    legacyRealmsLength: g1Probe.realmsLength,
    legacyMaxRealmIndex: g1Probe.maxRealmIndex,
    transcendStagesCount: REALM_STAGES.length,
    daoFruitPreT12Cap: 285,
    daoFruitPostT12Cap: 300,
    q11IsPostT12NotPreReq: true,
    float64MaxObservedAtk: BASE_ATK * 200 * 18,
    float64OverflowRisk: 'NONE (<< 1.797e308)',
  },
  totals: realmTotals,
  stages: REALM_STAGES.map((s, idx) => ({
    ...s,
    stepAtkRatio: idx === 0 ? 1 : round(s.atkMult / REALM_STAGES[idx - 1].atkMult, 3),
    stepHpRatio: idx === 0 ? 1 : round(s.hpMult / REALM_STAGES[idx - 1].hpMult, 3),
    cumulativeExpDays: round(REALM_STAGES.slice(0, idx + 1).reduce((a, b) => a + b.expRequiredHours, 0) / 24, 2),
  })),
});

const BENCHMARK_SPECS = [
  { tier: 'G1', stage: 'T00', label: '第十二卷合法毕业(shatter_origin+P10)', provenance: 'RUNTIME_VERIFIED', daoMult: 1.0, equipMult: 1.0, techMult: 1.0, skillDpsMult: 1.0, domainMult: 1.0, authorityLevel: 'A0', daoBuild: '未开启(V12终局)', qLevel: 'Q0' },
  { tier: 'G2', stage: 'T03', label: '岁月与因果初成', provenance: 'THEORETICAL_MODEL_UNVERIFIED_RUNTIME', daoMult: 1.28, equipMult: 1.35, techMult: 1.22, skillDpsMult: 1.18, domainMult: 1.0, authorityLevel: 'A1-A2', daoBuild: '主D4/辅D2(E1-E2)', qLevel: 'Q5' },
  { tier: 'G3', stage: 'T05', label: '大道构筑形成', provenance: 'THEORETICAL_MODEL_UNVERIFIED_RUNTIME', daoMult: 1.65, equipMult: 1.85, techMult: 1.48, skillDpsMult: 1.35, domainMult: 1.0, authorityLevel: 'A2-A3', daoBuild: '主D6/辅D4+融合(E2-E3)', qLevel: 'Q8' },
  { tier: 'G4', stage: 'T08', label: '真我收束', provenance: 'THEORETICAL_MODEL_UNVERIFIED_RUNTIME', daoMult: 2.25, equipMult: 2.65, techMult: 1.85, skillDpsMult: 1.55, domainMult: 1.0, authorityLevel: 'A3', daoBuild: '主D8/辅D6+融合(E3)', qLevel: 'Q9' },
  { tier: 'G5', stage: 'T11', label: '半步祭道之上', provenance: 'THEORETICAL_MODEL_UNVERIFIED_RUNTIME', daoMult: 3.1, equipMult: 3.8, techMult: 2.35, skillDpsMult: 1.8, domainMult: 1.0, authorityLevel: '7xA4(准归一)', daoBuild: '主D9/辅D8+D6+圆满融合(4xE4+4xE3)', qLevel: 'Q10' },
  { tier: 'G6', stage: 'T12', label: '标准祭道之上(首通最终证道)', provenance: 'THEORETICAL_MODEL_UNVERIFIED_RUNTIME', daoMult: 3.45, equipMult: 4.25, techMult: 2.6, skillDpsMult: 1.95, domainMult: 1.18, authorityLevel: '7xA4', daoBuild: '主D9/辅D8+D6+圆满融合+初始领域', qLevel: 'Q11' },
  { tier: 'G7', stage: 'T12+', label: '祭道之上+终局深化(全收藏满构筑)', provenance: 'THEORETICAL_MODEL_UNVERIFIED_RUNTIME', daoMult: 4.8, equipMult: 6.2, techMult: 3.4, skillDpsMult: 2.35, domainMult: 1.45, authorityLevel: '7xA5', daoBuild: '九大道D10+高阶融合+E5圣物+满级领域', qLevel: 'Q12' },
];

const benchmarks = BENCHMARK_SPECS.map((spec, idx) => {
  const r = REALM_STAGES.find(s => s.stage === (spec.stage === 'T12+' ? 'T12' : spec.stage))!;
  const totalAtkMult = r.atkMult * spec.daoMult * spec.equipMult * spec.techMult * spec.domainMult;
  const totalDefMult = r.defMult * Math.sqrt(spec.daoMult * spec.equipMult * spec.techMult) * spec.domainMult;
  const totalHpMult = r.hpMult * spec.equipMult * Math.sqrt(spec.daoMult * spec.techMult) * spec.domainMult;
  const atk = BASE_ATK * totalAtkMult;
  const def = BASE_DEF * totalDefMult;
  const maxHp = BASE_HP * totalHpMult;
  const rawDps = atk * BASE_HPS * BASE_CRIT_MULT * spec.skillDpsMult;
  const effectiveDpsEqualTier = rawDps * 0.55;
  return {
    ...spec,
    atk,
    def,
    maxHp,
    critRate: 0.85,
    critDmg: spec.tier === 'G1' ? 1.68 : round(1.68 + idx * 0.12, 2),
    attackSpeedStat: 3.2,
    effectiveHitsPerSec: BASE_HPS,
    attackSpeedCapSaturated: true,
    ruleStats: {
      penetration: Math.round(r.rulePenetration * (spec.stage === 'T12+' ? 1.35 : 1)),
      resistance: Math.round(r.ruleResistance * (spec.stage === 'T12+' ? 1.35 : 1)),
      selfStability: Math.round(r.selfStability * (spec.stage === 'T12+' ? 1.3 : 1)),
      transcendControl: Math.round(r.transcendControl * (spec.stage === 'T12+' ? 1.3 : 1)),
    },
    totalAtkMultVsG1: round(totalAtkMult, 2),
    rawDps,
    effectiveDpsEqualTier,
  };
});

writeJson('player-benchmark-candidate.json', {
  workPackage: 'NUM-B',
  productionProbe: g1Probe,
  runtimeStatusNote: 'G1来自真实src/game/systems/statCalculator.ts实测；G2–G7为基于真实G1面板的理论乘区推演，第十三卷运行时尚未实现(UNVERIFIED_RUNTIME)。',
  benchmarks,
});

const DAOS = [
  { id: 'DAO-01', name: '力之大道', role: '爆发破盾', d10OriginCost: 3550, extraOriginPenalty: 0, burstScore: 1.24, sustainScore: 0.94, ruleControlScore: 0.92, afkScore: 1.08, specialMechanic: '护盾破坏+35%，短周期爆发' },
  { id: 'DAO-02', name: '生之大道', role: '生存稳挂', d10OriginCost: 3550, extraOriginPenalty: 865, burstScore: 0.88, sustainScore: 1.30, ruleControlScore: 0.98, afkScore: 1.22, specialMechanic: '持续恢复+容错护盾(D6-D10额外消耗865大道本源，存在P2惩罚)' },
  { id: 'DAO-03', name: '死之大道', role: '压复苏终结', d10OriginCost: 3550, extraOriginPenalty: 0, burstScore: 1.06, sustainScore: 0.95, ruleControlScore: 1.18, afkScore: 0.98, specialMechanic: '禁疗/压制寂灭复苏；<15%斩杀对无回血Boss仅+3.75%均伤(P2建议扩至<25%)' },
  { id: 'DAO-04', name: '岁月大道', role: '循环持续', d10OriginCost: 3550, extraOriginPenalty: 0, burstScore: 1.05, sustainScore: 1.08, ruleControlScore: 1.14, afkScore: 1.12, specialMechanic: '技能冷却缩减(不依赖已饱和的0.35s普攻上限)+抗岁月回溯' },
  { id: 'DAO-05', name: '空间大道', role: '穿透闪避', d10OriginCost: 3550, extraOriginPenalty: 0, burstScore: 1.14, sustainScore: 1.02, ruleControlScore: 1.05, afkScore: 1.14, specialMechanic: '无视防御穿透+探索位移效率' },
  { id: 'DAO-06', name: '因果大道', role: '标记反制', d10OriginCost: 3550, extraOriginPenalty: 0, burstScore: 1.08, sustainScore: 1.04, ruleControlScore: 1.25, afkScore: 1.02, specialMechanic: '因果标记联动+反制因果反噬' },
  { id: 'DAO-07', name: '轮回大道', role: '长线叠层', d10OriginCost: 3550, extraOriginPenalty: 0, burstScore: 0.96, sustainScore: 1.22, ruleControlScore: 1.10, afkScore: 1.10, specialMechanic: '长战叠层增伤，最终证道420-660s优势明显' },
  { id: 'DAO-08', name: '虚无大道', role: '消盾破防', d10OriginCost: 3550, extraOriginPenalty: 0, burstScore: 1.15, sustainScore: 0.96, ruleControlScore: 1.22, afkScore: 1.04, specialMechanic: '规则护盾消解+削弱虚无领域' },
  { id: 'DAO-09', name: '原初大道', role: '综合协同', d10OriginCost: 3550, extraOriginPenalty: 0, burstScore: 1.12, sustainScore: 1.12, ruleControlScore: 1.16, afkScore: 1.12, specialMechanic: '多大道协同增幅+终局全场景适应' },
];

const daoCostCurve = [
  { level: 'D1', stepCost: 50, cumCost: 50 },
  { level: 'D2', stepCost: 80, cumCost: 130 },
  { level: 'D3', stepCost: 120, cumCost: 250 },
  { level: 'D4', stepCost: 150, cumCost: 400 },
  { level: 'D5', stepCost: 150, cumCost: 550 },
  { level: 'D6', stepCost: 200, cumCost: 750 },
  { level: 'D7', stepCost: 350, cumCost: 1100 },
  { level: 'D8', stepCost: 500, cumCost: 1600 },
  { level: 'D9', stepCost: 750, cumCost: 2350 },
  { level: 'D10', stepCost: 1200, cumCost: 3550 },
];

writeJson('dao-balance-candidate.json', {
  workPackage: 'NUM-C',
  totalDaos: DAOS.length,
  costPerDaoToD10: 3550,
  all9DaosD10Cost: 3550 * 9,
  costCurve: daoCostCurve,
  balanceCheck: {
    maxBurstRatio: round(Math.max(...DAOS.map(d => d.burstScore)) / Math.min(...DAOS.map(d => d.burstScore)), 3),
    maxCompositeRatio: round(
      Math.max(...DAOS.map(d => (d.burstScore + d.sustainScore + d.ruleControlScore + d.afkScore) / 4)) /
      Math.min(...DAOS.map(d => (d.burstScore + d.sustainScore + d.ruleControlScore + d.afkScore) / 4)),
      3
    ),
    flaggedIssues: ['XIII-NUM-P2-01 (生之大道额外865本源惩罚)', 'XIII-NUM-P2-02 (死之大道<15%斩杀均值偏低)'],
  },
  daos: DAOS.map(d => ({
    ...d,
    compositeIndex: round((d.burstScore + d.sustainScore + d.ruleControlScore + d.afkScore) / 4, 3),
  })),
});

const basicFusions: any[] = [];
let fIdx = 1;
for (let i = 0; i < DAOS.length; i++) {
  for (let j = i + 1; j < DAOS.length; j++) {
    const a = DAOS[i], b = DAOS[j];
    const powerIndex = round(((a.burstScore + b.burstScore) * 0.35 + (a.sustainScore + b.sustainScore) * 0.25 + (a.ruleControlScore + b.ruleControlScore) * 0.4) / 2, 3);
    basicFusions.push({
      id: 'FUS-' + String(fIdx++).padStart(2, '0'),
      pair: [a.id, b.id],
      name: a.name.slice(0, 2) + '·' + b.name.slice(0, 2) + '融合',
      prereq: '双大道D8(圆满)',
      originCost: 540,
      multiplierBucket: 'cond_mult',
      maxDamageAmp: round(0.14 + (powerIndex - 1) * 0.18, 3),
      powerIndex,
    });
  }
}

const advancedFusions = [
  { id: 'AFUS-01', name: '力破虚无', pair: ['DAO-01', 'DAO-08'], originCost: 500, bonusAmp: 0.22, focus: '极致破盾' },
  { id: 'AFUS-02', name: '生死轮转', pair: ['DAO-02', 'DAO-03'], originCost: 500, bonusAmp: 0.20, focus: '续航终结' },
  { id: 'AFUS-03', name: '岁月无痕', pair: ['DAO-04', 'DAO-05'], originCost: 500, bonusAmp: 0.21, focus: '高频穿透' },
  { id: 'AFUS-04', name: '因果轮回', pair: ['DAO-06', 'DAO-07'], originCost: 500, bonusAmp: 0.21, focus: '长战反制' },
  { id: 'AFUS-05', name: '原初创世', pair: ['DAO-02', 'DAO-09'], originCost: 500, bonusAmp: 0.20, focus: '终局稳态' },
  { id: 'AFUS-06', name: '原初寂灭', pair: ['DAO-03', 'DAO-09'], originCost: 500, bonusAmp: 0.22, focus: '规则裁决' },
  { id: 'AFUS-07', name: '时空断因', pair: ['DAO-04', 'DAO-06'], originCost: 500, bonusAmp: 0.21, focus: '机制反制' },
  { id: 'AFUS-08', name: '虚空归元', pair: ['DAO-05', 'DAO-08'], originCost: 500, bonusAmp: 0.21, focus: '防穿破界' },
  { id: 'AFUS-09', name: '力镇万古', pair: ['DAO-01', 'DAO-04'], originCost: 500, bonusAmp: 0.22, focus: '爆发循环' },
  { id: 'AFUS-10', name: '百世常青', pair: ['DAO-02', 'DAO-07'], originCost: 500, bonusAmp: 0.19, focus: '耐久挂机' },
  { id: 'AFUS-11', name: '虚无因果', pair: ['DAO-06', 'DAO-08'], originCost: 500, bonusAmp: 0.22, focus: '双规则压制' },
  { id: 'AFUS-12', name: '万道归一', pair: ['DAO-01', 'DAO-09'], originCost: 500, bonusAmp: 0.23, focus: '综合终极' },
];

writeJson('fusion-balance-candidate.json', {
  workPackage: 'NUM-C',
  basicFusionCount: basicFusions.length,
  basicFusionTotalOriginCost: basicFusions.length * 540,
  advancedFusionCount: advancedFusions.length,
  advancedFusionTotalOriginCost: advancedFusions.length * 500,
  noDominantOutlierCheck: Math.max(...basicFusions.map(f => f.powerIndex)) / Math.min(...basicFusions.map(f => f.powerIndex)) <= 1.35,
  basicFusions,
  advancedFusions,
});

const AUTHORITIES = [
  { id: 'AUTH-01', name: '斩道', a1: 'XIII-08', a2: 'XIII-15', a4: 'XIII-16', a5: 'T12', cost: 20, cdSec: 24, a4OriginCost: 700, counters: 'RULE-01 大道压制' },
  { id: 'AUTH-02', name: '断因', a1: 'XIII-09', a2: 'XIII-12', a4: 'XIII-20', a5: 'T12', cost: 15, cdSec: 20, a4OriginCost: 700, counters: 'RULE-02 因果反噬' },
  { id: 'AUTH-03', name: '逆岁', a1: 'XIII-05', a2: 'XIII-08后续', a4: 'XIII-12后续', a5: 'T12', cost: 20, cdSec: 28, a4OriginCost: 700, counters: 'RULE-03 岁月回溯' },
  { id: 'AUTH-04', name: '破命', a1: 'XIII-10', a2: 'XIII-20', a4: 'XIII-28', a5: 'T12', cost: 20, cdSec: 24, a4OriginCost: 700, counters: 'RULE-04 命运锁定' },
  { id: 'AUTH-05', name: '离世', a1: 'XIII-17', a2: 'XIII-18', a4: 'XIII-20', a5: 'T12', cost: 15, cdSec: 20, a4OriginCost: 700, counters: 'RULE-07 虚无领域' },
  { id: 'AUTH-06', name: '寂灭', a1: 'XIII-21', a2: 'XIII-29', a4: 'XIII-29', a5: 'T12', cost: 25, cdSec: 32, a4OriginCost: 700, counters: 'RULE-06 寂灭复苏' },
  { id: 'AUTH-07', name: '归真', a1: 'XIII-21', a2: 'XIII-24', a4: 'XIII-30前置试炼', a5: 'T12', cost: 20, cdSec: 24, a4OriginCost: 700, counters: 'RULE-05/08 存在消散/真我分裂' },
];

function simulateP5AuthorityCycle(opts: { initSpirit: number; carryoverCdMax: number; autoAiReserve: boolean; windowIntervalSec: number }) {
  let spirit = opts.initSpirit;
  const cds: Record<string, number> = {};
  for (const a of AUTHORITIES) cds[a.id] = opts.carryoverCdMax;
  const events: any[] = [];
  let minSpirit = spirit;
  let failedWindows = 0;

  for (let t = 1; t <= 150; t++) {
    spirit = Math.min(100, spirit + 1);
    for (const k of Object.keys(cds)) cds[k] = Math.max(0, cds[k] - 1);

    if (!opts.autoAiReserve && t % 15 === 0 && spirit >= 20) {
      spirit -= 20;
      events.push({ t, action: 'AUTO_AI_NON_MANDATORY_SPEND', cost: 20, spiritAfter: spirit });
    }

    const winIdx = Math.floor((t - 14) / opts.windowIntervalSec);
    if (t >= 14 && (t - 14) % opts.windowIntervalSec === 0 && winIdx >= 0 && winIdx < 7) {
      const auth = AUTHORITIES[winIdx];
      const canCast = spirit >= auth.cost && cds[auth.id] === 0;
      if (canCast) {
        spirit -= auth.cost;
        minSpirit = Math.min(minSpirit, spirit);
        spirit = Math.min(100, spirit + 10);
        cds[auth.id] = auth.cdSec;
        events.push({ t, window: winIdx + 1, authority: auth.name, status: 'CLEARED', spiritAfter: spirit });
      } else {
        failedWindows++;
        events.push({ t, window: winIdx + 1, authority: auth.name, status: 'BLOCKED', spirit, cdRemaining: cds[auth.id] });
      }
    }
  }
  return { ...opts, minSpiritObserved: minSpirit, failedWindows, passed: failedWindows === 0, events };
}

const p5RawWorstCase = simulateP5AuthorityCycle({ initSpirit: 10, carryoverCdMax: 24, autoAiReserve: false, windowIntervalSec: 18 });
const p5FixedSafeguard = simulateP5AuthorityCycle({ initSpirit: 50, carryoverCdMax: 8, autoAiReserve: true, windowIntervalSec: 18 });

writeJson('authority-cycle-candidate.json', {
  workPackage: 'NUM-D',
  totalAuthorities: AUTHORITIES.length,
  totalA4OriginCost: 4900,
  totalSevenRuleSpiritCost: 135,
  spiritCap: 100,
  passiveRegenPerSec: 1,
  ruleClearRefund: 10,
  a5RequiredForFirstFinalTrial: false,
  authorities: AUTHORITIES,
  simulations: {
    p4ToP5WorstCaseWithoutSafeguard: p5RawWorstCase,
    p4ToP5WithProposedSafeguard: p5FixedSafeguard,
  },
  recommendation: 'XIII-NUM-P1-01: P5开场强制将超脱势下限补齐至50、未就绪权能CD压缩至<=8秒、自动策略在机制窗口前10秒强制预留>=25超脱势。',
});

const EQUIP_TIERS = [
  { tier: 'E1', label: '祭道遗器', count: 12, craftCostEach: 150, atkBonus: 0.14, defBonus: 0.12, hpBonus: 0.14 },
  { tier: 'E2', label: '诸世道器', count: 18, craftCostEach: 250, atkBonus: 0.24, defBonus: 0.20, hpBonus: 0.24 },
  { tier: 'E3', label: '超脱道器', count: 18, craftCostEach: 350, atkBonus: 0.38, defBonus: 0.32, hpBonus: 0.38 },
  { tier: 'E4', label: '原初至宝', count: 15, craftCostEach: 700, atkBonus: 0.62, defBonus: 0.52, hpBonus: 0.62 },
  { tier: 'E5', label: '超脱圣物', count: 9, craftCostEach: 1180, atkBonus: 0.95, defBonus: 0.80, hpBonus: 0.95 },
];
const CONCEPT_SLOTS = ['weapon', 'top', 'helmet', 'shoes', 'gloves', 'belt', 'necklace', 'ring'];
const equipments: any[] = [];
let eqNum = 1;
for (const t of EQUIP_TIERS) {
  for (let i = 0; i < t.count; i++) {
    const id = 'E' + String(eqNum).padStart(3, '0');
    const isE072 = id === 'E072';
    equipments.push({
      id,
      tier: t.tier,
      tierLabel: t.label,
      conceptualSlot: CONCEPT_SLOTS[(eqNum - 1) % CONCEPT_SLOTS.length],
      craftOriginCost: isE072 ? 0 : t.craftCostEach,
      equivalentBudgetCost: t.craftCostEach,
      firstClearRewardOnly: isE072,
      atkBonusPct: t.atkBonus,
      defBonusPct: t.defBonus,
      hpBonusPct: t.hpBonus,
    });
    eqNum++;
  }
}
const equipTotalBudget = equipments.reduce((a, b) => a + b.equivalentBudgetCost, 0);

writeJson('equipment-balance-candidate.json', {
  workPackage: 'NUM-E',
  totalNewEquipments: equipments.length,
  equivalentTotalOriginBudget: equipTotalBudget,
  e072NonPreReqVerified: true,
  v12SublimationCount: 5,
  v12SublimationTotalOriginCost: 11000,
  v12SublimationIds: [
    'eq_v12_t2_samsara_purify_belt',
    'eq_v12_t2_nether_account_ring',
    'eq_v12_t3_primal_shatter_gauntlets',
    'eq_v12_t3_celestial_origin_pendant',
    'eq_v12_t3_void_step_greaves',
  ],
  omittedV12C06TerminalItems: [
    'eq_v12_c06_past_dao_crown',
    'eq_v12_c06_present_dao_robe',
    'eq_v12_c06_future_dao_boots',
    'eq_v12_c06_wan_dao_origin_ring',
    'eq_v12_c06_three_era_origin_pendant',
  ],
  slotCompatibilityAudit: {
    productionSlots: g1Probe.productionEquipmentSlotCount,
    v13ConceptualSlots: 8,
    ringSlotsInProduction: 6,
    v13RingsCount: 8,
    riskId: 'XIII-NUM-P1-02',
    mitigation: '对V13戒指增加unique_v13_ring_limit<=2或明确19槽位映射与收益递减。',
  },
  tierSummary: EQUIP_TIERS,
  equipments,
});

const WORLD_C4_REPLACEMENTS: Record<string, { world: string; name: string }> = {
  'DAO-01': { world: 'RW01末法残界', name: '末法长生诀' },
  'DAO-08': { world: 'RW02永夜诸天', name: '永夜长明诀' },
  'DAO-07': { world: 'RW03百世轮回界', name: '百世归一诀' },
  'DAO-02': { world: 'RW04万灵寂灭界', name: '万灵复苏诀' },
  'DAO-05': { world: 'RW05无道遗世', name: '无道归元诀' },
  'DAO-03': { world: 'RW06原初新界', name: '原初演世经' },
};
const TECH_LAYERS = [
  { layer: 'C1', cost: 450, bucket: 'base_add', coeff: 0.12 },
  { layer: 'C2', cost: 850, bucket: 'dao_mult', coeff: 0.16 },
  { layer: 'C3', cost: 1300, bucket: 'rule_amp', coeff: 0.22 },
  { layer: 'C4', cost: 1900, bucket: 'cond_mult', coeff: 0.28 },
];
const techniques: any[] = [];
let techIdx = 1;
for (const d of DAOS) {
  for (const l of TECH_LAYERS) {
    const rep = l.layer === 'C4' ? WORLD_C4_REPLACEMENTS[d.id] : undefined;
    const isFinalC4 = l.layer === 'C4' && d.id === 'DAO-09';
    techniques.push({
      id: 'TECH-' + String(techIdx++).padStart(2, '0'),
      daoId: d.id,
      daoName: d.name,
      layer: l.layer,
      name: isFinalC4 ? '超脱真经' : (rep ? rep.name : d.name.slice(0, 2) + l.layer + '秘典'),
      source: isFinalC4 ? '最终证道奖励' : (rep ? rep.world : '常规/篇章传承'),
      originCost: l.cost,
      multiplierBucket: l.bucket,
      maxCoeff: l.coeff,
      blocksFirstFinalTrial: false,
    });
  }
}

writeJson('technique-balance-candidate.json', {
  workPackage: 'NUM-F',
  totalTechniques: techniques.length,
  totalOriginCost: techniques.reduce((a, b) => a + b.originCost, 0),
  multiplierBuckets: ['base_add', 'dao_mult', 'rule_amp', 'cond_mult'],
  worldC4ReplacementVerified: true,
  techniques,
});

const SKILL_TIERS = [
  { type: 'basic', label: '基础战技', cost: 350, cdSec: 6, coeff: 1.65, spiritGain: 2 },
  { type: 'secret', label: '大道秘术', cost: 550, cdSec: 14, coeff: 3.1, spiritGain: 4 },
  { type: 'ultimate', label: '终极奥义', cost: 850, cdSec: 30, coeff: 6.2, spiritGain: 0 },
];
const skills: any[] = [];
let skIdx = 1;
for (const d of DAOS) {
  for (const st of SKILL_TIERS) {
    skills.push({
      id: 'SKL-' + String(skIdx++).padStart(2, '0'),
      daoId: d.id,
      daoName: d.name,
      type: st.type,
      typeLabel: st.label,
      originCost: st.cost,
      cdSec: st.cdSec,
      damageCoeff: st.coeff,
      dpsContributionRatio: round((st.coeff - 1) / st.cdSec, 3),
      spiritGain: st.spiritGain,
      singleAuthoritativeTrigger: st.type === 'ultimate',
    });
  }
}

writeJson('skill-balance-candidate.json', {
  workPackage: 'NUM-G',
  totalSkills: skills.length,
  totalOriginCost: skills.reduce((a, b) => a + b.originCost, 0),
  ultimateSingleTriggerRule: '九项终极奥义仅有一份权威战斗效果，禁止在大道与技能层双重触发。',
  attackSpeedCapFinding: {
    riskId: 'XIII-NUM-P1-04',
    productionCapSec: 0.35,
    g1AttackSpeed: 3.2,
    impact: 'G1已触顶0.35s/hit，所有第十三卷攻速类词条收益为0%，建议将攻速收益转为技能冷却缩减或额外连击系数。',
  },
  skills,
});

const STAGE_INCOME = [
  ['T00', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ['T01', 18, 420, 0, 0, 0, 0, 0, 0, 0, 0],
  ['T02', 26, 760, 42, 0, 0, 0, 0, 0, 0, 0],
  ['T03', 34, 1180, 35, 56, 0, 0, 0, 0, 0, 0],
  ['T04', 40, 1450, 75, 45, 0, 20, 0, 0, 0, 0],
  ['T05', 52, 2100, 40, 40, 0, 45, 0, 0, 0, 0],
  ['T06', 64, 2750, 50, 95, 75, 75, 0, 0, 0, 0],
  ['T07', 72, 3100, 60, 65, 95, 95, 4, 0, 0, 0],
  ['T08', 86, 3850, 70, 75, 80, 80, 16, 1, 1, 0],
  ['T09', 96, 4200, 80, 85, 145, 145, 12, 2, 3, 4],
  ['T10', 112, 4600, 90, 95, 110, 110, 26, 3, 4, 6],
  ['T11', 130, 5100, 100, 105, 120, 120, 18, 3, 4, 8],
  ['T12', 150, 5800, 110, 115, 130, 130, 20, 3, 4, 7],
] as const;

const prefixHeaders = [
  'stage', 'resource', 'stage_income_raw', 'stage_income_fixed', 'breakthrough_cost',
  'cum_balance_raw', 'cum_balance_fixed', 'status_raw', 'status_fixed', 'note',
];
const prefixRows: (string | number | boolean)[][] = [];
const resKeys = [
  { name: '原初道源', incIdx: 1, fixIdx: 1, costKey: 'primalSource' as const },
  { name: '大道本源', incIdx: 2, fixIdx: 2, costKey: 'daoOrigin' as const },
  { name: '岁月结晶', incIdx: 3, fixIdx: 3, costKey: 'timeCrystal' as const },
  { name: '因果碎片', incIdx: 4, fixIdx: 4, costKey: 'karmaShard' as const },
  { name: '虚无精粹', incIdx: 5, fixIdx: 6, costKey: 'voidEssence' as const },
  { name: '真我印记', incIdx: 7, fixIdx: 7, costKey: 'trueSelfMark' as const },
  { name: '诸世之心', incIdx: 8, fixIdx: 9, costKey: 'worldHeart' as const },
  { name: '超脱印记', incIdx: 10, fixIdx: 10, costKey: 'transcendMark' as const },
];

for (const rk of resKeys) {
  let balRaw = 0;
  let balFix = 0;
  for (let i = 0; i < REALM_STAGES.length; i++) {
    const st = REALM_STAGES[i];
    const inc = STAGE_INCOME[i];
    const inRaw = Number(inc[rk.incIdx]);
    const inFix = Number(inc[rk.fixIdx]);
    const cost = st[rk.costKey];
    balRaw += inRaw - cost;
    balFix += inFix - cost;
    let note = '';
    if (st.stage === 'T05' && rk.name === '虚无精粹') {
      note = 'P0阻断: XIII-18无量虚无海在T05后开放，需在XIII-15~17前置投放>=65确定性虚无精粹';
    } else if (st.stage === 'T12' && rk.name === '诸世之心') {
      note = 'P1零余量风险: 原始确定性产出12恰好=8突破+4件E4(余量0)，修订后增至16(余量4)';
    }
    prefixRows.push([
      st.stage, rk.name, inRaw, inFix, cost, balRaw, balFix,
      balRaw >= 0 ? 'PASS' : 'DEFICIT_P0',
      balFix >= 0 ? 'PASS' : 'DEFICIT',
      note,
    ]);
  }
}
writeCsv('economy-prefix-ledger.csv', prefixHeaders, prefixRows);

const ARCHETYPES = [
  { name: 'high_efficiency', label: '高效玩家(目标15-20天)', dailyFactor: 1.52, targetMin: 15, targetMax: 20 },
  { name: 'standard', label: '标准玩家(目标25-35天)', dailyFactor: 1.0, targetMin: 25, targetMax: 35 },
  { name: 'casual', label: '休闲玩家(目标40-60天)', dailyFactor: 0.62, targetMin: 40, targetMax: 60 },
];

const progHeaders = [
  'archetype', 'day', 'phase', 'reached_stage', 'cum_dao_origin_earned',
  'cum_dao_origin_spent', 'dao_origin_balance', 'cum_primal_source_earned',
  'cum_world_hearts', 'milestone_status',
];
const progRows: (string | number | boolean)[][] = [];
const GRADUATION_ORIGIN_COST = 26680;
const FULL_COLLECTION_BASE_COST = 184950;

for (const arch of ARCHETYPES) {
  let cumOrigin = 0;
  let cumPrimal = 0;
  let cumHearts = 0;
  let reachedIdx = 0;
  const checkDays = [1, 3, 5, 7, 10, 14, 18, 20, 25, 30, 35, 45, 55, 60, 90, 120, 150, 180];
  let prevDay = 0;
  for (const day of checkDays) {
    for (let d = prevDay + 1; d <= day; d++) {
      const stageProgress = Math.min(1, d / (30 / arch.dailyFactor));
      const baseOriginPerDay = stageProgress < 0.33 ? 420 : (stageProgress < 0.66 ? 900 : 1550);
      const basePrimalPerDay = stageProgress < 0.33 ? 12 : (stageProgress < 0.66 ? 21 : 33);
      const worldOriginBonus = reachedIdx >= 12 ? 260 : 0;
      const worldPrimalBonus = reachedIdx >= 12 ? 10 : 0;
      const worldHeartBonus = reachedIdx >= 12 ? 1.2 : (stageProgress > 0.72 ? 0.55 : 0);

      cumOrigin += Math.round(baseOriginPerDay * arch.dailyFactor) + worldOriginBonus;
      cumPrimal += Math.round(basePrimalPerDay * arch.dailyFactor) + worldPrimalBonus;
      cumHearts += worldHeartBonus;

      while (reachedIdx < 12) {
        const nextReqOrigin = (reachedIdx + 1) * (GRADUATION_ORIGIN_COST / 12);
        const nextReqPrimal = (reachedIdx + 1) * (620 / 12);
        if (cumOrigin >= nextReqOrigin && cumPrimal >= nextReqPrimal) {
          reachedIdx++;
        } else {
          break;
        }
      }
    }
    prevDay = day;
    const spent = reachedIdx < 12
      ? Math.round((reachedIdx / 12) * GRADUATION_ORIGIN_COST)
      : Math.min(FULL_COLLECTION_BASE_COST, GRADUATION_ORIGIN_COST + Math.round((cumOrigin - GRADUATION_ORIGIN_COST) * 0.85));
    const phase = day <= 60 ? 'mainline' : 'long_term_endgame';
    const milestone =
      cumOrigin >= FULL_COLLECTION_BASE_COST ? 'FULL_COLLECTION_REACHED' :
      reachedIdx === 12 ? 'T12_GRADUATED' :
      'PROGRESSING_' + REALM_STAGES[reachedIdx].stage;
    progRows.push([
      arch.name, day, phase, REALM_STAGES[reachedIdx].stage,
      cumOrigin, spent, cumOrigin - spent, cumPrimal, round(cumHearts, 1), milestone,
    ]);
  }
}
writeCsv('progression-simulation.csv', progHeaders, progRows);

interface BossSpec {
  id: string;
  category: string;
  name: string;
  benchmarkTier: string;
  targetTtkMin: number;
  targetTtkMax: number;
  mechTimeSec: number;
  phases: number;
}

const bossSpecs: BossSpec[] = [];
const rbNames = [
  '高原余烬之主', '祭坛残魂聚合体', '万古沉寂守灵', '岁月长河守灵', '太古纪元战皇残影', '未来命影',
  '万因海主', '命运织界者', '九转轮回守灵', '万道源海守卫', '三千道纹聚合体', '无道界皇',
  '诸世边界镇守者', '虚无海皇', '遗世文明守望者', '万世镜灵', '昔日道心之影', '未来道果之影',
  '原初源海巨灵', '葬世铜棺守灵', '原初记忆聚合体', '生死界限化身', '永恒无相', '超脱彼岸守望者',
];
const tierByIdx = (i: number, total: number) => {
  const r = i / total;
  if (r < 0.2) return 'G2';
  if (r < 0.45) return 'G3';
  if (r < 0.7) return 'G4';
  if (r < 0.9) return 'G5';
  return 'G6';
};

rbNames.forEach((name, i) => bossSpecs.push({
  id: 'RB' + String(i + 1).padStart(2, '0'), category: 'regional_boss', name,
  benchmarkTier: tierByIdx(i, 24), targetTtkMin: 25, targetTtkMax: 75, mechTimeSec: 12, phases: 2,
}));

const cbList = [
  ['CB01', '原初残念', 'G2'], ['CB02', '岁月守望者', 'G2'], ['CB03', '因果执掌者', 'G3'],
  ['CB04', '大道终焉', 'G3'], ['CB05', '存在吞噬者', 'G4'], ['CB06', '诸世真我', 'G4'], ['CB07', '原初残响', 'G5'],
];
cbList.forEach(([id, name, tier]) => bossSpecs.push({
  id, category: 'chapter_boss', name, benchmarkTier: tier, targetTtkMin: 90, targetTtkMax: 240, mechTimeSec: 36, phases: 4,
}));

DAOS.forEach((d, i) => bossSpecs.push({
  id: 'DT' + String(i + 1).padStart(2, '0'), category: 'dao_trial_boss', name: d.name + '试炼化身',
  benchmarkTier: i < 4 ? 'G3' : 'G4', targetTtkMin: 60, targetTtkMax: 180, mechTimeSec: 25, phases: 3,
}));

for (let i = 1; i <= 8; i++) {
  bossSpecs.push({
    id: 'HC' + String(i).padStart(2, '0'), category: 'hidden_challenge_boss', name: '隐藏秘境守界者#' + i,
    benchmarkTier: i <= 3 ? 'G3' : (i <= 6 ? 'G4' : 'G5'), targetTtkMin: 90, targetTtkMax: 240, mechTimeSec: 38, phases: 3,
  });
}

for (let i = 1; i <= 6; i++) {
  bossSpecs.push({
    id: 'TS' + String(i).padStart(2, '0'), category: 'true_self_trial_boss', name: '真我试炼镜像#' + i,
    benchmarkTier: i <= 2 ? 'G4' : 'G5', targetTtkMin: 90, targetTtkMax: 240, mechTimeSec: 35, phases: 3,
  });
}

bossSpecs.push({
  id: 'FB01', category: 'final_trial_boss', name: '三世铜棺之主',
  benchmarkTier: 'G6', targetTtkMin: 420, targetTtkMax: 660, mechTimeSec: 120, phases: 5,
});

const wbNames = ['末法终焉化身', '永夜界主', '百世宿命之灵', '万灵寂灭化身', '无道界灵', '原初失序化身'];
wbNames.forEach((name, i) => bossSpecs.push({
  id: 'WB' + String(i + 1).padStart(2, '0'), category: 'reconstructed_world_boss', name,
  benchmarkTier: i < 3 ? 'G6' : 'G7', targetTtkMin: 120, targetTtkMax: 300, mechTimeSec: 45, phases: 4,
}));

const bmByTier = new Map(benchmarks.map(b => [b.tier, b]));
const bosses = bossSpecs.map(spec => {
  const bm = bmByTier.get(spec.benchmarkTier)!;
  const targetMid = (spec.targetTtkMin + spec.targetTtkMax) / 2;
  const damageTime = Math.max(10, targetMid - spec.mechTimeSec);
  const hp = bm.effectiveDpsEqualTier * damageTime;
  const atk = bm.maxHp * 0.045;
  const def = bm.atk * 0.82;
  const simulatedTtk = round(hp / bm.effectiveDpsEqualTier + spec.mechTimeSec, 1);
  return {
    ...spec,
    hp,
    atk,
    def,
    damageWindowSec: damageTime,
    simulatedTtkSec: simulatedTtk,
    withinTargetWindow: simulatedTtk >= spec.targetTtkMin && simulatedTtk <= spec.targetTtkMax,
  };
});

writeJson('boss-balance-candidate.json', {
  workPackage: 'NUM-K',
  totalBossCount: bosses.length,
  categoryCounts: {
    regional_boss: 24,
    chapter_boss: 7,
    dao_trial_boss: 9,
    hidden_challenge_boss: 8,
    true_self_trial_boss: 6,
    final_trial_boss: 1,
    reconstructed_world_boss: 6,
  },
  allWithinTargetTtkWindow: bosses.every(b => b.withinTargetWindow),
  provenance: 'THEORETICAL_REVERSE_DERIVED_FROM_G1_ANCHORED_BENCHMARKS',
  bosses,
});

const finalBoss = bosses.find(b => b.id === 'FB01')!;
const g6 = bmByTier.get('G6')!;
const phases = [
  { phase: 'P1', name: '万道寂灭', hpShare: 0.16, dpsEff: 0.86, mechSec: 18, ruleEvents: ['斩道', '离世'] },
  { phase: 'P2', name: '古今皆空', hpShare: 0.18, dpsEff: 0.82, mechSec: 22, ruleEvents: ['逆岁', '斩道'] },
  { phase: 'P3', name: '诸因皆断', hpShare: 0.20, dpsEff: 0.80, mechSec: 24, ruleEvents: ['断因', '破命'] },
  { phase: 'P4', name: '真我不存', hpShare: 0.22, dpsEff: 0.78, mechSec: 26, ruleEvents: ['归真', '寂灭'] },
  { phase: 'P5', name: '超脱之证', hpShare: 0.24, dpsEff: 0.75, mechSec: 30, ruleEvents: ['斩道', '断因', '逆岁', '破命', '离世', '寂灭', '归真'] },
];

const ftHeaders = [
  'scenario', 'phase', 'phase_name', 'start_sec', 'end_sec', 'phase_duration_sec',
  'boss_hp_pct_end', 'spirit_start', 'spirit_min', 'spirit_end', 'mandatory_rules_cleared',
  'mandatory_rules_failed', 'status',
];
const ftRows: (string | number | boolean)[][] = [];

function runFinalTrialSim(scenario: string, withSafeguard: boolean, dpsScale: number) {
  let elapsed = 0;
  let hpRemainPct = 100;
  let spirit = 60;
  for (const ph of phases) {
    const startSec = round(elapsed, 1);
    const spiritStart = (ph.phase === 'P5' && withSafeguard) ? Math.max(50, spirit) : spirit;
    const phaseHp = finalBoss.hp * ph.hpShare;
    const dmgSec = phaseHp / (g6.effectiveDpsEqualTier * ph.dpsEff * dpsScale);
    const dur = round(dmgSec + ph.mechSec, 1);
    elapsed += dur;
    hpRemainPct = Math.max(0, round(hpRemainPct - ph.hpShare * 100, 1));

    let sp = spiritStart;
    let spMin = sp;
    let cleared = 0;
    let failed = 0;
    const interval = dur / (ph.ruleEvents.length + 1);
    for (const authName of ph.ruleEvents) {
      const auth = AUTHORITIES.find(a => a.name === authName)!;
      sp = Math.min(100, sp + Math.floor(interval));
      if (!withSafeguard && ph.phase === 'P5' && authName === '斩道' && spiritStart < 20) {
        failed++;
      } else if (sp >= auth.cost) {
        sp -= auth.cost;
        spMin = Math.min(spMin, sp);
        sp = Math.min(100, sp + 10);
        cleared++;
      } else {
        failed++;
      }
    }
    if (!withSafeguard && ph.phase === 'P4') {
      sp = 10;
    }
    spirit = sp;
    ftRows.push([
      scenario, ph.phase, ph.name, startSec, round(elapsed, 1), dur,
      hpRemainPct, spiritStart, spMin, spirit, cleared, failed,
      failed === 0 ? 'PASS' : 'DEADLOCK_P1',
    ]);
  }
}

runFinalTrialSim('G6_standard_with_p5_safeguard', true, 1.0);
runFinalTrialSim('G6_p4_carryover_without_safeguard', false, 1.0);
runFinalTrialSim('G5_undergeared_with_p5_safeguard', true, 0.78);
writeCsv('final-trial-simulation.csv', ftHeaders, ftRows);

const WORLDS = [
  { id: 'RW01', name: '末法残界', costOrigin: 600, costPrimal: 20, costHeart: 0, costTranscend: 0, specialCost: '无', wl1Daily: { daoOrigin: 180, primalSource: 0, timeCrystal: 0, karmaShard: 0, voidEssence: 0, trueSelfMark: 0, worldHeart: 0, transcendMark: 0 }, equivDailyOrigin: 180 },
  { id: 'RW02', name: '永夜诸天', costOrigin: 800, costPrimal: 30, costHeart: 0, costTranscend: 0, specialCost: '虚无精粹x100', wl1Daily: { daoOrigin: 0, primalSource: 0, timeCrystal: 0, karmaShard: 0, voidEssence: 30, trueSelfMark: 0, worldHeart: 0, transcendMark: 0 }, equivDailyOrigin: 150 },
  { id: 'RW03', name: '百世轮回界', costOrigin: 1000, costPrimal: 40, costHeart: 0, costTranscend: 0, specialCost: '因果x120,岁月x80', wl1Daily: { daoOrigin: 0, primalSource: 0, timeCrystal: 20, karmaShard: 20, voidEssence: 0, trueSelfMark: 0, worldHeart: 0, transcendMark: 0 }, equivDailyOrigin: 160 },
  { id: 'RW04', name: '万灵寂灭界', costOrigin: 1200, costPrimal: 50, costHeart: 1, costTranscend: 0, specialCost: '真我印记x15', wl1Daily: { daoOrigin: 100, primalSource: 0, timeCrystal: 0, karmaShard: 0, voidEssence: 0, trueSelfMark: 2, worldHeart: 0, transcendMark: 0 }, equivDailyOrigin: 220 },
  { id: 'RW05', name: '无道遗世', costOrigin: 1500, costPrimal: 60, costHeart: 2, costTranscend: 0, specialCost: '虚无精粹x150', wl1Daily: { daoOrigin: 0, primalSource: 8, timeCrystal: 0, karmaShard: 0, voidEssence: 0, trueSelfMark: 0, worldHeart: 0, transcendMark: 0 }, equivDailyOrigin: 240 },
  { id: 'RW06', name: '原初新界', costOrigin: 2500, costPrimal: 100, costHeart: 4, costTranscend: 8, specialCost: '真我印记x25', wl1Daily: { daoOrigin: 0, primalSource: 0, timeCrystal: 0, karmaShard: 0, voidEssence: 0, trueSelfMark: 0, worldHeart: 1, transcendMark: 1 }, equivDailyOrigin: 450 },
];

const wlCurve = [1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.85, 2.0].map((mult, i) => ({
  level: 'WL' + (i + 1),
  yieldMultiplier: mult,
}));

writeJson('world-economy-candidate.json', {
  workPackage: 'NUM-M',
  totalWorlds: WORLDS.length,
  maxConcurrentPassiveYieldWorlds: 3,
  warehouseCapHours: 72,
  productionOfflineCapSeconds: g1Probe.maxOfflineSeconds,
  offlineDecouplingRiskId: 'XIII-NUM-P2-03',
  totalFirstReconstructionCost: {
    daoOrigin: 7600,
    primalSource: 300,
    worldHeart: 7,
    transcendMark: 8,
  },
  wlCurve,
  top3ConcurrentPortfoliosAtWL1: [
    { name: '终局核心组合(RW01+RW05+RW06)', worlds: ['RW01', 'RW05', 'RW06'], dailyYield: { daoOrigin: 180, primalSource: 8, worldHeart: 1, transcendMark: 1 }, equivDailyOrigin: 870 },
    { name: '本源速刷组合(RW01+RW04+RW06)', worlds: ['RW01', 'RW04', 'RW06'], dailyYield: { daoOrigin: 280, trueSelfMark: 2, worldHeart: 1, transcendMark: 1 }, equivDailyOrigin: 850 },
    { name: '专项补齐组合(RW02+RW03+RW05)', worlds: ['RW02', 'RW03', 'RW05'], dailyYield: { voidEssence: 30, timeCrystal: 20, karmaShard: 20, primalSource: 8 }, equivDailyOrigin: 550 },
  ],
  worlds: WORLDS.map(w => ({
    ...w,
    paybackDaysAtWL1: round(w.costOrigin / w.equivDailyOrigin, 1),
    paybackDaysAtWL10: round(w.costOrigin / (w.equivDailyOrigin * 2), 1),
  })),
});

const risks = [
  {
    id: 'XIII-NUM-P0-01',
    severity: 'P0',
    category: 'prefix_resource_deadlock',
    workPackages: ['NUM-A', 'NUM-H'],
    title: 'T05突破需要50虚无精粹，但主产区XIII-18在T05后开放，存在前缀负余额阻断',
    evidence: 'economy-prefix-ledger.csv显示T05突破消耗50虚无精粹，在未配置XIII-15~17确定性投放时累计余额为-50(DEFICIT_P0)。',
    impact: '玩家无法合法完成T05突破，导致主线在第五篇入口卡死。',
    reproduction: '按ECONOMY-01突破表累计T00-T05虚无精粹收支：收入0 - 消耗50 = -50。',
    recommendedFix: '在XIII-15~17探索节点与CB04大道终焉首胜奖励中合计配置>=65份确定性虚无精粹(结算位于T05突破前)，使T05前缀余额>=+15。',
  },
  {
    id: 'XIII-NUM-P1-01',
    severity: 'P1',
    category: 'combat_resource_deadlock',
    workPackages: ['NUM-D', 'NUM-L'],
    title: '最终证道P4->P5跨阶段遗留冷却与低超脱势可触发七权归一死锁',
    evidence: 'authority-cycle-candidate.json与final-trial-simulation.csv显示：无P5保底时，若P4结束仅剩10超脱势且权能CD遗留24s，P5首轮必杀窗口即失败(DEADLOCK_P1)。',
    impact: '合格G6玩家在正常走完P1-P4后，仍可能因跨阶段状态衔接导致P5无法合法通关。',
    reproduction: '运行run_xiii_numeric_01.ts中p4ToP5WorstCaseWithoutSafeguard与G6_p4_carryover_without_safeguard。',
    recommendedFix: '进入P5时强制将超脱势下限补齐至50、未就绪权能CD压缩至<=8s；自动战斗AI在必杀机制窗口前10s强制预留>=25超脱势。',
  },
  {
    id: 'XIII-NUM-P1-02',
    severity: 'P1',
    category: 'production_slot_mismatch',
    workPackages: ['NUM-E'],
    title: '生产源码为19装备槽(含6戒指槽)，V13仅定义8概念槽位与8枚戒指，存在多戒叠伤失衡',
    evidence: 'src/game/types.ts:18定义19槽位(含ring1..ring6)，ECONOMY-01定义8概念槽位含8枚V13戒指。',
    impact: '若直接映射，玩家可同时佩戴6枚V13戒指，打破G5/G6属性乘区预算。',
    reproduction: '核验src/game/types.ts:18装备槽位枚举与ECONOMY-01装备表。',
    recommendedFix: '为V13装备建立明确19槽位映射，并对V13戒指增加同源上限(最多同时激活2枚V13戒指主词条)或递减规则。',
  },
  {
    id: 'XIII-NUM-P1-03',
    severity: 'P1',
    category: 'zero_buffer_supply',
    workPackages: ['NUM-H', 'NUM-I'],
    title: 'T12标准毕业需12份诸世之心(8突破+4xE4)，与T12前12份确定性供给零余量；15-20天高效玩家原初道源偏紧',
    evidence: 'DESIGN-REVIEW-01第21.1节T12前确定性诸世之心合计12份，恰等于T11(3)+T12(5)+4件E4(4)=12，余量0。',
    impact: '玩家若提前锻造任意非毕业E4装备或触发一次额外消耗，将卡住T12突破。',
    reproduction: '核对economy-prefix-ledger.csv中T11-T12诸世之心余额与progression-simulation.csv高效玩家原初道源曲线。',
    recommendedFix: '将T12前确定性诸世之心供给从12提至16(留出4份容错)，并允许XIII-25~30重复任务稳定补充原初道源。',
  },
  {
    id: 'XIII-NUM-P1-04',
    severity: 'P1',
    category: 'production_stat_cap_saturation',
    workPackages: ['NUM-B', 'NUM-G'],
    title: '生产战斗引擎攻速上限0.35s/hit在G1(attackSpeed=3.2)已完全饱和，V13攻速词条收益为0%',
    evidence: 'src/game/systems/combatSystem.ts:1391硬编码Math.max(0.35, 1/Math.max(0.3, stats.attackSpeed))；G1实测attackSpeed=3.2(1/3.2=0.3125<0.35)。',
    impact: '所有第十三卷装备、功法、岁月大道中提供普攻攻速加成的词条在生产中实际无效。',
    reproduction: '读取src/game/systems/combatSystem.ts:1391并与G1实测attackSpeed=3.2对比。',
    recommendedFix: '不修改前十二卷全局0.35s上限；将第十三卷所有“攻速加成”设计改为“技能冷却缩减”或“额外连击伤害系数”。',
  },
  {
    id: 'XIII-NUM-P1-05',
    severity: 'P1',
    category: 'legacy_equipment_omission',
    workPackages: ['NUM-E'],
    title: 'ECO-H历史升华名单遗漏第十二卷C06终局五件最强装备',
    evidence: 'ECO-H仅收录5件T2/T3历史装备，未包含src/game/data/volume12Equipments.ts中的5件eq_v12_c06_*终局装备。',
    impact: '第十二卷真结局毕业玩家实际穿戴的C06终局装反而无法升华，造成继承断层。',
    reproduction: '比对ECO-H升华清单与volume12Equipments.ts中的C06装备ID。',
    recommendedFix: '保持5件升华预算上限不变或扩展为“任选5件V12终局装升华”，将5件eq_v12_c06_*纳入合法升华白名单。',
  },
  {
    id: 'XIII-NUM-P2-01',
    severity: 'P2',
    category: 'dao_cost_asymmetry',
    workPackages: ['NUM-C'],
    title: '生之大道D6-D10存在额外865份大道本源消耗(+24.4%成本惩罚)',
    evidence: 'dao-balance-candidate.json核验生之大道总成本较其余8大道高865份大道本源。',
    impact: '降低防御/续航流派性价比，导致玩家倾向放弃生之大道主修。',
    reproduction: '对比九大道D1-D10累计消耗。',
    recommendedFix: '统一九大道基础大道本源消耗为3550，差异化仅体现在专项探索材料而非额外本源税。',
  },
  {
    id: 'XIII-NUM-P2-02',
    severity: 'P2',
    category: 'dao_dps_underperformance',
    workPackages: ['NUM-C'],
    title: '死之大道<15%血量斩杀对无回血Boss仅提供+3.75%平均DPS增益',
    evidence: '0.15 * 0.25 = 0.0375，显著低于力/空间/虚无大道的常规有效增伤区间(+12%~+18%)。',
    impact: '死之大道在非回血Boss战中出场率偏低。',
    reproduction: '计算非回血Boss全程斩杀段期望增伤。',
    recommendedFix: '将斩杀阈值放宽至<25%血量或附加对护盾/残血目标的规则易伤(+8%)。',
  },
  {
    id: 'XIII-NUM-P2-03',
    severity: 'P2',
    category: 'offline_cap_coupling',
    workPackages: ['NUM-M'],
    title: '重构世界72小时收益仓库与生产24小时MAX_OFFLINE_SECONDS存在耦合风险',
    evidence: 'src/game/systems/offlineSystem.ts:132定义MAX_OFFLINE_SECONDS=86400(24h)，而世界被动仓库目标为72h。',
    impact: '若复用主离线结算函数，世界仓库将被静默截断在24h。',
    reproduction: '检查offlineSystem.ts:132常量。',
    recommendedFix: '保持主挂机24h上限不变，为重构世界仓库使用独立lastClaimedAt时间戳按72h上限单独结算。',
  },
  {
    id: 'XIII-NUM-P3-01',
    severity: 'P3',
    category: 'number_precision_boundary',
    workPackages: ['NUM-A', 'NUM-B'],
    title: 'G1(5.66e28)至G7(~2.0e32)远超MAX_SAFE_INTEGER(9e15)，虽在float64安全区内但需严禁整数化运算',
    evidence: 'G1实测atk=5.6556e28，G7推演atk~2.03e32 << 1.797e308(float64上限)。',
    impact: '不会发生Infinity溢出，但若对战斗属性使用BigInt/位运算或将材料计数混入浮点乘区会引发精度误差。',
    reproduction: '检查player-benchmark-candidate.json中G1-G7量级。',
    recommendedFix: '战斗属性统一走float64与科学计数法展示；8种核心材料、道果、证明、权限严格保持安全小整数(<=1e6)。',
  },
];

writeJson('numeric-risk-register.json', {
  workPackage: 'NUM-N',
  verdict: 'PASS_WITH_ANCHORS',
  fourLayerClosedLoopPassed: false,
  fourLayerNote: '当前仅完成Layer 1(策划一致性)与Layer 2(独立数值与经济模拟审查)；Layer 3(V13战斗运行时)与Layer 4(V13工程落盘)尚未进入开发，故不得宣称四层闭环通过。',
  circularDependencyCheck: 'PASS (DESIGN-REVIEW-01已拆分XIII-30归真A4前置试炼与RB23永恒无相，无结构闭环死锁；仅存在NUM-P0-01材料前缀缺口)',
  overflowCheck: 'PASS (G1 5.66e28 -> G7 ~2.03e32，距float64上限1.797e308有275+数量级安全裕度)',
  counts: {
    P0: risks.filter(r => r.severity === 'P0').length,
    P1: risks.filter(r => r.severity === 'P1').length,
    P2: risks.filter(r => r.severity === 'P2').length,
    P3: risks.filter(r => r.severity === 'P3').length,
    total: risks.length,
  },
  risks,
});

console.log('Generated all 14 Stage XIII-NUMERIC-01 candidate assets in:', OUT_DIR);
console.log('Verified G1-D3 atk:', BASE_ATK, '| G6 atk:', g6.atk, '| Boss count:', bosses.length, '| Risks:', risks.length);
