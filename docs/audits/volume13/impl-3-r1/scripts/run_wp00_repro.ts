
import fs from 'node:fs';
import path from 'node:path';
import {
  V13_SIX_BUILD_COMBAT_SPECS,
  buildV13CombatProfileForPreset,
  V13_FROZEN_SEVEN_TIER_BENCHMARKS,
  runV13Fb01Encounter,
  simulateV13BossEncounter,
  V13_BOSS_RUNTIME_MAP,
  getV13MonsterDistribution,
  type Volume13State,
} from '../../../../../src/game/volume13';

function makeTierProfile(tier: 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7', presetId: string) {
  const b = V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((x) => x.tier === tier)!;
  const daoLv = tier === 'G1' ? 1 : tier === 'G2' ? 3 : tier === 'G3' ? 5 : tier === 'G4' ? 7 : tier === 'G5' ? 8 : tier === 'G6' ? 9 : 10;
  const fusTier = tier === 'G1' || tier === 'G2' ? 1 : tier === 'G3' || tier === 'G4' ? 2 : 3;
  const authLv = tier === 'G1' ? 1 : tier === 'G2' ? 2 : tier === 'G3' || tier === 'G4' ? 3 : tier === 'G5' || tier === 'G6' ? 4 : 5;
  return buildV13CombatProfileForPreset(presetId, {
    realmStage: b.stage as Volume13State['realmStage'],
    baseLegacyDps: b.rawDps,
    maxHp: b.sheetHp,
    def: b.sheetDef,
    daoLevel: daoLv as 1 | 3 | 5 | 7 | 8 | 9 | 10,
    fusionTier: fusTier as 1 | 2 | 3,
    authorityLevel: authLv as 1 | 2 | 3 | 4 | 5,
  });
}

const g6Runs = V13_SIX_BUILD_COMBAT_SPECS.map((s) => {
  const r = runV13Fb01Encounter(makeTierProfile('G6', s.presetId), { isOnlineRealRun: true });
  return { presetId: s.presetId, name: s.name, victory: r.victory, ttkSec: r.ttkSec, counters: r.totalCountersExecuted, strategy: s.defaultAutoStrategy };
});
const g7Runs = V13_SIX_BUILD_COMBAT_SPECS.map((s) => {
  const r = runV13Fb01Encounter(makeTierProfile('G7', s.presetId), { isOnlineRealRun: true });
  return { presetId: s.presetId, name: s.name, victory: r.victory, ttkSec: r.ttkSec, counters: r.totalCountersExecuted };
});

const g6Sorted = [...g6Runs.map((x) => x.ttkSec)].sort((a, b) => a - b);
const g6Median = (g6Sorted[2] + g6Sorted[3]) / 2;
const g6Min = g6Sorted[0];
const g6Max = g6Sorted[g6Sorted.length - 1];
const g6SpreadPct = Number((((g6Max - g6Min) / g6Min) * 100).toFixed(2));

const rb01To04 = ['RB01', 'RB02', 'RB03', 'RB04'].map((id) => {
  const b = V13_BOSS_RUNTIME_MAP[id];
  const sim = simulateV13BossEncounter(id, makeTierProfile('G2', 'BP-01'));
  return {
    bossId: id,
    hp: b.hp,
    atk: b.atk,
    def: b.def,
    mechSec: b.mechSec,
    shieldPct: b.shieldPct,
    healPct: b.healPct,
    ttkSec: sim.ttkSec,
    victory: sim.victory,
  };
});

const csvHeader = fs.readFileSync(path.resolve('docs/audits/volume13/impl-3/boss-ttk-runtime-matrix.csv'), 'utf-8').split('\n')[0];

const matrix = {
  reproducedAtCommit: 'da70f01d98158d52b4c59ea2549d5348fc9e920c',
  reproducedBeforeAnySourceEdit: true,
  issues: {
    P1_01_FB01_G6_G7_Calibration: {
      severity: 'P1',
      g6Runs,
      g6MedianSec: g6Median,
      g6MinSec: g6Min,
      g6MaxSec: g6Max,
      g6SpreadPct,
      g7Runs,
      finding: 'BP-05 (736s) exceeds 660s ceiling and G6 spread (73.18%) exceeds 30%; G7 BP-01 (166s) is below 180s floor; G6 median (494s) is below 540..600s target.',
    },
    P1_02_Matrix2562MissingFieldsAndClassification: {
      severity: 'P1',
      originalCsvHeader: csvHeader,
      finding: 'Original 2562 CSV lacked executionStatus classification (LEGAL_RUNTIME_TESTED / BLOCKED_BY_AUTHORITY / BLOCKED_BY_CONTENT / ISOLATED_FIXTURE_RUNTIME_TESTED), panel stats, equipmentIds, daoLevels, fusionId, authorityLevels, and phase/mech time breakdown.',
    },
    P2_01_RB01ToRB04IdenticalResults: {
      severity: 'P2',
      samples: rb01To04,
      rootCause: 'Frozen boss-registry.json assigns identical hp/atk/def/mechSec/shieldPct/healPct to RB01..RB04 and bossEngine.ts is strictly deterministic (no random jitter). Per-boss mechanism perturbation tests are needed to prove per-boss configs genuinely execute.',
    },
    P2_02_MonsterClassificationMapping: {
      severity: 'P2',
      originalDistribution: getV13MonsterDistribution(),
      frozenTargetSemantic: { normal: 72, trait: 30, elite: 12, rare: 6 },
      finding: 'Internal enum used normal/elite/rare/disaster instead of canonical 72普通/30特性/12精英/6稀有 1-to-1 semantic mapping.',
    },
    P2_03_FB01FirstClearTransactionAndFaultInjection: {
      severity: 'P2',
      finding: 'commitFb01FirstClearAtomic trusted caller-supplied V13Fb01RunResult object without server/module-private trusted live session registry, lacked E072 atomic grant, and lacked persistence pre/mid/COMMIT_UNKNOWN fault injection evidence.',
    },
    P2_04_V12ClosureCoverage: {
      severity: 'P2',
      finding: 'IMPL-3 ran only stage_xii_content_06_final_fix.test.ts (1 test) instead of the full 7-item V12 closure suite.',
    },
    P2_05_HonestyFlagNamingDrift: {
      severity: 'P2',
      impl2AuthoritativeNames: ['v13CausalKernelRuntimeVerified', 'v13AuthorityGrowthKernelRuntimeVerified'],
      impl3DriftedNames: ['v13CausalTreeKernelRuntimeVerified', 'v13AuthorityKernelRuntimeVerified'],
    },
  },
};

fs.writeFileSync(
  path.resolve('docs/audits/volume13/impl-3-r1/risk-reproduction-matrix.json'),
  JSON.stringify(matrix, null, 2) + '\n',
  'utf-8'
);
console.log(JSON.stringify({ g6Runs, g6Median, g6Min, g6Max, g6SpreadPct, g7Ttk: g7Runs.map((x) => `${x.presetId}:${x.ttkSec}`) }));
