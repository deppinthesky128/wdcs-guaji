import {
  AboveHeavensState,
  GameState,
  ModPackSaveBucket,
  XiCivilizationKey,
  XiCivilizationProgressEntry,
} from '../types';

export const CURRENT_MOD_SCHEMA_VERSION = 9;

const XI_CIVILIZATION_KEYS: XiCivilizationKey[] = [
  'forging',
  'formation',
  'cultivation',
  'life',
  'observation',
];

export function createDefaultXiCivilizationProgress(): Record<
  XiCivilizationKey,
  XiCivilizationProgressEntry
> {
  return {
    forging: { indexUnlocked: false, researchPoints: 0, discoveredNodeIds: [] },
    formation: { indexUnlocked: false, researchPoints: 0, discoveredNodeIds: [] },
    cultivation: { indexUnlocked: false, researchPoints: 0, discoveredNodeIds: [] },
    life: { indexUnlocked: false, researchPoints: 0, discoveredNodeIds: [] },
    observation: { indexUnlocked: false, researchPoints: 0, discoveredNodeIds: [] },
  };
}

export function createDefaultAboveHeavensState(): AboveHeavensState {
  return {
    enteredAt: null,
    currentChapter: 0,
    completedChapters: [],
    v11Corruption: 0,
    v11CorruptionSafeRetreats: 0,
    lastCorruptionSettledAt: null,
    v11SourceRefinement: {
      dao_heart_tempering: 0,
      source_vein_forging: 0,
      weird_bane_comprehension: 0,
      origin_barrier_array: 0,
      seal_inscription_mastery: 0,
    },
    v11RegionPurification: {},
    v11DiscoveredSourceNodes: [],
    v11CompletedSealStages: [],
    v11SourceEssence: 0,
    v11PurchasedShopCounts: {},
    v11ClearedHiddenGap: false,
    xiKeyEvents: [],
    xiClueRevisions: {},
    xiVerifiedClueCompares: [],
    xiAnomalyRecords: {},
    xiFacilityRestorations: {},
    xiCivilizationProgress: createDefaultXiCivilizationProgress(),
    observedM17Peripheral: false,
    xiEndgamePrerequisites: {
      historyTotalReview: false,
      crossRegionAnomalyComparison: false,
      ancientObservationSystemRestored: false,
      sourceInvestigationConclusion: false,
    },
    xiNamelessProjectionDefeated: false,
    canonUltimateTrueBodiesUntouched: true,
    lastActionNote: '循第十卷上苍通道坐标（flag_v11_above_heavens_coords）与仙王境门槛即可开启白玉锚界台。',
    logs: [],
  };
}

export function cloneAboveHeavensState(src?: Partial<AboveHeavensState>): AboveHeavensState {
  const base = createDefaultAboveHeavensState();
  if (!src) return base;
  const clonedRevisions: NonNullable<AboveHeavensState['xiClueRevisions']> = {};
  if (src.xiClueRevisions && typeof src.xiClueRevisions === 'object') {
    for (const [cid, list] of Object.entries(src.xiClueRevisions)) {
      if (Array.isArray(list)) {
        clonedRevisions[cid] = list.map((r) => ({ ...r }));
      }
    }
  }
  const clonedAnomalies: NonNullable<AboveHeavensState['xiAnomalyRecords']> = {};
  if (src.xiAnomalyRecords && typeof src.xiAnomalyRecords === 'object') {
    for (const [aid, rec] of Object.entries(src.xiAnomalyRecords)) {
      if (rec && typeof rec === 'object') {
        clonedAnomalies[aid] = { ...rec };
      }
    }
  }
  const clonedFacilities: NonNullable<AboveHeavensState['xiFacilityRestorations']> = {};
  if (src.xiFacilityRestorations && typeof src.xiFacilityRestorations === 'object') {
    for (const [fid, fac] of Object.entries(src.xiFacilityRestorations)) {
      if (fac && typeof fac === 'object') {
        clonedFacilities[fid] = { ...fac };
      }
    }
  }
  const clonedCivs = createDefaultXiCivilizationProgress();
  if (src.xiCivilizationProgress && typeof src.xiCivilizationProgress === 'object') {
    for (const key of XI_CIVILIZATION_KEYS) {
      const entry = src.xiCivilizationProgress[key];
      if (entry && typeof entry === 'object') {
        clonedCivs[key] = {
          indexUnlocked: Boolean(entry.indexUnlocked),
          researchPoints:
            typeof entry.researchPoints === 'number' && Number.isFinite(entry.researchPoints)
              ? Math.max(0, Math.floor(entry.researchPoints))
              : 0,
          discoveredNodeIds: Array.isArray(entry.discoveredNodeIds)
            ? Array.from(
                new Set(
                  entry.discoveredNodeIds.filter(
                    (id): id is string => typeof id === 'string' && id.length > 0
                  )
                )
              )
            : [],
        };
      }
    }
  }
  return {
    ...base,
    ...src,
    completedChapters: Array.isArray(src.completedChapters) ? [...src.completedChapters] : [],
    v11Corruption:
      typeof src.v11Corruption === 'number' && Number.isFinite(src.v11Corruption)
        ? Math.max(0, Math.min(100, src.v11Corruption))
        : 0,
    v11CorruptionSafeRetreats: Math.max(0, Math.floor(src.v11CorruptionSafeRetreats ?? 0)),
    lastCorruptionSettledAt:
      typeof src.lastCorruptionSettledAt === 'number' ? src.lastCorruptionSettledAt : null,
    v11SourceRefinement: {
      ...base.v11SourceRefinement,
      ...(src.v11SourceRefinement ?? {}),
    },
    v11RegionPurification: { ...(src.v11RegionPurification ?? {}) },
    v11DiscoveredSourceNodes: Array.isArray(src.v11DiscoveredSourceNodes)
      ? [...src.v11DiscoveredSourceNodes]
      : [],
    v11CompletedSealStages: Array.isArray(src.v11CompletedSealStages)
      ? [...src.v11CompletedSealStages]
      : [],
    v11SourceEssence: Math.max(0, Math.floor(src.v11SourceEssence ?? 0)),
    v11PurchasedShopCounts: { ...(src.v11PurchasedShopCounts ?? {}) },
    v11ClearedHiddenGap: Boolean(src.v11ClearedHiddenGap),
    xiKeyEvents: Array.isArray(src.xiKeyEvents)
      ? Array.from(new Set(src.xiKeyEvents.filter((id): id is string => typeof id === 'string')))
      : [],
    xiClueRevisions: clonedRevisions,
    xiVerifiedClueCompares: Array.isArray(src.xiVerifiedClueCompares)
      ? Array.from(new Set(src.xiVerifiedClueCompares.filter((id): id is string => typeof id === 'string')))
      : [],
    xiAnomalyRecords: clonedAnomalies,
    xiFacilityRestorations: clonedFacilities,
    xiCivilizationProgress: clonedCivs,
    observedM17Peripheral: Boolean(src.observedM17Peripheral),
    xiEndgamePrerequisites: {
      historyTotalReview: Boolean(src.xiEndgamePrerequisites?.historyTotalReview),
      crossRegionAnomalyComparison: Boolean(src.xiEndgamePrerequisites?.crossRegionAnomalyComparison),
      ancientObservationSystemRestored: Boolean(src.xiEndgamePrerequisites?.ancientObservationSystemRestored),
      sourceInvestigationConclusion: Boolean(src.xiEndgamePrerequisites?.sourceInvestigationConclusion),
    },
    xiNamelessProjectionDefeated: Boolean(src.xiNamelessProjectionDefeated),
    xiCoordinateManifestation: src.xiCoordinateManifestation
      ? { ...src.xiCoordinateManifestation }
      : undefined,
    canonUltimateTrueBodiesUntouched: true,
    logs: Array.isArray(src.logs) ? src.logs.slice(0, 60).map((l) => ({ ...l })) : [],
  };
}

