import fs from 'node:fs';
import path from 'node:path';
import {
  createDefaultVolume13State,
  validateVolume13State,
  migrateVolume13Namespace,
  executeV13Transaction,
  createAndVerifyPreV13Backup,
  validateV13RegistryConsistency,
  type V13StorageBackend,
} from '../../../../../src/game/volume13/index.ts';

const OUT = path.join(process.cwd(), 'docs/audits/volume13/impl-0-r1/risk-reproduction-matrix.json');

function main() {
  const results: Array<Record<string, unknown>> = [];

  // P0-01: Permanent object replaced by string / missing breakthroughHistory / missing fixed dao key
  {
    const s = createDefaultVolume13State() as unknown as Record<string, unknown>;
    s.worldExploration = 'corrupted_string_not_object';
    delete s.breakthroughHistory;
    delete (s.daosAndFusions as Record<string, Record<string, unknown>>).daoLevels['DAO-01'];
    const rep = validateVolume13State(s);
    results.push({
      riskId: 'P0-01',
      severity: 'P0',
      sourceLocation: 'src/game/volume13/validation/validator.ts:66-195',
      calledApi: 'validateVolume13State(mutatedState)',
      inputStateSummary: 'worldExploration="corrupted_string_not_object", breakthroughHistory=deleted, daoLevels["DAO-01"]=deleted',
      expectedBehavior: 'Reject with FATAL_QUARANTINE for non-object worldExploration, missing breakthroughHistory, and incomplete 9-dao key set',
      actualBehavior: `ok=${rep.ok}, fatalCount=${rep.fatalCount}, diagnostics=${JSON.stringify(rep.diagnostics.map((d) => d.code))}`,
      reproduced: rep.ok === true,
      targetBehaviorAfterFix: 'Strict runtime structural validation rejects all 3 corruptions with explicit FATAL_QUARANTINE codes without ?? {} / ?? [] silent fallback',
    });
  }

  // P0-02: Unconstrained transaction callback deleting permanentClaims, regressing daoFruit, directly mutating currencies
  {
    const s = createDefaultVolume13State();
    s.unlocked = true;
    s.daoFruit = 100;
    s.currencies.dao_origin = 500;
    s.permanentClaims.bossFirstClear.push('RB01');
    s.permanentClaims.firstClearClaims.push('RB01');
    const res = executeV13Transaction(s, {
      txId: 'repro_p0_02',
      actionType: 'MALICIOUS_CALLBACK',
      timestamp: 1000,
      applyStateMutation: (draft) => {
        draft.permanentClaims.bossFirstClear = [];
        draft.daoFruit = 0;
        draft.currencies.dao_origin = 999999;
      },
    });
    results.push({
      riskId: 'P0-02',
      severity: 'P0',
      sourceLocation: 'src/game/volume13/transactions/txEngine.ts:119-128',
      calledApi: 'executeV13Transaction(state, { applyStateMutation })',
      inputStateSummary: 'Valid state with bossFirstClear=["RB01"], daoFruit=100, dao_origin=500; callback clears bossFirstClear, regresses daoFruit->0, inflates dao_origin->999999',
      expectedBehavior: 'Reject transition violation and roll back completely',
      actualBehavior: `ok=${res.ok}, newBossFirstClear=${JSON.stringify(res.state.permanentClaims.bossFirstClear)}, newDaoFruit=${res.state.daoFruit}, newDaoOrigin=${res.state.currencies.dao_origin}`,
      reproduced: res.ok === true,
      targetBehaviorAfterFix: 'Separate pre/post state-transition validator blocks permanent claim deletion, daoFruit regression, direct currency tampering, and unauthorized stage/permission grants',
    });
  }

  // P1-01: Persistence adapter throwing directly + no COMMIT_UNKNOWN / stale snapshot conflict detection
  {
    const s = createDefaultVolume13State();
    s.unlocked = true;
    let threwUncaught = false;
    let errMsg = '';
    try {
      executeV13Transaction(
        s,
        { txId: 'repro_p1_01', actionType: 'TEST', timestamp: 1000, rewards: { dao_origin: 10 } },
        { persist: () => { throw new Error('Simulated post-write crash'); } }
      );
    } catch (e) {
      threwUncaught = true;
      errMsg = e instanceof Error ? e.message : String(e);
    }
    results.push({
      riskId: 'P1-01',
      severity: 'P1',
      sourceLocation: 'src/game/volume13/transactions/txEngine.ts:147-156',
      calledApi: 'executeV13Transaction(state, req, { persist: () => { throw ... } })',
      inputStateSummary: 'Persistence adapter throws synchronous error during persist()',
      expectedBehavior: 'Catch exception cleanly, classify COMMIT_UNKNOWN / ROLLED_BACK, block blind retry, and detect stale snapshot revision conflicts',
      actualBehavior: `threwUncaught=${threwUncaught}, errMsg=${errMsg}`,
      reproduced: threwUncaught === true,
      targetBehaviorAfterFix: 'Structured outcome classification (COMMITTED/REJECTED/ROLLED_BACK/COMMIT_UNKNOWN), stateRevision conflict detection, and explicit confirmation/recovery interface',
    });
  }

  // P1-02: First valid pre-V13 backup overwritten by different payload / empty payload accepted + explicit null volume13 silently treated as absent
  {
    const mem = new Map<string, string>();
    const storage: V13StorageBackend = {
      getItem: (k) => mem.get(k) ?? null,
      setItem: (k, v) => { mem.set(k, v); },
    };
    const r1 = createAndVerifyPreV13Backup('slot_1', 'WDCS1.valid_first_snapshot', storage);
    const r2 = createAndVerifyPreV13Backup('slot_1', 'DIFFERENT_PAYLOAD_OVERWRITE', storage);
    const rEmpty = createAndVerifyPreV13Backup('invalid_slot', '', storage);
    const nullMig = migrateVolume13Namespace(null);
    results.push({
      riskId: 'P1-02',
      severity: 'P1',
      sourceLocation: 'src/game/volume13/adapters/backupAndImport.ts:28-66 & src/game/volume13/migration/migrator.ts:29',
      calledApi: 'createAndVerifyPreV13Backup() & migrateVolume13Namespace(null)',
      inputStateSummary: 'Second call with different payload on slot_1; empty payload on invalid_slot; explicit null volume13',
      expectedBehavior: 'Reject overwrite of first valid backup, reject invalid slot/empty payload, quarantine explicit null volume13',
      actualBehavior: `firstOk=${r1.ok}, secondOverwriteOk=${r2.ok}, storedAfterOverwrite=${mem.get(r1.backupKey)}, emptyInvalidSlotOk=${rEmpty.ok}, nullMigStatus=${nullMig.status}`,
      reproduced: r2.ok === true && rEmpty.ok === true && nullMig.status === 'ABSENT_LEGACY_SAFE',
      targetBehaviorAfterFix: 'Immutable first recovery point (idempotent on identical payload, blocked on different payload), valid slot & host payload validation, explicit null quarantined',
    });
  }

  // P1-03: Repeatable event replayed after 512 txReplayLog evictions (with different txId)
  {
    let s = createDefaultVolume13State();
    s.unlocked = true;
    const first = executeV13Transaction(s, {
      txId: 'rep_evt_001',
      actionType: 'REPEATABLE_CYCLE',
      timestamp: 100,
      rewards: { dao_origin: 50 },
      repeatableEvent: { eventType: 'daily_patrol', cycleKey: 'cycle_2026_12_20', repeatable: true },
    });
    s = first.state;
    for (let i = 0; i < 520; i++) {
      const r = executeV13Transaction(s, { txId: `filler_${i}`, actionType: 'FILLER', timestamp: 200 + i });
      s = r.state;
    }
    const replay = executeV13Transaction(s, {
      txId: 'rep_evt_001_new_tx_id',
      actionType: 'REPEATABLE_CYCLE',
      timestamp: 9999,
      rewards: { dao_origin: 50 },
      repeatableEvent: { eventType: 'daily_patrol', cycleKey: 'cycle_2026_12_20', repeatable: true },
    });
    results.push({
      riskId: 'P1-03',
      severity: 'P1',
      sourceLocation: 'src/game/volume13/transactions/txEngine.ts:62-66',
      calledApi: 'executeV13Transaction() with repeatableEvent after 520 evictions',
      inputStateSummary: 'Same repeatableEvent (daily_patrol/cycle_2026_12_20) re-submitted with new txId after 520 filler txs',
      expectedBehavior: 'Block duplicate repeatable event long-term independent of 512-entry txReplayLog',
      actualBehavior: `replayOk=${replay.ok}, dao_origin=${replay.state.currencies.dao_origin} (double-paid 50+50=100)`,
      reproduced: replay.ok === true && replay.state.currencies.dao_origin === 100,
      targetBehaviorAfterFix: 'Compact long-term repeatableReplayGuard (monotonic sequence, unique cycle, settled time watermark, task instance ledger) blocks replay after 512/4096 evictions and clock rollback',
    });
  }

  // P2-01: Production registry validator checks lengths only (not equipment uniqueness or fusion pair cross-refs) & txEngine does not reject budget placeholder claims directly
  {
    const regRep = validateV13RegistryConsistency();
    const s = createDefaultVolume13State();
    s.unlocked = true;
    const placeholderTx = executeV13Transaction(s, {
      txId: 'repro_p2_01_placeholder',
      actionType: 'CLAIM_PLACEHOLDER',
      timestamp: 1000,
      rewards: { dao_origin: 100 },
      permanentClaim: { category: 'bossFirstClear', claimId: 'RB01' },
    });
    results.push({
      riskId: 'P2-01',
      severity: 'P2',
      sourceLocation: 'src/game/volume13/registry/index.ts:112-135 & src/game/volume13/transactions/txEngine.ts',
      calledApi: 'validateV13RegistryConsistency() & executeV13Transaction() with budget placeholder RB01',
      inputStateSummary: 'Generic transaction directly claiming budget-placeholder bossFirstClear RB01 without fixture flag',
      expectedBehavior: 'Deep registry entry/cross-ref validation + txEngine itself blocks budget-placeholder claims in production mode',
      actualBehavior: `regOk=${regRep.ok} (count-only on equipments/fusions/bosses), placeholderTxOk=${placeholderTx.ok}`,
      reproduced: placeholderTx.ok === true,
      targetBehaviorAfterFix: 'Deep entry/uniqueness/cross-ref validation in validateV13RegistryConsistency() + txEngine rejects budget-placeholder claims unless explicitly isolated test fixture',
    });
  }

  const summary = {
    version: '13.0.0-impl-0-r1',
    stage: 'XIII-IMPL-0-R1',
    parentCommit: 'f44ac34e8d954aeada7278a898ccf993afbd415b',
    totalRisksTested: results.length,
    reproducedCount: results.filter((r) => r.reproduced === true).length,
    risks: results,
  };
  fs.writeFileSync(OUT, JSON.stringify(summary, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify({ totalRisksTested: summary.totalRisksTested, reproducedCount: summary.reproducedCount }));
}

main();
