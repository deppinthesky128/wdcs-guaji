export * from './types';
export * from './registry';
export * from './state/defaultState';
export * from './validation/validator';
export * from './migration/migrator';
export * from './transactions/claimLedger';
export * from './transactions/txEngine';
export * from './adapters/backupAndImport';
export * from './adapters/productionPersistence';
export * from './domain/realmConfig';
export * from './domain/entryService';
export * from './domain/panelService';
export * from './domain/daoExpService';
export * from './domain/realmService';
export * from './domain/permissionService';
export * from './domain/proofAndFruitService';
export * from './domain/economyService';
export * from './domain/settlementService';
export * from './domain/completionAuthority';
export * from './domain/growthEventAuthority';
export { mintV13TestFixtureSeal, isValidV13TestFixtureSeal, type V13TestFixtureSeal } from './domain/authorityToken';

export * from './domain/exploration/mapRegistry';
export * from './domain/exploration/explorationService';
export * from './domain/worldState/worldStateConfig';
export * from './domain/worldState/worldStateService';
export * from './domain/automation/automationService';
export * from './domain/causal/causalRegistry';
export * from './domain/causal/causalService';
export * from './domain/dao/daoRegistry';
export * from './domain/dao/daoService';
export * from './domain/dao/daoTrialService';
export * from './domain/fusion/fusionRegistry';
export * from './domain/fusion/fusionService';
export * from './domain/loadout/buildPresets';
export * from './domain/loadout/buildService';
export * from './domain/authority/authorityRegistry';
export * from './domain/authority/authorityService';
export * from './domain/authority/combatContract';
export * from './domain/economyScopeLedger';

export * from './combat/domainHook';
export * from './combat/types';
export * from './combat/damageEngine';
export * from './combat/daoCombat';
export * from './combat/fusionCombat';
export * from './combat/authorityCombat';
export * from './combat/buildCombat';
export * from './combat/hostCombatAdapter';
export * from './combat/data/frozenCombatData';
export * from './combat/monsterRegistry';
export * from './combat/bossEngine';
export * from './combat/fb01Engine';
export * from './combat/equipmentService';
export * from './combat/techniqueSkillService';
export * from './combat/legacyAscensionContract';
export * from './combat/rewardService';

// Stage XIII-IMPL-4: True Self Trials, 13 Legacy Steles, 3 Transcend Domains, 10 Legacy Ascension, 6 Reconstructed Worlds, 3 Endings & XIII-32 Hub
export * from './domain/trueSelf/trueSelfRegistry';
export * from './domain/trueSelf/trueSelfService';
export * from './domain/legacy/steleRegistry';
export * from './domain/legacy/steleService';
export * from './domain/legacy/legacyAscensionService';
export * from './domain/transcendDomain/domainRegistry';
export * from './domain/transcendDomain/domainService';
export * from './domain/worldReconstruction/worldRegistry';
export * from './domain/worldReconstruction/originReserveService';
export * from './domain/worldReconstruction/economicMigrationService';
export * from './domain/worldReconstruction/worldSettlementService';
export * from './domain/worldReconstruction/worldService';
export * from './domain/endings/endingRegistry';
export * from './domain/endings/endingService';

// Stage XIII-IMPL-5: Host Integration Bridge, Automation, Dual-Track Offline, Save Coordinator & Content Contract
export * from './host';

// Stage XIII-CONTENT-01: Acyclic Dependency Graph & Chapter 1「高原余烬」Full Content
export * from './domain/v13ProgressionDependencyGraph';
export * from './content/ch1';

// Stage XIII-CONTENT-02: Chapter 2「万古岁月」Full Content
export * from './content/ch2';

// Stage XIII-CONTENT-03: Chapter 3「诸世因果」Full Content
export * from './content/ch3';

// Stage XIII-CONTENT-04: Chapter 4「大道尽头」Full Content
export * from './content/ch4';

// Stage XIII-CONTENT-05: Chapter 5「诸世之外」Full Content
export * from './content/ch5';

// Stage XIII-CONTENT-06: Chapter 6「真我唯一」Full Content
export * from './content/ch6';

// Stage XIII-CONTENT-07: Chapter 7「原初之地」Full Content
export * from './content/ch7';

// Stage XIII-CONTENT-08: Chapter 8「超脱诸世」Full Official Mainline Content
export * from './content/ch8';

// Stage XIII-CONTENT-08-R1: Strict Global Acceptance Aggregator
export * from './validation/v13Content08R1AcceptanceAggregator';

// Stage XIII-CONTENT-09: Eight Independent Hidden Maps (XIII-H01..H08) & Strict Acceptance Aggregator
export * from './content/ch9';
export * from './validation/v13Content09AcceptanceAggregator';

// Stage XIII-CONTENT-10: Six Reconstructed Worlds, Continuous Economy & Eternal Longevity
export * from './content/ch10';
export * from './validation/v13Content10AcceptanceAggregator';

// Stage XIII-FINAL-00: Raw-Evidence Fail-Closed Acceptance Aggregator & 115 Negative Controls
export * from './validation/v13Final00AcceptanceAggregator';
export * from './validation/v13Final00R1RawArtifactAuditor';

// Stage XIII-ECONOMY-RECONCILIATION-01-R1: Formal Economic Authority-02 Registry, Atomic 9-Resource Payment & Migration
export * from './economy/authority02FrozenRegistry';
export * from './economy/atomicPaymentService';
export * from './migration/economyAuthority02Migrator';
