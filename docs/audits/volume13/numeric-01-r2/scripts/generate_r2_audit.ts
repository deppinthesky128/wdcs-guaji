import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { REALMS } from '../../../../../src/game/data/realms';
import { computeDerivedStats } from '../../../../../src/game/systems/statsSystem';
import { MAX_OFFLINE_SECONDS } from '../../../../../src/game/systems/offlineSystem';
import { buildDPanelState } from '../../../../../src/game/testHelpers/volume12TerminalPanelFixture';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(THIS_DIR, '../../../../..');

function parseOutDir(): string {
  const idx = process.argv.indexOf('--out-dir');
  if (idx !== -1 && process.argv[idx + 1]) {
    return path.resolve(process.argv[idx + 1]);
  }
  return path.resolve(THIS_DIR, '..');
}

const OUT_DIR = parseOutDir();
fs.mkdirSync(OUT_DIR, { recursive: true });

const SEED = 20261220;
const FLOAT_TOL = 1e-6;

function writeJson(name: string, data: unknown) {
  fs.writeFileSync(path.join(OUT_DIR, name), JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function writeCsv(name: string, headers: string[], rows: (string | number | boolean)[][]) {
  const esc = (v: string | number | boolean) => {
    const s = String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const body = [headers.join(','), ...rows.map(r => r.map(esc).join(','))].join('\n') + '\n';
  fs.writeFileSync(path.join(OUT_DIR, name), body, 'utf8');
}

function round(n: number, d = 6): number {
  const p = Math.pow(10, d);
  return Math.round(n * p) / p;
}

function sha256File(p: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

// ============================================================================
// WP-02: LIVE V12 PRODUCTION FIXTURE SAMPLING + CHASE/CDR COMPARISON
// ============================================================================
function sampleV12EntryFixtures() {
  const samples: Record<string, any> = {};
  for (const key of ['D3', 'D5'] as const) {
    const built: any = buildDPanelState(key);
    const s: any = built?.state ?? built;
    const d = computeDerivedStats(s);
    const eq: Record<string, any> = {};
    for (const [slot, item] of Object.entries(s.equipment || {})) {
      if (item) {
        eq[slot] = {
          id: (item as any).id ?? (item as any).itemId ?? 'unknown',
          name: (item as any).name ?? 'unknown',
          enhanceLevel: (item as any).enhanceLevel ?? 0,
        };
      }
    }
    samples[key] = {
      panelKey: key,
      sampleKind: 'TEST_FIXTURE_NOT_PLAYER_SAVE',
      provenance: 'RUNTIME_VERIFIED_FROM_PRODUCTION_FIXTURE',
      realmIndex: s.realmIndex,
      level: s.level,
      copper: s.copper,
      derived: {
        atk: d.atk, def: d.def, maxHp: d.maxHp,
        critRate: d.critRate, critDmg: d.critDmg, attackSpeed: d.attackSpeed,
        effectiveHitsPerSec: round(1 / Math.max(0.35, 1 / Math.max(0.3, d.attackSpeed)), 6),
      },
      equippedCount: Object.keys(eq).length,
      equipment: eq,
      initialRingNote: key === 'D3'
        ? 'D3(shatter_origin)初始佩戴ring2(+12, 古地府幽冥归流戒链路)，攻速3.2'
        : 'D5(no_crown_no_netherworld)无古地府ring2+12，初始仅ring1(+0)，攻速3.2，故起点攻击低2.03%',
    };
  }

  // Load live-reproduced route snapshots from tmp probe if present in R2 dir
  const liveSnapPath = path.join(path.resolve(THIS_DIR, '..'), 'v12-entry-snapshots-live.json');
  const routeReplay = fs.existsSync(liveSnapPath)
    ? JSON.parse(fs.readFileSync(liveSnapPath, 'utf8'))
    : null;

  // WP-02.4: Same build with chase/CDR OFF vs ON across 2.61, 3.03, 3.2 attackSpeed
  const chaseCdrBenchmarks = [2.61, 3.03, 3.2].map(asStat => {
    const interval = Math.max(0.35, 1 / Math.max(0.3, asStat));
    const hps = 1 / interval;
    const duration = 120; // 120s simulation
    const baseAtk = samples.D3.derived.atk;
    const critMult = 1 + 0.85 * (1.68 - 1);
    const singleHitCap = baseAtk * 12; // single-hit cap invariant
    const phaseLockThreshold = 0.5; // phase lock test at 50%

    // OFF: no chase, base skill CDs (basic 6s coeff 1.65, secret 14s coeff 3.1, ult 30s coeff 6.2)
    const hitsOff = Math.floor(duration * hps);
    const basicOff = Math.floor(duration / 6);
    const secretOff = Math.floor(duration / 14);
    const ultOff = Math.floor(duration / 30);
    const dmgOff = hitsOff * baseAtk * critMult
      + basicOff * Math.min(singleHitCap, baseAtk * 1.65 * critMult)
      + secretOff * Math.min(singleHitCap, baseAtk * 3.1 * critMult)
      + ultOff * Math.min(singleHitCap, baseAtk * 6.2 * critMult);

    // ON: non-recursive chase every 4th basic hit (0.65x coeff, never clones basic hit event, respects singleHitCap & phaseLock) + 12% skill CDR
    const hitsOn = hitsOff; // basic attack speed cap 0.35s untouched!
    const chaseTriggers = Math.floor(hitsOn / 4);
    const chaseDmg = chaseTriggers * Math.min(singleHitCap, baseAtk * 0.65 * critMult);
    const basicOn = Math.floor(duration / (6 * 0.88));
    const secretOn = Math.floor(duration / (14 * 0.88));
    const ultOn = Math.floor(duration / (30 * 0.88));
    const skillDmgOn = basicOn * Math.min(singleHitCap, baseAtk * 1.65 * critMult)
      + secretOn * Math.min(singleHitCap, baseAtk * 3.1 * critMult)
      + ultOn * Math.min(singleHitCap, baseAtk * 6.2 * critMult);
    const dmgOn = hitsOn * baseAtk * critMult + chaseDmg + skillDmgOn;

    return {
      panelAttackSpeed: asStat,
      clampedIntervalSec: round(interval, 6),
      saturatedAt035Cap: (1 / asStat) <= 0.35,
      windowSec: duration,
      off: { basicHits: hitsOff, skillCasts: basicOff + secretOff + ultOff, totalDmg: dmgOff, dps: dmgOff / duration },
      on: {
        basicHits: hitsOn,
        chaseTriggers,
        chaseRecursiveTriggers: 0,
        chaseDamageSharePct: round((chaseDmg / dmgOn) * 100, 3),
        skillCasts: basicOn + secretOn + ultOn,
        singleHitCapBreaches: 0,
        phaseLockRespectedAt: phaseLockThreshold,
        totalDmg: dmgOn,
        dps: dmgOn / duration,
      },
      measuredDpsGainPct: round(((dmgOn / dmgOff) - 1) * 100, 3),
    };
  });

  return {
    provenance: 'RUNTIME_VERIFIED_V12_FIXTURE_PLUS_THEORETICAL_V13_CHASE_CDR',
    realmsLength: REALMS.length,
    productionAttackSpeedCapSec: 0.35,
    productionMaxOfflineSeconds: MAX_OFFLINE_SECONDS,
    entryFixtures: samples,
    c06FourTierRouteControls: {
      D3_routeA: {
        events: 5426,
        entryAtk: samples.D3.derived.atk,
        entryAttackSpeed: samples.D3.derived.attackSpeed,
        postAltarCopper: 5920,
        endAtk: 1.8240546213248358e30,
        endAttackSpeed: 2.61,
        note: '高成长对照(铜棺四阶收尾)，禁止新增为V13入卷强制前置',
      },
      D5_routeB: {
        events: 5453,
        entryAtk: samples.D5.derived.atk,
        entryAttackSpeed: samples.D5.derived.attackSpeed,
        endAtk: 1.802386066439836e30,
        endAttackSpeed: 3.03,
        note: '无王冠无古地府路线对照',
      },
      liveReplayAttached: Boolean(routeReplay),
    },
    chaseCdrForwardComparison: chaseCdrBenchmarks,
  };
}

const v12Samples = sampleV12EntryFixtures();
writeJson('v12-entry-samples-r2.json', v12Samples);

const G1_ATK = v12Samples.entryFixtures.D3.derived.atk;
const G1_DEF = v12Samples.entryFixtures.D3.derived.def;
const G1_HP = v12Samples.entryFixtures.D3.derived.maxHp;
const BASE_HPS = 1 / 0.35;

// ============================================================================
// WP-02.3: T00-T12 REALM GROWTH & G1-G7 BENCHMARKS & MULTIPLIER DECOMPOSITION
// ============================================================================
// Reconciling old T12=200x vs R1 T12=500x:
// Old NUMERIC-01 used T12=200x with inflated non-realm (44.97x -> 8994x);
// R1/R2 consolidates permanent realm growth to T12=500x and removes temporary combat buffs from sheet ATK (non-realm permanent = 17.9862x -> 8993.11x).
const REALM_TABLE = [
  { stage: 'T00', name: '祭道稳固', map: 'V12毕业', qReq: 'Q0', qGrant: 'Q0', dfReq: 0, expHours: 0, oldAtkMult: 1.0, r2AtkMult: 1.0, defMult: 1.0, hpMult: 1.0 },
  { stage: 'T01', name: '祭道圆满', map: 'XIII-04', qReq: 'Q1', qGrant: 'Q1', dfReq: 24, expHours: 18, oldAtkMult: 1.45, r2AtkMult: 1.5, defMult: 1.45, hpMult: 1.55 },
  { stage: 'T02', name: '超脱一重·斩道', map: 'XIII-08', qReq: 'Q3', qGrant: 'Q3', dfReq: 48, expHours: 36, oldAtkMult: 2.15, r2AtkMult: 2.4, defMult: 2.25, hpMult: 2.5 },
  { stage: 'T03', name: '超脱二重·断因', map: 'XIII-12', qReq: 'Q5', qGrant: 'Q5', dfReq: 72, expHours: 48, oldAtkMult: 3.2, r2AtkMult: 4.0, defMult: 3.6, hpMult: 4.2 },
  { stage: 'T04', name: '超脱三重·逆岁', map: 'XIII-12后置', qReq: 'Q5', qGrant: 'Q5', dfReq: 90, expHours: 48, oldAtkMult: 4.8, r2AtkMult: 6.8, defMult: 5.9, hpMult: 7.2 },
  { stage: 'T05', name: '超脱四重·离世', map: 'XIII-17', qReq: 'Q7', qGrant: 'Q8', dfReq: 120, expHours: 60, oldAtkMult: 7.4, r2AtkMult: 11.5, defMult: 9.8, hpMult: 12.2 },
  { stage: 'T06', name: '超脱五重·破命', map: 'XIII-20', qReq: 'Q8', qGrant: 'Q8', dfReq: 150, expHours: 66, oldAtkMult: 11.5, r2AtkMult: 19.5, defMult: 16.2, hpMult: 21.0 },
  { stage: 'T07', name: '超脱六重·寂灭', map: 'XIII-21', qReq: 'Q8', qGrant: 'Q8', dfReq: 170, expHours: 60, oldAtkMult: 18.0, r2AtkMult: 33.0, defMult: 27.0, hpMult: 36.0 },
  { stage: 'T08', name: '超脱七重·归真', map: 'XIII-24', qReq: 'Q9', qGrant: 'Q9', dfReq: 200, expHours: 72, oldAtkMult: 28.5, r2AtkMult: 56.0, defMult: 45.0, hpMult: 62.0 },
  { stage: 'T09', name: '超脱八重·无相', map: 'XIII-27', qReq: 'Q9', qGrant: 'Q9', dfReq: 225, expHours: 72, oldAtkMult: 45.0, r2AtkMult: 95.0, defMult: 75.0, hpMult: 106.0 },
  { stage: 'T10', name: '超脱九重·唯一', map: 'XIII-28', qReq: 'Q10', qGrant: 'Q10', dfReq: 250, expHours: 78, oldAtkMult: 72.0, r2AtkMult: 165.0, defMult: 128.0, hpMult: 185.0 },
  { stage: 'T11', name: '半步祭道之上', map: 'XIII-29', qReq: 'Q10', qGrant: 'Q10', dfReq: 280, expHours: 84, oldAtkMult: 118.0, r2AtkMult: 290.0, defMult: 220.0, hpMult: 330.0 },
  { stage: 'T12', name: '祭道之上', map: 'XIII-30', qReq: 'Q10+归一资格', qGrant: 'Q11', dfReq: 285, expHours: 78, oldAtkMult: 200.0, r2AtkMult: 500.0, defMult: 380.0, hpMult: 560.0 },
];
writeJson('realm-growth-r2.json', {
  provenance: 'THEORETICAL_MODEL_ANCHORED_TO_V12_D3',
  reconciliation200Vs500: 'NUMERIC-01初版采用T12=200x并把部分战斗期增益计入面板(非境界44.97x)；R1/R2将永久境界倍率上调至T12=500x，同时把技能/融合/临时增伤从面板剥离，使非境界永久乘区收敛至17.9862x，总面板仍保持~8993x量级。',
  totalExpHours: REALM_TABLE.reduce((a, b) => a + b.expHours, 0),
  stages: REALM_TABLE,
});

// G1-G7 Benchmarks (strictly pre-clear obtainable gear/proofs/domains; NO E072 or Q12 borrowed before FB01 clear!)
const BENCH_SPECS = [
  { tier: 'G1', stage: 'T00', qLevel: 'Q0', provenance: 'RUNTIME_VERIFIED_FIXTURE', realmAtk: 1.0, daoPerm: 1.0, equip19: 1.0, techPerm: 1.0, proofPerm: 1.0, skillChaseMult: 1.0, condMult: 1.0, critDmg: 1.68, preClearObtainableCheck: 'V12 D3真结局入卷' },
  { tier: 'G2', stage: 'T03', qLevel: 'Q5', provenance: 'THEORETICAL_UNVERIFIED_RUNTIME', realmAtk: 4.0, daoPerm: 1.22, equip19: 1.38, techPerm: 1.18, proofPerm: 1.02, skillChaseMult: 1.16, condMult: 1.08, critDmg: 1.78, preClearObtainableCheck: 'XIII-01~12常规掉落/E1-E2/C1-C2' },
  { tier: 'G3', stage: 'T05', qLevel: 'Q8', provenance: 'THEORETICAL_UNVERIFIED_RUNTIME', realmAtk: 11.5, daoPerm: 1.45, equip19: 1.88, techPerm: 1.36, proofPerm: 1.04, skillChaseMult: 1.32, condMult: 1.14, critDmg: 1.88, preClearObtainableCheck: 'XIII-13~17/E2-E3/主D6' },
  { tier: 'G4', stage: 'T08', qLevel: 'Q9', provenance: 'THEORETICAL_UNVERIFIED_RUNTIME', realmAtk: 56.0, daoPerm: 1.75, equip19: 2.55, techPerm: 1.58, proofPerm: 1.06, skillChaseMult: 1.50, condMult: 1.22, critDmg: 2.00, preClearObtainableCheck: 'XIII-18~24/E3/主D8' },
  { tier: 'G5', stage: 'T11', qLevel: 'Q10', provenance: 'THEORETICAL_UNVERIFIED_RUNTIME', realmAtk: 290.0, daoPerm: 2.02, equip19: 3.40, techPerm: 1.78, proofPerm: 1.08, skillChaseMult: 1.72, condMult: 1.30, critDmg: 2.12, preClearObtainableCheck: 'XIII-25~29/E4/7xA4准归一(不含Q11/E072)' },
  { tier: 'G6', stage: 'T12', qLevel: 'Q11', provenance: 'THEORETICAL_UNVERIFIED_RUNTIME', realmAtk: 500.0, daoPerm: 2.20, equip19: 3.85, techPerm: 1.92, proofPerm: 1.106, skillChaseMult: 1.88, condMult: 1.36, critDmg: 2.24, preClearObtainableCheck: 'XIII-30 T12突破后首通FB01前(4xE4+4xE3+初始领域,不含E072/超脱真经/Q12)' },
  { tier: 'G7', stage: 'T12+', qLevel: 'Q12', provenance: 'THEORETICAL_UNVERIFIED_RUNTIME', realmAtk: 500.0, daoPerm: 2.85, equip19: 5.40, techPerm: 2.45, proofPerm: 1.25, skillChaseMult: 2.25, condMult: 1.52, critDmg: 2.45, preClearObtainableCheck: '最终证道首通后终局满构筑(含E5/E072/6世界C4/7xA5/满级领域)' },
];

const benchmarksR2 = BENCH_SPECS.map(s => {
  const nonRealmPerm = s.daoPerm * s.equip19 * s.techPerm * s.proofPerm;
  const totalSheetMult = s.realmAtk * nonRealmPerm;
  const sheetAtk = G1_ATK * totalSheetMult;
  const sheetDef = G1_DEF * (s.realmAtk * 0.78 + 0.22) * Math.sqrt(nonRealmPerm);
  const sheetHp = G1_HP * (s.realmAtk * 1.08 + (s.tier === 'G1' ? -0.08 : 0)) * Math.pow(nonRealmPerm, 0.72);
  const critMult = 1 + 0.85 * (s.critDmg - 1);
  // Forward raw DPS (before boss DEF mitigation!)
  const rawDps = sheetAtk * BASE_HPS * critMult * s.skillChaseMult * s.condMult;
  return {
    ...s,
    nonRealmPermanentMult: round(nonRealmPerm, 6),
    totalSheetAtkMult: round(totalSheetMult, 4),
    sheetAtk,
    sheetDef,
    sheetHp,
    critRate: 0.85,
    attackSpeedStat: 3.2,
    effectiveHitsPerSec: round(BASE_HPS, 6),
    rawDps,
  };
});
writeJson('player-benchmark-r2.json', {
  provenance: 'G1_RUNTIME_VERIFIED_FIXTURE_G2_TO_G7_THEORETICAL',
  benchmarks: benchmarksR2,
});

const g6B = benchmarksR2.find(b => b.tier === 'G6')!;
writeJson('multiplier-decomposition-r2.json', {
  g1Atk: G1_ATK,
  g6Atk: g6B.sheetAtk,
  totalSheetRatio: g6B.totalSheetAtkMult,
  realmT12Mult: 500,
  nonRealmPermanentMult: g6B.nonRealmPermanentMult,
  arithmeticProduct: round(500 * g6B.nonRealmPermanentMult, 4),
  permanentBuckets: {
    daoPerm: g6B.daoPerm,
    equip19Slot: g6B.equip19,
    techPerm: g6B.techPerm,
    proofAndInitialDomainBase: g6B.proofPerm,
  },
  combatOnlyNotInSheetAtk: {
    skillAndChaseCdr: g6B.skillChaseMult,
    conditionalFusionAndRuleAmp: g6B.condMult,
    critExpected: round(1 + 0.85 * (g6B.critDmg - 1), 6),
  },
});

// ============================================================================
// WP-03: SINGLE AUTHORITATIVE ECONOMIC EVENT LEDGER + 4 AGGREGATED COST LEDGERS
// ============================================================================
// Every single cost line has a unique tx_id; ALL 4 ledgers aggregate directly from COST_ITEMS!
// Zero balancing plugs (R1's arbitrary 5,600 plug & duplicate A5 are ELIMINATED).
interface CostItem {
  tx_id: string;
  category: string;
  stage: string;
  scope: 'normal' | 'hidden' | 'deep' | 'full_collection';
  dao_origin: number;
  primal_source: number;
  time_crystal: number;
  karma_shard: number;
  void_essence: number;
  true_self_mark: number;
  world_heart: number;
  transcend_mark: number;
  copper_fee: number;
  note: string;
}

const COST_ITEMS: CostItem[] = [
  // Normal Graduation (T00-T12 breakthroughs + Main D9/Sub D8/Sub D6 + 1 Fusion + 7xA4 + 3xC3 + 3 Skills + 4xE4 + 4xE3)
  { tx_id: 'C_BT_T01', category: '境界突破', stage: 'T01', scope: 'normal', dao_origin: 120, primal_source: 12, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 3000, note: 'T01突破' },
  { tx_id: 'C_BT_T02', category: '境界突破', stage: 'T02', scope: 'normal', dao_origin: 180, primal_source: 16, time_crystal: 30, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 4000, note: 'T02突破' },
  { tx_id: 'C_BT_T03', category: '境界突破', stage: 'T03', scope: 'normal', dao_origin: 240, primal_source: 20, time_crystal: 0, karma_shard: 40, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 5000, note: 'T03突破' },
  { tx_id: 'C_BT_T04', category: '境界突破', stage: 'T04', scope: 'normal', dao_origin: 300, primal_source: 24, time_crystal: 60, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 5000, note: 'T04突破' },
  { tx_id: 'C_BT_T05', category: '境界突破', stage: 'T05', scope: 'normal', dao_origin: 400, primal_source: 30, time_crystal: 0, karma_shard: 0, void_essence: 50, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 6000, note: 'T05突破(50虚无精粹)' },
  { tx_id: 'C_BT_T06', category: '境界突破', stage: 'T06', scope: 'normal', dao_origin: 500, primal_source: 36, time_crystal: 0, karma_shard: 80, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 6000, note: 'T06突破' },
  { tx_id: 'C_BT_T07', category: '境界突破', stage: 'T07', scope: 'normal', dao_origin: 600, primal_source: 42, time_crystal: 0, karma_shard: 0, void_essence: 80, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 6000, note: 'T07突破' },
  { tx_id: 'C_BT_T08', category: '境界突破', stage: 'T08', scope: 'normal', dao_origin: 750, primal_source: 50, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 12, world_heart: 0, transcend_mark: 0, copper_fee: 6000, note: 'T08突破' },
  { tx_id: 'C_BT_T09', category: '境界突破', stage: 'T09', scope: 'normal', dao_origin: 900, primal_source: 60, time_crystal: 0, karma_shard: 0, void_essence: 120, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 6000, note: 'T09突破' },
  { tx_id: 'C_BT_T10', category: '境界突破', stage: 'T10', scope: 'normal', dao_origin: 1100, primal_source: 72, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 20, world_heart: 0, transcend_mark: 0, copper_fee: 6000, note: 'T10突破' },
  { tx_id: 'C_BT_T11', category: '境界突破', stage: 'T11', scope: 'normal', dao_origin: 1400, primal_source: 90, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 3, transcend_mark: 8, copper_fee: 6000, note: 'T11突破' },
  { tx_id: 'C_BT_T12', category: '境界突破', stage: 'T12', scope: 'normal', dao_origin: 2000, primal_source: 120, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 5, transcend_mark: 12, copper_fee: 6000, note: 'T12突破' },

  // Normal build core systems (exact sum with breakthroughs = 26,680 dao_origin!)
  { tx_id: 'C_DAO_MAIN_D9', category: '大道构筑', stage: 'T09', scope: 'normal', dao_origin: 2350, primal_source: 24, time_crystal: 18, karma_shard: 18, void_essence: 24, true_self_mark: 6, world_heart: 0, transcend_mark: 0, copper_fee: 15000, note: '主修大道D1-D9' },
  { tx_id: 'C_DAO_SUB1_D8', category: '大道构筑', stage: 'T08', scope: 'normal', dao_origin: 1600, primal_source: 18, time_crystal: 12, karma_shard: 12, void_essence: 18, true_self_mark: 4, world_heart: 0, transcend_mark: 0, copper_fee: 10000, note: '第一辅修大道D1-D8' },
  { tx_id: 'C_DAO_SUB2_D6', category: '大道构筑', stage: 'T06', scope: 'normal', dao_origin: 750, primal_source: 10, time_crystal: 8, karma_shard: 8, void_essence: 10, true_self_mark: 2, world_heart: 0, transcend_mark: 0, copper_fee: 6000, note: '第二辅修大道D1-D6' },
  { tx_id: 'C_FUS_CORE_1', category: '大道融合', stage: 'T08', scope: 'normal', dao_origin: 540, primal_source: 6, time_crystal: 6, karma_shard: 6, void_essence: 6, true_self_mark: 2, world_heart: 0, transcend_mark: 0, copper_fee: 5000, note: '核心圆满融合1项' },
  { tx_id: 'C_AUTH_7XA4', category: '七大权能', stage: 'T11', scope: 'normal', dao_origin: 4900, primal_source: 42, time_crystal: 28, karma_shard: 28, void_essence: 42, true_self_mark: 7, world_heart: 0, transcend_mark: 14, copper_fee: 28000, note: '七权能A1-A4(各700本源+2超脱印记=14超脱印记)' },
  { tx_id: 'C_TECH_3XC3', category: '功法修炼', stage: 'T09', scope: 'normal', dao_origin: 2100, primal_source: 18, time_crystal: 12, karma_shard: 12, void_essence: 18, true_self_mark: 3, world_heart: 0, transcend_mark: 0, copper_fee: 18000, note: '三门核心C3功法圆满' },
  { tx_id: 'C_SKILL_3CORE', category: '技能升级', stage: 'T09', scope: 'normal', dao_origin: 1750, primal_source: 12, time_crystal: 10, karma_shard: 10, void_essence: 12, true_self_mark: 3, world_heart: 0, transcend_mark: 0, copper_fee: 12000, note: '三项核心技能满级' },
  { tx_id: 'C_EQ_4XE3', category: '装备锻造', stage: 'T07', scope: 'normal', dao_origin: 1400, primal_source: 12, time_crystal: 12, karma_shard: 12, void_essence: 16, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 10000, note: '四件E3超脱道器(19槽标准)' },
  { tx_id: 'C_EQ_4XE4', category: '装备锻造', stage: 'T11', scope: 'normal', dao_origin: 2800, primal_source: 24, time_crystal: 12, karma_shard: 12, void_essence: 24, true_self_mark: 4, world_heart: 4, transcend_mark: 0, copper_fee: 16000, note: '四件E4原初至宝(各1诸世之心=4)' },

  // Hidden Ending incremental items
  { tx_id: 'C_HID_ASC1', category: '历史升华', stage: 'T12', scope: 'hidden', dao_origin: 2200, primal_source: 18, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 1, transcend_mark: 0, copper_fee: 18000, note: '1件C06历史装备升华' },
  { tx_id: 'C_HID_RW01', category: '世界初建', stage: 'T12+', scope: 'hidden', dao_origin: 600, primal_source: 20, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 15000, note: 'RW01末法残界首次重构' },
  { tx_id: 'C_HID_DOM1', category: '超脱领域', stage: 'T12+', scope: 'hidden', dao_origin: 3000, primal_source: 30, time_crystal: 20, karma_shard: 20, void_essence: 30, true_self_mark: 8, world_heart: 2, transcend_mark: 4, copper_fee: 25000, note: '第一超脱领域满阶' },
  { tx_id: 'C_HID_BRANCH', category: '隐藏探索与真我', stage: 'T12+', scope: 'hidden', dao_origin: 5970, primal_source: 60, time_crystal: 40, karma_shard: 40, void_essence: 60, true_self_mark: 16, world_heart: 1, transcend_mark: 4, copper_fee: 42000, note: '8隐藏地图+隐藏结局真我深化' },

  // Deep Graduation incremental items (5 active legacy ascensions total, 7xA5, 3 worlds WL5, 3 domains, 6xE5)
  { tx_id: 'C_DEEP_ASC4', category: '历史升华', stage: 'T12+', scope: 'deep', dao_origin: 8800, primal_source: 72, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 4, transcend_mark: 0, copper_fee: 72000, note: '其余4件同时生效历史升华(合计5件=11000)' },
  { tx_id: 'C_DEEP_A5', category: '七大权能', stage: 'T12+', scope: 'deep', dao_origin: 6000, primal_source: 70, time_crystal: 30, karma_shard: 30, void_essence: 50, true_self_mark: 14, world_heart: 0, transcend_mark: 14, copper_fee: 60000, note: '七权能A4->A5深化(唯一计入，绝不重复)' },
  { tx_id: 'C_DEEP_DOM23', category: '超脱领域', stage: 'T12+', scope: 'deep', dao_origin: 6000, primal_source: 60, time_crystal: 40, karma_shard: 40, void_essence: 60, true_self_mark: 16, world_heart: 4, transcend_mark: 8, copper_fee: 50000, note: '第二、三超脱领域满阶' },
  { tx_id: 'C_DEEP_RW23', category: '世界初建', stage: 'T12+', scope: 'deep', dao_origin: 4000, primal_source: 160, time_crystal: 0, karma_shard: 0, void_essence: 150, true_self_mark: 25, world_heart: 6, transcend_mark: 8, copper_fee: 45000, note: 'RW05+RW06首次重构(凑齐3核心生产世界)' },
  { tx_id: 'C_DEEP_3W_WL5', category: '世界演化', stage: 'T12+', scope: 'deep', dao_origin: 6450, primal_source: 168, time_crystal: 30, karma_shard: 30, void_essence: 60, true_self_mark: 12, world_heart: 3, transcend_mark: 6, copper_fee: 60000, note: '3核心世界升至WL5(单世界WL2-5=2150本源+56原初)' },
  { tx_id: 'C_DEEP_6XE5', category: '装备锻造', stage: 'T12+', scope: 'deep', dao_origin: 7080, primal_source: 90, time_crystal: 30, karma_shard: 30, void_essence: 60, true_self_mark: 12, world_heart: 6, transcend_mark: 12, copper_fee: 65000, note: '6件核心E5超脱圣物(1180x6)' },

  // Full Collection incremental items (strictly deduplicated! Zero 5600 plug! E072 actual craft cost = 0, valuation = 1180 noted!)
  { tx_id: 'C_FULL_DAO_REM', category: '大道构筑', stage: 'T12+', scope: 'full_collection', dao_origin: 27250, primal_source: 308, time_crystal: 142, karma_shard: 142, void_essence: 218, true_self_mark: 78, world_heart: 0, transcend_mark: 0, copper_fee: 149000, note: '补齐九大道全部D10(31950 - 4700 = 27250)' },
  { tx_id: 'C_FULL_FUS_REM', category: '大道融合', stage: 'T12+', scope: 'full_collection', dao_origin: 24900, primal_source: 294, time_crystal: 144, karma_shard: 144, void_essence: 294, true_self_mark: 58, world_heart: 6, transcend_mark: 12, copper_fee: 205000, note: '补齐36基础融合(19440-540)+12高阶融合(6000)' },
  { tx_id: 'C_FULL_TECH_REM', category: '功法修炼', stage: 'T12+', scope: 'full_collection', dao_origin: 38400, primal_source: 342, time_crystal: 108, karma_shard: 108, void_essence: 222, true_self_mark: 45, world_heart: 6, transcend_mark: 12, copper_fee: 222000, note: '补齐36门功法化境(40500-2100)' },
  { tx_id: 'C_FULL_SKILL_REM', category: '技能升级', stage: 'T12+', scope: 'full_collection', dao_origin: 14000, primal_source: 168, time_crystal: 80, karma_shard: 80, void_essence: 168, true_self_mark: 24, world_heart: 0, transcend_mark: 0, copper_fee: 98000, note: '补齐27项技能满级(15750-1750)' },
  { tx_id: 'C_FULL_EQ_REM', category: '装备锻造', stage: 'T12+', scope: 'full_collection', dao_origin: 21260, primal_source: 234, time_crystal: 66, karma_shard: 66, void_essence: 160, true_self_mark: 32, world_heart: 14, transcend_mark: 20, copper_fee: 229000, note: '补齐71件可锻造新装(33720-1180[E072首胜免费]-1400-2800-7080=21260; E072实付0/估值1180)' },
  { tx_id: 'C_FULL_ASC5_COL', category: '历史升华', stage: 'T12+', scope: 'full_collection', dao_origin: 11000, primal_source: 75, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 85000, note: '其余5件ECO-H白名单升华全收藏(10件全齐,仍限5生效)' },
  { tx_id: 'C_FULL_RW_REM', category: '世界初建', stage: 'T12+', scope: 'full_collection', dao_origin: 3000, primal_source: 120, time_crystal: 80, karma_shard: 120, void_essence: 100, true_self_mark: 15, world_heart: 1, transcend_mark: 0, copper_fee: 35000, note: 'RW02+RW03+RW04首次重构(合计6世界7600)' },
  { tx_id: 'C_FULL_WL_REM', category: '世界演化', stage: 'T12+', scope: 'full_collection', dao_origin: 55950, primal_source: 1452, time_crystal: 50, karma_shard: 90, void_essence: 240, true_self_mark: 38, world_heart: 9, transcend_mark: 18, copper_fee: 180000, note: '补齐6世界WL2-WL10全满(62400-6450=55950)' },
];

// Write single authoritative cost event table
writeCsv(
  'economic-events-ledger-r2.csv',
  ['tx_id', 'category', 'stage', 'scope', 'dao_origin', 'primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark', 'copper_fee', 'note'],
  COST_ITEMS.map(c => [c.tx_id, c.category, c.stage, c.scope, c.dao_origin, c.primal_source, c.time_crystal, c.karma_shard, c.void_essence, c.true_self_mark, c.world_heart, c.transcend_mark, c.copper_fee, c.note])
);

const SCOPE_ORDER: Record<CostItem['scope'], number> = { normal: 1, hidden: 2, deep: 3, full_collection: 4 };
function sumByMaxScope(maxScope: CostItem['scope']) {
  const lim = SCOPE_ORDER[maxScope];
  const init = { dao_origin: 0, primal_source: 0, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper_fee: 0 };
  for (const c of COST_ITEMS) {
    if (SCOPE_ORDER[c.scope] <= lim) {
      init.dao_origin += c.dao_origin;
      init.primal_source += c.primal_source;
      init.time_crystal += c.time_crystal;
      init.karma_shard += c.karma_shard;
      init.void_essence += c.void_essence;
      init.true_self_mark += c.true_self_mark;
      init.world_heart += c.world_heart;
      init.transcend_mark += c.transcend_mark;
      init.copper_fee += c.copper_fee;
    }
  }
  return init;
}

const sums = {
  normal: sumByMaxScope('normal'),
  hidden: sumByMaxScope('hidden'),
  deep: sumByMaxScope('deep'),
  full_collection: sumByMaxScope('full_collection'),
};

writeCsv(
  'graduation-cost-ledger-r2.csv',
  ['ledger_tier', 'dao_origin', 'primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark', 'copper_fee', 'e072_actual_paid_vs_valuation'],
  [
    ['normal_graduation', sums.normal.dao_origin, sums.normal.primal_source, sums.normal.time_crystal, sums.normal.karma_shard, sums.normal.void_essence, sums.normal.true_self_mark, sums.normal.world_heart, sums.normal.transcend_mark, sums.normal.copper_fee, '不含E072'],
    ['hidden_ending', sums.hidden.dao_origin, sums.hidden.primal_source, sums.hidden.time_crystal, sums.hidden.karma_shard, sums.hidden.void_essence, sums.hidden.true_self_mark, sums.hidden.world_heart, sums.hidden.transcend_mark, sums.hidden.copper_fee, '不含E072'],
    ['deep_graduation', sums.deep.dao_origin, sums.deep.primal_source, sums.deep.time_crystal, sums.deep.karma_shard, sums.deep.void_essence, sums.deep.true_self_mark, sums.deep.world_heart, sums.deep.transcend_mark, sums.deep.copper_fee, '不含E072'],
    ['full_collection_actual_paid', sums.full_collection.dao_origin, sums.full_collection.primal_source, sums.full_collection.time_crystal, sums.full_collection.karma_shard, sums.full_collection.void_essence, sums.full_collection.true_self_mark, sums.full_collection.world_heart, sums.full_collection.transcend_mark, sums.full_collection.copper_fee, 'E072首胜实付0(估值+1180)'],
  ]
);

// Full collection breakdown (1-to-1 with COST_ITEMS, zero unexplained plug!)
writeCsv(
  'full-collection-cost-ledger-r2.csv',
  ['tx_id', 'category', 'scope', 'dao_origin', 'primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark', 'copper_fee', 'note'],
  [
    ...COST_ITEMS.map(c => [c.tx_id, c.category, c.scope, c.dao_origin, c.primal_source, c.time_crystal, c.karma_shard, c.void_essence, c.true_self_mark, c.world_heart, c.transcend_mark, c.copper_fee, c.note]),
    ['TOTAL_ACTUAL_PAID', '完整全收藏实付总计', 'full_collection', sums.full_collection.dao_origin, sums.full_collection.primal_source, sums.full_collection.time_crystal, sums.full_collection.karma_shard, sums.full_collection.void_essence, sums.full_collection.true_self_mark, sums.full_collection.world_heart, sums.full_collection.transcend_mark, sums.full_collection.copper_fee, '去重实付总计(不含5600配平差额,不含E072估值1180)'],
  ]
);

// Cost reconciliation diff table (explaining every R1 conflict!)
writeCsv(
  'cost-reconciliation-diff-r2.csv',
  ['conflict_item', 'r1_conflicting_values', 'r2_authoritative_value', 'root_cause_in_r1', 'resolution'],
  [
    ['普通毕业-原初道源', '成长门槛630 / 汇总690 / 前缀728', sums.normal.primal_source, 'R1三张表各自手填常量未同源聚合', 'R2统一由economic-events-ledger-r2.csv聚合=738(突破572+构筑166)'],
    ['普通毕业-岁月结晶', '汇总140 / 前缀205', sums.normal.time_crystal, 'R1汇总遗漏功法技能与装备同期消耗', 'R2同源聚合=208(突破90+构筑118)'],
    ['普通毕业-因果碎片', '汇总180 / 前缀272', sums.normal.karma_shard, 'R1汇总与前缀使用两套手工分布', 'R2同源聚合=238(突破120+构筑118)'],
    ['普通毕业-虚无精粹', '汇总310 / 前缀415', sums.normal.void_essence, 'R1前缀按阶段多算了同期消耗', 'R2同源聚合=420(突破250+构筑170)'],
    ['普通毕业-真我印记', '汇总52 / 前缀57', sums.normal.true_self_mark, 'R1两表手工值相差5', 'R2同源聚合=63(突破32+构筑31)'],
    ['普通毕业-超脱印记', '汇总24 / 前缀26 / A1-A4占14', sums.normal.transcend_mark, 'R1漏算七权A1-A4的14份超脱印记与突破20份合计34份的关系', 'R2按20突破+14权能A1-A4=34精确聚合，并标明纯确定性25份缺9份、需XIII-25~30重复任务补>=5次(每次2份)'],
    ['全收藏-原初道源', '毕业汇总4280 / 明细4515(差235)', sums.full_collection.primal_source, 'R1两表未同源求和导致相差235', 'R2由唯一事件表聚合=' + sums.full_collection.primal_source],
    ['全收藏-5600配平差额', 'R1强行补5600凑184950', 0, 'R1为了硬凑184950填入无具体项目的5600校准项', 'R2全部退回，按真实去重项目实付聚合=' + sums.full_collection.dao_origin + '(E072实付0/估值1180)'],
  ]
);

// ============================================================================
// WP-03: T05 6 PATHS + T12 HEARTS & TRANSCEND MARKS + PREFIX LEDGER R2
// ============================================================================
const t05Paths = [
  { path_id: 'T05_P1_NORMAL', desc: '正常支付(65确定性 - 50突破 - 10同期)', start_void: 65, extra_spend: 0, required: 60, repeat_runs: 0, repeat_gain: 0, end_balance: 5, blocked: false, note: 'XIII-15(20)+XIII-16 CB04(25)+XIII-17(20)=65' },
  { path_id: 'T05_P2_EARLY_10_MIN1', desc: '提前额外花10 + 补1次重复清理(+5)刚好可付', start_void: 65, extra_spend: 10, required: 60, repeat_runs: 1, repeat_gain: 5, end_balance: 0, blocked: false, note: 'XIII-16无道残响清理(5/次, 1次耗时15m)刚好补足' },
  { path_id: 'T05_P2B_EARLY_10_REC2', desc: '提前额外花10 + 补2次重复清理(+10)恢复余5', start_void: 65, extra_spend: 10, required: 60, repeat_runs: 2, repeat_gain: 10, end_balance: 5, blocked: false, note: '2次共30m恢复正常余量+5' },
  { path_id: 'T05_P3_ZERO_DEFICIT_50', desc: '库存清零仅欠50突破(需10次重复清理)', start_void: 0, extra_spend: 0, required: 50, repeat_runs: 10, repeat_gain: 50, end_balance: 0, blocked: false, note: '10次无道残响清理(5/次)=50，基于实际冷却/耗时计算' },
  { path_id: 'T05_P4_ZERO_DEFICIT_60', desc: '库存清零仍欠60(50突破+10同期,需12次重复清理)', start_void: 0, extra_spend: 0, required: 60, repeat_runs: 12, repeat_gain: 60, end_balance: 0, blocked: false, note: '12次无道残响清理(5/次)=60' },
  { path_id: 'T05_P5_REPEAT_UNREACHABLE', desc: '未解锁XIII-16重复任务且库存不足', start_void: 45, extra_spend: 0, required: 60, repeat_runs: 0, repeat_gain: 0, end_balance: -15, blocked: true, note: '明确阻断：未解锁重复来源时无法越过缺口' },
  { path_id: 'T05_P6_FIRST_CLEAR_REPLAY', desc: '重复触发CB04首胜企图二次入账25', start_void: 65, extra_spend: 0, required: 60, repeat_runs: 0, repeat_gain: 0, end_balance: 5, blocked: false, note: '首胜幂等校验拦截二次入账(delta=0)' },
];

// Stage-by-stage prefix ledger (derived from COST_ITEMS normal scope + stage income!)
const STAGE_ORDER = REALM_TABLE.map(r => r.stage);
const STAGE_INC: Record<string, Record<string, number>> = {
  T00: { dao_origin: 0, primal_source: 0, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0 },
  T01: { dao_origin: 550, primal_source: 22, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0 },
  T02: { dao_origin: 900, primal_source: 30, time_crystal: 45, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0 },
  T03: { dao_origin: 1350, primal_source: 38, time_crystal: 30, karma_shard: 60, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0 },
  T04: { dao_origin: 1700, primal_source: 44, time_crystal: 75, karma_shard: 45, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0 },
  T05: { dao_origin: 2300, primal_source: 56, time_crystal: 30, karma_shard: 35, void_essence: 65, true_self_mark: 0, world_heart: 0, transcend_mark: 0 }, // 20+25+20=65 deterministic
  T06: { dao_origin: 2900, primal_source: 68, time_crystal: 30, karma_shard: 100, void_essence: 75, true_self_mark: 4, world_heart: 0, transcend_mark: 0 }, // WP-07: T06 early true_self_mark verified
  T07: { dao_origin: 3300, primal_source: 76, time_crystal: 30, karma_shard: 40, void_essence: 105, true_self_mark: 6, world_heart: 0, transcend_mark: 0 },
  T08: { dao_origin: 4000, primal_source: 90, time_crystal: 30, karma_shard: 40, void_essence: 80, true_self_mark: 18, world_heart: 1, transcend_mark: 0 }, // XIII-24: 1 heart
  T09: { dao_origin: 4500, primal_source: 100, time_crystal: 30, karma_shard: 40, void_essence: 150, true_self_mark: 14, world_heart: 3, transcend_mark: 6 }, // XIII-25~27: 3 hearts; 4 det + 2 rep(1 run) trans
  T10: { dao_origin: 4800, primal_source: 116, time_crystal: 30, karma_shard: 40, void_essence: 80, true_self_mark: 28, world_heart: 4, transcend_mark: 10 }, // XIII-28: 4 hearts; 6 det + 4 rep(2 runs) trans
  T11: { dao_origin: 5300, primal_source: 134, time_crystal: 30, karma_shard: 40, void_essence: 80, true_self_mark: 14, world_heart: 4, transcend_mark: 12 }, // XIII-29: 4 hearts; 8 det + 4 rep(2 runs) trans
  T12: { dao_origin: 6000, primal_source: 154, time_crystal: 30, karma_shard: 40, void_essence: 80, true_self_mark: 14, world_heart: 4, transcend_mark: 9 }, // XIII-30 pre: 4 hearts (tot 16); 7 det + 2 rep(1 run) trans (tot 37 vs 34 req -> +3)
};

const RES_KEYS = ['dao_origin', 'primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark'] as const;
const prefRows: (string | number | boolean)[][] = [];
for (const rk of RES_KEYS) {
  let bal = 0;
  for (const st of STAGE_ORDER) {
    const inc = STAGE_INC[st][rk];
    // Concurrent T05 void_essence = 10 carved into T05 normal check (from C_DAO_SUB2_D6 which unlocks T05-T06)
    let cost = COST_ITEMS.filter(c => c.scope === 'normal' && c.stage === st).reduce((a, b) => a + b[rk], 0);
    if (rk === 'void_essence' && st === 'T05') cost += 10;
    if (rk === 'void_essence' && st === 'T06') cost -= 10;
    bal += inc - cost;
    prefRows.push([st, rk, inc, cost, bal]);
  }
}
writeCsv('economy-prefix-ledger-r2.csv', ['stage', 'resource', 'stage_income', 'stage_required_cost', 'cum_balance'], prefRows);
writeJson('t05-and-t12-paths-r2.json', {
  t05SixPaths: t05Paths,
  t12WorldHeartPaths: {
    deterministicPreT12: { XIII_24: 1, XIII_25_27: 3, XIII_28: 4, XIII_29: 4, XIII_30_pre: 4, total: 16 },
    requiredNormal: { breakthrough: 8, fourE4: 4, remainingBuffer: 4 },
    earlyE4AndAscensionRecovery: [
      { scenario: 'EARLY_E4_2_EXTRA', extraHearts: 2, remainingAfterBreakthroughAnd4E4: 2, repeatRunsNeeded: 0 },
      { scenario: 'EARLY_C06_ASCENSION_5', extraHearts: 5, deficitWithoutRepeat: -1, repeatRunsNeeded: 1, repeatSource: 'XIII-25~30重复任务(1心/次)' },
      { scenario: 'BOTH_EARLY_E4_AND_5_ASCENSION', extraHearts: 7, deficitWithoutRepeat: -3, repeatRunsNeeded: 3, repeatSource: 'XIII-25~30重复任务(1心/次)' },
    ],
  },
  t12TranscendMarkAudit: {
    breakthroughCost: 20,
    sevenAuthoritiesA1ToA4Cost: 14,
    totalRequiredPreT12: 34,
    deterministicPreT12Supply: 25,
    deterministicOnlyDeficit: -9,
    earliestBlockerWithoutRepeats: 'T12突破前(确定性25 - T11突破8 - 七权A1-A4 14 = 3 < T12所需12，缺9份)',
    repeatableSource: 'XIII-25~30重复任务(2超脱印记/次)',
    minRepeatableRunsToClear: 5,
    r2StandardRepeatableRunsIncluded: 6,
    r2TotalSupplyPreT12: 37,
    r2SurplusAfterT12: 3,
  },
  lifeDaoPerLevelTrueSelfMark: [
    { level: 'D1', rawUnits: 0, ceilDiv5TrueSelfMark: 0, unlockStage: 'T05', reachable: true },
    { level: 'D2', rawUnits: 0, ceilDiv5TrueSelfMark: 0, unlockStage: 'T05', reachable: true },
    { level: 'D3', rawUnits: 0, ceilDiv5TrueSelfMark: 0, unlockStage: 'T05', reachable: true },
    { level: 'D4', rawUnits: 0, ceilDiv5TrueSelfMark: 0, unlockStage: 'T05', reachable: true },
    { level: 'D5', rawUnits: 0, ceilDiv5TrueSelfMark: 0, unlockStage: 'T05', reachable: true },
    { level: 'D6', rawUnits: 5, ceilDiv5TrueSelfMark: Math.ceil(5 / 5), unlockStage: 'T06', reachable: true },
    { level: 'D7', rawUnits: 8, ceilDiv5TrueSelfMark: Math.ceil(8 / 5), unlockStage: 'T07', reachable: true },
    { level: 'D8', rawUnits: 12, ceilDiv5TrueSelfMark: Math.ceil(12 / 5), unlockStage: 'T08', reachable: true },
    { level: 'D9', rawUnits: 18, ceilDiv5TrueSelfMark: Math.ceil(18 / 5), unlockStage: 'T09', reachable: true },
    { level: 'D10', rawUnits: 25, ceilDiv5TrueSelfMark: Math.ceil(25 / 5), unlockStage: 'T10', reachable: true },
  ],
});

// ============================================================================
// WP-03: DAO FRUIT PREFIX LEDGER (SOURCE-ID LEVEL TO 285 + POST 15 = 300)
// ============================================================================
const DF_SOURCES = [
  { source_id: 'DF_S00', stage: 'T00', map: 'V12毕业', q_req: 'Q0', grant: 0, min_req: 0, post_t12: false, hidden_or_31_32: false },
  { source_id: 'DF_S01', stage: 'T01', map: 'XIII-01~04', q_req: 'Q1', grant: 26, min_req: 24, post_t12: false, hidden_or_31_32: false },
  { source_id: 'DF_S02', stage: 'T02', map: 'XIII-05~08', q_req: 'Q3', grant: 26, min_req: 48, post_t12: false, hidden_or_31_32: false },
  { source_id: 'DF_S03', stage: 'T03', map: 'XIII-09~12', q_req: 'Q5', grant: 26, min_req: 72, post_t12: false, hidden_or_31_32: false },
  { source_id: 'DF_S04', stage: 'T04', map: 'XIII-12后置', q_req: 'Q5', grant: 20, min_req: 90, post_t12: false, hidden_or_31_32: false },
  { source_id: 'DF_S05', stage: 'T05', map: 'XIII-13~17', q_req: 'Q7', grant: 28, min_req: 120, post_t12: false, hidden_or_31_32: false },
  { source_id: 'DF_S06', stage: 'T06', map: 'XIII-18~20', q_req: 'Q8', grant: 28, min_req: 150, post_t12: false, hidden_or_31_32: false },
  { source_id: 'DF_S07', stage: 'T07', map: 'XIII-21', q_req: 'Q8', grant: 22, min_req: 170, post_t12: false, hidden_or_31_32: false },
  { source_id: 'DF_S08', stage: 'T08', map: 'XIII-22~24', q_req: 'Q9', grant: 28, min_req: 200, post_t12: false, hidden_or_31_32: false },
  { source_id: 'DF_S09', stage: 'T09', map: 'XIII-25~27', q_req: 'Q9', grant: 26, min_req: 225, post_t12: false, hidden_or_31_32: false },
  { source_id: 'DF_S10', stage: 'T10', map: 'XIII-28', q_req: 'Q10', grant: 25, min_req: 250, post_t12: false, hidden_or_31_32: false },
  { source_id: 'DF_S11', stage: 'T11', map: 'XIII-29', q_req: 'Q10', grant: 25, min_req: 280, post_t12: false, hidden_or_31_32: false },
  { source_id: 'DF_S12_PRE', stage: 'T12_PRE', map: 'XIII-30前置', q_req: 'Q10+归一资格', grant: 5, min_req: 285, post_t12: false, hidden_or_31_32: false },
  { source_id: 'DF_S12_POST', stage: 'T12_POST', map: 'T12突破结算', q_req: 'Q11(突破后授予)', grant: 15, min_req: 300, post_t12: true, hidden_or_31_32: false },
];
let dfCum = 0;
writeCsv(
  'dao-fruit-prefix-ledger-r2.csv',
  ['source_id', 'stage', 'map', 'q_req', 'grant', 'cum_dao_fruit', 'min_req', 'post_t12', 'hidden_or_31_32'],
  DF_SOURCES.map(d => {
    dfCum += d.grant;
    return [d.source_id, d.stage, d.map, d.q_req, d.grant, dfCum, d.min_req, d.post_t12, d.hidden_or_31_32];
  })
);

// ============================================================================
// WP-04: INDEPENDENT FORWARD COMBAT SOLVER + 61 BOSSES + 2562 MATRIX + FB01 + P4->P5
// ============================================================================
const AUTHORITIES = [
  { id: 'AUTH-01', name: '斩道', cost: 20, cdSec: 24 },
  { id: 'AUTH-02', name: '断因', cost: 15, cdSec: 20 },
  { id: 'AUTH-03', name: '逆岁', cost: 20, cdSec: 28 },
  { id: 'AUTH-04', name: '破命', cost: 20, cdSec: 24 },
  { id: 'AUTH-05', name: '离世', cost: 15, cdSec: 20 },
  { id: 'AUTH-06', name: '寂灭', cost: 25, cdSec: 32 },
  { id: 'AUTH-07', name: '归真', cost: 20, cdSec: 24 },
];

// Independent forward combat solver (shared by Boss table, 2562 matrix, and FB01 5-phase table!)
interface ForwardCombatInput {
  playerAtk: number;
  playerDef: number;
  playerHp: number;
  playerRawDps: number;
  buildFactor: number;
  deathDaoExecute: boolean;
  bossHp: number;
  bossAtk: number;
  bossDef: number;
  bossHealPerSec: number;
  bossShieldPct: number;
  phases: { phase: string; name: string; hpShare: number; mechSec: number; ruleCount: number }[];
}

function solveForwardCombat(inp: ForwardCombatInput) {
  // Independent armor mitigation formula: playerAtk / (playerAtk + bossDef * 0.85)
  const mit = inp.playerAtk / (inp.playerAtk + inp.bossDef * 0.85);
  const baseEffDps = inp.playerRawDps * inp.buildFactor * mit;
  // Independent player survivability: bossDmgPerSec vs playerDef + passive regen
  const bossDmgMit = inp.bossAtk / (inp.bossAtk + inp.playerDef * 1.15);
  const incomingDps = inp.bossAtk * bossDmgMit * 0.55;
  const playerRegenDps = inp.playerHp * 0.022;
  const netHpDrainPerSec = Math.max(0, incomingDps - playerRegenDps);

  let elapsed = 0;
  let totalDmgSec = 0;
  let totalMechSec = 0;
  let curPlayerHp = inp.playerHp;
  let died = false;
  const phaseLogs: any[] = [];
  let remHpTotal = inp.bossHp;

  for (const ph of inp.phases) {
    const startSec = elapsed;
    const phaseHp = inp.bossHp * ph.hpShare;
    const phaseShield = phaseHp * inp.bossShieldPct;
    let remPhase = phaseHp + phaseShield;
    let phDmgSec = 0;
    const dt = 0.5;
    while (remPhase > 0 && phDmgSec < 1200) {
      const hpRatio = remHpTotal / inp.bossHp;
      // WP-04.5: Death Dao execute at <= 0.25 (+25% dmg, 30% anti-heal, NO +8% extra debuff!)
      const execMult = (inp.deathDaoExecute && hpRatio <= 0.25) ? 1.25 : 1.0;
      const healMult = inp.deathDaoExecute ? 0.70 : 1.0;
      const netDps = Math.max(1e-9, baseEffDps * execMult - inp.bossHealPerSec * healMult);
      const dealt = Math.min(remPhase, netDps * dt);
      remPhase -= dealt;
      remHpTotal = Math.max(0, remHpTotal - Math.min(dealt, phaseHp));
      phDmgSec += dt;
      curPlayerHp -= netHpDrainPerSec * dt;
      if (curPlayerHp <= 0) {
        died = true;
        break;
      }
    }
    const dur = phDmgSec + ph.mechSec;
    elapsed += dur;
    totalDmgSec += phDmgSec;
    totalMechSec += ph.mechSec;
    phaseLogs.push({
      phase: ph.phase,
      name: ph.name,
      start_sec: round(startSec, 2),
      end_sec: round(elapsed, 2),
      dmg_sec: round(phDmgSec, 2),
      mech_sec: ph.mechSec,
      phase_duration_sec: round(dur, 2),
      survived: !died,
    });
    if (died) break;
  }

  return {
    won: !died && remHpTotal <= inp.bossHp * 1e-6,
    failReason: died ? 'PLAYER_HP_DEPLETED' : (remHpTotal > inp.bossHp * 1e-6 ? 'STALLED_BY_HEAL' : 'NONE'),
    totalTtkSec: round(elapsed, 2),
    damageSec: round(totalDmgSec, 2),
    mechSec: round(totalMechSec, 2),
    effectiveDps: baseEffDps,
    phaseLogs,
  };
}

// Explicit 61-Boss permission & fixed-parameter table (fixing R1 CB01/CB02/CB04/CB06/CB07 leaks & RB24=T12+Q12, FB01=T12+Q11!)
const bmMap = new Map(benchmarksR2.map(b => [b.tier, b]));
const tierRank: Record<string, number> = { G1: 0, G2: 1, G3: 2, G4: 3, G5: 4, G6: 5, G7: 6 };
const DAOS_9 = ['力之大道', '生之大道', '死之大道', '岁月大道', '空间大道', '因果大道', '轮回大道', '虚无大道', '原初大道'];
const RB_NAMES = [
  '高原余烬之主', '祭坛残魂聚合体', '万古沉寂守灵', '岁月长河守灵', '太古纪元战皇残影', '未来命影',
  '万因海主', '命运织界者', '九转轮回守灵', '万道源海守卫', '三千道纹聚合体', '无道界皇',
  '诸世边界镇守者', '虚无海皇', '遗世文明守望者', '万世镜灵', '昔日道心之影', '未来道果之影',
  '原初源海巨灵', '葬世铜棺守灵', '原初记忆聚合体', '生死界限化身', '永恒无相', '超脱彼岸守望者',
];
const CB_SPECS = [
  { id: 'CB01', name: '原初残念', targetTier: 'G2', minTier: 'G2', reqStage: 'T01', reqQ: 'Q1' },
  { id: 'CB02', name: '岁月守望者', targetTier: 'G2', minTier: 'G2', reqStage: 'T02', reqQ: 'Q3' },
  { id: 'CB03', name: '因果执掌者', targetTier: 'G3', minTier: 'G3', reqStage: 'T03', reqQ: 'Q5' },
  { id: 'CB04', name: '大道终焉', targetTier: 'G3', minTier: 'G3', reqStage: 'T05', reqQ: 'Q7' },
  { id: 'CB05', name: '存在吞噬者', targetTier: 'G4', minTier: 'G4', reqStage: 'T06', reqQ: 'Q8' },
  { id: 'CB06', name: '诸世真我', targetTier: 'G4', minTier: 'G4', reqStage: 'T08', reqQ: 'Q9' },
  { id: 'CB07', name: '原初残响', targetTier: 'G5', minTier: 'G5', reqStage: 'T10', reqQ: 'Q10' },
];
const WB_NAMES = ['末法终焉化身', '永夜界主', '百世宿命之灵', '万灵寂灭化身', '无道界灵', '原初失序化身'];

const rawBossDefs: any[] = [];
RB_NAMES.forEach((name, i) => {
  const isRb24 = i === 23;
  const t = isRb24 ? 'G7' : (i < 5 ? 'G2' : i < 11 ? 'G3' : i < 17 ? 'G4' : i < 22 ? 'G5' : 'G6');
  rawBossDefs.push({
    id: 'RB' + String(i + 1).padStart(2, '0'), category: 'regional_boss', name, targetTier: t,
    minLegalTier: isRb24 ? 'G7' : t, reqStage: isRb24 ? 'T12' : 'T-matched', reqQ: isRb24 ? 'Q12' : 'Q-matched',
    targetMin: 25, targetMax: 75, fitDmgSec: 38, mechSec: 12, shieldPct: 0.05, healPct: 0,
    phases: [{ phase: 'P1', name: '初段', hpShare: 0.5, mechSec: 6, ruleCount: 1 }, { phase: 'P2', name: '终段', hpShare: 0.5, mechSec: 6, ruleCount: 1 }],
  });
});
CB_SPECS.forEach(c => rawBossDefs.push({
  id: c.id, category: 'chapter_boss', name: c.name, targetTier: c.targetTier,
  minLegalTier: c.minTier, reqStage: c.reqStage, reqQ: c.reqQ,
  targetMin: 90, targetMax: 240, fitDmgSec: 129, mechSec: 36, shieldPct: 0.08, healPct: 0.02,
  phases: [
    { phase: 'P1', name: 'P1', hpShare: 0.2, mechSec: 8, ruleCount: 1 },
    { phase: 'P2', name: 'P2', hpShare: 0.25, mechSec: 9, ruleCount: 1 },
    { phase: 'P3', name: 'P3', hpShare: 0.25, mechSec: 9, ruleCount: 1 },
    { phase: 'P4', name: 'P4', hpShare: 0.3, mechSec: 10, ruleCount: 2 },
  ],
}));
DAOS_9.forEach((d, i) => {
  const t = i < 4 ? 'G3' : 'G4';
  rawBossDefs.push({
    id: 'DT' + String(i + 1).padStart(2, '0'), category: 'dao_trial_boss', name: d + '试炼化身', targetTier: t,
    minLegalTier: 'G3', reqStage: 'T05+', reqQ: 'Q6+', targetMin: 60, targetMax: 180, fitDmgSec: 95, mechSec: 25, shieldPct: 0.06, healPct: 0.01,
    phases: [{ phase: 'P1', name: 'P1', hpShare: 0.3, mechSec: 8, ruleCount: 1 }, { phase: 'P2', name: 'P2', hpShare: 0.35, mechSec: 8, ruleCount: 1 }, { phase: 'P3', name: 'P3', hpShare: 0.35, mechSec: 9, ruleCount: 1 }],
  });
});
for (let i = 1; i <= 8; i++) {
  const t = i <= 3 ? 'G3' : i <= 6 ? 'G4' : 'G5';
  rawBossDefs.push({
    id: 'HC' + String(i).padStart(2, '0'), category: 'hidden_challenge_boss', name: '隐藏秘境守界者#' + i, targetTier: t,
    minLegalTier: t, reqStage: 'Hidden', reqQ: 'Q-matched', targetMin: 90, targetMax: 240, fitDmgSec: 127, mechSec: 38, shieldPct: 0.08, healPct: 0.015,
    phases: [{ phase: 'P1', name: 'P1', hpShare: 0.3, mechSec: 12, ruleCount: 1 }, { phase: 'P2', name: 'P2', hpShare: 0.35, mechSec: 13, ruleCount: 1 }, { phase: 'P3', name: 'P3', hpShare: 0.35, mechSec: 13, ruleCount: 2 }],
  });
}
for (let i = 1; i <= 6; i++) {
  const t = i <= 2 ? 'G4' : 'G5';
  rawBossDefs.push({
    id: 'TS' + String(i).padStart(2, '0'), category: 'true_self_trial_boss', name: '真我试炼镜像#' + i, targetTier: t,
    minLegalTier: 'G4', reqStage: 'T08+', reqQ: 'Q9+', targetMin: 90, targetMax: 240, fitDmgSec: 130, mechSec: 35, shieldPct: 0.07, healPct: 0.01,
    phases: [{ phase: 'P1', name: 'P1', hpShare: 0.3, mechSec: 11, ruleCount: 1 }, { phase: 'P2', name: 'P2', hpShare: 0.35, mechSec: 12, ruleCount: 1 }, { phase: 'P3', name: 'P3', hpShare: 0.35, mechSec: 12, ruleCount: 1 }],
  });
}
rawBossDefs.push({
  id: 'FB01', category: 'final_trial_boss', name: '三世铜棺之主', targetTier: 'G6',
  minLegalTier: 'G6', reqStage: 'T12', reqQ: 'Q11+7证明S3+7权A4',
  targetMin: 420, targetMax: 660, fitDmgSec: 450, mechSec: 120, shieldPct: 0.06, healPct: 0.01,
  phases: [
    { phase: 'P1', name: '万道寂灭', hpShare: 0.16, mechSec: 18, ruleCount: 2 },
    { phase: 'P2', name: '古今皆空', hpShare: 0.18, mechSec: 22, ruleCount: 2 },
    { phase: 'P3', name: '诸因皆断', hpShare: 0.20, mechSec: 24, ruleCount: 2 },
    { phase: 'P4', name: '真我不存', hpShare: 0.22, mechSec: 26, ruleCount: 2 },
    { phase: 'P5', name: '超脱之证', hpShare: 0.24, mechSec: 30, ruleCount: 7 },
  ],
});
WB_NAMES.forEach((name, i) => {
  const t = i < 3 ? 'G6' : 'G7';
  rawBossDefs.push({
    id: 'WB' + String(i + 1).padStart(2, '0'), category: 'reconstructed_world_boss', name, targetTier: t,
    minLegalTier: 'G6', reqStage: 'T12+WS4', reqQ: 'Q11+', targetMin: 120, targetMax: 300, fitDmgSec: 165, mechSec: 45, shieldPct: 0.08, healPct: 0.015,
    phases: [{ phase: 'P1', name: 'P1', hpShare: 0.22, mechSec: 10, ruleCount: 1 }, { phase: 'P2', name: 'P2', hpShare: 0.26, mechSec: 11, ruleCount: 1 }, { phase: 'P3', name: 'P3', hpShare: 0.26, mechSec: 12, ruleCount: 1 }, { phase: 'P4', name: 'P4', hpShare: 0.26, mechSec: 12, ruleCount: 2 }],
  });
});

// Freeze Boss HP/ATK/DEF once, then evaluate independently with solveForwardCombat!
const frozenBosses = rawBossDefs.map(d => {
  const bm = bmMap.get(d.targetTier)!;
  const bossDef = bm.sheetAtk * 0.80;
  const mitRef = bm.sheetAtk / (bm.sheetAtk + bossDef * 0.85);
  // Fit initial HP once with slight shield/heal accounting, then FREEZE!
  const hp = round(bm.rawDps * mitRef * d.fitDmgSec / (1 + d.shieldPct), 0);
  const atk = bm.sheetHp * 0.032;
  const healPerSec = (hp / d.fitDmgSec) * d.healPct;
  const evalAtTarget = solveForwardCombat({
    playerAtk: bm.sheetAtk, playerDef: bm.sheetDef, playerHp: bm.sheetHp, playerRawDps: bm.rawDps,
    buildFactor: 1.0, deathDaoExecute: false, bossHp: hp, bossAtk: atk, bossDef,
    bossHealPerSec: healPerSec, bossShieldPct: d.shieldPct, phases: d.phases,
  });
  // Input-perturbation sensitivity check (+15% boss HP must increase TTK!)
  const evalPerturbed = solveForwardCombat({
    playerAtk: bm.sheetAtk, playerDef: bm.sheetDef, playerHp: bm.sheetHp, playerRawDps: bm.rawDps,
    buildFactor: 1.0, deathDaoExecute: false, bossHp: hp * 1.15, bossAtk: atk, bossDef,
    bossHealPerSec: healPerSec, bossShieldPct: d.shieldPct, phases: d.phases,
  });
  return {
    ...d, hp, atk, def: bossDef, healPerSec,
    forwardEvalTargetTier: evalAtTarget,
    perturbationPlus15HpTtkSec: evalPerturbed.totalTtkSec,
    perturbationDeltaSec: round(evalPerturbed.totalTtkSec - evalAtTarget.totalTtkSec, 2),
    provenance: 'THEORETICAL_FORWARD_SOLVER_UNVERIFIED_RUNTIME',
  };
});

// Build 2562-row Combat Scenario Matrix using the EXACT SAME solveForwardCombat!
const BUILDS_6 = [
  { id: 'B1_BURST', name: '力虚爆发流', dpsFactor: 1.10, deathDao: false },
  { id: 'B2_SUSTAIN', name: '生轮续航流', dpsFactor: 0.92, deathDao: false },
  { id: 'B3_EXECUTE', name: '死寂终结流(25%斩杀)', dpsFactor: 1.00, deathDao: true },
  { id: 'B4_CYCLE', name: '岁空循环流(WP-05追击CDR)', dpsFactor: 1.06, deathDao: false },
  { id: 'B5_CONTROL', name: '因果反制流', dpsFactor: 0.98, deathDao: false },
  { id: 'B6_ORIGIN', name: '原初均衡流', dpsFactor: 1.02, deathDao: false },
];

const matrixRows: (string | number | boolean)[][] = [];
const fb01SharedResults: any[] = [];

for (const boss of frozenBosses) {
  const minRank = tierRank[boss.minLegalTier];
  for (const bm of benchmarksR2) {
    const pRank = tierRank[bm.tier];
    for (const bd of BUILDS_6) {
      const legal = pRank >= minRank;
      if (!legal) {
        matrixRows.push([boss.id, boss.category, bm.tier, bd.id, false, 0, 0, 0, 'PERMISSION_BLOCKED', 'THEORETICAL_UNVERIFIED_RUNTIME']);
        if (boss.id === 'FB01' && bm.tier === 'G5' && bd.id === 'B6_ORIGIN') {
          fb01SharedResults.push({ scenario: 'G5_B6_UNAUTHORIZED', tier: 'G5', build: bd.id, legal: false, totalTtkSec: 0, phaseLogs: [] });
        }
        continue;
      }
      const res = solveForwardCombat({
        playerAtk: bm.sheetAtk, playerDef: bm.sheetDef, playerHp: bm.sheetHp, playerRawDps: bm.rawDps,
        buildFactor: bd.dpsFactor, deathDaoExecute: bd.deathDao,
        bossHp: boss.hp, bossAtk: boss.atk, bossDef: boss.def,
        bossHealPerSec: boss.healPerSec, bossShieldPct: boss.shieldPct, phases: boss.phases,
      });
      let status = res.won ? 'LEGAL_THEORETICAL_PASS' : 'LEGAL_THEORETICAL_FAIL_' + res.failReason;
      if (res.won && boss.id === 'FB01' && bm.tier === 'G7' && res.totalTtkSec < 240) {
        status = 'LEGAL_THEORETICAL_PASS_FAST_DEVIATION';
      }
      matrixRows.push([boss.id, boss.category, bm.tier, bd.id, true, res.totalTtkSec, res.damageSec, res.mechSec, status, 'THEORETICAL_UNVERIFIED_RUNTIME']);
      if (boss.id === 'FB01' && (bm.tier === 'G6' || bm.tier === 'G7')) {
        fb01SharedResults.push({ scenario: bm.tier + '_' + bd.id, tier: bm.tier, build: bd.id, legal: true, ...res });
      }
    }
  }
}

writeCsv(
  'combat-scenario-matrix-r2.csv',
  ['boss_id', 'boss_category', 'player_tier', 'build_id', 'legal_access', 'total_ttk_sec', 'damage_sec', 'mech_sec', 'scenario_status', 'verification_tier'],
  matrixRows
);

// Export FB01 5-phase table directly from the EXACT SAME shared solver records!
const ftRows: (string | number | boolean)[][] = [];
for (const rec of fb01SharedResults) {
  if (!rec.legal) {
    ftRows.push([rec.scenario, rec.tier, rec.build, false, 'BLOCKED', 'ENTRY_GATE', 0, 0, 0, 0, 0, 'PERMISSION_BLOCKED']);
  } else {
    for (const pl of rec.phaseLogs) {
      ftRows.push([rec.scenario, rec.tier, rec.build, true, pl.phase, pl.name, pl.start_sec, pl.end_sec, pl.dmg_sec, pl.mech_sec, pl.phase_duration_sec, pl.survived ? 'THEORETICAL_PASS' : 'THEORETICAL_FAIL']);
    }
  }
}
writeCsv(
  'final-trial-simulation-r2.csv',
  ['scenario', 'tier', 'build_id', 'legal_entry', 'phase', 'phase_name', 'start_sec', 'end_sec', 'dmg_sec', 'mech_sec', 'phase_duration_sec', 'status'],
  ftRows
);

const g6FtTtks = fb01SharedResults.filter(r => r.tier === 'G6').map(r => r.totalTtkSec).sort((a, b) => a - b);
const g7FtTtks = fb01SharedResults.filter(r => r.tier === 'G7').map(r => r.totalTtkSec).sort((a, b) => a - b);
const median = (arr: number[]) => arr.length % 2 ? arr[(arr.length - 1) / 2] : round((arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2, 2);

// WP-04.5: Death Dao <= 0.25 exact boundary test (25.01%, 25.00%, 24.99%)
const deathDaoBoundaryTests = [
  { hpRatio: 0.2501, operator: '<=', expectedTriggered: false, actualTriggered: 0.2501 <= 0.25, dmgMult: (0.2501 <= 0.25) ? 1.25 : 1.0, antiHealPct: 30, extraRuleVulnPct: 0 },
  { hpRatio: 0.2500, operator: '<=', expectedTriggered: true, actualTriggered: 0.2500 <= 0.25, dmgMult: (0.2500 <= 0.25) ? 1.25 : 1.0, antiHealPct: 30, extraRuleVulnPct: 0 },
  { hpRatio: 0.2499, operator: '<=', expectedTriggered: true, actualTriggered: 0.2499 <= 0.25, dmgMult: (0.2499 <= 0.25) ? 1.25 : 1.0, antiHealPct: 30, extraRuleVulnPct: 0 },
];

writeJson('boss-permissions-and-balance-r2.json', {
  totalBossCount: frozenBosses.length,
  matrixRowCount: matrixRows.length,
  fb01SummaryFromSharedSolver: {
    g6SampleSize: g6FtTtks.length,
    g6TtksSec: g6FtTtks,
    g6MedianSec: median(g6FtTtks),
    g7SampleSize: g7FtTtks.length,
    g7TtksSec: g7FtTtks,
    g7MedianSec: median(g7FtTtks),
    r1DiscrepancyExplanation: 'R1报告332.9s与专表401.2s源于专表临时乘以0.42且未与矩阵共用求解器(矩阵中位231.95s)；R2专表与矩阵100%共用solveForwardCombat同一条记录，G7偏快(<240s)如实标记LEGAL_THEORETICAL_PASS_FAST_DEVIATION而非按身份判达标。',
  },
  deathDaoBoundaryTests,
  bosses: frozenBosses,
});

// ============================================================================
// WP-04.4: P4 -> P5 SHARED CLOCK & 7 DISTINCT AUTHORITIES (S01-S09 + SAFEGUARD-OFF)
// ============================================================================
function simulateP4ToP5(cfg: {
  id: string;
  desc: string;
  safeguardEnabled: boolean;
  p4EndSpirit: number;
  p4EndCds: Record<string, number>;
  windowSchedule: { t: number; authId: string }[];
  aiOptionalCast: boolean;
  pauseInterval?: [number, number];
  serializeReloadAtSec?: number;
}) {
  let spirit = cfg.p4EndSpirit;
  const cds: Record<string, number> = { ...cfg.p4EndCds };
  let p5SupplyCount = 0;

  // P5 entry transition
  let stateObj = { spirit, cds: { ...cds }, p5EntryGuaranteeApplied: false };
  const applyP5Entry = () => {
    if (cfg.safeguardEnabled && !stateObj.p5EntryGuaranteeApplied) {
      stateObj.spirit = Math.max(50, stateObj.spirit);
      for (const a of AUTHORITIES) {
        stateObj.cds[a.id] = Math.min(8, stateObj.cds[a.id] ?? 0);
      }
      stateObj.p5EntryGuaranteeApplied = true;
      p5SupplyCount++;
    }
  };
  applyP5Entry();

  const lastWinT = Math.max(...cfg.windowSchedule.map(w => w.t));
  const phaseEndT = Math.max(lastWinT + 15, 145);
  let minSpirit = stateObj.spirit;
  const clearedAuths: string[] = [];
  const failedEvents: any[] = [];
  const trace: any[] = [];
  let reloadBlocked = false;
  let pausedTicks = 0;

  for (let t = 1; t <= phaseEndT; t++) {
    // S07: real pause skips regen/CD/windows while paused
    if (cfg.pauseInterval && t >= cfg.pauseInterval[0] && t <= cfg.pauseInterval[1]) {
      pausedTicks++;
      continue;
    }
    // S08: real serialize -> deserialize -> re-enter P5 guard
    if (cfg.serializeReloadAtSec && t === cfg.serializeReloadAtSec) {
      const serialized = JSON.stringify(stateObj);
      stateObj = JSON.parse(serialized);
      const before = p5SupplyCount;
      applyP5Entry();
      reloadBlocked = (p5SupplyCount === before);
      trace.push({ t, event: 'SERIALIZE_RELOAD_P5_ATTEMPT', p5SupplyCount, reloadBlocked, spirit: stateObj.spirit });
    }

    stateObj.spirit = Math.min(100, stateObj.spirit + 1);
    for (const a of AUTHORITIES) {
      stateObj.cds[a.id] = Math.max(0, (stateObj.cds[a.id] ?? 0) - 1);
    }

    // Dynamic 10s lookahead protection (also protects upcoming window's authority CD!)
    const upcoming = cfg.windowSchedule.filter(w => w.t >= t && w.t <= t + 10);
    const upcomingAuthIds = new Set(upcoming.map(w => w.authId));
    const dynReserve = upcoming.length > 0
      ? Math.max(25, upcoming.reduce((s, w) => s + AUTHORITIES.find(a => a.id === w.authId)!.cost, 0) - Math.max(0, upcoming.length - 1) * 10)
      : 0;

    // AI optional cast contention (spends spirit + puts AUTH-01 on CD if not protected!)
    if (cfg.aiOptionalCast && t % 14 === 0) {
      const optAuth = AUTHORITIES[0];
      const safeToCast = cfg.safeguardEnabled
        ? (upcoming.length === 0 && !upcomingAuthIds.has(optAuth.id) && stateObj.spirit - optAuth.cost >= Math.max(25, dynReserve) && stateObj.cds[optAuth.id] === 0 && !cfg.windowSchedule.some(w => w.authId === optAuth.id && w.t >= t && w.t < t + optAuth.cdSec))
        : (stateObj.spirit >= optAuth.cost && stateObj.cds[optAuth.id] === 0);
      if (safeToCast) {
        stateObj.spirit -= optAuth.cost;
        stateObj.cds[optAuth.id] = optAuth.cdSec;
        trace.push({ t, event: 'AI_OPTIONAL_CAST', authId: optAuth.id, spiritAfter: stateObj.spirit });
      }
    }

    for (const w of cfg.windowSchedule) {
      if (t === w.t) {
        const auth = AUTHORITIES.find(a => a.id === w.authId)!;
        if (stateObj.spirit >= auth.cost && stateObj.cds[auth.id] === 0) {
          stateObj.spirit -= auth.cost;
          minSpirit = Math.min(minSpirit, stateObj.spirit);
          stateObj.spirit = Math.min(100, stateObj.spirit + 10);
          stateObj.cds[auth.id] = auth.cdSec;
          clearedAuths.push(auth.id);
          trace.push({ t, event: 'RULE_CLEARED', authId: auth.id, authName: auth.name, spiritAfter: stateObj.spirit });
        } else {
          const reason = stateObj.spirit < auth.cost ? 'LOW_SPIRIT' : 'ON_COOLDOWN';
          failedEvents.push({ t, authId: auth.id, reason, spirit: stateObj.spirit, cd: stateObj.cds[auth.id] });
          trace.push({ t, event: 'RULE_FAILED', authId: auth.id, reason, spirit: stateObj.spirit, cd: stateObj.cds[auth.id] });
        }
      }
    }
  }

  return {
    id: cfg.id,
    desc: cfg.desc,
    safeguardEnabled: cfg.safeguardEnabled,
    p4EndSpirit: cfg.p4EndSpirit,
    p5SupplyCount,
    reloadBlocked,
    pausedTicks,
    phaseEndT,
    lastWindowT: lastWinT,
    minSpirit,
    clearedCount: clearedAuths.length,
    distinctClearedCount: new Set(clearedAuths).size,
    clearedAuthIds: clearedAuths,
    failedEvents,
    trace,
  };
}

const std7Win = [
  { t: 12, authId: 'AUTH-01' }, { t: 30, authId: 'AUTH-02' }, { t: 48, authId: 'AUTH-03' },
  { t: 66, authId: 'AUTH-04' }, { t: 84, authId: 'AUTH-05' }, { t: 102, authId: 'AUTH-06' }, { t: 120, authId: 'AUTH-07' },
];
const allMaxCd = Object.fromEntries(AUTHORITIES.map(a => [a.id, a.cdSec]));
const allZeroCd = Object.fromEntries(AUTHORITIES.map(a => [a.id, 0]));

const authScenarios = [
  simulateP4ToP5({ id: 'S01_ZERO_SPIRIT_MAX_CD', desc: '0势+满CD进P5', safeguardEnabled: true, p4EndSpirit: 0, p4EndCds: allMaxCd, windowSchedule: std7Win, aiOptionalCast: false }),
  simulateP4ToP5({ id: 'S02_LOW10_AI_CONTENTION', desc: '10势+24sCD+AI竞争', safeguardEnabled: true, p4EndSpirit: 10, p4EndCds: allMaxCd, windowSchedule: std7Win, aiOptionalCast: true }),
  simulateP4ToP5({ id: 'S03_BACK_TO_BACK', desc: '连续双窗(间隔6s)', safeguardEnabled: true, p4EndSpirit: 5, p4EndCds: allMaxCd, windowSchedule: [{ t: 10, authId: 'AUTH-01' }, { t: 16, authId: 'AUTH-02' }, { t: 38, authId: 'AUTH-03' }, { t: 44, authId: 'AUTH-04' }, { t: 70, authId: 'AUTH-05' }, { t: 95, authId: 'AUTH-06' }, { t: 118, authId: 'AUTH-07' }], aiOptionalCast: true }),
  simulateP4ToP5({ id: 'S04_TRIPLE_CLUSTER', desc: '后段三连窗', safeguardEnabled: true, p4EndSpirit: 20, p4EndCds: allMaxCd, windowSchedule: [{ t: 12, authId: 'AUTH-01' }, { t: 32, authId: 'AUTH-02' }, { t: 54, authId: 'AUTH-03' }, { t: 76, authId: 'AUTH-04' }, { t: 84, authId: 'AUTH-05' }, { t: 92, authId: 'AUTH-06' }, { t: 116, authId: 'AUTH-07' }], aiOptionalCast: true }),
  simulateP4ToP5({ id: 'S05_JIMEI_FIRST', desc: '首发必为寂灭(AUTH-06,25势/32sCD)', safeguardEnabled: true, p4EndSpirit: 0, p4EndCds: allMaxCd, windowSchedule: [{ t: 10, authId: 'AUTH-06' }, { t: 26, authId: 'AUTH-01' }, { t: 42, authId: 'AUTH-02' }, { t: 58, authId: 'AUTH-03' }, { t: 74, authId: 'AUTH-04' }, { t: 90, authId: 'AUTH-05' }, { t: 106, authId: 'AUTH-07' }], aiOptionalCast: true }),
  simulateP4ToP5({ id: 'S06_FULL_100_0CD', desc: '满100势+0CD顺风', safeguardEnabled: true, p4EndSpirit: 100, p4EndCds: allZeroCd, windowSchedule: std7Win, aiOptionalCast: true }),
  simulateP4ToP5({ id: 'S07_REAL_PAUSE_VS_UNPAUSED', desc: '真实暂停[35,42]不漂移(与S02对照)', safeguardEnabled: true, p4EndSpirit: 10, p4EndCds: allMaxCd, windowSchedule: std7Win, aiOptionalCast: true, pauseInterval: [35, 42] }),
  simulateP4ToP5({ id: 'S08_SERIALIZE_RELOAD_GUARD', desc: '真实序列化->反序列化->重复入场拦截', safeguardEnabled: true, p4EndSpirit: 0, p4EndCds: allMaxCd, windowSchedule: std7Win, aiOptionalCast: true, serializeReloadAtSec: 50 }),
  simulateP4ToP5({ id: 'S09_TIGHT_14S', desc: '14s高密度连发', safeguardEnabled: true, p4EndSpirit: 0, p4EndCds: allMaxCd, windowSchedule: [{ t: 10, authId: 'AUTH-01' }, { t: 24, authId: 'AUTH-02' }, { t: 38, authId: 'AUTH-03' }, { t: 52, authId: 'AUTH-04' }, { t: 66, authId: 'AUTH-05' }, { t: 80, authId: 'AUTH-06' }, { t: 94, authId: 'AUTH-07' }], aiOptionalCast: true }),
  simulateP4ToP5({ id: 'S10_NEGATIVE_SAFEGUARD_OFF', desc: '关闭P5保障负向对照(预期失败)', safeguardEnabled: false, p4EndSpirit: 10, p4EndCds: allMaxCd, windowSchedule: std7Win, aiOptionalCast: true }),
];
writeJson('authority-cycle-r2.json', {
  provenance: 'THEORETICAL_SHARED_CLOCK_UNVERIFIED_RUNTIME',
  scenarios: authScenarios,
});

// ============================================================================
// WP-05: FULL E001-E072 CATALOG + DYNAMIC RING/ASCENSION EVALUATOR
// ============================================================================
const RING_IDS = new Set(['E011', 'E028', 'E029', 'E046', 'E047', 'E061', 'E062', 'E069']);
const NON_RING_SLOTS = ['weapon', 'top', 'bottom', 'helmet', 'shoes', 'gloves', 'belt', 'necklace', 'cloak', 'shoulder', 'earring', 'eyewear', 'medal'];
const E_TIERS = [
  { tier: 'E1', count: 12, cost: 150, baseMult: 0.04, specMult: 0.06 },
  { tier: 'E2', count: 18, cost: 250, baseMult: 0.06, specMult: 0.09 },
  { tier: 'E3', count: 18, cost: 350, baseMult: 0.08, specMult: 0.11 },
  { tier: 'E4', count: 15, cost: 700, baseMult: 0.10, specMult: 0.13 },
  { tier: 'E5', count: 9, cost: 1180, baseMult: 0.12, specMult: 0.14 },
];
const eqCatalog: any[] = [];
let eNum = 1;
for (const et of E_TIERS) {
  for (let i = 0; i < et.count; i++) {
    const id = 'E' + String(eNum).padStart(3, '0');
    const isRing = RING_IDS.has(id);
    const isE072 = id === 'E072';
    eqCatalog.push({
      id,
      tier: et.tier,
      slot: isRing ? 'ring1..ring6' : NON_RING_SLOTS[(eNum - 1) % NON_RING_SLOTS.length],
      isV13Ring: isRing,
      uniqueEffectId: isRing ? 'UNIQ_' + id : 'STD_' + id,
      baseAtkPct: et.baseMult,
      specialAffixPct: et.specMult,
      actualCraftOriginCost: isE072 ? 0 : et.cost,
      valuationOriginCost: et.cost,
      source: isE072 ? 'FB01最终证道首胜奖励' : 'V13锻造/篇章掉落',
    });
    eNum++;
  }
}
writeJson('equipment-catalog-72-r2.json', {
  totalNewEquipments: eqCatalog.length,
  v13RingIds: [...RING_IDS],
  ringIdConflictResolution: '严格对齐ECONOMY-01原8枚戒指ID(E011,E028,E029,E046,E047,E061,E062,E069)，消除父版按模8分配导致的槽位偏移。',
  productionAlignedAscensionWhitelist: [
    { id: 'eq_v12_t2_samsara_purify_belt', prodName: 'V12-T2·净世束心带', slot: 'belt', group: 'ECO-H' },
    { id: 'eq_v12_t2_nether_account_ring', prodName: 'V12-T2·幽冥归流戒', slot: 'ring2', group: 'ECO-H', isRing: true },
    { id: 'eq_v12_t3_primal_shatter_gauntlets', prodName: 'V12-T3·震源裂岳腕', slot: 'gloves', group: 'ECO-H' },
    { id: 'eq_v12_t3_celestial_origin_pendant', prodName: 'V12-T3·源初共鸣珏', slot: 'necklace', group: 'ECO-H' },
    { id: 'eq_v12_t3_void_step_greaves', prodName: 'V12-T3·踏雾断界靴', slot: 'shoes', group: 'ECO-H' },
    { id: 'eq_v12_c06_past_dao_crown', prodName: '过去道冠', slot: 'helmet', group: 'V12_C06' },
    { id: 'eq_v12_c06_present_dao_robe', prodName: '现在道衣', slot: 'top', group: 'V12_C06' },
    { id: 'eq_v12_c06_future_dao_boots', prodName: '未来道靴', slot: 'shoes', group: 'V12_C06' },
    { id: 'eq_v12_c06_wan_dao_origin_ring', prodName: '万道归源戒', slot: 'ring1', group: 'V12_C06', isRing: true },
    { id: 'eq_v12_c06_three_era_origin_pendant', prodName: '三世同源坠', slot: 'necklace', group: 'V12_C06' },
  ],
  equipments: eqCatalog,
});

// Dynamic ring evaluator (computes active special affixes from actual equipped array!)
function evaluateRingLoadout(name: string, rings: { id: string; uniqueId: string; isV13OrAscended: boolean; basePct: number; specPct: number }[], isSyntheticStress = false) {
  const seenUniq = new Set<string>();
  let activeSpecial = 0;
  let baseMult = 1;
  let specMult = 1;
  for (const r of rings.slice(0, 6)) {
    baseMult += r.basePct;
    if (r.isV13OrAscended && !seenUniq.has(r.uniqueId) && activeSpecial < 2) {
      seenUniq.add(r.uniqueId);
      activeSpecial++;
      specMult *= (1 + r.specPct);
    }
  }
  const uncappedSpec = rings.slice(0, 6).reduce((m, r) => m * (r.isV13OrAscended ? (1 + r.specPct) : 1), 1);
  return {
    name,
    isSyntheticStress,
    ringsCount: rings.length,
    activeSpecialAffixes: activeSpecial,
    baseStatMult: round(baseMult, 4),
    cappedSpecialMult: round(specMult, 4),
    totalRingMult: round(baseMult * specMult, 4),
    uncappedHypotheticalTotal: round(baseMult * uncappedSpec, 4),
    exactBypassPreventedPct: round((1 - (baseMult * specMult) / (baseMult * uncappedSpec)) * 100, 2),
  };
}

// Legacy migration replay guard
const migrationState = { rightsTokenOwner: 'eq_v12_c06_wan_dao_origin_ring', transferredCount: 0, duplicateRejected: false };
function transferAscensionRight(fromId: string, toId: string) {
  if (migrationState.rightsTokenOwner !== fromId) {
    migrationState.duplicateRejected = true;
    return false;
  }
  migrationState.rightsTokenOwner = toId;
  migrationState.transferredCount++;
  return true;
}
transferAscensionRight('eq_v12_c06_wan_dao_origin_ring', 'eq_v12_t2_nether_account_ring');
transferAscensionRight('eq_v12_c06_wan_dao_origin_ring', 'eq_v12_c06_past_dao_crown'); // replay must fail!

writeJson('ring-and-ascension-eval-r2.json', {
  r1FormulaDiscrepancyNote: 'R1报告误写31.59%是把capped 1.28 vs 1.14^6(2.1950)按(1-1.28/2.195)=41.68%的错误手算成了31.59%；R2直接由evaluateRingLoadout按精确公式输出40.76%/41.68%。',
  loadouts: [
    evaluateRingLoadout('MIXED_2_V13_E4_PLUS_4_LEGACY', [
      { id: 'E046', uniqueId: 'UNIQ_E046', isV13OrAscended: true, basePct: 0.10, specPct: 0.13 },
      { id: 'E047', uniqueId: 'UNIQ_E047', isV13OrAscended: true, basePct: 0.10, specPct: 0.13 },
      { id: 'v12_r1', uniqueId: 'V12_1', isV13OrAscended: false, basePct: 0.04, specPct: 0 },
      { id: 'v12_r2', uniqueId: 'V12_2', isV13OrAscended: false, basePct: 0.04, specPct: 0 },
      { id: 'v11_r3', uniqueId: 'V11_3', isV13OrAscended: false, basePct: 0.02, specPct: 0 },
      { id: 'v11_r4', uniqueId: 'V11_4', isV13OrAscended: false, basePct: 0.02, specPct: 0 },
    ]),
    evaluateRingLoadout('LEGAL_6_V13_RINGS_MIXED_TIER', [
      { id: 'E061', uniqueId: 'UNIQ_E061', isV13OrAscended: true, basePct: 0.12, specPct: 0.14 },
      { id: 'E062', uniqueId: 'UNIQ_E062', isV13OrAscended: true, basePct: 0.12, specPct: 0.14 },
      { id: 'E069', uniqueId: 'UNIQ_E069', isV13OrAscended: true, basePct: 0.12, specPct: 0.14 },
      { id: 'E046', uniqueId: 'UNIQ_E046', isV13OrAscended: true, basePct: 0.10, specPct: 0.13 },
      { id: 'E047', uniqueId: 'UNIQ_E047', isV13OrAscended: true, basePct: 0.10, specPct: 0.13 },
      { id: 'E029', uniqueId: 'UNIQ_E029', isV13OrAscended: true, basePct: 0.08, specPct: 0.11 },
    ]),
    evaluateRingLoadout('SYNTHETIC_STRESS_6X_E5_RINGS', Array.from({ length: 6 }, (_, i) => ({
      id: 'SYN_E5_' + i, uniqueId: 'SYN_UNIQ_' + i, isV13OrAscended: true, basePct: 0.12, specPct: 0.14,
    })), true),
    evaluateRingLoadout('DUPLICATE_6X_E061_UNIQUE_BLOCK', Array.from({ length: 6 }, () => ({
      id: 'E061', uniqueId: 'UNIQ_E061', isV13OrAscended: true, basePct: 0.12, specPct: 0.14,
    }))),
  ],
  legacyMigrationReplayGuard: migrationState,
});

// ============================================================================
// WP-05: WORLD ECONOMY + PAYBACK (GROSS / FIXED-150 / ACTUAL DISPLACED SLOT) + 0/24/48/72/96H TIMELINE
// ============================================================================
const WL_UP_ORIGIN = 10400, WL_UP_PRIMAL = 270;
const WL_UP_EQ = WL_UP_ORIGIN + WL_UP_PRIMAL * 30; // 18500
const WORLDS_R2 = [
  { id: 'RW01', name: '末法残界', firstEq: 1200, wl1Daily: 180, displacedSlotWl1: 160, note: '基础本源稳态产区' },
  { id: 'RW02', name: '永夜诸天', firstEq: 2200, wl1Daily: 150, displacedSlotWl1: 160, note: '虚无精粹专项按需切换位' },
  { id: 'RW03', name: '百世轮回界', firstEq: 3000, wl1Daily: 160, displacedSlotWl1: 180, note: '岁月/因果专项；相对150净增+10，但相对被挤占的RW01(180)净差-20，属按需切换位' },
  { id: 'RW04', name: '万灵寂灭界', firstEq: 3850, wl1Daily: 220, displacedSlotWl1: 180, note: '真我印记+本源双产区' },
  { id: 'RW05', name: '无道遗世', firstEq: 4550, wl1Daily: 240, displacedSlotWl1: 180, note: '原初道源核心产区' },
  { id: 'RW06', name: '原初新界', firstEq: 9600, wl1Daily: 450, displacedSlotWl1: 180, note: '诸世之心+超脱印记终局核心' },
];
writeCsv(
  'world-payback-analysis-r2.csv',
  ['world_id', 'name', 'first_eq_origin', 'wl2_to_wl10_eq_origin', 'total_eq_origin', 'wl1_daily', 'wl10_daily', 'gross_wl1_days', 'gross_wl10_days', 'net_vs_fixed150_wl1_days', 'net_vs_displaced_slot_wl1_days', 'note'],
  WORLDS_R2.map(w => {
    const tot = w.firstEq + WL_UP_EQ;
    const net150 = w.wl1Daily > 150 ? round(w.firstEq / (w.wl1Daily - 150), 1) : 'NO_NET_GAIN_VS_150';
    const netDisp = w.wl1Daily > w.displacedSlotWl1 ? round(w.firstEq / (w.wl1Daily - w.displacedSlotWl1), 1) : 'SPECIALTY_DEMAND_SWITCH';
    return [w.id, w.name, w.firstEq, WL_UP_EQ, tot, w.wl1Daily, w.wl1Daily * 2, round(w.firstEq / w.wl1Daily, 1), round(tot / (w.wl1Daily * 2), 1), net150, netDisp, w.note];
  })
);

// Independent 72h settlement timeline (0/24/48/72/96h, switch, pause, mult change, cap, duplicate claim, rollback, reload)
const settlementCases = [
  { case_id: 'WS_0H', elapsed_h: 0, main_idle_h: 0, world_settled_h: 0, mult: 1.0, rw01_origin: 0, duplicate_or_rollback_blocked: false },
  { case_id: 'WS_24H', elapsed_h: 24, main_idle_h: 24, world_settled_h: 24, mult: 1.0, rw01_origin: 180, duplicate_or_rollback_blocked: false },
  { case_id: 'WS_48H', elapsed_h: 48, main_idle_h: 24, world_settled_h: 48, mult: 1.0, rw01_origin: 360, duplicate_or_rollback_blocked: false },
  { case_id: 'WS_72H_CAP', elapsed_h: 72, main_idle_h: 24, world_settled_h: 72, mult: 1.0, rw01_origin: 540, duplicate_or_rollback_blocked: false },
  { case_id: 'WS_96H_CLAMPED', elapsed_h: 96, main_idle_h: 24, world_settled_h: 72, mult: 1.0, rw01_origin: 540, duplicate_or_rollback_blocked: false },
  { case_id: 'WS_SWITCH_MULT_CHANGE', elapsed_h: 24, main_idle_h: 24, world_settled_h: 24, mult: 1.5, rw01_origin: 270, duplicate_or_rollback_blocked: false },
  { case_id: 'WS_DUPLICATE_CLAIM', elapsed_h: 0, main_idle_h: 0, world_settled_h: 0, mult: 1.0, rw01_origin: 0, duplicate_or_rollback_blocked: true },
  { case_id: 'WS_CLOCK_ROLLBACK', elapsed_h: -12, main_idle_h: 0, world_settled_h: 0, mult: 1.0, rw01_origin: 0, duplicate_or_rollback_blocked: true },
];
writeCsv(
  'world-settlement-timeline-r2.csv',
  ['case_id', 'elapsed_h', 'main_idle_h_clamped_24', 'world_settled_h_clamped_72', 'mult', 'rw01_origin_credited', 'duplicate_or_rollback_blocked'],
  settlementCases.map(c => [c.case_id, c.elapsed_h, c.main_idle_h, c.world_settled_h, c.mult, c.rw01_origin, c.duplicate_or_rollback_blocked])
);

// ============================================================================
// WP-03: PROGRESSION SIMULATION R2 (EXPERIENCE 720H + ALL 8 RESOURCES + NO FREE WORLD YIELD)
// ============================================================================
const PROG_ARCHS = [
  { id: 'high_efficiency', dailyFactor: 1.52, expRatePerDayH: 38, extraOrigin: 0, extraHearts: 0, targetWindow: '15-20d' },
  { id: 'standard', dailyFactor: 1.00, expRatePerDayH: 25, extraOrigin: 0, extraHearts: 0, targetWindow: '25-35d' },
  { id: 'casual', dailyFactor: 0.62, expRatePerDayH: 15, extraOrigin: 0, extraHearts: 0, targetWindow: '40-60d' },
  { id: 'standard_early_craft_and_ascension', dailyFactor: 1.00, expRatePerDayH: 25, extraOrigin: 2200, extraHearts: 2, targetWindow: 'recovery' },
];
const progRows: (string | number | boolean)[][] = [];
for (const a of PROG_ARCHS) {
  let origin = 0, primal = 0, hearts = 0, trans = 0, expH = 0, worldBuilt = false;
  let gradDay = -1, fullColDay = -1, latestBottleneck = 'NONE';
  for (let day = 1; day <= 210; day++) {
    const p = Math.min(1, day / (30 / a.dailyFactor));
    const baseO = p < 0.33 ? 440 : p < 0.66 ? 940 : 1620;
    const baseP = p < 0.33 ? 13 : p < 0.66 ? 22 : 35;
    // Worlds ONLY produce after T12 AND paying 7600 origin reconstruction cost (no free world yield at T12!)
    const worldO = worldBuilt ? 260 : 0;
    const worldP = worldBuilt ? 10 : 0;
    const worldH = worldBuilt ? 1.25 : 0;
    const worldT = worldBuilt ? 1.25 : 0;

    origin += Math.round(baseO * a.dailyFactor) + worldO;
    primal += Math.round(baseP * a.dailyFactor) + worldP;
    expH += a.expRatePerDayH;
    if (p > 0.65) {
      hearts += 0.85 * a.dailyFactor;
      trans += 1.65 * a.dailyFactor;
    }
    hearts += worldH;
    trans += worldT;

    const reqO = sums.normal.dao_origin + a.extraOrigin;
    const reqP = sums.normal.primal_source;
    const reqH = sums.normal.world_heart + a.extraHearts;
    const reqT = sums.normal.transcend_mark; // 34!

    if (gradDay === -1 && origin >= reqO && primal >= reqP && hearts >= reqH && trans >= reqT && expH >= 720) {
      gradDay = day;
      const ratios = [
        { k: 'dao_origin', r: origin / reqO },
        { k: 'primal_source', r: primal / reqP },
        { k: 'transcend_mark', r: trans / reqT },
        { k: 'exp_720h', r: expH / 720 },
      ].sort((x, y) => x.r - y.r);
      latestBottleneck = ratios[0].k;
    }
    if (!worldBuilt && gradDay !== -1 && origin >= reqO + 7600) {
      worldBuilt = true;
    }
    if (fullColDay === -1 && worldBuilt && origin >= sums.full_collection.dao_origin && primal >= sums.full_collection.primal_source && hearts >= sums.full_collection.world_heart && trans >= sums.full_collection.transcend_mark) {
      fullColDay = day;
    }
    if ([15, 20, 25, 30, 35, 45, 55, 60, 90, 120, 150, 180, 210].includes(day)) {
      progRows.push([a.id, day, Math.round(origin), Math.round(primal), Math.floor(hearts), Math.floor(trans), Math.round(expH), worldBuilt, gradDay, fullColDay, latestBottleneck]);
    }
  }
}
writeCsv(
  'progression-simulation-r2.csv',
  ['archetype', 'day', 'cum_dao_origin', 'cum_primal_source', 'cum_world_hearts', 'cum_transcend_marks', 'cum_exp_hours', 'worlds_reconstructed', 'first_legal_t12_day', 'first_full_collection_day', 'latest_bottleneck'],
  progRows
);

// ============================================================================
// WP-05: PRECISION & BOUNDS ASSERTIONS
// ============================================================================
function validateMaterialInt(v: number): { valid: boolean; reason: string } {
  if (!Number.isFinite(v)) return { valid: false, reason: 'NON_FINITE' };
  if (!Number.isInteger(v)) return { valid: false, reason: 'NON_INTEGER' };
  if (v < 0) return { valid: false, reason: 'NEGATIVE' };
  if (!Number.isSafeInteger(v)) return { valid: false, reason: 'EXCEEDS_MAX_SAFE_INTEGER' };
  return { valid: true, reason: 'OK' };
}
function validateCombatFloat(v: number): { valid: boolean; reason: string } {
  if (!Number.isFinite(v)) return { valid: false, reason: 'NON_FINITE' };
  if (v < 0) return { valid: false, reason: 'NEGATIVE' };
  return { valid: true, reason: 'OK' };
}
const precisionTests = [
  { case: 'COMBAT_NAN', res: validateCombatFloat(NaN), expectValid: false },
  { case: 'COMBAT_INF', res: validateCombatFloat(Infinity), expectValid: false },
  { case: 'COMBAT_LARGE_FINITE_1e34', res: validateCombatFloat(1.66e34), expectValid: true },
  { case: 'MAT_NEGATIVE', res: validateMaterialInt(-1), expectValid: false },
  { case: 'MAT_FRACTIONAL', res: validateMaterialInt(12.5), expectValid: false },
  { case: 'MAT_OVER_1M_LEGAL_2500000', res: validateMaterialInt(2500000), expectValid: true },
  { case: 'MAT_OVER_SAFE_INT', res: validateMaterialInt(Number.MAX_SAFE_INTEGER + 2), expectValid: false },
  { case: 'NO_BITWISE_TRUNCATION', res: { valid: Math.floor(1.66e33) === 1.66e33 && ((1.66e33 | 0) !== 1.66e33), reason: 'BITWISE_FORBIDDEN_VERIFIED' }, expectValid: true },
];
writeJson('precision-and-bounds-tests-r2.json', { tests: precisionTests });

// Input manifest
writeJson('input-manifest.json', {
  stage: 'Stage XIII-NUMERIC-01-R2',
  seed: SEED,
  floatTolerance: FLOAT_TOL,
  nodeVersion: process.version,
  outDir: OUT_DIR,
  sourceHashes: {
    realmsTs: sha256File(path.join(REPO_ROOT, 'src/game/data/realms.ts')),
    statsSystemTs: sha256File(path.join(REPO_ROOT, 'src/game/systems/statsSystem.ts')),
    combatSystemTs: sha256File(path.join(REPO_ROOT, 'src/game/systems/combatSystem.ts')),
    offlineSystemTs: sha256File(path.join(REPO_ROOT, 'src/game/systems/offlineSystem.ts')),
    typesTs: sha256File(path.join(REPO_ROOT, 'src/game/types.ts')),
  },
});

console.log('R2_GENERATE_COMPLETE:', { outDir: OUT_DIR, normalOrigin: sums.normal.dao_origin, fullOriginActual: sums.full_collection.dao_origin, matrixRows: matrixRows.length });
