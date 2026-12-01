import type {
  PetInstance,
  PetXpMigrationRecord,
  PetXpMigrationStrategy,
  PetXpPrecisionProvenance,
} from '../types';

export const CURRENT_PET_XP_FORMAT_VERSION = 1;
export const MAX_PET_XP_DECIMAL_DIGITS = 80;
export const MAX_PET_XP_BIGINT = 10n ** 60n;
const MAX_SAFE_INT_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const MAX_PET_XP_FLOAT_UPPER = 1e60;
const MAX_PET_XP_DIGITS_COUNT = MAX_PET_XP_BIGINT.toString(10).length; // 61 digits for 10^60

export class PetXpPersistenceOverflowError extends Error {
  public readonly rawRepresentation: string;
  public readonly maxAllowed: bigint;
  public readonly warning = 'pet_xp_exceeds_max_persistence_rejected';

  constructor(
    rawRepresentation: string,
    maxAllowed: bigint = MAX_PET_XP_BIGINT,
    context = 'serializePetXp'
  ) {
    super(
      `[${context}] 灵兽经验 "${rawRepresentation}" 超过上限 ${maxAllowed.toString(10)}，已拒绝静默截断持久化，请核查异常数据。`
    );
    this.name = 'PetXpPersistenceOverflowError';
    this.rawRepresentation = rawRepresentation;
    this.maxAllowed = maxAllowed;
  }
}

export interface PetXpDeserializationResult {
  xp: bigint;
  ok: boolean;
  sourceType: 'bigint' | 'number' | 'string' | 'undefined' | 'null' | 'other';
  rawRepresentation: string;
  exceedsSafeInteger: boolean;
  precisionRisk: boolean;
  legacyPrecisionLost: boolean;
  precisionProvenance: PetXpPrecisionProvenance;
  migrated: boolean;
  strategy: PetXpMigrationStrategy;
  normalizedDecimal: string;
  warning?: string;
}

export interface PetXpOperationResult {
  previousXp: bigint;
  nextXp: bigint;
  deltaApplied: bigint;
  clamped: boolean;
  requestedXp?: bigint;
  rawInput?: string;
  warning?: string;
}

export interface PetXpAnomalyEntry {
  timestamp: number;
  context: string;
  rawRepresentation: string;
  strategy: PetXpMigrationStrategy;
  warning: string;
  maxAllowed?: string;
}

const MAX_ANOMALY_LOG_ENTRIES = 200;
const petXpAnomalyLog: PetXpAnomalyEntry[] = [];

function recordPetXpAnomaly(
  context: string,
  rawRepresentation: string,
  strategy: PetXpMigrationStrategy,
  warning: string,
  maxAllowed?: string
): void {
  petXpAnomalyLog.push({
    timestamp: Date.now(),
    context,
    rawRepresentation,
    strategy,
    warning,
    ...(maxAllowed ? { maxAllowed } : {}),
  });
  if (petXpAnomalyLog.length > MAX_ANOMALY_LOG_ENTRIES) {
    petXpAnomalyLog.shift();
  }
}

export function getPetXpAnomalyLog(): readonly PetXpAnomalyEntry[] {
  return petXpAnomalyLog;
}

export function clearPetXpAnomalyLog(): void {
  petXpAnomalyLog.length = 0;
}

interface ParsedScientificResult {
  matched: boolean;
  xp: bigint;
  clamped: boolean;
  ok: boolean;
  fractionalTruncated: boolean;
}

/**
 * R1-01: Parse coefficient, fractional part, and signed integer exponent FIRST to determine
 * exact integer value before checking MAX_PET_XP_BIGINT (10n ** 60n).
 * Never rejects solely on exponent magnitude before resolving the true coefficient/point shift.
 */
