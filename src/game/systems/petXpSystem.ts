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

export function recordPetXpAnomaly(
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

// =========================================================================
// Stage 18.3-B-3-2-R1: Scheme B Authoritative Floor Formula & Unified Safe Domain
// =========================================================================

/**
 * Unified safe integer level ceiling aligned with IEEE-754 GameState.level / PetInstance.level
 * (Number.MAX_SAFE_INTEGER = 9,007,199,254,740,991), removing the unauthorized 1e9 pet cap.
 */
export const MAX_COMPUTABLE_PET_LEVEL = Number.MAX_SAFE_INTEGER;
export const MAX_SAFE_COMPUTABLE_PET_LEVEL = MAX_COMPUTABLE_PET_LEVEL;

/**
 * Maximum level span summed directly term-by-term with exact authoritative floor(f(L))
 * before delegating larger million-scale spans to O(log N) Euler-Maclaurin approximation.
 */
export const EXACT_PET_XP_SPAN_LIMIT = 500;

export class PetLevelDomainOverflowError extends Error {
  public readonly rawLevelRepresentation: string;
  public readonly maxAllowed = MAX_COMPUTABLE_PET_LEVEL;
  public readonly warning = 'level_domain_overflow';

  constructor(rawLevelRepresentation: string, context = 'inspectPetLevelDomain') {
    super(
      `[${context}] 宠物/人物等级 "${rawLevelRepresentation}" 超出统一安全整型域上限 ${MAX_COMPUTABLE_PET_LEVEL}，已拒绝静默丢失。`
    );
    this.name = 'PetLevelDomainOverflowError';
    this.rawLevelRepresentation = rawLevelRepresentation;
  }
}

export interface PetLevelDomainCheckResult {
  ok: boolean;
  overflow: boolean;
  invalid: boolean;
  level: number;
  rawNumber?: number;
  warning?: 'invalid_pet_level_sanitized' | 'level_domain_overflow';
}

export function inspectPetLevelDomain(
  rawLevel: unknown,
  context = 'inspectPetLevelDomain',
  recordAnomaly = false
): PetLevelDomainCheckResult {
  if (typeof rawLevel !== 'number' || !Number.isFinite(rawLevel) || rawLevel < 1) {
    if (recordAnomaly) {
      recordPetXpAnomaly(
        context,
        String(rawLevel),
        'invalid_reset_zero',
        'invalid_pet_level_sanitized',
        String(MAX_COMPUTABLE_PET_LEVEL)
      );
    }
    return {
      ok: false,
      overflow: false,
      invalid: true,
      level: 1,
      warning: 'invalid_pet_level_sanitized',
    };
  }
  const floored = Math.floor(rawLevel);
  if (floored > MAX_COMPUTABLE_PET_LEVEL) {
    if (recordAnomaly) {
      recordPetXpAnomaly(
        context,
        String(rawLevel),
        'level_domain_overflow',
        'level_domain_overflow',
        String(MAX_COMPUTABLE_PET_LEVEL)
      );
    }
    return {
      ok: false,
      overflow: true,
      invalid: false,
      level: MAX_COMPUTABLE_PET_LEVEL,
      rawNumber: floored,
      warning: 'level_domain_overflow',
    };
  }
  return {
    ok: true,
    overflow: false,
    invalid: false,
    level: floored,
    rawNumber: floored,
  };
}

export function validatePetOwnedLevelsPersistence(
  owned: Record<string, PetInstance> | null | undefined,
  context = 'saveGameToStorage'
): { ok: boolean; invalidPets: Array<{ petId: string; rawLevel: string; reason: string }> } {
  const invalidPets: Array<{ petId: string; rawLevel: string; reason: string }> = [];
  if (!owned || typeof owned !== 'object') {
    return { ok: true, invalidPets };
  }
  for (const [petId, pet] of Object.entries(owned)) {
    if (!pet || typeof pet !== 'object') continue;
    const check = inspectPetLevelDomain((pet as { level?: unknown }).level, `${context}:${petId}`, false);
    if (!check.ok) {
      const reason = check.overflow ? 'pet_level_exceeds_max_safe_domain' : 'invalid_pet_level_sanitized';
      recordPetXpAnomaly(
        `${context}:${petId}`,
        String((pet as { level?: unknown }).level),
        check.overflow ? 'level_domain_overflow' : 'invalid_reset_zero',
        reason,
        String(MAX_COMPUTABLE_PET_LEVEL)
      );
      invalidPets.push({ petId, rawLevel: String((pet as { level?: unknown }).level), reason });
    }
  }
  return { ok: invalidPets.length === 0, invalidPets };
}

/**
 * Authoritative Stage 18.3-B-2 / B-2.1 Scheme B parameters (single source of truth).
 * Runtime C2 & C3 are derived at 10^40 fixed-point BigInt precision for exact continuity
 * at breakpoints L = 10,000 and L = 3,500,000 without IEEE-754 floating-point drift.
 */
export const PET_XP_SCHEME_B_PARAMS = {
  lowBreakpoint: 10_000,
  midBreakpoint: 3_500_000,
  lowCoeff: 90,
  midCoeffRef: 27.179565483618173,
  highCoeffRef: 224.08461267284534,
  linearCoeff: 35,
  lowExp: 1.55,
  midExp: 1.68,
  highExp: 1.54,
  fixedPointDigits: 40,
  prefixTablePrecisionDigits: 25,
} as const;

const CURVE_FP_SCALE = 10n ** 40n;
const CURVE_PRE_SCALE = 10n ** 25n;
const CURVE_SCALE_RATIO = 10n ** 15n; // CURVE_FP_SCALE / CURVE_PRE_SCALE

function computeLn2Scaled(scale: bigint): bigint {
  let term = scale / 3n;
  let sum = 0n;
  let k = 1n;
  while (term > 0n) {
    sum += term / k;
    term /= 9n;
    k += 2n;
  }
  return 2n * sum;
}

function lnIntFixedPoint(n: number | bigint, scale: bigint, ln2Scaled: bigint): bigint {
  const x = typeof n === 'bigint' ? n : BigInt(n);
  if (x <= 1n) return 0n;
  const k = BigInt(x.toString(2).length - 1);
  const xs = (x * scale) >> k;
  const num = xs - scale;
  const den = xs + scale;
  const num2 = num * num;
  const den2 = den * den;
  let term = (num * scale) / den;
  let sum = 0n;
  let j = 1n;
  while (term > 0n) {
    sum += term / j;
    term = (term * num2) / den2;
    j += 2n;
  }
  return k * ln2Scaled + 2n * sum;
}

function expFixedPoint(xScaled: bigint, scale: bigint, ln2Scaled: bigint): bigint {
  const halfLn2 = ln2Scaled / 2n;
  const k = xScaled >= 0n ? (xScaled + halfLn2) / ln2Scaled : -((-xScaled + halfLn2) / ln2Scaled);
  const r = xScaled - k * ln2Scaled;
  let sum = scale;
  let term = scale;
  for (let i = 1n; ; i += 1n) {
    term = (term * r) / (i * scale);
    if (term === 0n) break;
    sum += term;
  }
  return k >= 0n ? sum << k : sum >> -k;
}

interface SchemeBState {
  ln2Scaled40: bigint;
  p2Scaled40: bigint;
  p3Scaled40: bigint;
  p2Plus1Scaled40: bigint;
  p3Plus1Scaled40: bigint;
  c2Scaled40: bigint;
  c3Scaled40: bigint;
  prefixLowCumXp: bigint[]; // length 10,001; index L gives cum XP Lv.1 -> L
  cumAt10K: bigint;
  seg2PowA_p: bigint;
  seg2PowA_p1: bigint;
  seg2PowA_pm1: bigint;
  cumAt35M: bigint;
  seg3PowA_p: bigint;
  seg3PowA_p1: bigint;
  seg3PowA_pm1: bigint;
}

let cachedSchemeB: SchemeBState | null = null;

function ensureSchemeBCurve(): SchemeBState {
  if (cachedSchemeB) return cachedSchemeB;

  const S = CURVE_FP_SCALE;
  const S25 = CURVE_PRE_SCALE;
  const ln2Scaled40 = computeLn2Scaled(S);
  const ln2Scaled25 = ln2Scaled40 / CURVE_SCALE_RATIO;

  const p1Scaled40 = (31n * S) / 20n; // 1.55
  const p2Scaled40 = (42n * S) / 25n; // 1.68
  const p3Scaled40 = (77n * S) / 50n; // 1.54
  const p1Scaled25 = (31n * S25) / 20n;

  const ln10K_40 = lnIntFixedPoint(PET_XP_SCHEME_B_PARAMS.lowBreakpoint, S, ln2Scaled40);
  const ln35M_40 = lnIntFixedPoint(PET_XP_SCHEME_B_PARAMS.midBreakpoint, S, ln2Scaled40);

  const c1Scaled40 = BigInt(PET_XP_SCHEME_B_PARAMS.lowCoeff) * S;
  const c2Scaled40 =
    (c1Scaled40 * expFixedPoint(((p1Scaled40 - p2Scaled40) * ln10K_40) / S, S, ln2Scaled40)) / S;
  const c3Scaled40 =
    (c2Scaled40 * expFixedPoint(((p2Scaled40 - p3Scaled40) * ln35M_40) / S, S, ln2Scaled40)) / S;

  const prefixLowCumXp = new Array<bigint>(PET_XP_SCHEME_B_PARAMS.lowBreakpoint + 1);
  prefixLowCumXp[0] = 0n;
  prefixLowCumXp[1] = 0n;
  const linearBig = BigInt(PET_XP_SCHEME_B_PARAMS.linearCoeff);
  const lowCoeffBig = BigInt(PET_XP_SCHEME_B_PARAMS.lowCoeff);
  for (let lv = 1; lv < PET_XP_SCHEME_B_PARAMS.lowBreakpoint; lv++) {
    const lnL25 = lnIntFixedPoint(lv, S25, ln2Scaled25);
    const pow25 = expFixedPoint((p1Scaled25 * lnL25) / S25, S25, ln2Scaled25);
    const singleCost = (lowCoeffBig * pow25 + linearBig * BigInt(lv) * S25) / S25;
    prefixLowCumXp[lv + 1] = prefixLowCumXp[lv] + singleCost;
  }

  const cumAt10K = prefixLowCumXp[PET_XP_SCHEME_B_PARAMS.lowBreakpoint];

  const seg2PowA_p = expFixedPoint((p2Scaled40 * ln10K_40) / S, S, ln2Scaled40);
  const seg2PowA_p1 = BigInt(PET_XP_SCHEME_B_PARAMS.lowBreakpoint) * seg2PowA_p;
  const seg2PowA_pm1 = seg2PowA_p / BigInt(PET_XP_SCHEME_B_PARAMS.lowBreakpoint);
  const p2Plus1Scaled40 = p2Scaled40 + S;

  const stateDraft: SchemeBState = {
    ln2Scaled40,
    p2Scaled40,
    p3Scaled40,
    p2Plus1Scaled40,
    p3Plus1Scaled40: p3Scaled40 + S,
    c2Scaled40,
    c3Scaled40,
    prefixLowCumXp,
    cumAt10K,
    seg2PowA_p,
    seg2PowA_p1,
    seg2PowA_pm1,
    cumAt35M: 0n,
    seg3PowA_p: 0n,
    seg3PowA_p1: 0n,
    seg3PowA_pm1: 0n,
  };

  const seg2Cost = computeSeg2EulerMaclaurin(stateDraft, BigInt(PET_XP_SCHEME_B_PARAMS.midBreakpoint));
  stateDraft.cumAt35M = cumAt10K + seg2Cost;

  const seg3PowA_p = expFixedPoint((p3Scaled40 * ln35M_40) / S, S, ln2Scaled40);
  stateDraft.seg3PowA_p = seg3PowA_p;
  stateDraft.seg3PowA_p1 = BigInt(PET_XP_SCHEME_B_PARAMS.midBreakpoint) * seg3PowA_p;
  stateDraft.seg3PowA_pm1 = seg3PowA_p / BigInt(PET_XP_SCHEME_B_PARAMS.midBreakpoint);

  cachedSchemeB = stateDraft;
  return stateDraft;
}

function computeSeg2EulerMaclaurin(st: SchemeBState, bBig: bigint): bigint {
  const S = CURVE_FP_SCALE;
  const aBig = BigInt(PET_XP_SCHEME_B_PARAMS.lowBreakpoint);
  const d = bBig - aBig;
  if (d <= 0n) return 0n;

  const lnB = lnIntFixedPoint(bBig, S, st.ln2Scaled40);
  const powB_p = expFixedPoint((st.p2Scaled40 * lnB) / S, S, st.ln2Scaled40);
  const powB_p1 = bBig * powB_p;
  const powB_pm1 = powB_p / bBig;

  const linearBig = BigInt(PET_XP_SCHEME_B_PARAMS.linearCoeff);
  const intDiff =
    (st.c2Scaled40 * (powB_p1 - st.seg2PowA_p1)) / st.p2Plus1Scaled40 +
    (linearBig * S * (bBig * bBig - aBig * aBig)) / 2n -
    (d * S) / 2n;
  const fDiff = (st.c2Scaled40 * (powB_p - st.seg2PowA_p)) / S + linearBig * S * d;
  const fpDiff = (st.c2Scaled40 * ((st.p2Scaled40 * (powB_pm1 - st.seg2PowA_pm1)) / S)) / S;
  return (intDiff - fDiff / 2n + fpDiff / 12n) / S;
}

function computeSeg3EulerMaclaurin(st: SchemeBState, bBig: bigint): bigint {
  const S = CURVE_FP_SCALE;
  const aBig = BigInt(PET_XP_SCHEME_B_PARAMS.midBreakpoint);
  const d = bBig - aBig;
  if (d <= 0n) return 0n;

  const lnB = lnIntFixedPoint(bBig, S, st.ln2Scaled40);
  const powB_p = expFixedPoint((st.p3Scaled40 * lnB) / S, S, st.ln2Scaled40);
  const powB_p1 = bBig * powB_p;
  const powB_pm1 = powB_p / bBig;

  const linearBig = BigInt(PET_XP_SCHEME_B_PARAMS.linearCoeff);
  const intDiff =
    (st.c3Scaled40 * (powB_p1 - st.seg3PowA_p1)) / st.p3Plus1Scaled40 +
    (linearBig * S * (bBig * bBig - aBig * aBig)) / 2n -
    (d * S) / 2n;
  const fDiff = (st.c3Scaled40 * (powB_p - st.seg3PowA_p)) / S + linearBig * S * d;
  const fpDiff = (st.c3Scaled40 * ((st.p3Scaled40 * (powB_pm1 - st.seg3PowA_pm1)) / S)) / S;
  return (intDiff - fDiff / 2n + fpDiff / 12n) / S;
}

function sanitizeCurveLevelInput(level: number, maxCeiling = MAX_COMPUTABLE_PET_LEVEL): number {
  if (typeof level !== 'number' || !Number.isFinite(level)) return 1;
  return Math.max(1, Math.min(maxCeiling, Math.floor(level)));
}

/**
 * Evaluates cumulative pet XP from Lv.1 to integer `lvBig >= 1n`.
 * - [1, 10,000]: Strictly exact via precomputed floor sum prefix table (0 error).
 * - > 10,000: High-order Euler-Maclaurin continuous approximation in 10^40 fixed-point BigInt
 *   (explicitly NOT zero-error sum of fractional floors; relative diff <= ~1.3e-13 at 100k, ~5.1e-19 at 41.7M).
 * Supports arbitrary positive BigInt levels (for overflow reconciliation of corrupted > MAX_SAFE_INTEGER saves).
 */
export function getPetCumulativeXpBigIntByBigIntLevel(levelBig: bigint): bigint {
  if (typeof levelBig !== 'bigint' || levelBig <= 1n) return 0n;
  const st = ensureSchemeBCurve();
  const lowBpBig = BigInt(PET_XP_SCHEME_B_PARAMS.lowBreakpoint);
  const midBpBig = BigInt(PET_XP_SCHEME_B_PARAMS.midBreakpoint);
  if (levelBig <= lowBpBig) {
    return st.prefixLowCumXp[Number(levelBig)];
  }
  if (levelBig <= midBpBig) {
    return st.cumAt10K + computeSeg2EulerMaclaurin(st, levelBig);
  }
  return st.cumAt35M + computeSeg3EulerMaclaurin(st, levelBig);
}

/**
 * Cumulative pet XP from Lv.1 to integer `level` within unified domain [1 .. MAX_COMPUTABLE_PET_LEVEL].
 * - [1, 10,000]: Exact sum of authoritative floor formula.
 * - > 10,000: Euler-Maclaurin approximation (never mislabeled as exact floor sum).
 */
export function getPetCumulativeXpBigInt(level: number): bigint {
  const check = inspectPetLevelDomain(level, 'getPetCumulativeXpBigInt', false);
  const lv = check.level;
  if (lv <= 1) return 0n;
  const st = ensureSchemeBCurve();
  if (lv <= PET_XP_SCHEME_B_PARAMS.lowBreakpoint) {
    return st.prefixLowCumXp[lv];
  }
  const lvBig = BigInt(lv);
  if (lv <= PET_XP_SCHEME_B_PARAMS.midBreakpoint) {
    return st.cumAt10K + computeSeg2EulerMaclaurin(st, lvBig);
  }
  return st.cumAt35M + computeSeg3EulerMaclaurin(st, lvBig);
}

/**
 * Authoritative single-level pet XP requirement to advance from `level` to `level + 1`:
 *   floor(C_k * L^{p_k} + 35 * L)
 * Computed directly at 10^40 fixed-point BigInt precision (Segment 1 < 10,000 uses exact precomputed differences).
 */
export function xpForPetLevelBigInt(level: number): bigint {
  const lv = sanitizeCurveLevelInput(level, MAX_COMPUTABLE_PET_LEVEL);
  const st = ensureSchemeBCurve();
  if (lv < PET_XP_SCHEME_B_PARAMS.lowBreakpoint) {
    return st.prefixLowCumXp[lv + 1] - st.prefixLowCumXp[lv];
  }
  const S = CURVE_FP_SCALE;
  const lvBig = BigInt(lv);
  const lnL = lnIntFixedPoint(lvBig, S, st.ln2Scaled40);
  const linearTerm = BigInt(PET_XP_SCHEME_B_PARAMS.linearCoeff) * lvBig * S;
  if (lv < PET_XP_SCHEME_B_PARAMS.midBreakpoint) {
    const powP = expFixedPoint((st.p2Scaled40 * lnL) / S, S, st.ln2Scaled40);
    return ((st.c2Scaled40 * powP) / S + linearTerm) / S;
  }
  const powP = expFixedPoint((st.p3Scaled40 * lnL) / S, S, st.ln2Scaled40);
  return ((st.c3Scaled40 * powP) / S + linearTerm) / S;
}

/**
 * Computes BigInt XP needed to advance from `startLevel` to `targetLevel` (>= startLevel).
 * - Within [1, 10,000] OR for spans <= EXACT_PET_XP_SPAN_LIMIT (500 levels): 100% exact sum of xpForPetLevelBigInt(L).
 * - Larger spans (> 500 levels above 10,000): uses Euler-Maclaurin continuous approximation.
 */
export function xpBetweenPetLevelsBigInt(startLevel: number, targetLevel: number): bigint {
  const a = sanitizeCurveLevelInput(startLevel);
  const b = sanitizeCurveLevelInput(targetLevel);
  if (b <= a) return 0n;
  if (b <= PET_XP_SCHEME_B_PARAMS.lowBreakpoint) {
    const st = ensureSchemeBCurve();
    return st.prefixLowCumXp[b] - st.prefixLowCumXp[a];
  }
  if (b - a <= EXACT_PET_XP_SPAN_LIMIT) {
    let exactSum = 0n;
    for (let lv = a; lv < b; lv++) {
      exactSum += xpForPetLevelBigInt(lv);
    }
    return exactSum;
  }
  return getPetCumulativeXpBigInt(b) - getPetCumulativeXpBigInt(a);
}

export const MAX_SOLVER_LOCAL_REPAIR_STEPS = 16;

export interface PetSolverAuditOptions {
  /**
   * Optional bounded step cap for local floor repair loops (defaults to MAX_SOLVER_LOCAL_REPAIR_STEPS = 16,
   * clamped to [1, MAX_SOLVER_LOCAL_REPAIR_STEPS]).
   */
  maxRepairSteps?: number;
  /**
   * Optional probe/binary-search heuristic override used only by audit tests to deterministically
   * shift initial binary-search landing `lo` relative to the authoritative cumulative baseline
   * so backward/forward repair limits and fail-closed safety can be verified end-to-end.
   */
  probeCumulativeOverride?: (level: number) => bigint;
}

function resolveSolverRepairLimit(options?: PetSolverAuditOptions): number {
  const raw = options?.maxRepairSteps;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1) {
    return Math.min(MAX_SOLVER_LOCAL_REPAIR_STEPS, Math.floor(raw));
  }
  return MAX_SOLVER_LOCAL_REPAIR_STEPS;
}

