// Stage XII-CONTENT-06-IMPL-0 (WP-02): Browser-safe, Node-fs-free, network-free
// typed read layer over the 40 formal frozen configs (v12.c06.frozen.1.0.0).
// Strictly read-only: reading frozen config NEVER implies gameplay is wired or open.

import frozen01Global from '../../../docs/design/volume12/content06/frozen/01-content06-global-authority.json';
import frozen05Maps from '../../../docs/design/volume12/content06/frozen/05-endgame-map-registry.json';
import frozen10Dag from '../../../docs/design/volume12/content06/frozen/10-map-and-authority-dependency-graph.json';
import frozen11Cert from '../../../docs/design/volume12/content06/frozen/11-purification-zone-certification-config.json';
import frozen18Rewards from '../../../docs/design/volume12/content06/frozen/18-unified-reward-source-registry.json';
import frozen19Budget from '../../../docs/design/volume12/content06/frozen/19-once-and-repeat-reward-budget.json';
import frozen20Materials from '../../../docs/design/volume12/content06/frozen/20-material-registry.json';
import frozen22Pills from '../../../docs/design/volume12/content06/frozen/22-beyond-pill-cap-and-cost-config.json';
import frozen23CoffinStats from '../../../docs/design/volume12/content06/frozen/23-copper-coffin-tier-stat-config.json';
import frozen24CoffinGates from '../../../docs/design/volume12/content06/frozen/24-copper-coffin-tier-gate-config.json';
import frozen27CoffinRespawn from '../../../docs/design/volume12/content06/frozen/27-copper-coffin-reward-and-respawn-config.json';
import frozen28Gear from '../../../docs/design/volume12/content06/frozen/28-terminal-equipment-stat-config.json';
import frozen32Migration from '../../../docs/design/volume12/content06/frozen/32-legacy-equipment-and-pill-migration.json';
import frozen33Achievements from '../../../docs/design/volume12/content06/frozen/33-achievement-and-memorial-config.json';
import frozen35SaveAuth from '../../../docs/design/volume12/content06/frozen/35-save-and-settlement-authority-config.json';
import frozen37IdRecon from '../../../docs/design/volume12/content06/frozen/37-production-id-reconciliation.json';
import frozen40Validation from '../../../docs/design/volume12/content06/frozen/40-frozen-config-validation-report.json';

import type {
  Volume12C06BeyondPillId,
  Volume12C06ConfigVersion,
  Volume12C06CopperCoffinTier,
  Volume12C06MapCode,
  Volume12C06MapId,
  Volume12C06PurificationZoneId,
} from '../types';

export const V12_C06_FROZEN_CONFIG_VERSION: Volume12C06ConfigVersion = 'v12.c06.frozen.1.0.0';
export const V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID = 'special_boss_copper_coffin_lord' as const;
export const V12_C06_LEGACY_COPPER_COFFIN_MAP_ID = 'endgame_beyond_jidao_domain' as const;

export const V12_C06_MAP_IDS: readonly Volume12C06MapId[] = Object.freeze([
  'map_v12_c06_ex01_ember_plains',
  'map_v12_c06_ex02_ruined_realms_sea',
  'map_v12_c06_ex03_primordial_abyss',
  'map_v12_c06_ex04_myriad_annihilation_sky',
  'map_v12_c06_ex05_wan_dao_origin_hall',
  'map_v12_c06_ex06_past_burial_river',
  'map_v12_c06_ex07_present_heavens_silence',
  'map_v12_c06_ex08_future_originless_shore',
  'map_v12_c06_exb01_copper_coffin_arena',
]);

export const V12_C06_PURIFICATION_ZONE_IDS: readonly Volume12C06PurificationZoneId[] = Object.freeze([
  'EX-01',
  'EX-02',
  'EX-03',
  'EX-04',
]);

export const V12_C06_COPPER_COFFIN_TIERS: readonly Volume12C06CopperCoffinTier[] = Object.freeze([
  1, 2, 3, 4,
]);

