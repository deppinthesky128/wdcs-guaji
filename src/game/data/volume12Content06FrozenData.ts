// Stage XII-CONTENT-06-IMPL-0 (WP-02): Browser-safe, Node-fs-free, network-free
// typed read layer over the 40 formal frozen configs (v12.c06.frozen.1.0.0).
// Strictly read-only: reading frozen config NEVER implies gameplay is wired or open.

import frozen01Global from '../../../docs/design/volume12/content06/frozen/01-content06-global-authority.json';
import frozen05Maps from '../../../docs/design/volume12/content06/frozen/05-endgame-map-registry.json';
import frozen06Nodes from '../../../docs/design/volume12/content06/frozen/06-exploration-node-config.json';
import frozen07MainQuests from '../../../docs/design/volume12/content06/frozen/07-main-quest-config.json';
import frozen08SideQuests from '../../../docs/design/volume12/content06/frozen/08-side-quest-config.json';
import frozen09Puzzles from '../../../docs/design/volume12/content06/frozen/09-puzzle-and-stage-config.json';
import frozen10Dag from '../../../docs/design/volume12/content06/frozen/10-map-and-authority-dependency-graph.json';
import frozen11Cert from '../../../docs/design/volume12/content06/frozen/11-purification-zone-certification-config.json';
import frozen12Idle from '../../../docs/design/volume12/content06/frozen/12-purification-idle-config.json';
import frozen13Settlement from '../../../docs/design/volume12/content06/frozen/13-purification-integer-settlement-config.json';
import frozen14Battle from '../../../docs/design/volume12/content06/frozen/14-purification-battle-config.json';
import frozen15Enemies from '../../../docs/design/volume12/content06/frozen/15-residual-enemy-registry.json';
import frozen16BossStats from '../../../docs/design/volume12/content06/frozen/16-region-boss-stat-config.json';
import frozen17BossMechs from '../../../docs/design/volume12/content06/frozen/17-region-boss-mechanism-config.json';
import frozen18Rewards from '../../../docs/design/volume12/content06/frozen/18-unified-reward-source-registry.json';
import frozen19Budget from '../../../docs/design/volume12/content06/frozen/19-once-and-repeat-reward-budget.json';
import frozen20Materials from '../../../docs/design/volume12/content06/frozen/20-material-registry.json';
import frozen21Recipes from '../../../docs/design/volume12/content06/frozen/21-origin-refinement-recipe-config.json';
import frozen22Pills from '../../../docs/design/volume12/content06/frozen/22-beyond-pill-cap-and-cost-config.json';
import frozen23CoffinStats from '../../../docs/design/volume12/content06/frozen/23-copper-coffin-tier-stat-config.json';
import frozen24CoffinGates from '../../../docs/design/volume12/content06/frozen/24-copper-coffin-tier-gate-config.json';
import frozen25CoffinMechs from '../../../docs/design/volume12/content06/frozen/25-copper-coffin-mechanism-config.json';
import frozen26ThreeEra from '../../../docs/design/volume12/content06/frozen/26-three-era-preparation-config.json';
import frozen27CoffinRespawn from '../../../docs/design/volume12/content06/frozen/27-copper-coffin-reward-and-respawn-config.json';
import frozen28Gear from '../../../docs/design/volume12/content06/frozen/28-terminal-equipment-stat-config.json';
import frozen29GearDropExchange from '../../../docs/design/volume12/content06/frozen/29-terminal-equipment-drop-and-exchange-config.json';
import frozen30GearResonance from '../../../docs/design/volume12/content06/frozen/30-terminal-equipment-resonance-config.json';
import frozen31GearStrengthen from '../../../docs/design/volume12/content06/frozen/31-terminal-equipment-strengthening-config.json';
import frozen32Migration from '../../../docs/design/volume12/content06/frozen/32-legacy-equipment-and-pill-migration.json';
import frozen33Achievements from '../../../docs/design/volume12/content06/frozen/33-achievement-and-memorial-config.json';
import frozen35SaveAuth from '../../../docs/design/volume12/content06/frozen/35-save-and-settlement-authority-config.json';
import frozen37IdRecon from '../../../docs/design/volume12/content06/frozen/37-production-id-reconciliation.json';
import frozen40Validation from '../../../docs/design/volume12/content06/frozen/40-frozen-config-validation-report.json';
import amendment01Correction from '../../../docs/design/volume12/content06/amendments/01-material-economy-correction-r1.json';
import amendment02DropAuthority from '../../../docs/design/volume12/content06/amendments/02-material-drop-authority-r1.json';

import type {
  ExplorationNodeDefinition,
  ItemDefinition,
  MapDefinition,
  MonsterDefinition,
  PuzzleDefinition,
  Volume12C06BeyondPillId,
  Volume12C06ConfigVersion,
  Volume12C06CopperCoffinTier,
  Volume12C06MapCode,
  Volume12C06MapId,
  Volume12C06PurificationZoneId,
  Volume12C06RegionBossId,
  Volume12C06TerminalEquipmentId,
} from '../types';

export const V12_C06_FROZEN_CONFIG_VERSION: Volume12C06ConfigVersion = 'v12.c06.frozen.1.0.0';
export const V12_C06_EFFECTIVE_CONFIG_VERSION = 'v12.c06.frozen.1.0.1' as const;
export const V12_C06_MATERIAL_ECONOMY_AMENDMENT_ID = 'v12.c06.frozen.amendment.r1' as const;
export const V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID = 'special_boss_copper_coffin_lord' as const;
export const V12_C06_LEGACY_COPPER_COFFIN_MAP_ID = 'endgame_beyond_jidao_domain' as const;
export const V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID =
  'map_v12_c06_exb01_copper_coffin_arena' as const;

export function isV12C06CopperCoffinBossId(
  monsterId: string | undefined | null
): monsterId is typeof V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID {
  return monsterId === V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID;
}

export function isV12C06CopperCoffinEntryMapId(
  mapId: string | undefined | null
): mapId is typeof V12_C06_LEGACY_COPPER_COFFIN_MAP_ID | typeof V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID {
  return (
    mapId === V12_C06_LEGACY_COPPER_COFFIN_MAP_ID ||
    mapId === V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID
  );
}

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

export function isV12C06MapId(mapId: string): mapId is Volume12C06MapId {
  return V12_C06_MAP_ID_SET.has(mapId);
}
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
  parentSourceId?: string;
  category: string;
  refId: string;
  frequency: 'once' | 'repeat';
  oneTimePoints: number;
  oneTimeUnits: number;
  repeatPointsPerCompletion: number;
  repeatUnitsPerCompletion: number;
  idempotencyKeyRule: string;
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
      parentSourceId:
        'parentSourceId' in r && typeof r.parentSourceId === 'string' ? r.parentSourceId : undefined,
      category: r.category,
      refId: r.refId,
      frequency: (r.repeatable ? 'repeat' : 'once') as 'once' | 'repeat',
      oneTimePoints: r.oneTimePoints,
      oneTimeUnits: r.oneTimeUnits,
      repeatPointsPerCompletion: r.repeatPointsPerCompletion,
      repeatUnitsPerCompletion: r.repeatUnitsPerCompletion,
      idempotencyKeyRule: r.idempotencyKeyRule,
    })
  )
);

