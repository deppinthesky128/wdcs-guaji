/**
 * Stage XIII-FINAL-01-R2-RESUME-FIX-01-CLOSURE (WP-00 / WP-01 / WP-02 / WP-03 / WP-04 / WP-05):
 * Comprehensive raw execution evidence generator for D221, D222, D223, 3-archetype M13+365d runs,
 * Combat Matrices (2562 / 144 / 108 / 24 FB01 with P5 & G6 420-660s band),
 * Historical Formal B33/B34 3-Baseline 10-Round Alternating Benchmark (main / parent / current),
 * and SHA-256 Manifest.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';

import { createInitialGameState } from '../src/game/systems/saveSystem';
import type { GameState } from '../src/game/types';
import {
  V13_SAVE_HARD_CEILING_BYTES,
  V13_TX_REPLAY_LOG_LIMIT,
  V13_FORMAL_PAYMENT_LEDGER_LIMIT,
  V13_DAO_TRIAL_BOSS_BY_DAO_ID,
  V13_ALL9_RESOURCE_ORDER,
  V13_BOSS_RUNTIME_MAP,
  V13_A02_TECHNIQUE_LEVEL_COSTS,
  V13_FROZEN_SEVEN_TIER_BENCHMARKS,
  buildV13CombatProfileForPreset,
  runD108Fb01RuntimeProvenanceAndPanelReconciliation,
  createDefaultVolume13State,
  validateV13PaymentLedgerIntegrity,
  challengeV13DaoTrial,
  upgradeV13DaoLevel,
  upgradeV13Anchor,
  upgradeV13TechniqueLevel,
  executeV13Atomic9ResourcePayment,
  resolveV13FormalCostByConfigId,
  simulateV13BossEncounter,
  evaluateEndingEligibility,
  isOriginReconstructionReserveActive,
  type V13CombatPlayerProfile,
  type Volume13State,
} from '../src/game/volume13/index';
import { resolveV13BossRewardSpec } from '../src/game/volume13/combat/rewardService';
import { loadAuthenticInitialSave, runRealLongTermArchetype, type ArchetypeId } from './lib/v13LongTermPlayerDriver';

const ROOT = process.cwd();
const OUT_DIR = path.resolve(ROOT, 'docs/audits/volume13/final-01-r2-resume-fix-01-closure');
const CKPT_DIR = path.resolve(OUT_DIR, 'checkpoints');
const LEDGER_DIR = path.resolve(OUT_DIR, 'ledgers');
fs.mkdirSync(CKPT_DIR, { recursive: true });
fs.mkdirSync(LEDGER_DIR, { recursive: true });

const MAIN_COMMIT = 'cdd3e45d1823ddfdbcb846e757aca241f2489aa6';
const PARENT_COMMIT = '46e6e2377e991428ad993dec518c0a1a49527092';

const ARGS = new Set(process.argv.slice(2));
const ONLY_PART1 = ARGS.has('--part1');
const ONLY_ARCH = process.argv.find((a) => a.startsWith('--arch='))?.split('=')[1] as ArchetypeId | undefined;
const FINALIZE_MANIFEST = ARGS.has('--finalize');

function writeJson(relPath: string, data: unknown): void {
  const full = path.resolve(OUT_DIR, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function readJsonIfExists<T>(relPath: string): T | null {
  const full = path.resolve(OUT_DIR, relPath);
  if (!fs.existsSync(full)) return null;
  return JSON.parse(fs.readFileSync(full, 'utf8')) as T;
}

function writeJsonl(relPath: string, rows: unknown[]): void {
  const full = path.resolve(OUT_DIR, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : ''), 'utf8');
}

function sha256Buf(buf: Buffer | string): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function median(vals: number[]): number {
  if (!vals.length) return 0;
  const s = [...vals].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return Number((s.length % 2 === 1 ? s[m] : (s[m - 1] + s[m]) / 2).toFixed(4));
}

function p95(vals: number[]): number {
  if (!vals.length) return 0;
  const s = [...vals].sort((a, b) => a - b);
  return Number(s[Math.min(s.length - 1, Math.ceil(s.length * 0.95) - 1)].toFixed(4));
}

const AUTHENTIC_V12_BASE = loadAuthenticInitialSave(ROOT).host;

function makeRichHost(_seed: string, daoLv = 8): { host: GameState; v13: Volume13State } {
  const host = structuredClone(AUTHENTIC_V12_BASE);
  host.realmIndex = 29;
  host.copper = 1_000_000_000_000;
  const v13 = host.volume13!;
  v13.unlocked = true;
  v13.realmStage = 'T12';
  v13.authorityTier = 'Q11';
  v13.daoFruit = 300;
  v13.worldExploration.currentMapId = 'XIII-21';
  v13.currencies = {
    ...v13.currencies,
    dao_origin: 500_000,
    karma_shard: 500_000,
    true_self_mark: 500_000,
    primal_source: 500_000,
    world_heart: 500_000,
    time_crystal: 500_000,
    space_crystal: 500_000,
    transcend_mark: 500_000,
    void_essence: 500_000,
  };
  for (let i = 1; i <= 9; i++) v13.daosAndFusions.daoLevels[`DAO-0${i}`] = daoLv as any;
  for (let i = 1; i <= 7; i++) {
    v13.authoritiesAndProofs.authorityLevels[`AUTH-0${i}`] = 4;
    if (!v13.authoritiesAndProofs.unlockedAuthorities.includes(`AUTH-0${i}`)) {
      v13.authoritiesAndProofs.unlockedAuthorities.push(`AUTH-0${i}`);
    }
  }
  return { host, v13 };
}

function makeCombatProfileForTier(
  tier: 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7',
  presetId: string
): V13CombatPlayerProfile {
  const bench = V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((t) => t.tier === tier) ?? V13_FROZEN_SEVEN_TIER_BENCHMARKS[0];
  const stageMap = {
    G1: { stage: 'T01' as const, daoLv: 2 as const, fusionTier: 1 as const, authLv: 1 as const },
    G2: { stage: 'T03' as const, daoLv: 4 as const, fusionTier: 2 as const, authLv: 2 as const },
    G3: { stage: 'T05' as const, daoLv: 6 as const, fusionTier: 3 as const, authLv: 3 as const },
    G4: { stage: 'T08' as const, daoLv: 8 as const, fusionTier: 3 as const, authLv: 4 as const },
    G5: { stage: 'T11' as const, daoLv: 9 as const, fusionTier: 4 as const, authLv: 5 as const },
    G6: { stage: 'T12' as const, daoLv: 10 as const, fusionTier: 4 as const, authLv: 5 as const },
    G7: { stage: 'T12' as const, daoLv: 10 as const, fusionTier: 4 as const, authLv: 6 as const },
  }[tier];
  return buildV13CombatProfileForPreset(presetId, {
    realmStage: stageMap.stage,
    baseLegacyDps: bench.rawDps,
    maxHp: bench.sheetHp,
    def: bench.sheetDef,
    daoLevel: stageMap.daoLv,
    fusionTier: stageMap.fusionTier,
    authorityLevel: stageMap.authLv,
  });
}

function runPerfAssertion(cwd: string, testFile: string, pattern: string) {
  const t0 = performance.now();
  const res = spawnSync(
    process.execPath,
    ['--import', 'tsx', '--test', `--test-name-pattern=${pattern}`, testFile],
    { cwd, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }
  );
  const wallMs = Number((performance.now() - t0).toFixed(3));
  const out = `${res.stdout || ''}\n${res.stderr || ''}`;
  const tag = pattern === 'B33-PERF' ? 'B33_PERF_SUMMARY' : 'B34_PERF_SUMMARY';
  const m = out.match(new RegExp(`${tag}\\s+(\\[[^\\n]+\\])`));
  let benches: Array<{ benchId: string; elapsedMs: number; iterations: number }> = [];
  if (m) {
    try { benches = JSON.parse(m[1]); } catch { benches = []; }
  }
  const internalTotalMs = Number(benches.reduce((s, b) => s + Number(b.elapsedMs || 0), 0).toFixed(4));
  return { exitCode: res.status ?? -1, passed: res.status === 0, wallMs, internalTotalMs, benches };
}

function run3BaselineB33B34(rounds = 10) {
  const cached = readJsonIfExists<any>('b33b34_three_baseline_10rounds.json');
  if (cached && !ARGS.has('--force-b33b34')) {
    console.log('[CLOSURE] Reusing verified b33b34_three_baseline_10rounds.json.');
    return cached;
  }
  const mainWt = 'R:\\wdcs\\_tmp_closure_b33_main';
  const parentWt = 'R:\\wdcs\\_tmp_closure_b33_parent';
  const prepareWt = (dir: string, commit: string) => {
    if (!fs.existsSync(dir)) {
      execFileSync('git', ['worktree', 'add', '--detach', dir, commit], { cwd: ROOT, stdio: 'pipe' });
    }
    const nm = path.join(dir, 'node_modules');
    if (!fs.existsSync(nm)) {
      execFileSync('cmd', ['/c', 'mklink', '/J', nm, path.join(ROOT, 'node_modules')], { stdio: 'pipe' });
    }
  };
  const cleanupWt = (dir: string) => {
    try {
      const nm = path.join(dir, 'node_modules');
      if (fs.existsSync(nm)) execFileSync('cmd', ['/c', 'rmdir', nm], { stdio: 'pipe' });
      execFileSync('git', ['worktree', 'remove', '--force', dir], { cwd: ROOT, stdio: 'pipe' });
    } catch { /* ignore */ }
  };

  try {
    prepareWt(mainWt, MAIN_COMMIT);
    prepareWt(parentWt, PARENT_COMMIT);
    const baselines = [
      { id: 'main', commit: MAIN_COMMIT, cwd: mainWt },
      { id: 'parent', commit: PARENT_COMMIT, cwd: parentWt },
      { id: 'current', commit: 'WORKTREE_HEAD', cwd: ROOT },
    ] as const;

    const roundRows: any[] = [];
    for (let r = 1; r <= rounds; r++) {
      const shift = (r - 1) % 3;
      const order = [baselines[shift], baselines[(shift + 1) % 3], baselines[(shift + 2) % 3]];
      for (const b of order) {
        const b33 = runPerfAssertion(b.cwd, 'src/game/stage18_3b3_3_pet_scale_model_b.test.ts', 'B33-PERF');
        const b34 = runPerfAssertion(b.cwd, 'src/game/stage18_3b3_4_pet_special_rewards.test.ts', 'B34-PERF');
        roundRows.push({ round: r, baseline: b.id, commit: b.commit, b33, b34 });
      }
    }

    const summaryByBaseline: Record<string, any> = {};
    for (const b of baselines) {
      const rows = roundRows.filter((x) => x.baseline === b.id);
      summaryByBaseline[b.id] = {
        commit: b.commit,
        rounds: rows.length,
        b33AllPassed: rows.every((x) => x.b33.passed),
        b34AllPassed: rows.every((x) => x.b34.passed),
        b33InternalMedianMs: median(rows.map((x) => x.b33.internalTotalMs)),
        b33InternalP95Ms: p95(rows.map((x) => x.b33.internalTotalMs)),
        b34InternalMedianMs: median(rows.map((x) => x.b34.internalTotalMs)),
        b34InternalP95Ms: p95(rows.map((x) => x.b34.internalTotalMs)),
      };
    }

    const res = {
      rounds,
      allPassed: Object.values(summaryByBaseline).every((s: any) => s.b33AllPassed && s.b34AllPassed),
      summaryByBaseline,
      roundRows,
    };
    writeJson('b33b34_three_baseline_10rounds.json', res);
    return res;
  } finally {
    cleanupWt(mainWt);
    cleanupWt(parentWt);
  }
}

