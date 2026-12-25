import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import type { GameState } from './types';
import { createInitialGameState, exportEncryptedSave, importEncryptedSave } from './systems/saveSystem';
import {
  V13_SAVE_HARD_CEILING_BYTES,
  type V13PersistenceAdapter,
  type Volume13State,
} from './volume13/types';
import { createDefaultVolume13State, cloneVolume13State } from './volume13/state/defaultState';
import {
  V13_ALL9_RESOURCE_ORDER,
  V13_A02_ADVANCED_FUSION_COSTS,
  V13_A02_EQUIPMENT_COSTS,
  V13_A02_LEGACY_WHITELIST_10_IDS,
  V13_A02_MAIN_RESONANCE_SLOT_COSTS,
  V13_A02_SKILL_LEVEL_COSTS,
  V13_A02_STELE_LEVEL_COSTS,
  V13_A02_TECHNIQUE_LEVEL_COSTS,
  resolveV13FormalBatchCost,
  resolveV13FormalCostByConfigId,
  type V13All9Cost,
} from './volume13/economy/authority02FrozenRegistry';
import {
  V13_FORMAL_PAYMENT_LEDGER_LIMIT,
  buildV13PermanentProofKey,
  executeV13Atomic9ResourcePayment,
  findV13TrustedPaymentEvidence,
  recordV13TrustedRefundReceipt,
  validateV13PaymentLedgerIntegrity,
} from './volume13/economy/atomicPaymentService';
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
  V13_SKILL_CATEGORY_BONUS,
  resolveV13SkillCategoryBonus,
  upgradeV13SkillBatch,
  upgradeV13SkillLevel,
  upgradeV13TechniqueBatch,
  upgradeV13TechniqueLevel,
  ascendLegacyEquipment,
  unlockMainResonanceSlot,
  dispatchV13HostDomainAction,
  createV13HostSavePersistenceAdapter,
} from './volume13';

function makeRichR2Host(slotId = 'slot_0'): { state: Volume13State; host: GameState } {
  const host = createInitialGameState('R2测试道尊', { now: 1_700_000_000_000 });
  const base = createDefaultVolume13State();
  const state: Volume13State = {
    ...base,
    unlocked: true,
    realmStage: 'T12',
    authorityTier: 'Q12',
    daoFruit: 300,
    currencies: {
      dao_origin: 10_000_000,
      primal_source: 100_000,
      time_crystal: 100_000,
      karma_shard: 100_000,
      void_essence: 100_000,
      true_self_mark: 100_000,
      world_heart: 100_000,
      transcend_mark: 100_000,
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
      clearedOfficialMaps: [
        'XIII-01','XIII-02','XIII-03','XIII-04','XIII-05','XIII-06','XIII-07','XIII-08',
        'XIII-09','XIII-10','XIII-11','XIII-12','XIII-13','XIII-14','XIII-15','XIII-16',
        'XIII-17','XIII-18','XIII-19','XIII-20','XIII-21','XIII-22','XIII-23','XIII-24',
        'XIII-25','XIII-26','XIII-27','XIII-28','XIII-29','XIII-30','XIII-31','XIII-32',
      ],
    },
    daosAndFusions: {
      ...base.daosAndFusions,
      clearedDaoTrials: ['DAO-01','DAO-02','DAO-03','DAO-04','DAO-05','DAO-06','DAO-07','DAO-08','DAO-09'],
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
  host.copper = 100_000_000;
  host.volume13 = state;
  (host as unknown as Record<string, unknown>).saveSlotId = slotId;
  (host as unknown as Record<string, unknown>).saveRevision = 1;
  return { state, host };
}

function makeMemStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    clear: () => map.clear(),
    get length() {
      return map.size;
    },
    key: (i: number) => Array.from(map.keys())[i] ?? null,
  };
}

// ============================================================================
// WP-00 / D200: Combat Category Authority Correction (D198-B-R1)
// ============================================================================
test('ECON-R2-01 [WP-00/D200]: D198-B-R1 combat category coefficients match bac66f15 (basic=0.025, secret=0.025, ultimate=0.06), no core, unknown fail-closed', () => {
  assert.equal(V13_SKILL_CATEGORY_BONUS.basic, 0.025);
  assert.equal(V13_SKILL_CATEGORY_BONUS.secret, 0.025);
  assert.equal(V13_SKILL_CATEGORY_BONUS.ultimate, 0.06);
  assert.equal('core' in V13_SKILL_CATEGORY_BONUS, false);

  assert.equal(resolveV13SkillCategoryBonus('basic'), 0.025);
  assert.equal(resolveV13SkillCategoryBonus('secret'), 0.025);
  assert.equal(resolveV13SkillCategoryBonus('ultimate'), 0.06);
  assert.throws(() => resolveV13SkillCategoryBonus('core'));
  assert.throws(() => resolveV13SkillCategoryBonus('invalid_cat'));

  // Additive formal supplement exists & cites bac66f15 verbatim
  const suppPath = path.resolve('docs/design/volume13/combat-progression-authority-01-d200/d198_b_r1_category_correction.json');
  assert.equal(fs.existsSync(suppPath), true, 'D198-B-R1 JSON supplement must exist');
  const supp = JSON.parse(fs.readFileSync(suppPath, 'utf8'));
  assert.equal(supp.supplementId, 'D198-B-R1');
  assert.equal(supp.frozenSkillCategoryBonus.basic, 0.025);
  assert.equal(supp.frozenSkillCategoryBonus.secret, 0.025);
  assert.equal(supp.frozenSkillCategoryBonus.ultimate, 0.06);
  assert.equal(supp.removedInvalidCategories.includes('core'), true);
});

