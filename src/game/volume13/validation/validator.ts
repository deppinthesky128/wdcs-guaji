import {
  V13_SCHEMA_VERSION,
  V13_REALM_STAGES,
  V13_PERMISSION_LEVELS,
  V13_STAGE_REQUIRED_PERMISSION,
  V13_CURRENCY_KEYS,
  V13_MAX_ACTIVE_WORLDS,
  V13_MAX_PASSIVE_WORLDS,
  V13_WORLD_WAREHOUSE_CAP_HOURS,
  V13_MAX_PRIMARY_RINGS,
  V13_MAX_ACTIVE_LEGACY_ASCENSIONS,
  V13_DOMAIN_MAX_LEVEL,
  type Volume13State,
  type V13CorruptionDiagnostic,
  type V13RealmStage,
  type V13PermissionLevel,
  type V13EndingId,
} from '../types';
import { V13Registry } from '../registry';

const VALID_HOST_RING_SLOTS = new Set(['ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6']);
const VALID_PROOF_STATES = new Set(['S0', 'S1', 'S2', 'S3']);
const VALID_WORLD_STATES = new Set(['present', 'past', 'future', 'void']);
const VALID_WORLD_COMPLETION = new Set(['WS0', 'WS1', 'WS2', 'WS3', 'WS4', 'WS5']);
const VALID_WORLD_ROLES = new Set(['inactive', 'active', 'passive']);
const ENDING_RANK: Record<V13EndingId, number> = { 'END-01': 1, 'END-02': 2, 'END-03': 3, eternal_guardian: 1, transcend_all_worlds: 2, eternal_longevity: 3 };
const BIGINT_DEC_RE = /^\d+$/;

export interface V13ValidationReport {
  ok: boolean;
  fatalCount: number;
  warningCount: number;
  diagnostics: V13CorruptionDiagnostic[];
}

export function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function isSafeNonNegInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

export function permissionIndex(q: V13PermissionLevel): number {
  return V13_PERMISSION_LEVELS.indexOf(q);
}

export function stageIndex(t: V13RealmStage): number {
  return V13_REALM_STAGES.indexOf(t);
}

function hasDuplicates(arr: readonly string[]): boolean {
  return new Set(arr).size !== arr.length;
}

function validateStringArray(
  val: unknown,
  field: string,
  fatal: (code: string, f: string, msg: string) => void,
  opts?: { unique?: boolean; idCheck?: (id: string) => boolean; idErrCode?: string }
): string[] | null {
  if (!Array.isArray(val)) {
    fatal('ERR_V13_INVALID_ARRAY', field, `${field} must be an array`);
    return null;
  }
  const out: string[] = [];
  for (let i = 0; i < val.length; i++) {
    if (typeof val[i] !== 'string' || val[i].length === 0) {
      fatal('ERR_V13_INVALID_ARRAY_ELEMENT', `${field}[${i}]`, `${field}[${i}] must be a non-empty string`);
      return null;
    }
    const id = val[i] as string;
    if (opts?.idCheck && !opts.idCheck(id)) {
      fatal(opts.idErrCode ?? 'ERR_V13_UNKNOWN_REGISTRY_ID', `${field}[${i}]`, `Invalid ID in ${field}: ${id}`);
    }
    out.push(id);
  }
  if (opts?.unique && hasDuplicates(out)) {
    fatal('ERR_V13_DUPLICATE_ID', field, `Duplicate IDs detected in ${field}`);
  }
  return out;
}

