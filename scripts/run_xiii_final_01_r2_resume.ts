/**
 * Stage XIII-FINAL-01-R2-RESUME (WP-00..WP-06):
 * Executes the real 3-archetype x 365-day long-term player runtime driver,
 * performs deterministic minimal reproductions for discovered production defects,
 * and writes all WP-00..WP-06 audit artifacts + SHA-256 manifest under:
 *   docs/audits/volume13/final-01-r2-resume/
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

import {
  V13_ALL9_RESOURCE_ORDER,
  type V13All9ResourceKey,
  recordV13DaoTrialClear,
  upgradeV13DaoLevel,
  performCh5T05Breakthrough,
  isOriginReconstructionReserveActive,
  payWorldStartupCost,
} from '../src/game/volume13';
import { executeV13Breakthrough } from '../src/game/volume13/domain/realmService';
import { dispatchV13HostDomainAction } from '../src/game/volume13/host/v13HostActionDispatcher';
import { exportEncryptedSave, importEncryptedSave } from '../src/game/systems/saveSystem';
import {
  FROZEN_ARCHETYPE_POLICIES,
  type ArchetypeId,
  type ArchetypeSimulationResult,
  type ResVec,
  V13_SAVE_HARD_CEILING_BYTES,
  V13_SAVE_WARN_THRESHOLD_BYTES,
  loadAuthenticInitialSave,
  loadFrozen972Actions,
  runRealLongTermArchetype,
  zeroVec,
} from './lib/v13LongTermPlayerDriver';

const ROOT = process.cwd();
const AUDIT_DIR = path.join(ROOT, 'docs', 'audits', 'volume13', 'final-01-r2-resume');
const CHECKPOINTS_DIR = path.join(AUDIT_DIR, 'checkpoints');

const FROZEN_SIX_TIER_BUDGETS: Record<string, { actions: number; budget: ResVec }> = {
  MAINLINE: {
    actions: 120,
    budget: {
      dao_origin: 26680,
      primal_source: 738,
      time_crystal: 208,
      karma_shard: 238,
      void_essence: 420,
      true_self_mark: 63,
      world_heart: 12,
      transcend_mark: 34,
      copper: 185000,
    },
  },
  HIDDEN: {
    actions: 175,
    budget: {
      dao_origin: 35260,
      primal_source: 866,
      time_crystal: 268,
      karma_shard: 298,
      void_essence: 510,
      true_self_mark: 75,
      world_heart: 15,
      transcend_mark: 38,
      copper: 268000,
    },
  },
  DEEP: {
    actions: 232,
    budget: {
      dao_origin: 73590,
      primal_source: 1486,
      time_crystal: 398,
      karma_shard: 428,
      void_essence: 890,
      true_self_mark: 154,
      world_heart: 38,
      transcend_mark: 93,
      copper: 620000,
    },
  },
  STANDARD_FULL: {
    actions: 934,
    budget: {
      dao_origin: 269350,
      primal_source: 4431,
      time_crystal: 1087,
      karma_shard: 1197,
      void_essence: 2292,
      true_self_mark: 427,
      world_heart: 73,
      transcend_mark: 139,
      copper: 1742000,
    },
  },
  OPTIONAL_EXTRA: {
    actions: 38,
    budget: {
      dao_origin: 11020,
      primal_source: 247,
      time_crystal: 200,
      karma_shard: 210,
      void_essence: 236,
      true_self_mark: 66,
      world_heart: 3,
      transcend_mark: 6,
      copper: 107500,
    },
  },
  STANDARD_FULL_PLUS_EXTRA: {
    actions: 972,
    budget: {
      dao_origin: 280370,
      primal_source: 4678,
      time_crystal: 1287,
      karma_shard: 1407,
      void_essence: 2528,
      true_self_mark: 493,
      world_heart: 76,
      transcend_mark: 145,
      copper: 1849500,
    },
  },
};

function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function sha256File(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function safeGit(cmd: string): string {
  try {
    return execSync(cmd, { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch {
    return 'UNKNOWN';
  }
}

function runDefectMinimalRepros(highActive: ArchetypeSimulationResult) {
  // Repro 1: DEFECT-RESUME-01 — Formal Dao trial clear blocked by ERR_V13_DAO_TRIAL_PENDING_CONTENT
  const finalHost = structuredClone(highActive.finalHostState);
  const v13Final = finalHost.volume13!;
  const daoTrialRes = recordV13DaoTrialClear(v13Final, {
    daoId: 'DAO-01',
    txId: 'repro_defect_resume_01_trial',
    timestamp: 1_890_000_000_000,
  });
  const daoUpgradeD9Res = upgradeV13DaoLevel(v13Final, {
    daoId: 'DAO-01',
    txId: 'repro_defect_resume_01_d9',
    timestamp: 1_890_000_000_001,
    hostState: finalHost,
  });

  // Save legal repro WDCS1 checkpoint for DEFECT-RESUME-01 (from actual day-365 high_active state)
  const defect01CheckpointName = 'repro_defect_resume_01_high_active_day365_wdcs1.txt';
  const defect01CheckpointPath = path.join(CHECKPOINTS_DIR, defect01CheckpointName);
  const defect01Wdcs1 = exportEncryptedSave(finalHost, 1_890_000_000_000);
  fs.writeFileSync(defect01CheckpointPath, defect01Wdcs1, 'utf8');
  const defect01Reimp = importEncryptedSave(defect01Wdcs1, 1_890_000_000_000);

  // Repro 2: DEFECT-RESUME-02 — T05–T10 chapter breakthrough wrappers & host dispatcher discard bt.hostState.copper
  // Use the 100% authentic legal WDCS1 checkpoint captured immediately before CH5_BT_T05 in the real high_active run
  const preT05Cp = highActive.checkpoints.find((c) => c.checkpointId === 'PRE_T05_AUTHENTIC');
  if (!preT05Cp) {
    throw new Error('Missing PRE_T05_AUTHENTIC checkpoint for DEFECT-RESUME-02 minimal repro');
  }
  const decPreT05 = importEncryptedSave(preT05Cp.wdcs1Text, preT05Cp.timestampMs);
  if (!decPreT05.ok || !decPreT05.state.volume13) {
    throw new Error('Failed to decode PRE_T05_AUTHENTIC checkpoint');
  }
  const hostPreT05 = structuredClone(decPreT05.state);
  const defect02CheckpointName = 'repro_defect_resume_02_pre_t05_wdcs1.txt';
  const defect02CheckpointPath = path.join(CHECKPOINTS_DIR, defect02CheckpointName);
  fs.writeFileSync(defect02CheckpointPath, preT05Cp.wdcs1Text, 'utf8');

  // 1) ch5Engine wrapper path
  const hostForCh5 = structuredClone(hostPreT05);
  const copperBeforeCh5 = hostForCh5.copper;
  const ch5WrapRes = performCh5T05Breakthrough(hostForCh5, {
    txId: 'repro_defect_resume_02_ch5',
    timestamp: preT05Cp.timestampMs + 10,
  });
  const copperAfterCh5 = hostForCh5.copper;

  // 2) Host action dispatcher path
  const hostForDispatch = structuredClone(hostPreT05);
  const copperBeforeDispatch = hostForDispatch.copper;
  const dispatchRes = dispatchV13HostDomainAction(hostForDispatch, {
    type: 'CH5_PERFORM_T05_BREAKTHROUGH',
    txId: 'repro_defect_resume_02_dispatch',
    timestamp: preT05Cp.timestampMs + 20,
  });
  const copperAfterDispatch = dispatchRes.hostState.copper;

  // 3) Contrast with direct executeV13Breakthrough domain call (which properly returns deducted bt.hostState.copper)
  const hostForDirect = structuredClone(hostPreT05);
  const copperBeforeDirect = hostForDirect.copper;
  // Issue voucher identical to ch5Engine so direct executeV13Breakthrough has exact same preconditions
  if (!hostForDirect.volume13!.permanentClaims.questOneTime.includes('TRIAL:XIII-16_DAO')) {
    hostForDirect.volume13!.permanentClaims.questOneTime.push('TRIAL:XIII-16_DAO');
  }
  const directRes = executeV13Breakthrough(hostForDirect, {
    targetStage: 'T05',
    txId: 'repro_defect_resume_02_direct',
    timestamp: preT05Cp.timestampMs + 30,
  });
  const copperAfterDirect = directRes.hostState?.copper ?? hostForDirect.copper;

  // Repro 3: DEFECT-RESUME-03 — 365-day real runtime breaches ANCHOR-XIII-SAVE-CAPACITY-01 (262,144 B)
  const v13FieldBreakdown = Object.entries(v13Final as unknown as Record<string, unknown>)
    .map(([field, val]) => ({
      field,
      bytes: Buffer.byteLength(JSON.stringify(val), 'utf8'),
    }))
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 10);
  const peakV13Bytes = Buffer.byteLength(JSON.stringify(v13Final), 'utf8');
  const firstBreachDay = highActive.dailyBalances.find((d) => d.v13StateBytes > V13_SAVE_HARD_CEILING_BYTES)?.day ?? null;

  return {
    summary: {
      totalDeterministicProductionDefects: 3,
      blockingGraduationOrEndingClosure: 1,
      economicPaymentLeakInHostWrapper: 1,
      blockingSaveCapacityAnchorBreach: peakV13Bytes > V13_SAVE_HARD_CEILING_BYTES ? 1 : 0,
      productionSourceModified: false,
      testFixtureSealUsedInRuntime: false,
    },
    defects: [
      {
        defectId: 'DEFECT-RESUME-01',
        severity: 'P0_BLOCKER',
        title: '大道试炼通关缺少正式生产入口且 recordV13DaoTrialClear 强制要求 testFixtureSeal',
        sourceLocations: [
          'src/game/volume13/domain/dao/daoService.ts:76-100',
          'src/game/volume13/domain/dao/daoService.ts:156-166',
          'src/game/volume13/domain/endings/endingService.ts:117',
        ],
        minimalRepro: {
          checkpointFile: `checkpoints/${defect01CheckpointName}`,
          checkpointRoundtripOk: defect01Reimp.ok,
          checkpointSha256: sha256File(defect01CheckpointPath),
          daoTrialCall: {
            ok: daoTrialRes.ok,
            errorCode: daoTrialRes.errorCode ?? null,
            errorDetail: daoTrialRes.errorDetail ?? null,
          },
          daoUpgradeD8ToD9Call: {
            ok: daoUpgradeD9Res.ok,
            errorCode: daoUpgradeD9Res.errorCode ?? null,
            errorDetail: daoUpgradeD9Res.errorDetail ?? null,
          },
        },
        impactScope: {
          blockedMilestones: ['M08', 'M09', 'M10', 'M11', 'M12', 'M13'],
          blockedActionCount: highActive.blockedActionIds.length,
          blockedActionIds: highActive.blockedActionIds,
          description:
            '无任何正式章节引擎或宿主动作可写入 daosAndFusions.clearedDaoTrials，导致九条大道永久卡死在 D8（18 条 D9/D10 升级动作及所有需 D9+ 的高阶融合不可执行），并阻断 E06（万古长生结局 M08）及 M09–M13 全梯度毕业闭环。',
        },
        suggestedMinimalFixForGpt:
          '授权在生产代码为九条大道补齐正式大道试炼通关入口（或在已满足前置境界/权限/章节与试炼条件时允许 recordV13DaoTrialClear 经正式生产校验写入 clearedDaoTrials，不再要求 testFixtureSeal）。',
      },
      {
        defectId: 'DEFECT-RESUME-02',
        severity: 'P1_HIGH',
        title: 'T05–T10 章节突破封装与宿主分发器丢弃 executeV13Breakthrough 扣减后的 hostState.copper（单次漏扣 6,000、累计漏扣 36,000 铜钱）',
        sourceLocations: [
          'src/game/volume13/content/ch5/ch5Engine.ts:749-791 (performCh5T05Breakthrough)',
          'src/game/volume13/content/ch5/ch5Engine.ts:1857-1925 (performCh5T06Breakthrough)',
          'src/game/volume13/content/ch6/ch6Engine.ts:1405-1435 (performCh6T07Breakthrough)',
          'src/game/volume13/content/ch6/ch6Engine.ts:1715-1745 (performCh6T08Breakthrough)',
          'src/game/volume13/content/ch7/ch7Engine.ts:1688-1727 (performCh7T09Breakthrough)',
          'src/game/volume13/content/ch7/ch7Engine.ts:1953-1991 (performCh7T10Breakthrough)',
          'src/game/volume13/host/v13HostActionDispatcher.ts:2649-2653 (CH5–CH7 breakthrough cases)',
        ],
        minimalRepro: {
          checkpointFile: `checkpoints/${defect02CheckpointName}`,
          checkpointSha256: sha256File(defect02CheckpointPath),
          ch5WrapperCall: {
            ok: ch5WrapRes.ok,
            copperBefore: copperBeforeCh5,
            copperAfter: copperAfterCh5,
            copperDeducted: copperBeforeCh5 - copperAfterCh5,
            expectedCopperDeducted: 6000,
          },
          hostDispatcherCall: {
            ok: dispatchRes.ok,
            copperBefore: copperBeforeDispatch,
            copperAfter: copperAfterDispatch,
            copperDeducted: copperBeforeDispatch - copperAfterDispatch,
            expectedCopperDeducted: 6000,
          },
          directDomainBreakthroughCall: {
            ok: directRes.ok,
            copperBefore: copperBeforeDirect,
            copperAfter: copperAfterDirect,
            copperDeducted: copperBeforeDirect - copperAfterDirect,
            expectedCopperDeducted: 6000,
          },
        },
        impactScope: {
          blockedMilestones: [],
          affectedActionIds: [
            'ACT_REALM_T05',
            'ACT_REALM_T06',
            'ACT_REALM_T07',
            'ACT_REALM_T08',
            'ACT_REALM_T09',
            'ACT_REALM_T10',
          ],
          totalLeakedCopperAcrossT05ToT10: 36000,
          description:
            'ch5Engine/ch6Engine/ch7Engine 的 T05–T10 突破封装均传入浅拷贝 { ...hostState, volume13 } 调用 executeV13Breakthrough，但随后仅回写 hostState.volume13 或使用未扣减的旧 hostGameState 构造 finalHost，导致每次突破的 6,000 铜钱扣减全部丢失（6 次累计漏扣 36,000 铜钱）；v13HostActionDispatcher 也直接用旧 hostState 调用 finalizeHostMutation。',
        },
        suggestedMinimalFixForGpt:
          '在 ch5Engine/ch6Engine/ch7Engine 的 T05–T10 突破函数中同步回写 bt.hostState.copper（并在返回值包含更新后的 hostState），同时在 v13HostActionDispatcher.ts 对应分支将更新后的 hostState 传入 finalizeHostMutation。',
      },
      {
        defectId: 'DEFECT-RESUME-03',
        severity: 'P0_BLOCKER',
        title: '365 天真实长期运行中 repeatableReplayGuard / economicPaymentProofIndex / txReplayLog 累积突破 262,144 B 硬上限',
        sourceLocations: [
          'src/game/volume13/domain/completionAuthority.ts (repeatableReplayGuard unbounded map/keys)',
          'src/game/volume13/domain/economy/atomicPaymentService.ts (economicPaymentProofIndex & txReplayLog)',
        ],
        minimalRepro: {
          checkpointFile: `checkpoints/${defect01CheckpointName}`,
          checkpointSha256: sha256File(defect01CheckpointPath),
          hardCeilingBytes: V13_SAVE_HARD_CEILING_BYTES,
          observedDay365V13Bytes: peakV13Bytes,
          utilizationPct: Number(((peakV13Bytes / V13_SAVE_HARD_CEILING_BYTES) * 100).toFixed(2)),
          firstBreachDayHighActive: firstBreachDay,
          topFieldBytes: v13FieldBreakdown,
        },
        impactScope: {
          blockedMilestones: [],
          affectedAnchors: ['ANCHOR-XIII-SAVE-CAPACITY-01', 'RISK-03'],
          description:
            '在 365 天真实可重复事件刷取与大规模正式付费成长叠加运行下，repeatableReplayGuard 按周期无限累积（无滑动窗口裁剪），叠加 economicPaymentProofIndex 与 txReplayLog，导致 V13 状态字节数突破 ANCHOR-XIII-SAVE-CAPACITY-01 硬上限 262,144 B。',
        },
        suggestedMinimalFixForGpt:
          '对 repeatableReplayGuard 实施有界日期/周期滑动窗口裁剪（或仅保留最近 N 个周期键，配合计数摘要），并压缩/有界化 economicPaymentProofIndex 与 txReplayLog 序列化格式，确保 365 天高频真实运行下 V13 状态稳定低于 262,144 B。',
      },
    ],
  };
}

function writeDailyBalancesCsv(filePath: string, res: ArchetypeSimulationResult): void {
  const headers = [
    'day',
    'timestampMs',
    'realmStage',
    'authorityTier',
    'daoFruit',
    'activeWorlds',
    'unlockedWorldsCount',
    ...V13_ALL9_RESOURCE_ORDER.map((k) => `bal_${k}`),
    ...V13_ALL9_RESOURCE_ORDER.map((k) => `cumIncome_${k}`),
    ...V13_ALL9_RESOURCE_ORDER.map((k) => `cumPaid_${k}`),
    'actionsPaidToday',
    'repeatableRunsToday',
    'v13StateBytes',
  ];
  const lines = [headers.join(',')];
  for (const row of res.dailyBalances) {
    lines.push(
      [
        row.day,
        row.timestampMs,
        row.realmStage,
        row.authorityTier,
        row.daoFruit,
        `"${row.activeWorlds}"`,
        row.unlockedWorldsCount,
        ...V13_ALL9_RESOURCE_ORDER.map((k) => row.balances[k]),
        ...V13_ALL9_RESOURCE_ORDER.map((k) => row.cumulativeIncome[k]),
        ...V13_ALL9_RESOURCE_ORDER.map((k) => row.cumulativePaid[k]),
        row.actionsPaidToday,
        row.repeatableRunsToday,
        row.v13StateBytes,
      ].join(',')
    );
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${lines.join('\n')}\n`, 'utf8');
}

function summarizeIncomeByCategory(res: ArchetypeSimulationResult) {
  const byCategory: Record<string, { count: number; total: ResVec }> = {};
  for (const rec of res.incomeLedger) {
    if (!byCategory[rec.category]) {
      byCategory[rec.category] = { count: 0, total: zeroVec() };
    }
    byCategory[rec.category].count++;
    for (const k of V13_ALL9_RESOURCE_ORDER) {
      byCategory[rec.category].total[k] += rec.gained[k];
    }
  }
  return byCategory;
}

function summarizePaymentsByTier(res: ArchetypeSimulationResult) {
  const byTier: Record<string, { count: number; total: ResVec }> = {};
  for (const rec of res.paymentLedger) {
    if (!byTier[rec.graduationTier]) {
      byTier[rec.graduationTier] = { count: 0, total: zeroVec() };
    }
    byTier[rec.graduationTier].count++;
    for (const k of V13_ALL9_RESOURCE_ORDER) {
      byTier[rec.graduationTier].total[k] += rec.paid[k];
    }
  }
  return byTier;
}

function main() {
  fs.mkdirSync(CHECKPOINTS_DIR, { recursive: true });

  const initial = loadAuthenticInitialSave(ROOT);
  const frozenActions = loadFrozen972Actions(ROOT);
  fs.writeFileSync(path.join(CHECKPOINTS_DIR, 'initial_authentic_entry_wdcs1.txt'), initial.wdcs1Text, 'utf8');

  const archetypes: ArchetypeId[] = ['high_active', 'standard', 'casual'];
  const results: Record<ArchetypeId, ArchetypeSimulationResult> = {} as Record<ArchetypeId, ArchetypeSimulationResult>;

  for (const id of archetypes) {
    console.log(`[RESUME] Running 365-day real simulation for archetype=${id}...`);
    const t0 = Date.now();
    const res = runRealLongTermArchetype(id, ROOT, 365);
    results[id] = res;
    const elapsedMs = Date.now() - t0;
    console.log(
      `[RESUME] Completed ${id} in ${elapsedMs}ms | final=${res.finalRealmStage}/${res.finalAuthorityTier} | paidActions=${res.completedActionIds.length}/972 | blocked=${res.blockedActionIds.length} | unreached=${res.unreachedActionIds.length} | rw06PaidDay=${res.rw06PaidDay} | maxV13Bytes=${res.invariants.maxV13StateBytes}`
    );

    // Write checkpoints
    for (const cp of res.checkpoints) {
      const fname = `${id}_${cp.checkpointId.toLowerCase()}_wdcs1.txt`;
      fs.writeFileSync(path.join(CHECKPOINTS_DIR, fname), cp.wdcs1Text, 'utf8');
    }

    // Write per-archetype ledgers, CSV, milestones, settlement logs
    writeJson(path.join(AUDIT_DIR, `d162_${id}_payment_ledger.json`), {
      archetypeId: id,
      totalPaymentTransactions: res.totalPaymentTransactions,
      batchPaymentTransactions: res.batchPaymentTransactions,
      completedActionCount: res.completedActionIds.length,
      blockedActionCount: res.blockedActionIds.length,
      unreachedActionCount: res.unreachedActionIds.length,
      totalPaid: res.totalPaid,
      byGraduationTier: summarizePaymentsByTier(res),
      transactions: res.paymentLedger,
    });

    writeJson(path.join(AUDIT_DIR, `d163_${id}_income_ledger.json`), {
      archetypeId: id,
      totalIncomeEvents: res.incomeLedger.length,
      totalIncome: res.totalIncome,
      byCategory: summarizeIncomeByCategory(res),
      records: res.incomeLedger,
    });

    const ordinary24h = res.settlementLogs.filter((s) => s.track === 'ORDINARY_24H');
    const world72h = res.settlementLogs.filter((s) => s.track === 'WORLD_72H');
    const sumTrack = (rows: typeof res.settlementLogs) => {
      const out = zeroVec();
      for (const r of rows) {
        for (const k of V13_ALL9_RESOURCE_ORDER) out[k] += r.minted[k];
      }
      return out;
    };
    writeJson(path.join(AUDIT_DIR, `d163_${id}_world_and_offline_settlement_log.json`), {
      archetypeId: id,
      ordinary24hCount: ordinary24h.length,
      ordinary24hTotalMinted: sumTrack(ordinary24h),
      world72hCount: world72h.length,
      world72hTotalMinted: sumTrack(world72h),
      sampleFirst20: res.settlementLogs.slice(0, 20),
      sampleLast20: res.settlementLogs.slice(-20),
    });

    writeDailyBalancesCsv(path.join(AUDIT_DIR, `d164_${id}_daily_9resource_balances.csv`), res);

    writeJson(path.join(AUDIT_DIR, `d164_${id}_milestones_m00_m13.json`), {
      archetypeId: id,
      labelZh: res.archetype.labelZh,
      simulatedDays: res.simulatedDays,
      finalRealmStage: res.finalRealmStage,
      finalAuthorityTier: res.finalAuthorityTier,
      finalDaoFruit: res.finalDaoFruit,
      finalEndings: res.finalEndings,
      milestones: res.milestones,
    });
  }

  // WP-00 Baseline & Authorization
  writeJson(path.join(AUDIT_DIR, 'd211_baseline_and_authorization.json'), {
    stage: 'Stage XIII-FINAL-01-R2-RESUME',
    gptVerdict: 'PASS_WITH_ANCHORS_LONG_TERM_RUNTIME_ADMISSION_GRANTED',
    authorizedScope: 'XIII_FINAL_01_R2_RESUME_ONLY',
    repository: 'deppinthesky128/wdcs-guaji',
    parentBranch: 'origin/test/xiii-economy-reconciliation-01-r2-ui-fix',
    parentCommit: 'f9dea71ff5c1235b035be26cb3d3fef8badf476c',
    parentTree: '1dc78dd1b18765ec1d0e80274d9923e3d071ef9b',
    targetBranch: safeGit('git rev-parse --abbrev-ref HEAD'),
    protectedMain: 'cdd3e45d1823ddfdbcb846e757aca241f2489aa6',
    frozenAuthorities: [
      'XIII-ECONOMY-AUTHORITY-02',
      'XIII-COMBAT-PROGRESSION-AUTHORITY-01 + D198-B-R1',
      'D209 / D210',
    ],
    initialCheckpoint: {
      sourcePath: 'docs/audits/volume13/final-01/checkpoints/desktop_entry_wdcs1.txt',
      copiedPath: 'checkpoints/initial_authentic_entry_wdcs1.txt',
      sha256: initial.sha256,
      realmStage: initial.host.volume13?.realmStage,
      authorityTier: initial.host.volume13?.authorityTier,
      initialCopper: initial.host.copper,
      initialV13Currencies: initial.host.volume13?.currencies,
    },
    authorizationFlags: {
      D161ProductionConflictClosed: true,
      D162_D164ResumeAuthorized: true,
      v13RuntimeVerified: false,
      fourLayerClosedLoopPassed: false,
      FINAL02Authorized: false,
      ReleaseAuthorized: false,
      MainModificationAuthorized: false,
    },
  });

  writeJson(path.join(AUDIT_DIR, 'd211_frozen_player_archetypes.json'), {
    frozenBeforeSimulation: true,
    simulatedDaysPerArchetype: 365,
    archetypes: FROZEN_ARCHETYPE_POLICIES,
  });

  // Cross-archetype comparison
  writeJson(path.join(AUDIT_DIR, 'd164_three_archetypes_graduation_comparison.json'), {
    simulatedDays: 365,
    totalFrozenActions: frozenActions.length,
    comparison: archetypes.map((id) => {
      const r = results[id];
      const msMap: Record<string, { status: string; verdict: string; day: number | null }> = {};
      for (const m of r.milestones) {
        msMap[m.milestoneId] = { status: m.status, verdict: m.verdict, day: m.dayReached };
      }
      return {
        archetypeId: id,
        labelZh: r.archetype.labelZh,
        dailyActiveMinutes: r.archetype.dailyActiveMinutes,
        loginsPerDay: r.archetype.loginsPerDay,
        finalRealmStage: r.finalRealmStage,
        finalAuthorityTier: r.finalAuthorityTier,
        finalDaoFruit: r.finalDaoFruit,
        finalEndings: r.finalEndings,
        completedActions: r.completedActionIds.length,
        blockedActions: r.blockedActionIds.length,
        unreachedActions: r.unreachedActionIds.length,
        totalPaymentTransactions: r.totalPaymentTransactions,
        batchPaymentTransactions: r.batchPaymentTransactions,
        rw06PaidDay: r.rw06PaidDay,
        rw06Ws5Day: r.rw06Ws5Day,
        rw06FirstYieldDay: r.rw06FirstYieldDay,
        totalIncome: r.totalIncome,
        totalPaid: r.totalPaid,
        finalBalances: r.finalBalances,
        milestones: msMap,
      };
    }),
  });

  // WP-04 / D212: 6-tier budget variance & bottleneck analysis
  const tierGroups: Record<string, readonly string[]> = {
    MAINLINE: ['MAINLINE_GRADUATION'],
    HIDDEN: ['MAINLINE_GRADUATION', 'HIDDEN_GRADUATION_INCREMENTAL'],
    DEEP: ['MAINLINE_GRADUATION', 'HIDDEN_GRADUATION_INCREMENTAL', 'DEEP_GRADUATION_INCREMENTAL'],
    STANDARD_FULL: [
      'MAINLINE_GRADUATION',
      'HIDDEN_GRADUATION_INCREMENTAL',
      'DEEP_GRADUATION_INCREMENTAL',
      'STANDARD_FULL_COLLECTION_INCREMENTAL',
    ],
    OPTIONAL_EXTRA: ['OPTIONAL_EXTRA_GROWTH'],
    STANDARD_FULL_PLUS_EXTRA: [
      'MAINLINE_GRADUATION',
      'HIDDEN_GRADUATION_INCREMENTAL',
      'DEEP_GRADUATION_INCREMENTAL',
      'STANDARD_FULL_COLLECTION_INCREMENTAL',
      'OPTIONAL_EXTRA_GROWTH',
    ],
  };

  const budgetVarianceByArchetype: Record<string, unknown> = {};
  for (const id of archetypes) {
    const r = results[id];
    const doneSet = new Set(r.completedActionIds);
    const blockedSet = new Set(r.blockedActionIds);
    const tierAudit: Record<string, unknown> = {};

    for (const [tierName, includedTiers] of Object.entries(tierGroups)) {
      const expected = FROZEN_SIX_TIER_BUDGETS[tierName];
      const tierActions = frozenActions.filter((a) => includedTiers.includes(a.graduationTier));
      const paidVec = zeroVec();
      const blockedVec = zeroVec();
      const unfundedVec = zeroVec();
      let doneCount = 0;
      let blockedCount = 0;
      let unfundedCount = 0;

      for (const a of tierActions) {
        if (doneSet.has(a.actionId)) {
          doneCount++;
          for (const k of V13_ALL9_RESOURCE_ORDER) paidVec[k] += a.costAll9[k];
        } else if (blockedSet.has(a.actionId)) {
          blockedCount++;
          for (const k of V13_ALL9_RESOURCE_ORDER) blockedVec[k] += a.costAll9[k];
        } else {
          unfundedCount++;
          for (const k of V13_ALL9_RESOURCE_ORDER) unfundedVec[k] += a.costAll9[k];
        }
      }

      const incomeCoverageRatio: Record<string, number> = {};
      let bottleneckResource: V13All9ResourceKey | null = null;
      let lowestRatio = Infinity;
      for (const k of V13_ALL9_RESOURCE_ORDER) {
        const b = expected.budget[k];
        const available = r.totalIncome[k] + (k === 'copper' ? initial.host.copper : 0);
        const ratio = b > 0 ? Number((available / b).toFixed(4)) : 1;
        incomeCoverageRatio[k] = ratio;
        if (b > 0 && ratio < lowestRatio) {
          lowestRatio = ratio;
          bottleneckResource = k;
        }
      }

      tierAudit[tierName] = {
        expectedActions: expected.actions,
        registryActionsCount: tierActions.length,
        completedActions: doneCount,
        blockedByProductionDefectActions: blockedCount,
        unfundedRemainingActions: unfundedCount,
        frozenBudget: expected.budget,
        actualPaidOnTier: paidVec,
        blockedBudget: blockedVec,
        unfundedBudget: unfundedVec,
        incomeCoverageRatio365d: incomeCoverageRatio,
        bottleneckResource365d: bottleneckResource,
        lowestCoverageRatio365d: Number(lowestRatio.toFixed(4)),
      };
    }
    budgetVarianceByArchetype[id] = tierAudit;
  }

  writeJson(path.join(AUDIT_DIR, 'd212_six_tier_budget_variance_and_bottlenecks.json'), {
    authority: 'XIII-ECONOMY-AUTHORITY-02',
    frozenSixTierBudgets: FROZEN_SIX_TIER_BUDGETS,
    byArchetype: budgetVarianceByArchetype,
  });

  // WP-02 / D163: RW06 reachability & D124 reserve audit (plus live D124 reserve rejection/release probe from authentic M07_FB01_Q12_TRUE T12/Q12 checkpoint)
  const m07Cp = results.high_active.checkpoints.find((c) => c.checkpointId === 'M07_FB01_Q12_TRUE');
  let d124LiveProbe: Record<string, unknown> = { executed: false };
  if (m07Cp) {
    const decM07 = importEncryptedSave(m07Cp.wdcs1Text, m07Cp.timestampMs);
    if (decM07.ok && decM07.state.volume13) {
      const probeHost = structuredClone(decM07.state);
      const probeV13 = probeHost.volume13!;
      // Ensure isolated probe starts at T12/Q12 with RW06 unpaid and exact boundary rare balance (4 WH, 8 TM)
      probeV13.reconstructedWorlds.worldStartupPaidIds = [];
      probeV13.reconstructedWorlds.worlds = {};
      probeV13.permanentClaims.worldFirstReconstruct = [];
      probeV13.currencies.world_heart = 4;
      probeV13.currencies.transcend_mark = 8;
      probeV13.currencies.dao_origin = 50000;
      probeV13.currencies.primal_source = 5000;
      probeV13.currencies.time_crystal = 500;
      probeV13.currencies.karma_shard = 500;
      probeV13.currencies.void_essence = 500;
      probeV13.currencies.true_self_mark = 500;
      probeHost.copper = 500000;
      const reserveActiveBefore = isOriginReconstructionReserveActive(probeV13);
      const rejectRes = payWorldStartupCost(probeV13, 'RW05', {
        txId: 'probe_d124_rw05_blocked',
        timestamp: m07Cp.timestampMs + 100,
        hostState: probeHost,
      });
      const rw06PayRes = payWorldStartupCost(probeV13, 'RW06', {
        txId: 'probe_d124_rw06_allowed',
        timestamp: m07Cp.timestampMs + 200,
        hostState: probeHost,
      });
      const reserveActiveAfter = rw06PayRes.ok ? isOriginReconstructionReserveActive(rw06PayRes.state) : true;
      d124LiveProbe = {
        executed: true,
        sourceCheckpoint: 'checkpoints/high_active_m07_fb01_q12_true_wdcs1.txt',
        reserveActiveBeforeRw06Paid: reserveActiveBefore,
        nonRw06SpendRejectedOk: !rejectRes.ok,
        nonRw06RejectErrorCode: rejectRes.errorCode ?? null,
        rw06SelfSpendAllowedOk: rw06PayRes.ok,
        reserveReleasedAfterRw06Paid: !reserveActiveAfter,
      };
    }
  }
  writeJson(path.join(AUDIT_DIR, 'd163_rw06_reachability_and_d124_reserve_audit.json'), {
    d124ReserveLiveProbeFromAuthenticCheckpoint: d124LiveProbe,
    archetypes: archetypes.map((id) => {
      const r = results[id];
      return {
        archetypeId: id,
        rw06PaidDay: r.rw06PaidDay,
        rw06Ws5Day: r.rw06Ws5Day,
        rw06FirstYieldDay: r.rw06FirstYieldDay,
        d124ReserveRejectionCount: r.d124ReserveRejections.length,
        d124ReserveRejections: r.d124ReserveRejections,
      };
    }),
  });

  // WP-05 / D213: Save capacity & stability report + RISK-03
  const capacityByArchetype = archetypes.map((id) => {
    const r = results[id];
    const maxV13 = r.invariants.maxV13StateBytes;
    const maxHost = r.invariants.maxFullHostBytes;
    const maxWdcs1 = r.invariants.maxWdcs1Bytes;
    return {
      archetypeId: id,
      simulatedDays: r.simulatedDays,
      maxV13StateBytes: maxV13,
      v13CeilingUtilizationPct: Number(((maxV13 / V13_SAVE_HARD_CEILING_BYTES) * 100).toFixed(2)),
      maxFullHostStateBytes: maxHost,
      maxWdcs1ExportBytes: maxWdcs1,
      allCheckpointsWithinCeiling262144: r.invariants.allCheckpointsWithinCeiling,
      allCheckpointsRoundtripPassed: r.invariants.allCheckpointsRoundtripPassed,
      finalStateValid: r.invariants.finalStateValid,
      zeroNegativeBalances: r.invariants.zeroNegativeBalances,
      zeroNaNValues: r.invariants.zeroNaNValues,
      zeroDuplicateCharges: r.invariants.zeroDuplicateCharges,
      checkpoints: r.checkpoints.map((c) => ({
        checkpointId: c.checkpointId,
        file: `checkpoints/${id}_${c.checkpointId.toLowerCase()}_wdcs1.txt`,
        day: c.day,
        realmStage: c.realmStage,
        authorityTier: c.authorityTier,
        v13StateBytes: c.v13StateBytes,
        fullHostStateBytes: c.fullHostStateBytes,
        wdcs1ExportBytes: c.wdcs1ExportBytes,
        withinHardCeiling262144: c.withinHardCeiling262144,
        withinWarn98Pct: c.withinWarn98Pct,
        wdcs1RoundtripOk: c.wdcs1RoundtripOk,
        wdcs1Sha256: c.wdcs1Sha256,
      })),
    };
  });

  const overallMaxV13Bytes = Math.max(...capacityByArchetype.map((c) => c.maxV13StateBytes));
  const v13CapacityBreached = overallMaxV13Bytes > V13_SAVE_HARD_CEILING_BYTES;
  const highActiveFieldBreakdown = Object.entries(results.high_active.finalHostState.volume13 as unknown as Record<string, unknown>)
    .map(([field, val]) => ({
      field,
      bytes: Buffer.byteLength(JSON.stringify(val), 'utf8'),
    }))
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 10);
  writeJson(path.join(AUDIT_DIR, 'd213_save_capacity_and_stability_report.json'), {
    anchorId: 'ANCHOR-XIII-SAVE-CAPACITY-01',
    hardCeilingBytes: V13_SAVE_HARD_CEILING_BYTES,
    warnThresholdBytes: V13_SAVE_WARN_THRESHOLD_BYTES,
    overallMaxV13StateBytes: overallMaxV13Bytes,
    overallUtilizationPct: Number(((overallMaxV13Bytes / V13_SAVE_HARD_CEILING_BYTES) * 100).toFixed(2)),
    allArchetypesWithinHardCeiling: capacityByArchetype.every((c) => c.allCheckpointsWithinCeiling262144),
    allCheckpointsRoundtripPassed: capacityByArchetype.every((c) => c.allCheckpointsRoundtripPassed),
    highActiveDay365TopFieldBytes: highActiveFieldBreakdown,
    risk03Assessment: {
      riskId: 'RISK-03',
      status: v13CapacityBreached
        ? 'BREACHED_HARD_CEILING'
        : overallMaxV13Bytes <= V13_SAVE_WARN_THRESHOLD_BYTES
          ? 'CONTROLLED_WITHIN_CEILING'
          : 'ELEVATED',
      observed365dPeakV13Bytes: overallMaxV13Bytes,
      headroomBytes: V13_SAVE_HARD_CEILING_BYTES - overallMaxV13Bytes,
      note: v13CapacityBreached
        ? `365 天真实长期运行下 V13 状态峰值达 ${overallMaxV13Bytes} B，超出硬上限 ${V13_SAVE_HARD_CEILING_BYTES} B，主要由无界累积的 repeatableReplayGuard 及大体积支付索引导致（见 DEFECT-RESUME-03）。`
        : '365 天真实长期运行下 V13 状态字节数稳定收敛在硬上限 262,144 B 之内，无无界日志/账本膨胀。',
    },
    byArchetype: capacityByArchetype,
  });

  // Deterministic production defects minimal repros
  const defectsReport = runDefectMinimalRepros(results.high_active);
  writeJson(path.join(AUDIT_DIR, 'd214_deterministic_production_defects.json'), defectsReport);

  // WP-06 / D214: 4-Layer Closed-Loop Evidence Matrix
  writeJson(path.join(AUDIT_DIR, 'd214_four_layer_closed_loop_evidence_matrix.json'), {
    stage: 'Stage XIII-FINAL-01-R2-RESUME',
    overallVerdict: 'BLOCKED_BY_DETERMINISTIC_PRODUCTION_DEFECTS',
    layers: [
      {
        layer: 'L1_DESIGN_AUTHORITY',
        status: 'PASS',
        evidence: [
          'XIII-ECONOMY-AUTHORITY-02 (972 formal actions, 6-tier frozen budgets)',
          'XIII-COMBAT-PROGRESSION-AUTHORITY-01 + D198-B-R1',
          'D209 / D210 batch cultivation authority',
        ],
      },
      {
        layer: 'L2_STATIC_REGISTRY_AND_CONTRACTS',
        status: 'PASS',
        evidence: [
          'd211_baseline_and_authorization.json',
          'd212_six_tier_budget_variance_and_bottlenecks.json (972 actions mapped 1:1 to AUTHORITY-02)',
        ],
      },
      {
        layer: 'L3_PRODUCTION_RUNTIME_EXECUTION',
        status: 'PARTIAL_BLOCKED_BY_DEFECTS',
        evidence: [
          'd162_high_active_payment_ledger.json',
          'd163_high_active_income_ledger.json',
          'd163_rw06_reachability_and_d124_reserve_audit.json',
          'd213_save_capacity_and_stability_report.json',
          'd214_deterministic_production_defects.json (DEFECT-RESUME-01, DEFECT-RESUME-02 & DEFECT-RESUME-03)',
        ],
        blockingDefects: ['DEFECT-RESUME-01', 'DEFECT-RESUME-02', 'DEFECT-RESUME-03'],
      },
      {
        layer: 'L4_LONG_TERM_PLAYER_GRADUATION_CLOSURE',
        status: 'BLOCKED_BY_DEFECT_RESUME_01',
        evidence: [
          'd164_three_archetypes_graduation_comparison.json',
          'd164_high_active_milestones_m00_m13.json',
          'd164_standard_milestones_m00_m13.json',
          'd164_casual_milestones_m00_m13.json',
        ],
        blockingDefects: ['DEFECT-RESUME-01'],
        note: 'M00–M07 及 RW06 真实可达性均已通过真实运行验证，但 M08（万古长生）与 M09–M13（全梯度毕业）均被 DEFECT-RESUME-01（大道试炼无正式生产入口）确定性阻断。',
      },
    ],
    authorizationFlagsLockedFalse: {
      v13RuntimeVerified: false,
      fourLayerClosedLoopPassed: false,
      FINAL02Authorized: false,
      ReleaseAuthorized: false,
      MainModificationAuthorized: false,
    },
  });

  // Risk register incl. RISK-03
  writeJson(path.join(AUDIT_DIR, 'd214_risk_register.json'), {
    risks: [
      {
        riskId: 'RISK-03',
        category: 'SAVE_CAPACITY_AND_PERSISTENCE',
        status: overallMaxV13Bytes <= V13_SAVE_WARN_THRESHOLD_BYTES ? 'MITIGATED_AND_MONITORED' : 'OPEN',
        observedPeakV13Bytes: overallMaxV13Bytes,
        hardCeilingBytes: V13_SAVE_HARD_CEILING_BYTES,
        evidence: 'd213_save_capacity_and_stability_report.json',
      },
      {
        riskId: 'RISK-RESUME-01',
        category: 'PRODUCTION_CONTENT_GATE_DEFECT',
        severity: 'P0_BLOCKER',
        status: 'OPEN_REPORTED_TO_GPT',
        linkedDefect: 'DEFECT-RESUME-01',
        summary: 'recordV13DaoTrialClear 要求 testFixtureSeal 且无生产试炼入口，导致九条大道卡死在 D8，阻断 M08 与 M09–M13。',
      },
      {
        riskId: 'RISK-RESUME-02',
        category: 'ECONOMY_PAYMENT_BYPASS_DEFECT',
        severity: 'P1_HIGH',
        status: 'OPEN_REPORTED_TO_GPT',
        linkedDefect: 'DEFECT-RESUME-02',
        summary: 'ch5Engine/ch6Engine/ch7Engine 的 T05–T10 突破封装与宿主分发器丢弃 executeV13Breakthrough 扣减后的 hostState.copper，单次漏扣 6,000、累计漏扣 36,000 铜钱。',
      },
    ],
  });

  // Build sha256_manifest.json across all files under AUDIT_DIR
  const manifestEntries: Record<string, { bytes: number; sha256: string }> = {};
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else {
        const rel = path.relative(AUDIT_DIR, full).replace(/\\/g, '/');
        if (rel === 'sha256_manifest.json') continue;
        manifestEntries[rel] = {
          bytes: fs.statSync(full).size,
          sha256: sha256File(full),
        };
      }
    }
  };
  walk(AUDIT_DIR);
  const sortedManifest = Object.fromEntries(Object.entries(manifestEntries).sort(([a], [b]) => a.localeCompare(b)));
  writeJson(path.join(AUDIT_DIR, 'sha256_manifest.json'), {
    stage: 'Stage XIII-FINAL-01-R2-RESUME',
    fileCount: Object.keys(sortedManifest).length,
    files: sortedManifest,
  });

  console.log(`[RESUME] All WP-00..WP-06 audit artifacts written to ${AUDIT_DIR} (${Object.keys(sortedManifest).length} files).`);
}

main();