export const V12_C06_REWARD_ROW_MAP: Readonly<Record<string, V12C06FrozenRewardRow>> = Object.freeze(
  Object.fromEntries(FROZEN_REWARD_ROWS.map((r) => [r.sourceId, r]))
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

// ============================================================================
// Stage XII-CONTENT-06-IMPL-A: Frozen Maps, Nodes, Quests, Puzzles & Materials
// ============================================================================

export const V12_C06_MAP_CODE_TO_ID: Readonly<Record<Volume12C06MapCode, Volume12C06MapId>> =
  Object.freeze(
    Object.fromEntries(
      FROZEN_MAP_DESCRIPTORS.map((m) => [m.code, m.mapId])
    ) as Record<Volume12C06MapCode, Volume12C06MapId>
  );

export const V12_C06_MAP_ID_TO_CODE: Readonly<Record<Volume12C06MapId, Volume12C06MapCode>> =
  Object.freeze(
    Object.fromEntries(
      FROZEN_MAP_DESCRIPTORS.map((m) => [m.mapId, m.code])
    ) as Record<Volume12C06MapId, Volume12C06MapCode>
  );

export const V12_C06_MAP_DESCRIPTOR_MAP: Readonly<Record<Volume12C06MapId, V12C06FrozenMapDescriptor>> =
  Object.freeze(
    Object.fromEntries(
      FROZEN_MAP_DESCRIPTORS.map((m) => [m.mapId, m])
    ) as Record<Volume12C06MapId, V12C06FrozenMapDescriptor>
  );

/**
 * WP-A04: 9 formal C06 endgame maps registered into production MAPS without altering V12 24+4.
 */
export const VOLUME12_C06_MAPS: Readonly<Record<Volume12C06MapId, MapDefinition>> = Object.freeze(
  Object.fromEntries(
    frozen05Maps.maps.map((m, idx) => {
      const mapId = m.candidateMapId as Volume12C06MapId;
      const def: MapDefinition = {
        id: mapId,
        v12MapCode: m.code,
        name: `${m.code} ${m.name}`,
        type: 'adventure',
        zoneType: 'adventure',
        stage: 'immortal',
        dangerLevel: 190 + idx,
        recommendedRealmIndex: 29,
        recommendedPower: 1e27,
        eraId: 'luan_gu_sea_of_realms',
        regionGroup: 'v12_c06_eternal_worlds',
        regionOrder: idx + 1,
        description: m.themeSummary,
        flavorText: m.themeSummary,
        specialResources: [],
        unlockCondition: {
          minRealmIndex: 29,
          requiredPlotFlags: ['flag_v12_ending_shatter_origin'],
        },
        modId: 'perfect_zhetian',
      };
      return [mapId, Object.freeze(def)];
    })
  ) as Record<Volume12C06MapId, MapDefinition>
);

/**
 * WP-A12: 5 formal C06 materials registered into production ITEMS (stackable, primordial tier).
 */
export const VOLUME12_C06_MATERIALS: Readonly<Record<string, ItemDefinition>> = Object.freeze(
  Object.fromEntries(
    frozen20Materials.newMaterials.map((mat) => {
      const def: ItemDefinition = {
        id: mat.id,
        name: mat.name,
        category: 'material',
        rarity: 'primordial',
        description: `第十二卷【诸世长生】终局材料（T${mat.tier}）。来源：${mat.source}。`,
        sellPrice: 0,
        stackable: Boolean(mat.stackable),
        sourceHint: mat.source,
        modId: 'perfect_zhetian',
      };
      return [mat.id, Object.freeze(def)];
    })
  )
);

export const V12_C06_MATERIAL_IDS: readonly string[] = Object.freeze(
  frozen20Materials.newMaterials.map((m) => m.id)
);

export interface V12C06FrozenNodeDescriptor {
  nodeId: string;
  name: string;
  mapCode: Volume12C06MapCode;
  mapId: Volume12C06MapId;
  nodeCategory: 'main' | 'side' | 'hidden' | 'repeat';
  storyText: string;
  legalPrerequisites: readonly string[];
  durationSec: number;
  repeatable: boolean;
  repeatCooldownSec: number;
  rewardSourceId: string;
  firstClearRewardSourceId: string | null;
  eventProofKey: string;
  hiddenDiscoveryMethod: string | null;
}

const FROZEN_NODES: readonly V12C06FrozenNodeDescriptor[] = Object.freeze(
  frozen06Nodes.nodes.map((n) =>
    Object.freeze({
      nodeId: n.nodeId,
      name: n.name,
      mapCode: n.mapCode as Volume12C06MapCode,
      mapId: n.mapId as Volume12C06MapId,
      nodeCategory: n.nodeCategory as 'main' | 'side' | 'hidden' | 'repeat',
      storyText: n.storyText,
      legalPrerequisites: Object.freeze([...n.legalPrerequisites]),
      durationSec: Math.max(5, Number(n.durationSecCandidate?.value) || 45),
      repeatable: Boolean(n.repeatable),
      repeatCooldownSec: n.repeatable ? 300 : 0,
      rewardSourceId: n.rewardSourceId,
      firstClearRewardSourceId: n.repeatable ? `${n.rewardSourceId}_first` : null,
      eventProofKey: n.eventProofKey,
      hiddenDiscoveryMethod: n.hiddenDiscoveryMethod ?? null,
    })
  )
);

export const V12_C06_NODE_MAP: Readonly<Record<string, V12C06FrozenNodeDescriptor>> = Object.freeze(
  Object.fromEntries(FROZEN_NODES.map((n) => [n.nodeId, n]))
);

export function getV12C06ExplorationNodes(): readonly V12C06FrozenNodeDescriptor[] {
  return FROZEN_NODES;
}

export interface V12C06FrozenQuestObjective {
  type?: string;
  targetId: string;
  description: string;
}

export interface V12C06FrozenMainQuestDescriptor {
  questId: string;
  candidateId: string;
  name: string;
  prerequisites: readonly string[];
  parallelGroup: string | null;
  targetMapCodes: readonly Volume12C06MapCode[];
  storySummary: string;
  objectives: readonly V12C06FrozenQuestObjective[];
  rewardSourceId: string;
  requiresNetherworld: boolean;
}

const FROZEN_MAIN_QUESTS: readonly V12C06FrozenMainQuestDescriptor[] = Object.freeze(
  frozen07MainQuests.quests.map((q) =>
    Object.freeze({
      questId: q.questId,
      candidateId: q.candidateId,
      name: q.name,
      prerequisites: Object.freeze([...q.prerequisites]),
      parallelGroup: q.parallelGroup ?? null,
      targetMapCodes: Object.freeze([...(q.targetMapCodes as Volume12C06MapCode[])]),
      storySummary: q.storySummary,
      objectives: Object.freeze(
        q.objectives.map((o) =>
          Object.freeze({ type: o.type, targetId: o.targetId, description: o.description })
        )
      ),
      rewardSourceId: q.rewardSourceId,
      requiresNetherworld: Boolean(q.requiresNetherworld),
    })
  )
);

export const V12_C06_MAIN_QUEST_MAP: Readonly<Record<string, V12C06FrozenMainQuestDescriptor>> =
  Object.freeze(Object.fromEntries(FROZEN_MAIN_QUESTS.map((q) => [q.questId, q])));

export function getV12C06MainQuests(): readonly V12C06FrozenMainQuestDescriptor[] {
  return FROZEN_MAIN_QUESTS;
}

export interface V12C06FrozenSideQuestDescriptor {
  questId: string;
  candidateId: string;
  name: string;
  mapCode: Volume12C06MapCode;
  prerequisites: readonly string[];
  blocksMainQuest: boolean;
  requiresNetherworld: boolean;
  storySummary: string;
  objectives: readonly V12C06FrozenQuestObjective[];
  rewardSourceId: string;
}

const FROZEN_SIDE_QUESTS: readonly V12C06FrozenSideQuestDescriptor[] = Object.freeze(
  frozen08SideQuests.quests.map((q) =>
    Object.freeze({
      questId: q.questId,
      candidateId: q.candidateId,
      name: q.name,
      mapCode: q.mapCode as Volume12C06MapCode,
      prerequisites: Object.freeze([...q.prerequisites]),
      blocksMainQuest: Boolean(q.blocksMainQuest),
      requiresNetherworld: Boolean(q.requiresNetherworld),
      storySummary: q.storySummary,
      objectives: Object.freeze(
        q.objectives.map((o) =>
          Object.freeze({ targetId: o.targetId, description: o.description })
        )
      ),
      rewardSourceId: q.rewardSourceId,
    })
  )
);

export const V12_C06_SIDE_QUEST_MAP: Readonly<Record<string, V12C06FrozenSideQuestDescriptor>> =
  Object.freeze(Object.fromEntries(FROZEN_SIDE_QUESTS.map((q) => [q.questId, q])));

export function getV12C06SideQuests(): readonly V12C06FrozenSideQuestDescriptor[] {
  return FROZEN_SIDE_QUESTS;
}

export interface V12C06FrozenPuzzleStage {
  stageIndex: number;
  stageId: string;
  prompt: string;
  options: readonly string[];
  correctOptionIndex: number;
  correctOptionLetter: string;
  wrongFeedback: string;
  knowledgeExplanation: string;
}

export interface V12C06FrozenPuzzleDescriptor {
  puzzleId: string;
  name: string;
  mapCode: Volume12C06MapCode;
  mapId: Volume12C06MapId;
  requiredForUltimateChallenge: boolean;
  prepBenefit: string;
  stageCount: number;
  rewardSourceId: string;
  stages: readonly V12C06FrozenPuzzleStage[];
}

const FROZEN_PUZZLES: readonly V12C06FrozenPuzzleDescriptor[] = Object.freeze(
  frozen09Puzzles.puzzles.map((p) =>
    Object.freeze({
      puzzleId: p.puzzleId,
      name: p.name,
      mapCode: p.mapCode as Volume12C06MapCode,
      mapId: V12_C06_MAP_CODE_TO_ID[p.mapCode as Volume12C06MapCode],
      requiredForUltimateChallenge: Boolean(p.requiredForUltimateChallenge),
      prepBenefit: p.prepBenefit,
      stageCount: p.stageCount,
      rewardSourceId: p.rewardSourceId,
      stages: Object.freeze(
        p.stages.map((s) =>
          Object.freeze({
            stageIndex: s.stageIndex,
            stageId: s.stageId,
            prompt: s.prompt,
            options: Object.freeze([...s.options]),
            correctOptionIndex: s.correctOptionIndex,
            correctOptionLetter: s.correctOptionLetter,
            wrongFeedback: s.wrongFeedback,
            knowledgeExplanation: s.knowledgeExplanation,
          })
        )
      ),
    })
  )
);

export const V12_C06_PUZZLE_MAP: Readonly<Record<string, V12C06FrozenPuzzleDescriptor>> =
  Object.freeze(Object.fromEntries(FROZEN_PUZZLES.map((p) => [p.puzzleId, p])));

export function getV12C06Puzzles(): readonly V12C06FrozenPuzzleDescriptor[] {
  return FROZEN_PUZZLES;
}

export function getV12C06ThreeEraConfig() {
  return frozen26ThreeEra;
}

// ============================================================================
// IMPL-C (WP-C02 ~ WP-C22):
// Origin Refinement Recipes (6 unidirectional DAG recipes), Permanent Protected Items,
// and Three-Era Combat Prep Authority
// ============================================================================

export const V12_C06_PERMANENTLY_PROTECTED_ITEM_IDS = Object.freeze([
  'item_v12_netherworld_broken_seal',
] as const);

export const V12_C06_PERMANENTLY_PROTECTED_ITEM_SET: ReadonlySet<string> = new Set<string>(
  V12_C06_PERMANENTLY_PROTECTED_ITEM_IDS
);

export type V12C06OriginRefinementRecipeCategory = 'main_chain' | 'legacy_optional';

export interface V12C06OriginRefinementRecipe {
  readonly id: string;
  readonly category: V12C06OriginRefinementRecipeCategory;
  readonly label: string;
  readonly inputId: string;
  readonly inputQty: number;
  readonly outputId: string;
  readonly outputQty: number;
  readonly unidirectional: true;
}

const RECIPE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  rec_c06_essence_to_shard: '净世精华 → 纪元本源碎片 (5:1)',
  rec_c06_shard_to_law: '纪元本源碎片 → 原初法则结晶 (4:1)',
  rec_c06_law_to_wandao: '原初法则结晶 → 万道归源晶 (4:1)',
  rec_c06_legacy_residue_to_essence: '道痕余烬 → 净世精华 (1:10)',
  rec_c06_legacy_ash_to_shard: '祭道余灰 → 纪元本源碎片 (5:1)',
  rec_c06_legacy_spark_to_wandao: '祭道之上星火 → 万道归源晶 (10:1)',
});

