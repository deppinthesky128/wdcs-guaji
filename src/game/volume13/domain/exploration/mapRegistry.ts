/**
 * WP-01: Volume 13 Map Registry (32 Official + 8 Hidden = 40 Maps; 6 Reconstructed Worlds Separate)
 * & 560 Mutually-Exclusive Exploration Node Budget Contract.
 * Zero runtime dependency on docs/ — inherits exclusively from compiled V13Registry.
 */

import { V13Registry } from '../../registry';
import type {
  V13ExploreNodeCategory,
  V13PermissionLevel,
  V13RealmStage,
  V13WorldStateMode,
} from '../../types';

export interface V13MapContract {
  readonly mapId: string;
  readonly name: string;
  readonly chapter: number;
  readonly kind: 'official' | 'hidden';
  readonly requiredForNormalMainline: boolean;
  readonly isSafeHub: boolean;
  readonly isUltimateTrialEntry: boolean;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly openStatus: 'OPEN' | 'PENDING_CONTENT';
  readonly allowedWorldStates: readonly V13WorldStateMode[];
}

export interface V13ReconstructedWorldContract {
  readonly worldId: string;
  readonly name: string;
  readonly excludedFrom40Maps: true;
  readonly preT12OutputStrictlyProhibited: true;
  readonly openStatus: 'PENDING_CONTENT';
}

export interface V13ExploreNodeContract {
  readonly nodeId: string;
  readonly mapId: string;
  readonly category: V13ExploreNodeCategory;
  readonly requiredWorldState: V13WorldStateMode;
  readonly onlineOnly: boolean;
  readonly repeatable: boolean;
  readonly countsTowardOneTimeCompletion: boolean;
  readonly isHiddenNode: boolean;
  readonly openStatus: 'PENDING_CONTENT';
  readonly budgetPlaceholder: true;
  readonly emitsCompletionEventId: string | null;
}

/** Exact frozen 560 mutually exclusive exploration node budget breakdown */
export const V13_EXPLORE_NODE_BUDGET: Readonly<Record<V13ExploreNodeCategory, number>> = Object.freeze({
  regular: 160,
  echo: 80,
  fate: 64,
  dao: 64,
  void: 56,
  mechanism: 48,
  hidden: 48,
  repeatable: 40,
});

export const V13_EXPLORE_NODE_BUDGET_TOTAL = 560 as const;

const CHAPTER_TO_PERMISSION: Record<number, V13PermissionLevel> = {
  1: 'Q0',
  2: 'Q1',
  3: 'Q3',
  4: 'Q5',
  5: 'Q7',
  6: 'Q8',
  7: 'Q9',
  8: 'Q10',
};

const CHAPTER_TO_STAGE: Record<number, V13RealmStage> = {
  1: 'T00',
  2: 'T01',
  3: 'T02',
  4: 'T04',
  5: 'T05',
  6: 'T07',
  7: 'T08',
  8: 'T10',
};

const CONTENT_01_OPEN_MAP_IDS = new Set(['XIII-01', 'XIII-02', 'XIII-03', 'XIII-04']);
const CONTENT_02_OPEN_MAP_IDS = new Set(['XIII-05', 'XIII-06', 'XIII-07', 'XIII-08']);
const CONTENT_03_OPEN_MAP_IDS = new Set(['XIII-09', 'XIII-10', 'XIII-11', 'XIII-12']);
const CONTENT_04_OPEN_MAP_IDS = new Set(['XIII-13', 'XIII-14', 'XIII-15', 'XIII-16']);
const CONTENT_05_OPEN_MAP_IDS = new Set(['XIII-17', 'XIII-18', 'XIII-19', 'XIII-20']);

/**
 * D40: Single canonical map name authority across all 40 Volume 13 maps (32 official + 8 hidden).
 * Derived exclusively from compiled frozen V13Registry; production contracts, chapters, UI & quests
 * MUST reference this authority rather than maintaining independent conflicting map titles.
 */