export const V12_C06_BEYOND_PILL_IDS: readonly Volume12C06BeyondPillId[] = Object.freeze([
  'pill_beyond_atk',
  'pill_beyond_def',
  'pill_beyond_hp',
  'pill_beyond_qi',
  'pill_beyond_critdmg',
  'pill_beyond_hit',
  'pill_beyond_dodge',
]);

export const V12_C06_LEGACY_BASE_ACHIEVEMENT_IDS: readonly string[] = Object.freeze(
  (frozen33Achievements.legacyV12BaseAchievementBackfill.details.historicalAchievements ?? []).map(
    (entry) => entry.achievementId
  )
);

export const V12_C06_MAP_ID_SET: ReadonlySet<string> = new Set<string>(V12_C06_MAP_IDS);
export const V12_C06_PURIFICATION_ZONE_SET: ReadonlySet<string> = new Set<string>(
  V12_C06_PURIFICATION_ZONE_IDS
);
export const V12_C06_BEYOND_PILL_ID_SET: ReadonlySet<string> = new Set<string>(
  V12_C06_BEYOND_PILL_IDS
);
export const V12_C06_LEGACY_BASE_ACHIEVEMENT_ID_SET: ReadonlySet<string> = new Set<string>(
  V12_C06_LEGACY_BASE_ACHIEVEMENT_IDS
);

export interface V12C06FrozenMapDescriptor {
  code: Volume12C06MapCode;
  mapId: Volume12C06MapId;
  name: string;
  regionGroup: string;
  purificationTier: number | null;
  orderFlexible: boolean;
  entryPrerequisites: readonly string[];
}

export interface V12C06FrozenRewardRow {
  sourceId: string;
  category: string;
  frequency: 'once' | 'repeat';
  oneTimePoints: number;
  oneTimeUnits: number;
}

export interface V12C06FrozenCopperCoffinTierDescriptor {
  tier: Volume12C06CopperCoffinTier;
  hp: number;
  atk: number;
  def: number;
  attackSpeed: number;
  marks: number;
  firstClearPoints: number;
  repeatPoints: number;
  sharedRespawnSec: number;
}

export interface V12C06FrozenTerminalEquipmentDescriptor {
  id: string;
  slot: string;
  name: string;
  exchangeMarks: number;
  baseStats: {
    atk: number;
    def: number;
    maxHp: number;
  };
}

export interface V12C06FrozenManifestEntry {
  file: string;
  bytes: number;
  sha256: string;
}

const FROZEN_MAP_DESCRIPTORS: readonly V12C06FrozenMapDescriptor[] = Object.freeze(
  frozen05Maps.maps.map((m) =>
    Object.freeze({
      code: m.code as Volume12C06MapCode,
      mapId: m.candidateMapId as Volume12C06MapId,
      name: m.name,
      regionGroup: m.regionGroup,
      purificationTier: typeof m.purificationTier === 'number' ? m.purificationTier : null,
      orderFlexible: Boolean(m.orderFlexible),
      entryPrerequisites: Object.freeze([...m.entryPrerequisites]),
    })
  )
);

const FROZEN_REWARD_ROWS: readonly V12C06FrozenRewardRow[] = Object.freeze(
  frozen18Rewards.rows.map((r) =>
    Object.freeze({
      sourceId: r.sourceId,
      category: r.category,
      frequency: (r.repeatable ? 'repeat' : 'once') as 'once' | 'repeat',
      oneTimePoints: r.oneTimePoints,
      oneTimeUnits: r.oneTimeUnits,
    })
  )
);

export const V12_C06_ONCE_REWARD_SOURCE_ID_SET: ReadonlySet<string> = new Set<string>(
  FROZEN_REWARD_ROWS.filter((r) => r.frequency === 'once').map((r) => r.sourceId)
);