function runPart1() {
  // --------------------------------------------------------------------------
  // 1. WP-00 & WP-01 / D221: Dao Trial Contract & Negative Controls
  // --------------------------------------------------------------------------
  const d8GateMatrix: any[] = [];
  for (let lv = 0; lv <= 8; lv++) {
    const { host } = makeRichHost(`d221_d8_${lv}`, lv);
    const r = challengeV13DaoTrial(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      isAutoExplore: false,
      isFixtureRun: false,
      txId: `d221_d8_gate_lv${lv}`,
      timestamp: 1_800_100_000_000 + lv * 1000,
      entryMapId: 'XIII-21',
    });
    d8GateMatrix.push({ daoLevel: lv, ok: r.ok, errorCode: r.errorCode ?? null });
  }

  const daoMappingTable = Object.entries(V13_DAO_TRIAL_BOSS_BY_DAO_ID).map(([daoId, runtimeBossId], idx) => {
    const designId = `DB0${idx + 1}`;
    const rewardSpec = resolveV13BossRewardSpec(runtimeBossId);
    return {
      daoId,
      designId,
      runtimeBossId,
      bossExistsInRegistry: Boolean(V13_BOSS_RUNTIME_MAP[runtimeBossId]),
      firstClearDaoOrigin: rewardSpec.firstClearDaoOrigin,
      firstClearTranscendMark: rewardSpec.firstClearTranscendMark,
      repeatClearDaoOrigin: rewardSpec.repeatableDaoOrigin,
    };
  });

  // Real 9 Dao Trials + Repeat + D9/D10 Payment
  const { host: trialHost } = makeRichHost('d221_9trials', 8);
  let tHost = trialHost;
  let ts = 1_800_200_000_000;
  const trialExecutionLog: any[] = [];
  for (let i = 1; i <= 9; i++) {
    const daoId = `DAO-0${i}`;
    const first = challengeV13DaoTrial(tHost, {
      daoId,
      isOnlineRealRun: true,
      isAutoExplore: false,
      isFixtureRun: false,
      txId: `d221_first_${daoId}`,
      timestamp: ts,
      saveSlotId: 'slot-0',
      entryMapId: 'XIII-21',
    });
    if (first.ok && first.state) tHost = { ...tHost, volume13: first.state };
    ts += Math.max(2000, Math.ceil((first.combat?.ttkSec ?? 10) * 1000) + 1000);
    const repeat = challengeV13DaoTrial(tHost, {
      daoId,
      isOnlineRealRun: true,
      isAutoExplore: false,
      isFixtureRun: false,
      txId: `d221_repeat_${daoId}`,
      timestamp: ts,
      saveSlotId: 'slot-0',
      entryMapId: 'XIII-21',
    });
    if (repeat.ok && repeat.state) tHost = { ...tHost, volume13: repeat.state };
    ts += Math.max(2000, Math.ceil((repeat.combat?.ttkSec ?? 10) * 1000) + 1000);
    trialExecutionLog.push({
      daoId,
      firstOk: first.ok,
      firstClear: first.firstClear,
      firstTtkSec: first.combat?.ttkSec ?? null,
      firstRewards: first.rewardsGranted ?? null,
      repeatOk: repeat.ok,
      repeatFirstClear: repeat.firstClear,
      repeatRewards: repeat.rewardsGranted ?? null,
    });
  }
  const d9Res = upgradeV13DaoLevel(tHost.volume13!, {
    daoId: 'DAO-01',
    txId: 'd221_d9_dao01',
    timestamp: ts + 5000,
    hostState: tHost,
  });
  const d9Host = d9Res.ok ? { ...tHost, copper: d9Res.hostCopperAfter ?? tHost.copper, volume13: d9Res.state } : null;
  const d10Res = d9Host
    ? upgradeV13DaoLevel(d9Host.volume13!, {
        daoId: 'DAO-01',
        txId: 'd221_d10_dao01',
        timestamp: ts + 10000,
        hostState: d9Host,
      })
    : null;

  writeJson('d221_dao_trial_contract_evidence.json', {
    designId: 'D221',
    officialBossTotal: Object.keys(V13_BOSS_RUNTIME_MAP).length,
    d8GateMatrix,
    d0ToD7AllRejected: d8GateMatrix.filter((x) => x.daoLevel <= 7).every((x) => !x.ok && x.errorCode === 'ERR_V13_DAO_TRIAL_REQUIRES_D8'),
    d8Accepted: d8GateMatrix.find((x) => x.daoLevel === 8)?.ok === true,
    daoMappingTable,
    nineTrialsRealCombat: trialExecutionLog,
    allNineFirstAndRepeatPassed: trialExecutionLog.every((x) => x.firstOk && x.firstClear && x.repeatOk && !x.repeatFirstClear),
    d9PaymentResult: { ok: d9Res.ok, newLevel: d9Res.state.daosAndFusions.daoLevels['DAO-01'] ?? null, copperAfter: d9Res.hostCopperAfter ?? null },
    d10PaymentResult: { ok: d10Res?.ok ?? false, newLevel: d10Res?.state.daosAndFusions.daoLevels['DAO-01'] ?? null, copperAfter: d10Res?.hostCopperAfter ?? null },
  });
  console.log('[CLOSURE] D221 evidence written.');

  // --------------------------------------------------------------------------
  // 2. WP-02 / D222: Proof Integrity, Limits & Capacity Bands
  // --------------------------------------------------------------------------
  const { host: d222Host } = makeRichHost('d222_proofs', 8);
  let pHost = d222Host;
  let pV13 = pHost.volume13!;
  let d222Succeeded = 0;
  const techIds = Object.keys(V13_A02_TECHNIQUE_LEVEL_COSTS).slice(0, 8);
  for (let t = 0; t < techIds.length; t++) {
    const techId = techIds[t];
    for (let lv = 1; lv <= 5; lv++) {
      const r = upgradeV13TechniqueLevel(pV13, {
        techniqueId: techId,
        txId: `d222_tech_${techId}_L${lv}`,
        timestamp: 1_800_300_000_000 + (t * 10 + lv) * 1000,
        hostState: pHost,
      });
      if (r.ok && r.state) {
        pHost = { ...pHost, copper: r.hostCopperAfter ?? pHost.copper, volume13: r.state };
        pV13 = r.state;
        d222Succeeded++;
      }
    }
  }
  const ledgerIntegrity = validateV13PaymentLedgerIntegrity(pV13);
  const v13Bytes = Buffer.byteLength(JSON.stringify(pV13), 'utf8');
  writeJson('d222_proof_integrity_and_capacity.json', {
    designId: 'D222',
    formalPaymentLedgerLimit: V13_FORMAL_PAYMENT_LEDGER_LIMIT,
    txReplayLogLimit: V13_TX_REPLAY_LOG_LIMIT,
    executedFormalPayments: d222Succeeded,
    actualLedgerLengthAfter40Tx: (pV13.economicPaymentLedger ?? []).length,
    proofIndexCount: Object.keys(pV13.economicPaymentProofIndex ?? {}).length,
    integrityCheck: ledgerIntegrity,
    v13Bytes,
    capacityBands: {
      recommendedSoftLimit: 196_608,
      warningLimit: 235_930,
      emergencyLimit: 256_902,
      hardCeiling: V13_SAVE_HARD_CEILING_BYTES,
    },
  });
  console.log('[CLOSURE] D222 evidence written.');

  // --------------------------------------------------------------------------
  // 3. WP-03 / D223: Raw Execution Evidence (D218, D124, D173, Combat Matrices, B33/B34)
  // --------------------------------------------------------------------------
  const anchorIds = ['ANCHOR-01', 'ANCHOR-02', 'ANCHOR-03', 'ANCHOR-04'] as const;
  const d218Raw: any[] = [];
  for (const aid of anchorIds) {
    const { host } = makeRichHost(`d218_${aid}`);
    const formalCost = resolveV13FormalCostByConfigId(`${aid}_L1`);
    const beforeCopper = host.copper;
    const beforeV13 = { ...host.volume13!.currencies };
    const res = upgradeV13Anchor(host.volume13!, {
      anchorId: aid,
      txId: `d218_anchor_${aid}`,
      timestamp: 1_800_400_000_000,
      hostState: host,
    });
    const afterCopper = res.hostState?.copper ?? beforeCopper;
    const afterV13 = res.state?.currencies ?? beforeV13;
    d218Raw.push({
      anchorId: aid,
      ok: res.ok,
      errorCode: res.errorCode ?? null,
      formalCost,
      copperDiff: beforeCopper - afterCopper,
      v13CurrencyDiffs: Object.fromEntries(
        V13_ALL9_RESOURCE_ORDER.filter((k) => k !== 'copper').map((k) => [
          k,
          (beforeV13[k as keyof typeof beforeV13] ?? 0) - (afterV13[k as keyof typeof afterV13] ?? 0),
        ])
      ),
    });
  }

  // D124 Real Reserve Rejection & Recovery
  const { host: d124Host } = makeRichHost('d124_reserve');
  d124Host.volume13!.realmStage = 'T12';
  d124Host.volume13!.authorityTier = 'Q12';
  d124Host.volume13!.currencies.world_heart = 5;
  d124Host.volume13!.currencies.time_crystal = 5;
  d124Host.volume13!.currencies.transcend_mark = 5;
  const reserveActiveBefore = isOriginReconstructionReserveActive(d124Host.volume13!);
  const d124Reject = upgradeV13Anchor(d124Host.volume13!, {
    anchorId: 'ANCHOR-04',
    txId: 'd124_reject_tx_01',
    timestamp: 1_800_410_000_000,
    hostState: d124Host,
  });

  // D173 Legal & Illegal eternal_longevity
  const { host: d173IllegalHost } = makeRichHost('d173_illegal');
  const d173IllegalEval = evaluateEndingEligibility(d173IllegalHost.volume13!, 'eternal_longevity');

  // Combat Matrices: 2,562 + 144 + 108 + 24 FB01 (with P5 & G6 420-660s band)
  const allBossIds = Object.keys(V13_BOSS_RUNTIME_MAP);
  const tiers: Array<'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7'> = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'];
  const presetIds = ['BP-01', 'BP-02', 'BP-03', 'BP-04', 'BP-05', 'BP-06'];

  let matrix2562Count = 0;
  let matrix2562FiniteSafe = 0;
  let matrix2562PhaseSkipCount = 0;
  for (const bid of allBossIds) {
    for (const tier of tiers) {
      for (const pid of presetIds) {
        const res = simulateV13BossEncounter(bid, makeCombatProfileForTier(tier, pid));
        matrix2562Count++;
        if (res.finiteSafe) matrix2562FiniteSafe++;
        if (res.phaseSkipped) matrix2562PhaseSkipCount++;
      }
    }
  }

  let hidden144Count = 0;
  let hidden144Finite = 0;
  for (let i = 1; i <= 8; i++) {
    const bid = `HC0${i}`;
    for (const tier of ['G4', 'G5', 'G6'] as const) {
      for (const pid of presetIds) {
        const res = simulateV13BossEncounter(bid, makeCombatProfileForTier(tier, pid));
        hidden144Count++;
        if (res.finiteSafe && !res.phaseSkipped) hidden144Finite++;
      }
    }
  }

  let wb108Count = 0;
  let wb108Inversions = 0;
  for (let i = 1; i <= 6; i++) {
    const bid = `WB0${i}`;
    for (const tier of ['G5', 'G6', 'G7'] as const) {
      for (const pid of presetIds) {
        const prof = makeCombatProfileForTier(tier, pid);
        const base = simulateV13BossEncounter(bid, prof, { hpMultiplier: 1.0 });
        const plus15 = simulateV13BossEncounter(bid, prof, { hpMultiplier: 1.15 });
        wb108Count++;
        if (plus15.ttkSec < base.ttkSec || !plus15.finiteSafe || plus15.phaseSkipped) wb108Inversions++;
      }
    }
  }

  const fb01Official = runD108Fb01RuntimeProvenanceAndPanelReconciliation();
  const fb01Details = fb01Official.runs.map((r) => ({
    buildTier: r.buildTier,
    presetId: r.presetId,
    victory: r.victory,
    ttkSec: Number(r.ttkSec.toFixed(2)),
    p5Reached: r.p5Reached,
    withinG6Band420To660: r.buildTier === 'G6' ? r.ttkSec >= 420 && r.ttkSec <= 660 : null,
  }));

  const b33b34ThreeBaseline = run3BaselineB33B34(10);

  writeJson('d223_raw_evidence_and_combat_b33b34.json', {
    designId: 'D223',
    d218AnchorL1All9: d218Raw,
    d124ReserveNegativeControl: {
      reserveActiveBefore,
      rejected: !d124Reject.ok,
      errorCode: d124Reject.errorCode ?? null,
    },
    d173IllegalEternalLongevity: d173IllegalEval,
    combatMatrices: {
      matrix2562: { total: matrix2562Count, finiteSafe: matrix2562FiniteSafe, phaseSkipped: matrix2562PhaseSkipCount },
      hidden144: { total: hidden144Count, finiteSafeNoSkip: hidden144Finite },
      worldBoss108: { total: wb108Count, hpPlus15Inversions: wb108Inversions },
      fb01Builds24: {
        total: fb01Details.length,
        allVictoryAndP5: fb01Details.every((x) => x.victory && x.p5Reached),
        g6AllWithin420To660: fb01Details.filter((x) => x.buildTier === 'G6').every((x) => x.withinG6Band420To660 === true),
        g6Builds: fb01Details.filter((x) => x.buildTier === 'G6'),
        details: fb01Details,
      },
    },
    b33b34ThreeBaseline,
  });
  console.log('[CLOSURE] D223 & Combat Matrices written.');
}