/**
 * Explicit idempotent sequential schema migrator for ModPackSaveBucket (v1..8 -> v9).
 * - Strictly preserves V9 seaOfRealms.aboveHeavensSealed === true and V10 ultimateAncientLand.aboveHeavensSealed === true!
 * - Safe to invoke on dormant buckets inside state.modSaves as well as active restoration.
 */
export function migrateModSaveBucket(bucket: ModPackSaveBucket): ModPackSaveBucket {
  const next: ModPackSaveBucket = {
    ...bucket,
    modQuests: { ...(bucket.modQuests ?? {}) },
    pityCounters: { ...(bucket.pityCounters ?? {}) },
    modCodexItems: Array.isArray(bucket.modCodexItems)
      ? Array.from(
          new Set(
            bucket.modCodexItems.filter((id): id is string => typeof id === 'string' && id.length > 0)
          )
        )
      : [],
  };

  const fromVer = typeof next.schemaVersion === 'number' && Number.isFinite(next.schemaVersion)
    ? next.schemaVersion
    : 1;

  // Step <= 8 -> 9: Initialize Volume 11 AboveHeavensState bucket safely without touching V1-V10 invariants
  if (fromVer < 9) {
    next.aboveHeavens = cloneAboveHeavensState(next.aboveHeavens);
    next.schemaVersion = 9;
    next.modVersion = '11.0.0';
  } else {
    next.aboveHeavens = cloneAboveHeavensState(next.aboveHeavens);
  }

  // Strictly preserve V9 & V10 historical seal invariants if present
  if (next.seaOfRealms) {
    next.seaOfRealms = { ...next.seaOfRealms, aboveHeavensSealed: true };
  }
  if (next.ultimateAncientLand) {
    next.ultimateAncientLand = { ...next.ultimateAncientLand, aboveHeavensSealed: true };
  }

  return next;
}

/**
 * Migrates both top-level Mod state and dormant modSaves buckets to CURRENT_MOD_SCHEMA_VERSION (9).
 */
export function migrateGameStateModSchema(state: GameState): void {
  if (state.modSaves?.perfect_zhetian) {
    state.modSaves.perfect_zhetian = migrateModSaveBucket(state.modSaves.perfect_zhetian);
  }

  const modRec = state.modConfig?.installedMods?.perfect_zhetian;
  if (modRec) {
    if (modRec.enabled) {
      state.aboveHeavens = cloneAboveHeavensState(state.aboveHeavens);
    }
    if ((modRec.schemaVersion ?? 0) < CURRENT_MOD_SCHEMA_VERSION) {
      modRec.schemaVersion = CURRENT_MOD_SCHEMA_VERSION;
      modRec.version = '11.0.0';
    }
  }
}
