import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { GameState } from './types';
import { computeDerivedStats } from './systems/statsSystem';
import { getV13RealmPanelMultiplier } from './volume13/domain/panelService';
import {
  buildV13DaoTrialCombatProfile,
  challengeV13DaoTrial,
  startV13DaoTrialSession,
  executeV13DaoTrialEncounter,
  settleV13DaoTrialVictory,
} from './volume13/domain/dao/daoTrialService';
import { V13_TECHNIQUE_MAP, V13_SKILL_MAP } from './volume13/combat/techniqueSkillService';
import { V13_EQUIPMENT_MAP } from './volume13/combat/equipmentService';
import { V13_FROZEN_LEGACY_WHITELIST } from './volume13/combat/data/frozenCombatData';
import {
  createDefaultVolume13State,
  dispatchV13HostDomainAction,
  createV13HostSavePersistenceAdapter,
} from './volume13';

import { loadAuthenticInitialSave } from '../../scripts/lib/v13LongTermPlayerDriver';

function loadAuthenticV12GraduatedHost(): GameState {
  const { host } = loadAuthenticInitialSave(process.cwd());
  const clone: GameState = structuredClone(host);
  if (!clone.volume13) {
    clone.volume13 = createDefaultVolume13State();
  }
  clone.volume13.unlocked = true;
  clone.volume13.realmStage = 'T08';
  clone.volume13.authorityTier = 'Q9';
  clone.volume13.daosAndFusions.daoLevels['DAO-01'] = 8;
  clone.volume13.daosAndFusions.daoLevels['DAO-02'] = 8;
  clone.volume13.authoritiesAndProofs.authorityLevels = {
    'AUTH-01': 2,
    'AUTH-02': 2,
    'AUTH-03': 2,
    'AUTH-04': 2,
    'AUTH-05': 2,
    'AUTH-06': 2,
    'AUTH-07': 2,
  };
  clone.volume13.worldExploration.currentMapId = 'XIII-16';
  if (!clone.volume13.worldExploration.clearedOfficialMaps.includes('XIII-16')) {
    clone.volume13.worldExploration.clearedOfficialMaps.push('XIII-16');
  }
  return clone;
}

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    },
    removeItem(k: string) {
      map.delete(k);
    },
    clear() {
      map.clear();
    },
    get length() {
      return map.size;
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null;
    },
  };
}

// ============================================================================
// WP-A01 / D225: Real Combat Profile Single-Application & Single-Variable A/B
// ============================================================================
test('FINAL02-D225-01: computeDerivedStats applies V13 realm panel multiplier once; Dao Trial profile has zero double-multiplication', () => {
  const stages = ['T01', 'T05', 'T08', 'T12'] as const;
  for (const stage of stages) {
    const host = loadAuthenticV12GraduatedHost();
    host.volume13!.realmStage = stage;
    host.equipment = {};
    host.volume13!.techniquesAndSkills.techniqueLevels = {};
    host.volume13!.techniquesAndSkills.skillLevels = {};
    host.volume13!.ringPolicyAndLegacyAscension.activeLegacyAscensionIds = [];

    const derived = computeDerivedStats(host);
    const mult = getV13RealmPanelMultiplier(host.volume13!);

    // Verify computeDerivedStats ALREADY scaled by mult once (compared to unlocked=false)
    const hostLocked: GameState = JSON.parse(JSON.stringify(host));
    hostLocked.volume13!.unlocked = false;
    const derivedLocked = computeDerivedStats(hostLocked);
    assert.ok(
      Math.abs(derived.atk / derivedLocked.atk - mult.atkMult) < 0.02,
      `Stage ${stage}: expected derived.atk ratio ~${mult.atkMult}, got ${derived.atk / derivedLocked.atk}`
    );
    assert.ok(
      Math.abs(derived.def / derivedLocked.def - mult.defMult) < 0.02,
      `Stage ${stage}: expected derived.def ratio ~${mult.defMult}, got ${derived.def / derivedLocked.def}`
    );
    assert.ok(
      Math.abs(derived.maxHp / derivedLocked.maxHp - mult.hpMult) < 0.02,
      `Stage ${stage}: expected derived.maxHp ratio ~${mult.hpMult}, got ${derived.maxHp / derivedLocked.maxHp}`
    );

    // Verify Dao Trial profile does NOT multiply by panelMult a second time
    const profile = buildV13DaoTrialCombatProfile(host);
    const expectedCritFactor = 1 + Math.min(1, Math.max(0, derived.critRate)) * (Math.max(1, derived.critDmg) - 1);
    const expectedDps = derived.atk * expectedCritFactor * Math.max(0.25, derived.attackSpeed);
    assert.ok(
      Math.abs(profile.baseLegacyDps / expectedDps - 1) < 1e-6,
      `Stage ${stage}: double-mult detected on baseLegacyDps (${profile.baseLegacyDps / expectedDps})`
    );
    assert.ok(
      Math.abs(profile.maxHp / derived.maxHp - 1) < 1e-6,
      `Stage ${stage}: double-mult detected on maxHp (${profile.maxHp / derived.maxHp})`
    );
    assert.ok(
      Math.abs(profile.def / derived.def - 1) < 1e-6,
      `Stage ${stage}: double-mult detected on def (${profile.def / derived.def})`
    );
  }
});