export interface PetTotalXpSolveResult {
  level: number;
  remainingXp: bigint;
  nextLevelXp: bigint;
  overflowXp: bigint;
  totalXp: bigint;
  cappedAtMax: boolean;
  repairStepsUsed: number;
  repairBoundExceeded: boolean;
  verified: boolean;
}

/**
 * Binary-searches reachable pet level from cumulative `totalXp` (from Lv.1),
 * bounded by `maxLevelCap` (default: MAX_COMPUTABLE_PET_LEVEL = Number.MAX_SAFE_INTEGER),
 * with strictly bounded local exact single-level floor invariant enforcement (max MAX_SOLVER_LOCAL_REPAIR_STEPS = 16).
 */
export function getPetLevelFromTotalXpBigInt(
  totalXp: bigint,
  maxLevelCap: number = MAX_COMPUTABLE_PET_LEVEL,
  options?: PetSolverAuditOptions
): PetTotalXpSolveResult {
  if (
    typeof maxLevelCap === 'number' &&
    Number.isFinite(maxLevelCap) &&
    Math.floor(maxLevelCap) > MAX_COMPUTABLE_PET_LEVEL
  ) {
    inspectPetLevelDomain(maxLevelCap, 'getPetLevelFromTotalXpBigInt:cap', true);
  }
  const cap = sanitizeCurveLevelInput(maxLevelCap);
  const maxRepairSteps = resolveSolverRepairLimit(options);
  const probeCum = options?.probeCumulativeOverride ?? getPetCumulativeXpBigInt;
  const safeTotal = typeof totalXp === 'bigint' && totalXp > 0n ? totalXp : 0n;
  if (cap <= 1 || safeTotal <= 0n) {
    const nextReq = xpForPetLevelBigInt(1);
    const overflow = cap <= 1 ? safeTotal : 0n;
    return {
      level: 1,
      remainingXp: safeTotal,
      nextLevelXp: nextReq,
      overflowXp: overflow,
      totalXp: safeTotal,
      cappedAtMax: cap <= 1 && safeTotal > 0n,
      repairStepsUsed: 0,
      repairBoundExceeded: false,
      verified: true,
    };
  }

  const capCum = getPetCumulativeXpBigInt(cap);
  if (safeTotal >= capCum) {
    const rem = safeTotal - capCum;
    return {
      level: cap,
      remainingXp: rem,
      nextLevelXp: xpForPetLevelBigInt(cap),
      overflowXp: rem,
      totalXp: safeTotal,
      cappedAtMax: true,
      repairStepsUsed: 0,
      repairBoundExceeded: false,
      verified: true,
    };
  }

  let lo = 1;
  let hi = cap - 1;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo + 1) / 2);
    if (probeCum(mid) <= safeTotal) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }

  let consumed = getPetCumulativeXpBigInt(lo);
  let repairStepsUsed = 0;

  while (lo > 1 && safeTotal < consumed && repairStepsUsed < maxRepairSteps) {
    lo -= 1;
    consumed -= xpForPetLevelBigInt(lo);
    repairStepsUsed += 1;
  }
  let rem = safeTotal - consumed;
  let nextReq = xpForPetLevelBigInt(lo);
  while (lo < cap && rem >= nextReq && repairStepsUsed < maxRepairSteps) {
    rem -= nextReq;
    lo += 1;
    nextReq = xpForPetLevelBigInt(lo);
    repairStepsUsed += 1;
  }

  if (rem < 0n || (lo < cap && rem >= nextReq)) {
    recordPetXpAnomaly(
      'getPetLevelFromTotalXpBigInt',
      `cap=${cap}:lo=${lo}:total=${safeTotal.toString(10)}:rem=${rem.toString(10)}`,
      'solver_repair_bound_exceeded',
      'solver_repair_bound_exceeded',
      String(maxRepairSteps)
    );
    return {
      level: 1,
      remainingXp: safeTotal,
      nextLevelXp: xpForPetLevelBigInt(1),
      overflowXp: 0n,
      totalXp: safeTotal,
      cappedAtMax: false,
      repairStepsUsed,
      repairBoundExceeded: true,
      verified: false,
    };
  }

  const reached = lo >= cap;
  return {
    level: lo,
    remainingXp: rem,
    nextLevelXp: nextReq,
    overflowXp: reached ? rem : 0n,
    totalXp: safeTotal,
    cappedAtMax: reached,
    repairStepsUsed,
    repairBoundExceeded: false,
    verified: true,
  };
}

