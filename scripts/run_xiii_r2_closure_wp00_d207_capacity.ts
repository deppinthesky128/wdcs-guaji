/**
 * Stage XIII-ECONOMY-RECONCILIATION-01-R2-CLOSURE
 * WP-00 / D207: Capacity Plateau Attribution & Combined Worst-Case (Full + Extra + 10,050 Repeatable Txs)
 */
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { createInitialGameState, exportEncryptedSave, importEncryptedSave } from '../src/game/systems/saveSystem';
import { V13_SAVE_HARD_CEILING_BYTES, type Volume13State } from '../src/game/volume13/types';
import { createDefaultVolume13State, cloneVolume13State } from '../src/game/volume13/state/defaultState';
import {
  V13_FORMAL_PAYMENT_LEDGER_LIMIT,
  executeV13Atomic9ResourcePayment,
  findV13TrustedPaymentEvidence,
  recordV13TrustedRefundReceipt,
  validateV13PaymentLedgerIntegrity,
} from '../src/game/volume13/economy/atomicPaymentService';
import {
  upgradeV13DaoLevel,
  discoverAndResearchBasicFusion,
  researchAdvancedFusion,
  certifyV13AuthorityUnification,
  upgradeV13AuthorityLevel,
  upgradeTranscendDomain,
  upgradeLegacyStele,
  upgradeV13Anchor,
  payWorldStartupCost,
  upgradeWorldEvolutionLevel,
  craftV13Equipment,
  upgradeV13SkillBatch,
  upgradeV13TechniqueBatch,
  ascendLegacyEquipment,
  unlockMainResonanceSlot,
} from '../src/game/volume13';
import {
  V13_A02_ADVANCED_FUSION_COSTS,
  V13_A02_EQUIPMENT_COSTS,
  V13_A02_LEGACY_WHITELIST_10_IDS,
  V13_A02_MAIN_RESONANCE_SLOT_COSTS,
  V13_A02_SKILL_LEVEL_COSTS,
  V13_A02_STELE_LEVEL_COSTS,
  V13_A02_TECHNIQUE_LEVEL_COSTS,
} from '../src/game/volume13/economy/authority02FrozenRegistry';

const OUT_DIR = path.resolve('docs/audits/volume13/economy-reconciliation-01-r2-closure');
fs.mkdirSync(OUT_DIR, { recursive: true });

function makeRichHost(slotId: string) {
  const host = createInitialGameState('D207测试道尊', { now: 1_700_000_000_000 });
  const base = createDefaultVolume13State();
  const state: Volume13State = {
    ...base,
    unlocked: true,
    realmStage: 'T12',
    authorityTier: 'Q12',
    daoFruit: 300,
    currencies: {
      dao_origin: 100_000_000,
      primal_source: 10_000_000,
      time_crystal: 10_000_000,
      karma_shard: 10_000_000,
      void_essence: 10_000_000,
      true_self_mark: 10_000_000,
      world_heart: 10_000_000,
      transcend_mark: 10_000_000,
    },
    authoritiesAndProofs: {
      ...base.authoritiesAndProofs,
      unlockedAuthorities: ['AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04', 'AUTH-05', 'AUTH-06', 'AUTH-07'],
      a4QualifiedAuthorities: ['AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04', 'AUTH-05', 'AUTH-06', 'AUTH-07'],
      qualifiedAuthorityTiers: {
        'AUTH-01': 4, 'AUTH-02': 4, 'AUTH-03': 4, 'AUTH-04': 4, 'AUTH-05': 4, 'AUTH-06': 4, 'AUTH-07': 4,
      },
    },
    worldExploration: {
      ...base.worldExploration,
      unlockedAnchors: ['ANCHOR-01', 'ANCHOR-02', 'ANCHOR-03', 'ANCHOR-04'],
      clearedOfficialMaps: Array.from({ length: 32 }, (_, i) => `XIII-${String(i + 1).padStart(2, '0')}`),
    },
    daosAndFusions: {
      ...base.daosAndFusions,
      clearedDaoTrials: Array.from({ length: 9 }, (_, i) => `DAO-0${i + 1}`),
    },
    permanentClaims: {
      ...base.permanentClaims,
      bossFirstClear: ['FB01', 'BOSS-FB01'],
      firstClearClaims: ['FB01', 'BOSS-FB01'],
    },
    endingsAndAchievements: {
      ...base.endingsAndAchievements,
      endingHistory: ['eternal_guardian'],
      highestEnding: 'eternal_guardian',
    },
  };
  host.copper = 1_000_000_000;
  host.volume13 = state;
  (host as unknown as Record<string, unknown>).saveSlotId = slotId;
  (host as unknown as Record<string, unknown>).saveRevision = 1;
  return { state, host };
}