export const V12_C06_MAIN_CHAIN_RECIPES: readonly V12C06OriginRefinementRecipe[] = Object.freeze(
  frozen21Recipes.mainChainRecipes.map((r) =>
    Object.freeze({
      id: r.id,
      category: 'main_chain' as const,
      label: RECIPE_LABELS[r.id] ?? r.id,
      inputId: r.inputId,
      inputQty: r.inputQty,
      outputId: r.outputId,
      outputQty: r.outputQty,
      unidirectional: true as const,
    })
  )
);

export const V12_C06_LEGACY_OPTIONAL_RECIPES: readonly V12C06OriginRefinementRecipe[] = Object.freeze(
  frozen21Recipes.legacyOptionalRecipes.map((r) =>
    Object.freeze({
      id: r.id,
      category: 'legacy_optional' as const,
      label: RECIPE_LABELS[r.id] ?? r.id,
      inputId: r.inputId,
      inputQty: r.inputQty,
      outputId: r.outputId,
      outputQty: r.outputQty,
      unidirectional: true as const,
    })
  )
);

export const V12_C06_ORIGIN_REFINEMENT_RECIPES: readonly V12C06OriginRefinementRecipe[] = Object.freeze([
  ...V12_C06_MAIN_CHAIN_RECIPES,
  ...V12_C06_LEGACY_OPTIONAL_RECIPES,
]);

export const V12_C06_ORIGIN_REFINEMENT_RECIPE_MAP: Readonly<
  Record<string, V12C06OriginRefinementRecipe>
> = Object.freeze(
  Object.fromEntries(V12_C06_ORIGIN_REFINEMENT_RECIPES.map((r) => [r.id, r]))
);

export function getV12C06OriginRefinementRecipes(): readonly V12C06OriginRefinementRecipe[] {
  return V12_C06_ORIGIN_REFINEMENT_RECIPES;
}

export const V12_C06_THREE_ERA_PREP_AUTHORITY = Object.freeze({
  past: Object.freeze({
    era: 'past' as const,
    label: '过去之证（出力压制 ×0.75）',
    mapCode: 'EX-06' as const,
    mapId: 'map_v12_c06_ex06_past_burial_river' as Volume12C06MapId,
    questId: 'EX-Q04',
    finalNodeId: 'node_v12_c06_ex06_m04',
    puzzleId: 'puzzle_v12_c06_05',
    target: 'outputSuppress' as const,
    reductionPct: 0.25,
    multiplier: 0.75,
  }),
  present: Object.freeze({
    era: 'present' as const,
    label: '现在之证（回复压制 ×0.75）',
    mapCode: 'EX-07' as const,
    mapId: 'map_v12_c06_ex07_present_heavens_silence' as Volume12C06MapId,
    questId: 'EX-Q05',
    finalNodeId: 'node_v12_c06_ex07_m04',
    puzzleId: 'puzzle_v12_c06_06',
    target: 'recoverySuppress' as const,
    reductionPct: 0.25,
    multiplier: 0.75,
  }),
  future: Object.freeze({
    era: 'future' as const,
    label: '未来之证（反击伤害 ×0.80）',
    mapCode: 'EX-08' as const,
    mapId: 'map_v12_c06_ex08_future_originless_shore' as Volume12C06MapId,
    questId: 'EX-Q06',
    finalNodeId: 'node_v12_c06_ex08_m04',
    puzzleId: 'puzzle_v12_c06_07',
    target: 'counterDamage' as const,
    reductionPct: 0.2,
    multiplier: 0.8,
  }),
  convergence: Object.freeze({
    era: 'convergence' as const,
    label: '三世汇流（护盾与回血 ×0.85）',
    mapCode: 'EX-05' as const,
    mapId: 'map_v12_c06_ex05_wan_dao_origin_hall' as Volume12C06MapId,
    questId: 'EX-Q07',
    fullTrialUnlockQuestId: 'EX-Q08',
    target: 'shieldAndHeal' as const,
    reductionPct: 0.15,
    multiplier: 0.85,
  }),
});

/**
 * Runtime adapters for production explorationSystem.ts (`resolveExplorationNode` / `resolveExplorationPuzzle`).
 */
export const VOLUME12_C06_RUNTIME_NODES: readonly ExplorationNodeDefinition[] = Object.freeze(
  FROZEN_NODES.map((n) =>
    Object.freeze({
      id: n.nodeId,
      mapId: n.mapId,
      title: n.name,
      category: n.nodeCategory === 'hidden' ? 'hidden' : n.repeatable ? 'repeat' : n.nodeCategory === 'side' ? 'side' : 'main',
      summary: n.storyText,
      narrative: n.storyText,
      durationSec: n.durationSec,
      repeatable: n.repeatable,
      cooldownSec: n.repeatCooldownSec > 0 ? n.repeatCooldownSec : undefined,
      modId: 'perfect_zhetian',
      rewards: {},
    } as unknown as ExplorationNodeDefinition)
  )
);

export const VOLUME12_C06_RUNTIME_NODE_MAP: Readonly<Record<string, ExplorationNodeDefinition>> =
  Object.freeze(Object.fromEntries(VOLUME12_C06_RUNTIME_NODES.map((n) => [n.id, n])));

export const VOLUME12_C06_RUNTIME_PUZZLES: readonly PuzzleDefinition[] = Object.freeze(
  FROZEN_PUZZLES.map((p) =>
    Object.freeze({
      id: p.puzzleId,
      mapId: p.mapId,
      name: p.name,
      description: p.prepBenefit,
      stages: p.stages.map((s) => ({
        id: s.stageId,
        prompt: s.prompt,
        options: [...s.options],
        correctIndex: s.correctOptionIndex,
        wrongHint: s.wrongFeedback,
        explanation: s.knowledgeExplanation,
      })),
      rewards: {},
      modId: 'perfect_zhetian',
    } as unknown as PuzzleDefinition)
  )
);

export const VOLUME12_C06_RUNTIME_PUZZLE_MAP: Readonly<Record<string, PuzzleDefinition>> =
  Object.freeze(Object.fromEntries(VOLUME12_C06_RUNTIME_PUZZLES.map((p) => [p.id, p])));

// ============================================================================
// IMPL-B (WP-B03, B04, B05, B06, B09, B12, B13):
// 16 Residual Enemies, 4 Region Bosses, Global Calibration Bypass ID Authority,
// 4-Tier Purification Idle Integer Settlement & Material Supply
// ============================================================================

export const V12_C06_RESIDUAL_ENEMY_IDS: readonly string[] = Object.freeze(
  frozen15Enemies.enemies.map((e) => e.monsterId)
);
export const V12_C06_RESIDUAL_ENEMY_ID_SET: ReadonlySet<string> = new Set(V12_C06_RESIDUAL_ENEMY_IDS);

export const V12_C06_REGION_BOSS_IDS: readonly Volume12C06RegionBossId[] = Object.freeze(
  frozen16BossStats.bosses.map((b) => b.bossId as Volume12C06RegionBossId)
);
export const V12_C06_REGION_BOSS_ID_SET: ReadonlySet<string> = new Set(V12_C06_REGION_BOSS_IDS);

export const V12_C06_COMBAT_ENTITY_ID_SET: ReadonlySet<string> = new Set([
  ...V12_C06_RESIDUAL_ENEMY_IDS,
  ...V12_C06_REGION_BOSS_IDS,
]);

/**
 * WP-B04 (ANC-01): Exact ID-set authority for C06 combat entities.
 * NEVER uses fuzzy name matching.
 */
export function isV12C06EntityId(monsterId: string | undefined | null): boolean {
  return typeof monsterId === 'string' && V12_C06_COMBAT_ENTITY_ID_SET.has(monsterId);
}

export function isV12C06ResidualEnemyId(monsterId: string | undefined | null): boolean {
  return typeof monsterId === 'string' && V12_C06_RESIDUAL_ENEMY_ID_SET.has(monsterId);
}

export function isV12C06RegionBossId(monsterId: string | undefined | null): monsterId is Volume12C06RegionBossId {
  return typeof monsterId === 'string' && V12_C06_REGION_BOSS_ID_SET.has(monsterId);
}

export interface V12C06PurificationIdleTierConfig {
  tier: 1 | 2 | 3 | 4;
  zoneId: Volume12C06PurificationZoneId;
  mapId: Volume12C06MapId;
  attrPointsPerHour: number;
  unitsPerHour: number;
  wholeUnitsPerCycle: number;
  remainderNum: number;
  denominator: 60;
  cycleSec: 60;
  materialId: string;
  materialName: string;
  idleMatPerHour: number;
  battleMatPerHourTarget: number;
  battleAttrPerHourTarget: number;
  bossId: Volume12C06RegionBossId;
  bossFirstKillMat: number;
  bossFirstClearUnits: number;
  bossFirstClearPoints: number;
  idleRewardSourceId: string;
  bossRewardSourceId: string;
  prereqBossId: Volume12C06RegionBossId | null;
}

const ZONE_META_BY_CODE: Record<
  Volume12C06PurificationZoneId,
  {
    materialId: string;
    materialName: string;
    idleMatPerHour: number;
    battleMatPerHourTarget: number;
    battleAttrPerHourTarget: number;
    bossId: Volume12C06RegionBossId;
    bossFirstKillMat: number;
    bossFirstClearUnits: number;
    bossFirstClearPoints: number;
    idleRewardSourceId: string;
    bossRewardSourceId: string;
    prereqBossId: Volume12C06RegionBossId | null;
  }