test('FINAL02-D225-02: Single-variable A/B proves techniques, top-6 skills, equipment, fusion, strategy, domain, and legacy ascension each map faithfully', () => {
  const baseHost = loadAuthenticV12GraduatedHost();
  baseHost.equipment = {};
  baseHost.volume13!.techniquesAndSkills.techniqueLevels = {};
  baseHost.volume13!.techniquesAndSkills.skillLevels = {};
  baseHost.volume13!.daosAndFusions.unlockedBasicFusions = [];
  baseHost.volume13!.daosAndFusions.activeBuild = {
    primaryDaoId: 'DAO-01',
    secondaryDaoIds: ['DAO-02', 'DAO-03'],
    fusionId: null,
  };
  baseHost.volume13!.domainsState.activeDomainId = null;
  baseHost.volume13!.ringPolicyAndLegacyAscension.activeLegacyAscensionIds = [];
  baseHost.volume13!.uiPreferences.autoAuthorityStrategyId = 'CAUSAL_COUNTER';

  const baseProfile = buildV13DaoTrialCombatProfile(baseHost);

  // A/B 1: Technique level
  const techId = Object.keys(V13_TECHNIQUE_MAP)[0];
  const techHost: GameState = JSON.parse(JSON.stringify(baseHost));
  techHost.volume13!.techniquesAndSkills.techniqueLevels[techId] = 5;
  const techProfile = buildV13DaoTrialCombatProfile(techHost);
  assert.ok(
    (techProfile.techniqueSkill?.passiveMultiplier ?? 1) > (baseProfile.techniqueSkill?.passiveMultiplier ?? 1),
    'Technique Lv5 must increase techniqueSkill.passiveMultiplier'
  );

  // A/B 2: Skill levels + Top-6 deterministic selection
  const skillIds = Object.keys(V13_SKILL_MAP).slice(0, 7);
  const skill6Host: GameState = JSON.parse(JSON.stringify(baseHost));
  for (let i = 0; i < 6; i += 1) {
    skill6Host.volume13!.techniquesAndSkills.skillLevels[skillIds[i]] = 2;
  }
  const skill6Profile = buildV13DaoTrialCombatProfile(skill6Host);
  assert.ok(
    (skill6Profile.techniqueSkill?.activeSkillDpsMultiplier ?? 1) >
      (baseProfile.techniqueSkill?.activeSkillDpsMultiplier ?? 1),
    '6 learned skills at Lv2 must increase techniqueSkill.activeSkillDpsMultiplier'
  );
  // Adding a 7th lower-level skill (Lv1) must NOT change top-6 contribution
  const skill7LowHost: GameState = JSON.parse(JSON.stringify(skill6Host));
  skill7LowHost.volume13!.techniquesAndSkills.skillLevels[skillIds[6]] = 1;
  const skill7LowProfile = buildV13DaoTrialCombatProfile(skill7LowHost);
  assert.equal(
    skill7LowProfile.techniqueSkill?.activeSkillDpsMultiplier,
    skill6Profile.techniqueSkill?.activeSkillDpsMultiplier,
    '7th lower-level skill must not enter top-6 active skills'
  );
  // Raising 7th skill to Lv10 MUST swap into top-6 and increase contribution
  const skill7HighHost: GameState = JSON.parse(JSON.stringify(skill6Host));
  skill7HighHost.volume13!.techniquesAndSkills.skillLevels[skillIds[6]] = 10;
  const skill7HighProfile = buildV13DaoTrialCombatProfile(skill7HighHost);
  assert.ok(
    (skill7HighProfile.techniqueSkill?.activeSkillDpsMultiplier ?? 1) >
      (skill6Profile.techniqueSkill?.activeSkillDpsMultiplier ?? 1),
    '7th skill raised to Lv10 must replace a Lv2 skill in top-6 and raise activeSkillDpsMultiplier'
  );

  // A/B 3: Real V13 Equipment
  const equipId = Object.keys(V13_EQUIPMENT_MAP)[0];
  const equipHost: GameState = JSON.parse(JSON.stringify(baseHost));
  (equipHost.equipment as Record<string, unknown>)['weapon'] = { id: equipId, itemId: equipId };
  const equipProfile = buildV13DaoTrialCombatProfile(equipHost);
  assert.ok(equipProfile.equipment, 'Real V13 equipment must populate profile.equipment');
  assert.ok(
    equipProfile.maxHp >= baseProfile.maxHp && equipProfile.def >= baseProfile.def,
    'V13 equipment must apply its real HP/DEF multipliers'
  );

  // A/B 4: Fusion activation (unactivated vs activated & unlocked)
  const unactivatedFusionHost: GameState = JSON.parse(JSON.stringify(baseHost));
  unactivatedFusionHost.volume13!.daosAndFusions.unlockedBasicFusions = ['FUS-B01'];
  unactivatedFusionHost.volume13!.daosAndFusions.activeBuild!.fusionId = null;
  assert.deepEqual(
    buildV13DaoTrialCombatProfile(unactivatedFusionHost).equippedFusionIds,
    [],
    'Unlocked but unactivated fusion must NOT auto-fill'
  );
  const activatedFusionHost: GameState = JSON.parse(JSON.stringify(unactivatedFusionHost));
  activatedFusionHost.volume13!.daosAndFusions.activeBuild!.fusionId = 'FUS-B01';
  assert.deepEqual(
    buildV13DaoTrialCombatProfile(activatedFusionHost).equippedFusionIds,
    ['FUS-B01'],
    'Activated unlocked fusion must be included'
  );

  // A/B 5: Auto-Authority Strategy
  const stratHost: GameState = JSON.parse(JSON.stringify(baseHost));
  stratHost.volume13!.uiPreferences.autoAuthorityStrategyId = 'EXTREME_OFFENSE';
  assert.equal(buildV13DaoTrialCombatProfile(stratHost).autoAuthorityStrategyId, 'EXTREME_OFFENSE');
  stratHost.volume13!.uiPreferences.autoAuthorityStrategyId = 'ETERNAL_DEFENSE';
  assert.equal(buildV13DaoTrialCombatProfile(stratHost).autoAuthorityStrategyId, 'ETERNAL_DEFENSE');

  // A/B 6: Active Domain
  const domHost: GameState = JSON.parse(JSON.stringify(baseHost));
  domHost.volume13!.domainsState.activeDomainId = 'DOMAIN-01';
  assert.equal(buildV13DaoTrialCombatProfile(domHost).activeDomainId, 'DOMAIN-01');

  // A/B 7: Legacy Ascension Rights
  const legacyId = V13_FROZEN_LEGACY_WHITELIST[0]?.id;
  assert.ok(legacyId, 'Whitelist must contain at least one legacy item');
  const legacyHost: GameState = JSON.parse(JSON.stringify(baseHost));
  legacyHost.volume13!.ringPolicyAndLegacyAscension.activeLegacyAscensionIds = [legacyId];
  legacyHost.volume13!.ringPolicyAndLegacyAscension.ascensionTiers = {
    ...(legacyHost.volume13!.ringPolicyAndLegacyAscension.ascensionTiers ?? {}),
    [legacyId]: 'H2',
  };
  const legacyProfile = buildV13DaoTrialCombatProfile(legacyHost);
  assert.ok(legacyProfile.legacyAscension, 'Active whitelisted legacy ascension item must populate profile.legacyAscension');
});

