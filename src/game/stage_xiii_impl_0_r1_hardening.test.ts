import test from 'node:test';
import assert from 'node:assert/strict';
import {
  V13_TX_REPLAY_LOG_LIMIT,
  V13Registry,
  classifyContentId,
  confirmOrRecoverPendingV13Commit,
  createAndVerifyPreV13Backup,
  createDefaultVolume13State,
  executeV13Transaction,
  inspectV13ImportPayload,
  migrateVolume13Namespace,
  validateV13RegistryConsistency,
  validateVolume13State,
  type V13PersistenceAdapter,
  type V13StorageBackend,
  type Volume13State,
} from './volume13';
import { V13_FROZEN_REGISTRY_DATA } from './volume13/registry/frozenRegistryData';
import { createInitialGameState, exportEncryptedSave, importEncryptedSave } from './systems/saveSystem';

function cloneState(st: Volume13State): Volume13State {
  return JSON.parse(JSON.stringify(st)) as Volume13State;
}

function makeMemoryStorage(): V13StorageBackend & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

// ============================================================================
// WP-01 (P0-01): Strict Permanent Authoritative Schema Validation (NC-I0R1-01..06)
// ============================================================================

test('NC-I0R1-01 [P0-01]: Primitive/string/array substitution on permanent subtrees triggers FATAL quarantine (no silent fallback)', () => {
  const badSubstitutions: Array<[string, (s: Record<string, unknown>) => void]> = [
    ['daosAndFusions=string', (s) => { s.daosAndFusions = 'corrupted'; }],
    ['authoritiesAndProofs=array', (s) => { s.authoritiesAndProofs = []; }],
    ['domainsState=null', (s) => { s.domainsState = null; }],
    ['worldExploration=number', (s) => { s.worldExploration = 42; }],
    ['reconstructedWorlds=boolean', (s) => { s.reconstructedWorlds = true; }],
    ['endingsAndAchievements=string', (s) => { s.endingsAndAchievements = 'END-01'; }],
  ];

  for (const [label, mut] of badSubstitutions) {
    const raw = cloneState(createDefaultVolume13State()) as unknown as Record<string, unknown>;
    mut(raw);
    const val = validateVolume13State(raw);
    assert.equal(val.ok, false, `validateVolume13State must reject ${label}`);
    assert.equal(val.diagnostics.some((d) => d.severity === 'FATAL_QUARANTINE'), true, `validateVolume13State must quarantine ${label}`);

    const mig = migrateVolume13Namespace(raw);
    assert.equal(mig.status, 'QUARANTINED_CORRUPT_OR_UNSUPPORTED', `migrator must quarantine ${label}`);
    assert.equal(mig.state?.quarantine?.quarantined, true, `migrated state must be quarantined for ${label}`);
  }
});

test('NC-I0R1-02 [P0-01]: Missing or corrupted breakthroughHistory triggers FATAL quarantine', () => {
  const missing = cloneState(createDefaultVolume13State()) as unknown as Record<string, unknown>;
  delete missing.breakthroughHistory;
  const rMissing = validateVolume13State(missing);
  assert.equal(rMissing.ok, false);
  assert.equal(rMissing.diagnostics.some((d) => d.severity === 'FATAL_QUARANTINE'), true);

  const badEntry = cloneState(createDefaultVolume13State()) as unknown as Record<string, unknown>;
  badEntry.breakthroughHistory = [{ stage: 'T99', txId: '', atTimestamp: -5, permissionAtBreakthrough: 'Q99' }];
  const rBad = validateVolume13State(badEntry);
  assert.equal(rBad.ok, false);
  assert.equal(rBad.diagnostics.some((d) => d.severity === 'FATAL_QUARANTINE'), true);
});

test('NC-I0R1-03 [P0-01]: Missing or extra keys in fixed key sets (9 daos, 7 auths, 7 proofs, 3 domains, 13 steles, 6 worlds) quarantined', () => {
  const s1 = cloneState(createDefaultVolume13State());
  delete s1.daosAndFusions.daoLevels[V13Registry.daos[0].id];
  assert.equal(validateVolume13State(s1).ok, false);

  const s2 = cloneState(createDefaultVolume13State());
  (s2.daosAndFusions.daoLevels as Record<string, number>)['DAO-FAKE'] = 1;
  assert.equal(validateVolume13State(s2).ok, false);

  const s3 = cloneState(createDefaultVolume13State());
  delete s3.authoritiesAndProofs.authorityLevels[V13Registry.authorities[0].id];
  assert.equal(validateVolume13State(s3).ok, false);

  const s4 = cloneState(createDefaultVolume13State());
  delete s4.authoritiesAndProofs.proofStates[V13Registry.proofs[0].id];
  assert.equal(validateVolume13State(s4).ok, false);

  const s5 = cloneState(createDefaultVolume13State());
  delete s5.domainsState.domainLevels[V13Registry.domains[0].id];
  assert.equal(validateVolume13State(s5).ok, false);

  const s6 = cloneState(createDefaultVolume13State());
  delete s6.reconstructedWorlds.worlds[V13Registry.worlds[0].id];
  assert.equal(validateVolume13State(s6).ok, false);
});