> = {
  'EX-01': {
    materialId: 'mat_v12_c06_purification_essence',
    materialName: '净世精华',
    idleMatPerHour: 20,
    battleMatPerHourTarget: 85,
    battleAttrPerHourTarget: frozen14Battle.targetAttrPointsPerHour.EX01,
    bossId: 'c06_boss_ember_aggregate',
    bossFirstKillMat: 150,
    bossFirstClearUnits: 10_000,
    bossFirstClearPoints: 1_000,
    idleRewardSourceId: 'c06_rew_purification_idle_t1',
    bossRewardSourceId: 'c06_rew_boss_c06_boss_ember_aggregate',
    prereqBossId: null,
  },
  'EX-02': {
    materialId: 'mat_v12_c06_era_origin_shard',
    materialName: '纪元本源碎片',
    idleMatPerHour: 15,
    battleMatPerHourTarget: 70,
    battleAttrPerHourTarget: frozen14Battle.targetAttrPointsPerHour.EX02,
    bossId: 'c06_boss_myriad_burial_spirit',
    bossFirstKillMat: 150,
    bossFirstClearUnits: 25_000,
    bossFirstClearPoints: 2_500,
    idleRewardSourceId: 'c06_rew_purification_idle_t2',
    bossRewardSourceId: 'c06_rew_boss_c06_boss_myriad_burial_spirit',
    prereqBossId: 'c06_boss_ember_aggregate',
  },
  'EX-03': {
    materialId: 'mat_v12_c06_primordial_law_crystal',
    materialName: '原初法则结晶',
    idleMatPerHour: 12,
    battleMatPerHourTarget: 60,
    battleAttrPerHourTarget: frozen14Battle.targetAttrPointsPerHour.EX03,
    bossId: 'c06_boss_primordial_guixu_beast',
    bossFirstKillMat: 150,
    bossFirstClearUnits: 45_000,
    bossFirstClearPoints: 4_500,
    idleRewardSourceId: 'c06_rew_purification_idle_t3',
    bossRewardSourceId: 'c06_rew_boss_c06_boss_primordial_guixu_beast',
    prereqBossId: 'c06_boss_myriad_burial_spirit',
  },
  'EX-04': {
    materialId: 'mat_v12_c06_wan_dao_crystal',
    materialName: '万道归源晶',
    idleMatPerHour: 10,
    battleMatPerHourTarget: 50,
    battleAttrPerHourTarget: frozen14Battle.targetAttrPointsPerHour.EX04,
    bossId: 'c06_boss_myriad_annihilation_avatar',
    bossFirstKillMat: 150,
    bossFirstClearUnits: 80_000,
    bossFirstClearPoints: 8_000,
    idleRewardSourceId: 'c06_rew_purification_idle_t4',
    bossRewardSourceId: 'c06_rew_boss_c06_boss_myriad_annihilation_avatar',
    prereqBossId: 'c06_boss_primordial_guixu_beast',
  },
};

export const V12_C06_PURIFICATION_IDLE_TIERS: Readonly<
  Record<Volume12C06PurificationZoneId, V12C06PurificationIdleTierConfig>
> = Object.freeze(
  Object.fromEntries(
    frozen12Idle.tiers.map((t) => {
      const zoneId = t.mapCode as Volume12C06PurificationZoneId;
      const meta = ZONE_META_BY_CODE[zoneId];
      const cfg: V12C06PurificationIdleTierConfig = Object.freeze({
        tier: t.tier as 1 | 2 | 3 | 4,
        zoneId,
        mapId: V12_C06_MAP_CODE_TO_ID[zoneId],
        attrPointsPerHour: t.attrPointsPerHour,
        unitsPerHour: t.unitsPerHour,
        wholeUnitsPerCycle: t.wholeUnitsPerCycle,
        remainderNum: t.remainderNum,
        denominator: 60,
        cycleSec: 60,
        ...meta,
      });
      return [zoneId, cfg];
    })
  ) as Record<Volume12C06PurificationZoneId, V12C06PurificationIdleTierConfig>
);

export const V12_C06_INTEGER_SETTLEMENT_AUTHORITY = Object.freeze({
  cycleSec: frozen12Idle.cycleSec,
  unitsPerPoint: frozen12Idle.unitsPerPoint,
  denominator: frozen13Settlement.denominator,
  singleOfflineMaxHours: frozen12Idle.singleOfflineMaxHours,
  onlineEqualsOfflineRate: frozen12Idle.onlineEqualsOfflineRate,
});

export interface V12C06MaterialEconomyAmendmentEntry {
  monsterId: string;
  name: string;
  zoneId: Volume12C06PurificationZoneId;
  category: 'normal' | 'elite';
  primaryMaterialId: string;
  frozenTtkSec: number;
  respawnSec: number;
  originalMaterialDropExpectedPerKill: number;
  amendedMaterialDropExpectedPerKill: number;
}

export interface V12C06MaterialEconomyR1IntegrityResult {
  ok: boolean;
  reasonCode: 'OK' | 'AMENDMENT_R1_INTEGRITY_FAILED';
  baseFrozenConfigVersion: string;
  effectiveConfigVersion: string;
  amendmentId: string;
  expectedBaseSourceSha256: string;
  actualBaseSourceSha256: string | null;
  errors: readonly string[];
}

export interface V12C06ResidualEnemyRewardConfig {
  monsterId: string;
  name: string;
  zoneId: Volume12C06PurificationZoneId;
  rewardSourceId: string;
  unitsPerKill: number;
  pointsPerKill: number;
  primaryMaterialId: string;
  originalMaterialDropExpectedPerKill: number;
  amendedMaterialDropExpectedPerKill: number;
  materialDropExpectedPerKill: number;
  effectiveConfigVersion: typeof V12_C06_EFFECTIVE_CONFIG_VERSION;
  amendmentId: typeof V12_C06_MATERIAL_ECONOMY_AMENDMENT_ID;
  dropModel: 'bernoulli_0_or_1';
}

const FROZEN_15_MANIFEST_ENTRY = frozen40Validation.sha256Manifest.find(
  (entry) => entry.file === '15-residual-enemy-registry.json'
);
const EXPECTED_FROZEN_15_SHA256 = FROZEN_15_MANIFEST_ENTRY?.sha256 ?? '';

/**
 * WP-R04: Fail-closed integrity validator for incremental frozen amendment R1.
 * If the amendment payload is missing, malformed, has a mismatched base SHA-256,
 * or contains any drop probability outside (0, 1), callers MUST block residual
 * material settlement rather than silently falling back to original high drops.
 */
export function validateV12C06MaterialEconomyAmendmentR1(
  payload: unknown = amendment02DropAuthority
): V12C06MaterialEconomyR1IntegrityResult {
  const errors: string[] = [];
  if (!payload || typeof payload !== 'object') {
    return Object.freeze({
      ok: false,
      reasonCode: 'AMENDMENT_R1_INTEGRITY_FAILED',
      baseFrozenConfigVersion: V12_C06_FROZEN_CONFIG_VERSION,
      effectiveConfigVersion: V12_C06_EFFECTIVE_CONFIG_VERSION,
      amendmentId: V12_C06_MATERIAL_ECONOMY_AMENDMENT_ID,
      expectedBaseSourceSha256: EXPECTED_FROZEN_15_SHA256,
      actualBaseSourceSha256: null,
      errors: Object.freeze(['Amendment R1 payload is missing or non-object.']),
    });
  }
  const obj = payload as Record<string, unknown>;
  if (obj.amendmentId !== V12_C06_MATERIAL_ECONOMY_AMENDMENT_ID) {
    errors.push(`Unexpected amendmentId: ${String(obj.amendmentId)}`);
  }
  if (obj.baseFrozenConfigVersion !== V12_C06_FROZEN_CONFIG_VERSION) {
    errors.push(`Unexpected baseFrozenConfigVersion: ${String(obj.baseFrozenConfigVersion)}`);
  }
  if (obj.effectiveConfigVersion !== V12_C06_EFFECTIVE_CONFIG_VERSION) {
    errors.push(`Unexpected effectiveConfigVersion: ${String(obj.effectiveConfigVersion)}`);
  }
  if (obj.dropRule !== 'bernoulli_0_or_1') {
    errors.push(`Unexpected dropRule: ${String(obj.dropRule)}`);
  }
  const actualSha = typeof obj.baseFrozenSourceSha256 === 'string' ? obj.baseFrozenSourceSha256 : null;
  if (!EXPECTED_FROZEN_15_SHA256 || actualSha !== EXPECTED_FROZEN_15_SHA256) {
    errors.push(`Base frozen 15 SHA-256 mismatch: expected=${EXPECTED_FROZEN_15_SHA256}, actual=${String(actualSha)}`);
  }
  const entries = Array.isArray(obj.entries) ? (obj.entries as Record<string, unknown>[]) : null;
  if (!entries || entries.length !== V12_C06_RESIDUAL_ENEMY_IDS.length) {
    errors.push(`Expected ${V12_C06_RESIDUAL_ENEMY_IDS.length} entries, got ${entries ? entries.length : 0}`);
  } else {
    const seen = new Set<string>();
    for (const raw of entries) {
      const id = typeof raw?.monsterId === 'string' ? raw.monsterId : '';
      if (!V12_C06_RESIDUAL_ENEMY_ID_SET.has(id)) {
        errors.push(`Unknown residual monsterId in R1: ${id}`);
        continue;
      }
      if (seen.has(id)) {
        errors.push(`Duplicate monsterId in R1: ${id}`);
        continue;
      }
      seen.add(id);
      const p = raw.amendedMaterialDropExpectedPerKill;
      if (typeof p !== 'number' || !Number.isFinite(p) || p <= 0 || p >= 1) {
        errors.push(`Invalid amendedMaterialDropExpectedPerKill for ${id}: ${String(p)}`);
      }
    }
    if (seen.size !== V12_C06_RESIDUAL_ENEMY_IDS.length) {
      errors.push(`Incomplete residual enemy coverage: ${seen.size}/${V12_C06_RESIDUAL_ENEMY_IDS.length}`);
    }
  }
  return Object.freeze({
    ok: errors.length === 0,
    reasonCode: errors.length === 0 ? 'OK' : 'AMENDMENT_R1_INTEGRITY_FAILED',
    baseFrozenConfigVersion: V12_C06_FROZEN_CONFIG_VERSION,
    effectiveConfigVersion: V12_C06_EFFECTIVE_CONFIG_VERSION,
    amendmentId: V12_C06_MATERIAL_ECONOMY_AMENDMENT_ID,
    expectedBaseSourceSha256: EXPECTED_FROZEN_15_SHA256,
    actualBaseSourceSha256: actualSha,
    errors: Object.freeze(errors),
  });
}

