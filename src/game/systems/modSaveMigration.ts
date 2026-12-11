import {
  XI_CROSS_MAP_CHAINS,
  XI_ERA_RELIC_BY_ITEM_ID,
  XI_ERA_RELICS_META,
} from '../data/aboveHeavensSystemsData';
import {
  cloneVolume12State,
  getDeterministicStateNow,
  hasVerifiedV12ClearOriginElixirCrafted,
  isValidNowTimestamp,
  sanitizeV12AncestorVictoryEvents,
} from './volume12System';
import {
  AboveHeavensState,
  GameState,
  ModPackSaveBucket,
  XiCivilizationKey,
  XiCivilizationProgressEntry,
  XiCrossMapChainRecord,
  XiEraRelicRecord,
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
    xiEraRelics: {},
    xiCrossMapChains: {},
    xiCollectionAchievements: [],
    xiNormalExplorationRounds: {},
    xiExploreStatBonuses: {
      atk: 0,
      def: 0,
      maxHp: 0,
    },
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
  const clonedRelics: Record<string, XiEraRelicRecord> = {};
  if (src.xiEraRelics && typeof src.xiEraRelics === 'object') {
    for (const [itemId, rec] of Object.entries(src.xiEraRelics)) {
      if (rec && typeof rec === 'object' && typeof rec.itemId === 'string') {
        clonedRelics[itemId] = {
          itemId: rec.itemId,
          code: typeof rec.code === 'string' ? rec.code : XI_ERA_RELIC_BY_ITEM_ID[itemId]?.code ?? itemId,
          category:
            rec.category === 'ancient' || rec.category === 'treasure' || rec.category === 'divine'
              ? rec.category
              : XI_ERA_RELIC_BY_ITEM_ID[itemId]?.category ?? 'divine',
          acquiredAt:
            typeof rec.acquiredAt === 'number' && Number.isFinite(rec.acquiredAt)
              ? rec.acquiredAt
              : 0,
          sourceId: typeof rec.sourceId === 'string' ? rec.sourceId : 'legacy',
        };
      }
    }
  }
  const clonedChains: Record<string, XiCrossMapChainRecord> = {};
  if (src.xiCrossMapChains && typeof src.xiCrossMapChains === 'object') {
    for (const [cid, rec] of Object.entries(src.xiCrossMapChains)) {
      if (rec && typeof rec === 'object') {
        clonedChains[cid] = {
          chainId: typeof rec.chainId === 'string' ? rec.chainId : cid,
          completedStations: Array.isArray(rec.completedStations)
            ? Array.from(
                new Set(
                  rec.completedStations.filter((nid): nid is string => typeof nid === 'string' && nid.length > 0)
                )
              )
            : [],
          firstCompletedAt:
            typeof rec.firstCompletedAt === 'number' && Number.isFinite(rec.firstCompletedAt)
              ? rec.firstCompletedAt
              : undefined,
          repeatClears:
            typeof rec.repeatClears === 'number' && Number.isFinite(rec.repeatClears)
              ? Math.max(0, Math.floor(rec.repeatClears))
              : 0,
        };
      }
    }
  }
  const clonedCollectionAchs = Array.isArray(src.xiCollectionAchievements)
    ? Array.from(
        new Set(
          src.xiCollectionAchievements.filter(
            (id): id is string => typeof id === 'string' && id.length > 0
          )
        )
      )
    : [];
  const clonedNormalRounds: Record<string, number> = {};
  if (src.xiNormalExplorationRounds && typeof src.xiNormalExplorationRounds === 'object') {
    for (const [mid, val] of Object.entries(src.xiNormalExplorationRounds)) {
      if (typeof mid === 'string' && mid.length > 0 && typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        clonedNormalRounds[mid] = Math.floor(val);
      }
    }
  }

  const rawExploreBonuses = src.xiExploreStatBonuses;
  const sanitizeStatVal = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
  const clonedExploreStatBonuses = {
    atk: sanitizeStatVal(rawExploreBonuses?.atk),
    def: sanitizeStatVal(rawExploreBonuses?.def),
    maxHp: sanitizeStatVal(rawExploreBonuses?.maxHp),
  };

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
    xiEraRelics: clonedRelics,
    xiCrossMapChains: clonedChains,
    xiCollectionAchievements: clonedCollectionAchs,
    xiNormalExplorationRounds: clonedNormalRounds,
    xiExploreStatBonuses: clonedExploreStatBonuses,
    canonUltimateTrueBodiesUntouched: true,
    logs: Array.isArray(src.logs) ? src.logs.slice(0, 60).map((l) => ({ ...l })) : [],
  };
}