function parseScientificIntegerString(trimmed: string): ParsedScientificResult {
  const match = trimmed.match(/^(\d+)(?:\.(\d+))?[eE]([+-]?\d+)$/);
  if (!match) {
    return { matched: false, xp: 0n, clamped: false, ok: false, fractionalTruncated: false };
  }
  const intPart = match[1];
  const fracPart = match[2] ?? '';
  const expStr = match[3];
  const allDigits = intPart + fracPart;
  const firstNonZero = allDigits.search(/[1-9]/);

  // Zero coefficient ("0e100", "0.000e-50", etc.) is strictly 0n regardless of exponent
  if (firstNonZero === -1) {
    return { matched: true, xp: 0n, clamped: false, ok: true, fractionalTruncated: false };
  }

  const exp = Number(expStr);
  if (!Number.isSafeInteger(exp)) {
    if (expStr.startsWith('-')) {
      return { matched: true, xp: 0n, clamped: false, ok: true, fractionalTruncated: true };
    }
    return {
      matched: true,
      xp: MAX_PET_XP_BIGINT,
      clamped: true,
      ok: false,
      fractionalTruncated: false,
    };
  }

  // Shifted decimal point position relative to start of allDigits
  const decPos = intPart.length + exp;

  // All non-zero digits fall into the fractional part (< 1, e.g. "1e-3", "0.05e1")
  if (decPos <= firstNonZero) {
    return { matched: true, xp: 0n, clamped: false, ok: true, fractionalTruncated: true };
  }

  const significantIntDigits = decPos - firstNonZero;
  const hasTrailingNonZeroFraction =
    decPos < allDigits.length && /[1-9]/.test(allDigits.slice(decPos));

  // Any integer with strictly more significant digits than 10^60 (61 digits) exceeds MAX_PET_XP_BIGINT
  if (significantIntDigits > MAX_PET_XP_DIGITS_COUNT) {
    return {
      matched: true,
      xp: MAX_PET_XP_BIGINT,
      clamped: true,
      ok: false,
      fractionalTruncated: hasTrailingNonZeroFraction,
    };
  }

  const keptDigits = allDigits.slice(firstNonZero, Math.min(decPos, allDigits.length));
  const trailingZeros = Math.max(0, decPos - allDigits.length);
  const decimalStr = keptDigits + '0'.repeat(trailingZeros);
  const parsed = BigInt(decimalStr || '0');

  if (parsed > MAX_PET_XP_BIGINT) {
    return {
      matched: true,
      xp: MAX_PET_XP_BIGINT,
      clamped: true,
      ok: false,
      fractionalTruncated: hasTrailingNonZeroFraction,
    };
  }

  return {
    matched: true,
    xp: parsed,
    clamped: false,
    ok: true,
    fractionalTruncated: hasTrailingNonZeroFraction,
  };
}

/**
 * Detailed parser & migrator for PetInstance.xp across runtime BigInt, canonical decimal string,
 * safe Number, unsafe legacy Number (> MAX_SAFE_INTEGER), scientific string, and corrupted inputs.
 */