export const V12_C06_MATERIAL_ECONOMY_R1_INTEGRITY: V12C06MaterialEconomyR1IntegrityResult =
  validateV12C06MaterialEconomyAmendmentR1(amendment02DropAuthority);

export function getV12C06MaterialEconomyAmendmentR1() {
  return Object.freeze({
    correction: amendment01Correction,
    dropAuthority: amendment02DropAuthority,
    integrity: V12_C06_MATERIAL_ECONOMY_R1_INTEGRITY,
    baseFrozenConfigVersion: V12_C06_FROZEN_CONFIG_VERSION,
    effectiveConfigVersion: V12_C06_EFFECTIVE_CONFIG_VERSION,
    amendmentId: V12_C06_MATERIAL_ECONOMY_AMENDMENT_ID,
  });
}

const AMENDMENT_R1_ENTRY_BY_ID: Readonly<Record<string, V12C06MaterialEconomyAmendmentEntry>> = Object.freeze(
  Object.fromEntries(
    amendment02DropAuthority.entries.map((e) => [
      e.monsterId,
      Object.freeze({
        monsterId: e.monsterId,
        name: e.name,
        zoneId: e.zoneId as Volume12C06PurificationZoneId,
        category: e.category as 'normal' | 'elite',
        primaryMaterialId: e.primaryMaterialId,
        frozenTtkSec: e.frozenTtkSec,
        respawnSec: e.respawnSec,
        originalMaterialDropExpectedPerKill: e.originalMaterialDropExpectedPerKill,
        amendedMaterialDropExpectedPerKill: e.amendedMaterialDropExpectedPerKill,
      }),
    ])
  )
);

const BASE_RESIDUAL_ENEMY_REWARD_BASE: readonly {
  monsterId: string;
  name: string;
  zoneId: Volume12C06PurificationZoneId;
  rewardSourceId: string;
  unitsPerKill: number;
  pointsPerKill: number;
  primaryMaterialId: string;
  originalMaterialDropExpectedPerKill: number;
}[] = Object.freeze([
  { monsterId: 'c06_mob_ember_wisp', name: '余烬游魂', zoneId: 'EX-01', rewardSourceId: 'c06_rew_kill_c06_mob_ember_wisp', unitsPerKill: 18, pointsPerKill: 1.8, primaryMaterialId: 'mat_v12_c06_purification_essence', originalMaterialDropExpectedPerKill: 1 },
  { monsterId: 'c06_mob_dark_remnant_spirit', name: '黑暗残灵', zoneId: 'EX-01', rewardSourceId: 'c06_rew_kill_c06_mob_dark_remnant_spirit', unitsPerKill: 28, pointsPerKill: 2.8, primaryMaterialId: 'mat_v12_c06_purification_essence', originalMaterialDropExpectedPerKill: 1.45 },
  { monsterId: 'c06_mob_shattered_acolyte', name: '破碎祭徒', zoneId: 'EX-01', rewardSourceId: 'c06_rew_kill_c06_mob_shattered_acolyte', unitsPerKill: 54, pointsPerKill: 5.4, primaryMaterialId: 'mat_v12_c06_purification_essence', originalMaterialDropExpectedPerKill: 2.8 },
  { monsterId: 'c06_elite_origin_devourer_shade', name: '噬源魔影', zoneId: 'EX-01', rewardSourceId: 'c06_rew_kill_c06_elite_origin_devourer_shade', unitsPerKill: 75, pointsPerKill: 7.5, primaryMaterialId: 'mat_v12_c06_purification_essence', originalMaterialDropExpectedPerKill: 4.5 },
  { monsterId: 'c06_mob_era_wreckage', name: '纪元残骸', zoneId: 'EX-02', rewardSourceId: 'c06_rew_kill_c06_mob_era_wreckage', unitsPerKill: 25, pointsPerKill: 2.5, primaryMaterialId: 'mat_v12_c06_era_origin_shard', originalMaterialDropExpectedPerKill: 1 },
  { monsterId: 'c06_mob_myriad_corroder', name: '万界蚀灵', zoneId: 'EX-02', rewardSourceId: 'c06_rew_kill_c06_mob_myriad_corroder', unitsPerKill: 36, pointsPerKill: 3.6, primaryMaterialId: 'mat_v12_c06_era_origin_shard', originalMaterialDropExpectedPerKill: 1.45 },
  { monsterId: 'c06_mob_severed_realm_general', name: '断界魔将', zoneId: 'EX-02', rewardSourceId: 'c06_rew_kill_c06_mob_severed_realm_general', unitsPerKill: 73, pointsPerKill: 7.3, primaryMaterialId: 'mat_v12_c06_era_origin_shard', originalMaterialDropExpectedPerKill: 2.8 },
  { monsterId: 'c06_elite_sunken_dao_shadow', name: '沉沦道影', zoneId: 'EX-02', rewardSourceId: 'c06_rew_kill_c06_elite_sunken_dao_shadow', unitsPerKill: 101, pointsPerKill: 10.1, primaryMaterialId: 'mat_v12_c06_era_origin_shard', originalMaterialDropExpectedPerKill: 4.5 },
  { monsterId: 'c06_mob_primordial_remnant_mass', name: '原初残质', zoneId: 'EX-03', rewardSourceId: 'c06_rew_kill_c06_mob_primordial_remnant_mass', unitsPerKill: 34, pointsPerKill: 3.4, primaryMaterialId: 'mat_v12_c06_primordial_law_crystal', originalMaterialDropExpectedPerKill: 1 },
  { monsterId: 'c06_mob_guixu_devourer', name: '归墟噬灵', zoneId: 'EX-03', rewardSourceId: 'c06_rew_kill_c06_mob_guixu_devourer', unitsPerKill: 53, pointsPerKill: 5.3, primaryMaterialId: 'mat_v12_c06_primordial_law_crystal', originalMaterialDropExpectedPerKill: 1.45 },
  { monsterId: 'c06_mob_ownerless_law', name: '无主法则', zoneId: 'EX-03', rewardSourceId: 'c06_rew_kill_c06_mob_ownerless_law', unitsPerKill: 106, pointsPerKill: 10.6, primaryMaterialId: 'mat_v12_c06_primordial_law_crystal', originalMaterialDropExpectedPerKill: 2.8 },
  { monsterId: 'c06_elite_chaos_dao_husk', name: '混沌道骸', zoneId: 'EX-03', rewardSourceId: 'c06_rew_kill_c06_elite_chaos_dao_husk', unitsPerKill: 148, pointsPerKill: 14.8, primaryMaterialId: 'mat_v12_c06_primordial_law_crystal', originalMaterialDropExpectedPerKill: 4.5 },
  { monsterId: 'c06_mob_myriad_dao_echo', name: '万道残响', zoneId: 'EX-04', rewardSourceId: 'c06_rew_kill_c06_mob_myriad_dao_echo', unitsPerKill: 50, pointsPerKill: 5, primaryMaterialId: 'mat_v12_c06_wan_dao_crystal', originalMaterialDropExpectedPerKill: 1 },
  { monsterId: 'c06_mob_annihilation_law_spirit', name: '寂灭法灵', zoneId: 'EX-04', rewardSourceId: 'c06_rew_kill_c06_mob_annihilation_law_spirit', unitsPerKill: 77, pointsPerKill: 7.7, primaryMaterialId: 'mat_v12_c06_wan_dao_crystal', originalMaterialDropExpectedPerKill: 1.45 },
  { monsterId: 'c06_mob_disordered_origin', name: '无序本源', zoneId: 'EX-04', rewardSourceId: 'c06_rew_kill_c06_mob_disordered_origin', unitsPerKill: 154, pointsPerKill: 15.4, primaryMaterialId: 'mat_v12_c06_wan_dao_crystal', originalMaterialDropExpectedPerKill: 2.8 },
  { monsterId: 'c06_elite_terminus_dao_shadow', name: '终焉道影', zoneId: 'EX-04', rewardSourceId: 'c06_rew_kill_c06_elite_terminus_dao_shadow', unitsPerKill: 215, pointsPerKill: 21.5, primaryMaterialId: 'mat_v12_c06_wan_dao_crystal', originalMaterialDropExpectedPerKill: 4.5 },
]);

const RESIDUAL_ENEMY_REWARD_LIST: readonly V12C06ResidualEnemyRewardConfig[] = Object.freeze(
  BASE_RESIDUAL_ENEMY_REWARD_BASE.map((base) => {
    const r1 = AMENDMENT_R1_ENTRY_BY_ID[base.monsterId];
    const amended =
      r1 && Number.isFinite(r1.amendedMaterialDropExpectedPerKill)
        ? r1.amendedMaterialDropExpectedPerKill
        : Number.NaN;
    return Object.freeze({
      ...base,
      amendedMaterialDropExpectedPerKill: amended,
      materialDropExpectedPerKill: amended,
      effectiveConfigVersion: V12_C06_EFFECTIVE_CONFIG_VERSION,
      amendmentId: V12_C06_MATERIAL_ECONOMY_AMENDMENT_ID,
      dropModel: 'bernoulli_0_or_1' as const,
    });
  })
);

