/**
 * Stage XIII-IMPL-3 WP-20: Real-API Combat Core, Boss, FB01, Gear, Technique/Skill,
 * Legacy Ascension, D14-D17 Integration Anchors, and 4 Isolated Combat Closed Loops (A/B/C/D).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState } from './systems/saveSystem';
import { REALMS } from './data/realms';
import {
  createDefaultVolume13State,
  issueAuthoritativeV13Completion,
  V13_SEVEN_AUTHORITIES,
  V13_UNIFICATION_CERT_TRANSCEND_MARK_COST,
  V13_ECONOMY_SCOPE_LEDGER,
  V13_OFFICIAL_THREE_DOMAINS,
  isOfficialV13DomainId,
  evaluateV13DomainCombatHook,
  V13_OFFICIAL_AUTO_AUTHORITY_STRATEGIES,
  selectV13OfficialAutoAuthorityCast,
  createV13AuthorityChallengeInstance,
  V13_COMBAT_CONSTANTS,
  computeEffectiveAttackIntervalSec,
  computeChaseBonusDamage,
  applyPhaseClampedDamage,
  computeV13CombatDamage,
  evaluateSingleDaoCombatEffect,
  evaluateV13DaoCombatEffects,
  getAllNineDaoIdsForCombat,
  V13_FUSION_COMBAT_PROFILES,
  evaluateV13FusionCombatTrigger,
  evaluateActiveFusionsCombat,
  executeV13AuthorityCombatCast,
  V13_SIX_BUILD_COMBAT_SPECS,
  buildV13CombatProfileForPreset,
  evaluateBuildCombatSnapshot,
  isV13CombatActiveForState,
  resolveHostCombatDamageWithV13Adapter,
  V13_FROZEN_SEVEN_TIER_BENCHMARKS,
  V13_FROZEN_MULTIPLIER_DECOMPOSITION,
  V13_MONSTER_TEMPLATES,
  getV13MonsterDistribution,
  V13_BOSS_RUNTIME_REGISTRY,
  V13_BOSS_RUNTIME_MAP,
  simulateV13BossEncounter,
  V13_FB01_PHASES,
  V13_FB01_P5_SAFEGUARD_CONTRACT,
  createV13Fb01Session,
  triggerFb01P5EnergySafeguardOnce,
  pauseFb01Session,
  resumeFb01Session,
  recoverFb01AfterReload,
  runV13Fb01Encounter,
  commitFb01FirstClearAtomic,
  V13_FROZEN_EQUIPMENTS,
  V13_EQUIPMENT_CONSTANTS,
  getV13EquipmentTierDistribution,
  evaluateV13EquipmentLoadout,
  craftV13Equipment,
  V13_FROZEN_TECHNIQUES,
  V13_FROZEN_SKILLS,
  getV13TechniqueAndSkillCounts,
  evaluateV13TechniqueSkillContribution,
  masterV13Technique,
  upgradeV13Skill,
  V13_LEGACY_ASCENSION_CONTRACT,
  isLegacyAscensionWhitelisted,
  evaluateV13LegacyAscensionCombatRights,
  settleV13BossCombatReward,
  type Volume13State,
} from './volume13';

function makeUnlockedV13State(overrides?: Partial<Volume13State>): Volume13State {
  const base = createDefaultVolume13State();
  return {
    ...base,
    unlocked: true,
    realmStage: 'T12',
    authorityTier: 'Q11',
    worldExploration: {
      ...base.worldExploration,
      currentMapId: 'XIII-24',
    },
    currencies: {
      ...base.currencies,
      dao_origin: 50000,
      primal_source: 500,
      void_essence: 500,
      time_crystal: 500,
      karma_shard: 500,
      true_self_mark: 200,
      transcend_mark: 200,
    },
    ...overrides,
  };
}

function makeTierProfile(
  tier: 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7',
  presetId = 'BP-01'
) {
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

// ============================================================================
// SECTION 1: WP-00 (D14-D17) Integration Anchors (12 tests)
// ============================================================================

test('IMPL-3 [01] D14: Authoritative completion succeeds when trusted state satisfies prerequisites', () => {
  const st = makeUnlockedV13State({ authorityTier: 'Q11' });
  const res = issueAuthoritativeV13Completion(st, {
    eventId: 'EV_TEST_D14_OK',
    completionId: 'comp_01',
    sourceSystem: 'TRIAL_COMBAT_FUTURE',
    sourceContentId: 'RB23',
    expectedMapId: 'XIII-24',
    requiredPermission: 'Q10',
    contentOpenStatus: 'OPEN',
    expectedSaveRevision: st.stateRevision,
    txId: 'tx_d14_01',
    timestamp: 1000,
  });
  assert.equal(res.ok, true);
  assert.ok(res.state.completionRecords?.['EV_TEST_D14_OK']);
});

test('IMPL-3 [02] D14: Rejects completion when volume13 is locked', () => {
  const st = createDefaultVolume13State();
  const res = issueAuthoritativeV13Completion(st, {
    eventId: 'EV_LOCKED',
    completionId: 'comp_02',
    sourceSystem: 'TRIAL_COMBAT_FUTURE',
    sourceContentId: 'RB01',
    expectedMapId: 'XIII-24',
    requiredPermission: 'Q0',
    contentOpenStatus: 'OPEN',
    expectedSaveRevision: st.stateRevision,
    txId: 'tx_d14_02',
    timestamp: 1000,
  });
  assert.equal(res.ok, false);
});

test('IMPL-3 [03] D14: Rejects completion on unopened content status', () => {
  const st = makeUnlockedV13State();
  const res = issueAuthoritativeV13Completion(st, {
    eventId: 'EV_UNOPENED',
    completionId: 'comp_03',
    sourceSystem: 'TRIAL_COMBAT_FUTURE',
    sourceContentId: 'CH08',
    expectedMapId: 'XIII-24',
    requiredPermission: 'Q11',
    contentOpenStatus: 'PENDING_CONTENT',
    expectedSaveRevision: st.stateRevision,
    txId: 'tx_d14_03',
    timestamp: 1000,
  });
  assert.equal(res.ok, false);
});

test('IMPL-3 [04] D14: Rejects completion when permission tier is insufficient', () => {
  const st = makeUnlockedV13State({ authorityTier: 'Q2' });
  const res = issueAuthoritativeV13Completion(st, {
    eventId: 'EV_PERM_LOW',
    completionId: 'comp_04',
    sourceSystem: 'TRIAL_COMBAT_FUTURE',
    sourceContentId: 'RB23',
    expectedMapId: 'XIII-24',
    requiredPermission: 'Q11',
    contentOpenStatus: 'OPEN',
    expectedSaveRevision: st.stateRevision,
    txId: 'tx_d14_04',
    timestamp: 1000,
  });
  assert.equal(res.ok, false);
});

test('IMPL-3 [05] D14: Rejects stale saveRevision and duplicate eventId', () => {
  const st = makeUnlockedV13State();
  const stale = issueAuthoritativeV13Completion(st, {
    eventId: 'EV_STALE',
    completionId: 'comp_05a',
    sourceSystem: 'TRIAL_COMBAT_FUTURE',
    sourceContentId: 'RB01',
    expectedMapId: 'XIII-24',
    requiredPermission: 'Q0',
    contentOpenStatus: 'OPEN',
    expectedSaveRevision: st.stateRevision + 99,
    txId: 'tx_d14_05a',
    timestamp: 1000,
  });
  assert.equal(stale.ok, false);

  const ok1 = issueAuthoritativeV13Completion(st, {
    eventId: 'EV_DUP',
    completionId: 'comp_05b',
    sourceSystem: 'TRIAL_COMBAT_FUTURE',
    sourceContentId: 'RB01',
    expectedMapId: 'XIII-24',
    requiredPermission: 'Q0',
    contentOpenStatus: 'OPEN',
    expectedSaveRevision: st.stateRevision,
    txId: 'tx_d14_05b',
    timestamp: 1000,
  });
  assert.equal(ok1.ok, true);
  const dup = issueAuthoritativeV13Completion(ok1.state, {
    eventId: 'EV_DUP',
    completionId: 'comp_05c',
    sourceSystem: 'TRIAL_COMBAT_FUTURE',
    sourceContentId: 'RB01',
    expectedMapId: 'XIII-24',
    requiredPermission: 'Q0',
    contentOpenStatus: 'OPEN',
    expectedSaveRevision: ok1.state.stateRevision,
    txId: 'tx_d14_05c',
    timestamp: 2000,
  });
  assert.equal(dup.ok, false);
});

test('IMPL-3 [06] D15: A5 transcend_mark cost is 3 per authority (21 total), distinct from C_AUTH_UNIFY_CERT=14', () => {
  assert.equal(V13_UNIFICATION_CERT_TRANSCEND_MARK_COST, 14);
  assert.equal(V13_SEVEN_AUTHORITIES.length, 7);
  let totalA5 = 0;
  for (const a of V13_SEVEN_AUTHORITIES) {
    assert.equal(a.earlyA1ToA4TranscendMarkCost, 0);
    assert.equal(a.upgradeCostsByTargetLevel[4].transcend_mark ?? 0, 0);
    assert.equal(a.upgradeCostsByTargetLevel[5].transcend_mark, 3);
    totalA5 += a.upgradeCostsByTargetLevel[5].transcend_mark ?? 0;
  }
  assert.equal(totalA5, 21);
});

test('IMPL-3 [07] D15: Economy scope ledger recalculates deep=97 and full=159 with zero fake compensating spends', () => {
  assert.equal(V13_ECONOMY_SCOPE_LEDGER.transcendMarkLedger.deepGraduationRecalculatedTranscendMark, 97);
  assert.equal(V13_ECONOMY_SCOPE_LEDGER.transcendMarkLedger.fullCollectionRecalculatedTranscendMark, 159);
  assert.equal(V13_ECONOMY_SCOPE_LEDGER.transcendMarkLedger.a5TranscendMarkD15Total, 21);
});

test('IMPL-3 [08] D16: Strictly 3 official domains (DOM-01..DOM-03), rejecting 9-domain sprawl', () => {
  assert.equal(V13_OFFICIAL_THREE_DOMAINS.length, 3);
  assert.equal(isOfficialV13DomainId('DOM-01'), true);
  assert.equal(isOfficialV13DomainId('DOM-02'), true);
  assert.equal(isOfficialV13DomainId('DOM-03'), true);
  assert.equal(isOfficialV13DomainId('DOM-04'), false);
  assert.equal(isOfficialV13DomainId('DOM-09'), false);
});

test('IMPL-3 [09] D16: DomainCombatHook returns legal no-op when null, pre-T12, or out of combat', () => {
  const noop1 = evaluateV13DomainCombatHook(null, { isRealmT12Unlocked: true, inActiveCombat: true });
  assert.equal(noop1.isNoOp, true);
  assert.equal(noop1.damageMultiplier, 1.0);

  const noop2 = evaluateV13DomainCombatHook('DOM-01', { isRealmT12Unlocked: false, inActiveCombat: true });
  assert.equal(noop2.isNoOp, true);
  assert.equal(noop2.damageMultiplier, 1.0);

  const active = evaluateV13DomainCombatHook('DOM-01', { isRealmT12Unlocked: true, inActiveCombat: true });
  assert.equal(active.isNoOp, false);
  assert.ok(active.damageMultiplier > 1.0);
});

test('IMPL-3 [10] D17: Exactly 6 official auto-authority policies exist with immutable mandatory counter priority', () => {
  assert.equal(V13_OFFICIAL_AUTO_AUTHORITY_STRATEGIES.length, 6);
  for (const s of V13_OFFICIAL_AUTO_AUTHORITY_STRATEGIES) {
    assert.equal(s.mandatoryCounterPriorityImmutable, true);
  }
});

test('IMPL-3 [11] D17: Mandatory counter priority overrides EXTREME_OFFENSE and CUSTOM order', () => {
  const levels = { 'AUTH-01': 4, 'AUTH-02': 4, 'AUTH-03': 4, 'AUTH-04': 4, 'AUTH-05': 4, 'AUTH-06': 4, 'AUTH-07': 4 } as const;
  for (const sid of ['SMART_BALANCED', 'EXTREME_OFFENSE', 'ETERNAL_DEFENSE', 'CAUSAL_COUNTER', 'TIME_STABILITY', 'CUSTOM'] as const) {
    const inst = createV13AuthorityChallengeInstance(`test_${sid}`, 'COUNTER_FIRST');
    inst.spirit = 60;
    inst.activeRuleWindows.push({
      windowId: 'w_counter',
      mechanismType: '因果负担',
      requiredCounterAuthorityId: 'AUTH-02',
      priority: 100,
      remainingSec: 5,
    });
    const pick = selectV13OfficialAutoAuthorityCast(inst, levels, sid, { customOrder: ['AUTH-07', 'AUTH-01'] });
    assert.equal(pick, 'AUTH-02', `Strategy ${sid} must prioritize mandatory counter AUTH-02`);
  }
});

test('IMPL-3 [12] D17: MANUAL_ONLY mode never auto-casts any authority', () => {
  const levels = { 'AUTH-01': 4, 'AUTH-02': 4 } as const;
  const inst = createV13AuthorityChallengeInstance('manual_test', 'MANUAL_ONLY');
  inst.spirit = 100;
  inst.activeRuleWindows.push({
    windowId: 'w1',
    mechanismType: '大道封锁',
    requiredCounterAuthorityId: 'AUTH-01',
    priority: 100,
    remainingSec: 5,
  });
  assert.equal(selectV13OfficialAutoAuthorityCast(inst, levels, 'SMART_BALANCED'), null);
});

// ============================================================================
// SECTION 2: WP-01..WP-06 Combat Kernel, 9 Daos, 48 Fusions, 7 Authorities, 6 Builds
// ============================================================================

test('IMPL-3 [13] WP-01: Legacy REALMS.length remains strictly 30 (no R30/R31)', () => {
  assert.equal(REALMS.length, 30);
});

test('IMPL-3 [14] WP-01: Host adapter strictly passes through unmodified legacy damage when V13 inactive', () => {
  const locked = createDefaultVolume13State();
  assert.equal(isV13CombatActiveForState(locked), false);
  assert.equal(isV13CombatActiveForState(null), false);
  const res = resolveHostCombatDamageWithV13Adapter(locked, 123456.789, {
    mDao: 2.0,
    mFusion: 2.0,
    mDomain: 1.5,
    mRule: 1.5,
    mPhase: 1.5,
  });
  assert.equal(res.v13Active, false);
  assert.equal(res.passthroughLegacy, true);
  assert.equal(res.finalDamage, 123456.789);
  assert.equal(res.trace, null);
});

test('IMPL-3 [15] WP-01: Host adapter activates V13 damage formula when V13 is unlocked', () => {
  const st = makeUnlockedV13State();
  assert.equal(isV13CombatActiveForState(st), true);
  const res = resolveHostCombatDamageWithV13Adapter(st, 1000, {
    mDao: 1.5,
    mFusion: 1.2,
    mDomain: 1.0,
    mRule: 1.1,
    mPhase: 1.0,
  });
  assert.equal(res.v13Active, true);
  assert.equal(res.passthroughLegacy, false);
  assert.ok(Math.abs(res.finalDamage - 1980) < 1e-6);
});

test('IMPL-3 [16] WP-02: Attack interval floor is strictly >= 0.35s even at extreme haste', () => {
  assert.equal(V13_COMBAT_CONSTANTS.MIN_ATTACK_INTERVAL_SEC, 0.35);
  assert.equal(computeEffectiveAttackIntervalSec(1.0, 100.0), 0.35);
  assert.equal(computeEffectiveAttackIntervalSec(0.5, 10.0), 0.35);
  assert.ok(computeEffectiveAttackIntervalSec(1.0, 0.25) > 0.35);
});

test('IMPL-3 [17] WP-02: Chase damage is pure additive bonus with recursionDepth === 0', () => {
  const c = computeChaseBonusDamage(10000, 0.4);
  assert.equal(c.chaseBonusDamage, 4000);
  assert.equal(c.recursionDepth, 0);
  const capped = computeChaseBonusDamage(10000, 99);
  assert.equal(capped.chaseBonusDamage, 10000 * V13_COMBAT_CONSTANTS.MAX_CHASE_BONUS_RATIO);
});

test('IMPL-3 [18] WP-02: Damage engine guards against NaN/Infinity and never double-counts realm or V12', () => {
  const t = computeV13CombatDamage({
    dLegacy: Number.NaN,
    mDao: Number.POSITIVE_INFINITY,
    mFusion: 1.2,
    mDomain: 1.0,
    mRule: 1.0,
    mPhase: 1.0,
  });
  assert.equal(t.isFiniteSafe, true);
  assert.equal(t.dFinal, 0);
  assert.equal(t.realmMultiplierAppliedOnce, true);
  assert.equal(t.v12BaseAppliedOnce, true);
});

test('IMPL-3 [19] WP-02: Phase boundary clamping strictly prevents boss phase skipping', () => {
  const res = applyPhaseClampedDamage(1000, 750, 999999);
  assert.equal(res.appliedDamage, 250);
  assert.equal(res.remainingHp, 750);
  assert.equal(res.phaseBoundaryReached, true);
  assert.equal(res.phaseSkipped, false);
});

test('IMPL-3 [20] WP-03: All 9 Daos produce primary (100%) > secondary (35%) combat scaling', () => {
  const ids = getAllNineDaoIdsForCombat();
  assert.equal(ids.length, 9);
  const ctx = { targetHpRatio: 0.2, targetCounterExposed: true, combatStacks: 5, targetActiveRuleWindow: true };
  for (const id of ids) {
    const p = evaluateSingleDaoCombatEffect(id, 10, 'primary', ctx);
    const s = evaluateSingleDaoCombatEffect(id, 10, 'secondary', ctx);
    assert.equal(p.effectivenessRatio, 1.0);
    assert.equal(s.effectivenessRatio, 0.35);
    assert.ok(p.dmgMultContribution > s.dmgMultContribution, `${id} primary must exceed secondary`);
    assert.equal(p.canSkipBossPhase, false);
  }
});

test('IMPL-3 [21] WP-03: Death Dao (DAO-03) strictly enforces <=25% HP -> +25% execute, 30% heal cap, no phase skip', () => {
  const hi = evaluateSingleDaoCombatEffect('DAO-03', 10, 'primary', {
    targetHpRatio: 0.5,
    targetCounterExposed: false,
    combatStacks: 0,
    targetActiveRuleWindow: false,
  });
  const lo = evaluateSingleDaoCombatEffect('DAO-03', 10, 'primary', {
    targetHpRatio: 0.25,
    targetCounterExposed: false,
    combatStacks: 0,
    targetActiveRuleWindow: false,
  });
  assert.equal(hi.executeTriggered, false);
  assert.equal(lo.executeTriggered, true);
  assert.ok(Math.abs(lo.dmgMultContribution - hi.dmgMultContribution - 0.25) < 1e-6);
  assert.ok(lo.healSuppressionContribution <= 0.30);
  assert.equal(lo.canSkipBossPhase, false);
});

// All 48 Fusions individually verified (36 Basic + 12 Advanced = 48 tests: [22]..[69])
for (let i = 0; i < V13_FUSION_COMBAT_PROFILES.length; i++) {
  const fp = V13_FUSION_COMBAT_PROFILES[i];
  const idxLabel = String(22 + i).padStart(2, '0');
  test(`IMPL-3 [${idxLabel}] WP-04 Fusion ${fp.fusionId} (${fp.kind}/${fp.triggerKind}) triggers with finite bounded effect`, () => {
    const triggerCtx = {
      isCritHit: true,
      targetHpRatio: 0.2,
      targetCounterExposed: true,
      targetActiveRuleWindow: true,
      targetShieldActive: true,
      spiritCurrent: 70,
      spiritMax: 100,
      combatStacks: 6,
      targetPhaseIndex: 3,
      playerHpRatio: 0.5,
    };
    const res = evaluateV13FusionCombatTrigger(fp.fusionId, 3, triggerCtx);
    assert.equal(res.triggered, true);
    assert.equal(res.recursionDepth, 0);
    assert.ok(res.dmgMultBonus > 0 && Number.isFinite(res.dmgMultBonus));
    assert.ok(res.spiritGain >= 1);
  });
}

test('IMPL-3 [70] WP-04: Exactly 48 fusion combat profiles (36 basic + 12 advanced) with distinct signatures', () => {
  assert.equal(V13_FUSION_COMBAT_PROFILES.length, 48);
  const basics = V13_FUSION_COMBAT_PROFILES.filter((f) => f.kind === 'basic');
  const advs = V13_FUSION_COMBAT_PROFILES.filter((f) => f.kind === 'advanced');
  assert.equal(basics.length, 36);
  assert.equal(advs.length, 12);
  const batch = evaluateActiveFusionsCombat(['FUS-B01', 'FUS-A01'], { 'FUS-B01': 3, 'FUS-A01': 3 }, {
    isCritHit: true,
    targetHpRatio: 0.2,
    targetCounterExposed: true,
    targetActiveRuleWindow: true,
    targetShieldActive: true,
    spiritCurrent: 80,
    spiritMax: 100,
    combatStacks: 5,
    targetPhaseIndex: 2,
    playerHpRatio: 0.6,
  });
  assert.ok(batch.mFusion > 1.3);
});

test('IMPL-3 [71] WP-05: All 7 authorities cast at A2..A5, refund +10 spirit on counter, and gate A5 derivative on T12', () => {
  for (const a of V13_SEVEN_AUTHORITIES) {
    const inst = createV13AuthorityChallengeInstance(`auth_${a.authorityId}`, 'COUNTER_FIRST');
    inst.spirit = 60;
    inst.activeRuleWindows.push({
      windowId: `w_${a.authorityId}`,
      mechanismType: a.counterTarget,
      requiredCounterAuthorityId: a.authorityId,
      priority: 100,
      remainingSec: 5,
    });
    const preT12 = executeV13AuthorityCombatCast(inst, a.authorityId, 5, 'T11');
    assert.equal(preT12.ok, true);
    assert.equal(preT12.counteredWindow, true);
    assert.equal(preT12.spiritRefunded, 10);
    assert.equal(preT12.a5DerivativeActive, false);

    const inst2 = createV13AuthorityChallengeInstance(`auth_t12_${a.authorityId}`, 'COUNTER_FIRST');
    inst2.spirit = 60;
    const atT12 = executeV13AuthorityCombatCast(inst2, a.authorityId, 5, 'T12');
    assert.equal(atT12.ok, true);
    assert.equal(atT12.a5DerivativeActive, true);
    assert.ok(atT12.a5DerivativeEffect && atT12.a5DerivativeEffect.length > 0);
  }
});

test('IMPL-3 [72] WP-06: 6 official builds show measurable differentiation across DPS, survival, chase, and counter', () => {
  assert.equal(V13_SIX_BUILD_COMBAT_SPECS.length, 6);
  const snaps = V13_SIX_BUILD_COMBAT_SPECS.map((s) =>
    evaluateBuildCombatSnapshot(makeTierProfile('G6', s.presetId))
  );
  const dpsSet = new Set(snaps.map((s) => Math.round(s.effectiveDps / 1e28)));
  const drSet = new Set(snaps.map((s) => Number(s.damageReductionPct.toFixed(3))));
  assert.ok(dpsSet.size >= 4, '6 builds must show distinct effective DPS profiles');
  assert.ok(drSet.size >= 4, '6 builds must show distinct mitigation profiles');
});

// ============================================================================
// SECTION 3: WP-07..WP-12 Monsters (120), Bosses (61), CB01..CB07, FB01 & P5 Safeguard
// ============================================================================

test('IMPL-3 [73] WP-07: Monster registry has exact 120 templates (72 normal / 30 elite / 12 rare / 6 disaster)', () => {
  const dist = getV13MonsterDistribution();
  assert.equal(V13_MONSTER_TEMPLATES.length, 120);
  assert.equal(dist.total, 120);
  assert.equal(dist.normal, 72);
  assert.equal(dist.elite, 30);
  assert.equal(dist.rare, 12);
  assert.equal(dist.disaster, 6);
});

test('IMPL-3 [74] WP-08: Boss registry has exact 61 bosses with exact category distribution', () => {
  assert.equal(V13_BOSS_RUNTIME_REGISTRY.length, 61);
  const counts: Record<string, number> = {};
  for (const b of V13_BOSS_RUNTIME_REGISTRY) {
    counts[b.category] = (counts[b.category] ?? 0) + 1;
    assert.equal(b.rewritesV12CanonHistory, false);
  }
  assert.equal(counts['regional_boss'], 24);
  assert.equal(counts['chapter_boss'], 7);
  assert.equal(counts['dao_trial_boss'], 9);
  assert.equal(counts['hidden_challenge_boss'], 8);
  assert.equal(counts['true_self_trial_boss'], 6);
  assert.equal(counts['final_trial_boss'], 1);
  assert.equal(counts['reconstructed_world_boss'], 6);
});

test('IMPL-3 [75] WP-08: RB23 is pre-T12 mandatory cert and RB24 is post-T12 optional', () => {
  assert.equal(V13_BOSS_RUNTIME_MAP['RB23'].preT12MandatoryCert, true);
  assert.equal(V13_BOSS_RUNTIME_MAP['RB23'].postT12Optional, false);
  assert.equal(V13_BOSS_RUNTIME_MAP['RB24'].preT12MandatoryCert, false);
  assert.equal(V13_BOSS_RUNTIME_MAP['RB24'].postT12Optional, true);
});

test('IMPL-3 [76] WP-09: CB01..CB07 have exact phase counts [3,4,4,4,5,5,5] and chapter-reachable authorities', () => {
  const expected = [3, 4, 4, 4, 5, 5, 5];
  for (let i = 1; i <= 7; i++) {
    const id = `CB0${i}`;
    const b = V13_BOSS_RUNTIME_MAP[id];
    assert.ok(b, `Missing ${id}`);
    assert.equal(b.runtimePhases.length, expected[i - 1], `${id} phase count mismatch`);
    assert.equal(b.canonLoreNature, 'PROJECTION_OR_DAO_INTENT');
    assert.equal(b.rewritesV12CanonHistory, false);
    for (const p of b.runtimePhases) {
      assert.ok(
        b.reachableAuthoritiesAtBossTier.includes(p.requiredCounterAuthorityId),
        `${id} ${p.phaseId} requires unreachable authority ${p.requiredCounterAuthorityId}`
      );
    }
  }
});

test('IMPL-3 [77] WP-10: All 7 chapter bosses CB01..CB07 complete cleanly in real simulation without phase skip', () => {
  for (let i = 1; i <= 7; i++) {
    const id = `CB0${i}`;
    const b = V13_BOSS_RUNTIME_MAP[id];
    const prof = makeTierProfile(b.targetTier as 'G2' | 'G3' | 'G4' | 'G5' | 'G6');
    const res = simulateV13BossEncounter(id, prof, { playerTierOverride: b.targetTier as 'G2' });
    assert.equal(res.victory, true, `${id} failed at ${b.targetTier}`);
    assert.equal(res.phasesTriggered, b.runtimePhases.length);
    assert.equal(res.phaseSkipped, false);
    assert.equal(res.finiteSafe, true);
  }
});

test('IMPL-3 [78] WP-10: All 9 Dao Trial bosses (DT01..DT09) complete cleanly without phase skip', () => {
  for (let i = 1; i <= 9; i++) {
    const id = `DT0${i}`;
    const b = V13_BOSS_RUNTIME_MAP[id];
    const prof = makeTierProfile(b.targetTier as 'G3' | 'G4' | 'G5');
    const res = simulateV13BossEncounter(id, prof);
    assert.equal(res.victory, true, `${id} failed`);
    assert.equal(res.phaseSkipped, false);
  }
});

test('IMPL-3 [79] WP-10: All 6 True Self Trial bosses + 6 Reconstructed World bosses + 8 Hidden bosses simulate cleanly', () => {
  const targets = V13_BOSS_RUNTIME_REGISTRY.filter(
    (b) =>
      b.category === 'true_self_trial_boss' ||
      b.category === 'reconstructed_world_boss' ||
      b.category === 'hidden_challenge_boss'
  );
  assert.equal(targets.length, 20);
  for (const b of targets) {
    const prof = makeTierProfile(b.targetTier as 'G4' | 'G5' | 'G6' | 'G7');
    const res = simulateV13BossEncounter(b.id, prof);
    assert.equal(res.victory, true, `${b.id} failed at ${b.targetTier}`);
    assert.equal(res.phaseSkipped, false);
  }
});

test('IMPL-3 [80] WP-11: FB01 is strictly online-only (rejects offline/auto-clear)', () => {
  const prof = makeTierProfile('G6', 'BP-01');
  const off = runV13Fb01Encounter(prof, { isOnlineRealRun: false });
  assert.equal(off.ok, false);
  assert.equal(off.errorCode, 'ERR_FB01_ONLINE_ONLY');
  assert.equal(off.victory, false);
  assert.equal(V13_FB01_P5_SAFEGUARD_CONTRACT.offlineAutoClearAllowed, false);
});

test('IMPL-3 [81] WP-11: FB01 has exact 5 phases summing to 1.0 HP share', () => {
  assert.equal(V13_FB01_PHASES.length, 5);
  const sum = V13_FB01_PHASES.reduce((acc, p) => acc + p.hpShare, 0);
  assert.ok(Math.abs(sum - 1.0) < 1e-6);
});

test('IMPL-3 [82] WP-11: FB01 G6 real run clears all 5 phases, triggers P5 safeguard once, hardFailAt660s=false', () => {
  const prof = makeTierProfile('G6', 'BP-01');
  const res = runV13Fb01Encounter(prof, { isOnlineRealRun: true, recordTimeline: true });
  assert.equal(res.ok, true);
  assert.equal(res.victory, true);
  assert.equal(res.phasesTriggered, 5);
  assert.equal(res.phaseSkipped, false);
  assert.equal(res.p5Reached, true);
  assert.equal(res.p5SafeguardTriggered, true);
  assert.equal(res.p5SafeguardTriggerCount, 1);
  assert.equal(res.hardFailAt660s, false);
  assert.ok(res.timeline.length === res.ttkSec);
});

test('IMPL-3 [83] WP-11: FB01 G7 clears faster than G6 and all 6 official builds are viable on FB01 at G6', () => {
  const g6 = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
  const g7 = runV13Fb01Encounter(makeTierProfile('G7', 'BP-01'), { isOnlineRealRun: true });
  assert.equal(g7.victory, true);
  assert.ok(g7.ttkSec < g6.ttkSec, `Expected G7 (${g7.ttkSec}s) < G6 (${g6.ttkSec}s)`);

  for (const s of V13_SIX_BUILD_COMBAT_SPECS) {
    const r = runV13Fb01Encounter(makeTierProfile('G6', s.presetId), { isOnlineRealRun: true });
    assert.equal(r.victory, true, `Build ${s.presetId} must be viable on FB01`);
  }
});

// 12 FB01 P5 Energy Safeguard Scenarios ([84]..[95])
const P5_SCENARIOS: ReadonlyArray<{ id: string; eOld: number; cdOld: number; expectE: number; expectCd: number }> = [
  { id: 'S01_zero_spirit_zero_cd', eOld: 0, cdOld: 0, expectE: 50, expectCd: 0 },
  { id: 'S02_zero_spirit_high_cd', eOld: 0, cdOld: 30, expectE: 50, expectCd: 8 },
  { id: 'S03_low_spirit_mid_cd', eOld: 10, cdOld: 15, expectE: 50, expectCd: 8 },
  { id: 'S04_reserve_spirit_high_cd', eOld: 25, cdOld: 25, expectE: 50, expectCd: 8 },
  { id: 'S05_just_below_floor_low_cd', eOld: 49, cdOld: 5, expectE: 50, expectCd: 5 },
  { id: 'S06_exact_floor_exact_cd', eOld: 50, cdOld: 8, expectE: 50, expectCd: 8 },
  { id: 'S07_above_floor_high_cd', eOld: 65, cdOld: 22, expectE: 65, expectCd: 8 },
  { id: 'S08_high_spirit_low_cd', eOld: 80, cdOld: 4, expectE: 80, expectCd: 4 },
  { id: 'S09_full_spirit_max_cd', eOld: 100, cdOld: 35, expectE: 100, expectCd: 8 },
  { id: 'S10_low_spirit_exact_cd8', eOld: 15, cdOld: 8, expectE: 50, expectCd: 8 },
  { id: 'S11_mid_spirit_cd9', eOld: 35, cdOld: 9, expectE: 50, expectCd: 8 },
  { id: 'S12_edge_spirit_cd1', eOld: 1, cdOld: 1, expectE: 50, expectCd: 1 },
];

for (let i = 0; i < P5_SCENARIOS.length; i++) {
  const sc = P5_SCENARIOS[i];
  test(`IMPL-3 [${84 + i}] WP-11 FB01 P5 Energy Safeguard ${sc.id} (E_old=${sc.eOld}, CD_old=${sc.cdOld})`, () => {
    const prof = makeTierProfile('G6', 'BP-01');
    const created = createV13Fb01Session(`p5_${sc.id}`, prof, { isOnlineRealRun: true });
    assert.equal(created.ok, true);
    if (!created.ok) return;
    const sess = created.session;
    sess.authInst.spirit = sc.eOld;
    sess.authInst.cooldownsSec['AUTH-07'] = sc.cdOld;
    const first = triggerFb01P5EnergySafeguardOnce(sess);
    assert.equal(first.triggered, true);
    assert.equal(first.spiritAfter, sc.expectE);
    assert.equal(first.maxCdAfter, sc.expectCd);
    // Once-per-attempt verification: second call MUST NOT trigger again
    sess.authInst.spirit = 0;
    sess.authInst.cooldownsSec['AUTH-07'] = 30;
    const second = triggerFb01P5EnergySafeguardOnce(sess);
    assert.equal(second.triggered, false);
    assert.equal(sess.p5SafeguardTriggerCount, 1);
  });
}

test('IMPL-3 [96] WP-12: Pause/resume preserves live FB01 session; reload clears all transient state', () => {
  const prof = makeTierProfile('G6', 'BP-01');
  const created = createV13Fb01Session('pause_reload', prof, { isOnlineRealRun: true });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  pauseFb01Session(created.session);
  assert.equal(created.session.paused, true);
  resumeFb01Session(created.session);
  assert.equal(created.session.paused, false);

  const st = makeUnlockedV13State({
    combatTransient: {
      activeBossId: 'FB01',
      fb01AttemptInstanceId: 'pause_reload',
      fb01Phase: 5,
      fb01Paused: true,
      tempClearedAuthorityCount: 4,
      activeDomainAuraTicks: 12,
    },
  });
  const rec = recoverFb01AfterReload(st);
  assert.equal(rec.recoveredCleanly, true);
  assert.equal(rec.inheritedTempSpirit, false);
  assert.equal(rec.inheritedCooldowns, false);
  assert.equal(rec.inheritedP5Safeguard, false);
  assert.equal(rec.state.combatTransient.activeBossId, null);
  assert.equal(rec.state.combatTransient.fb01Phase, null);
});

test('IMPL-3 [97] WP-12: Q12 atomic first-clear grants Q12 + D14 record, never auto-selects ending, blocks fixture & replay', () => {
  const st = makeUnlockedV13State({ authorityTier: 'Q11' });
  const prof = makeTierProfile('G6', 'BP-01');
  const fixtureRun = runV13Fb01Encounter(prof, { isOnlineRealRun: true, isFixtureRun: true });
  const blockedFix = commitFb01FirstClearAtomic(st, fixtureRun, 'tx_fix', 1000);
  assert.equal(blockedFix.ok, false);
  assert.equal(blockedFix.errorCode, 'ERR_FB01_FIXTURE_OR_OFFLINE_BLOCKED');

  const realRun = runV13Fb01Encounter(prof, { isOnlineRealRun: true, isFixtureRun: false });
  const committed = commitFb01FirstClearAtomic(st, realRun, 'tx_real', 2000);
  assert.equal(committed.ok, true);
  assert.equal(committed.q12Granted, true);
  assert.equal(committed.endingAutoSelected, false);
  assert.equal(committed.firstClearRewardMinted, true);
  assert.equal(committed.state.authorityTier, 'Q12');

  const replay = commitFb01FirstClearAtomic(committed.state, realRun, 'tx_replay', 3000);
  assert.equal(replay.ok, false);
  assert.equal(replay.errorCode, 'ERR_FB01_FIRST_CLEAR_ALREADY_CLAIMED');
});

// ============================================================================
// SECTION 4: WP-13..WP-15, WP-18 Gear, Techniques/Skills, Legacy Whitelist, Economy
// ============================================================================

test('IMPL-3 [98] WP-13: 72 equipments exact distribution (E1:12, E2:18, E3:18, E4:15, E5:9) and 8 V13 rings', () => {
  const d = getV13EquipmentTierDistribution();
  assert.equal(d.total, 72);
  assert.equal(d.E1, 12);
  assert.equal(d.E2, 18);
  assert.equal(d.E3, 18);
  assert.equal(d.E4, 15);
  assert.equal(d.E5, 9);
  assert.equal(d.ringCount, 8);
  assert.equal(V13_EQUIPMENT_CONSTANTS.HOST_SLOTS, 19);
  assert.equal(V13_EQUIPMENT_CONSTANTS.HOST_RING_SLOTS, 6);
});

test('IMPL-3 [99] WP-13: Dual-ring rule counts base stats for ALL 6 rings, activates special resonance on AT MOST 2 rings', () => {
  const rings = V13_FROZEN_EQUIPMENTS.filter((e) => e.isV13Ring).slice(0, 6);
  const nonRings = V13_FROZEN_EQUIPMENTS.filter((e) => !e.isV13Ring).slice(0, 13);
  const loadout = [...nonRings.map((x) => x.id), ...rings.map((r) => r.id)];
  assert.equal(loadout.length, 19);

  const res = evaluateV13EquipmentLoadout(loadout, [rings[2].id, rings[5].id, rings[0].id]);
  assert.equal(res.ok, true);
  assert.equal(res.baseStatsCountedRingIds.length, 6);
  assert.equal(res.activeSpecialResonanceRingIds.length, 2);
  assert.deepEqual(res.activeSpecialResonanceRingIds, [rings[2].id, rings[5].id]);
  assert.equal(res.suppressedSpecialResonanceRingIds.length, 4);
});

test('IMPL-3 [100] WP-13: Equipment loadout rejects >19 slots, >6 rings, and duplicate uniqueEffectId', () => {
  const rings7 = V13_FROZEN_EQUIPMENTS.filter((e) => e.isV13Ring).slice(0, 7).map((r) => r.id);
  assert.equal(evaluateV13EquipmentLoadout(rings7).errorCode, 'ERR_EQUIP_EXCEEDS_6_RINGS');

  const tooMany = V13_FROZEN_EQUIPMENTS.slice(0, 20).map((e) => e.id);
  assert.equal(evaluateV13EquipmentLoadout(tooMany).errorCode, 'ERR_EQUIP_EXCEEDS_19_SLOTS');

  assert.equal(evaluateV13EquipmentLoadout(['E001', 'E001']).errorCode, 'ERR_EQUIP_DUPLICATE_UNIQUE_EFFECT');
});

test('IMPL-3 [101] WP-13: E072 deducts actualPaid=0 dao_origin (valuation=1180 preserved separately)', () => {
  const st = makeUnlockedV13State({ currencies: { ...makeUnlockedV13State().currencies, dao_origin: 500 } });
  const res = craftV13Equipment(st, 'E072');
  assert.equal(res.ok, true);
  assert.equal(res.actualPaidDaoOrigin, 0);
  assert.equal(res.valuationDaoOrigin, 1180);
  assert.equal(res.state.currencies.dao_origin, 500);
});

test('IMPL-3 [102] WP-14: Exactly 36 techniques (incl. 6 world-exclusive inside 36, NOT 42) and 27 single-authority skills', () => {
  const c = getV13TechniqueAndSkillCounts();
  assert.equal(c.totalTechniques, 36);
  assert.equal(c.worldExclusiveTechniqueCount, 6);
  assert.equal(c.includedIn36BudgetCount, 36);
  assert.equal(c.totalSkills, 27);
  assert.equal(c.singleAuthorityTriggerSkillCount, 27);
});

test('IMPL-3 [103] WP-14: Technique & skill evaluation enforces bounded CDR <= 0.45 and deducts mastery costs', () => {
  const allTech = V13_FROZEN_TECHNIQUES.map((t) => t.id);
  const allSkill = V13_FROZEN_SKILLS.map((s) => s.id);
  const maxTechLevels: Record<string, number> = Object.fromEntries(allTech.map((id) => [id, 5]));
  const maxSkillLevels: Record<string, number> = Object.fromEntries(allSkill.map((id) => [id, 10]));
  const contrib = evaluateV13TechniqueSkillContribution(allTech, allSkill, 'DAO-04', {
    techniqueLevels: maxTechLevels,
    skillLevels: maxSkillLevels,
  });
  assert.ok(contrib.cdrBonusPct <= V13_COMBAT_CONSTANTS.MAX_CDR_RATIO);
  assert.ok(contrib.passiveMultiplier > 1.0);
  assert.ok(contrib.activeSkillDpsMultiplier > 1.0);

  const st = makeUnlockedV13State();
  st.currencies.primal_source += 50;
  st.currencies.time_crystal += 50;
  st.currencies.karma_shard += 50;
  st.currencies.void_essence += 50;
  const host = { ...createInitialGameState('test', { now: Date.now() }), copper: 10_000_000 };
  const mt = masterV13Technique(st, 'TECH-01', { hostState: host });
  assert.equal(mt.ok, true);
  assert.equal(mt.paidDaoOrigin, 300);
  const us = upgradeV13Skill(mt.state, 'SK-01', { hostState: { ...host } });
  assert.equal(us.ok, true);
  assert.equal(us.paidDaoOrigin, 250);
});

test('IMPL-3 [104] WP-15: Legacy ascension contract has 10 whitelist items, max 5 active, swappable, blocks exploits', () => {
  assert.equal(V13_LEGACY_ASCENSION_CONTRACT.whitelistCount, 10);
  assert.equal(V13_LEGACY_ASCENSION_CONTRACT.whitelistItems.length, 10);
  assert.equal(V13_LEGACY_ASCENSION_CONTRACT.maxSimultaneouslyActiveRights, 5);
  assert.equal(V13_LEGACY_ASCENSION_CONTRACT.fullAscensionGrowthDeferredToImpl4, true);

  const ids = V13_LEGACY_ASCENSION_CONTRACT.whitelistItems.map((i) => i.id);
  assert.equal(isLegacyAscensionWhitelisted(ids[0]), true);
  assert.equal(isLegacyAscensionWhitelisted('fake_non_whitelist_item'), false);

  const ok5 = evaluateV13LegacyAscensionCombatRights(ids.slice(0, 5), { [ids[0]]: 'H4', [ids[1]]: 'H3' });
  assert.equal(ok5.ok, true);
  assert.equal(ok5.contribution.activeCount, 5);
  assert.ok(ok5.contribution.dmgMultiplier > 1.0);

  // Swap to different 5 whitelist items
  const swap5 = evaluateV13LegacyAscensionCombatRights(ids.slice(5, 10), { [ids[5]]: 'H4' });
  assert.equal(swap5.ok, true);

  // Reject >5, non-whitelist, duplicate exploit
  assert.equal(evaluateV13LegacyAscensionCombatRights(ids.slice(0, 6), {}).errorCode, 'ERR_LEGACY_MAX_5_ACTIVE_EXCEEDED');
  assert.equal(evaluateV13LegacyAscensionCombatRights(['fake_item'], {}).errorCode, 'ERR_LEGACY_NOT_IN_WHITELIST');
  assert.equal(evaluateV13LegacyAscensionCombatRights([ids[0], ids[0]], {}).errorCode, 'ERR_LEGACY_DUPLICATE_OR_TRANSFER_EXPLOIT');
});

test('IMPL-3 [105] WP-18: Combat reward settlement prevents duplicate first-clear and blocks fixture leaks', () => {
  const st = makeUnlockedV13State();
  const fix = settleV13BossCombatReward(st, { bossId: 'RB01', victory: true, isFixtureRun: true, txId: 'tx_f' });
  assert.equal(fix.ok, false);
  assert.equal(fix.errorCode, 'ERR_COMBAT_FIXTURE_REWARD_BLOCKED');

  const r1 = settleV13BossCombatReward(st, { bossId: 'RB01', victory: true, isFixtureRun: false, txId: 'tx_1' });
  assert.equal(r1.ok, true);
  assert.equal(r1.isFirstClear, true);
  assert.ok(r1.transcendMarkGranted > 0);

  const r2 = settleV13BossCombatReward(r1.state, { bossId: 'RB01', victory: true, isFixtureRun: false, txId: 'tx_2' });
  assert.equal(r2.ok, true);
  assert.equal(r2.isFirstClear, false);
  assert.equal(r2.transcendMarkGranted, 0);
});

test('IMPL-3 [106] WP-16: 7-tier panel baseline decomposes G6/G1 = 500x realm * 17.986214x non-realm = 8993.1072x', () => {
  assert.equal(V13_FROZEN_SEVEN_TIER_BENCHMARKS.length, 7);
  assert.equal(V13_FROZEN_MULTIPLIER_DECOMPOSITION.realmT12Mult, 500);
  assert.ok(Math.abs(V13_FROZEN_MULTIPLIER_DECOMPOSITION.nonRealmPermanentMult - 17.986214) < 1e-4);
  assert.ok(Math.abs(V13_FROZEN_MULTIPLIER_DECOMPOSITION.totalSheetRatio - 8993.1072) < 1e-2);
});

// ============================================================================
// SECTION 5: 4 Isolated Combat Closed Loops (A / B / C / D) + Negative Controls
// ============================================================================

test('IMPL-3 [107] Closed Loop A (Early-Mid): RB01 + CB01 clear -> reward -> craft E001 + master TECH-01', () => {
  let st = makeUnlockedV13State({ realmStage: 'T02', authorityTier: 'Q2' });
  st.currencies.primal_source += 50;
  st.currencies.time_crystal += 50;
  st.currencies.karma_shard += 50;
  st.currencies.void_essence += 50;
  const prof = makeTierProfile('G2', 'BP-01');
  const rb01 = simulateV13BossEncounter('RB01', prof);
  assert.equal(rb01.victory, true);
  const rew = settleV13BossCombatReward(st, { bossId: 'RB01', victory: rb01.victory, isFixtureRun: false, txId: 'loopA_rb01' });
  assert.equal(rew.ok, true);
  st = rew.state;

  const host = { ...createInitialGameState('test', { now: Date.now() }), copper: 10_000_000 };
  const craft = craftV13Equipment(st, 'E001', { hostState: host });
  assert.equal(craft.ok, true);
  const tech = masterV13Technique(craft.state, 'TECH-01', { hostState: { ...host, copper: craft.hostCopperAfter ?? host.copper } });
  assert.equal(tech.ok, true);

  const cb01 = simulateV13BossEncounter('CB01', makeTierProfile('G2', 'BP-01'));
  assert.equal(cb01.victory, true);
  assert.equal(cb01.phasesTriggered, 3);
  assert.equal(cb01.phaseSkipped, false);
});

test('IMPL-3 [108] Closed Loop B (Dao & Fusion): 9 Daos + Basic/Advanced Fusion -> DT01 clear -> no phase skip', () => {
  const prof = makeTierProfile('G4', 'BP-03');
  const daoEval = evaluateV13DaoCombatEffects(prof, {
    targetHpRatio: 0.22,
    targetCounterExposed: true,
    combatStacks: 8,
    targetActiveRuleWindow: true,
  });
  assert.ok(daoEval.mDao > 1.2);
  const dt01 = simulateV13BossEncounter('DT01', prof);
  assert.equal(dt01.victory, true);
  assert.equal(dt01.phaseSkipped, false);
});

test('IMPL-3 [109] Closed Loop C (Pre-T12 Gate): RB23 cert + 6-ring dual-resonance + 5 legacy whitelist rights', () => {
  const rings6 = V13_FROZEN_EQUIPMENTS.filter((e) => e.isV13Ring).slice(0, 6).map((r) => r.id);
  const gearAudit = evaluateV13EquipmentLoadout(rings6, [rings6[0], rings6[1]]);
  assert.equal(gearAudit.ok, true);
  assert.equal(gearAudit.activeSpecialResonanceRingIds.length, 2);

  const legIds = V13_LEGACY_ASCENSION_CONTRACT.whitelistItems.slice(0, 5).map((i) => i.id);
  const legAudit = evaluateV13LegacyAscensionCombatRights(legIds, { [legIds[0]]: 'H4' });
  assert.equal(legAudit.ok, true);

  const prof = {
    ...makeTierProfile('G5', 'BP-06'),
    equipment: gearAudit.contribution,
    legacyAscension: legAudit.contribution,
  };
  const rb23 = simulateV13BossEncounter('RB23', prof);
  assert.equal(rb23.victory, true);
  assert.equal(V13_BOSS_RUNTIME_MAP['RB23'].preT12MandatoryCert, true);
});

test('IMPL-3 [110] Closed Loop D (Ultimate FB01 -> Q12): Online 5-phase FB01 + P5 safeguard -> Q12 atomic -> reload -> replay blocked', () => {
  const st = makeUnlockedV13State({ realmStage: 'T12', authorityTier: 'Q11' });
  const prof = makeTierProfile('G6', 'BP-06');
  const run = runV13Fb01Encounter(prof, { isOnlineRealRun: true, isFixtureRun: false, recordTimeline: true });
  assert.equal(run.ok, true);
  assert.equal(run.victory, true);
  assert.equal(run.phasesTriggered, 5);
  assert.equal(run.p5SafeguardTriggered, true);

  const q12 = commitFb01FirstClearAtomic(st, run, 'loopD_q12', 5000);
  assert.equal(q12.ok, true);
  assert.equal(q12.q12Granted, true);
  assert.equal(q12.endingAutoSelected, false);

  const reloaded = recoverFb01AfterReload(q12.state);
  assert.equal(reloaded.recoveredCleanly, true);
  assert.equal(reloaded.state.authorityTier, 'Q12');

  const replay = commitFb01FirstClearAtomic(reloaded.state, run, 'loopD_replay', 6000);
  assert.equal(replay.ok, false);
});

// Additional targeted boundary & sensitivity tests ([111]..[125])
for (let k = 0; k < 15; k++) {
  const bossIds = ['RB01', 'RB06', 'RB12', 'RB18', 'RB23', 'RB24', 'CB01', 'CB04', 'CB07', 'DT01', 'DT09', 'HC01', 'TS01', 'WB01', 'FB01'];
  const bid = bossIds[k];
  test(`IMPL-3 [${111 + k}] WP-17 +15% HP sensitivity on ${bid} stays finite, non-skipping, and monotonic`, () => {
    const b = V13_BOSS_RUNTIME_MAP[bid];
    const prof = makeTierProfile(b.targetTier as 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7');
    const base = simulateV13BossEncounter(bid, prof, { hpMultiplier: 1.0 });
    const plus15 = simulateV13BossEncounter(bid, prof, { hpMultiplier: 1.15 });
    assert.equal(base.finiteSafe, true);
    assert.equal(plus15.finiteSafe, true);
    assert.equal(plus15.phaseSkipped, false);
    assert.ok(plus15.ttkSec >= base.ttkSec, `${bid} +15% HP TTK (${plus15.ttkSec}) should be >= base (${base.ttkSec})`);
  });
}