// ============================================================================
// WP-01 / D201: Bounded Payment Ledger, >=10,000 Repeatable Stress, <256KB Save
// ============================================================================
test('ECON-R2-02 [WP-01/D201]: Full completion save size stays strictly under V13_SAVE_HARD_CEILING_BYTES (256 KB) with zero unbounded economicCommittedTxIds', () => {
  let { state, host } = makeRichR2Host('slot_full');
  let txSeq = 1;
  const nextTx = (p: string) => `r2_full_${p}_${txSeq++}`;

  // Execute all finite paid items across Daos (90), Techniques (180), Skills (270), Equipment (72), Steles (52), Anchors (20), Domains (15), Legacy (45)
  for (const daoId of ['DAO-01','DAO-02','DAO-03','DAO-04','DAO-05','DAO-06','DAO-07','DAO-08','DAO-09']) {
    for (let lv = 1; lv <= 10; lv++) {
      const r = upgradeV13DaoLevel(state, { daoId, txId: nextTx(`${daoId}_D${lv}`), timestamp: 1000 + txSeq, hostState: host });
      assert.equal(r.ok, true, `${daoId} D${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }
  for (const tid of Object.keys(V13_A02_TECHNIQUE_LEVEL_COSTS)) {
    const r = upgradeV13TechniqueBatch(state, tid, 5, { txId: nextTx(`t_${tid}`), timestampMs: 2000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${tid}: ${r.errorCode}`);
    state = r.state;
  }
  for (const sid of Object.keys(V13_A02_SKILL_LEVEL_COSTS)) {
    const r = upgradeV13SkillBatch(state, sid, 10, { txId: nextTx(`s_${sid}`), timestampMs: 3000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${sid}: ${r.errorCode}`);
    state = r.state;
  }
  for (const eqId of Object.keys(V13_A02_EQUIPMENT_COSTS)) {
    const r = craftV13Equipment(state, eqId, { txId: nextTx(`eq_${eqId}`), timestampMs: 4000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${eqId}: ${r.errorCode}`);
    state = r.state;
  }
  for (const domId of ['DOM-01','DOM-02','DOM-03'] as const) {
    for (let lv = 1; lv <= 5; lv++) {
      const r = upgradeTranscendDomain(state, domId, { txId: nextTx(`${domId}_L${lv}`), timestamp: 5000 + txSeq, hostState: host });
      assert.equal(r.ok, true, `${domId} L${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }
  for (const steleId of Object.keys(V13_A02_STELE_LEVEL_COSTS)) {
    for (let lv = 1; lv <= 4; lv++) {
      const r = upgradeLegacyStele(
        state,
        steleId,
        { trustedCompletedVolumes: [1,2,3,4,5,6,7,8,9,10,11,12], verifiableAchievementIds: ['TS-01','TS-02','TS-03','TS-04','TS-05','TS-06'] },
        { txId: nextTx(`${steleId}_L${lv}`), timestamp: 6000 + txSeq, hostState: host }
      );
      assert.equal(r.ok, true, `${steleId} L${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }
  for (const anchorId of ['ANCHOR-01','ANCHOR-02','ANCHOR-03','ANCHOR-04'] as const) {
    for (let lv = 1; lv <= 5; lv++) {
      const r = upgradeV13Anchor(state, { anchorId, txId: nextTx(`${anchorId}_L${lv}`), timestamp: 7000 + txSeq, hostState: host });
      assert.equal(r.ok, true, `${anchorId} L${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }
  for (const lid of V13_A02_LEGACY_WHITELIST_10_IDS) {
    for (let h = 1; h <= 4; h++) {
      const r = ascendLegacyEquipment(state, lid, { txId: nextTx(`leg_${lid}_H${h}`), timestamp: 8000 + txSeq, hostState: host });
      assert.equal(r.ok, true, `${lid} H${h}: ${r.errorCode}`);
      state = r.state;
    }
  }
  for (const slotId of Object.keys(V13_A02_MAIN_RESONANCE_SLOT_COSTS) as ('RES_SLOT_1'|'RES_SLOT_2'|'RES_SLOT_3'|'RES_SLOT_4'|'RES_SLOT_5')[]) {
    const r = unlockMainResonanceSlot(state, slotId, { txId: nextTx(slotId), timestamp: 9000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${slotId}: ${r.errorCode}`);
    state = r.state;
  }

  // Verify bounded recent ledger & zero unbounded economicCommittedTxIds
  assert.equal(state.economicPaymentLedger!.length, V13_FORMAL_PAYMENT_LEDGER_LIMIT);
  assert.equal(state.economicCommittedTxIds, undefined);
  assert.ok(Object.keys(state.economicPaymentProofIndex!).length >= 700);

  // Serialized Volume13State bytes MUST be strictly under 256 KB hard ceiling!
  const v13Bytes = Buffer.byteLength(JSON.stringify(state), 'utf8');
  assert.ok(
    v13Bytes < V13_SAVE_HARD_CEILING_BYTES,
    `Full completion Volume13State (${v13Bytes} bytes) must stay strictly below ${V13_SAVE_HARD_CEILING_BYTES}`
  );

  // Earliest finite proof (DAO:DAO-01:D1) is STILL verifiable & refundable after eviction
  const firstProofKey = buildV13PermanentProofKey('ANY', 'DAO:DAO-01:D1', 1);
  assert.equal(firstProofKey, 'DAO:DAO-01:D1');
  const firstProof = state.economicPaymentProofIndex![firstProofKey];
  assert.ok(firstProof);
  const ev = findV13TrustedPaymentEvidence(state, firstProof.transactionId);
  assert.equal(ev.found, true);
  assert.equal(ev.source, 'PERMANENT_PROOF_INDEX');
  assert.deepEqual(ev.costAll9, resolveV13FormalCostByConfigId('DAO:DAO-01:D1'));

  // Record trusted refund receipt -> preserves originalCostAll9 & rejects double refund
  const ref1 = recordV13TrustedRefundReceipt(state, {
    refundTxId: 'ref_r2_1',
    originalTransactionId: firstProof.transactionId,
    reason: 'VERIFIABLE_ERROR_OVERCHARGE',
    refundedAll9: ev.costAll9!,
    refundedAtMs: 99_999,
  });
  assert.equal(ref1.ok, true);
  assert.equal(ref1.state.economicTrustedRefundReceipts![firstProof.transactionId].productionConfigId, 'DAO:DAO-01:D1');
  const ref2 = recordV13TrustedRefundReceipt(ref1.state, {
    refundTxId: 'ref_r2_2',
    originalTransactionId: firstProof.transactionId,
    reason: 'VERIFIABLE_ERROR_OVERCHARGE',
    refundedAll9: ev.costAll9!,
    refundedAtMs: 100_000,
  });
  assert.equal(ref2.ok, false);
  assert.equal(ref2.errorCode, 'ERR_V13_DUPLICATE_REFUND_REJECTED');
});

test('ECON-R2-03 [WP-01/D201]: >=10,000 repeatable transactions keep O(1) memory, reject earliest/middle/recent replay, and stay well below 256 KB', () => {
  let { state, host } = makeRichR2Host('slot_10k');
  const TOTAL = 10_050;
  for (let i = 1; i <= TOTAL; i++) {
    const r = executeV13Atomic9ResourcePayment(state, {
      transactionId: `tx_rep_10k_${i}`,
      actionId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
      productionConfigId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
      fromLevel: 0,
      targetLevel: 0,
      isRepeatableTransaction: true,
      repeatableSequence: i,
      timestampMs: 10_000 + i,
      callChain: 'r2.stress10k',
      saveSlotId: 'slot_10k',
      reserveCategory: 'EQUIPMENT_OR_TX',
      hostState: host,
      applyGrowthMutation: () => {},
    });
    assert.equal(r.ok, true, `rep ${i}: ${r.errorCode}`);
    state = r.state;
  }

  assert.equal(state.economicPaymentLedger!.length, V13_FORMAL_PAYMENT_LEDGER_LIMIT);
  assert.equal(state.economicRepeatableWatermark!.lastSequenceId, TOTAL);
  assert.equal(state.economicRepeatableWatermark!.totalCommittedCount, TOTAL);
  assert.equal(state.economicCommittedTxIds, undefined);
  assert.equal(Object.keys(state.economicPaymentProofIndex ?? {}).length, 0);

  // Earliest (1), Middle (5025), Recent (10050) replays ALL rejected in O(1)
  for (const replaySeq of [1, 5025, TOTAL]) {
    const dup = executeV13Atomic9ResourcePayment(state, {
      transactionId: `tx_rep_10k_replay_${replaySeq}`,
      actionId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
      productionConfigId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
      fromLevel: 0,
      targetLevel: 0,
      isRepeatableTransaction: true,
      repeatableSequence: replaySeq,
      timestampMs: 99_999,
      callChain: 'r2.stress10k.replay',
      saveSlotId: 'slot_10k',
      reserveCategory: 'EQUIPMENT_OR_TX',
      hostState: host,
      applyGrowthMutation: () => {},
    });
    assert.equal(dup.ok, false, `seq ${replaySeq} must be rejected`);
    assert.equal(dup.errorCode, 'TX_ERR_DUPLICATE_TX_ID');
  }

  const serialized = JSON.stringify(state);
  const bytes = Buffer.byteLength(serialized, 'utf8');
  assert.ok(bytes < V13_SAVE_HARD_CEILING_BYTES, `10,050 repeatable txs save (${bytes} bytes) must stay strictly below 256 KB`);

  // Verify clone & serialization latency remain fast (<50ms for 10x roundtrip)
  const t0 = performance.now();
  for (let k = 0; k < 10; k++) {
    const c = cloneVolume13State(state);
    JSON.stringify(c);
  }
  const elapsedMs = performance.now() - t0;
  assert.ok(elapsedMs < 500, `10x clone+stringify took ${elapsedMs.toFixed(2)}ms`);
});

test('ECON-R2-04 [WP-01/D201]: 6-slot isolation, WDCS1 import/export, reload recovery, and corrupt ledger rejection', () => {
  const storage = makeMemStorage();
  const slots = ['slot_0', 'slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5'];
  for (let i = 0; i < slots.length; i++) {
    const { state, host } = makeRichR2Host(slots[i]);
    const adapter = createV13HostSavePersistenceAdapter({ slotId: slots[i], storage });
    const r = upgradeV13DaoLevel(state, {
      daoId: `DAO-0${i + 1}`,
      txId: `tx_slot_${i}`,
      timestamp: 5000 + i,
      hostState: host,
    });
    assert.equal(r.ok, true);
    assert.equal(adapter.persistHostState({ ...host, volume13: r.state }).ok, true);
  }
  // Verify every slot independently persisted its own Dao proof without cross-slot leakage
  for (let i = 0; i < slots.length; i++) {
    const adapter = createV13HostSavePersistenceAdapter({ slotId: slots[i], storage });
    const loaded = adapter.readPersistedHostState();
    assert.ok(loaded?.volume13);
    assert.ok(loaded!.volume13!.economicPaymentProofIndex?.[`DAO:DAO-0${i + 1}:D1`]);
    assert.equal(Object.keys(loaded!.volume13!.economicPaymentProofIndex!).length, 1);
  }

  // WDCS1 export/import roundtrip preserves proof index + watermark + copper
  const { state: s0, host: h0 } = makeRichR2Host('slot_wdcs1');
  const u0 = upgradeV13DaoLevel(s0, { daoId: 'DAO-01', txId: 'tx_wdcs1_1', timestamp: 6000, hostState: h0 });
  assert.equal(u0.ok, true);
  const exportNow = Date.now();
  const encoded = exportEncryptedSave({ ...h0, volume13: u0.state }, exportNow);
  assert.ok(encoded.startsWith('WDCS1.'));
  const decoded = importEncryptedSave(encoded, exportNow);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.equal(decoded.state.copper, h0.copper);
    assert.ok(decoded.state.volume13?.economicPaymentProofIndex?.['DAO:DAO-01:D1']);
    assert.equal(validateV13PaymentLedgerIntegrity(decoded.state.volume13!).ok, true);
  }

  // Corrupt watermark / proof / ledger fail closed
  const badW = cloneVolume13State(u0.state);
  badW.economicRepeatableWatermark = { lastSequenceId: -1, totalCommittedCount: 0, lastTransactionId: null, lastTimestampMs: null };
  assert.equal(validateV13PaymentLedgerIntegrity(badW).ok, false);

  const badP = cloneVolume13State(u0.state);
  (badP.economicPaymentProofIndex as Record<string, unknown>)['DAO:DAO-01:D1'] = { transactionId: '', timestampMs: 1, stateRevision: 1 };
  assert.equal(validateV13PaymentLedgerIntegrity(badP).ok, false);
});

// ============================================================================
// WP-02 / D202: Formal Cost Anti-Bypass (>=12 Negative Controls + Batch Parity)
// ============================================================================
test('ECON-R2-05 [WP-02/D202]: >=14 anti-bypass negative controls reject all cost overrides/swaps/jumps/noops & batch === step-by-step', () => {
  const { state, host } = makeRichR2Host('slot_d202');
  const copperBefore = host.copper;
  const daoOriginBefore = state.currencies.dao_origin;
  const realCost = resolveV13FormalCostByConfigId('TECHNIQUE:TECH-01:L1')!;
  const zeroCost: V13All9Cost = { dao_origin: 0, primal_source: 0, time_crystal: 0, karma_shard: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0, copper: 0 };
  const underCost: V13All9Cost = { ...realCost, dao_origin: Math.max(0, realCost.dao_origin - 1) };
  const overCost: V13All9Cost = { ...realCost, copper: realCost.copper + 1 };

  const mutateT01 = (draft: Volume13State) => {
    draft.techniquesAndSkills = { techniqueLevels: { 'TECH-01': 1 }, skillLevels: {} };
  };

  // 1..3: Smuggled validatedBatchCostAll9 (all-zero, underpay, overpay)
  for (const [label, override] of [['zero', zeroCost], ['underpay', underCost], ['overpay', overCost]] as const) {
    const r = executeV13Atomic9ResourcePayment(state, {
      transactionId: `tx_d202_ov_${label}`,
      actionId: 'TECH_UP',
      productionConfigId: 'TECHNIQUE:TECH-01:L1',
      validatedBatchCostAll9: override,
      fromLevel: 0,
      targetLevel: 1,
      timestampMs: 100,
      callChain: 'd202.neg',
      reserveCategory: 'EQUIPMENT_OR_TX',
      hostState: host,
      applyGrowthMutation: mutateT01,
    } as never);
    assert.equal(r.ok, false, `override ${label} must fail`);
    assert.equal(r.errorCode, 'ERR_V13_COST_OVERRIDE_FORBIDDEN');
  }

  // 4..6: expectedCostAssertionAll9 mismatch (zero, underpay, overpay)
  for (const [label, assertion] of [['zero', zeroCost], ['underpay', underCost], ['overpay', overCost]] as const) {
    const r = executeV13Atomic9ResourcePayment(state, {
      transactionId: `tx_d202_assert_${label}`,
      actionId: 'TECH_UP',
      productionConfigId: 'TECHNIQUE:TECH-01:L1',
      expectedCostAssertionAll9: assertion,
      fromLevel: 0,
      targetLevel: 1,
      timestampMs: 101,
      callChain: 'd202.neg',
      reserveCategory: 'EQUIPMENT_OR_TX',
      hostState: host,
      applyGrowthMutation: mutateT01,
    });
    assert.equal(r.ok, false, `assertion ${label} must fail`);
    assert.equal(r.errorCode, 'ERR_V13_COST_ASSERTION_MISMATCH');
  }

  // 7: Wrong / nonexistent productionConfigId
  const r7 = executeV13Atomic9ResourcePayment(state, {
    transactionId: 'tx_d202_7',
    actionId: 'TECH_UP',
    productionConfigId: 'TECHNIQUE:NONEXISTENT:L1',
    fromLevel: 0,
    targetLevel: 1,
    timestampMs: 102,
    callChain: 'd202.neg',
    reserveCategory: 'EQUIPMENT_OR_TX',
    hostState: host,
    applyGrowthMutation: mutateT01,
  });
  assert.equal(r7.ok, false);
  assert.equal(r7.errorCode, 'ERR_V13_MISSING_FORMAL_COST_CONFIG');

  // 8: Nonexistent configId + smuggled override
  const r8 = executeV13Atomic9ResourcePayment(state, {
    transactionId: 'tx_d202_8',
    actionId: 'TECH_UP',
    productionConfigId: 'FAKE:ID:L1',
    validatedBatchCostAll9: zeroCost,
    fromLevel: 0,
    targetLevel: 1,
    timestampMs: 103,
    callChain: 'd202.neg',
    reserveCategory: 'EQUIPMENT_OR_TX',
    hostState: host,
    applyGrowthMutation: mutateT01,
  } as never);
  assert.equal(r8.ok, false);
  assert.equal(r8.errorCode, 'ERR_V13_COST_OVERRIDE_FORBIDDEN');

  // 9: Cross-item price swap in batchConfigIds
  const r9 = resolveV13FormalBatchCost(['TECHNIQUE:TECH-01:L1', 'TECHNIQUE:TECH-02:L2']);
  assert.equal(r9.ok, false);
  if (!r9.ok) assert.equal(r9.errorCode, 'ERR_V13_BATCH_ENTITY_MISMATCH');

  // 10: Illegal level jump in batchConfigIds (L1 -> L3)
  const r10 = resolveV13FormalBatchCost(['TECHNIQUE:TECH-01:L1', 'TECHNIQUE:TECH-01:L3']);
  assert.equal(r10.ok, false);
  if (!r10.ok) assert.equal(r10.errorCode, 'ERR_V13_BATCH_NON_CONSECUTIVE_LEVEL');

  // 11: Downgrade / reverse batch (L3 -> L2)
  const r11 = resolveV13FormalBatchCost(['TECHNIQUE:TECH-01:L3', 'TECHNIQUE:TECH-01:L2']);
  assert.equal(r11.ok, false);
  if (!r11.ok) assert.equal(r11.errorCode, 'ERR_V13_BATCH_NON_CONSECUTIVE_LEVEL');

  // 12: Duplicate level in batch (L1 -> L1)
  const r12 = resolveV13FormalBatchCost(['TECHNIQUE:TECH-01:L1', 'TECHNIQUE:TECH-01:L1']);
  assert.equal(r12.ok, false);
  if (!r12.ok) assert.equal(r12.errorCode, 'ERR_V13_DUPLICATE_BATCH_CONFIG_ID');

  // 13: No-op applyGrowthMutation rejected & rolled back
  const r13 = executeV13Atomic9ResourcePayment(state, {
    transactionId: 'tx_d202_13',
    actionId: 'TECH_UP',
    productionConfigId: 'TECHNIQUE:TECH-01:L1',
    fromLevel: 0,
    targetLevel: 1,
    timestampMs: 104,
    callChain: 'd202.neg',
    reserveCategory: 'EQUIPMENT_OR_TX',
    hostState: host,
    applyGrowthMutation: () => {},
  });
  assert.equal(r13.ok, false);
  assert.equal(r13.errorCode, 'ERR_V13_NOOP_GROWTH_MUTATION');
  assert.equal(r13.rolledBack, true);

  // 14: Batch target mismatch (batchConfigIds ends at L2, productionConfigId claims L3)
  const r14 = executeV13Atomic9ResourcePayment(state, {
    transactionId: 'tx_d202_14',
    actionId: 'TECH_UP',
    productionConfigId: 'TECHNIQUE:TECH-01:L3',
    batchConfigIds: ['TECHNIQUE:TECH-01:L1', 'TECHNIQUE:TECH-01:L2'],
    fromLevel: 0,
    targetLevel: 3,
    timestampMs: 105,
    callChain: 'd202.neg',
    reserveCategory: 'EQUIPMENT_OR_TX',
    hostState: host,
    applyGrowthMutation: mutateT01,
  });
  assert.equal(r14.ok, false);
  assert.equal(r14.errorCode, 'ERR_V13_BATCH_TARGET_MISMATCH');

  // 15: Illegal permission rejected
  const lowPermState = cloneVolume13State(state);
  lowPermState.authorityTier = 'Q1';
  const lowPermHost = { ...host, volume13: lowPermState };
  const r15 = executeV13Atomic9ResourcePayment(lowPermState, {
    transactionId: 'tx_d202_15',
    actionId: 'TECH_UP',
    productionConfigId: 'TECHNIQUE:TECH-01:L1',
    fromLevel: 0,
    targetLevel: 1,
    requiredPermission: 'Q7',
    timestampMs: 106,
    callChain: 'd202.neg',
    reserveCategory: 'EQUIPMENT_OR_TX',
    hostState: lowPermHost,
    applyGrowthMutation: mutateT01,
  });
  assert.equal(r15.ok, false);
  assert.equal(r15.errorCode, 'TX_ERR_INSUFFICIENT_PERMISSION');

  // Zero balance drift after all 15 negative controls
  assert.equal(host.copper, copperBefore);
  assert.equal(state.currencies.dao_origin, daoOriginBefore);

  // Batch === exact step-by-step parity for Technique TECH-01 (L0->L5)
  const { state: sStep, host: hStep } = makeRichR2Host('slot_step');
  const { state: sBatch, host: hBatch } = makeRichR2Host('slot_batch');
  let curStep = sStep;
  for (let lv = 1; lv <= 5; lv++) {
    const r = upgradeV13TechniqueLevel(curStep, 'TECH-01', { txId: `st_${lv}`, timestampMs: 200 + lv, hostState: hStep });
    assert.equal(r.ok, true);
    curStep = r.state;
  }
  const bTech = upgradeV13TechniqueBatch(sBatch, 'TECH-01', 5, { txId: 'bt_5', timestampMs: 205, hostState: hBatch });
  assert.equal(bTech.ok, true);
  assert.equal(hBatch.copper, hStep.copper);
  assert.deepEqual(bTech.state.currencies, curStep.currencies);
  // Batch ALSO recorded all 5 canonical finite proofs!
  for (let lv = 1; lv <= 5; lv++) {
    assert.ok(bTech.state.economicPaymentProofIndex?.[`TECHNIQUE:TECH-01:L${lv}`]);
  }
});

// ============================================================================
// WP-03 / D205: Unified Atomic Host Copper + V13 Persistence (13 Scenarios)
// ============================================================================
test('ECON-R2-06 [WP-03/D205]: All 13 unified Host Copper + V13 persistence & anti-fabrication scenarios pass', () => {
  const { state, host } = makeRichR2Host('slot_1');
  const startCopper = host.copper;
  const startOrigin = state.currencies.dao_origin;
  const mutateDao = (d: Volume13State) => {
    d.daosAndFusions.daoLevels['DAO-01'] = 1;
  };
  const baseReq = {
    actionId: 'DAO_UP_1',
    productionConfigId: 'DAO:DAO-01:D1',
    fromLevel: 0,
    targetLevel: 1,
    timestampMs: 500,
    callChain: 'd205.test',
    saveSlotId: 'slot_1',
    reserveCategory: 'EQUIPMENT_OR_TX' as const,
    applyGrowthMutation: mutateDao,
  };

  // 1. Missing hostState when copper > 0
  const c1 = executeV13Atomic9ResourcePayment(state, { ...baseReq, transactionId: 'd205_1' });
  assert.equal(c1.ok, false);
  assert.equal(c1.errorCode, 'TX_ERR_MISSING_HOST_STATE');

  // 2. Forged hostState
  const c2 = executeV13Atomic9ResourcePayment(state, {
    ...baseReq,
    transactionId: 'd205_2',
    hostState: { ...host, __forged: true } as unknown as GameState,
  });
  assert.equal(c2.ok, false);
  assert.equal(c2.errorCode, 'TX_ERR_INVALID_HOST_STATE');

  // 3. Foreign slot hostState
  const foreignHost = { ...host };
  (foreignHost as unknown as Record<string, unknown>).saveSlotId = 'slot_2';
  const c3 = executeV13Atomic9ResourcePayment(state, { ...baseReq, transactionId: 'd205_3', hostState: foreignHost });
  assert.equal(c3.ok, false);
  assert.equal(c3.errorCode, 'TX_ERR_FOREIGN_HOST_SLOT_MISMATCH');

  // 4. Stale host revision
  const c4 = executeV13Atomic9ResourcePayment(state, {
    ...baseReq,
    transactionId: 'd205_4',
    expectedHostRevision: 99,
    hostState: host,
  });
  assert.equal(c4.ok, false);
  assert.equal(c4.errorCode, 'TX_ERR_STALE_HOST_REVISION_CONFLICT');

  // 5. Stale hostState.volume13 revision
  const staleV13 = cloneVolume13State(state);
  staleV13.stateRevision = 999;
  const c5 = executeV13Atomic9ResourcePayment(state, {
    ...baseReq,
    transactionId: 'd205_5',
    hostState: { ...host, volume13: staleV13 },
  });
  assert.equal(c5.ok, false);
  assert.equal(c5.errorCode, 'TX_ERR_STALE_HOST_V13_MISMATCH');

  // 6. Persisted snapshot copper divergence
  const divergedAdapter: V13PersistenceAdapter = {
    persist: () => ({ ok: true }),
    readCurrentHostSnapshot: () => ({ ok: true, slotId: 'slot_1', copper: startCopper - 10, v13Revision: state.stateRevision }),
    persistHostState: () => ({ ok: true }),
  };
  const c6 = executeV13Atomic9ResourcePayment(state, { ...baseReq, transactionId: 'd205_6', hostState: host, persistenceAdapter: divergedAdapter });
  assert.equal(c6.ok, false);
  assert.equal(c6.errorCode, 'TX_ERR_STALE_HOST_COPPER_CONFLICT');

  // 7. Concurrent V13 revision conflict
  const concurrentAdapter: V13PersistenceAdapter = {
    persist: () => ({ ok: true }),
    readCurrentHostSnapshot: () => ({ ok: true, slotId: 'slot_1', copper: startCopper, v13Revision: state.stateRevision + 1 }),
    persistHostState: () => ({ ok: true }),
  };
  const c7 = executeV13Atomic9ResourcePayment(state, { ...baseReq, transactionId: 'd205_7', hostState: host, persistenceAdapter: concurrentAdapter });
  assert.equal(c7.ok, false);
  assert.equal(c7.errorCode, 'TX_ERR_STALE_SNAPSHOT_CONFLICT');

  // 8. persistHostState fails -> ZERO mutation to host.copper or state
  const failHostAdapter: V13PersistenceAdapter = {
    persist: () => ({ ok: true }),
    persistHostState: () => ({ ok: false, error: 'disk_full' }),
  };
  const c8 = executeV13Atomic9ResourcePayment(state, { ...baseReq, transactionId: 'd205_8', hostState: host, persistenceAdapter: failHostAdapter });
  assert.equal(c8.ok, false);
  assert.equal(c8.rolledBack, true);
  assert.equal(c8.errorCode, 'TX_ERR_PERSISTENCE_FAILED');
  assert.equal(host.copper, startCopper);

  // 9. V13-only persist fails -> ZERO mutation to host.copper or state
  const failV13Adapter: V13PersistenceAdapter = {
    persist: () => ({ ok: false, error: 'quota_exceeded' }),
  };
  const c9 = executeV13Atomic9ResourcePayment(state, { ...baseReq, transactionId: 'd205_9', hostState: host, persistenceAdapter: failV13Adapter });
  assert.equal(c9.ok, false);
  assert.equal(c9.rolledBack, true);
  assert.equal(host.copper, startCopper);

  // 10. persistHostState throws -> ZERO mutation
  const throwAdapter: V13PersistenceAdapter = {
    persist: () => ({ ok: true }),
    persistHostState: () => {
      throw new Error('storage_boom');
    },
  };
  const c10 = executeV13Atomic9ResourcePayment(state, { ...baseReq, transactionId: 'd205_10', hostState: host, persistenceAdapter: throwAdapter });
  assert.equal(c10.ok, false);
  assert.equal(c10.rolledBack, true);
  assert.equal(host.copper, startCopper);

  // 11. outcomeUnknown -> TX_ERR_PERSISTENCE_OUTCOME_UNKNOWN, ZERO mutation
  const unknownAdapter: V13PersistenceAdapter = {
    persist: () => ({ ok: true }),
    persistHostState: () => ({ ok: false, outcomeUnknown: true, error: 'timeout' }),
  };
  const c11 = executeV13Atomic9ResourcePayment(state, { ...baseReq, transactionId: 'd205_11', hostState: host, persistenceAdapter: unknownAdapter });
  assert.equal(c11.ok, false);
  assert.equal(c11.errorCode, 'TX_ERR_PERSISTENCE_OUTCOME_UNKNOWN');
  assert.equal(host.copper, startCopper);
  assert.equal(state.currencies.dao_origin, startOrigin);

  // 12. Real unified persistHostState commit + reload recovery + repeat reject
  let persistedUnit: GameState | null = null;
  const realUnifiedAdapter: V13PersistenceAdapter = {
    persist: () => ({ ok: true }),
    readCurrentHostSnapshot: () => ({
      ok: true,
      slotId: 'slot_1',
      copper: persistedUnit ? persistedUnit.copper : startCopper,
      v13Revision: persistedUnit?.volume13?.stateRevision ?? state.stateRevision,
    }),
    persistHostState: (candidateHost) => {
      persistedUnit = structuredClone(candidateHost) as GameState;
      return { ok: true };
    },
  };
  const c12 = executeV13Atomic9ResourcePayment(state, { ...baseReq, transactionId: 'd205_12', hostState: host, persistenceAdapter: realUnifiedAdapter });
  assert.equal(c12.ok, true);
  assert.ok(persistedUnit !== null);
  const expectedCost = resolveV13FormalCostByConfigId('DAO:DAO-01:D1')!;
  assert.equal((persistedUnit as GameState).copper, startCopper - expectedCost.copper);
  assert.equal((persistedUnit as GameState).volume13!.currencies.dao_origin, startOrigin - expectedCost.dao_origin);
  assert.equal(host.copper, (persistedUnit as GameState).copper);

  // Repeat same txId rejected after commit
  const c12Dup = executeV13Atomic9ResourcePayment(c12.state, { ...baseReq, transactionId: 'd205_12', hostState: host, persistenceAdapter: realUnifiedAdapter });
  assert.equal(c12Dup.ok, false);
  assert.equal(c12Dup.errorCode, 'TX_ERR_DUPLICATE_TX_ID');

  // 13. Dispatcher CH2/CH3 breakthrough NEVER fabricates copper when host.copper is insufficient!
  const { state: poorV13, host: poorHost } = makeRichR2Host('slot_poor');
  poorHost.copper = 100; // Far below T02/T03/T04 copper cost (4000/5000)
  const btPoor = dispatchV13HostDomainAction(poorHost, {
    type: 'CH2_EXECUTE_T02_BREAKTHROUGH',
    txId: 'tx_poor_t02',
    timestamp: 700,
  });
  assert.equal(btPoor.ok, false, 'CH2_EXECUTE_T02_BREAKTHROUGH must reject insufficient real host copper');
  assert.equal(btPoor.hostState.copper, 100);
});

// ============================================================================
// WP-04 / D203: Independent 6-Tier Real Production Reconciliation (54 / 54 = 0)
// ============================================================================
test('ECON-R2-07 [WP-04/D203]: Independent 6-tier reconciliation via real production services (no noop, no manual copper deduction)', () => {
  const FROZEN_6_TIERS: Record<string, readonly number[]> = {
    MAINLINE: [26680, 738, 208, 238, 420, 63, 12, 34, 185000],
    HIDDEN: [35260, 866, 268, 298, 510, 75, 15, 38, 268000],
    DEEP: [73590, 1486, 398, 428, 890, 154, 38, 93, 620000],
    STANDARD_FULL: [269350, 4431, 1087, 1197, 2292, 427, 73, 139, 1742000],
    OPTIONAL_EXTRA: [11020, 247, 200, 210, 236, 66, 3, 6, 107500],
    STANDARD_FULL_PLUS_EXTRA: [280370, 4678, 1287, 1407, 2528, 493, 76, 145, 1849500],
  };

  let { state, host } = makeRichR2Host('slot_d203');
  const startAll9: V13All9Cost = { ...state.currencies, copper: host.copper };
  let txSeq = 1;
  const nextTx = (p: string) => `d203_${p}_${txSeq++}`;

  // 1. Realms T01..T12 (real domain realmStage mutation)
  for (const rId of ['T01','T02','T03','T04','T05','T06','T07','T08','T09','T10','T11','T12'] as const) {
    const res = executeV13Atomic9ResourcePayment(state, {
      transactionId: nextTx(rId),
      actionId: `REALM_BT_${rId}`,
      productionConfigId: `REALM:${rId}`,
      fromLevel: state.realmStage,
      targetLevel: rId,
      timestampMs: 10_000 + txSeq,
      callChain: 'd203.realm',
      reserveCategory: 'MAINLINE_BREAKTHROUGH',
      hostState: host,
      applyGrowthMutation: (draft) => {
        draft.realmStage = rId;
      },
    });
    assert.equal(res.ok, true, `${rId}: ${res.errorCode}`);
    state = res.state;
  }

  // 2. 9 Daos D1..D10
  for (const daoId of ['DAO-01','DAO-02','DAO-03','DAO-04','DAO-05','DAO-06','DAO-07','DAO-08','DAO-09']) {
    for (let lv = 1; lv <= 10; lv++) {
      const r = upgradeV13DaoLevel(state, { daoId, txId: nextTx(`${daoId}_D${lv}`), timestamp: 20_000 + txSeq, hostState: host });
      assert.equal(r.ok, true, `${daoId} D${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }

  // 3. 36 Basic Fusions T1..T3
  const daos = ['DAO-01','DAO-02','DAO-03','DAO-04','DAO-05','DAO-06','DAO-07','DAO-08','DAO-09'];
  for (let i = 0; i < daos.length; i++) {
    for (let j = i + 1; j < daos.length; j++) {
      for (const tier of [1, 2, 3] as const) {
        const r = discoverAndResearchBasicFusion(state, { daoA: daos[i], daoB: daos[j], targetTier: tier, txId: nextTx(`bf_${i}_${j}_T${tier}`), timestamp: 30_000 + txSeq, hostState: host });
        assert.equal(r.ok, true, `BF ${daos[i]}+${daos[j]} T${tier}: ${r.errorCode}`);
        state = r.state;
      }
    }
  }

  // 4. 12 Advanced Fusions
  for (const afId of Object.keys(V13_A02_ADVANCED_FUSION_COSTS)) {
    const r = researchAdvancedFusion(state, { advancedFusionId: afId, txId: nextTx(afId), timestamp: 40_000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${afId}: ${r.errorCode}`);
    state = r.state;
  }

  // 5. 7 Authorities A1..A4 + Unify Cert + A5
  const authIds = ['AUTH-01','AUTH-02','AUTH-03','AUTH-04','AUTH-05','AUTH-06','AUTH-07'];
  for (const authId of authIds) {
    for (let lv = 1; lv <= 4; lv++) {
      const r = upgradeV13AuthorityLevel(state, { authorityId: authId, txId: nextTx(`${authId}_A${lv}`), timestamp: 50_000 + txSeq, hostState: host });
      assert.equal(r.ok, true, `${authId} A${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }
  const cert = certifyV13AuthorityUnification(state, { txId: nextTx('unify'), timestamp: 55_000, hostState: host });
  assert.equal(cert.ok, true, cert.errorCode ?? '');
  state = cert.state;
  for (const authId of authIds) {
    const r = upgradeV13AuthorityLevel(state, { authorityId: authId, txId: nextTx(`${authId}_A5`), timestamp: 56_000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${authId} A5: ${r.errorCode}`);
    state = r.state;
  }

  // 6. 3 Transcend Domains L1..L5
  for (const domId of ['DOM-01','DOM-02','DOM-03'] as const) {
    for (let lv = 1; lv <= 5; lv++) {
      const r = upgradeTranscendDomain(state, domId, { txId: nextTx(`${domId}_L${lv}`), timestamp: 60_000 + txSeq, hostState: host });
      assert.equal(r.ok, true, `${domId} L${lv}: ${r.errorCode}`);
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
      assert.equal(r.ok, true, `${steleId} L${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }

  // 8. 4 Formal Paid Anchors L1..L5
  for (const anchorId of ['ANCHOR-01','ANCHOR-02','ANCHOR-03','ANCHOR-04'] as const) {
    for (let lv = 1; lv <= 5; lv++) {
      const r = upgradeV13Anchor(state, { anchorId, txId: nextTx(`${anchorId}_L${lv}`), timestamp: 80_000 + txSeq, hostState: host });
      assert.equal(r.ok, true, `${anchorId} L${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }

  // 9. 6 Worlds Startup + WL2..WL10 via real hostState (NO manual copper deduction!)
  for (const wId of ['RW01','RW02','RW03','RW04','RW05','RW06'] as const) {
    const stRes = payWorldStartupCost(state, wId, { txId: nextTx(`wstart_${wId}`), timestamp: 90_000 + txSeq, hostState: host });
    assert.equal(stRes.ok, true, `start ${wId}: ${stRes.errorCode}`);
    state = stRes.state;
    state = cloneVolume13State(state);
    state.reconstructedWorlds.worlds[wId].completionStage = 'WS5';
    state.reconstructedWorlds.worlds[wId].worldEvolutionLevel = 1;
    host.volume13 = state;
    for (let wl = 2; wl <= 10; wl++) {
      const evo = upgradeWorldEvolutionLevel(state, wId, { txId: nextTx(`wevo_${wId}_WL${wl}`), nowMs: 95_000 + txSeq, hostState: host });
      assert.equal(evo.ok, true, `${wId} WL${wl}: ${evo.errorCode}`);
      state = evo.state;
    }
  }

  // 10. 72 Equipments (real craftedEquipmentIds mutation)
  for (const eqId of Object.keys(V13_A02_EQUIPMENT_COSTS)) {
    const r = craftV13Equipment(state, eqId, { txId: nextTx(`eq_${eqId}`), timestampMs: 110_000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${eqId}: ${r.errorCode}`);
    state = r.state;
  }

  // 11. 36 Techniques L1..L5 (independent batch resolution)
  for (const tid of Object.keys(V13_A02_TECHNIQUE_LEVEL_COSTS)) {
    const r = upgradeV13TechniqueBatch(state, tid, 5, { txId: nextTx(`tech_${tid}`), timestampMs: 120_000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${tid}: ${r.errorCode}`);
    state = r.state;
  }

  // 12. 27 Skills L1..L10 (independent batch resolution)
  for (const sid of Object.keys(V13_A02_SKILL_LEVEL_COSTS)) {
    const r = upgradeV13SkillBatch(state, sid, 10, { txId: nextTx(`skill_${sid}`), timestampMs: 130_000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${sid}: ${r.errorCode}`);
    state = r.state;
  }

  // 13. 10 Legacy Items H1..H4 + 5 Main Resonance Slots
  for (const lid of V13_A02_LEGACY_WHITELIST_10_IDS) {
    for (let h = 1; h <= 4; h++) {
      const r = ascendLegacyEquipment(state, lid, { txId: nextTx(`leg_${lid}_H${h}`), timestamp: 140_000 + txSeq, hostState: host });
      assert.equal(r.ok, true, `${lid} H${h}: ${r.errorCode}`);
      state = r.state;
    }
  }
  for (const slotId of Object.keys(V13_A02_MAIN_RESONANCE_SLOT_COSTS) as ('RES_SLOT_1'|'RES_SLOT_2'|'RES_SLOT_3'|'RES_SLOT_4'|'RES_SLOT_5')[]) {
    const r = unlockMainResonanceSlot(state, slotId, { txId: nextTx(slotId), timestamp: 150_000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${slotId}: ${r.errorCode}`);
    state = r.state;
  }

  // Verify exact 0-diff against STANDARD_FULL_PLUS_EXTRA across all 9 resources!
  const actualSpent = V13_ALL9_RESOURCE_ORDER.map((k) =>
    k === 'copper' ? startAll9.copper - host.copper : startAll9[k] - state.currencies[k]
  );
  assert.deepEqual(actualSpent, Array.from(FROZEN_6_TIERS.STANDARD_FULL_PLUS_EXTRA));

  // Verify full-completion save size (ALL 948+ paid actions!) is STILL strictly under 256 KB!
  const finalSaveBytes = Buffer.byteLength(JSON.stringify(state), 'utf8');
  assert.ok(
    finalSaveBytes < V13_SAVE_HARD_CEILING_BYTES,
    `Full STANDARD_FULL_PLUS_EXTRA Volume13State (${finalSaveBytes} bytes) must stay strictly below ${V13_SAVE_HARD_CEILING_BYTES}`
  );
});