test('NC-I0R1-04 [P0-01]: bossFirstClear <-> firstClearClaims and authUnifyCert <-> unificationCertCompleted desync quarantined', () => {
  const s1 = cloneState(createDefaultVolume13State());
  s1.permanentClaims.bossFirstClear.push('RB01');
  assert.equal(validateVolume13State(s1).ok, false);

  const s2 = cloneState(createDefaultVolume13State());
  s2.permanentClaims.authUnifyCert = true;
  s2.authoritiesAndProofs.unificationCertCompleted = false;
  assert.equal(validateVolume13State(s2).ok, false);
});

test('NC-I0R1-05 [P0-01]: highestEnding <-> endingHistory rank mismatch quarantined', () => {
  const s1 = cloneState(createDefaultVolume13State());
  s1.endingsAndAchievements.highestEnding = 'END-03';
  s1.endingsAndAchievements.endingHistory = ['END-01'];
  assert.equal(validateVolume13State(s1).ok, false);

  const s2 = cloneState(createDefaultVolume13State());
  s2.endingsAndAchievements.highestEnding = 'END-01';
  s2.endingsAndAchievements.endingHistory = ['END-01', 'END-02'];
  assert.equal(validateVolume13State(s2).ok, false);
});

test('NC-I0R1-06 [P0-01]: activeLegacyAscensionIds subset violation, duplicate ring IDs, or unsafe integers quarantined', () => {
  const validLegacy = V13Registry.legacyWhitelistIds[0];
  const s1 = cloneState(createDefaultVolume13State());
  s1.ringPolicyAndLegacyAscension.activeLegacyAscensionIds = [validLegacy];
  s1.ringPolicyAndLegacyAscension.ascendedLegacyIds = [];
  assert.equal(validateVolume13State(s1).ok, false);

  const s2 = cloneState(createDefaultVolume13State());
  s2.ringPolicyAndLegacyAscension.activeV13PrimaryRingSlots = ['ring1', 'ring1'];
  assert.equal(validateVolume13State(s2).ok, false);

  const s3 = cloneState(createDefaultVolume13State());
  s3.currencies.dao_origin = 12.5;
  assert.equal(validateVolume13State(s3).ok, false);
});

// ============================================================================
// WP-02 (P0-02): State-Transition Invariants & Authorization (NC-I0R1-07..12)
// ============================================================================