export interface PetLevelUpSolveResult {
  nextLevel: number;
  nextXp: bigint;
  levelsGained: number;
  reachedCap: boolean;
  repairStepsUsed: number;
  repairBoundExceeded: boolean;
  verified: boolean;
}

/**
 * Batch BigInt level-up solver from `(startLevel, startXp)` adding `addXp` up to `maxLevelCap`.
 * - Single/small spans (<= 2 steps or total span <= 500) are exact term-by-term against authoritative floor(f(L)).
 * - Million/billion/MAX_SAFE_INTEGER spans use O(log N) EM exponential probe + binary search +
 *   strictly bounded local exact floor repair (max MAX_SOLVER_LOCAL_REPAIR_STEPS = 16) with fail-closed fallback.
 */
export function solvePetLevelUpBigInt(
  startLevelRaw: number,
  startXpRaw: bigint,
  addXpRaw: bigint,
  maxLevelCapRaw: number,
  options?: PetSolverAuditOptions
): PetLevelUpSolveResult {
  if (
    typeof maxLevelCapRaw === 'number' &&
    Number.isFinite(maxLevelCapRaw) &&
    Math.floor(maxLevelCapRaw) > MAX_COMPUTABLE_PET_LEVEL
  ) {
    inspectPetLevelDomain(maxLevelCapRaw, 'solvePetLevelUpBigInt:cap', true);
  }
  if (
    typeof startLevelRaw === 'number' &&
    Number.isFinite(startLevelRaw) &&
    Math.floor(startLevelRaw) > MAX_COMPUTABLE_PET_LEVEL
  ) {
    inspectPetLevelDomain(startLevelRaw, 'solvePetLevelUpBigInt:startLevel', true);
  }
  const cap = sanitizeCurveLevelInput(maxLevelCapRaw);
  const startLv = sanitizeCurveLevelInput(startLevelRaw);
  const maxRepairSteps = resolveSolverRepairLimit(options);
  const probeCum = options?.probeCumulativeOverride ?? getPetCumulativeXpBigInt;
  const startXp = typeof startXpRaw === 'bigint' && startXpRaw > 0n ? startXpRaw : 0n;
  const addXp = typeof addXpRaw === 'bigint' && addXpRaw > 0n ? addXpRaw : 0n;
  const availXp = startXp + addXp;

  if (startLv >= cap) {
    return {
      nextLevel: startLv,
      nextXp: availXp,
      levelsGained: 0,
      reachedCap: true,
      repairStepsUsed: 0,
      repairBoundExceeded: false,
      verified: true,
    };
  }

  const req0 = xpForPetLevelBigInt(startLv);
  if (availXp < req0) {
    return {
      nextLevel: startLv,
      nextXp: availXp,
      levelsGained: 0,
      reachedCap: false,
      repairStepsUsed: 0,
      repairBoundExceeded: false,
      verified: true,
    };
  }

  if (startLv + 1 >= cap) {
    return {
      nextLevel: cap,
      nextXp: availXp - req0,
      levelsGained: cap - startLv,
      reachedCap: true,
      repairStepsUsed: 0,
      repairBoundExceeded: false,
      verified: true,
    };
  }

  const req1 = xpForPetLevelBigInt(startLv + 1);
  if (availXp < req0 + req1) {
    return {
      nextLevel: startLv + 1,
      nextXp: availXp - req0,
      levelsGained: 1,
      reachedCap: false,
      repairStepsUsed: 0,
      repairBoundExceeded: false,
      verified: true,
    };
  }

  // Exact direct path if total achievable span is strictly bounded (<= 500 levels)
  if (!options?.probeCumulativeOverride && cap - startLv <= EXACT_PET_XP_SPAN_LIMIT) {
    let lv = startLv;
    let rem = availXp;
    while (lv < cap) {
      const req = xpForPetLevelBigInt(lv);
      if (rem < req) break;
      rem -= req;
      lv += 1;
    }
    return {
      nextLevel: lv,
      nextXp: rem,
      levelsGained: lv - startLv,
      reachedCap: lv >= cap,
      repairStepsUsed: 0,
      repairBoundExceeded: false,
      verified: true,
    };
  }

  // Large-span O(log N) binary search via Euler-Maclaurin approximation + strictly bounded local exact boundary repair
  const startCum = getPetCumulativeXpBigInt(startLv);
  const targetTotal = startCum + availXp;
  const capCum = getPetCumulativeXpBigInt(cap);
  if (targetTotal >= capCum) {
    return {
      nextLevel: cap,
      nextXp: targetTotal - capCum,
      levelsGained: cap - startLv,
      reachedCap: true,
      repairStepsUsed: 0,
      repairBoundExceeded: false,
      verified: true,
    };
  }

  // Exponential probe from startLv guaranteeing lo <= target < hi (or lo === cap - 1), safe up to Number.MAX_SAFE_INTEGER
  const maxHalfStep = Math.floor(MAX_COMPUTABLE_PET_LEVEL / 2);
  let lo = startLv + 1;
  let step = 1;
  while (true) {
    const remainingToCap = cap - 1 - lo;
    if (remainingToCap <= 0) break;
    const clampedStep = step >= remainingToCap ? remainingToCap : step;
    const probe = lo + clampedStep;
    if (probeCum(probe) <= targetTotal) {
      lo = probe;
      if (clampedStep === remainingToCap) break;
      step = step <= maxHalfStep ? step * 2 : MAX_COMPUTABLE_PET_LEVEL;
    } else {
      break;
    }
  }
  let hi = step >= cap - 1 - lo ? cap - 1 : lo + step;

  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo + 1) / 2);
    if (probeCum(mid) <= targetTotal) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }

  let consumed =
    lo - startLv <= EXACT_PET_XP_SPAN_LIMIT
      ? xpBetweenPetLevelsBigInt(startLv, lo)
      : getPetCumulativeXpBigInt(lo) - startCum;

  let repairStepsUsed = 0;
  while (lo > startLv && availXp < consumed && repairStepsUsed < maxRepairSteps) {
    lo -= 1;
    consumed -= xpForPetLevelBigInt(lo);
    repairStepsUsed += 1;
  }
  let nextXp = availXp - consumed;
  let nextReq = xpForPetLevelBigInt(lo);
  while (lo < cap && nextXp >= nextReq && repairStepsUsed < maxRepairSteps) {
    nextXp -= nextReq;
    lo += 1;
    nextReq = xpForPetLevelBigInt(lo);
    repairStepsUsed += 1;
  }

  if (nextXp < 0n || (lo < cap && nextXp >= nextReq)) {
    recordPetXpAnomaly(
      'solvePetLevelUpBigInt',
      `start=${startLv}:cap=${cap}:lo=${lo}:avail=${availXp.toString(10)}:rem=${nextXp.toString(10)}`,
      'solver_repair_bound_exceeded',
      'solver_repair_bound_exceeded',
      String(maxRepairSteps)
    );
    // Safe fail-closed fallback: preserve starting level & full available XP (zero unverified jump, zero XP loss)
    return {
      nextLevel: startLv,
      nextXp: availXp,
      levelsGained: 0,
      reachedCap: false,
      repairStepsUsed,
      repairBoundExceeded: true,
      verified: false,
    };
  }

  return {
    nextLevel: lo,
    nextXp,
    levelsGained: Math.max(0, lo - startLv),
    reachedCap: lo >= cap,
    repairStepsUsed,
    repairBoundExceeded: false,
    verified: true,
  };
}