export function deserializePetXpDetailed(value: unknown): PetXpDeserializationResult {
  if (typeof value === 'bigint') {
    if (value < 0n) {
      return {
        xp: 0n,
        ok: false,
        sourceType: 'bigint',
        rawRepresentation: `${value.toString(10)}n`,
        exceedsSafeInteger: false,
        precisionRisk: true,
        legacyPrecisionLost: false,
        precisionProvenance: 'sanitized_invalid',
        migrated: true,
        strategy: 'invalid_reset_zero',
        normalizedDecimal: '0',
        warning: 'negative_bigint_reset_zero',
      };
    }
    if (value > MAX_PET_XP_BIGINT) {
      const fullStr = value.toString(10);
      return {
        xp: MAX_PET_XP_BIGINT,
        ok: false,
        sourceType: 'bigint',
        rawRepresentation: fullStr.length > 80 ? `${fullStr.slice(0, 64)}...(len=${fullStr.length})` : fullStr,
        exceedsSafeInteger: true,
        precisionRisk: true,
        legacyPrecisionLost: false,
        precisionProvenance: 'clamped_overflow',
        migrated: true,
        strategy: 'clamped_overflow',
        normalizedDecimal: MAX_PET_XP_BIGINT.toString(10),
        warning: 'bigint_exceeds_max_clamped',
      };
    }
    return {
      xp: value,
      ok: true,
      sourceType: 'bigint',
      rawRepresentation: value.toString(10),
      exceedsSafeInteger: value > MAX_SAFE_INT_BIGINT,
      precisionRisk: false,
      legacyPrecisionLost: false,
      precisionProvenance: 'exact',
      migrated: false,
      strategy: 'already_bigint',
      normalizedDecimal: value.toString(10),
    };
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return {
        xp: 0n,
        ok: false,
        sourceType: 'string',
        rawRepresentation: JSON.stringify(value),
        exceedsSafeInteger: false,
        precisionRisk: true,
        legacyPrecisionLost: false,
        precisionProvenance: 'sanitized_invalid',
        migrated: true,
        strategy: 'invalid_reset_zero',
        normalizedDecimal: '0',
        warning: 'empty_string_reset_zero',
      };
    }
    if (/^\d+$/.test(trimmed)) {
      if (trimmed.length > MAX_PET_XP_DECIMAL_DIGITS) {
        return {
          xp: MAX_PET_XP_BIGINT,
          ok: false,
          sourceType: 'string',
          rawRepresentation: `${trimmed.slice(0, 32)}...(len=${trimmed.length})`,
          exceedsSafeInteger: true,
          precisionRisk: true,
          legacyPrecisionLost: false,
          precisionProvenance: 'clamped_overflow',
          migrated: true,
          strategy: 'clamped_overflow',
          normalizedDecimal: MAX_PET_XP_BIGINT.toString(10),
          warning: 'decimal_string_exceeds_max_digits_clamped',
        };
      }
      const parsed = BigInt(trimmed);
      if (parsed > MAX_PET_XP_BIGINT) {
        return {
          xp: MAX_PET_XP_BIGINT,
          ok: false,
          sourceType: 'string',
          rawRepresentation: trimmed,
          exceedsSafeInteger: true,
          precisionRisk: true,
          legacyPrecisionLost: false,
          precisionProvenance: 'clamped_overflow',
          migrated: true,
          strategy: 'clamped_overflow',
          normalizedDecimal: MAX_PET_XP_BIGINT.toString(10),
          warning: 'decimal_string_exceeds_max_value_clamped',
        };
      }
      return {
        xp: parsed,
        ok: true,
        sourceType: 'string',
        rawRepresentation: trimmed,
        exceedsSafeInteger: parsed > MAX_SAFE_INT_BIGINT,
        precisionRisk: false,
        legacyPrecisionLost: false,
        precisionProvenance: 'exact',
        migrated: false,
        strategy: 'decimal_string',
        normalizedDecimal: parsed.toString(10),
      };
    }

    const sci = parseScientificIntegerString(trimmed);
    if (sci.matched) {
      if (sci.clamped) {
        return {
          xp: MAX_PET_XP_BIGINT,
          ok: false,
          sourceType: 'string',
          rawRepresentation: trimmed.slice(0, 80),
          exceedsSafeInteger: true,
          precisionRisk: true,
          legacyPrecisionLost: false,
          precisionProvenance: 'clamped_overflow',
          migrated: true,
          strategy: 'clamped_overflow',
          normalizedDecimal: MAX_PET_XP_BIGINT.toString(10),
          warning: 'scientific_string_exceeds_max_clamped',
        };
      }
      return {
        xp: sci.xp,
        ok: true,
        sourceType: 'string',
        rawRepresentation: trimmed,
        exceedsSafeInteger: sci.xp > MAX_SAFE_INT_BIGINT,
        precisionRisk: true,
        legacyPrecisionLost: false,
        precisionProvenance: sci.fractionalTruncated
          ? 'fractional_truncated'
          : 'unknown_source_scientific',
        migrated: true,
        strategy: 'scientific_string_migration',
        normalizedDecimal: sci.xp.toString(10),
        warning: sci.fractionalTruncated
          ? 'scientific_string_fraction_truncated'
          : 'scientific_string_unknown_provenance',
      };
    }

    return {
      xp: 0n,
      ok: false,
      sourceType: 'string',
      rawRepresentation: trimmed.slice(0, 64),
      exceedsSafeInteger: false,
      precisionRisk: true,
      legacyPrecisionLost: false,
      precisionProvenance: 'sanitized_invalid',
      migrated: true,
      strategy: 'invalid_reset_zero',
      normalizedDecimal: '0',
      warning: 'invalid_non_decimal_string',
    };
  }

  if (typeof value === 'number') {
    const rawStr = Object.is(value, -0) ? '0' : String(value);
    if (!Number.isFinite(value) || value < 0) {
      return {
        xp: 0n,
        ok: false,
        sourceType: 'number',
        rawRepresentation: rawStr,
        exceedsSafeInteger: false,
        precisionRisk: true,
        legacyPrecisionLost: false,
        precisionProvenance: 'sanitized_invalid',
        migrated: true,
        strategy: 'invalid_reset_zero',
        normalizedDecimal: '0',
        warning: !Number.isFinite(value) ? 'invalid_non_finite_number' : 'invalid_negative_number',
      };
    }
    if (value >= MAX_PET_XP_FLOAT_UPPER) {
      return {
        xp: MAX_PET_XP_BIGINT,
        ok: false,
        sourceType: 'number',
        rawRepresentation: rawStr,
        exceedsSafeInteger: true,
        precisionRisk: true,
        legacyPrecisionLost: true,
        precisionProvenance: 'confirmed_number_precision_lost',
        migrated: true,
        strategy: 'clamped_overflow',
        normalizedDecimal: MAX_PET_XP_BIGINT.toString(10),
        warning: 'legacy_precision_lost:number_exceeds_max_clamped',
      };
    }
    if (Number.isSafeInteger(value)) {
      const exact = BigInt(value);
      return {
        xp: exact,
        ok: true,
        sourceType: 'number',
        rawRepresentation: rawStr,
        exceedsSafeInteger: false,
        precisionRisk: false,
        legacyPrecisionLost: false,
        precisionProvenance: 'exact',
        migrated: true,
        strategy: 'safe_integer_number',
        normalizedDecimal: exact.toString(10),
      };
    }
    if (value <= Number.MAX_SAFE_INTEGER) {
      const floored = BigInt(Math.floor(value));
      return {
        xp: floored,
        ok: true,
        sourceType: 'number',
        rawRepresentation: rawStr,
        exceedsSafeInteger: false,
        precisionRisk: true,
        legacyPrecisionLost: false,
        precisionProvenance: 'fractional_truncated',
        migrated: true,
        strategy: 'fractional_number_floored',
        normalizedDecimal: floored.toString(10),
        warning: 'legacy_fractional_number_floored',
      };
    }
    // Finite IEEE-754 float > MAX_SAFE_INTEGER: already lost low bits in Number representation.
    const flooredNum = Math.floor(value);
    const converted = BigInt(flooredNum);
    if (converted > MAX_PET_XP_BIGINT) {
      return {
        xp: MAX_PET_XP_BIGINT,
        ok: false,
        sourceType: 'number',
        rawRepresentation: rawStr,
        exceedsSafeInteger: true,
        precisionRisk: true,
        legacyPrecisionLost: true,
        precisionProvenance: 'confirmed_number_precision_lost',
        migrated: true,
        strategy: 'clamped_overflow',
        normalizedDecimal: MAX_PET_XP_BIGINT.toString(10),
        warning: 'legacy_precision_lost:clamped_overflow',
      };
    }
    return {
      xp: converted,
      ok: true,
      sourceType: 'number',
      rawRepresentation: rawStr,
      exceedsSafeInteger: true,
      precisionRisk: true,
      legacyPrecisionLost: true,
      precisionProvenance: 'confirmed_number_precision_lost',
      migrated: true,
      strategy: 'unsafe_number_legacy_precision_lost',
      normalizedDecimal: converted.toString(10),
      warning: 'legacy_precision_lost',
    };
  }

  if (value === undefined) {
    return {
      xp: 0n,
      ok: true,
      sourceType: 'undefined',
      rawRepresentation: 'undefined',
      exceedsSafeInteger: false,
      precisionRisk: false,
      legacyPrecisionLost: false,
      precisionProvenance: 'exact',
      migrated: true,
      strategy: 'missing_default_zero',
      normalizedDecimal: '0',
      warning: 'missing_xp_field_default_zero',
    };
  }

  const rawRep = value === null ? 'null' : typeof value;
  return {
    xp: 0n,
    ok: false,
    sourceType: value === null ? 'null' : 'other',
    rawRepresentation: rawRep,
    exceedsSafeInteger: false,
    precisionRisk: true,
    legacyPrecisionLost: false,
    precisionProvenance: 'sanitized_invalid',
    migrated: true,
    strategy: 'invalid_reset_zero',
    normalizedDecimal: '0',
    warning: `invalid_xp_type_${rawRep}`,
  };
}

