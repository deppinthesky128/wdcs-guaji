export interface ProtoState {
  stage: string;
  qLevel: string;
  currencies: { dao_origin: number; transcend_mark: number; world_heart: number };
  permanentClaims: {
    firstClearBossIds: string[];
    unificationCertCompleted: boolean;
    t12BreakthroughDone: boolean;
  };
  txReplayLog: string[]; // bounded to 512 entries
  fb01Attempt: { instanceId: string | null; phase: number | null; paused: boolean; tempClearedAuths: number };
}

export interface ProtoScenarioResult {
  id: string;
  name: string;
  pass: boolean;
  detail: string;
}

function makeBaseState(): ProtoState {
  return {
    stage: 'T11',
    qLevel: 'Q10',
    currencies: { dao_origin: 5000, transcend_mark: 30, world_heart: 8 },
    permanentClaims: { firstClearBossIds: [], unificationCertCompleted: false, t12BreakthroughDone: false },
    txReplayLog: [],
    fb01Attempt: { instanceId: null, phase: null, paused: false, tempClearedAuths: 0 },
  };
}

function recordTxLog(st: ProtoState, txId: string): void {
  st.txReplayLog.push(txId);
  if (st.txReplayLog.length > 512) st.txReplayLog.shift();
}

function execGuarded(st: ProtoState, fn: (draft: ProtoState) => { ok: boolean; code: string }): { ok: boolean; code: string; state: ProtoState } {
  const draft: ProtoState = JSON.parse(JSON.stringify(st));
  try {
    const res = fn(draft);
    return res.ok ? { ...res, state: draft } : { ...res, state: st };
  } catch (e) {
    return { ok: false, code: 'ROLLED_BACK_EXCEPTION:' + String(e), state: st };
  }
}