export interface PetXpProgressInfo {
  level: number;
  playerLevelCap: number;
  currentXp: bigint;
  cumulativeTotalXp: bigint;
  nextLevelRequiredXp: bigint;
  remainingToNextLevelXp: bigint;
  atPlayerCap: boolean;
  overflowXp: bigint;
  progressPercent: number;
  canCatchUp: boolean;
}

/**
 * Computes bounded BigInt progress & overflow metrics for UI without converting large BigInt directly to Number.
 */
export function getPetXpProgressBigInt(
  levelRaw: number,
  currentXpRaw: bigint,
  playerLevelCapRaw?: number
): PetXpProgressInfo {
  const level = sanitizeCurveLevelInput(levelRaw);
  const playerLevelCap =
    playerLevelCapRaw !== undefined ? sanitizeCurveLevelInput(playerLevelCapRaw) : level;
  const currentXp = typeof currentXpRaw === 'bigint' && currentXpRaw > 0n ? currentXpRaw : 0n;
  const nextLevelRequiredXp = xpForPetLevelBigInt(level);
  const cumulativeTotalXp = getPetCumulativeXpBigInt(level) + currentXp;
  const atPlayerCap = level >= playerLevelCap;
  const overflowXp = atPlayerCap
    ? currentXp
    : currentXp >= nextLevelRequiredXp
      ? currentXp - nextLevelRequiredXp
      : 0n;
  const remainingToNextLevelXp =
    currentXp >= nextLevelRequiredXp ? 0n : nextLevelRequiredXp - currentXp;

  let progressPercent = 0;
  if (nextLevelRequiredXp > 0n) {
    const bounded = currentXp >= nextLevelRequiredXp ? nextLevelRequiredXp : currentXp;
    const permille = (bounded * 10_000n) / nextLevelRequiredXp;
    progressPercent = Math.min(100, Math.max(0, Number(permille) / 100));
  }

  return {
    level,
    playerLevelCap,
    currentXp,
    cumulativeTotalXp,
    nextLevelRequiredXp,
    remainingToNextLevelXp,
    atPlayerCap,
    overflowXp,
    progressPercent,
    canCatchUp: !atPlayerCap && currentXp >= nextLevelRequiredXp,
  };
}