export const V12_C06_RESIDUAL_REWARD_MAP: Readonly<Record<string, V12C06ResidualEnemyRewardConfig>> =
  Object.freeze(Object.fromEntries(RESIDUAL_ENEMY_REWARD_LIST.map((r) => [r.monsterId, Object.freeze(r)])));

export interface V12C06RegionBossMechanismConfig {
  bossId: Volume12C06RegionBossId;
  name: string;
  zoneId: Volume12C06PurificationZoneId;
  summary: string;
  erosionAndBadEndingBoundary: string;
  parameters: Readonly<Record<string, number | readonly number[]>>;
}

export const V12_C06_REGION_BOSS_MECH_MAP: Readonly<
  Record<Volume12C06RegionBossId, V12C06RegionBossMechanismConfig>
> = Object.freeze(
  Object.fromEntries(
    frozen17BossMechs.mechanisms.map((m) => [
      m.bossId,
      Object.freeze({
        bossId: m.bossId as Volume12C06RegionBossId,
        name: m.name,
        zoneId: m.mapCode as Volume12C06PurificationZoneId,
        summary: m.summary,
        erosionAndBadEndingBoundary: m.erosionAndBadEndingBoundary,
        parameters: Object.freeze({ ...m.parameters } as unknown as Record<string, number | readonly number[]>),
      }),
    ])
  ) as Record<Volume12C06RegionBossId, V12C06RegionBossMechanismConfig>
);

export const V12_C06_REGION_BOSS_ZONE_MAP: Readonly<
  Record<Volume12C06RegionBossId, Volume12C06PurificationZoneId>
> = Object.freeze({
  c06_boss_ember_aggregate: 'EX-01',
  c06_boss_myriad_burial_spirit: 'EX-02',
  c06_boss_primordial_guixu_beast: 'EX-03',
  c06_boss_myriad_annihilation_avatar: 'EX-04',
});

/**
 * WP-B03 & WP-B12: Formal production registration of 16 residual enemies + 4 region bosses
 * directly from frozen configs `15-residual-enemy-registry.json` & `16-region-boss-stat-config.json`.
 * All 20 entities carry `isV12C06Entity: true` to bypass legacy global monster calibration (ANC-01).
 */
export const VOLUME12_C06_MONSTERS: Readonly<Record<string, MonsterDefinition>> = Object.freeze(
  Object.fromEntries([
    ...frozen15Enemies.enemies.map((e) => {
      const def: MonsterDefinition = {
        id: e.monsterId,
        name: e.name,
        mapId: e.mapId,
        tier: e.monsterCategory === 'elite' ? 'elite' : 'normal',
        level: 300 + e.purificationTier * 5 + (e.monsterCategory === 'elite' ? 3 : 0),
        hp: e.stats.hp,
        atk: e.stats.atk,
        def: e.stats.def,
        attackSpeed: e.stats.attackSpeed,
        hitRate: e.stats.hitRate,
        dodgeRate: e.stats.dodgeRate,
        ignoreDefRate: e.stats.ignoreDefRate,
        critDmgReduction: e.stats.critDmgReduction,
        respawnSec: e.stats.respawnSec,
        xpReward: 0,
        cultivationReward: 0,
        copperReward: [0, 0],
        drops: [],
        description: `第十二卷【诸世净化·${e.mapCode}】黑暗本源残余（${e.monsterCategory === 'elite' ? '精英' : '常规'}）。${e.independentMechanism}`,
        modId: 'perfect_zhetian',
        isV12C06Entity: true,
      };
      return [e.monsterId, Object.freeze(def)] as const;
    }),
    ...frozen16BossStats.bosses.map((b) => {
      const zoneId = b.mapCode as Volume12C06PurificationZoneId;
      const mapId = V12_C06_MAP_CODE_TO_ID[zoneId];
      const mech = V12_C06_REGION_BOSS_MECH_MAP[b.bossId as Volume12C06RegionBossId];
      const def: MonsterDefinition = {
        id: b.bossId,
        name: b.name,
        mapId,
        tier: 'boss',
        level: 310 + b.purificationTier * 10,
        hp: b.frozenStats.hp,
        atk: b.frozenStats.atk,
        def: b.frozenStats.def,
        attackSpeed: b.frozenStats.attackSpeed,
        hitRate: b.frozenStats.hitRate,
        dodgeRate: b.frozenStats.dodgeRate,
        ignoreDefRate: b.frozenStats.ignoreDefRate,
        critDmgReduction: b.frozenStats.critDmgReduction,
        respawnSec: b.frozenStats.respawnSec,
        xpReward: 0,
        cultivationReward: 0,
        copperReward: [0, 0],
        drops: [],
        description: `第十二卷【诸世净化·${zoneId}】区域首领。${mech.summary}`,
        v12MechanismTag: mech.summary,
        modId: 'perfect_zhetian',
        isV12C06Entity: true,
      };
      return [b.bossId, Object.freeze(def)] as const;
    }),
  ])
);

// ============================================================================
// IMPL-D (WP-D02 / WP-D03 / WP-D08 ~ WP-D13 / WP-D18):
// Four-Tier Copper Coffin Frozen Stats, Gates, Mechanisms, Rewards & Runtime Builder
// ============================================================================

export interface V12C06CopperCoffinTierStatConfig {
  readonly tier: Volume12C06CopperCoffinTier;
  readonly code: 'I' | 'II' | 'III' | 'IV';
  readonly name: string;
  readonly stageCount: 1 | 2 | 3 | 4;
  readonly targetTtkSecRange: readonly [number, number];
  readonly stats: Readonly<{
    hp: number;
    atk: number;
    def: number;
    attackSpeed: number;
    hitRate: number;
    dodgeRate: number;
    ignoreDefRate: number;
    ignoreDodgeRate: number;
    critDmgReduction: number;
  }>;
}

export interface V12C06CopperCoffinTierGateConfig {
  readonly tier: Volume12C06CopperCoffinTier;
  readonly code: 'I' | 'II' | 'III' | 'IV';
  readonly name: string;
  readonly requires: readonly string[];
  readonly directPostTrueEndingEntry: boolean;
  readonly exQ08CanonicalChainRequired: boolean;
  readonly onlineOnly: true;
}

export interface V12C06CopperCoffinThresholdTrigger {
  readonly atHpPct: number;
  readonly maxHpRatio: number;
  readonly name: string;
}

export interface V12C06CopperCoffinTierMechConfig {
  readonly tier: Volume12C06CopperCoffinTier;
  readonly code: 'I' | 'II' | 'III' | 'IV';
  readonly name: string;
  readonly stageCount: 1 | 2 | 3 | 4;
  readonly phaseThresholdsPct: readonly number[];
  readonly outputSuppress?: Readonly<{
    intervalSec: number;
    ratio: number;
    durationSec: number;
    name: string;
  }>;
  readonly quakeBurst?: Readonly<{
    intervalSec: number;
    atkMult: number;
    name: string;
  }>;
  readonly recoverySuppress?: Readonly<{
    intervalSec: number;
    ratio: number;
    durationSec: number;
    name: string;
  }>;
  readonly counterAttack?: Readonly<{
    maxTriggers: number;
    intervalSec: number;
    playerMaxHpRatio: number;
    name: string;
  }>;
  readonly shieldTriggers: readonly V12C06CopperCoffinThresholdTrigger[];
  readonly healTriggers: readonly V12C06CopperCoffinThresholdTrigger[];
  readonly finalStageAtkBoostPct: number;
}

export interface V12C06CopperCoffinTierRewardConfig {
  readonly tier: Volume12C06CopperCoffinTier;
  readonly code: 'I' | 'II' | 'III' | 'IV';
  readonly firstClearAttrPoints: number;
  readonly firstClearUnits: number;
  readonly repeatAttrPoints: number;
  readonly repeatUnits: number;
  readonly copperCoffinMarks: number;
  readonly sharedRespawnSec: number;
  readonly futureEquipmentDropRate: number;
  readonly firstClearRewardSourceId: string;
  readonly repeatRewardSourceId: string;
}

export const V12_C06_COPPER_COFFIN_FIRST_CLEAR_TOTAL_POINTS =
  frozen27CoffinRespawn.firstClearTotalPoints;

export const V12_C06_COPPER_COFFIN_TIER_STATS: Readonly<
  Record<Volume12C06CopperCoffinTier, V12C06CopperCoffinTierStatConfig>
> = Object.freeze(
  Object.fromEntries(
    frozen23CoffinStats.tiers.map((t) => [
      t.tier as Volume12C06CopperCoffinTier,
      Object.freeze({
        tier: t.tier as Volume12C06CopperCoffinTier,
        code: t.code as 'I' | 'II' | 'III' | 'IV',
        name: t.name,
        stageCount: t.stageCount as 1 | 2 | 3 | 4,
        targetTtkSecRange: Object.freeze([t.targetTtkRangeSec[0], t.targetTtkRangeSec[1]] as const),
        stats: Object.freeze({
          hp: t.hp,
          atk: t.atk,
          def: t.def,
          attackSpeed: t.attackSpeed,
          hitRate: t.hitRate,
          dodgeRate: t.dodgeRate,
          ignoreDefRate: t.ignoreDefRate,
          ignoreDodgeRate: t.ignoreDodgeRate,
          critDmgReduction: t.critDmgReduction,
        }),
      }),
    ])
  ) as Record<Volume12C06CopperCoffinTier, V12C06CopperCoffinTierStatConfig>
);

export const V12_C06_COPPER_COFFIN_TIER_GATES: Readonly<
  Record<Volume12C06CopperCoffinTier, V12C06CopperCoffinTierGateConfig>
> = Object.freeze(
  Object.fromEntries(
    frozen24CoffinGates.tiers.map((g) => [
      g.tier as Volume12C06CopperCoffinTier,
      Object.freeze({
        tier: g.tier as Volume12C06CopperCoffinTier,
        code: g.code as 'I' | 'II' | 'III' | 'IV',
        name: g.name,
        requires: Object.freeze([...g.prerequisites]),
        directPostTrueEndingEntry: Boolean(g.directPostTrueEndingEntry),
        exQ08CanonicalChainRequired: Boolean(g.exQ08CanonicalChainRequired),
        onlineOnly: true as const,
      }),
    ])
  ) as Record<Volume12C06CopperCoffinTier, V12C06CopperCoffinTierGateConfig>
);