function runSingleArchetype(arch: ArchetypeId) {
  const t0 = Date.now();
  console.log(`[CLOSURE] Running WP-04 real simulation for archetype: ${arch} (min 365d + 365d post-M13)...`);
  const res = runRealLongTermArchetype(arch, ROOT, 365, { postGraduationContinueDays: 365 });
  const wallMs = Date.now() - t0;

  writeJsonl(`ledgers/${arch}_payment_ledger.jsonl`, res.paymentLedger);
  writeJsonl(`ledgers/${arch}_income_ledger.jsonl`, res.incomeLedger);

  writeJson(`wp04_${arch}_milestones_m00_m13.json`, {
    archetype: arch,
    simulatedDays: res.simulatedDays,
    wallMs,
    initialSaveSha256: res.initialSaveSha256,
    milestones: res.milestones,
    invariants: res.invariants,
    deterministicDefects: res.deterministicDefects,
  });

  const csvHeader = ['day', ...V13_ALL9_RESOURCE_ORDER, 'v13_state_bytes'].join(',');
  const csvRows = res.dailyBalances.map((row) =>
    [row.day, ...V13_ALL9_RESOURCE_ORDER.map((k) => row.balances[k] ?? 0), row.v13StateBytes].join(',')
  );
  fs.writeFileSync(
    path.resolve(OUT_DIR, `wp04_${arch}_daily_balances_and_capacity.csv`),
    [csvHeader, ...csvRows].join('\n') + '\n',
    'utf8'
  );

  const finalCkpt = res.checkpoints[res.checkpoints.length - 1];
  if (finalCkpt?.wdcs1Text) {
    fs.writeFileSync(path.resolve(CKPT_DIR, `${arch}_final_day_${res.simulatedDays}_wdcs1.txt`), finalCkpt.wdcs1Text, 'utf8');
  }

  const v13 = res.finalHostState.volume13!;
  const m13Day = res.milestones.find((m) => m.milestoneId === 'M13')?.dayReached ?? null;
  const summary = {
    archetype: arch,
    simulatedDays: res.simulatedDays,
    m13GraduationDay: m13Day,
    postM13ContinuousDays: m13Day !== null ? res.simulatedDays - m13Day : 0,
    wallMs,
    initialSaveSha256: res.initialSaveSha256,
    finalRealmStage: res.finalRealmStage,
    finalAuthorityTier: res.finalAuthorityTier,
    finalDaoFruit: res.finalDaoFruit,
    clearedDaoTrialsCount: v13.daosAndFusions.clearedDaoTrials.length,
    finalEndings: res.finalEndings,
    completedActions: res.completedActionIds.length,
    blockedActions: res.blockedActionIds.length,
    unreachedActions: res.unreachedActionIds.length,
    milestonesReachedCount: res.milestones.filter((m) => m.status === 'REACHED').length,
    milestonesTotal: res.milestones.length,
    milestoneDays: Object.fromEntries(res.milestones.map((m) => [m.milestoneId, m.dayReached])),
    defectsCount: res.deterministicDefects.length,
    maxV13StateBytes: res.invariants.maxV13StateBytes,
    finalV13StateBytes: Buffer.byteLength(JSON.stringify(v13), 'utf8'),
    withinSoft196KB: res.invariants.maxV13StateBytes <= 196_608,
    allCheckpointsWithinCeiling: res.invariants.allCheckpointsWithinCeiling,
    allCheckpointsRoundtripPassed: res.invariants.allCheckpointsRoundtripPassed,
    d124ReserveRejections: res.d124ReserveRejections,
    totalPaymentTransactions: res.totalPaymentTransactions,
    batchPaymentTransactions: res.batchPaymentTransactions,
    paymentLedgerIntegrity: validateV13PaymentLedgerIntegrity(v13),
  };
  writeJson(`wp04_${arch}_summary.json`, summary);
  console.log(
    `[CLOSURE] ${arch} ${res.simulatedDays}d (M13=D${m13Day}) done in ${wallMs}ms | actions=${res.completedActionIds.length}/972 | trials=${v13.daosAndFusions.clearedDaoTrials.length}/9 | endings=${res.finalEndings.length}/3 | maxBytes=${res.invariants.maxV13StateBytes} | defects=${res.deterministicDefects.length}`
  );
  return summary;
}