export const V12_C06_ALL_REWARD_SOURCE_ID_SET: ReadonlySet<string> = new Set<string>(
  FROZEN_REWARD_ROWS.map((r) => r.sourceId)
);

export const V12_C06_REPEAT_EXPLORE_FIRST_SOURCE_IDS: readonly string[] = Object.freeze(
  FROZEN_REWARD_ROWS.filter((r) => r.category === 'c06_explore_repeat_first').map((r) => r.sourceId)
);

const FROZEN_COFFIN_TIERS: readonly V12C06FrozenCopperCoffinTierDescriptor[] = Object.freeze(
  frozen23CoffinStats.tiers.map((t, idx) => {
    const rew = frozen27CoffinRespawn.tiers[idx];
    return Object.freeze({
      tier: t.tier as Volume12C06CopperCoffinTier,
      hp: t.hp,
      atk: t.atk,
      def: t.def,
      attackSpeed: t.attackSpeed,
      marks: rew.marks,
      firstClearPoints: rew.firstClearPoints,
      repeatPoints: rew.repeatPoints,
      sharedRespawnSec: rew.sharedRespawnSec,
    });
  })
);

const FROZEN_TERMINAL_GEAR: readonly V12C06FrozenTerminalEquipmentDescriptor[] = Object.freeze(
  frozen28Gear.pieces.map((p) =>
    Object.freeze({
      id: p.id,
      slot: p.slot,
      name: p.name,
      exchangeMarks: p.exchangeMarks,
      baseStats: Object.freeze({
        atk: p.baseStats.atk,
        def: p.baseStats.def,
        maxHp: p.baseStats.maxHp,
      }),
    })
  )
);

const FROZEN_PILL_CAPS: Readonly<Record<Volume12C06BeyondPillId, number>> = Object.freeze({
  pill_beyond_atk: frozen22Pills.caps.pill_beyond_atk,
  pill_beyond_def: frozen22Pills.caps.pill_beyond_def,
  pill_beyond_hp: frozen22Pills.caps.pill_beyond_hp,
  pill_beyond_qi: frozen22Pills.caps.pill_beyond_qi,
  pill_beyond_critdmg: frozen22Pills.caps.pill_beyond_critdmg,
  pill_beyond_hit: frozen22Pills.caps.pill_beyond_hit,
  pill_beyond_dodge: frozen22Pills.caps.pill_beyond_dodge,
});

export function getV12C06GlobalAuthority() {
  return Object.freeze({
    configVersion: frozen01Global.configVersion as Volume12C06ConfigVersion,
    stage: frozen01Global.stage,
    freezeStatus: frozen01Global.freezeStatus,
    scope: frozen01Global.scope,
    globalEntryPrerequisite: 'v12_true_ending_shatter_origin' as const,
  });
}

export function getV12C06MapRegistry() {
  return Object.freeze({
    totalC06Maps: frozen05Maps.totalC06Maps,
    legacyCompatMapId: frozen05Maps.legacyCompatMapId,
    maps: FROZEN_MAP_DESCRIPTORS,
  });
}

export function getV12C06AuthorityDependencyGraph() {
  return Object.freeze({
    dagVerification: Object.freeze({ ...frozen10Dag.dagVerification }),
    totalNodes: frozen10Dag.nodes.length,
  });
}

export function getV12C06PurificationZoneCertConfig() {
  return Object.freeze({
    separatedAuthorityFlags: Object.freeze([...frozen11Cert.separatedAuthorityFlags]),
    independentOfCopperCoffin: true,
    zones: V12_C06_PURIFICATION_ZONE_IDS,
  });
}