export const V12_C06_COPPER_COFFIN_TIER_MECHS: Readonly<
  Record<Volume12C06CopperCoffinTier, V12C06CopperCoffinTierMechConfig>
> = Object.freeze(
  Object.fromEntries(
    frozen25CoffinMechs.tiers.map((m) => {
      const tierNum = m.tier as Volume12C06CopperCoffinTier;
      const raw = m.mechanisms as {
        outputSuppress?: { intervalSec: number; ratio: number; durationSec: number; name: string };
        quakeBurst?: { intervalSec: number; atkMult: number; name: string };
        recoverySuppress?: { intervalSec: number; ratio: number; durationSec: number; name: string };
        counterAttack?: { maxTriggers: number; intervalSec: number; playerMaxHpRatio: number; name: string };
        shieldTriggers?: { atHpPct: number; maxHpRatio: number; name: string }[];
        healTriggers?: { atHpPct: number; maxHpRatio: number; name: string }[];
        finalStageAtkBoostPct?: number;
      };
      return [
        tierNum,
        Object.freeze({
          tier: tierNum,
          code: m.code as 'I' | 'II' | 'III' | 'IV',
          name: V12_C06_COPPER_COFFIN_TIER_STATS[tierNum].name,
          stageCount: m.stageCount as 1 | 2 | 3 | 4,
          phaseThresholdsPct: Object.freeze([...m.phaseThresholdsPct]),
          outputSuppress: raw.outputSuppress ? Object.freeze({ ...raw.outputSuppress }) : undefined,
          quakeBurst: raw.quakeBurst ? Object.freeze({ ...raw.quakeBurst }) : undefined,
          recoverySuppress: raw.recoverySuppress ? Object.freeze({ ...raw.recoverySuppress }) : undefined,
          counterAttack: raw.counterAttack ? Object.freeze({ ...raw.counterAttack }) : undefined,
          shieldTriggers: Object.freeze((raw.shieldTriggers ?? []).map((s) => Object.freeze({ ...s }))),
          healTriggers: Object.freeze((raw.healTriggers ?? []).map((h) => Object.freeze({ ...h }))),
          finalStageAtkBoostPct: Number(raw.finalStageAtkBoostPct ?? 0),
        }),
      ];
    })
  ) as Record<Volume12C06CopperCoffinTier, V12C06CopperCoffinTierMechConfig>
);

const ROMAN_TO_TIER: Readonly<Record<string, Volume12C06CopperCoffinTier>> = Object.freeze({
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
});

export const V12_C06_COPPER_COFFIN_TIER_REWARDS: Readonly<
  Record<Volume12C06CopperCoffinTier, V12C06CopperCoffinTierRewardConfig>
> = Object.freeze(
  Object.fromEntries(
    frozen27CoffinRespawn.tiers.map((r) => {
      const tierNum = ROMAN_TO_TIER[r.tier] ?? 1;
      return [
        tierNum,
        Object.freeze({
          tier: tierNum,
          code: r.tier as 'I' | 'II' | 'III' | 'IV',
          firstClearAttrPoints: r.firstClearPoints,
          firstClearUnits: r.firstClearPoints * 10,
          repeatAttrPoints: r.repeatPoints,
          repeatUnits: r.repeatPoints * 10,
          copperCoffinMarks: r.marks,
          sharedRespawnSec: r.sharedRespawnSec,
          futureEquipmentDropRate: r.randomAnyPieceDropRate,
          firstClearRewardSourceId: `c06_rew_coffin_tier_${tierNum}_first`,
          repeatRewardSourceId: `c06_rew_coffin_tier_${tierNum}_repeat`,
        }),
      ];
    })
  ) as Record<Volume12C06CopperCoffinTier, V12C06CopperCoffinTierRewardConfig>
);

export const V12_C06_COPPER_COFFIN_SAFETY_GUARANTEES = Object.freeze({
  ...frozen25CoffinMechs.safetyGuarantees,
});

/**
 * WP-D03: Construct a runtime MonsterDefinition for `special_boss_copper_coffin_lord` at Tier 1..4
 * using strictly frozen stats (never legacy 3.14e39, never legacy drops, never global calibration).
 */
export function buildV12C06CopperCoffinRuntimeMonster(
  baseMonster: MonsterDefinition,
  tier: Volume12C06CopperCoffinTier,
  entryMapId?: string
): MonsterDefinition {
  const statCfg = V12_C06_COPPER_COFFIN_TIER_STATS[tier];
  const rewCfg = V12_C06_COPPER_COFFIN_TIER_REWARDS[tier];
  return {
    ...baseMonster,
    id: V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
    name: `三世铜棺之主·${statCfg.code}档【${statCfg.name}】`,
    title: `祭道之上 · 四档终极试炼 ${statCfg.code}档（${statCfg.stageCount}阶段）`,
    mapId:
      entryMapId && isV12C06CopperCoffinEntryMapId(entryMapId)
        ? entryMapId
        : V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
    hp: statCfg.stats.hp,
    atk: statCfg.stats.atk,
    def: statCfg.stats.def,
    attackSpeed: statCfg.stats.attackSpeed,
    hitRate: statCfg.stats.hitRate,
    dodgeRate: statCfg.stats.dodgeRate,
    ignoreDefRate: statCfg.stats.ignoreDefRate,
    ignoreDodgeRate: statCfg.stats.ignoreDodgeRate,
    critDmgReduction: statCfg.stats.critDmgReduction,
    respawnSec: rewCfg.sharedRespawnSec,
    xpReward: 0,
    petXpReward: '0',
    cultivationReward: 0,
    copperReward: [0, 0],
    spiritStoneChance: 0,
    drops: [],
    isV12C06Entity: true,
  };
}

// =========================================================================
// Stage XII-CONTENT-06-IMPL-E: Terminal Equipment, Resonance, Strengthening,
// Beyond Pill Brackets, C06 12 Achievements, 4 Legacy V12 Backfill, Memorial
// =========================================================================

export const V12_C06_TERMINAL_SET_NAME = '三世归一·超脱道装' as const;

export const V12_C06_TERMINAL_EQUIPMENT_IDS: readonly Volume12C06TerminalEquipmentId[] = Object.freeze([
  'eq_mod_three_era_copper_coffin',
  'eq_v12_c06_past_dao_crown',
  'eq_v12_c06_present_dao_robe',
  'eq_v12_c06_future_dao_boots',
  'eq_v12_c06_wan_dao_origin_ring',
  'eq_v12_c06_three_era_origin_pendant',
]);

export const V12_C06_TERMINAL_EQUIPMENT_ID_SET: ReadonlySet<string> = new Set(
  V12_C06_TERMINAL_EQUIPMENT_IDS
);

export function isV12C06TerminalEquipmentId(
  itemId: string | null | undefined
): itemId is Volume12C06TerminalEquipmentId {
  return typeof itemId === 'string' && V12_C06_TERMINAL_EQUIPMENT_ID_SET.has(itemId);
}

export interface V12C06TerminalEquipmentFrozenSpec {
  readonly id: Volume12C06TerminalEquipmentId;
  readonly name: string;
  readonly slot: 'weapon' | 'helmet' | 'top' | 'shoes' | 'ring1' | 'necklace';
  readonly exchangeMarks: number;
  readonly v12GearResonanceTier: 3;
  readonly baseStats: Readonly<Record<string, number>>;
}

const CANONICAL_TERMINAL_NAMES: Record<Volume12C06TerminalEquipmentId, string> = {
  eq_mod_three_era_copper_coffin: '三世铜棺',
  eq_v12_c06_past_dao_crown: '过去道冠',
  eq_v12_c06_present_dao_robe: '现在道衣',
  eq_v12_c06_future_dao_boots: '未来道靴',
  eq_v12_c06_wan_dao_origin_ring: '万道归源戒',
  eq_v12_c06_three_era_origin_pendant: '三世同源坠',
};

export const V12_C06_TERMINAL_EQUIPMENT_SPECS: Readonly<
  Record<Volume12C06TerminalEquipmentId, V12C06TerminalEquipmentFrozenSpec>
> = Object.freeze(
  Object.fromEntries(
    frozen28Gear.pieces.map((p) => {
      const id = p.id as Volume12C06TerminalEquipmentId;
      return [
        id,
        Object.freeze({
          id,
          name: CANONICAL_TERMINAL_NAMES[id] ?? p.name,
          slot: p.slot as V12C06TerminalEquipmentFrozenSpec['slot'],
          exchangeMarks: p.exchangeMarks,
          v12GearResonanceTier: 3 as const,
          baseStats: Object.freeze({ ...p.baseStats }),
        }),
      ];
    })
  ) as unknown as Record<Volume12C06TerminalEquipmentId, V12C06TerminalEquipmentFrozenSpec>
);

export const V12_C06_TERMINAL_EQUIPMENT_EXCHANGE_COSTS: Readonly<
  Record<Volume12C06TerminalEquipmentId, number>
> = Object.freeze(
  Object.fromEntries(
    frozen29GearDropExchange.exchangeCosts.map((c) => [c.itemId, c.markCost])
  ) as Record<Volume12C06TerminalEquipmentId, number>
);

export const V12_C06_TERMINAL_EQUIPMENT_TOTAL_EXCHANGE_MARKS =
  frozen29GearDropExchange.totalExchangeMarks;

export const V12_C06_TERMINAL_EQUIPMENT_DROP_RATES_BY_TIER: Readonly<
  Record<Volume12C06CopperCoffinTier, number>