export function deserializePetXp(
  value: unknown,
  auditSink?: PetXpDeserializationResult[]
): bigint {
  const res = deserializePetXpDetailed(value);
  if (auditSink) {
    auditSink.push(res);
  } else if (res.warning) {
    recordPetXpAnomaly('deserializePetXp', res.rawRepresentation, res.strategy, res.warning);
  }
  return res.xp;
}

export function serializePetXp(xp: unknown, auditSink?: PetXpDeserializationResult[]): string {
  if (typeof xp === 'bigint' && xp >= 0n && xp <= MAX_PET_XP_BIGINT) {
    return xp.toString(10);
  }
  const detail = deserializePetXpDetailed(xp);
  if (detail.strategy === 'clamped_overflow') {
    const rawRep = typeof xp === 'bigint' ? xp.toString(10) : detail.rawRepresentation;
    const warning = 'pet_xp_exceeds_max_persistence_rejected';
    recordPetXpAnomaly(
      'serializePetXp',
      rawRep,
      'persistence_rejected_overflow',
      warning,
      MAX_PET_XP_BIGINT.toString(10)
    );
    if (auditSink) {
      auditSink.push({
        ...detail,
        ok: false,
        strategy: 'persistence_rejected_overflow',
        warning,
      });
    }
    throw new PetXpPersistenceOverflowError(rawRep, MAX_PET_XP_BIGINT, 'serializePetXp');
  }
  if (auditSink) {
    auditSink.push(detail);
  } else if (detail.warning) {
    recordPetXpAnomaly('serializePetXp', detail.rawRepresentation, detail.strategy, detail.warning);
  }
  return detail.normalizedDecimal;
}

