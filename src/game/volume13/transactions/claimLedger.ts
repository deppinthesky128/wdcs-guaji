import {
  V13_TX_REPLAY_LOG_LIMIT,
  type V13PermanentClaimCategory,
  type V13PermanentClaimsLedger,
  type V13TxReplayLogEntry,
} from '../types';

/**
 * Checks whether a permanent claim has already been granted in the unbounded PermanentClaimsLedger.
 * Completely independent of the bounded 512-entry txReplayLog ring buffer.
 */
export function hasPermanentClaim(
  ledger: V13PermanentClaimsLedger,
  category: V13PermanentClaimCategory,
  claimId: string
): boolean {
  if (category === 'authUnifyCert') {
    return ledger.authUnifyCert === true;
  }
  return ledger[category].includes(claimId);
}

/**
 * Records a permanent claim into the unbounded ledger.
 * Never truncates or prunes existing claims.
 */
export function recordPermanentClaim(
  ledger: V13PermanentClaimsLedger,
  category: V13PermanentClaimCategory,
  claimId: string
): void {
  if (category === 'authUnifyCert') {
    ledger.authUnifyCert = true;
    return;
  }
  if (!ledger[category].includes(claimId)) {
    ledger[category].push(claimId);
  }
  if (category === 'bossFirstClear' && !ledger.firstClearClaims.includes(claimId)) {
    ledger.firstClearClaims.push(claimId);
  }
}

/**
 * Appends to the bounded recent txReplayLog (max 512 entries).
 * Evicting old entries from txReplayLog NEVER affects PermanentClaimsLedger.
 */
export function appendTxReplayLog(
  log: V13TxReplayLogEntry[],
  entry: V13TxReplayLogEntry
): V13TxReplayLogEntry[] {
  const next = [...log, entry];
  if (next.length > V13_TX_REPLAY_LOG_LIMIT) {
    return next.slice(next.length - V13_TX_REPLAY_LOG_LIMIT);
  }
  return next;
}

export function hasRecentTxId(log: V13TxReplayLogEntry[], txId: string): boolean {
  return log.some((e) => e.txId === txId);
}