export const V13_CANONICAL_MAP_NAMES: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries([
    ...V13Registry.officialMaps.map((m) => [m.id, m.name] as const),
    ...V13Registry.hiddenMaps.map((m) => [m.id, m.name] as const),
  ])
);

export function getCanonicalV13MapName(mapId: string): string {
  const canonical = V13_CANONICAL_MAP_NAMES[mapId];
  if (!canonical) {
    throw new Error(`ERR_V13_UNKNOWN_CANONICAL_MAP_ID: ${mapId}`);
  }
  return canonical;
}

export const V13_OFFICIAL_MAP_CONTRACTS: readonly V13MapContract[] = Object.freeze(
  V13Registry.officialMaps.map((m) => {
    const isSafeHub = m.id === 'XIII-32';
    const isUltimateTrialEntry = m.id === 'XIII-31';
    const chapter = m.chapter ?? 1;
    const isCh1Open = CONTENT_01_OPEN_MAP_IDS.has(m.id);
    const isCh2Open = CONTENT_02_OPEN_MAP_IDS.has(m.id);
    const isCh3Open = CONTENT_03_OPEN_MAP_IDS.has(m.id);
    const isCh4Open = CONTENT_04_OPEN_MAP_IDS.has(m.id);
    const isCh5Open = CONTENT_05_OPEN_MAP_IDS.has(m.id);
    const reqPerm: V13PermissionLevel = isSafeHub
      ? 'Q0'
      : isUltimateTrialEntry
        ? 'Q11'
        : CHAPTER_TO_PERMISSION[chapter] ?? 'Q0';
    const reqStage: V13RealmStage = isSafeHub
      ? 'T00'
      : isUltimateTrialEntry
        ? 'T12'
        : m.id === 'XIII-17'
          ? 'T04'
          : CHAPTER_TO_STAGE[chapter] ?? 'T00';
    const allowedStates: readonly V13WorldStateMode[] = isSafeHub
      ? ['present']
      : isUltimateTrialEntry
        ? ['present', 'void']
        : chapter >= 5
          ? ['present', 'past', 'future', 'void']
          : chapter >= 2
            ? ['present', 'past', 'future']
            : ['present'];
    return Object.freeze({
      mapId: m.id,
      name: m.name,
      chapter,
      kind: 'official' as const,
      requiredForNormalMainline: !isUltimateTrialEntry && !isSafeHub,
      isSafeHub,
      isUltimateTrialEntry,
      requiredStage: reqStage,
      requiredPermission: reqPerm,
      openStatus: isSafeHub || isCh1Open || isCh2Open || isCh3Open || isCh4Open || isCh5Open ? ('OPEN' as const) : ('PENDING_CONTENT' as const),
      allowedWorldStates: allowedStates,
    });
  })
);

export const V13_HIDDEN_MAP_CONTRACTS: readonly V13MapContract[] = Object.freeze(
  V13Registry.hiddenMaps.map((m) => {
    const chapter = m.chapter ?? 2;
    return Object.freeze({
      mapId: m.id,
      name: m.name,
      chapter,
      kind: 'hidden' as const,
      requiredForNormalMainline: false,
      isSafeHub: false,
      isUltimateTrialEntry: false,
      requiredStage: CHAPTER_TO_STAGE[chapter] ?? 'T01',
      requiredPermission: CHAPTER_TO_PERMISSION[chapter] ?? 'Q2',
      openStatus: 'PENDING_CONTENT' as const,
      allowedWorldStates: ['present', 'past', 'future', 'void'] as const,
    });
  })
);

/** All 40 maps (32 official + 8 hidden); 6 reconstructed worlds are strictly excluded */
export const V13_ALL_MAP_CONTRACTS: readonly V13MapContract[] = Object.freeze([
  ...V13_OFFICIAL_MAP_CONTRACTS,
  ...V13_HIDDEN_MAP_CONTRACTS,
]);

export const V13_MAP_CONTRACT_MAP: Readonly<Record<string, V13MapContract>> = Object.freeze(
  Object.fromEntries(V13_ALL_MAP_CONTRACTS.map((m) => [m.mapId, m]))
);