// =========================================================================
// Stage 18.3-B-3-4: Unified Pet XP Reward Resolution Entry Point (O(1))
// =========================================================================

export type PetXpRewardRuleType =
  | 'special_monster_pet_xp'
  | 'default_half_player_xp'
  | 'invalid_zero'
  | 'overflow_rejected';

export type PetXpRewardSourceType = 'bigint' | 'decimal_string' | 'number' | 'missing' | 'invalid';

export interface PetXpRewardResolution {
  perKillXp: bigint;
  ok: boolean;
  ruleType: PetXpRewardRuleType;
  sourceKind: 'monster_petXpReward' | 'player_xpReward';
  sourceDataType: PetXpRewardSourceType;
  rawRepresentation: string;
  precisionRisk: boolean;
  legacyPrecisionLost: boolean;
  precisionProvenance: PetXpPrecisionProvenance;
  overflowRejected: boolean;
  warning?: string;
}

const CANONICAL_DECIMAL_UINT_RE = /^\d+$/;

/**
 * Single authoritative O(1) pet XP reward resolver shared by online combat & offline settlement.
 * - Priority 1: valid monster.petXpReward (decimal integer string or BigInt, no float conversion)
 * - Priority 2: floor(playerXpReward / 2) computed in BigInt for BigInt/decimal-string/safe-integer Number
 *   (flags unsafe > MAX_SAFE_INTEGER Number provenance honestly and rejects > MAX_PET_XP_BIGINT fail-closed).
 */