test('NC-I0R1-07 [P0-02]: Callback cannot delete a previously recorded permanent claim', () => {
  let st = createDefaultVolume13State();
  st.unlocked = true;
  const first = executeV13Transaction(st, {
    txId: 'tx_r1_07_seed',
    actionType: 'SEED_CLAIM',
    timestamp: 100,
    permanentClaim: { category: 'questOneTime', claimId: 'Q_SEED_01' },
  });
  assert.equal(first.ok, true);
  st = first.state;

  const evil = executeV13Transaction(st, {
    txId: 'tx_r1_07_delete',
    actionType: 'EVIL_DELETE',
    timestamp: 101,
    applyStateMutation: (draft) => {
      draft.permanentClaims.questOneTime = [];
    },
  });
  assert.equal(evil.ok, false);
  assert.equal(evil.status, 'ROLLED_BACK');
  assert.equal(evil.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');
  assert.deepEqual(evil.state.permanentClaims.questOneTime, ['Q_SEED_01']);
});

test('NC-I0R1-08 [P0-02]: Callback cannot tamper with txReplayLog or repeatableReplayGuard', () => {
  const st = createDefaultVolume13State();
  st.unlocked = true;

  const tamperLog = executeV13Transaction(st, {
    txId: 'tx_r1_08_log',
    actionType: 'TAMPER_LOG',
    timestamp: 100,
    applyStateMutation: (draft) => {
      draft.txReplayLog = [];
    },
  });
  assert.equal(tamperLog.ok, false);
  assert.equal(tamperLog.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');

  const tamperGuard = executeV13Transaction(st, {
    txId: 'tx_r1_08_guard',
    actionType: 'TAMPER_GUARD',
    timestamp: 101,
    applyStateMutation: (draft) => {
      draft.repeatableReplayGuard.monotonicSeqBySource['forged'] = 999;
    },
  });
  assert.equal(tamperGuard.ok, false);
  assert.equal(tamperGuard.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');
});

test('NC-I0R1-09 [P0-02]: Callback cannot directly mutate currencies bypassing costs/rewards', () => {
  const st = createDefaultVolume13State();
  st.unlocked = true;
  st.currencies.dao_origin = 500;

  const r = executeV13Transaction(st, {
    txId: 'tx_r1_09_currency',
    actionType: 'CURRENCY_FORGE',
    timestamp: 100,
    applyStateMutation: (draft) => {
      draft.currencies.dao_origin += 999999;
    },
  });
  assert.equal(r.ok, false);
  assert.equal(r.status, 'ROLLED_BACK');
  assert.equal(r.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');
  assert.equal(r.state.currencies.dao_origin, 500);
});

test('NC-I0R1-10 [P0-02]: Callback cannot regress daoFruit, realmStage, authorityTier, highestEnding, or delete breakthroughHistory', () => {
  const st = createDefaultVolume13State();
  st.unlocked = true;
  st.realmStage = 'T05';
  st.authorityTier = 'Q7';
  st.daoFruit = 120;
  st.breakthroughHistory = [{ stage: 'T05', txId: 'prev_bt', atTimestamp: 50, permissionAtBreakthrough: 'Q7' }];
  st.endingsAndAchievements.endingHistory = ['END-01', 'END-02'];
  st.endingsAndAchievements.highestEnding = 'END-02';

  const r1 = executeV13Transaction(st, {
    txId: 'tx_r1_10_a',
    actionType: 'REGRESS_STAGE',
    timestamp: 100,
    applyStateMutation: (d) => { d.realmStage = 'T04'; },
  });
  assert.equal(r1.ok, false);
  assert.equal(r1.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');

  const r2 = executeV13Transaction(st, {
    txId: 'tx_r1_10_b',
    actionType: 'REGRESS_FRUIT',
    timestamp: 101,
    applyStateMutation: (d) => { d.daoFruit = 100; },
  });
  assert.equal(r2.ok, false);
  assert.equal(r2.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');

  const r3 = executeV13Transaction(st, {
    txId: 'tx_r1_10_c',
    actionType: 'DELETE_BT',
    timestamp: 102,
    applyStateMutation: (d) => { d.breakthroughHistory = []; },
  });
  assert.equal(r3.ok, false);
  assert.equal(r3.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');

  const r4 = executeV13Transaction(st, {
    txId: 'tx_r1_10_d',
    actionType: 'REGRESS_ENDING',
    timestamp: 103,
    applyStateMutation: (d) => {
      d.endingsAndAchievements.highestEnding = 'END-01';
      d.endingsAndAchievements.endingHistory = ['END-01'];
    },
  });
  assert.equal(r4.ok, false);
  assert.equal(r4.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');
});

test('NC-I0R1-11 [P0-02]: Unauthorized T12/Q11/Q12/S3/bossFirstClear forgery blocked without matching authorizations', () => {
  const st = createDefaultVolume13State();
  st.unlocked = true;
  st.realmStage = 'T11';
  st.authorityTier = 'Q10';
  st.daoFruit = 285;
  st.permanentClaims.authUnifyCert = true;
  st.authoritiesAndProofs.unificationCertCompleted = true;

  const rStage = executeV13Transaction(st, {
    txId: 'tx_r1_11_t12',
    actionType: 'FORGE_T12',
    timestamp: 100,
    applyStateMutation: (d) => { d.realmStage = 'T12'; },
  });
  assert.equal(rStage.ok, false);
  assert.equal(rStage.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');

  // Q11 and Q12 forgery on a structurally valid T12 state (blocked purely by missing GRANT_PERMISSION_UPGRADE)
  const stT12 = cloneState(st);
  stT12.realmStage = 'T12';
  stT12.authorityTier = 'Q10';
  stT12.daoFruit = 300;
  for (const pr of V13Registry.proofs) stT12.authoritiesAndProofs.proofStates[pr.id] = 'S3';
  stT12.permanentClaims.bossFirstClear = ['FB01'];
  stT12.permanentClaims.firstClearClaims = ['FB01'];
  const rPermQ11 = executeV13Transaction(stT12, {
    txId: 'tx_r1_11_q11',
    actionType: 'FORGE_Q11',
    timestamp: 101,
    applyStateMutation: (d) => { d.authorityTier = 'Q11'; },
  });
  assert.equal(rPermQ11.ok, false);
  assert.equal(rPermQ11.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');

  const rPermQ12 = executeV13Transaction(stT12, {
    txId: 'tx_r1_11_q12',
    actionType: 'FORGE_Q12',
    timestamp: 102,
    applyStateMutation: (d) => { d.authorityTier = 'Q12'; },
  });
  assert.equal(rPermQ12.ok, false);
  assert.equal(rPermQ12.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');

  const rProof = executeV13Transaction(st, {
    txId: 'tx_r1_11_s1',
    actionType: 'FORGE_S1',
    timestamp: 102,
    applyStateMutation: (d) => { d.authoritiesAndProofs.proofStates[V13Registry.proofs[0].id] = 'S1'; },
  });
  assert.equal(rProof.ok, false);
  assert.equal(rProof.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');

  // S3 forgery on T11 is also rejected (double defense: structural + transition)
  const rProofS3 = executeV13Transaction(st, {
    txId: 'tx_r1_11_s3',
    actionType: 'FORGE_S3',
    timestamp: 102,
    applyStateMutation: (d) => { d.authoritiesAndProofs.proofStates[V13Registry.proofs[0].id] = 'S3'; },
  });
  assert.equal(rProofS3.ok, false);
  assert.equal(rProofS3.rolledBack, true);

  const rBoss = executeV13Transaction(st, {
    txId: 'tx_r1_11_boss',
    actionType: 'FORGE_BOSS',
    timestamp: 103,
    applyStateMutation: (d) => {
      d.permanentClaims.bossFirstClear.push('RB01');
      d.permanentClaims.firstClearClaims.push('RB01');
    },
  });
  assert.equal(rBoss.ok, false);
  assert.equal(rBoss.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');
});

test('NC-I0R1-12 [P0-02]: Callback cannot alter schemaVersion or toggle quarantine', () => {
  const st = createDefaultVolume13State();
  st.unlocked = true;

  const rSchema = executeV13Transaction(st, {
    txId: 'tx_r1_12_schema',
    actionType: 'FORGE_SCHEMA',
    timestamp: 100,
    applyStateMutation: (d) => { d.schemaVersion = 2; },
  });
  assert.equal(rSchema.ok, false);
  assert.equal(rSchema.rolledBack, true);

  const rQuar = executeV13Transaction(st, {
    txId: 'tx_r1_12_quar',
    actionType: 'FORGE_QUAR',
    timestamp: 101,
    applyStateMutation: (d) => { d.quarantine = { quarantined: true, reason: 'forged', preserveRawPayload: null, diagnostics: [], blockUnsafeWriteback: true }; },
  });
  assert.equal(rQuar.ok, false);
  assert.equal(rQuar.errorCode, 'TX_ERR_TRANSITION_INVARIANT_VIOLATION');
});

// ============================================================================
// WP-03 (P1-01): Persistence Failure, COMMIT_UNKNOWN & Stale Snapshot (NC-I0R1-13..18)
// ============================================================================

test('NC-I0R1-13 [P1-01]: Synchronous persist() throw (pre-write/quota) is caught and cleanly rolled back', () => {
  const st = createDefaultVolume13State();
  st.unlocked = true;
  st.currencies.dao_origin = 200;

  const throwingAdapter: V13PersistenceAdapter = {
    persist: () => {
      throw new Error('QuotaExceededError: storage full');
    },
  };

  const res = executeV13Transaction(
    st,
    { txId: 'tx_r1_13', actionType: 'SPEND', timestamp: 100, costs: { dao_origin: 50 } },
    throwingAdapter
  );
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.errorCode, 'TX_ERR_PERSISTENCE_FAILED');
  assert.equal(res.rolledBack, true);
  assert.equal(res.persisted, false);
  assert.equal(res.state.currencies.dao_origin, 200);
  assert.equal(res.state.pendingCommitGuard, null);
});

test('NC-I0R1-14 [P1-01]: Ambiguous post-write persistence failure enters COMMIT_UNKNOWN and sets pendingCommitGuard', () => {
  const st = createDefaultVolume13State();
  st.unlocked = true;
  st.currencies.dao_origin = 200;

  const ambiguousAdapter: V13PersistenceAdapter = {
    persist: () => ({ ok: false, writeAttempted: true, outcomeUnknown: true, error: 'I/O timeout after write' }),
  };

  const res = executeV13Transaction(
    st,
    { txId: 'tx_r1_14', actionType: 'SPEND', timestamp: 100, costs: { dao_origin: 50 } },
    ambiguousAdapter
  );
  assert.equal(res.ok, false);
  assert.equal(res.status, 'COMMIT_UNKNOWN');
  assert.equal(res.persistenceMode, 'COMMIT_UNKNOWN');
  assert.equal(res.errorCode, 'TX_ERR_PERSISTENCE_OUTCOME_UNKNOWN');
  assert.equal(res.persisted, false);
  assert.equal(res.state.pendingCommitGuard?.txId, 'tx_r1_14');
  assert.equal(res.state.pendingCommitGuard?.expectedRevision, 1);
});

test('NC-I0R1-15 [P1-01]: Blind retry is blocked while pendingCommitGuard is active', () => {
  const st = createDefaultVolume13State();
  st.unlocked = true;
  const ambiguousAdapter: V13PersistenceAdapter = {
    persist: () => {
      throw new Error('post_write timeout ambiguous');
    },
  };
  const unk = executeV13Transaction(
    st,
    { txId: 'tx_r1_15_first', actionType: 'REWARD', timestamp: 100, rewards: { dao_origin: 10 } },
    ambiguousAdapter
  );
  assert.equal(unk.status, 'COMMIT_UNKNOWN');

  const blindRetry = executeV13Transaction(unk.state, {
    txId: 'tx_r1_15_blind_retry',
    actionType: 'REWARD',
    timestamp: 101,
    rewards: { dao_origin: 10 },
  });
  assert.equal(blindRetry.ok, false);
  assert.equal(blindRetry.status, 'REJECTED');
  assert.equal(blindRetry.errorCode, 'TX_ERR_PENDING_COMMIT_UNKNOWN');
});

test('NC-I0R1-16 [P1-01]: confirmOrRecoverPendingV13Commit resolves both CONFIRMED_COMMITTED and CONFIRMED_NOT_COMMITTED_CLEARED', () => {
  const st = createDefaultVolume13State();
  st.unlocked = true;
  let stored: Volume13State | null = null;

  const postWriteCrashAdapter: V13PersistenceAdapter = {
    persist: (cand) => {
      stored = cloneState(cand);
      return { ok: false, writeAttempted: true, outcomeUnknown: true, error: 'Ack lost' };
    },
    confirmCommitted: (txId) => {
      if (stored && stored.txReplayLog.some((e) => e.txId === txId)) {
        return { ok: true, committed: true, state: stored };
      }
      return { ok: true, committed: false };
    },
  };

  const unk = executeV13Transaction(
    st,
    { txId: 'tx_r1_16_a', actionType: 'REWARD', timestamp: 100, rewards: { dao_origin: 77 } },
    postWriteCrashAdapter
  );
  assert.equal(unk.status, 'COMMIT_UNKNOWN');

  const recCommitted = confirmOrRecoverPendingV13Commit(unk.state, postWriteCrashAdapter);
  assert.equal(recCommitted.ok, true);
  assert.equal(recCommitted.resolution, 'CONFIRMED_COMMITTED');
  assert.equal(recCommitted.state.currencies.dao_origin, 77);
  assert.equal(recCommitted.state.pendingCommitGuard, null);

  // Now simulate write never reached storage
  stored = null;
  const unk2 = executeV13Transaction(
    st,
    { txId: 'tx_r1_16_b', actionType: 'REWARD', timestamp: 200, rewards: { dao_origin: 33 } },
    {
      persist: () => ({ ok: false, outcomeUnknown: true, error: 'Dropped before disk' }),
      confirmCommitted: () => ({ ok: true, committed: false }),
    }
  );
  assert.equal(unk2.status, 'COMMIT_UNKNOWN');
  const recCleared = confirmOrRecoverPendingV13Commit(unk2.state, {
    persist: () => ({ ok: true }),
    confirmCommitted: () => ({ ok: true, committed: false }),
  });
  assert.equal(recCleared.ok, true);
  assert.equal(recCleared.resolution, 'CONFIRMED_NOT_COMMITTED_CLEARED');
  assert.equal(recCleared.state.pendingCommitGuard, null);
});

test('NC-I0R1-17 [P1-01]: Stale snapshot conflict rejected via expectedStateRevision and live readCurrentRevision()', () => {
  const st = createDefaultVolume13State();
  st.unlocked = true;

  const r1 = executeV13Transaction(st, {
    txId: 'tx_r1_17_stale_arg',
    actionType: 'REWARD',
    timestamp: 100,
    expectedStateRevision: 5,
    rewards: { dao_origin: 10 },
  });
  assert.equal(r1.ok, false);
  assert.equal(r1.errorCode, 'TX_ERR_STALE_SNAPSHOT_CONFLICT');

  const r2 = executeV13Transaction(
    st,
    { txId: 'tx_r1_17_stale_storage', actionType: 'REWARD', timestamp: 101, rewards: { dao_origin: 10 } },
    {
      readCurrentRevision: () => ({ ok: true, revision: 2 }),
      persist: () => ({ ok: true }),
    }
  );
  assert.equal(r2.ok, false);
  assert.equal(r2.errorCode, 'TX_ERR_STALE_SNAPSHOT_CONFLICT');
});

test('NC-I0R1-18 [P1-01]: Honest persistenceMode reporting (IN_MEMORY_ONLY vs PERSISTENCE_VERIFIED)', () => {
  const st = createDefaultVolume13State();
  st.unlocked = true;

  const memOnly = executeV13Transaction(st, {
    txId: 'tx_r1_18_mem',
    actionType: 'REWARD',
    timestamp: 100,
    rewards: { dao_origin: 5 },
  });
  assert.equal(memOnly.ok, true);
  assert.equal(memOnly.status, 'COMMITTED');
  assert.equal(memOnly.persistenceMode, 'IN_MEMORY_ONLY');
  assert.equal(memOnly.persisted, false);

  const verified = executeV13Transaction(
    memOnly.state,
    { txId: 'tx_r1_18_disk', actionType: 'REWARD', timestamp: 101, rewards: { dao_origin: 5 } },
    { persist: () => ({ ok: true }) }
  );
  assert.equal(verified.ok, true);
  assert.equal(verified.status, 'COMMITTED');
  assert.equal(verified.persistenceMode, 'PERSISTENCE_VERIFIED');
  assert.equal(verified.persisted, true);
});

// ============================================================================
// WP-04 (P1-02): Immutable Pre-V13 Backup & Explicit Null Namespace (NC-I0R1-19..22)
// ============================================================================

test('NC-I0R1-19 [P1-02]: Immutable first pre-V13 backup blocks overwrite by different payload but allows idempotent identical retry', () => {
  const storage = makeMemoryStorage();
  const payloadA = JSON.stringify({ saveVersion: 2, playerName: 'PreV13Hero', realmIndex: 29 });
  const payloadB = JSON.stringify({ saveVersion: 2, playerName: 'MutatedHero', realmIndex: 29 });

  const first = createAndVerifyPreV13Backup('slot_1', payloadA, storage);
  assert.equal(first.ok, true);
  assert.equal(first.verified, true);
  assert.equal(first.alreadyExists, false);

  const idempotent = createAndVerifyPreV13Backup('slot_1', payloadA, storage);
  assert.equal(idempotent.ok, true);
  assert.equal(idempotent.alreadyExists, true);
  assert.equal(idempotent.idempotentMatch, true);

  const overwriteAttempt = createAndVerifyPreV13Backup('slot_1', payloadB, storage);
  assert.equal(overwriteAttempt.ok, false);
  assert.equal(overwriteAttempt.errorCode, 'BACKUP_IMMUTABLE_EXISTS');
  assert.equal(storage.getItem(first.backupKey), payloadA);
});

test('NC-I0R1-20 [P1-02]: Invalid slotId, empty/corrupt/unlocked payload rejected without corrupting existing backup; 6-slot isolation', () => {
  const storage = makeMemoryStorage();
  const validPayload = JSON.stringify({ saveVersion: 2, playerName: 'SafeHero', realmIndex: 29 });
  const okSlot1 = createAndVerifyPreV13Backup('slot_1', validPayload, storage);
  assert.equal(okSlot1.ok, true);

  assert.equal(createAndVerifyPreV13Backup('slot_0', validPayload, storage).errorCode, 'BACKUP_INVALID_SLOT');
  assert.equal(createAndVerifyPreV13Backup('slot_7', validPayload, storage).errorCode, 'BACKUP_INVALID_SLOT');
  assert.equal(createAndVerifyPreV13Backup('slot_1', '', storage).errorCode, 'BACKUP_INVALID_PAYLOAD');
  assert.equal(createAndVerifyPreV13Backup('slot_1', '{not_json', storage).errorCode, 'BACKUP_INVALID_PAYLOAD');
  assert.equal(
    createAndVerifyPreV13Backup('slot_1', JSON.stringify({ saveVersion: 2, volume13: { unlocked: true } }), storage).errorCode,
    'BACKUP_INVALID_PAYLOAD'
  );
  // Existing slot_1 backup completely untouched
  assert.equal(storage.getItem(okSlot1.backupKey), validPayload);

  // 6-slot isolation: slot_2..slot_6 can store independent backups
  for (let i = 2; i <= 6; i++) {
    const p = JSON.stringify({ saveVersion: 2, playerName: `Hero${i}`, realmIndex: 29 });
    const r = createAndVerifyPreV13Backup(`slot_${i}`, p, storage);
    assert.equal(r.ok, true);
    assert.equal(storage.getItem(r.backupKey), p);
  }
});

test('NC-I0R1-21 [P1-02]: Explicit volume13: null quarantined & blocked on import while undefined passes as legacy absent', () => {
  const migUndef = migrateVolume13Namespace(undefined);
  assert.equal(migUndef.status, 'ABSENT_LEGACY_SAFE');
  assert.equal(migUndef.state, undefined);

  const migNull = migrateVolume13Namespace(null);
  assert.equal(migNull.status, 'QUARANTINED_CORRUPT_OR_UNSUPPORTED');
  assert.equal(migNull.diagnostics.some((d) => d.code === 'ERR_V13_EXPLICIT_NULL_NAMESPACE'), true);

  const inspUndef = inspectV13ImportPayload(undefined);
  assert.equal(inspUndef.blockImport, false);
  assert.equal(inspUndef.hasVolume13, false);

  const inspNull = inspectV13ImportPayload(null);
  assert.equal(inspNull.blockImport, true);
  assert.equal(inspNull.hasVolume13, true);
  assert.equal(inspNull.reason, 'ERR_V13_EXPLICIT_NULL_NAMESPACE');
});

test('NC-I0R1-22 [P1-02]: Host saveSystem export/import quarantines explicit volume13: null while keeping absent volume13 legacy-clean', () => {
  const now = 1766200000000;
  const legacy = createInitialGameState('LegacyOnly', { now });
  assert.equal('volume13' in legacy, false);
  const tokLegacy = exportEncryptedSave(legacy, now);
  const impLegacy = importEncryptedSave(tokLegacy, now + 100);
  assert.equal(impLegacy.ok, true);
  if (impLegacy.ok) {
    assert.equal(impLegacy.state.volume13, undefined);
  }

  const nullV13 = createInitialGameState('ExplicitNullV13', { now }) as unknown as Record<string, unknown>;
  nullV13.volume13 = null;
  const tokNull = exportEncryptedSave(nullV13 as unknown as ReturnType<typeof createInitialGameState>, now);
  const impNull = importEncryptedSave(tokNull, now + 100);
  // Explicit volume13: null MUST either be blocked at import gate OR quarantined on load — never treated as healthy legacy absent
  if (impNull.ok) {
    assert.equal(impNull.state.volume13?.quarantine?.quarantined, true);
    assert.equal(
      impNull.state.volume13?.quarantine?.diagnostics.some((d) => d.code === 'ERR_V13_EXPLICIT_NULL_NAMESPACE'),
      true
    );
  } else {
    assert.ok(impNull.reason.includes('ERR_V13_EXPLICIT_NULL_NAMESPACE') || impNull.reason.length > 0);
  }
});

// ============================================================================
// WP-05 (P1-03): Long-Term Repeatable Event Anti-Replay (NC-I0R1-23..26)
// ============================================================================

test('NC-I0R1-23 [P1-03]: Repeatable unique_cycle replay blocked with different txId after 512 and 4096 evictions; next cycle allowed', () => {
  let st = createDefaultVolume13State();
  st.unlocked = true;

  const first = executeV13Transaction(st, {
    txId: 'tx_cycle_0',
    actionType: 'REPEAT_CYCLE',
    timestamp: 1,
    rewards: { dao_origin: 10 },
    repeatableEvent: { eventType: 'weekly_trial', cycleKey: '2026-W01', repeatable: true, mode: 'unique_cycle' },
  });
  assert.equal(first.ok, true);
  st = first.state;

  // Evict tx_cycle_0 far beyond 512 and 4096
  for (let i = 1; i <= 4096; i++) {
    const r = executeV13Transaction(st, {
      txId: `tx_evict_${i}`,
      actionType: 'NOOP_REWARD',
      timestamp: 10 + i,
      rewards: { dao_origin: 1 },
    });
    assert.equal(r.ok, true);
    st = r.state;
  }
  assert.equal(st.txReplayLog.length, V13_TX_REPLAY_LOG_LIMIT);
  assert.equal(st.txReplayLog.some((e) => e.txId === 'tx_cycle_0'), false);

  // Replay 2026-W01 with brand new txId -> MUST be blocked!
  const replay = executeV13Transaction(st, {
    txId: 'tx_cycle_0_replay_new_id',
    actionType: 'REPEAT_CYCLE',
    timestamp: 99999,
    rewards: { dao_origin: 10 },
    repeatableEvent: { eventType: 'weekly_trial', cycleKey: '2026-W01', repeatable: true, mode: 'unique_cycle' },
  });
  assert.equal(replay.ok, false);
  assert.equal(replay.errorCode, 'TX_ERR_REPEATABLE_EVENT_REPLAYED');

  // Next legitimate cycle 2026-W02 -> MUST succeed!
  const nextCycle = executeV13Transaction(st, {
    txId: 'tx_cycle_next',
    actionType: 'REPEAT_CYCLE',
    timestamp: 100000,
    rewards: { dao_origin: 10 },
    repeatableEvent: { eventType: 'weekly_trial', cycleKey: '2026-W02', repeatable: true, mode: 'unique_cycle' },
  });
  assert.equal(nextCycle.ok, true);
});

test('NC-I0R1-24 [P1-03]: Repeatable monotonic_seq blocks replay/out-of-order across reload while allowing seq+1', () => {
  let st = createDefaultVolume13State();
  st.unlocked = true;

  const r1 = executeV13Transaction(st, {
    txId: 'tx_seq_1',
    actionType: 'SEQ_EVENT',
    timestamp: 10,
    rewards: { dao_origin: 5 },
    repeatableEvent: { eventType: 'world_harvest', cycleKey: 'seq_1', repeatable: true, mode: 'monotonic_seq', seq: 1 },
  });
  assert.equal(r1.ok, true);
  // Simulate full JSON reload
  st = cloneState(r1.state);

  const dup = executeV13Transaction(st, {
    txId: 'tx_seq_1_dup',
    actionType: 'SEQ_EVENT',
    timestamp: 11,
    rewards: { dao_origin: 5 },
    repeatableEvent: { eventType: 'world_harvest', cycleKey: 'seq_1', repeatable: true, mode: 'monotonic_seq', seq: 1 },
  });
  assert.equal(dup.ok, false);
  assert.equal(dup.errorCode, 'TX_ERR_REPEATABLE_EVENT_REPLAYED');

  const r2 = executeV13Transaction(st, {
    txId: 'tx_seq_2',
    actionType: 'SEQ_EVENT',
    timestamp: 12,
    rewards: { dao_origin: 5 },
    repeatableEvent: { eventType: 'world_harvest', cycleKey: 'seq_2', repeatable: true, mode: 'monotonic_seq', seq: 2 },
  });
  assert.equal(r2.ok, true);
});

test('NC-I0R1-25 [P1-03]: Repeatable time_range blocks clock rollback / overlapping window while allowing forward window', () => {
  let st = createDefaultVolume13State();
  st.unlocked = true;

  const r1 = executeV13Transaction(st, {
    txId: 'tx_win_1',
    actionType: 'WAREHOUSE_SETTLE',
    timestamp: 2000,
    rewards: { dao_origin: 100 },
    repeatableEvent: {
      eventType: 'world_warehouse',
      cycleKey: 'w1',
      repeatable: true,
      mode: 'time_range',
      windowStartMs: 1000,
      windowEndMs: 2000,
    },
  });
  assert.equal(r1.ok, true);
  st = r1.state;

  // Clock rollback / overlapping window [1500, 2500]
  const rollback = executeV13Transaction(st, {
    txId: 'tx_win_overlap',
    actionType: 'WAREHOUSE_SETTLE',
    timestamp: 2500,
    rewards: { dao_origin: 100 },
    repeatableEvent: {
      eventType: 'world_warehouse',
      cycleKey: 'w_overlap',
      repeatable: true,
      mode: 'time_range',
      windowStartMs: 1500,
      windowEndMs: 2500,
    },
  });
  assert.equal(rollback.ok, false);
  assert.equal(rollback.errorCode, 'TX_ERR_REPEATABLE_CLOCK_ROLLBACK');

  // Legitimate next window [2000, 3000]
  const forward = executeV13Transaction(st, {
    txId: 'tx_win_2',
    actionType: 'WAREHOUSE_SETTLE',
    timestamp: 3000,
    rewards: { dao_origin: 100 },
    repeatableEvent: {
      eventType: 'world_warehouse',
      cycleKey: 'w2',
      repeatable: true,
      mode: 'time_range',
      windowStartMs: 2000,
      windowEndMs: 3000,
    },
  });
  assert.equal(forward.ok, true);
});

test('NC-I0R1-26 [P1-03]: task_instance blocks replay, and failed persistence does NOT consume the repeatable guard', () => {
  const st = createDefaultVolume13State();
  st.unlocked = true;

  const failedPersist = executeV13Transaction(
    st,
    {
      txId: 'tx_task_1',
      actionType: 'TASK_COMPLETE',
      timestamp: 100,
      rewards: { dao_origin: 20 },
      repeatableEvent: { eventType: 'bounty', cycleKey: 'b1', repeatable: true, mode: 'task_instance', instanceId: 'INST-001' },
    },
    { persist: () => ({ ok: false, error: 'Temporary write failure' }) }
  );
  assert.equal(failedPersist.ok, false);
  assert.equal(failedPersist.status, 'ROLLED_BACK');
  // Guard was NOT consumed by failed persistence -> retry with healthy storage succeeds!
  const retry = executeV13Transaction(
    failedPersist.state,
    {
      txId: 'tx_task_1_retry',
      actionType: 'TASK_COMPLETE',
      timestamp: 101,
      rewards: { dao_origin: 20 },
      repeatableEvent: { eventType: 'bounty', cycleKey: 'b1', repeatable: true, mode: 'task_instance', instanceId: 'INST-001' },
    },
    { persist: () => ({ ok: true }) }
  );
  assert.equal(retry.ok, true);

  // Subsequent replay is blocked
  const replay = executeV13Transaction(retry.state, {
    txId: 'tx_task_1_replay',
    actionType: 'TASK_COMPLETE',
    timestamp: 102,
    rewards: { dao_origin: 20 },
    repeatableEvent: { eventType: 'bounty', cycleKey: 'b1', repeatable: true, mode: 'task_instance', instanceId: 'INST-001' },
  });
  assert.equal(replay.ok, false);
  assert.equal(replay.errorCode, 'TX_ERR_REPEATABLE_EVENT_REPLAYED');
});

// ============================================================================
// WP-06 (P2-01): Deep Registry Validation & Placeholder Guard (NC-I0R1-27..30)
// ============================================================================

test('NC-I0R1-27 [P2-01]: validateV13RegistryConsistency(overrideData) detects duplicate IDs and broken cross-references', () => {
  const dupData = JSON.parse(JSON.stringify(V13_FROZEN_REGISTRY_DATA));
  dupData.bosses[1].id = dupData.bosses[0].id;
  const dupRep = validateV13RegistryConsistency(dupData);
  assert.equal(dupRep.ok, false);
  assert.ok(dupRep.errors.some((e) => /duplicate/i.test(e)));

  const badRefData = JSON.parse(JSON.stringify(V13_FROZEN_REGISTRY_DATA));
  badRefData.basicFusions[0].daoA = 'DAO-NONEXISTENT';
  const refRep = validateV13RegistryConsistency(badRefData);
  assert.equal(refRep.ok, false);
  assert.ok(refRep.errors.length > 0);
});

test('NC-I0R1-28 [P2-01]: classifyContentId cleanly distinguishes UNKNOWN_ID vs FROZEN_UNOPENED_PLACEHOLDER', () => {
  assert.equal(classifyContentId('boss', 'RB01'), 'FROZEN_UNOPENED_PLACEHOLDER');
  assert.equal(classifyContentId('boss', 'BOSS-DOES-NOT-EXIST'), 'UNKNOWN_ID');
  assert.equal(classifyContentId('map', V13_FROZEN_REGISTRY_DATA.officialMaps[0].id), 'FROZEN_UNOPENED_PLACEHOLDER');
  assert.equal(classifyContentId('map', 'MAP-UNKNOWN-999'), 'UNKNOWN_ID');
  assert.equal(classifyContentId('stele', V13_FROZEN_REGISTRY_DATA.legacySteles[0].id), 'FROZEN_UNOPENED_PLACEHOLDER');
  assert.equal(classifyContentId('stele', 'STELE-UNKNOWN'), 'UNKNOWN_ID');
});

test('NC-I0R1-29 [P2-01]: txEngine directly rejects budget-placeholder claims unless allowBudgetPlaceholderFixture=true', () => {
  const st = createDefaultVolume13State();
  st.unlocked = true;

  const blockedBoss = executeV13Transaction(st, {
    txId: 'tx_placeholder_boss',
    actionType: 'BOSS_FIRST_CLEAR',
    timestamp: 100,
    rewards: { dao_origin: 200 },
    permanentClaim: { category: 'bossFirstClear', claimId: 'RB07' },
  });
  assert.equal(blockedBoss.ok, false);
  assert.equal(blockedBoss.errorCode, 'TX_ERR_BUDGET_PLACEHOLDER_FORBIDDEN');

  const blockedStele = executeV13Transaction(st, {
    txId: 'tx_placeholder_stele',
    actionType: 'STELE_REWARD',
    timestamp: 101,
    rewards: { dao_origin: 50 },
    permanentClaim: { category: 'steleReward', claimId: V13_FROZEN_REGISTRY_DATA.legacySteles[0].id },
  });
  assert.equal(blockedStele.ok, false);
  assert.equal(blockedStele.errorCode, 'TX_ERR_BUDGET_PLACEHOLDER_FORBIDDEN');
});

test('NC-I0R1-30 [P2-01]: Production frozen registry passes deep consistency validation with zero errors', () => {
  const rep = validateV13RegistryConsistency();
  assert.equal(rep.ok, true, `Registry errors: ${rep.errors.join('; ')}`);
  assert.equal(rep.errors.length, 0);
  assert.equal(rep.counts.officialMaps, 32);
  assert.equal(rep.counts.hiddenMaps, 8);
  assert.equal(rep.counts.daos, 9);
  assert.equal(rep.counts.bosses, 61);
  assert.equal(rep.counts.equipments, 72);
});