export function validateVolume13State(raw: unknown): V13ValidationReport {
  const diagnostics: V13CorruptionDiagnostic[] = [];
  const fatal = (code: string, field: string, message: string) => {
    diagnostics.push({ code, field, severity: 'FATAL_QUARANTINE', message });
  };
  const warn = (code: string, field: string, message: string) => {
    diagnostics.push({ code, field, severity: 'WARNING_REBUILT', message });
  };

  if (raw === null) {
    fatal('ERR_V13_EXPLICIT_NULL_NAMESPACE', 'volume13', 'volume13 is explicitly null; cannot treat as absent legacy save');
    return { ok: false, fatalCount: 1, warningCount: 0, diagnostics };
  }
  if (!isPlainObject(raw)) {
    fatal('ERR_V13_NOT_OBJECT', 'volume13', 'volume13 payload must be a plain object');
    return { ok: false, fatalCount: 1, warningCount: 0, diagnostics };
  }

  const s = raw;

  // 1. schemaVersion & stateRevision & unlocked
  if (typeof s.schemaVersion !== 'number' || !Number.isInteger(s.schemaVersion)) {
    fatal('ERR_V13_INVALID_SCHEMA_VERSION', 'schemaVersion', 'Missing or non-integer schemaVersion');
  } else if (s.schemaVersion > V13_SCHEMA_VERSION) {
    fatal('ERR_V13_UNSUPPORTED_SCHEMA_VERSION', 'schemaVersion', `Unsupported future V13 schemaVersion=${s.schemaVersion} (max supported=${V13_SCHEMA_VERSION})`);
  } else if (s.schemaVersion < 1) {
    fatal('ERR_V13_INVALID_SCHEMA_VERSION', 'schemaVersion', `Invalid V13 schemaVersion=${s.schemaVersion}`);
  }

  if (!isSafeNonNegInt(s.stateRevision)) {
    fatal('ERR_V13_INVALID_STATE_REVISION', 'stateRevision', `stateRevision must be a safe non-negative integer, got ${String(s.stateRevision)}`);
  }
  if (typeof s.unlocked !== 'boolean') {
    fatal('ERR_V13_INVALID_UNLOCKED', 'unlocked', `unlocked must be boolean, got ${typeof s.unlocked}`);
  }

  // 2. Realm stage & permission tier (D12)
  const validStage = typeof s.realmStage === 'string' && V13_REALM_STAGES.includes(s.realmStage as V13RealmStage);
  const validQ = typeof s.authorityTier === 'string' && V13_PERMISSION_LEVELS.includes(s.authorityTier as V13PermissionLevel);
  if (!validStage) fatal('ERR_V13_INVALID_STAGE', 'realmStage', `Invalid realmStage: ${String(s.realmStage)}`);
  if (!validQ) fatal('ERR_V13_INVALID_PERMISSION', 'authorityTier', `Invalid authorityTier: ${String(s.authorityTier)}`);

  // 3. daoExp, daoExpReserve, daoFruit
  if (typeof s.daoExp !== 'string' || !BIGINT_DEC_RE.test(s.daoExp)) {
    fatal('ERR_V13_INVALID_DAO_EXP', 'daoExp', `Invalid BigInt decimal daoExp: ${String(s.daoExp)}`);
  }
  if (typeof s.daoExpReserve !== 'string' || !BIGINT_DEC_RE.test(s.daoExpReserve)) {
    fatal('ERR_V13_INVALID_DAO_EXP_RESERVE', 'daoExpReserve', `Invalid BigInt decimal daoExpReserve: ${String(s.daoExpReserve)}`);
  }
  if (!isSafeNonNegInt(s.daoFruit) || s.daoFruit > 300) {
    fatal('ERR_V13_INVALID_DAO_FRUIT', 'daoFruit', `Invalid daoFruit: ${String(s.daoFruit)} (expected integer 0..300)`);
  } else if (validStage && s.realmStage !== 'T12' && s.daoFruit > 285) {
    fatal('ERR_V13_PREMATURE_DAO_FRUIT_300', 'daoFruit', `daoFruit=${s.daoFruit} exceeds pre-T12 cap 285 at stage ${String(s.realmStage)}`);
  }

  // 4. breakthroughHistory (MUST exist, be array, valid element schema — NC-I0R1-03)
  if (!Array.isArray(s.breakthroughHistory)) {
    fatal('ERR_V13_MISSING_OR_INVALID_BREAKTHROUGH_HISTORY', 'breakthroughHistory', 'breakthroughHistory must be a present array');
  } else {
    const seenStages = new Set<string>();
    for (let i = 0; i < s.breakthroughHistory.length; i++) {
      const rec = s.breakthroughHistory[i];
      if (!isPlainObject(rec)) {
        fatal('ERR_V13_INVALID_BREAKTHROUGH_RECORD', `breakthroughHistory[${i}]`, 'Breakthrough record must be a plain object');
        continue;
      }
      if (typeof rec.stage !== 'string' || !V13_REALM_STAGES.includes(rec.stage as V13RealmStage)) {
        fatal('ERR_V13_INVALID_BREAKTHROUGH_RECORD', `breakthroughHistory[${i}].stage`, `Invalid stage: ${String(rec.stage)}`);
      } else if (seenStages.has(rec.stage)) {
        fatal('ERR_V13_DUPLICATE_BREAKTHROUGH_STAGE', `breakthroughHistory[${i}].stage`, `Duplicate breakthrough stage: ${rec.stage}`);
      } else {
        seenStages.add(rec.stage);
      }
      if (typeof rec.txId !== 'string' || rec.txId.length === 0) {
        fatal('ERR_V13_INVALID_BREAKTHROUGH_RECORD', `breakthroughHistory[${i}].txId`, 'Missing txId');
      }
      if (!isSafeNonNegInt(rec.atTimestamp)) {
        fatal('ERR_V13_INVALID_BREAKTHROUGH_RECORD', `breakthroughHistory[${i}].atTimestamp`, 'Invalid atTimestamp');
      }
      if (typeof rec.permissionAtBreakthrough !== 'string' || !V13_PERMISSION_LEVELS.includes(rec.permissionAtBreakthrough as V13PermissionLevel)) {
        fatal('ERR_V13_INVALID_BREAKTHROUGH_RECORD', `breakthroughHistory[${i}].permissionAtBreakthrough`, 'Invalid permissionAtBreakthrough');
      }
    }
  }

  // 5. currencies (plain object, exact 8 keys, safe non-negative integers)
  if (!isPlainObject(s.currencies)) {
    fatal('ERR_V13_INVALID_OBJECT', 'currencies', 'currencies must be a plain object');
  } else {
    for (const k of V13_CURRENCY_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(s.currencies, k)) {
        fatal('ERR_V13_MISSING_CURRENCY_KEY', `currencies.${k}`, `Missing currency key: ${k}`);
      } else if (!isSafeNonNegInt(s.currencies[k])) {
        fatal('ERR_V13_INVALID_CURRENCY', `currencies.${k}`, `Currency ${k} must be safe non-negative integer, got ${String(s.currencies[k])}`);
      }
    }
  }

  // 6. permanentClaims (plain object, all 9 arrays unique, authUnifyCert boolean, bossFirstClear <-> firstClearClaims exact consistency NC-I0R1-06)
  let bossFirstClearArr: string[] | null = null;
  let authUnifyCertFlag: boolean | null = null;
  if (!isPlainObject(s.permanentClaims)) {
    fatal('ERR_V13_INVALID_OBJECT', 'permanentClaims', 'permanentClaims must be a plain object');
  } else {
    const pc = s.permanentClaims;
    const arrayFields = [
      'uniqueExplore', 'questOneTime', 'proofReward', 'breakthroughReward',
      'bossFirstClear', 'steleReward', 'endingReward', 'worldFirstReconstruct', 'firstClearClaims',
    ] as const;
    const parsed: Record<string, string[] | null> = {};
    for (const f of arrayFields) {
      if (!Object.prototype.hasOwnProperty.call(pc, f)) {
        fatal('ERR_V13_MISSING_PERMANENT_FIELD', `permanentClaims.${f}`, `Missing permanentClaims.${f}`);
        parsed[f] = null;
      } else {
        parsed[f] = validateStringArray(pc[f], `permanentClaims.${f}`, fatal, { unique: true, idErrCode: 'ERR_V13_DUPLICATE_PERMANENT_CLAIM' });
      }
    }
    if (typeof pc.authUnifyCert !== 'boolean') {
      fatal('ERR_V13_INVALID_PERMANENT_CLAIMS', 'permanentClaims.authUnifyCert', 'authUnifyCert must be boolean');
    } else {
      authUnifyCertFlag = pc.authUnifyCert;
    }
    bossFirstClearArr = parsed.bossFirstClear;
    if (parsed.bossFirstClear && parsed.firstClearClaims) {
      const sA = new Set(parsed.bossFirstClear);
      const sB = new Set(parsed.firstClearClaims);
      if (sA.size !== sB.size || [...sA].some((x) => !sB.has(x))) {
        fatal('ERR_V13_FIRST_CLEAR_LEDGER_MISMATCH', 'permanentClaims.firstClearClaims', 'bossFirstClear and firstClearClaims are out of sync');
      }
    }
  }

  // D12 T/Q cross-checks (now that bossFirstClearArr is validated)
  if (validStage && validQ) {
    const t = s.realmStage as V13RealmStage;
    const q = s.authorityTier as V13PermissionLevel;
    const reqQ = V13_STAGE_REQUIRED_PERMISSION[t];
    if (permissionIndex(q) < permissionIndex(reqQ)) {
      fatal('ERR_V13_ILLEGAL_TQ_COMBINATION', 'realmStage/authorityTier', `Stage ${t} requires at least ${reqQ}, found ${q}`);
    }
    if (permissionIndex(q) >= permissionIndex('Q11') && t !== 'T12') {
      fatal('ERR_V13_PREMATURE_Q11', 'authorityTier', `Permission ${q} cannot be granted before T12 (current stage=${t})`);
    }
    if (q === 'Q12' && (!bossFirstClearArr || !bossFirstClearArr.includes('FB01'))) {
      fatal('ERR_V13_PREMATURE_Q12', 'authorityTier', 'Q12 requires legal FB01 first clear in permanentClaims.bossFirstClear');
    }
  }

  // 7. daosAndFusions (complete 9-dao key set NC-I0R1-04 + buildPresets structure)
  if (!isPlainObject(s.daosAndFusions)) {
    fatal('ERR_V13_INVALID_OBJECT', 'daosAndFusions', 'daosAndFusions must be a plain object');
  } else {
    const df = s.daosAndFusions;
    if (!isPlainObject(df.daoLevels)) {
      fatal('ERR_V13_INVALID_OBJECT', 'daosAndFusions.daoLevels', 'daoLevels must be a plain object');
    } else {
      for (const d of V13Registry.daos) {
        if (!Object.prototype.hasOwnProperty.call(df.daoLevels, d.id)) {
          fatal('ERR_V13_MISSING_FIXED_REGISTRY_KEY', `daosAndFusions.daoLevels.${d.id}`, `Missing required dao key: ${d.id}`);
        }
      }
      for (const [id, lv] of Object.entries(df.daoLevels)) {
        if (!V13Registry.hasDao(id)) fatal('ERR_V13_UNKNOWN_REGISTRY_ID', `daosAndFusions.daoLevels.${id}`, `Unknown dao ID: ${id}`);
        if (!isSafeNonNegInt(lv) || lv > 10) fatal('ERR_V13_INVALID_DAO_LEVEL', `daosAndFusions.daoLevels.${id}`, `Invalid dao level: ${String(lv)}`);
      }
    }
    validateStringArray(df.unlockedBasicFusions, 'daosAndFusions.unlockedBasicFusions', fatal, { unique: true, idCheck: V13Registry.hasBasicFusion });
    validateStringArray(df.unlockedAdvancedFusions, 'daosAndFusions.unlockedAdvancedFusions', fatal, { unique: true, idCheck: V13Registry.hasAdvancedFusion });
    if (!Array.isArray(df.buildPresets)) {
      fatal('ERR_V13_INVALID_ARRAY', 'daosAndFusions.buildPresets', 'buildPresets must be an array');
    } else {
      for (let i = 0; i < df.buildPresets.length; i++) {
        const bp = df.buildPresets[i];
        if (!isPlainObject(bp) || typeof bp.id !== 'string' || typeof bp.name !== 'string' || !Array.isArray(bp.daoIds) || !Array.isArray(bp.primaryRingSlots)) {
          fatal('ERR_V13_INVALID_BUILD_PRESET', `daosAndFusions.buildPresets[${i}]`, 'Invalid buildPreset object');
        }
      }
    }
  }

  // 8. authoritiesAndProofs (complete 7-auth & 7-proof key sets NC-I0R1-05 + unificationCertCompleted consistency NC-I0R1-07)
  if (!isPlainObject(s.authoritiesAndProofs)) {
    fatal('ERR_V13_INVALID_OBJECT', 'authoritiesAndProofs', 'authoritiesAndProofs must be a plain object');
  } else {
    const ap = s.authoritiesAndProofs;
    if (!isPlainObject(ap.authorityLevels)) {
      fatal('ERR_V13_INVALID_OBJECT', 'authoritiesAndProofs.authorityLevels', 'authorityLevels must be a plain object');
    } else {
      for (const a of V13Registry.authorities) {
        if (!Object.prototype.hasOwnProperty.call(ap.authorityLevels, a.id)) {
          fatal('ERR_V13_MISSING_FIXED_REGISTRY_KEY', `authoritiesAndProofs.authorityLevels.${a.id}`, `Missing required authority key: ${a.id}`);
        }
      }
      for (const [id, lv] of Object.entries(ap.authorityLevels)) {
        if (!V13Registry.hasAuthority(id)) fatal('ERR_V13_UNKNOWN_REGISTRY_ID', `authoritiesAndProofs.authorityLevels.${id}`, `Unknown authority ID: ${id}`);
        if (!isSafeNonNegInt(lv) || lv > 5) fatal('ERR_V13_INVALID_AUTHORITY_LEVEL', `authoritiesAndProofs.authorityLevels.${id}`, `Invalid authority level: ${String(lv)}`);
      }
    }
    if (!isPlainObject(ap.proofStates)) {
      fatal('ERR_V13_INVALID_OBJECT', 'authoritiesAndProofs.proofStates', 'proofStates must be a plain object');
    } else {
      for (const p of V13Registry.proofs) {
        if (!Object.prototype.hasOwnProperty.call(ap.proofStates, p.id)) {
          fatal('ERR_V13_MISSING_FIXED_REGISTRY_KEY', `authoritiesAndProofs.proofStates.${p.id}`, `Missing required proof key: ${p.id}`);
        }
      }
      for (const [id, ps] of Object.entries(ap.proofStates)) {
        if (!V13Registry.hasProof(id)) fatal('ERR_V13_UNKNOWN_REGISTRY_ID', `authoritiesAndProofs.proofStates.${id}`, `Unknown proof ID: ${id}`);
        if (typeof ps !== 'string' || !VALID_PROOF_STATES.has(ps)) fatal('ERR_V13_INVALID_PROOF_STATE', `authoritiesAndProofs.proofStates.${id}`, `Invalid proof state: ${String(ps)}`);
        if (ps === 'S3' && validStage && s.realmStage !== 'T12') {
          fatal('ERR_V13_PREMATURE_PROOF_S3', `authoritiesAndProofs.proofStates.${id}`, `Proof ${id} cannot reach S3 before T12`);
        }
      }
    }
    if (typeof ap.unificationCertCompleted !== 'boolean') {
      fatal('ERR_V13_INVALID_UNIFY_CERT', 'authoritiesAndProofs.unificationCertCompleted', 'unificationCertCompleted must be boolean');
    } else if (authUnifyCertFlag !== null && ap.unificationCertCompleted !== authUnifyCertFlag) {
      fatal('ERR_V13_UNIFY_CERT_CONSISTENCY_MISMATCH', 'authoritiesAndProofs.unificationCertCompleted', 'unificationCertCompleted disagrees with permanentClaims.authUnifyCert');
    }
  }

  // 9. domainsState (complete 3-domain key set, L0..L5)
  if (!isPlainObject(s.domainsState)) {
    fatal('ERR_V13_INVALID_OBJECT', 'domainsState', 'domainsState must be a plain object');
  } else {
    const ds = s.domainsState;
    if (!isPlainObject(ds.domainLevels)) {
      fatal('ERR_V13_INVALID_OBJECT', 'domainsState.domainLevels', 'domainLevels must be a plain object');
    } else {
      for (const dom of V13Registry.domains) {
        if (!Object.prototype.hasOwnProperty.call(ds.domainLevels, dom.id)) {
          fatal('ERR_V13_MISSING_FIXED_REGISTRY_KEY', `domainsState.domainLevels.${dom.id}`, `Missing required domain key: ${dom.id}`);
        }
      }
      for (const [id, lv] of Object.entries(ds.domainLevels)) {
        if (!V13Registry.hasDomain(id)) fatal('ERR_V13_UNKNOWN_REGISTRY_ID', `domainsState.domainLevels.${id}`, `Unknown domain ID: ${id}`);
        if (!isSafeNonNegInt(lv) || lv > V13_DOMAIN_MAX_LEVEL) fatal('ERR_V13_INVALID_DOMAIN_LEVEL', `domainsState.domainLevels.${id}`, `Invalid domain level: ${String(lv)}`);
      }
    }
    if (ds.activeDomainId !== null && (typeof ds.activeDomainId !== 'string' || !V13Registry.hasDomain(ds.activeDomainId))) {
      fatal('ERR_V13_UNKNOWN_REGISTRY_ID', 'domainsState.activeDomainId', `Invalid activeDomainId: ${String(ds.activeDomainId)}`);
    }
  }

  // 10. worldExploration (plain object, valid world state, arrays)
  if (!isPlainObject(s.worldExploration)) {
    fatal('ERR_V13_INVALID_OBJECT', 'worldExploration', 'worldExploration must be a plain object');
  } else {
    const we = s.worldExploration;
    if (typeof we.currentWorldState !== 'string' || !VALID_WORLD_STATES.has(we.currentWorldState)) {
      fatal('ERR_V13_INVALID_WORLD_STATE', 'worldExploration.currentWorldState', `Invalid currentWorldState: ${String(we.currentWorldState)}`);
    }
    validateStringArray(we.unlockedAnchors, 'worldExploration.unlockedAnchors', fatal, { unique: true });
    validateStringArray(we.clearedOfficialMaps, 'worldExploration.clearedOfficialMaps', fatal, { unique: true, idCheck: V13Registry.hasOfficialMap });
    validateStringArray(we.clearedHiddenMaps, 'worldExploration.clearedHiddenMaps', fatal, { unique: true, idCheck: V13Registry.hasHiddenMap });
    validateStringArray(we.exploredNodeIds, 'worldExploration.exploredNodeIds', fatal, { unique: true });
  }

  // 11. causalTree
  if (!isPlainObject(s.causalTree)) {
    fatal('ERR_V13_INVALID_OBJECT', 'causalTree', 'causalTree must be a plain object');
  } else {
    validateStringArray(s.causalTree.unlockedNodeIds, 'causalTree.unlockedNodeIds', fatal, { unique: true, idCheck: V13Registry.hasCausalNode });
  }

  // 12. trueSelfAndSteles (complete 13-stele key set)
  if (!isPlainObject(s.trueSelfAndSteles)) {
    fatal('ERR_V13_INVALID_OBJECT', 'trueSelfAndSteles', 'trueSelfAndSteles must be a plain object');
  } else {
    const ts = s.trueSelfAndSteles;
    validateStringArray(ts.clearedTrialIds, 'trueSelfAndSteles.clearedTrialIds', fatal, { unique: true, idCheck: V13Registry.hasTrial });
    if (!isPlainObject(ts.unlockedResonances)) {
      fatal('ERR_V13_INVALID_OBJECT', 'trueSelfAndSteles.unlockedResonances', 'unlockedResonances must be a plain object');
    } else {
      for (const st of V13Registry.legacySteles) {
        if (!Object.prototype.hasOwnProperty.call(ts.unlockedResonances, st.id)) {
          fatal('ERR_V13_MISSING_FIXED_REGISTRY_KEY', `trueSelfAndSteles.unlockedResonances.${st.id}`, `Missing required stele key: ${st.id}`);
        }
      }
      for (const [id, cnt] of Object.entries(ts.unlockedResonances)) {
        if (!V13Registry.hasStele(id)) fatal('ERR_V13_UNKNOWN_REGISTRY_ID', `trueSelfAndSteles.unlockedResonances.${id}`, `Unknown stele ID: ${id}`);
        if (!isSafeNonNegInt(cnt) || cnt > 4) fatal('ERR_V13_INVALID_STELE_RESONANCE', `trueSelfAndSteles.unlockedResonances.${id}`, `Invalid resonance count: ${String(cnt)}`);
      }
    }
  }

  // 13. reconstructedWorlds (complete 6-world key set + D10 active<=1, passive<=3, 72h cap)
  if (!isPlainObject(s.reconstructedWorlds)) {
    fatal('ERR_V13_INVALID_OBJECT', 'reconstructedWorlds', 'reconstructedWorlds must be a plain object');
  } else {
    const rw = s.reconstructedWorlds;
    let activeCount = 0;
    let passiveCount = 0;
    if (!isPlainObject(rw.worlds)) {
      fatal('ERR_V13_INVALID_OBJECT', 'reconstructedWorlds.worlds', 'worlds must be a plain object');
    } else {
      for (const w of V13Registry.worlds) {
        if (!Object.prototype.hasOwnProperty.call(rw.worlds, w.id)) {
          fatal('ERR_V13_MISSING_FIXED_REGISTRY_KEY', `reconstructedWorlds.worlds.${w.id}`, `Missing required world key: ${w.id}`);
        }
      }
      for (const [id, w] of Object.entries(rw.worlds)) {
        if (!V13Registry.hasWorld(id)) {
          fatal('ERR_V13_UNKNOWN_REGISTRY_ID', `reconstructedWorlds.worlds.${id}`, `Unknown world ID: ${id}`);
          continue;
        }
        if (!isPlainObject(w)) {
          fatal('ERR_V13_CORRUPT_WORLD_STATE', `reconstructedWorlds.worlds.${id}`, 'World entry must be a plain object');
          continue;
        }
        if (typeof w.completionStage !== 'string' || !VALID_WORLD_COMPLETION.has(w.completionStage)) {
          fatal('ERR_V13_CORRUPT_WORLD_STATE', `reconstructedWorlds.worlds.${id}.completionStage`, `Invalid completionStage: ${String(w.completionStage)}`);
        }
        if (!isSafeNonNegInt(w.worldEvolutionLevel) || w.worldEvolutionLevel > 10) {
          fatal('ERR_V13_CORRUPT_WORLD_STATE', `reconstructedWorlds.worlds.${id}.worldEvolutionLevel`, `Invalid worldEvolutionLevel: ${String(w.worldEvolutionLevel)}`);
        } else if (w.worldEvolutionLevel >= 1 && w.completionStage !== 'WS5') {
          fatal('ERR_V13_CORRUPT_WORLD_STATE', `reconstructedWorlds.worlds.${id}`, `WL${w.worldEvolutionLevel} requires WS5 completion`);
        }
        if (typeof w.role !== 'string' || !VALID_WORLD_ROLES.has(w.role)) {
          fatal('ERR_V13_CORRUPT_WORLD_STATE', `reconstructedWorlds.worlds.${id}.role`, `Invalid world role: ${String(w.role)}`);
        } else if (w.role === 'active') activeCount += 1;
        else if (w.role === 'passive') passiveCount += 1;
      }
    }
    if (activeCount > V13_MAX_ACTIVE_WORLDS) {
      fatal('ERR_V13_WORLD_ACTIVE_CAP_EXCEEDED', 'reconstructedWorlds', `Active worlds=${activeCount} exceeds max ${V13_MAX_ACTIVE_WORLDS}`);
    }
    if (passiveCount > V13_MAX_PASSIVE_WORLDS) {
      fatal('ERR_V13_WORLD_PASSIVE_CAP_EXCEEDED', 'reconstructedWorlds', `Passive worlds=${passiveCount} exceeds max ${V13_MAX_PASSIVE_WORLDS}`);
    }
    if (!isPlainObject(rw.worldSettlementState) || rw.worldSettlementState.warehouseCapHours !== V13_WORLD_WAREHOUSE_CAP_HOURS) {
      fatal('ERR_V13_CORRUPT_WORLD_STATE', 'reconstructedWorlds.worldSettlementState', `worldSettlementState must be object with warehouseCapHours===${V13_WORLD_WAREHOUSE_CAP_HOURS}`);
    }
  }

  // 14. ringPolicyAndLegacyAscension (unique rings <=2 NC-I0R1-10, activeLegacy <=5 subset of ascendedLegacy NC-I0R1-09)
  if (!isPlainObject(s.ringPolicyAndLegacyAscension)) {
    fatal('ERR_V13_INVALID_OBJECT', 'ringPolicyAndLegacyAscension', 'ringPolicyAndLegacyAscension must be a plain object');
  } else {
    const rp = s.ringPolicyAndLegacyAscension;
    const rings = validateStringArray(rp.activeV13PrimaryRingSlots, 'ringPolicyAndLegacyAscension.activeV13PrimaryRingSlots', fatal, {
      unique: true,
      idCheck: (sl) => VALID_HOST_RING_SLOTS.has(sl),
      idErrCode: 'ERR_V13_CORRUPT_RING_POLICY',
    });
    if (rings && rings.length > V13_MAX_PRIMARY_RINGS) {
      fatal('ERR_V13_CORRUPT_RING_POLICY', 'ringPolicyAndLegacyAscension.activeV13PrimaryRingSlots', 'Primary V13 rings exceed 2');
    }
    const ascended = validateStringArray(rp.ascendedLegacyIds, 'ringPolicyAndLegacyAscension.ascendedLegacyIds', fatal, {
      unique: true,
      idCheck: V13Registry.hasLegacyWhitelistItem,
      idErrCode: 'ERR_V13_CORRUPT_LEGACY_ASCENSION',
    });
    const activeLeg = validateStringArray(rp.activeLegacyAscensionIds, 'ringPolicyAndLegacyAscension.activeLegacyAscensionIds', fatal, {
      unique: true,
      idCheck: V13Registry.hasLegacyWhitelistItem,
      idErrCode: 'ERR_V13_CORRUPT_LEGACY_ASCENSION',
    });
    if (activeLeg && activeLeg.length > V13_MAX_ACTIVE_LEGACY_ASCENSIONS) {
      fatal('ERR_V13_CORRUPT_LEGACY_ASCENSION', 'ringPolicyAndLegacyAscension.activeLegacyAscensionIds', 'Active legacy ascensions exceed 5');
    }
    if (ascended && activeLeg) {
      const ascSet = new Set(ascended);
      for (const id of activeLeg) {
        if (!ascSet.has(id)) {
          fatal('ERR_V13_LEGACY_ACTIVE_WITHOUT_OWNERSHIP', 'ringPolicyAndLegacyAscension.activeLegacyAscensionIds', `Active legacy item ${id} is not in ascendedLegacyIds`);
        }
      }
    }
  }

  // 15. endingsAndAchievements (highestEnding <-> endingHistory consistency NC-I0R1-08)
  if (!isPlainObject(s.endingsAndAchievements)) {
    fatal('ERR_V13_INVALID_OBJECT', 'endingsAndAchievements', 'endingsAndAchievements must be a plain object');
  } else {
    const ea = s.endingsAndAchievements;
    const hist = validateStringArray(ea.endingHistory, 'endingsAndAchievements.endingHistory', fatal, { unique: true, idCheck: V13Registry.hasEnding });
    validateStringArray(ea.unlockedAchievements, 'endingsAndAchievements.unlockedAchievements', fatal, { unique: true });
    if (ea.highestEnding !== null) {
      if (typeof ea.highestEnding !== 'string' || !V13Registry.hasEnding(ea.highestEnding)) {
        fatal('ERR_V13_UNKNOWN_REGISTRY_ID', 'endingsAndAchievements.highestEnding', `Unknown highestEnding: ${String(ea.highestEnding)}`);
      } else if (hist) {
        if (!hist.includes(ea.highestEnding)) {
          fatal('ERR_V13_HIGHEST_ENDING_MISMATCH', 'endingsAndAchievements.highestEnding', `highestEnding ${ea.highestEnding} not present in endingHistory`);
        } else {
          const maxRank = Math.max(...hist.map((e) => ENDING_RANK[e as V13EndingId] ?? 0));
          if ((ENDING_RANK[ea.highestEnding as V13EndingId] ?? 0) !== maxRank) {
            fatal('ERR_V13_HIGHEST_ENDING_MISMATCH', 'endingsAndAchievements.highestEnding', 'highestEnding does not match maximum rank in endingHistory');
          }
        }
      }
    } else if (hist && hist.length > 0) {
      fatal('ERR_V13_HIGHEST_ENDING_MISMATCH', 'endingsAndAchievements.highestEnding', 'highestEnding is null despite non-empty endingHistory');
    }
  }

  // 16. repeatableReplayGuard (WP-05 P1-03)
  if (!isPlainObject(s.repeatableReplayGuard)) {
    fatal('ERR_V13_INVALID_OBJECT', 'repeatableReplayGuard', 'repeatableReplayGuard must be a plain object');
  } else {
    const rg = s.repeatableReplayGuard;
    if (!isPlainObject(rg.monotonicSeqBySource) || !isPlainObject(rg.settledCyclesBySource) || !isPlainObject(rg.settledTimeBoundaryBySource) || !isPlainObject(rg.completedTaskInstances)) {
      fatal('ERR_V13_INVALID_REPEATABLE_GUARD', 'repeatableReplayGuard', 'repeatableReplayGuard sub-maps must be plain objects');
    }
  }

  // 17. Transient & UI fields (safe rebuild warnings only)
  if (!isPlainObject(s.combatTransient)) {
    warn('WARN_V13_TRANSIENT_REBUILT', 'combatTransient', 'Combat transient missing; will be reset cleanly');
  }
  if (!isPlainObject(s.uiPreferences)) {
    warn('WARN_V13_UI_PREF_REBUILT', 'uiPreferences', 'UI preferences missing; will be rebuilt to defaults');
  }

  const fatalCount = diagnostics.filter((d) => d.severity === 'FATAL_QUARANTINE').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'WARNING_REBUILT').length;
  return { ok: fatalCount === 0, fatalCount, warningCount, diagnostics };
}