// ============================================================================
// WP-A02 / D226: All 16 Trusted Save & Time Context Scenarios
// ============================================================================
test('FINAL02-D226-01: All 16 required trusted save, slot, map, permission, clock, and concurrency scenarios', () => {
  const baseTs = 2_000_000_000_000;

  // 1. Missing slot
  {
    const host = loadAuthenticV12GraduatedHost();
    const res = startV13DaoTrialSession(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      entryMapId: 'DAO_HALL',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(res.ok, false);
    assert.equal(res.errorCode, 'ERR_V13_DAO_TRIAL_MISSING_SLOT');
  }

  // 2. Forged slot (caller vs trusted mismatch & invalid slot name)
  {
    const host = loadAuthenticV12GraduatedHost();
    const rMismatch = startV13DaoTrialSession(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_2',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(rMismatch.ok, false);
    assert.equal(rMismatch.errorCode, 'ERR_V13_DAO_TRIAL_FORGED_SLOT');

    const rInvalid = startV13DaoTrialSession(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_99',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(rInvalid.ok, false);
    assert.equal(rInvalid.errorCode, 'ERR_V13_DAO_TRIAL_INVALID_SLOT');
  }

  // 3. Same-name & same-createdAt different saves (no saveId) must NOT collide
  {
    const hostA = loadAuthenticV12GraduatedHost();
    const hostB = loadAuthenticV12GraduatedHost();
    delete (hostA as unknown as Record<string, unknown>).saveId;
    delete (hostA as unknown as Record<string, unknown>).id;
    delete (hostB as unknown as Record<string, unknown>).saveId;
    delete (hostB as unknown as Record<string, unknown>).id;
    (hostA as unknown as Record<string, unknown>).playerName = 'TwinDaoist';
    (hostB as unknown as Record<string, unknown>).playerName = 'TwinDaoist';
    (hostA as unknown as Record<string, unknown>).createdAt = 1_700_000_000_000;
    (hostB as unknown as Record<string, unknown>).createdAt = 1_700_000_000_000;

    const sA = startV13DaoTrialSession(hostA, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(sA.ok, true);
    const execOnB = executeV13DaoTrialEncounter(sA.session!, hostB, {
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(execOnB.ok, false);
    assert.equal(execOnB.errorCode, 'ERR_V13_DAO_TRIAL_CONTEXT_MISMATCH');
  }

  // 4. Cross-slot real session
  {
    const host = loadAuthenticV12GraduatedHost();
    const s1 = startV13DaoTrialSession(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(s1.ok, true);
    const execSlot2 = executeV13DaoTrialEncounter(s1.session!, host, {
      saveSlotId: 'slot_2',
      trustedSaveSlotId: 'slot_2',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(execSlot2.ok, false);
    assert.equal(execSlot2.errorCode, 'ERR_V13_DAO_TRIAL_CONTEXT_MISMATCH');
  }

  // 5. Cross-slot real receipt
  {
    const host = loadAuthenticV12GraduatedHost();
    const s1 = startV13DaoTrialSession(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    const exec1 = executeV13DaoTrialEncounter(s1.session!, host, {
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(exec1.ok, true);
    const settleSlot2 = settleV13DaoTrialVictory(host, exec1.receipt!, {
      txId: 'tx_cross_slot_receipt',
      saveSlotId: 'slot_2',
      trustedSaveSlotId: 'slot_2',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(settleSlot2.ok, false);
    assert.equal(settleSlot2.errorCode, 'ERR_V13_DAO_TRIAL_CONTEXT_MISMATCH');
  }

  // 6. Stale stateRevision
  {
    const host = loadAuthenticV12GraduatedHost();
    const s1 = startV13DaoTrialSession(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    host.volume13!.stateRevision += 1;
    const execStale = executeV13DaoTrialEncounter(s1.session!, host, {
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(execStale.ok, false);
    assert.equal(execStale.errorCode, 'ERR_V13_DAO_TRIAL_STALE_REVISION');
  }

  // 7. Illegal map entry (unreached map & bogus map ID)
  {
    const host = loadAuthenticV12GraduatedHost();
    const rUnreached = startV13DaoTrialSession(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'XIII-32',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(rUnreached.ok, false);
    assert.equal(rUnreached.errorCode, 'ERR_V13_DAO_TRIAL_INVALID_ENTRY');

    const rBogus = startV13DaoTrialSession(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'HACK_MAP',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(rBogus.ok, false);
    assert.equal(rBogus.errorCode, 'ERR_V13_DAO_TRIAL_INVALID_ENTRY');
  }

  // 8. Permission change mid-session
  {
    const host = loadAuthenticV12GraduatedHost();
    const s1 = startV13DaoTrialSession(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(s1.ok, true);
    host.volume13!.authorityTier = 'Q5';
    const execPermDrop = executeV13DaoTrialEncounter(s1.session!, host, {
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(execPermDrop.ok, false);
    assert.equal(execPermDrop.errorCode, 'ERR_V13_DAO_PERMISSION_NOT_MET');
  }

  // 9. Future timestamp
  {
    const host = loadAuthenticV12GraduatedHost();
    const rFuture = startV13DaoTrialSession(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs + 300_000,
      trustedNowMs: baseTs,
    });
    assert.equal(rFuture.ok, false);
    assert.equal(rFuture.errorCode, 'ERR_V13_DAO_TRIAL_FUTURE_TIMESTAMP');
  }

  // 10. Clock rollback
  {
    const host = loadAuthenticV12GraduatedHost();
    const c1 = challengeV13DaoTrial(host, {
      daoId: 'DAO-01',
      txId: 'tx_clk_1',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(c1.ok, true, `c1 failed: ${c1.errorCode} ${c1.errorDetail}`);
    host.volume13 = c1.state;

    const rRollback = startV13DaoTrialSession(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs - 10_000,
      trustedNowMs: baseTs - 10_000,
    });
    assert.equal(rRollback.ok, false);
    assert.equal(rRollback.errorCode, 'ERR_V13_DAO_TRIAL_CLOCK_ROLLBACK');
  }

  // 11. Zero-time repeat & 12. Parallel time windows across different Dao bosses
  {
    const host = loadAuthenticV12GraduatedHost();
    const c1 = challengeV13DaoTrial(host, {
      daoId: 'DAO-01',
      txId: 'tx_win_1',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(c1.ok, true, `c1 failed: ${c1.errorCode} ${c1.errorDetail}`);
    host.volume13 = c1.state;

    // 11. Zero-time repeat on same boss
    const rZero = challengeV13DaoTrial(host, {
      daoId: 'DAO-01',
      txId: 'tx_win_zero',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs,
      trustedNowMs: baseTs,
    });
    assert.equal(rZero.ok, false);
    assert.equal(rZero.errorCode, 'ERR_V13_DAO_TRIAL_PARALLEL_WINDOW_OVERLAP');

    // 12. Parallel time window on DIFFERENT Dao boss (DAO-02 / DT02) overlapping DAO-01 window
    const rParallel = challengeV13DaoTrial(host, {
      daoId: 'DAO-02',
      txId: 'tx_win_parallel_dao2',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs + 1000, // less than DT02 combatDurationMs (~22s)
      trustedNowMs: baseTs + 1000,
    });
    assert.equal(rParallel.ok, false);
    assert.equal(rParallel.errorCode, 'ERR_V13_DAO_TRIAL_PARALLEL_WINDOW_OVERLAP');

    // After full combat duration window passes, DAO-02 succeeds cleanly
    const rAfterWindow = challengeV13DaoTrial(host, {
      daoId: 'DAO-02',
      txId: 'tx_win_after_dao2',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs + 60_000,
      trustedNowMs: baseTs + 60_000,
    });
    assert.equal(rAfterWindow.ok, true);
    assert.equal(rAfterWindow.isFirstClear, true);
  }

  // 13. Reload / re-entry + 14. Duplicate claim + 15. Persistence failure + 16. Legal clear & legal repeat
  {
    const storage = createMemoryStorage();
    const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
    const host = loadAuthenticV12GraduatedHost();

    // 15. Persistence failure -> atomic rollback
    const failingAdapter = {
      persist() {
        return { ok: false, errorCode: 'ERR_DISK_FULL', errorDetail: 'Simulated disk full' };
      },
    };
    const rFailPersist = challengeV13DaoTrial(host, {
      daoId: 'DAO-01',
      txId: 'tx_persist_fail',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs,
      trustedNowMs: baseTs,
      persistenceAdapter: failingAdapter,
    });
    assert.equal(rFailPersist.ok, false);
    assert.equal(host.volume13!.daosAndFusions.clearedDaoTrials.includes('DAO-01'), false);

    // 16a. Legal first clear via dispatcher + persistence
    const d1 = dispatchV13HostDomainAction(
      host,
      {
        type: 'CHALLENGE_DAO_TRIAL',
        daoId: 'DAO-01',
        txId: 'tx_legal_first',
        timestamp: baseTs,
        isOnlineRealRun: true,
        saveSlotId: 'slot_1',
        entryMapId: 'DAO_HALL',
      },
      {
        hostPersistenceAdapter: adapter,
        trustedSaveSlotId: 'slot_1',
        trustedNowMs: baseTs,
        runtimeMode: 'ONLINE_REAL',
      }
    );
    assert.equal(d1.ok, true);
    assert.ok(d1.hostState.volume13!.daosAndFusions.clearedDaoTrials.includes('DAO-01'));
    assert.ok(d1.hostState.volume13!.permanentClaims.bossFirstClear.includes('DT01'));

    // 13. Reload / re-entry from serialized JSON
    const reloadedHost: GameState = JSON.parse(JSON.stringify(d1.hostState));
    assert.ok(reloadedHost.volume13!.daosAndFusions.clearedDaoTrials.includes('DAO-01'));
    const daoOriginBeforeRepeat = reloadedHost.volume13!.currencies.dao_origin;
    const markBeforeRepeat = reloadedHost.volume13!.currencies.transcend_mark;

    // 16b. Legal repeat after real combat duration -> grants 120 dao_origin, 0 transcend_mark
    const d2 = challengeV13DaoTrial(reloadedHost, {
      daoId: 'DAO-01',
      txId: 'tx_legal_repeat',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs + 60_000,
      trustedNowMs: baseTs + 60_000,
    });
    assert.equal(d2.ok, true);
    assert.equal(d2.isFirstClear, false);
    assert.equal(d2.daoOriginGranted, 120);
    assert.equal(d2.transcendMarkGranted, 0);
    assert.equal(d2.state.currencies.dao_origin - daoOriginBeforeRepeat, 120);
    assert.equal(d2.state.currencies.transcend_mark, markBeforeRepeat);

    // 14. Duplicate claim on same receipt
    reloadedHost.volume13 = d2.state;
    const sDup = startV13DaoTrialSession(reloadedHost, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
      timestamp: baseTs + 120_000,
      trustedNowMs: baseTs + 120_000,
    });
    const eDup = executeV13DaoTrialEncounter(sDup.session!, reloadedHost, {
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      timestamp: baseTs + 120_000,
      trustedNowMs: baseTs + 120_000,
    });
    const set1 = settleV13DaoTrialVictory(reloadedHost, eDup.receipt!, {
      txId: 'tx_dup_1',
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      timestamp: baseTs + 120_000,
      trustedNowMs: baseTs + 120_000,
    });
    assert.equal(set1.ok, true);
    const set2 = settleV13DaoTrialVictory(reloadedHost, eDup.receipt!, {
      txId: 'tx_dup_2',
      saveSlotId: 'slot_1',
      trustedSaveSlotId: 'slot_1',
      timestamp: baseTs + 120_000,
      trustedNowMs: baseTs + 120_000,
    });
    assert.equal(set2.ok, false);
    assert.equal(set2.errorCode, 'ERR_V13_DAO_TRIAL_RECEIPT_CONSUMED');
  }
});
