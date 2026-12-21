import type { GameState } from '../../types';
import type { V13PersistenceAdapter, Volume13State } from '../types';
import { createDefaultVolume13State } from '../state/defaultState';
import { createAndVerifyPreV13Backup, type V13StorageBackend } from '../adapters/backupAndImport';
import { executeV13Transaction } from '../transactions/txEngine';
import { mintV13DomainAuthSeal } from './authorityToken';

export const V13_FORMAL_ENTRY_VOUCHER_ID = 'V13_FORMAL_ENTRY_VOUCHER' as const;

export interface V13EntryEligibilityReport {
  eligible: boolean;
  missingRequirements: string[];
  checks: {
    jidaoSteadyReached: boolean;
    p10AuthorityReached: boolean;
    trueEndingShatterOrigin: boolean;
    tenAncestorsPermanentlyTerminated: boolean;
    darkAltarSourceDestroyed: boolean;
    copperCoffinLordPrereqUnlocked: boolean;
    notSealDarknessEnding: boolean;
    notAlreadyEntered: boolean;
  };
}

/**
 * WP-01: Evaluates formal Volume 13 entry eligibility directly against real Volume 12
 * authoritative state (never relying on display names, single achievements, or panel stats).
 */
export function evaluateV13EntryEligibility(hostState: GameState): V13EntryEligibilityReport {
  const v12 = hostState.volume12;
  const missing: string[] = [];

  const jidaoSteadyReached = Boolean(
    hostState.realmIndex === 29 &&
    v12 &&
    v12.r29InternalTier === 10 &&
    (v12.jidaoSubStage === 'steady' || v12.jidaoSubStage === 'deep')
  );
  if (!jidaoSteadyReached) missing.push('REQ_V12_JIDAO_STEADY');

  const p10AuthorityReached = Boolean(v12 && v12.authorityLevel === 'P10');
  if (!p10AuthorityReached) missing.push('REQ_V12_AUTHORITY_P10');

  const notSealDarknessEnding = Boolean(v12 && v12.endingReached !== 'seal_darkness');
  const trueEndingShatterOrigin = Boolean(v12 && v12.endingReached === 'shatter_origin');
  if (!trueEndingShatterOrigin) {
    missing.push(
      v12?.endingReached === 'seal_darkness'
        ? 'REQ_V12_TRUE_ENDING_SEAL_DARKNESS_BLOCKED'
        : 'REQ_V12_TRUE_ENDING_SHATTER_ORIGIN'
    );
  }

  const killedCount = v12?.ancestorsTracker
    ? Object.values(v12.ancestorsTracker).filter((a) => a && a.permanentlyTerminated === true).length
    : 0;
  const tenAncestorsPermanentlyTerminated = Boolean(
    v12 &&
    killedCount >= 10 &&
    v12.altarFinalBattle?.ancestorsTerminated === true
  );
  if (!tenAncestorsPermanentlyTerminated) missing.push('REQ_V12_TEN_ANCESTORS_PERMANENTLY_TERMINATED');

  const nodes = v12?.altarFinalBattle?.nodesRemaining;
  const darkAltarSourceDestroyed = Boolean(
    Array.isArray(nodes) && nodes.length === 4 && nodes.every((n) => n === false)
  );
  if (!darkAltarSourceDestroyed) missing.push('REQ_V12_DARK_ALTAR_SOURCE_DESTROYED');

  const copperCoffinLordPrereqUnlocked = Boolean(v12 && v12.copperCoffinLordPrereqUnlocked === true);
  if (!copperCoffinLordPrereqUnlocked) missing.push('REQ_V12_COPPER_COFFIN_LORD_PREREQ');

  const notAlreadyEntered = !(hostState.volume13 && hostState.volume13.unlocked === true);
  if (!notAlreadyEntered) missing.push('ERR_V13_ALREADY_ENTERED');

  return {
    eligible: missing.length === 0,
    missingRequirements: missing,
    checks: {
      jidaoSteadyReached,
      p10AuthorityReached,
      trueEndingShatterOrigin,
      tenAncestorsPermanentlyTerminated,
      darkAltarSourceDestroyed,
      copperCoffinLordPrereqUnlocked,
      notSealDarknessEnding,
      notAlreadyEntered,
    },
  };
}

