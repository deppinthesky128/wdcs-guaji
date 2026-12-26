import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';

import {
  recordV13DaoTrialClear,
  upgradeV13DaoLevel,
  performCh5T05Breakthrough,
  ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE,
} from './volume13';
import { executeV13Breakthrough } from './volume13/domain/realmService';
import { dispatchV13HostDomainAction } from './volume13/host/v13HostActionDispatcher';
import { importEncryptedSave } from './systems/saveSystem';

const ROOT = process.cwd();
const AUDIT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'final-01-r2-resume');

function readJson<T = any>(relPath: string): T {
  return JSON.parse(fs.readFileSync(path.join(AUDIT_DIR, relPath), 'utf8')) as T;
}

function sha256File(absPath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

describe('Stage XIII-FINAL-01-R2-RESUME (D162–D164 / D211–D214) Long-Term Runtime Gate', () => {
  it('D211: baseline, frozen authorities, and 5 post-admission authorization flags locked false', () => {
    const base = readJson('d211_baseline_and_authorization.json');
    expect(base.parentCommit).toBe('f9dea71ff5c1235b035be26cb3d3fef8badf476c');
    expect(base.parentTree).toBe('1dc78dd1b18765ec1d0e80274d9923e3d071ef9b');
    expect(base.protectedMain).toBe('cdd3e45d1823ddfdbcb846e757aca241f2489aa6');
    expect(base.authorizationFlags).toEqual({
      D161ProductionConflictClosed: true,
      D162_D164ResumeAuthorized: true,
      v13RuntimeVerified: false,
      fourLayerClosedLoopPassed: false,
      FINAL02Authorized: false,
      ReleaseAuthorized: false,
      MainModificationAuthorized: false,
    });
    expect(Object.values(base.initialCheckpoint.initialV13Currencies).every((v) => v === 0)).toBe(true);
  });

  it('D162/D164: all 3 archetypes execute 365 days with 954/972 real paid actions, zero negative/NaN/duplicate charges, and 365-row daily CSVs', () => {
    const comp = readJson('d164_three_archetypes_graduation_comparison.json');
    expect(comp.simulatedDays).toBe(365);
    expect(comp.totalFrozenActions).toBe(972);
    expect(comp.comparison).toHaveLength(3);

    for (const c of comp.comparison) {
      expect(c.finalRealmStage).toBe('T12');
      expect(c.finalAuthorityTier).toBe('Q12');
      expect(c.completedActions).toBe(954);
      expect(c.blockedActions).toBe(9);
      expect(c.unreachedActions).toBe(9);
      expect(c.batchPaymentTransactions).toBeGreaterThanOrEqual(1);
      for (const m of ['M00', 'M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07']) {
        expect(c.milestones[m].status).toBe('REACHED');
        expect(typeof c.milestones[m].day).toBe('number');
      }
      for (const m of ['M08', 'M09', 'M10', 'M11', 'M12', 'M13']) {
        expect(c.milestones[m].verdict).toBe('BLOCKED');
      }

      const csvLines = fs
        .readFileSync(path.join(AUDIT_DIR, `d164_${c.archetypeId}_daily_9resource_balances.csv`), 'utf8')
        .trim()
        .split('\n');
      expect(csvLines.length).toBe(366); // header + 365 days
    }
  });

  it('D163: RW06 reaches paid -> WS5 -> 72h passive yield across all 3 archetypes & D124 reserve blocks non-RW06 spend before release', () => {
    const rw = readJson('d163_rw06_reachability_and_d124_reserve_audit.json');
    expect(rw.d124ReserveLiveProbeFromAuthenticCheckpoint.executed).toBe(true);
    expect(rw.d124ReserveLiveProbeFromAuthenticCheckpoint.reserveActiveBeforeRw06Paid).toBe(true);
    expect(rw.d124ReserveLiveProbeFromAuthenticCheckpoint.nonRw06SpendRejectedOk).toBe(true);
    expect(rw.d124ReserveLiveProbeFromAuthenticCheckpoint.nonRw06RejectErrorCode).toBe(ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE);
    expect(rw.d124ReserveLiveProbeFromAuthenticCheckpoint.rw06SelfSpendAllowedOk).toBe(true);
    expect(rw.d124ReserveLiveProbeFromAuthenticCheckpoint.reserveReleasedAfterRw06Paid).toBe(true);

    for (const a of rw.archetypes) {
      expect(typeof a.rw06PaidDay).toBe('number');
      expect(typeof a.rw06Ws5Day).toBe('number');
      expect(typeof a.rw06FirstYieldDay).toBe('number');
      expect(a.rw06PaidDay).toBeLessThanOrEqual(a.rw06Ws5Day);
      expect(a.rw06Ws5Day).toBeLessThanOrEqual(a.rw06FirstYieldDay);
    }
  });

  it('D212: 6-tier frozen AUTHORITY-02 budgets match 972 actions exactly', () => {
    const bv = readJson('d212_six_tier_budget_variance_and_bottlenecks.json');
    expect(bv.frozenSixTierBudgets.MAINLINE.actions).toBe(120);
    expect(bv.frozenSixTierBudgets.HIDDEN.actions).toBe(175);
    expect(bv.frozenSixTierBudgets.DEEP.actions).toBe(232);
    expect(bv.frozenSixTierBudgets.STANDARD_FULL.actions).toBe(934);
    expect(bv.frozenSixTierBudgets.OPTIONAL_EXTRA.actions).toBe(38);
    expect(bv.frozenSixTierBudgets.STANDARD_FULL_PLUS_EXTRA.actions).toBe(972);
    expect(bv.frozenSixTierBudgets.STANDARD_FULL_PLUS_EXTRA.budget.copper).toBe(1849500);
  });

  it('D213: all WDCS1 checkpoints roundtrip cleanly and RISK-03 honestly flags DEFECT-RESUME-03 hard-ceiling breach', () => {
    const cap = readJson('d213_save_capacity_and_stability_report.json');
    expect(cap.hardCeilingBytes).toBe(262144);
    expect(cap.allCheckpointsRoundtripPassed).toBe(true);
    expect(cap.overallMaxV13StateBytes).toBeGreaterThan(262144);
    expect(cap.risk03Assessment.status).toBe('BREACHED_HARD_CEILING');
    for (const a of cap.byArchetype) {
      expect(a.zeroNegativeBalances).toBe(true);
      expect(a.zeroNaNValues).toBe(true);
      expect(a.zeroDuplicateCharges).toBe(true);
      expect(a.finalStateValid).toBe(true);
      expect(a.allCheckpointsRoundtripPassed).toBe(true);
    }
  });

  it('D214: live deterministic reproduction of DEFECT-RESUME-01, DEFECT-RESUME-02, DEFECT-RESUME-03', () => {
    const defects = readJson('d214_deterministic_production_defects.json');
    expect(defects.summary.totalDeterministicProductionDefects).toBe(3);
    expect(defects.summary.productionSourceModified).toBe(false);
    expect(defects.summary.testFixtureSealUsedInRuntime).toBe(false);

    // Live verify DEFECT-RESUME-01 from legal WDCS1 checkpoint
    const cp1Raw = fs
      .readFileSync(path.join(AUDIT_DIR, 'checkpoints', 'repro_defect_resume_01_high_active_day365_wdcs1.txt'), 'utf8')
      .trim();
    const dec1 = importEncryptedSave(cp1Raw, 1_890_000_000_000);
    expect(dec1.ok).toBe(true);
    if (!dec1.ok) return;
    const trialRes = recordV13DaoTrialClear(dec1.state.volume13!, {
      daoId: 'DAO-01',
      txId: 'test_repro_d01_trial',
      timestamp: 1_890_000_000_001,
    });
    expect(trialRes.ok).toBe(false);
    expect(trialRes.errorCode).toBe('ERR_V13_DAO_TRIAL_PENDING_CONTENT');

    const d9Res = upgradeV13DaoLevel(dec1.state.volume13!, {
      daoId: 'DAO-01',
      txId: 'test_repro_d01_d9',
      timestamp: 1_890_000_000_002,
      hostState: dec1.state,
    });
    expect(d9Res.ok).toBe(false);
    expect(d9Res.errorCode).toBe('ERR_V13_DAO_D9_REQUIRES_TRIAL');

    // Live verify DEFECT-RESUME-03 (> 262,144 B on Day 365)
    const v13Bytes = Buffer.byteLength(JSON.stringify(dec1.state.volume13!), 'utf8');
    expect(v13Bytes).toBeGreaterThan(262144);

    // Live verify DEFECT-RESUME-02 from authentic legal WDCS1 checkpoint (T05 copper leak in ch5Engine & dispatcher vs direct executeV13Breakthrough)
    const cp2Raw = fs
      .readFileSync(path.join(AUDIT_DIR, 'checkpoints', 'repro_defect_resume_02_pre_t05_wdcs1.txt'), 'utf8')
      .trim();
    const dec2 = importEncryptedSave(cp2Raw, 1_890_000_000_000);
    expect(dec2.ok).toBe(true);
    if (!dec2.ok) return;

    const copperBefore = dec2.state.copper;
    const hCh5 = structuredClone(dec2.state);
    const ch5Res = performCh5T05Breakthrough(hCh5, {
      txId: 'test_repro_d02_ch5',
      timestamp: 1_890_000_000_010,
    });
    expect(ch5Res.ok).toBe(true);
    expect(hCh5.copper).toBe(copperBefore); // 6,000 copper discarded by wrapper!

    const hDisp = structuredClone(dec2.state);
    const dispRes = dispatchV13HostDomainAction(hDisp, {
      type: 'CH5_PERFORM_T05_BREAKTHROUGH',
      txId: 'test_repro_d02_disp',
      timestamp: 1_890_000_000_011,
    });
    expect(dispRes.ok).toBe(true);
    expect(dispRes.hostState.copper).toBe(copperBefore); // 6,000 copper discarded by dispatcher!

    const hDir = structuredClone(dec2.state);
    if (!hDir.volume13!.permanentClaims.questOneTime.includes('TRIAL:XIII-16_DAO')) {
      hDir.volume13!.permanentClaims.questOneTime.push('TRIAL:XIII-16_DAO');
    }
    const dirRes = executeV13Breakthrough(hDir, {
      targetStage: 'T05',
      txId: 'test_repro_d02_dir',
      timestamp: 1_890_000_000_012,
    });
    expect(dirRes.ok).toBe(true);
    expect(dirRes.copperDeducted).toBe(6000);
    expect(hDir.copper).toBe(copperBefore - 6000); // Direct call deducts 6,000 copper in place!
  });

  it('SHA-256 manifest integrity matches all files on disk', () => {
    const manifest = readJson<{ fileCount: number; files: Record<string, { bytes: number; sha256: string }> }>(
      'sha256_manifest.json'
    );
    const entries = Object.entries(manifest.files);
    expect(entries.length).toBe(manifest.fileCount);
    expect(entries.length).toBeGreaterThanOrEqual(50);
    for (const [rel, meta] of entries) {
      const full = path.join(AUDIT_DIR, rel);
      expect(fs.existsSync(full)).toBe(true);
      expect(fs.statSync(full).size).toBe(meta.bytes);
      expect(sha256File(full)).toBe(meta.sha256);
    }
  });
});