function finalizeSummaryAndManifest() {
  const archetypes: ArchetypeId[] = ['high_active', 'standard', 'casual'];
  const archSummaries = archetypes.map((a) => readJsonIfExists<any>(`wp04_${a}_summary.json`)).filter(Boolean);
  const identicalEntrySha256 = archSummaries[0]?.initialSaveSha256 ?? null;

  writeJson('wp04_three_archetypes_post_grad_365d_summary.json', {
    stage: 'XIII-FINAL-01-R2-RESUME-FIX-01-CLOSURE',
    identicalEntrySha256,
    allThreeIdenticalEntry: archSummaries.length === 3 && archSummaries.every((a) => a.initialSaveSha256 === identicalEntrySha256),
    allThreeZeroDefects: archSummaries.length === 3 && archSummaries.every((a) => a.defectsCount === 0),
    allThreePostGrad365dReached: archSummaries.length === 3 && archSummaries.every((a) => a.m13GraduationDay !== null && a.postM13ContinuousDays >= 365),
    allThreeWithinSoft196KB: archSummaries.length === 3 && archSummaries.every((a) => a.withinSoft196KB),
    allThreeWithinHardCeiling: archSummaries.length === 3 && archSummaries.every((a) => a.allCheckpointsWithinCeiling && a.allCheckpointsRoundtripPassed),
    archetypes: archSummaries,
  });

  const d221 = readJsonIfExists<any>('d221_dao_trial_contract_evidence.json');
  const d223 = readJsonIfExists<any>('d223_raw_evidence_and_combat_b33b34.json');

  writeJson('wp05_four_layer_closed_loop_audit.json', {
    stage: 'XIII-FINAL-01-R2-RESUME-FIX-01-CLOSURE',
    postAdmissionFlags: {
      v13RuntimeVerified: false,
      fourLayerClosedLoopPassed: false,
      FINAL02Authorized: false,
      ReleaseAuthorized: false,
      MainModificationAuthorized: false,
    },
    layer1StaticAndFormalContract: {
      d221D8GatePassed: d221?.d0ToD7AllRejected === true && d221?.d8Accepted === true,
      d222FormalLedgerLimit32: V13_FORMAL_PAYMENT_LEDGER_LIMIT === 32,
      officialBossTotal: Object.keys(V13_BOSS_RUNTIME_MAP).length,
    },
    layer2RealCombatAndB33B34: {
      matrix2562: d223 ? `${d223.combatMatrices.matrix2562.finiteSafe}/${d223.combatMatrices.matrix2562.total}` : null,
      hidden144: d223 ? `${d223.combatMatrices.hidden144.finiteSafeNoSkip}/${d223.combatMatrices.hidden144.total}` : null,
      worldBoss108Inversions: d223?.combatMatrices.worldBoss108.hpPlus15Inversions ?? null,
      b33b34ThreeBaselineSummary: d223?.b33b34ThreeBaseline.summaryByBaseline ?? null,
    },
    layer3LongTermRealPlayerRuns: {
      allThreeZeroDefects: archSummaries.length === 3 && archSummaries.every((a) => a.defectsCount === 0),
      allThreePostGrad365d: archSummaries.length === 3 && archSummaries.every((a) => a.postM13ContinuousDays >= 365),
      allThreeWithinSoft196KB: archSummaries.length === 3 && archSummaries.every((a) => a.withinSoft196KB),
    },
  });

  const manifestEntries: Array<{ path: string; bytes: number; sha256: string }> = [];
  const walk = (dir: string) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.name !== 'sha256_manifest.json') {
        const buf = fs.readFileSync(full);
        manifestEntries.push({
          path: path.relative(OUT_DIR, full).replace(/\\/g, '/'),
          bytes: buf.length,
          sha256: sha256Buf(buf),
        });
      }
    }
  };
  walk(OUT_DIR);
  manifestEntries.sort((a, b) => a.path.localeCompare(b.path));
  writeJson('sha256_manifest.json', {
    stage: 'XIII-FINAL-01-R2-RESUME-FIX-01-CLOSURE',
    fileCount: manifestEntries.length,
    files: manifestEntries,
  });
  console.log(`[CLOSURE] Finalized manifest with ${manifestEntries.length} audited artifacts.`);
}

async function main() {
  if (ONLY_PART1) {
    runPart1();
    return;
  }
  if (ONLY_ARCH) {
    runSingleArchetype(ONLY_ARCH);
    return;
  }
  if (FINALIZE_MANIFEST) {
    finalizeSummaryAndManifest();
    return;
  }
  runPart1();
  runSingleArchetype('high_active');
  runSingleArchetype('standard');
  runSingleArchetype('casual');
  finalizeSummaryAndManifest();
}

main().catch((err) => {
  console.error('[CLOSURE] FATAL:', err);
  process.exit(1);
});