export interface PetXpPersistenceCheckResult {
  ok: boolean;
  overflowPets: {
    petId: string;
    rawRepresentation: string;
    maxAllowed: string;
    reason: string;
  }[];
}

/**
 * Validates that no owned pet XP exceeds MAX_PET_XP_BIGINT before persisting or exporting a save.
 * Does NOT mutate the caller's state object.
 */
export function validatePetXpPersistence(
  owned: Record<string, Pick<PetInstance, 'xp'> | unknown> | null | undefined,
  context = 'save'
): PetXpPersistenceCheckResult {
  const overflowPets: PetXpPersistenceCheckResult['overflowPets'] = [];
  if (!owned || typeof owned !== 'object') {
    return { ok: true, overflowPets };
  }
  for (const [petId, rawPet] of Object.entries(owned)) {
    if (!rawPet || typeof rawPet !== 'object') continue;
    const rawXp = (rawPet as { xp?: unknown }).xp;
    if (typeof rawXp === 'bigint' && rawXp >= 0n && rawXp <= MAX_PET_XP_BIGINT) {
      continue;
    }
    const detail = deserializePetXpDetailed(rawXp);
    if (detail.strategy === 'clamped_overflow') {
      const rawRep = typeof rawXp === 'bigint' ? rawXp.toString(10) : detail.rawRepresentation;
      const reason = `[${context}] 灵兽 ${petId} 的经验 "${rawRep}" 超过上限 ${MAX_PET_XP_BIGINT.toString(10)}，已拒绝持久化。`;
      recordPetXpAnomaly(
        context,
        `${petId}:${rawRep}`,
        'persistence_rejected_overflow',
        'pet_xp_exceeds_max_persistence_rejected',
        MAX_PET_XP_BIGINT.toString(10)
      );
      overflowPets.push({
        petId,
        rawRepresentation: rawRep,
        maxAllowed: MAX_PET_XP_BIGINT.toString(10),
        reason,
      });
    }
  }
  return {
    ok: overflowPets.length === 0,
    overflowPets,
  };
}

export function getPetXpBigInt(pet: Pick<PetInstance, 'xp'> | null | undefined): bigint {
  if (!pet) return 0n;
  if (typeof pet.xp === 'bigint' && pet.xp >= 0n && pet.xp <= MAX_PET_XP_BIGINT) {
    return pet.xp;
  }
  return deserializePetXp(pet.xp);
}

