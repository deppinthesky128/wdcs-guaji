/**
 * WP-00 (F01): Internal unforgeable domain authorization seal.
 * Production domain services mint seals using a module-private Symbol so UI,
 * imported save payloads, or ordinary external callers cannot forge high-privilege
 * transaction authorizations or enable test-only fixture bypasses.
 */

const V13_DOMAIN_SEAL_SYMBOL = Symbol('V13_INTERNAL_DOMAIN_AUTH_SEAL');

export type V13DomainServiceId =
  | 'entryService'
  | 'realmService'
  | 'daoExpService'
  | 'permissionService'
  | 'proofAndFruitService'
  | 'economyService'
  | 'settlementService';

export interface V13DomainAuthSeal {
  readonly [V13_DOMAIN_SEAL_SYMBOL]: true;
  readonly service: V13DomainServiceId;
  readonly eventType: string;
  readonly isTestFixtureContext: boolean;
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