> = Object.freeze({
  1: frozen29GearDropExchange.randomDropRatesByTier.I,
  2: frozen29GearDropExchange.randomDropRatesByTier.II,
  3: frozen29GearDropExchange.randomDropRatesByTier.III,
  4: frozen29GearDropExchange.randomDropRatesByTier.IV,
});

export const V12_C06_TERMINAL_EQUIPMENT_DUPLICATE_SALVAGE_MARKS =
  frozen29GearDropExchange.duplicateSalvageMarks;

export const V12_C06_TERMINAL_EQUIPMENT_RESONANCE_TIERS = Object.freeze(
  frozen30GearResonance.resonanceTiers.map((t) =>
    Object.freeze({
      pieces: t.pieces,
      additivePct: t.additivePct,
      cumulativePct: t.cumulativePct,
    })
  )
);

export const V12_C06_TERMINAL_EQUIPMENT_STRENGTHENING_MAX_LEVEL = frozen31GearStrengthen.maxLevel;

export interface V12C06TerminalStrengthenLevelCost {
  readonly level: number;
  readonly essence: number;
  readonly shard: number;
  readonly law: number;
  readonly wandao: number;
}

export const V12_C06_TERMINAL_EQUIPMENT_STRENGTHENING_COSTS: readonly V12C06TerminalStrengthenLevelCost[] =
  Object.freeze(
    frozen31GearStrengthen.perLevelCostsPerPiece.map((row) =>
      Object.freeze({
        level: row.level,
        essence: row.essence,
        shard: row.shard,
        law: row.law,
        wandao: row.wandao,
      })
    )
  );

export const V12_C06_TERMINAL_STRENGTHENING_SINGLE_TOTAL = Object.freeze({
  ...frozen31GearStrengthen.singlePieceTotalToPlus20,
});

export const V12_C06_TERMINAL_STRENGTHENING_SIX_PIECES_TOTAL = Object.freeze({
  ...frozen31GearStrengthen.sixPiecesTotalToPlus20,
});

export interface V12C06BeyondPillBracket {
  readonly fromInclusive: number;
  readonly toInclusive: number;
  readonly shard: number;
  readonly law: number;
  readonly wandao: number;
}

export const V12_C06_BEYOND_PILL_BRACKETS: readonly V12C06BeyondPillBracket[] = Object.freeze(
  frozen22Pills.brackets.map((b) =>
    Object.freeze({
      fromInclusive: b.fromInclusive,
      toInclusive: b.toInclusive,
      shard: b.shard,
      law: b.law,
      wandao: b.wandao,
    })
  )
);

export const V12_C06_BEYOND_PILL_FULL_510_COST = Object.freeze({
  ...frozen22Pills.full510TotalCost,
});

export const V12_C06_MEMORIAL_ITEM_ID = frozen33Achievements.zeroStatMemorialItem.itemId;
export const V12_C06_ZERO_STAT_TITLES: readonly string[] = Object.freeze([
  ...frozen33Achievements.zeroStatTitles,
]);

export interface V12C06AchievementDef {
  readonly id: string;
  readonly title: string;
  readonly condition: string;
  readonly rewardSourceId: string;
  readonly rewardPoints: number;
  readonly rewardUnits: number;
}

export const V12_C06_ACHIEVEMENTS: readonly V12C06AchievementDef[] = Object.freeze(
  frozen33Achievements.newAchievements.map((a) => {
    const row = V12_C06_REWARD_ROW_MAP[a.rewardSourceId];
    const pts = row ? row.oneTimePoints : 0;
    const units = row ? Math.round(row.oneTimePoints * 10) : 0;
    return Object.freeze({
      id: a.id,
      title: a.title,
      condition: a.condition,
      rewardSourceId: a.rewardSourceId,
      rewardPoints: pts,
      rewardUnits: units,
    });
  })
);

export const V12_C06_ACHIEVEMENT_MAP: Readonly<Record<string, V12C06AchievementDef>> = Object.freeze(
  Object.fromEntries(V12_C06_ACHIEVEMENTS.map((a) => [a.id, a]))
);

export interface V12C06LegacyBaseAchievementBackfillDef {
  readonly achievementId: string;
  readonly title: string;
  readonly rewardCopper: number;
  readonly rewardNormalAttrPoints: number;
}

export const V12_C06_LEGACY_BASE_ACHIEVEMENT_BACKFILL: readonly V12C06LegacyBaseAchievementBackfillDef[] =
  Object.freeze(
    frozen33Achievements.legacyV12BaseAchievementBackfill.details.historicalAchievements.map((h) =>
      Object.freeze({
        achievementId: h.achievementId,
        title: h.title,
        rewardCopper: h.rewardCopper,
        rewardNormalAttrPoints: h.rewardNormalAttrPoints,
      })
    )
  );

export const V12_C06_LEGACY_BASE_ACHIEVEMENT_BACKFILL_TOTAL_COPPER =
  frozen33Achievements.legacyV12BaseAchievementBackfill.totalCopper;
export const V12_C06_LEGACY_BASE_ACHIEVEMENT_BACKFILL_TOTAL_ATTR_POINTS =
  frozen33Achievements.legacyV12BaseAchievementBackfill.totalNormalAttrPoints;

/**
 * WP-E04 / WP-E22: 5 new terminal equipment pieces (excluding legacy `eq_mod_three_era_copper_coffin`,
 * which is updated in place in `endgameBossData.ts` to avoid duplicate ID registration) + 1 zero-stat memorial item.
 */
export const V12_C06_TERMINAL_EQUIPMENT_ITEMS: Record<string, ItemDefinition> = {
  eq_v12_c06_past_dao_crown: {
    id: 'eq_v12_c06_past_dao_crown',
    name: '过去道冠',
    category: 'equipment',
    rarity: 'primordial',
    slot: 'helmet',
    reqRealmIndex: 29,
    v12GearResonanceTier: 3,
    description: '【三世归一·超脱道装】头部。铭刻过去纪元古史之冠，与其余五件共鸣可触发三世归一套装加成。',
    sellPrice: 500000000,
    stackable: false,
    baseStats: { ...V12_C06_TERMINAL_EQUIPMENT_SPECS.eq_v12_c06_past_dao_crown.baseStats },
    sourceHint: '三世铜棺四档试炼随机掉落或 40 枚铜棺印记兑换（三世归一·超脱道装）',
    modId: 'perfect_zhetian',
  },
  eq_v12_c06_present_dao_robe: {
    id: 'eq_v12_c06_present_dao_robe',
    name: '现在道衣',
    category: 'equipment',
    rarity: 'primordial',
    slot: 'top',
    reqRealmIndex: 29,
    v12GearResonanceTier: 3,
    description: '【三世归一·超脱道装】上衣。镇压当世万界静默的纪元道衣。',
    sellPrice: 600000000,
    stackable: false,
    baseStats: { ...V12_C06_TERMINAL_EQUIPMENT_SPECS.eq_v12_c06_present_dao_robe.baseStats },
    sourceHint: '三世铜棺四档试炼随机掉落或 50 枚铜棺印记兑换（三世归一·超脱道装）',
    modId: 'perfect_zhetian',
  },
  eq_v12_c06_future_dao_boots: {
    id: 'eq_v12_c06_future_dao_boots',
    name: '未来道靴',
    category: 'equipment',
    rarity: 'primordial',
    slot: 'shoes',
    reqRealmIndex: 29,
    v12GearResonanceTier: 3,
    description: '【三世归一·超脱道装】鞋子。踏足未来无源之岸的超脱道履。',
    sellPrice: 450000000,
    stackable: false,
    baseStats: { ...V12_C06_TERMINAL_EQUIPMENT_SPECS.eq_v12_c06_future_dao_boots.baseStats },
    sourceHint: '三世铜棺四档试炼随机掉落或 35 枚铜棺印记兑换（三世归一·超脱道装）',
    modId: 'perfect_zhetian',
  },
  eq_v12_c06_wan_dao_origin_ring: {
    id: 'eq_v12_c06_wan_dao_origin_ring',
    name: '万道归源戒',
    category: 'equipment',
    rarity: 'primordial',
    slot: 'ring1',
    reqRealmIndex: 29,
    v12GearResonanceTier: 3,
    description: '【三世归一·超脱道装】戒指。收敛万道法则归流一戒。',
    sellPrice: 550000000,
    stackable: false,
    baseStats: { ...V12_C06_TERMINAL_EQUIPMENT_SPECS.eq_v12_c06_wan_dao_origin_ring.baseStats },
    sourceHint: '三世铜棺四档试炼随机掉落或 45 枚铜棺印记兑换（三世归一·超脱道装）',
    modId: 'perfect_zhetian',
  },
  eq_v12_c06_three_era_origin_pendant: {
    id: 'eq_v12_c06_three_era_origin_pendant',
    name: '三世同源坠',
    category: 'equipment',
    rarity: 'primordial',
    slot: 'necklace',
    reqRealmIndex: 29,
    v12GearResonanceTier: 3,
    description: '【三世归一·超脱道装】吊坠。映照过去、现在、未来三世同源之坠。',
    sellPrice: 550000000,
    stackable: false,
    baseStats: { ...V12_C06_TERMINAL_EQUIPMENT_SPECS.eq_v12_c06_three_era_origin_pendant.baseStats },
    sourceHint: '三世铜棺四档试炼随机掉落或 45 枚铜棺印记兑换（三世归一·超脱道装）',
    modId: 'perfect_zhetian',
  },
  item_v12_c06_eternal_sacrifice_token: {
    id: 'item_v12_c06_eternal_sacrifice_token',
    name: '万古终祭·寂灭之证',
    category: 'material',
    rarity: 'primordial',
    description: '通过三世铜棺 IV 档终极试炼所获零属性纪念信物：不可出售、不可堆叠、不可作为成长材料消耗，不提供任何战斗属性。',
    sellPrice: 0,
    stackable: false,
    sourceHint: '三世铜棺 IV 档终极试炼通关纪念（零属性）',
    modId: 'perfect_zhetian',
  },
};