export function computeV11UnlockedCollectionAchievementIds(ah: AboveHeavensState): string[] {
  const ownedIds = new Set(Object.keys(ah.xiEraRelics ?? {}));
  let ancientCount = 0;
  let treasureCount = 0;
  let divineCount = 0;
  let milestoneCount = 0;
  for (const meta of XI_ERA_RELICS_META) {
    if (!ownedIds.has(meta.itemId)) continue;
    if (meta.category === 'ancient') ancientCount += 1;
    else if (meta.category === 'treasure') treasureCount += 1;
    else if (meta.category === 'divine') divineCount += 1;
    if (meta.sourceType === 'exploration_milestone') milestoneCount += 1;
  }
  const chainsDoneCount = XI_CROSS_MAP_CHAINS.filter((c) =>
    Boolean(ah.xiCrossMapChains?.[c.chainId]?.firstCompletedAt)
  ).length;

  const next = new Set(ah.xiCollectionAchievements ?? []);
  if (ancientCount >= 6) next.add('ach_xi_ancient_6');
  if (treasureCount >= 12) next.add('ach_xi_treasure_12');
  if (divineCount >= 36) next.add('ach_xi_divine_36');
  if (ancientCount + treasureCount + divineCount >= 54) next.add('ach_xi_relics_54');
  if (chainsDoneCount >= 8) next.add('ach_xi_cross_chains_8');
  if (milestoneCount >= 16) next.add('ach_xi_special_explorations_16');
  return Array.from(next);
}

export function backfillV11CollectionsFromLegacyData(
  ah: AboveHeavensState,
  itemIds: Iterable<string>,
  completedNodes: readonly string[],
  plotFlags: readonly string[],
  now?: number,
  secretRealmEncounters?: Record<string, number>,
  repeatableCooldowns?: Record<string, number>
): void {
  const resolvedNow = isValidNowTimestamp(now) ? now : 1_700_000_000_000;
  if (!ah.xiEraRelics) ah.xiEraRelics = {};
  if (!ah.xiCrossMapChains) ah.xiCrossMapChains = {};
  if (!ah.xiNormalExplorationRounds) ah.xiNormalExplorationRounds = {};

  for (const itemId of itemIds) {
    const meta = XI_ERA_RELIC_BY_ITEM_ID[itemId];
    if (meta && !ah.xiEraRelics[itemId]) {
      ah.xiEraRelics[itemId] = {
        itemId: meta.itemId,
        code: meta.code,
        category: meta.category,
        acquiredAt: resolvedNow,
        sourceId: 'legacy_backfill',
      };
    }
  }

  for (const chain of XI_CROSS_MAP_CHAINS) {
    const completedStations = chain.stationNodeIds.filter((nid) => completedNodes.includes(nid));
    const hasFlag = plotFlags.includes(chain.flagId);
    const existing = ah.xiCrossMapChains[chain.chainId];
    const allDone = completedStations.length === chain.stationNodeIds.length || hasFlag;
    if (completedStations.length > 0 || hasFlag || existing) {
      ah.xiCrossMapChains[chain.chainId] = {
        chainId: chain.chainId,
        completedStations: Array.from(
          new Set([...(existing?.completedStations ?? []), ...completedStations])
        ),
        firstCompletedAt: existing?.firstCompletedAt ?? (allDone ? resolvedNow : undefined),
        repeatClears: existing?.repeatClears ?? 0,
      };
    }
  }

  // Conservative, deterministic, idempotent round backfill ONLY when called from migration/backfill
  // with explicit exploration metadata (never during live runtime claimRepeatablePatrol sync):
  // Never fabricate rounds from single one-shot main/side/hidden node completions.
  if (secretRealmEncounters !== undefined || repeatableCooldowns !== undefined) {
    const m14Id = 'xi_m14_beyond_shore_wilds';
    if (typeof ah.xiNormalExplorationRounds[m14Id] !== 'number') {
      const enc = Math.max(0, Math.floor(secretRealmEncounters?.[m14Id] ?? 0));
      const m14PatrolConfirmed =
        completedNodes.includes('node_xi_m14_repeat_beyond_patrol') ||
        typeof repeatableCooldowns?.node_xi_m14_repeat_beyond_patrol === 'number';
      const conservativeM14 = Math.max(enc, m14PatrolConfirmed ? 1 : 0);
      if (conservativeM14 > 0) {
        ah.xiNormalExplorationRounds[m14Id] = conservativeM14;
      }
    }
    if (secretRealmEncounters) {
      for (const [mid, cnt] of Object.entries(secretRealmEncounters)) {
        if (
          mid.startsWith('xi_m') &&
          typeof ah.xiNormalExplorationRounds[mid] !== 'number' &&
          typeof cnt === 'number' &&
          Number.isFinite(cnt) &&
          cnt > 0
        ) {
          ah.xiNormalExplorationRounds[mid] = Math.floor(cnt);
        }
      }
    }
  }

  ah.xiCollectionAchievements = computeV11UnlockedCollectionAchievementIds(ah);
}