/** 6 Reconstructed Worlds registered independently (NOT counted in 40 maps) */
export const V13_RECONSTRUCTED_WORLD_REGISTRY: readonly V13ReconstructedWorldContract[] = Object.freeze(
  V13Registry.worlds.map((w) =>
    Object.freeze({
      worldId: w.id,
      name: w.name,
      excludedFrom40Maps: true as const,
      preT12OutputStrictlyProhibited: true as const,
      openStatus: 'PENDING_CONTENT' as const,
    })
  )
);

/**
 * Deterministic 560-node budget contract registry across the 40 maps.
 * Explicitly flagged as `budgetPlaceholder: true` and `openStatus: 'PENDING_CONTENT'`
 * so unbuilt formal chapter content is NEVER misrepresented as completed content.
 */
function build560BudgetNodeContracts(): readonly V13ExploreNodeContract[] {
  const nodes: V13ExploreNodeContract[] = [];
  const categories: readonly {
    cat: V13ExploreNodeCategory;
    count: number;
    state: V13WorldStateMode;
    onlineOnly: boolean;
  }[] = [
    { cat: 'regular', count: V13_EXPLORE_NODE_BUDGET.regular, state: 'present', onlineOnly: false },
    { cat: 'echo', count: V13_EXPLORE_NODE_BUDGET.echo, state: 'past', onlineOnly: false },
    { cat: 'fate', count: V13_EXPLORE_NODE_BUDGET.fate, state: 'future', onlineOnly: true },
    { cat: 'dao', count: V13_EXPLORE_NODE_BUDGET.dao, state: 'present', onlineOnly: false },
    { cat: 'void', count: V13_EXPLORE_NODE_BUDGET.void, state: 'void', onlineOnly: true },
    { cat: 'mechanism', count: V13_EXPLORE_NODE_BUDGET.mechanism, state: 'present', onlineOnly: false },
    { cat: 'hidden', count: V13_EXPLORE_NODE_BUDGET.hidden, state: 'present', onlineOnly: true },
    { cat: 'repeatable', count: V13_EXPLORE_NODE_BUDGET.repeatable, state: 'present', onlineOnly: false },
  ];

  // Distribute across 30 mainline maps (XIII-01..XIII-30) + 8 hidden maps for hidden nodes
  const mainMaps = V13_OFFICIAL_MAP_CONTRACTS.filter((m) => !m.isSafeHub && !m.isUltimateTrialEntry);
  const hiddenMaps = V13_HIDDEN_MAP_CONTRACTS;

  for (const spec of categories) {
    const pool = spec.cat === 'hidden' ? [...hiddenMaps, ...mainMaps] : mainMaps;
    for (let i = 0; i < spec.count; i++) {
      const targetMap = pool[i % pool.length];
      const seq = String(i + 1).padStart(3, '0');
      const nodeId = `EN-${spec.cat.toUpperCase()}-${seq}`;
      const repeatable = spec.cat === 'repeatable';
      nodes.push(
        Object.freeze({
          nodeId,
          mapId: targetMap.mapId,
          category: spec.cat,
          requiredWorldState: spec.state,
          onlineOnly: spec.onlineOnly,
          repeatable,
          countsTowardOneTimeCompletion: !repeatable,
          isHiddenNode: spec.cat === 'hidden',
          openStatus: 'PENDING_CONTENT' as const,
          budgetPlaceholder: true as const,
          emitsCompletionEventId: null,
        })
      );
    }
  }
  return Object.freeze(nodes);
}

export const V13_EXPLORE_NODE_BUDGET_SLOTS: readonly V13ExploreNodeContract[] = build560BudgetNodeContracts();

export const V13_EXPLORE_NODE_MAP: Readonly<Record<string, V13ExploreNodeContract>> = Object.freeze(
  Object.fromEntries(V13_EXPLORE_NODE_BUDGET_SLOTS.map((n) => [n.nodeId, n]))
);
