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
import frozen18Rewards from '../../../docs/design/volume12/content06/frozen/18-unified-reward-source-registry.json';
import frozen19Budget from '../../../docs/design/volume12/content06/frozen/19-once-and-repeat-reward-budget.json';
import frozen20Materials from '../../../docs/design/volume12/content06/frozen/20-material-registry.json';
import frozen22Pills from '../../../docs/design/volume12/content06/frozen/22-beyond-pill-cap-and-cost-config.json';
import frozen23CoffinStats from '../../../docs/design/volume12/content06/frozen/23-copper-coffin-tier-stat-config.json';
import frozen24CoffinGates from '../../../docs/design/volume12/content06/frozen/24-copper-coffin-tier-gate-config.json';
import frozen26ThreeEra from '../../../docs/design/volume12/content06/frozen/26-three-era-preparation-config.json';
import frozen27CoffinRespawn from '../../../docs/design/volume12/content06/frozen/27-copper-coffin-reward-and-respawn-config.json';
import frozen28Gear from '../../../docs/design/volume12/content06/frozen/28-terminal-equipment-stat-config.json';
import frozen32Migration from '../../../docs/design/volume12/content06/frozen/32-legacy-equipment-and-pill-migration.json';
import frozen33Achievements from '../../../docs/design/volume12/content06/frozen/33-achievement-and-memorial-config.json';
import frozen35SaveAuth from '../../../docs/design/volume12/content06/frozen/35-save-and-settlement-authority-config.json';
import frozen37IdRecon from '../../../docs/design/volume12/content06/frozen/37-production-id-reconciliation.json';
import frozen40Validation from '../../../docs/design/volume12/content06/frozen/40-frozen-config-validation-report.json';

import type {
  ExplorationNodeDefinition,
  ItemDefinition,
  MapDefinition,
  PuzzleDefinition,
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
