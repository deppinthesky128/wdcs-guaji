import type { PetInstance, PetXpMigrationRecord, PetXpMigrationStrategy } from '../types';

export const CURRENT_PET_XP_FORMAT_VERSION = 1;
export const MAX_PET_XP_DECIMAL_DIGITS = 80;
export const MAX_PET_XP_BIGINT = 10n ** 60n;
const MAX_SAFE_INT_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const MAX_PET_XP_FLOAT_UPPER = 1e60;

export interface PetXpDeserializationResult {
  xp: bigint;
  ok: boolean;
  sourceType: 'bigint' | 'number' | 'string' | 'undefined' | 'null' | 'other';
  rawRepresentation: string;
  exceedsSafeInteger: boolean;
  precisionRisk: boolean;
  legacyPrecisionLost: boolean;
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
  warning?: string;
}

export interface PetXpAnomalyEntry {
  timestamp: number;
  context: string;
  rawRepresentation: string;
  strategy: PetXpMigrationStrategy;
  warning: string;
}

const MAX_ANOMALY_LOG_ENTRIES = 200;
const petXpAnomalyLog: PetXpAnomalyEntry[] = [];

function recordPetXpAnomaly(
  context: string,
  rawRepresentation: string,
  strategy: PetXpMigrationStrategy,
  warning: string
): void {
  petXpAnomalyLog.push({
    timestamp: Date.now(),
    context,
    rawRepresentation,
    strategy,
    warning,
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

function parseScientificIntegerString(trimmed: string): {
  xp: bigint;
  clamped: boolean;
  ok: boolean;
} {
  const match = trimmed.match(/^(\d+)(?:\.(\d+))?[eE]\+?(\d+)$/);
  if (!match) return { xp: 0n, clamped: false, ok: false };
  const intPart = match[1];
  const fracPart = match[2] ?? '';
  const exp = Number(match[3]);
  if (!Number.isSafeInteger(exp) || exp < 0) {
    return { xp: 0n, clamped: false, ok: false };
  }
  const integerDigitsCount = intPart.length + exp;
  if (integerDigitsCount > MAX_PET_XP_DECIMAL_DIGITS || exp > 60) {
    return { xp: MAX_PET_XP_BIGINT, clamped: true, ok: false };
  }
  const digits = intPart + fracPart;
  const shift = exp - fracPart.length;
  const decimalStr =
    shift >= 0
      ? digits + '0'.repeat(shift)
      : digits.slice(0, Math.max(0, digits.length + shift)) || '0';
  const parsed = BigInt(decimalStr);
  if (parsed > MAX_PET_XP_BIGINT) {
    return { xp: MAX_PET_XP_BIGINT, clamped: true, ok: true };
  }
  return { xp: parsed, clamped: false, ok: true };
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
        migrated: true,
        strategy: 'invalid_reset_zero',
        normalizedDecimal: '0',
        warning: 'negative_bigint_reset_zero',
      };
    }
    if (value > MAX_PET_XP_BIGINT) {
      return {
        xp: MAX_PET_XP_BIGINT,
        ok: false,
        sourceType: 'bigint',
        rawRepresentation: `${value.toString(10).slice(0, 32)}...`,
        exceedsSafeInteger: true,
        precisionRisk: true,
        legacyPrecisionLost: false,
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
        migrated: false,
        strategy: 'decimal_string',
        normalizedDecimal: parsed.toString(10),
      };
    }

    const sci = parseScientificIntegerString(trimmed);
    if (sci.ok) {
      return {
        xp: sci.xp,
        ok: true,
        sourceType: 'string',
        rawRepresentation: trimmed,
        exceedsSafeInteger: sci.xp > MAX_SAFE_INT_BIGINT,
        precisionRisk: true,
        legacyPrecisionLost: sci.xp > MAX_SAFE_INT_BIGINT,
        migrated: true,
        strategy: sci.clamped ? 'clamped_overflow' : 'scientific_string_migration',
        normalizedDecimal: sci.xp.toString(10),
        warning:
          sci.clamped
            ? 'scientific_string_exceeds_max_clamped'
            : sci.xp > MAX_SAFE_INT_BIGINT
              ? 'legacy_precision_lost'
              : 'scientific_string_migrated',
      };
    }
    if (sci.clamped) {
      return {
        xp: MAX_PET_XP_BIGINT,
        ok: false,
        sourceType: 'string',
        rawRepresentation: trimmed,
        exceedsSafeInteger: true,
        precisionRisk: true,
        legacyPrecisionLost: true,
        migrated: true,
        strategy: 'clamped_overflow',
        normalizedDecimal: MAX_PET_XP_BIGINT.toString(10),
        warning: 'scientific_string_exceeds_max_clamped',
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
        migrated: true,
        strategy: 'fractional_number_floored',
        normalizedDecimal: floored.toString(10),
        warning: 'legacy_fractional_number_floored',
      };
    }
    // Finite IEEE-754 float > MAX_SAFE_INTEGER: already lost low bits in Number representation.
    // Every finite float > 2^53 is an exact mathematical integer; extract its exact representable value deterministically.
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
  if (auditSink) {
    auditSink.push(detail);
  } else if (detail.warning) {
    recordPetXpAnomaly('serializePetXp', detail.rawRepresentation, detail.strategy, detail.warning);
  }
  return detail.normalizedDecimal;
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
      warning,
    };
  }
  if (xp > MAX_PET_XP_BIGINT) {
    const warning = 'xp_clamped_to_max_bigint';
    recordPetXpAnomaly('setPetXpBigInt', xp.toString(10), 'clamped_overflow', warning);
    pet.xp = MAX_PET_XP_BIGINT;
    return {
      previousXp,
      nextXp: MAX_PET_XP_BIGINT,
      deltaApplied: MAX_PET_XP_BIGINT - previousXp,
      clamped: true,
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
  warning?: string;
} {
  if (typeof delta === 'bigint') {
    if (delta < 0n) {
      const warning = 'negative_delta_ignored';
      recordPetXpAnomaly(context, `${delta.toString(10)}n`, 'invalid_reset_zero', warning);
      return { amount: 0n, warning };
    }
    return { amount: delta };
  }
  if (typeof delta !== 'number' || !Number.isFinite(delta) || delta <= 0) {
    if (typeof delta !== 'number' || !Number.isFinite(delta) || delta < 0) {
      const warning = 'invalid_number_delta_ignored';
      recordPetXpAnomaly(context, String(delta), 'invalid_reset_zero', warning);
      return { amount: 0n, warning };
    }
    return { amount: 0n };
  }
  if (delta >= MAX_PET_XP_FLOAT_UPPER) {
    return { amount: MAX_PET_XP_BIGINT, warning: 'delta_clamped_to_max_bigint' };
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
      warning: parsedDelta.warning,
    };
  }
  const rawNext = prev + parsedDelta.amount;
  const setRes = setPetXpBigInt(pet, rawNext, auditSink);
  return {
    previousXp: prev,
    nextXp: setRes.nextXp,
    deltaApplied: setRes.nextXp - prev,
    clamped: setRes.clamped || Boolean(parsedDelta.warning),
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