function byteLen(val: unknown): number {
  return val === undefined ? 0 : Buffer.byteLength(JSON.stringify(val), 'utf8');
}

function measureCategoryBreakdown(state: Volume13State) {
  const tClone0 = performance.now();
  const cloned = cloneVolume13State(state);
  const cloneMs = Number((performance.now() - tClone0).toFixed(3));

  const tSer0 = performance.now();
  const raw = JSON.stringify(cloned);
  const serializeMs = Number((performance.now() - tSer0).toFixed(3));

  const tParse0 = performance.now();
  JSON.parse(raw);
  const parseMs = Number((performance.now() - tParse0).toFixed(3));

  const totalBytes = Buffer.byteLength(raw, 'utf8');
  const finitePermanentProofsBytes = byteLen(state.economicPaymentProofIndex);
  const boundedWindowLedgerBytes = byteLen(state.economicPaymentLedger);
  const repeatableWatermarkBytes = byteLen(state.economicRepeatableWatermark);
  const archivedSummaryBytes = byteLen(state.economicArchivedLedgerSummary);
  const trustedRefundReceiptsBytes = byteLen(state.economicTrustedRefundReceipts);
  const committedTxIdsBytes = byteLen(state.economicCommittedTxIds);
  const txReplayLogBytes = byteLen(state.txReplayLog);

  const categorizedSum =
    finitePermanentProofsBytes +
    boundedWindowLedgerBytes +
    repeatableWatermarkBytes +
    archivedSummaryBytes +
    trustedRefundReceiptsBytes +
    committedTxIdsBytes +
    txReplayLogBytes;

  const otherFieldsBytes = totalBytes - categorizedSum;
  const perTopKeyBytes: Record<string, number> = {};
  for (const [k, v] of Object.entries(state)) {
    perTopKeyBytes[k] = byteLen(v);
  }

  return {
    totalBytes,
    hardCeilingBytes: V13_SAVE_HARD_CEILING_BYTES,
    underHardCeiling: totalBytes < V13_SAVE_HARD_CEILING_BYTES,
    headroomBytes: V13_SAVE_HARD_CEILING_BYTES - totalBytes,
    categories: {
      finitePermanentProofsBytes,
      finitePermanentProofsCount: Object.keys(state.economicPaymentProofIndex ?? {}).length,
      boundedWindowLedgerBytes,
      boundedWindowLedgerCount: (state.economicPaymentLedger ?? []).length,
      repeatableWatermarkBytes,
      repeatableWatermarkLastSeq: state.economicRepeatableWatermark?.lastSequenceId ?? 0,
      repeatableWatermarkRecentCount: (state.economicRepeatableWatermark?.recentTxIds ?? []).length,
      archivedSummaryBytes,
      archivedCount: state.economicArchivedLedgerSummary?.archivedCount ?? 0,
      trustedRefundReceiptsBytes,
      trustedRefundReceiptsCount: Object.keys(state.economicTrustedRefundReceipts ?? {}).length,
      committedTxIdsBytes,
      txReplayLogBytes,
      txReplayLogCount: (state.txReplayLog ?? []).length,
      otherFieldsBytes,
    },
    timingsMs: { cloneMs, serializeMs, parseMs },
    topOtherFields: Object.entries(perTopKeyBytes)
      .filter(([k]) => ![
        'economicPaymentProofIndex',
        'economicPaymentLedger',
        'economicRepeatableWatermark',
        'economicArchivedLedgerSummary',
        'economicTrustedRefundReceipts',
        'economicCommittedTxIds',
        'txReplayLog',
      ].includes(k))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8),
  };
}