export function resolvePetXpReward(
  monster: { id?: string; xpReward?: unknown; petXpReward?: unknown } | null | undefined,
  playerXpReward?: unknown,
  auditSink?: PetXpRewardResolution[]
): PetXpRewardResolution {
  const finish = (
    res: PetXpRewardResolution,
    anomalyStrategy?: PetXpMigrationStrategy
  ): PetXpRewardResolution => {
    if (auditSink) {
      auditSink.push(res);
    } else if (anomalyStrategy && res.warning) {
      recordPetXpAnomaly(
        monster?.id ? `resolvePetXpReward:${monster.id}` : 'resolvePetXpReward',
        res.rawRepresentation,
        anomalyStrategy,
        res.warning,
        res.overflowRejected ? MAX_PET_XP_BIGINT.toString(10) : undefined
      );
    }
    return res;
  };

  // Priority 1: Independent special petXpReward field on monster definition
  if (monster && monster.petXpReward !== undefined) {
    const rawSpecial = monster.petXpReward;
    if (typeof rawSpecial === 'bigint') {
      const rawStr = rawSpecial.toString(10);
      if (rawSpecial < 0n) {
        return finish(
          {
            perKillXp: 0n,
            ok: false,
            ruleType: 'invalid_zero',
            sourceKind: 'monster_petXpReward',
            sourceDataType: 'bigint',
            rawRepresentation: rawStr,
            precisionRisk: true,
            legacyPrecisionLost: false,
            precisionProvenance: 'sanitized_invalid',
            overflowRejected: false,
            warning: 'negative_special_pet_xp_reward',
          },
          'invalid_reset_zero'
        );
      }
      if (rawSpecial > MAX_PET_XP_BIGINT) {
        return finish(
          {
            perKillXp: 0n,
            ok: false,
            ruleType: 'overflow_rejected',
            sourceKind: 'monster_petXpReward',
            sourceDataType: 'bigint',
            rawRepresentation: rawStr,
            precisionRisk: true,
            legacyPrecisionLost: false,
            precisionProvenance: 'clamped_overflow',
            overflowRejected: true,
            warning: 'special_pet_xp_reward_exceeds_max_pet_xp',
          },
          'pet_xp_reward_overflow_rejected'
        );
      }
      return finish({
        perKillXp: rawSpecial,
        ok: true,
        ruleType: 'special_monster_pet_xp',
        sourceKind: 'monster_petXpReward',
        sourceDataType: 'bigint',
        rawRepresentation: rawStr,
        precisionRisk: false,
        legacyPrecisionLost: false,
        precisionProvenance: 'exact',
        overflowRejected: false,
      });
    }

    if (typeof rawSpecial === 'string') {
      const trimmed = rawSpecial.trim();
      if (!CANONICAL_DECIMAL_UINT_RE.test(trimmed)) {
        return finish(
          {
            perKillXp: 0n,
            ok: false,
            ruleType: 'invalid_zero',
            sourceKind: 'monster_petXpReward',
            sourceDataType: 'invalid',
            rawRepresentation: rawSpecial,
            precisionRisk: true,
            legacyPrecisionLost: false,
            precisionProvenance: 'sanitized_invalid',
            overflowRejected: false,
            warning: 'invalid_special_pet_xp_reward_string',
          },
          'invalid_reset_zero'
        );
      }
      if (trimmed.length > MAX_PET_XP_DECIMAL_DIGITS) {
        return finish(
          {
            perKillXp: 0n,
            ok: false,
            ruleType: 'overflow_rejected',
            sourceKind: 'monster_petXpReward',
            sourceDataType: 'decimal_string',
            rawRepresentation: `${trimmed.slice(0, 24)}...(len=${trimmed.length})`,
            precisionRisk: true,
            legacyPrecisionLost: false,
            precisionProvenance: 'clamped_overflow',
            overflowRejected: true,
            warning: 'special_pet_xp_reward_exceeds_max_pet_xp',
          },
          'pet_xp_reward_overflow_rejected'
        );
      }
      const parsed = BigInt(trimmed);
      if (parsed > MAX_PET_XP_BIGINT) {
        return finish(
          {
            perKillXp: 0n,
            ok: false,
            ruleType: 'overflow_rejected',
            sourceKind: 'monster_petXpReward',
            sourceDataType: 'decimal_string',
            rawRepresentation: trimmed,
            precisionRisk: true,
            legacyPrecisionLost: false,
            precisionProvenance: 'clamped_overflow',
            overflowRejected: true,
            warning: 'special_pet_xp_reward_exceeds_max_pet_xp',
          },
          'pet_xp_reward_overflow_rejected'
        );
      }
      return finish({
        perKillXp: parsed,
        ok: true,
        ruleType: 'special_monster_pet_xp',
        sourceKind: 'monster_petXpReward',
        sourceDataType: 'decimal_string',
        rawRepresentation: trimmed,
        precisionRisk: false,
        legacyPrecisionLost: false,
        precisionProvenance: 'exact',
        overflowRejected: false,
      });
    }

    return finish(
      {
        perKillXp: 0n,
        ok: false,
        ruleType: 'invalid_zero',
        sourceKind: 'monster_petXpReward',
        sourceDataType: 'invalid',
        rawRepresentation: String(rawSpecial),
        precisionRisk: true,
        legacyPrecisionLost: false,
        precisionProvenance: 'sanitized_invalid',
        overflowRejected: false,
        warning: `invalid_special_pet_xp_reward_type_${typeof rawSpecial}`,
      },
      'invalid_reset_zero'
    );
  }

  // Priority 2: Default 50% rule = floor(playerXpReward / 2) in BigInt
  const rawPlayer = playerXpReward !== undefined ? playerXpReward : monster?.xpReward;
  if (rawPlayer === undefined || rawPlayer === null) {
    return finish(
      {
        perKillXp: 0n,
        ok: false,
        ruleType: 'invalid_zero',
        sourceKind: 'player_xpReward',
        sourceDataType: 'missing',
        rawRepresentation: String(rawPlayer),
        precisionRisk: false,
        legacyPrecisionLost: false,
        precisionProvenance: 'sanitized_invalid',
        overflowRejected: false,
        warning: 'missing_player_xp_reward',
      },
      'missing_default_zero'
    );
  }

  if (typeof rawPlayer === 'bigint') {
    const rawStr = rawPlayer.toString(10);
    if (rawPlayer < 0n) {
      return finish(
        {
          perKillXp: 0n,
          ok: false,
          ruleType: 'invalid_zero',
          sourceKind: 'player_xpReward',
          sourceDataType: 'bigint',
          rawRepresentation: rawStr,
          precisionRisk: true,
          legacyPrecisionLost: false,
          precisionProvenance: 'sanitized_invalid',
          overflowRejected: false,
          warning: 'negative_player_xp_reward',
        },
        'invalid_reset_zero'
      );
    }
    const halved = rawPlayer / 2n;
    if (halved > MAX_PET_XP_BIGINT) {
      return finish(
        {
          perKillXp: 0n,
          ok: false,
          ruleType: 'overflow_rejected',
          sourceKind: 'player_xpReward',
          sourceDataType: 'bigint',
          rawRepresentation: rawStr,
          precisionRisk: true,
          legacyPrecisionLost: false,
          precisionProvenance: 'clamped_overflow',
          overflowRejected: true,
          warning: 'player_xp_reward_half_exceeds_max_pet_xp',
        },
        'pet_xp_reward_overflow_rejected'
      );
    }
    return finish({
      perKillXp: halved,
      ok: true,
      ruleType: 'default_half_player_xp',
      sourceKind: 'player_xpReward',
      sourceDataType: 'bigint',
      rawRepresentation: rawStr,
      precisionRisk: false,
      legacyPrecisionLost: false,
      precisionProvenance: 'exact',
      overflowRejected: false,
    });
  }

  if (typeof rawPlayer === 'string') {
    const trimmed = rawPlayer.trim();
    if (!CANONICAL_DECIMAL_UINT_RE.test(trimmed)) {
      return finish(
        {
          perKillXp: 0n,
          ok: false,
          ruleType: 'invalid_zero',
          sourceKind: 'player_xpReward',
          sourceDataType: 'invalid',
          rawRepresentation: rawPlayer,
          precisionRisk: true,
          legacyPrecisionLost: false,
          precisionProvenance: 'sanitized_invalid',
          overflowRejected: false,
          warning: 'invalid_player_xp_reward_string',
        },
        'invalid_reset_zero'
      );
    }
    if (trimmed.length > MAX_PET_XP_DECIMAL_DIGITS) {
      return finish(
        {
          perKillXp: 0n,
          ok: false,
          ruleType: 'overflow_rejected',
          sourceKind: 'player_xpReward',
          sourceDataType: 'decimal_string',
          rawRepresentation: `${trimmed.slice(0, 24)}...(len=${trimmed.length})`,
          precisionRisk: true,
          legacyPrecisionLost: false,
          precisionProvenance: 'clamped_overflow',
          overflowRejected: true,
          warning: 'player_xp_reward_half_exceeds_max_pet_xp',
        },
        'pet_xp_reward_overflow_rejected'
      );
    }
    const parsed = BigInt(trimmed);
    const halved = parsed / 2n;
    if (halved > MAX_PET_XP_BIGINT) {
      return finish(
        {
          perKillXp: 0n,
          ok: false,
          ruleType: 'overflow_rejected',
          sourceKind: 'player_xpReward',
          sourceDataType: 'decimal_string',
          rawRepresentation: trimmed,
          precisionRisk: true,
          legacyPrecisionLost: false,
          precisionProvenance: 'clamped_overflow',
          overflowRejected: true,
          warning: 'player_xp_reward_half_exceeds_max_pet_xp',
        },
        'pet_xp_reward_overflow_rejected'
      );
    }
    return finish({
      perKillXp: halved,
      ok: true,
      ruleType: 'default_half_player_xp',
      sourceKind: 'player_xpReward',
      sourceDataType: 'decimal_string',
      rawRepresentation: trimmed,
      precisionRisk: false,
      legacyPrecisionLost: false,
      precisionProvenance: 'exact',
      overflowRejected: false,
    });
  }

  if (typeof rawPlayer === 'number') {
    const rawStr = String(rawPlayer);
    if (!Number.isFinite(rawPlayer) || rawPlayer < 0) {
      return finish(
        {
          perKillXp: 0n,
          ok: false,
          ruleType: 'invalid_zero',
          sourceKind: 'player_xpReward',
          sourceDataType: 'number',
          rawRepresentation: rawStr,
          precisionRisk: true,
          legacyPrecisionLost: false,
          precisionProvenance: 'sanitized_invalid',
          overflowRejected: false,
          warning: 'invalid_or_negative_player_xp_number',
        },
        'invalid_reset_zero'
      );
    }
    if (rawPlayer === 0) {
      return finish({
        perKillXp: 0n,
        ok: true,
        ruleType: 'default_half_player_xp',
        sourceKind: 'player_xpReward',
        sourceDataType: 'number',
        rawRepresentation: '0',
        precisionRisk: false,
        legacyPrecisionLost: false,
        precisionProvenance: 'exact',
        overflowRejected: false,
      });
    }
    if (!Number.isInteger(rawPlayer)) {
      const floored = Math.floor(rawPlayer);
      if (floored > MAX_PET_XP_FLOAT_UPPER) {
        return finish(
          {
            perKillXp: 0n,
            ok: false,
            ruleType: 'overflow_rejected',
            sourceKind: 'player_xpReward',
            sourceDataType: 'number',
            rawRepresentation: rawStr,
            precisionRisk: true,
            legacyPrecisionLost: true,
            precisionProvenance: 'clamped_overflow',
            overflowRejected: true,
            warning: 'player_xp_reward_half_exceeds_max_pet_xp',
          },
          'pet_xp_reward_overflow_rejected'
        );
      }
      const halved = BigInt(floored) / 2n;
      if (halved > MAX_PET_XP_BIGINT) {
        return finish(
          {
            perKillXp: 0n,
            ok: false,
            ruleType: 'overflow_rejected',
            sourceKind: 'player_xpReward',
            sourceDataType: 'number',
            rawRepresentation: rawStr,
            precisionRisk: true,
            legacyPrecisionLost: true,
            precisionProvenance: 'clamped_overflow',
            overflowRejected: true,
            warning: 'player_xp_reward_half_exceeds_max_pet_xp',
          },
          'pet_xp_reward_overflow_rejected'
        );
      }
      const legacyLost = floored > Number.MAX_SAFE_INTEGER;
      return finish(
        {
          perKillXp: halved,
          ok: true,
          ruleType: 'default_half_player_xp',
          sourceKind: 'player_xpReward',
          sourceDataType: 'number',
          rawRepresentation: rawStr,
          precisionRisk: true,
          legacyPrecisionLost: legacyLost,
          precisionProvenance: legacyLost ? 'confirmed_number_precision_lost' : 'fractional_truncated',
          overflowRejected: false,
          warning: legacyLost
            ? 'fractional_player_xp_floored_and_unsafe_precision_lost'
            : 'fractional_player_xp_floored',
        },
        'fractional_number_floored'
      );
    }
    if (rawPlayer <= Number.MAX_SAFE_INTEGER) {
      return finish({
        perKillXp: BigInt(rawPlayer) / 2n,
        ok: true,
        ruleType: 'default_half_player_xp',
        sourceKind: 'player_xpReward',
        sourceDataType: 'number',
        rawRepresentation: rawStr,
        precisionRisk: false,
        legacyPrecisionLost: false,
        precisionProvenance: 'exact',
        overflowRejected: false,
      });
    }
    if (rawPlayer > MAX_PET_XP_FLOAT_UPPER * 2) {
      return finish(
        {
          perKillXp: 0n,
          ok: false,
          ruleType: 'overflow_rejected',
          sourceKind: 'player_xpReward',
          sourceDataType: 'number',
          rawRepresentation: rawStr,
          precisionRisk: true,
          legacyPrecisionLost: true,
          precisionProvenance: 'clamped_overflow',
          overflowRejected: true,
          warning: 'player_xp_reward_half_exceeds_max_pet_xp',
        },
        'pet_xp_reward_overflow_rejected'
      );
    }
    const halved = BigInt(Math.floor(rawPlayer)) / 2n;
    if (halved > MAX_PET_XP_BIGINT) {
      return finish(
        {
          perKillXp: 0n,
          ok: false,
          ruleType: 'overflow_rejected',
          sourceKind: 'player_xpReward',
          sourceDataType: 'number',
          rawRepresentation: rawStr,
          precisionRisk: true,
          legacyPrecisionLost: true,
          precisionProvenance: 'clamped_overflow',
          overflowRejected: true,
          warning: 'player_xp_reward_half_exceeds_max_pet_xp',
        },
        'pet_xp_reward_overflow_rejected'
      );
    }
    return finish(
      {
        perKillXp: halved,
        ok: true,
        ruleType: 'default_half_player_xp',
        sourceKind: 'player_xpReward',
        sourceDataType: 'number',
        rawRepresentation: rawStr,
        precisionRisk: true,
        legacyPrecisionLost: true,
        precisionProvenance: 'confirmed_number_precision_lost',
        overflowRejected: false,
        warning: 'upstream_player_xp_exceeds_safe_integer',
      },
      'unsafe_number_legacy_precision_lost'
    );
  }

  return finish(
    {
      perKillXp: 0n,
      ok: false,
      ruleType: 'invalid_zero',
      sourceKind: 'player_xpReward',
      sourceDataType: 'invalid',
      rawRepresentation: String(rawPlayer),
      precisionRisk: true,
      legacyPrecisionLost: false,
      precisionProvenance: 'sanitized_invalid',
      overflowRejected: false,
      warning: `invalid_player_xp_type_${typeof rawPlayer}`,
    },
    'invalid_reset_zero'
  );
}