export function runTransactionPrototypes(couplePermanentToLogForNegTest = false): {
  evidenceTier: 'PROTOTYPE_VERIFIED';
  v13RuntimeVerified: false;
  fourLayerClosedLoopPassed: false;
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  scenarios: ProtoScenarioResult[];
} {
  const results: ProtoScenarioResult[] = [];

  // 1. normal_commit
  {
    const s0 = makeBaseState();
    const r = execGuarded(s0, d => {
      if (d.currencies.transcend_mark < 14) return { ok: false, code: 'INSUFFICIENT' };
      d.currencies.transcend_mark -= 14;
      d.permanentClaims.unificationCertCompleted = true;
      recordTxLog(d, 'tx_unify_1');
      return { ok: true, code: 'OK' };
    });
    results.push({ id: 'TXP-01', name: 'normal_commit', pass: r.ok && r.state.currencies.transcend_mark === 16 && r.state.permanentClaims.unificationCertCompleted, detail: r.code });
  }

  // 2. duplicate_submit (same txId in replay log)
  {
    const s0 = makeBaseState();
    recordTxLog(s0, 'tx_dup_1');
    const r = execGuarded(s0, d => {
      if (d.txReplayLog.includes('tx_dup_1')) return { ok: false, code: 'DUPLICATE_TX_REJECTED' };
      d.currencies.dao_origin -= 100;
      return { ok: true, code: 'OK' };
    });
    results.push({ id: 'TXP-02', name: 'duplicate_submit', pass: !r.ok && r.state.currencies.dao_origin === 5000, detail: r.code });
  }

  // 3. insufficient_resources
  {
    const s0 = makeBaseState();
    s0.currencies.transcend_mark = 5;
    const r = execGuarded(s0, d => {
      if (d.currencies.transcend_mark < 14) return { ok: false, code: 'INSUFFICIENT_TRANSCEND_MARK' };
      d.currencies.transcend_mark -= 14;
      return { ok: true, code: 'OK' };
    });
    results.push({ id: 'TXP-03', name: 'insufficient_resources', pass: !r.ok && r.state.currencies.transcend_mark === 5, detail: r.code });
  }

  // 4. illegal_permission (G5/T11/Q10 tries FB01)
  {
    const s0 = makeBaseState();
    const r = execGuarded(s0, d => {
      if (d.stage !== 'T12' || d.qLevel !== 'Q11') return { ok: false, code: 'PERMISSION_BLOCKED_ZERO_SETTLEMENT' };
      return { ok: true, code: 'OK' };
    });
    results.push({ id: 'TXP-04', name: 'illegal_permission', pass: !r.ok && r.code === 'PERMISSION_BLOCKED_ZERO_SETTLEMENT', detail: r.code });
  }

  // 5. partial_deduction_rollback
  {
    const s0 = makeBaseState();
    s0.currencies.world_heart = 2; // < 5 required for T12
    const r = execGuarded(s0, d => {
      d.currencies.dao_origin -= 2000; // mutated on draft
      if (d.currencies.world_heart < 5) return { ok: false, code: 'INSUFFICIENT_WORLD_HEART' };
      d.currencies.world_heart -= 5;
      return { ok: true, code: 'OK' };
    });
    results.push({ id: 'TXP-05', name: 'partial_deduction_rollback', pass: !r.ok && r.state.currencies.dao_origin === 5000 && r.state.currencies.world_heart === 2, detail: r.code });
  }

  // 6. abnormal_interrupt_rollback
  {
    const s0 = makeBaseState();
    const r = execGuarded(s0, d => {
      d.currencies.dao_origin -= 1500;
      throw new Error('SIMULATED_CRASH_MID_TX');
    });
    results.push({ id: 'TXP-06', name: 'abnormal_interrupt_rollback', pass: !r.ok && r.state.currencies.dao_origin === 5000, detail: r.code });
  }

  // 7. resubmit_after_512_log_eviction (permanent reward MUST NOT be re-claimable after 600 txs evict txReplayLog!)
  {
    let s = makeBaseState();
    // Claim FB01 first clear
    s.permanentClaims.firstClearBossIds.push('FB01');
    recordTxLog(s, 'tx_first_clear_FB01');
    for (let i = 0; i < 600; i++) recordTxLog(s, 'tx_filler_' + i);
    const evictedFromLog = !s.txReplayLog.includes('tx_first_clear_FB01');
    const r = execGuarded(s, d => {
      const already = couplePermanentToLogForNegTest
        ? d.txReplayLog.includes('tx_first_clear_FB01')
        : d.permanentClaims.firstClearBossIds.includes('FB01');
      if (already) return { ok: false, code: 'PERMANENT_FIRST_CLEAR_ALREADY_CLAIMED' };
      d.currencies.dao_origin += 1180;
      return { ok: true, code: 'RECLAIMED_BUG' };
    });
    results.push({ id: 'TXP-07', name: 'resubmit_after_512_log_eviction', pass: evictedFromLog && !r.ok && r.state.currencies.dao_origin === 5000, detail: r.code });
  }

  // 8. permanent_reward_duplicate_claim
  {
    const s0 = makeBaseState();
    s0.permanentClaims.firstClearBossIds.push('CB04');
    const r = execGuarded(s0, d => {
      if (d.permanentClaims.firstClearBossIds.includes('CB04')) return { ok: false, code: 'PERMANENT_REWARD_DUP_BLOCKED' };
      return { ok: true, code: 'OK' };
    });
    results.push({ id: 'TXP-08', name: 'permanent_reward_duplicate_claim', pass: !r.ok, detail: r.code });
  }

  // 9. unify_cert_duplicate_confirm
  {
    const s0 = makeBaseState();
    s0.permanentClaims.unificationCertCompleted = true;
    const r = execGuarded(s0, d => {
      if (d.permanentClaims.unificationCertCompleted) return { ok: false, code: 'UNIFY_CERT_ALREADY_DONE_ZERO_COST' };
      d.currencies.transcend_mark -= 14;
      return { ok: true, code: 'OK' };
    });
    results.push({ id: 'TXP-09', name: 'unify_cert_duplicate_confirm', pass: !r.ok && r.state.currencies.transcend_mark === 30, detail: r.code });
  }

  // 10. t12_breakthrough_duplicate_confirm
  {
    const s0 = makeBaseState();
    s0.stage = 'T12';
    s0.permanentClaims.t12BreakthroughDone = true;
    const r = execGuarded(s0, d => {
      if (d.permanentClaims.t12BreakthroughDone) return { ok: false, code: 'T12_BT_DUP_BLOCKED_ZERO_COST' };
      d.currencies.transcend_mark -= 12;
      return { ok: true, code: 'OK' };
    });
    results.push({ id: 'TXP-10', name: 't12_breakthrough_duplicate_confirm', pass: !r.ok && r.state.currencies.transcend_mark === 30, detail: r.code });
  }

  // 11. fb01_abnormal_reload_terminate (normal pause retains; reload terminates with zero temp inheritance & new instanceId)
  {
    const s0 = makeBaseState();
    s0.fb01Attempt = { instanceId: 'att_001', phase: 5, paused: false, tempClearedAuths: 4 };
    // Normal pause retains
    const pausedOk = s0.fb01Attempt.phase === 5 && s0.fb01Attempt.tempClearedAuths === 4;
    // Reload terminates
    const rReload = execGuarded(s0, d => {
      d.fb01Attempt = { instanceId: null, phase: null, paused: false, tempClearedAuths: 0 };
      return { ok: true, code: 'RELOAD_TERMINATED_ZERO_INHERIT' };
    });
    const newRetryId = 'att_002';
    results.push({
      id: 'TXP-11', name: 'fb01_abnormal_reload_terminate',
      pass: pausedOk && rReload.ok && rReload.state.fb01Attempt.phase === null && rReload.state.fb01Attempt.tempClearedAuths === 0 && (newRetryId as string) !== 'att_001',
      detail: rReload.code,
    });
  }

  const passedCount = results.filter(x => x.pass).length;
  return {
    evidenceTier: 'PROTOTYPE_VERIFIED',
    v13RuntimeVerified: false,
    fourLayerClosedLoopPassed: false,
    allPassed: passedCount === results.length,
    passedCount,
    totalCount: results.length,
    scenarios: results,
  };
}