export interface V13FormalEntryRequest {
  slotId: string;
  rawPreV13SavePayload: string;
  storage: V13StorageBackend;
  txId: string;
  timestamp: number;
  persistenceAdapter?: V13PersistenceAdapter;
}

export interface V13FormalEntryResult {
  ok: boolean;
  errorCode:
    | 'ERR_V13_ALREADY_ENTERED'
    | 'ERR_V13_ENTRY_PREREQS_NOT_MET'
    | 'ERR_V13_PRE_ENTRY_BACKUP_FAILED'
    | 'ERR_V13_ENTRY_TX_FAILED'
    | null;
  errorDetail: string | null;
  missingRequirements: string[];
  backupKey: string | null;
  volume13State: Volume13State | undefined;
}

/**
 * WP-01: Formal explicit player action to enter Volume 13.
 * Never invoked automatically on save load.
 * Order:
 * 1. Validate V12 authoritative entry eligibility.
 * 2. Create & verify real encrypted/structured pre-V13 backup (fails closed).
 * 3. Initialize isolated default V13 state (T00, Q0).
 * 4. Execute atomic activation transaction with internal domain seal & permanent entry voucher.
 * 5. Attach to hostState.volume13 without mutating any V12 historical records.
 */
export function enterVolume13Formal(
  hostState: GameState,
  req: V13FormalEntryRequest
): V13FormalEntryResult {
  if (hostState.volume13?.unlocked === true) {
    return {
      ok: false,
      errorCode: 'ERR_V13_ALREADY_ENTERED',
      errorDetail: 'Volume 13 is already formally entered; duplicate entry is forbidden',
      missingRequirements: ['ERR_V13_ALREADY_ENTERED'],
      backupKey: null,
      volume13State: hostState.volume13,
    };
  }

  const eligibility = evaluateV13EntryEligibility(hostState);
  if (!eligibility.eligible) {
    return {
      ok: false,
      errorCode: 'ERR_V13_ENTRY_PREREQS_NOT_MET',
      errorDetail: `Missing V12 entry prerequisites: ${eligibility.missingRequirements.join(', ')}`,
      missingRequirements: eligibility.missingRequirements,
      backupKey: null,
      volume13State: hostState.volume13,
    };
  }

  const backup = createAndVerifyPreV13Backup(req.slotId, req.rawPreV13SavePayload, req.storage);
  if (!backup.ok) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PRE_ENTRY_BACKUP_FAILED',
      errorDetail: `${backup.errorCode}: ${backup.errorDetail ?? 'Backup failed'}`,
      missingRequirements: [],
      backupKey: backup.backupKey,
      volume13State: hostState.volume13,
    };
  }

  const baseState = createDefaultVolume13State();
  const seal = mintV13DomainAuthSeal('entryService', 'V13_FORMAL_ENTRY', false);

  const txRes = executeV13Transaction(
    baseState,
    {
      txId: req.txId,
      actionType: 'V13_FORMAL_ENTRY',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_V13_FORMAL_ENTRY'],
      permanentClaim: {
        category: 'questOneTime',
        claimId: V13_FORMAL_ENTRY_VOUCHER_ID,
      },
      applyStateMutation: (draft) => {
        draft.unlocked = true;
        draft.realmStage = 'T00';
        draft.authorityTier = 'Q0';
      },
    },
    req.persistenceAdapter,
    seal
  );

  if (!txRes.ok) {
    return {
      ok: false,
      errorCode: 'ERR_V13_ENTRY_TX_FAILED',
      errorDetail: `${txRes.errorCode}: ${txRes.errorDetail ?? 'Entry transaction failed'}`,
      missingRequirements: [],
      backupKey: backup.backupKey,
      volume13State: hostState.volume13,
    };
  }

  hostState.volume13 = txRes.state;
  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    missingRequirements: [],
    backupKey: backup.backupKey,
    volume13State: txRes.state,
  };
}