/**
 * Explicit idempotent sequential schema migrator for ModPackSaveBucket (v1..8 -> v9)
 * with idempotent P2-F1 Era Relics & Cross-Map Chains backfill.
 * - Strictly preserves V9 seaOfRealms.aboveHeavensSealed === true and V10 ultimateAncientLand.aboveHeavensSealed === true!
 * - Safe to invoke on dormant buckets inside state.modSaves as well as active restoration.
 */
export function migrateModSaveBucket(
  bucket: ModPackSaveBucket,
  evidence?: {
    defeatedBosses?: readonly string[];
    codexMonsterKills?: Readonly<Record<string, number>>;
    codexItems?: readonly string[];
    clearOriginElixirCraftedVerified?: boolean;
    realmIndex?: number;
    saveId?: string;
    now?: number;
  }
): ModPackSaveBucket {
  const resolvedNow = isValidNowTimestamp(evidence?.now)
    ? evidence.now
    : isValidNowTimestamp(bucket.updatedAt)
      ? bucket.updatedAt
      : isValidNowTimestamp(bucket.savedAt)
        ? bucket.savedAt
        : 1_700_000_000_000;
  const missingNormalRoundsBeforeClone =
    !bucket.aboveHeavens || bucket.aboveHeavens.xiNormalExplorationRounds === undefined;
  const safeDefeatedBosses = Array.isArray(evidence?.defeatedBosses)
    ? evidence.defeatedBosses.filter((id): id is string => typeof id === 'string' && id.length > 0)
    : [];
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
  const combinedCodexItems = Array.from(
    new Set([
      ...(next.modCodexItems ?? []),
      ...(Array.isArray(evidence?.codexItems) ? evidence.codexItems : []),
    ])
  );
  if (next.volume12) {
    next.volume12 = cloneVolume12State(next.volume12, {
      saveId: evidence?.saveId,
      now: resolvedNow,
      plotFlags: next.lore?.plotFlags,
      defeatedBosses: safeDefeatedBosses,
      completedNodes: next.exploration?.completedNodes,
      solvedPuzzleIds: Object.entries(next.exploration?.puzzles ?? {})
        .filter(([, rec]) => Boolean(rec?.solved))
        .map(([pId]) => pId),
      claimedQuestIds: Object.entries(next.modQuests ?? {})
        .filter(([, q]) => q?.status === 'claimed' || q?.status === 'completed')
        .map(([qId]) => qId),
      codexMonsterKills: evidence?.codexMonsterKills,
      codexItems: combinedCodexItems,
      researchTransactions: next.v12ResearchTransactions,
      hasExplicitResearchTransactions: Array.isArray(next.v12ResearchTransactions),
      ancestorVictoryEvents: next.v12AncestorVictoryEvents,
      hasExplicitAncestorVictoryEvents: Array.isArray(next.v12AncestorVictoryEvents),
      clearOriginElixirCraftedVerified: Boolean(evidence?.clearOriginElixirCraftedVerified),
      ...(evidence?.realmIndex !== undefined ? { realmIndex: evidence.realmIndex } : {}),
    });
    if (Array.isArray(next.v12AncestorVictoryEvents)) {
      next.v12AncestorVictoryEvents = sanitizeV12AncestorVictoryEvents(
        next.v12AncestorVictoryEvents
      );
    }
  }

  if (next.aboveHeavens) {
    backfillV11CollectionsFromLegacyData(
      next.aboveHeavens,
      next.modCodexItems ?? [],
      next.exploration?.completedNodes ?? [],
      next.lore?.plotFlags ?? [],
      resolvedNow,
      missingNormalRoundsBeforeClone ? (next.exploration?.secretRealmEncounters ?? {}) : undefined,
      missingNormalRoundsBeforeClone ? (next.exploration?.repeatableCooldowns ?? {}) : undefined
    );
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
export function migrateGameStateModSchema(state: GameState, now?: number): void {
  const resolvedNow = isValidNowTimestamp(now) ? now : getDeterministicStateNow(state);
  if (state.modSaves?.perfect_zhetian) {
    state.modSaves.perfect_zhetian = migrateModSaveBucket(state.modSaves.perfect_zhetian, {
      saveId: state.saveId,
      now: resolvedNow,
      defeatedBosses: state.defeatedBosses,
      codexMonsterKills: state.codex?.monsters,
      codexItems: state.codex?.items,
      clearOriginElixirCraftedVerified: hasVerifiedV12ClearOriginElixirCrafted(state),
      realmIndex: state.realmIndex,
    });
  }

  const modRec = state.modConfig?.installedMods?.perfect_zhetian;
  if (modRec) {
    if (modRec.enabled) {
      const missingNormalRoundsBeforeClone =
        !state.aboveHeavens || state.aboveHeavens.xiNormalExplorationRounds === undefined;
      state.aboveHeavens = cloneAboveHeavensState(state.aboveHeavens);
      if (state.volume12) {
        state.volume12 = cloneVolume12State(state.volume12, {
          saveId: state.saveId,
          now: resolvedNow,
          plotFlags: state.lore?.plotFlags,
          defeatedBosses: state.defeatedBosses,
          completedNodes: state.exploration?.completedNodes,
          solvedPuzzleIds: Object.entries(state.exploration?.puzzles ?? {})
            .filter(([, rec]) => Boolean(rec?.solved))
            .map(([pId]) => pId),
          claimedQuestIds: Object.entries(state.quests ?? {})
            .filter(([, q]) => q?.status === 'claimed' || q?.status === 'completed')
            .map(([qId]) => qId),
          codexMonsterKills: state.codex?.monsters,
          codexItems: state.codex?.items,
          researchTransactions: state.v12ResearchTransactions,
          hasExplicitResearchTransactions: Array.isArray(state.v12ResearchTransactions),
          ancestorVictoryEvents: state.v12AncestorVictoryEvents,
          hasExplicitAncestorVictoryEvents: Array.isArray(state.v12AncestorVictoryEvents),
          clearOriginElixirCraftedVerified: hasVerifiedV12ClearOriginElixirCrafted(state),
          realmIndex: state.realmIndex,
        });
      }
      const knownIds = new Set<string>([
        ...(state.codex?.items ?? []),
        ...state.inventory.map((it) => it.itemId),
        ...(state.modSaves?.perfect_zhetian?.modCodexItems ?? []),
      ]);
      backfillV11CollectionsFromLegacyData(
        state.aboveHeavens,
        knownIds,
        state.exploration?.completedNodes ?? [],
        state.lore?.plotFlags ?? [],
        resolvedNow,
        missingNormalRoundsBeforeClone ? (state.exploration?.secretRealmEncounters ?? {}) : undefined,
        missingNormalRoundsBeforeClone ? (state.exploration?.repeatableCooldowns ?? {}) : undefined
      );
    }
    if ((modRec.schemaVersion ?? 0) < CURRENT_MOD_SCHEMA_VERSION) {
      modRec.schemaVersion = CURRENT_MOD_SCHEMA_VERSION;
      modRec.version = '11.0.0';
    }
  }
}