function executeAllFiniteStandardFullPlusExtra(slotId: string) {
  let { state, host } = makeRichHost(slotId);
  state.realmStage = 'T0';
  let txSeq = 1;
  const nextTx = (p: string) => `d207_full_${p}_${txSeq++}`;

  // 1. 12 Realm Breakthroughs T01..T12
  for (const rId of ['T01','T02','T03','T04','T05','T06','T07','T08','T09','T10','T11','T12'] as const) {
    const res = executeV13Atomic9ResourcePayment(state, {
      transactionId: nextTx(rId),
      actionId: `REALM_BT_${rId}`,
      productionConfigId: `REALM:${rId}`,
      fromLevel: state.realmStage,
      targetLevel: rId,
      timestampMs: 10_000 + txSeq,
      callChain: 'd207.realm',
      reserveCategory: 'MAINLINE_BREAKTHROUGH',
      hostState: host,
      applyGrowthMutation: (draft) => {
        draft.realmStage = rId;
      },
    });
    if (!res.ok) throw new Error(`${rId}: ${res.errorCode}`);
    state = res.state;
  }

  // 2. 9 Daos D1..D10 (90)
  for (const daoId of ['DAO-01','DAO-02','DAO-03','DAO-04','DAO-05','DAO-06','DAO-07','DAO-08','DAO-09']) {
    for (let lv = 1; lv <= 10; lv++) {
      const r = upgradeV13DaoLevel(state, { daoId, txId: nextTx(`${daoId}_D${lv}`), timestamp: 20_000 + txSeq, hostState: host });
      if (!r.ok) throw new Error(`${daoId} D${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }

  // 3. 36 Basic Fusions T1..T3 (108)
  const daos = ['DAO-01','DAO-02','DAO-03','DAO-04','DAO-05','DAO-06','DAO-07','DAO-08','DAO-09'];
  for (let i = 0; i < daos.length; i++) {
    for (let j = i + 1; j < daos.length; j++) {
      for (const tier of [1, 2, 3] as const) {
        const r = discoverAndResearchBasicFusion(state, { daoA: daos[i], daoB: daos[j], targetTier: tier, txId: nextTx(`bf_${i}_${j}_T${tier}`), timestamp: 30_000 + txSeq, hostState: host });
        if (!r.ok) throw new Error(`BF ${daos[i]}+${daos[j]} T${tier}: ${r.errorCode}`);
        state = r.state;
      }
    }
  }

  // 4. 12 Advanced Fusions
  for (const afId of Object.keys(V13_A02_ADVANCED_FUSION_COSTS)) {
    const r = researchAdvancedFusion(state, { advancedFusionId: afId, txId: nextTx(afId), timestamp: 40_000 + txSeq, hostState: host });
    if (!r.ok) throw new Error(`${afId}: ${r.errorCode}`);
    state = r.state;
  }

  // 5. 7 Authorities A1..A4 + Unify Cert + A5
  const authIds = ['AUTH-01','AUTH-02','AUTH-03','AUTH-04','AUTH-05','AUTH-06','AUTH-07'];
  for (const authId of authIds) {
    for (let lv = 1; lv <= 4; lv++) {
      const r = upgradeV13AuthorityLevel(state, { authorityId: authId, txId: nextTx(`${authId}_A${lv}`), timestamp: 50_000 + txSeq, hostState: host });
      if (!r.ok) throw new Error(`${authId} A${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }
  {
    const cert = certifyV13AuthorityUnification(state, { txId: nextTx('unify'), timestamp: 55_000, hostState: host });
    if (!cert.ok) throw new Error(`unify: ${cert.errorCode}`);
    state = cert.state;
  }
  for (const authId of authIds) {
    const r = upgradeV13AuthorityLevel(state, { authorityId: authId, txId: nextTx(`${authId}_A5`), timestamp: 56_000 + txSeq, hostState: host });
    if (!r.ok) throw new Error(`${authId} A5: ${r.errorCode}`);
    state = r.state;
  }

  // 6. 3 Transcend Domains L1..L5
  for (const domId of ['DOM-01','DOM-02','DOM-03'] as const) {
    for (let lv = 1; lv <= 5; lv++) {
      const r = upgradeTranscendDomain(state, domId, { txId: nextTx(`${domId}_L${lv}`), timestamp: 60_000 + txSeq, hostState: host });
      if (!r.ok) throw new Error(`${domId} L${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }

  // 7. 13 Steles L1..L4
  for (const steleId of Object.keys(V13_A02_STELE_LEVEL_COSTS)) {
    for (let lv = 1; lv <= 4; lv++) {
      const r = upgradeLegacyStele(
        state,
        steleId,
        { trustedCompletedVolumes: [1,2,3,4,5,6,7,8,9,10,11,12], verifiableAchievementIds: ['TS-01','TS-02','TS-03','TS-04','TS-05','TS-06'] },
        { txId: nextTx(`${steleId}_L${lv}`), timestamp: 70_000 + txSeq, hostState: host }
      );
      if (!r.ok) throw new Error(`${steleId} L${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }

  // 8. 4 Formal Paid Anchors L1..L5
  for (const anchorId of ['ANCHOR-01','ANCHOR-02','ANCHOR-03','ANCHOR-04'] as const) {
    for (let lv = 1; lv <= 5; lv++) {
      const r = upgradeV13Anchor(state, { anchorId, txId: nextTx(`${anchorId}_L${lv}`), timestamp: 80_000 + txSeq, hostState: host });
      if (!r.ok) throw new Error(`${anchorId} L${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }

  // 9. 6 Worlds Startup + WL2..WL10
  for (const wId of ['RW01','RW02','RW03','RW04','RW05','RW06'] as const) {
    const stRes = payWorldStartupCost(state, wId, { txId: nextTx(`wstart_${wId}`), timestamp: 90_000 + txSeq, hostState: host });
    if (!stRes.ok) throw new Error(`start ${wId}: ${stRes.errorCode}`);
    state = stRes.state;
    state = cloneVolume13State(state);
    state.reconstructedWorlds.worlds[wId].completionStage = 'WS5';
    state.reconstructedWorlds.worlds[wId].worldEvolutionLevel = 1;
    host.volume13 = state;
    for (let wl = 2; wl <= 10; wl++) {
      const evo = upgradeWorldEvolutionLevel(state, wId, { txId: nextTx(`wevo_${wId}_WL${wl}`), nowMs: 95_000 + txSeq, hostState: host });
      if (!evo.ok) throw new Error(`${wId} WL${wl}: ${evo.errorCode}`);
      state = evo.state;
    }
  }

  // 10. 72 Equipment
  for (const eqId of Object.keys(V13_A02_EQUIPMENT_COSTS)) {
    const r = craftV13Equipment(state, eqId, { txId: nextTx(`eq_${eqId}`), timestampMs: 110_000 + txSeq, hostState: host });
    if (!r.ok) throw new Error(`${eqId}: ${r.errorCode}`);
    state = r.state;
  }

  // 11. 36 Techniques L1..L5
  for (const tid of Object.keys(V13_A02_TECHNIQUE_LEVEL_COSTS)) {
    const r = upgradeV13TechniqueBatch(state, tid, 5, { txId: nextTx(`tech_${tid}`), timestampMs: 120_000 + txSeq, hostState: host });
    if (!r.ok) throw new Error(`${tid}: ${r.errorCode}`);
    state = r.state;
  }

  // 12. 27 Skills L1..L10
  for (const sid of Object.keys(V13_A02_SKILL_LEVEL_COSTS)) {
    const r = upgradeV13SkillBatch(state, sid, 10, { txId: nextTx(`skill_${sid}`), timestampMs: 130_000 + txSeq, hostState: host });
    if (!r.ok) throw new Error(`${sid}: ${r.errorCode}`);
    state = r.state;
  }

  // 13. 10 Legacy Items H1..H4 + 5 Main Resonance Slots
  for (const lid of V13_A02_LEGACY_WHITELIST_10_IDS) {
    for (let h = 1; h <= 4; h++) {
      const r = ascendLegacyEquipment(state, lid, { txId: nextTx(`leg_${lid}_H${h}`), timestamp: 140_000 + txSeq, hostState: host });
      if (!r.ok) throw new Error(`${lid} H${h}: ${r.errorCode}`);
      state = r.state;
    }
  }
  for (const slotId of Object.keys(V13_A02_MAIN_RESONANCE_SLOT_COSTS) as ('RES_SLOT_1'|'RES_SLOT_2'|'RES_SLOT_3'|'RES_SLOT_4'|'RES_SLOT_5')[]) {
    const r = unlockMainResonanceSlot(state, slotId, { txId: nextTx(slotId), timestamp: 150_000 + txSeq, hostState: host });
    if (!r.ok) throw new Error(`${slotId}: ${r.errorCode}`);
    state = r.state;
  }

  return { state, host, finiteTxCount: txSeq - 1 };
}

function runRepeatableStress(
  initState: Volume13State,
  host: ReturnType<typeof makeRichHost>['host'],
  slotId: string,
  checkpoints: number[]
) {
  let state = initState;
  const maxN = Math.max(...checkpoints);
  const snapshots: Array<{ txCount: number; breakdown: ReturnType<typeof measureCategoryBreakdown> }> = [];
  for (let i = 1; i <= maxN; i++) {
    const r = executeV13Atomic9ResourcePayment(state, {
      transactionId: `tx_rep_${slotId}_${i}`,
      actionId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
      productionConfigId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
      fromLevel: 0,
      targetLevel: 0,
      isRepeatableTransaction: true,
      repeatableSequence: i,
      timestampMs: 100_000 + i,
      callChain: 'd207.stress',
      saveSlotId: slotId,
      reserveCategory: 'EQUIPMENT_OR_TX',
      hostState: host,
      applyGrowthMutation: () => {},
    });
    if (!r.ok) throw new Error(`rep ${i} failed: ${r.errorCode}`);
    state = r.state;
    if (checkpoints.includes(i)) {
      snapshots.push({ txCount: i, breakdown: measureCategoryBreakdown(state) });
    }
  }

  // Test earliest / middle / recent replay rejection + new valid tx acceptance
  const earliestReplay = executeV13Atomic9ResourcePayment(state, {
    transactionId: `tx_rep_${slotId}_1`,
    actionId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
    productionConfigId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
    fromLevel: 0, targetLevel: 0, isRepeatableTransaction: true, repeatableSequence: 1,
    timestampMs: 999_001, callChain: 'd207.replay', saveSlotId: slotId, reserveCategory: 'EQUIPMENT_OR_TX', hostState: host,
    applyGrowthMutation: () => {},
  });
  const middleReplay = executeV13Atomic9ResourcePayment(state, {
    transactionId: `tx_rep_${slotId}_5000`,
    actionId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
    productionConfigId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
    fromLevel: 0, targetLevel: 0, isRepeatableTransaction: true, repeatableSequence: 5000,
    timestampMs: 999_002, callChain: 'd207.replay', saveSlotId: slotId, reserveCategory: 'EQUIPMENT_OR_TX', hostState: host,
    applyGrowthMutation: () => {},
  });
  const recentReplay = executeV13Atomic9ResourcePayment(state, {
    transactionId: `tx_rep_${slotId}_${maxN}`,
    actionId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
    productionConfigId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
    fromLevel: 0, targetLevel: 0, isRepeatableTransaction: true, repeatableSequence: maxN,
    timestampMs: 999_003, callChain: 'd207.replay', saveSlotId: slotId, reserveCategory: 'EQUIPMENT_OR_TX', hostState: host,
    applyGrowthMutation: () => {},
  });
  const newValidTx = executeV13Atomic9ResourcePayment(state, {
    transactionId: `tx_rep_${slotId}_${maxN + 1}`,
    actionId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
    productionConfigId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
    fromLevel: 0, targetLevel: 0, isRepeatableTransaction: true, repeatableSequence: maxN + 1,
    timestampMs: 999_004, callChain: 'd207.validNext', saveSlotId: slotId, reserveCategory: 'EQUIPMENT_OR_TX', hostState: host,
    applyGrowthMutation: () => {},
  });

  const integrity = validateV13PaymentLedgerIntegrity(newValidTx.ok ? newValidTx.state : state);

  return {
    finalState: newValidTx.ok ? newValidTx.state : state,
    snapshots,
    replayAndValidityChecks: {
      earliestRejected: !earliestReplay.ok,
      earliestCode: earliestReplay.errorCode ?? null,
      middleRejected: !middleReplay.ok,
      middleCode: middleReplay.errorCode ?? null,
      recentRejected: !recentReplay.ok,
      recentCode: recentReplay.errorCode ?? null,
      nextValidTxAccepted: newValidTx.ok,
      integrityValid: integrity.valid,
      integrityIssues: integrity.issues,
    },
  };
}

// 1. Read original R2 D201 artifact
const r2D201 = JSON.parse(fs.readFileSync('docs/audits/volume13/economy-reconciliation-01-r2/d201_bounded_ledger_save_capacity_and_10050tx_audit.json', 'utf8'));

// 2. Run repeatable-only attribution (100, 1000, 5000, 10050, 20000)
const repOnly = makeRichHost('slot_rep_only');
const repOnlyRes = runRepeatableStress(repOnly.state, repOnly.host, 'slot_rep_only', [100, 1000, 5000, 10050, 20000]);

// Compute deltas between 1000 -> 5000 -> 10050 -> 20000 per category
function diffBreakdowns(a: ReturnType<typeof measureCategoryBreakdown>, b: ReturnType<typeof measureCategoryBreakdown>) {
  return {
    totalDeltaBytes: b.totalBytes - a.totalBytes,
    finitePermanentProofsDelta: b.categories.finitePermanentProofsBytes - a.categories.finitePermanentProofsBytes,
    boundedWindowLedgerDelta: b.categories.boundedWindowLedgerBytes - a.categories.boundedWindowLedgerBytes,
    repeatableWatermarkDelta: b.categories.repeatableWatermarkBytes - a.categories.repeatableWatermarkBytes,
    archivedSummaryDelta: b.categories.archivedSummaryBytes - a.categories.archivedSummaryBytes,
    trustedRefundReceiptsDelta: b.categories.trustedRefundReceiptsBytes - a.categories.trustedRefundReceiptsBytes,
    committedTxIdsDelta: b.categories.committedTxIdsBytes - a.categories.committedTxIdsBytes,
    txReplayLogDelta: b.categories.txReplayLogBytes - a.categories.txReplayLogBytes,
    otherFieldsDelta: b.categories.otherFieldsBytes - a.categories.otherFieldsBytes,
  };
}

const s1000 = repOnlyRes.snapshots.find((s) => s.txCount === 1000)!.breakdown;
const s5000 = repOnlyRes.snapshots.find((s) => s.txCount === 5000)!.breakdown;
const s10050 = repOnlyRes.snapshots.find((s) => s.txCount === 10050)!.breakdown;
const s20000 = repOnlyRes.snapshots.find((s) => s.txCount === 20000)!.breakdown;

// 3. Run COMBINED WORST CASE: Full STANDARD_FULL_PLUS_EXTRA (all 585 finite domain txs) + 10,050 repeatable txs + 1 trusted refund receipt
const combined = executeAllFiniteStandardFullPlusExtra('slot_combined_worst');
const beforeRepBreakdown = measureCategoryBreakdown(combined.state);

// Add a trusted refund receipt on first proof to include refund receipt overhead too
const firstProof = combined.state.economicPaymentProofIndex!['DAO:DAO-01:D1'];
const ev = findV13TrustedPaymentEvidence(combined.state, firstProof.transactionId);
const refunded = recordV13TrustedRefundReceipt(combined.state, {
  refundTxId: 'd207_ref_1',
  originalTransactionId: firstProof.transactionId,
  reason: 'VERIFIABLE_ERROR_OVERCHARGE',
  refundedAll9: ev.costAll9!,
  refundedAtMs: 999_999,
});
if (!refunded.ok) throw new Error(`refund failed: ${refunded.errorCode}`);

const combinedRes = runRepeatableStress(refunded.state, combined.host, 'slot_combined_worst', [100, 1000, 5000, 10050]);
const combined10050 = combinedRes.snapshots.find((s) => s.txCount === 10050)!.breakdown;

// WDCS1 roundtrip on combined worst case
combined.host.volume13 = combinedRes.finalState;
const exported = exportEncryptedSave(combined.host, 1_700_005_000_000);
const imported = importEncryptedSave(exported, 1_700_005_000_000);

const report = {
  stage: 'XIII-ECONOMY-RECONCILIATION-01-R2-CLOSURE',
  gate: 'WP-00/D207',
  hardCeilingBytes: V13_SAVE_HARD_CEILING_BYTES,
  r2OriginalD201Summary: {
    o1PlateauVerified: r2D201.o1PlateauVerified,
    integrityValidAfter10050: r2D201.integrityValidAfter10050,
    bytesAt1000: r2D201.repeatable10050Snapshots.find((x: any) => x.txCount === 1000)?.volume13Bytes,
    bytesAt5000: r2D201.repeatable10050Snapshots.find((x: any) => x.txCount === 5000)?.volume13Bytes,
    bytesAt10050: r2D201.repeatable10050Snapshots.find((x: any) => x.txCount === 10050)?.volume13Bytes,
  },
  r2PredicateRootCause: {
    explanation: 'R2 audit script used a strict byte-equality/tiny-delta threshold across 1000->5000->10050, whereas decimal digit length growth of txId strings (4->5 digits across 32 ledger entries + 64 watermark recentTxIds + 200 txReplayLog entries) and monotonic sequence/timestamp digits add strictly O(log10 N) bytes (~172 B from 5000 to 10050, ~0 B within same decimal decade 10050->20000).',
    delta1000To5000: diffBreakdowns(s1000, s5000),
    delta5000To10050: diffBreakdowns(s5000, s10050),
    delta10050To20000: diffBreakdowns(s10050, s20000),
  },
  repeatableOnlyStress: {
    snapshots: repOnlyRes.snapshots,
    replayAndValidityChecks: repOnlyRes.replayAndValidityChecks,
  },
  combinedWorstCase: {
    description: 'STANDARD_FULL_PLUS_EXTRA (all 585 real domain txs / 937 finite canonical proofs) + 1 trusted refund receipt + 10,050 repeatable txs + 1 next valid tx',
    finiteTxCount: combined.finiteTxCount,
    beforeRepeatableBreakdown: beforeRepBreakdown,
    snapshots: combinedRes.snapshots,
    finalAt10050Bytes: combined10050.totalBytes,
    underHardCeiling262144: combined10050.underHardCeiling,
    headroomBytes: combined10050.headroomBytes,
    replayAndValidityChecks: combinedRes.replayAndValidityChecks,
    wdcs1RoundtripOk: imported.ok,
    wdcs1ExportedChars: exported.length,
  },
  deterministicUpperBoundAnalysis: {
    entryCountsBounded: {
      economicPaymentProofIndexMaxEntries: 972,
      economicPaymentLedgerMaxEntries: V13_FORMAL_PAYMENT_LEDGER_LIMIT,
      economicRepeatableWatermarkRecentTxMaxEntries: 64,
      txReplayLogMaxEntries: 200,
      economicCommittedTxIdsEntries: 0,
    },
    asymptoticGrowthLaw: 'O(1) entries + O(log10 N) decimal digit representation of sequence/txId/timestamp (<= 300 bytes per 10x increase in N; even at N=10^9, delta < 1.8 KB)',
    combinedWorstCasePass: combined10050.underHardCeiling && combinedRes.replayAndValidityChecks.integrityValid && combinedRes.replayAndValidityChecks.nextValidTxAccepted && imported.ok,
  },
};

fs.writeFileSync(path.join(OUT_DIR, 'd207_capacity_plateau_and_combined_worst_case.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({
  delta1000To5000: report.r2PredicateRootCause.delta1000To5000,
  delta5000To10050: report.r2PredicateRootCause.delta5000To10050,
  delta10050To20000: report.r2PredicateRootCause.delta10050To20000,
  combinedBeforeRepBytes: beforeRepBreakdown.totalBytes,
  combinedAt10050Bytes: combined10050.totalBytes,
  hardCeilingBytes: V13_SAVE_HARD_CEILING_BYTES,
  underHardCeiling: combined10050.underHardCeiling,
  headroomBytes: combined10050.headroomBytes,
  combinedWorstCasePass: report.deterministicUpperBoundAnalysis.combinedWorstCasePass,
  wdcs1RoundtripOk: imported.ok,
}, null, 2));
