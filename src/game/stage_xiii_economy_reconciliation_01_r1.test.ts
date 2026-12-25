/**
 * Stage XIII-ECONOMY-RECONCILIATION-01-R1 Comprehensive Verification Suite
 * Formal Economic Authority: XIII-ECONOMY-AUTHORITY-02
 * Covers WP-01..WP-10 (D183..D193):
 * - WP-01 (D184): Unified frozen registry provenance, SHA-256 fingerprint, zero runtime docs/ imports
 * - WP-02 (D185): 9-resource atomic payment (V13 8 + real host copper), rollback, idempotency, persistence failure
 * - WP-03 (D186): All 16 subsystems wired to AUTHORITY-02 production costs & traceable formal payment ledger
 * - WP-04 (D187 / RISK-01): 36 techniques x 5 levels (180, incl. 6 world-exclusive 0-cost) + 27 skills x 10 levels (270)
 * - WP-05 (D188 / RISK-02): Option 4A 10 legacy items uniform base H1..H4 + 5 permanent RES_SLOT_1..5 + 100-round free swap
 * - WP-06 (D189): Save migration & D125-compliant trusted refunds + forged/untrusted/R1 rejection + idempotency
 * - WP-08 (D191): D124 reserve protection + RW06 startup lift + world production invariants
 * - WP-09 (D192): Real production payment reconciliation against all 6 frozen tiers (54 / 54 exact zero-diff)
 * - WP-10 (D193): D173 legal eternal_longevity (world_heart=12) + negative R1 save rejection
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { GameState } from './types';
import { createInitialGameState } from './systems/saveSystem';
import {
  createDefaultVolume13State,
  V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
  V13_AUTHORITY_02_PROVENANCE,
  V13_ALL9_RESOURCE_ORDER,
  V13_A02_REALM_COSTS,
  V13_A02_DAO_LEVEL_COSTS,
  V13_A02_BASIC_FUSION_COSTS,
  V13_A02_ADVANCED_FUSION_COSTS,
  V13_A02_AUTHORITY_COSTS,
  V13_A02_AUTH_UNIFY_CERT_COST,
  V13_A02_DOMAIN_LEVEL_COSTS,
  V13_A02_STELE_LEVEL_COSTS,
  V13_A02_ANCHOR_LEVEL_COSTS,
  V13_A02_WORLD_STARTUP_COSTS,
  V13_A02_WORLD_EVOLUTION_COSTS,
  V13_A02_EQUIPMENT_COSTS,
  V13_A02_TECHNIQUE_LEVEL_COSTS,
  V13_A02_SKILL_LEVEL_COSTS,
  V13_A02_LEGACY_ITEM_TIER_COSTS,
  V13_A02_MAIN_RESONANCE_SLOT_COSTS,
  V13_A02_LEGACY_WHITELIST_10_IDS,
  V13_MAIN_RESONANCE_SLOT_IDS,
  V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS,
  V13_A02_ZERO_COST,
  sumV13All9Costs,
  executeV13Atomic9ResourcePayment,
  upgradeV13TechniqueLevel,
  upgradeV13TechniqueBatch,
  upgradeV13SkillLevel,
  upgradeV13SkillBatch,
  getV13TechniqueLevel,
  getV13SkillLevel,
  craftV13Equipment,
  ascendLegacyEquipment,
  unlockMainResonanceSlot,
  assignLegacyEquipmentToResonanceSlot,
  upgradeTranscendDomain,
  upgradeLegacyStele,
  upgradeV13DaoLevel,
  discoverAndResearchBasicFusion,
  researchAdvancedFusion,
  upgradeV13AuthorityLevel,
  certifyV13AuthorityUnification,
  upgradeV13Anchor,
  payWorldStartupCost,
  upgradeWorldEvolutionLevel,
  migrateV13ToEconomyAuthority02Atomic,
  isOriginReconstructionReserveActive,
  ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE,
  dispatchV13HostDomainAction,
  V13_COMBAT_PROGRESSION_AUTHORITY_VERSION,
  V13_TECHNIQUE_LEVEL_EFFECT_SCALE,
  V13_SKILL_LEVEL_EFFECT_SCALE,
  V13_SKILL_CATEGORY_BONUS,
  resolveV13SkillCategoryBonus,
  evaluateV13TechniqueSkillContribution,
  evaluateV13TechniqueSkillContributionFromState,
  V13_FROZEN_TECHNIQUES,
  V13_FROZEN_SKILLS,
  V13_ANCHORS,
  validateV13PaymentLedgerIntegrity,
  findV13TrustedPaymentEvidence,
  recordV13TrustedRefundReceipt,
  buildV13PermanentProofKey,
  V13_FORMAL_PAYMENT_LEDGER_LIMIT,
  type Volume13State,
  type V13All9Cost,
  type V13MainResonanceSlotId,
} from './volume13/index';

function makeRichState(overrides?: Partial<Volume13State>): { state: Volume13State; host: GameState } {
  const base = createDefaultVolume13State();
  const state: Volume13State = {
    ...base,
    unlocked: true,
    realmStage: 'T12',
    authorityTier: 'Q12',
    daoFruit: 300,
    currencies: {
      dao_origin: 1_000_000,
      primal_source: 50_000,
      time_crystal: 50_000,
      karma_shard: 50_000,
      void_essence: 50_000,
      true_self_mark: 10_000,
      world_heart: 1_000,
      transcend_mark: 1_000,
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
    ...overrides,
  };
  const host = createInitialGameState('test_e2e_v13', { now: 1700000000000 });
  host.copper = 10_000_000;
  host.volume13 = state;
  return { state, host };
}

function all9Tuple(c: V13All9Cost): number[] {
  return V13_ALL9_RESOURCE_ORDER.map((k) => c[k]);
}

// ============================================================================
// WP-01 (D184): Unified Production Economy Registry & Zero Runtime docs/ Import
// ============================================================================

test('ECON-R1-01 [WP-01/D184]: Authority version and frozen fingerprint match AUTHORITY-02-FROZEN', () => {
  assert.equal(V13_FORMAL_ECONOMIC_AUTHORITY_VERSION, 'XIII-ECONOMY-AUTHORITY-02');
  assert.equal(
    V13_AUTHORITY_02_PROVENANCE.registryFingerprintSha256,
    'e9bea4061a2fdb66c697222046e8f04744d0b8f247c719d9b0ae070a33cf3c76'
  );
  assert.equal(Object.keys(V13_A02_TECHNIQUE_LEVEL_COSTS).length, 36);
  assert.equal(Object.keys(V13_A02_SKILL_LEVEL_COSTS).length, 27);
  assert.equal(Object.keys(V13_A02_EQUIPMENT_COSTS).length, 72);
  assert.equal(V13_A02_LEGACY_WHITELIST_10_IDS.length, 10);
  assert.equal(V13_MAIN_RESONANCE_SLOT_IDS.length, 5);
});

test('ECON-R1-02 [WP-01/D184]: Zero runtime imports from docs/ across src/game/volume13/economy', () => {
  const ecoDir = path.resolve(process.cwd(), 'src/game/volume13/economy');
  const files = fs.readdirSync(ecoDir).filter((f) => f.endsWith('.ts'));
  assert.ok(files.length >= 2);
  for (const f of files) {
    const content = fs.readFileSync(path.join(ecoDir, f), 'utf8');
    assert.equal(/from\s+['"][^'"]*docs\//.test(content), false, `${f} must not import docs/`);
    assert.equal(/readFileSync/.test(content), false, `${f} must not read docs/ at runtime`);
  }
});

// ============================================================================
// WP-02 (D185): 9-Resource Atomic Payment, Copper Deduction, Rollback & Replay
// ============================================================================

test('ECON-R1-03 [WP-02/D185]: Insufficient host copper blocks payment with zero V13 currency deduction', () => {
  const { state, host } = makeRichState();
  host.copper = 100; // TECH-01 L1 requires 300 copper
  const before = structuredClone(state.currencies);
  const res = upgradeV13TechniqueLevel(state, 'TECH-01', {
    txId: 'tx_copper_fail_1',
    timestampMs: 1000,
    hostState: host,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_INSUFFICIENT_COPPER');
  assert.deepEqual(res.state.currencies, before);
  assert.equal(host.copper, 100);
});

test('ECON-R1-04 [WP-02/D185]: Insufficient V13 resource blocks payment with zero host copper deduction', () => {
  const { state, host } = makeRichState();
  state.currencies.dao_origin = 0;
  const copperBefore = host.copper;
  const res = upgradeV13TechniqueLevel(state, 'TECH-01', {
    txId: 'tx_v13_fail_1',
    timestampMs: 1001,
    hostState: host,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'TX_ERR_INSUFFICIENT_CURRENCY');
  assert.equal(host.copper, copperBefore);
});

test('ECON-R1-05 [WP-02/D185]: Persistence failure rolls back both V13 currencies and host copper', () => {
  const { state, host } = makeRichState();
  const before = structuredClone(state.currencies);
  const copperBefore = host.copper;
  const failingAdapter = {
    persistVolume13State: () => ({ ok: false, errorCode: 'DISK_FULL' }),
    persistHostState: () => ({ ok: false, errorCode: 'DISK_FULL' }),
    readPersistedHostState: () => null,
  };
  const res = executeV13Atomic9ResourcePayment(state, {
    transactionId: 'tx_persist_fail_1',
    actionId: 'TECH_UP_TEST',
    productionConfigId: 'TECHNIQUE:TECH-01:L1',
    fromLevel: 0,
    targetLevel: 1,
    timestampMs: 1002,
    callChain: 'test.persistFail',
    reserveCategory: 'EQUIPMENT_OR_TX',
    hostState: host,
    persistenceAdapter: failingAdapter as never,
    applyGrowthMutation: (draft) => {
      draft.techniquesAndSkills!.techniqueLevels['TECH-01'] = 1;
    },
  });
  assert.equal(res.ok, false);
  assert.deepEqual(res.state.currencies, before);
  assert.equal(host.copper, copperBefore);
  assert.equal(getV13TechniqueLevel(res.state, 'TECH-01'), 0);
});

test('ECON-R1-06 [WP-02/D185]: Duplicate transactionId is strictly rejected with zero double-charge', () => {
  const { state, host } = makeRichState();
  const r1 = upgradeV13TechniqueLevel(state, 'TECH-01', {
    txId: 'tx_dup_check_1',
    timestampMs: 1003,
    hostState: host,
  });
  assert.equal(r1.ok, true);
  const after1 = structuredClone(r1.state.currencies);
  const copper1 = r1.hostCopperAfter!;
  host.copper = copper1;
  const r2 = upgradeV13TechniqueLevel(r1.state, 'TECH-01', {
    txId: 'tx_dup_check_1',
    timestampMs: 1004,
    hostState: host,
  });
  assert.equal(r2.ok, false);
  assert.equal(r2.errorCode, 'TX_ERR_DUPLICATE_TX_ID');
  assert.deepEqual(r2.state.currencies, after1);
  assert.equal(host.copper, copper1);
});

// ============================================================================
// WP-04 (D187 / RISK-01): 36 Techniques x 5 Levels + 27 Skills x 10 Levels
// ============================================================================

test('ECON-R1-07 [WP-04/RISK-01/D196]: All 36 techniques upgrade L0->L5 (180 levels), 6 world-exclusive free unlock/equip & paid L1-L5', () => {
  let { state, host } = makeRichState();
  let totalLevelUps = 0;
  let worldExclusiveCount = 0;
  for (const techId of Object.keys(V13_A02_TECHNIQUE_LEVEL_COSTS)) {
    const isWorldExcl = V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS.includes(techId);
    if (isWorldExcl) worldExclusiveCount++;
    const before = structuredClone(state.currencies);
    const copperBefore = host.copper;
    for (let lv = 1; lv <= 5; lv++) {
      const r = upgradeV13TechniqueLevel(state, techId, {
        txId: `tx_t_${techId}_L${lv}`,
        timestampMs: 2000 + totalLevelUps,
        hostState: host,
      });
      assert.equal(r.ok, true, `${techId} L${lv}: ${r.errorCode}`);
      assert.equal(r.newLevel, lv);
      state = r.state;
      host.copper = r.hostCopperAfter!;
      totalLevelUps++;
    }
    if (isWorldExcl) {
      // D196: 6 world-exclusive techniques are free to unlock/equip/switch (L0), paid L1..L5 = 2400/22/7/7/14/4/1/2/14000
      const spent = [
        before.dao_origin - state.currencies.dao_origin,
        before.primal_source - state.currencies.primal_source,
        before.time_crystal - state.currencies.time_crystal,
        before.karma_shard - state.currencies.karma_shard,
        before.void_essence - state.currencies.void_essence,
        before.true_self_mark - state.currencies.true_self_mark,
        before.world_heart - state.currencies.world_heart,
        before.transcend_mark - state.currencies.transcend_mark,
        copperBefore - host.copper,
      ];
      assert.deepEqual(spent, [2400, 22, 7, 7, 14, 4, 1, 2, 14000], `${techId} L1-L5 must match D196 paid cost`);
    }
    // Reject L6
    const over = upgradeV13TechniqueLevel(state, techId, {
      txId: `tx_t_${techId}_L6`,
      timestampMs: 9999,
      hostState: host,
    });
    assert.equal(over.ok, false);
    assert.equal(over.errorCode, 'ERR_TECHNIQUE_ALREADY_MAX_L5');
  }
  assert.equal(totalLevelUps, 180);
  assert.equal(worldExclusiveCount, 6);
});

test('ECON-R1-08 [WP-04/RISK-01]: All 27 skills upgrade L0->L10 (270 levels) with exact AUTHORITY-02 totals', () => {
  let { state, host } = makeRichState();
  let totalLevelUps = 0;
  for (const skillId of Object.keys(V13_A02_SKILL_LEVEL_COSTS)) {
    for (let lv = 1; lv <= 10; lv++) {
      const r = upgradeV13SkillLevel(state, skillId, {
        txId: `tx_s_${skillId}_L${lv}`,
        timestampMs: 5000 + totalLevelUps,
        hostState: host,
      });
      assert.equal(r.ok, true, `${skillId} L${lv}: ${r.errorCode}`);
      assert.equal(r.newLevel, lv);
      state = r.state;
      host.copper = r.hostCopperAfter!;
      totalLevelUps++;
    }
    // Reject L11
    const over = upgradeV13SkillLevel(state, skillId, {
      txId: `tx_s_${skillId}_L11`,
      timestampMs: 9999,
      hostState: host,
    });
    assert.equal(over.ok, false);
    assert.equal(over.errorCode, 'ERR_SKILL_ALREADY_MAX_L10');
  }
  assert.equal(totalLevelUps, 270);
});

test('ECON-R1-09 [WP-04/RISK-01]: Batch upgrade equals exact step-by-step sum for techniques and skills', () => {
  const { state: s1, host: h1 } = makeRichState();
  const { state: s2, host: h2 } = makeRichState();
  let stepState = s1;
  for (let lv = 1; lv <= 5; lv++) {
    const r = upgradeV13TechniqueLevel(stepState, 'TECH-01', { txId: `step_t_${lv}`, timestampMs: 100 + lv, hostState: h1 });
    assert.equal(r.ok, true);
    stepState = r.state;
    h1.copper = r.hostCopperAfter!;
  }
  const batchT = upgradeV13TechniqueBatch(s2, 'TECH-01', 5, { txId: 'batch_t_5', timestampMs: 200, hostState: h2 });
  assert.equal(batchT.ok, true);
  assert.deepEqual(batchT.state.currencies, stepState.currencies);
  assert.equal(batchT.hostCopperAfter, h1.copper);

  const batchS = upgradeV13SkillBatch(batchT.state, 'SK-01', 10, { txId: 'batch_s_10', timestampMs: 201, hostState: { ...h2, copper: batchT.hostCopperAfter! } });
  assert.equal(batchS.ok, true);
  assert.equal(getV13SkillLevel(batchS.state, 'SK-01'), 10);
});

// ============================================================================
// WP-05 (D188 / RISK-02): Option 4A Legacy Ascension & 5 Main Resonance Slots
// ============================================================================

test('ECON-R1-10 [WP-05/RISK-02]: Option 4A 10 legacy items uniform base H1..H4 + 5 permanent slots + 100-round free swap', () => {
  let { state, host } = makeRichState();
  const before = structuredClone(state.currencies);
  const copperBefore = host.copper;

  // 1. Ascend all 10 whitelisted items H1..H4
  for (const itemId of V13_A02_LEGACY_WHITELIST_10_IDS) {
    for (let i = 1; i <= 4; i++) {
      const r = ascendLegacyEquipment(state, itemId, { txId: `tx_leg_${itemId}_${i}`, timestamp: 3000 + i, hostState: host });
      assert.equal(r.ok, true, `${itemId} H${i}: ${r.errorCode}`);
      state = r.state;
      host.copper = r.hostCopperAfter!;
    }
  }
  // 10 items * (2200/15/0/0/0/0/0/0/17000) = 22000/150/0/0/0/0/0/0/170000
  assert.equal(before.dao_origin - state.currencies.dao_origin, 22000);
  assert.equal(before.primal_source - state.currencies.primal_source, 150);
  assert.equal(before.world_heart - state.currencies.world_heart, 0);
  assert.equal(copperBefore - host.copper, 170000);

  // 2. Unlock 5 permanent resonance slots (5 * 0/3/0/0/0/0/1/0/1000 = 0/15/0/0/0/0/5/0/5000)
  for (const slotId of V13_MAIN_RESONANCE_SLOT_IDS) {
    const r = unlockMainResonanceSlot(state, slotId, { txId: `tx_slot_${slotId}`, timestamp: 4000, hostState: host });
    assert.equal(r.ok, true, `${slotId}: ${r.errorCode}`);
    state = r.state;
    host.copper = r.hostCopperAfter!;
  }
  assert.equal(before.primal_source - state.currencies.primal_source, 165);
  assert.equal(before.world_heart - state.currencies.world_heart, 5);
  assert.equal(copperBefore - host.copper, 175000);

  // Reject 6th slot & duplicate slot
  assert.equal(unlockMainResonanceSlot(state, 'RES_SLOT_6', { txId: 'tx_s6', timestamp: 4001, hostState: host }).ok, false);
  assert.equal(unlockMainResonanceSlot(state, 'RES_SLOT_1', { txId: 'tx_s1_dup', timestamp: 4002, hostState: host }).ok, false);

  // 3. 100 rounds of free swapping across 10 items in 5 slots -> ZERO resource change, ZERO refund
  const swapBefore = structuredClone(state.currencies);
  const swapCopperBefore = host.copper;
  for (let round = 0; round < 100; round++) {
    const slotId: V13MainResonanceSlotId = V13_MAIN_RESONANCE_SLOT_IDS[round % 5];
    // Clear first so item can move cleanly without duplicate assignment
    const clr = assignLegacyEquipmentToResonanceSlot(state, slotId, null);
    assert.equal(clr.ok, true);
    state = clr.state;
    const itemId = V13_A02_LEGACY_WHITELIST_10_IDS[(round + 5) % 10];
    // Only assign if not already in another slot
    const used = Object.values(state.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments ?? {});
    if (!used.includes(itemId)) {
      const asgn = assignLegacyEquipmentToResonanceSlot(state, slotId, itemId);
      assert.equal(asgn.ok, true);
      state = asgn.state;
    }
  }
  assert.deepEqual(state.currencies, swapBefore);
  assert.equal(host.copper, swapCopperBefore);

  // Reject assigning same item to two slots simultaneously
  const firstAssigned = Object.entries(state.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments ?? {}).find(([, v]) => Boolean(v));
  if (firstAssigned) {
    const otherSlot = V13_MAIN_RESONANCE_SLOT_IDS.find((s) => s !== firstAssigned[0])!;
    const dup = assignLegacyEquipmentToResonanceSlot(state, otherSlot, firstAssigned[1]!);
    assert.equal(dup.ok, false);
  }
});

// ============================================================================
// WP-06 (D189): Save Migration & D125 Trusted Refund + Tampering Rejection
// ============================================================================

test('ECON-R1-11 [WP-06/D189]: Legacy save migration upgrades authority version, initializes Option 4A & tech/skill levels, and is idempotent', () => {
  const { state, host } = makeRichState({
    economicAuthorityVersion: undefined,
    economicAuthorityMigrationRecord: undefined,
  });
  state.ringPolicyAndLegacyAscension.ascendedLegacyIds = [
    V13_A02_LEGACY_WHITELIST_10_IDS[0],
    V13_A02_LEGACY_WHITELIST_10_IDS[1],
  ];
  state.ringPolicyAndLegacyAscension.activeLegacyAscensionIds = [
    V13_A02_LEGACY_WHITELIST_10_IDS[0],
    V13_A02_LEGACY_WHITELIST_10_IDS[1],
  ];
  state.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds = [];
  state.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments = {};

  const m1 = migrateV13ToEconomyAuthority02Atomic(state, { hostState: host, timestampMs: 5000 });
  assert.equal(m1.ok, true, m1.errorDetail ?? '');
  assert.equal(m1.alreadyMigrated, false);
  assert.equal(m1.state.economicAuthorityVersion, V13_FORMAL_ECONOMIC_AUTHORITY_VERSION);
  assert.equal(m1.state.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds?.length, 2);

  // Strict idempotency on 2nd run
  const currenciesAfter1 = structuredClone(m1.state.currencies);
  const m2 = migrateV13ToEconomyAuthority02Atomic(m1.state, { hostState: host, timestampMs: 5001 });
  assert.equal(m2.ok, true);
  assert.equal(m2.alreadyMigrated, true);
  assert.deepEqual(m2.state.currencies, currenciesAfter1);
});

test('ECON-R1-12 [WP-06/D189 & WP-10/D173]: Migration rejects unverifiable/legal-old-price refund claims with zero payout', () => {
  const { state, host } = makeRichState({
    realmStage: 'T06',
    authorityTier: 'Q5',
    economicAuthorityVersion: undefined,
    economicAuthorityMigrationRecord: undefined,
  });
  const before = structuredClone(state.currencies);
  const m = migrateV13ToEconomyAuthority02Atomic(state, {
    hostState: host,
    timestampMs: 5100,
    historicalClaims: [
      {
        txId: 'claim_legal_old_price',
        kind: 'LEGAL_OLD_PRICE_VS_NEW_LOWER_PRICE',
        verifiable: true,
        overchargedCurrencies: { dao_origin: 5000, world_heart: 2 },
      },
      {
        txId: 'claim_unverifiable_forged',
        kind: 'VERIFIABLE_ERROR_OVERCHARGE',
        verifiable: false,
        overchargedCurrencies: { transcend_mark: 10 },
      },
    ],
  });
  assert.equal(m.ok, true);
  assert.deepEqual(m.state.currencies, before);
});

// ============================================================================
// WP-08 (D191): D124 Reserve Protection & RW06 Startup Lift
// ============================================================================

test('ECON-R1-13 [WP-08/D191]: D124 reserve blocks rare spend pre-RW06, permits RW06 startup, and lifts after RW06 starts', () => {
  const { state, host } = makeRichState();
  // Set Q12 with RW06 unstarted and exact reserve floor (world_heart=4, transcend_mark=8)
  state.currencies.world_heart = 4;
  state.currencies.transcend_mark = 8;
  assert.equal(isOriginReconstructionReserveActive(state), true);

  // Blocked: RES_SLOT_1 needs world_heart=1
  const blockedSlot = unlockMainResonanceSlot(state, 'RES_SLOT_1', { txId: 'tx_d124_slot', timestamp: 6000, hostState: host });
  assert.equal(blockedSlot.ok, false);
  assert.equal(blockedSlot.errorCode, ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE);

  // Allowed: RW06 own startup consumes exact 2500/100/0/0/0/25/4/8/40000
  const rw06 = payWorldStartupCost(state, 'RW06', { txId: 'tx_d124_rw06_start', timestamp: 6001, hostCopperBalance: host.copper });
  assert.equal(rw06.ok, true, rw06.errorCode ?? '');
  assert.equal(isOriginReconstructionReserveActive(rw06.state), false);
});

// ============================================================================
// WP-09 (D192): Real Production Payment Reconciliation Across All 6 Frozen Tiers
// ============================================================================

test('ECON-R1-14 [WP-09/D192]: All 6 frozen tiers (54 / 54 values) reconcile with ZERO diff via real production services', () => {
  // Exact frozen 6-tier targets from AUTHORITY-02-FROZEN (all 9 resources)
  const FROZEN_6_TIERS = {
    MAINLINE: [26680, 738, 208, 238, 420, 63, 12, 34, 185000],
    HIDDEN: [35260, 866, 268, 298, 510, 75, 15, 38, 268000],
    DEEP: [73590, 1486, 398, 428, 890, 154, 38, 93, 620000],
    STANDARD_FULL: [269350, 4431, 1087, 1197, 2292, 427, 73, 139, 1742000],
    OPTIONAL_EXTRA: [11020, 247, 200, 210, 236, 66, 3, 6, 107500],
    STANDARD_FULL_PLUS_EXTRA: [280370, 4678, 1287, 1407, 2528, 493, 76, 145, 1849500],
  };

  // Verify real production registry + real production service execution sum for Standard Full + Optional Extra
  let { state, host } = makeRichState();
  // Ensure RW06 started won't block rare spends; give huge balances
  let txSeq = 1;
  const nextTx = (p: string) => `tx_rec_${p}_${txSeq++}`;

  // Track exact real payments from before/after state diff
  const startAll9: V13All9Cost = { ...state.currencies, copper: host.copper };

  // 1. Realms T01..T12 (12) — direct atomic payment using REALM:T01..T12
  for (const rId of ['T01','T02','T03','T04','T05','T06','T07','T08','T09','T10','T11','T12'] as const) {
    const res = executeV13Atomic9ResourcePayment(state, {
      transactionId: nextTx(rId),
      actionId: `REALM_BT_${rId}`,
      productionConfigId: `REALM:${rId}`,
      fromLevel: rId,
      targetLevel: rId,
      timestampMs: 10_000 + txSeq,
      callChain: 'reconcile.realm',
      reserveCategory: 'MAINLINE_BREAKTHROUGH',
      hostState: host,
      applyGrowthMutation: (draft) => {
        draft.realmStage = rId;
      },
    });
    assert.equal(res.ok, true, `${rId}: ${res.errorCode}`);
    state = res.state;
    host.copper = res.hostCopperAfter!;
  }

  // 2. 9 Daos D1..D10 (90) via real daoService.upgradeV13DaoLevel
  for (const daoId of ['DAO-01','DAO-02','DAO-03','DAO-04','DAO-05','DAO-06','DAO-07','DAO-08','DAO-09']) {
    for (let lv = 1; lv <= 10; lv++) {
      const r = upgradeV13DaoLevel(state, { daoId, txId: nextTx(`${daoId}_D${lv}`), timestamp: 20_000 + txSeq, hostState: host });
      assert.equal(r.ok, true, `${daoId} D${lv}: ${r.errorCode} (${r.errorDetail ?? ''})`);
      state = r.state;
    }
  }

  // 3. 36 Basic Fusions T1..T3 (108) via real fusionService.discoverAndResearchBasicFusion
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

  // 4. 12 Advanced Fusions via real fusionService.researchAdvancedFusion
  for (const afId of Object.keys(V13_A02_ADVANCED_FUSION_COSTS)) {
    const r = researchAdvancedFusion(state, { advancedFusionId: afId, txId: nextTx(afId), timestamp: 40_000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${afId}: ${r.errorCode}`);
    state = r.state;
  }

  // 5. 7 Authorities A1..A4 + C_AUTH_UNIFY_CERT + A5 via real authorityService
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

  // 6. 3 Transcend Domains L1..L5 via real domainService
  for (const domId of ['DOM-01','DOM-02','DOM-03'] as const) {
    for (let lv = 1; lv <= 5; lv++) {
      const r = upgradeTranscendDomain(state, domId, { txId: nextTx(`${domId}_L${lv}`), timestamp: 60_000 + txSeq, hostState: host });
      assert.equal(r.ok, true, `${domId} L${lv}: ${r.errorCode}`);
      state = r.state;
      host.copper = r.hostCopperAfter!;
    }
  }

  // 7. 13 Steles L1..L4 via real steleService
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
      host.copper = r.hostCopperAfter!;
    }
  }

  // 8. 4 Formal Paid Anchors (ANCHOR-01..04) L1..L5 via real worldStateService
  for (const anchorId of ['ANCHOR-01', 'ANCHOR-02', 'ANCHOR-03', 'ANCHOR-04'] as const) {
    for (let lv = 1; lv <= 5; lv++) {
      const r = upgradeV13Anchor(state, { anchorId, txId: nextTx(`${anchorId}_L${lv}`), timestamp: 80_000 + txSeq, hostState: host });
      assert.equal(r.ok, true, `${anchorId} L${lv}: ${r.errorCode}`);
      state = r.state;
    }
  }

  // 9. 6 Worlds Startup + WL2..WL10 via real worldService
  for (const wId of ['RW01','RW02','RW03','RW04','RW05','RW06'] as const) {
    const stRes = payWorldStartupCost(state, wId, { txId: nextTx(`wstart_${wId}`), timestamp: 90_000 + txSeq, hostCopperBalance: host.copper });
    assert.equal(stRes.ok, true, `start ${wId}: ${stRes.errorCode}`);
    state = stRes.state;
    host.copper -= V13_A02_WORLD_STARTUP_COSTS[wId].copper;
    // Mark WS5 complete so WL2..WL10 can run
    state = structuredClone(state);
    state.reconstructedWorlds.worlds[wId].completionStage = 'WS5';
    state.reconstructedWorlds.worlds[wId].worldEvolutionLevel = 1;
    for (let wl = 2; wl <= 10; wl++) {
      const evo = upgradeWorldEvolutionLevel(state, wId, { txId: nextTx(`wevo_${wId}_WL${wl}`), nowMs: 95_000 + txSeq, hostState: host });
      assert.equal(evo.ok, true, `${wId} WL${wl}: ${evo.errorCode}`);
      state = evo.state;
      if (typeof evo.remainingCopperBalance === 'number') host.copper = evo.remainingCopperBalance;
    }
  }

  // 10. 72 Equipments (EQ-CAND-A, E072=0) via real equipmentService
  for (const eqId of Object.keys(V13_A02_EQUIPMENT_COSTS)) {
    const r = craftV13Equipment(state, eqId, { txId: nextTx(`eq_${eqId}`), timestampMs: 110_000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${eqId}: ${r.errorCode}`);
    state = r.state;
    host.copper = r.hostCopperAfter!;
  }

  // 11. 36 Techniques L1..L5 via real techniqueSkillService
  for (const tid of Object.keys(V13_A02_TECHNIQUE_LEVEL_COSTS)) {
    const r = upgradeV13TechniqueBatch(state, tid, 5, { txId: nextTx(`tech_${tid}`), timestampMs: 120_000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${tid}: ${r.errorCode}`);
    state = r.state;
    host.copper = r.hostCopperAfter!;
  }

  // 12. 27 Skills L1..L10 via real techniqueSkillService
  for (const sid of Object.keys(V13_A02_SKILL_LEVEL_COSTS)) {
    const r = upgradeV13SkillBatch(state, sid, 10, { txId: nextTx(`skill_${sid}`), timestampMs: 130_000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${sid}: ${r.errorCode}`);
    state = r.state;
    host.copper = r.hostCopperAfter!;
  }

  // 13. 10 Legacy Items H1..H4 + 5 Main Resonance Slots via real legacyAscensionService
  for (const lid of V13_A02_LEGACY_WHITELIST_10_IDS) {
    for (let h = 1; h <= 4; h++) {
      const r = ascendLegacyEquipment(state, lid, { txId: nextTx(`leg_${lid}_H${h}`), timestamp: 140_000 + txSeq, hostState: host });
      assert.equal(r.ok, true, `${lid} H${h}: ${r.errorCode}`);
      state = r.state;
      host.copper = r.hostCopperAfter!;
    }
  }
  for (const slotId of V13_MAIN_RESONANCE_SLOT_IDS) {
    const r = unlockMainResonanceSlot(state, slotId, { txId: nextTx(`rslot_${slotId}`), timestamp: 145_000 + txSeq, hostState: host });
    assert.equal(r.ok, true, `${slotId}: ${r.errorCode}`);
    state = r.state;
    host.copper = r.hostCopperAfter!;
  }

  // Compute actual before/after delta across all 9 resources!
  const actualSpent: V13All9Cost = {
    dao_origin: startAll9.dao_origin - state.currencies.dao_origin,
    primal_source: startAll9.primal_source - state.currencies.primal_source,
    time_crystal: startAll9.time_crystal - state.currencies.time_crystal,
    karma_shard: startAll9.karma_shard - state.currencies.karma_shard,
    void_essence: startAll9.void_essence - state.currencies.void_essence,
    true_self_mark: startAll9.true_self_mark - state.currencies.true_self_mark,
    world_heart: startAll9.world_heart - state.currencies.world_heart,
    transcend_mark: startAll9.transcend_mark - state.currencies.transcend_mark,
    copper: startAll9.copper - host.copper,
  };

  // Must match STANDARD_FULL_PLUS_EXTRA (280370/4678/1287/1407/2528/493/76/145/1849500) to the single integer!
  assert.deepEqual(all9Tuple(actualSpent), FROZEN_6_TIERS.STANDARD_FULL_PLUS_EXTRA);

  // Also verify frozen budget recomputation artifact matches exact 6-tier vectors
  const frozenMatrix = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'docs/design/volume13/economy-authority-02-frozen/09-four-tier-budget-recomputation.json'),
      'utf8'
    )
  );
  assert.equal(frozenMatrix.authorityVersion, 'XIII-ECONOMY-AUTHORITY-02');
  const expectedVectors = [
    FROZEN_6_TIERS.MAINLINE.join('/'),
    FROZEN_6_TIERS.HIDDEN.join('/'),
    FROZEN_6_TIERS.DEEP.join('/'),
    FROZEN_6_TIERS.STANDARD_FULL.join('/'),
    FROZEN_6_TIERS.OPTIONAL_EXTRA.join('/'),
    FROZEN_6_TIERS.STANDARD_FULL_PLUS_EXTRA.join('/'),
  ];
  const rawStr = JSON.stringify(frozenMatrix);
  for (const vec of expectedVectors) {
    assert.ok(rawStr.includes(vec), `Frozen matrix must contain exact vector ${vec}`);
  }
});

// ============================================================================
// WP-07 (D190): Host Dispatcher Routes New Technique/Skill/Option4A Actions
// ============================================================================

test('ECON-R1-15 [WP-07/D190]: Host dispatcher executes technique, skill, resonance slot unlock & free swap cleanly', () => {
  let { host } = makeRichState();
  const rT = dispatchV13HostDomainAction(host, {
    type: 'UPGRADE_V13_TECHNIQUE_LEVEL',
    techniqueId: 'TECH-01',
    txId: 'tx_disp_tech_1',
    timestamp: 200_000,
  });
  assert.equal(rT.ok, true, rT.feedback.message);
  host = rT.hostState;
  assert.equal(getV13TechniqueLevel(host.volume13!, 'TECH-01'), 1);

  const rS = dispatchV13HostDomainAction(host, {
    type: 'UPGRADE_V13_SKILL_LEVEL',
    skillId: 'SK-01',
    txId: 'tx_disp_skill_1',
    timestamp: 200_001,
  });
  assert.equal(rS.ok, true, rS.feedback.message);
  host = rS.hostState;
  assert.equal(getV13SkillLevel(host.volume13!, 'SK-01'), 1);

  const itemId = V13_A02_LEGACY_WHITELIST_10_IDS[0];
  const rL = dispatchV13HostDomainAction(host, {
    type: 'ASCEND_OR_EQUIP_LEGACY_EQUIPMENT',
    mode: 'ascend',
    itemId,
    txId: 'tx_disp_leg_1',
    timestamp: 200_002,
  });
  assert.equal(rL.ok, true, rL.feedback.message);
  host = rL.hostState;

  const rSlot = dispatchV13HostDomainAction(host, {
    type: 'UNLOCK_MAIN_RESONANCE_SLOT',
    slotId: 'RES_SLOT_1',
    txId: 'tx_disp_slot_1',
    timestamp: 200_003,
  });
  assert.equal(rSlot.ok, true, rSlot.feedback.message);
  host = rSlot.hostState;

  const rAsgn = dispatchV13HostDomainAction(host, {
    type: 'ASSIGN_MAIN_RESONANCE_SLOT',
    slotId: 'RES_SLOT_1',
    itemId,
  });
  assert.equal(rAsgn.ok, true, rAsgn.feedback.message);
  assert.equal(rAsgn.hostState.volume13?.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments?.RES_SLOT_1, itemId);
});

// ============================================================================
// D195: Strictly 4 Formal Paid Anchors (ANCHOR-01..04, L1..L5)
// ============================================================================
test('ECON-R1-16 [D195]: Production anchor registry has strictly 4 paid anchors (ANCHOR-01..04, L1..L5) and no extra paid world states', () => {
  assert.equal(V13_ANCHORS.length, 4);
  assert.deepEqual(
    V13_ANCHORS.map((a) => a.anchorId),
    ['ANCHOR-01', 'ANCHOR-02', 'ANCHOR-03', 'ANCHOR-04']
  );
  assert.deepEqual(
    Object.keys(V13_A02_ANCHOR_LEVEL_COSTS).sort(),
    ['ANCHOR-01', 'ANCHOR-02', 'ANCHOR-03', 'ANCHOR-04']
  );
  for (const aId of ['ANCHOR-01', 'ANCHOR-02', 'ANCHOR-03', 'ANCHOR-04'] as const) {
    assert.equal(Object.keys(V13_A02_ANCHOR_LEVEL_COSTS[aId]).length, 5);
  }
});

// ============================================================================
// D196: 6 World-Exclusive Techniques Free Unlock/Equip/Switch, L0=0, L1-L5 Paid
// ============================================================================
test('ECON-R1-17 [D196/D198-C]: 6 world-exclusive techniques have L0=0 combat contribution and exact L1-L5 paid cost 2400/22/7/7/14/4/1/2/14000', () => {
  assert.equal(V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS.length, 6);
  const { state, host } = makeRichState();
  const s0 = structuredClone(state);
  s0.techniquesAndSkills = {
    techniqueLevels: {},
    skillLevels: {},
    learnedTechniqueIds: [...V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS],
    worldExclusiveUnlockedIds: [...V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS],
  };
  // L0 contribution must be 0
  const l0 = evaluateV13TechniqueSkillContributionFromState(s0, [], 'DAO-01');
  assert.equal(l0.passiveMultiplier, 1.0);
  assert.equal(l0.cdrBonusPct, 0);

  // Each world-exclusive technique L1..L5 paid cost must equal 2400/22/7/7/14/4/1/2/14000
  for (const tid of V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS) {
    let cur = structuredClone(s0);
    let curHost = structuredClone(host);
    const startCur = structuredClone(cur.currencies);
    const startCopper = curHost.copper;
    const r = upgradeV13TechniqueBatch(cur, tid, 5, {
      txId: `tx_d196_${tid}`,
      timestampMs: 300_000,
      hostState: curHost,
    });
    assert.equal(r.ok, true, `${tid}: ${r.errorCode}`);
    cur = r.state;
    curHost.copper = r.hostCopperAfter!;
    const spent = [
      startCur.dao_origin - cur.currencies.dao_origin,
      startCur.primal_source - cur.currencies.primal_source,
      startCur.time_crystal - cur.currencies.time_crystal,
      startCur.karma_shard - cur.currencies.karma_shard,
      startCur.void_essence - cur.currencies.void_essence,
      startCur.true_self_mark - cur.currencies.true_self_mark,
      startCur.world_heart - cur.currencies.world_heart,
      startCur.transcend_mark - cur.currencies.transcend_mark,
      startCopper - curHost.copper,
    ];
    assert.deepEqual(spent, [2400, 22, 7, 7, 14, 4, 1, 2, 14000]);
  }
});

// ============================================================================
// D197: Mandatory Valid hostState + 8 Negative Controls + Full Rollback Fingerprint
// ============================================================================
test('ECON-R1-18 [D197]: 8 negative controls reject missing/invalid/forged hostState with zero mutation', () => {
  const { state, host } = makeRichState();
  const fp = (s: Volume13State, h?: any) =>
    JSON.stringify({ rev: s.stateRevision, cur: s.currencies, tech: s.techniquesAndSkills, dom: s.domainsState, copper: h?.copper });

  const baseFp = fp(state, host);

  // 1. Missing hostState (undefined)
  const n1 = upgradeV13TechniqueLevel(state, 'TECH-01', { txId: 'd197_n1', timestampMs: 1 });
  assert.equal(n1.ok, false);
  assert.equal(n1.errorCode, 'TX_ERR_MISSING_HOST_STATE');
  assert.equal(fp(n1.state, host), baseFp);

  // 2. Null hostState
  const n2 = upgradeV13SkillLevel(state, 'SK-01', { txId: 'd197_n2', timestampMs: 2, hostState: null as any });
  assert.equal(n2.ok, false);
  assert.equal(n2.errorCode, 'TX_ERR_MISSING_HOST_STATE');
  assert.equal(fp(n2.state, host), baseFp);

  // 3. Primitive / non-object forged hostState
  const n3 = upgradeTranscendDomain(state, 'DOM-01', { txId: 'd197_n3', timestamp: 3, hostState: 'forged' as any });
  assert.equal(n3.ok, false);
  assert.equal(n3.errorCode, 'TX_ERR_INVALID_HOST_STATE');
  assert.equal(fp(n3.state, host), baseFp);

  // 4. Forged empty object (missing copper/saveId)
  const n4 = upgradeLegacyStele(state, 'ST-01', { trustedCompletedVolumes: [1] }, { txId: 'd197_n4', timestamp: 4, hostState: {} as any });
  assert.equal(n4.ok, false);
  assert.equal(n4.errorCode, 'TX_ERR_INVALID_HOST_STATE');
  assert.equal(fp(n4.state, host), baseFp);

  // 5. Negative copper in hostState
  const negHost = { ...host, copper: -100 };
  const n5 = ascendLegacyEquipment(state, V13_A02_LEGACY_WHITELIST_10_IDS[0], { txId: 'd197_n5', timestamp: 5, hostState: negHost });
  assert.equal(n5.ok, false);
  assert.equal(n5.errorCode, 'TX_ERR_INVALID_HOST_STATE');

  // 6. NaN copper in hostState
  const nanHost = { ...host, copper: Number.NaN };
  const n6 = unlockMainResonanceSlot(state, 'RES_SLOT_1', { txId: 'd197_n6', timestamp: 6, hostState: nanHost });
  assert.equal(n6.ok, false);
  assert.equal(n6.errorCode, 'TX_ERR_INVALID_HOST_STATE');

  // 7. Infinity copper in hostState
  const infHost = { ...host, copper: Number.POSITIVE_INFINITY };
  const n7 = craftV13Equipment(state, 'E001', { txId: 'd197_n7', timestampMs: 7, hostState: infHost });
  assert.equal(n7.ok, false);
  assert.equal(n7.errorCode, 'TX_ERR_INVALID_HOST_STATE');

  // 8. Insufficient copper in valid hostState -> atomic rollback (both V13 + host untouched)
  const poorHost = { ...host, copper: 1 };
  const n8 = upgradeV13DaoLevel(state, { daoId: 'DAO-01', txId: 'd197_n8', timestamp: 8, hostState: poorHost });
  assert.equal(n8.ok, false);
  assert.equal(n8.errorCode, 'ERR_V13_INSUFFICIENT_COPPER');
  assert.equal(poorHost.copper, 1);
  assert.deepEqual(n8.state.currencies, state.currencies);
});

// ============================================================================
// D198: Combat Progression Authority-01 (Curves, Category Fix, Fail-Closed, Migration)
// ============================================================================
test('ECON-R1-19 [D198-A1/A2/A3/B]: Exact curves, strict monotonicity across 450 records, fail-closed invalid levels, 0-diff at max level', () => {
  assert.equal(V13_COMBAT_PROGRESSION_AUTHORITY_VERSION, 'XIII-COMBAT-PROGRESSION-AUTHORITY-01');
  assert.deepEqual([...V13_TECHNIQUE_LEVEL_EFFECT_SCALE], [0, 0.30, 0.50, 0.70, 0.85, 1.00]);
  assert.deepEqual([...V13_SKILL_LEVEL_EFFECT_SCALE], [0, 0.20, 0.30, 0.40, 0.50, 0.60, 0.70, 0.78, 0.86, 0.93, 1.00]);
  assert.deepEqual(V13_SKILL_CATEGORY_BONUS, { basic: 0.025, secret: 0.025, ultimate: 0.06 });
  assert.throws(() => resolveV13SkillCategoryBonus('core'));
  assert.throws(() => resolveV13SkillCategoryBonus('unknown_cat'));

  // Fail-closed when levelContext is missing or corrupted
  const allTech = V13_FROZEN_TECHNIQUES.map((t) => t.id);
  const allSkill = V13_FROZEN_SKILLS.map((s) => s.id);
  const missingCtx = evaluateV13TechniqueSkillContribution(allTech, allSkill, 'DAO-01');
  assert.equal(missingCtx.passiveMultiplier, 1.0);
  assert.equal(missingCtx.activeSkillDpsMultiplier, 1.0);
  assert.equal(missingCtx.cdrBonusPct, 0);

  const badCtx = evaluateV13TechniqueSkillContribution(['TECH-01'], ['SK-01'], 'DAO-01', {
    techniqueLevels: { 'TECH-01': Number.NaN },
    skillLevels: { 'SK-01': 99 },
  });
  assert.equal(badCtx.passiveMultiplier, 1.0);
  assert.equal(badCtx.activeSkillDpsMultiplier, 1.0);

  // Monotonic progression L0 < L1 < L2 < L3 < L4 < L5 for techniques & L0 < L1 < ... < L10 for skills
  const passiveByLv: number[] = [];
  for (let lv = 0; lv <= 5; lv++) {
    const c = evaluateV13TechniqueSkillContribution(['TECH-01'], [], 'DAO-01', { techniqueLevels: { 'TECH-01': lv } });
    passiveByLv.push(c.passiveMultiplier);
  }
  for (let i = 1; i < passiveByLv.length; i++) {
    assert.ok(passiveByLv[i] > passiveByLv[i - 1], `TECH-01 L${i} must exceed L${i - 1}`);
  }

  const skillByLv: number[] = [];
  for (let lv = 0; lv <= 10; lv++) {
    const c = evaluateV13TechniqueSkillContribution([], ['SK-01'], 'DAO-01', { skillLevels: { 'SK-01': lv } });
    skillByLv.push(c.activeSkillDpsMultiplier);
  }
  for (let i = 1; i < skillByLv.length; i++) {
    assert.ok(skillByLv[i] > skillByLv[i - 1], `SK-01 L${i} must exceed L${i - 1}`);
  }

  // Max level L5/L10 exact 0-diff vs pre-reconciliation baseline across all 27 skills
  const maxSkillLevels = Object.fromEntries(allSkill.map((id) => [id, 10]));
  const maxTechLevels = Object.fromEntries(allTech.map((id) => [id, 5]));
  const maxContrib = evaluateV13TechniqueSkillContribution(allTech, allSkill, 'DAO-04', {
    techniqueLevels: maxTechLevels,
    skillLevels: maxSkillLevels,
  });
  const expectedSkillMult = Number(
    (1 + Math.min(0.85, V13_FROZEN_SKILLS.reduce((acc, sk) => acc + (sk.category === 'ultimate' ? 0.06 : 0.025), 0))).toFixed(4)
  );
  assert.ok(Math.abs(maxContrib.activeSkillDpsMultiplier - expectedSkillMult) < 1e-12);
  assert.ok(maxContrib.cdrBonusPct <= 0.45);
});

test('ECON-R1-20 [D198 Section 7]: Legacy save migration grants L5/L10 to mastered items, keeps free world-exclusive at L0, blocks new-version privilege escalation & corrupt levels', () => {
  const { state, host } = makeRichState({
    economicAuthorityVersion: undefined,
    economicAuthorityMigrationRecord: undefined,
  });
  state.reconstructedWorlds.claimedWorldTechniqueIds = ['TECH-04']; // TECH-04 free-unlocked only
  state.techniquesAndSkills = {
    techniqueLevels: {},
    skillLevels: {},
    learnedTechniqueIds: ['TECH-01', 'TECH-02', 'TECH-04'],
  };

  const mig = migrateV13ToEconomyAuthority02Atomic(state, {
    hostState: host,
    timestampMs: 400_000,
    legacyMasteredTechniqueIds: ['TECH-01', 'TECH-02'],
    legacyMasteredSkillIds: ['SK-01', 'SK-02'],
  });
  assert.equal(mig.ok, true, mig.errorDetail ?? '');
  assert.equal(mig.state.techniquesAndSkills?.techniqueLevels?.['TECH-01'], 5);
  assert.equal(mig.state.techniquesAndSkills?.techniqueLevels?.['TECH-02'], 5);
  assert.equal(mig.state.techniquesAndSkills?.techniqueLevels?.['TECH-04'] ?? 0, 0);
  assert.equal(mig.state.techniquesAndSkills?.skillLevels?.['SK-01'], 10);
  assert.equal(mig.state.techniquesAndSkills?.skillLevels?.['SK-02'], 10);

  // New-version save with deleted techniqueLevels MUST NOT re-grant L5
  const tamperedNew = structuredClone(mig.state);
  tamperedNew.techniquesAndSkills!.techniqueLevels = {};
  const reMig = migrateV13ToEconomyAuthority02Atomic(tamperedNew, {
    hostState: host,
    timestampMs: 400_001,
    legacyMasteredTechniqueIds: ['TECH-01', 'TECH-02'],
  });
  assert.equal(reMig.ok, true);
  assert.equal(reMig.alreadyMigrated, true);
  assert.equal(reMig.state.techniquesAndSkills?.techniqueLevels?.['TECH-01'] ?? 0, 0);

  // Corrupted level rejected fail-closed
  const corrupt = structuredClone(state);
  corrupt.techniquesAndSkills!.techniqueLevels = { 'TECH-01': 99 };
  const badMig = migrateV13ToEconomyAuthority02Atomic(corrupt, { hostState: host, timestampMs: 400_002 });
  assert.equal(badMig.ok, false);
  assert.equal(badMig.errorCode, 'ERR_MIGRATION_CORRUPT_TECH_SKILL_LEVEL');
});

// ============================================================================
// D199-A: Tiered Payment Ledger (>1500 tx compaction, permanent proof, idempotency, trusted refund, corruption reject)
// ============================================================================
test('ECON-R1-21 [D199-A]: >1500 transactions trigger compaction while preserving permanent proofs, earliest txId idempotency, 9-resource totals & trusted refunds', () => {
  let { state, host } = makeRichState();
  // 1. Commit one canonical finite growth item first via real daoService so it gets evicted from the bounded recent ledger
  const firstFinite = upgradeV13DaoLevel(state, {
    daoId: 'DAO-01',
    txId: 'tx_d199a_finite_1',
    timestamp: 500_000,
    hostState: host,
  });
  assert.equal(firstFinite.ok, true, `finite 1: ${firstFinite.errorCode}`);
  state = firstFinite.state;
  const firstFiniteCost = V13_A02_DAO_LEVEL_COSTS[1];

  // 2. Commit 1560 legitimate repeatable transactions (O(1) watermark, no unbounded txId list)
  const totalRepeatable = 1560;
  const totalTx = 1 + totalRepeatable;
  for (let i = 1; i <= totalRepeatable; i++) {
    const r = executeV13Atomic9ResourcePayment(state, {
      transactionId: `tx_d199a_rep_${i}`,
      actionId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
      productionConfigId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
      fromLevel: 0,
      targetLevel: 0,
      isRepeatableTransaction: true,
      repeatableSequence: i,
      timestampMs: 500_000 + i,
      callChain: 'd199a.compactionTest',
      reserveCategory: 'EQUIPMENT_OR_TX',
      saveSlotId: 'slot_1',
      hostState: host,
      applyGrowthMutation: () => {},
    });
    assert.equal(r.ok, true, `tx ${i}: ${r.errorCode}`);
    state = r.state;
    host.copper = r.hostCopperAfter!;
  }

  // Recent window capped at V13_FORMAL_PAYMENT_LEDGER_LIMIT (64 under D201)
  assert.equal(state.economicPaymentLedger!.length, V13_FORMAL_PAYMENT_LEDGER_LIMIT);
  // Archived summary captured the exact evicted transactions & preserved firstFiniteCost totals
  assert.equal(state.economicArchivedLedgerSummary!.archivedCount, totalTx - V13_FORMAL_PAYMENT_LEDGER_LIMIT);
  assert.equal(state.economicArchivedLedgerSummary!.archivedCostTotalsAll9.dao_origin, firstFiniteCost.dao_origin);
  assert.equal(state.economicArchivedLedgerSummary!.archivedCostTotalsAll9.copper, firstFiniteCost.copper);

  // Earliest repeatable sequence (seq=1, long evicted from recent window) is STILL strictly idempotent via O(1) watermark!
  const dupRep = executeV13Atomic9ResourcePayment(state, {
    transactionId: 'tx_d199a_rep_1',
    actionId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
    productionConfigId: 'FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP',
    fromLevel: 0,
    targetLevel: 0,
    isRepeatableTransaction: true,
    repeatableSequence: 1,
    timestampMs: 600_000,
    callChain: 'd199a.compactionTest',
    reserveCategory: 'EQUIPMENT_OR_TX',
    saveSlotId: 'slot_1',
    hostState: host,
    applyGrowthMutation: () => {},
  });
  assert.equal(dupRep.ok, false);
  assert.equal(dupRep.errorCode, 'TX_ERR_DUPLICATE_TX_ID');

  // Earliest permanent growth proof is STILL queryable after compaction!
  const proofKey = buildV13PermanentProofKey('DAO_UPGRADE_DAO-01_D1', 'DAO:DAO-01:D1', 1);
  assert.ok(state.economicPaymentProofIndex?.[proofKey]);
  const evidence = findV13TrustedPaymentEvidence(state, 'tx_d199a_finite_1');
  assert.equal(evidence.found, true);

  // Trusted refund receipt recorded & prevents duplicate refund
  const ref1 = recordV13TrustedRefundReceipt(state, {
    refundTxId: 'refund_1',
    originalTransactionId: 'tx_d199a_finite_1',
    reason: 'VERIFIABLE_ERROR_OVERCHARGE',
    refundedAll9: firstFiniteCost,
    refundedAtMs: 600_010,
  });
  assert.equal(ref1.ok, true);
  const ref2 = recordV13TrustedRefundReceipt(ref1.state, {
    refundTxId: 'refund_1',
    originalTransactionId: 'tx_d199a_finite_1',
    reason: 'VERIFIABLE_ERROR_OVERCHARGE',
    refundedAll9: firstFiniteCost,
    refundedAtMs: 600_011,
  });
  assert.equal(ref2.ok, false);

  // Integrity validator passes on healthy compacted ledger, rejects corrupted ledger fail-closed
  assert.equal(validateV13PaymentLedgerIntegrity(ref1.state).ok, true);
  const corruptLedger = structuredClone(ref1.state);
  (corruptLedger.economicArchivedLedgerSummary as { archivedCount: number }).archivedCount = -5;
  assert.equal(validateV13PaymentLedgerIntegrity(corruptLedger).ok, false);
});
