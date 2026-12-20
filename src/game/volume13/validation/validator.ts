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
} from '../types';
import { V13Registry } from '../registry';

const VALID_HOST_RING_SLOTS = new Set(['ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6']);
const VALID_PROOF_STATES = new Set(['S0', 'S1', 'S2', 'S3']);
const VALID_WORLD_COMPLETION = new Set(['WS0', 'WS1', 'WS2', 'WS3', 'WS4', 'WS5']);
const VALID_WORLD_ROLES = new Set(['inactive', 'active', 'passive']);
const BIGINT_DEC_RE = /^\d+$/;

export interface V13ValidationReport {
  ok: boolean;
  fatalCount: number;
  warningCount: number;
  diagnostics: V13CorruptionDiagnostic[];
}

export function permissionIndex(q: V13PermissionLevel): number {
  return V13_PERMISSION_LEVELS.indexOf(q);
}

export function stageIndex(t: V13RealmStage): number {
  return V13_REALM_STAGES.indexOf(t);
}

function hasDuplicates(arr: string[]): boolean {
  return new Set(arr).size !== arr.length;
}

export function validateVolume13State(raw: unknown): V13ValidationReport {
  const diagnostics: V13CorruptionDiagnostic[] = [];
  const fatal = (code: string, field: string, message: string) => {
    diagnostics.push({ code, field, severity: 'FATAL_QUARANTINE', message });
  };
  const warn = (code: string, field: string, message: string) => {
    diagnostics.push({ code, field, severity: 'WARNING_REBUILT', message });
  };

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    fatal('ERR_V13_NOT_OBJECT', 'volume13', 'volume13 payload must be a plain object');
    return { ok: false, fatalCount: 1, warningCount: 0, diagnostics };
  }

  const s = raw as Partial<Volume13State> & Record<string, unknown>;

  // 1. Schema version (unknown > 1 MUST NOT be silently downgraded or overwritten)
  if (typeof s.schemaVersion !== 'number' || !Number.isInteger(s.schemaVersion)) {
    fatal('ERR_V13_INVALID_SCHEMA_VERSION', 'schemaVersion', 'Missing or non-integer schemaVersion');
  } else if (s.schemaVersion > V13_SCHEMA_VERSION) {
    fatal('ERR_V13_UNSUPPORTED_SCHEMA_VERSION', 'schemaVersion', `Unsupported future V13 schemaVersion=${s.schemaVersion} (max supported=${V13_SCHEMA_VERSION})`);
  } else if (s.schemaVersion < 1) {
    fatal('ERR_V13_INVALID_SCHEMA_VERSION', 'schemaVersion', `Invalid V13 schemaVersion=${s.schemaVersion}`);
  }

  // 2. Mandatory permanent fields presence
  const requiredPermKeys: Array<keyof Volume13State> = [
    'unlocked', 'realmStage', 'authorityTier', 'daoExp', 'daoExpReserve', 'daoFruit',
    'currencies', 'permanentClaims', 'daosAndFusions', 'authoritiesAndProofs',
    'domainsState', 'worldExploration', 'causalTree', 'trueSelfAndSteles',
    'reconstructedWorlds', 'ringPolicyAndLegacyAscension', 'endingsAndAchievements',
  ];
  for (const k of requiredPermKeys) {
    if (s[k] === undefined || s[k] === null) {
      fatal('ERR_V13_MISSING_PERMANENT_FIELD', String(k), `Missing required permanent authoritative field: ${String(k)}`);
    }
  }

  // 3. Realm stage & permission tier (D12)
  const validStage = typeof s.realmStage === 'string' && V13_REALM_STAGES.includes(s.realmStage as V13RealmStage);
  const validQ = typeof s.authorityTier === 'string' && V13_PERMISSION_LEVELS.includes(s.authorityTier as V13PermissionLevel);
  if (!validStage) fatal('ERR_V13_INVALID_STAGE', 'realmStage', `Invalid realmStage: ${String(s.realmStage)}`);
  if (!validQ) fatal('ERR_V13_INVALID_PERMISSION', 'authorityTier', `Invalid authorityTier: ${String(s.authorityTier)}`);

  if (validStage && validQ) {
    const t = s.realmStage as V13RealmStage;
    const q = s.authorityTier as V13PermissionLevel;
    const reqQ = V13_STAGE_REQUIRED_PERMISSION[t];
    if (permissionIndex(q) < permissionIndex(reqQ)) {
      fatal('ERR_V13_ILLEGAL_TQ_COMBINATION', 'realmStage/authorityTier', `Stage ${t} requires at least ${reqQ}, found ${q}`);
    }
    // NC-I0-14: Q11 forbidden before T12
    if (permissionIndex(q) >= permissionIndex('Q11') && t !== 'T12') {
      fatal('ERR_V13_PREMATURE_Q11', 'authorityTier', `Permission ${q} cannot be granted before T12 (current stage=${t})`);
    }
    // Q12 requires FB01 first clear
    if (q === 'Q12') {
      const clears = s.permanentClaims?.bossFirstClear ?? [];
      if (!Array.isArray(clears) || !clears.includes('FB01')) {
        fatal('ERR_V13_PREMATURE_Q12', 'authorityTier', 'Q12 requires legal FB01 first clear in permanentClaims');
      }
    }
  }

  // 4. daoExp / daoExpReserve / daoFruit (D11)
  if (typeof s.daoExp !== 'string' || !BIGINT_DEC_RE.test(s.daoExp)) {
    fatal('ERR_V13_INVALID_DAO_EXP', 'daoExp', `Invalid BigInt decimal daoExp: ${String(s.daoExp)}`);
  }
  if (typeof s.daoExpReserve !== 'string' || !BIGINT_DEC_RE.test(s.daoExpReserve)) {
    fatal('ERR_V13_INVALID_DAO_EXP_RESERVE', 'daoExpReserve', `Invalid BigInt decimal daoExpReserve: ${String(s.daoExpReserve)}`);
  }
  if (typeof s.daoFruit !== 'number' || !Number.isFinite(s.daoFruit) || !Number.isInteger(s.daoFruit) || s.daoFruit < 0 || s.daoFruit > 300) {
    fatal('ERR_V13_INVALID_DAO_FRUIT', 'daoFruit', `Invalid daoFruit: ${String(s.daoFruit)} (expected integer 0..300)`);
  } else if (validStage && s.realmStage !== 'T12' && s.daoFruit > 285) {
    fatal('ERR_V13_PREMATURE_DAO_FRUIT_300', 'daoFruit', `daoFruit=${s.daoFruit} exceeds pre-T12 cap 285 at stage ${String(s.realmStage)}`);
  }

  // 5. Currencies (negative, NaN, Infinity forbidden)
  if (s.currencies && typeof s.currencies === 'object') {
    for (const k of V13_CURRENCY_KEYS) {
      const val = (s.currencies as Record<string, unknown>)[k];
      if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
        fatal('ERR_V13_INVALID_CURRENCY', `currencies.${k}`, `Currency ${k} has illegal value: ${String(val)}`);
      }
    }
  }

  // 6. Permanent claims ledger (no duplicates, valid structure)
  if (s.permanentClaims && typeof s.permanentClaims === 'object') {
    const pc = s.permanentClaims;
    const arrayFields = [
      'uniqueExplore', 'questOneTime', 'proofReward', 'breakthroughReward',
      'bossFirstClear', 'steleReward', 'endingReward', 'worldFirstReconstruct', 'firstClearClaims',
    ] as const;
    for (const f of arrayFields) {
      const arr = pc[f];
      if (!Array.isArray(arr)) {
        fatal('ERR_V13_INVALID_PERMANENT_CLAIMS', `permanentClaims.${f}`, `permanentClaims.${f} must be an array`);
      } else if (hasDuplicates(arr)) {
        fatal('ERR_V13_DUPLICATE_PERMANENT_CLAIM', `permanentClaims.${f}`, `Duplicate claim IDs detected in permanentClaims.${f}`);
      }
    }
  }

  // 7. Authorities & Proofs (NC-I0-15: S3 forbidden before T12)
  if (s.authoritiesAndProofs && typeof s.authoritiesAndProofs === 'object') {
    const ap = s.authoritiesAndProofs;
    if (ap.authorityLevels && typeof ap.authorityLevels === 'object') {
      for (const [id, lv] of Object.entries(ap.authorityLevels)) {
        if (!V13Registry.hasAuthority(id)) fatal('ERR_V13_UNKNOWN_REGISTRY_ID', `authoritiesAndProofs.authorityLevels.${id}`, `Unknown authority ID: ${id}`);
        if (typeof lv !== 'number' || !Number.isInteger(lv) || lv < 0 || lv > 5) {
          fatal('ERR_V13_INVALID_AUTHORITY_LEVEL', `authoritiesAndProofs.authorityLevels.${id}`, `Invalid authority level: ${String(lv)}`);
        }
      }
    }
    if (ap.proofStates && typeof ap.proofStates === 'object') {
      for (const [id, ps] of Object.entries(ap.proofStates)) {
        if (!V13Registry.hasProof(id)) fatal('ERR_V13_UNKNOWN_REGISTRY_ID', `authoritiesAndProofs.proofStates.${id}`, `Unknown proof ID: ${id}`);
        if (!VALID_PROOF_STATES.has(ps)) fatal('ERR_V13_INVALID_PROOF_STATE', `authoritiesAndProofs.proofStates.${id}`, `Invalid proof state: ${String(ps)}`);
        if (ps === 'S3' && validStage && s.realmStage !== 'T12') {
          fatal('ERR_V13_PREMATURE_PROOF_S3', `authoritiesAndProofs.proofStates.${id}`, `Proof ${id} cannot reach S3 before T12 (stage=${String(s.realmStage)})`);
        }
      }
    }
  }

  // 8. Daos & Fusions
  if (s.daosAndFusions && typeof s.daosAndFusions === 'object') {
    for (const [id, lv] of Object.entries(s.daosAndFusions.daoLevels ?? {})) {
      if (!V13Registry.hasDao(id)) fatal('ERR_V13_UNKNOWN_REGISTRY_ID', `daosAndFusions.daoLevels.${id}`, `Unknown dao ID: ${id}`);
      if (typeof lv !== 'number' || !Number.isInteger(lv) || lv < 0 || lv > 10) {
        fatal('ERR_V13_INVALID_DAO_LEVEL', `daosAndFusions.daoLevels.${id}`, `Invalid dao level: ${String(lv)}`);
      }
    }
    for (const id of s.daosAndFusions.unlockedBasicFusions ?? []) {
      if (!V13Registry.hasBasicFusion(id)) fatal('ERR_V13_UNKNOWN_REGISTRY_ID', 'daosAndFusions.unlockedBasicFusions', `Unknown basic fusion: ${id}`);
    }
    for (const id of s.daosAndFusions.unlockedAdvancedFusions ?? []) {
      if (!V13Registry.hasAdvancedFusion(id)) fatal('ERR_V13_UNKNOWN_REGISTRY_ID', 'daosAndFusions.unlockedAdvancedFusions', `Unknown advanced fusion: ${id}`);
    }
  }

  // 9. Domains (D11: L0 locked, L1..L5 growth)
  if (s.domainsState && typeof s.domainsState === 'object') {
    for (const [id, lv] of Object.entries(s.domainsState.domainLevels ?? {})) {
      if (!V13Registry.hasDomain(id)) fatal('ERR_V13_UNKNOWN_REGISTRY_ID', `domainsState.domainLevels.${id}`, `Unknown domain ID: ${id}`);
      if (typeof lv !== 'number' || !Number.isInteger(lv) || lv < 0 || lv > V13_DOMAIN_MAX_LEVEL) {
        fatal('ERR_V13_INVALID_DOMAIN_LEVEL', `domainsState.domainLevels.${id}`, `Invalid domain level: ${String(lv)} (expected 0..${V13_DOMAIN_MAX_LEVEL})`);
      }
    }
    if (s.domainsState.activeDomainId !== null && s.domainsState.activeDomainId !== undefined && !V13Registry.hasDomain(s.domainsState.activeDomainId)) {
      fatal('ERR_V13_UNKNOWN_REGISTRY_ID', 'domainsState.activeDomainId', `Unknown activeDomainId: ${s.domainsState.activeDomainId}`);
    }
  }

  // 10. Reconstructed Worlds (D10: max 1 active, max 3 passive, WS0..WS5, WL0..WL10, WL>=1 requires WS5, 72h cap)
  if (s.reconstructedWorlds && typeof s.reconstructedWorlds === 'object') {
    const rw = s.reconstructedWorlds;
    let activeCount = 0;
    let passiveCount = 0;
    if (rw.worlds && typeof rw.worlds === 'object') {
      for (const [id, w] of Object.entries(rw.worlds)) {
        if (!V13Registry.hasWorld(id)) {
          fatal('ERR_V13_UNKNOWN_REGISTRY_ID', `reconstructedWorlds.worlds.${id}`, `Unknown world ID: ${id}`);
          continue;
        }
        if (!w || typeof w !== 'object') {
          fatal('ERR_V13_CORRUPT_WORLD_STATE', `reconstructedWorlds.worlds.${id}`, 'World entry must be an object');
          continue;
        }
        if (!VALID_WORLD_COMPLETION.has(w.completionStage)) {
          fatal('ERR_V13_CORRUPT_WORLD_STATE', `reconstructedWorlds.worlds.${id}.completionStage`, `Invalid completionStage: ${String(w.completionStage)}`);
        }
        if (typeof w.worldEvolutionLevel !== 'number' || !Number.isInteger(w.worldEvolutionLevel) || w.worldEvolutionLevel < 0 || w.worldEvolutionLevel > 10) {
          fatal('ERR_V13_CORRUPT_WORLD_STATE', `reconstructedWorlds.worlds.${id}.worldEvolutionLevel`, `Invalid worldEvolutionLevel: ${String(w.worldEvolutionLevel)}`);
        } else if (w.worldEvolutionLevel >= 1 && w.completionStage !== 'WS5') {
          fatal('ERR_V13_CORRUPT_WORLD_STATE', `reconstructedWorlds.worlds.${id}`, `WL${w.worldEvolutionLevel} requires WS5 completion`);
        }
        if (!VALID_WORLD_ROLES.has(w.role)) {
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
    if (!rw.worldSettlementState || rw.worldSettlementState.warehouseCapHours !== V13_WORLD_WAREHOUSE_CAP_HOURS) {
      fatal('ERR_V13_CORRUPT_WORLD_STATE', 'reconstructedWorlds.worldSettlementState', `warehouseCapHours must equal ${V13_WORLD_WAREHOUSE_CAP_HOURS}`);
    }
  }

  // 11. Ring policy & Legacy ascension (D03 & D04)
  if (s.ringPolicyAndLegacyAscension && typeof s.ringPolicyAndLegacyAscension === 'object') {
    const rp = s.ringPolicyAndLegacyAscension;
    if (!Array.isArray(rp.activeV13PrimaryRingSlots) || rp.activeV13PrimaryRingSlots.length > V13_MAX_PRIMARY_RINGS || rp.activeV13PrimaryRingSlots.some((sl) => !VALID_HOST_RING_SLOTS.has(sl))) {
      fatal('ERR_V13_CORRUPT_RING_POLICY', 'ringPolicyAndLegacyAscension.activeV13PrimaryRingSlots', 'Invalid or >2 primary V13 ring slots');
    }
    if (!Array.isArray(rp.ascendedLegacyIds) || rp.ascendedLegacyIds.some((id) => !V13Registry.hasLegacyWhitelistItem(id))) {
      fatal('ERR_V13_CORRUPT_LEGACY_ASCENSION', 'ringPolicyAndLegacyAscension.ascendedLegacyIds', 'Non-whitelist legacy ascension item detected');
    }
    if (!Array.isArray(rp.activeLegacyAscensionIds) || rp.activeLegacyAscensionIds.length > V13_MAX_ACTIVE_LEGACY_ASCENSIONS || rp.activeLegacyAscensionIds.some((id) => !V13Registry.hasLegacyWhitelistItem(id))) {
      fatal('ERR_V13_CORRUPT_LEGACY_ASCENSION', 'ringPolicyAndLegacyAscension.activeLegacyAscensionIds', 'Invalid or >5 active legacy ascension items');
    }
  }

  // 12. Endings
  if (s.endingsAndAchievements && typeof s.endingsAndAchievements === 'object') {
    const ea = s.endingsAndAchievements;
    if (!Array.isArray(ea.endingHistory) || ea.endingHistory.some((id) => !V13Registry.hasEnding(id))) {
      fatal('ERR_V13_UNKNOWN_REGISTRY_ID', 'endingsAndAchievements.endingHistory', 'Unknown ending ID in endingHistory');
    }
    if (ea.highestEnding !== null && ea.highestEnding !== undefined && !V13Registry.hasEnding(ea.highestEnding)) {
      fatal('ERR_V13_UNKNOWN_REGISTRY_ID', 'endingsAndAchievements.highestEnding', `Unknown highestEnding: ${String(ea.highestEnding)}`);
    }
  }

  // 13. Transient & UI fields (warnings only — safe to rebuild)
  if (!s.combatTransient || typeof s.combatTransient !== 'object') {
    warn('WARN_V13_TRANSIENT_REBUILT', 'combatTransient', 'Combat transient missing; will be reset cleanly');
  }
  if (!s.uiPreferences || typeof s.uiPreferences !== 'object') {
    warn('WARN_V13_UI_PREF_REBUILT', 'uiPreferences', 'UI preferences missing; will be rebuilt to defaults');
  }

  const fatalCount = diagnostics.filter((d) => d.severity === 'FATAL_QUARANTINE').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'WARNING_REBUILT').length;
  return { ok: fatalCount === 0, fatalCount, warningCount, diagnostics };
}