export function getV12C06UnifiedRewardRegistry() {
  return Object.freeze({
    finalTotalRows: frozen18Rewards.finalTotalRows,
    oneTimeRowCount: frozen18Rewards.oneTimeRowCount,
    repeatRowCount: frozen18Rewards.repeatRowCount,
    c06OneTimeTotalPoints: frozen19Budget.c06OneTimeTotalPoints,
    c06OneTimeTotalUnits: frozen19Budget.c06OneTimeTotalUnits,
    copperCoffinFirstClearPoints: frozen19Budget.copperCoffinFirstClearPoints,
    otherOneTimePoints: frozen19Budget.otherOneTimePoints,
    c05UntouchedBudgetPoints: frozen19Budget.c05UntouchedBudgetPoints,
    repeatExploreFirstSourceIds: V12_C06_REPEAT_EXPLORE_FIRST_SOURCE_IDS,
    rows: FROZEN_REWARD_ROWS,
  });
}

export function getV12C06MaterialRegistry() {
  return Object.freeze({
    newMaterialsCount: frozen20Materials.newMaterialsCount,
    newMaterialIds: Object.freeze([...frozen37IdRecon.classification.newMaterialIds]),
    reusedLegacyMaterialIds: Object.freeze([...frozen37IdRecon.classification.reusedLegacyMaterialIds]),
  });
}

export function getV12C06CopperCoffinConfig() {
  return Object.freeze({
    canonicalBossId: frozen23CoffinStats.canonicalBossId,
    allFourTiersOnlineOnly: frozen27CoffinRespawn.allFourTiersOnlineOnly,
    forbidFifthTier: frozen23CoffinStats.forbidFifthTier,
    tierGates: frozen24CoffinGates,
    tiers: FROZEN_COFFIN_TIERS,
  });
}

export function getV12C06TerminalEquipmentConfig() {
  return Object.freeze({
    piecesCount: frozen28Gear.piecesCount,
    pieces: FROZEN_TERMINAL_GEAR,
  });
}

export function getV12C06BeyondPillConfig() {
  return Object.freeze({
    preservedProductionPillIds: V12_C06_BEYOND_PILL_IDS,
    caps: FROZEN_PILL_CAPS,
    totalCap: frozen22Pills.totalCap,
    perPillBonusPct: frozen22Pills.perPillBonusPct,
    full510TotalCost: Object.freeze({ ...frozen22Pills.full510TotalCost }),
    migrationSpec: Object.freeze({ ...frozen32Migration.legacyBeyondPillMigration }),
  });
}

export function getV12C06SaveAuthorityConfig() {
  return Object.freeze({
    configVersion: V12_C06_FROZEN_CONFIG_VERSION,
    modSchemaVersion: frozen35SaveAuth.globalSaveAuthorityPreserved.modSchemaVersion,
    saveSlots: frozen35SaveAuth.globalSaveAuthorityPreserved.saveSlots,
    exportPrefix: frozen35SaveAuth.globalSaveAuthorityPreserved.exportPrefix,
    singleActivitySlot: frozen35SaveAuth.globalSaveAuthorityPreserved.singleActivitySlot,
    corruptionResistanceCap: frozen35SaveAuth.globalSaveAuthorityPreserved.corruptionResistanceCap,
    badEndingReadOnly: frozen35SaveAuth.globalSaveAuthorityPreserved.badEndingReadOnly,
    namespace: frozen35SaveAuth.minimalNewC06SaveFieldsSpec.namespace,
    fields: Object.freeze([...frozen35SaveAuth.minimalNewC06SaveFieldsSpec.fields]),
  });
}

export function getV12C06FrozenSourceManifest() {
  return Object.freeze({
    verdict: frozen40Validation.verdict,
    totalFrozenConfigFiles: frozen40Validation.totalFrozenConfigFiles,
    totalInvariants: frozen40Validation.totalInvariants,
    passedInvariants: frozen40Validation.passedInvariants,
    sha256Manifest: Object.freeze(
      frozen40Validation.sha256Manifest.map((e) =>
        Object.freeze({ file: e.file, bytes: e.bytes, sha256: e.sha256 })
      )
    ) as readonly V12C06FrozenManifestEntry[],
  });
}
