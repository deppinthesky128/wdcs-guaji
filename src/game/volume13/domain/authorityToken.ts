/**
 * WP-00 (F01) + IMPL-1-R1 WP-01:
 * Internal unforgeable domain authorization seal AND isolated test fixture seal.
 * Production domain services mint domain seals using a module-private Symbol so UI,
 * imported save payloads, or ordinary external callers cannot forge high-privilege
 * transaction authorizations.
 * Test fixtures MUST use a Symbol-sealed V13TestFixtureSeal — plain boolean fields
 * (e.g. isTestFixtureContext: true or { isContractFixture: true }) are NEVER accepted
 * as authorization in production paths.
 */

const V13_DOMAIN_SEAL_SYMBOL = Symbol('V13_INTERNAL_DOMAIN_AUTH_SEAL');
const V13_TEST_FIXTURE_SEAL_SYMBOL = Symbol('V13_ISOLATED_TEST_FIXTURE_SEAL');

export type V13DomainServiceId =
  | 'entryService'
  | 'realmService'
  | 'daoExpService'
  | 'permissionService'
  | 'proofAndFruitService'
  | 'economyService'
  | 'settlementService'
  | 'completionAuthority'
  | 'explorationService'
  | 'ch2Engine'
  | 'worldStateService'
  | 'causalService'
  | 'daoService'
  | 'fusionService'
  | 'authorityService'
  | 'buildService'
  | 'automationService'
  | 'ch1Engine'
  | 'ch3Engine'
  | 'ch4Engine'
  | 'ch5Engine'
  | 'ch6Engine'
  | 'ch7Engine'
  | 'ch8Engine'
  | 'ch9HiddenEngine';

export interface V13DomainAuthSeal {
  readonly [V13_DOMAIN_SEAL_SYMBOL]: true;
  readonly service: V13DomainServiceId;
  readonly eventType: string;
  readonly isTestFixtureContext: boolean;
}

export interface V13TestFixtureSeal {
  readonly [V13_TEST_FIXTURE_SEAL_SYMBOL]: true;
  readonly suiteId: string;
  readonly reason: string;
  readonly fb01VerifiedFirstClear?: boolean;
}

export function mintV13DomainAuthSeal(
  service: V13DomainServiceId,
  eventType: string,
  isTestFixtureContext = false
): V13DomainAuthSeal {
  return Object.freeze({
    [V13_DOMAIN_SEAL_SYMBOL]: true as const,
    service,
    eventType,
    isTestFixtureContext,
  });
}

export function isValidV13DomainAuthSeal(seal: unknown): seal is V13DomainAuthSeal {
  return (
    typeof seal === 'object' &&
    seal !== null &&
    (seal as Record<symbol, unknown>)[V13_DOMAIN_SEAL_SYMBOL] === true &&
    typeof (seal as V13DomainAuthSeal).service === 'string' &&
    typeof (seal as V13DomainAuthSeal).eventType === 'string'
  );
}

/**
 * Isolated test-only contract seal. Cannot be deserialized from JSON or forged via
 * plain boolean flags on request objects.
 */
export function mintV13TestFixtureSeal(
  suiteId: string,
  reason: string,
  options?: { fb01VerifiedFirstClear?: boolean }
): V13TestFixtureSeal {
  return Object.freeze({
    [V13_TEST_FIXTURE_SEAL_SYMBOL]: true as const,
    suiteId,
    reason,
    fb01VerifiedFirstClear: options?.fb01VerifiedFirstClear === true,
  });
}

export function isValidV13TestFixtureSeal(seal: unknown): seal is V13TestFixtureSeal {
  return (
    typeof seal === 'object' &&
    seal !== null &&
    (seal as Record<symbol, unknown>)[V13_TEST_FIXTURE_SEAL_SYMBOL] === true &&
    typeof (seal as V13TestFixtureSeal).suiteId === 'string' &&
    (seal as V13TestFixtureSeal).suiteId.length > 0 &&
    typeof (seal as V13TestFixtureSeal).reason === 'string' &&
    (seal as V13TestFixtureSeal).reason.length > 0
  );
}

const V13_COMPLETION_ISSUER_SYMBOL: unique symbol = Symbol('V13_COMPLETION_ISSUER_SEAL');

export interface V13CompletionIssuerSeal {
  readonly [V13_COMPLETION_ISSUER_SYMBOL]: true;
  readonly sourceSystem: string;
  readonly issuedAt: number;
}

/**
 * WP-00 (D13): Mints a non-forgeable Symbol-sealed issuer token for genuine domain engines.
 * Ordinary callers cannot forge this token with plain JSON objects.
 */
export function mintV13CompletionIssuerSeal(sourceSystem: string): V13CompletionIssuerSeal {
  return Object.freeze({
    [V13_COMPLETION_ISSUER_SYMBOL]: true as const,
    sourceSystem,
    issuedAt: Date.now(),
  });
}

export function isValidV13CompletionIssuerSeal(
  seal: unknown
): seal is V13CompletionIssuerSeal {
  return (
    typeof seal === 'object' &&
    seal !== null &&
    (seal as Record<symbol, unknown>)[V13_COMPLETION_ISSUER_SYMBOL] === true
  );
}