export function setPetXpBigInt(
  pet: PetInstance,
  xp: bigint,
  auditSink?: PetXpDeserializationResult[]
): PetXpOperationResult {
  const previousXp = getPetXpBigInt(pet);
  if (typeof xp !== 'bigint') {
    const detail = deserializePetXpDetailed(xp);
    if (auditSink) auditSink.push(detail);
    else {
      recordPetXpAnomaly(
        'setPetXpBigInt',
        detail.rawRepresentation,
        detail.strategy,
        detail.warning ?? 'non_bigint_input_sanitized'
      );
    }
    pet.xp = detail.xp;
    return {
      previousXp,
      nextXp: detail.xp,
      deltaApplied: detail.xp - previousXp,
      clamped: true,
      rawInput: detail.rawRepresentation,
      warning: detail.warning ?? 'non_bigint_input_sanitized',
    };
  }
  if (xp < 0n) {
    const warning = 'negative_xp_clamped_to_zero';
    recordPetXpAnomaly('setPetXpBigInt', xp.toString(10), 'invalid_reset_zero', warning);
    pet.xp = 0n;
    return {
      previousXp,
      nextXp: 0n,
      deltaApplied: -previousXp,
      clamped: true,
      requestedXp: xp,
      rawInput: xp.toString(10),
      warning,
    };
  }
  if (xp > MAX_PET_XP_BIGINT) {
    const warning = 'xp_clamped_to_max_bigint';
    const rawStr = xp.toString(10);
    recordPetXpAnomaly(
      'setPetXpBigInt',
      rawStr,
      'clamped_overflow',
      warning,
      MAX_PET_XP_BIGINT.toString(10)
    );
    pet.xp = MAX_PET_XP_BIGINT;
    return {
      previousXp,
      nextXp: MAX_PET_XP_BIGINT,
      deltaApplied: MAX_PET_XP_BIGINT - previousXp,
      clamped: true,
      requestedXp: xp,
      rawInput: rawStr,
      warning,
    };
  }
  pet.xp = xp;
  return {
    previousXp,
    nextXp: xp,
    deltaApplied: xp - previousXp,
    clamped: false,
  };
}

function resolveNonNegativeDelta(delta: bigint | number, context: string): {
  amount: bigint;
  clamped?: boolean;
  rawInput?: string;
  warning?: string;
} {
  if (typeof delta === 'bigint') {
    if (delta < 0n) {
      const warning = 'negative_delta_ignored';
      recordPetXpAnomaly(context, `${delta.toString(10)}n`, 'invalid_reset_zero', warning);
      return { amount: 0n, warning, rawInput: `${delta.toString(10)}n` };
    }
    return { amount: delta };
  }
  if (typeof delta !== 'number' || !Number.isFinite(delta) || delta <= 0) {
    if (typeof delta !== 'number' || !Number.isFinite(delta) || delta < 0) {
      const warning = 'invalid_number_delta_ignored';
      recordPetXpAnomaly(context, String(delta), 'invalid_reset_zero', warning);
      return { amount: 0n, warning, rawInput: String(delta) };
    }
    return { amount: 0n };
  }
  if (delta >= MAX_PET_XP_FLOAT_UPPER) {
    const warning = 'delta_clamped_to_max_bigint';
    const rawStr = String(delta);
    recordPetXpAnomaly(
      context,
      rawStr,
      'clamped_overflow',
      warning,
      MAX_PET_XP_BIGINT.toString(10)
    );
    return { amount: MAX_PET_XP_BIGINT, clamped: true, rawInput: rawStr, warning };
  }
  return { amount: BigInt(Math.floor(delta)) };
}

export function addPetXp(
  pet: PetInstance,
  delta: bigint | number,
  auditSink?: PetXpDeserializationResult[]
): PetXpOperationResult {
  const prev = getPetXpBigInt(pet);
  const parsedDelta = resolveNonNegativeDelta(delta, 'addPetXp');
  if (parsedDelta.amount <= 0n) {
    if (parsedDelta.warning && auditSink) {
      auditSink.push({
        xp: prev,
        ok: false,
        sourceType: typeof delta === 'bigint' ? 'bigint' : 'number',
        rawRepresentation: String(delta),
        exceedsSafeInteger: false,
        precisionRisk: true,
        legacyPrecisionLost: false,
        precisionProvenance: 'sanitized_invalid',
        migrated: false,
        strategy: 'invalid_reset_zero',
        normalizedDecimal: prev.toString(10),
        warning: parsedDelta.warning,
      });
    }
    return {
      previousXp: prev,
      nextXp: prev,
      deltaApplied: 0n,
      clamped: false,
      rawInput: parsedDelta.rawInput,
      warning: parsedDelta.warning,
    };
  }
  const rawNext = prev + parsedDelta.amount;
  const setRes = setPetXpBigInt(pet, rawNext, auditSink);
  return {
    previousXp: prev,
    nextXp: setRes.nextXp,
    deltaApplied: setRes.nextXp - prev,
    clamped: setRes.clamped || Boolean(parsedDelta.clamped) || Boolean(parsedDelta.warning),
    ...((setRes.clamped || parsedDelta.clamped)
      ? {
          requestedXp: rawNext,
          rawInput: parsedDelta.rawInput ?? rawNext.toString(10),
        }
      : {}),
    warning: setRes.warning ?? parsedDelta.warning,
  };
}

export function subtractPetXp(
  pet: PetInstance,
  delta: bigint | number,
  auditSink?: PetXpDeserializationResult[]
): PetXpOperationResult {
  const prev = getPetXpBigInt(pet);
  const parsedDelta = resolveNonNegativeDelta(delta, 'subtractPetXp');
  if (parsedDelta.amount <= 0n) {
    return {
      previousXp: prev,
      nextXp: prev,
      deltaApplied: 0n,
      clamped: false,
      warning: parsedDelta.warning,
    };
  }
  if (parsedDelta.amount > prev) {
    const warning = 'subtract_exceeded_balance_clamped_zero';
    recordPetXpAnomaly(
      'subtractPetXp',
      `${prev.toString(10)} - ${parsedDelta.amount.toString(10)}`,
      'invalid_reset_zero',
      warning
    );
    const setRes = setPetXpBigInt(pet, 0n, auditSink);
    return {
      previousXp: prev,
      nextXp: setRes.nextXp,
      deltaApplied: -prev,
      clamped: true,
      warning,
    };
  }
  const next = prev - parsedDelta.amount;
  const setRes = setPetXpBigInt(pet, next, auditSink);
  return {
    previousXp: prev,
    nextXp: setRes.nextXp,
    deltaApplied: setRes.nextXp - prev,
    clamped: setRes.clamped,
    warning: setRes.warning,
  };
}

export function comparePetXp(
  a: Pick<PetInstance, 'xp'> | bigint | string | number,
  b: Pick<PetInstance, 'xp'> | bigint | string | number
): -1 | 0 | 1 {
  const va = typeof a === 'object' && a !== null && 'xp' in a ? getPetXpBigInt(a) : deserializePetXp(a);
  const vb = typeof b === 'object' && b !== null && 'xp' in b ? getPetXpBigInt(b) : deserializePetXp(b);
  if (va < vb) return -1;
  if (va > vb) return 1;
  return 0;
}

export function toPetXpMigrationRecord(
  petId: string,
  detail: PetXpDeserializationResult
): PetXpMigrationRecord {
  return {
    petId,
    sourceType: detail.sourceType,
    rawRepresentation: detail.rawRepresentation,
    exceedsSafeInteger: detail.exceedsSafeInteger,
    precisionRisk: detail.precisionRisk,
    legacyPrecisionLost: detail.legacyPrecisionLost,
    precisionProvenance: detail.precisionProvenance,
    migrated: detail.migrated,
    strategy: detail.strategy,
    migratedDecimal: detail.normalizedDecimal,
    ...(detail.warning ? { warning: detail.warning } : {}),
  };
}

/**
 * Pure BigInt display helper for UI rendering (never converts large XP through unsafe float subtraction).
 */
export function formatPetXpCompact(xpInput: bigint | Pick<PetInstance, 'xp'>): string {
  const val = typeof xpInput === 'bigint' ? (xpInput < 0n ? 0n : xpInput) : getPetXpBigInt(xpInput);
  if (val < 10_000n) return val.toString(10);
  if (val < 100_000_000n) {
    const whole = val / 10_000n;
    const dec = (val % 10_000n) / 100n;
    return `${whole.toString(10)}.${dec.toString(10).padStart(2, '0')}万`;
  }
  if (val < 1_000_000_000_000n) {
    const whole = val / 100_000_000n;
    const dec = (val % 100_000_000n) / 1_000_000n;
    return `${whole.toString(10)}.${dec.toString(10).padStart(2, '0')}亿`;
  }
  const s = val.toString(10);
  const exp = s.length - 1;
  const sig = `${s[0]}.${s.slice(1, 3)}`;
  return `${sig}×10^${exp}`;
}
